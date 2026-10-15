// RESTORE FINAL (priority + date) ke kondisi SEBELUM push hari ini, dari OP journal.
// Default DRY-RUN (tulis recovery/restore-payloads.json, tidak PATCH).
// node recovery/restore.js --apply  → benar-benar PATCH ke OpenProject.
const fs = require("fs");
const https = require("https");
const path = require("path");

const srv = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
const BASE = (srv.match(/OPENPROJECT_BASE_URL\s*=\s*[\s\S]*?["'`](https?:\/\/[^"'`]+)["'`]/) || [])[1] || "https://project.ordo.co.id";
const KEY = (srv.match(/OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["'`]([^"'`]+)["'`]/) || [])[1] || process.env.OPENPROJECT_API_KEY;
if (!KEY) { console.error("no key"); process.exit(1); }
const TODAY = "2026-10-14";
const APPLY = process.argv.includes("--apply");

function op(apiPath, opts = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(apiPath, BASE);
    const payload = opts.body === undefined ? null : Buffer.from(JSON.stringify(opts.body), "utf8");
    const r = https.request(url, { method: opts.method || "GET", headers: {
      ...(payload ? { "Content-Type": "application/json", "Content-Length": payload.length } : {}),
      Authorization: "Basic " + Buffer.from(`apikey:${KEY}`).toString("base64"), Accept: "application/json",
    } }, (res) => {
      let b = ""; res.setEncoding("utf8");
      res.on("data", (c) => (b += c));
      res.on("end", () => { if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`OP ${res.statusCode}: ${b.slice(0,300)}`)); try { resolve(JSON.parse(b || "{}")); } catch (e) { reject(e); } });
    });
    r.on("error", reject);
    if (payload) r.write(payload);
    r.end();
  });
}

// MM/DD/YYYY -> YYYY-MM-DD
const toISO = (s) => { const m = String(s).match(/(\d{2})\/(\d{2})\/(\d{4})/); return m ? `${m[3]}-${m[1]}-${m[2]}` : null; };

(async () => {
  const prios = await op(`/api/v3/priorities`);
  const prioByName = {}; ((prios._embedded && prios._embedded.elements) || []).forEach((p) => prioByName[String(p.name).toLowerCase()] = p.id);

  const plan = JSON.parse(fs.readFileSync(path.join(__dirname, "full-plan.json"), "utf8"));
  const payloads = [];
  for (const p of plan) {
    const acts = await op(`/api/v3/work_packages/${p.id}/activities`);
    const els = ((acts._embedded && acts._embedded.elements) || [])
      .filter((a) => String(a.createdAt).slice(0, 10) === TODAY)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)); // kronologis
    // baseline = nilai "from" pada perubahan PERTAMA hari ini untuk tiap field.
    let prioFrom = null, startFrom = undefined, dueFrom = undefined;
    // startFrom/dueFrom: undefined = belum terlihat; null = sebelumnya kosong (set-to); string = ada tanggal lama (changed-from)
    for (const a of els) {
      for (const d of (a.details || [])) {
        const t = (d.raw || "").trim();
        let m;
        if (prioFrom === null && (m = t.match(/^Priority changed from\s+(.+?)\s+to\s+/i))) prioFrom = m[1].trim();
        if (startFrom === undefined && (m = t.match(/^Start date changed from\s+([\d/]+)/i))) startFrom = toISO(m[1]);
        else if (startFrom === undefined && /^Start date set to/i.test(t)) startFrom = null;
        if (dueFrom === undefined && (m = t.match(/^Finish date changed from\s+([\d/]+)/i))) dueFrom = toISO(m[1]);
        else if (dueFrom === undefined && /^Finish date set to/i.test(t)) dueFrom = null;
      }
    }
    const payload = {};
    if (prioFrom) { const pid = prioByName[prioFrom.toLowerCase()]; if (pid) payload.priorityId = pid; }
    if (startFrom !== undefined) payload.startDate = startFrom; // null clears
    if (dueFrom !== undefined) payload.dueDate = dueFrom;
    if (Object.keys(payload).length === 0) continue;
    payloads.push({ id: p.id, subject: p.subject, restore: { priority: prioFrom, startDate: startFrom, dueDate: dueFrom }, payload });
  }

  fs.writeFileSync(path.join(__dirname, "restore-payloads.json"), JSON.stringify(payloads, null, 2));
  console.log(`Payload restore untuk ${payloads.length} WP:\n`);
  payloads.forEach((p) => console.log(
    `  #${p.id}  ${String(p.subject).slice(0,40).padEnd(40)}` +
    (p.restore.priority ? ` prio->${p.restore.priority}` : "") +
    ` start->${p.restore.startDate === null ? "KOSONG" : p.restore.startDate}` +
    ` due->${p.restore.dueDate === null ? "KOSONG" : p.restore.dueDate}`
  ));

  if (!APPLY) { console.log(`\nDRY-RUN. Tak ada yang diubah. Jalankan dengan --apply untuk eksekusi.`); return; }

  console.log(`\n=== APPLY: PATCH ke OpenProject ===`);
  let ok = 0, fail = 0; const errs = [];
  for (const p of payloads) {
    try {
      const cur = await op(`/api/v3/work_packages/${p.id}`); // lockVersion fresh
      const body = { lockVersion: cur.lockVersion, _links: {} };
      if (p.payload.priorityId) body._links.priority = { href: `/api/v3/priorities/${p.payload.priorityId}` };
      if (p.payload.startDate !== undefined) body.startDate = p.payload.startDate; // null clears
      if (p.payload.dueDate !== undefined) body.dueDate = p.payload.dueDate;
      if (!Object.keys(body._links).length) delete body._links;
      await op(`/api/v3/work_packages/${p.id}`, { method: "PATCH", body });
      ok++; console.log(`  ✓ #${p.id}`);
    } catch (e) { fail++; errs.push({ id: p.id, msg: e.message }); console.log(`  ✗ #${p.id}: ${e.message}`); }
  }
  console.log(`\nSelesai. ok:${ok} fail:${fail}`);
  if (errs.length) fs.writeFileSync(path.join(__dirname, "restore-errors.json"), JSON.stringify(errs, null, 2));
})().catch((e) => { console.error("FATAL:", e.message); process.exit(1); });
