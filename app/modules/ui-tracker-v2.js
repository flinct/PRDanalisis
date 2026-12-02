// ui-tracker-v2.js — Dashboard v2 Tracker page. Extracted 2026-10-13.
window.TrackerV2Module = (function () {
// ── OpenProject time helpers ──
// OP returns durations as ISO-8601 strings (e.g. "PT4H", "P1DT8H", "PT0S"), not numbers.
// Parse to decimal hours; passthrough if already numeric; NaN/empty → 0.
function opHours(v) {
  if (v == null || v === "") return 0;
  if (typeof v === "number") return isFinite(v) ? v : 0;
  if (typeof v !== "string") return 0;
  const m = v.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
  if (!m) { const n = parseFloat(v); return isFinite(n) ? n : 0; }
  const d = parseFloat(m[1] || 0), h = parseFloat(m[2] || 0), min = parseFloat(m[3] || 0), s = parseFloat(m[4] || 0);
  return d * 24 + h + min / 60 + s / 3600;
}
// Format decimal hours as "Xh Ym" (e.g. 4.5 → "4h 30m", 0.5 → "30m", 0 → "0m").
function fmtHours(h) {
  if (!isFinite(h) || h < 0) h = 0;
  const totalMin = Math.round(h * 60);
  const hrs = Math.floor(totalMin / 60);
  const mins = totalMin % 60;
  if (hrs && mins) return hrs + "h " + mins + "m";
  if (hrs) return hrs + "h";
  return mins + "m";
}
// ── Priority: OP priority name → roadmap P-scale (rank-aligned) ──
// urgent=P0, high=P1, normal=P2, low=P3. (Dashboard-local: do NOT reuse rmPrioFromOp,
// which maps urgent→P1 for a different purpose.)
function prioFromOp(name) {
  const n = String(name || "").trim().toLowerCase();
  if (n === "urgent") return "P0";
  if (n === "high") return "P1";
  if (n === "normal") return "P2";
  if (n === "low") return "P3";
  return "P2"; // unmapped → treat as normal
}
// ── Milestone = roadmap category. Reuse roadmap engine (ui-roadmap.js exposes these on window). ──
// suggestCategory(title,desc) → slug; RM_CATEGORY_DEFAULTS → vocab (slug/name/tier). Fallback if module absent.
// NOTE: active vocab + per-WP override are resolved reactively inside TrackerPage (synced from Roadmap IDB).
const RM_CATS = (typeof window !== "undefined" && window.RM_CATEGORY_DEFAULTS) || [{ slug: "ops", name: "Ops, QA & BAU", tier: "supporting" }];
// ── Weighted status model ──
// Each OP status carries a progress weight (0..100). Pipeline = linear PRD→prod.
// Milestone % = mean weight of non-stalled WPs (hold+reject excluded from divisor).
// Confirmed≈Specified (20), Test failed = stage before in-progress dev (30),
// Waiting Merge Request≈Developed (65). Closed=100 means live on prod.
const STATUS_WEIGHT = {
  "New": 0,
  "In specification": 10,
  "Specified": 20,
  "Confirmed": 20,
  "Test failed": 30,
  "In progress": 45,
  "Developed": 65,
  "Waiting Merge Request": 65,
  "In testing": 75,
  "Tested": 85,
  "Closed": 100,
  // status di luar pipeline (OP project 7 punya status project lain: Amazing, Interview HR, bug triage, dll)
  // → dihitung sebagai pekerjaan berjalan (bobot "In progress"), TIDAK berubah dari perilaku lama
  // (dulu status tak dikenal di-map "In progress"); yang berubah hanya cara menampilkannya: masuk stage "Lainnya".
  // 15: "Amazing", 17-20: "Interview HR/User/Offering/Onboarding", 21-27: "Reported/Investigating/Pending Info/Escalated/Reproducing/Blocking/Resolved"
};
// ── status STAGE = grouping satu-sumber untuk Tracker + Presentation (window.TrackerStatusStages) ──
// stage: new | inprogress (9 status pipeline) | other (status di luar pipeline) | closed | hold | rejected
const STAGES = (typeof window !== "undefined" && window.TrackerStatusStages) || null;
// status name dari statusId. Pakai stage module bila ada (id → name satu sumber), fallback mapOpStatusId global.
const statusNameOf = (wp) => (STAGES ? STAGES.byId(wp.statusId || 0) : mapOpStatusId(wp.statusId || 0));
const stageOf = (name) => (STAGES ? STAGES.stageOf(name) : (name === "Closed" ? "closed" : name === "New" ? "new" : STALLED(name) ? "hold" : "inprogress"));
// stalled = parked/cancelled → excluded from progress math entirely
const STALLED = (s) => s === "On Hold" || s === "On hold" || s === "Rejected";
const IS_DONE = (s) => s === "Closed";
const statusWeight = (s) => (STATUS_WEIGHT[s] != null ? STATUS_WEIGHT[s] : 45);
// ── Difficulty from ROADMAP-META "Impact/Effort/Testing: X / Y / Z" in description ──
// Difficulty driven by Effort + Testing only (how hard to build+test), not Impact.
// Score H=3,M=2,L=1; "-"/missing skipped. avg≥2.5 Hard, ≥1.5 Medium, <1.5 Easy.
// No parsable Effort/Testing → "Unknown".
function diffFromIet(effort, testing) {
  const S = { H: 3, M: 2, L: 1 };
  const scores = [effort, testing].map(v => S[String(v || "").trim().toUpperCase()]).filter(v => v != null);
  if (!scores.length) return "Unknown";
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return avg >= 2.5 ? "Hard" : avg >= 1.5 ? "Medium" : "Easy";
}
function wpDifficulty(wp, ietOverlay) {
  const desc = wp.description || wp.rawDescription || "";
  const m = desc.match(/Impact\/Effort\/Testing:\s*([^\n<]+)/i);
  if (m) {
    const parts = m[1].split("/").map(s => s.trim().toUpperCase());
    if (parts.length === 3) return diffFromIet(parts[1], parts[2]); // baris OP menang, meski nilainya tak terbaca
  }
  // FALLBACK (2026-11-24): IET yang diisi di Roadmap tapi belum di-push ke OP.
  // Sumber: overlay roadmap_op_edits_v1 (.roadmap-seed.json). OP tetap menang bila barisnya ada.
  const ed = ietOverlay && ietOverlay[String(wp.id)];
  if (ed && (ed.effort || ed.testing)) return diffFromIet(ed.effort, ed.testing);
  return "Unknown";
}
// ── version ordering: ascending by numeric segments (2.8.3 < 2.8.4 < 2.8.10), then by name ──
function verSortKey(name) {
  const nums = String(name || "").match(/\d+/g);
  return nums ? nums.map(Number) : [];
}
function cmpVersion(a, b) {
  const ka = verSortKey(a.name), kb = verSortKey(b.name);
  const n = Math.max(ka.length, kb.length);
  for (let i = 0; i < n; i++) {
    const da = ka[i] == null ? -1 : ka[i], db = kb[i] == null ? -1 : kb[i];
    if (da !== db) return da - db;
  }
  return String(a.name || "").localeCompare(String(b.name || ""));
}
// ── TrackerPage: Project Tracker connected to OpenProject ──
function TrackerPage() {
    const DV2 = window.DV2, dv2Card = window.dv2Card, dv2SecTitle = window.dv2SecTitle, dv2Root = window.dv2Root;
  const [versions, setVersions] = React.useState([]);
  const [statuses, setStatuses] = React.useState([]);
  // multi-select versions. [{id, name}, …]. Migrate legacy single tp_ver → tp_vers.
  const [selVers, setSelVers] = React.useState(() => {
    try {
      const multi = JSON.parse(localStorage.getItem("tp_vers") || "null");
      if (Array.isArray(multi)) return multi;
      const single = JSON.parse(localStorage.getItem("tp_ver") || "null");
      return single ? [single] : [];
    } catch { return []; }
  });
  const [verOpen, setVerOpen] = React.useState(false);
  // view filter atas version terpilih: "all" (gabungan) | "<id>" (satu version saja)
  const [verView, setVerView] = React.useState(() => localStorage.getItem("tp_verView") || "all");
  const [wps, setWps] = React.useState([]);
  // version schedule dari roadmap (app_state version_schedule_v1): { [versionId]: {anchor, target} }
  // dipakai untuk date-range label — start/due per VERSION (roadmap), bukan min/max tanggal per WP (OP).
  const [verSchedule, setVerSchedule] = React.useState({});
  // planner config per-version (people/cap/wh) untuk compression — { [versionId]: {people,cap,workHoursPerDay} }
  const [plannerCfgByVer, setPlannerCfgByVer] = React.useState({});
  const [loading, setLoading] = React.useState(false);
  const [timeFilter, setTimeFilter] = React.useState(() => localStorage.getItem("tp_time") || "all");
  const [userFilter, setUserFilter] = React.useState(() => localStorage.getItem("tp_user") || "all");
  const [selUser, setSelUser] = React.useState(() => { try { return JSON.parse(localStorage.getItem("tp_selUser") || "null"); } catch { return null; } });
  const [selCat, setSelCat] = React.useState(null); // milestone-breakdown: selected category slug (null = show all grouped)
  const [mbStatus, setMbStatus] = React.useState("active"); // active | all | done | hold
  const [mbQ, setMbQ] = React.useState("");
  // milestone breakdown: pecah task per STATUS OP (In specification → Developed → Tested dst), bukan cuma per kategori.
  // Default ON — tanpa ini Developed/Tested tenggelam di antara "In progress" (semua masih stage In Progress).
  const [mbGroupStatus, setMbGroupStatus] = React.useState(() => localStorage.getItem("tp_mbGroupStatus") !== "0");
  const [mbOpen, setMbOpen] = React.useState({}); // wp.id -> expanded
  const [statExpand, setStatExpand] = React.useState(false); // Task Status: expand "In Progress" into 9 sub-statuses
  const [actionsOpen, setActionsOpen] = React.useState(false); // popup berisi Present/Operator/Export/History
  // ── Export history: tiap Export HTML otomatis tersimpan (file di export report/ + summary di DB) ──
  const [histOpen, setHistOpen] = React.useState(false);
  const [hist, setHist] = React.useState([]);       // metadata list (newest first; summary ringkas ikut)
  const [cmpA, setCmpA] = React.useState(null);     // {meta, full} export "sebelum"
  const [cmpB, setCmpB] = React.useState(null);     // {meta, full} export "sesudah" (null = live sekarang)
  // ── Sync kategori dengan Roadmap (IDB). Override manual (roadmap_ms_docs_v1) + vocab custom (roadmap_cfg_v1). ──
  // Mirror ui-roadmap.js wpCategoryOf + mergeCategoryVocab so Tracker milestones match Roadmap exactly.
  const [catOverride, setCatOverride] = React.useState({}); // { [opId]: categorySlug }
  const [catVocab, setCatVocab] = React.useState(RM_CATS);  // active vocab (merged defaults + custom)
  React.useEffect(() => {
    let dead = false;
    (async () => {
      try {
        if (!window.loadRoadmapIDB) return;
        const docs = await window.loadRoadmapIDB("roadmap_ms_docs_v1");
        if (!dead && docs && typeof docs === "object") {
          const ov = {};
          Object.keys(docs).forEach((id) => { const c = docs[id] && docs[id].category; if (c) ov[id] = c; });
          setCatOverride(ov);
        }
        const cfg = await window.loadRoadmapIDB("roadmap_cfg_v1");
        if (!dead && cfg) {
          const v = Array.isArray(cfg.categoryVocab) ? cfg.categoryVocab : [];
          const rm = Array.isArray(cfg.categoryVocabRemoved) ? cfg.categoryVocabRemoved : [];
          const merged = (window.rmMergeCategoryVocab ? window.rmMergeCategoryVocab(v, rm) : RM_CATS);
          if (merged && merged.length) setCatVocab(merged);
        }
      } catch (_) {}
    })();
    return () => { dead = true; };
  }, []);
  // active vocab lookups (rebuilt when catVocab changes) — override module-level constants for this render
  const RM_CAT_NAME = {}, RM_CAT_TIER = {}, RM_CAT_ORDER = {};
  catVocab.forEach((c, i) => { RM_CAT_NAME[c.slug] = c.name; RM_CAT_TIER[c.slug] = c.tier; RM_CAT_ORDER[c.slug] = i; });
  // category resolver: manual override wins, else keyword suggest (identical to Roadmap's wpCategoryOf)
  const wpCategory = (wp) => catOverride[wp.id] || (window.rmSuggestCategory ? window.rmSuggestCategory(wp.subject || wp.typeName || "", wp.description || "") : "ops");
  // persist tracker state to localStorage
  React.useEffect(() => { try { localStorage.setItem("tp_vers", JSON.stringify(selVers)); localStorage.removeItem("tp_ver"); } catch {} }, [selVers]);
  React.useEffect(() => { localStorage.setItem("tp_verView", verView); }, [verView]);
  // reset view filter ke "all" bila version yang dipilih untuk view sudah tidak ada di selVers
  React.useEffect(() => {
    if (verView !== "all" && !selVers.some(v => String(v.id) === String(verView))) setVerView("all");
  }, [selVers, verView]);
  React.useEffect(() => { localStorage.setItem("tp_time", timeFilter); }, [timeFilter]);
  React.useEffect(() => { localStorage.setItem("tp_user", userFilter); }, [userFilter]);
  React.useEffect(() => { try { selUser ? localStorage.setItem("tp_selUser", JSON.stringify(selUser)) : localStorage.removeItem("tp_selUser"); } catch {} }, [selUser]);
  // ── Export history helpers ──
  const loadHist = React.useCallback(async () => {
    try {
      const r = await fetch("/api/dashboard/tracker-history");
      const d = await r.json();
      if (d.ok) setHist(d.history || []);
    } catch (_) {}
  }, []);
  React.useEffect(() => { if (histOpen) loadHist(); }, [histOpen, loadHist]);
  // Load history once on mount so the "last progress" baseline (newest export) is ready
  // for the Overall donut sublabel + Present mode, without opening the History panel.
  React.useEffect(() => { loadHist(); }, [loadHist]);
  // IDs of exports created in THIS session. The baseline must compare against the last history
  // BEFORE the current export — so an export made now must not become its own baseline.
  const [justExportedIds, setJustExportedIds] = React.useState(() => new Set());
  // refresh daftar saat presentation tab menyimpan export baru (event lintas-tab via BroadcastChannel)
  React.useEffect(() => {
    let bc;
    const markExported = (id) => { if (id) setJustExportedIds(prev => { const n = new Set(prev); n.add(String(id)); return n; }); };
    try { bc = new BroadcastChannel("tracker-history"); bc.onmessage = (e) => { markExported(e && e.data && e.data.saved); loadHist(); }; } catch (_) {}
    const onEvt = (e) => { markExported(e && e.detail && e.detail.id); loadHist(); };
    window.addEventListener("tracker-history-saved", onEvt);
    return () => { try { bc && bc.close(); } catch (_) {} window.removeEventListener("tracker-history-saved", onEvt); };
  }, [loadHist]);
  // status name per wp (reuse mapOpStatusId; snapshot wps carry statusId)
  const snapStatusName = (wp) => mapOpStatusId(wp.statusId || 0);
  // build per-category + overall summary from an arbitrary wps[] (LIVE side only; server entries carry their own summary)
  const summarizeSnap = (list) => {
    const DONE = (s) => IS_DONE(s), STALL = (s) => STALLED(s);
    const cats = {};
    let owSum = 0, owActive = 0;
    list.forEach((wp) => {
      const st = snapStatusName(wp);
      const cat = wpCategory(wp);
      const c = cats[cat] || (cats[cat] = { n: 0, done: 0, prog: 0, hold: 0, planned: 0, est: 0, spent: 0, wsum: 0, active: 0, byStage: {} });
      c.n++;
      const sg = STAGES ? STAGES.stageOf(st) : "inprogress";
      c.byStage[sg] = (c.byStage[sg] || 0) + 1; // pecahan stage (inprogress vs other) ikut snapshot history
      c.est += opHours(wp.estimatedTime); c.spent += opHours(wp.spentTime);
      if (STALL(st)) c.hold++;
      else { c.wsum += statusWeight(st); c.active++; if (DONE(st)) c.done++; else if (st === "New") c.planned++; else c.prog++; }
      if (!STALL(st)) { owSum += statusWeight(st); owActive++; }
    });
    Object.values(cats).forEach((c) => { c.pct = c.active ? Math.round(c.wsum / c.active) : 0; });
    return {
      n: list.length,
      pct: owActive ? Math.round(owSum / owActive) : 0,
      done: list.filter((w) => IS_DONE(snapStatusName(w))).length,
      est: list.reduce((s, w) => s + opHours(w.estimatedTime), 0),
      spent: list.reduce((s, w) => s + opHours(w.spentTime), 0),
      cats,
    };
  };
  const fetchHistFull = async (id) => {
    const r = await fetch("/api/dashboard/tracker-history?id=" + encodeURIComponent(id));
    const d = await r.json();
    if (!d.ok) throw new Error(d.error || "gagal muat history");
    return d.entry; // { ...meta, summary, wps:[{id,subject,statusId}] }
  };
  const deleteHist = async (id, withFile) => {
    if (!window.confirm(withFile ? "Hapus entri history INI + file HTML-nya?" : "Hapus entri history ini? (file HTML di export report/ tetap ada)")) return;
    try {
      await fetch("/api/dashboard/tracker-history/" + encodeURIComponent(id) + (withFile ? "?withFile=1" : ""), { method: "DELETE" });
      if (cmpA && cmpA.meta.id === id) setCmpA(null);
      if (cmpB && cmpB.meta && cmpB.meta.id === id) setCmpB(null);
      loadHist();
    } catch (_) {}
  };
  // fetch OP meta on mount
  React.useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const r = await fetch("/api/dashboard/openproject/meta?projectId=7");
        const d = await r.json();
        if (!dead && d.ok) {
          setVersions(d.versions || []);
          setStatuses(d.statuses || []);
          // restore saved versions (revalidate against fetched list) or auto-select first
          const vs = d.versions || [];
          setSelVers(prev => {
            const valid = (prev || [])
              .map(p => vs.find(v => String(v.id) === String(p.id)))
              .filter(Boolean)
              .map(v => ({ id: v.id, name: v.name }));
            if (valid.length) return valid;
            return vs.length ? [{ id: vs[0].id, name: vs[0].name }] : [];
          });
        }
      } catch (_) {}
    })();
    return () => { dead = true; };
  }, []);
  // fetch version schedule (anchor/target per version) dari roadmap — sekali di mount
  React.useEffect(() => {
    let dead = false;
    (async () => {
      try {
        const r = await fetch("/api/dashboard/version-schedule");
        const d = await r.json();
        if (!dead && d.ok && d.schedule) setVerSchedule(d.schedule);
      } catch (_) {}
    })();
    return () => { dead = true; };
  }, []);
  // fetch planner config (people/cap/wh) per version terpilih — untuk compression dev/qa (OQ-3)
  React.useEffect(() => {
    if (!selVers.length) return;
    let dead = false;
    (async () => {
      const out = {};
      await Promise.all(selVers.map(async (v) => {
        try {
          const r = await fetch("/api/dashboard/planner-people?versionId=" + encodeURIComponent(v.id));
          const d = await r.json();
          if (d && d.ok) out[String(v.id)] = { people: d.people || [], cap: typeof d.cap === "number" ? d.cap : 0.8, workHoursPerDay: d.workHoursPerDay || 8 };
        } catch (_) {}
      }));
      if (!dead) setPlannerCfgByVer(out);
    })();
    return () => { dead = true; };
  }, [selVers.map(v => v.id).sort((a, b) => a - b).join(",")]);
  // ── IET overlay fallback (2026-11-24): roadmap edits (roadmap_op_edits_v1) yang belum di-push ke OP.
  // Dipakai wpDifficulty saat deskripsi OP tidak punya baris Impact/Effort/Testing. OP tetap menang.
  const [ietOverlay, setIetOverlay] = React.useState({});
  React.useEffect(() => {
    let dead = false;
    (async () => {
      try {
        let raw = null;
        if (window.loadRoadmapIDB) raw = await window.loadRoadmapIDB("roadmap_op_edits_v1");
        if (!raw || typeof raw !== "object") {
          const p = window.RM_SEED_PATH || "Assessments/audit/00-Timeline/.roadmap-seed.json";
          const r = await fetch("/api/files/content?path=" + encodeURIComponent(p));
          if (r.ok) raw = (JSON.parse(await r.text()) || {})["roadmap_op_edits_v1"];
        }
        if (!dead && raw && typeof raw === "object") setIetOverlay(raw);
      } catch (_) {}
    })();
    return () => { dead = true; };
  }, []);
  // fetch WPs when selected versions change
  const verIdsKey = selVers.map(v => v.id).sort((a, b) => a - b).join(",");
  React.useEffect(() => {
    if (!selVers.length) { setWps([]); return; }
    let dead = false;
    setLoading(true);
    (async () => {
      try {
        const r = await fetch("/api/dashboard/openproject/work-packages?versionIds=" + verIdsKey + "&pageSize=500&withTimesheet=1");
        const d = await r.json();
        if (!dead) setWps(d.ok ? (d.allWorkPackages || d.workPackages || []) : []);
      } catch (_) { if (!dead) setWps([]); }
      if (!dead) setLoading(false);
    })();
    return () => { dead = true; };
  }, [verIdsKey]);
  // date helpers — rolling window based on updatedAt (activity)
  const now = new Date();
  const day = 24 * 60 * 60 * 1000;
  const wpInRange = (wp) => {
    if (timeFilter === "all") return true;
    const ts = new Date(wp.updatedAt || wp.createdAt || 0);
    if (isNaN(ts)) return timeFilter !== "all" && timeFilter !== "lastweek" && timeFilter !== "lastmonth"; // no date → show only if not strict
    const age = now - ts;
    if (timeFilter === "week") return age <= 7 * day;
    if (timeFilter === "lastweek") return age > 7 * day && age <= 14 * day;
    if (timeFilter === "month") return age <= 30 * day;
    if (timeFilter === "lastmonth") return age > 30 * day && age <= 60 * day;
    return true;
  };
  // ── Kontributor WP = union( assignee resmi, semua pelogger timesheet ) ──
  // WP tanpa assignee TAPI ada yang log jam → diatribusikan ke pelogger (bukan Unassigned).
  // Unassigned hanya bila tak ada assignee DAN tak ada pelogger.
  const wpPeople = (wp) => {
    const s = new Set();
    if (wp.assigneeName) s.add(wp.assigneeName);
    (wp.timesheetUsers || []).forEach(u => { if (u && u.name) s.add(u.name); });
    return s.size ? [...s] : ["Unassigned"];
  };
  // filter WPs by time + user (user match = assignee ATAU pelogger)
  const filtered = wps
    .filter(wp => verView === "all" || String(wp.versionId) === String(verView))
    .filter(wpInRange).filter(wp => !selUser || wpPeople(wp).includes(selUser));
  // selected versions sorted ascending (2.8.3 < 2.8.4). Used for version→category grouping.
  const selVersSorted = selVers.slice().sort(cmpVersion);
  // resolve a WP's version {id, name}: prefer response versionId, else fall back by matching selVers count=1
  const wpVersion = (wp) => {
    const vid = wp.versionId != null ? String(wp.versionId) : null;
    if (vid) {
      const m = selVersSorted.find(v => String(v.id) === vid);
      return { id: vid, name: (m && m.name) || wp.versionName || ("v" + vid) };
    }
    // no versionId on WP (older payload): if only one version selected, attribute to it
    if (selVersSorted.length === 1) return selVersSorted[0];
    return { id: "_none", name: wp.versionName || "Tanpa Version" };
  };
  // unique people for per-user filter = union assignee + pelogger timesheet across all WPs
  const users = [...new Set(wps.flatMap(w => {
    const s = [];
    if (w.assigneeName) s.push(w.assigneeName);
    (w.timesheetUsers || []).forEach(u => { if (u && u.name) s.push(u.name); });
    return s;
  }))].sort();
  // stats from filtered WPs
  const total = filtered.length;
  const statusGroups = {};
  filtered.forEach(wp => { const s = mapOpStatusId(wp.statusId || 0); statusGroups[s] = (statusGroups[s] || 0) + 1; });
  const prioGroups = {};
  filtered.forEach(wp => { const p = prioFromOp(wp.priorityName); prioGroups[p] = (prioGroups[p] || 0) + 1; });
  const byAssignee = {};
  filtered.forEach(wp => {
    const isClosed = mapOpStatusId(wp.statusId || 0) === "Closed";
    // union: setiap orang yang terlibat (assignee ATAU pelogger) dapat +1 keterlibatan di WP ini
    wpPeople(wp).forEach(name => {
      if (!byAssignee[name]) byAssignee[name] = { total: 0, closed: 0 };
      byAssignee[name].total++;
      if (isClosed) byAssignee[name].closed++;
    });
  });
  const closedCount = filtered.filter(wp => mapOpStatusId(wp.statusId || 0) === "Closed").length;
  // overall weighted completion (stalled hold+reject excluded from divisor) — matches milestone math
  let owSum = 0, owActive = 0;
  filtered.forEach(wp => { const s = mapOpStatusId(wp.statusId || 0); if (STALLED(s)) return; owSum += statusWeight(s); owActive++; });
  const overallPct = owActive ? Math.round(owSum / owActive) : 0;
  // ── "Last progress" baseline for the Overall donut ──
  // Baseline = export TERAKHIR untuk VERSION + VIEW yang SAMA dengan yang sedang dilihat (user 2026-11-10).
  // Bug lama: ambil histWithSummary[1] global → bisa dari version lain (2.8.4 live vs 2.8.3 baseline → turun palsu).
  // Sekarang: label version = sama persis spt saat export (join nama kalau All Versions, else nama version aktif);
  // view = "all" (All Versions) atau nama version spesifik. Match h.version === label; ambil yang terbaru.
  const curVersionLabel = verView === "all"
    ? selVersSorted.map(v => v.name).join(", ")
    : (selVersSorted.find(v => String(v.id) === String(verView)) || {}).name || "";
  const histWithSummary = (hist || []).filter(h =>
    h && h.summary && typeof h.summary.pct === "number"
    && !justExportedIds.has(String(h.id))
    && String(h.version || "") === curVersionLabel // version + view HARUS sama (label mencakup keduanya)
  );
  const lastHist = histWithSummary[0] || null; // terbaru untuk version+view ini
  const lastPct = lastHist ? lastHist.summary.pct : null;
  const lastDelta = lastPct != null ? overallPct - lastPct : null;
  const R = 46, C = 2 * Math.PI * R, dash = (overallPct / 100) * C;
  // status bar config
  const STATUS_COLORS = { "New": DV2.T3, "In specification": DV2.PUR, "Specified": DV2.PUR, "Confirmed": DV2.PUR, "In progress": DV2.INFO, "Developed": DV2.CYAN, "Waiting Merge Request": DV2.CYAN, "In testing": DV2.INFO, "Tested": DV2.GRN, "Test failed": DV2.RED, "Closed": DV2.GRN, "On Hold": DV2.ORG, "Rejected": DV2.RED };
  // 9 pipeline statuses collapse into one "In Progress" top-level bar (click to expand). Order = linear PRD→prod.
  const PIPELINE = ["In specification", "Specified", "Confirmed", "In progress", "Developed", "Waiting Merge Request", "In testing", "Tested", "Test failed"];
  const pipelineCount = PIPELINE.reduce((n, k) => n + (statusGroups[k] || 0), 0);
  const pipelineBars = PIPELINE.map(k => [k, statusGroups[k] || 0, STATUS_COLORS[k]]).filter(x => x[1] > 0);
  const pipelineMax = Math.max(1, ...pipelineBars.map(s => s[1]));
  // top-level bars: New, In Progress (aggregate+expandable), Closed, On Hold, Rejected
  const statusBars = [
    ["New", statusGroups["New"] || 0, STATUS_COLORS["New"], false],
    ["In Progress", pipelineCount, DV2.INFO, true],   // 4th slot = expandable flag
    ["Closed", statusGroups["Closed"] || 0, STATUS_COLORS["Closed"], false],
    ["On Hold", statusGroups["On Hold"] || 0, STATUS_COLORS["On Hold"], false],
    ["Rejected", statusGroups["Rejected"] || 0, STATUS_COLORS["Rejected"], false],
  ];
  // ── Stage strip (2026-12-01): pecahan status di dalam "Aktif" ──
  // "In Progress" = 9 status pipeline; status di luar pipeline (Amazing, Interview HR, bug triage OP) dulu
  // disembunyikan (jatuh ke "In progress" tanpa nama) → sekarang stage "Lainnya" dengan daftar statusnya.
  const stageGroups = {};
  filtered.forEach(wp => { const sg = stageOf(statusNameOf(wp)); (stageGroups[sg] = stageGroups[sg] || {})[statusNameOf(wp)] = ((stageGroups[sg] || {})[statusNameOf(wp)] || 0) + 1; });
  const stageStrip = STAGES ? STAGES.group(Object.keys(stageGroups).reduce((acc, sg) => {
    Object.keys(stageGroups[sg]).forEach(name => { acc[name] = (acc[name] || 0) + stageGroups[sg][name]; });
    return acc;
  }, {})) : null;
  const STAGE_COLOR = { new: DV2.T3, inprogress: DV2.INFO, other: DV2.PUR, closed: DV2.GRN, hold: DV2.ORG, rejected: DV2.RED };
  const STAGE_LABEL = { new: "New", inprogress: "In Progress", other: "Lainnya", closed: "Closed", hold: "On hold", rejected: "Rejected" };
  const barMax = Math.max(1, ...statusBars.map(s => s[1]));
  const prioColor = { P0: DV2.RED, P1: DV2.ORG, P2: DV2.PUR, P3: DV2.T3 };
  const prioBars = ["P0", "P1", "P2", "P3"].map(p => [p, prioGroups[p] || 0, prioColor[p]]);
  // ── Date range label: SUMBER UTAMA = roadmap version schedule ──
  // Version yang dihitung = yang sedang tampil: verView "all" → semua selVers; verView "<id>" → version itu saja.
  // start = anchor, end = TARGET manual (yang di-set di roadmap). estEnd TIDAK dipakai sbg end-date —
  // estEnd (hasil jam) hanya untuk hitung compression % di bawah. Ini sesuai keputusan user 2026-11-10:
  // "tracker start=anchor, end=target manual; estEnd cuma untuk % compression, bukan end-date".
  // Fallback ke min/max tanggal WP (`filtered`) HANYA bila tak satu pun version punya schedule di roadmap.
  const schedVers = verView === "all" ? selVersSorted : selVersSorted.filter(v => String(v.id) === String(verView));
  let endSource = null; // "target" | "anchor" — sumber end-date untuk label
  const schedDates = schedVers.flatMap(v => {
    const s = verSchedule[String(v.id)]; if (!s) return [];
    const end = s.target || s.anchor; // end = target manual (anchor kalau target belum di-set)
    if (s.target) { if (endSource !== "anchor-only") endSource = "target"; } else if (!endSource) endSource = "anchor";
    return [s.anchor, end].filter(Boolean);
  }).filter(Boolean).sort();
  // fallback: tanggal WP (sudah ikut verView + time + user)
  const wpDates = filtered.flatMap(wp => [wp.startDate, wp.dueDate].filter(Boolean)).sort();
  const allDates = schedDates.length ? schedDates : wpDates;
  const dateFromRoadmap = schedDates.length > 0;
  const endSourceLabel = endSource === "target" ? "target/deadline manual (dari roadmap)" : endSource === "anchor" ? "tanggal mulai (target belum di-set)" : "";
  const fmtDate = (iso) => { const d = new Date(iso); if (isNaN(d)) return ""; return d.getDate() + " " + ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"][d.getMonth()] + " " + d.getFullYear(); };
  const dateRange = allDates.length >= 2 ? fmtDate(allDates[0]) + " – " + fmtDate(allDates[allDates.length - 1]) : "";
  // ── Compression (OQ-3): end-date HOUR (estEnd) vs end-date MANUAL (target), per version aktif ──
  // needed = workdays(anchor → estEnd), window = workdays(anchor → target). rate = (needed-window)/window×100.
  // +OVER = estimasi lewat deadline manual; −UNDER = muat. Dihitung dari version_schedule_v1 (sumber sama roadmap).
  const PE = window.PlannerEngine;
  const workdaysLen = (a, b) => (PE && PE.workdaysBetween && a && b && a <= b) ? PE.workdaysBetween(a, b).length : null;
  const compRows = schedVers.map(v => {
    const s = verSchedule[String(v.id)]; if (!s || !s.anchor) return null;
    const estEnd = s.estEnd || null, target = s.target || null;
    const windowWd = workdaysLen(s.anchor, target);
    const neededWd = workdaysLen(s.anchor, estEnd);
    const rate = (windowWd && neededWd != null && windowWd > 0) ? Math.round(((neededWd - windowWd) / windowWd) * 1000) / 10 : null;
    return { id: String(v.id), name: v.name, anchor: s.anchor, estEnd, target, endMode: s.endMode || (estEnd ? "auto" : target ? "manual" : null), windowWd, neededWd, rate, fits: (estEnd && target) ? estEnd <= target : null };
  }).filter(Boolean);
  // agregat untuk strip header: rate rata-rata berbobot (pakai yang punya rate), + info endMode dominan
  const compWithRate = compRows.filter(r => r.rate != null);
  const compAgg = compWithRate.length ? {
    rate: Math.round((compWithRate.reduce((a, r) => a + r.rate, 0) / compWithRate.length) * 10) / 10,
    anyOver: compWithRate.some(r => r.rate > 0),
    n: compWithRate.length,
  } : null;
  const TIME_OPTS = [["week", "This Week"], ["lastweek", "Last Week"], ["month", "This Month"], ["lastmonth", "Last Month"], ["all", "All"]];
  const col = (title, items) => (
    <div style={dv2Card}>
      <div style={dv2SecTitle}>{title}</div>
      <div style={{ display: "flex", alignItems: "flex-end", gap: "clamp(10px,.8vw,20px)", height: "clamp(120px,10vw,240px)" }}>
        {items.map(([k, v, c]) => (
          <div key={k} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 6 }}>
            <div style={{ fontSize: "clamp(11px,.72vw,18px)", color: DV2.T2 }}>{v}</div>
            <div style={{ width: "100%", height: Math.round((v / Math.max(1, ...items.map(x => x[1]))) * 90) + 6, background: c, borderRadius: "4px 4px 0 0" }} />
            <div style={{ fontSize: "clamp(10px,.62vw,16px)", color: DV2.T3, textAlign: "center" }}>{k}</div>
          </div>
        ))}
      </div>
    </div>
  );
  const hbarCol = (title, items, max, textVals) => (
    <div style={dv2Card}>
      <div style={dv2SecTitle}>{title}</div>
      <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
        {items.map(([k, v, c, disp]) => {
          const num = typeof v === "number" ? v : parseFloat(v) || 0;
          return (
          <div key={k} style={{ display: "flex", alignItems: "center", gap: 8 }}>
            <div style={{ width: "clamp(90px,6vw,150px)", fontSize: "clamp(11px,.68vw,18px)", color: DV2.T2, textAlign: "right" }}>{k}</div>
            <div style={{ flex: 1, height: "clamp(14px,1vw,22px)", background: DV2.BORDER, borderRadius: 4, overflow: "hidden" }}>
              <div style={{ width: Math.round((num / max) * 100) + "%", height: "100%", background: c }} />
            </div>
            <div style={{ width: textVals ? "clamp(72px,5vw,120px)" : "clamp(24px,2vw,44px)", fontSize: "clamp(11px,.68vw,18px)", color: DV2.T1, whiteSpace: "nowrap" }}>{disp != null ? disp : v}</div>
          </div>
          );
        })}
      </div>
    </div>
  );
  const pill = (text, color) => (
    <span style={{ display: "inline-block", padding: "2px 8px", borderRadius: 10, fontSize: 11, fontWeight: 600, color, background: color + "2E", whiteSpace: "nowrap" }}>{text}</span>
  );
  // difficulty from ROADMAP-META Effort+Testing in description (not priority)
  const diffGroups = { Easy: 0, Medium: 0, Hard: 0, Unknown: 0 };
  filtered.forEach(wp => { diffGroups[wpDifficulty(wp, ietOverlay)]++; });
  return (
    <div style={dv2Root}>
      {/* sub-header strip — matched to image: Project Tracker · version · date range + time/user filters */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: DV2.T1, position: "relative" }}>
          <span style={{ color: DV2.CYAN }}>▮</span>{" "}
          <span style={{ cursor: "pointer", borderBottom: "1px dotted " + DV2.T3 }} onClick={() => setVerOpen(v => !v)}>Project Tracker</span>
          {selVersSorted.length > 0 && <span style={{ color: DV2.T3, fontWeight: 400 }}>{" · "}{selVersSorted.length === 1 ? selVersSorted[0].name : selVersSorted.length + " versions"}{dateRange ? " · " : ""}{dateRange && <span title={dateFromRoadmap ? ("Roadmap · start = anchor version, end = " + endSourceLabel) : "Tanggal dari start/due WP OpenProject (roadmap belum set jadwal version)"} style={{ borderBottom: dateFromRoadmap ? "1px dotted " + DV2.CYAN : "1px dotted " + DV2.T3, color: dateFromRoadmap ? DV2.T2 : DV2.T3 }}>{dateRange}{!dateFromRoadmap ? " *" : ""}</span>}</span>}
          {/* compression chip: estEnd (jam) vs target (manual). End-date = target; estEnd hanya di tooltip. */}
          {compRows.length > 0 && compAgg && (
            <span style={{ marginLeft: 8, display: "inline-flex", alignItems: "center", gap: 6, verticalAlign: "middle" }}>
              <span title={"Compression: estimasi selesai (dari jam auto-schedule) vs deadline/target manual.\nStart–end yang ditampilkan = anchor–target (roadmap). estEnd hanya untuk % ini.\n\n" + compRows.map(r => r.name + ": target " + (r.target || "—") + " | estimasi " + (r.estEnd || "—") + " → " + (r.rate != null ? (r.rate > 0 ? "+" : "") + r.rate + "% " + (r.rate > 0 ? "OVER" : r.rate < 0 ? "UNDER" : "PAS") : "— (butuh anchor+estEnd+target)")).join("\n")}
                style={{ fontSize: 10, fontWeight: 700, padding: "1px 7px", borderRadius: 10, color: compAgg.anyOver ? DV2.RED : DV2.GRN, background: (compAgg.anyOver ? DV2.RED : DV2.GRN) + "1a", border: "1px solid " + (compAgg.anyOver ? DV2.RED : DV2.GRN) + "55", cursor: "help" }}>
                ⚡ {(compAgg.rate > 0 ? "▲ +" : compAgg.rate < 0 ? "▼ " : "")}{compAgg.rate}% {compAgg.anyOver ? "OVER" : "fits"}{compAgg.n > 1 ? " · " + compAgg.n + " ver" : ""}
              </span>
            </span>
          )}
          {verOpen && (
            <div style={{ position: "absolute", top: "100%", left: 0, marginTop: 4, background: DV2.CARD, border: "1px solid " + DV2.BORDER, borderRadius: 8, padding: 6, zIndex: 100, minWidth: 220, maxHeight: 300, overflowY: "auto" }}>
              <div style={{ display: "flex", gap: 8, padding: "2px 8px 6px", borderBottom: "1px solid " + DV2.BORDER, marginBottom: 4 }}>
                <span onClick={() => setSelVers(versions.map(v => ({ id: v.id, name: v.name })))} style={{ cursor: "pointer", fontSize: 11, color: DV2.CYAN }}>Select all</span>
                <span onClick={() => setSelVers([])} style={{ cursor: "pointer", fontSize: 11, color: DV2.T3 }}>Clear</span>
              </div>
              {versions.slice().sort(cmpVersion).map(v => {
                const on = selVers.some(s => String(s.id) === String(v.id));
                return (
                  <div key={v.id} onClick={() => setSelVers(prev => prev.some(s => String(s.id) === String(v.id)) ? prev.filter(s => String(s.id) !== String(v.id)) : [...prev, { id: v.id, name: v.name }])}
                    style={{ display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", fontSize: 12, cursor: "pointer", borderRadius: 4, color: on ? DV2.CYAN : DV2.T2, background: on ? DV2.CYAN + "18" : "transparent" }}>
                    <span style={{ width: 14, height: 14, borderRadius: 3, border: "1px solid " + (on ? DV2.CYAN : DV2.BORDER), background: on ? DV2.CYAN : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#fff", flexShrink: 0 }}>{on ? "✓" : ""}</span>
                    {v.name}
                  </div>
                );
              })}
              {versions.length === 0 && <div style={{ padding: 6, fontSize: 11, color: DV2.T3 }}>No versions found</div>}
            </div>
          )}
        </div>
        <div style={{ flex: 1 }} />
        {/* time filter — dropdown, default All */}
        <select value={timeFilter} onChange={(e) => setTimeFilter(e.target.value)}
          style={{ padding: "5px 10px", fontSize: 12, borderRadius: 6, background: DV2.PANEL, color: DV2.T1, border: "1px solid " + DV2.BORDER, cursor: "pointer", colorScheme: "dark" }}>
          {TIME_OPTS.map(([k, label]) => (
            <option key={k} value={k}>{label}</option>
          ))}
        </select>
        {/* user filter — toggle All/Per User; saat Per User aktif, dropdown user muncul di sebelahnya */}
        <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
          <div onClick={() => { const per = userFilter !== "per"; setUserFilter(per ? "per" : "all"); if (!per) setSelUser(null); }}
            title={userFilter === "per" ? "Per User (klik untuk All Users)" : "All Users (klik untuk Per User)"}
            style={{ display: "flex", alignItems: "center", gap: 6, cursor: "pointer", userSelect: "none" }}>
            <span style={{ width: 34, height: 18, borderRadius: 9, background: userFilter === "per" ? DV2.INFO : DV2.BORDER, position: "relative", transition: "background .15s", flexShrink: 0 }}>
              <span style={{ position: "absolute", top: 2, left: userFilter === "per" ? 18 : 2, width: 14, height: 14, borderRadius: "50%", background: "#fff", transition: "left .15s" }} />
            </span>
            <span style={{ fontSize: 12, fontWeight: 600, color: userFilter === "per" ? DV2.T1 : DV2.T3 }}>{userFilter === "per" ? "Per User" : "All Users"}</span>
          </div>
          {userFilter === "per" && (
            <select value={selUser || ""} onChange={(e) => setSelUser(e.target.value || null)}
              style={{ padding: "5px 10px", fontSize: 12, borderRadius: 6, background: DV2.PANEL, color: DV2.T1, border: "1px solid " + DV2.BORDER, cursor: "pointer", colorScheme: "dark", maxWidth: 180 }}>
              <option value="">All Users</option>
              {users.map(u => (<option key={u} value={u}>{u}</option>))}
            </select>
          )}
        </div>
        {/* version view filter: All selected vs specific selected version (only when >1 selected) */}
        {selVersSorted.length > 1 ? (
          <div style={{ display: "flex", border: "1px dashed " + DV2.BORDER, borderRadius: 6, overflow: "hidden", flexWrap: "wrap" }}>
            <div onClick={() => setVerView("all")}
              style={{ padding: "4px 12px", fontSize: 12, fontWeight: verView === "all" ? 600 : 400, cursor: "pointer",
                color: verView === "all" ? DV2.T1 : DV2.T3, background: verView === "all" ? DV2.CYAN + "22" : "transparent",
                borderRight: "1px solid " + DV2.BORDER }}>
              {verView === "all" && <span style={{ color: DV2.CYAN, marginRight: 4 }}>●</span>}All Versions
            </div>
            {selVersSorted.map((v, i) => (
              <div key={v.id} onClick={() => setVerView(String(v.id))}
                style={{ padding: "4px 12px", fontSize: 12, fontWeight: verView === String(v.id) ? 600 : 400, cursor: "pointer",
                  color: verView === String(v.id) ? DV2.T1 : DV2.T3, background: verView === String(v.id) ? DV2.CYAN + "22" : "transparent",
                  borderRight: i < selVersSorted.length - 1 ? "1px solid " + DV2.BORDER : "none" }}>{v.name}</div>
            ))}
          </div>
        ) : selVersSorted.length === 1 ? (
          <span style={{ padding: "4px 10px", borderRadius: 6, fontSize: 11, color: DV2.T2, background: DV2.PANEL, border: "1px solid " + DV2.BORDER }}>{selVersSorted[0].name}</span>
        ) : null}
        {/* Presentation Mode launcher — opens in a NEW TAB (self-contained, no close button) */}
        {!loading && total > 0 && (() => {
          const launch = (asOperator, autoExport) => {
            const periodMap = { week: "week14", lastweek: "week14", month: "month60", lastmonth: "month60", all: "all" };
            // data-only snapshot (functions can't cross tabs — new tab rebuilds via window.rmSuggestCategory + inline status map)
            const snap = {
              version: verView === "all" ? selVersSorted.map(v => v.name).join(", ") : (selVersSorted.find(v => String(v.id) === String(verView)) || {}).name || "",
              // multi-version split di presentation: kirim SEMUA version terpilih + list-nya (jangan pre-filter),
              // biar operator/present bisa toggle All Ver / per version. initialVer = filter view aktif di dashboard.
              versions: selVersSorted.map(v => ({ id: String(v.id), name: v.name })),
              initialVer: verView === "all" ? "all" : String(verView),
              wps: wps.map(w => ({ id: w.id, subject: w.subject, description: w.description, statusId: w.statusId, priorityName: w.priorityName, assigneeName: w.assigneeName, typeName: w.typeName, parentName: w.parentName, spentTime: w.spentTime, estimatedTime: w.estimatedTime, updatedAt: w.updatedAt, createdAt: w.createdAt, versionId: w.versionId, versionName: w.versionName })),
              initialPeriod: periodMap[timeFilter] || "all",
              // IET overlay fallback untuk Difficulty slide — trim ke 3 field biar snapshot tidak bengkak
              ietOverlay: (() => { const o = {}; Object.keys(ietOverlay || {}).forEach((id) => { const e = ietOverlay[id] || {}; if (e.impact || e.effort || e.testing) o[String(id)] = { impact: e.impact || "", effort: e.effort || "", testing: e.testing || "" }; }); return o; })(),
              // category sync with Roadmap: manual override + active vocab maps (functions can't cross tabs)
              catOverride,
              catName: RM_CAT_NAME, catTier: RM_CAT_TIER, catOrder: RM_CAT_ORDER,
              cost: (() => { try { return JSON.parse(localStorage.getItem("cost_store_v1") || "null"); } catch (e) { return null; } })(),
              // "Last progress" baseline for Present mode Overall slide: newest export's weighted %.
              // Present renders current donut + "last progress N%" sublabel from this (null = no history yet).
              baseline: lastPct != null ? { pct: lastPct, label: (lastHist && lastHist.label) || "", ts: (lastHist && lastHist.ts) || null } : null,
            };
            const key = "tp_snap_" + Date.now();
            try { localStorage.setItem(key, JSON.stringify(snap)); } catch (e) { alert("Gagal menyiapkan data presentation (storage penuh)."); return; }
            const url = "./tracker-presentation.html?snap=" + encodeURIComponent(key) + (asOperator ? "&mode=operator" : "") + (autoExport ? "&export=1" : "");
            window.open(url, "_blank");
          };
          return (
            <div style={{ position: "relative" }}>
              <span onClick={() => setActionsOpen(o => !o)} title="Present · Operator · Export · History"
                style={{ display: "inline-flex", alignItems: "center", gap: 6, padding: "5px 12px", borderRadius: 6, fontSize: 13, fontWeight: 600, color: "#fff", background: DV2.ACCENT || DV2.INFO, cursor: "pointer" }}>
                ⚡ Actions <span style={{ fontSize: 9, opacity: 0.8 }}>{actionsOpen ? "▲" : "▼"}</span>
              </span>
              {actionsOpen && (
                <>
                  <div onClick={() => setActionsOpen(false)} style={{ position: "fixed", inset: 0, zIndex: 199 }} />
                  <div style={{ position: "absolute", top: "100%", right: 0, marginTop: 6, background: DV2.CARD, border: "1px solid " + DV2.BORDER, borderRadius: 8, padding: 6, zIndex: 200, minWidth: 190, boxShadow: "0 8px 24px rgba(0,0,0,.4)" }}>
                    {[
                      ["▶", "Present", "Buka presentation mode (tab baru)", () => launch(false)],
                      ["◫", "Operator", "Buka operator/presenter mode (tab baru)", () => launch(true)],
                      ["⬇", "Export HTML", "Export semua slide (sesuai filter) ke HTML — otomatis tersimpan ke History", () => launch(false, true)],
                      ["🕑", "History", "Riwayat export — bandingkan progress antar waktu", () => setHistOpen(true)],
                    ].map(([icon, label, title, fn]) => (
                      <div key={label} title={title} onClick={() => { setActionsOpen(false); fn(); }}
                        style={{ display: "flex", alignItems: "center", gap: 10, padding: "8px 10px", fontSize: 12.5, color: DV2.T1, cursor: "pointer", borderRadius: 6 }}
                        onMouseEnter={(e) => e.currentTarget.style.background = DV2.PANEL}
                        onMouseLeave={(e) => e.currentTarget.style.background = "transparent"}>
                        <span style={{ width: 16, textAlign: "center" }}>{icon}</span>{label}
                      </div>
                    ))}
                  </div>
                </>
              )}
            </div>
          );
        })()}
      </div>
      {loading && <div style={{ padding: 20, fontSize: 13, color: DV2.T3 }}>Loading OP work packages…</div>}
      {!loading && !selVersSorted.length && <div style={{ padding: 20, fontSize: 13, color: DV2.T3 }}>Pilih satu atau lebih version di header untuk mulai.</div>}
      {!loading && selVersSorted.length > 0 && total === 0 && <div style={{ padding: 20, fontSize: 13, color: DV2.T3 }}>Tidak ada work packages di version terpilih.</div>}
      {!loading && total > 0 && (<>
      {/* hero row */}
      <div style={{ display: "grid", gridTemplateColumns: "340px 1fr", gap: 12, marginBottom: 16 }}>
        <div style={{ ...dv2Card, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
          <div style={{ ...dv2SecTitle, alignSelf: "flex-start" }}>Overall</div>
          <svg width="140" height="140" viewBox="0 0 120 120">
            <circle cx="60" cy="60" r={R} fill="none" stroke={DV2.BORDER} strokeWidth="12" />
            <circle cx="60" cy="60" r={R} fill="none" stroke={DV2.CYAN} strokeWidth="12"
              strokeLinecap="round" strokeDasharray={dash + " " + C} transform="rotate(-90 60 60)" />
            <text x="60" y="60" textAnchor="middle" dominantBaseline="central" fontSize="24" fontWeight="700" fill={DV2.T1}>{overallPct + "%"}</text>
          </svg>
          {lastPct != null ? (
            <div style={{ marginTop: 6, fontSize: 11.5, color: DV2.T3, textAlign: "center" }}>
              last progress <b style={{ color: DV2.T2 }}>{lastPct}%</b>
              {lastDelta !== 0 ? (
                <span style={{ marginLeft: 6, color: lastDelta > 0 ? DV2.GRN : DV2.RED, fontWeight: 600 }}>
                  {(lastDelta > 0 ? "▲+" : "▼") + lastDelta}
                </span>
              ) : (
                <span style={{ marginLeft: 6, color: DV2.T3 }}>(tetap)</span>
              )}
            </div>
          ) : null}
        </div>
        <div style={dv2Card}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginBottom: 12 }}>
            <div style={dv2SecTitle}>Task Status</div>
            <div style={{ fontSize: 22, fontWeight: 700, color: DV2.T1 }}>Total {total}</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column", gap: 8 }}>
            {statusBars.map(([k, v, c, expandable]) => (
              <React.Fragment key={k}>
                <div
                  onClick={expandable ? () => setStatExpand(e => !e) : undefined}
                  style={{ display: "flex", alignItems: "center", gap: 10, cursor: expandable ? "pointer" : "default" }}>
                  <div style={{ width: 90, fontSize: 11, color: DV2.T2, textAlign: "right", display: "flex", gap: 4, justifyContent: "flex-end", alignItems: "center" }}>
                    {expandable ? <span style={{ color: statExpand ? DV2.CYAN : DV2.T3, transform: statExpand ? "rotate(90deg)" : "none", display: "inline-block", transition: "transform .12s", fontSize: 10 }}>▸</span> : null}
                    <span style={{ fontWeight: expandable ? 600 : 400, color: expandable ? DV2.T1 : DV2.T2 }}>{k}</span>
                  </div>
                  <div style={{ flex: 1, height: 14, background: DV2.BORDER, borderRadius: 4, overflow: "hidden" }}>
                    <div style={{ width: Math.round((v / barMax) * 100) + "%", height: "100%", background: c }} />
                  </div>
                  <div style={{ width: 24, fontSize: 11, color: DV2.T1 }}>{v}</div>
                </div>
                {expandable && statExpand ? (
                  <div style={{ margin: "0 0 2px 14px", paddingLeft: 12, borderLeft: "2px solid " + DV2.CYAN, display: "flex", flexDirection: "column", gap: 6 }}>
                    {pipelineBars.length === 0 ? (
                      <div style={{ fontSize: 10.5, color: DV2.T3, padding: "2px 0" }}>Tidak ada task di pipeline.</div>
                    ) : pipelineBars.map(([sk, sv, sc]) => (
                      <div key={sk} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                        <div style={{ width: 84, fontSize: 10.5, color: DV2.T2, textAlign: "right", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={sk}>{sk}</div>
                        <div style={{ flex: 1, height: 11, background: DV2.BORDER, borderRadius: 3, overflow: "hidden" }}>
                          <div style={{ width: Math.round((sv / pipelineMax) * 100) + "%", height: "100%", background: sc }} />
                        </div>
                        <div style={{ width: 22, fontSize: 10.5, color: DV2.T1 }}>{sv}</div>
                      </div>
                    ))}
                    {/* stage Lainnya: status OP di luar 9 pipeline — dulu tidak tampil sama sekali */}
                    {(() => {
                      const others = stageStrip ? stageStrip.stages.find(s => s.slug === "other") : null;
                      if (!others || !others.total) return null;
                      return (
                        <div style={{ marginTop: 4, paddingTop: 6, borderTop: "1px dashed " + DV2.BORDER }}>
                          <div style={{ fontSize: 10, color: DV2.PUR, fontWeight: 700, letterSpacing: .4, marginBottom: 4 }}>LAINNYA (status di luar pipeline) · {others.total}</div>
                          {others.subs.map(x => (
                            <div key={x.name} style={{ display: "flex", alignItems: "center", gap: 10 }}>
                              <div style={{ width: 84, fontSize: 10.5, color: DV2.T2, textAlign: "right", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }} title={x.name}>{x.name}</div>
                              <div style={{ flex: 1, height: 11, background: DV2.BORDER, borderRadius: 3, overflow: "hidden" }}>
                                <div style={{ width: x.pct + "%", height: "100%", background: DV2.PUR }} />
                              </div>
                              <div style={{ width: 22, fontSize: 10.5, color: DV2.T1 }}>{x.n}</div>
                            </div>
                          ))}
                        </div>
                      );
                    })()}
                  </div>
                ) : null}
              </React.Fragment>
            ))}
          </div>
        </div>
      </div>
      {/* chart row */}
      <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr 1fr 1fr", gap: 12, marginBottom: 16 }}>
        {col("Difficulty", [["Easy", diffGroups.Easy, DV2.GRN], ["Medium", diffGroups.Medium, DV2.ORG], ["Hard", diffGroups.Hard, DV2.RED], ["Unknown", diffGroups.Unknown, DV2.T3]])}
        {col("Priority Mix", prioBars)}
        {hbarCol("Assignee + Timesheet", Object.entries(byAssignee).map(([name, d]) => [name, d.total, DV2.INFO]).sort((a, b) => b[1] - a[1]), Math.max(1, ...Object.values(byAssignee).map(d => d.total)))}
        {(() => {
          const totalSpent = filtered.reduce((s, wp) => s + opHours(wp.spentTime), 0);
          const totalEst = filtered.reduce((s, wp) => s + opHours(wp.estimatedTime), 0);
          return hbarCol("Time Tracking", [
            ["Spent", fmtHours(totalSpent), DV2.CYAN],
            ["Estimated", fmtHours(totalEst), DV2.PUR],
            ["Remaining", fmtHours(Math.max(0, totalEst - totalSpent)), DV2.GRN],
          ], Math.max(1, totalEst, totalSpent), true);
        })()}
      </div>
      {/* team workload */}
      <div style={{ ...dv2Card, marginBottom: 16 }}>
        <div style={dv2SecTitle}>Team Workload</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
          {Object.entries(byAssignee).sort((a, b) => (a[1].closed / Math.max(1, a[1].total)) - (b[1].closed / Math.max(1, b[1].total))).map(([name, d]) => {
            const pct = Math.round((d.closed / Math.max(1, d.total)) * 100);
            const c = pct >= 70 ? DV2.GRN : pct >= 40 ? DV2.PUR : DV2.INFO;
            return (
              <div key={name} style={{ display: "grid", gridTemplateColumns: "28px 140px 80px 1fr 48px", alignItems: "center", gap: 10 }}>
                <span style={{ width: 24, height: 24, borderRadius: "50%", background: c }} />
                <div style={{ fontSize: 13, fontWeight: 600, color: DV2.T1 }}>{name}</div>
                <div style={{ fontSize: 12, color: DV2.T2 }}>{d.total} tasks</div>
                <div style={{ height: 10, background: DV2.BORDER, borderRadius: 4, overflow: "hidden" }}>
                  <div style={{ width: pct + "%", height: "100%", background: c }} />
                </div>
                <div style={{ fontSize: 12, color: DV2.T1, textAlign: "right" }}>{pct}%</div>
              </div>
            );
          })}
        </div>
      </div>
      {/* milestone breakdown (ganti Task List) — milestone = roadmap category */}
      {(() => {
        const DONE = (s) => IS_DONE(s);          // Closed = live on prod
        const STALL = (s) => STALLED(s);         // On Hold + Rejected merged
        // Filter chip = stage (grouping tunggal dari TrackerStatusStages). Detail sub-status ada di daftar
        // "status aktif" di atas tabel; chip "Aktif" mencakup 9 status pipeline + stage Lainnya.
        const MB_STATUS = [["active", "Aktif"], ["all", "Semua"], ["done", "Selesai"], ["stalled", "Hold/Reject"]];
        const DIFF_COLOR = { Easy: DV2.GRN, Medium: DV2.ORG, Hard: DV2.RED, Unknown: DV2.T3 };
        // attach category + version + derived status-name + stage to each filtered WP
        const tagged = filtered.map((wp) => { const st = statusNameOf(wp); return { wp, cat: wpCategory(wp), st, sg: stageOf(st), ver: wpVersion(wp) }; });
        const q = mbQ.trim().toLowerCase();
        const matchStage = (sg) => {
          if (mbStatus === "active") return sg === "inprogress" || sg === "other";  // bekerja, belum selesai, bukan parked
          if (mbStatus === "done") return sg === "closed";
          if (mbStatus === "stalled") return sg === "hold" || sg === "rejected";
          return true; // all
        };
        const visible = tagged.filter(({ wp, cat, sg }) => {
          if (selCat && cat !== selCat) return false;
          if (!matchStage(sg)) return false;
          if (q && !String(wp.subject || "").toLowerCase().includes(q) && !String(wp.description || "").toLowerCase().includes(q)) return false;
          return true;
        });
        // group visible by category, ordered by vocab.
        // Cards derive from `visible` (same filtered set as the task list) so KPI
        // counts and the rows below never disagree. (prev: `tagged` = all tasks)
        const byCat = {};
        visible.forEach((t) => { (byCat[t.cat] = byCat[t.cat] || []).push(t); });
        const catList = Object.keys(byCat).sort((a, b) => (RM_CAT_ORDER[a] != null ? RM_CAT_ORDER[a] : 99) - (RM_CAT_ORDER[b] != null ? RM_CAT_ORDER[b] : 99));
        // Weighted milestone aggregate. pct = mean(status weight) over non-stalled WPs.
        // Buckets: done=Closed, prog=non-stalled non-done non-new (pipeline), hold=stalled, planned=New.
        // + byStage{} (per stage, count + %) untuk menampilkan pecahan status di card milestone.
        const agg = (list) => {
          const a = { n: list.length, done: 0, prog: 0, hold: 0, planned: 0, est: 0, wsum: 0, active: 0, byStage: {}, others: [] };
          const otherCount = {};
          list.forEach(({ wp, st, sg }) => {
            a.byStage[sg] = (a.byStage[sg] || 0) + 1;
            if (sg === "other") otherCount[st] = (otherCount[st] || 0) + 1; // status di luar pipeline (Amazing, Interview HR, …)
            if (STALL(st)) a.hold++;
            else {
              a.wsum += statusWeight(st); a.active++;
              if (DONE(st)) a.done++;
              else if (st === "New") a.planned++;
              else a.prog++;
            }
            a.est += opHours(wp.estimatedTime);
          });
          a.pct = a.active ? Math.round(a.wsum / a.active) : 0;  // weighted completion, stalled excluded
          // urutan "Lainnya": terbanyak dulu
          a.others = Object.entries(otherCount).map(([name, n]) => ({ name, n })).sort((x, y) => y.n - x.n);
          return a;
        };
        const PRIO_W = { P0: 0, P1: 1, P2: 2, P3: 3 };
        const sortRows = (l) => l.slice().sort((x, y) => (PRIO_W[prioFromOp(x.wp.priorityName)] - PRIO_W[prioFromOp(y.wp.priorityName)]) || String(x.wp.subject || "").localeCompare(String(y.wp.subject || "")));
        const tierBadge = (tier) => (
          <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: .7, borderRadius: 5, padding: "2px 7px", color: tier === "supporting" ? DV2.T3 : DV2.INFO, background: (tier === "supporting" ? DV2.T3 : DV2.INFO) + "2E" }}>{tier === "supporting" ? "SUPPORTING" : "PRIMARY"}</span>
        );
        // ── Stage breakdown card ──
        // "Aktif" dulu cuma satu angka; di sini dipecah: pipeline (9 status) vs Lainnya, plus New / Closed / hold / rejected.
        // Bar dipecah per stage (QTY, bukan %), label angka di bawahnya. Sub-status (mis. "Specified 10") tampil saat
        // ada ruang: hanya stage dengan >0 task, urut dari stage terbesar di dalam grup yang sama.
        const STAGE_COLOR = { new: DV2.T3, inprogress: DV2.INFO, other: DV2.PUR, closed: DV2.GRN, hold: DV2.ORG, rejected: DV2.RED };
        const STAGE_LABEL = { new: "New", inprogress: "In Progress", other: "Lainnya", closed: "Closed", hold: "On hold", rejected: "Rejected" };
        const stageBreakdown = (a) => {
          const parts = Object.keys(a.byStage).filter((k) => a.byStage[k] > 0);
          return (
            <div style={{ display: "flex", flexDirection: "column", gap: 5 }}>
              <div style={{ display: "flex", height: 9, borderRadius: 5, overflow: "hidden", background: DV2.BORDER }}
                title={parts.map((k) => STAGE_LABEL[k] + " " + a.byStage[k]).join(" · ")}>
                {parts.map((k) => (
                  <div key={k} style={{ width: (a.byStage[k] / Math.max(1, a.n)) * 100 + "%", height: "100%", background: STAGE_COLOR[k] }} />
                ))}
              </div>
              <div style={{ display: "flex", gap: 9, flexWrap: "wrap", fontSize: 10.5, color: DV2.T3 }}>
                {parts.map((k) => (
                  <span key={k} title={k === "other" && a.others.length ? a.others.map((o) => o.name + " " + o.n).join(" · ") : STAGE_LABEL[k]}>
                    <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: 2, background: STAGE_COLOR[k], marginRight: 4 }} />
                    {STAGE_LABEL[k]} <b style={{ color: DV2.T1 }}>{a.byStage[k]}</b>
                  </span>
                ))}
                <span>est <b style={{ color: DV2.T1 }}>{fmtHours(a.est)}</b></span>
              </div>
              {a.others.length ? (
                <div style={{ fontSize: 10, color: DV2.T3, borderLeft: "2px solid " + DV2.PUR + "88", paddingLeft: 6 }}>
                  {a.others.slice(0, 4).map((o) => o.name + " " + o.n).join(" · ")}{a.others.length > 4 ? " · +" + (a.others.length - 4) + " lagi" : ""}
                </div>
              ) : null}
            </div>
          );
        };
        const rowGrid = { display: "grid", gridTemplateColumns: "1fr 120px 96px 90px 80px 56px", alignItems: "start", gap: 10, padding: "9px 0", borderBottom: "1px solid " + DV2.BORDER, fontSize: 13, color: DV2.T1 };
        const taskRow = ({ wp, st, ver }, showCat) => {
          const pr = prioFromOp(wp.priorityName);
          const diff = wpDifficulty(wp, ietOverlay);
          const open = !!mbOpen[wp.id];
          return (
            <div key={wp.id} style={rowGrid}>
              <div>
                <div style={{ display: "flex", gap: 6, alignItems: "flex-start" }}>
                  <span onClick={() => setMbOpen((m) => ({ ...m, [wp.id]: !m[wp.id] }))} style={{ cursor: "pointer", color: open ? DV2.CYAN : DV2.T3, userSelect: "none", transform: open ? "rotate(90deg)" : "none", display: "inline-block", transition: "transform .1s" }}>▸</span>
                  <div>
                    <div style={{ fontWeight: 600 }}>{wp.subject || wp.typeName || "—"}</div>
                    <div style={{ marginTop: 2, display: "flex", gap: 5, flexWrap: "wrap", fontSize: 10, color: DV2.T3 }}>
                      <span style={{ border: "1px solid " + DV2.BORDER, borderRadius: 4, padding: "1px 5px" }}>#OP-{wp.id}</span>
                      {selVersSorted.length > 1 && verView === "all" && ver ? <span style={{ border: "1px solid " + DV2.CYAN + "66", color: DV2.CYAN, borderRadius: 4, padding: "1px 5px" }}>{ver.name}</span> : null}
                      <span style={{ border: "1px solid " + DV2.BORDER, borderRadius: 4, padding: "1px 5px" }}>{wp.typeName || "Task"}</span>
                      {wp.parentName ? <span style={{ border: "1px solid " + DV2.INFO + "66", color: DV2.INFO, borderRadius: 4, padding: "1px 5px" }}>↳ {String(wp.parentName).slice(0, 26)}</span> : null}
                      {showCat ? <span style={{ border: "1px solid " + DV2.BORDER, borderRadius: 4, padding: "1px 5px" }}>{RM_CAT_NAME[wpCategory(wp)] || wpCategory(wp)}</span> : null}
                    </div>
                    {open ? <div style={{ marginTop: 6, fontSize: 11, color: DV2.T2, borderLeft: "2px solid " + DV2.BORDER, paddingLeft: 8, whiteSpace: "pre-wrap" }}>{String(wp.description || "(tanpa deskripsi)").replace(/<!--[\s\S]*?-->/g, "").trim().slice(0, 600) || "(tanpa deskripsi)"}</div> : null}
                  </div>
                </div>
              </div>
              <div style={{ fontSize: 12, color: DV2.T2 }}>{wp.assigneeName || "—"}</div>
              <div>{pill(st, STATUS_COLORS[st] || DV2.T3)}</div>
              <div>{pill(pr, prioColor[pr])}</div>
              <div style={{ fontSize: 11, fontWeight: 700, color: DIFF_COLOR[diff] }}>{diff}</div>
              <div style={{ fontSize: 12, color: DV2.T2 }}>{wp.estimatedTime ? fmtHours(opHours(wp.estimatedTime)) : "—"}</div>
            </div>
          );
        };
        return (
          <div style={dv2Card}>
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 12, flexWrap: "wrap", marginBottom: 12 }}>
              <div style={dv2SecTitle}>Milestone Breakdown{selCat ? " · " + (RM_CAT_NAME[selCat] || selCat) : ""}</div>
              <div style={{ display: "flex", gap: 8, alignItems: "center", flexWrap: "wrap" }}>
                <input value={mbQ} onChange={(e) => setMbQ(e.target.value)} placeholder="Cari judul / deskripsi…" style={{ background: DV2.PANEL, border: "1px solid " + DV2.BORDER, borderRadius: 6, color: DV2.T1, padding: "5px 9px", fontSize: 12, outline: "none" }} />
                {selCat ? <span onClick={() => setSelCat(null)} style={{ cursor: "pointer", fontSize: 11, color: DV2.CYAN, border: "1px solid " + DV2.CYAN + "55", borderRadius: 6, padding: "4px 10px" }}>✕ semua kategori</span> : null}
                <div style={{ display: "flex", border: "1px solid " + DV2.BORDER, borderRadius: 6, overflow: "hidden" }}>
                  {MB_STATUS.map(([k, label]) => (
                    <div key={k} onClick={() => setMbStatus(k)} style={{ padding: "4px 10px", fontSize: 11, cursor: "pointer", fontWeight: mbStatus === k ? 600 : 400, color: mbStatus === k ? DV2.T1 : DV2.T3, background: mbStatus === k ? DV2.INFO + "22" : "transparent" }}>{label}</div>
                  ))}
                </div>
                {/* pecah task per status OP di dalam kategori (In progress vs Developed vs Tested …) */}
                <span onClick={() => setMbGroupStatus(v => { const n = !v; try { localStorage.setItem("tp_mbGroupStatus", n ? "1" : "0"); } catch (_) {} return n; })}
                  title={mbGroupStatus ? "Task dikelompokkan per status OpenProject (urutan pipeline). Klik untuk tampilkan datar." : "Task ditampilkan datar. Klik untuk mengelompokkan per status OpenProject."}
                  style={{ cursor: "pointer", fontSize: 11, padding: "4px 10px", borderRadius: 6, border: "1px solid " + (mbGroupStatus ? DV2.PUR : DV2.BORDER), color: mbGroupStatus ? DV2.PUR : DV2.T3, background: mbGroupStatus ? DV2.PUR + "18" : "transparent" }}>
                  {mbGroupStatus ? "✓ " : ""}Pecah status
                </span>
              </div>
            </div>
            {/* category cards */}
            <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(230px, 1fr))", gap: 10, marginBottom: 16 }}>
              {catList.map((cat) => {
                const a = agg(byCat[cat]);
                const tier = RM_CAT_TIER[cat] || "primary";
                return (
                  <div key={cat} onClick={() => setSelCat(selCat === cat ? null : cat)} style={{ cursor: "pointer", background: DV2.PANEL, border: "1px solid " + (selCat === cat ? DV2.CYAN : DV2.BORDER), borderRadius: 10, padding: "10px 12px", display: "flex", flexDirection: "column", gap: 6 }}>
                    <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8 }}>
                      {tierBadge(tier)}
                      <span style={{ fontSize: 11, color: DV2.T2 }}><b style={{ color: DV2.T1 }}>{a.n}</b> task</span>
                    </div>
                    <div style={{ fontSize: 12.5, fontWeight: 600, color: DV2.T1 }}>{RM_CAT_NAME[cat] || cat}</div>
                    <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
                      <div style={{ flex: 1, height: 7, background: DV2.BORDER, borderRadius: 5, overflow: "hidden" }} title="Weighted completion (stalled dikecualikan)"><div style={{ width: a.pct + "%", height: "100%", background: DV2.CYAN }} /></div>
                      <b style={{ fontSize: 11, color: DV2.T1 }}>{a.pct}%</b>
                    </div>
                    {stageBreakdown(a)}
                  </div>
                );
              })}
            </div>
            {/* table header */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 96px 90px 80px 56px", gap: 10, padding: "6px 0", fontSize: 10.5, textTransform: "uppercase", letterSpacing: .5, color: DV2.T3, borderBottom: "1px solid " + DV2.BORDER }}>
              <span>Judul &amp; deskripsi</span><span>Assignee</span><span>Status</span><span>Prio</span><span>Difficulty</span><span>Est</span>
            </div>
            {/* rows: version → category → status (pipeline order). Kalau satu kategori dipilih, flat per version + sub-status. */}
            {visible.length === 0 ? (
              <div style={{ padding: 22, textAlign: "center", fontSize: 12, color: DV2.T3 }}>Tidak ada task cocok filter.</div>
            ) : (() => {
              // ── sub-status grouping (2026-12-01) ──
              // Sebelumnya baris hanya dikelompokkan per kategori lalu diurutkan per prioritas, sehingga
              // Developed/Tested/In testing tenggelam di antara "In progress" (pill status saja yang beda).
              // Sekarang tiap kategori punya sub-header status sesuai urutan pipeline OP walau semuanya
              // masih stage "In Progress". Sub-status bisa dimatikan lewat toggle "Pecah status".
              const statusOrderOf = (sg, st) => {
                if (sg === "closed" || sg === "hold" || sg === "rejected") return STAGES ? STAGES.index(sg) : 9;
                const i = STAGES ? STAGES.PIPELINE.indexOf(st) : -1;
                if (i >= 0) return STAGES.index("inprogress") + i / 100; // In Progress + urutan pipeline di dalamnya
                return STAGES ? STAGES.index("other") + 0.5 : 5;         // Lainnya
              };
              const subGroups = (list) => {
                const map = {};
                list.forEach((t) => { const k = t.st; (map[k] = map[k] || []).push(t); });
                return Object.keys(map)
                  .sort((a, b) => (statusOrderOf(map[a][0].sg, a) - statusOrderOf(map[b][0].sg, b)) || a.localeCompare(b))
                  .map((st) => ({ st, sg: map[st][0].sg, rows: sortRows(map[st]) }));
              };
              const subHeader = (g) => {
                const c = STATUS_COLORS[g.st] || DV2.T3;
                return (
                  <div key={"sh-" + g.st} style={{ display: "flex", alignItems: "center", gap: 8, margin: "8px 0 0", padding: "3px 8px", background: c + "12", borderLeft: "3px solid " + c, borderRadius: "0 6px 6px 0" }}>
                    {pill(g.st, c)}
                    <span style={{ fontSize: 11, color: DV2.T3 }}>{g.rows.length} task</span>
                  </div>
                );
              };
              // satu kategori (± sub-status). dipakai baik di mode per-version maupun mode kategori terpilih
              const renderCat = (cat, rowsForCat, keyPrefix) => {
                const a = agg(rowsForCat);
                const tier = RM_CAT_TIER[cat] || "primary";
                const groups = mbGroupStatus ? subGroups(rowsForCat) : [{ st: null, sg: null, rows: rowsForCat }];
                return (
                  <div key={keyPrefix + cat}>
                    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0 2px", padding: "6px 10px", background: DV2.INFO + "14", border: "1px solid " + DV2.BORDER, borderRadius: 8 }}>
                      {tierBadge(tier)}
                      <span style={{ fontWeight: 600, fontSize: 12.5, color: DV2.T1 }}>{RM_CAT_NAME[cat] || cat}</span>
                      <span style={{ marginLeft: "auto", fontSize: 11, color: DV2.T3, display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                        <span>{a.n} task</span>
                        <span>{a.pct}%</span>
                        {Object.keys(a.byStage).filter(k => a.byStage[k] > 0).map(k => (
                          <span key={k} title={k === "other" && a.others.length ? a.others.map(o => o.name + " " + o.n).join(" · ") : STAGE_LABEL[k]}>
                            <span style={{ display: "inline-block", width: 6, height: 6, borderRadius: 2, background: STAGE_COLOR[k], marginRight: 3 }} />{a.byStage[k]} {STAGE_LABEL[k]}
                          </span>
                        ))}
                      </span>
                    </div>
                    {groups.map((g) => (
                      <div key={keyPrefix + cat + (g.st || "_all")}>
                        {g.st ? subHeader(g) : null}
                        {g.rows.map((t) => taskRow(t, false))}
                      </div>
                    ))}
                  </div>
                );
              };
              return (() => {
                const showVerHeader = selVersSorted.length > 1 && verView === "all";
                // version order index (fallback large for unknown ids)
                const verIdx = {};
                selVersSorted.forEach((v, i) => { verIdx[String(v.id)] = i; });
                const verOrderOf = (vid) => (verIdx[String(vid)] != null ? verIdx[String(vid)] : 999);
                // group visible rows by version, ascending
                const verKeys = [...new Set(visible.map(t => String(t.ver.id)))]
                  .sort((a, b) => verOrderOf(a) - verOrderOf(b));
                const verNameOf = (vid) => { const t = visible.find(x => String(x.ver.id) === String(vid)); return t ? t.ver.name : vid; };
                const verAgg = (vid) => agg(visible.filter(t => String(t.ver.id) === String(vid)));
                const verHeader = (vid) => {
                  const a = verAgg(vid);
                  return (
                    <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "18px 0 4px", padding: "7px 12px", background: DV2.CYAN + "1C", border: "1px solid " + DV2.CYAN + "55", borderRadius: 8 }}>
                      <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: .7, borderRadius: 5, padding: "2px 7px", color: DV2.CYAN, background: DV2.CYAN + "2E" }}>VERSION</span>
                      <span style={{ fontWeight: 700, fontSize: 13, color: DV2.T1 }}>{verNameOf(vid)}</span>
                      <span style={{ marginLeft: "auto", fontSize: 11, color: DV2.T3, display: "flex", gap: 10 }}><span>{a.n} task</span><span>{a.pct}%</span><span>{a.done} selesai</span><span>{a.byStage.inprogress || 0} jalan</span>{(a.byStage.other || 0) ? <span title={(a.others || []).map(o => o.name + " " + o.n).join(" · ")}>{a.byStage.other} lain</span> : null}</span>
                    </div>
                  );
                };
                return verKeys.map((vid) => {
                  const verRows = visible.filter(t => String(t.ver.id) === String(vid));
                  const body = selCat ? (
                    renderCat(selCat, verRows, "one-" + vid + "-")
                  ) : (
                    catList.map((cat) => {
                      const catRows = verRows.filter((t) => t.cat === cat);
                      return catRows.length ? renderCat(cat, catRows, vid + "-") : null;
                    })
                  );
                  return (
                    <div key={vid} style={showVerHeader ? { paddingLeft: 2 } : null}>
                      {showVerHeader ? verHeader(vid) : null}
                      {body}
                    </div>
                  );
                });
              })();
            })()}
          </div>
        );
      })()}
      </>)}
      {histOpen && (() => {
        const ov = { position: "fixed", inset: 0, background: "rgba(0,0,0,.55)", zIndex: 500, display: "flex", alignItems: "flex-start", justifyContent: "center", padding: "40px 16px", overflowY: "auto" };
        const panel = { width: "min(1100px,96vw)", background: DV2.CARD, border: "1px solid " + DV2.BORDER, borderRadius: 12, padding: 18, color: DV2.T1 };
        const fmtTs = (ts) => new Date(ts).toLocaleString("id-ID");
        const chip = (active, label, onClick, color) => (
          <span onClick={onClick} style={{ cursor: "pointer", fontSize: 11, padding: "3px 9px", borderRadius: 6, border: "1px solid " + (active ? (color || DV2.CYAN) : DV2.BORDER), color: active ? (color || DV2.CYAN) : DV2.T3, background: active ? (color || DV2.CYAN) + "18" : "transparent" }}>{label}</span>
        );
        const pickA = async (meta) => { try { const full = await fetchHistFull(meta.id); setCmpA({ meta, full }); } catch (e) { window.alert(e.message); } };
        const pickB = async (meta) => { if (!meta) { setCmpB(null); return; } try { const full = await fetchHistFull(meta.id); setCmpB({ meta, full }); } catch (e) { window.alert(e.message); } };
        const openHtml = (id) => window.open("/api/dashboard/tracker-history/" + encodeURIComponent(id) + "/html", "_blank");
        // compare view: A (before) vs B (after; null = live sekarang). Server entries carry `summary`.
        const sumA = cmpA ? (cmpA.full.summary || summarizeSnap(cmpA.full.wps || [])) : null;
        const liveSummary = { label: "Sekarang (live)", ts: Date.now(), data: summarizeSnap(filtered), wps: filtered };
        const Bside = cmpB ? { label: cmpB.meta.label, ts: cmpB.meta.ts, data: cmpB.full.summary || summarizeSnap(cmpB.full.wps || []), wps: cmpB.full.wps || [] } : liveSummary;
        const dnum = (a, b) => { const d = (b || 0) - (a || 0); return d; };
        const deltaCell = (a, b, suffix, invertGood) => {
          const d = dnum(a, b); const up = d > 0; const good = invertGood ? d < 0 : d > 0;
          const col = d === 0 ? DV2.T3 : good ? DV2.GRN : DV2.RED;
          return <span style={{ color: DV2.T1 }}>{b}{suffix || ""} <span style={{ color: col, fontSize: 11 }}>{d === 0 ? "" : (up ? "▲+" : "▼") + (up ? d : d)}{suffix || ""}</span></span>;
        };
        const allCats = cmpA ? [...new Set([...Object.keys(sumA.cats), ...Object.keys(Bside.data.cats)])] : [];
        allCats.sort((a, b) => (RM_CAT_ORDER[a] != null ? RM_CAT_ORDER[a] : 99) - (RM_CAT_ORDER[b] != null ? RM_CAT_ORDER[b] : 99));
        // per-WP status changes A→B (both sides carry {id,subject,statusId})
        const statusChanges = (() => {
          if (!cmpA) return [];
          const aMap = {}; (cmpA.full.wps || []).forEach(w => { aMap[w.id] = snapStatusName(w); });
          const bMap = {}; (Bside.wps || []).forEach(w => { bMap[w.id] = snapStatusName(w); });
          const subj = {}; [...(cmpA.full.wps || []), ...(Bside.wps || [])].forEach(w => { subj[w.id] = w.subject; });
          const ids = [...new Set([...Object.keys(aMap), ...Object.keys(bMap)])];
          const out = [];
          ids.forEach(id => {
            const a = aMap[id], b = bMap[id];
            if (a !== b) out.push({ id, subject: subj[id] || ("#" + id), from: a || "(baru)", to: b || "(hilang)" });
          });
          return out.sort((x, y) => String(x.subject).localeCompare(String(y.subject)));
        })();
        const hcell = { padding: "7px 8px", textAlign: "left", fontSize: 11, color: DV2.T3, textTransform: "uppercase", letterSpacing: .4, borderBottom: "1px solid " + DV2.BORDER };
        const dcell = { padding: "7px 8px", fontSize: 12.5, borderBottom: "1px solid " + DV2.BORDER };
        return (
          <div style={ov} onClick={(e) => { if (e.target === e.currentTarget) setHistOpen(false); }}>
            <div style={panel}>
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: 14 }}>
                <div style={{ fontSize: 16, fontWeight: 700 }}>Export History · Bandingkan Progress</div>
                <span onClick={() => setHistOpen(false)} style={{ cursor: "pointer", fontSize: 18, color: DV2.T3, padding: "0 6px" }}>✕</span>
              </div>
              {/* export list */}
              <div style={{ fontSize: 11, color: DV2.T3, textTransform: "uppercase", letterSpacing: .5, marginBottom: 6 }}>Riwayat Export HTML ({hist.length})</div>
              {hist.length === 0 ? (
                <div style={{ padding: 16, fontSize: 12.5, color: DV2.T3, border: "1px dashed " + DV2.BORDER, borderRadius: 8, marginBottom: 16 }}>Belum ada history. Klik ⬇ Export HTML di toolbar — setiap export otomatis tersimpan di sini (file HTML di folder <b>export report/</b>).</div>
              ) : (
                <div style={{ display: "flex", flexDirection: "column", gap: 6, marginBottom: 16, maxHeight: 240, overflowY: "auto" }}>
                  {hist.map(s => (
                    <div key={s.id} style={{ display: "grid", gridTemplateColumns: "1fr auto auto auto", alignItems: "center", gap: 10, padding: "8px 10px", background: DV2.PANEL, border: "1px solid " + ((cmpA && cmpA.meta.id === s.id) ? DV2.CYAN : (cmpB && cmpB.meta && cmpB.meta.id === s.id) ? DV2.INFO : DV2.BORDER), borderRadius: 8 }}>
                      <div>
                        <div style={{ fontSize: 13, fontWeight: 600 }}>{s.label}</div>
                        <div style={{ fontSize: 10.5, color: DV2.T3, marginTop: 2 }}>{fmtTs(s.ts)}{s.summary ? " · " + s.summary.n + " task · " + s.summary.pct + "% · " + s.summary.done + " selesai" : ""}</div>
                      </div>
                      <span onClick={() => openHtml(s.id)} title="Buka file HTML export" style={{ cursor: "pointer", fontSize: 11, color: DV2.CYAN, border: "1px solid " + DV2.CYAN + "55", borderRadius: 6, padding: "3px 9px" }}>↗ Buka HTML</span>
                      <div style={{ display: "flex", gap: 6 }}>
                        {chip(cmpA && cmpA.meta.id === s.id, "A (sebelum)", () => pickA(s), DV2.CYAN)}
                        {chip(cmpB && cmpB.meta && cmpB.meta.id === s.id, "B (sesudah)", () => pickB(s), DV2.INFO)}
                      </div>
                      <span onClick={() => deleteHist(s.id, false)} title="Hapus entri (file tetap). Shift+klik = hapus file juga." onMouseDown={(e) => { if (e.shiftKey) { e.preventDefault(); deleteHist(s.id, true); } }} style={{ cursor: "pointer", fontSize: 12, color: DV2.RED }}>Hapus</span>
                    </div>
                  ))}
                </div>
              )}
              {/* compare */}
              <div style={{ display: "flex", alignItems: "center", gap: 10, marginBottom: 10, flexWrap: "wrap" }}>
                <div style={{ fontSize: 11, color: DV2.T3, textTransform: "uppercase", letterSpacing: .5 }}>Perbandingan</div>
                {chip(cmpB === null, "B = Sekarang (live)", () => setCmpB(null), DV2.INFO)}
                {cmpA ? <span style={{ fontSize: 11, color: DV2.T2 }}>A: <b>{cmpA.meta.label}</b> → B: <b>{cmpB ? cmpB.meta.label : "live"}</b></span> : <span style={{ fontSize: 12, color: DV2.T3 }}>Pilih export <b style={{ color: DV2.CYAN }}>A</b> untuk mulai membandingkan dengan <b style={{ color: DV2.INFO }}>B</b> (export lain atau kondisi live).</span>}
              </div>
              {cmpA && (<>
                {/* overall delta */}
                <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit,minmax(150px,1fr))", gap: 10, marginBottom: 16 }}>
                  {[["Total task", sumA.n, Bside.data.n, "", false], ["Completion", sumA.pct, Bside.data.pct, "%", false], ["Selesai", sumA.done, Bside.data.done, "", false], ["Est (jam)", Math.round(sumA.est), Math.round(Bside.data.est), "h", false], ["Spent (jam)", Math.round(sumA.spent), Math.round(Bside.data.spent), "h", false]].map(([lbl, a, b, suf, inv]) => (
                    <div key={lbl} style={{ background: DV2.PANEL, border: "1px solid " + DV2.BORDER, borderRadius: 10, padding: "10px 12px" }}>
                      <div style={{ fontSize: 10.5, color: DV2.T3, marginBottom: 4 }}>{lbl}</div>
                      <div style={{ fontSize: 15, fontWeight: 700 }}>{deltaCell(a, b, suf, inv)}</div>
                    </div>
                  ))}
                </div>
                {/* per-category table */}
                <div style={{ fontSize: 11, color: DV2.T3, textTransform: "uppercase", letterSpacing: .5, marginBottom: 6 }}>Per Milestone / Kategori</div>
                <div style={{ overflowX: "auto", marginBottom: 16 }}>
                  <table style={{ width: "100%", borderCollapse: "collapse" }}>
                    <thead><tr><th style={hcell}>Kategori</th><th style={hcell}>Task</th><th style={hcell}>%</th><th style={hcell}>Selesai</th><th style={hcell}>Jalan</th><th style={hcell}>Hold</th><th style={hcell}>Lainnya</th></tr></thead>
                    <tbody>
                      {allCats.map(cat => {
                        const a = sumA.cats[cat] || { n: 0, pct: 0, done: 0, prog: 0, hold: 0, byStage: {} };
                        const b = Bside.data.cats[cat] || { n: 0, pct: 0, done: 0, prog: 0, hold: 0, byStage: {} };
                        const oth = (x) => (x.byStage && x.byStage.other) || 0; // stage Lainnya (status di luar pipeline)
                        return (
                          <tr key={cat}>
                            <td style={{ ...dcell, fontWeight: 600 }}>{RM_CAT_NAME[cat] || cat}</td>
                            <td style={dcell}>{deltaCell(a.n, b.n, "")}</td>
                            <td style={dcell}>{deltaCell(a.pct, b.pct, "%")}</td>
                            <td style={dcell}>{deltaCell(a.done, b.done, "")}</td>
                            <td style={dcell}>{deltaCell(a.prog, b.prog, "")}</td>
                            <td style={dcell}>{deltaCell(a.hold, b.hold, "", true)}</td>
                            <td style={dcell}>{deltaCell(oth(a), oth(b), "")}</td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
                {/* status changes */}
                <div style={{ fontSize: 11, color: DV2.T3, textTransform: "uppercase", letterSpacing: .5, marginBottom: 6 }}>Perubahan Status ({statusChanges.length})</div>
                {statusChanges.length === 0 ? (
                  <div style={{ fontSize: 12.5, color: DV2.T3, padding: "8px 0" }}>Tidak ada task yang berubah status antara A dan B.</div>
                ) : (
                  <div style={{ display: "flex", flexDirection: "column", gap: 4, maxHeight: 260, overflowY: "auto" }}>
                    {statusChanges.map(c => (
                      <div key={c.id} style={{ display: "grid", gridTemplateColumns: "1fr auto", alignItems: "center", gap: 10, padding: "6px 8px", borderBottom: "1px solid " + DV2.BORDER, fontSize: 12.5 }}>
                        <span><span style={{ color: DV2.T3, fontSize: 10.5 }}>#OP-{c.id}</span> {c.subject}</span>
                        <span style={{ fontSize: 11 }}>{pill(c.from, STATUS_COLORS[c.from] || DV2.T3)} <span style={{ color: DV2.T3 }}>→</span> {pill(c.to, STATUS_COLORS[c.to] || DV2.T3)}</span>
                      </div>
                    ))}
                  </div>
                )}
              </>)}
            </div>
          </div>
        );
      })()}
    </div>
  );
}

  return { TrackerPage };
})();
