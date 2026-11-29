// ─── QA Browser — Workspace Registry Loader (Fase A) ─────────────────────────
// Membaca Setup/workspaces.yaml, memvalidasi root (allowlist anti path-traversal),
// dan mengekspos lookup workspace + safePath multi-root. Dipakai server.js.
//
// Satu workspace = satu sumber dokumen (proyek). Workspace `default` = SatuInbox
// dengan root = root repo (BASE) → perilaku identik dengan single-workspace lama.

const fs = require("fs");
const path = require("path");
const YAML = require("js-yaml");

const DEFAULT_SECTIONS = [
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

function normSeg(p) {
  return path.resolve(p);
}

// Resolve + validasi: root harus berada di dalam salah satu allowedRoots.
function resolveWithinAllowed(rootRel, baseDir, allowedRoots) {
  const rootAbs = path.isAbsolute(rootRel) ? normSeg(rootRel) : normSeg(path.join(baseDir, rootRel));
  const ok = allowedRoots.some((a) => {
    const aAbs = normSeg(path.isAbsolute(a) ? a : path.join(baseDir, a));
    return rootAbs === aAbs || rootAbs.startsWith(aAbs.endsWith(path.sep) ? aAbs : aAbs + path.sep);
  });
  return ok ? rootAbs : null;
}

function loadWorkspaces(baseDir) {
  const file = path.join(baseDir, "Setup", "workspaces.yaml");
  let cfg = null;
  try {
    cfg = YAML.load(fs.readFileSync(file, "utf8")) || {};
  } catch (e) {
    // Registry tidak ada / rusak → fallback: hanya default (SatuInbox).
    console.warn("[workspaces] gagal baca workspaces.yaml:", e.message, "→ pakai default saja");
  }

  const allowedRoots = (cfg && cfg.allowedRoots) || ["."];
  const list = (cfg && Array.isArray(cfg.workspaces) ? cfg.workspaces : []).map((w) => {
    const rootAbs = resolveWithinAllowed(String(w.root || "."), baseDir, allowedRoots);
    return {
      id: String(w.id),
      name: String(w.name || w.id),
      rootAbs,
      valid: !!rootAbs,
      flags: Object.assign({}, w.flags || {}),
      openproject: w.openproject && typeof w.openproject === "object" ? w.openproject : null,
      sections: Array.isArray(w.sections) && w.sections.length
        ? w.sections.map((s) => ({ id: String(s.id), folderName: String(s.folderName), label: String(s.label || s.folderName), color: s.color || "#60a5fa" }))
        : DEFAULT_SECTIONS.slice(),
    };
  });

  // Selalu ada workspace `default` yang valid (fallback ke BASE + section default).
  const hasDefault = list.some((w) => w.id === "default" && w.valid);
  if (!hasDefault) {
    const idx = list.findIndex((w) => w.id === "default");
    const def = {
      id: "default",
      name: "SatuInbox",
      rootAbs: baseDir,
      valid: true,
      flags: { roadmap: true, tracker: true, openproject: true, gdocs: true, planner: true, cost: true },
      sections: DEFAULT_SECTIONS.slice(),
    };
    if (idx >= 0) list[idx] = def;
    else list.unshift(def);
  }

  const byId = new Map(list.map((w) => [w.id, w]));
  return {
    active: (cfg && cfg.active) || "default",
    allowedRoots,
    list,
    byId,
    get(id) {
      return byId.get(String(id || "default")) || byId.get("default");
    },
  };
}

module.exports = { loadWorkspaces, DEFAULT_SECTIONS };
