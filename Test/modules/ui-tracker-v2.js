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
};
// stalled = parked/cancelled → excluded from progress math entirely
const STALLED = (s) => s === "On Hold" || s === "Rejected";
const IS_DONE = (s) => s === "Closed";
const statusWeight = (s) => (STATUS_WEIGHT[s] != null ? STATUS_WEIGHT[s] : 45);
// ── Difficulty from ROADMAP-META "Impact/Effort/Testing: X / Y / Z" in description ──
// Difficulty driven by Effort + Testing only (how hard to build+test), not Impact.
// Score H=3,M=2,L=1; "-"/missing skipped. avg≥2.5 Hard, ≥1.5 Medium, <1.5 Easy.
// No parsable Effort/Testing → "Unknown".
function wpDifficulty(wp) {
  const desc = wp.description || wp.rawDescription || "";
  const m = desc.match(/Impact\/Effort\/Testing:\s*([^\n<]+)/i);
  if (!m) return "Unknown";
  const parts = m[1].split("/").map(s => s.trim().toUpperCase());
  if (parts.length !== 3) return "Unknown";
  const S = { H: 3, M: 2, L: 1 };
  const scores = [parts[1], parts[2]].map(v => S[v]).filter(v => v != null);
  if (!scores.length) return "Unknown";
  const avg = scores.reduce((a, b) => a + b, 0) / scores.length;
  return avg >= 2.5 ? "Hard" : avg >= 1.5 ? "Medium" : "Easy";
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
  const [loading, setLoading] = React.useState(false);
  const [timeFilter, setTimeFilter] = React.useState(() => localStorage.getItem("tp_time") || "week");
  const [userFilter, setUserFilter] = React.useState(() => localStorage.getItem("tp_user") || "all");
  const [selUser, setSelUser] = React.useState(() => { try { return JSON.parse(localStorage.getItem("tp_selUser") || "null"); } catch { return null; } });
  const [selCat, setSelCat] = React.useState(null); // milestone-breakdown: selected category slug (null = show all grouped)
  const [mbStatus, setMbStatus] = React.useState("active"); // active | all | done | hold
  const [mbQ, setMbQ] = React.useState("");
  const [mbOpen, setMbOpen] = React.useState({}); // wp.id -> expanded
  const [statExpand, setStatExpand] = React.useState(false); // Task Status: expand "In Progress" into 9 sub-statuses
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
  // fetch WPs when selected versions change
  const verIdsKey = selVers.map(v => v.id).sort((a, b) => a - b).join(",");
  React.useEffect(() => {
    if (!selVers.length) { setWps([]); return; }
    let dead = false;
    setLoading(true);
    (async () => {
      try {
        const r = await fetch("/api/dashboard/openproject/work-packages?versionIds=" + verIdsKey + "&pageSize=500");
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
  // filter WPs by time + user
  const filtered = wps
    .filter(wp => verView === "all" || String(wp.versionId) === String(verView))
    .filter(wpInRange).filter(wp => !selUser || wp.assigneeName === selUser);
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
  // unique assignees for per-user filter
  const users = [...new Set(wps.map(w => w.assigneeName).filter(Boolean))].sort();
  // stats from filtered WPs
  const total = filtered.length;
  const statusGroups = {};
  filtered.forEach(wp => { const s = mapOpStatusId(wp.statusId || 0); statusGroups[s] = (statusGroups[s] || 0) + 1; });
  const prioGroups = {};
  filtered.forEach(wp => { const p = prioFromOp(wp.priorityName); prioGroups[p] = (prioGroups[p] || 0) + 1; });
  const byAssignee = {};
  filtered.forEach(wp => {
    const name = wp.assigneeName || "Unassigned";
    if (!byAssignee[name]) byAssignee[name] = { total: 0, closed: 0 };
    byAssignee[name].total++;
    if (mapOpStatusId(wp.statusId || 0) === "Closed") byAssignee[name].closed++;
  });
  const closedCount = filtered.filter(wp => mapOpStatusId(wp.statusId || 0) === "Closed").length;
  // overall weighted completion (stalled hold+reject excluded from divisor) — matches milestone math
  let owSum = 0, owActive = 0;
  filtered.forEach(wp => { const s = mapOpStatusId(wp.statusId || 0); if (STALLED(s)) return; owSum += statusWeight(s); owActive++; });
  const overallPct = owActive ? Math.round(owSum / owActive) : 0;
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
  const barMax = Math.max(1, ...statusBars.map(s => s[1]));
  const prioColor = { P0: DV2.RED, P1: DV2.ORG, P2: DV2.PUR, P3: DV2.T3 };
  const prioBars = ["P0", "P1", "P2", "P3"].map(p => [p, prioGroups[p] || 0, prioColor[p]]);
  // date range label from WPs
  const allDates = wps.flatMap(wp => [wp.startDate, wp.dueDate].filter(Boolean)).sort();
  const fmtDate = (iso) => { const d = new Date(iso); if (isNaN(d)) return ""; return d.getDate() + " " + ["Jan","Feb","Mar","Apr","Mei","Jun","Jul","Agu","Sep","Okt","Nov","Des"][d.getMonth()] + " " + d.getFullYear(); };
  const dateRange = allDates.length >= 2 ? fmtDate(allDates[0]) + " – " + fmtDate(allDates[allDates.length - 1]) : "";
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
  filtered.forEach(wp => { diffGroups[wpDifficulty(wp)]++; });
  return (
    <div style={dv2Root}>
      {/* sub-header strip — matched to image: Project Tracker · version · date range + time/user filters */}
      <div style={{ display: "flex", alignItems: "center", gap: 12, marginBottom: 16 }}>
        <div style={{ fontSize: 14, fontWeight: 700, color: DV2.T1, position: "relative" }}>
          <span style={{ color: DV2.CYAN }}>▮</span>{" "}
          <span style={{ cursor: "pointer", borderBottom: "1px dotted " + DV2.T3 }} onClick={() => setVerOpen(v => !v)}>Project Tracker</span>
          {selVersSorted.length > 0 && <span style={{ color: DV2.T3, fontWeight: 400 }}>{" · "}{selVersSorted.length === 1 ? selVersSorted[0].name : selVersSorted.length + " versions"}{dateRange ? " · " + dateRange : ""}</span>}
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
        {/* time filter pills */}
        <div style={{ display: "flex", border: "1px dashed " + DV2.BORDER, borderRadius: 6, overflow: "hidden" }}>
          {TIME_OPTS.map(([k, label]) => (
            <div key={k} onClick={() => setTimeFilter(k)}
              style={{ padding: "4px 12px", fontSize: 12, fontWeight: timeFilter === k ? 600 : 400, cursor: "pointer",
                color: timeFilter === k ? DV2.T1 : DV2.T3,
                background: timeFilter === k ? DV2.INFO + "22" : "transparent",
                borderRight: k !== "all" ? "1px solid " + DV2.BORDER : "none" }}>{label}</div>
          ))}
        </div>
        {/* user filter pills */}
        <div style={{ display: "flex", border: "1px dashed " + DV2.BORDER, borderRadius: 6, overflow: "hidden" }}>
          <div onClick={() => { setUserFilter("all"); setSelUser(null); }}
            style={{ padding: "4px 12px", fontSize: 12, fontWeight: userFilter === "all" ? 600 : 400, cursor: "pointer",
              color: userFilter === "all" ? DV2.T1 : DV2.T3, background: userFilter === "all" ? DV2.INFO + "22" : "transparent" }}>
            {userFilter === "all" && <span style={{ color: DV2.INFO, marginRight: 4 }}>●</span>}All Users
          </div>
          <div onClick={() => setUserFilter("per")}
            style={{ padding: "4px 12px", fontSize: 12, fontWeight: userFilter === "per" ? 600 : 400, cursor: "pointer",
              color: userFilter === "per" ? DV2.T1 : DV2.T3, background: userFilter === "per" ? DV2.INFO + "22" : "transparent",
              borderLeft: "1px solid " + DV2.BORDER }}>Per User</div>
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
              // category sync with Roadmap: manual override + active vocab maps (functions can't cross tabs)
              catOverride,
              catName: RM_CAT_NAME, catTier: RM_CAT_TIER, catOrder: RM_CAT_ORDER,
              cost: (() => { try { return JSON.parse(localStorage.getItem("cost_store_v1") || "null"); } catch (e) { return null; } })(),
            };
            const key = "tp_snap_" + Date.now();
            try { localStorage.setItem(key, JSON.stringify(snap)); } catch (e) { alert("Gagal menyiapkan data presentation (storage penuh)."); return; }
            const url = "./tracker-presentation.html?snap=" + encodeURIComponent(key) + (asOperator ? "&mode=operator" : "") + (autoExport ? "&export=1" : "");
            window.open(url, "_blank");
          };
          return (
            <div style={{ display: "flex", gap: 6 }}>
              <span onClick={() => launch(false)} style={{ padding: "4px 12px", borderRadius: 6, fontSize: 12, fontWeight: 600, color: "#fff", background: DV2.ACCENT || DV2.INFO, cursor: "pointer" }}>▶ Present</span>
              <span onClick={() => launch(true)} style={{ padding: "4px 12px", borderRadius: 6, fontSize: 12, color: DV2.T1, background: DV2.PANEL, border: "1px solid " + DV2.BORDER, cursor: "pointer" }}>◫ Operator</span>
              <span onClick={() => launch(false, true)} title="Export semua slide (sesuai filter) ke HTML" style={{ padding: "4px 12px", borderRadius: 6, fontSize: 12, color: DV2.T1, background: DV2.PANEL, border: "1px solid " + DV2.BORDER, cursor: "pointer" }}>⬇ Export HTML</span>
            </div>
          );
        })()}
      </div>
      {/* per-user selector row */}
      {userFilter === "per" && (
        <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
          <span onClick={() => setSelUser(null)} style={{ padding: "3px 10px", borderRadius: 10, fontSize: 11, cursor: "pointer", color: !selUser ? DV2.T1 : DV2.T3, background: !selUser ? DV2.INFO + "22" : DV2.PANEL, border: "1px solid " + (!selUser ? DV2.INFO + "55" : DV2.BORDER) }}>All</span>
          {users.map(u => (
            <span key={u} onClick={() => setSelUser(u)} style={{ padding: "3px 10px", borderRadius: 10, fontSize: 11, cursor: "pointer", color: selUser === u ? DV2.T1 : DV2.T3, background: selUser === u ? DV2.INFO + "22" : DV2.PANEL, border: "1px solid " + (selUser === u ? DV2.INFO + "55" : DV2.BORDER) }}>{u}</span>
          ))}
        </div>
      )}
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
        {hbarCol("Assignees", Object.entries(byAssignee).map(([name, d]) => [name, d.total, DV2.INFO]).sort((a, b) => b[1] - a[1]), Math.max(1, ...Object.values(byAssignee).map(d => d.total)))}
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
        const MB_STATUS = [["active", "Aktif"], ["all", "Semua"], ["done", "Selesai"], ["stalled", "Hold/Reject"]];
        const DIFF_COLOR = { Easy: DV2.GRN, Medium: DV2.ORG, Hard: DV2.RED, Unknown: DV2.T3 };
        // attach category + version + derived status-name to each filtered WP
        const tagged = filtered.map((wp) => ({ wp, cat: wpCategory(wp), st: mapOpStatusId(wp.statusId || 0), ver: wpVersion(wp) }));
        const q = mbQ.trim().toLowerCase();
        const visible = tagged.filter(({ wp, cat, st }) => {
          if (selCat && cat !== selCat) return false;
          if (mbStatus === "active" && (DONE(st) || STALL(st))) return false;
          if (mbStatus === "done" && !DONE(st)) return false;
          if (mbStatus === "stalled" && !STALL(st)) return false;
          if (q && !String(wp.subject || "").toLowerCase().includes(q) && !String(wp.description || "").toLowerCase().includes(q)) return false;
          return true;
        });
        // group visible by category, ordered by vocab
        const byCat = {};
        tagged.forEach((t) => { (byCat[t.cat] = byCat[t.cat] || []).push(t); });
        const catList = Object.keys(byCat).sort((a, b) => (RM_CAT_ORDER[a] != null ? RM_CAT_ORDER[a] : 99) - (RM_CAT_ORDER[b] != null ? RM_CAT_ORDER[b] : 99));
        // Weighted milestone aggregate. pct = mean(status weight) over non-stalled WPs.
        // Buckets: done=Closed, prog=non-stalled non-done non-new (pipeline), hold=stalled, planned=New.
        const agg = (list) => {
          const a = { n: list.length, done: 0, prog: 0, hold: 0, planned: 0, est: 0, wsum: 0, active: 0 };
          list.forEach(({ wp, st }) => {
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
          return a;
        };
        const PRIO_W = { P0: 0, P1: 1, P2: 2, P3: 3 };
        const sortRows = (l) => l.slice().sort((x, y) => (PRIO_W[prioFromOp(x.wp.priorityName)] - PRIO_W[prioFromOp(y.wp.priorityName)]) || String(x.wp.subject || "").localeCompare(String(y.wp.subject || "")));
        const tierBadge = (tier) => (
          <span style={{ fontSize: 9, fontWeight: 700, letterSpacing: .7, borderRadius: 5, padding: "2px 7px", color: tier === "supporting" ? DV2.T3 : DV2.INFO, background: (tier === "supporting" ? DV2.T3 : DV2.INFO) + "2E" }}>{tier === "supporting" ? "SUPPORTING" : "PRIMARY"}</span>
        );
        const rowGrid = { display: "grid", gridTemplateColumns: "1fr 120px 96px 90px 80px 56px", alignItems: "start", gap: 10, padding: "9px 0", borderBottom: "1px solid " + DV2.BORDER, fontSize: 13, color: DV2.T1 };
        const taskRow = ({ wp, st, ver }, showCat) => {
          const pr = prioFromOp(wp.priorityName);
          const diff = wpDifficulty(wp);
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
                    <div style={{ fontSize: 10.5, color: DV2.T3, display: "flex", gap: 8, flexWrap: "wrap" }}>
                      <span><b style={{ color: DV2.T1 }}>{a.done}</b> selesai</span><span><b style={{ color: DV2.T1 }}>{a.prog}</b> jalan</span><span><b style={{ color: DV2.T1 }}>{a.hold}</b> hold/reject</span><span>est <b style={{ color: DV2.T1 }}>{fmtHours(a.est)}</b></span>
                    </div>
                  </div>
                );
              })}
            </div>
            {/* table header */}
            <div style={{ display: "grid", gridTemplateColumns: "1fr 120px 96px 90px 80px 56px", gap: 10, padding: "6px 0", fontSize: 10.5, textTransform: "uppercase", letterSpacing: .5, color: DV2.T3, borderBottom: "1px solid " + DV2.BORDER }}>
              <span>Judul &amp; deskripsi</span><span>Assignee</span><span>Status</span><span>Prio</span><span>Difficulty</span><span>Est</span>
            </div>
            {/* rows: grouped version → category (version ascending). If a category selected, flat per version. */}
            {visible.length === 0 ? (
              <div style={{ padding: 22, textAlign: "center", fontSize: 12, color: DV2.T3 }}>Tidak ada task cocok filter.</div>
            ) : (() => {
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
                    <span style={{ marginLeft: "auto", fontSize: 11, color: DV2.T3, display: "flex", gap: 10 }}><span>{a.n} task</span><span>{a.pct}%</span><span>{a.done} selesai</span></span>
                  </div>
                );
              };
              return verKeys.map((vid) => {
                const verRows = visible.filter(t => String(t.ver.id) === String(vid));
                const body = selCat ? (
                  sortRows(verRows).map((t) => taskRow(t, false))
                ) : (
                  catList.map((cat) => {
                    const list = sortRows(verRows.filter((t) => t.cat === cat));
                    if (!list.length) return null;
                    const tier = RM_CAT_TIER[cat] || "primary";
                    const a = agg(verRows.filter((t) => t.cat === cat));
                    return (
                      <div key={cat}>
                        <div style={{ display: "flex", alignItems: "center", gap: 10, margin: "10px 0 2px", padding: "6px 10px", background: DV2.INFO + "14", border: "1px solid " + DV2.BORDER, borderRadius: 8 }}>
                          {tierBadge(tier)}
                          <span style={{ fontWeight: 600, fontSize: 12.5, color: DV2.T1 }}>{RM_CAT_NAME[cat] || cat}</span>
                          <span style={{ marginLeft: "auto", fontSize: 11, color: DV2.T3, display: "flex", gap: 10 }}><span>{list.length} task</span><span>{a.pct}%</span><span>{a.done} selesai</span></span>
                        </div>
                        {list.map((t) => taskRow(t, false))}
                      </div>
                    );
                  })
                );
                return (
                  <div key={vid} style={showVerHeader ? { paddingLeft: 2 } : null}>
                    {showVerHeader ? verHeader(vid) : null}
                    {body}
                  </div>
                );
              });
            })()}
          </div>
        );
      })()}
      </>)}
    </div>
  );
}

  return { TrackerPage };
})();
