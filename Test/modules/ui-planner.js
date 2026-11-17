/* ui-planner.js — Capacity + Calendar + People/Absen Planner for QA Browser Roadmap.
 * Self-contained module: reads OP work packages from IDB (op_cache_v1) + local edit overlay
 * (roadmap_op_edits_v1), fetches OP users for the people roster, runs a greedy day-based
 * scheduler that is absen-aware (each person = one lane), and renders Capacity + People +
 * Calendar. Apply writes start/due back into roadmap_op_edits_v1 (same overlay RoadmapPage
 * pushes to OP). Exposes window.PlannerModule.PlannerPage.
 *
 * Day model (prototype parity): DEV_DAYS {L:10,M:20,H:40}, QA_DAYS {L:5,M:10,H:15},
 * effort/impact/testing come from the local edit overlay (OP has no native field) — missing → 'M'/'L'.
 * People role (dev/qa) + absen are LOCAL-only (roadmap_people_v1); OP has no such field.
 */
(function () {
  "use strict";
  const React = window.React;
  const h = React.createElement;

  // Sembunyikan spinner up/down native pada semua <input type="number"> (user 2026-10-15).
  // Pseudo-element spinner tidak bisa di-disable via inline style — harus CSS global.
  try {
    const hideSpinCss = "input[type=number]::-webkit-inner-spin-button,input[type=number]::-webkit-outer-spin-button{-webkit-appearance:none;margin:0}input[type=number]{-moz-appearance:textfield;appearance:textfield}";
    if (!document.getElementById("planner-hide-number-spin")) {
      const st = document.createElement("style");
      st.id = "planner-hide-number-spin";
      st.textContent = hideSpinCss;
      document.head.appendChild(st);
    }
  } catch (_) {}

  // ── constants ──────────────────────────────────────────────────────────
  // Hour model (unit internal = jam-orang, selaras OP estimatedTime). Hari = jam / workHoursPerDay.
  // L/M/H sekarang hanya PRESET-saran jam yang bisa di-override, bukan durasi mati.
  const WORK_HOURS_DEFAULT = 8; // jam kerja/hari standar (configurable di UI; OP workday = 8h)
  const PRESET_DEV_H = { L: 16, M: 40, H: 80 }; // ≈ hari lama {L:2,M:5,H:10} × 8
  const PRESET_QA_H = { L: 8, M: 24, H: 40 };    // QA dinilai independen dari dev
  // DEV_DAYS/QA_DAYS dipertahankan untuk back-compat preset→hari (dipakai saat overlay masih pakai level lama).
  const CAL = { DEV_DAYS: { L: 10, M: 20, H: 40 }, QA_DAYS: { L: 5, M: 10, H: 15 }, DEFAULT_CAP: 0.8,
    WORK_HOURS_DEFAULT, PRESET_DEV_H, PRESET_QA_H };
  const DAY_MS = 86400000;
  const PRIO_COL = { P0: "#EF4444", P1: "#F59E0B", P2: "#A78BFA", P3: "#475569", Backlog: "#64748B" };
  const PRIO_TINT = { P0: "#3B1618", P1: "#3A2A10", P2: "#2C2246", P3: "#222B36", Backlog: "#1E293B" };
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  // anchor = first Monday the planner starts scheduling from. Today or next workday.
  function computeAnchor() {
    let d = new Date(); d.setUTCHours(0, 0, 0, 0);
    while (d.getUTCDay() === 0 || d.getUTCDay() === 6) d = new Date(d.getTime() + DAY_MS);
    return d.toISOString().slice(0, 10);
  }

  // ── date helpers ───────────────────────────────────────────────────────
  const iso = (d) => d.toISOString().slice(0, 10);
  const parseISO = (s) => new Date(s + "T00:00:00Z");
  const isWorkday = (d) => { const w = d.getUTCDay(); return w >= 1 && w <= 5; };
  const addDays = (d, n) => new Date(d.getTime() + n * DAY_MS);
  const daysInMonth = (y, m) => new Date(y, m + 1, 0).getUTCDate();
  const maxISO = (arr) => arr.slice().sort().pop();
  const startOfWeek = (d) => { d = new Date(d); const w = (d.getUTCDay() + 6) % 7; d.setUTCDate(d.getUTCDate() - w); return iso(d); };
  function nthWorkday(startISO, n) { let d = parseISO(startISO), c = 0; while (c < n) { if (isWorkday(d)) c++; if (c < n) d = addDays(d, 1); } return iso(d); }
  function workdaysBetween(fromISO, toISO) { const out = []; let d = parseISO(fromISO); const end = parseISO(toISO); while (d <= end) { if (isWorkday(d)) out.push(iso(d)); d = addDays(d, 1); } return out; }
  // person-aware (skip weekend + that person's off-days)
  const isOff = (p, di) => (p.off || []).indexOf(di) >= 0;
  function nthWorkdayFor(p, startISO, n) { let d = parseISO(startISO), c = 0; while (c < n) { const di = iso(d); if (isWorkday(d) && !isOff(p, di)) c++; if (c < n) d = addDays(d, 1); } return iso(d); }
  function nextWorkdayFor(p, dateISO) { let d = addDays(parseISO(dateISO), 1); while (!isWorkday(d) || isOff(p, iso(d))) d = addDays(d, 1); return iso(d); }
  function workdaysForPerson(p, fromISO, toISO) { const out = []; let d = parseISO(fromISO); const end = parseISO(toISO); while (d <= end) { const di = iso(d); if (isWorkday(d) && !isOff(p, di)) out.push(di); d = addDays(d, 1); } return out; }
  // phaseDays: back-compat preset level → working-days (dipakai hanya untuk konversi level lama).
  // empty/invalid level → 0 (unestimated, not forced to a default).
  const phaseDays = (level, kind, risk) => {
    const map = kind === "dev" ? CAL.DEV_DAYS : CAL.QA_DAYS;
    const base = map[level];
    if (!base) return 0; // unestimated
    return Math.max(1, Math.round(base * (risk || 1)));
  };

  // Parse OpenProject ISO-8601 duration (PT6H, P1DT8H, P2D) → working-days (OP workday = 8h).
  function parseOpDuration(s) {
    if (!s || typeof s !== "string") return 0;
    const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(s.trim());
    if (!m) return 0;
    const w = +m[1] || 0, d = +m[2] || 0, h = +m[3] || 0, mi = +m[4] || 0;
    const hours = w * 40 + d * 8 + h + mi / 60;
    return hours / 8; // working-days
  }
  // Parse OP duration → JAM (OP workday = 8h). Preferred over parseOpDuration for the hour model.
  function parseOpHours(s) {
    if (!s || typeof s !== "string") return 0;
    const m = /^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/.exec(s.trim());
    if (!m) return 0;
    const w = +m[1] || 0, d = +m[2] || 0, h = +m[3] || 0, mi = +m[4] || 0;
    return w * 40 + d * 8 + h + mi / 60; // jam (OP workday 8h, workweek 40h)
  }

  // ── Hour model (unit internal = jam-orang) ───────────────────────────────
  // null = belum diestimasi (JANGAN default ke angka). 0 = eksplisit tak butuh waktu (QA boleh 0).
  // Dev-hours precedence: overlay devEffortHours (manual, menang) → OP estimatedTime (jam)
  //   → roadmap AI estimate (rmEstDevHours) → back-compat preset effort L/M/H → null (unestimated).
  function devHoursOf(t) {
    if (t.devEffortHours != null) return t.devEffortHours;        // manual eksplisit (termasuk 0)
    if (t.opEstHours > 0) return t.opEstHours;                     // OP estimatedTime
    if (t.rmEstDevHours != null) return t.rmEstDevHours;           // roadmap AI estimate
    if (t.effort && PRESET_DEV_H[t.effort]) return PRESET_DEV_H[t.effort]; // preset level lama
    return null;                                                  // belum diestimasi
  }
  // QA-hours: overlay qaTestingHours (menang) → roadmap AI estimate → preset testing level → null.
  // OP tak punya field QA.
  function qaHoursOf(t) {
    if (t.qaTestingHours != null) return t.qaTestingHours;        // manual eksplisit (termasuk 0)
    if (t.rmEstQaHours != null) return t.rmEstQaHours;            // roadmap AI estimate
    if (t.testing && PRESET_QA_H[t.testing]) return PRESET_QA_H[t.testing];
    return null;                                                  // belum diestimasi
  }
  function totalHoursOf(t) { const d = devHoursOf(t), q = qaHoursOf(t); if (d == null && q == null) return null; return (d || 0) + (q || 0); }
  // estimate status: estimated (dev & qa keduanya terisi, 0 dihitung terisi) | partial | not_estimated.
  function estimateStatus(t) {
    const d = devHoursOf(t), q = qaHoursOf(t);
    if (d != null && q != null) return "estimated";
    if (d != null || q != null) return "partial";
    return "not_estimated";
  }
  const hoursToDays = (hrs, wh) => Math.ceil((hrs || 0) / (wh > 0 ? wh : WORK_HOURS_DEFAULT));

  // Day wrappers (dipakai scheduler & header lama). Hari = ceil(jam / workHoursPerDay).
  // Dipanggil dengan wh opsional; default WORK_HOURS_DEFAULT agar back-compat caller lama tak pecah.
  function devDaysOf(t, wh) { const hr = devHoursOf(t); return hr && hr > 0 ? hoursToDays(hr, wh) : 0; }
  function qaDaysOf(t, wh) { const hr = qaHoursOf(t); return hr && hr > 0 ? hoursToDays(hr, wh) : 0; }

  // ordering score: status bucket > prio > metric (impact H / effort L / testing L first). Mirror ui-roadmap opSortRows.
  const ORD_STATUS = { now: 0, next: 1, backlog: 2, done: 3 };
  const ORD_PR = { P0: 0, P1: 1, P2: 2, P3: 3 };
  const ORD_LV = { H: 3, M: 2, L: 1, "": 0 };
  function metricScore(t) { const i = ORD_LV[t.impact] || 0, e = ORD_LV[t.effort] || 2, tt = ORD_LV[t.testing] || 2; return i * 100 + (4 - e) * 10 + (4 - tt) * 1; }
  function bucketRankOf(t) { return ORD_STATUS[t.bucket] != null ? ORD_STATUS[t.bucket] : 2; }
  // compare two tasks: status↑, prio↑, metric↓ (quick-win high first)
  function orderCmp(a, b) {
    return bucketRankOf(a) - bucketRankOf(b)
      || (ORD_PR[a.priority] ?? 3) - (ORD_PR[b.priority] ?? 3)
      || metricScore(b) - metricScore(a);
  }

  // ── OP → task mapping (mirror ui-roadmap opPrioToRm/opStatusBucket) ──────
  const opPrioToRm = (name) => ({ urgent: "P0", high: "P1", medium: "P2", normal: "P2", low: "P3" })[String(name || "").trim().toLowerCase()] || "P2";
  const OP_STATUS_BUCKET = {
    "in progress": "now", "in testing": "now", "developed": "now", "waiting merge request": "now",
    "tested": "now", "test failed": "now",
    "new": "next", "specified": "next", "in specification": "next", "confirmed": "next",
    "on hold": "backlog", "closed": "done", "rejected": "done",
  };
  const opStatusBucket = (name) => OP_STATUS_BUCKET[String(name || "").trim().toLowerCase()] || "backlog";

  // Build a scheduler task from an OP WP + its local edit overlay.
  // OP has NO native effort/impact/testing field → come from the local edit overlay only.
  // Dev estimate precedence: OP estimatedTime → overlay effort L/M/H → unestimated.
  function wpToTask(wp, edit, rmEst) {
    const e = edit || {};
    const prio = e.prio != null ? e.prio : opPrioToRm(wp.priorityName);
    const bucket = e.status != null ? e.status : opStatusBucket(wp.statusName);
    const opEstDays = parseOpDuration(wp.estimatedTime);
    const opEstHours = parseOpHours(wp.estimatedTime);
    const effort = e.effort || "";   // back-compat preset level (dibaca hanya jika jam null)
    const testing = e.testing || ""; // back-compat preset level
    // roadmap AI estimate (override manual menang atas base), null bila tak ada.
    const rm = rmEst || {};
    const rmov = rm.override || {};
    const numOrNull = (v) => (v === 0 || v > 0) ? v : null;
    const rmEstDevHours = numOrNull(rmov.devHours != null ? rmov.devHours : rm.devHours);
    const rmEstQaHours = numOrNull(rmov.qaHours != null ? rmov.qaHours : rm.qaHours);
    const t = {
      id: "op-" + wp.id, opId: wp.id,
      title: wp.subject || wp.typeName || ("WP " + wp.id),
      fullTitle: wp.subject || wp.typeName || ("WP " + wp.id),
      typeName: wp.typeName || "",
      effort: effort, impact: e.impact || "", testing: testing,
      // hour model: null = belum diestimasi, 0 = eksplisit. OP tak punya field ini → overlay only.
      devEffortHours: (e.devEffortHours === 0 || e.devEffortHours > 0) ? e.devEffortHours : null,
      qaTestingHours: (e.qaTestingHours === 0 || e.qaTestingHours > 0) ? e.qaTestingHours : null,
      rmEstDevHours: rmEstDevHours, rmEstQaHours: rmEstQaHours, // roadmap AI estimate (sumber bila overlay & OP kosong)
      opEstDays: opEstDays, opEstHours: opEstHours,
      priority: prio,
      current: bucket === "now",
      schedule: bucket === "next" ? { } : null,
      status: (bucket === "done") ? "done" : "active",
      bucket: bucket,
      dependency: [], risk: 1, rank: 0,
      opStatus: wp.statusName || "",
      versionId: wp.versionId != null ? String(wp.versionId) : null,
      assigneeId: wp.assigneeId || null, assigneeName: wp.assigneeName || "",
    };
    t.devDays = devDaysOf(t);
    t.qaDays = qaDaysOf(t);
    t.devHours = devHoursOf(t);
    t.qaHours = qaHoursOf(t);
    t.estStatus = estimateStatus(t);
    t.unestimated = t.estStatus === "not_estimated"; // dev & qa dua-duanya belum diisi
    return t;
  }

  // ── greedy day scheduler, absen-aware, one lane per person ──────────────
  // workHoursPerDay: konversi jam→hari (default 8). Mengembalikan result + deferred + deferredReasons.
  function computeSchedule(tasks, people, cap, anchor, workHoursPerDay) {
    cap = cap > 0 ? cap : CAL.DEFAULT_CAP;
    const wh = workHoursPerDay > 0 ? workHoursPerDay : WORK_HOURS_DEFAULT;
    let devPeople = people.filter((p) => p.role === "dev");
    let qaPeople = people.filter((p) => p.role === "qa");
    const noDevPeople = !devPeople.length, noQaPeople = !qaPeople.length;
    if (noDevPeople) devPeople = [{ id: "dev-anon", name: "Dev", role: "dev", off: [] }];
    if (noQaPeople) qaPeople = [{ id: "qa-anon", name: "QA", role: "qa", off: [] }];
    const byId = {}; tasks.forEach((t) => { byId[t.id] = t; });
    const nonDone = tasks.filter((t) => t.status !== "done");
    const deferredReasons = {}; // id → "no_estimate" | "no_assignee" | "waiting_dependency"
    // schedule active non-done WITH an estimate; unestimated can't be placed on a date.
    const active = nonDone.filter((t) => {
      const ok = devDaysOf(t, wh) > 0 || qaDaysOf(t, wh) > 0;
      if (!ok) deferredReasons[t.id] = "no_estimate";
      return ok;
    });
    const depsOf = (t) => Array.isArray(t.dependency) ? t.dependency : t.dependency ? [t.dependency] : [];
    const remaining = new Set(active.map((t) => t.id));
    const done = {}, result = {};
    const devFree = devPeople.map(() => anchor);
    const qaFree = qaPeople.map(() => anchor);
    const depOk = (t) => { const ds = depsOf(t); for (let i = 0; i < ds.length; i++) { if (remaining.has(ds[i])) return false; } return true; };
    const earliest = (arr) => { let bi = 0; for (let i = 1; i < arr.length; i++) if (arr[i] < arr[bi]) bi = i; return bi; };
    let guard = 0;
    while (remaining.size && guard++ < 5000) {
      const ready = active.filter((t) => remaining.has(t.id) && depOk(t));
      if (!ready.length) break;
      ready.sort((a, b) => orderCmp(a, b) || (a.rank || 0) - (b.rank || 0));
      const t = ready[0];
      const depEnds = depsOf(t).map((d) => done[d] || anchor);
      const dl = earliest(devFree), devP = devPeople[dl];
      const devN = devDaysOf(t, wh);
      let devStart = maxISO([devFree[dl]].concat(depEnds, [anchor]));
      while (!isWorkday(parseISO(devStart)) || isOff(devP, devStart)) devStart = nextWorkdayFor(devP, devStart);
      const devEnd = devN > 0 ? nthWorkdayFor(devP, devStart, devN) : devStart;
      devFree[dl] = nextWorkdayFor(devP, devEnd);
      const ql = earliest(qaFree), qaP = qaPeople[ql];
      const qaN = qaDaysOf(t, wh);
      let qaStart = maxISO([qaFree[ql], nextWorkdayFor(qaP, devEnd)]);
      while (!isWorkday(parseISO(qaStart)) || isOff(qaP, qaStart)) qaStart = nextWorkdayFor(qaP, qaStart);
      const qaEnd = qaN > 0 ? nthWorkdayFor(qaP, qaStart, qaN) : qaStart;
      qaFree[ql] = nextWorkdayFor(qaP, qaEnd);
      done[t.id] = qaEnd;
      result[t.id] = { devStart, devEnd, qaStart, qaEnd, start: devStart, end: qaEnd,
        devHours: t.devHours, qaHours: t.qaHours, devDays: devN, qaDays: qaN,
        devPersonId: devP.id, devPersonName: devP.name, qaPersonId: qaP.id, qaPersonName: qaP.name };
      remaining.delete(t.id);
    }
    // sisa remaining = dependency buntu/circular (sudah estimasi tapi dep tak pernah selesai).
    remaining.forEach((id) => { if (!deferredReasons[id]) deferredReasons[id] = "waiting_dependency"; });
    const deferred = Object.keys(deferredReasons);
    return { result, deferred, deferredReasons, noDevPeople, noQaPeople };
  }

  // ── Target endpoint + compression rate ───────────────────────────────────
  // Endpoint = latest qaEnd across scheduled result (fallback anchor if empty).
  // compressionRate = (neededWorkdays - windowWorkdays) / windowWorkdays * 100.
  //   +% OVER  → endpoint PAST target; schedule must compress this much to fit (fits=false).
  //   -% UNDER → endpoint BEFORE target; this much buffer remains (fits=true).
  //    0       → endpoint lands exactly on target.
  // sched = output of computeSchedule; targetISO = user-set deadline (YYYY-MM-DD) or null.
  function endpointOf(sched) {
    if (!sched || !sched.result) return null;
    let end = null;
    for (const id in sched.result) {
      const e = sched.result[id].qaEnd || sched.result[id].end;
      if (e && (end == null || e > end)) end = e;
    }
    return end;
  }
  function compressionOf(sched, anchorISO, targetISO, workHoursPerDay) {
    const endpoint = endpointOf(sched);
    if (!endpoint || !targetISO || !anchorISO) {
      return { endpoint, windowWorkdays: null, neededWorkdays: null, compressionRate: null, sign: null, fits: null };
    }
    const windowWorkdays = workdaysBetween(anchorISO, targetISO).length; // workdaysBetween returns the array of workdays
    const neededWorkdays = workdaysBetween(anchorISO, endpoint).length;
    const compressionRate = windowWorkdays > 0
      ? Math.round(((neededWorkdays - windowWorkdays) / windowWorkdays) * 1000) / 10
      : 0;
    const sign = compressionRate > 0 ? "OVER" : (compressionRate < 0 ? "UNDER" : "EXACT");
    const fits = endpoint <= targetISO;
    return { endpoint, windowWorkdays, neededWorkdays, compressionRate, sign, fits };
  }

  // effective capacity (person-days after absen) over window × cap
  function effectiveCapacity(people, role, fromISO, toISO, capMult) {
    let total = 0;
    people.filter((p) => p.role === role).forEach((p) => { total += workdaysForPerson(p, fromISO, toISO).length; });
    return Math.round(total * (capMult || CAL.DEFAULT_CAP));
  }
  // effective capacity in JAM = hari-kerja efektif × workHoursPerDay × multiplier. 0 jika tak ada orang.
  function effectiveCapacityHours(people, role, fromISO, toISO, capMult, workHoursPerDay) {
    const wh = workHoursPerDay > 0 ? workHoursPerDay : WORK_HOURS_DEFAULT;
    let days = 0;
    people.filter((p) => p.role === role).forEach((p) => { days += workdaysForPerson(p, fromISO, toISO).length; });
    return Math.round(days * wh * (capMult || CAL.DEFAULT_CAP));
  }

  // day map: date → [{task phase person ...}] (person-aware, skips assignee off-days)
  function buildDayMap(tasksById, people, result, rangeStart, rangeEnd) {
    const map = {}; const pById = {}; people.forEach((p) => { pById[p.id] = p; });
    for (const id in result) {
      const r = result[id], t = tasksById[id]; if (!t) continue;
      const devP = pById[r.devPersonId], qaP = pById[r.qaPersonId];
      const devDays = devP ? workdaysForPerson(devP, r.devStart, r.devEnd) : workdaysBetween(r.devStart, r.devEnd);
      const qaDays = qaP ? workdaysForPerson(qaP, r.qaStart, r.qaEnd) : workdaysBetween(r.qaStart, r.qaEnd);
      devDays.forEach((d, i) => { if (d >= rangeStart && d <= rangeEnd) { (map[d] = map[d] || []).push({ id, title: t.title, phase: "Dev", prio: t.priority, d: i + 1, total: devDays.length, person: r.devPersonName }); } });
      qaDays.forEach((d, i) => { if (d >= rangeStart && d <= rangeEnd) { (map[d] = map[d] || []).push({ id, title: t.title, phase: "QA", prio: t.priority, d: i + 1, total: qaDays.length, person: r.qaPersonName }); } });
    }
    return map;
  }

  // ── Compression per-version (dev + qa split) untuk Tracker + Roadmap (satu sumber, OQ-3) ──
  // Jalankan computeSchedule dari anchor, lalu compressionOf vs target manual.
  //   full  = endpoint qaEnd (dev→qa sekuensial) vs target → compression end-to-end.
  //   dev   = endpoint max(devEnd) saja vs target → compression fase dev.
  //   qa    = tambahan qa setelah dev (qaEnd − devEnd) tercermin di full; qaOnly endpoint = max(qaEnd).
  // Mengembalikan angka IDENTIK baik dipanggil dari roadmap maupun tracker (input sama).
  function computeVersionCompression(wps, edits, rmEst, people, cap, anchorISO, targetISO, workHoursPerDay) {
    const wh = workHoursPerDay > 0 ? workHoursPerDay : WORK_HOURS_DEFAULT;
    const anchor = anchorISO || computeAnchor();
    const ed = edits || {}, est = rmEst || {};
    const tasks = (wps || []).map((wp) => wpToTask(wp, ed[wp.id], est[wp.id]));
    const sched = computeSchedule(tasks, people || [], cap, anchor, wh);
    // endpoint full (qaEnd) + endpoint dev-only (devEnd)
    let devEndpoint = null, qaEndpoint = null, devH = 0, qaH = 0, unest = 0;
    for (const id in sched.result) {
      const r = sched.result[id];
      if (r.devEnd && (devEndpoint == null || r.devEnd > devEndpoint)) devEndpoint = r.devEnd;
      if (r.qaEnd && (qaEndpoint == null || r.qaEnd > qaEndpoint)) qaEndpoint = r.qaEnd;
    }
    tasks.forEach((t) => {
      if (t.status === "done") return;
      const d = devHoursOf(t), q = qaHoursOf(t);
      if ((d && d > 0) || (q && q > 0)) { devH += d > 0 ? d : 0; qaH += q > 0 ? q : 0; } else unest++;
    });
    const full = compressionOf(sched, anchor, targetISO, wh);               // endpoint = qaEnd
    const devSched = { result: {} }; for (const id in sched.result) devSched.result[id] = { qaEnd: sched.result[id].devEnd };
    const dev = compressionOf(devSched, anchor, targetISO, wh);             // endpoint = devEnd
    return {
      anchor, target: targetISO || null, wh,
      devHours: devH, qaHours: qaH, unest,
      devEndpoint, qaEndpoint,
      compression: full,     // {endpoint, windowWorkdays, neededWorkdays, compressionRate, sign, fits}
      compressionDev: dev,   // compression fase dev saja
      deferredCount: (sched.deferred || []).length,
    };
  }

  // expose engine for the Roadmap header summary (shared, no duplication)
  window.PlannerEngine = { CAL, WORK_HOURS_DEFAULT, PRESET_DEV_H, PRESET_QA_H,
    computeAnchor, iso, parseISO, isWorkday, addDays, daysInMonth, startOfWeek,
    workdaysBetween, workdaysForPerson, phaseDays, parseOpDuration, parseOpHours,
    devHoursOf, qaHoursOf, totalHoursOf, estimateStatus, hoursToDays,
    devDaysOf, qaDaysOf, orderCmp, metricScore, wpToTask, computeSchedule,
    endpointOf, compressionOf, computeVersionCompression,
    effectiveCapacity, effectiveCapacityHours, buildDayMap, MONTHS, PRIO_COL, PRIO_TINT };

  // PlannerPage component is defined in the UI section appended below.
  window.PlannerModule = window.PlannerModule || {};
})();

/* ── PlannerPage UI (JSX, loaded via text/babel) ──────────────────────────── */
(function () {
  "use strict";
  const React = window.React;
  const { useState, useEffect, useMemo, useRef, useCallback } = React;
  const E = window.PlannerEngine;
  const esc = (s) => String(s == null ? "" : s);

  function PlannerPage() {
    const [opRows, setOpRows] = useState([]);
    const [opEdits, setOpEdits] = useState({});
    const [opEstimates, setOpEstimates] = useState({}); // roadmap AI estimate (roadmap_op_estimate_v1): id → {devHours,qaHours,override}
    const [people, setPeople] = useState([]);
    const [cap, setCap] = useState(0.8);
    const [workHoursPerDay, setWorkHoursPerDay] = useState(E.WORK_HOURS_DEFAULT); // jam kerja/hari (configurable)
    const [peopleLoaded, setPeopleLoaded] = useState(false);
    const [opUsers, setOpUsers] = useState([]);
    const [cursorDate, setCursorDate] = useState(() => E.parseISO(E.computeAnchor().slice(0, 8) + "01"));
    const [view, setView] = useState("month");
    const [weekSpan, setWeekSpan] = useState(1);
    const [sched, setSched] = useState(null);
    const [applied, setApplied] = useState(false);
    const [selId, setSelId] = useState(null);
    const [addPickerRole, setAddPickerRole] = useState(null);
    // ── Per-version planner config (OQ-1/2): version aktif ikut _mvScope, boleh override via selector. ──
    const [verOverride, setVerOverride] = useState(null); // null = ikut _mvScope; "<id>" = override manual
    const [verList, setVerList] = useState([]);           // [{id,name}] dari OP meta
    const [verSchedule, setVerSchedule] = useState({});   // {vid:{anchor,target,estEnd}} untuk window rentang-version (OQ-2)
    const [cfgVerLoaded, setCfgVerLoaded] = useState(null); // versionId yang config-nya terakhir di-load
    const anchor = useMemo(() => E.computeAnchor(), []);
    const peopleSaveRef = useRef(false);
    // calendar horizontal-wheel navigation: trackpad/shift+wheel geser bulan (Month view saja).
    // dipasang sebagai listener NON-PASSIVE via ref supaya preventDefault() benar-benar mencegah
    // browser back/forward (overscroll history navigation). React onWheel bersifat passive → tak cukup.
    const wheelLockRef = useRef(0);
    const calRef = useRef(null);
    const shiftCursor = useCallback((dir) => {
      setCursorDate((c) => view === "month"
        ? new Date(Date.UTC(c.getUTCFullYear(), c.getUTCMonth() + dir, 1))
        : E.addDays(c, dir * weekSpan * 7));
    }, [view, weekSpan]);
    useEffect(() => {
      const el = calRef.current;
      if (!el) return;
      const handler = (e) => {
        if (!sched || view !== "month") return; // Week view punya scroll-hari sendiri
        const dx = Math.abs(e.deltaX) >= Math.abs(e.deltaY) ? e.deltaX : (e.shiftKey ? e.deltaY : 0);
        if (!dx) return;
        e.preventDefault(); // cegah browser back/forward swipe
        const now = Date.now();
        if (now - wheelLockRef.current < 350) return; // throttle: 1 langkah / gesture
        if (Math.abs(dx) < 12) return; // abaikan jitter kecil
        wheelLockRef.current = now;
        shiftCursor(dx > 0 ? 1 : -1);
      };
      el.addEventListener("wheel", handler, { passive: false });
      return () => el.removeEventListener("wheel", handler);
    }, [sched, view, shiftCursor]);

    useEffect(() => {
      (async () => {
        try { const c = await window.loadRoadmapIDB("op_cache_v1"); if (c && Array.isArray(c.rows) && c.rows.length) setOpRows(c.rows); } catch (_) {}
        try { const e = await window.loadRoadmapIDB("roadmap_op_edits_v1"); if (e && typeof e === "object") setOpEdits(e); } catch (_) {}
        try { const es = await window.loadRoadmapIDB("roadmap_op_estimate_v1"); if (es && typeof es === "object") setOpEstimates(es); } catch (_) {}
        try { const pm = await window.loadRoadmapIDB("roadmap_op_meta_v1"); if (pm && Array.isArray(pm.people)) setOpUsers(pm.people); } catch (_) {}
        // people & absen now persist to DB (server). Load from server; one-time migrate old local IDB if server empty.
        try {
          const pr = await fetch("/api/dashboard/planner-people");
          const pd = await pr.json();
          if (pd && pd.ok && Array.isArray(pd.people) && pd.people.length) {
            setPeople(pd.people); if (typeof pd.cap === "number") setCap(pd.cap);
            if (typeof pd.workHoursPerDay === "number" && pd.workHoursPerDay > 0) setWorkHoursPerDay(pd.workHoursPerDay);
          } else {
            // server empty → migrate legacy IDB roster once, then push up
            const legacy = await window.loadRoadmapIDB("roadmap_people_v1");
            if (legacy && Array.isArray(legacy.people) && legacy.people.length) {
              setPeople(legacy.people); if (legacy.cap) setCap(legacy.cap);
              try { await fetch("/api/dashboard/planner-people", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ people: legacy.people, cap: legacy.cap || 0.8, updatedBy: "migrate" }) }); } catch (_) {}
            }
          }
        } catch (_) {}
        setPeopleLoaded(true);
        try { const r = await fetch("/api/dashboard/openproject/available-assignees?projectId=7"); const d = await r.json(); if (d.ok && Array.isArray(d.assignees)) setOpUsers(d.assignees); } catch (_) {}
        // fallback: if IDB cache empty (Roadmap tab never opened), fetch WP from server directly.
        try {
          const cur = await window.loadRoadmapIDB("op_cache_v1");
          if (!cur || !Array.isArray(cur.rows) || !cur.rows.length) {
            const r2 = await fetch("/api/dashboard/openproject/work-packages?all=1&includeClosed=1&pageSize=200");
            const d2 = await r2.json();
            if (d2.ok) { const rows = d2.allWorkPackages || d2.workPackages || []; setOpRows(rows); try { await window.saveRoadmapIDB({ rows, ts: Date.now() }, "op_cache_v1"); } catch (_) {} }
          }
        } catch (_) {}
      })();
    }, []);
    // version aktif = override manual, else version pertama dari _mvScope (OQ-1).
    const mvVerIds = (typeof window !== "undefined" && window._mvScope && Array.isArray(window._mvScope.versionIds)) ? window._mvScope.versionIds.map(String) : [];
    const activeVer = verOverride != null ? String(verOverride) : (mvVerIds[0] != null ? String(mvVerIds[0]) : null);
    // fetch daftar version (OP meta) + version schedule (untuk window rentang-version OQ-2) sekali di mount.
    useEffect(() => {
      let dead = false;
      (async () => {
        try { const r = await fetch("/api/dashboard/openproject/meta?projectId=7"); const d = await r.json(); if (!dead && d.ok) setVerList((d.versions || d.meta?.versions || []).map(v => ({ id: String(v.id), name: v.name }))); } catch (_) {}
        try { const r = await fetch("/api/dashboard/version-schedule"); const d = await r.json(); if (!dead && d.ok && d.schedule) setVerSchedule(d.schedule); } catch (_) {}
      })();
      return () => { dead = true; };
    }, []);
    // load config per-version saat activeVer berubah (clone global otomatis di server bila kosong).
    useEffect(() => {
      if (!peopleLoaded) return; // biar tak balapan dgn load awal
      let dead = false;
      (async () => {
        try {
          const q = activeVer != null ? "?versionId=" + encodeURIComponent(activeVer) : "";
          const r = await fetch("/api/dashboard/planner-people" + q);
          const d = await r.json();
          if (!dead && d && d.ok) {
            peopleSaveRef.current = false; // load ini BUKAN edit → jangan trigger auto-save
            setPeople(Array.isArray(d.people) ? d.people : []);
            if (typeof d.cap === "number") setCap(d.cap);
            if (typeof d.workHoursPerDay === "number" && d.workHoursPerDay > 0) setWorkHoursPerDay(d.workHoursPerDay);
            setCfgVerLoaded(activeVer);
            setSched(null);
          }
        } catch (_) {}
      })();
      return () => { dead = true; };
    }, [activeVer, peopleLoaded]);
    useEffect(() => {
      if (!peopleLoaded) return;
      if (!peopleSaveRef.current) { peopleSaveRef.current = true; return; }
      const payload = JSON.stringify({ people, cap, workHoursPerDay, versionId: activeVer, updatedBy: "planner" });
      const t = setTimeout(() => {
        fetch("/api/dashboard/planner-people", { method: "PUT", headers: { "Content-Type": "application/json" }, body: payload }).catch(() => {});
        try { window.saveRoadmapIDB({ people, cap, workHoursPerDay }, "roadmap_people_v1"); } catch (_) {} // local mirror (offline fallback)
      }, 600);
      return () => clearTimeout(t);
    }, [people, cap, workHoursPerDay, peopleLoaded]);
    // mirror roster+cfg to window so the Roadmap header estimate summary can read it without coupling.
    useEffect(() => { window._plannerPeople = people; window._plannerCfg = { workHoursPerDay, cap }; }, [people, workHoursPerDay, cap]);

    const tasks = useMemo(() => (opRows || []).map((wp) => E.wpToTask(wp, opEdits[wp.id], opEstimates[wp.id])), [opRows, opEdits, opEstimates]);
    const tasksById = useMemo(() => { const m = {}; tasks.forEach((t) => { m[t.id] = t; }); return m; }, [tasks]);

    // ── SCOPE: version/month aktif dari Roadmap Month View (window._mvScope), atau bulan kalender sbg fallback.
    //    Scheduler, Calendar, Apply, DAN Capacity semua pakai scope yang SAMA → angka konsisten & Apply
    //    TIDAK pernah menulis tanggal ke seluruh ~1500 WP (hanya task dalam scope). Mitigasi insiden push massal.
    const scope = useMemo(() => {
      const mv = (typeof window !== "undefined" && window._mvScope) || null;
      const hasScope = mv && mv.active && Array.isArray(mv.versionIds) && mv.versionIds.length;
      const verSet = hasScope ? new Set(mv.versionIds.map(String)) : null;
      const monthStart = hasScope ? mv.monthStart : E.iso(new Date(Date.UTC(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth(), 1)));
      const monthEnd = hasScope ? mv.monthEnd : E.iso(new Date(Date.UTC(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth(), E.daysInMonth(cursorDate.getUTCFullYear(), cursorDate.getUTCMonth()))));
      return { verSet, monthStart, monthEnd, scoped: !!verSet, label: hasScope ? (mv.qLabel || "") : "bulan kalender" };
    }, [cursorDate]);
    // scopedTasks = non-done tasks yang masuk scope version aktif, urut status>prio>metric.
    const scopedTasks = useMemo(() => {
      let rows = tasks.filter((t) => t.status !== "done");
      if (scope.verSet) rows = rows.filter((t) => scope.verSet.has(t.versionId));
      return rows.slice().sort(E.orderCmp);
    }, [tasks, scope]);

    const doCompute = useCallback(() => { setSched(E.computeSchedule(scopedTasks, people, cap, anchor, workHoursPerDay)); setApplied(false); }, [scopedTasks, people, cap, anchor, workHoursPerDay]);
    const doDiscard = () => { setSched(null); setApplied(false); };
    // ganti workHoursPerDay membatalkan preview (stale guard) — jadwal lama tak lagi cocok dengan unit baru.
    useEffect(() => { setSched(null); setApplied(false); }, [workHoursPerDay]);
    const doApply = () => {
      if (!sched) return;
      // snapshot parameter yang dipakai (reproducible) — disimpan ke IDB bersama overlay.
      const snapshot = { ts: Date.now(), cap, workHoursPerDay, anchor,
        scopeLabel: scope.label, monthStart: scope.monthStart, monthEnd: scope.monthEnd,
        people: people.map((p) => ({ id: p.id, name: p.name, role: p.role, off: p.off })),
        count: Object.keys(sched.result).length };
      try { window.saveRoadmapIDB(snapshot, "roadmap_plan_snapshot_v1"); } catch (_) {}
      setOpEdits((prev) => {
        const next = { ...prev };
        for (const id in sched.result) { const r = sched.result[id]; const wpId = id.replace(/^op-/, ""); next[wpId] = { ...(next[wpId] || {}), startDate: r.devStart, dueDate: r.qaEnd }; }
        window.saveRoadmapIDB(next, "roadmap_op_edits_v1");
        return next;
      });
      setApplied(true);
    };
    useEffect(() => { if (peopleLoaded && scopedTasks.length && !sched) doCompute(); }, [peopleLoaded, scopedTasks.length]); // eslint-disable-line

    const addPerson = (role, user) => { const id = role + "-" + (user ? user.id : Date.now().toString(36)); if (user && people.some((p) => p.id === id)) { setAddPickerRole(null); return; } setPeople((p) => [...p, { id, name: user ? user.name : (role === "dev" ? "Dev" : "QA"), role, off: [], opUserId: user ? user.id : null }]); setSched(null); setAddPickerRole(null); };
    const removePerson = (id) => { setPeople((p) => p.filter((x) => x.id !== id)); setSched(null); };
    const setRole = (id, role) => { setPeople((p) => p.map((x) => x.id === id ? { ...x, role } : x)); setSched(null); };
    const addOff = (id, date) => { date = (date || "").trim(); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { alert("Format tanggal: YYYY-MM-DD"); return; } setPeople((p) => p.map((x) => x.id === id && x.off.indexOf(date) < 0 ? { ...x, off: [...x.off, date] } : x)); setSched(null); };
    const removeOff = (id, date) => { setPeople((p) => p.map((x) => x.id === id ? { ...x, off: x.off.filter((d) => d !== date) } : x)); setSched(null); };

    const capStats = useMemo(() => {
      // scope dipakai bersama scheduler/Calendar/Apply → angka konsisten. UNIT = JAM-ORANG.
      const wh = workHoursPerDay > 0 ? workHoursPerDay : E.WORK_HOURS_DEFAULT;
      const rows = scopedTasks; // sudah version-filtered, non-done, sorted
      let estimated = 0, partial = 0, notEst = 0;
      let dev = 0, qa = 0; // jam-orang
      rows.forEach((t) => {
        const st = t.estStatus;
        if (st === "estimated") estimated++; else if (st === "partial") partial++; else notEst++;
        const dh = E.devHoursOf(t), qh = E.qaHoursOf(t);
        if (dh && dh > 0) dev += dh;
        if (qh && qh > 0) qa += qh;
      });
      const unestimated = notEst; // belum diestimasi penuh (dev & qa dua-duanya kosong)
      const estRows = rows.filter((t) => t.estStatus !== "not_estimated");
      // capacity window (OQ-2) = RENTANG VERSION PENUH (anchor → target/estEnd) dari version schedule.
      // Fallback ke bulan scope kalau version belum punya schedule. % = workload vs kapasitas window ini.
      const vs = activeVer != null ? verSchedule[String(activeVer)] : null;
      const from = (vs && vs.anchor) ? vs.anchor : scope.monthStart;
      const to = (vs && (vs.target || vs.estEnd)) ? (vs.target || vs.estEnd) : scope.monthEnd;
      const devCap = E.effectiveCapacityHours(people, "dev", from, to, cap, wh); // 0 jika tak ada dev
      const qaCap = E.effectiveCapacityHours(people, "qa", from, to, cap, wh);
      const nDev = people.filter((p) => p.role === "dev").length, nQa = people.filter((p) => p.role === "qa").length;
      const offDays = people.reduce((a, p) => a + p.off.filter((d) => d >= from && d <= to).length, 0);
      // util state: "ok" | "na" (cap 0 & workload>0) | "none" (dua-duanya 0). HINDARI Infinity/NaN.
      const utilOf = (load, capv) => {
        if (capv <= 0) return { state: load > 0 ? "na" : "none", pct: 0, over: 0 };
        const pct = Math.round(load / capv * 100);
        return { state: "ok", pct, over: Math.max(0, load - capv) };
      };
      const uD = utilOf(dev, devCap), uQ = utilOf(qa, qaCap);
      return { rows, estRows, estimated, partial, unestimated, dev, qa, devCap, qaCap,
        uD, uQ, nDev, nQa, offDays, from, to, workHoursPerDay: wh,
        scoped: scope.scoped, monthStart: scope.monthStart, monthEnd: scope.monthEnd };
    }, [scopedTasks, scope, people, cap, workHoursPerDay, activeVer, verSchedule]);

    // B1: task yang tak kebagian jadwal — breakdown alasan granular dari scheduler.
    const planGaps = useMemo(() => {
      const reasons = (sched && sched.deferredReasons) || {};
      let noEst = 0, waitDep = 0;
      for (const id in reasons) { if (reasons[id] === "no_estimate") noEst++; else if (reasons[id] === "waiting_dependency") waitDep++; }
      const deferred = (sched && sched.deferred) ? sched.deferred.length : 0;
      return { unestimated: capStats.unestimated, deferred, noEst, waitDep };
    }, [capStats.unestimated, sched]);

    const monthTasksById = tasksById;
    const todayISO = E.iso(new Date());
    const selTask = selId ? tasksById[selId] : null;
    const selSched = selId && sched && sched.result[selId];

    // ── render ──
    const S = STYLES;
    return (
      <div style={{ maxWidth: 1440, width: "100%", margin: "0 auto", overflow: "auto", overscrollBehaviorX: "contain", background: "#0B0F14", color: "#E6EAF1", fontFamily: "inherit" }}>
        {/* toolbar */}
        <div style={S.toolbar}>
          {/* version selector (OQ-1): default ikut _mvScope, override manual di sini. */}
          <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
            <span style={{ fontSize: 10, color: "#6B7280", fontWeight: 700 }}>Version config:</span>
            <select value={verOverride != null ? String(verOverride) : (activeVer != null ? "__mv__" : "")}
              onChange={(e) => { const val = e.target.value; setVerOverride(val === "__mv__" || val === "" ? null : val); }}
              style={{ background: "#0F172A", border: "1px solid #263244", borderRadius: 6, color: "#E6EAF1", padding: "4px 8px", fontSize: 11, colorScheme: "dark" }}>
              {mvVerIds.length > 0 && <option value="__mv__">🎯 ikut Roadmap{verList.find(v => v.id === String(mvVerIds[0])) ? " (" + verList.find(v => v.id === String(mvVerIds[0])).name + ")" : ""}</option>}
              {mvVerIds.length === 0 && <option value="">(pilih version)</option>}
              {verList.slice().sort((a, b) => (a.name || "").localeCompare(b.name || "")).map(v => (<option key={v.id} value={v.id}>{v.name}</option>))}
            </select>
            {activeVer != null && cfgVerLoaded === activeVer && <span style={{ fontSize: 9, color: "#38BDF8" }}>● config v{activeVer}</span>}
          </div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 8, alignItems: "center" }}>
            {/* scope aktif: version/bulan dari Roadmap, atau fallback bulan kalender. Apply hanya menyentuh task di scope ini. */}
            <span style={{ fontSize: 10, color: scope.scoped ? "#38BDF8" : "#6B7280", fontWeight: 700 }}
              title={scope.scoped ? "Scheduler & Apply dibatasi ke version aktif dari Roadmap Month View" : "Tak ada version dipilih di Roadmap — scope = bulan kalender. Apply hanya task bulan ini."}>
              {scope.scoped ? "🎯 " + (scope.label || "version aktif") : "🎯 bulan kalender"} · {scopedTasks.length} task
            </span>
            {/* B1: task tak kebagian jadwal — total = deferred (sudah termasuk no_estimate + waiting_dependency) */}
            {(planGaps.deferred > 0 || (!sched && planGaps.unestimated > 0)) && (
              <span style={{ fontSize: 10, color: "#F59E0B", fontWeight: 700 }}
                title={sched
                  ? "Tak terjadwal: " + planGaps.noEst + " tanpa estimasi (dev kosong) · " + planGaps.waitDep + " dependency buntu/circular"
                  : planGaps.unestimated + " belum diestimasi — klik Compute untuk jadwalkan sisanya"}>
                ⚠ {sched ? planGaps.deferred : planGaps.unestimated} tak terjadwal
              </span>
            )}
            {applied && <span style={{ fontSize: 10, color: "#22C55E", fontWeight: 700 }}>✓ applied ke roadmap</span>}
            <button style={{ ...S.btn, background: "#F59E0B", color: "#0B0F14" }} onClick={doCompute}>⚡ Compute</button>
            {sched && <button style={{ ...S.btn, background: "#22C55E", color: "#0B0F14" }} onClick={doApply} title={"Tulis start/due ke overlay roadmap untuk " + Object.keys(sched.result).length + " task dalam scope (belum ke OP — perlu Push ke OP dari Roadmap)"}>✓ Apply ({Object.keys(sched.result).length})</button>}
            {sched && <button style={{ ...S.btn, background: "#EF4444", color: "#fff" }} onClick={doDiscard}>✕ Discard</button>}
          </div>
        </div>

        {/* analysis row: People + Capacity (horizontal, 60vh) */}
        <div style={S.analysisRow}>
          <PeoplePanel {...{ people, cap, setCap, workHoursPerDay, setWorkHoursPerDay, opUsers, addPickerRole, setAddPickerRole, addPerson, removePerson, setRole, addOff, removeOff, anchor }} />
          <CapacityPanel {...{ capStats, tasks, sched, cap, opEdits, setOpEdits, workHoursPerDay }} />
        </div>

        {/* Calendar view DIHAPUS (OQ-6) — planner fokus Capacity + People/Absen per-version. Scheduler tetap jalan di balik layar. */}

        {selTask && <DetailPanel {...{ task: selTask, sched: selSched, cap, workHoursPerDay, onClose: () => setSelId(null) }} />}
      </div>
    );
  }

  function navLabel(view, c, span) {
    if (view === "month") return E.MONTHS[c.getUTCMonth()] + " " + c.getUTCFullYear();
    const ws = E.parseISO(E.startOfWeek(c)); const we = E.addDays(ws, span * 7 - 1);
    return E.iso(ws) + " — " + E.iso(we) + (span > 1 ? " (" + span + "W)" : "");
  }

  // ── shared inline styles ──
  const STYLES = {
    toolbar: { display: "flex", alignItems: "center", gap: 10, flexWrap: "wrap", padding: "10px 14px", background: "#151B23", borderBottom: "1px solid #263244" },
    vbtn: { padding: "4px 12px", border: "none", borderRadius: 6, fontSize: 11, fontWeight: 600, cursor: "pointer", fontFamily: "inherit" },
    nav: { background: "none", border: "none", color: "#A7B1C2", fontSize: 18, fontWeight: 700, cursor: "pointer", padding: "3px 6px", borderRadius: 4 },
    btn: { padding: "4px 12px", border: "none", borderRadius: 6, fontSize: 11, fontWeight: 700, cursor: "pointer", fontFamily: "inherit" },
    analysisRow: { display: "flex", gap: 10, alignItems: "stretch", margin: "12px", height: "52vh", minHeight: 340, maxHeight: 560 },
    panel: { border: "1px solid #263244", borderRadius: 8, background: "#0F172A", overflow: "hidden", display: "flex", flexDirection: "column", minWidth: 0 },
    phead: { display: "flex", alignItems: "center", gap: 10, padding: "10px 12px", borderBottom: "1px solid #263244", flexWrap: "wrap" },
    ptitle: { display: "flex", alignItems: "center", gap: 8, fontSize: 12, fontWeight: 700 },
    sub: { fontSize: 10, color: "#6B7280", fontWeight: 400 },
    foot: { display: "flex", justifyContent: "space-between", gap: 8, padding: "7px 12px", fontSize: 9, color: "#6B7280", borderTop: "1px solid #263244" },
    calHead: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10, margin: "14px 0 8px", padding: "12px 14px", background: "#151B23", border: "1px solid #263244", borderRadius: "8px 8px 0 0" },
  };

  // ── People & Absen panel ──
  function PeoplePanel({ people, cap, setCap, workHoursPerDay, setWorkHoursPerDay, opUsers, addPickerRole, setAddPickerRole, addPerson, removePerson, setRole, addOff, removeOff, anchor }) {
    const a = E.parseISO(anchor); const y = a.getUTCFullYear(), m = a.getUTCMonth();
    const win = { from: E.iso(new Date(Date.UTC(y, m, 1))), to: E.iso(new Date(Date.UTC(y, m, E.daysInMonth(y, m)))) };
    const used = new Set(people.map((p) => p.opUserId).filter(Boolean));
    return (
      <div style={{ ...STYLES.panel, flex: "1 1 44%" }}>
        <div style={STYLES.phead}>
          <div style={STYLES.ptitle}><span style={{ color: "#8B5CF6" }}>👥</span> People &amp; Absen <span style={STYLES.sub}>tiap orang = 1 lane · absen kurangi kapasitas</span></div>
          <div style={{ marginLeft: "auto", display: "flex", gap: 6, alignItems: "center" }}>
            <label style={{ fontSize: 10, color: "#6B7280" }} title="Jam kerja per hari — dasar konversi jam↔hari & kapasitas. OP pakai 8h.">Jam/hari
              <input type="number" min="1" max="24" step="0.5" value={workHoursPerDay} onChange={(e) => setWorkHoursPerDay(Math.max(1, Math.min(24, +e.target.value || E.WORK_HOURS_DEFAULT)))} style={{ width: 44, marginLeft: 4, background: "#0f172a", border: "1px solid #263244", borderRadius: 4, padding: "2px 4px", fontSize: 11, color: "#E6EAF1", textAlign: "center" }} />
            </label>
            <label style={{ fontSize: 10, color: "#6B7280" }} title="Capacity multiplier (0.1–1): diterapkan pada KAPASITAS efektif tim, BUKAN pada estimasi task. Mis. 0.8 = 80% waktu produktif.">Cap ×
              <input type="number" min="0.1" max="1" step="0.05" value={cap} onChange={(e) => setCap(Math.max(0.1, Math.min(1, +e.target.value || 0.8)))} style={{ width: 48, marginLeft: 4, background: "#0f172a", border: "1px solid #263244", borderRadius: 4, padding: "2px 4px", fontSize: 11, color: "#E6EAF1", textAlign: "center" }} />
            </label>
            <button style={{ ...STYLES.btn, background: "#121820", color: "#E6EAF1", border: "1px solid #263244" }} onClick={() => setAddPickerRole(addPickerRole === "dev" ? null : "dev")}>+ Dev</button>
            <button style={{ ...STYLES.btn, background: "#121820", color: "#E6EAF1", border: "1px solid #263244" }} onClick={() => setAddPickerRole(addPickerRole === "qa" ? null : "qa")}>+ QA</button>
          </div>
        </div>
        {addPickerRole && (
          <div style={{ padding: "8px 12px", borderBottom: "1px solid #263244", background: "#0B0F14" }}>
            <div style={{ fontSize: 10, color: "#6B7280", marginBottom: 5 }}>Pilih user OP untuk ditambah sbg {addPickerRole.toUpperCase()}:</div>
            <div style={{ display: "flex", flexWrap: "wrap", gap: 5, maxHeight: 120, overflow: "auto" }}>
              {opUsers.length === 0 && <span style={{ fontSize: 10, color: "#b45309" }}>⚠ Daftar user OP kosong.</span>}
              {opUsers.filter((u) => !used.has(u.id)).map((u) => (
                <button key={u.id} onClick={() => addPerson(addPickerRole, u)} style={{ ...STYLES.btn, background: "#1e293b", color: "#E6EAF1", fontWeight: 600 }}>{u.name}</button>
              ))}
            </div>
          </div>
        )}
        <div style={{ flex: 1, minHeight: 0, overflow: "auto", display: "grid", gridTemplateColumns: "1fr", gap: 10, padding: "10px 12px" }}>
          {people.length === 0 && <div style={{ fontSize: 11, color: "#6B7280", textAlign: "center", padding: 20 }}>Belum ada orang. Klik + Dev / + QA untuk ambil dari OP.</div>}
          {people.map((p) => {
            const col = p.role === "dev" ? "#3B82F6" : "#22C55E";
            const avail = E.workdaysForPerson(p, win.from, win.to).length;
            const gross = E.workdaysBetween(win.from, win.to).length;
            return (
              <div key={p.id} style={{ border: "1px solid #263244", borderRadius: 7, background: "#121820", padding: "8px 10px" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 7, marginBottom: 6 }}>
                  <span style={{ width: 8, height: 8, borderRadius: "50%", background: col, flexShrink: 0 }} />
                  <span style={{ fontSize: 12, fontWeight: 700, color: "#E6EAF1" }}>{esc(p.name)}</span>
                  <span style={{ display: "flex", gap: 2, marginLeft: 4 }}>
                    {["dev", "qa"].map((r) => (
                      <button key={r} onClick={() => setRole(p.id, r)} title={"set " + r.toUpperCase()} style={{ fontSize: 8, fontWeight: 700, padding: "1px 6px", borderRadius: 4, border: "none", cursor: "pointer", background: p.role === r ? (r === "dev" ? "#3B82F6" : "#22C55E") : "#263244", color: p.role === r ? "#0B0F14" : "#A7B1C2" }}>{r.toUpperCase()}</button>
                    ))}
                  </span>
                  <span style={{ fontSize: 9, color: "#6B7280", marginLeft: "auto" }}>{avail}/{gross}d bln ini</span>
                  <button onClick={() => removePerson(p.id)} title="hapus" style={{ background: "none", border: "none", color: "#6B7280", cursor: "pointer", fontSize: 13, padding: "0 2px" }}>✕</button>
                </div>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 4, alignItems: "center" }}>
                  {p.off.length === 0 && <span style={{ fontSize: 9, color: "#6B7280" }}>belum ada absen</span>}
                  {p.off.slice().sort().map((d) => (
                    <span key={d} onClick={() => removeOff(p.id, d)} title="klik hapus" style={{ fontSize: 9, fontWeight: 600, padding: "2px 6px", borderRadius: 999, background: "#3A2A10", color: "#F59E0B", border: "1px solid #F59E0B40", cursor: "pointer", whiteSpace: "nowrap" }}>{d.slice(5)} ✕</span>
                  ))}
                  <input placeholder="+ YYYY-MM-DD" onKeyDown={(e) => { if (e.key === "Enter") { addOff(p.id, e.target.value); e.target.value = ""; } }} style={{ fontSize: 9, width: 96, background: "#0f172a", border: "1px dashed #263244", borderRadius: 999, padding: "2px 6px", color: "#A7B1C2", outline: "none" }} />
                </div>
              </div>
            );
          })}
        </div>
        <div style={STYLES.foot}><span>Role & absen tersimpan lokal (tidak ke OP)</span><span>{people.filter((p) => p.role === "dev").length} dev · {people.filter((p) => p.role === "qa").length} qa</span></div>
      </div>
    );
  }

  // ── Capacity Analysis panel (UNIT = JAM-ORANG) ──
  function CapacityPanel({ capStats, tasks, sched, cap, opEdits, setOpEdits, workHoursPerDay }) {
    const cs = capStats;
    const wh = cs.workHoursPerDay || E.WORK_HOURS_DEFAULT;
    const [filter, setFilter] = React.useState("all"); // all | not_estimated | over | estimated | priority
    // tulis jam ke overlay (null = kosongkan). Persist ke IDB bersama overlay lain.
    const setHours = (wpId, field, val) => {
      setOpEdits((prev) => {
        const next = { ...prev };
        const cur = { ...(next[wpId] || {}) };
        if (val === null || val === "" || Number.isNaN(val)) delete cur[field]; else cur[field] = val;
        next[wpId] = cur;
        try { window.saveRoadmapIDB(next, "roadmap_op_edits_v1"); } catch (_) {}
        return next;
      });
    };
    // input jam editable (null-aware). Enter/blur commit.
    const HInput = ({ value, wpId, field, color }) => (
      <input type="number" min="0" step="1" defaultValue={value == null ? "" : value}
        key={wpId + field + (value == null ? "n" : value)}
        onBlur={(e) => { const raw = e.target.value.trim(); setHours(wpId, field, raw === "" ? null : Math.max(0, +raw)); }}
        onKeyDown={(e) => { if (e.key === "Enter") e.target.blur(); }}
        placeholder="—"
        style={{ width: 46, background: "#0f172a", border: "1px solid #263244", borderRadius: 4, padding: "2px 3px", fontSize: 10, color: color || "#E6EAF1", textAlign: "center", fontWeight: 700 }} />
    );
    // quick-fill preset L/M/H TIDAK dipakai di UI (user 2026-10-15: metric L/M/H milik roadmap,
    // Planner murni jam — input manual). PRESET_*_H tetap dipakai engine sbg fallback konversi level lama.
    const statusPill = (st) => {
      const map = { estimated: ["#123329", "#4ade80", "estimated"], partial: ["#3b2e16", "#fbbf24", "partial"], not_estimated: ["#2a2f38", "#8293AD", "not estimated"] };
      const [bg, c, lbl] = map[st] || map.not_estimated;
      return <span style={{ padding: "1px 6px", borderRadius: 4, fontSize: 8, fontWeight: 700, background: bg, color: c, whiteSpace: "nowrap" }}>{lbl}</span>;
    };
    // util lane: tangani N/A (cap 0 & load>0) & none (dua-duanya 0) tanpa Infinity.
    const lane = (label, load, capv, u, col) => {
      const over = u.state === "ok" && u.pct > 100;
      const txt = u.state === "na" ? <strong style={{ color: "#F59E0B" }}>N/A (no capacity)</strong>
        : u.state === "none" ? <span style={{ color: "#6B7280" }}>—</span>
        : <span><strong style={{ color: "#E6EAF1" }}>{load}h</strong> / {capv}h · <strong style={{ color: over ? "#EF4444" : "#22C55E" }}>{u.pct}%</strong>{over ? <span style={{ color: "#EF4444" }}> · +{u.over}h</span> : null}</span>;
      return (
        <div style={{ minWidth: 0 }}>
          <div style={{ display: "flex", justifyContent: "space-between", gap: 8, fontSize: 10, marginBottom: 5, color: "#A7B1C2" }}><span>{label}</span>{txt}</div>
          <div style={{ height: 5, background: "#263244", borderRadius: 99, overflow: "hidden" }}>
            {u.state === "ok" && <div style={{ height: "100%", borderRadius: 99, width: Math.min(100, u.pct) + "%", background: over ? "#EF4444" : col }} />}
            {u.state === "na" && <div style={{ height: "100%", borderRadius: 99, width: "100%", background: "repeating-linear-gradient(45deg,#F59E0B,#F59E0B 4px,#3A2A10 4px,#3A2A10 8px)" }} />}
          </div>
        </div>
      );
    };
    // filter rows
    const visRows = cs.rows.filter((t) => {
      if (filter === "not_estimated") return t.estStatus !== "estimated";
      if (filter === "estimated") return t.estStatus === "estimated";
      if (filter === "over") { const r = sched && sched.result[t.id]; return !r && (t.estStatus !== "estimated"); }
      return true;
    }).slice().sort((a, b) => filter === "priority" ? E.orderCmp(a, b) : 0);
    const fBtn = (key, lbl) => (
      <button key={key} onClick={() => setFilter(key)} style={{ fontSize: 9, fontWeight: 700, padding: "2px 8px", borderRadius: 999, border: "1px solid #263244", cursor: "pointer",
        background: filter === key ? "#1D4ED8" : "#121820", color: filter === key ? "#fff" : "#A7B1C2" }}>{lbl}</button>
    );
    const th = (label, align, tip) => <th title={tip} style={{ position: "sticky", top: 0, background: "#151B23", color: "#8293AD", textAlign: align || "center", fontSize: 9, fontWeight: 700, padding: "7px 8px", borderBottom: "1px solid #263244", whiteSpace: "nowrap", cursor: tip ? "help" : "default" }}>{label}</th>;
    return (
      <div style={{ ...STYLES.panel, flex: "1 1 56%" }}>
        <div style={STYLES.phead}>
          <div style={STYLES.ptitle}><span style={{ color: "#3B82F6" }}>▤</span> Capacity Analysis <span style={STYLES.sub}>dev=OP estimatedTime→jam manual · qa=jam testing · unit jam-orang · {wh}h/hari · cap ×kapasitas</span></div>
          <div style={{ display: "flex", gap: 14, alignItems: "center", flexWrap: "wrap", fontSize: 10, color: "#A7B1C2" }}>
            <span>Scope <strong style={{ color: "#E6EAF1" }}>{cs.rows.length}</strong> task</span>
            <span title="dev & qa dua-duanya terisi (0 dihitung terisi)">Estimated <strong style={{ color: "#4ade80" }}>{cs.estimated}</strong></span>
            {cs.partial > 0 && <span style={{ color: "#fbbf24" }} title="salah satu effort belum diisi — tidak auto-schedule bila dev kosong">◐ {cs.partial} partial</span>}
            {cs.unestimated > 0 && <span style={{ color: "#8293AD" }} title="dev & qa dua-duanya kosong — tak dihitung ke workload">⚠ {cs.unestimated} belum diestimasi</span>}
            <span>Dev <strong style={{ color: "#E6EAF1" }}>{cs.dev}h</strong></span>
            <span>QA <strong style={{ color: "#E6EAF1" }}>{cs.qa}h</strong></span>
            <span>👥 <strong style={{ color: "#E6EAF1" }}>{cs.nDev}</strong> dev · <strong style={{ color: "#E6EAF1" }}>{cs.nQa}</strong> qa</span>
            {cs.offDays > 0 && <span style={{ color: "#F59E0B" }}>🏖 {cs.offDays} off</span>}
          </div>
        </div>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 12, padding: "10px 12px", borderBottom: "1px solid #263244" }}>
          {lane("Dev workload", cs.dev, cs.devCap, cs.uD, "#3B82F6")}
          {lane("QA workload", cs.qa, cs.qaCap, cs.uQ, "#22C55E")}
        </div>
        <div style={{ display: "flex", gap: 5, padding: "7px 12px", borderBottom: "1px solid #263244", flexWrap: "wrap", alignItems: "center" }}>
          <span style={{ fontSize: 9, color: "#6B7280", marginRight: 2 }}>Filter:</span>
          {fBtn("all", "Semua")}{fBtn("not_estimated", "Not estimated")}{fBtn("over", "Over capacity")}{fBtn("estimated", "Estimated")}{fBtn("priority", "Priority")}
          <span style={{ marginLeft: "auto", fontSize: 9, color: "#6B7280" }}>{visRows.length} tampil</span>
        </div>
        <div style={{ flex: 1, minHeight: 0, overflow: "auto" }}>
          <table style={{ borderCollapse: "separate", borderSpacing: 0, width: "100%", fontSize: 10, fontVariantNumeric: "tabular-nums" }}>
            <thead><tr>
              {th("Task title", "left")}
              {th("Prio")}
              {th("Status", "center", "Estimate status: estimated (dev & qa terisi) / partial / not estimated")}
              {th("Metric", "center", "Impact/Effort/Test dari roadmap (H/M/L) — diedit di tabel Roadmap")}
              {th("Dev (h)", "center", "Dev effort jam — ketik langsung. Kosong = belum diestimasi.")}
              {th("QA (h)", "center", "QA testing jam — ketik langsung. 0 = eksplisit tak perlu.")}
              {th("Total", "center", "Total effort = Dev + QA (jam-orang). Juga ditampilkan hari.")}
              {th("Dev PIC")}
              {th("QA PIC")}
              {th("Jadwal")}
            </tr></thead>
            <tbody>
              {visRows.map((t) => {
                const dh = E.devHoursOf(t), qh = E.qaHoursOf(t), total = E.totalHoursOf(t);
                const r = sched && sched.result[t.id];
                const dim = t.estStatus === "not_estimated";
                return (
                  <tr key={t.id} style={{ borderBottom: "1px solid #26324480", opacity: dim ? 0.55 : 1 }}>
                    <td style={{ padding: "6px 8px", color: "#E6EAF1", maxWidth: 260, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" }} title={esc(t.fullTitle)}>{esc(t.title)}</td>
                    <td style={{ textAlign: "center", padding: "6px 4px" }}><span style={{ fontSize: 8, fontWeight: 700, color: E.PRIO_COL[t.priority] || "#6B7280" }}>{t.priority === "Backlog" ? "BL" : t.priority}</span></td>
                    <td style={{ textAlign: "center", padding: "6px 4px" }}>{statusPill(t.estStatus)}</td>
                    <td style={{ textAlign: "center", padding: "6px 4px", whiteSpace: "nowrap" }}>
                      <span style={{ display: "inline-flex", gap: 2 }}>
                        {[[t.impact, "Impact"], [t.effort, "Effort"], [t.testing, "Test"]].map(([lv, lbl], i) => lv ? (
                          <span key={i} title={lbl + " " + lv} style={{ display: "inline-flex", justifyContent: "center", minWidth: 13, padding: "1px 4px", borderRadius: 3, fontSize: 8, fontWeight: 700, background: lv === "H" ? "#3b1e27" : lv === "M" ? "#3b2e16" : "#123329", color: lv === "H" ? "#fb7185" : lv === "M" ? "#fbbf24" : "#4ade80" }}>{lv}</span>
                        ) : (
                          <span key={i} title={lbl + " — belum diisi"} style={{ minWidth: 13, fontSize: 8, color: "#6B7280" }}>·</span>
                        ))}
                      </span>
                    </td>
                    <td style={{ textAlign: "center", padding: "6px 4px", whiteSpace: "nowrap" }}>
                      <HInput value={dh} wpId={t.opId} field="devEffortHours" color="#60a5fa" />
                      {t.opEstHours > 0 && dh === t.opEstHours && <span title="dari OP estimatedTime" style={{ fontSize: 7, color: "#60a5fa", marginLeft: 2 }}>OP</span>}
                    </td>
                    <td style={{ textAlign: "center", padding: "6px 4px", whiteSpace: "nowrap" }}>
                      <HInput value={qh} wpId={t.opId} field="qaTestingHours" color="#4ade80" />
                    </td>
                    <td style={{ textAlign: "center", padding: "6px 8px", fontWeight: 700, color: total != null ? "#E6EAF1" : "#6B7280" }}>
                      {total != null ? <span>{total}h<span style={{ fontSize: 8, color: "#6B7280" }}> · {E.hoursToDays(total, wh)}d</span></span> : "—"}
                    </td>
                    <td style={{ textAlign: "center", padding: "6px 6px", fontSize: 9, color: "#3B82F6" }}>{r ? esc(r.devPersonName) : <span style={{ color: "#6B7280" }}>—</span>}</td>
                    <td style={{ textAlign: "center", padding: "6px 6px", fontSize: 9, color: "#22C55E" }}>{r ? esc(r.qaPersonName) : <span style={{ color: "#6B7280" }}>—</span>}</td>
                    <td style={{ textAlign: "center", padding: "6px 6px", fontSize: 8, color: "#A7B1C2" }}>{r ? <span title={"Dev " + r.devStart + "→" + r.devEnd + " · QA " + r.qaStart + "→" + r.qaEnd}>{r.devStart.slice(5)} → {r.qaEnd.slice(5)}</span> : <span style={{ color: "#6B7280" }}>—</span>}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div style={STYLES.foot}><span>Input jam-orang (ketik manual) · metric L/M/H dari kolom Metric · Jadwal muncul setelah Compute</span><span>{visRows.length}/{cs.rows.length} task</span></div>
      </div>
    );
  }

  // ── Month calendar grid ──
  function MonthGrid({ cursorDate, people, tasksById, result, todayISO, onSel }) {
    const y = cursorDate.getUTCFullYear(), m = cursorDate.getUTCMonth();
    const first = new Date(Date.UTC(y, m, 1));
    const startDow = (first.getUTCDay() + 6) % 7;
    const startDate = E.addDays(first, -startDow);
    const rangeStart = E.iso(startDate), rangeEnd = E.iso(E.addDays(startDate, 41));
    const dayMap = E.buildDayMap(tasksById, people, result, rangeStart, rangeEnd);
    const rows = [];
    for (let w = 0; w < 6; w++) {
      const rowDate = E.addDays(startDate, w * 7);
      if (w > 0 && rowDate.getUTCMonth() !== m && rowDate.getUTCDate() > 7) break;
      const cells = [];
      for (let dd = 0; dd < 7; dd++) {
        const cd = E.addDays(rowDate, dd), ci = E.iso(cd);
        const isWe = dd >= 5, isOut = cd.getUTCMonth() !== m, isToday = ci === todayISO;
        const chips = dayMap[ci] || [];
        cells.push(
          <div key={dd} style={{ flex: "1 1 0", minWidth: 0, minHeight: 110, padding: "7px 6px", background: isWe ? "#0E141B" : "#121820", opacity: isOut ? 0.4 : 1, boxShadow: isToday ? "inset 0 0 0 2px #3B82F6" : "none", borderRight: "1px solid #263244" }}>
            <div style={{ fontSize: 11, fontWeight: 700, marginBottom: 6, color: isToday ? "#3B82F6" : (isOut ? "#6B7280" : "#E6EAF1") }}>{cd.getUTCDate()}</div>
            <div style={{ display: "flex", flexDirection: "column", gap: 4, minWidth: 0 }}>
              {chips.slice(0, 4).map((c, i) => (
                <div key={i} onClick={() => onSel(c.id)} title={c.title + " · " + c.phase + " · " + c.person} style={{ display: "flex", alignItems: "center", gap: 5, padding: "3px 6px", borderRadius: 5, fontSize: 9, height: 22, cursor: "pointer", overflow: "hidden", whiteSpace: "nowrap", minWidth: 0, background: E.PRIO_TINT[c.prio] || "#1E293B", borderLeft: "3px solid " + (c.phase === "Dev" ? "#3B82F6" : "#22C55E") }}>
                  <span style={{ overflow: "hidden", textOverflow: "ellipsis", minWidth: 0 }}>{c.title} · {c.phase} d{c.d}/{c.total}</span>
                </div>
              ))}
              {chips.length > 4 && <div style={{ fontSize: 9, color: "#6B7280", padding: "0 4px" }}>+{chips.length - 4} more</div>}
            </div>
          </div>
        );
      }
      rows.push(<div key={w} style={{ display: "flex", gap: 1, background: "#263244", width: "100%" }}>{cells}</div>);
    }
    return (
      <div style={{ background: "#263244", borderRadius: "0 0 8px 8px", overflow: "hidden", width: "100%" }}>
        <div style={{ padding: "9px 12px", background: "#151B23", display: "flex", alignItems: "center", gap: 8 }}>
          <span style={{ fontSize: 14, fontWeight: 800, color: "#E6EAF1", letterSpacing: 0.3 }}>{E.MONTHS[m]} {y}</span>
        </div>
        <div style={{ display: "flex", gap: 1, width: "100%" }}>{["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((d, i) => (
          <div key={d} style={{ flex: "1 1 0", minWidth: 0, textAlign: "center", padding: "10px 0", fontSize: 10, fontWeight: 600, color: i >= 5 ? "#6B7280" : "#A7B1C2", background: i >= 5 ? "#0E141B" : "#151B23" }}>{d}</div>
        ))}</div>
        <div style={{ display: "flex", flexDirection: "column", gap: 1 }}>{rows}</div>
      </div>
    );
  }

  // ── Week calendar grid (day columns with cap meter) ──
  function WeekGrid({ cursorDate, weekSpan, people, tasksById, result, todayISO, onSel }) {
    const ws = E.parseISO(E.startOfWeek(cursorDate));
    const numDays = weekSpan * 7;
    const nDev = people.filter((p) => p.role === "dev").length || 1, nQa = people.filter((p) => p.role === "qa").length || 1;
    const cols = [];
    const dayNames = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
    for (let d = 0; d < numDays; d++) {
      const cd = E.addDays(ws, d), ci = E.iso(cd), isToday = ci === todayISO, isWe = cd.getUTCDay() === 0 || cd.getUTCDay() === 6;
      const chips = E.buildDayMap(tasksById, people, result, ci, ci)[ci] || [];
      const devA = chips.filter((c) => c.phase === "Dev").length, qaA = chips.filter((c) => c.phase === "QA").length;
      const dn = dayNames[cd.getUTCDay() === 0 ? 6 : cd.getUTCDay() - 1];
      cols.push(
        <div key={d} style={{ flex: "1 0 135px", minWidth: 135, minHeight: 320, borderRight: "1px solid #263244", background: isToday ? "#0E1A2D" : (isWe ? "#0E141B" : "#121820"), display: "flex", flexDirection: "column" }}>
          <div style={{ padding: "9px 5px", textAlign: "center", fontSize: 10, fontWeight: 700, borderBottom: "1px solid #263244", color: isToday ? "#3B82F6" : "#A7B1C2" }}>
            <span style={{ fontSize: 8, color: "#6B7280", display: "block" }}>{dn}</span>
            <span style={{ fontSize: 18, display: "block", color: isToday ? "#3B82F6" : "#E6EAF1" }}>{cd.getUTCDate()}</span>
          </div>
          <div style={{ padding: "7px 8px", borderBottom: "1px solid #263244", background: "#151B23" }}>
            {[["D", devA, nDev, "#3B82F6"], ["Q", qaA, nQa, "#22C55E"]].map(([lb, a, cp, co]) => (
              <div key={lb} style={{ display: "flex", alignItems: "center", gap: 3, fontSize: 8, color: "#6B7280", marginBottom: 1 }}>
                <span style={{ color: co }}>{lb}</span>
                <div style={{ height: 3, borderRadius: 2, background: "#222B36", flex: 1, overflow: "hidden" }}><div style={{ height: "100%", borderRadius: 2, width: Math.min(100, a / cp * 100) + "%", background: a > cp ? "#EF4444" : co }} /></div>
                <span>{a}/{cp}</span>
              </div>
            ))}
          </div>
          <div style={{ flex: 1, padding: 6, display: "flex", flexDirection: "column", gap: 5, overflow: "auto" }}>
            {isWe && chips.length === 0 && <div style={{ textAlign: "center", color: "#6B7280", fontSize: 9, padding: "20px 8px" }}>Weekend</div>}
            {!isWe && chips.length === 0 && <div style={{ textAlign: "center", color: "#6B7280", fontSize: 8, padding: 8 }}>—</div>}
            {chips.map((c, i) => (
              <div key={i} onClick={() => onSel(c.id)} style={{ background: "#0F172A", border: "1px solid #263244", borderRadius: 6, padding: 7, cursor: "pointer" }}>
                <div style={{ display: "flex", alignItems: "center", gap: 5, marginBottom: 2, flexWrap: "wrap" }}>
                  <span style={{ padding: "1px 5px", borderRadius: 3, fontSize: 8, fontWeight: 700, color: "#fff", background: E.PRIO_COL[c.prio] || "#6B7280" }}>{c.prio === "Backlog" ? "BL" : c.prio}</span>
                  <span style={{ fontSize: 8, fontWeight: 600, color: c.phase === "Dev" ? "#3B82F6" : "#22C55E" }}>{c.phase} d{c.d}/{c.total}</span>
                  <span style={{ fontSize: 8, color: "#6B7280" }}>{c.person}</span>
                </div>
                <div style={{ fontSize: 10, color: "#E6EAF1", lineHeight: 1.35 }}>{esc(c.title)}</div>
              </div>
            ))}
          </div>
        </div>
      );
    }
    const wsISO = E.iso(ws), weISO = E.iso(E.addDays(ws, numDays - 1));
    const mLabel = ws.getUTCMonth() === E.parseISO(weISO).getUTCMonth()
      ? E.MONTHS[ws.getUTCMonth()] + " " + ws.getUTCFullYear()
      : E.MONTHS[ws.getUTCMonth()] + " – " + E.MONTHS[E.parseISO(weISO).getUTCMonth()] + " " + E.parseISO(weISO).getUTCFullYear();
    return (
      <div style={{ border: "1px solid #263244", borderRadius: 8, overflow: "hidden" }}>
        <div style={{ padding: "9px 12px", background: "#151B23", borderBottom: "1px solid #263244" }}>
          <span style={{ fontSize: 14, fontWeight: 800, color: "#E6EAF1", letterSpacing: 0.3 }}>{mLabel}</span>
          <span style={{ fontSize: 10, color: "#6B7280", marginLeft: 8 }}>{wsISO} — {weISO}</span>
        </div>
        <div style={{ display: "flex", overflowX: "auto" }}>{cols}</div>
      </div>
    );
  }

  // ── Detail side panel ──
  function DetailPanel({ task, sched, cap, workHoursPerDay, onClose }) {
    const t = task;
    const wh = workHoursPerDay || E.WORK_HOURS_DEFAULT;
    const dh = E.devHoursOf(t), qh = E.qaHoursOf(t), total = E.totalHoursOf(t);
    const dd = E.devDaysOf(t, wh), qd = E.qaDaysOf(t, wh);
    const row = (l, v, col) => <div style={{ display: "flex", justifyContent: "space-between", fontSize: 11, padding: "2px 0" }}><span style={{ color: "#6B7280" }}>{l}</span><span style={{ fontWeight: 600, color: col || "#E6EAF1" }}>{v}</span></div>;
    return (
      <div style={{ position: "fixed", right: 0, top: 0, bottom: 0, width: 300, background: "#151B23", borderLeft: "1px solid #263244", overflowY: "auto", zIndex: 40, boxShadow: "-12px 0 36px #0008" }}>
        <div style={{ padding: 12, borderBottom: "1px solid #263244", display: "flex", alignItems: "flex-start", gap: 8 }}>
          <h3 style={{ fontSize: 13, fontWeight: 700, flex: 1, lineHeight: 1.3 }}>{esc(t.fullTitle)}</h3>
          <button onClick={onClose} style={{ background: "none", border: "none", color: "#6B7280", fontSize: 16, cursor: "pointer" }}>✕</button>
        </div>
        <div style={{ padding: 12, display: "flex", flexDirection: "column", gap: 10 }}>
          <div>
            {row("Priority", t.priority, E.PRIO_COL[t.priority])}
            {row("Bucket", t.bucket.toUpperCase())}
            {row("Estimate", t.estStatus.replace("_", " "), t.estStatus === "estimated" ? "#4ade80" : t.estStatus === "partial" ? "#fbbf24" : "#8293AD")}
            {row("Type", t.typeName || "—")}
            {t.opId ? row("OP #", t.opId + (t.opStatus ? " · " + t.opStatus : ""), "#3B82F6") : null}
          </div>
          <div style={{ background: "#3B82F60A", border: "1px solid #3B82F620", borderRadius: 6, padding: "7px 8px", fontSize: 11 }}>
            <div style={{ fontWeight: 700, marginBottom: 2 }}>
              Dev {dh == null ? "—" : dh + "h"} + QA {qh == null ? "—" : qh + "h"}
              {total != null ? <span> = {total}h <span style={{ fontSize: 9, color: "#6B7280" }}>({dd + qd} hari kerja @ {wh}h)</span></span> : null}
            </div>
            {sched ? <div style={{ fontSize: 9, color: "#6B7280", lineHeight: 1.4 }}>📅 Dev: {sched.devStart} → {sched.devEnd} <span style={{ color: "#3B82F6" }}>· {esc(sched.devPersonName)}</span><br />📅 QA: {sched.qaStart} → {sched.qaEnd} <span style={{ color: "#22C55E" }}>· {esc(sched.qaPersonName)}</span></div>
              : <div style={{ fontSize: 9, color: "#6B7280" }}>Compute untuk lihat jadwal · cap={cap}</div>}
          </div>
          <div style={{ fontSize: 9, color: "#6B7280" }}>Impact {t.impact || "—"} (prioritas, tidak menambah effort) · estimasi jam dari overlay/OP estimatedTime</div>
        </div>
      </div>
    );
  }

  window.PlannerModule = window.PlannerModule || {};
  window.PlannerModule.PlannerPage = PlannerPage;
})();
