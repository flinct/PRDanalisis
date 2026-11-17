"use strict";
const express = require("express");
const cors = require("cors");
const fs = require("fs");
const os = require("os");
const path = require("path");
const { spawn } = require("child_process");
const { DatabaseSync } = require("node:sqlite");
const https = require("https");
const trackerSheets = require("./Scripts/tracker-sheets.js");
// Reuse TCP connections to OpenProject and cap concurrent sockets. OP resets the
// connection (ECONNRESET) when hit with a large parallel burst, so keep sockets low.
const OP_AGENT = new https.Agent({ keepAlive: true, maxSockets: 4 });

const app = express();
const PORT = process.env.PORT || 3001;
const BASE = __dirname;
const DB_PATH = process.env.DB_PATH || path.join(BASE, "qa.db");
const OPENPROJECT_BASE_URL =
  process.env.OPENPROJECT_BASE_URL || "https://project.ordo.co.id";
const OPENPROJECT_API_KEY =
  process.env.OPENPROJECT_API_KEY ||
  "1917e7f65565dbf5024e31013af1843e2932fd4e4c9a95dac5955bea5a6c5ade";

app.use(cors());
app.use(express.json({ limit: "10mb" }));

// Serve the QA dashboard HTML
app.use(
  express.static(path.join(BASE, "Test"), {
    index: "testcase-browser.html",
    // no-cache untuk aset kode (JS/HTML/CSS) → browser wajib revalidate tiap load.
    // Patch langsung kebaca tanpa hard-refresh manual. Pakai no-cache (bukan no-store):
    // ETag/304 tetap jalan, jadi hemat bandwidth tapi selalu fresh.
    setHeaders: (res, filePath) => {
      if (/\.(js|html|css)$/i.test(filePath)) {
        res.setHeader("Cache-Control", "no-cache");
      }
    },
  }),
);
app.use("/tmp", express.static(path.join(BASE, "tmp")));

// Always serve the latest runner agent so tester PCs can self-update:
//   curl http://<host>:3001/runner.js -o runner.js   (then: node runner.js)
app.get("/runner.js", (_req, res) =>
  res.sendFile(path.join(BASE, "runner.js")),
);

// ─── DATABASE SETUP ──────────────────────────────────────────────────────────
// Enabling WAL can fail with "disk I/O error" (errcode 1546, SQLITE_IOERR_VNODE)
// when a stale -wal/-shm pair is left behind by a process that didn't close
// cleanly (crash / force-kill). Recover automatically instead of erroring out:
// remove the orphaned sidecar files when no live handle holds them, then retry.
function openDb() {
  const d = new DatabaseSync(DB_PATH);
  d.exec("PRAGMA journal_mode = WAL");
  d.exec("PRAGMA foreign_keys = ON");
  d.exec("PRAGMA busy_timeout = 5000");
  return d;
}

let db;
try {
  db = openDb();
} catch (err) {
  const stale = err && (err.errcode === 1546 || err.code === "ERR_SQLITE_ERROR");
  if (!stale) throw err;
  console.warn(
    `[db] WAL init failed (${err.errstr || err.message}); clearing stale -wal/-shm and retrying...`,
  );
  for (const ext of ["-wal", "-shm"]) {
    try {
      fs.rmSync(DB_PATH + ext, { force: true });
    } catch (e) {
      /* file busy = a live process holds it; nothing we can safely do here */
    }
  }
  db = openDb(); // let it throw if it still fails (genuine I/O problem)
}

db.exec(`
  CREATE TABLE IF NOT EXISTS test_cases (
    id            TEXT PRIMARY KEY,
    file_path     TEXT NOT NULL,
    module        TEXT,
    scenario      TEXT,
    description   TEXT,
    url           TEXT,
    precondition  TEXT,
    test_type     TEXT,
    steps         TEXT DEFAULT '[]',
    expected      TEXT DEFAULT '[]',
    status_dev    TEXT DEFAULT 'Need to Test',
    status_staging TEXT DEFAULT 'Need to Test',
    status_prod   TEXT DEFAULT 'Need to Test',
    created_at    TEXT,
    updated_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS automation_map (
    case_id       TEXT PRIMARY KEY,
    tc_type       TEXT DEFAULT 'manual',
    spec_file     TEXT DEFAULT '',
    grep_pattern  TEXT DEFAULT '',
    notes         TEXT DEFAULT '',
    updated_at    TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (case_id) REFERENCES test_cases(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS test_runs (
    id          INTEGER PRIMARY KEY AUTOINCREMENT,
    case_id     TEXT NOT NULL,
    env         TEXT DEFAULT 'dev',
    status      TEXT,
    output      TEXT DEFAULT '',
    duration_ms INTEGER,
    run_by      TEXT DEFAULT 'user',
    ran_at      TEXT DEFAULT (datetime('now')),
    FOREIGN KEY (case_id) REFERENCES test_cases(id) ON DELETE CASCADE
  );

  CREATE TABLE IF NOT EXISTS prd_files (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    path          TEXT UNIQUE NOT NULL,
    title         TEXT,
    module        TEXT,
    type          TEXT DEFAULT 'PRD',
    last_scanned  TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS app_state (
    key         TEXT PRIMARY KEY,
    value       TEXT NOT NULL,
    updated_by  TEXT DEFAULT 'system',
    updated_at  TEXT DEFAULT (datetime('now'))
  );

  CREATE INDEX IF NOT EXISTS idx_tc_module    ON test_cases(module);
  CREATE INDEX IF NOT EXISTS idx_tc_type      ON test_cases(test_type);
  CREATE INDEX IF NOT EXISTS idx_runs_case    ON test_runs(case_id);
  CREATE INDEX IF NOT EXISTS idx_runs_status  ON test_runs(status);
`);

// ─── HELPERS ─────────────────────────────────────────────────────────────────
function safePath(rel) {
  const r = path.resolve(BASE, String(rel).replace(/\.\./g, ""));
  if (!r.startsWith(BASE)) throw new Error("Path outside workspace");
  return r;
}

function toIntOrNull(v) {
  if (v === undefined || v === null || v === "") return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function decodeHtml(text) {
  return String(text || "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&#39;/g, "'")
    .replace(/&quot;/g, '"');
}

function pickHref(obj, rel) {
  return obj && obj._links && obj._links[rel] && obj._links[rel].href
    ? obj._links[rel].href
    : "";
}

function parseIdFromHref(href) {
  const m = String(href || "").match(/\/(\d+)(?:\?.*)?$/);
  return m ? Number(m[1]) : null;
}

// opts: { method, body } — default GET with no body (every existing caller).
function openProjectRequest(apiPath, opts = {}) {
  const tries = opts.__tries === undefined ? 3 : opts.__tries;
  return new Promise((resolve, reject) => {
    if (!OPENPROJECT_API_KEY)
      return reject(new Error("OPENPROJECT_API_KEY missing"));
    const url = new URL(apiPath, OPENPROJECT_BASE_URL);
    const payload =
      opts.body === undefined ? null : Buffer.from(JSON.stringify(opts.body));
    // Retry only idempotent GETs on transient connection failures.
    const method = opts.method || "GET";
    const retryable = method === "GET";
    const retry = (err) => {
      if (
        retryable &&
        tries > 1 &&
        /ECONNRESET|ETIMEDOUT|EPIPE|socket hang up|socket timeout/i.test(
          err.message || "",
        )
      ) {
        setTimeout(
          () =>
            openProjectRequest(apiPath, { ...opts, __tries: tries - 1 }).then(
              resolve,
              reject,
            ),
          400,
        );
      } else {
        reject(err);
      }
    };
    const req = https.request(
      url,
      {
        agent: OP_AGENT,
        method,
        headers: {
          ...(payload
            ? {
                "Content-Type": "application/json",
                "Content-Length": payload.length,
              }
            : {}),
          Authorization:
            "Basic " +
            Buffer.from(`apikey:${OPENPROJECT_API_KEY}`).toString("base64"),
          Accept: "application/json",
        },
      },
      (res) => {
        let body = "";
        res.setEncoding("utf8");
        res.on("data", (chunk) => {
          body += chunk;
        });
        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300) {
            return reject(
              new Error(`OpenProject ${res.statusCode}: ${body.slice(0, 300)}`),
            );
          }
          try {
            resolve(JSON.parse(body || "{}"));
          } catch (e) {
            reject(new Error("OpenProject invalid JSON: " + e.message));
          }
        });
      },
    );
    req.on("error", retry);
    req.setTimeout(30000, () => req.destroy(new Error("socket timeout 30s")));
    if (payload) req.write(payload);
    req.end();
  });
}

async function fetchOpenProjectCollection(apiPath, collectionKey) {
  const data = await openProjectRequest(apiPath);
  if (Array.isArray(data[collectionKey])) return data[collectionKey];
  if (data._embedded && Array.isArray(data._embedded.elements))
    return data._embedded.elements;
  return [];
}

async function fetchAllOpenProjectWorkPackages(filters, sort) {
  // OP caps pageSize at 1000. Using the max turns 1561 WPs into 2 pages (was 8 at
  // pageSize=200), which avoids the parallel-burst ECONNRESET and halves the crawl.
  const pageSize = 1000;
  // OP v3 API: `offset` is the 1-based PAGE NUMBER, not a row index. pageSize = rows/page.
  const mkPath = (pageNum) =>
    `/api/v3/work_packages?offset=${pageNum}&pageSize=${pageSize}&filters=${encodeURIComponent(JSON.stringify(filters))}&sortBy=${encodeURIComponent(buildOpenProjectSort(sort))}`;
  // Page 1 first (need `total`), then the remaining pages in bounded parallel batches —
  // sequential paging of 1500+ WPs took ~13s (8 round-trips × ~1.5s OP latency).
  const first = await openProjectRequest(mkPath(1));
  const batch1 = Array.isArray(first._embedded?.elements) ? first._embedded.elements : [];
  const total = Number(first.total) || batch1.length;
  const rows = batch1.map(normalizeWorkPackage);
  const pages = Math.ceil(total / pageSize);
  // OP resets the connection on large parallel bursts (ECONNRESET at 8 concurrent);
  // 3 keeps the crawl fast (~14s for 8 pages) without tripping upstream's limit.
  const PARALLEL = 3;
  for (let p = 2; p <= pages; p += PARALLEL) {
    const chunk = [];
    for (let q = p; q < Math.min(p + PARALLEL, pages + 1); q++) chunk.push(q);
    const results = await Promise.all(chunk.map((q) => openProjectRequest(mkPath(q))));
    for (const data of results) {
      const batch = Array.isArray(data._embedded?.elements) ? data._embedded.elements : [];
      rows.push(...batch.map(normalizeWorkPackage));
    }
    if (chunk.some((_, i) => !(Array.isArray(results[i]._embedded?.elements) && results[i]._embedded.elements.length))) break;
  }
  if (rows.length > total) rows.length = total;
  return { total: total || rows.length, rows };
}

// ── Time entries → per-WP contributor map (siapa yang log jam di tiap ticket) ──
// OP tak mendukung filter time_entries per-WP (400), jadi fetch SEMUA entry project
// sekali lalu group by workPackage di sini. Tanpa cache persist: dipanggil hanya saat
// tracker minta (?withTimesheet=1) → nol beban ke roadmap/planner.
async function fetchTimeEntriesByWp(projectId) {
  const pid = toIntOrNull(projectId) || 7;
  const pageSize = 200;
  const filters = encodeURIComponent(JSON.stringify([{ project: { operator: "=", values: [String(pid)] } }]));
  const mkPath = (pageNum) => `/api/v3/time_entries?offset=${pageNum}&pageSize=${pageSize}&filters=${filters}`;
  const parseHrs = (h) => {
    if (!h) return 0;
    const m = String(h).match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
    if (!m) return 0;
    return (parseFloat(m[1] || 0) * 24) + parseFloat(m[2] || 0) + parseFloat(m[3] || 0) / 60 + parseFloat(m[4] || 0) / 3600;
  };
  const byWp = new Map(); // wpId -> Map(userId -> {id, name, hours})
  const ingest = (els) => {
    for (const e of (els || [])) {
      const wpHref = e._links?.workPackage?.href || "";
      const wpId = toIntOrNull(wpHref.split("/").pop());
      if (!wpId) continue;
      const uHref = e._links?.user?.href || "";
      const uId = toIntOrNull(uHref.split("/").pop());
      const uName = e._links?.user?.title || "";
      if (!uName) continue;
      let m = byWp.get(wpId);
      if (!m) { m = new Map(); byWp.set(wpId, m); }
      const cur = m.get(uId) || { id: uId, name: uName, hours: 0 };
      cur.hours += parseHrs(e.hours);
      m.set(uId, cur);
    }
  };
  const first = await openProjectRequest(mkPath(1));
  ingest(first._embedded?.elements);
  const total = Number(first.total) || 0;
  const pages = Math.ceil(total / pageSize);
  const PARALLEL = 3;
  for (let p = 2; p <= pages; p += PARALLEL) {
    const chunk = [];
    for (let q = p; q < Math.min(p + PARALLEL, pages + 1); q++) chunk.push(q);
    const results = await Promise.all(chunk.map((q) => openProjectRequest(mkPath(q))));
    for (const data of results) ingest(data._embedded?.elements);
    if (chunk.some((_, i) => !(Array.isArray(results[i]._embedded?.elements) && results[i]._embedded.elements.length))) break;
  }
  // flatten Map<userId,...> → array, sorted desc by hours
  const out = {};
  for (const [wpId, m] of byWp) {
    out[wpId] = [...m.values()].sort((a, b) => b.hours - a.hours);
  }
  return out;
}


// ── TTL cache + in-flight dedupe for the full WP aggregate (fix B). ──
// Every mount of Roadmap/Planner refetches ALL WPs; without this each visit costs
// the full paginated OP crawl. Keyed by filters+sort (the only inputs that change the result).
const OP_AGG_TTL_MS = Number(process.env.OP_AGG_TTL_MS) || 90000;
const _opAggCache = new Map(); // key -> { ts, value }
const _opAggInflight = new Map(); // key -> Promise
function fetchAllOpenProjectWorkPackagesCached(filters, sort) {
  const key = JSON.stringify(filters) + "|" + String(buildOpenProjectSort(sort));
  const hit = _opAggCache.get(key);
  if (hit && Date.now() - hit.ts < OP_AGG_TTL_MS) return Promise.resolve(hit.value);
  const inflight = _opAggInflight.get(key);
  if (inflight) return inflight;
  const p = fetchAllOpenProjectWorkPackages(filters, sort).then(
    (value) => {
      _opAggCache.set(key, { ts: Date.now(), value });
      _opAggInflight.delete(key);
      return value;
    },
    (e) => {
      _opAggInflight.delete(key);
      throw e;
    },
  );
  _opAggInflight.set(key, p);
  return p;
}

function buildOpenProjectWpFilters(qs) {
  const filters = [];
  const projectId = toIntOrNull(qs.projectId) || 7;
  const versionIds = String(qs.versionIds || qs.versionId || "")
    .split(",")
    .map((v) => toIntOrNull(v))
    .filter((v) => Number.isFinite(v) && v > 0)
    .map(String);
  // all=1 → fetch every WP in the project (no version scope). Roadmap v2 cache uses this.
  const fetchAll = String(qs.all || "") === "1" || String(qs.all || "") === "true";
  if (!fetchAll && !versionIds.length) throw new Error("versionId required");
  filters.push({ project: { operator: "=", values: [String(projectId)] } });
  if (!fetchAll) filters.push({ version: { operator: "=", values: versionIds } });
  // includeClosed=1 → status "*" (all statuses incl. closed); OP default hides closed.
  if (String(qs.includeClosed || "") === "1" || String(qs.includeClosed || "") === "true")
    filters.push({ status: { operator: "*", values: [] } });
  const map = [
    ["statusId", "status_id"],
    ["typeId", "type_id"],
    ["priorityId", "priority_id"],
    ["assigneeId", "assigned_to_id"],
  ];
  for (const [param, key] of map) {
    const v = Number(qs[param]);
    if (Number.isFinite(v) && v > 0)
      filters.push({ [key]: { operator: "=", values: [String(v)] } });
  }
  if (qs.keyword)
    filters.push({ subject: { operator: "~", values: [String(qs.keyword)] } });
  return filters;
}

function buildOpenProjectSort(sort) {
  const key = String(sort || "updatedAt:desc");
  const [fieldRaw, dirRaw] = key.split(":");
  const fieldMap = {
    updatedAt: "updatedAt",
    createdAt: "createdAt",
    subject: "subject",
    priority: "priority",
    manualSort: "manualSort",
  };
  const field = fieldMap[fieldRaw] || "updatedAt";
  const dir = String(dirRaw || "desc").toLowerCase() === "asc" ? "asc" : "desc";
  return JSON.stringify([[field, dir]]);
}

function normalizeWorkPackage(wp) {
  const statusHref = pickHref(wp, "status");
  const typeHref = pickHref(wp, "type");
  const priorityHref = pickHref(wp, "priority");
  const assigneeHref = pickHref(wp, "assignee");
  const versionHref = pickHref(wp, "version");
  const parentHref = pickHref(wp, "parent");
  return {
    id: wp.id,
    subject: decodeHtml(wp.subject || ""),
    parentId: parseIdFromHref(parentHref),
    parentName: wp._links?.parent?.title || "",
    description: decodeHtml(
      (wp.description &&
        (wp.description.raw || wp.description.html || wp.description)) ||
        "",
    ),
    statusId: parseIdFromHref(statusHref),
    statusName: wp._links?.status?.title || "",
    typeId: parseIdFromHref(typeHref),
    typeName: wp._links?.type?.title || "",
    priorityId: parseIdFromHref(priorityHref),
    priorityName: wp._links?.priority?.title || "",
    assigneeId: parseIdFromHref(assigneeHref),
    assigneeName: wp._links?.assignee?.title || "",
    // ponytail: customField3 = QA Assignee (multi-user)
    qaAssigneeIds: Array.isArray(wp._links?.customField3)
      ? wp._links.customField3.map(u => parseIdFromHref(u.href)).filter(Boolean)
      : [],
    qaAssigneeNames: Array.isArray(wp._links?.customField3)
      ? wp._links.customField3.map(u => u.title || "").filter(Boolean)
      : [],
    versionId: parseIdFromHref(versionHref),
    versionName: wp._links?.version?.title || "",
    percentageDone: wp.percentageDone || 0,
    spentTime: wp.spentTime || 0,
    estimatedTime: wp.estimatedTime || 0,
    startDate: wp.startDate || null,
    dueDate: wp.dueDate || null,
    updatedAt: wp.updatedAt || null,
    createdAt: wp.createdAt || null,
  };
}

// Ensure a minimal test_cases row exists so automation_map / test_runs FKs hold
// even when the TSV hasn't been imported into the DB yet.
function ensureCase(id, filePath) {
  if (!id) return;
  db.prepare(
    "INSERT OR IGNORE INTO test_cases (id, file_path, created_at) VALUES (?, ?, datetime('now'))",
  ).run(String(id), filePath ? String(filePath) : "");
}

function walkDir(dir, base = "") {
  const results = [];
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return results;
  }
  const SKIP = new Set([
    "node_modules",
    ".git",
    "Chat",
    "AgentNotes",
    "Memory",
    "Rules",
  ]);
  for (const e of entries) {
    if (SKIP.has(e.name) || e.name.startsWith(".")) continue;
    const rel = base ? `${base}/${e.name}` : e.name;
    const full = path.join(dir, e.name);
    if (e.isDirectory()) {
      results.push({
        kind: "dir",
        name: e.name,
        path: rel,
        children: walkDir(full, rel),
      });
    } else if (/\.(tsv|csv|md|txt|pptx)$/i.test(e.name)) {
      results.push({
        kind: "file",
        name: e.name,
        path: rel,
        ext: path.extname(e.name).slice(1).toLowerCase(),
      });
    }
  }
  return results;
}

// ─── API: AUTH ────────────────────────────────────────────────────────────────
const YAML = require("js-yaml");
const USERS_PATH = path.join(BASE, "Setup", "users.yaml");
app.post("/api/login", (req, res) => {
  const { username, password } = req.body || {};
  if (!username || !password)
    return res
      .status(400)
      .json({ ok: false, error: "Username & password required" });
  try {
    const doc = YAML.load(fs.readFileSync(USERS_PATH, "utf8"));
    const user = (doc.users || []).find(
      (u) => u.username === username && u.password === password,
    );
    if (!user)
      return res
        .status(401)
        .json({ ok: false, error: "Invalid username or password" });
    res.json({
      ok: true,
      username: user.username,
      role: user.role,
      name: user.name || user.username,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: "Failed to read users.yaml" });
  }
});

app.get("/api/new-request", (_req, res) => {
  try {
    const row = db
      .prepare(
        "SELECT value, updated_at, updated_by FROM app_state WHERE key = ?",
      )
      .get("new_request_blocks");
    const blocks = row
      ? JSON.parse(row.value)
      : [
          {
            id: "req-1",
            type: "text",
            text: "Klik text ini untuk edit request baru.",
          },
          { id: "req-2", type: "todo", text: "Checklist item", checked: false },
        ];
    res.json({
      ok: true,
      blocks,
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.put("/api/new-request", (req, res) => {
  const { blocks, updatedBy } = req.body || {};
  if (!Array.isArray(blocks))
    return res.status(400).json({ ok: false, error: "blocks must be array" });
  try {
    db.prepare(
      `INSERT INTO app_state (key, value, updated_by, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=datetime('now')`,
    ).run(
      "new_request_blocks",
      JSON.stringify(blocks),
      String(updatedBy || "user"),
    );
    const row = db
      .prepare("SELECT updated_at, updated_by FROM app_state WHERE key = ?")
      .get("new_request_blocks");
    res.json({
      ok: true,
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ── Planner people & absen (role dev/qa + off-days + cap) — persisted to DB (app_state) ──
// Per-version config: key = "planner_people_v1::<versionId>"; global/default = "planner_people_v1".
// GET ?versionId=N → config version itu; kalau belum ada, CLONE global (migrasi sekali, OQ-4) dan kembalikan.
const PLANNER_KEY = "planner_people_v1";
const plannerKeyFor = (vid) => (vid != null && vid !== "" ? PLANNER_KEY + "::" + String(vid) : PLANNER_KEY);
app.get("/api/dashboard/planner-people", (req, res) => {
  try {
    const vid = req.query.versionId != null ? String(req.query.versionId) : null;
    const key = plannerKeyFor(vid);
    let row = db.prepare("SELECT value, updated_at, updated_by FROM app_state WHERE key = ?").get(key);
    let clonedFromGlobal = false;
    // migrasi sekali: version belum punya config → clone dari global default
    if (!row && vid != null) {
      const g = db.prepare("SELECT value FROM app_state WHERE key = ?").get(PLANNER_KEY);
      if (g) {
        db.prepare(
          `INSERT INTO app_state (key, value, updated_by, updated_at)
          VALUES (?, ?, ?, datetime('now'))
          ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_at=datetime('now')`,
        ).run(key, g.value, "clone-from-global");
        row = db.prepare("SELECT value, updated_at, updated_by FROM app_state WHERE key = ?").get(key);
        clonedFromGlobal = true;
      }
    }
    const data = row ? JSON.parse(row.value) : { people: [], cap: 0.8 };
    res.json({
      ok: true,
      versionId: vid,
      clonedFromGlobal,
      people: Array.isArray(data.people) ? data.people : [],
      cap: typeof data.cap === "number" ? data.cap : 0.8,
      workHoursPerDay:
        typeof data.workHoursPerDay === "number" && data.workHoursPerDay > 0
          ? data.workHoursPerDay
          : 8,
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.put("/api/dashboard/planner-people", (req, res) => {
  const { people, cap, workHoursPerDay, updatedBy, versionId } = req.body || {};
  if (!Array.isArray(people))
    return res.status(400).json({ ok: false, error: "people must be array" });
  const key = plannerKeyFor(versionId);
  try {
    db.prepare(
      `INSERT INTO app_state (key, value, updated_by, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=datetime('now')`,
    ).run(
      key,
      JSON.stringify({
        people,
        cap: typeof cap === "number" ? cap : 0.8,
        workHoursPerDay:
          typeof workHoursPerDay === "number" && workHoursPerDay > 0
            ? workHoursPerDay
            : 8,
      }),
      String(updatedBy || "user"),
    );
    const row = db
      .prepare("SELECT updated_at, updated_by FROM app_state WHERE key = ?")
      .get(key);
    res.json({ ok: true, versionId: versionId != null ? String(versionId) : null, updatedAt: row?.updated_at || null, updatedBy: row?.updated_by || null });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Version schedule (anchor start + target end + estEnd per OP version) — persisted to DB (app_state) ──
// Roadmap sets these (rmAnchors/rmTargets + auto-scheduler qaEnd, keyed by versionId); tracker reads them so its
// date-range reflects the roadmap's per-version schedule, not per-WP OP dates.
// Shape: { [versionId]: { anchor: "YYYY-MM-DD"|null, target: "YYYY-MM-DD"|null, estEnd: "YYYY-MM-DD"|null } }
//   anchor = start manual, target = deadline manual, estEnd = estimasi selesai dari jam (max qaEnd auto-scheduler)
app.get("/api/dashboard/version-schedule", (_req, res) => {
  try {
    const row = db
      .prepare("SELECT value, updated_at, updated_by FROM app_state WHERE key = ?")
      .get("version_schedule_v1");
    const data = row ? JSON.parse(row.value) : {};
    res.json({
      ok: true,
      schedule: data && typeof data === "object" ? data : {},
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.put("/api/dashboard/version-schedule", (req, res) => {
  const { schedule, updatedBy } = req.body || {};
  if (!schedule || typeof schedule !== "object" || Array.isArray(schedule))
    return res.status(400).json({ ok: false, error: "schedule must be an object keyed by versionId" });
  try {
    // normalize: keep only {anchor, target} string|null per version id
    const clean = {};
    for (const [vid, v] of Object.entries(schedule)) {
      if (!v || typeof v !== "object") continue;
      const anchor = v.anchor ? String(v.anchor).slice(0, 10) : null;
      const target = v.target ? String(v.target).slice(0, 10) : null;
      const estEnd = v.estEnd ? String(v.estEnd).slice(0, 10) : null;
      // endMode = sumber end-date: "auto" (= estEnd hasil hour) | "manual" (= target set tangan). default auto bila estEnd ada.
      let endMode = v.endMode === "manual" ? "manual" : v.endMode === "auto" ? "auto" : null;
      if (!endMode) endMode = estEnd ? "auto" : (target ? "manual" : null);
      if (anchor || target || estEnd) clean[String(vid)] = { anchor, target, estEnd, endMode };
    }
    db.prepare(
      `INSERT INTO app_state (key, value, updated_by, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=datetime('now')`,
    ).run("version_schedule_v1", JSON.stringify(clean), String(updatedBy || "roadmap"));
    const row = db
      .prepare("SELECT updated_at, updated_by FROM app_state WHERE key = ?")
      .get("version_schedule_v1");
    res.json({ ok: true, schedule: clean, updatedAt: row?.updated_at || null, updatedBy: row?.updated_by || null });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get("/api/tracker", async (_req, res) => {
  try {
    try {
      const sheetData = await trackerSheets.readTracker(BASE);
      if (sheetData.enabled) {
        const now = new Date().toISOString();
        db.prepare(
          `INSERT INTO app_state (key, value, updated_by, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`,
        ).run("tracker_rows", JSON.stringify(sheetData.rows), "google-sheets", now);
        db.prepare(
          `INSERT INTO app_state (key, value, updated_by, updated_at)
          VALUES (?, ?, ?, ?)
          ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`,
        ).run("tracker_sheet_meta", JSON.stringify({ spreadsheetId: sheetData.spreadsheetId, tabs: sheetData.tabs.map(tab => tab.title) }), "google-sheets", now);
        return res.json({
          ok: true,
          rows: sheetData.rows,
          updatedAt: now,
          updatedBy: "google-sheets",
          storage: "google-sheets",
          sheetTabs: sheetData.tabs.map(tab => tab.title),
        });
      }
    } catch (sheetErr) {
      console.warn("tracker google sheets read failed:", sheetErr.message);
    }
    const row = db
      .prepare(
        "SELECT value, updated_at, updated_by FROM app_state WHERE key = ?",
      )
      .get("tracker_rows");
    let rows = [];
    if (row?.value) {
      try {
        const parsed = JSON.parse(row.value);
        rows = Array.isArray(parsed) ? parsed : [];
      } catch {
        rows = [];
      }
    }
    res.json({
      ok: true,
      rows,
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
      storage: "server",
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ── Error Monitoring ─────────────────────────────────────────────────
// Reads grafana-errors JSONL runs (one JSON object per line, appended per
// collector run) and returns them newest-first. UI derives KPI/trend/alerts.
const MONITORING_DIR = path.join(BASE, "monitoring", "grafana-errors");
// eslint-disable-next-line no-control-regex
const ANSI = /(?:\u001b|\\u001b|\\x1b)\[[0-9;]*[A-Za-z]?/g;
function parseCategory(key) {
  const clean = key.replace(ANSI, "");
  const parts = clean.split(" | ");
  const service = (parts[0] || "?").trim();
  const ctx = (parts[1] || "-").trim();
  const message = (parts.slice(2).join(" | ") || "").trim();
  return { service, ctx: ctx === "-" ? "" : ctx, message };
}
app.get("/api/monitoring/errors", (_req, res) => {
  try {
    if (!fs.existsSync(MONITORING_DIR)) return res.json({ ok: true, runs: [] });
    const days = fs
      .readdirSync(MONITORING_DIR)
      .filter((f) => /^\d{4}-\d{2}-\d{2}\.jsonl$/.test(f))
      .sort(); // ascending by date
    const runs = [];
    // ponytail: one row per pull, so reading all day-files is still cheap enough.
    for (const day of days) {
      const raw = fs.readFileSync(path.join(MONITORING_DIR, day), "utf8");
      for (const line of raw.split("\n")) {
        if (!line.trim()) continue;
        let rec;
        try {
          rec = JSON.parse(line);
        } catch {
          continue;
        }
        const categories = Object.entries(rec.categories || {}).map(
          ([key, count]) => ({ ...parseCategory(key), count }),
        );
        runs.push({
          ts: rec.ts,
          windowMinutes: rec.window_min,
          totalErrors: rec.total,
          truncated: !!rec.truncated,
          categories,
        });
      }
    }
    runs.sort((a, b) => (a.ts < b.ts ? 1 : -1)); // newest first
    res.json({ ok: true, runs });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get("/api/tracker/source", async (_req, res) => {
  try {
    res.json(await trackerSheets.status(BASE));
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.get("/api/tracker/source/folders", async (_req, res) => {
  try {
    res.json(await trackerSheets.listTrackerFolders(BASE));
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.put("/api/tracker/source/folder", async (req, res) => {
  try {
    res.json(trackerSheets.saveTrackerFolder(BASE, req.body || {}));
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.get("/api/tracker/source/files", async (_req, res) => {
  try {
    res.json(await trackerSheets.listSpreadsheetsInScope(BASE));
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.get("/api/tracker/source/tabs", async (req, res) => {
  try {
    const spreadsheetId = trackerSheets.spreadsheetIdFromUrl(req.query.spreadsheetId || '');
    if (!spreadsheetId) return res.status(400).json({ ok: false, error: 'spreadsheetId required' });
    res.json(await trackerSheets.listSheetTabs(BASE, spreadsheetId));
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.put("/api/tracker/source", async (req, res) => {
  try {
    const saved = await trackerSheets.pickSpreadsheet(BASE, req.body || {});
    res.json({ ok: true, ...saved });
  } catch (e) {
    res.status(e.status || 500).json({ ok: false, error: e.message });
  }
});

app.put("/api/tracker", async (req, res) => {
  const { rows, updatedBy } = req.body || {};
  if (!Array.isArray(rows))
    return res.status(400).json({ ok: false, error: "rows must be array" });
  try {
    try {
      const sheetData = await trackerSheets.saveTracker(BASE, rows);
      const now = new Date().toISOString();
      db.prepare(
        `INSERT INTO app_state (key, value, updated_by, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`,
      ).run("tracker_rows", JSON.stringify(sheetData.rows), String(updatedBy || "google-sheets"), now);
      db.prepare(
        `INSERT INTO app_state (key, value, updated_by, updated_at)
        VALUES (?, ?, ?, ?)
        ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=excluded.updated_at`,
      ).run("tracker_sheet_meta", JSON.stringify({ spreadsheetId: sheetData.spreadsheetId, tabs: sheetData.tabs.map(tab => tab.title) }), String(updatedBy || "google-sheets"), now);
      return res.json({
        ok: true,
        updatedAt: now,
        updatedBy: String(updatedBy || "google-sheets"),
        storage: "google-sheets",
        sheetTabs: sheetData.tabs.map(tab => tab.title),
      });
    } catch (sheetErr) {
      console.warn("tracker google sheets save failed:", sheetErr.message);
    }
    db.prepare(
      `INSERT INTO app_state (key, value, updated_by, updated_at)
      VALUES (?, ?, ?, datetime('now'))
      ON CONFLICT(key) DO UPDATE SET value=excluded.value, updated_by=excluded.updated_by, updated_at=datetime('now')`,
    ).run("tracker_rows", JSON.stringify(rows), String(updatedBy || "user"));
    const row = db
      .prepare("SELECT updated_at, updated_by FROM app_state WHERE key = ?")
      .get("tracker_rows");
    res.json({
      ok: true,
      updatedAt: row?.updated_at || null,
      updatedBy: row?.updated_by || null,
      storage: "server",
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ─── API: FILES ──────────────────────────────────────────────────────────────
// Single source of truth for sidebar sections — both /api/files and the file
// watcher read this, so a new section folder is auto-served AND auto-watched.
const SECTIONS = [
  { id: "test", folderName: "Test", label: "Test Cases", color: "#60a5fa" },
  { id: "prd", folderName: "PRD", label: "PRD", color: "#a78bfa" },
  { id: "brd", folderName: "BRD", label: "BRD", color: "#f9a8d4" },
  { id: "assessments", folderName: "Assessments", label: "Assessments", color: "#34d399" },
  { id: "feature", folderName: "Feature List", label: "Feature List", color: "#fbbf24" },
  { id: "incident-report", folderName: "incident report", label: "Incident Report", color: "#f87171" },
  { id: "summary", folderName: "summary", label: "Summary", color: "#38bdf8" },
  { id: "release-notes", folderName: "Release notes", label: "Release Notes", color: "#fb923c" },
  { id: "uat", folderName: "UAT", label: "UAT", color: "#c084fc" },
  { id: "presentation", folderName: "presentation", label: "Presentation", color: "#f59e0b" },
];
app.get("/api/files", (_req, res) => {
  const result = SECTIONS.map((s) => {
    const dir = path.join(BASE, s.folderName);
    return { ...s, tree: fs.existsSync(dir) ? walkDir(dir, s.folderName) : [] };
  });
  res.json(result);
});

// PRD author classification — scans first 500 chars for "Product Manager" field
app.get("/api/prd/authors", (_req, res) => {
  const prdDir = path.join(BASE, "PRD");
  const groups = { yusril: [], dany: [], collab: [], unknown: [] };
  function walk(dir, rel) {
    if (!fs.existsSync(dir)) return;
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      const abs = path.join(dir, ent.name);
      const relPath = rel ? rel + "/" + ent.name : ent.name;
      if (ent.isDirectory()) { walk(abs, relPath); continue; }
      if (!ent.name.endsWith(".md")) continue;
      try {
        const head = fs.readFileSync(abs, "utf8").slice(0, 500).toLowerCase();
        const hasY = head.includes("yusril") || head.includes("ibnu");
        const hasD = head.includes("dany") || head.includes("hermes");
        const node = { name: ent.name, path: "PRD/" + relPath };
        if (hasY && hasD) groups.collab.push(node);
        else if (hasY) groups.yusril.push(node);
        else if (hasD) groups.dany.push(node);
        else groups.unknown.push(node);
      } catch {}
    }
  }
  walk(prdDir, "");
  res.json(groups);
});

app.get("/api/files/content", (req, res) => {
  try {
    const fp = safePath(req.query.path || "");
    if (!fs.existsSync(fp)) return res.status(404).json({ error: "Not found" });
    if (/\.pptx$/i.test(fp)) {
      return res.status(400).json({ error: "Binary file. Use /api/files/open for download/open." });
    }
    res.type("text/plain").send(fs.readFileSync(fp, "utf8"));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.get("/api/files/open", (req, res) => {
  try {
    const fp = safePath(req.query.path || "");
    if (!fs.existsSync(fp)) return res.status(404).json({ error: "Not found" });
    res.sendFile(fp, {
      headers: {
        "Content-Disposition": `inline; filename="${path.basename(fp).replace(/"/g, "")}"`,
      },
    });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.put("/api/files/content", (req, res) => {
  try {
    const fp = safePath(req.query.path || "");
    fs.mkdirSync(path.dirname(fp), { recursive: true });
    fs.writeFileSync(fp, req.body.content || "", "utf8");
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Create a folder (collection) from the dashboard
app.post("/api/files/mkdir", (req, res) => {
  try {
    const dir = safePath((req.body && req.body.path) || "");
    fs.mkdirSync(dir, { recursive: true });
    broadcastTreeChange();
    res.json({ ok: true });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// ─── Sidebar tree live updates (SSE) ─────────────────────────────────────────
const treeClients = new Set();
function broadcastTreeChange() {
  for (const r of treeClients) {
    try {
      r.write("data: change\n\n");
    } catch {}
  }
}
app.get("/api/files/events", (req, res) => {
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();
  res.write("retry: 3000\n\n");
  treeClients.add(res);
  req.on("close", () => treeClients.delete(res));
});

// ─── API: OPENPROJECT DASHBOARD ─────────────────────────────────────────────
app.get("/api/dashboard/openproject/meta", async (req, res) => {
  try {
    const projectId = toIntOrNull(req.query.projectId) || 7;
    const [versions, statuses, types, priorities] = await Promise.all([
      fetchOpenProjectCollection(
        `/api/v3/projects/${projectId}/versions?pageSize=100`,
        "versions",
      ),
      fetchOpenProjectCollection("/api/v3/statuses?pageSize=200", "statuses"),
      fetchOpenProjectCollection("/api/v3/types?pageSize=100", "types"),
      fetchOpenProjectCollection(
        "/api/v3/priorities?pageSize=100",
        "priorities",
      ),
    ]);
    res.json({
      ok: true,
      projectId,
      versions: versions.map((v) => ({
        id: v.id,
        name: v.name,
        status: v.status || "",
        startDate: v.startDate || null,
        endDate: v.endDate || null,
      })),
      statuses: statuses.map((s) => ({
        id: s.id,
        name: s.name,
        color: s.color || "",
        isClosed: !!s.isClosed,
      })),
      types: types.map((t) => ({
        id: t.id,
        name: t.name,
        color: t.color || "",
        isMilestone: !!t.isMilestone,
      })),
      priorities: priorities.map((p) => ({
        id: p.id,
        name: p.name,
        color: p.color || "",
      })),
      assignees: [],
      assigneeNote:
        "OpenProject users endpoint unauthorized for current token; assignee filter stays free-text ID for now.",
      sortOptions: [
        { value: "updatedAt:desc", label: "Updated terbaru" },
        { value: "updatedAt:asc", label: "Updated terlama" },
        { value: "createdAt:desc", label: "Created terbaru" },
        { value: "subject:asc", label: "Subject A-Z" },
        { value: "priority:desc", label: "Priority tinggi" },
        { value: "manualSort:asc", label: "Manual order" },
      ],
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.get("/api/dashboard/openproject/work-packages", async (req, res) => {
  try {
    const pageSize = Math.min(
      Math.max(Number(req.query.pageSize) || 50, 1),
      200,
    );
    const page = Math.max(Number(req.query.page) || 1, 1);
    const offset = (page - 1) * pageSize;
    const filters = buildOpenProjectWpFilters(req.query);
    // One cached aggregate fetch serves BOTH the paged slice and the full list:
    // the old code fetched page 1 separately with identical filters+sort (redundant
    // round-trip), and the paged slice below is equivalent to that OP query.
    const aggregate = await fetchAllOpenProjectWorkPackagesCached(filters, req.query.sort);
    // Optional: lampirkan kontributor timesheet per WP (hanya saat tracker minta).
    // Clone row objects supaya TIDAK mencemari aggregate cache yang dipakai roadmap/planner.
    let outRows = aggregate.rows;
    if (String(req.query.withTimesheet) === "1") {
      try {
        const tsMap = await fetchTimeEntriesByWp(toIntOrNull(req.query.projectId) || 7);
        outRows = aggregate.rows.map((wp) => ({ ...wp, timesheetUsers: tsMap[wp.id] || [] }));
      } catch (e) {
        // timesheet opsional — jangan gagalkan fetch WP kalau time_entries error
        outRows = aggregate.rows.map((wp) => ({ ...wp, timesheetUsers: [] }));
      }
    }
    const rows = outRows.slice(offset, offset + pageSize);
    const summaryRows = outRows;
    const summary = {
      total: aggregate.total,
      byStatus: Object.values(
        summaryRows.reduce((acc, row) => {
          const key = row.statusName || "Unknown";
          acc[key] = acc[key] || { key, count: 0 };
          acc[key].count += 1;
          return acc;
        }, {}),
      ),
      byType: Object.values(
        summaryRows.reduce((acc, row) => {
          const key = row.typeName || "Unknown";
          acc[key] = acc[key] || { key, count: 0 };
          acc[key].count += 1;
          return acc;
        }, {}),
      ),
      byPriority: Object.values(
        summaryRows.reduce((acc, row) => {
          const key = row.priorityName || "Unknown";
          acc[key] = acc[key] || { key, count: 0 };
          acc[key].count += 1;
          return acc;
        }, {}),
      ),
    };
    res.json({
      ok: true,
      projectId: toIntOrNull(req.query.projectId) || 7,
      versionIds: String(req.query.versionIds || req.query.versionId || "")
        .split(",")
        .map((v) => toIntOrNull(v))
        .filter((v) => Number.isFinite(v) && v > 0),
      page,
      pageSize,
      total: aggregate.total,
      count: rows.length,
      workPackages: rows,
      allWorkPackages: outRows,
      summary,
    });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Single work package by ID — used by roadmap row → OpenProject link.
app.get("/api/dashboard/openproject/work-package/:id", async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "invalid id" });
    const wp = await openProjectRequest(`/api/v3/work_packages/${id}`);
    res.json({ ok: true, workPackage: normalizeWorkPackage(wp) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Write-back: subject + priority only. Roadmap edits → OpenProject.
app.patch("/api/dashboard/openproject/work-package/:id", async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "invalid id" });
    // lockVersion must be read immediately before the write (optimistic lock).
    const current = await openProjectRequest(`/api/v3/work_packages/${id}`);
    const body = { lockVersion: current.lockVersion };
    const links = {};
    if (typeof req.body.subject === "string" && req.body.subject.trim())
      body.subject = req.body.subject.trim();
    // description: full replacement (frontend prepends its managed roadmap-meta block).
    if (typeof req.body.description === "string")
      body.description = { raw: req.body.description };
    const priorityId = toIntOrNull(req.body.priorityId);
    if (priorityId) links.priority = { href: `/api/v3/priorities/${priorityId}` };
    const statusId = toIntOrNull(req.body.statusId);
    if (statusId) links.status = { href: `/api/v3/statuses/${statusId}` };
    const typeId = toIntOrNull(req.body.typeId);
    if (typeId) links.type = { href: `/api/v3/types/${typeId}` };
    // assignee / responsible: id or explicit null to clear. ("" / undefined = leave unchanged)
    if (req.body.assigneeId !== undefined)
      links.assignee = toIntOrNull(req.body.assigneeId) ? { href: `/api/v3/users/${toIntOrNull(req.body.assigneeId)}` } : { href: null };
    if (req.body.responsibleId !== undefined)
      links.responsible = toIntOrNull(req.body.responsibleId) ? { href: `/api/v3/users/${toIntOrNull(req.body.responsibleId)}` } : { href: null };
    if (req.body.versionId !== undefined)
      links.version = toIntOrNull(req.body.versionId) ? { href: `/api/v3/versions/${toIntOrNull(req.body.versionId)}` } : { href: null };
    // parentId: re-parent WP, or explicit null to detach. ("" / undefined = leave unchanged)
    if (req.body.parentId !== undefined)
      links.parent = toIntOrNull(req.body.parentId) ? { href: `/api/v3/work_packages/${toIntOrNull(req.body.parentId)}` } : { href: null };
    // ponytail: customField3 = QA Assignee (multi-user)
    if (Array.isArray(req.body.qaAssigneeIds))
      links.customField3 = req.body.qaAssigneeIds.map(id => ({ href: `/api/v3/users/${id}` }));
    if (Object.keys(links).length) body._links = links;
    // startDate / dueDate: ISO "YYYY-MM-DD" to set, explicit null to clear. ("" / undefined = leave unchanged)
    // Milestone-aware: OP milestones are a SINGLE point — start MUST equal finish (else 422
    // "Finish date is not on start date, although this is required for milestones"). The roadmap
    // assigns a week SPAN to every WP regardless of type, so collapse a milestone's span to one date:
    // use dueDate (the roadmap "target"/end) as the single milestone date, falling back to startDate.
    const isMilestone = (current._links?.type?.title || "") === "Milestone";
    let sd = req.body.startDate !== undefined ? (req.body.startDate ? String(req.body.startDate) : null) : undefined;
    let dd = req.body.dueDate !== undefined ? (req.body.dueDate ? String(req.body.dueDate) : null) : undefined;
    if (isMilestone && (sd !== undefined || dd !== undefined)) {
      // single point: prefer an explicit due/end, else start. When either is provided, set BOTH equal.
      const point = (dd !== undefined ? dd : undefined) ?? (sd !== undefined ? sd : undefined) ?? null;
      sd = point; dd = point;
    }
    if (sd !== undefined) body.startDate = sd;
    if (dd !== undefined) body.dueDate = dd;
    const pctDone = toIntOrNull(req.body.percentageDone);
    if (pctDone != null) body.percentageDone = Math.min(100, Math.max(0, pctDone));
    // estimatedTime: ISO8601 duration string ("PT35H") to set, explicit null/"" to clear. (undefined = leave unchanged)
    // Roadmap sends dev+qa total hours as "PT<N>H". OP stores it as the WP's own estimate; parent WPs roll up
    // derivedEstimatedTime from children automatically, so only leaf WPs should ever receive this (enforced client-side).
    if (req.body.estimatedTime !== undefined)
      body.estimatedTime = req.body.estimatedTime ? String(req.body.estimatedTime) : null;
    if (Object.keys(body).length < 2)
      return res.status(400).json({ ok: false, error: "nothing to update" });
    const updated = await openProjectRequest(`/api/v3/work_packages/${id}`, {
      method: "PATCH",
      body,
    });
    res.json({ ok: true, workPackage: normalizeWorkPackage(updated) });
  } catch (e) {
    // 409 = optimistic-lock conflict → genuinely retryable (refetch lockVersion + retry).
    // 422 = PropertyConstraintViolation (e.g. milestone start≠finish, invalid date) → NOT retryable;
    //       surface OP's real message so the cause is actionable instead of a misleading "retry".
    const is409 = /\b409\b/.test(e.message);
    const is422 = /\b422\b/.test(e.message);
    if (is409) {
      res.status(409).json({ ok: false, error: "work package changed in OpenProject — refetch and retry: " + e.message });
    } else if (is422) {
      res.status(422).json({ ok: false, error: "OpenProject rejected the update (constraint violation): " + e.message });
    } else {
      res.status(500).json({ ok: false, error: e.message });
    }
  }
});

// Create work package in OpenProject. Roadmap "Push to OP" flow.
app.post("/api/dashboard/openproject/work-package", async (req, res) => {
  try {
    const subject = String(req.body.subject || "").trim();
    if (!subject) return res.status(400).json({ ok: false, error: "subject required" });
    const projectId = toIntOrNull(req.body.projectId) || 7;
    const body = {
      subject,
      _links: {
        project: { href: `/api/v3/projects/${projectId}` },
        type: { href: `/api/v3/types/${toIntOrNull(req.body.typeId) || 1}` },
        status: { href: `/api/v3/statuses/${toIntOrNull(req.body.statusId) || 1}` },
      },
    };
    const priorityId = toIntOrNull(req.body.priorityId);
    if (priorityId) body._links.priority = { href: `/api/v3/priorities/${priorityId}` };
    if (typeof req.body.description === "string") body.description = { raw: req.body.description };
    const assigneeId = toIntOrNull(req.body.assigneeId);
    if (assigneeId) body._links.assignee = { href: `/api/v3/users/${assigneeId}` };
    const responsibleId = toIntOrNull(req.body.responsibleId);
    if (responsibleId) body._links.responsible = { href: `/api/v3/users/${responsibleId}` };
    const versionId = toIntOrNull(req.body.versionId);
    if (versionId) body._links.version = { href: `/api/v3/versions/${versionId}` };
    // parentId → parent-child WP hierarchy (Feature child of Milestone). Roadmap v2 breakdown.
    const parentId = toIntOrNull(req.body.parentId);
    if (parentId) body._links.parent = { href: `/api/v3/work_packages/${parentId}` };
    // ponytail: customField3 = QA Assignee (multi-user)
    if (Array.isArray(req.body.qaAssigneeIds))
      body._links.customField3 = req.body.qaAssigneeIds.map(id => ({ href: `/api/v3/users/${id}` }));
    const pctDone = toIntOrNull(req.body.percentageDone);
    if (pctDone != null) body.percentageDone = Math.min(100, Math.max(0, pctDone));
    const created = await openProjectRequest("/api/v3/work_packages", {
      method: "POST",
      body,
    });
    res.json({ ok: true, workPackage: normalizeWorkPackage(created) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Delete a work package. Used by roadmap to remove test/garbage WPs. Hard delete via OP API.
app.delete("/api/dashboard/openproject/work-package/:id", async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "invalid id" });
    await openProjectRequest(`/api/v3/work_packages/${id}`, { method: "DELETE" });
    res.json({ ok: true, id });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ─── Tracker history: tiap Export HTML otomatis jadi history ──
// File HTML penuh → "export report/"; metadata + summary ringkas → DB (buat compare delta).
const EXPORT_REPORT_DIR = path.join(BASE, "export report");
db.exec(`
  CREATE TABLE IF NOT EXISTS tracker_history (
    id          TEXT PRIMARY KEY,
    ts          INTEGER NOT NULL,
    label       TEXT,
    version     TEXT,
    period      TEXT,
    mode        TEXT,
    summary     TEXT,       -- JSON: { n, pct, done, est, spent, cats:{slug:{n,pct,done,prog,hold}} }
    wps         TEXT,       -- JSON: [{id,subject,statusId}] ringkas untuk status-change diff
    html_file   TEXT        -- path relatif terhadap BASE
  )
`);
const histMeta = (r) => ({
  id: r.id, ts: r.ts, label: r.label, version: r.version,
  period: r.period, mode: r.mode,
  summary: r.summary ? JSON.parse(r.summary) : null,
  htmlFile: r.html_file,
});
const slugify = (s) => String(s || "").replace(/[^\w.-]+/g, "_").slice(0, 60);

app.get("/api/dashboard/tracker-history", (req, res) => {
  try {
    const id = req.query.id;
    if (id) {
      const r = db.prepare("SELECT * FROM tracker_history WHERE id = ?").get(String(id));
      if (!r) return res.status(404).json({ ok: false, error: "not found" });
      return res.json({ ok: true, entry: { ...histMeta(r), wps: r.wps ? JSON.parse(r.wps) : [] } });
    }
    const rows = db.prepare("SELECT id, ts, label, version, period, mode, summary, html_file FROM tracker_history ORDER BY ts DESC").all();
    res.json({ ok: true, history: rows.map(histMeta) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Serve the saved HTML artifact (buka di tab baru dari History panel)
app.get("/api/dashboard/tracker-history/:id/html", (req, res) => {
  try {
    const r = db.prepare("SELECT html_file FROM tracker_history WHERE id = ?").get(String(req.params.id));
    if (!r || !r.html_file) return res.status(404).send("not found");
    const abs = path.join(BASE, r.html_file);
    if (!abs.startsWith(BASE) || !fs.existsSync(abs)) return res.status(404).send("file missing");
    res.sendFile(abs);
  } catch (e) {
    res.status(500).send(e.message);
  }
});

app.post("/api/dashboard/tracker-history", (req, res) => {
  try {
    const b = req.body || {};
    if (typeof b.html !== "string" || !b.html.length) return res.status(400).json({ ok: false, error: "html required" });
    const ts = Date.now();
    const id = "hist_" + ts + "_" + Math.random().toString(36).slice(2, 7);
    const label = String(b.label || "").slice(0, 160) || new Date(ts).toLocaleString("id-ID");
    fs.mkdirSync(EXPORT_REPORT_DIR, { recursive: true });
    const fname = "tracker-" + new Date(ts).toISOString().slice(0, 19).replace(/[:T]/g, "-") + "-" + (slugify(b.version) || "export") + ".html";
    const abs = path.join(EXPORT_REPORT_DIR, fname);
    fs.writeFileSync(abs, b.html, "utf8");
    const rel = path.relative(BASE, abs).replace(/\\/g, "/");
    db.prepare(
      "INSERT INTO tracker_history (id, ts, label, version, period, mode, summary, wps, html_file) VALUES (?,?,?,?,?,?,?,?,?)"
    ).run(
      id, ts, label, String(b.version || ""), String(b.period || ""), String(b.mode || ""),
      b.summary ? JSON.stringify(b.summary) : null,
      Array.isArray(b.wps) ? JSON.stringify(b.wps.slice(0, 3000)) : null,
      rel
    );
    res.json({ ok: true, entry: histMeta({ id, ts, label, version: b.version || "", period: b.period || "", mode: b.mode || "", summary: b.summary ? JSON.stringify(b.summary) : null, html_file: rel }) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

app.delete("/api/dashboard/tracker-history/:id", (req, res) => {
  try {
    const r = db.prepare("SELECT html_file FROM tracker_history WHERE id = ?").get(String(req.params.id));
    if (!r) return res.status(404).json({ ok: false, error: "not found" });
    const delFile = String(req.query.withFile) === "1";
    db.prepare("DELETE FROM tracker_history WHERE id = ?").run(String(req.params.id));
    if (delFile && r.html_file) {
      const abs = path.join(BASE, r.html_file);
      if (abs.startsWith(BASE)) { try { fs.rmSync(abs, { force: true }); } catch {} }
    }
    res.json({ ok: true, id: req.params.id });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ── OP relations (Roadmap v2 dependency / breakdown linkage) ──
// OP v3 relation types: relates, duplicates, duplicated, blocks, blocked, precedes,
// follows, includes, partof, requires, required. "follows" = this WP follows (depends on) `to`.
const OP_RELATION_TYPES = new Set([
  "relates", "duplicates", "duplicated", "blocks", "blocked",
  "precedes", "follows", "includes", "partof", "requires", "required",
]);

function normalizeRelation(r) {
  if (!r) return null;
  const fromHref = r._links?.from?.href || "";
  const toHref = r._links?.to?.href || "";
  const idFrom = (fromHref.match(/(\d+)$/) || [])[1];
  const idTo = (toHref.match(/(\d+)$/) || [])[1];
  return {
    id: r.id,
    type: r.type || r._links?.type?.href?.split("/").pop() || "relates",
    reverseType: r.reverseType || null,
    description: r.description || "",
    fromId: idFrom ? Number(idFrom) : null,
    toId: idTo ? Number(idTo) : null,
    fromName: r._links?.from?.title || "",
    toName: r._links?.to?.title || "",
  };
}

// List relations for a work package.
app.get("/api/dashboard/openproject/work-package/:id/relations", async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    if (!id) return res.status(400).json({ ok: false, error: "invalid id" });
    // OP deprecated /work_packages/:id/relations (308) → use /relations with involved filter.
    const filters = encodeURIComponent(JSON.stringify([{ involved: { operator: "=", values: [String(id)] } }]));
    const data = await openProjectRequest(`/api/v3/relations?filters=${filters}&pageSize=100`);
    const els = Array.isArray(data._embedded?.elements) ? data._embedded.elements : [];
    res.json({ ok: true, relations: els.map(normalizeRelation).filter(Boolean) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message, relations: [] });
  }
});

// Bulk: ALL relations across the instance (paginated). Roadmap prefetches this once
// to render a per-row dependency badge without one fetch per WP.
app.get("/api/dashboard/openproject/relations/all", async (req, res) => {
  try {
    const out = [];
    let offset = 1; // OP v3 offset = 1-based page number
    const pageSize = 200;
    let total = Infinity;
    // hard cap at 50 pages (10k relations) as a safety net
    for (let page = 0; page < 50 && out.length < total; page++, offset++) {
      const data = await openProjectRequest(
        `/api/v3/relations?offset=${offset}&pageSize=${pageSize}`
      );
      total = typeof data.total === "number" ? data.total : out.length;
      const els = Array.isArray(data._embedded?.elements) ? data._embedded.elements : [];
      if (!els.length) break;
      for (const el of els) {
        const n = normalizeRelation(el);
        if (n) out.push(n);
      }
    }
    res.json({ ok: true, relations: out, total: out.length });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message, relations: [] });
  }
});

// Create a relation FROM :id TO toId with a given type (default "relates").
app.post("/api/dashboard/openproject/work-package/:id/relations", async (req, res) => {
  try {
    const id = toIntOrNull(req.params.id);
    const toId = toIntOrNull(req.body.toId);
    const type = String(req.body.type || "relates").trim().toLowerCase();
    if (!id || !toId) return res.status(400).json({ ok: false, error: "id and toId required" });
    if (id === toId) return res.status(400).json({ ok: false, error: "cannot relate a WP to itself" });
    if (!OP_RELATION_TYPES.has(type)) return res.status(400).json({ ok: false, error: `invalid relation type: ${type}` });
    const body = {
      type,
      _links: { to: { href: `/api/v3/work_packages/${toId}` } },
    };
    if (typeof req.body.description === "string" && req.body.description.trim())
      body.description = req.body.description.trim();
    const created = await openProjectRequest(`/api/v3/work_packages/${id}/relations`, {
      method: "POST",
      body,
    });
    res.json({ ok: true, relation: normalizeRelation(created) });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// Delete a relation by its relation id.
app.delete("/api/dashboard/openproject/relation/:relId", async (req, res) => {
  try {
    const relId = toIntOrNull(req.params.relId);
    if (!relId) return res.status(400).json({ ok: false, error: "invalid relId" });
    await openProjectRequest(`/api/v3/relations/${relId}`, { method: "DELETE" });
    res.json({ ok: true, id: relId });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});


// Available assignees for the project (users assignable to work packages).
// The flat /users endpoint is unauthorized for this token; available_assignees usually is not.
app.get("/api/dashboard/openproject/available-assignees", async (req, res) => {
  try {
    const projectId = toIntOrNull(req.query.projectId) || 7;
    const data = await openProjectRequest(
      `/api/v3/projects/${projectId}/available_assignees?pageSize=200`,
    );
    const els = Array.isArray(data._embedded?.elements) ? data._embedded.elements : [];
    res.json({ ok: true, assignees: els.map((u) => ({ id: u.id, name: u.name || "", email: u.email || "" })) });
  } catch (e) {
    res.json({ ok: false, error: e.message, assignees: [] });
  }
});

// Project versions (milestones/sprints) for the Push to OP form.
app.get("/api/dashboard/openproject/versions", async (req, res) => {
  try {
    const projectId = toIntOrNull(req.query.projectId) || 7;
    const data = await openProjectRequest(`/api/v3/projects/${projectId}/versions?pageSize=200`);
    const els = Array.isArray(data._embedded?.elements) ? data._embedded.elements : [];
    res.json({ ok: true, versions: els.map((v) => ({ id: v.id, name: v.name || "", status: v.status || "" })) });
  } catch (e) {
    res.json({ ok: false, error: e.message, versions: [] });
  }
});

// Search work packages by title (subject) or numeric ID.
app.get("/api/dashboard/openproject/search", async (req, res) => {
  try {
    const q = String(req.query.q || "").trim();
    if (!q) return res.json({ ok: true, results: [] });
    const projectId = toIntOrNull(req.query.projectId) || 7;
    let results;
    if (/^\d+$/.test(q)) {
      try {
        const wp = await openProjectRequest(`/api/v3/work_packages/${q}`);
        results = [normalizeWorkPackage(wp)];
      } catch { results = []; }
    } else {
      const filters = JSON.stringify([
        { project: { operator: "=", values: [String(projectId)] } },
        { subject: { operator: "~", values: [q] } },
      ]);
      const sort = JSON.stringify([["updatedAt", "desc"]]);
      const data = await openProjectRequest(
        `/api/v3/work_packages?pageSize=15&filters=${encodeURIComponent(filters)}&sortBy=${encodeURIComponent(sort)}`
      );
      results = Array.isArray(data._embedded?.elements)
        ? data._embedded.elements.map(normalizeWorkPackage)
        : [];
    }
    res.json({ ok: true, results });
  } catch (e) {
    res.status(500).json({ ok: false, error: e.message });
  }
});

// ─── API: HERMES (roadmap review — spawn oneshot, localhost-only) ────────────
// POST /api/hermes {prompt} → runs `hermes chat --oneshot`, returns its stdout.
// Localhost-only: this executes an agent on the host machine, never expose to LAN.
app.post("/api/hermes", (req, res) => {
  const ip = (req.ip || req.connection?.remoteAddress || "").replace("::ffff:", "");
  const loopback = ip === "127.0.0.1" || ip === "::1" || ip.startsWith("127.");
  if (!loopback) return res.status(403).json({ error: "hermes hanya dari localhost", ip });
  const prompt = String(req.body?.prompt || "").trim();
  if (!prompt) return res.status(400).json({ error: "prompt kosong" });
  // --query-file '-' reads stdin verbatim → no shell interpolation of the prompt.
  const child = spawn("hermes", ["chat", "--query-file", "-", "--oneshot", "-Q"], {
    cwd: BASE,
    shell: false,
  });
  let out = "", err = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.on("error", (e) => res.status(500).json({ error: e.message }));
  child.on("close", (code) =>
    res.json({ ok: code === 0, code, output: out.replace(/^session_id:[^\n]*\n/, ""), stderr: err }),
  );
  child.stdin.end(prompt);
});
// ponytail: buffered oneshot; add SSE streaming when reviews get long enough to watch live.

// ─── API: ESTIMATE (roadmap WP effort — Hermes grep BE+FE repo, classify, estimate hours) ──
// POST /api/dashboard/estimate {id, subject, description, area, category, typeName}
//   → runs hermes oneshot that: (1) classifies update-existing vs fitur-baru by grepping the
//     real BE+FE repos, (2) measures blast radius OR finds analogs + researches, (3) returns
//     jam-orang dev/qa + confidence + evidence file paths. Output = structured JSON draft.
// Localhost-only. Draft is advisory — the UI stores it as an overridable overlay.
// Repo paths are resolved relative to BASE (PRDanalisis). BE/FE are sibling desktop repos.
const EST_BE_REPO = path.resolve(BASE, "..", "BE satuinbox", "omnichannel-satuinbox-be");
const EST_FE_REPO = path.resolve(BASE, "..", "FE satuinbox", "omnichannel-satuinbox-fe");
function buildEstimatePrompt(t) {
  const beOk = fs.existsSync(EST_BE_REPO), feOk = fs.existsSync(EST_FE_REPO);
  return [
    "Kamu estimator engineering SatuInbox. Hitung estimasi effort sebuah work package berbasis DATA REAL dari repo, bukan tebakan.",
    "",
    "## Work package",
    `- OP id: ${t.id || "-"}`,
    `- Type: ${t.typeName || "-"}`,
    `- Subject: ${t.subject || "-"}`,
    `- Area/Category: ${[t.area, t.category].filter(Boolean).join(" / ") || "-"}`,
    `- Description:\n${(t.description || "-").slice(0, 4000)}`,
    "",
    "## Repo yang BOLEH kamu baca (grep/read, JANGAN tulis apapun)",
    beOk ? `- BE (NestJS, 20 microservices): ${EST_BE_REPO}` : "- BE: TIDAK ADA di disk (lewati, catat di assumptions)",
    feOk ? `- FE (Next.js/React): ${EST_FE_REPO}  (SCOPE ke apps/ + packages/*/src, EXCLUDE node_modules)` : "- FE: TIDAK ADA di disk (lewati, catat di assumptions)",
    "",
    "## Langkah WAJIB",
    "1. KLASIFIKASI update-existing vs fitur-baru: grep BE+FE pakai keyword dari subject/area/description (nama service, module, component, endpoint).",
    "   - match kuat (file/service/component ketemu) → 'update' . no/lemah match → 'new'. Beri confidence low|medium|high + alasan.",
    "2a. Jika 'update': ukur blast radius REAL — daftar file tersentuh, jumlah call-site, ada/tidak test existing. Turunkan jam dev + jam QA dari ukuran nyata itu.",
    "2b. Jika 'new': cari fitur ANALOG yang sudah ada di repo sbagai baseline. Jika benar-benar baru, boleh web research pola implementasi (WAJIB sitasi URL). Turunkan jam dev + jam QA + asumsi.",
    "3. Unit = JAM-ORANG (OP workday 8 jam). dev & qa TERPISAH. JANGAN pakai rumus LOC→jam mentah; LOC hanya sinyal blast-radius.",
    "4. evidence[] WAJIB berisi path file repo yang jadi dasar (relatif ke repo). Tanpa evidence, confidence=low.",
    "",
    "## Output — HANYA satu blok JSON, tanpa teks lain, format persis:",
    '{"category":"update|new","confidence":"low|medium|high","devHours":<number>,"qaHours":<number>,',
    '"evidence":["repo/path/file.ts", "..."],"analogs":["..."],"reasoning":"<2-4 kalimat ringkas Indonesia>",',
    '"assumptions":["..."],"researchCited":["https://..."]}',
    "Jika tak bisa estimasi, isi devHours/qaHours null dan jelaskan di reasoning. Bahasa Indonesia, ringkas.",
  ].join("\n");
}
app.post("/api/dashboard/estimate", (req, res) => {
  // Boleh dipicu dari remote/LAN (bukan loopback-only lagi): agent Hermes tetap
  // SPAWN di mesin host (grep repo BE+FE lokal), hanya triggernya dari remote.
  // Lock in-flight `_estimateRunning` di bawah tetap mencegah concurrent spawn.
  const t = req.body || {};
  if (!String(t.subject || "").trim() && !String(t.description || "").trim())
    return res.status(400).json({ ok: false, error: "subject/description kosong — tak bisa estimasi" });
  // in-flight lock: estimate spawns a FULL hermes agent that greps the 2.1G FE repo — heavy.
  // concurrent runs (double-click / multi-tab) pile up agents → RAM/CPU spike → browser tab crash.
  // Serialize: reject a second request while one is running.
  if (app.locals._estimateRunning)
    return res.status(429).json({ ok: false, error: "estimasi lain sedang berjalan — tunggu selesai" });
  app.locals._estimateRunning = true;
  const done = () => { app.locals._estimateRunning = false; };
  const prompt = buildEstimatePrompt(t);
  // run-budget caps wall-clock; max-turns caps tool iterations. Both guard latency on big repos.
  // Satu WP real ≈ 167s; WP berat (repo match luas) bisa >240s. Budget 360s supaya tidak dipotong
  // prematur (penyebab bulk 'gagal' padahal upstream sehat). Urutan: run-budget < hard-kill < FE abort.
  // --model pinned to a 9router (ninerouter/) id: WITHOUT the provider prefix the oneshot agent
  // routes to the OpenAI default and dies with "invalid model ID" → every bulk WP = fail. The prefix
  // is what triggers custom-provider resolution; model.default alone is NOT enough for oneshot spawns.
  const args = ["chat", "--query-file", "-", "--oneshot", "-Q", "--model", "ninerouter/cmc/xiaomi/mimo-v2.6-pro", "--max-turns", "50", "--run-budget", "360"];
  const child = spawn("hermes", args, { cwd: BASE, shell: false });
  // hard kill guard: if the agent overruns run-budget + grace, kill it so the lock always releases.
  const killTimer = setTimeout(() => { try { child.kill("SIGKILL"); } catch (_) {} }, 420000);
  let out = "", err = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.on("error", (e) => { clearTimeout(killTimer); done(); if (!res.headersSent) res.status(500).json({ ok: false, error: e.message }); });
  child.on("close", (code) => {
    clearTimeout(killTimer); done();
    if (res.headersSent) return;
    const clean = out.replace(/^session_id:[^\n]*\n/, "");
    // extract the last JSON object from the agent's output (it may wrap prose despite instructions).
    let parsed = null;
    const m = clean.match(/\{[\s\S]*\}/);
    if (m) { try { parsed = JSON.parse(m[0]); } catch (_) {} }
    // On success send ONLY the parsed estimate — never the full raw stdout (tens of KB of agent
    // trace bloats the response and the React render, a factor in the earlier tab crash).
    if (parsed) return res.json({ ok: true, estimate: parsed });
    res.json({ ok: false, code, estimate: null, raw: clean.slice(-2000), stderr: err.slice(-1000), error: "output bukan JSON valid" });
  });
  child.stdin.end(prompt);
});

// ─── API: SCHEDULE (roadmap auto-schedule + compression — python calc, localhost) ──
// POST /api/dashboard/schedule {anchor, targetEndDate, workHoursPerDay, resource, tasks, mode}
//   → runs the skill calculator schedule_calc.py (canonical, == window.PlannerEngine),
//     returns {endpoint, compressionRate, compressionSign, fits, schedule[], deferred}.
// mode: "schedule" (default) | "min_resource" (A) | "fit_scope" (B). Light (no agent, no repo
// grep) so no in-flight lock; just localhost-guard since it spawns a process on the host.
// The browser computes plain schedules locally via window.PlannerEngine; this endpoint is for the
// canonical check + the heavy sweep modes (A/B). Keep math in sync with ui-planner.js compressionOf.
const SCHED_CALC = path.join(
  os.homedir(), ".hermes", "skills", "software-development",
  "satuinbox-roadmap-scheduler-compression", "scripts", "schedule_calc.py",
);
app.post("/api/dashboard/schedule", (req, res) => {
  const ip = (req.ip || req.connection?.remoteAddress || "").replace("::ffff:", "");
  const loopback = ip === "127.0.0.1" || ip === "::1" || ip.startsWith("127.");
  if (!loopback) return res.status(403).json({ ok: false, error: "schedule hanya dari localhost", ip });
  const body = req.body || {};
  if (!body.anchor || !Array.isArray(body.tasks) || !body.resource)
    return res.status(400).json({ ok: false, error: "payload wajib: anchor, resource, tasks[]" });
  if (!fs.existsSync(SCHED_CALC))
    return res.status(500).json({ ok: false, error: "schedule_calc.py tak ditemukan", path: SCHED_CALC });
  // python resolver: prefer the Hermes bundled python (matches terminal), fallback to PATH python.
  const py = process.env.HERMES_PYTHON || "python";
  const child = spawn(py, [SCHED_CALC], { cwd: BASE, shell: false });
  const killTimer = setTimeout(() => { try { child.kill("SIGKILL"); } catch (_) {} }, 30000);
  let out = "", err = "";
  child.stdout.on("data", (d) => (out += d));
  child.stderr.on("data", (d) => (err += d));
  child.on("error", (e) => { clearTimeout(killTimer); if (!res.headersSent) res.status(500).json({ ok: false, error: e.message }); });
  child.on("close", (code) => {
    clearTimeout(killTimer);
    if (res.headersSent) return;
    let parsed = null;
    try { parsed = JSON.parse(out); } catch (_) {}
    if (parsed) return res.json({ ok: true, result: parsed });
    res.status(500).json({ ok: false, code, result: null, raw: out.slice(-2000), stderr: err.slice(-1000), error: "output bukan JSON valid" });
  });
  child.stdin.end(JSON.stringify(body));
});

// ─── API: GOOGLE (OAuth login) + DOCS + MIRROR ───────────────────────────────
const gdocs = require("./scripts/gdocs.js");
const gauth = require("./scripts/google-auth.js");
const mirror = require("./scripts/mirror.js");

// OAuth: status / login / callback / logout
app.get("/api/google/status", (_req, res) => res.json(gdocs.status(BASE)));

app.get("/api/google/folders", async (_req, res) => {
  try {
    res.json(await gdocs.listFolders(BASE));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.put("/api/google/folder", async (req, res) => {
  try {
    res.json(await gdocs.setSelectedFolder(BASE, req.body || {}));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.get("/api/google/login", (_req, res) => {
  try {
    res.redirect(gauth.getAuthUrl(BASE));
  } catch (e) {
    res.status(e.status || 500).send("OAuth not configured: " + e.message);
  }
});

app.get("/oauth2callback", async (req, res) => {
  try {
    if (req.query.error) throw new Error(String(req.query.error));
    await gauth.handleCallback(BASE, req.query.code);
    res.send(
      '<html><body style="font-family:sans-serif;background:#0f172a;color:#e2e8f0;padding:40px">' +
        "<h3>✓ Connected to Google</h3><p>You can close this tab and return to QA Browser.</p>" +
        '<script>setTimeout(function(){location.href="/"},1200)</script></body></html>',
    );
  } catch (e) {
    res.status(500).send("Login failed: " + e.message);
  }
});

app.post("/api/google/logout", (_req, res) => res.json(gauth.logout(BASE)));

// Mirror: push local PRD/BRD/Assessment .md → Google Docs (manual trigger)
app.post("/api/mirror", async (_req, res) => {
  try {
    const startedAt = Date.now();
    console.log("  ⇪ mirror-all start");
    const result = await mirror.mirrorAll(BASE, {
      onStart: ({ total }) => console.log(`    total files : ${total}`),
      onProgress: ({ index, total, relPath, result, error, counters }) => {
        const prefix = String(index).padStart(String(total).length, " ");
        if (error) {
          console.log(
            `    [${prefix}/${total}] ERROR   ${relPath}  → ${error.error}`,
          );
          return;
        }
        const label =
          result && result.skipped
            ? `SKIP:${result.skipped}`
            : result && result.action
              ? result.action.toUpperCase()
              : "DONE";
        console.log(
          `    [${prefix}/${total}] ${label.padEnd(12)} ${relPath}  (c:${counters.created} u:${counters.updated} s:${counters.skipped} e:${counters.errors})`,
        );
      },
      onFinish: (summary) =>
        console.log(
          `  ⇪ mirror-all done  → created ${summary.created}, updated ${summary.updated}, skipped ${summary.skipped}, errors ${summary.errors.length}, ${Date.now() - startedAt}ms`,
        ),
    });
    res.json(result);
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

// NOTE: /status must be declared before /:id so it isn't captured as an id.
app.get("/api/gdocs/status", (_req, res) => res.json(gdocs.status(BASE)));

app.get("/api/gdocs", async (_req, res) => {
  try {
    res.json(await gdocs.listTree(BASE));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.post("/api/gdocs", async (req, res) => {
  try {
    res.json(await gdocs.createDoc(BASE, req.body || {}));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.get("/api/gdocs/:id", async (req, res) => {
  try {
    res.json(await gdocs.readDoc(BASE, req.params.id));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.put("/api/gdocs/:id", async (req, res) => {
  try {
    res.json(await gdocs.updateDoc(BASE, req.params.id, req.body || {}));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

// ─── API: TEST CASES ─────────────────────────────────────────────────────────
app.get("/api/testcases", (req, res) => {
  const { module, tc_type, search, limit = 500, offset = 0 } = req.query;
  let sql = `
    SELECT tc.*, am.tc_type, am.spec_file, am.grep_pattern, am.notes,
           (SELECT status FROM test_runs WHERE case_id = tc.id ORDER BY ran_at DESC LIMIT 1) AS last_run_status,
           (SELECT ran_at  FROM test_runs WHERE case_id = tc.id ORDER BY ran_at DESC LIMIT 1) AS last_run_at
    FROM test_cases tc
    LEFT JOIN automation_map am ON am.case_id = tc.id
    WHERE 1=1
  `;
  const params = [];
  if (module) {
    sql += " AND tc.module = ?";
    params.push(module);
  }
  if (tc_type) {
    sql += ' AND COALESCE(am.tc_type,"manual") = ?';
    params.push(tc_type);
  }
  if (search) {
    sql += " AND (tc.id LIKE ? OR tc.scenario LIKE ? OR tc.description LIKE ?)";
    params.push(`%${search}%`, `%${search}%`, `%${search}%`);
  }
  sql += " ORDER BY tc.id LIMIT ? OFFSET ?";
  params.push(Number(limit), Number(offset));

  const rows = db.prepare(sql).all(...params);
  // parse JSON columns
  const parsed = rows.map((r) => ({
    ...r,
    steps: tryJSON(r.steps, []),
    expected: tryJSON(r.expected, []),
    tc_type: r.tc_type || "manual",
  }));
  res.json(parsed);
});

app.get("/api/testcases/stats", (_req, res) => {
  const total = db.prepare("SELECT COUNT(*) as n FROM test_cases").get().n;
  const byMod = db
    .prepare(
      "SELECT module, COUNT(*) as n FROM test_cases GROUP BY module ORDER BY n DESC",
    )
    .all();
  const byType = db
    .prepare(
      `SELECT LOWER(TRIM(COALESCE(am.tc_type,'manual'))) as tc_type, COUNT(*) as n
         FROM test_cases tc LEFT JOIN automation_map am ON am.case_id=tc.id
         GROUP BY LOWER(TRIM(COALESCE(am.tc_type,'manual')))`,
    )
    .all();
  const byRunSt = db
    .prepare(
      `SELECT status, COUNT(*) as n FROM test_runs
         WHERE ran_at = (SELECT MAX(ran_at) FROM test_runs r2 WHERE r2.case_id = test_runs.case_id)
         GROUP BY status`,
    )
    .all();
  const byFeature = db
    .prepare(
      `SELECT tc.module as feature,
              COUNT(*) as total,
              SUM(CASE WHEN LOWER(TRIM(COALESCE(am.tc_type,'manual'))) = 'automation' THEN 1 ELSE 0 END) as automation,
              SUM(CASE WHEN LOWER(TRIM(COALESCE(am.tc_type,'manual'))) <> 'automation' THEN 1 ELSE 0 END) as manual
         FROM test_cases tc
         LEFT JOIN automation_map am ON am.case_id = tc.id
         GROUP BY tc.module
         ORDER BY total DESC, tc.module ASC`,
    )
    .all()
    .map((row) => ({ ...row, coverage: row.total ? row.automation / row.total : 0 }));
  const recent = db
    .prepare(
      `SELECT tc.id, tc.module, tc.scenario, tc.updated_at,
              LOWER(TRIM(COALESCE(am.tc_type,'manual'))) as tc_type,
              (SELECT status FROM test_runs WHERE case_id = tc.id ORDER BY ran_at DESC LIMIT 1) AS last_run_status
         FROM test_cases tc
         LEFT JOIN automation_map am ON am.case_id = tc.id
         ORDER BY datetime(COALESCE(tc.updated_at, tc.created_at)) DESC, tc.id DESC
         LIMIT 10`,
    )
    .all();
  res.json({ total, byModule: byMod, byType, byLastRunStatus: byRunSt, byFeature, recent });
});

app.get("/api/testcases/:id", (req, res) => {
  const row = db
    .prepare(
      `
    SELECT tc.*, am.tc_type, am.spec_file, am.grep_pattern, am.notes
    FROM test_cases tc LEFT JOIN automation_map am ON am.case_id = tc.id
    WHERE tc.id = ?
  `,
    )
    .get(req.params.id);
  if (!row) return res.status(404).json({ error: "Not found" });
  res.json({
    ...row,
    steps: tryJSON(row.steps, []),
    expected: tryJSON(row.expected, []),
    tc_type: row.tc_type || "manual",
  });
});

// ─── API: AUTOMATION MAPPING ─────────────────────────────────────────────────
app.put("/api/testcases/:id/map", (req, res) => {
  try {
    const {
      tc_type = "manual",
      spec_file = "",
      grep_pattern = "",
      notes = "",
    } = req.body;
    ensureCase(req.params.id);
    db.prepare(
      `
      INSERT INTO automation_map (case_id, tc_type, spec_file, grep_pattern, notes, updated_at)
      VALUES (?, ?, ?, ?, ?, datetime('now'))
      ON CONFLICT(case_id) DO UPDATE SET
        tc_type=excluded.tc_type, spec_file=excluded.spec_file,
        grep_pattern=excluded.grep_pattern, notes=excluded.notes,
        updated_at=excluded.updated_at
    `,
    ).run(req.params.id, tc_type, spec_file, grep_pattern, notes);
    res.json({ ok: true });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// Bulk update tc_type for multiple cases
app.put("/api/testcases/map/bulk", (req, res) => {
  const { updates } = req.body; // [{ case_id, tc_type, spec_file, grep_pattern }]
  if (!Array.isArray(updates))
    return res.status(400).json({ error: "updates must be array" });
  const stmt = db.prepare(`
    INSERT INTO automation_map (case_id, tc_type, spec_file, grep_pattern, updated_at)
    VALUES (?, ?, ?, ?, datetime('now'))
    ON CONFLICT(case_id) DO UPDATE SET
      tc_type=excluded.tc_type, spec_file=excluded.spec_file,
      grep_pattern=excluded.grep_pattern, updated_at=excluded.updated_at
  `);
  db.exec("BEGIN");
  try {
    for (const it of updates) {
      ensureCase(it.case_id);
      stmt.run(
        it.case_id,
        it.tc_type || "manual",
        it.spec_file || "",
        it.grep_pattern || "",
      );
    }
    db.exec("COMMIT");
  } catch (e) {
    db.exec("ROLLBACK");
    return res.status(500).json({ error: e.message });
  }
  res.json({ ok: true, count: updates.length });
});

// ─── API: TEST RUNS ──────────────────────────────────────────────────────────
app.get("/api/testcases/:id/runs", (req, res) => {
  const runs = db
    .prepare(
      "SELECT * FROM test_runs WHERE case_id = ? ORDER BY ran_at DESC LIMIT 20",
    )
    .all(req.params.id);
  res.json(runs);
});

app.get("/api/runs/recent", (req, res) => {
  const limit = Number(req.query.limit) || 50;
  const runs = db
    .prepare(
      "SELECT tr.*, tc.scenario, tc.module FROM test_runs tr JOIN test_cases tc ON tc.id = tr.case_id ORDER BY tr.ran_at DESC LIMIT ?",
    )
    .all(limit);
  res.json(runs);
});

// ─── API: AUTOMATION CONFIG + AUTO-MAP ───────────────────────────────────────
const automation = require("./scripts/automation.js");
const setupCfg = require("./scripts/setup-config.js");

// Localhost-only guard for any setup MUTATION (PUT /api/setup/*).
// GET endpoints stay open so non-localhost testers can still view the dashboard.
function isLoopback(ip) {
  if (!ip) return false;
  return (
    ip === "127.0.0.1" ||
    ip === "::1" ||
    ip === "::ffff:127.0.0.1" ||
    ip.startsWith("127.")
  );
}
function setupMutationGuard(req, res, next) {
  const ip = (req.ip || req.connection?.remoteAddress || "").replace(
    "::ffff:",
    "",
  );
  if (!isLoopback(ip)) {
    return res
      .status(403)
      .json({ error: "edit Setup hanya dari localhost (host machine)", ip });
  }
  next();
}

// ─── API: SETUP (Phase 2.0 — orchestration read + init + validate + preview) ─
app.get("/api/setup/config", (_req, res) => {
  try {
    const s = setupCfg.readSetup(BASE);
    res.json({
      exists: s.exists,
      hash: s.hash,
      parsed: s.parsed,
      raw: s.raw, // useful for textarea editor later
      runtime: s.runtime,
    });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/setup/init", setupMutationGuard, (_req, res) => {
  try {
    res.json(setupCfg.initSetup(BASE));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.post("/api/setup/validate", (req, res) => {
  try {
    res.json(setupCfg.validateSetup(req.body || {}));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

app.post("/api/setup/runtime-preview", (req, res) => {
  try {
    res.json({ runtime: setupCfg.compileRuntime(req.body || {}) });
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Phase 2.3 — atomic save orchestration bundle (5 yaml + runtime.md)
app.put("/api/setup/config", setupMutationGuard, (req, res) => {
  try {
    const { bundle, expectedHash } = req.body || {};
    const r = setupCfg.saveSetupAtomic(BASE, bundle || {}, expectedHash || "");
    res.json(r);
  } catch (e) {
    res.status(e.status || 500).json({
      error: e.message,
      serverHash: e.serverHash,
      validation: e.validation,
    });
  }
});

// ─── API: SETUP — Rules/Memory browser (Phase 2.1: list + read) ──────────────
app.get("/api/setup/rules", (_req, res) => {
  try {
    res.json(setupCfg.listRules(BASE));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/setup/rules/file", (req, res) => {
  try {
    res.json(setupCfg.readManaged(BASE, "rules", String(req.query.path || "")));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.get("/api/setup/memory", (_req, res) => {
  try {
    res.json(setupCfg.listMemory(BASE));
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

app.get("/api/setup/memory/file", (req, res) => {
  try {
    res.json(
      setupCfg.readManaged(BASE, "memory", String(req.query.path || "")),
    );
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

// Phase 2.2 — edit + save Rules/Memory file
app.put("/api/setup/rules/file", setupMutationGuard, (req, res) => {
  try {
    const { content, expectedHash } = req.body || {};
    res.json(
      setupCfg.writeManaged(
        BASE,
        "rules",
        String(req.query.path || ""),
        content,
        expectedHash || "",
      ),
    );
  } catch (e) {
    res
      .status(e.status || 500)
      .json({ error: e.message, serverHash: e.serverHash });
  }
});
app.put("/api/setup/memory/file", setupMutationGuard, (req, res) => {
  try {
    const { content, expectedHash } = req.body || {};
    res.json(
      setupCfg.writeManaged(
        BASE,
        "memory",
        String(req.query.path || ""),
        content,
        expectedHash || "",
      ),
    );
  } catch (e) {
    res
      .status(e.status || 500)
      .json({ error: e.message, serverHash: e.serverHash });
  }
});

// Phase 2.2 — list + read backup versions
app.get("/api/setup/backups", (req, res) => {
  try {
    const kind = String(req.query.kind || "");
    if (!["rules", "memory", "setup"].includes(kind))
      return res.status(400).json({ error: "kind must be rules|memory|setup" });
    res.json(setupCfg.listBackups(BASE, kind, String(req.query.path || "")));
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});
app.get("/api/setup/backups/content", (req, res) => {
  try {
    const kind = String(req.query.kind || "");
    if (!["rules", "memory", "setup"].includes(kind))
      return res.status(400).json({ error: "kind must be rules|memory|setup" });
    const content = setupCfg.readBackup(
      BASE,
      kind,
      String(req.query.path || ""),
      String(req.query.ts || ""),
    );
    res.json({ content });
  } catch (e) {
    res.status(e.status || 500).json({ error: e.message });
  }
});

app.get("/api/automation/config", (_req, res) =>
  res.json(automation.getConfig(BASE)),
);
app.put("/api/automation/config", (req, res) => {
  try {
    res.json(automation.setConfig(BASE, req.body || {}));
  } catch (e) {
    res.status(400).json({ error: e.message });
  }
});

// Auto-map a set of test cases from the generated manifest(s) in AUTOMATION_ROOT
app.post("/api/automation/automap", (req, res) => {
  try {
    const caseIds = (req.body && req.body.case_ids) || [];
    const root = automation.getConfig(BASE).resolved;
    const idx = automation.buildSpecIndex(root); // exact spec file per [ID]-tagged test
    const man = automation.buildManifestMap(root); // fallback: domain dir + scenario
    const stmt = db.prepare(`
      INSERT INTO automation_map (case_id, tc_type, spec_file, grep_pattern, updated_at)
      VALUES (?, 'automation', ?, ?, datetime('now'))
      ON CONFLICT(case_id) DO UPDATE SET
        tc_type='automation', spec_file=excluded.spec_file,
        grep_pattern=excluded.grep_pattern, updated_at=excluded.updated_at
    `);
    let mapped = 0;
    const unmapped = [];
    db.exec("BEGIN");
    for (const id of caseIds) {
      let spec_file = "",
        grep = "";
      if (idx[id]) {
        spec_file = idx[id];
        grep = id;
      } // precise: exact file + grep by id
      else if (man[id] && man[id].spec_file) {
        spec_file = man[id].spec_file;
        grep = man[id].grep || "";
      } // fallback
      if (spec_file) {
        ensureCase(id);
        stmt.run(id, spec_file, grep);
        mapped++;
      } else unmapped.push(id);
    }
    db.exec("COMMIT");
    res.json({
      ok: true,
      mapped,
      unmapped,
      total: caseIds.length,
      indexSize: Object.keys(idx).length,
      manifestSize: Object.keys(man).length,
    });
  } catch (e) {
    try {
      db.exec("ROLLBACK");
    } catch {}
    res.status(500).json({ error: e.message });
  }
});

// Launch Playwright UI mode on the HOST desktop (interactive). Fire-and-forget.
app.post("/api/ui", (req, res) => {
  try {
    const runRoot = automation.getConfig(BASE).resolved || BASE;
    const norm = (s) => {
      s = String(s || "").replace(/\\/g, "/");
      const i = s.toLowerCase().indexOf("playwright/");
      if (i >= 0) s = s.slice(i);
      return s.replace(/^\/+/, "");
    };
    const { spec_file, grep_pattern } = req.body || {};
    const cli = path.join(
      runRoot,
      "node_modules",
      "@playwright",
      "test",
      "cli.js",
    );
    const args = ["test", "--ui"];
    if (spec_file) args.push(norm(spec_file));
    if (grep_pattern) args.push("--grep", grep_pattern);
    let child, cmd;
    if (fs.existsSync(cli)) {
      cmd = "node cli.js " + args.join(" ");
      child = spawn(process.execPath, [cli, ...args], {
        cwd: runRoot,
        env: process.env,
        detached: true,
        stdio: "ignore",
      });
    } else {
      const q = (s) => '"' + String(s).replace(/"/g, '\\"') + '"';
      cmd =
        "npx playwright test --ui" +
        (spec_file ? " " + q(norm(spec_file)) : "") +
        (grep_pattern ? " --grep " + q(grep_pattern) : "");
      child = spawn(cmd, {
        cwd: runRoot,
        env: process.env,
        detached: true,
        stdio: "ignore",
        shell: true,
      });
    }
    child.unref();
    res.json({ ok: true, cmd });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── API: RUN TEST (Playwright) ──────────────────────────────────────────────
app.post("/api/run", (req, res) => {
  const {
    case_id,
    spec_file,
    grep_pattern,
    env = "dev",
    run_by = "user",
  } = req.body;
  if (!case_id) return res.status(400).json({ error: "case_id required" });
  if (!spec_file)
    return res
      .status(400)
      .json({ error: "spec_file required — set automation mapping first" });

  // SSE headers
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");
  res.setHeader("X-Accel-Buffering", "no");
  res.flushHeaders();

  const send = (obj) => {
    if (!res.writableEnded) res.write(`data: ${JSON.stringify(obj)}\n\n`);
  };

  // Insert run record with status=running (ensure the case exists for the FK first)
  ensureCase(case_id);
  const runId = db
    .prepare(
      `INSERT INTO test_runs (case_id, env, status, output, run_by) VALUES (?, ?, 'running', '', ?) RETURNING id`,
    )
    .get(case_id, env, run_by).id;

  send({ type: "run_start", run_id: runId, case_id });

  const startMs = Date.now();
  let output = "";

  // Run inside the automation repo (AUTOMATION_ROOT); spec_file is relative to it.
  // spec_file may be a single .spec file (one feature) or a directory (whole TSV/domain).
  const runRoot = automation.getConfig(BASE).resolved || BASE;
  // Forgiving spec path: strip any repo prefix so it resolves under runRoot.
  const normSpec = (s) => {
    s = String(s || "").replace(/\\/g, "/");
    const i = s.toLowerCase().indexOf("playwright/");
    if (i >= 0) s = s.slice(i);
    return s.replace(/^\/+/, "");
  };
  // RELATIVE spec arg: Playwright's positional arg is a file-path filter (regex);
  // an absolute Windows path never matches → "No tests found". cwd is runRoot.
  const specArg = normSpec(spec_file);
  const project = process.env.PW_PROJECT || "chromium";
  const cli = path.join(
    runRoot,
    "node_modules",
    "@playwright",
    "test",
    "cli.js",
  );

  let pw;
  if (fs.existsSync(cli)) {
    // Preferred: local Playwright CLI via node + args array (shell:false) → no Windows
    // shell-quoting issues with spaces in paths/grep.
    const args = [
      cli,
      "test",
      specArg,
      "--reporter=line",
      "--project=" + project,
    ];
    if (grep_pattern) args.push("--grep", grep_pattern);
    pw = spawn(process.execPath, args, {
      cwd: runRoot,
      env: { ...process.env, TEST_ENV: env },
      shell: false,
    });
  } else {
    // Fallback: npx via shell (no local @playwright/test install)
    const q = (s) => '"' + String(s).replace(/"/g, '\\"') + '"';
    let cmd = `npx playwright test ${q(specArg)} --reporter=line --project=${project}`;
    if (grep_pattern) cmd += ` --grep ${q(grep_pattern)}`;
    pw = spawn(cmd, {
      cwd: runRoot,
      env: { ...process.env, TEST_ENV: env },
      shell: true,
    });
  }

  pw.stdout.on("data", (chunk) => {
    const text = chunk.toString();
    output += text;
    send({ type: "output", text });
  });

  pw.stderr.on("data", (chunk) => {
    const text = chunk.toString();
    output += text;
    send({ type: "output", text });
  });

  pw.on("close", (code) => {
    const duration = Date.now() - startMs;
    const status = code === 0 ? "pass" : "fail";
    db.prepare(
      "UPDATE test_runs SET status=?, output=?, duration_ms=? WHERE id=?",
    ).run(status, output.slice(0, 50000), duration, runId);
    send({ type: "run_end", status, duration_ms: duration, exit_code: code });
    res.end();
  });

  pw.on("error", (err) => {
    db.prepare("UPDATE test_runs SET status=?, output=? WHERE id=?").run(
      "error",
      err.message,
      runId,
    );
    send({ type: "run_end", status: "error", message: err.message });
    res.end();
  });

  req.on("close", () => {
    if (pw.exitCode === null) pw.kill();
  });
});

// ─── API: IMPORT (trigger re-scan) ───────────────────────────────────────────
app.post("/api/import", (_req, res) => {
  try {
    const { importAll } = require("./scripts/import.js");
    const counts = importAll(BASE, db);
    res.json({ ok: true, ...counts });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// ─── API: HEALTH ─────────────────────────────────────────────────────────────
app.get("/api/health", (_req, res) => {
  const tcCount = db.prepare("SELECT COUNT(*) as n FROM test_cases").get().n;
  res.json({ status: "ok", test_cases: tcCount, db: DB_PATH });
});

// ─── UTILS ───────────────────────────────────────────────────────────────────
function tryJSON(str, fallback) {
  try {
    return JSON.parse(str);
  } catch {
    return fallback;
  }
}

// ─── FILE WATCHER — auto re-import on TSV/MD change ─────────────────────────
function startWatcher() {
  // Watch every sidebar section folder (derived from SECTIONS — add a section, it's auto-watched)
  const WATCH_DIRS = SECTIONS
    .map((s) => path.join(BASE, s.folderName))
    .filter(fs.existsSync);
  if (!WATCH_DIRS.length) return;

  // Debounce: collect rapid saves (e.g. editor writes) into one import call
  const pendingImports = new Set();
  let importTimer = null;

  function runAutoImport(triggerFiles) {
    try {
      const { importAll } = require("./scripts/import.js");
      const counts = importAll(BASE, db);
      const files = Array.from(triggerFiles || [])
        .map((f) => path.relative(BASE, f).replace(/\\/g, "/"))
        .sort();
      const preview =
        files.length <= 3
          ? files.join(", ")
          : `${files.slice(0, 3).join(", ")} +${files.length - 3} more`;
      console.log(
        `  ↺ auto-import  ${preview || "(batch)"}  → ${counts.test_cases} cases`,
      );
    } catch (e) {
      console.error(`  ⚠ auto-import error: ${e.message}`);
    }
  }

  function scheduleImport(filePath) {
    pendingImports.add(filePath);
    if (importTimer) clearTimeout(importTimer);
    importTimer = setTimeout(() => {
      const batch = new Set(pendingImports);
      pendingImports.clear();
      importTimer = null;
      runAutoImport(batch);
    }, 800); // wait 800ms after last write before importing
  }

  // Auto-mirror PRD/BRD/Assessment .md → Google Docs (only if logged in; skip quietly otherwise)
  const MIRROR_DIRS = new Set(mirror.SRC_DIRS.map((d) => path.join(BASE, d)));
  const mirrorPend = new Map(); // relPath → timer
  function scheduleMirror(relPath) {
    if (mirrorPend.has(relPath)) clearTimeout(mirrorPend.get(relPath));
    mirrorPend.set(
      relPath,
      setTimeout(async () => {
        mirrorPend.delete(relPath);
        try {
          const r = await mirror.mirrorFile(BASE, relPath);
          if (r && !r.skipped)
            console.log(
              `  ☁ mirror  ${relPath}  → gdoc ${r.action || ""} ${r.docId || ""}`,
            );
        } catch (e) {
          if (e.status === 401) {
            /* not connected — skip */
          } else console.error(`  ⚠ mirror error (${relPath}): ${e.message}`);
        }
      }, 1200),
    );
  }

  // Debounced "tree changed" ping to SSE clients (any add/remove/rename)
  let treeTimer = null;
  function scheduleTreeBroadcast() {
    if (treeTimer) clearTimeout(treeTimer);
    treeTimer = setTimeout(broadcastTreeChange, 500);
  }

  for (const dir of WATCH_DIRS) {
    fs.watch(dir, { recursive: true }, (event, filename) => {
      if (!filename) return;
      scheduleTreeBroadcast(); // refresh sidebar tree on any change
      if (/\.(tsv|md)$/i.test(filename))
        scheduleImport(path.join(dir, filename));
      if (MIRROR_DIRS.has(dir) && mirror.isMirrorable(filename))
        scheduleMirror(mirror.keyForWatchDir(BASE, dir, filename));
    });
  }

  console.log(
    `  Watching     : ${WATCH_DIRS.map((d) => path.relative(BASE, d)).join(", ")}\n`,
  );
}

// ─── START ───────────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  const tc = db.prepare("SELECT COUNT(*) as n FROM test_cases").get().n;
  console.log(`\n◈ QA Dashboard  →  http://localhost:${PORT}`);
  const lanIps = Object.values(os.networkInterfaces())
    .flat()
    .filter((n) => n && n.family === "IPv4" && !n.internal)
    .map((n) => n.address);
  for (const ip of lanIps) console.log(`                   http://${ip}:${PORT}`);
  console.log(`  DB           : ${DB_PATH}`);
  console.log(`  Test cases   : ${tc}`);
  startWatcher();
});

// ─── GRACEFUL SHUTDOWN ─────────────────────────────────────────────────────────
// Ctrl-C di VSCode/terminal kirim SIGINT. Tanpa ini, Node mati sebelum WAL
// ter-checkpoint → sidecar qa.db-wal/-shm stale → restart berikutnya crash
// "disk I/O error" (SQLITE_IOERR_SHMOPEN). Checkpoint + close sebelum exit.
let shuttingDown = false;
function shutdown(signal) {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`\n${signal} diterima — checkpoint WAL & tutup DB...`);
  try {
    db.exec("PRAGMA wal_checkpoint(TRUNCATE)");
    db.close();
    console.log("DB closed cleanly.");
  } catch (e) {
    console.error("Shutdown error:", e.message);
  }
  process.exit(0);
}
process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));
