// ui-tracker-v2-presentation.js — Presentation Mode overlay for Dashboard Tracker V2.
// Vanilla DOM overlay generated from a data snapshot passed by TrackerPage (React).
// Features: All View / Per User mode, Operator + Viewer sync (BroadcastChannel),
// per-page PDF attachments (PDF.js), period filter inside presentation.
// Public API: window.TrackerPresentation.open(snapshot), .isOpen()
window.TrackerPresentation = (function () {
  "use strict";
  var CH = "tracker-v2-presentation";
  var PDFJS_SRC = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js";
  var PDFJS_WORKER = "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js";

  // ---------- OpenProject duration helpers (mirror of tracker) ----------
  function opHours(v) {
    if (v == null || v === "") return 0;
    if (typeof v === "number") return isFinite(v) ? v : 0;
    if (typeof v !== "string") return 0;
    var m = v.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+(?:\.\d+)?)S)?)?$/);
    if (!m) { var n = parseFloat(v); return isFinite(n) ? n : 0; }
    return (parseFloat(m[1] || 0)) * 24 + parseFloat(m[2] || 0) + parseFloat(m[3] || 0) / 60 + parseFloat(m[4] || 0) / 3600;
  }
  function fmtHours(h) {
    if (!isFinite(h) || h < 0) h = 0;
    var t = Math.round(h * 60), hr = Math.floor(t / 60), mi = t % 60;
    if (hr && mi) return hr + "h " + mi + "m"; if (hr) return hr + "h"; return mi + "m";
  }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]; }); }
  function hue(n) { var h = 0; n = String(n || ""); for (var i = 0; i < n.length; i++) h = (h * 31 + n.charCodeAt(i)) % 360; return h; }
  function ini(n) { return String(n || "").split(/\s+/).slice(0, 2).map(function (w) { return w[0] || ""; }).join("").toUpperCase(); }

  // ---------- state ----------
  var snap = null;      // full snapshot from React: { version, wps[], catName, catTier, catOrder, suggestCat, mapStatus }
  var ATT = [];         // attachments
  var mode = "all";     // all | user
  var verSel = "all";   // all | "<versionId>"  (presentation-local version filter, when multi-version)
  var period = "all";   // all | week14 | month60  (presentation-local filter)
  var slides = [];
  var idx = 0, timer = null, MS = 9000;
  var root = null, bc = null;

  // ---------- derived-data engine (built from snapshot given current period) ----------
  function inPeriod(wp) {
    if (period === "all") return true;
    var ts = new Date(wp.updatedAt || wp.createdAt || 0);
    if (isNaN(ts)) return false;
    var age = Date.now() - ts.getTime(), day = 864e5;
    if (period === "week14") return age <= 14 * day;   // This + Last Week
    if (period === "month60") return age <= 60 * day;  // This + Last Month
    return true;
  }
  function prioOf(name) { var n = String(name || "").trim().toLowerCase(); return n === "urgent" ? "P0" : n === "high" ? "P1" : n === "low" ? "P3" : "P2"; }
  function diffFromIet(effort, testing) {
    var S = { H: 3, M: 2, L: 1 }, sc = [effort, testing].map(function (v) { return S[String(v || "").trim().toUpperCase()]; }).filter(function (v) { return v != null; });
    if (!sc.length) return "Unknown";
    var a = sc.reduce(function (x, y) { return x + y; }, 0) / sc.length;
    return a >= 2.5 ? "Hard" : a >= 1.5 ? "Medium" : "Easy";
  }
  function diffOf(wp) {
    var d = wp.description || "", m = d.match(/Impact\/Effort\/Testing:\s*([^\n<]+)/i);
    if (m) {
      var p = m[1].split("/").map(function (x) { return x.trim().toUpperCase(); });
      if (p.length === 3) return diffFromIet(p[1], p[2]); // baris OP menang
    }
    // FALLBACK (2026-11-24): IET roadmap yang belum di-push ke OP — snap.ietOverlay dari TrackerPage
    var ed = (snap && snap.ietOverlay && snap.ietOverlay[String(wp.id)]) || null;
    if (ed && (ed.effort || ed.testing)) return diffFromIet(ed.effort, ed.testing);
    return "Unknown";
  }
  function catOf(wp) {
    if (snap.catOverride && snap.catOverride[wp.id]) return snap.catOverride[wp.id]; // manual override wins (sync w/ Roadmap)
    if (snap.suggestCat) return snap.suggestCat(wp.subject || wp.typeName || "", wp.description || "");
    if (window.rmSuggestCategory) return window.rmSuggestCategory(wp.subject || wp.typeName || "", wp.description || "");
    return "ops";
  }
  function defMapStatus(sid) {
    // Pakai window.TrackerStatusStages.byId bila tersedia (satu sumber dengan dashboard Tracker, termasuk
    // status OP di luar pipeline seperti 15=Amazing, 17-27 bug triage/interview). Fallback ke map lokal.
    // Catatan: STG di-resolve lazy (fungsi) supaya tidak kena TDZ — deklarasinya ada di bawah file.
    if (stageModule() && stageModule().byId) return stageModule().byId(sid);
    // 2026-12-01: id 5 & 6 (To be scheduled / Scheduled) ada di instance OP project 7 tapi tidak ada di map lama
    // → jatuh ke default "In progress". Catatan: OP mengirim "On hold" (bukan "On Hold"); STALL case-insensitive.
    var M = { 1: "New", 2: "In specification", 3: "Specified", 4: "Confirmed", 5: "To be scheduled", 6: "Scheduled", 7: "In progress", 8: "Developed", 9: "In testing", 10: "Tested", 11: "Test failed", 12: "Closed", 13: "On Hold", 14: "Rejected", 16: "Waiting Merge Request" };
    return M[sid] || "In progress";
  }
  function statusOf(wp) { return snap.mapStatus ? snap.mapStatus(wp.statusId || 0) : defMapStatus(wp.statusId || 0); }
  // weighted status model — must mirror ui-tracker-v2.js STATUS_WEIGHT
  var STATUS_WEIGHT = { "New": 0, "In specification": 10, "Specified": 20, "Confirmed": 20, "Test failed": 30, "In progress": 45, "Developed": 65, "Waiting Merge Request": 65, "In testing": 75, "Tested": 85, "Closed": 100 };
  var statusWeight = function (s) { return STATUS_WEIGHT[s] != null ? STATUS_WEIGHT[s] : 45; };
  // Status → CSS var color (mirror ui-tracker-v2.js STATUS_COLORS). Used by milestone task pills.
  var STATUS_COLORS = {
    "New": "--t3", "In specification": "--pur", "Specified": "--pur", "Confirmed": "--pur",
    "In progress": "--info", "Developed": "--cyan", "Waiting Merge Request": "--cyan",
    "In testing": "--info", "Tested": "--grn", "Test failed": "--red",
    "Closed": "--grn", "On Hold": "--org", "Rejected": "--red"
  };
  function statusPill(name) {
    var c = STATUS_COLORS[name] || "--t3";
    return '<span class="tp-pill" style="color:' + cvar(c) + ';background:color-mix(in srgb,' + cvar(c) + ' 22%,transparent)">' + esc(name) + '</span>';
  }
  var DONE = function (s) { return s === "Closed"; };                       // Closed = live on prod
  // FIX (2026-12-01): OP mengirim "On hold" (huruf kecil), bukan "On Hold". Versi lama hanya cek "On Hold"
  // sehingga task On hold TIDAK dianggap stalled -> ikut dihitung di progress & kolom hold selalu 0.
  var STALL = function (s) { return String(s || "").toLowerCase() === "on hold" || s === "Rejected"; };

  // ── stage grouping: pakai window.TrackerStatusStages bila ada (satu sumber dengan dashboard Tracker) ──
  // Fallback: perilaku lama (semua non-habis = inprogress) supaya tetap jalan bila modul belum dimuat.
  var STG = (typeof window !== "undefined") ? window.TrackerStatusStages : null;
  // aksesor lazy: dipakai defMapStatus yang didefinisikan lebih awal di file ini
  function stageModule() { return (typeof window !== "undefined" && window.TrackerStatusStages) || null; }
  function stageOf(s) {
    if (STG) return STG.stageOf(s);
    var low = String(s || "").toLowerCase();
    if (low === "closed") return "closed";
    if (low === "new") return "new";
    if (low === "on hold") return "hold";
    if (low === "rejected") return "rejected";
    return "inprogress";
  }
  function pipelineOrder(s) {
    if (!STG) return 0;
    var i = STG.PIPELINE.indexOf(s);
    return i >= 0 ? i : 99; // status di luar pipeline = "Lainnya"
  }

  function statBlock(list) {
    var n = list.length, done = 0, status = {}, diff = { Easy: 0, Medium: 0, Hard: 0, Unknown: 0 }, prio = { P0: 0, P1: 0, P2: 0, P3: 0 }, asg = {}, spent = 0, est = 0, byCat = {};
    var owsum = 0, oactive = 0;  // overall weighted completion (non-stalled)
    list.forEach(function (wp) {
      var st = statusOf(wp); status[st] = (status[st] || 0) + 1; if (DONE(st)) done++;
      if (!STALL(st)) { owsum += statusWeight(st); oactive++; }
      diff[diffOf(wp)]++; prio[prioOf(wp.priorityName)]++;
      var a = wp.assigneeName || "Unassigned"; asg[a] = asg[a] || { total: 0, closed: 0 }; asg[a].total++; if (DONE(st)) asg[a].closed++;
      spent += opHours(wp.spentTime); est += opHours(wp.estimatedTime);
      var c = catOf(wp); (byCat[c] = byCat[c] || []).push(wp);
    });
    var cats = Object.keys(byCat).sort(function (a, b) { return (snap.catOrder[a] != null ? snap.catOrder[a] : 99) - (snap.catOrder[b] != null ? snap.catOrder[b] : 99); });
    var ms = cats.map(function (c) {
      var L = byCat[c], d = 0, pr = 0, ho = 0, wsum = 0, active = 0;
      var byStage = {};   // pecahan stage per milestone (new/inprogress/other/closed/hold/rejected)
      L.forEach(function (wp) {
        var st = statusOf(wp);
        var sg = stageOf(st);
        byStage[sg] = (byStage[sg] || 0) + 1;
        if (STALL(st)) { ho++; return; }
        wsum += statusWeight(st); active++;
        if (DONE(st)) d++; else if (st !== "New") pr++;
      });
      // status per milestone, urut pipeline OP (In specification → … → Test failed, lalu New/Closed/hold/rejected)
      var stMap = {}, stTotal = L.length;
      L.forEach(function (wp) { var s = statusOf(wp); (stMap[s] = stMap[s] || []).push(wp); });
      var stNames = Object.keys(stMap).sort(function (a, b) {
        var sa = stageOf(a), sb = stageOf(b);
        var ra = sa === "inprogress" ? 0 : sa === "other" ? 1 : sa === "new" ? 2 : sa === "closed" ? 3 : sa === "hold" ? 4 : 5;
        var rb = sb === "inprogress" ? 0 : sb === "other" ? 1 : sb === "new" ? 2 : sb === "closed" ? 3 : sb === "hold" ? 4 : 5;
        return (ra - rb) || (pipelineOrder(a) - pipelineOrder(b)) || a.localeCompare(b);
      });
      var statusGroups = stNames.map(function (sname) {
        return {
          status: sname, stage: stageOf(sname), n: stMap[sname].length,
          pct: stTotal ? Math.round((stMap[sname].length / stTotal) * 100) : 0
        };
      });
      return { slug: c, name: snap.catName[c] || c, tier: snap.catTier[c] || "primary", total: L.length, done: d, prog: pr, hold: ho, pct: active ? Math.round(wsum / active) : 0,
        byStage: byStage, statusGroups: statusGroups,
        tasks: L.map(function (wp) { return { subject: wp.subject || "(untitled)", status: statusOf(wp), assignee: wp.assigneeName || "Unassigned" }; }) };
    });
    return {
      total: n, pct: oactive ? Math.round(owsum / oactive) : 0, status: status, diff: diff, prio: prio,
      // stage keseluruhan (dipakai statusBars: In Progress = 9 pipeline, Lainnya = status di luar pipeline)
      byStage: (function () { var bs = {}; list.forEach(function (wp) { var sg = stageOf(statusOf(wp)); bs[sg] = (bs[sg] || 0) + 1; }); return bs; })(),
      spentN: spent, estN: est, spentH: fmtHours(spent), estH: fmtHours(est), remH: fmtHours(Math.max(0, est - spent)), remN: Math.max(0, est - spent),
      assignees: Object.keys(asg).map(function (k) { return [k, asg[k].total]; }).sort(function (a, b) { return b[1] - a[1]; }),
      milestones: ms
    };
  }
  function inVer(wp) { return verSel === "all" || String(wp.versionId) === String(verSel); }
  function verCmpKey(name) { var m = String(name || "").match(/\d+/g); return m ? m.map(Number) : []; }
  function verList() {
    var vs = (snap && Array.isArray(snap.versions)) ? snap.versions.slice() : [];
    vs.sort(function (a, b) {
      var ka = verCmpKey(a.name), kb = verCmpKey(b.name), n = Math.max(ka.length, kb.length);
      for (var i = 0; i < n; i++) { var da = ka[i] == null ? -1 : ka[i], db = kb[i] == null ? -1 : kb[i]; if (da !== db) return da - db; }
      return String(a.name || "").localeCompare(String(b.name || ""));
    });
    return vs;
  }
  function verName(id) { var v = verList().find(function (x) { return String(x.id) === String(id); }); return v ? v.name : id; }
  function computeData() {
    var rows = snap.wps.filter(inVer).filter(inPeriod);
    var overall = statBlock(rows);
    var names = {}; rows.forEach(function (wp) { var a = wp.assigneeName; if (a) names[a] = (names[a] || 0) + 1; });
    var users = Object.keys(names).sort(function (a, b) { return names[b] - names[a]; });
    var per = {};
    users.forEach(function (u) { var sub = rows.filter(function (wp) { return wp.assigneeName === u; }); if (sub.length >= 2) per[u] = statBlock(sub); });
    return { overall: overall, users: per };
  }

  // ---------- render helpers (HTML strings) ----------
  var SC = { "New": "--t3", "In specification": "--pur", "Specified": "--pur", "Confirmed": "--pur", "In progress": "--info", "Developed": "--cyan", "Waiting Merge Request": "--cyan", "In testing": "--info", "Tested": "--grn", "Test failed": "--red", "Closed": "--grn", "On Hold": "--org", "Rejected": "--red" };
  var DC = { Easy: "--grn", Medium: "--org", Hard: "--red", Unknown: "--t3" };
  var PC = { P0: "--red", P1: "--org", P2: "--pur", P3: "--t3" };
  function cvar(k) { return "var(" + k + ")"; }
  function donut(pct) { var R = 46, C = 2 * Math.PI * R, dash = pct / 100 * C; return '<svg viewBox="0 0 120 120" style="width:clamp(130px,11vw,240px);height:clamp(130px,11vw,240px)"><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="var(--bd)" stroke-width="12"/><circle cx="60" cy="60" r="' + R + '" fill="none" stroke="var(--cyan)" stroke-width="12" stroke-linecap="round" stroke-dasharray="' + dash + ' ' + C + '" transform="rotate(-90 60 60)"/><text x="60" y="60" text-anchor="middle" dominant-baseline="central" font-size="24" font-weight="700" fill="var(--t1)">' + pct + '%</text></svg>'; }
  // "last progress N% (▲+X)" sublabel under the donut. baseline = newest export's overall weighted %
  // (snap.baseline, captured at Present launch). curPct = current slide %. Returns '' when no history.
  function lastProgress(curPct) {
    var b = snap && snap.baseline;
    if (!b || typeof b.pct !== "number") return "";
    var d = curPct - b.pct;
    var col = d === 0 ? "--t3" : d > 0 ? "--grn" : "--red";
    var arrow = d === 0 ? "(tetap)" : (d > 0 ? "▲+" : "▼") + d;
    return '<div class="tp-muted" style="margin-top:4px;font-size:clamp(11px,.9vw,14px)">last progress <b style="color:var(--t2)">' + b.pct + '%</b> <span style="color:' + cvar(col) + ';font-weight:600">' + arrow + '</span></div>';
  }
  function vbars(obj, cm) { var it = Object.keys(obj).map(function (k) { return [k, obj[k]]; }); var max = Math.max.apply(null, [1].concat(it.map(function (x) { return x[1]; }))); return '<div class="tp-bars">' + it.map(function (a) { return '<div class="tp-bc"><div class="tp-bv">' + a[1] + '</div><div class="tp-bt"><div class="tp-bf" style="height:' + (Math.round(a[1] / max * 96) + 4) + '%;background:' + cvar(cm[a[0]] || "--info") + '"></div></div><div class="tp-bk">' + esc(a[0]) + '</div></div>'; }).join("") + '</div>'; }
  function hbars(items) { var max = Math.max.apply(null, [1].concat(items.map(function (x) { return x[1]; }))); return items.map(function (a) { return '<div class="tp-hb"><div class="tp-hk">' + esc(a[0]) + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(a[1] / max * 100) + '%;background:var(--info)"></div></div><div class="tp-hv">' + a[1] + '</div></div>'; }).join(""); }
  // Collapsed Task Status: 9 pipeline statuses roll up into one "In Progress" bar; sub-statuses shown indented below.
  // "Lainnya" (2026-12-01): status OP di luar 9 pipeline (Amazing, Interview HR, bug triage) — dulu tidak muncul.
  function statusBars(st, byStage) {
    var PIPE = ["In specification", "Specified", "Confirmed", "In progress", "Developed", "Waiting Merge Request", "In testing", "Tested", "Test failed"];
    var pipeCount = PIPE.reduce(function (n, k) { return n + (st[k] || 0); }, 0);
    var otherCount = 0;
    Object.keys(st).forEach(function (k) {
      if (PIPE.indexOf(k) >= 0 || k === "New" || k === "Closed") return;
      if (String(k).toLowerCase() === "on hold" || k === "Rejected") return;
      otherCount += st[k];
    });
    var top = [["New", st["New"] || 0, "--t3", false], ["In Progress", pipeCount, "--info", true], ["Lainnya", otherCount, "--pur", "other"], ["Closed", st["Closed"] || 0, "--grn", false], ["On Hold", (st["On hold"] || st["On Hold"] || 0), "--org", false], ["Rejected", st["Rejected"] || 0, "--red", false]];
    var max = Math.max.apply(null, [1].concat(top.map(function (x) { return x[1]; })));
    var sub = PIPE.map(function (k) { return [k, st[k] || 0]; }).filter(function (x) { return x[1] > 0; });
    var subMax = Math.max.apply(null, [1].concat(sub.map(function (x) { return x[1]; })));
    var subHtml = sub.length ? '<div class="tp-substatus">' + sub.map(function (a) { return '<div class="tp-hb tp-subhb"><div class="tp-hk">' + esc(a[0]) + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(a[1] / subMax * 100) + '%;background:' + cvar(SC[a[0]] || "--t3") + '"></div></div><div class="tp-hv">' + a[1] + '</div></div>'; }).join("") + '</div>' : "";
    var otherSubs = Object.keys(st).filter(function (k) {
      return PIPE.indexOf(k) < 0 && k !== "New" && k !== "Closed" && String(k).toLowerCase() !== "on hold" && k !== "Rejected";
    }).map(function (k) { return [k, st[k]]; }).filter(function (x) { return x[1] > 0; }).sort(function (a, b) { return b[1] - a[1]; });
    var otherSubMax = Math.max.apply(null, [1].concat(otherSubs.map(function (x) { return x[1]; })));
    var otherHtml = otherSubs.length ? '<div class="tp-substatus tp-subother">' + otherSubs.map(function (a) { return '<div class="tp-hb tp-subhb"><div class="tp-hk">' + esc(a[0]) + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(a[1] / otherSubMax * 100) + '%;background:var(--pur)"></div></div><div class="tp-hv">' + a[1] + '</div></div>'; }).join("") + '</div>' : "";
    return top.filter(function (a) { return a[1] > 0 || a[3] === true || a[3] === "other"; }).map(function (a) {
      var row = '<div class="tp-hb"><div class="tp-hk">' + esc(a[0]) + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(a[1] / max * 100) + '%;background:' + cvar(a[2]) + '"></div></div><div class="tp-hv">' + a[1] + '</div></div>';
      if (a[3] === true) return row + subHtml;
      if (a[3] === "other") return otherHtml ? row + otherHtml : row;
      return row;
    }).join("");
  }
  function timeTrack(d) { var sp = d.spentN, es = d.estN, rm = d.remN, mx = Math.max(1, sp, es); function row(k, disp, mag, col) { return '<div class="tp-hb"><div class="tp-hk">' + k + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(mag / mx * 100) + '%;background:' + cvar(col) + '"></div></div><div class="tp-hv">' + disp + '</div></div>'; } var warn = sp > es ? '<div class="tp-warn">⚠ over-budget: spent &gt; estimated</div>' : ''; return row("Spent", d.spentH, sp, "--cyan") + row("Estimated", d.estH, es, "--pur") + row("Remaining", d.remH, rm, "--grn") + warn; }
  function slideProgress(d) { return '<div class="tp-hero"><div class="tp-card tp-center"><div class="tp-sec" style="align-self:flex-start">Overall</div>' + donut(d.pct) + '<div class="tp-muted" style="margin-top:8px">' + d.total + ' tasks · ' + d.pct + '% weighted</div>' + lastProgress(d.pct) + '</div><div class="tp-card"><div class="tp-sec">Task Status · Total ' + d.total + '</div>' + statusBars(d.status) + '</div></div>'; }
  function slideStat(d, hideAsg) { return '<div class="tp-grid4"><div class="tp-card"><div class="tp-sec">Difficulty</div>' + vbars(d.diff, DC) + '</div><div class="tp-card"><div class="tp-sec">Priority Mix</div>' + vbars(d.prio, PC) + '</div><div class="tp-card"><div class="tp-sec">' + (hideAsg ? "Status Mix" : "Assignees") + '</div>' + (hideAsg ? statusBars(d.status) : hbars(d.assignees.slice(0, 8))) + '</div><div class="tp-card"><div class="tp-sec">Time Tracking</div>' + timeTrack(d) + '</div></div>'; }
  function slideMs(ms) {
    return '<div class="tp-msg">' + ms.map(function (m) {
      // pecahan status ringkas (maks 5 pill) — biar "In progress" tidak menyembunyikan Developed/Tested
      var sg = (m.statusGroups || []).slice(0, 5).map(function (g) {
        return '<span class="tp-sgchip" title="' + esc(g.status) + ': ' + g.n + ' task">' + statusPill(g.status) + '<b>' + g.n + '</b></span>';
      }).join("");
      var head = '<summary class="tp-msc-sum">'
        + '<span class="tp-tier ' + m.tier + '">' + (m.tier === "primary" ? "PRIMARY" : "SUPPORTING") + '</span>'
        + '<div class="tp-msn">' + esc(m.name) + ' <span class="tp-caret">▸</span></div>'
        + '<div class="tp-prog"><div class="tp-pb"><i style="width:' + m.pct + '%"></i></div><b>' + m.pct + '%</b></div>'
        + '<div class="tp-msm"><span><b>' + m.total + '</b> task</span><span><b>' + m.done + '</b> selesai</span><span><b>' + m.prog + '</b> jalan</span><span><b>' + m.hold + '</b> hold/reject</span></div>'
        + '<div class="tp-sgrow">' + sg + ((m.statusGroups || []).length > 5 ? '<span class="tp-sgmore">+' + ((m.statusGroups || []).length - 5) + ' status</span>' : '') + '</div>'
        + '</summary>';
      var byStatus = {};
      (m.tasks || []).forEach(function (t) { (byStatus[t.status] = byStatus[t.status] || []).push(t); });
      var rows = (m.statusGroups && m.statusGroups.length ? m.statusGroups : [{ status: null }]).map(function (g) {
        var list = byStatus[g.status] || [];
        return (g.status && list.length ? '<div class="tp-stgroup tp-stgroup-sm">' + statusPill(g.status) + '<span class="tp-stcount">' + list.length + '</span></div>' : "")
          + list.map(function (t) {
            return '<div class="tp-task"><div class="tp-task-subj">' + esc(t.subject) + '</div>'
              + '<div class="tp-task-meta">' + statusPill(t.status) + '<span class="tp-task-asg">' + esc(t.assignee) + '</span></div></div>';
          }).join("");
      }).join("");
      var body = '<div class="tp-tasklist">' + (rows || '<div class="tp-muted" style="padding:6px 2px">Tidak ada task.</div>') + '</div>';
      return '<details class="tp-msc">' + head + body + '</details>';
    }).join("") + '</div>';
  }
  // Per-milestone slide body: header (tier + %progress) + sub-metrics + task list DIKELOMPOKKAN PER STATUS.
  // Status groups sudah urut pipeline OP (In specification → … → Developed → … → Tested) dari statBlock,
  // jadi Developed/Tested tidak lagi tenggelam di antara "In progress" walau semuanya stage In Progress.
  // Milestone NAME is carried by the slide title (sl.n), so the body omits it to avoid duplication.
  function statusGroupHead(g) {
    var c = SC[g.status] || "--t3";
    return '<div class="tp-stgroup">' + statusPill(g.status)
      + '<span class="tp-stcount">' + g.n + ' task</span>'
      + '<span class="tp-stbar"><i style="width:' + g.pct + '%;background:' + cvar(c) + '"></i></span>'
      + '<span class="tp-stpct">' + g.pct + '%</span></div>';
  }
  function slideMilestone(m) {
    var groups = (m.statusGroups && m.statusGroups.length) ? m.statusGroups : [{ status: null, n: (m.tasks || []).length, pct: 100 }];
    var byStatus = {};
    (m.tasks || []).forEach(function (t) { (byStatus[t.status] = byStatus[t.status] || []).push(t); });
    var rows = groups.map(function (g) {
      var list = byStatus[g.status] || [];
      var head = g.status ? statusGroupHead(g) : "";
      return head + list.map(function (t) {
        return '<div class="tp-task"><div class="tp-task-subj">' + esc(t.subject) + '</div>'
          + '<div class="tp-task-meta">' + statusPill(t.status) + '<span class="tp-task-asg">' + esc(t.assignee) + '</span></div></div>';
      }).join("");
    }).join("");
    return '<div class="tp-msslide">'
      + '<div class="tp-msslide-head"><span class="tp-tier ' + m.tier + '">' + (m.tier === "primary" ? "PRIMARY" : "SUPPORTING") + '</span>'
      + '<div class="tp-msd-prog"><div class="tp-pb"><i style="width:' + m.pct + '%"></i></div><b>' + m.pct + '%</b></div></div>'
      + '<div class="tp-msd-sub"><span><b>' + m.total + '</b> task</span><span><b>' + m.done + '</b> selesai</span><span><b>' + m.prog + '</b> jalan</span><span><b>' + m.hold + '</b> hold/reject</span>'
      + ((m.byStage && m.byStage.other) ? '<span><b>' + m.byStage.other + '</b> status lain</span>' : "") + '</div>'
      + '<div class="tp-msd-list">' + (rows || '<div class="tp-muted" style="padding:10px 2px">Tidak ada task.</div>') + '</div></div>';
  }

  // ---------- attachments ----------
  function fileKind(mime, name) { var n = (name || "").toLowerCase(); if (mime === "application/pdf" || /\.pdf$/.test(n)) return "pdf"; if ((mime || "").indexOf("image/") === 0 || /\.(png|jpe?g|gif|webp)$/.test(n)) return "image"; return "office"; }
  function officeIcon(name) { var n = (name || "").toLowerCase(); if (/\.(ppt|pptx)$/.test(n)) return "\uD83D\uDCCA"; if (/\.(xls|xlsx)$/.test(n)) return "\uD83D\uDCD7"; if (/\.(docx?|rtf)$/.test(n)) return "\uD83D\uDCC4"; return "\uD83D\uDCCE"; }
  function slideAtt(a) {
    if (a.kind === "pdf") return '<div class="tp-att"><div class="tp-emb"><embed src="' + a.url + '#toolbar=1&navpanes=0" type="application/pdf"></div><div class="tp-afoot"><span>\uD83D\uDCC4 ' + esc(a.name) + '</span><a class="tp-chip" href="' + a.url + '" download="' + esc(a.name) + '">\u2B07 download</a></div></div>';
    if (a.kind === "pdfpage") return '<div class="tp-att"><div class="tp-emb"><img src="' + a.url + '" alt="' + esc(a.name) + '"></div><div class="tp-afoot"><span>\uD83D\uDCC4 ' + esc(a.label || a.name) + '</span></div></div>';
    if (a.kind === "image") return '<div class="tp-att"><div class="tp-emb"><img src="' + a.url + '" alt="' + esc(a.name) + '"></div><div class="tp-afoot"><span>\uD83D\uDDBC ' + esc(a.name) + '</span><a class="tp-chip" href="' + a.url + '" download="' + esc(a.name) + '">\u2B07 download</a></div></div>';
    return '<div class="tp-att"><div class="tp-office"><div class="tp-oico">' + officeIcon(a.name) + '</div><div class="tp-onm">' + esc(a.name) + '</div><div class="tp-muted">File Office tidak bisa di-preview inline di browser.</div><a class="tp-dl" href="' + a.url + '" download="' + esc(a.name) + '">\u2B07 Download untuk buka</a></div></div>';
  }
  function ensurePdfJs() {
    return new Promise(function (res) {
      if (window.pdfjsLib) return res(true);
      var sc = document.createElement("script"); sc.src = PDFJS_SRC;
      sc.onload = function () { try { window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS_WORKER; } catch (e) {} res(!!window.pdfjsLib); };
      sc.onerror = function () { res(false); };
      document.head.appendChild(sc);
    });
  }
  function addPdfPages(f, dataUrl) {
    return ensurePdfJs().then(function (ok) {
      if (!ok || !window.pdfjsLib) { ATT.push({ id: "a" + Date.now(), name: f.name, mime: "application/pdf", kind: "pdf", url: dataUrl }); return; }
      return window.pdfjsLib.getDocument({ data: atob(dataUrl.split(",")[1]) }).promise.then(function (pdf) {
        var gid = "g" + Date.now() + Math.random().toString(36).slice(2, 5), chain = Promise.resolve();
        var _loop = function (pn) {
          chain = chain.then(function () {
            return pdf.getPage(pn).then(function (page) {
              var vp = page.getViewport({ scale: 2 }), cv = document.createElement("canvas");
              cv.width = vp.width; cv.height = vp.height;
              return page.render({ canvasContext: cv.getContext("2d"), viewport: vp }).promise.then(function () {
                ATT.push({ id: gid + "_" + pn, group: gid, name: f.name, mime: "application/pdf", kind: "pdfpage", page: pn, pages: pdf.numPages, label: f.name + " \u2014 Hal " + pn + "/" + pdf.numPages, url: cv.toDataURL("image/png") });
              });
            });
          });
        };
        for (var pn = 1; pn <= pdf.numPages; pn++) _loop(pn);
        return chain;
      }).catch(function () { ATT.push({ id: "a" + Date.now(), name: f.name, mime: "application/pdf", kind: "pdf", url: dataUrl }); });
    });
  }
  function addFiles(fileList) {
    var files = [].slice.call(fileList); if (!files.length) return;
    var pending = files.length;
    files.forEach(function (f) {
      var r = new FileReader();
      r.onload = function () {
        var k = fileKind(f.type, f.name);
        var done = function () { if (--pending === 0) commitAtt(); };
        if (k === "pdf") { addPdfPages(f, r.result).then(done); }
        else { ATT.push({ id: "a" + Date.now() + Math.random().toString(36).slice(2, 6), name: f.name, mime: f.type, kind: k, url: r.result }); done(); }
      };
      r.readAsDataURL(f);
    });
  }
  function removeAtt(id) { var t = ATT.filter(function (a) { return a.id === id; })[0], g = t && t.group; ATT = ATT.filter(function (a) { return g ? a.group !== g : a.id !== id; }); build(); if (idx >= slides.length) idx = slides.length - 1; applyActive(); if (document.body.classList.contains("tp-operator")) renderOperator(); broadcast(); }
  function commitAtt() { build(); go(slides.length - 1); if (document.body.classList.contains("tp-operator")) renderOperator(); broadcast(); }

  // ---------- slide model ----------
  // ---------- cost (dari Dashboard > Cost, persisted localStorage: cost_store_v1) ----------
  function loadCostStore() {
    if (snap && snap.cost && snap.cost.months) return snap.cost;
    if (window.__COST_STORE__ && window.__COST_STORE__.months) return window.__COST_STORE__;
    try { var s = JSON.parse(localStorage.getItem("cost_store_v1") || "null"); if (s && s.months && s.services) return s; } catch (e) {}
    return null;
  }
  function costModel() {
    var store = loadCostStore();
    if (!store || !store.months || !store.months.length) return null;
    var isTotal = function (s) { return /total/i.test(String(s || "")); };
    // Exclude any synthetic "Total" axis entry/service so we don't double-count net (parity with Cost page).
    var months = store.months.filter(function (m) { return !isTotal(m); });
    var names = Object.keys(store.services).filter(function (nm) { return !isTotal(nm); });
    var services = names.map(function (nm) {
      var per = store.services[nm] || {}, tot = 0, cells = months.map(function (m) { var v = per[m]; if (typeof v === "number" && isFinite(v)) { tot += v; return v; } return null; });
      return { name: nm, total: tot, cells: cells };
    });
    var monthSums = months.map(function (m, mi) { return services.reduce(function (a, s) { var v = s.cells[mi]; return a + (typeof v === "number" && isFinite(v) ? v : 0); }, 0); });
    var net = services.reduce(function (a, s) { return a + s.total; }, 0);
    var gross = services.reduce(function (a, s) { return a + (s.total > 0 ? s.total : 0); }, 0);
    var credits = services.reduce(function (a, s) { return a + (s.total < 0 ? s.total : 0); }, 0);
    var nMonths = months.length, avg = nMonths ? net / nMonths : net;
    var top = services.slice().sort(function (a, b) { return Math.abs(b.total) - Math.abs(a.total); }).slice(0, 7);
    return { months: months, monthSums: monthSums, services: services, top: top, net: net, gross: gross, credits: credits, nMonths: nMonths, avg: avg, files: store.files || [] };
  }
  function fmtMoney(n) { return isFinite(n) ? n.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : "—"; }
  function slideCost(cm) {
    var kpis = [["Net Total", fmtMoney(cm.net)], ["Gross", fmtMoney(cm.gross)], ["Credits", fmtMoney(cm.credits)], ["Avg / Month", fmtMoney(cm.avg)], ["# Months", String(cm.nMonths)]];
    var kpiHtml = '<div class="tp-cost-kpis">' + kpis.map(function (k) { return '<div class="tp-card tp-kpi"><div class="tp-kpiv">' + k[1] + '</div><div class="tp-kpil">' + k[0] + '</div></div>'; }).join("") + '</div>';
    var mMax = Math.max.apply(null, [1].concat(cm.monthSums.map(function (v) { return Math.abs(v); })));
    var legend = '<div style="display:flex;gap:12px;font-size:clamp(9px,.56vw,14px);color:var(--t3)"><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--grn);margin-right:4px;vertical-align:middle"></span>Positif</span><span><span style="display:inline-block;width:9px;height:9px;border-radius:2px;background:var(--red);margin-right:4px;vertical-align:middle"></span>Negatif / kredit</span></div>';
    var monthHtml = '<div class="tp-card"><div style="display:flex;align-items:center;justify-content:space-between"><div class="tp-sec">Monthly Cost</div>' + legend + '</div><div class="tp-bars" style="border-bottom:1px solid var(--bd)">' + cm.months.map(function (m, i) { var v = cm.monthSums[i]; var pos = v >= 0; return '<div class="tp-bc"><div class="tp-bv" style="color:' + (pos ? "var(--grn)" : "var(--red)") + ';font-weight:600">' + fmtMoney(v) + '</div><div class="tp-bt"><div class="tp-bf" style="height:' + (Math.round(Math.abs(v) / mMax * 96) + 2) + '%;background:' + (pos ? "var(--grn)" : "var(--red)") + '" title="' + esc(m) + '"></div></div></div>'; }).join("") + '</div><div style="display:flex;gap:clamp(10px,.8vw,22px);margin-top:6px">' + cm.months.map(function (m) { return '<div style="flex:1;min-width:0;font-size:clamp(10px,.62vw,16px);color:var(--t3);text-align:center;white-space:nowrap;overflow:hidden;text-overflow:ellipsis" title="' + esc(m) + '">' + esc(m) + '</div>'; }).join("") + '</div></div>';
    var tMax = Math.max.apply(null, [1].concat(cm.top.map(function (s) { return Math.abs(s.total); })));
    var topHtml = '<div class="tp-card"><div class="tp-sec">Top Services</div>' + cm.top.map(function (s) { return '<div class="tp-hb"><div class="tp-hk">' + esc(s.name) + '</div><div class="tp-ht"><div class="tp-hf" style="width:' + Math.round(Math.abs(s.total) / tMax * 100) + '%;background:' + (s.total < 0 ? "var(--red)" : "var(--cyan)") + '"></div></div><div class="tp-hv">' + fmtMoney(s.total) + '</div></div>'; }).join("") + '</div>';
    return kpiHtml + '<div class="tp-cost-row">' + monthHtml + topHtml + '</div>';
  }

  function build() {
    var DATA = computeData();
    var s = [];
    if (mode === "all") {
      s.push({ t: "Keseluruhan", n: "Progress", html: slideProgress(DATA.overall) });
      s.push({ t: "Keseluruhan", n: "Statistic Task", html: slideStat(DATA.overall, false) });
      s.push({ t: "Keseluruhan", n: "Milestone / Kategori", html: slideMs(DATA.overall.milestones) });
      (DATA.overall.milestones || []).forEach(function (m) {
        s.push({ t: "Milestone", n: m.name, html: slideMilestone(m) });
      });
      var cm = costModel();
      if (cm) s.push({ t: "Keseluruhan", n: "Cost — AWS Billing", html: slideCost(cm) });
    } else {
      var us = Object.keys(DATA.users);
      if (!us.length) s.push({ t: "Per User", n: "", html: '<div class="tp-muted" style="padding:30px">Tidak ada user dengan ≥2 task pada periode ini.</div>' });
      us.forEach(function (u) {
        var d = DATA.users[u];
        s.push({ div: 1, t: u, sub: d.total + " task · " + d.pct + "% selesai" });
        s.push({ t: u, n: "Progress", html: slideProgress(d) });
        s.push({ t: u, n: "Statistic Task", html: slideStat(d, true) });
        s.push({ t: u, n: "Milestone yang dipegang", html: slideMs(d.milestones) });
        (d.milestones || []).forEach(function (m) {
          s.push({ t: u, n: m.name, html: slideMilestone(m) });
        });
      });
    }
    ATT.forEach(function (a) { s.push({ att: a, t: "Lampiran", n: a.label || a.name }); });
    slides = s;
    renderDeck();
  }
  function meta() {
    var vlabel = (verList().length > 1) ? (verSel === "all" ? "All Ver" : verName(verSel)) : (snap.version || "");
    return vlabel + " · " + periodLabel(period);
  }
  function periodLabel(p) { return p === "week14" ? "This + Last Week" : p === "month60" ? "This + Last Month" : "All"; }
  function renderDeck() {
    var deck = root.querySelector(".tp-deck"), total = slides.length;
    deck.innerHTML = slides.map(function (sl, i) {
      if (sl.att) return '<section class="tp-slide" data-i="' + i + '"><div class="tp-head"><div class="tp-title"><b>Lampiran</b> · ' + esc(sl.att.label || sl.att.name) + '</div><div class="tp-tmeta">' + esc(meta()) + ' · ' + (i + 1) + '/' + total + '</div></div><div class="tp-body" style="display:flex">' + slideAtt(sl.att) + '</div></section>';
      if (sl.div) return '<section class="tp-slide tp-divider" data-i="' + i + '"><div style="text-align:center"><div class="tp-av" style="background:hsl(' + hue(sl.t) + ',55%,42%)">' + ini(sl.t) + '</div><div class="tp-eye">Per User</div><div class="tp-dvt">' + esc(sl.t) + '</div><div class="tp-dvm">' + esc(sl.sub || meta()) + '</div></div></section>';
      return '<section class="tp-slide" data-i="' + i + '"><div class="tp-head"><div class="tp-title"><b>' + esc(sl.t) + '</b> · ' + esc(sl.n) + '</div><div class="tp-tmeta">' + esc(meta()) + ' · ' + (i + 1) + '/' + total + '</div></div><div class="tp-body">' + sl.html + '</div></section>';
    }).join("");
    var dots = root.querySelector(".tp-dots"); dots.innerHTML = slides.map(function (_, i) { return '<i' + (i === 0 ? ' class="on"' : '') + '></i>'; }).join("");
    if (idx >= slides.length) idx = Math.max(0, slides.length - 1);
    applyActive();
  }
  function S() { return root.querySelectorAll(".tp-slide"); }
  function applyActive() {
    var s = S();
    for (var i = 0; i < s.length; i++) s[i].classList.toggle("active", i === idx);
    var dots = root.querySelectorAll(".tp-dots i"); for (var j = 0; j < dots.length; j++) dots[j].classList.toggle("on", j === idx);
    root.querySelector(".tp-counter").textContent = (idx + 1) + "/" + s.length;
    root.querySelector(".tp-prev").disabled = idx === 0; root.querySelector(".tp-next").disabled = idx === s.length - 1;
    if (document.body.classList.contains("tp-presenting")) restartBar();
    if (document.body.classList.contains("tp-operator")) { broadcast(); renderOperator(); }
  }
  function restartBar() {
    var bar = root.querySelector(".tp-bar");
    if (bar) { bar.style.animation = "none"; void bar.offsetWidth; bar.style.animation = ""; }
    clearTimeout(timer);
    if (document.body.classList.contains("tp-presenting") && !document.body.classList.contains("tp-paused") && idx < S().length - 1) timer = setTimeout(function () { go(idx + 1); }, MS);
  }
  function go(n) { idx = Math.max(0, Math.min(S().length - 1, n)); applyActive(); }
  function setMode(m, remote) { if (m === mode && S().length) return; mode = m; syncModeBtns(); idx = 0; build(); if (!remote && document.body.classList.contains("tp-operator")) broadcast(); }
  function setVer(v, remote) { if (String(v) === String(verSel) && S().length) return; verSel = String(v); syncVerBtns(); idx = 0; build(); if (!remote && document.body.classList.contains("tp-operator")) broadcast(); }
  function setPeriod(p, remote) { period = p; syncPeriodBtns(); idx = 0; build(); if (!remote && document.body.classList.contains("tp-operator")) broadcast(); }
  function syncModeBtns() { root.querySelectorAll("[data-mode]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-mode") === mode); }); }
  function syncVerBtns() { root.querySelectorAll("[data-ver]").forEach(function (b) { b.classList.toggle("on", String(b.getAttribute("data-ver")) === String(verSel)); }); }
  // build version segment (All Ver + one button per selected version) into both toolbar + operator placeholders.
  function renderVerSeg() {
    if (!root) return;
    var vs = verList();
    var html = "";
    if (vs.length > 1) {
      html = '<div class="tp-seg"><span class="lbl">VERSION</span><button data-ver="all"' + (verSel === "all" ? ' class="on"' : "") + '>All Ver</button>'
        + vs.map(function (v) { return '<button data-ver="' + esc(String(v.id)) + '"' + (String(verSel) === String(v.id) ? ' class="on"' : "") + '>' + esc(v.name) + '</button>'; }).join("")
        + '</div>';
    }
    ["tp-verseg-toolbar", "tp-verseg-op"].forEach(function (cls) {
      var host = root.querySelector("." + cls);
      if (host) {
        host.innerHTML = html;
        host.querySelectorAll("[data-ver]").forEach(function (b) { b.onclick = function () { setVer(b.getAttribute("data-ver")); }; });
      }
    });
  }
  function syncPeriodBtns() { root.querySelectorAll("[data-period]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-period") === period); }); }
  function togglePresent() { var on = !document.body.classList.contains("tp-presenting"); document.body.classList.toggle("tp-presenting", on); document.body.classList.remove("tp-paused"); if (on && root.requestFullscreen) root.requestFullscreen().catch(function () {}); restartBar(); }

  // ---------- sync ----------
  function broadcast() { var msg = { type: "SHOW", idx: idx, mode: mode, ver: verSel, period: period, att: ATT }; if (bc) try { bc.postMessage(msg); } catch (e) {} try { localStorage.setItem(CH, JSON.stringify({ type: "SHOW", idx: idx, mode: mode, ver: verSel, period: period, ts: Date.now() })); } catch (e) {} }

  // ---------- operator ----------
  function renderOperator() {
    var onair = root.querySelector(".tp-onair"), list = root.querySelector(".tp-oplist");
    root.querySelector(".tp-oplbl").textContent = (slides[idx] ? (slides[idx].t + (slides[idx].n ? " · " + slides[idx].n : "")) : "") + "  (" + (idx + 1) + "/" + slides.length + ")";
    onair.innerHTML = ""; var cur = S()[idx]; if (cur) { var c = cur.cloneNode(true); c.classList.add("active"); onair.appendChild(c); }
    list.innerHTML = slides.map(function (sl, i) {
      var live = i === idx ? " live" : "";
      if (sl.att) return '<div class="tp-thumb' + live + '" data-i="' + i + '"><span class="n">' + (i + 1) + '</span><div class="tx"><div class="eyebrow">Lampiran</div><div class="ttl">\uD83D\uDCCE ' + esc(sl.att.label || sl.att.name) + '</div></div></div>';
      if (sl.div) return '<div class="tp-thumb' + live + '" data-i="' + i + '"><span class="n">' + (i + 1) + '</span><span class="av" style="background:hsl(' + hue(sl.t) + ',55%,42%)">' + ini(sl.t) + '</span><div class="tx"><div class="eyebrow">Per User</div><div class="ttl">' + esc(sl.t) + '</div></div></div>';
      return '<div class="tp-thumb' + live + '" data-i="' + i + '"><span class="n">' + (i + 1) + '</span><div class="tx"><div class="eyebrow">' + esc(sl.t) + '</div><div class="ttl">' + esc(sl.n) + '</div></div></div>';
    }).join("");
    list.querySelectorAll(".tp-thumb").forEach(function (el) { el.onclick = function () { go(+el.getAttribute("data-i")); }; });
    syncModeBtns(); syncPeriodBtns(); renderVerSeg();
    var of = root.querySelector(".tp-opfiles");
    if (of) {
      var seen = {}, chips = [];
      ATT.forEach(function (a) { var key = a.group || a.id; if (seen[key]) return; seen[key] = 1; var cnt = a.group ? ATT.filter(function (x) { return x.group === a.group; }).length : 1; var sub = a.group ? ' <span style="color:var(--t3)">(' + cnt + ' hal)</span>' : ''; chips.push('<span class="tp-chip"><b>\uD83D\uDCCE ' + esc(a.name) + '</b>' + sub + ' <span class="x" data-id="' + a.id + '">\u00d7</span></span>'); });
      of.innerHTML = chips.join("") || '<span class="tp-muted" style="font-size:11px">Belum ada lampiran</span>';
      of.querySelectorAll(".x").forEach(function (x) { x.onclick = function () { removeAtt(x.getAttribute("data-id")); }; });
    }
  }
  function enterOperator() { document.body.classList.remove("tp-viewer"); document.body.classList.add("tp-operator"); renderOperator(); broadcast(); }
  function enterViewer() {
    document.body.classList.add("tp-viewer");
    function remote(m, i, p, att, v) {
      if (att) { var changed = JSON.stringify(att.map(function (a) { return a.id; })) !== JSON.stringify(ATT.map(function (a) { return a.id; })); ATT = att; if (changed) { build(); } }
      if (p && p !== period) { setPeriod(p, true); }
      if (v != null && String(v) !== String(verSel)) { setVer(v, true); }
      if (m && m !== mode) { setMode(m, true); }
      go(i);
    }
    if (bc) bc.onmessage = function (e) { if (e.data && e.data.type === "SHOW") remote(e.data.mode, e.data.idx, e.data.period, e.data.att, e.data.ver); };
    window.addEventListener("storage", function (e) { if (e.key === CH && e.newValue) { try { var d = JSON.parse(e.newValue); remote(d.mode, d.idx, d.period, null, d.ver); } catch (_) {} } });
    try { var last = JSON.parse(localStorage.getItem(CH) || "null"); if (last) remote(last.mode, last.idx, last.period, null, last.ver); } catch (_) {}
  }

  // ---------- overlay shell ----------
  function css() {
    return '#tp-root{position:fixed;inset:0;z-index:99999;background:var(--bg,#0e1116);color:var(--t1,#e6edf3);font-family:-apple-system,Segoe UI,Roboto,sans-serif;'
      + '--bg:#0e1116;--card:#161b22;--panel:#1c2230;--bd:#2a3240;--t1:#e6edf3;--t2:#9aa7b4;--t3:#64727f;--cyan:#22b8cf;--pur:#9775fa;--grn:#35c53f;--org:#ff922b;--red:#ff6b6b;--info:#4dabf7;--accent:#2563eb;--prim:#4dabf7;--supp:#8a97a6}'
      + '#tp-root *{box-sizing:border-box}'
      + '.tp-deck{position:absolute;inset:0;overflow:hidden}'
      + '.tp-slide{position:absolute;inset:0;padding:clamp(28px,2.6vw,56px) clamp(40px,3.4vw,80px) clamp(70px,5vw,96px);display:flex;flex-direction:column;gap:14px;opacity:0;pointer-events:none;transform:translateY(32px) scale(.985);transition:opacity .35s cubic-bezier(.22,.61,.36,1),transform .35s cubic-bezier(.22,.61,.36,1)}'
      + '.tp-slide.active{opacity:1;pointer-events:auto;transform:none}'
      + '.tp-head{display:flex;justify-content:space-between;align-items:baseline;gap:16px;padding-bottom:10px;border-bottom:1px solid var(--bd);flex:0 0 auto}'
      + '.tp-title{font-size:clamp(18px,1.25vw,34px)}.tp-title b{color:var(--cyan)}.tp-tmeta{font-size:clamp(11px,.72vw,20px);color:var(--t3)}'
      + '.tp-body{flex:1 1 auto;min-height:0;overflow:auto;padding-right:4px;display:flex;flex-direction:column}'
      + '.tp-divider{align-items:center;justify-content:center}'
      + '.tp-eye{font-size:clamp(12px,.9vw,22px);letter-spacing:4px;text-transform:uppercase;color:var(--t3);margin-bottom:16px}'
      + '.tp-dvt{font-size:clamp(44px,3.6vw,96px);font-weight:800;margin-bottom:14px;line-height:1.06}.tp-dvm{font-size:clamp(13px,.95vw,24px);color:var(--t3)}'
      + '.tp-av{width:clamp(80px,6vw,150px);height:clamp(80px,6vw,150px);border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:clamp(28px,2.2vw,54px);font-weight:800;color:#fff;margin:0 auto 20px}'
      + '.tp-card{background:var(--card);border:1px solid var(--bd);border-radius:12px;padding:clamp(14px,1vw,28px);display:flex;flex-direction:column}'
      + '.tp-sec{font-size:clamp(11px,.72vw,20px);letter-spacing:1px;text-transform:uppercase;color:var(--t3);margin-bottom:12px}'
      + '.tp-muted{font-size:clamp(11px,.7vw,18px);color:var(--t3)}'
      + '.tp-grid4{display:grid;grid-template-columns:repeat(4,1fr);gap:clamp(10px,.8vw,22px);height:100%;align-items:stretch}'
      + '.tp-hero{display:grid;grid-template-columns:clamp(300px,20vw,520px) 1fr;gap:clamp(10px,.8vw,22px);height:100%;align-items:stretch}'
      + '.tp-center{display:flex;flex-direction:column;align-items:center;justify-content:center}'
      + '.tp-bars{display:flex;align-items:flex-end;gap:clamp(10px,.8vw,22px);flex:1;min-height:clamp(140px,11vw,280px)}'
      + '.tp-bc{flex:1;display:flex;flex-direction:column;align-items:center;gap:6px;height:100%;justify-content:flex-end}'
      + '.tp-bt{width:100%;flex:1;display:flex;align-items:flex-end;min-height:0}'
      + '.tp-bf{width:100%;border-radius:4px 4px 0 0;min-height:4px}'
      + '.tp-bv{font-size:clamp(11px,.72vw,20px);color:var(--t2)}.tp-bk{font-size:clamp(10px,.62vw,17px);color:var(--t3);text-align:center}'
      + '.tp-hb{display:flex;align-items:center;gap:8px;margin-bottom:8px}'
      + '.tp-hk{width:clamp(130px,10vw,230px);font-size:clamp(11px,.68vw,19px);color:var(--t2);text-align:right;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.tp-ht{flex:1;height:clamp(13px,1vw,24px);background:var(--bd);border-radius:4px;overflow:hidden}.tp-hf{height:100%}'
      + '.tp-hv{width:clamp(72px,5vw,130px);font-size:clamp(11px,.68vw,19px);color:var(--t1);white-space:nowrap}'
      + '.tp-substatus{margin:-2px 0 10px 0;padding:6px 0 2px 14px;border-left:2px solid var(--cyan)}'
      + '.tp-subhb{margin-bottom:5px}.tp-subhb .tp-hk{font-size:clamp(10px,.6vw,16px);color:var(--t3)}.tp-subhb .tp-ht{height:clamp(10px,.78vw,18px)}.tp-subhb .tp-hv{font-size:clamp(10px,.6vw,16px)}'
      + '.tp-warn{font-size:clamp(10px,.6vw,16px);color:var(--org);margin-top:6px}'
      + '.tp-msg{display:grid;grid-template-columns:repeat(3,1fr);gap:clamp(10px,.9vw,24px);align-content:start}'
      + '.tp-msc{background:var(--panel);border:1px solid var(--bd);border-radius:10px;padding:12px;display:flex;flex-direction:column;gap:6px}'
      + '.tp-tier{font-size:clamp(9px,.56vw,15px);letter-spacing:.7px;font-weight:700;border-radius:5px;padding:2px 7px;align-self:flex-start}'
      + '.tp-tier.primary{background:color-mix(in srgb,var(--prim) 24%,transparent);color:var(--prim)}.tp-tier.supporting{background:color-mix(in srgb,var(--supp) 26%,transparent);color:var(--supp)}'
      + '.tp-msn{font-size:clamp(13px,.86vw,24px);font-weight:600}.tp-msm{font-size:clamp(10.5px,.62vw,18px);color:var(--t3);display:flex;gap:8px;flex-wrap:wrap}.tp-msm b{color:var(--t1)}'
      + 'details.tp-msc{display:block;cursor:pointer}details.tp-msc>summary{list-style:none;display:flex;flex-direction:column;gap:6px}details.tp-msc>summary::-webkit-details-marker{display:none}details.tp-msc>summary:focus{outline:none}'
      + '.tp-caret{display:inline-block;font-size:.8em;color:var(--t3);transition:transform .15s}details.tp-msc[open] .tp-caret{transform:rotate(90deg)}'
      + 'details.tp-msc:not([open]) .tp-tasklist{display:none}'
      + '.tp-tasklist{margin-top:10px;padding-top:8px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px;max-height:clamp(180px,22vw,420px);overflow:auto}'
      + '.tp-task{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:clamp(10.5px,.64vw,17px)}'
      + '.tp-task-subj{color:var(--t1);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}'
      + '.tp-task-meta{display:flex;align-items:center;gap:8px;flex:none}.tp-task-asg{color:var(--t3);white-space:nowrap}'
      + '.tp-pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:.92em;font-weight:600;white-space:nowrap}'
      + '.tp-cost-kpis{display:grid;grid-template-columns:repeat(5,1fr);gap:clamp(10px,.8vw,22px);margin-bottom:clamp(10px,.8vw,22px)}'
      + '.tp-kpi{align-items:flex-start}.tp-kpiv{font-size:clamp(20px,1.6vw,40px);font-weight:700;color:var(--t1);line-height:1.1}.tp-kpil{font-size:clamp(10px,.62vw,16px);color:var(--t3);margin-top:4px;text-transform:uppercase;letter-spacing:.4px}'
      + '.tp-cost-row{display:grid;grid-template-columns:1fr 1fr;gap:clamp(10px,.8vw,22px);flex:1;min-height:0}'
      + '.tp-prog{display:flex;align-items:center;gap:8px}.tp-pb{flex:1;height:7px;background:var(--bd);border-radius:5px;overflow:hidden}.tp-pb i{display:block;height:100%;background:var(--cyan)}'
      + '.tp-att{display:flex;flex-direction:column;height:100%;gap:10px;flex:1}.tp-emb{flex:1;min-height:0;border:1px solid var(--bd);border-radius:10px;overflow:hidden;background:#fff}'
      + '.tp-emb embed,.tp-emb img{width:100%;height:100%;border:0;display:block}.tp-emb img{object-fit:contain;background:var(--bg)}'
      + '.tp-afoot{font-size:12px;color:var(--t3);display:flex;gap:10px;align-items:center}'
      + '.tp-office{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px;border:1px dashed var(--bd);border-radius:10px;background:var(--panel)}'
      + '.tp-oico{font-size:52px}.tp-onm{font-size:16px;font-weight:600}.tp-dl{background:var(--accent);color:#fff;border:none;border-radius:8px;padding:9px 18px;font-size:13px;cursor:pointer;text-decoration:none}'
      + '.tp-chip{display:inline-flex;align-items:center;gap:6px;background:var(--panel);border:1px solid var(--bd);border-radius:999px;padding:3px 8px;font-size:11px;color:var(--t2);text-decoration:none}.tp-chip b{color:var(--t1)}.tp-chip .x{cursor:pointer;color:var(--red);font-weight:700}'
      // toolbar
      + '.tp-toolbar{position:absolute;top:12px;left:0;right:0;display:flex;gap:8px;align-items:center;justify-content:center;flex-wrap:wrap;z-index:12}'
      + '.tp-seg{display:flex;gap:4px;align-items:center;background:var(--panel);border:1px solid var(--bd);border-radius:999px;padding:4px}'
      + '.tp-seg span.lbl{font-size:10px;color:var(--t3);padding:0 6px}'
      + '.tp-seg button{background:transparent;border:none;color:var(--t3);font-size:12px;padding:4px 12px;border-radius:999px;cursor:pointer}.tp-seg button.on{background:var(--accent);color:#fff}'
      + '.tp-filebtn{background:var(--panel);color:var(--t1);border:1px solid var(--bd);padding:6px 12px;border-radius:999px;font-size:12px;cursor:pointer}.tp-filebtn input{display:none}'
      + 'body.tp-presenting .tp-toolbar,body.tp-operator .tp-toolbar,body.tp-viewer .tp-toolbar{opacity:0;pointer-events:none}'
      // nav
      + '.tp-nav{position:absolute;bottom:12px;left:0;right:0;display:flex;justify-content:center;gap:8px;align-items:center;z-index:10}'
      + '.tp-nav button{background:var(--panel);color:var(--t1);border:1px solid var(--bd);padding:6px 12px;border-radius:999px;font-size:12px;cursor:pointer}.tp-nav button:disabled{opacity:.4;cursor:not-allowed}'
      + '.tp-counter{font-size:12px;color:var(--t3);min-width:56px;text-align:center}'
      + '.tp-dots{display:flex;gap:4px;flex-wrap:wrap;max-width:30vw;justify-content:center}.tp-dots i{width:6px;height:6px;border-radius:50%;background:var(--bd)}.tp-dots i.on{background:var(--accent);width:14px;border-radius:3px}'
      + 'body.tp-presenting .tp-nav{opacity:0;pointer-events:none}'
      + '.tp-bar{position:absolute;top:0;left:0;height:3px;width:0;background:var(--accent);z-index:20;display:none}body.tp-presenting .tp-bar{display:block;animation:tpgrow 9s linear}body.tp-presenting.tp-paused .tp-bar{animation-play-state:paused}@keyframes tpgrow{from{width:0}to{width:100%}}'
      // operator
      + '.tp-op{display:none}body.tp-operator .tp-deck,body.tp-operator .tp-nav,body.tp-operator .tp-bar{display:none!important}'
      + 'body.tp-operator .tp-op{display:grid;grid-template-columns:1fr 360px;grid-template-rows:auto 1fr auto;gap:14px 18px;position:absolute;inset:0;padding:16px 24px}'
      + '.tp-ophead{display:flex;align-items:center;gap:12px}.tp-ophead h2{font-size:12px;letter-spacing:2px;text-transform:uppercase;color:var(--t3);margin:0}'
      + '.tp-live{background:#dc2626;color:#fff;font-size:11px;font-weight:700;letter-spacing:1px;padding:3px 8px;border-radius:4px}'
      + '.tp-opleft{grid-column:1;grid-row:1/3;display:flex;flex-direction:column;gap:12px;min-height:0}.tp-opright{grid-column:2;grid-row:1/4;display:flex;flex-direction:column;gap:10px;min-height:0}'
      + '.tp-onair{border:2px solid #dc2626;border-radius:10px;overflow:hidden;flex:1;position:relative;background:var(--bg)}'
      + '.tp-onair .tp-slide{position:absolute!important;inset:0!important;opacity:1!important;transform:none!important;padding:26px 34px!important}'
      + '.tp-opfiles{display:flex;flex-wrap:wrap;gap:6px}'
      + '.tp-oplist{display:flex;flex-direction:column;gap:8px;overflow:auto;flex:1;padding-right:4px}'
      + '.tp-thumb{position:relative;border:2px solid var(--bd);border-radius:8px;cursor:pointer;min-height:60px;flex:none;background:var(--panel);display:flex;align-items:center;gap:10px;padding:8px 12px}'
      + '.tp-thumb.live{border-color:#dc2626;background:color-mix(in srgb,#dc2626 10%,var(--panel))}'
      + '.tp-thumb .n{font-size:13px;font-weight:800;color:var(--t3);width:22px;flex:none;text-align:center}.tp-thumb.live .n{color:#dc2626}'
      + '.tp-thumb .tx{min-width:0}.tp-thumb .tx .eyebrow{font-size:9px;text-transform:uppercase;letter-spacing:.5px;color:var(--t3)}.tp-thumb .tx .ttl{font-size:13px;font-weight:600;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}'
      + '.tp-thumb .av{width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:800;color:#fff;flex:none}'
      + '.tp-opctrl{grid-column:1;grid-row:3;display:flex;justify-content:center;gap:10px;align-self:center}.tp-opctrl button{background:var(--panel);color:var(--t1);border:1px solid var(--bd);padding:7px 16px;border-radius:999px;font-size:12px;cursor:pointer}'
      // viewer
      + 'body.tp-viewer .tp-nav,body.tp-viewer .tp-bar,body.tp-viewer .tp-op{display:none!important}'
      + '.tp-vbadge{display:none;position:absolute;top:12px;left:16px;z-index:12;align-items:center;gap:6px;background:color-mix(in srgb,#dc2626 20%,var(--panel));border:1px solid #dc2626;border-radius:999px;padding:4px 12px;font-size:11px;color:#fff}body.tp-viewer .tp-vbadge{display:flex}'
      + '.tp-close{position:absolute;top:12px;right:14px;z-index:14;background:var(--panel);border:1px solid var(--bd);color:var(--t1);border-radius:8px;padding:6px 12px;font-size:13px;cursor:pointer}body.tp-presenting .tp-close,body.tp-operator .tp-close,body.tp-viewer .tp-close{opacity:0;pointer-events:none}#tp-root.tp-noclose .tp-close{display:none}'
      // per-milestone slide
      + '.tp-msslide{display:flex;flex-direction:column;height:100%;min-height:0}'
      + '.tp-msslide-head{display:flex;align-items:center;gap:16px;margin-bottom:6px}'
      + '.tp-msslide .tp-msd-prog{margin-left:auto}'
      + '.tp-msd-prog{display:flex;align-items:center;gap:10px;min-width:clamp(140px,14vw,260px)}.tp-msd-prog b{font-size:clamp(14px,1vw,22px)}'
      + '.tp-msd-sub{display:flex;gap:16px;flex-wrap:wrap;font-size:clamp(11px,.8vw,20px);color:var(--t3);margin:12px 0 4px}.tp-msd-sub b{color:var(--t1)}'
      + '.tp-msd-list{flex:1;min-height:0;overflow:auto;display:flex;flex-direction:column;gap:8px;padding:12px 2px}'
      + '.tp-msd-list .tp-task{font-size:clamp(12px,.86vw,22px);padding:6px 0;border-bottom:1px solid var(--bd)}'
      // ── sub-grup per status (2026-12-01): In progress / Developed / Tested dipisah, bukan menumpuk ──
      + '.tp-stgroup{display:flex;align-items:center;gap:10px;margin:14px 0 4px;padding:4px 10px;border-left:3px solid var(--bd);background:color-mix(in srgb,var(--panel) 70%,transparent);border-radius:0 8px 8px 0}'
      + '.tp-stgroup:first-child{margin-top:4px}'
      + '.tp-stcount{font-size:clamp(10px,.66vw,17px);color:var(--t3)}'
      + '.tp-stbar{flex:1;height:5px;background:var(--bd);border-radius:3px;overflow:hidden;max-width:clamp(80px,14vw,320px)}.tp-stbar i{display:block;height:100%}'
      + '.tp-stpct{font-size:clamp(9px,.6vw,15px);color:var(--t3);min-width:2.6em;text-align:right}'
      + '.tp-stgroup-sm{margin:10px 0 2px;padding:2px 8px}.tp-stgroup-sm .tp-stcount{font-size:clamp(9px,.58vw,14px)}'
      + '.tp-sgrow{display:flex;flex-wrap:wrap;gap:6px;margin-top:6px}'
      + '.tp-sgchip{display:inline-flex;align-items:center;gap:5px;font-size:clamp(9px,.58vw,14px)}.tp-sgchip b{color:var(--t1)}'
      + '.tp-sgmore{font-size:clamp(9px,.56vw,13px);color:var(--t3);align-self:center}'
      + '.tp-substatus.tp-subother{border-left-color:var(--pur)}';
  }
  function shellHtml() {
    return '<div class="tp-bar"></div><div class="tp-vbadge">● VIEWER · mengikuti operator</div><button class="tp-close" title="Tutup (Esc)">✕ Tutup</button>'
      + '<div class="tp-toolbar">'
      + '<div class="tp-seg"><span class="lbl">VIEW</span><button data-mode="all" class="on">All View</button><button data-mode="user">Per User</button></div>'
      + '<span class="tp-verseg-toolbar"></span>'
      + '<div class="tp-seg"><span class="lbl">PERIODE</span><button data-period="all" class="on">All</button><button data-period="week14">This+Last Week</button><button data-period="month60">This+Last Month</button></div>'
      + '<label class="tp-filebtn">+ Lampiran<input type="file" class="tp-fi" multiple accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.ppt,.pptx,.doc,.docx,.xls,.xlsx"></label>'
      + '</div>'
      + '<div class="tp-deck"></div>'
      + '<div class="tp-op">'
      + '<div class="tp-opleft"><div class="tp-ophead"><h2>On Air</h2><span class="tp-live">LIVE</span><span class="tp-oplbl" style="font-size:13px;color:var(--t3)"></span></div><div class="tp-onair"></div></div>'
      + '<div class="tp-opright"><div class="tp-ophead" style="justify-content:space-between"><h2>Slide List</h2><div class="tp-seg"><span class="lbl">VIEW</span><button data-mode="all" class="on">All</button><button data-mode="user">Per User</button></div></div>'
      + '<span class="tp-verseg-op" style="align-self:flex-start"></span>'
      + '<div class="tp-seg" style="align-self:flex-start"><span class="lbl">PERIODE</span><button data-period="all" class="on">All</button><button data-period="week14">14h</button><button data-period="month60">60h</button></div>'
      + '<label class="tp-filebtn" style="align-self:flex-start">+ Lampiran<input type="file" class="tp-fi" multiple accept=".pdf,.png,.jpg,.jpeg,.gif,.webp,.ppt,.pptx,.doc,.docx,.xls,.xlsx"></label>'
      + '<div class="tp-opfiles"></div><div class="tp-oplist"></div></div>'
      + '<div class="tp-opctrl"><button class="tp-opprev">▲ Prev</button><button class="tp-opnext">Next ▼</button><button class="tp-opviewer">Buka Viewer ↗</button><button class="tp-export">⬇ Export HTML</button><button class="tp-opdeck">↩ Slideshow biasa</button></div>'
      + '</div>'
      + '<div class="tp-nav"><button class="tp-prev">▲</button><span class="tp-counter">1/1</span><button class="tp-next">▼</button><button class="tp-present">▶ Present</button><button class="tp-opbtn">◫ Operator</button><button class="tp-export">⬇ Export HTML</button><button class="tp-fs">⛶</button><span class="tp-dots"></span></div>';
  }

  var keyHandler = null, styleEl = null;
  function exportHtml() {
    // Build a self-contained HTML file: all slides stacked vertically, CSS inline, offline-friendly.
    var vlabel = (verList().length > 1) ? (verSel === "all" ? "All Ver" : verName(verSel)) : (snap.version || "");
    var title = "Tracker V2 — " + vlabel + " · " + periodLabel(period) + (mode === "user" ? " · Per User" : " · All View");
    // Render every slide's inner HTML into static stacked sections.
    var slidesHtml = slides.map(function (sl, i) {
      var body;
      if (sl.att) body = '<div class="ex-head"><div class="ex-title"><b>Lampiran</b> · ' + esc(sl.att.label || sl.att.name) + '</div></div><div class="ex-body ex-attbody">' + slideAtt(sl.att) + '</div>';
      else if (sl.div) body = '<div class="ex-divider"><div class="tp-av" style="background:hsl(' + hue(sl.t) + ',55%,42%)">' + ini(sl.t) + '</div><div class="tp-eye">Per User</div><div class="tp-dvt">' + esc(sl.t) + '</div><div class="tp-dvm">' + esc(sl.sub || "") + '</div></div>';
      else body = '<div class="ex-head"><div class="ex-title"><b>' + esc(sl.t) + '</b> · ' + esc(sl.n) + '</div></div><div class="ex-body">' + sl.html + '</div>';
      return '<section class="ex-slide">' + body + '<div class="ex-foot">' + esc(title) + ' · ' + (i + 1) + '/' + slides.length + '</div></section>';
    }).join("\n");
    // Milestone cards: force-open in the static export so every task is visible (no interaction for PDF/scroll).
    slidesHtml = slidesHtml.replace(/<details class="tp-msc">/g, '<details class="tp-msc" open>');
    var baseCss = css().replace(/#tp-root/g, ".ex-root").replace(/body\.tp-\w+ ?/g, "");
    var exCss = baseCss
      + '\nhtml,body{margin:0!important;height:auto!important;min-height:100%!important;overflow:visible!important;background:var(--bg);color:var(--t1);font-family:-apple-system,Segoe UI,Roboto,sans-serif}'
      + '.ex-root{--bg:#0e1116;--card:#161b22;--panel:#1c2230;--bd:#2a3240;--t1:#e6edf3;--t2:#9aa7b4;--t3:#64727f;--cyan:#22b8cf;--pur:#9775fa;--grn:#35c53f;--org:#ff922b;--red:#ff6b6b;--info:#4dabf7;--accent:#2563eb;--prim:#4dabf7;--supp:#8a97a6;background:var(--bg);position:static!important;height:auto!important;overflow:visible!important}'
      + '.ex-root .tp-deck{position:static!important;height:auto!important;overflow:visible!important}'
      + '.ex-wrap{max-width:1280px;margin:0 auto;padding:24px}'
      + '.ex-slide{position:relative!important;background:var(--card);border:1px solid var(--bd);border-radius:14px;padding:28px 34px;margin-bottom:22px;min-height:620px;display:flex;flex-direction:column;opacity:1!important;transform:none!important;page-break-inside:avoid;break-inside:avoid}'
      + '.ex-head{padding-bottom:12px;border-bottom:1px solid var(--bd);margin-bottom:16px}'
      + '.ex-title{font-size:22px}.ex-title b{color:var(--cyan)}'
      + '.ex-body{flex:1;min-height:0;display:flex;flex-direction:column;overflow:visible!important}'
      + '.ex-attbody{display:flex}.ex-attbody .tp-att{min-height:560px}'
      + '.ex-divider{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:560px}'
      + '.ex-foot{margin-top:14px;font-size:11px;color:var(--t3);text-align:right}'
      + '@media print{@page{size:A4 landscape;margin:12mm}.ex-slide{page-break-after:always;break-after:page;margin:0;border:none;min-height:0}.ex-slide:last-child{page-break-after:auto}*{-webkit-print-color-adjust:exact;print-color-adjust:exact}}'
      + '\n.ex-root details.tp-msc{cursor:default}.ex-root .tp-caret{display:none}.ex-root .tp-tasklist{max-height:none;overflow:visible}';
    var html = '<!doctype html><html lang="id"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(title) + '</title><style>' + exCss + '</style></head>'
      + '<body><div class="ex-root"><div class="ex-wrap">' + slidesHtml + '</div></div></body></html>';
    var blob = new Blob([html], { type: "text/html;charset=utf-8" });
    var a = document.createElement("a");
    var fn = "tracker-v2-" + (snap.version || "export").replace(/[^\w.-]+/g, "_") + "-" + (mode === "user" ? "peruser" : "all") + "-" + period + ".html";
    a.href = URL.createObjectURL(blob); a.download = fn;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    // Simpan juga ke server sebagai HISTORY: file HTML → "export report/", summary → DB.
    try {
      var rows = snap.wps.filter(inVer).filter(inPeriod);
      var ov = computeData().overall;
      var cats = {};
      (ov.milestones || []).forEach(function (m) {
        cats[m.slug] = { n: m.total, pct: m.pct, done: m.done, prog: m.prog, hold: m.hold };
      });
      var doneTotal = (ov.milestones || []).reduce(function (s, m) { return s + m.done; }, 0);
      var summary = { n: ov.total, pct: ov.pct, done: doneTotal, est: ov.estN, spent: ov.spentN, cats: cats };
      var wpsLite = rows.map(function (wp) { return { id: wp.id, subject: wp.subject, statusId: wp.statusId }; });
      fetch("/api/dashboard/tracker-history", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ html: html, label: title, version: vlabel, period: period, mode: mode, summary: summary, wps: wpsLite })
      }).then(function (r) { return r.json(); }).then(function (d) {
        if (d && d.ok) {
          try { window.dispatchEvent(new CustomEvent("tracker-history-saved", { detail: d.entry })); } catch (e) {}
          try { var bc = new BroadcastChannel("tracker-history"); bc.postMessage({ saved: d.entry.id }); bc.close(); } catch (e) {}
        }
      }).catch(function () {});
    } catch (e) { /* history opsional — jangan ganggu download */ }
  }
  function wire() {
    root.querySelector(".tp-prev").onclick = function () { go(idx - 1); };
    root.querySelector(".tp-next").onclick = function () { go(idx + 1); };
    root.querySelector(".tp-present").onclick = togglePresent;
    root.querySelector(".tp-opbtn").onclick = enterOperator;
    root.querySelectorAll(".tp-export").forEach(function (b) { b.onclick = exportHtml; });
    root.querySelector(".tp-fs").onclick = function () { if (document.fullscreenElement) document.exitFullscreen(); else root.requestFullscreen().catch(function () {}); };
    root.querySelector(".tp-close").onclick = close;
    root.querySelector(".tp-opprev").onclick = function () { go(idx - 1); };
    root.querySelector(".tp-opnext").onclick = function () { go(idx + 1); };
    root.querySelector(".tp-opdeck").onclick = function () { document.body.classList.remove("tp-operator", "tp-viewer", "tp-presenting"); go(idx); };
    root.querySelector(".tp-opviewer").onclick = openViewerWindow;
    root.querySelectorAll("[data-mode]").forEach(function (b) { b.onclick = function () { setMode(b.getAttribute("data-mode")); }; });
    root.querySelectorAll("[data-period]").forEach(function (b) { b.onclick = function () { setPeriod(b.getAttribute("data-period")); }; });
    root.querySelectorAll(".tp-fi").forEach(function (fi) { fi.onchange = function (e) { addFiles(e.target.files); e.target.value = ""; }; });
    keyHandler = function (e) {
      if (!root) return;
      if (e.key === "p" || e.key === "P") { if (document.body.classList.contains("tp-presenting")) { document.body.classList.toggle("tp-paused"); restartBar(); } return; }
      if (e.key === "ArrowDown" || e.key === "ArrowRight" || e.key === " " || e.key === "PageDown") { e.preventDefault(); go(idx + 1); }
      if (e.key === "ArrowUp" || e.key === "ArrowLeft" || e.key === "PageUp") { e.preventDefault(); go(idx - 1); }
      if (e.key === "Escape") { if (document.body.classList.contains("tp-presenting")) { document.body.classList.remove("tp-presenting", "tp-paused"); clearTimeout(timer); } else if (!(root && root.classList.contains("tp-noclose"))) close(); }
    };
    document.addEventListener("keydown", keyHandler);
  }

  // Viewer as a separate window sharing a generated standalone doc.
  function openViewerWindow() {
    // Serialize current snapshot-independent view: viewer rebuilds from broadcast.
    // Simplest robust path: open a blank window that loads the SAME page is not possible here (dashboard SPA),
    // so we inline a minimal self-contained viewer that listens on the channel.
    var w = window.open("", "tracker-viewer-" + Date.now(), "width=1280,height=720");
    if (!w) { alert("Popup diblokir. Izinkan popup untuk membuka Viewer."); return; }
    var doc = '<!doctype html><html><head><meta charset="utf-8"><title>Tracker V2 · Viewer</title><style>' + css().replace(/#tp-root/g, "body").replace(/position:fixed;inset:0;z-index:99999;/, "") + 'html,body{margin:0;height:100%}</style></head><body class="tp-viewer">'
      + '<div class="tp-vbadge">● VIEWER · mengikuti operator</div><div class="tp-deck"></div>'
      + '<scr' + 'ipt>' + viewerScript() + '</scr' + 'ipt></body></html>';
    w.document.write(doc); w.document.close();
    setTimeout(broadcast, 500); setTimeout(broadcast, 1200);
  }
  // Self-contained viewer: receives full slide HTML via broadcast (operator sends rendered slides).
  function viewerScript() {
    return '(' + function () {
      var CH = "tracker-v2-presentation-view";
      var deck = document.querySelector(".tp-deck"), idx = 0;
      function apply() { var s = deck.querySelectorAll(".tp-slide"); for (var i = 0; i < s.length; i++) s[i].classList.toggle("active", i === idx); }
      var bc = null; try { bc = new BroadcastChannel(CH); } catch (e) {}
      function onMsg(d) { if (!d) return; if (d.html != null) { deck.innerHTML = d.html; } idx = d.idx || 0; apply(); }
      if (bc) bc.onmessage = function (e) { onMsg(e.data); };
      try { var last = JSON.parse(localStorage.getItem(CH) || "null"); if (last) onMsg(last); } catch (_) {}
    }.toString() + ')()';
  }

  function close() {
    try { document.removeEventListener("keydown", keyHandler); } catch (e) {}
    document.body.classList.remove("tp-presenting", "tp-paused", "tp-operator", "tp-viewer");
    clearTimeout(timer);
    if (root && root.parentNode) root.parentNode.removeChild(root);
    if (styleEl && styleEl.parentNode) styleEl.parentNode.removeChild(styleEl);
    root = null; ATT = []; slides = []; idx = 0;
    if (bc) { try { bc.close(); } catch (e) {} bc = null; }
  }

  function isOpen() { return !!root; }
  function open(snapshot) {
    if (root) close();
    snap = snapshot; ATT = []; mode = "all"; idx = 0;
    period = snapshot.initialPeriod || "all";
    verSel = snapshot.initialVer || "all";
    // Fill category vocab from roadmap engine when not provided (page/new-tab mode).
    if (!snap.catName || !snap.catOrder) {
      var vocab = (window.RM_CATEGORY_DEFAULTS) || [{ slug: "ops", name: "Ops, QA & BAU", tier: "supporting" }];
      var cn = {}, ct = {}, co = {};
      vocab.forEach(function (c, i) { cn[c.slug] = c.name; ct[c.slug] = c.tier; co[c.slug] = i; });
      snap.catName = snap.catName || cn; snap.catTier = snap.catTier || ct; snap.catOrder = snap.catOrder || co;
    }
    styleEl = document.createElement("style"); styleEl.textContent = css(); document.head.appendChild(styleEl);
    root = document.createElement("div"); root.id = "tp-root"; root.innerHTML = shellHtml();
    if (snapshot.noClose) root.classList.add("tp-noclose");
    document.body.appendChild(root);
    try { bc = new BroadcastChannel(CH); } catch (e) { bc = null; }
    wire();
    // operator->viewer uses a second channel carrying rendered slide HTML
    var viewBC = null; try { viewBC = new BroadcastChannel("tracker-v2-presentation-view"); } catch (e) {}
    var origBroadcast = broadcast;
    broadcast = function () {
      origBroadcast();
      // also push rendered slides to the dedicated viewer channel (full HTML, self-contained)
      var payload = { idx: idx, html: root.querySelector(".tp-deck").innerHTML, ts: Date.now() };
      if (viewBC) try { viewBC.postMessage(payload); } catch (e) {}
      try { localStorage.setItem("tracker-v2-presentation-view", JSON.stringify(payload)); } catch (e) {}
    };
    syncModeBtns(); syncPeriodBtns();
    renderVerSeg();
    build();
  }

  return { open: open, close: close, isOpen: isOpen };
})();
