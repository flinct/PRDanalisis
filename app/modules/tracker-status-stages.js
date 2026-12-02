// tracker-status-stages.js — satu sumber "tahap" (stage) untuk status OpenProject.
// Dipakai Tracker V2 (dashboard) DAN Presentation Mode supaya grouping status tidak pernah beda.
// Stage = level di atas status: stage umum membawa 9 status pipeline (In spec → Test failed),
// status di luar PROJECT statuses (interview HR, bug triage OP, dan status project lain) jatuh ke stage
// "Lainnya" — tetap dihitung di tiap milestone, tidak dibuang (dulu bisa hilang jadi "In progress").
// STATUS_WEIGHT tidak berubah: angka lama tetap identik supaya % milestone tidak bergeser.
window.TrackerStatusStages = (function () {
  "use strict";

  // ── stage definition + urutan tampil ──
  // mode: "single" = stage ini satu status (New/Closed/On hold/Rejected)
  //       "pipeline" = roll-up dari 9 status pipeline (bisa di-expand)
  //       "other" = stage kumpulan status lain di luar pipeline (bisa di-expand)
  var STAGES = [
    { slug: "new",       name: "New",         short: "New",        color: "t3",    mode: "single"   },
    { slug: "inprogress", name: "In Progress", short: "In Progress", color: "info",  mode: "pipeline" },
    { slug: "other",     name: "Lainnya",     short: "Lainnya",    color: "pur",   mode: "other"    },
    { slug: "closed",    name: "Closed",      short: "Closed",     color: "grn",   mode: "single"   },
    { slug: "hold",      name: "On hold",     short: "On hold",    color: "org",   mode: "single"   },
    { slug: "rejected",  name: "Rejected",    short: "Rejected",   color: "red",   mode: "single"   }
  ];

  // 9 status pipeline, urutan linear PRD → prod.
  var PIPELINE = [
    "In specification", "Specified", "Confirmed", "In progress", "Developed",
    "Waiting Merge Request", "In testing", "Tested", "Test failed"
  ];

  // stage single: nama status (lowercase) → slug. "On hold" di OP bisa muncul "On Hold".
  // stalled = parked/cancelled → excluded from progress math entirely
  var SINGLE = { "new": "new", "closed": "closed", "on hold": "hold", "rejected": "rejected" };
  var PIPELINE_SET = {};
  PIPELINE.forEach(function (s) { PIPELINE_SET[s] = true; });

  // OP project 7 status id → nama (sinkron dengan mapOpStatusId di testcase-browser.html).
  // 15 + 17-27 diverifikasi langsung dari /api/v3/statuses instance OP (2026-12-01): status project lain
  // (Amazing, Interview HR/User/Offering/Onboarding, bug triage) — bukan bagian 9 pipeline, masuk stage "other".
  var ID2NAME = {
    1: "New", 2: "In specification", 3: "Specified", 4: "Confirmed", 5: "To be scheduled", 6: "Scheduled",
    7: "In progress", 8: "Developed", 9: "In testing", 10: "Tested", 11: "Test failed", 12: "Closed",
    13: "On hold", 14: "Rejected", 15: "Amazing", 16: "Waiting Merge Request",
    17: "Interview HR", 18: "Interview User", 19: "Offering", 20: "Onboarding",
    21: "Reported", 22: "Investigating", 23: "Pending Info", 24: "Escalated",
    25: "Reproducing", 26: "Blocking", 27: "Resolved"
  };

  function stageOf(name) {
    var n = String(name || "").trim();
    var low = n.toLowerCase();
    if (SINGLE[low]) return SINGLE[low];
    if (PIPELINE_SET[n]) return "inprogress";
    return "other";
  }
  function byId(id) { return ID2NAME[id] || "In progress"; }
  function stageById(id) { return stageOf(byId(id)); }

  function meta(slug) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].slug === slug) return STAGES[i];
    return STAGES[STAGES.length - 1];
  }
  function stageIndex(slug) {
    for (var i = 0; i < STAGES.length; i++) if (STAGES[i].slug === slug) return i;
    return 0;
  }

  // terima map {statusName: count} → { total, stages:[{slug,name,mode,color,total,pct,subs:[{name,n,pct}]}] }
  // Stage kosong tetap dikembalikan (pct 0) supaya layout/urutan stabil antar milestone.
  function group(statusCounts) {
    var sc = statusCounts || {};
    var stageTotals = {}, otherSubs = {}, pipelineSubs = {};
    var total = 0;
    Object.keys(sc).forEach(function (name) {
      var n = sc[name] || 0;
      if (!n) return;
      total += n;
      var s = stageOf(name);
      stageTotals[s] = (stageTotals[s] || 0) + n;
      if (s === "other") otherSubs[name] = (otherSubs[name] || 0) + n;
      else if (s === "inprogress") pipelineSubs[name] = (pipelineSubs[name] || 0) + n;
    });
    var maxStage = 1;
    STAGES.forEach(function (st) { if ((stageTotals[st.slug] || 0) > maxStage) maxStage = stageTotals[st.slug]; });
    var stages = STAGES.map(function (st) {
      var n = stageTotals[st.slug] || 0;
      var subs = [];
      if (st.mode === "pipeline") subs = PIPELINE.map(function (k) { return { name: k, n: pipelineSubs[k] || 0 }; }).filter(function (x) { return x.n > 0; });
      if (st.mode === "other") subs = Object.keys(otherSubs).map(function (k) { return { name: k, n: otherSubs[k] }; }).sort(function (a, b) { return b.n - a.n; });
      var subMax = 1;
      subs.forEach(function (x) { if (x.n > subMax) subMax = x.n; });
      subs.forEach(function (x) { x.pct = Math.round((x.n / subMax) * 100); });
      return {
        slug: st.slug, name: st.name, short: st.short, mode: st.mode, color: st.color,
        total: n, pct: total ? Math.round((n / total) * 100) : 0,
        width: Math.round((n / maxStage) * 100),
        subs: subs, hasSubs: subs.length > 1 || (subs.length === 1 && subs[0].name !== st.name)
      };
    });
    return { total: total, stages: stages };
  }

  // stage yang dianggap "aktif dikerjakan" (bukan New, bukan selesai, bukan parked)
  function isActive(slug) { return slug === "inprogress" || slug === "other"; }
  function isDone(slug) { return slug === "closed"; }
  function isParked(slug) { return slug === "hold" || slug === "rejected"; }

  return {
    STAGES: STAGES, PIPELINE: PIPELINE,
    byId: byId, stageOf: stageOf, stageById: stageById,
    meta: meta, index: stageIndex, group: group,
    isActive: isActive, isDone: isDone, isParked: isParked
  };
})();
