window.RoadmapV2Module = (function() {
  const RM_EST_KEY = "roadmap_op_estimate_v1";
  function rmIsEstimated(est) {
    if (!est) return false;
    const ov = est.override || {};
    return est.devHours != null || est.qaHours != null || ov.devHours != null || ov.qaHours != null;
  }
  function rmBuildEstimateCtx(wp, v, msDocs) {
    const doc = msDocs && msDocs[wp.id] || {};
    return {
      subject: v && v.subject || wp.subject || "",
      description: v && v.desc || String(wp.description || ""),
      area: doc.area || "",
      category: doc.category || "",
      typeName: v && v.opType || wp.typeName || ""
    };
  }
  async function rmPostEstimate(wpId, ctx, extSignal) {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 43e4);
    const onExtAbort = () => ctrl.abort();
    if (extSignal) {
      if (extSignal.aborted) ctrl.abort();
      else extSignal.addEventListener("abort", onExtAbort, { once: true });
    }
    try {
      const r = await fetch("/api/dashboard/estimate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: wpId, ...ctx }),
        signal: ctrl.signal
      });
      const d = await r.json();
      if (r.status === 429) {
        const e2 = new Error(d.error || "estimasi lain sedang berjalan");
        e2.is429 = true;
        throw e2;
      }
      if (!d.ok || !d.estimate) throw new Error(d.error || "estimasi gagal \u2014 output tak valid");
      const e = d.estimate;
      return {
        category: e.category || "",
        confidence: e.confidence || "low",
        devHours: e.devHours != null ? Number(e.devHours) : null,
        qaHours: e.qaHours != null ? Number(e.qaHours) : null,
        evidence: Array.isArray(e.evidence) ? e.evidence : [],
        analogs: Array.isArray(e.analogs) ? e.analogs : [],
        reasoning: e.reasoning || "",
        assumptions: Array.isArray(e.assumptions) ? e.assumptions : [],
        researchCited: Array.isArray(e.researchCited) ? e.researchCited : [],
        ts: Date.now()
      };
    } finally {
      clearTimeout(timer);
      if (extSignal) extSignal.removeEventListener("abort", onExtAbort);
    }
  }
  async function rmPersistEstimate(wpId, next) {
    try {
      const all = await window.loadRoadmapIDB(RM_EST_KEY) || {};
      if (next == null) {
        delete all[wpId];
      } else {
        const prev = all[wpId] || {};
        all[wpId] = { ...next, override: prev && prev.override || next.override || {} };
      }
      await window.saveRoadmapIDB(all, RM_EST_KEY);
      try {
        window.dispatchEvent(new CustomEvent("rm-estimate-updated", { detail: { id: String(wpId) } }));
      } catch (_) {
      }
    } catch (_) {
    }
  }
  const EstimatePanel = ({ wp, ctx, effortFb, testingFb, estWFb }) => {
    const [est, setEst] = React.useState(null);
    const [st, setSt] = React.useState(null);
    const [bulkRunning, setBulkRunning] = React.useState(() => !!(window.__rmBulkLast && window.__rmBulkLast.running));
    const loadedRef = React.useRef(false);
    React.useEffect(() => {
      const onProg = (e) => setBulkRunning(!!(e.detail && e.detail.running));
      window.addEventListener("rm-bulk-estimate-progress", onProg);
      return () => window.removeEventListener("rm-bulk-estimate-progress", onProg);
    }, []);
    const reload = React.useCallback(async () => {
      try {
        const all = await window.loadRoadmapIDB(RM_EST_KEY);
        if (all && all[wp.id]) setEst(all[wp.id]);
      } catch (_) {
      }
    }, [wp.id]);
    React.useEffect(() => {
      let dead = false;
      (async () => {
        if (!dead) await reload();
        loadedRef.current = true;
      })();
      return () => {
        dead = true;
      };
    }, [wp.id]);
    React.useEffect(() => {
      const onUpd = (e) => {
        if (e.detail && String(e.detail.id) === String(wp.id)) reload();
      };
      window.addEventListener("rm-estimate-updated", onUpd);
      return () => window.removeEventListener("rm-estimate-updated", onUpd);
    }, [wp.id, reload]);
    const persist = (next) => rmPersistEstimate(wp.id, next);
    const effHours = (() => {
      if (!est) return { dev: null, qa: null, src: null };
      const ov = est.override || {};
      return {
        dev: ov.devHours != null ? ov.devHours : est.devHours != null ? est.devHours : null,
        qa: ov.qaHours != null ? ov.qaHours : est.qaHours != null ? est.qaHours : null,
        src: ov.devHours != null || ov.qaHours != null ? "manual" : "ai"
      };
    })();
    const setOverride = (field, val) => setEst((cur) => {
      const num = val === "" || val == null ? null : Number(val);
      const next = { ...cur || {}, override: { ...cur && cur.override || {}, [field]: num != null && Number.isFinite(num) ? num : null } };
      persist(next);
      return next;
    });
    const run = async () => {
      if (st === "running") return;
      setSt("running");
      try {
        const next = await rmPostEstimate(wp.id, ctx);
        next.override = est && est.override || {};
        setEst(next);
        persist(next);
        setSt(null);
      } catch (e) {
        setSt(e.name === "AbortError" ? "timeout \u2014 estimasi terlalu lama (>7 menit)" : e.message || "gagal");
      }
    };
    const running = st === "running";
    const confColor = { high: "#22c55e", medium: "#f59e0b", low: "#ef4444" }[est && est.confidence] || "#64748b";
    const totalH = effHours.dev != null || effHours.qa != null ? (effHours.dev || 0) + (effHours.qa || 0) : null;
    const inp = { width: 54, background: "#0C1022", color: "#fff", border: "1px solid #2A3555", borderRadius: 4, padding: "2px 5px", fontSize: 11, outline: "none", fontFamily: "inherit" };
    return /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { display: "flex", flexDirection: "column", gap: 6, padding: "8px 10px", background: "#f59e0b0a", borderRadius: 6, border: "1px solid #f59e0b20", marginTop: 6 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("svg", { width: "16", height: "16", viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2", strokeLinecap: "round" }, /* @__PURE__ */ React.createElement("circle", { cx: "12", cy: "12", r: "10" }), /* @__PURE__ */ React.createElement("path", { d: "M12 6v6l4 2" })), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#e5e7eb" } }, "Estimate ", totalH != null ? `${totalH}j (${Math.ceil(totalH / 8)}h)` : ""), est && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 9, fontWeight: 700, color: confColor, border: `1px solid ${confColor}55`, borderRadius: 4, padding: "1px 5px" } }, est.category === "new" ? "baru" : est.category === "update" ? "update" : "?", " \xB7 ", est.confidence || "?")), !est && !running && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Belum diestimasi. Klik tombol untuk hitung dari repo real."), running && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#f59e0b" } }, "\u23F3 Hermes menganalisa repo BE+FE\u2026 (bisa 1-4 menit)"), typeof st === "string" && st !== "running" && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#ef4444" } }, "\u26A0 ", st), est && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, fontSize: 11, color: "#cbd5e1" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#8B93A7" } }, "Dev"), /* @__PURE__ */ React.createElement("input", { type: "number", min: "0", value: effHours.dev != null ? effHours.dev : "", placeholder: est.devHours != null ? String(est.devHours) : "\u2014", onChange: (e) => setOverride("devHours", e.target.value), style: inp }), /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b" } }, "jam"), /* @__PURE__ */ React.createElement("span", { style: { color: "#8B93A7", marginLeft: 4 } }, "QA"), /* @__PURE__ */ React.createElement("input", { type: "number", min: "0", value: effHours.qa != null ? effHours.qa : "", placeholder: est.qaHours != null ? String(est.qaHours) : "\u2014", onChange: (e) => setOverride("qaHours", e.target.value), style: inp }), /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b" } }, "jam"), effHours.src === "manual" && /* @__PURE__ */ React.createElement("span", { title: "di-override manual", style: { fontSize: 9, color: "#f59e0b", fontWeight: 700 } }, "\u270E manual")), est.reasoning && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#94a3b8", lineHeight: 1.4 } }, est.reasoning), !!(est.evidence && est.evidence.length) && /* @__PURE__ */ React.createElement("details", { style: { fontSize: 10 } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", color: "#3b82f6" } }, "Evidence (", est.evidence.length, " file)"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 2, marginTop: 3 } }, est.evidence.map((ev, i) => /* @__PURE__ */ React.createElement("code", { key: i, style: { color: "#8B93A7", fontSize: 9, wordBreak: "break-all" } }, ev)))), !!(est.assumptions && est.assumptions.length) && /* @__PURE__ */ React.createElement("details", { style: { fontSize: 10 } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", color: "#a78bfa" } }, "Asumsi (", est.assumptions.length, ")"), /* @__PURE__ */ React.createElement("ul", { style: { margin: "3px 0 0 14px", padding: 0, color: "#8B93A7", fontSize: 9 } }, est.assumptions.map((a, i) => /* @__PURE__ */ React.createElement("li", { key: i }, a)))), !!(est.researchCited && est.researchCited.length) && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#64748b" } }, "Sumber: ", est.researchCited.map((u, i) => /* @__PURE__ */ React.createElement("a", { key: i, href: u, target: "_blank", rel: "noreferrer", style: { color: "#3b82f6", marginRight: 6 } }, "[", i + 1, "]"))), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#475569" } }, "Draft AI \xB7 ", est.ts ? new Date(est.ts).toLocaleString() : "")), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: run, disabled: running || bulkRunning, title: bulkRunning ? "Bulk estimate sedang berjalan \u2014 tunggu selesai" : "", style: { alignSelf: "flex-start", background: running || bulkRunning ? "#1e293b" : "transparent", color: running || bulkRunning ? "#64748b" : "#f59e0b", border: "1px solid #f59e0b", borderRadius: 5, padding: "3px 11px", fontSize: 10, fontWeight: 700, cursor: running || bulkRunning ? "default" : "pointer" } }, running ? "Menghitung\u2026" : bulkRunning ? "Bulk jalan\u2026" : est ? "\u26A1 Estimasi ulang" : "\u26A1 Estimasi (AI)"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#475569" } }, "Fallback H/M/L: Dev ", effortFb, "w \xB7 QA ", testingFb, "w = ", estWFb, "w"));
  };
  const RM_AUTO_KEY = "roadmap_autoschedule_v1";
  const RM_ANCHOR_KEY = "roadmap_version_anchor_v1";
  const RM_TARGET_KEY = "roadmap_version_target_v1";
  function rmWpToSchedTask(wp, v, estEntry) {
    const PE = window.PlannerEngine;
    const est = estEntry || {};
    const ov = est.override || {};
    const presetDev = PE ? PE.PRESET_DEV_H : { L: 16, M: 40, H: 80 };
    const presetQa = PE ? PE.PRESET_QA_H : { H: 40, M: 24, L: 8 };
    const devH = ov.devHours != null ? Number(ov.devHours) : est.devHours != null ? Number(est.devHours) : v.effort && presetDev[v.effort] != null ? presetDev[v.effort] : null;
    const qaH = ov.qaHours != null ? Number(ov.qaHours) : est.qaHours != null ? Number(est.qaHours) : v.testing && presetQa[v.testing] != null ? presetQa[v.testing] : null;
    return {
      id: "op-" + wp.id,
      wpId: String(wp.id),
      status: v.status || "backlog",
      priority: v.prio || "P2",
      // BUG FIX (2026-10-22): PlannerEngine.orderCmp → bucketRankOf(t) baca t.bucket (now=0,next=1,...).
      // Tanpa bucket, semua task jatuh ke rank default 2 → urutan Now/Next diabaikan, scheduler loncat.
      bucket: v.status || "backlog",
      impact: v.impact || "",
      effort: v.effort || "",
      testing: v.testing || "",
      devHours: devH,
      qaHours: qaH,
      dependency: null
    };
  }
  const RMG_MON = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  function rmgParseISO(s) {
    return /* @__PURE__ */ new Date(s + "T00:00:00Z");
  }
  function rmgFmtD(s) {
    const d = rmgParseISO(s);
    return d.getUTCDate() + " " + RMG_MON[d.getUTCMonth()];
  }
  function rmgWeeksInMonth(y, m) {
    return Math.ceil(new Date(Date.UTC(y, m + 1, 0)).getUTCDate() / 7);
  }
  function rmgMonthsSpan(fromISO, toISO) {
    const f = rmgParseISO(fromISO);
    let y = f.getUTCFullYear(), m = f.getUTCMonth();
    const t = rmgParseISO(toISO), ey = t.getUTCFullYear(), em = t.getUTCMonth(), out = [];
    let g = 0;
    while ((y < ey || y === ey && m <= em) && g++ < 60) {
      out.push({ y, m });
      m++;
      if (m > 11) {
        m = 0;
        y++;
      }
    }
    return out;
  }
  function rmgDateToX(months, s, WK) {
    const d = rmgParseISO(s), dy = d.getUTCFullYear(), dm = d.getUTCMonth(), dd = d.getUTCDate();
    let x = 0;
    for (let i = 0; i < months.length; i++) {
      const mw = rmgWeeksInMonth(months[i].y, months[i].m);
      if (months[i].y === dy && months[i].m === dm) return x + (dd - 1) / 7 * WK;
      x += mw * WK;
    }
    return x;
  }
  function RmAutoGantt({ rows, autoResult, dropped, showGhost, anchorISO }) {
    const WK = 44, MINM = 4, MAXM = 36;
    const scrollRef = React.useRef(null);
    const winStart = anchorISO.slice(0, 8) + "01";
    const wEnd = new Date(rmgParseISO(winStart));
    wEnd.setUTCMonth(wEnd.getUTCMonth() + MAXM);
    const winEnd = wEnd.toISOString().slice(0, 10);
    const inWin = (iso) => iso && iso >= winStart && iso <= winEnd;
    let minISO = anchorISO, maxEnd = anchorISO, any = false;
    rows.forEach((t) => {
      const r = !dropped.has(String(t.id)) ? autoResult[String(t.id)] : null;
      const manualInWin = inWin(t.startDate) && inWin(t.dueDate);
      const s = manualInWin ? t.startDate : r && inWin(r.devStart) ? r.devStart : null;
      const e = manualInWin ? t.dueDate : r && inWin(r.qaEnd) ? r.qaEnd : null;
      if (inWin(s)) {
        any = true;
        if (s < minISO) minISO = s;
      }
      if (inWin(e)) {
        any = true;
        if (e > maxEnd) maxEnd = e;
      }
    });
    if (!any) {
      const d = new Date(rmgParseISO(anchorISO).getTime() + 75 * 864e5);
      maxEnd = d.toISOString().slice(0, 10);
    }
    if (maxEnd > winEnd) maxEnd = winEnd;
    let months = rmgMonthsSpan(minISO.slice(0, 8) + "01", maxEnd);
    if (months.length < MINM) {
      let last = months[months.length - 1] || { y: 2026, m: 9 }, y = last.y, m = last.m;
      while (months.length < MINM) {
        m++;
        if (m > 11) {
          m = 0;
          y++;
        }
        months.push({ y, m });
      }
    }
    if (months.length > MAXM) months = months.slice(0, MAXM);
    const tlW = months.reduce((a, mo) => a + rmgWeeksInMonth(mo.y, mo.m) * WK, 0);
    const ax = rmgDateToX(months, anchorISO, WK);
    const todayISO = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
    const todayX = rmgDateToX(months, todayISO, WK);
    const L = 300;
    const bar = (cls, x1, x2, label, title, extra) => {
      const w = Math.max(12, x2 - x1 + WK * 0.5);
      return React.createElement("div", { title, style: Object.assign({ position: "absolute", left: x1, width: w, borderRadius: 5, display: "flex", alignItems: "center", overflow: "hidden" }, extra) }, label ? React.createElement("b", { style: { fontSize: 7, color: "#fff", padding: "0 3px", fontWeight: 700, whiteSpace: "nowrap" } }, label) : null);
    };
    const gridBg = { backgroundImage: "linear-gradient(to right,#121c29 1px,transparent 1px)", backgroundSize: WK + "px 100%", backgroundRepeat: "repeat-x" };
    const vlines = [React.createElement("div", { key: "a", style: { position: "absolute", left: ax, top: 0, bottom: 0, width: 2, background: "#f59e0b", zIndex: 4, pointerEvents: "none" } }), todayX >= 0 && todayX <= tlW ? React.createElement("div", { key: "t", style: { position: "absolute", left: todayX, top: 0, bottom: 0, width: 2, background: "#ef4444", zIndex: 5, pointerEvents: "none" } }) : null];
    const rowEls = [];
    rows.forEach((t) => {
      const wpId = String(t.id);
      const r = !dropped.has(wpId) ? autoResult[wpId] : null;
      const hasManual = !!(t.startDate && t.dueDate && inWin(t.startDate) && inWin(t.dueDate));
      const hasAuto = !!r;
      const cells = [];
      cells.push(React.createElement(
        "div",
        { style: Object.assign({ position: "relative", width: tlW, height: 26, flex: "0 0 auto", borderLeft: "1px solid #1e293b" }, gridBg) },
        hasManual ? bar("m", rmgDateToX(months, t.startDate, WK), rmgDateToX(months, t.dueDate, WK), "\u270B " + rmgFmtD(t.startDate), "MANUAL " + rmgFmtD(t.startDate) + "\u2192" + rmgFmtD(t.dueDate), { background: "#3b82f6", height: 10, top: 4 }) : hasAuto ? bar("a", rmgDateToX(months, r.devStart, WK), rmgDateToX(months, r.devEnd, WK), "\u26A1 " + rmgFmtD(r.devStart), "AUTO " + rmgFmtD(r.devStart) + "\u2192" + rmgFmtD(r.qaEnd), { background: "#1e3a8a", backgroundImage: "repeating-linear-gradient(45deg,#60a5fa 0,#60a5fa 3px,transparent 3px,transparent 7px)", border: "1px solid #60a5fa", height: 10, top: 4 }) : null,
        hasAuto && !hasManual && r.qaEnd && t.qaHours > 0 ? bar("aq", rmgDateToX(months, r.qaStart, WK), rmgDateToX(months, r.qaEnd, WK), "QA", "AUTO qa", { background: "#14532d", backgroundImage: "repeating-linear-gradient(45deg,#4ade80 0,#4ade80 3px,transparent 3px,transparent 7px)", border: "1px solid #4ade80", height: 8, top: 15 }) : null,
        vlines
      ));
      rowEls.push(React.createElement(
        "div",
        { key: wpId, style: { display: "flex", alignItems: "stretch", borderBottom: "1px solid #0f172a" } },
        React.createElement("div", { title: t.subject, style: { width: L, flex: "0 0 " + L + "px", padding: "5px 10px", fontSize: 11, color: "#e2e8f0", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", position: "sticky", left: 0, background: "#0B0F15", zIndex: 2, borderRight: "1px solid #1e293b" } }, "#" + t.id + " " + t.subject),
        cells
      ));
      if (hasManual && hasAuto && showGhost) {
        const delta = Math.round((rmgParseISO(r.qaEnd) - rmgParseISO(t.dueDate)) / 864e5);
        const dtxt = delta !== 0 ? "(" + (delta > 0 ? "+" : "") + delta + "h vs manual)" : "(sama)";
        rowEls.push(React.createElement(
          "div",
          { key: wpId + "g", style: { display: "flex", alignItems: "stretch", borderBottom: "1px solid #0f172a" } },
          React.createElement("div", { style: { width: L, flex: "0 0 " + L + "px", padding: "2px 10px 4px 24px", fontSize: 8, color: "#64748b", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis", position: "sticky", left: 0, background: "#0B0F15", zIndex: 2, borderRight: "1px solid #1e293b" } }, "\u21B3 usulan auto: " + rmgFmtD(r.devStart) + " \u2192 " + rmgFmtD(r.qaEnd) + " ", React.createElement("span", { style: { color: delta !== 0 ? "#fbbf24" : "#22c55e" } }, dtxt)),
          React.createElement(
            "div",
            { style: Object.assign({ position: "relative", width: tlW, height: 20, flex: "0 0 auto", borderLeft: "1px solid #1e293b" }, gridBg) },
            bar("a", rmgDateToX(months, r.devStart, WK), rmgDateToX(months, r.devEnd, WK), "\u26A1 " + rmgFmtD(r.devStart), "USULAN AUTO dev", { background: "#1e3a8a", backgroundImage: "repeating-linear-gradient(45deg,#60a5fa 0,#60a5fa 3px,transparent 3px,transparent 7px)", border: "1px solid #60a5fa", height: 9, top: 3 }),
            r.qaEnd && t.qaHours > 0 ? bar("aq", rmgDateToX(months, r.qaStart, WK), rmgDateToX(months, r.qaEnd, WK), "QA", "USULAN AUTO qa", { background: "#14532d", backgroundImage: "repeating-linear-gradient(45deg,#4ade80 0,#4ade80 3px,transparent 3px,transparent 7px)", border: "1px solid #4ade80", height: 8, top: 11 }) : null,
            vlines
          )
        ));
      }
    });
    const mhead = months.map((mo, i) => React.createElement(
      "div",
      { key: i, style: { width: rmgWeeksInMonth(mo.y, mo.m) * WK, flex: "0 0 auto", borderLeft: "1px solid #1e293b" } },
      React.createElement("div", { style: { fontSize: 9, fontWeight: 800, color: "#94a3b8", padding: "2px 0 3px", borderBottom: "1px solid #1e293b", textAlign: "center" } }, RMG_MON[mo.m] + " " + mo.y),
      React.createElement("div", { style: { display: "flex" } }, Array.from({ length: rmgWeeksInMonth(mo.y, mo.m) }, (_, k) => React.createElement("div", { key: k, style: { width: WK, fontSize: 8, color: "#475569", textAlign: "center", borderLeft: "1px solid #16202e", padding: "2px 0" } }, "W" + (k + 1))))
    ));
    return React.createElement(
      "div",
      { style: { margin: "10px 24px 4px", border: "1px solid #1e293b", borderRadius: 10, overflow: "hidden", background: "#0B0F15" } },
      React.createElement(
        "div",
        { style: { display: "flex", alignItems: "center", gap: 14, padding: "7px 12px", background: "#111827", fontSize: 11, color: "#94a3b8", flexWrap: "wrap" } },
        React.createElement("b", { style: { color: "#e2e8f0" } }, "Timeline multi-bulan"),
        React.createElement("span", null, "\u2194 scroll horizontal \xB7 " + months.length + " bulan (" + RMG_MON[months[0].m] + " " + months[0].y + " \u2013 " + RMG_MON[months[months.length - 1].m] + " " + months[months.length - 1].y + ")"),
        React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4 } }, React.createElement("i", { style: { display: "inline-block", width: 16, height: 9, borderRadius: 4, background: "#3b82f6" } }), "manual"),
        React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 4 } }, React.createElement("i", { style: { display: "inline-block", width: 16, height: 9, borderRadius: 4, background: "#1e3a8a", backgroundImage: "repeating-linear-gradient(45deg,#60a5fa 0,#60a5fa 2px,transparent 2px,transparent 4px)", border: "1px solid #60a5fa" } }), "auto")
      ),
      React.createElement(
        "div",
        { ref: scrollRef, style: { overflowX: "auto", overflowY: "hidden", maxHeight: "40vh" } },
        React.createElement(
          "div",
          { style: { display: "inline-block", minWidth: "100%" } },
          React.createElement(
            "div",
            { style: { display: "flex", alignItems: "stretch", position: "sticky", top: 0, zIndex: 3, background: "#0B0F15", borderBottom: "1px solid #1e293b" } },
            React.createElement("div", { style: { width: L, flex: "0 0 " + L + "px", padding: "4px 10px", fontSize: 10, fontWeight: 700, color: "#e5e7eb", position: "sticky", left: 0, background: "#0B0F15", zIndex: 4, borderRight: "1px solid #1e293b", display: "flex", alignItems: "flex-end" } }, "Task"),
            React.createElement("div", { style: { display: "flex" } }, mhead)
          ),
          rowEls
        )
      )
    );
  }
  const RM_CATEGORY_DEFAULTS = [
    { slug: "superadmin", name: "SuperAdmin Global Company Access", tier: "primary" },
    { slug: "export", name: "Advanced Offline Export Suite", tier: "primary" },
    { slug: "release", name: "Release Engineering", tier: "primary" },
    { slug: "sales", name: "Sales Module & Leads", tier: "primary" },
    { slug: "conversation", name: "Conversation & Inbox Experience", tier: "primary" },
    { slug: "ticket", name: "Ticketing & Post-Sales Flow", tier: "primary" },
    { slug: "channels", name: "Channel Expansion & WhatsApp Web", tier: "primary" },
    { slug: "broadcast", name: "Broadcast & Anti-Spam Engine", tier: "primary" },
    { slug: "analytics", name: "Analytics & Reporting", tier: "primary" },
    { slug: "ai", name: "AI & Automation", tier: "primary" },
    { slug: "notification", name: "Notification Service", tier: "primary" },
    { slug: "widget", name: "Widget Platform", tier: "primary" },
    { slug: "setting", name: "Settings & Onboarding", tier: "primary" },
    { slug: "growth", name: "Growth, GTM & Demo Readiness", tier: "primary" },
    { slug: "auth", name: "Auth & Subscription", tier: "primary" },
    { slug: "infra", name: "Infra, Performance & Security", tier: "supporting" },
    { slug: "billing", name: "Fraud", tier: "supporting" },
    { slug: "stab", name: "Production Stabilization", tier: "supporting" },
    { slug: "ops", name: "Ops, QA & BAU", tier: "supporting" }
  ];
  function mergeCategoryVocab(cfgVocab, removedSlugs) {
    const removed = new Set(removedSlugs || []);
    const cfg = (cfgVocab || []).filter((c) => c && c.slug);
    const cfgSlugs = new Set(cfg.map((c) => c.slug));
    const out = [];
    RM_CATEGORY_DEFAULTS.forEach((c) => {
      if (removed.has(c.slug) && !cfgSlugs.has(c.slug)) return;
      out.push({ ...c });
    });
    cfg.forEach((c) => {
      const norm = { slug: c.slug, name: c.name || c.slug, tier: c.tier === "supporting" ? "supporting" : "primary" };
      const i = out.findIndex((x) => x.slug === c.slug);
      if (i >= 0) out[i] = { ...out[i], ...norm };
      else out.push(norm);
    });
    return out;
  }
  function slugifyCategory(name) {
    return String(name || "").toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "") || "cat";
  }
  function categoryMeta(slug, vocab) {
    return (vocab || RM_CATEGORY_DEFAULTS).find((c) => c.slug === slug) || null;
  }
  const RM_CAT_COLOR = { primary: "#6c8cff", supporting: "#94a3b8" };
  function categoryColor(slug, vocab) {
    const m = categoryMeta(slug, vocab);
    return m ? RM_CAT_COLOR[m.tier] : "#64748b";
  }
  const RM_CAT_RULES = [
    // Meeting = aktivitas operasional (Ops/BAU). Prefix "Meeting"/"[Meeting]" di judul menang atas
    // SEMUA rule domain (termasuk stab/release/conversation/channels) yang menyedot via kata kunci
    // di isi judul meeting (mis. "[Meeting] ... bad decrypt" bukan incident, itu brainstorm).
    ["ops", /^\s*\[?\s*meeting\b/i],
    // Auth & Subscription (slug 'auth'): prefix bracket auth/subscription/billing/setting/infra di
    // judul → kategori auth. Taruh SEBELUM stab (yang ^\[...auth...) agar [auth]/[setting] menang.
    // [fraud] → slug 'billing' (kini bernama "Fraud"), dicek lebih dulu agar tak tertelan rule auth.
    ["billing", /^\s*\[\s*fraud\s*\]/i],
    ["auth", /^\s*\[\s*(?:auth|subscription|subs|billing|setting|infra)\s*\]/i],
    ["stab", /^\[(?:[^\]]*service|auth|redash|webhook|compass|mongodb|nestjs|rabbit|grpc|fastify|api[ -]?gateway|auth-failures|mongodb-timeout|webhook-delivery|widget-settings)|occurrence|oomkilled|oom killed|memory leak|network ?timeout|root cause|investigasi|v2\.8\.[0-9] regression|regression:|degraded channel|silently drops|bad decrypt/i],
    ["ops", /template-tmp|rules to create|adjusting regression/i],
    ["infra", /cicd|ci\/cd/i],
    ["superadmin", /superadmin|super admin|global company/i],
    ["export", /advance export|advanced offline export|export row-level|row-level collection|column registry|sap template|zero-impact sync/i],
    ["infra", /public api|api platform|api gateway|tenant isolation|api versioning|chat tools api/i],
    ["release", /release|deploy|branch v|align repo|realign|remove legacy|set v2 as default|version v2|v2\.[0-9]|mapping automation|sprint planing|sprint planning|tech(nical)? analysis|grooming|workflow .*qa|uiux.*qa|ui\/ux \+ qa|qa flow|qa product meeting/i],
    ["growth", /\bgtm\b|marketing|demo form|kandidat|weekly demo|email blast|research strategy/i],
    ["sales", /sales|leads?\b|prospect/i],
    ["broadcast", /broadcast|re-broadcast|email blast/i],
    ["channels", /whatsapp|whatsmeow|baileys|telegram|shopee|tiktok|wapi|\bwag\b|instagram|messenger|channel|saluran|outbound|outbond|call log|call history|history[- ]sync|phone number|chat import|account pool|rotation|edit & delete|lion parcel|\bawb\b/i],
    ["notification", /notification|notifikasi|\bnotif\b|reminder (missing|interaction)/i],
    ["ai", /auto[- ]?(tagging|reply|assign|closure|follow|pull|split)|automation|chat bot|ai summary|email summary|summary report|3x broadcast/i],
    ["widget", /\bwidget\b|faq|landing|loading stage/i],
    ["infra", /mongodb|mongo\b|rmq|rabbitmq|kubernetes|k8s|eks\b|cluster|node group|gateway|horizontal|topology|read preference|index|database|migrasi|selfhosted|self-hosted|performance|stability|cloudflare|auth|rbac|roles?|security|hijack|socket|websocket|\bses\b|dns|ses |connection|reconnect/i],
    ["analytics", /analityc|analytic|statistic|laporan|report|\bmuv\b|unique (inbound )?client|ketanggapan|responsiveness|chart|kpi|dashboard/i],
    ["ticket", /ticket|tiket/i],
    ["conversation", /conversation|inbox|global search|contact|bubble|room|notes?|mention|collaborator|drawer|mobile|photo|name and photo/i],
    ["billing", /subscription|\bsubs\b|payment|qris|invoice|voucher|top ?up|billing|e-wallet|ewallet|\btoken\b|pricing|cost simulation|fraud|npwp|add-on/i],
    ["setting", /simplicity settings|wizard|onboarding|guidance|sidebar|menu state|navigation|preferensi|preference|setting redesign/i],
    ["ops", /test|testing|test case|create test|create acceptance|verifikasi|re ?check|recheck|check fixed|create automation|tcl|list todo|list fixed|monitoring number|response console|setup mac|sosialisasi|diskusi|gathering|brainstorm|meeting|daily|weekly|sprint|presentation|presentasi|brief|documentation|manual|tutorial|user guide|guide book|research|audit|monitoring|setup|access|draft/i]
  ];
  function suggestCategory(title, desc) {
    const s = ((title || "") + " " + (desc || "")).toLowerCase();
    for (let i = 0; i < RM_CAT_RULES.length; i++) if (RM_CAT_RULES[i][1].test(s)) return RM_CAT_RULES[i][0];
    return "ops";
  }
  if (typeof window !== "undefined") {
    window.RM_CATEGORY_DEFAULTS = RM_CATEGORY_DEFAULTS;
    window.rmSuggestCategory = suggestCategory;
    window.rmMergeCategoryVocab = mergeCategoryVocab;
  }
  function RoadmapDropdown({ value, options, colorMap, w, radius, onChange }) {
    const [open, setOpen] = React.useState(false);
    const [pos, setPos] = React.useState(null);
    const ref = React.useRef(null);
    const menuRef = React.useRef(null);
    const measure = React.useCallback(() => {
      const el = ref.current;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const MENU_H = Math.min(260, options.length * 30 + 8);
      const below = window.innerHeight - r.bottom;
      const up = below < MENU_H + 8 && r.top > below;
      setPos({ left: r.left, top: up ? r.top - 4 : r.bottom + 4, up, w: r.width });
    }, [options.length]);
    React.useEffect(() => {
      if (!open) {
        setPos(null);
        return;
      }
      measure();
      const close = (e) => {
        if (ref.current && ref.current.contains(e.target)) return;
        if (menuRef.current && menuRef.current.contains(e.target)) return;
        setOpen(false);
      };
      const onScrollResize = () => measure();
      document.addEventListener("mousedown", close);
      window.addEventListener("scroll", onScrollResize, true);
      window.addEventListener("resize", onScrollResize);
      return () => {
        document.removeEventListener("mousedown", close);
        window.removeEventListener("scroll", onScrollResize, true);
        window.removeEventListener("resize", onScrollResize);
      };
    }, [open, measure]);
    const c = colorMap[value] || "#94a3b8";
    const menu = open && pos ? ReactDOM.createPortal(
      /* @__PURE__ */ React.createElement("div", { ref: menuRef, style: { position: "fixed", left: pos.left, top: pos.top, transform: pos.up ? "translateY(-100%)" : "none", zIndex: 9100, minWidth: Math.max(90, pos.w), background: "#111827", border: "1px solid #263244", borderRadius: 6, overflow: "hidden", boxShadow: "0 10px 30px rgba(0,0,0,0.6)", maxHeight: 260, overflowY: "auto" } }, options.map((o) => /* @__PURE__ */ React.createElement(
        "div",
        {
          key: o,
          onClick: (e) => {
            e.stopPropagation();
            onChange(o);
            setOpen(false);
          },
          onMouseEnter: (e) => e.currentTarget.style.background = "#1e293b",
          onMouseLeave: (e) => e.currentTarget.style.background = "transparent",
          style: { padding: "6px 10px", fontSize: 10, fontWeight: 700, color: colorMap[o] || "#cbd5e1", cursor: "pointer", whiteSpace: "nowrap", textAlign: "center" }
        },
        o
      ))),
      document.body
    ) : null;
    return /* @__PURE__ */ React.createElement("div", { ref, style: { width: w, flexShrink: 0, display: "flex", alignItems: "center", position: "relative" } }, /* @__PURE__ */ React.createElement(
      "span",
      {
        onClick: (e) => {
          e.stopPropagation();
          setOpen((o) => !o);
        },
        style: { display: "flex", width: "100%", boxSizing: "border-box", alignItems: "center", justifyContent: "center", cursor: "pointer", padding: radius >= 12 ? "5px 8px" : "5px 6px", background: c + "20", borderRadius: radius, fontSize: 9, fontWeight: 700, color: c, whiteSpace: "nowrap" }
      },
      value
    ), menu);
  }
  const MS_FORM_INIT = { title: "", desc: "", area: "", category: "", categoryTouched: false, prio: "P2", typeName: "Milestone", docs: [], checkResult: null, checking: false };
  function AddMilestoneModal({ vocab, opTypes, onClose, onCreate, onOpenCatMgr }) {
    const [msForm, setMsForm] = React.useState(MS_FORM_INIT);
    const [msState, setMsState] = React.useState({ saving: false, error: "" });
    const [msDocDraft, setMsDocDraft] = React.useState({ label: "", ref: "", note: "" });
    const addMsDoc = () => {
      const ref = msDocDraft.ref.trim(), label = msDocDraft.label.trim();
      if (!ref && !label) return;
      setMsForm((f) => ({ ...f, docs: [...f.docs, { label: label || ref, ref, note: msDocDraft.note.trim() }] }));
      setMsDocDraft({ label: "", ref: "", note: "" });
    };
    const removeMsDoc = (i) => setMsForm((f) => ({ ...f, docs: f.docs.filter((_, j) => j !== i) }));
    const submit = async () => {
      if (!msForm.title.trim() || msState.saving) return;
      setMsState({ saving: true, error: "" });
      const err = await onCreate(msForm);
      if (err) setMsState({ saving: false, error: err });
      else onClose();
    };
    return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 9e3, display: "flex", alignItems: "center", justifyContent: "center" }, onClick: (e) => {
      if (e.target === e.currentTarget) onClose();
    } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#121820", border: "1.5px solid #3B82F6", borderRadius: 10, padding: "16px 18px", width: 520, maxHeight: "80vh", display: "flex", flexDirection: "column", gap: 10, boxShadow: "0 10px 40px rgba(0,0,0,.6)", overflow: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#E6EAF1", fontSize: 15, fontWeight: 700 } }, "New Milestone"), /* @__PURE__ */ React.createElement("span", { onClick: onClose, style: { cursor: "pointer", fontSize: 18, color: "#64748b" } }, "\u2715")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b", lineHeight: 1.4 } }, "1 request \u2192 1 Milestone (dibuat sebagai ", /* @__PURE__ */ React.createElement("b", { style: { color: "#a78bfa" } }, "Epic"), " di OpenProject, agar bisa punya breakdown Feature). Submit \u2192 create di OP, lalu roadmap di-refresh. Dokumen pendukung disimpan lokal (analisa awal) \u2014 tidak dikirim ke OP."), /* @__PURE__ */ React.createElement("input", { value: msForm.title, onChange: (e) => setMsForm((f) => ({ ...f, title: e.target.value, checkResult: null, category: f.categoryTouched ? f.category : suggestCategory(e.target.value, f.desc) })), placeholder: "Judul milestone / request\u2026", style: { background: "#111827", color: "#e5e7eb", border: "1px solid #1e293b", borderRadius: 5, padding: "6px 9px", fontSize: 13, outline: "none", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("textarea", { value: msForm.desc, onChange: (e) => setMsForm((f) => ({ ...f, desc: e.target.value, category: f.categoryTouched ? f.category : suggestCategory(f.title, e.target.value) })), placeholder: "Deskripsi / konteks request\u2026", rows: 3, style: { background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 5, padding: "6px 9px", fontSize: 11, outline: "none", resize: "vertical", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, display: "flex", flexDirection: "column", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "Kategori ", !msForm.categoryTouched && msForm.category && /* @__PURE__ */ React.createElement("span", { style: { color: "#6c8cff", fontWeight: 700 } }, "\xB7 disarankan")), /* @__PURE__ */ React.createElement("select", { value: msForm.category, onChange: (e) => setMsForm((f) => ({ ...f, category: e.target.value, categoryTouched: true })), style: { background: "#111827", color: msForm.category ? categoryColor(msForm.category, vocab) : "#64748b", border: "1px solid " + (msForm.categoryTouched ? "#1e293b" : "#6c8cff55"), borderRadius: 4, padding: "4px 7px", fontSize: 11, outline: "none", fontWeight: 600 } }, /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 pilih kategori \u2014"), (vocab || []).map((c) => /* @__PURE__ */ React.createElement("option", { key: c.slug, value: c.slug }, c.name, c.tier === "supporting" ? " (support)" : ""))), /* @__PURE__ */ React.createElement("span", { onClick: () => onOpenCatMgr(), style: { fontSize: 9, color: "#3b82f6", cursor: "pointer", alignSelf: "flex-start" } }, "\uFF0B kategori baru")), /* @__PURE__ */ React.createElement("div", { style: { width: 120, display: "flex", flexDirection: "column", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "Type (OP)"), /* @__PURE__ */ React.createElement("select", { value: msForm.typeName, onChange: (e) => setMsForm((f) => ({ ...f, typeName: e.target.value })), style: { background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 4, padding: "4px 7px", fontSize: 11, outline: "none" } }, (opTypes && opTypes.length ? opTypes.map((t) => t.name) : ["Milestone", "Epic", "Feature", "Task", "User story", "Bug"]).map((tn) => /* @__PURE__ */ React.createElement("option", { key: tn, value: tn }, tn)))), /* @__PURE__ */ React.createElement("div", { style: { width: 80, display: "flex", flexDirection: "column", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "Priority"), /* @__PURE__ */ React.createElement("select", { value: msForm.prio, onChange: (e) => setMsForm((f) => ({ ...f, prio: e.target.value })), style: { background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 4, padding: "4px 7px", fontSize: 11, outline: "none" } }, ["P0", "P1", "P2", "P3"].map((p) => /* @__PURE__ */ React.createElement("option", { key: p, value: p }, p))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 5, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "#f59e0b" } }, "Dokumen Pendukung ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 400, color: "#64748b", fontSize: 9 } }, "(lokal \xB7 analisa awal)")), msForm.docs.map((dc, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "#cbd5e1", background: "#111827", borderRadius: 4, padding: "4px 7px" } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, flexShrink: 0 } }, dc.label), dc.ref && /* @__PURE__ */ React.createElement("span", { style: { color: "#3b82f6", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, dc.ref), dc.note && /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, "\xB7 ", dc.note), /* @__PURE__ */ React.createElement("span", { onClick: () => removeMsDoc(i), style: { marginLeft: "auto", cursor: "pointer", color: "#ef4444", flexShrink: 0 } }, "\u2715"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 5 } }, /* @__PURE__ */ React.createElement("input", { value: msDocDraft.label, onChange: (e) => setMsDocDraft((d) => ({ ...d, label: e.target.value })), placeholder: "Label", style: { width: 90, background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("input", { value: msDocDraft.ref, onChange: (e) => setMsDocDraft((d) => ({ ...d, ref: e.target.value })), placeholder: "Link / path file", style: { flex: 1, background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: addMsDoc, style: { background: "transparent", color: "#f59e0b", border: "1px solid #f59e0b", borderRadius: 4, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" } }, "+ Doc")), /* @__PURE__ */ React.createElement("input", { value: msDocDraft.note, onChange: (e) => setMsDocDraft((d) => ({ ...d, note: e.target.value })), placeholder: "Catatan (opsional)", style: { background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } })), msState.error && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#ef4444" } }, "\u26A0 ", msState.error), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, justifyContent: "flex-end", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b" } }, "\u2192 OpenProject (Milestone)"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: submit, disabled: !msForm.title.trim() || msState.saving, style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 6, padding: "6px 18px", fontSize: 11, fontWeight: 700, cursor: "pointer", opacity: !msForm.title.trim() || msState.saving ? 0.5 : 1 } }, msState.saving ? "Membuat\u2026" : "Create Milestone"))));
  }
  function CatManagerModal({ vocab, usage, focusAdd, onAdd, onRename, onTier, onDelete, onClose }) {
    const [catDraft, setCatDraft] = React.useState({ name: "", tier: "primary" });
    const [catDel, setCatDel] = React.useState(null);
    const tierSelStyle = { background: "#111827", color: "#cbd5e1", border: "1px solid #1e293b", borderRadius: 5, padding: "3px 6px", fontSize: 10, outline: "none", flexShrink: 0 };
    return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 9e3, display: "flex", alignItems: "center", justifyContent: "center" }, onClick: (e) => {
      if (e.target === e.currentTarget) onClose();
    } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#121820", border: "1.5px solid #3B82F6", borderRadius: 10, padding: "16px 18px", width: 560, maxHeight: "80vh", display: "flex", flexDirection: "column", gap: 10, boxShadow: "0 10px 40px rgba(0,0,0,.6)", overflow: "auto" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#E6EAF1", fontSize: 15, fontWeight: 700 } }, "Kelola Kategori"), /* @__PURE__ */ React.createElement("span", { onClick: onClose, style: { cursor: "pointer", fontSize: 18, color: "#64748b" } }, "\u2715")), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b", lineHeight: 1.4 } }, "Kategori bersifat ", /* @__PURE__ */ React.createElement("b", { style: { color: "#94a3b8" } }, "lokal"), " (tidak dikirim ke OP). Ubah nama / tier langsung di daftar, tambah baru di bawah, atau hapus (\u{1F5D1}). Task yang memakai kategori terhapus akan kembali ke saran otomatis."), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", background: "#0f172a", border: "1px solid #1e293b", borderRadius: 8, padding: 8 } }, /* @__PURE__ */ React.createElement(
      "input",
      {
        autoFocus: !!focusAdd,
        value: catDraft.name,
        onChange: (e) => setCatDraft((d) => ({ ...d, name: e.target.value })),
        onKeyDown: (e) => {
          if (e.key === "Enter") {
            onAdd(catDraft.name, catDraft.tier);
            setCatDraft({ name: "", tier: "primary" });
          }
        },
        placeholder: "Nama kategori baru\u2026",
        style: { flex: 1, background: "#111827", color: "#e5e7eb", border: "1px solid #1e293b", borderRadius: 5, padding: "5px 8px", fontSize: 11, outline: "none", fontFamily: "inherit" }
      }
    ), /* @__PURE__ */ React.createElement("select", { value: catDraft.tier, onChange: (e) => setCatDraft((d) => ({ ...d, tier: e.target.value })), style: tierSelStyle }, /* @__PURE__ */ React.createElement("option", { value: "primary" }, "primary"), /* @__PURE__ */ React.createElement("option", { value: "supporting" }, "supporting")), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          onAdd(catDraft.name, catDraft.tier);
          setCatDraft({ name: "", tier: "primary" });
        },
        disabled: !catDraft.name.trim(),
        style: { background: catDraft.name.trim() ? "#3b82f6" : "#1e293b", color: catDraft.name.trim() ? "#fff" : "#64748b", border: "none", borderRadius: 5, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: catDraft.name.trim() ? "pointer" : "default", whiteSpace: "nowrap" }
      },
      "+ Tambah"
    )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4 } }, (vocab || []).map((c) => /* @__PURE__ */ React.createElement("div", { key: c.slug, style: { display: "flex", alignItems: "center", gap: 8, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, padding: "5px 8px" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 8, height: 8, borderRadius: 99, background: RM_CAT_COLOR[c.tier] || "#64748b", flexShrink: 0 } }), /* @__PURE__ */ React.createElement(
      "input",
      {
        key: c.slug + "-name",
        defaultValue: c.name,
        onBlur: (e) => onRename(c.slug, e.target.value),
        title: "slug: " + c.slug + " (tidak berubah saat rename)",
        style: { flex: 1, minWidth: 0, background: "transparent", border: "1px solid transparent", borderRadius: 4, padding: "3px 6px", fontSize: 11, color: "#e5e7eb", outline: "none", fontFamily: "inherit" },
        onFocus: (e) => e.currentTarget.style.borderColor = "#2A3555",
        onBlurCapture: (e) => e.currentTarget.style.borderColor = "transparent"
      }
    ), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#475569", flexShrink: 0 } }, usage && usage[c.slug] || 0, " task"), /* @__PURE__ */ React.createElement("select", { value: ["primary", "supporting"].includes(c.tier) ? c.tier : "primary", onChange: (e) => onTier(c.slug, e.target.value), style: tierSelStyle }, !(c.tier === "primary" || c.tier === "supporting") && /* @__PURE__ */ React.createElement("option", { value: c.tier }, c.tier), /* @__PURE__ */ React.createElement("option", { value: "primary" }, "primary"), /* @__PURE__ */ React.createElement("option", { value: "supporting" }, "supporting")), catDel === c.slug ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#ef4444", flexShrink: 0 } }, "Hapus? ", usage && usage[c.slug] || 0, " task \u2192 saran otomatis"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
      onDelete(c.slug);
      setCatDel(null);
    }, style: { background: "#ef4444", color: "#fff", border: "none", borderRadius: 4, padding: "3px 8px", fontSize: 10, fontWeight: 700, cursor: "pointer", flexShrink: 0 } }, "Ya"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setCatDel(null), style: { background: "transparent", color: "#94a3b8", border: "1px solid #2A3555", borderRadius: 4, padding: "3px 8px", fontSize: 10, cursor: "pointer", flexShrink: 0 } }, "Batal")) : /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setCatDel(c.slug),
        title: "Hapus kategori",
        style: { background: "transparent", border: "none", color: "#ef4444", cursor: "pointer", fontSize: 12, flexShrink: 0, padding: "0 2px" }
      },
      "\u{1F5D1}"
    )))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onClose, style: { background: "#1e293b", color: "#cbd5e1", border: "1px solid #2A3555", borderRadius: 6, padding: "5px 14px", fontSize: 11, cursor: "pointer" } }, "Tutup"))));
  }
  const roadmapAddQ = { fn: null };
  const RM_MONTHS_ID = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
  const RM_Q_DOTS = ["#f59e0b", "#3b82f6", "#a78bfa", "#22c55e", "#06b6d4", "#ec4899", "#475569"];
  function nextQuarter(prev, usedDots) {
    const m = /Q([1-4])\s+(\d{4})/.exec(prev.label || "");
    let qn = m ? +m[1] : 1, yr = m ? +m[2] : (/* @__PURE__ */ new Date()).getFullYear();
    qn = qn % 4 + 1;
    if (qn === 1) yr += 1;
    const start = (qn - 1) * 3;
    const dot = RM_Q_DOTS.find((d) => !usedDots.includes(d)) || RM_Q_DOTS[(qn - 1) % RM_Q_DOTS.length];
    return { label: "Q" + qn + " " + yr, dot, months: [0, 1, 2].map((i) => RM_MONTHS_ID[start + i]) };
  }
  const VER_PALETTE = ["#f59e0b", "#ec4899", "#3b82f6", "#22c55e", "#a78bfa", "#06b6d4", "#ef4444", "#84cc16"];
  const verColor = (id) => {
    let h = 0;
    const s = String(id);
    for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
    return VER_PALETTE[h % VER_PALETTE.length];
  };
  function qlNorm(lk) {
    if (!lk) return null;
    if (Array.isArray(lk.versions)) return lk;
    const versions = lk.versionId != null ? [{ id: lk.versionId, name: lk.versionName || "v" + lk.versionId, color: verColor(lk.versionId) }] : [];
    const scope = lk.scope === "all" || !lk.scope ? { type: "all-months" } : { type: "weeks", weeks: lk.scope.weeks || [] };
    return { versions, scope };
  }
  const qlVerIds = (lk) => {
    const n = qlNorm(lk);
    return n ? n.versions.map((v) => v.id) : [];
  };
  const qlScopeLabel = (scope, months) => {
    if (!scope || scope.type === "all-months") return "all months";
    if (scope.type === "all-weeks") return "all weeks";
    if (scope.type === "months") return (scope.months || []).map((mi) => months[mi]).join(",");
    if (scope.type === "weeks") return "W" + (scope.weeks || []).join("");
    return "";
  };
  const qlKey = (qLabel, mi) => qLabel + "|" + mi;
  const qlGetMonth = (qLink, qLabel, mi) => qLink && (qLink[qlKey(qLabel, mi)] || qLink[qLabel]) || null;
  const qlQuarterUnion = (qLink, qLabel) => {
    const seen = /* @__PURE__ */ new Map();
    for (let mi = 0; mi < 3; mi++) {
      const n = qlNorm(qlGetMonth(qLink, qLabel, mi));
      if (n) {
        for (const v of n.versions) if (!seen.has(String(v.id))) seen.set(String(v.id), v);
      }
    }
    if (!seen.size) return null;
    return { versions: [...seen.values()], scope: { type: "all-months" } };
  };
  function qlWrite(qLink, qLabel, payload, fallbackMi) {
    const next = { ...qLink };
    delete next[qLabel];
    const put = (mi) => {
      next[qlKey(qLabel, mi)] = { versions: payload.versions, scope: payload.scope };
    };
    if (payload.scope && payload.scope.type === "all-months") {
      put(0);
      put(1);
      put(2);
    } else if (payload.scope && payload.scope.type === "months") {
      (payload.scope.months || []).forEach(put);
      if (!(payload.scope.months || []).length && fallbackMi != null) put(fallbackMi);
    } else if (fallbackMi != null) put(fallbackMi);
    else {
      put(0);
      put(1);
      put(2);
    }
    return next;
  }
  function qlClear(qLink, qLabel, mi) {
    const next = { ...qLink };
    if (mi != null) delete next[qlKey(qLabel, mi)];
    else {
      delete next[qlKey(qLabel, 0)];
      delete next[qlKey(qLabel, 1)];
      delete next[qlKey(qLabel, 2)];
    }
    delete next[qLabel];
    return next;
  }
  function VerDiamonds({ lk, size = 11 }) {
    const n = qlNorm(lk);
    if (!n || !n.versions.length) return null;
    const shown = n.versions.slice(0, 3), extra = n.versions.length - shown.length;
    return /* @__PURE__ */ React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 2 } }, shown.map((v) => /* @__PURE__ */ React.createElement("span", { key: v.id, title: v.name, style: { color: v.color, fontSize: size } }, "\u25C6")), extra > 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: size - 2, fontWeight: 700, color: "#94a3b8" } }, "+", extra));
  }
  function QLinkPopup({ x, y, qLabel, months, versions, current, activeMi, onClose, onLink, onUnlink }) {
    const cur = qlNorm(current);
    const [sel, setSel] = React.useState(cur ? cur.versions : []);
    const [scope, setScope] = React.useState(cur ? cur.scope : activeMi != null ? { type: "months", months: [activeMi] } : { type: "all-months" });
    const [search, setSearch] = React.useState("");
    const selIds = new Set(sel.map((v) => String(v.id)));
    const toggleVer = (v) => setSel((s) => selIds.has(String(v.id)) ? s.filter((x2) => String(x2.id) !== String(v.id)) : [...s, { id: v.id, name: v.name, color: verColor(v.id) }]);
    const filtered = (versions || []).filter((v) => !search.trim() || (v.name || "").toLowerCase().includes(search.trim().toLowerCase())).sort((a, b) => (a.name || "").localeCompare(b.name || "", void 0, { numeric: true, sensitivity: "base" }));
    const canLink = sel.length > 0 && (scope.type === "all-months" || scope.type === "all-weeks" || scope.type === "months" && (scope.months || []).length > 0 || scope.type === "weeks" && (scope.weeks || []).length > 0);
    const toggleIn = (key, val) => setScope((sc) => {
      const arr = sc[key] || [];
      return { ...sc, [key]: arr.includes(val) ? arr.filter((x2) => x2 !== val) : [...arr, val].sort() };
    });
    const scopeCard = (type, title, sub) => /* @__PURE__ */ React.createElement(
      "div",
      {
        onClick: () => setScope((sc) => sc.type === type ? sc : { type, ...type === "months" ? { months: [] } : type === "weeks" ? { weeks: [] } : {} }),
        style: { display: "flex", alignItems: "flex-start", gap: 8, padding: "7px 10px", cursor: "pointer", borderRadius: 6, border: "1px solid " + (scope.type === type ? "#3b82f6" : "#263244"), background: scope.type === type ? "#3b82f615" : "transparent", marginBottom: 4 }
      },
      /* @__PURE__ */ React.createElement("div", { style: { width: 13, height: 13, flexShrink: 0, marginTop: 1, borderRadius: 7, border: "2px solid " + (scope.type === type ? "#3b82f6" : "#475569"), background: scope.type === type ? "#3b82f6" : "transparent" } }),
      /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 600, color: scope.type === type ? "#dbeafe" : "#f1f5f9" } }, title), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#64748b", marginTop: 1 } }, sub))
    );
    return /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { position: "fixed", left: x, top: y, zIndex: 300, width: 440, maxHeight: "80vh", display: "flex", flexDirection: "column", background: "#111827", border: "1px solid #263244", borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,.6)", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { background: "#0f172a", padding: "10px 14px", display: "flex", alignItems: "center", gap: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, fontWeight: 700, color: "#f1f5f9" } }, "Link OP Version \u2192 ", qLabel), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#64748b", marginTop: 2 } }, "Pilih satu atau lebih version dari OpenProject")), /* @__PURE__ */ React.createElement(
      "input",
      {
        value: search,
        onChange: (e) => setSearch(e.target.value),
        placeholder: "Search version...",
        style: { width: 150, flexShrink: 0, background: "#111827", border: "1px solid #263244", borderRadius: 6, padding: "5px 9px", fontSize: 11, color: "#e5e7eb", outline: "none", fontFamily: "inherit" }
      }
    )), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", minHeight: 0, flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 210, flexShrink: 0, borderRight: "1px solid #1e293b", display: "flex", flexDirection: "column", minHeight: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 12px 4px", fontSize: 9, fontWeight: 700, letterSpacing: 0.5, color: "#475569" } }, "VERSION (", (versions || []).length, ")"), /* @__PURE__ */ React.createElement("div", { style: { overflow: "auto", flex: 1 } }, filtered.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 12px", fontSize: 11, color: "#64748b" } }, "No versions."), filtered.map((v) => {
      const on = selIds.has(String(v.id));
      return /* @__PURE__ */ React.createElement("div", { key: v.id, onClick: () => toggleVer(v), style: { display: "flex", alignItems: "center", gap: 8, padding: "6px 12px", cursor: "pointer", background: on ? "#3b82f615" : "transparent" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 13, height: 13, flexShrink: 0, borderRadius: 3, background: on ? "#3b82f6" : "transparent", border: "1px solid " + (on ? "#3b82f6" : "#475569"), display: "flex", alignItems: "center", justifyContent: "center", fontSize: 9, color: "#fff" } }, on ? "\u2713" : ""), /* @__PURE__ */ React.createElement("span", { style: { color: verColor(v.id), fontSize: 11, flexShrink: 0 } }, "\u25C6"), /* @__PURE__ */ React.createElement("span", { style: { flex: 1, minWidth: 0, fontSize: 11, color: "#f1f5f9", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, v.name), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: v.status === "closed" ? "#64748b" : "#22c55e" } }, v.status || "open"));
    }))), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0, display: "flex", flexDirection: "column", minHeight: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { padding: "8px 12px", overflow: "auto", flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, fontWeight: 700, letterSpacing: 0.5, color: "#475569", marginBottom: 6 } }, "APPLY TO"), scopeCard("all-months", "All months in quarter", months.join(", ")), scopeCard("months", "Specific months", "Pilih bulan tertentu"), scope.type === "months" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, padding: "0 0 6px 24px" } }, months.map((mn, mi) => /* @__PURE__ */ React.createElement("div", { key: mn, onClick: () => toggleIn("months", mi), style: { padding: "3px 10px", borderRadius: 4, cursor: "pointer", fontSize: 10, fontWeight: 700, color: (scope.months || []).includes(mi) ? "#3b82f6" : "#475569", background: (scope.months || []).includes(mi) ? "#3b82f620" : "transparent" } }, mn))), scopeCard("all-weeks", "All weeks in quarter", "Semua minggu di " + months.join(", ")), scopeCard("weeks", "Specific weeks", "Pilih minggu tertentu"), scope.type === "weeks" && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, padding: "0 0 6px 24px" } }, [1, 2, 3, 4].map((w) => /* @__PURE__ */ React.createElement("div", { key: w, onClick: () => toggleIn("weeks", w), style: { width: 30, padding: "3px 0", textAlign: "center", borderRadius: 4, cursor: "pointer", fontSize: 10, fontWeight: 700, color: (scope.weeks || []).includes(w) ? "#3b82f6" : "#475569", background: (scope.weeks || []).includes(w) ? "#3b82f620" : "transparent" } }, "W", w))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", justifyContent: "space-between", margin: "8px 0 4px" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, fontWeight: 700, letterSpacing: 0.5, color: "#475569" } }, "SELECTED VERSIONS (", sel.length, ")"), sel.length > 0 && /* @__PURE__ */ React.createElement("span", { onClick: () => setSel([]), style: { fontSize: 10, color: "#60a5fa", cursor: "pointer" } }, "Clear all")), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexWrap: "wrap", gap: 5 } }, sel.length === 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#475569" } }, "Belum ada version dipilih."), sel.map((v) => /* @__PURE__ */ React.createElement("span", { key: v.id, style: { display: "inline-flex", alignItems: "center", gap: 5, background: "#0f172a", border: "1px solid #263244", borderRadius: 6, padding: "3px 8px", fontSize: 10, color: "#e5e7eb" } }, /* @__PURE__ */ React.createElement("span", { style: { color: v.color } }, "\u25C6"), v.name, /* @__PURE__ */ React.createElement("span", { onClick: () => setSel((s) => s.filter((x2) => String(x2.id) !== String(v.id))), style: { cursor: "pointer", color: "#64748b" } }, "\xD7"))))))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, background: "#0f172a", padding: "10px 14px", borderTop: "1px solid #1e293b" } }, current && /* @__PURE__ */ React.createElement("button", { onClick: onUnlink, style: { marginRight: "auto", cursor: "pointer", border: "none", background: "transparent", color: "#ef4444", fontSize: 11 } }, "Unlink"), /* @__PURE__ */ React.createElement("button", { onClick: onClose, style: { marginLeft: current ? 0 : "auto", cursor: "pointer", border: "none", background: "transparent", color: "#94a3b8", fontSize: 11, padding: "6px 10px" } }, "Cancel"), /* @__PURE__ */ React.createElement(
      "button",
      {
        disabled: !canLink,
        onClick: () => onLink({ versions: sel, scope }),
        style: { cursor: canLink ? "pointer" : "not-allowed", border: "none", background: canLink ? "#f59e0b" : "#f59e0b40", color: "#0B0F15", fontSize: 11, fontWeight: 700, borderRadius: 5, padding: "6px 12px" }
      },
      "Link version"
    )));
  }
  const RM_CAL = { Jan: 0, Feb: 1, Mar: 2, Apr: 3, May: 4, Mei: 4, Jun: 5, Jul: 6, Aug: 7, Agu: 7, Sep: 8, Oct: 9, Okt: 9, Nov: 10, Dec: 11, Des: 11 };
  function RoadmapPage() {
    const loadRoadmapIDB = window.loadRoadmapIDB, saveRoadmapIDB = window.saveRoadmapIDB, RM_SEED_PATH = window.RM_SEED_PATH;
    const QUARTERS_INIT = [
      { label: "Q4 2026", dot: "#f59e0b", months: ["Okt", "Nov", "Des"] },
      { label: "Q1 2027", dot: "#3b82f6", months: ["Jan", "Feb", "Mar"] },
      { label: "Q2 2027", dot: "#a78bfa", months: ["Apr", "Mei", "Jun"] },
      { label: "Q3 2027", dot: "#475569", months: ["Jul", "Agu", "Sep"] }
    ];
    const [QUARTERS, setQuarters] = React.useState(QUARTERS_INIT);
    const qLoaded = React.useRef(false);
    React.useEffect(() => {
      loadRoadmapIDB("roadmap_quarters_v1").then((s) => {
        if (Array.isArray(s) && s.length) setQuarters(s);
        qLoaded.current = true;
      }).catch(() => {
        qLoaded.current = true;
      });
    }, []);
    React.useEffect(() => {
      if (qLoaded.current) saveRoadmapIDB(QUARTERS, "roadmap_quarters_v1");
    }, [QUARTERS]);
    const [qLink, setQLink] = React.useState({});
    const qLinkLoaded = React.useRef(false);
    React.useEffect(() => {
      loadRoadmapIDB("roadmap_q_link_v1").then((s) => {
        if (s && typeof s === "object") setQLink(s);
        qLinkLoaded.current = true;
      }).catch(() => {
        qLinkLoaded.current = true;
      });
    }, []);
    React.useEffect(() => {
      if (qLinkLoaded.current) saveRoadmapIDB(qLink, "roadmap_q_link_v1");
    }, [qLink]);
    const [bdTarget, setBdTarget] = React.useState(null);
    const BD_ROLES_INIT = [
      { role: "PM Spec", color: "#8B5CF6", prefix: "PM", defaultAssignee: "Dany Christian" },
      { role: "Dev", color: "#3B82F6", prefix: "Dev", defaultAssignee: "Naftal Yunior" },
      { role: "QA", color: "#22C55E", prefix: "QA", defaultAssignee: "Agung D" }
    ];
    const [bdRoles, setBdRoles] = React.useState([]);
    const [bdFeatures, setBdFeatures] = React.useState([{ title: "" }]);
    const [bdState, setBdState] = React.useState({ saving: false, error: "", done: 0 });
    React.useEffect(() => {
      if (bdTarget) {
        setBdRoles(BD_ROLES_INIT.map((r) => ({ ...r, on: true, name: `${r.prefix}: ${bdTarget.task}` })));
        setBdFeatures([{ title: "" }]);
        setBdState({ saving: false, error: "", done: 0 });
      }
    }, [bdTarget]);
    const [qPopup, setQPopup] = React.useState(null);
    const [monthView, setMonthView] = React.useState(null);
    const [addModal, setAddModal] = React.useState(null);
    const [groupMode, setGroupMode] = React.useState("status");
    const [catFilter, setCatFilter] = React.useState("");
    const [mvSearch, setMvSearch] = React.useState("");
    const [rmAutoOn, setRmAutoOn] = React.useState(false);
    const [rmAnchors, setRmAnchors] = React.useState({});
    const [rmTargets, setRmTargets] = React.useState({});
    const [rmCompression, setRmCompression] = React.useState(null);
    const [rmAutoResult, setRmAutoResult] = React.useState({});
    const [rmDroppedAuto, setRmDroppedAuto] = React.useState(() => /* @__PURE__ */ new Set());
    const [rmAutoEst, setRmAutoEst] = React.useState({});
    const [rmShowGhost, setRmShowGhost] = React.useState(true);
    const rmAnchorsLoaded = React.useRef(false);
    React.useEffect(() => {
      window.loadRoadmapIDB(RM_ANCHOR_KEY).then((s) => {
        if (s && typeof s === "object") setRmAnchors(s);
        rmAnchorsLoaded.current = true;
      }).catch(() => {
        rmAnchorsLoaded.current = true;
      });
      window.loadRoadmapIDB(RM_TARGET_KEY).then((s) => {
        if (s && typeof s === "object") setRmTargets(s);
      }).catch(() => {
      });
      window.loadRoadmapIDB(RM_AUTO_KEY).then((s) => {
        if (s && typeof s === "object") setRmAutoResult(s);
      }).catch(() => {
      });
      window.loadRoadmapIDB(RM_EST_KEY).then((s) => {
        if (s && typeof s === "object") setRmAutoEst(s);
      }).catch(() => {
      });
    }, []);
    React.useEffect(() => {
      if (rmAnchorsLoaded.current) window.saveRoadmapIDB(rmAnchors, RM_ANCHOR_KEY);
    }, [rmAnchors]);
    React.useEffect(() => {
      if (rmAnchorsLoaded.current) window.saveRoadmapIDB(rmTargets, RM_TARGET_KEY);
    }, [rmTargets]);
    React.useEffect(() => {
      const h = () => {
        window.loadRoadmapIDB(RM_EST_KEY).then((s) => {
          if (s && typeof s === "object") setRmAutoEst(s);
        }).catch(() => {
        });
      };
      window.addEventListener("rm-estimate-updated", h);
      return () => window.removeEventListener("rm-estimate-updated", h);
    }, []);
    const rmHdrRef = React.useRef(null);
    const rmScrollRef = React.useRef(null);
    const [rmPinW, setRmPinW] = React.useState(0);
    React.useLayoutEffect(() => {
      let raf = 0;
      const upd = () => {
        const el2 = rmScrollRef.current;
        if (el2 && el2.clientWidth) setRmPinW((prev) => prev === el2.clientWidth ? prev : el2.clientWidth);
        else raf = requestAnimationFrame(upd);
      };
      upd();
      const el = rmScrollRef.current;
      const ro = el && typeof ResizeObserver !== "undefined" ? new ResizeObserver(() => {
        const n = rmScrollRef.current;
        if (n) setRmPinW((prev) => prev === n.clientWidth ? prev : n.clientWidth);
      }) : null;
      if (ro && el) ro.observe(el);
      window.addEventListener("resize", upd);
      return () => {
        if (raf) cancelAnimationFrame(raf);
        if (ro) ro.disconnect();
        window.removeEventListener("resize", upd);
      };
    }, [monthView]);
    const [rmHdrH, setRmHdrH] = React.useState(0);
    React.useLayoutEffect(() => {
      const el = rmHdrRef.current;
      if (!el) {
        setRmHdrH(0);
        return;
      }
      const upd = () => setRmHdrH(el.offsetHeight);
      upd();
      const ro = typeof ResizeObserver !== "undefined" ? new ResizeObserver(upd) : null;
      if (ro) ro.observe(el);
      window.addEventListener("resize", upd);
      return () => {
        if (ro) ro.disconnect();
        window.removeEventListener("resize", upd);
      };
    }, [monthView]);
    const [msDocs, setMsDocs] = React.useState({});
    React.useEffect(() => {
      (async () => {
        try {
          const s = await loadRoadmapIDB("roadmap_ms_docs_v1");
          if (s && typeof s === "object") setMsDocs(s);
        } catch (_) {
        }
      })();
    }, []);
    const qClickTimer = React.useRef(null);
    const qScrollNodes = React.useRef(/* @__PURE__ */ new Set());
    const qSyncing = React.useRef(false);
    const regQScroll = (el) => {
      if (!el) return;
      qScrollNodes.current.add(el);
    };
    const onQScroll = (e) => {
      if (qSyncing.current) return;
      qSyncing.current = true;
      const sl = e.target.scrollLeft;
      qScrollNodes.current.forEach((n) => {
        if (n.isConnected && n !== e.target && n.scrollLeft !== sl) n.scrollLeft = sl;
      });
      requestAnimationFrame(() => {
        qSyncing.current = false;
      });
    };
    const qStrip = (children) => /* @__PURE__ */ React.createElement(
      "div",
      {
        ref: regQScroll,
        onScroll: onQScroll,
        className: "q-nobar",
        style: { display: "flex", alignItems: "center", gap: 4, width: "38vw", flexShrink: 0, overflowX: "auto", overflowY: "hidden" }
      },
      children
    );
    const QTOTAL = () => QUARTERS.length * 152 + (QUARTERS.length - 1) * 4;
    const qScrollBar = /* @__PURE__ */ React.createElement(
      "div",
      {
        ref: regQScroll,
        onScroll: onQScroll,
        style: { position: "sticky", bottom: 0, left: "auto", alignSelf: "flex-end", width: "38vw", flexShrink: 0, overflowX: "auto", overflowY: "hidden", background: "#0B0F15", zIndex: 4 }
      },
      /* @__PURE__ */ React.createElement("div", { style: { width: QTOTAL(), height: 1 } })
    );
    const [opVersions, setOpVersions] = React.useState([]);
    const [opMeta, setOpMeta] = React.useState({ priorities: [], statuses: [], types: [] });
    const [opPeople, setOpPeople] = React.useState([]);
    const [opEdits, setOpEdits] = React.useState({});
    const opEditsLoaded = React.useRef(false);
    const [opCache, setOpCache] = React.useState({ rows: [], ts: null, loading: false, error: "" });
    const opCacheLoaded = React.useRef(false);
    const refreshOpCache = React.useCallback(async () => {
      setOpCache((p) => ({ ...p, loading: true, error: "" }));
      try {
        const r = await fetch("/api/dashboard/openproject/work-packages?all=1&includeClosed=1&pageSize=200");
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "fetch gagal");
        const rows = d.allWorkPackages || d.workPackages || [];
        const payload = { rows, ts: Date.now() };
        setOpCache({ rows: payload.rows, ts: payload.ts, loading: false, error: "" });
        try {
          await saveRoadmapIDB(payload, "op_cache_v1");
        } catch (_) {
        }
        if (typeof window !== "undefined") window._opCache = payload;
        return payload;
      } catch (e) {
        setOpCache((p) => ({ ...p, loading: false, error: String(e.message || e) }));
        return null;
      }
    }, []);
    React.useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const cached = await loadRoadmapIDB("op_cache_v1");
          if (alive && cached && Array.isArray(cached.rows)) {
            setOpCache({ rows: cached.rows, ts: cached.ts || null, loading: false, error: "" });
            if (typeof window !== "undefined") window._opCache = cached;
          }
        } catch (_) {
        }
        opCacheLoaded.current = true;
        if (alive) refreshOpCache();
      })();
      return () => {
        alive = false;
      };
    }, [refreshOpCache]);
    const [relAll, setRelAll] = React.useState({ list: [], ts: null, loading: false, error: "" });
    const refreshRelAll = React.useCallback(async () => {
      setRelAll((p) => ({ ...p, loading: true, error: "" }));
      try {
        const r = await fetch("/api/dashboard/openproject/relations/all");
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "gagal load relasi");
        const payload = { list: d.relations || [], ts: Date.now() };
        setRelAll({ list: payload.list, ts: payload.ts, loading: false, error: "" });
        try {
          await saveRoadmapIDB(payload, "roadmap_rels_v1");
        } catch (_) {
        }
        return payload;
      } catch (e) {
        setRelAll((p) => ({ ...p, loading: false, error: String(e.message || e) }));
        return null;
      }
    }, []);
    React.useEffect(() => {
      let alive = true;
      (async () => {
        try {
          const cached = await loadRoadmapIDB("roadmap_rels_v1");
          if (alive && cached && Array.isArray(cached.list)) {
            setRelAll({ list: cached.list, ts: cached.ts || null, loading: false, error: "" });
          }
        } catch (_) {
        }
        if (alive) refreshRelAll();
      })();
      return () => {
        alive = false;
      };
    }, [refreshRelAll]);
    const relMap = React.useMemo(() => {
      const m = /* @__PURE__ */ new Map();
      (relAll.list || []).forEach((rel) => {
        const t = String(rel.type || "").toLowerCase();
        if (t === "includes" || t === "partof") return;
        if (rel.fromId) {
          if (!m.has(rel.fromId)) m.set(rel.fromId, []);
          m.get(rel.fromId).push(rel);
        }
        if (rel.toId) {
          if (!m.has(rel.toId)) m.set(rel.toId, []);
          m.get(rel.toId).push(rel);
        }
      });
      return m;
    }, [relAll.list]);
    const [relFocus, setRelFocus] = React.useState(null);
    const relFocusIds = React.useMemo(() => {
      if (relFocus == null) return null;
      const ids = /* @__PURE__ */ new Set([relFocus]);
      (relMap.get(relFocus) || []).forEach((rel) => {
        if (rel.fromId) ids.add(rel.fromId);
        if (rel.toId) ids.add(rel.toId);
      });
      return ids;
    }, [relFocus, relMap]);
    const relBadge = (wpId) => {
      const n = (relMap.get(wpId) || []).length;
      if (!n) return null;
      const active = relFocus === wpId;
      return /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          title: active ? "Klik lagi untuk tampilkan semua" : n + " dependency \xB7 klik untuk lihat task yang berelasi",
          onClick: (e) => {
            e.stopPropagation();
            setRelFocus(active ? null : wpId);
          },
          style: { flexShrink: 0, display: "inline-flex", alignItems: "center", gap: 2, background: active ? "#6366f1" : "#312e81", color: active ? "#fff" : "#c7d2fe", border: "1px solid " + (active ? "#818cf8" : "#4338ca"), borderRadius: 999, padding: "1px 7px", fontSize: 9, fontWeight: 800, cursor: "pointer", lineHeight: 1.4 }
        },
        "\u{1F517} ",
        n
      );
    };
    const opTree = React.useMemo(() => {
      const rows = opCache.rows || [];
      const byId = new Map(rows.map((w) => [w.id, w]));
      const childrenOf = /* @__PURE__ */ new Map();
      const roots = [];
      rows.forEach((w) => {
        if (w.parentId && byId.has(w.parentId)) {
          if (!childrenOf.has(w.parentId)) childrenOf.set(w.parentId, []);
          childrenOf.get(w.parentId).push(w);
        } else {
          roots.push(w);
        }
      });
      return { rows, byId, childrenOf, roots };
    }, [opCache.rows]);
    const opChildCount = (wp) => {
      const c = opTree.childrenOf.get(wp.id);
      return c ? c.length : 0;
    };
    const opParentOf = (wp) => wp.parentId && opTree.byId.has(wp.parentId) ? opTree.byId.get(wp.parentId) : null;
    const opRelLabel = (wp) => {
      const par = opParentOf(wp);
      if (par) return /* @__PURE__ */ React.createElement("div", { onClick: (e) => {
        e.stopPropagation();
        rmFlashRel([wp.id, par.id], par.id, "#" + par.id + " " + (par.subject || "") + " + sub-task");
      }, style: { fontSize: 9, color: "#64748b", lineHeight: 1.1, marginTop: 1, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", cursor: "pointer" }, title: "Sub-task dari #" + par.id + " " + (par.subject || "") + " \u2014 klik: fokus parent+semua sub-task" }, "\u21B3 #", par.id, " ", par.subject || par.typeName || "");
      const kids = opTree.childrenOf.get(wp.id);
      if (kids && kids.length) return /* @__PURE__ */ React.createElement("div", { onClick: (e) => {
        e.stopPropagation();
        rmFlashRel([wp.id, ...kids.map((k) => k.id)], kids[0].id, "#" + wp.id + " " + (wp.subject || "") + " + " + kids.length + " sub-task");
      }, style: { fontSize: 9, color: "#7c90a8", lineHeight: 1.1, marginTop: 1, cursor: "pointer" }, title: "Klik: fokus \u2014 tampilkan hanya task ini + " + kids.length + " sub-task (ESC reset)" }, "\u229E ", kids.length, " sub-task");
      return null;
    };
    const RM_CONTAINER_TYPES = /* @__PURE__ */ new Set(["epic", "milestone"]);
    const rmTypeOf = (wp) => String(opEdits[wp.id] && opEdits[wp.id].opType || wp.typeName || "").trim().toLowerCase();
    const rmIsContainerType = (wp) => RM_CONTAINER_TYPES.has(rmTypeOf(wp));
    const rmHasOpChild = (wp) => {
      const c = opTree.childrenOf.get(wp.id);
      return !!(c && c.length);
    };
    const rmIsParentWp = (wp) => rmIsContainerType(wp) || rmHasOpChild(wp);
    const rmEstTotalHours = (wp) => {
      const e = rmAutoEst[wp.id];
      if (!e) return null;
      const ov = e.override || {};
      const dev = ov.devHours != null ? Number(ov.devHours) : e.devHours != null ? Number(e.devHours) : null;
      const qa = ov.qaHours != null ? Number(ov.qaHours) : e.qaHours != null ? Number(e.qaHours) : null;
      if (dev == null && qa == null) return null;
      return (dev || 0) + (qa || 0);
    };
    const rmParseOpHours = (iso) => {
      if (!iso || typeof iso !== "string") return 0;
      const m = iso.match(/^P(?:(\d+)W)?(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?)?$/);
      if (!m) return 0;
      const [, w, d, h, mi, s] = m.map((x) => x ? Number(x) : 0);
      return w * 40 + d * 8 + h + mi / 60 + s / 3600;
    };
    const rmEstDiffers = (wp) => {
      if (rmIsParentWp(wp)) return false;
      const total = rmEstTotalHours(wp);
      if (total == null) return false;
      return Math.abs(total - rmParseOpHours(wp.estimatedTime)) > 0.01;
    };
    const rmHoursToIso = (h) => h && h > 0 ? "PT" + Math.round(h) + "H" : null;
    const opMetaLoaded = React.useRef(false);
    React.useEffect(() => {
      let dead = false;
      (async () => {
        try {
          const cached = await loadRoadmapIDB("roadmap_op_meta_v1");
          if (!dead && cached && typeof cached === "object") {
            if (Array.isArray(cached.versions)) setOpVersions(cached.versions);
            if (cached.priorities || cached.statuses) setOpMeta({ priorities: cached.priorities || [], statuses: cached.statuses || [], types: cached.types || [] });
            if (Array.isArray(cached.people)) setOpPeople(cached.people);
          }
        } catch (_) {
        }
        let fresh = {};
        try {
          const r = await fetch("/api/dashboard/openproject/meta?projectId=7");
          const d = await r.json();
          if (!dead && d.ok) {
            setOpVersions(d.versions || []);
            setOpMeta({ priorities: d.priorities || [], statuses: d.statuses || [], types: d.types || [] });
            fresh = { versions: d.versions || [], priorities: d.priorities || [], statuses: d.statuses || [], types: d.types || [] };
          }
        } catch (_) {
        }
        try {
          const r2 = await fetch("/api/dashboard/openproject/available-assignees?projectId=7");
          const d2 = await r2.json();
          if (!dead && d2.ok) {
            setOpPeople(d2.assignees || []);
            fresh.people = d2.assignees || [];
          }
        } catch (_) {
        }
        if (!dead && (fresh.statuses || fresh.versions)) {
          try {
            await saveRoadmapIDB(fresh, "roadmap_op_meta_v1");
          } catch (_) {
          }
        }
        opMetaLoaded.current = true;
      })();
      return () => {
        dead = true;
      };
    }, []);
    React.useEffect(() => {
      (async () => {
        const v = await loadRoadmapIDB("roadmap_op_edits_v1");
        if (v && typeof v === "object") setOpEdits(v);
        opEditsLoaded.current = true;
      })();
    }, []);
    React.useEffect(() => {
      if (opEditsLoaded.current) saveRoadmapIDB(opEdits, "roadmap_op_edits_v1");
    }, [opEdits]);
    const setOpEdit = (wpId, field, val) => setOpEdits((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, [field]: val } }));
    const rmComputeSchedule = React.useCallback((versionRows, versionId) => {
      const PE = window.PlannerEngine;
      if (!PE || !PE.computeSchedule) {
        try {
          console.warn("PlannerEngine belum siap");
        } catch (_) {
        }
        return;
      }
      const anchor = rmAnchors[versionId] || PE.computeAnchor();
      const idSet = new Set(versionRows.map((w) => w.id));
      const isParentHere = (wp) => {
        const c = opTree.childrenOf.get(wp.id);
        return !!(c && c.some((ch) => idSet.has(ch.id)));
      };
      const leafRows = versionRows.filter((wp) => !isParentHere(wp) && !rmIsParentWp(wp));
      const parentRows = versionRows.filter((wp) => isParentHere(wp) || rmIsParentWp(wp));
      const tasks = leafRows.map((wp) => rmWpToSchedTask(wp, opRowView(wp), rmAutoEst[wp.id]));
      const cfg = window._plannerCfg || {};
      const wh = cfg.workHoursPerDay > 0 ? cfg.workHoursPerDay : PE.WORK_HOURS_DEFAULT || 8;
      const cap = cfg.cap > 0 ? cfg.cap : 0.8;
      let people = window._plannerPeople || [];
      if (!people.length) people = [{ id: "dev", name: "Dev", role: "dev", off: [] }, { id: "qa", name: "QA", role: "qa", off: [] }];
      const out = PE.computeSchedule(tasks, people, cap, anchor, wh);
      const map = {};
      Object.keys(out.result || {}).forEach((id) => {
        const r = out.result[id];
        const wpId = id.replace(/^op-/, "");
        map[wpId] = { devStart: r.devStart, devEnd: r.devEnd, qaStart: r.qaStart, qaEnd: r.qaEnd, ts: Date.now() };
      });
      parentRows.forEach((pwp) => {
        const kids = (opTree.childrenOf.get(pwp.id) || []).filter((ch) => idSet.has(ch.id));
        let minS = null, maxE = null;
        kids.forEach((ch) => {
          const ed = opEdits[ch.id] || {};
          const auto = map[String(ch.id)];
          const s = ed.startDate || auto && auto.devStart || ch.startDate || null;
          const e = ed.dueDate || auto && auto.qaEnd || ch.dueDate || null;
          if (s && (!minS || s < minS)) minS = s;
          if (e && (!maxE || e > maxE)) maxE = e;
        });
        if (minS && maxE) map[String(pwp.id)] = { devStart: minS, devEnd: maxE, qaStart: maxE, qaEnd: maxE, ts: Date.now(), isParentAgg: true };
      });
      setRmAutoResult(map);
      setRmDroppedAuto(/* @__PURE__ */ new Set());
      try {
        window.saveRoadmapIDB(map, RM_AUTO_KEY);
      } catch (_) {
      }
      const targetISO = rmTargets[versionId] || null;
      if (PE.compressionOf) {
        const comp = PE.compressionOf(out, anchor, targetISO, wh);
        setRmCompression({ versionId, anchor, target: targetISO, ...comp });
      } else {
        setRmCompression(null);
      }
    }, [rmAnchors, rmTargets, rmAutoEst, opEdits, opTree]);
    const rmApplyAuto = (wpId) => {
      const r = rmAutoResult[wpId];
      if (!r) return;
      setOpEdits((p) => {
        const next = { ...p, [wpId]: { ...p[wpId] || {}, startDate: r.devStart, dueDate: r.qaEnd } };
        try {
          window.saveRoadmapIDB(next, "roadmap_op_edits_v1");
        } catch (_) {
        }
        return next;
      });
      setRmDroppedAuto((s) => {
        const n = new Set(s);
        n.delete(String(wpId));
        return n;
      });
    };
    const rmAdoptAuto = (wpId) => {
      const r = rmAutoResult[wpId];
      if (!r) return;
      if (!window.confirm("Override jadwal manual #" + wpId + " dengan usulan auto?\n\u2192 " + r.devStart + " \u2026 " + r.qaEnd)) return;
      setOpEdits((p) => {
        const next = { ...p, [wpId]: { ...p[wpId] || {}, startDate: r.devStart, dueDate: r.qaEnd } };
        try {
          window.saveRoadmapIDB(next, "roadmap_op_edits_v1");
        } catch (_) {
        }
        return next;
      });
    };
    const rmDropAuto = (wpId) => setRmDroppedAuto((s) => {
      const n = new Set(s);
      n.add(String(wpId));
      return n;
    });
    const rmApplyAllAuto = (versionRows) => {
      setOpEdits((prev) => {
        const next = { ...prev };
        versionRows.forEach((wp) => {
          const wpId = String(wp.id);
          const r = rmAutoResult[wpId];
          if (!r || rmDroppedAuto.has(wpId)) return;
          if (r.isParentAgg) return;
          if (rmIsParentWp(wp)) return;
          const v = opRowView(wp);
          const hasManual = !!(v.startDate && v.dueDate);
          if (hasManual) return;
          next[wpId] = { ...next[wpId] || {}, startDate: r.devStart, dueDate: r.qaEnd };
        });
        try {
          window.saveRoadmapIDB(next, "roadmap_op_edits_v1");
        } catch (_) {
        }
        return next;
      });
    };
    const rmResetAuto = (versionRows) => setRmDroppedAuto((s) => {
      const n = new Set(s);
      versionRows.forEach((wp) => n.add(String(wp.id)));
      return n;
    });
    const parseRoadmapMeta = (description) => {
      const d = String(description || "");
      const out = { impact: "", effort: "", testing: "", dependency: "" };
      if (!/ROADMAP-META:START/.test(d)) return out;
      const LV = { H: "H", M: "M", L: "L", "-": "", "": "" };
      const mi = d.match(/Impact\/Effort\/Testing:\s*(.+)/);
      if (mi) {
        const [i, e, t] = mi[1].trim().split("/").map((x) => (x || "").trim());
        out.impact = LV[i] != null ? LV[i] : "";
        out.effort = LV[e] != null ? LV[e] : "";
        out.testing = LV[t] != null ? LV[t] : "";
      }
      const dep = d.match(/Dependency:\s*(.+)/);
      if (dep && dep[1].trim()) out.dependency = dep[1].trim();
      return out;
    };
    const [msVocab, setMsVocab] = React.useState(RM_CATEGORY_DEFAULTS);
    const [catRemoved, setCatRemoved] = React.useState([]);
    const [catMgr, setCatMgr] = React.useState(null);
    React.useEffect(() => {
      (async () => {
        try {
          const cfg = await loadRoadmapIDB("roadmap_cfg_v1");
          const v = cfg && cfg.categoryVocab;
          const rm = cfg && cfg.categoryVocabRemoved;
          setCatRemoved(Array.isArray(rm) ? rm : []);
          setMsVocab(mergeCategoryVocab(Array.isArray(v) ? v : [], Array.isArray(rm) ? rm : []));
        } catch (_) {
        }
      })();
    }, []);
    const mvLink = monthView ? qlGetMonth(qLink, monthView.qLabel, monthView.mi) : null;
    const mvVerIds = qlVerIds(mvLink);
    const mvOp = React.useMemo(() => {
      if (!mvLink || mvVerIds.length === 0) return { verId: null, loading: opCache.loading, rows: [] };
      const verSet = new Set(mvVerIds.map(String));
      const rows = (opCache.rows || []).filter((wp) => verSet.has(String(wp.versionId)));
      return { verId: mvVerIds.join(","), loading: opCache.loading, rows };
    }, [mvVerIds.join(","), opCache.rows, opCache.loading]);
    const rmAutoTrigRef = React.useRef("");
    React.useEffect(() => {
      if (!rmAutoOn) return;
      const verKey = mvVerIds.join(",");
      if (!verKey) return;
      const anchorISO = rmAnchors[verKey];
      const targetISO = rmTargets[verKey];
      if (!anchorISO || !targetISO) return;
      if (!mvOp.rows || !mvOp.rows.length) return;
      const sig = [verKey, anchorISO, targetISO, mvOp.rows.length].join("|");
      if (rmAutoTrigRef.current === sig) return;
      rmAutoTrigRef.current = sig;
      rmComputeSchedule(mvOp.rows, verKey);
    }, [rmAutoOn, mvVerIds.join(","), rmAnchors, rmTargets, mvOp.rows, rmAutoEst]);
    React.useEffect(() => {
      if (monthView && mvVerIds.length) {
        const mAbs = monthView.mi != null ? monthView.mi : 0;
        const q0y = parseInt(String(QUARTERS[0] && QUARTERS[0].label || "").match(/\d{4}/) || ["2026"], 10) || 2026;
        const realMonth = (9 + mAbs) % 12, realYear = q0y + Math.floor((9 + mAbs) / 12);
        const ms = new Date(Date.UTC(realYear, realMonth, 1)).toISOString().slice(0, 10);
        const me = new Date(Date.UTC(realYear, realMonth + 1, 0)).toISOString().slice(0, 10);
        window._mvScope = { versionIds: mvVerIds.map(String), qLabel: monthView.qLabel, mi: monthView.mi, monthStart: ms, monthEnd: me, active: true };
      } else {
        window._mvScope = { versionIds: [], active: false };
      }
    }, [monthView && monthView.qLabel, monthView && monthView.mi, mvVerIds.join(",")]);
    const addQuarter = React.useCallback(() => {
      setQuarters((prev) => {
        const used = prev.map((q) => q.dot);
        return [...prev, nextQuarter(prev[prev.length - 1], used)];
      });
    }, []);
    React.useEffect(() => {
      roadmapAddQ.fn = addQuarter;
      return () => {
        roadmapAddQ.fn = null;
      };
    }, [addQuarter]);
    const prio = { P0: "#ef4444", P1: "#f59e0b", P2: "#a78bfa", P3: "#475569" };
    const stat = { now: "#f59e0b", next: "#3b82f6", backlog: "#475569", hold: "#a78bfa", blocked: "#ef4444", done: "#22c55e" };
    const DEV_WEEKS = { L: 2, M: 4, H: 8 };
    const QA_WEEKS = { L: 1, M: 2, H: 3 };
    const PRIO_OPTS = ["P0", "P1", "P2", "P3"];
    const STAT_OPTS = ["now", "next", "backlog", "hold", "blocked"];
    const EIM_OPTS = ["H", "M", "L"];
    const eim = { H: "#ef4444", M: "#f59e0b", L: "#22c55e" };
    const opPrioToRm = (name) => ({ urgent: "P0", high: "P1", medium: "P2", normal: "P2", low: "P3" })[String(name || "").trim().toLowerCase()] || "P2";
    const OP_STATUS_BUCKET = {
      "in progress": "now",
      "in testing": "now",
      "developed": "now",
      "waiting merge request": "now",
      "tested": "now",
      "test failed": "now",
      "new": "next",
      "specified": "next",
      "in specification": "next",
      "confirmed": "next",
      "on hold": "backlog",
      "closed": "done",
      "rejected": "done"
    };
    const opStatusBucket = (name) => OP_STATUS_BUCKET[String(name || "").trim().toLowerCase()] || "backlog";
    const OP_BUCKET_META = [["now", "NOW", "#f59e0b"], ["next", "NEXT", "#3b82f6"], ["backlog", "BACKLOG", "#475569"], ["done", "DONE", "#22c55e"]];
    const opBucketOf = (wp) => {
      const ov = opEdits[wp.id] || {};
      if (ov.status != null) return ov.status === "hold" || ov.status === "blocked" ? "backlog" : ["now", "next", "backlog", "done"].includes(ov.status) ? ov.status : opStatusBucket(wp.statusName);
      return opStatusBucket(wp.statusName);
    };
    const groupOpByStatus = (rows) => {
      const b = { now: [], next: [], backlog: [], done: [] };
      (rows || []).forEach((wp) => {
        (b[opBucketOf(wp)] || b.backlog).push(wp);
      });
      return OP_BUCKET_META.map(([k, label, color]) => [k, label, color, b[k]]).filter(([, , , r]) => r.length > 0);
    };
    const wpCategoryOf = (wp) => {
      const loc = msDocs[wp.id] && msDocs[wp.id].category;
      if (loc) return loc;
      return suggestCategory(wp.subject || wp.typeName || "", wp.description || "");
    };
    const catUsage = React.useMemo(() => {
      const src = catMgr && catMgr.scopeRows || opCache.rows || [];
      const u = {};
      src.forEach((wp) => {
        const c = wpCategoryOf(wp);
        u[c] = (u[c] || 0) + 1;
      });
      return u;
    }, [catMgr, opCache.rows, msDocs]);
    const groupOpByCategory = (rows) => {
      const byCat = {};
      (rows || []).forEach((wp) => {
        const c = wpCategoryOf(wp);
        (byCat[c] = byCat[c] || []).push(wp);
      });
      const ordered = (msVocab || RM_CATEGORY_DEFAULTS).map((c) => [c.slug, c.name, categoryColor(c.slug, msVocab), byCat[c.slug] || []]);
      Object.keys(byCat).forEach((slug) => {
        if (!(msVocab || RM_CATEGORY_DEFAULTS).some((c) => c.slug === slug)) ordered.push([slug, slug, "#64748b", byCat[slug]]);
      });
      return ordered.filter(([, , , r]) => r.length > 0);
    };
    const groupOpStatusThenCategory = (rows) => {
      const b = { now: [], next: [], backlog: [], done: [] };
      (rows || []).forEach((wp) => {
        (b[opBucketOf(wp)] || b.backlog).push(wp);
      });
      return OP_BUCKET_META.map(([k, label, color]) => [k, label, color, groupOpByCategory(b[k])]).filter(([, , , subs]) => subs.length > 0);
    };
    const catSubHeader = (slug, name, color, rows) => {
      const sDone = rows.filter((wp) => opBucketOf(wp) === "done").length;
      const sPct = rows.length ? Math.round(sDone / rows.length * 100) : 0;
      return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, padding: "6px 0 4px 16px", position: "sticky", left: 0, zIndex: 13, background: "#0B0F15", width: rmPinW || void 0, boxSizing: "border-box" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 3, height: 12, background: color, borderRadius: 2 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10.5, fontWeight: 700, color } }, name), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b" } }, rows.length), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 8.5, color: "#475569" } }, sPct, "%"), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 1, background: color + "22" } }));
    };
    const Q0_YEAR = parseInt(String(QUARTERS[0] && QUARTERS[0].label || "").match(/\d{4}/) || ["2026"], 10) || 2026;
    const monthWeeks = (monthAbsIdx) => {
      const realMonth = (9 + monthAbsIdx) % 12, realYear = Q0_YEAR + Math.floor((9 + monthAbsIdx) / 12);
      const last = new Date(realYear, realMonth + 1, 0).getDate();
      const iso = (day) => realYear + "-" + String(realMonth + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
      const segs = [];
      let d = 1;
      while (d <= last) {
        const dow = new Date(realYear, realMonth, d).getDay();
        const end = Math.min(d + (6 - dow), last);
        segs.push({ s: d, e: end, sISO: iso(d), eISO: iso(end) });
        d = end + 1;
      }
      return segs;
    };
    const weekIdxOfDay = (monthAbsIdx, day) => {
      const segs = monthWeeks(monthAbsIdx);
      for (let i = 0; i < segs.length; i++) if (day >= segs[i].s && day <= segs[i].e) return i + 1;
      return null;
    };
    const opWeeksForMonth = (wp, monthAbsIdx) => {
      const realMonth = (9 + monthAbsIdx) % 12, realYear = Q0_YEAR + Math.floor((9 + monthAbsIdx) / 12);
      const wkOf = (iso) => {
        const d = new Date(iso);
        if (isNaN(d) || d.getMonth() !== realMonth || d.getFullYear() !== realYear) return null;
        return weekIdxOfDay(monthAbsIdx, d.getDate());
      };
      const s = wp.startDate ? wkOf(wp.startDate) : null, e = wp.dueDate ? wkOf(wp.dueDate) : null;
      if (s == null && e == null) return null;
      return [s || e, e || s].sort((a, b) => a - b);
    };
    const opSpanFromDates = (wp) => {
      const toIdx = (iso) => {
        const d = new Date(iso);
        if (isNaN(d)) return null;
        const m = d.getMonth(), y = d.getFullYear();
        return (m - 9 + 12) % 12 + (y - Q0_YEAR) * 12;
      };
      const s = wp.startDate ? toIdx(wp.startDate) : null, e = wp.dueDate ? toIdx(wp.dueDate) : null;
      if (s == null && e == null) return null;
      const a = s != null ? s : e, b = e != null ? e : s;
      return [Math.min(a, b), Math.max(a, b)];
    };
    const barQuarterRO = (qIdx, span) => /* @__PURE__ */ React.createElement("div", { key: qIdx, style: { width: 152, flexShrink: 0, display: "flex", gap: 2, justifyContent: "center", alignItems: "center" } }, [0, 1, 2].map((mi) => {
      const m = qIdx * 3 + mi;
      const on = span && m >= span[0] && m <= span[1];
      return /* @__PURE__ */ React.createElement("div", { key: mi, title: span ? "Rentang dari tanggal OP" : "Tak ada tanggal OP", style: { width: 45, flexShrink: 0, height: 22, padding: "6px 0", display: "flex" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 10, background: on ? "#f59e0b50" : "#1e293b", borderRadius: 5 } }));
    }));
    const opRowView = (wp) => {
      const o = opEdits[wp.id] || {};
      const pm = parseRoadmapMeta(wp.description);
      return {
        subject: o.subject != null ? o.subject : wp.subject || "",
        desc: o.desc != null ? o.desc : String(wp.description || ""),
        // OP desc (full, no cap)
        prio: o.prio != null ? o.prio : opPrioToRm(wp.priorityName),
        status: o.status != null ? o.status : opStatusBucket(wp.statusName),
        // gunakan != null bukan || supaya user yang sengaja mengosongkan ("") tetap dihormati.
        impact: o.impact != null ? o.impact : pm.impact || "",
        effort: o.effort != null ? o.effort : pm.effort || "",
        testing: o.testing != null ? o.testing : pm.testing || "",
        dependency: o.dependency != null ? o.dependency : pm.dependency || "",
        // CSV of names/ids, user-entered
        assigneeId: o.assigneeId != null ? o.assigneeId : wp.assigneeId || null,
        qa: Array.isArray(o.qa) ? o.qa : [],
        // QA assignee ids (multiple) — no native OP field, lives in desc meta
        responsibleId: o.responsibleId != null ? o.responsibleId : null,
        // real OP status name (editable overlay via opStatus). distinct from `status` (NOW/NEXT bucket).
        opStatus: o.opStatus != null ? o.opStatus : wp.statusName || "",
        // real OP type name (editable overlay via opType). push resolves name→typeId from opMeta.types.
        opType: o.opType != null ? o.opType : wp.typeName || "",
        // timeline dates — editable overlay, drag on the bar writes these; push sends them to OP.
        startDate: o.startDate !== void 0 ? o.startDate : wp.startDate || null,
        dueDate: o.dueDate !== void 0 ? o.dueDate : wp.dueDate || null
      };
    };
    const RM_STATUS_RANK = { now: 0, next: 1, backlog: 2, done: 3 };
    const RM_PR_RANK = { P0: 0, P1: 1, P2: 2, P3: 3 };
    const RM_LV = { H: 3, M: 2, L: 1, "": 0 };
    const rmMetricScore = (v) => {
      const i = RM_LV[v.impact] || 0, e = RM_LV[v.effort] || 2, t = RM_LV[v.testing] || 2;
      return i * 100 + (4 - e) * 10 + (4 - t) * 1;
    };
    const opSortRows = (rows) => {
      const keyed = (wp) => {
        const v = opRowView(wp);
        return {
          s: RM_STATUS_RANK[opBucketOf(wp)] != null ? RM_STATUS_RANK[opBucketOf(wp)] : 2,
          p: RM_PR_RANK[v.prio] != null ? RM_PR_RANK[v.prio] : 3,
          m: rmMetricScore(v)
        };
      };
      return [...rows].sort((a, b) => {
        const ka = keyed(a), kb = keyed(b);
        return ka.s - kb.s || ka.p - kb.p || kb.m - ka.m;
      });
    };
    const RM_PRIO_TO_OP_ID = (p) => opIdByName(opMeta.priorities, RM_PRIO_TO_OP_NAME[p]);
    const opTypeId = (name) => {
      const hit = (opMeta.types || []).find((t) => String(t.name || "").trim().toLowerCase() === String(name || "").trim().toLowerCase());
      if (hit) return hit.id;
      return { task: 1, milestone: 2, "summary task": 3, feature: 4, epic: 5, "user story": 6, bug: 7 }[String(name || "").trim().toLowerCase()] || null;
    };
    const createMilestone = async (msForm) => {
      const title = (msForm.title || "").trim();
      if (!title) return "judul wajib diisi";
      try {
        const body = { subject: title, projectId: 7, typeId: opTypeId(msForm.typeName || "Milestone"), description: msForm.desc || "" };
        const pid = RM_PRIO_TO_OP_ID(msForm.prio);
        if (pid) body.priorityId = pid;
        const r = await fetch("/api/dashboard/openproject/work-package", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(body)
        });
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "create gagal");
        const newId = d.workPackage && d.workPackage.id;
        if (newId && (msForm.docs.length || msForm.area || msForm.category)) {
          try {
            const store = await loadRoadmapIDB("roadmap_ms_docs_v1") || {};
            store[newId] = { area: msForm.area || "", category: msForm.category || "", docs: msForm.docs, createdAt: Date.now() };
            await saveRoadmapIDB(store, "roadmap_ms_docs_v1");
            setMsDocs(store);
          } catch (_) {
          }
        }
        await refreshOpCache();
        return null;
      } catch (e) {
        return String(e.message || e);
      }
    };
    const createFeatureChildren = async () => {
      if (!bdTarget) return;
      const parentId = Number(bdTarget.opId || bdTarget.id);
      if (!parentId) {
        setBdState({ saving: false, error: "Milestone belum punya OP id \u2014 push milestone dulu.", done: 0 });
        return;
      }
      const titles = bdFeatures.map((f) => f.title.trim()).filter(Boolean);
      if (!titles.length) {
        setBdState({ saving: false, error: "Isi minimal 1 judul feature.", done: 0 });
        return;
      }
      setBdState({ saving: true, error: "", done: 0 });
      let done = 0;
      try {
        for (const title of titles) {
          const r = await fetch("/api/dashboard/openproject/work-package", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ subject: title, projectId: 7, typeId: opTypeId("Feature"), parentId })
          });
          const d = await r.json();
          if (!d.ok) throw new Error(d.error || 'gagal di "' + title + '"');
          done += 1;
          setBdState({ saving: true, error: "", done });
        }
        await refreshOpCache();
        setBdState({ saving: false, error: "", done });
        setBdTarget(null);
      } catch (e) {
        setBdState({ saving: false, error: String(e.message || e) + " (" + done + "/" + titles.length + " terbuat)", done });
        await refreshOpCache();
      }
    };
    const saveWpDocs = async (opId, nextDocs) => {
      setMsDocs((prev) => {
        const cur = prev[opId] || { area: "", docs: [], createdAt: Date.now() };
        const next = { ...prev, [opId]: { ...cur, docs: nextDocs } };
        saveRoadmapIDB(next, "roadmap_ms_docs_v1");
        return next;
      });
    };
    const saveWpCategory = async (opId, cat) => {
      setMsDocs((prev) => {
        const cur = prev[opId] || { area: "", docs: [], createdAt: Date.now() };
        const next = { ...prev, [opId]: { ...cur, category: cat || "" } };
        saveRoadmapIDB(next, "roadmap_ms_docs_v1");
        return next;
      });
    };
    const persistCategoryVocab = (vocab, removed) => {
      setMsVocab(vocab);
      setCatRemoved(removed);
      (async () => {
        try {
          const cfg = await loadRoadmapIDB("roadmap_cfg_v1") || {};
          cfg.categoryVocab = vocab.map((c) => ({ slug: c.slug, name: c.name, tier: c.tier }));
          cfg.categoryVocabRemoved = removed;
          await saveRoadmapIDB(cfg, "roadmap_cfg_v1");
        } catch (_) {
        }
      })();
    };
    const addCategory = (name, tier) => {
      const nm = (name || "").trim();
      if (!nm) return;
      const base = slugifyCategory(nm);
      const taken = /* @__PURE__ */ new Set([...RM_CATEGORY_DEFAULTS.map((d) => d.slug), ...msVocab.map((c) => c.slug)]);
      let slug = base, n = 2;
      while (taken.has(slug)) {
        slug = base + "-" + n;
        n++;
      }
      persistCategoryVocab([...msVocab, { slug, name: nm, tier: tier === "supporting" ? "supporting" : "primary" }], catRemoved);
    };
    const renameCategory = (slug, name) => {
      const nm = (name || "").trim();
      if (!nm) return;
      persistCategoryVocab(msVocab.map((c) => c.slug === slug ? { ...c, name: nm } : c), catRemoved);
    };
    const setCategoryTier = (slug, tier) => {
      persistCategoryVocab(msVocab.map((c) => c.slug === slug ? { ...c, tier: tier === "supporting" ? "supporting" : "primary" } : c), catRemoved);
    };
    const deleteCategory = (slug) => {
      const isDefault = RM_CATEGORY_DEFAULTS.some((d) => d.slug === slug);
      const removed2 = isDefault ? Array.from(/* @__PURE__ */ new Set([...catRemoved || [], slug])) : catRemoved || [];
      const nextDocs = { ...msDocs };
      let changed = false;
      Object.keys(nextDocs).forEach((id) => {
        if (nextDocs[id] && nextDocs[id].category === slug) {
          nextDocs[id] = { ...nextDocs[id], category: "" };
          changed = true;
        }
      });
      if (changed) {
        setMsDocs(nextDocs);
        saveRoadmapIDB(nextDocs, "roadmap_ms_docs_v1");
      }
      if (catFilter === slug) setCatFilter("");
      persistCategoryVocab(msVocab.filter((c) => c.slug !== slug), removed2);
    };
    const RM_PRIO_TO_OP_NAME = { P0: "urgent", P1: "high", P2: "normal", P3: "low" };
    const RM_STATUS_TO_OP_NAME = { next: "new", done: "closed", now: "in progress", backlog: "new", hold: "on hold", blocked: "rejected" };
    const opIdByName = (list, name) => {
      const hit = (list || []).find((x) => String(x.name || "").trim().toLowerCase() === String(name || "").toLowerCase());
      return hit ? hit.id : null;
    };
    const personName = (pid) => {
      const p = opPeople.find((x) => String(x.id) === String(pid));
      return p ? p.name : pid || "";
    };
    const [opPushState, setOpPushState] = React.useState({});
    const pushOpToOP = async (wp) => {
      const o = opEdits[wp.id] || {};
      const v = opRowView(wp);
      const payload = {};
      const has = (k) => o[k] !== void 0 && o[k] !== null;
      if (o.subject != null) payload.subject = o.subject;
      const descEdited = o.desc != null;
      const metaEdited = o.impact != null || o.effort != null || o.testing != null || o.dependency != null;
      if (descEdited || metaEdited) {
        const metaLines = [];
        if (v.dependency) metaLines.push("Dependency: " + v.dependency);
        if (v.impact || v.effort || v.testing) metaLines.push("Impact/Effort/Testing: " + [v.impact || "-", v.effort || "-", v.testing || "-"].join(" / "));
        const MARK_A = "<!-- ROADMAP-META:START -->", MARK_B = "<!-- ROADMAP-META:END -->";
        const src = descEdited ? o.desc : String(wp.description || "");
        let baseDesc = String(src || "").replace(new RegExp(MARK_A + "[\\s\\S]*?" + MARK_B + "\\n?", "g"), "").replace(new RegExp("^[ \\t]*Impact/Effort/Testing:[ \\t]*[HMLhml-][ \\t]*/[ \\t]*[HMLhml-][ \\t]*/[ \\t]*[HMLhml-][ \\t]*[\\u000d\\u000a]*", "gm"), "").replace(new RegExp("^[ \\t]*Dependency:[ \\t]*.*[\\u000d\\u000a]*", "gm"), "").trimStart();
        payload.description = metaLines.length ? MARK_A + "\n" + metaLines.join("\n") + "\n" + MARK_B + "\n\n" + baseDesc : baseDesc;
      }
      if (o.prio != null) {
        const pid = opIdByName(opMeta.priorities, RM_PRIO_TO_OP_NAME[o.prio]);
        if (pid) payload.priorityId = pid;
      }
      if (o.opStatus != null) {
        const sid = opIdByName(opMeta.statuses, o.opStatus);
        if (sid) payload.statusId = sid;
      }
      if (o.opType != null) {
        const tid = opIdByName(opMeta.types, o.opType);
        if (tid) payload.typeId = tid;
      }
      if (has("assigneeId")) payload.assigneeId = o.assigneeId || null;
      if (has("responsibleId")) payload.responsibleId = o.responsibleId || null;
      if (Array.isArray(o.qa)) payload.qaAssigneeIds = o.qa.map((x) => Number(x)).filter(Boolean);
      if (o.startDate !== void 0) payload.startDate = o.startDate || "";
      if (o.dueDate !== void 0) payload.dueDate = o.dueDate || "";
      if (rmIsParentWp(wp) && (payload.startDate !== void 0 || payload.dueDate !== void 0)) {
        delete payload.startDate;
        delete payload.dueDate;
        const why = rmIsContainerType(wp) ? "tipe " + (wp.typeName || "container") : "punya sub-task";
        try {
          console.warn("[push] #" + wp.id + " parent (" + why + ") \u2014 tanggal tidak dipush; OP akumulasi dari child.");
        } catch (_) {
        }
      }
      if (rmEstDiffers(wp)) {
        const total = rmEstTotalHours(wp);
        payload.estimatedTime = rmHoursToIso(total);
      }
      if (Object.keys(payload).length === 0) {
        setOpPushState((p) => ({ ...p, [wp.id]: "ok" }));
        return true;
      }
      setOpPushState((p) => ({ ...p, [wp.id]: "saving" }));
      try {
        const r = await fetch("/api/dashboard/openproject/work-package/" + encodeURIComponent(wp.id), {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload)
        });
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "push gagal");
        setOpPushState((p) => ({ ...p, [wp.id]: "ok" }));
        return true;
      } catch (e) {
        setOpPushState((p) => ({ ...p, [wp.id]: String(e.message || e) }));
        return false;
      }
    };
    const [opBulkPush, setOpBulkPush] = React.useState(null);
    const dirtyOpIds = (scopeRows) => {
      const ids = new Set(scopeRows.map((w) => String(w.id)));
      const fromOverlay = Object.keys(opEdits).filter((id) => ids.has(String(id)) && opEdits[id] && Object.keys(opEdits[id]).length > 0);
      const fromEst = scopeRows.filter((w) => rmEstDiffers(w)).map((w) => String(w.id));
      return Array.from(/* @__PURE__ */ new Set([...fromOverlay, ...fromEst]));
    };
    const pushAllOpToOP = async (scopeRows) => {
      const ids = dirtyOpIds(scopeRows);
      if (!ids.length) {
        setOpBulkPush({ total: 0, done: 0, ok: 0, fail: 0, running: false, errors: [] });
        setTimeout(() => setOpBulkPush(null), 2500);
        return;
      }
      setOpBulkPush({ total: ids.length, done: 0, ok: 0, fail: 0, running: true, errors: [], note: "sync cache\u2026" });
      const fresh = await refreshOpCache();
      const rows = fresh && fresh.rows || opCache.rows || [];
      const byId = Object.fromEntries(rows.map((w) => [String(w.id), w]));
      const preErrors = fresh ? [] : [{ id: "-", msg: "refresh cache gagal \u2014 push pakai cache lama (desc bisa stale)" }];
      setOpBulkPush({ total: ids.length, done: 0, ok: 0, fail: 0, running: true, errors: [...preErrors] });
      let ok = 0, fail = 0;
      const errors = [];
      const pushedOk = [];
      for (const id of ids) {
        const wp = byId[String(id)];
        if (!wp) {
          fail++;
          errors.push({ id, msg: "WP tak ada di cache" });
          setOpBulkPush({ total: ids.length, done: ok + fail, ok, fail, running: true, errors: [...errors] });
          continue;
        }
        const good = await pushOpToOP(wp);
        if (good) {
          ok++;
          pushedOk.push(String(id));
        } else {
          fail++;
          errors.push({ id, msg: opPushState[id] || "gagal" });
        }
        setOpBulkPush({ total: ids.length, done: ok + fail, ok, fail, running: true, errors: [...errors] });
      }
      if (pushedOk.length) {
        const fresh2 = await refreshOpCache();
        if (fresh2) setOpEdits((p) => {
          const n = { ...p };
          pushedOk.forEach((id) => {
            delete n[id];
          });
          return n;
        });
      }
      setOpBulkPush({ total: ids.length, done: ids.length, ok, fail, running: false, errors });
      if (!fail) setTimeout(() => setOpBulkPush(null), 2500);
    };
    const estBulkRunningRef = React.useRef(false);
    const [estSelect, setEstSelect] = React.useState(() => /* @__PURE__ */ new Set());
    const [estActiveSecs, setEstActiveSecs] = React.useState(() => /* @__PURE__ */ new Set());
    const [estDoneIds, setEstDoneIds] = React.useState(() => /* @__PURE__ */ new Set());
    const estBulkStopRef = React.useRef(false);
    const estBulkAbortRef = React.useRef(null);
    const toggleEstSelect = (wpId) => setEstSelect((prev) => {
      const n = new Set(prev);
      const k = String(wpId);
      n.has(k) ? n.delete(k) : n.add(k);
      return n;
    });
    const bulkSetCategory = (slug) => {
      const ids = Array.from(estSelect);
      if (!ids.length || !slug) return;
      setMsDocs((prev) => {
        const next = { ...prev };
        ids.forEach((id) => {
          next[id] = { ...next[id] || {}, category: slug };
        });
        try {
          saveRoadmapIDB(next, "roadmap_ms_docs_v1");
        } catch (_) {
        }
        return next;
      });
    };
    const refreshEstDoneIds = async () => {
      try {
        const all = await window.loadRoadmapIDB(RM_EST_KEY) || {};
        const done = new Set(Object.keys(all).filter((id) => rmIsEstimated(all[id])));
        setEstDoneIds(done);
        return done;
      } catch (_) {
        return estDoneIds;
      }
    };
    React.useEffect(() => {
      refreshEstDoneIds();
      const onUpd = () => refreshEstDoneIds();
      window.addEventListener("rm-estimate-updated", onUpd);
      return () => window.removeEventListener("rm-estimate-updated", onUpd);
    }, []);
    const toggleSectionSelect = async (bkey, rows) => {
      const active = estActiveSecs.has(bkey);
      if (active) {
        setEstActiveSecs((prev) => {
          const n = new Set(prev);
          n.delete(bkey);
          return n;
        });
        setEstSelect((prev) => {
          const n = new Set(prev);
          rows.forEach((w) => n.delete(String(w.id)));
          return n;
        });
      } else {
        const done = await refreshEstDoneIds();
        setEstActiveSecs((prev) => {
          const n = new Set(prev);
          n.add(bkey);
          return n;
        });
        setEstSelect((prev) => {
          const n = new Set(prev);
          rows.forEach((w) => {
            if (!done.has(String(w.id))) n.add(String(w.id));
          });
          return n;
        });
      }
    };
    const estPush = (o) => {
      try {
        window.__rmBulkLast = o;
        window.dispatchEvent(new CustomEvent("rm-bulk-estimate-progress", { detail: o }));
      } catch (_) {
      }
    };
    const estTargets = async (scopeRows) => {
      const all = await window.loadRoadmapIDB(RM_EST_KEY) || {};
      let rows = (scopeRows || []).filter((w) => !rmIsParentWp(w) && !rmIsEstimated(all[w.id]));
      if (estSelect.size) rows = rows.filter((w) => estSelect.has(String(w.id)));
      return rows;
    };
    const runBulkEstimate = async (scopeRows) => {
      if (estBulkRunningRef.current) return;
      const targets = await estTargets(scopeRows);
      if (!targets.length) {
        estPush({ total: 0, done: 0, ok: 0, fail: 0, running: false, note: "Tidak ada WP yang perlu diestimasi di scope ini." });
        return;
      }
      estBulkStopRef.current = false;
      estBulkRunningRef.current = true;
      let ok = 0, fail = 0, done = 0, consecFail = 0;
      const errors = [];
      estPush({ total: targets.length, done, ok, fail, running: true, current: null, errors: [] });
      for (const wp of targets) {
        if (estBulkStopRef.current) break;
        estPush({ total: targets.length, done, ok, fail, running: true, current: { id: wp.id, subject: wp.subject || "" }, errors: [...errors] });
        const v = opRowView(wp);
        const ctx = rmBuildEstimateCtx(wp, v, msDocs);
        const ac = new AbortController();
        estBulkAbortRef.current = ac;
        try {
          const next = await rmPostEstimate(wp.id, ctx, ac.signal);
          await rmPersistEstimate(wp.id, next);
          ok++;
          consecFail = 0;
        } catch (e) {
          if (estBulkStopRef.current && e.name === "AbortError") {
            break;
          }
          if (e.is429) {
            await new Promise((r) => setTimeout(r, 3e3));
            if (estBulkStopRef.current) break;
            try {
              const next = await rmPostEstimate(wp.id, ctx, ac.signal);
              await rmPersistEstimate(wp.id, next);
              ok++;
              consecFail = 0;
            } catch (e2) {
              if (estBulkStopRef.current && e2.name === "AbortError") break;
              fail++;
              consecFail++;
              errors.push({ id: wp.id, msg: e2.message || "gagal (429 retry)" });
            }
          } else {
            fail++;
            consecFail++;
            errors.push({ id: wp.id, msg: e.message || "gagal" });
          }
        } finally {
          estBulkAbortRef.current = null;
        }
        done++;
        estPush({ total: targets.length, done, ok, fail, running: true, current: null, errors: [...errors] });
        if (consecFail >= 5) {
          errors.push({ id: "-", msg: "Auto-pause: 5 gagal beruntun (upstream mungkin down / overload)." });
          break;
        }
      }
      estBulkRunningRef.current = false;
      estPush({ total: targets.length, done, ok, fail, running: false, current: null, errors: [...errors], stopped: estBulkStopRef.current });
    };
    const [opRels, setOpRels] = React.useState({});
    const [relDraft, setRelDraft] = React.useState({ toId: "", type: "relates", q: "", picked: null });
    const relMatches = React.useMemo(() => {
      const q = (relDraft.q || "").trim().toLowerCase();
      if (!q) return [];
      const rows = opCache.rows || [];
      const byId = /^\d+$/.test(q);
      const out = [];
      for (const w of rows) {
        const idStr = String(w.id);
        const hit = byId ? idStr.includes(q) : (w.subject || "").toLowerCase().includes(q);
        if (hit) {
          out.push(w);
          if (out.length >= 12) break;
        }
      }
      return out;
    }, [relDraft.q, opCache.rows]);
    const REL_TYPE_OPTS = [
      ["relates", "relates to"],
      ["follows", "follows (depends on)"],
      ["precedes", "precedes (blocked by this)"],
      ["blocks", "blocks"],
      ["requires", "requires"]
    ];
    const loadRels = async (wpId) => {
      setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, loading: true, error: "" } }));
      try {
        const r = await fetch("/api/dashboard/openproject/work-package/" + encodeURIComponent(wpId) + "/relations");
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "gagal load relasi");
        setOpRels((p) => ({ ...p, [wpId]: { loading: false, error: "", list: d.relations || [] } }));
      } catch (e) {
        setOpRels((p) => ({ ...p, [wpId]: { loading: false, error: String(e.message || e), list: [] } }));
      }
    };
    const addRel = async (wpId, toId, type) => {
      const tid = parseInt(String(toId).replace(/[^0-9]/g, ""), 10);
      if (!tid) {
        setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, error: "Isi OP id tujuan." } }));
        return;
      }
      setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, loading: true, error: "" } }));
      try {
        const r = await fetch("/api/dashboard/openproject/work-package/" + encodeURIComponent(wpId) + "/relations", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ toId: tid, type })
        });
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "gagal buat relasi");
        setRelDraft({ toId: "", type, q: "", picked: null });
        await loadRels(wpId);
      } catch (e) {
        setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, loading: false, error: String(e.message || e) } }));
      }
    };
    const removeRel = async (wpId, relId) => {
      setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, loading: true, error: "" } }));
      try {
        const r = await fetch("/api/dashboard/openproject/relation/" + encodeURIComponent(relId), { method: "DELETE" });
        const d = await r.json();
        if (!d.ok) throw new Error(d.error || "gagal hapus relasi");
        await loadRels(wpId);
      } catch (e) {
        setOpRels((p) => ({ ...p, [wpId]: { ...p[wpId] || {}, loading: false, error: String(e.message || e) } }));
      }
    };
    const AV = { DC: "#3b82f6", NY: "#a78bfa", AG: "#22c55e", RS: "#06b6d4" };
    const FULL = { DC: "Dany Christian", NY: "Naftal Yunior", AG: "Agung D", RS: "Rizky S" };
    const ROLE = { DC: "Assignee", NY: "QA Assignee", AG: "Accountable", RS: "Reviewer" };
    const ROLE_PEOPLE = Object.keys(FULL).map((k) => ({ id: k, name: FULL[k], color: AV[k], ini: k }));
    const [expanded, setExpanded] = React.useState({});
    const [rmHiRel, setRmHiRel] = React.useState(null);
    const [rmFocusRel, setRmFocusRel] = React.useState(null);
    const rmHiTimer = React.useRef(null);
    const rmFlashRel = React.useCallback((ids, scrollToId, label) => {
      const s = new Set(ids.map(String));
      setRmHiRel({ ids: s, ts: Date.now() });
      setRmFocusRel({ ids: s, anchorId: scrollToId != null ? String(scrollToId) : null, label: label || null });
      if (rmHiTimer.current) clearTimeout(rmHiTimer.current);
      rmHiTimer.current = setTimeout(() => setRmHiRel(null), 2200);
      if (scrollToId != null) {
        setTimeout(() => {
          try {
            const el = document.querySelector('[data-rmwp="' + scrollToId + '"]');
            if (el) el.scrollIntoView({ block: "center", behavior: "smooth" });
          } catch (_) {
          }
        }, 30);
      }
    }, []);
    const rmClearFocus = React.useCallback(() => {
      setRmFocusRel(null);
      setRmHiRel(null);
    }, []);
    const rmFocusBanner = rmFocusRel ? /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", top: 0, zIndex: 40, display: "flex", alignItems: "center", gap: 10, padding: "7px 14px", background: "#f59e0b1f", borderBottom: "1px solid #f59e0b55", fontSize: 11 } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 800, color: "#f59e0b" } }, "\u229E Fokus relasi"), /* @__PURE__ */ React.createElement("span", { style: { color: "#cbd5e1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", flex: 1 } }, "Menampilkan hanya ", rmFocusRel.label || "parent + sub-task", " (", rmFocusRel.ids.size, " task)"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: rmClearFocus, style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 5, padding: "3px 10px", fontSize: 10, fontWeight: 800, cursor: "pointer" } }, "\u2715 Keluar (ESC)")) : null;
    React.useEffect(() => {
      if (!rmFocusRel) return;
      const onKey = (e) => {
        if (e.key === "Escape") rmClearFocus();
      };
      window.addEventListener("keydown", onKey);
      return () => window.removeEventListener("keydown", onKey);
    }, [rmFocusRel, rmClearFocus]);
    const [rmq, setRmq] = React.useState("");
    const [assignMap, setAssignMap] = React.useState({});
    React.useEffect(() => {
      loadRoadmapIDB("roadmap_assignees_v1").then((m) => {
        if (m && typeof m === "object") setAssignMap(m);
      }).catch(() => {
      });
    }, []);
    const saveAssignees = (taskName, list) => setAssignMap((m) => {
      const next = { ...m, [taskName]: list };
      saveRoadmapIDB(next, "roadmap_assignees_v1");
      return next;
    });
    const [roleTask, setRoleTask] = React.useState(null);
    const [opAssign, setOpAssign] = React.useState(null);
    const [tip, setTip] = React.useState(null);
    const [rmBarTip, setRmBarTip] = React.useState(null);
    const rmBarTipTimer = React.useRef(null);
    const barTip = (text) => ({
      onMouseEnter: (e) => {
        const x = e.clientX, y = e.clientY;
        if (rmBarTipTimer.current) clearTimeout(rmBarTipTimer.current);
        rmBarTipTimer.current = setTimeout(() => setRmBarTip({ x, y, text }), 100);
      },
      onMouseMove: (e) => {
        const x = e.clientX, y = e.clientY;
        setRmBarTip((t) => t ? { ...t, x, y } : t);
      },
      onMouseLeave: () => {
        if (rmBarTipTimer.current) {
          clearTimeout(rmBarTipTimer.current);
          rmBarTipTimer.current = null;
        }
        setRmBarTip(null);
      }
    });
    const toggle = (rowId) => setExpanded((e) => ({ ...e, [rowId]: !e[rowId] }));
    const bdClick = (rowId, taskObj) => {
      setExpanded((e) => e[rowId] ? e : { ...e, [rowId]: true });
      setBdTarget(taskObj);
    };
    const DESC = {
      Impact: { H: "High \u2014 critical path", M: "Medium \u2014 valued, parallelizable", L: "Low \u2014 nice to have" },
      Effort: { H: "High \u2014 3+ sprint points", M: "Medium \u2014 1-2 sprints", L: "Low \u2014 under a sprint" },
      Testing: { H: "High \u2014 E2E + integration", M: "Medium \u2014 unit + smoke", L: "Low \u2014 spot check" }
    };
    const COLW = { num: 28, task: 260, area: 100, prio: 50, status: 90, eim: 50, assignee: 90 };
    const txt = (w, color, size, bold, extra) => ({ width: w, flexShrink: 0, color, fontSize: size, fontWeight: bold ? 700 : 400, textAlign: "left", ...extra || {} });
    const flatAssignees = (list) => (Array.isArray(list) ? list : []).flatMap((slot) => Array.isArray(slot) ? slot : slot ? [slot] : []).filter(Boolean).map((a) => typeof a === "object" ? a : { ini: a, color: AV[a], name: FULL[a] || a });
    const avatars = (rowId, taskName, list, onOpen) => {
      const CAP = 3;
      const flat = flatAssignees(list);
      const shown = flat.slice(0, CAP);
      const extra = flat.length - shown.length;
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          style: { width: COLW.assignee, flexShrink: 0, minHeight: 22, display: "flex", alignItems: "center", cursor: "pointer" },
          onClick: (e) => {
            e.stopPropagation();
            onOpen ? onOpen() : setRoleTask({ id: rowId, task: taskName, list });
          }
        },
        shown.length === 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#475569", border: "1px dashed #334155", borderRadius: 11, padding: "2px 8px" } }, "+ assign"),
        shown.map((a, i) => /* @__PURE__ */ React.createElement(
          "div",
          {
            key: i,
            onMouseEnter: (e) => {
              const r = e.currentTarget.getBoundingClientRect();
              setTip({ x: r.left, y: r.bottom + 4, a: a.ini, name: a.name });
            },
            onMouseLeave: () => setTip(null),
            style: { width: 22, height: 22, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: (a.color || "#475569") + "30", borderRadius: 11, marginLeft: i === 0 ? 0 : -6, outline: i === 0 ? "none" : "2px solid #0f172a", outlineOffset: -1, zIndex: 10 - i }
          },
          /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, fontWeight: 700, color: a.color || "#94a3b8" } }, a.ini)
        )),
        extra > 0 && /* @__PURE__ */ React.createElement("div", { style: { width: 22, height: 22, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", background: "#334155", borderRadius: 11, marginLeft: -6, outline: "2px solid #0f172a", outlineOffset: -1, zIndex: 1 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, fontWeight: 700, color: "#cbd5e1" } }, "+", extra))
      );
    };
    const InlineEdit = ({ value, onSave, multiline, placeholder, style, viewMaxHeight }) => {
      const [editing, setEditing] = React.useState(false);
      const [val, setVal] = React.useState(value);
      const taRef = React.useRef(null);
      const resizingRef = React.useRef(false);
      React.useEffect(() => {
        if (!editing) setVal(value);
      }, [value, editing]);
      React.useEffect(() => {
        if (editing && multiline && taRef.current) {
          const ta = taRef.current;
          ta.style.height = "auto";
          ta.style.height = Math.max(ta.scrollHeight, 48) + "px";
        }
      }, [editing, multiline]);
      const commit = () => {
        setEditing(false);
        if (val !== value) onSave(val);
      };
      const common = {
        autoFocus: true,
        value: val,
        onChange: (e) => setVal(e.target.value),
        onClick: (e) => e.stopPropagation(),
        onMouseDown: (e) => e.stopPropagation(),
        style: { width: "100%", boxSizing: "border-box", background: "#0f172a", border: "1px solid #3b82f6", borderRadius: 4, color: "#e5e7eb", fontSize: 12, fontFamily: "inherit", padding: "4px 6px", outline: "none", ...style || {} }
      };
      if (editing) return multiline ? /* @__PURE__ */ React.createElement(
        "textarea",
        {
          ...common,
          ref: taRef,
          style: { ...common.style, resize: "vertical", minHeight: 48, overflow: "auto" },
          onMouseDown: (e) => {
            e.stopPropagation();
            resizingRef.current = true;
          },
          onMouseUp: () => {
            resizingRef.current = false;
          },
          onBlur: () => {
            if (!resizingRef.current) commit();
          },
          onKeyDown: (e) => {
            if (e.key === "Enter" && !e.shiftKey) {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") setEditing(false);
          }
        }
      ) : /* @__PURE__ */ React.createElement(
        "input",
        {
          ...common,
          onBlur: () => setEditing(false),
          onKeyDown: (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              commit();
            }
            if (e.key === "Escape") setEditing(false);
          }
        }
      );
      if (multiline) {
        let html = "";
        try {
          html = window.marked ? window.marked.parse(String(value || "")) : String(value || "");
        } catch (e) {
          html = String(value || "");
        }
        const hasVal = String(value || "").trim().length > 0;
        return /* @__PURE__ */ React.createElement(
          "div",
          {
            onDoubleClick: () => setEditing(true),
            onClick: (e) => e.stopPropagation(),
            onMouseDown: (e) => e.stopPropagation(),
            onWheel: (e) => e.stopPropagation(),
            title: "Double-click untuk edit, Enter untuk simpan",
            className: "rm-md",
            style: { cursor: "text", ...viewMaxHeight ? { maxHeight: viewMaxHeight, overflowY: "auto" } : {}, ...style || {} }
          },
          hasVal ? /* @__PURE__ */ React.createElement("div", { dangerouslySetInnerHTML: { __html: html } }) : /* @__PURE__ */ React.createElement("span", { style: { color: "#475569" } }, placeholder || "\u2014")
        );
      }
      return /* @__PURE__ */ React.createElement(
        "span",
        {
          onDoubleClick: () => setEditing(true),
          title: "Double-click untuk edit, Enter untuk simpan",
          style: { cursor: "text", borderBottom: "1px dashed #334155", wordBreak: "break-word", ...style || {} }
        },
        value || /* @__PURE__ */ React.createElement("span", { style: { color: "#475569" } }, placeholder || "\u2014")
      );
    };
    const AV_COLORS = ["#3b82f6", "#a78bfa", "#22c55e", "#06b6d4", "#f59e0b", "#ef4444", "#ec4899", "#14b8a6"];
    const iniOf = (name) => String(name || "").trim().split(/\s+/).slice(0, 2).map((w) => w[0] || "").join("").toUpperCase() || "?";
    const colorOf = (key) => {
      const s = String(key || "");
      let h = 0;
      for (let i = 0; i < s.length; i++) h = h * 31 + s.charCodeAt(i) >>> 0;
      return AV_COLORS[h % AV_COLORS.length];
    };
    const Avatar = ({ name, size, color, label }) => {
      const sz = size || 22;
      const c = color || colorOf(name);
      return /* @__PURE__ */ React.createElement("span", { style: { width: sz, height: sz, flexShrink: 0, display: "inline-flex", alignItems: "center", justifyContent: "center", background: c + "30", borderRadius: sz / 2, fontSize: sz * 0.4, fontWeight: 700, color: c } }, label || iniOf(name));
    };
    const MemberSelect = ({ mode, value, people, onChange, placeholder }) => {
      const [open, setOpen] = React.useState(false);
      const [q, setQ] = React.useState("");
      const ref = React.useRef(null);
      React.useEffect(() => {
        if (!open) return;
        const h = (e) => {
          if (ref.current && !ref.current.contains(e.target)) setOpen(false);
        };
        document.addEventListener("mousedown", h);
        return () => document.removeEventListener("mousedown", h);
      }, [open]);
      const byId = Object.fromEntries((people || []).map((p) => [String(p.id), p]));
      const sel = mode === "multi" ? Array.isArray(value) ? value.map(String) : [] : value != null && value !== "" ? [String(value)] : [];
      const filtered = (people || []).filter((p) => p.name.toLowerCase().includes(q.trim().toLowerCase()));
      const rowStyle = { display: "flex", alignItems: "center", gap: 8, padding: "6px 10px", cursor: "pointer", fontSize: 12, color: "#e5e7eb" };
      const chevron = /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", color: "#64748b", fontSize: 10 } }, "\u25BE");
      const pickSingle = (id) => {
        onChange(id);
        setOpen(false);
      };
      const toggleMulti = (id) => {
        const s = new Set(sel);
        s.has(String(id)) ? s.delete(String(id)) : s.add(String(id));
        onChange(Array.from(s).map((k) => byId[k] ? byId[k].id : k));
      };
      return /* @__PURE__ */ React.createElement("div", { ref, style: { position: "relative", minWidth: 180 }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { onClick: () => setOpen((o) => !o), style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", minHeight: 34, background: "#0f172a", border: "1px solid #263244", borderRadius: 8, padding: "4px 8px", cursor: "pointer" } }, sel.length === 0 && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#475569" } }, placeholder || "Pilih member\u2026"), mode === "single" && sel.length > 0 && byId[sel[0]] && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(Avatar, { name: byId[sel[0]].name, color: byId[sel[0]].color, label: byId[sel[0]].ini, size: 20 }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, color: "#e5e7eb" } }, byId[sel[0]].name)), mode === "multi" && sel.map((id) => byId[id] && /* @__PURE__ */ React.createElement("span", { key: id, style: { display: "inline-flex", alignItems: "center", gap: 5, background: "#1e293b", border: "1px solid #334155", borderRadius: 999, padding: "2px 6px 2px 2px" } }, /* @__PURE__ */ React.createElement(Avatar, { name: byId[id].name, color: byId[id].color, label: byId[id].ini, size: 18 }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#cbd5e1" } }, byId[id].name), /* @__PURE__ */ React.createElement("span", { onClick: (e) => {
        e.stopPropagation();
        toggleMulti(id);
      }, style: { cursor: "pointer", color: "#64748b", fontSize: 12, padding: "0 2px" } }, "\u2715"))), chevron), open && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", top: "calc(100% + 4px)", left: 0, zIndex: 50, width: 260, background: "#111827", border: "1px solid #263244", borderRadius: 10, boxShadow: "0 10px 30px rgba(0,0,0,0.5)", overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, padding: "8px 10px", borderBottom: "1px solid #1e293b" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontSize: 12 } }, "\u2315"), /* @__PURE__ */ React.createElement("input", { autoFocus: true, value: q, onChange: (e) => setQ(e.target.value), placeholder: "Cari member\u2026", style: { flex: 1, background: "transparent", border: "none", outline: "none", color: "#e5e7eb", fontSize: 12 } })), /* @__PURE__ */ React.createElement("div", { style: { maxHeight: 220, overflowY: "auto" } }, mode === "single" && /* @__PURE__ */ React.createElement("div", { onClick: () => pickSingle(null), style: { ...rowStyle, color: "#94a3b8" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 20, textAlign: "center" } }, "\u2013"), " none"), mode === "multi" && filtered.length > 0 && /* @__PURE__ */ React.createElement("div", { onClick: () => onChange(sel.length === people.length ? [] : people.map((p) => p.id)), style: { ...rowStyle, borderBottom: "1px solid #1e293b" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 16, height: 16, border: "1px solid #475569", borderRadius: 3, background: sel.length === people.length ? "#3b82f6" : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#fff" } }, sel.length === people.length ? "\u2713" : ""), "Select all ", /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 11, color: "#64748b" } }, sel.length, " / ", people.length)), filtered.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { padding: "10px", fontSize: 12, color: "#64748b" } }, "Tak ada member."), filtered.map((p) => {
        const on = sel.includes(String(p.id));
        return /* @__PURE__ */ React.createElement("div", { key: p.id, onClick: () => mode === "multi" ? toggleMulti(p.id) : pickSingle(p.id), style: { ...rowStyle, background: mode === "single" && on ? "#3b82f622" : "transparent" } }, mode === "multi" && /* @__PURE__ */ React.createElement("span", { style: { width: 16, height: 16, flexShrink: 0, border: "1px solid #475569", borderRadius: 3, background: on ? "#3b82f6" : "transparent", display: "inline-flex", alignItems: "center", justifyContent: "center", fontSize: 10, color: "#fff" } }, on ? "\u2713" : ""), /* @__PURE__ */ React.createElement(Avatar, { name: p.name, color: p.color, label: p.ini, size: 20 }), /* @__PURE__ */ React.createElement("span", null, p.name), mode === "single" && on && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", color: "#3b82f6" } }, "\u2713"));
      }))));
    };
    const suppressClick = React.useRef(false);
    const monthAbsToISO = (idx, atEnd) => {
      const realMonth = (9 + idx) % 12, realYear = Q0_YEAR + Math.floor((9 + idx) / 12);
      const day = atEnd ? new Date(realYear, realMonth + 1, 0).getDate() : 1;
      return realYear + "-" + String(realMonth + 1).padStart(2, "0") + "-" + String(day).padStart(2, "0");
    };
    const weekToISO = (monthAbsIdx, week, atEnd) => {
      const segs = monthWeeks(monthAbsIdx);
      const seg = segs[Math.min(week, segs.length) - 1] || segs[segs.length - 1];
      return atEnd ? seg.eISO : seg.sISO;
    };
    const [barDrag, setBarDrag] = React.useState(null);
    const barDragRef = React.useRef(null);
    React.useEffect(() => {
      barDragRef.current = barDrag;
    }, [barDrag]);
    React.useEffect(() => {
      const onUp = () => {
        const d = barDragRef.current;
        if (!d) return;
        if (d.kind === "q") setQuarterRange(d.wpId, d.anchor, d.hover);
        else setWeekRange(d.wpId, d.monthAbs, d.anchor, d.hover);
        suppressClick.current = true;
        setBarDrag(null);
      };
      window.addEventListener("mouseup", onUp);
      return () => window.removeEventListener("mouseup", onUp);
    }, []);
    const [rmPxDrag, setRmPxDrag] = React.useState(null);
    const rmPxDragRef = React.useRef(null);
    React.useEffect(() => {
      rmPxDragRef.current = rmPxDrag;
    }, [rmPxDrag]);
    const rmAddDays = (iso, n) => {
      const d = /* @__PURE__ */ new Date(iso + "T00:00:00Z");
      d.setUTCDate(d.getUTCDate() + n);
      return d.toISOString().slice(0, 10);
    };
    React.useEffect(() => {
      const onMove = (e) => {
        const d = rmPxDragRef.current;
        if (!d) return;
        const dDays = Math.round((e.clientX - d.startX) / d.pxPerDay);
        if (dDays !== d.dDays) setRmPxDrag((p) => p ? { ...p, dDays } : p);
      };
      const onUp = () => {
        const d = rmPxDragRef.current;
        if (!d) return;
        if (d.dDays !== 0) {
          if (d.mode === "move") {
            setOpEdit(d.wpId, "startDate", rmAddDays(d.origStart, d.dDays));
            setOpEdit(d.wpId, "dueDate", rmAddDays(d.origDue, d.dDays));
          } else if (d.mode === "l") {
            let ns = rmAddDays(d.origStart, d.dDays);
            if (ns > d.origDue) ns = d.origDue;
            setOpEdit(d.wpId, "startDate", ns);
          } else if (d.mode === "r") {
            let ne = rmAddDays(d.origDue, d.dDays);
            if (ne < d.origStart) ne = d.origStart;
            setOpEdit(d.wpId, "dueDate", ne);
          }
        }
        suppressClick.current = true;
        setRmPxDrag(null);
      };
      window.addEventListener("mousemove", onMove);
      window.addEventListener("mouseup", onUp);
      return () => {
        window.removeEventListener("mousemove", onMove);
        window.removeEventListener("mouseup", onUp);
      };
    }, []);
    const setQuarterRange = (wpId, a, b) => {
      const lo = Math.min(a, b), hi = Math.max(a, b);
      setOpEdit(wpId, "startDate", monthAbsToISO(lo, false));
      setOpEdit(wpId, "dueDate", monthAbsToISO(hi, true));
    };
    const setWeekRange = (wpId, monthAbsIdx, a, b) => {
      const lo = Math.min(a, b), hi = Math.max(a, b);
      setOpEdit(wpId, "startDate", weekToISO(monthAbsIdx, lo, false));
      setOpEdit(wpId, "dueDate", weekToISO(monthAbsIdx, hi, true));
    };
    const barQuarterEdit = (wp, qIdx) => {
      const v = opRowView(wp);
      const span = opSpanFromDates({ startDate: v.startDate, dueDate: v.dueDate });
      const drag = barDrag && barDrag.wpId === wp.id && barDrag.kind === "q" ? barDrag : null;
      const dragLo = drag ? Math.min(drag.anchor, drag.hover) : null, dragHi = drag ? Math.max(drag.anchor, drag.hover) : null;
      return /* @__PURE__ */ React.createElement("div", { key: qIdx, style: { width: 152, flexShrink: 0, display: "flex", gap: 2, justifyContent: "center", alignItems: "center" } }, [0, 1, 2].map((mi) => {
        const m = qIdx * 3 + mi;
        const inDrag = drag && m >= dragLo && m <= dragHi;
        const on = !drag && span && m >= span[0] && m <= span[1];
        const sISO = monthAbsToISO(m, false), eISO = monthAbsToISO(m, true);
        const realMo = (9 + m) % 12, realYr = Q0_YEAR + Math.floor((9 + m) / 12);
        const moName = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][realMo] + " " + realYr;
        const tip2 = moName + " (" + sISO.slice(8) + "\u2013" + eISO.slice(8) + ") \xB7 drag untuk set rentang";
        return /* @__PURE__ */ React.createElement(
          "div",
          {
            key: mi,
            title: tip2,
            onMouseDown: (e) => {
              e.stopPropagation();
              e.preventDefault();
              setBarDrag({ wpId: wp.id, kind: "q", anchor: m, hover: m });
            },
            onMouseEnter: () => {
              if (barDragRef.current && barDragRef.current.wpId === wp.id && barDragRef.current.kind === "q") setBarDrag((d) => ({ ...d, hover: m }));
            },
            onClick: (e) => e.stopPropagation(),
            style: { width: 45, flexShrink: 0, height: 22, padding: "6px 0", display: "flex", cursor: "ew-resize" }
          },
          /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 10, background: inDrag ? "#3b82f6" : on ? "#f59e0b80" : "#1e293b", borderRadius: 5, transition: "background .1s" } })
        );
      }));
    };
    const relFocusBanner = relFocus != null && (() => {
      const wp = (opCache.rows || []).find((w) => w.id === relFocus);
      const n = (relMap.get(relFocus) || []).length;
      return /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", top: 10, left: "50%", transform: "translateX(-50%)", zIndex: 300, display: "flex", alignItems: "center", gap: 10, background: "#312e81", color: "#e0e7ff", border: "1px solid #6366f1", borderRadius: 999, padding: "6px 14px", fontSize: 11, fontWeight: 700, boxShadow: "0 4px 18px #0008" } }, /* @__PURE__ */ React.createElement("span", null, "\u{1F517} Dependency #", relFocus, wp ? " \xB7 " + (wp.subject || "") : "", " \u2014 ", n, " task berelasi"), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => setRelFocus(null),
          style: { background: "#6366f1", color: "#fff", border: "none", borderRadius: 999, padding: "2px 10px", fontSize: 10, fontWeight: 800, cursor: "pointer" }
        },
        "\u2715 tampilkan semua"
      ));
    })();
    const qPopupEl = qPopup && (() => {
      const hasMi = qPopup.mi != null;
      const cur = (hasMi ? qlGetMonth(qLink, qPopup.label, qPopup.mi) : qlQuarterUnion(qLink, qPopup.label)) || null;
      const q = QUARTERS.find((x) => x.label === qPopup.label);
      return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { onClick: () => setQPopup(null), style: { position: "fixed", inset: 0, zIndex: 290 } }), /* @__PURE__ */ React.createElement(
        QLinkPopup,
        {
          x: qPopup.x,
          y: qPopup.y,
          qLabel: qPopup.label,
          months: q ? q.months : [],
          versions: opVersions,
          current: cur,
          activeMi: hasMi ? qPopup.mi : null,
          onClose: () => setQPopup(null),
          onUnlink: () => {
            setQLink((m) => qlClear(m, qPopup.label, hasMi ? qPopup.mi : null));
            setQPopup(null);
          },
          onLink: (payload) => {
            setQLink((m) => qlWrite(m, qPopup.label, payload, hasMi ? qPopup.mi : null));
            setQPopup(null);
          }
        }
      ));
    })();
    const tipEl = tip && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", left: tip.x, top: tip.y, zIndex: 100, background: "#111827", border: "1px solid #263244", borderRadius: 6, padding: 8, fontSize: 11, color: "#e6eaf1", display: "flex", alignItems: "center", gap: 8, pointerEvents: "none" } }, /* @__PURE__ */ React.createElement("span", { style: { width: 20, height: 20, display: "inline-flex", alignItems: "center", justifyContent: "center", background: (AV[tip.a] || "#475569") + "30", borderRadius: 10, fontSize: 9, fontWeight: 700, color: AV[tip.a] || "#94a3b8" } }, tip.a), /* @__PURE__ */ React.createElement("span", null, tip.name || FULL[tip.a] || tip.a, " / ", ROLE[tip.a] || "Assignee"));
    const rmBarTipEl = rmBarTip && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", left: Math.min(rmBarTip.x + 12, (typeof window !== "undefined" ? window.innerWidth : 9999) - 260), top: rmBarTip.y + 16, zIndex: 100, background: "#111827", border: "1px solid #263244", borderRadius: 6, padding: "6px 9px", fontSize: 11, color: "#e6eaf1", whiteSpace: "nowrap", pointerEvents: "none", boxShadow: "0 4px 12px #0008" } }, rmBarTip.text);
    const roleTaskEl = roleTask && /* @__PURE__ */ React.createElement("div", { onClick: () => setRoleTask(null), style: { position: "fixed", inset: 0, zIndex: 200, background: "#00000080", display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "#111827", border: "1px solid #263244", borderRadius: 8, padding: 16, minWidth: 340, display: "flex", flexDirection: "column", gap: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#e6eaf1" } }, "Manage Roles"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 2 } }, roleTask.task)), [["Assignee", "PIC utama task ini", "single"], ["QA Assignee", "Tim QA yang mengerjakan", "multi"], ["Accountable", "Penanggung jawab akhir", "single"]].map(([role, hint, mode], slot) => {
      const a = (roleTask.list || [])[slot];
      const val = mode === "multi" ? Array.isArray(a) ? a : a ? [a] : [] : a || null;
      return /* @__PURE__ */ React.createElement("div", { key: role, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 120, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#e6eaf1", fontWeight: 600 } }, role), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b", marginTop: 1 } }, hint)), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(
        MemberSelect,
        {
          mode,
          value: val,
          people: ROLE_PEOPLE,
          placeholder: "Pilih member\u2026",
          onChange: (id) => setRoleTask((rt) => {
            const list = [...rt.list || []];
            list[slot] = mode === "multi" ? id : id || "";
            return { ...rt, list };
          })
        }
      )));
    }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "flex-end", gap: 8, marginTop: 4 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => setRoleTask(null), style: { cursor: "pointer", border: "1px solid #263244", background: "transparent", color: "#94a3b8", borderRadius: 6, padding: "6px 14px", fontSize: 12 } }, "Cancel"), /* @__PURE__ */ React.createElement("button", { onClick: () => {
      saveAssignees(roleTask.task, roleTask.list || []);
      setRoleTask(null);
    }, style: { cursor: "pointer", border: "1px solid #3b82f6", background: "#3b82f622", color: "#3b82f6", borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600 } }, "Save"))));
    const opAssignEl = opAssign && (() => {
      const wp = (opCache.rows || []).find((w) => w.id === opAssign.wpId);
      if (!wp) return null;
      const v = opRowView(wp);
      return /* @__PURE__ */ React.createElement("div", { onClick: () => setOpAssign(null), style: { position: "fixed", inset: 0, zIndex: 200, background: "#00000080", display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { background: "#111827", border: "1px solid #263244", borderRadius: 8, padding: 16, minWidth: 360, display: "flex", flexDirection: "column", gap: 12 } }, /* @__PURE__ */ React.createElement("div", null, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 14, fontWeight: 700, color: "#e6eaf1" } }, "Assignee ", /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#64748b", fontWeight: 400 } }, "OP #", wp.id)), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#94a3b8", marginTop: 2, maxWidth: 300, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, v.subject || wp.typeName || "")), opPeople.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#b45309" } }, "\u26A0 Daftar assignee OP kosong (token OpenProject tak punya izin baca users)."), [["Assignee", "PIC utama task ini", "single"], ["QA Assignee", "Tim QA yang mengerjakan", "multi"], ["Accountable", "Penanggung jawab akhir", "single"]].map(([role, hint, mode]) => {
        const field = role === "Assignee" ? "assigneeId" : role === "QA Assignee" ? "qa" : "responsibleId";
        const val = mode === "multi" ? v.qa || [] : field === "assigneeId" ? v.assigneeId : v.responsibleId;
        return /* @__PURE__ */ React.createElement("div", { key: role, style: { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12 } }, /* @__PURE__ */ React.createElement("div", { style: { width: 120, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 12, color: "#e6eaf1", fontWeight: 600 } }, role), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b", marginTop: 1 } }, hint)), /* @__PURE__ */ React.createElement("div", { style: { flex: 1 } }, /* @__PURE__ */ React.createElement(
          MemberSelect,
          {
            mode,
            value: val,
            people: opPeople,
            placeholder: "Pilih member\u2026",
            onChange: (id) => {
              if (mode === "multi") setOpEdit(wp.id, "qa", id);
              else setOpEdit(wp.id, field, id ? Number(id) : null);
            }
          }
        )));
      }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", justifyContent: "space-between", alignItems: "center", gap: 8, marginTop: 4 } }, /* @__PURE__ */ React.createElement("button", { onClick: () => {
        pushOpToOP(wp);
      }, style: { cursor: "pointer", border: "1px solid #f59e0b", background: "#f59e0b22", color: "#f59e0b", borderRadius: 6, padding: "6px 14px", fontSize: 12, fontWeight: 600 } }, "Push ke OP"), /* @__PURE__ */ React.createElement("button", { onClick: () => setOpAssign(null), style: { cursor: "pointer", border: "1px solid #263244", background: "transparent", color: "#94a3b8", borderRadius: 6, padding: "6px 14px", fontSize: 12 } }, "Tutup"))));
    })();
    let rowCounter = 0;
    const rmPill = (num, label, dot) => /* @__PURE__ */ React.createElement("span", { style: { display: "inline-flex", alignItems: "center", gap: 5, background: "#111827", border: "1px solid #1e293b", borderRadius: 999, padding: "3px 10px", fontSize: 11, color: "#94a3b8", whiteSpace: "nowrap" } }, dot && /* @__PURE__ */ React.createElement("span", { style: { width: 7, height: 7, borderRadius: "50%", background: dot, flexShrink: 0 } }), /* @__PURE__ */ React.createElement("b", { style: { fontSize: 12, fontWeight: 700, color: "#e5e7eb" } }, num), " ", label);
    const addTaskModalEl = addModal === "milestone" && /* @__PURE__ */ React.createElement(AddMilestoneModal, { vocab: msVocab, opTypes: opMeta.types, onClose: () => setAddModal(null), onCreate: createMilestone, onOpenCatMgr: () => setCatMgr({ focusAdd: true }) });
    const catMgrEl = catMgr && /* @__PURE__ */ React.createElement(CatManagerModal, { vocab: msVocab, usage: catUsage, focusAdd: !!catMgr.focusAdd, onAdd: addCategory, onRename: renameCategory, onTier: setCategoryTier, onDelete: deleteCategory, onClose: () => setCatMgr(null) });
    const bdTargetEl = bdTarget && /* @__PURE__ */ React.createElement("div", { style: { position: "fixed", inset: 0, zIndex: 9e3, display: "flex", alignItems: "center", justifyContent: "center" }, onClick: (e) => {
      if (e.target === e.currentTarget) setBdTarget(null);
    } }, /* @__PURE__ */ React.createElement("div", { style: { background: "var(--elevated-bg,#121820)", border: "1.5px solid var(--accent-primary,#3B82F6)", borderRadius: 10, padding: "16px 18px", width: 420, display: "flex", flexDirection: "column", gap: 10, boxShadow: "0 10px 40px rgba(0,0,0,.6)" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { color: "var(--accent-warning,#F59E0B)", fontSize: 18 } }, "\u26A1"), /* @__PURE__ */ React.createElement("span", { style: { color: "var(--text-1,#E6EAF1)", fontSize: 15, fontWeight: 700 } }, "Breakdown \u2192 Feature")), /* @__PURE__ */ React.createElement("div", { style: { color: "var(--text-3,#6B7280)", fontSize: 11 } }, "#", bdTarget.id, " ", bdTarget.task), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 6, background: "var(--elevated-2,#0f172a)", border: "1px solid var(--border-1,#1e293b)", borderRadius: 8, padding: 10 } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 700, color: "var(--accent-warning,#f59e0b)" } }, "Breakdown jadi Feature ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 400, color: "var(--text-4,#64748b)", fontSize: 9 } }, "(child WP \xB7 parent #", bdTarget.opId || bdTarget.id, ")")), bdFeatures.map((ft, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", gap: 5, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b", width: 14 } }, i + 1), /* @__PURE__ */ React.createElement("input", { value: ft.title, onChange: (e) => {
      const n = [...bdFeatures];
      n[i] = { ...n[i], title: e.target.value };
      setBdFeatures(n);
    }, placeholder: "Judul feature\u2026", style: { flex: 1, background: "var(--elevated-bg,#111827)", color: "#e5e7eb", border: "1px solid var(--border-1,#1e293b)", borderRadius: 4, padding: "4px 7px", fontSize: 11, outline: "none", fontFamily: "inherit" } }), bdFeatures.length > 1 && /* @__PURE__ */ React.createElement("span", { onClick: () => setBdFeatures(bdFeatures.filter((_, j) => j !== i)), style: { cursor: "pointer", color: "#ef4444", fontSize: 12, flexShrink: 0 } }, "\u2715"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setBdFeatures([...bdFeatures, { title: "" }]), style: { background: "transparent", color: "#3b82f6", border: "1px solid #3b82f6", borderRadius: 5, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" } }, "+ Feature"), bdState.error && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#ef4444", flex: 1 } }, "\u26A0 ", bdState.error), bdState.saving && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#f59e0b", flex: 1 } }, "Membuat\u2026 ", bdState.done), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: createFeatureChildren, disabled: bdState.saving || !bdFeatures.some((f) => f.title.trim()), style: { marginLeft: "auto", background: "var(--accent-warning,#f59e0b)", color: "#1c1917", border: "none", borderRadius: 6, padding: "4px 14px", fontSize: 10, fontWeight: 700, cursor: "pointer", opacity: bdState.saving || !bdFeatures.some((f) => f.title.trim()) ? 0.5 : 1 } }, "\u26A1 Buat ", bdFeatures.filter((f) => f.title.trim()).length, " Feature"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", justifyContent: "flex-end" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setBdTarget(null), style: { background: "var(--elevated-2)", color: "var(--text-2)", border: "1px solid var(--border-1)", borderRadius: 6, padding: "4px 12px", fontSize: 10, cursor: "pointer" } }, "Tutup"))));
    const BulkEstimateBar = ({ onRun, onClearSelect, selectCount, onStop }) => {
      const [p, setP] = React.useState(() => (typeof window !== "undefined" ? window.__rmBulkLast : null) || null);
      React.useEffect(() => {
        const onProg = (e) => setP(e.detail);
        window.addEventListener("rm-bulk-estimate-progress", onProg);
        if (window.__rmBulkLast) setP(window.__rmBulkLast);
        return () => window.removeEventListener("rm-bulk-estimate-progress", onProg);
      }, []);
      const running = !!(p && p.running);
      const pct = p && p.total ? Math.round(p.done / p.total * 100) : 0;
      const etaMin = running && p.total ? Math.ceil((p.total - p.done) * 3) : 0;
      const closeProgress = () => {
        window.__rmBulkLast = null;
        window.dispatchEvent(new CustomEvent("rm-bulk-estimate-progress", { detail: null }));
      };
      const showBtn = selectCount > 1 || running || !!p;
      return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, marginLeft: 4 } }, showBtn && /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          disabled: running,
          onClick: () => {
            if (!running) onRun();
          },
          title: selectCount ? `Estimate ${selectCount} WP terpilih yang belum diestimasi` : "Estimate semua WP belum-diestimasi di tampilan ini",
          style: { background: running ? "#1e293b" : "transparent", color: running ? "#64748b" : "#f59e0b", border: "1px solid #f59e0b", borderRadius: 6, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: running ? "default" : "pointer", whiteSpace: "nowrap" }
        },
        running ? "Estimasi jalan\u2026" : `\u26A1 Bulk Estimate${selectCount ? ` (${selectCount} dipilih)` : ""}`
      ), selectCount > 1 && !running && !p && /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: onClearSelect,
          style: { background: "transparent", color: "#94a3b8", border: "1px solid #1e293b", borderRadius: 6, padding: "5px 10px", fontSize: 10, cursor: "pointer" }
        },
        "Batal pilih"
      ), p && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 4, background: "#0C1022", border: "1px solid #2A3555", borderRadius: 8, padding: "6px 10px", minWidth: 240 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#94a3b8" } }, p.done, "/", p.total, " \xB7 \u2713", p.ok, " \u2717", p.fail), running && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", fontSize: 10, color: "#64748b" } }, "~", etaMin, " mnt"), running && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: onStop, style: { background: "#ef444422", color: "#ef4444", border: "1px solid #ef4444", borderRadius: 5, padding: "1px 8px", fontSize: 10, fontWeight: 700, cursor: "pointer" } }, "\u25A0 Stop"), !running && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: closeProgress, title: "Tutup status", style: { marginLeft: "auto", background: "transparent", color: "#64748b", border: "none", fontSize: 14, lineHeight: 1, cursor: "pointer", padding: "0 2px" } }, "\u2715")), /* @__PURE__ */ React.createElement("div", { style: { height: 5, background: "#1e293b", borderRadius: 3, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("div", { style: { width: pct + "%", height: "100%", background: running ? "#f59e0b" : p.fail ? "#ef4444" : "#22c55e", transition: "width .3s" } })), running && p.current && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#f59e0b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap", maxWidth: 240 } }, "\u23F3 #", p.current.id, " ", String(p.current.subject || "").slice(0, 38)), p.note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#94a3b8" } }, p.note), !running && !p.note && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: p.stopped ? "#f59e0b" : "#22c55e" } }, p.stopped ? "\u23F9 Dihentikan" : "\u2713 Selesai", " \xB7 ", p.ok, " ok, ", p.fail, " gagal"), !!(p.errors && p.errors.length) && /* @__PURE__ */ React.createElement("details", { style: { fontSize: 10 } }, /* @__PURE__ */ React.createElement("summary", { style: { cursor: "pointer", color: "#ef4444" } }, "Gagal (", p.errors.length, ")"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", gap: 2, marginTop: 3, maxHeight: 100, overflow: "auto" } }, p.errors.map((er, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { color: "#8B93A7", fontSize: 9 } }, "#", er.id, ": ", er.msg))))));
    };
    const BulkCategoryBar = ({ selectCount, vocab, onPick }) => {
      const [done, setDone] = React.useState(null);
      if (selectCount <= 1) return null;
      return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, marginLeft: 4 } }, /* @__PURE__ */ React.createElement(
        "select",
        {
          value: "",
          title: "Ubah kategori semua WP terpilih",
          onChange: (e) => {
            const s = e.target.value;
            if (s) {
              onPick(s);
              setDone({ slug: s, n: selectCount });
            }
          },
          style: { background: "transparent", color: "#94a3b8", border: "1px solid #1e293b", borderRadius: 6, padding: "5px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap", outline: "none" }
        },
        /* @__PURE__ */ React.createElement("option", { value: "" }, "\u{1F3F7} Ubah kategori (", selectCount, ")\u2026"),
        (vocab || RM_CATEGORY_DEFAULTS).map((c) => /* @__PURE__ */ React.createElement("option", { key: c.slug, value: c.slug }, c.name))
      ), done && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#22c55e", whiteSpace: "nowrap" } }, "\u2713 ", done.n, " task diubah"));
    };
    const OpDetailPanel = ({ wp, opWk = null, monthLabel = "" }) => {
      const v = opRowView(wp);
      const [msDocDraft, setMsDocDraft] = React.useState({ label: "", ref: "", note: "" });
      const push = opPushState[wp.id];
      React.useEffect(() => {
        if (opRels[wp.id] === void 0 || opRels[wp.id].list === void 0) loadRels(wp.id);
      }, [wp.id]);
      return (() => {
        const ic = { width: 16, height: 16, flexShrink: 0 };
        const OS = {
          root: { display: "flex", gap: 12, padding: 16, borderLeft: "2px solid #f59e0b", background: "#0A0E1F" },
          card: { background: "#111827", border: "1px solid #2A3555", borderRadius: 10, padding: 14, display: "flex", flexDirection: "column", gap: 10 },
          hdr: { display: "flex", alignItems: "center", gap: 6, fontSize: 13, fontWeight: 700, color: "#fff" },
          label: { fontSize: 11, color: "#8B93A7", fontWeight: 600 },
          input: { background: "#0C1022", border: "1px solid #2A3555", borderRadius: 6, padding: "6px 10px", fontSize: 12, color: "#fff", display: "flex", alignItems: "center", justifyContent: "space-between", gap: 6 },
          id: { marginLeft: "auto", background: "#1E293B", borderRadius: 10, padding: "3px 8px", fontSize: 10, fontWeight: 600, color: "#8B93A7" },
          assignRow: { display: "flex", gap: 8 },
          div: { height: 1, background: "#1E293B", width: "100%" },
          schedRow: { display: "flex", gap: 12 },
          sched: { flex: 1, display: "flex", flexDirection: "column", gap: 6 },
          schedH: { display: "flex", alignItems: "center", gap: 4, fontSize: 12, fontWeight: 700, color: "#fff" },
          arrow: { color: "#4B5563", fontSize: 12 },
          mRow: { display: "flex", alignItems: "center", gap: 8, padding: "4px 0" },
          mInfo: { display: "flex", flexDirection: "column", gap: 1 },
          mName: { fontSize: 12, fontWeight: 600, color: "#fff" },
          mDesc: { fontSize: 10, color: "#8B93A7" },
          btn: { display: "flex", alignItems: "center", justifyContent: "center", gap: 6, width: "100%", padding: "8px 14px", borderRadius: 8, background: "#f59e0b", color: "#1C1917", border: "none", fontSize: 13, fontWeight: 700, cursor: "pointer" },
          sec: { display: "flex", flexDirection: "column", gap: 8 },
          secH: { margin: 0, fontSize: 12, fontWeight: 700, color: "#fff", display: "flex", alignItems: "center", gap: 6 },
          textLabel: { fontSize: 12, color: "#cbd5e1", padding: "6px 0" }
        };
        const obadge = (lv) => {
          const colors = { H: "#E5484D", M: "#E5A83B", L: "#3FB950" };
          const c = colors[lv] || "#6B7280";
          return /* @__PURE__ */ React.createElement("div", { style: { width: 24, height: 24, borderRadius: 6, display: "flex", alignItems: "center", justifyContent: "center", fontSize: 12, fontWeight: 700, background: c + "30", color: c, flexShrink: 0 } }, lv || "?");
        };
        const estW = (DEV_WEEKS[v.effort] || 4) + (QA_WEEKS[v.testing] || 2);
        return /* @__PURE__ */ React.createElement("div", { style: OS.root }, /* @__PURE__ */ React.createElement("div", { style: { ...OS.card, flex: "0 0 28%", minWidth: 0, maxWidth: "28%" } }, /* @__PURE__ */ React.createElement("div", { style: OS.hdr }, /* @__PURE__ */ React.createElement("svg", { style: ic, viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2" }, /* @__PURE__ */ React.createElement("rect", { x: "5", y: "3", width: "14", height: "18", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M9 7h6M9 11h6M9 15h3" })), "Task Information", /* @__PURE__ */ React.createElement("span", { style: OS.id }, "OP #", wp.id)), /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Title"), /* @__PURE__ */ React.createElement("div", { style: OS.input }, /* @__PURE__ */ React.createElement(InlineEdit, { value: v.subject, onSave: (x) => setOpEdit(wp.id, "subject", x), placeholder: "Judul task", style: { fontSize: 12, color: "#fff", background: "none", border: "none", padding: 0, width: "100%" } })), /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Description"), /* @__PURE__ */ React.createElement("div", { style: { ...OS.input, alignItems: "stretch", minWidth: 0, overflow: "hidden" } }, /* @__PURE__ */ React.createElement(InlineEdit, { value: v.desc, onSave: (x) => setOpEdit(wp.id, "desc", x), multiline: true, placeholder: "Tambah deskripsi\u2026", viewMaxHeight: 240, style: { fontSize: 11, color: "#fff", background: "none", border: "none", padding: 0, width: "100%", minWidth: 0, lineHeight: 1.4, display: "block" } })), (() => {
          const override = msDocs[wp.id] && msDocs[wp.id].category || "";
          const effective = override || suggestCategory(wp.subject || wp.typeName || "", wp.description || "");
          const suggested = !override;
          return /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { display: "flex", flexDirection: "column", gap: 4 } }, /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Kategori ", suggested && effective && /* @__PURE__ */ React.createElement("span", { style: { color: "#6c8cff", fontWeight: 700 } }, "\xB7 disarankan")), /* @__PURE__ */ React.createElement(
            "select",
            {
              value: effective,
              onChange: (e) => saveWpCategory(wp.id, e.target.value),
              style: { background: "#0C1022", color: effective ? categoryColor(effective, msVocab) : "#64748b", border: "1px solid " + (suggested ? "#6c8cff55" : "#2A3555"), borderRadius: 6, padding: "6px 10px", fontSize: 12, outline: "none", fontWeight: 600 }
            },
            /* @__PURE__ */ React.createElement("option", { value: "" }, "\u2014 pilih kategori \u2014"),
            (msVocab || RM_CATEGORY_DEFAULTS).map((c) => /* @__PURE__ */ React.createElement("option", { key: c.slug, value: c.slug }, c.name, c.tier === "supporting" ? " (support)" : ""))
          ), !suggested && /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => saveWpCategory(wp.id, ""), style: { alignSelf: "flex-start", background: "transparent", color: "#64748b", border: "none", fontSize: 10, cursor: "pointer", padding: 0 } }, "\u21BA pakai saran otomatis"), /* @__PURE__ */ React.createElement("span", { onClick: () => {
            setCatMgr({ focusAdd: true });
          }, style: { alignSelf: "flex-start", fontSize: 10, color: "#3b82f6", cursor: "pointer", padding: 0 } }, "\uFF0B kategori baru"));
        })()), /* @__PURE__ */ React.createElement("div", { style: { ...OS.card, flex: 1 } }, /* @__PURE__ */ React.createElement("div", { style: OS.hdr }, /* @__PURE__ */ React.createElement("svg", { style: ic, viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2" }, /* @__PURE__ */ React.createElement("path", { d: "M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2" }), /* @__PURE__ */ React.createElement("circle", { cx: "9", cy: "7", r: "4" }), /* @__PURE__ */ React.createElement("path", { d: "M23 21v-2a4 4 0 00-3-3.87" }), /* @__PURE__ */ React.createElement("path", { d: "M16 3.13a4 4 0 010 7.75" })), "People & Dependency"), /* @__PURE__ */ React.createElement("div", { style: OS.assignRow }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { ...OS.label, marginBottom: 4 } }, "Assignee"), /* @__PURE__ */ React.createElement(MemberSelect, { mode: "single", value: v.assigneeId, people: opPeople, placeholder: "PIC utama\u2026", onChange: (id) => setOpEdit(wp.id, "assigneeId", id ? Number(id) : null) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { ...OS.label, marginBottom: 4 } }, "QA Assignee"), /* @__PURE__ */ React.createElement(MemberSelect, { mode: "multi", value: v.qa, people: opPeople, placeholder: "Tim QA\u2026", onChange: (ids) => setOpEdit(wp.id, "qa", ids) })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minWidth: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { ...OS.label, marginBottom: 4 } }, "Accountable"), /* @__PURE__ */ React.createElement(MemberSelect, { mode: "single", value: v.responsibleId, people: opPeople, placeholder: "Penanggung jawab\u2026", onChange: (id) => setOpEdit(wp.id, "responsibleId", id ? Number(id) : null) }))), opPeople.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#b45309" } }, "\u26A0 Daftar assignee OP kosong (token OpenProject tak punya izin baca users)."), /* @__PURE__ */ React.createElement("div", { style: OS.div }), (() => {
          const rel = opRels[wp.id] || {};
          const list = rel.list || [];
          return /* @__PURE__ */ React.createElement("div", { style: OS.sec, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Relasi OP"), rel.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b" } }, "sync\u2026"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => loadRels(wp.id), style: { marginLeft: "auto", background: "transparent", color: "#64748b", border: "none", fontSize: 10, cursor: "pointer" } }, "\u21BB refresh")), rel.list === void 0 && !rel.loading && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Klik refresh untuk memuat relasi."), list.length === 0 && rel.list !== void 0 && !rel.loading && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Belum ada relasi."), list.map((rl) => {
            const other = rl.fromId === wp.id ? { id: rl.toId, name: rl.toName } : { id: rl.fromId, name: rl.fromName };
            return /* @__PURE__ */ React.createElement("div", { key: rl.id, style: { display: "flex", alignItems: "center", gap: 6, fontSize: 10, background: "#0C1022", borderRadius: 4, padding: "4px 7px" } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, color: "#f59e0b", flexShrink: 0, textTransform: "uppercase", fontSize: 9 } }, rl.type), /* @__PURE__ */ React.createElement("span", { style: { color: "#8B93A7", flexShrink: 0 } }, "#", other.id), /* @__PURE__ */ React.createElement("span", { style: { color: "#cbd5e1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, other.name || "\u2014"), /* @__PURE__ */ React.createElement("span", { onClick: () => removeRel(wp.id, rl.id), title: "hapus relasi", style: { marginLeft: "auto", cursor: "pointer", color: "#ef4444", flexShrink: 0 } }, "\u2715"));
          }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 5, position: "relative" } }, /* @__PURE__ */ React.createElement("div", { style: { flex: 1, position: "relative", minWidth: 0 } }, /* @__PURE__ */ React.createElement("input", { value: relDraft.q, onChange: (e) => setRelDraft((d) => ({ ...d, q: e.target.value, toId: /^\d+$/.test(e.target.value.trim()) ? e.target.value.trim() : "", picked: null })), placeholder: "Cari OP id / judul\u2026", style: { width: "100%", boxSizing: "border-box", background: "#0C1022", color: "#cbd5e1", border: "1px solid #2A3555", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } }), relDraft.picked && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#22c55e", marginTop: 2, overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, "\u2192 #", relDraft.picked.id, " ", relDraft.picked.subject), relDraft.q.trim() && !relDraft.picked && relMatches.length > 0 && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", top: "100%", left: 0, right: 0, zIndex: 50, background: "#0C1022", border: "1px solid #2A3555", borderRadius: 4, marginTop: 2, maxHeight: 160, overflowY: "auto", boxShadow: "0 6px 18px rgba(0,0,0,.5)" } }, relMatches.map((m) => /* @__PURE__ */ React.createElement("div", { key: m.id, onClick: () => setRelDraft((d) => ({ ...d, toId: String(m.id), q: "#" + m.id + " " + (m.subject || ""), picked: m })), style: { display: "flex", gap: 6, alignItems: "center", padding: "4px 7px", fontSize: 10, cursor: "pointer", borderBottom: "1px solid #1E293B" }, onMouseDown: (e) => e.preventDefault() }, /* @__PURE__ */ React.createElement("span", { style: { color: "#8B93A7", flexShrink: 0 } }, "#", m.id), /* @__PURE__ */ React.createElement("span", { style: { color: "#cbd5e1", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, m.subject || "\u2014"), m.typeName && /* @__PURE__ */ React.createElement("span", { style: { marginLeft: "auto", color: "#64748b", flexShrink: 0, fontSize: 9 } }, m.typeName)))), relDraft.q.trim() && !relDraft.picked && !/^\d+$/.test(relDraft.q.trim()) && relMatches.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#64748b", marginTop: 2 } }, "Tak ada WP cocok.")), /* @__PURE__ */ React.createElement("select", { value: relDraft.type, onChange: (e) => setRelDraft((d) => ({ ...d, type: e.target.value })), style: { width: 120, flexShrink: 0, background: "#0C1022", color: "#cbd5e1", border: "1px solid #2A3555", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none" } }, REL_TYPE_OPTS.map(([v2, lbl]) => /* @__PURE__ */ React.createElement("option", { key: v2, value: v2 }, lbl))), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => addRel(wp.id, relDraft.toId, relDraft.type), disabled: rel.loading || !relDraft.toId, style: { background: "transparent", color: relDraft.toId ? "#f59e0b" : "#475569", border: "1px solid " + (relDraft.toId ? "#f59e0b" : "#334155"), borderRadius: 4, padding: "3px 9px", fontSize: 10, fontWeight: 700, cursor: relDraft.toId ? "pointer" : "not-allowed", flexShrink: 0 } }, "+ Relasi")), rel.error && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 9, color: "#ef4444" } }, rel.error));
        })(), /* @__PURE__ */ React.createElement("div", { style: OS.div }), /* @__PURE__ */ React.createElement("div", { style: OS.schedRow }, /* @__PURE__ */ React.createElement("div", { style: OS.sched }, /* @__PURE__ */ React.createElement("div", { style: OS.schedH }, /* @__PURE__ */ React.createElement("svg", { style: { width: 12, height: 12 }, viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2" }, /* @__PURE__ */ React.createElement("rect", { x: "3", y: "4", width: "18", height: "18", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M16 2v4M8 2v4M3 10h18" })), "Schedule"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 8, alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: OS.textLabel }, wp.startDate || "\u2014"), /* @__PURE__ */ React.createElement("span", { style: OS.arrow }, "\u2192"), /* @__PURE__ */ React.createElement("span", { style: OS.textLabel }, wp.dueDate || "\u2014")), opWk && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8" } }, "W" + opWk[0] + (opWk[1] !== opWk[0] ? "\u2013W" + opWk[1] : "") + " (" + monthLabel + ")"))), /* @__PURE__ */ React.createElement("div", { style: OS.div }), /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Type"), /* @__PURE__ */ React.createElement("div", { style: OS.input }, /* @__PURE__ */ React.createElement(
          "select",
          {
            value: v.opType,
            onChange: (e) => setOpEdit(wp.id, "opType", e.target.value),
            style: { fontSize: 12, color: "#fff", background: "#0C1022", border: "none", outline: "none", width: "100%", cursor: "pointer" }
          },
          !(opMeta.types || []).some((t) => t.name === v.opType) && v.opType && /* @__PURE__ */ React.createElement("option", { value: v.opType }, v.opType),
          (opMeta.types || []).map((t) => /* @__PURE__ */ React.createElement("option", { key: t.id, value: t.name }, t.name))
        ), v.opType !== (wp.typeName || "") && /* @__PURE__ */ React.createElement("span", { title: "belum di-push ke OP", style: { fontSize: 9, color: "#f59e0b", fontWeight: 700, marginLeft: 6, flexShrink: 0 } }, "\u25CF")), /* @__PURE__ */ React.createElement("div", { style: OS.label }, "OP Status"), /* @__PURE__ */ React.createElement("div", { style: OS.input }, /* @__PURE__ */ React.createElement(
          "select",
          {
            value: v.opStatus,
            onChange: (e) => setOpEdit(wp.id, "opStatus", e.target.value),
            style: { fontSize: 12, color: "#fff", background: "#0C1022", border: "none", outline: "none", width: "100%", cursor: "pointer" }
          },
          !(opMeta.statuses || []).some((s) => s.name === v.opStatus) && v.opStatus && /* @__PURE__ */ React.createElement("option", { value: v.opStatus }, v.opStatus),
          (opMeta.statuses || []).map((s) => /* @__PURE__ */ React.createElement("option", { key: s.id, value: s.name }, s.name))
        ), v.opStatus !== (wp.statusName || "") && /* @__PURE__ */ React.createElement("span", { title: "belum di-push ke OP", style: { fontSize: 9, color: "#f59e0b", fontWeight: 700, marginLeft: 6, flexShrink: 0 } }, "\u25CF")), (() => {
          const entry = msDocs[wp.id] || {};
          const docs = entry.docs || [];
          return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: OS.label }, "Dokumen Pendukung ", /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", fontSize: 9 } }, "(lokal)")), docs.length === 0 && /* @__PURE__ */ React.createElement("div", { style: { fontSize: 10, color: "#64748b" } }, "Belum ada dokumen."), docs.map((dc, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { display: "flex", alignItems: "center", gap: 6, fontSize: 10, color: "#cbd5e1", background: "#0C1022", borderRadius: 4, padding: "4px 7px" } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 700, flexShrink: 0 } }, dc.label), dc.ref && (/^https?:\/\//.test(dc.ref) ? /* @__PURE__ */ React.createElement("a", { href: dc.ref, target: "_blank", rel: "noreferrer", onClick: (e) => e.stopPropagation(), style: { color: "#3b82f6", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, dc.ref) : /* @__PURE__ */ React.createElement("span", { style: { color: "#8B93A7", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, dc.ref)), dc.note && /* @__PURE__ */ React.createElement("span", { style: { color: "#64748b", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, "\xB7 ", dc.note), /* @__PURE__ */ React.createElement("span", { onClick: (e) => {
            e.stopPropagation();
            saveWpDocs(wp.id, docs.filter((_, j) => j !== i));
          }, style: { marginLeft: "auto", cursor: "pointer", color: "#ef4444", flexShrink: 0 } }, "\u2715"))), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 5 }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("input", { value: msDocDraft.label, onChange: (e) => setMsDocDraft((d) => ({ ...d, label: e.target.value })), placeholder: "Label", style: { width: 70, background: "#0C1022", color: "#cbd5e1", border: "1px solid #2A3555", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("input", { value: msDocDraft.ref, onChange: (e) => setMsDocDraft((d) => ({ ...d, ref: e.target.value })), placeholder: "Link / path", style: { flex: 1, background: "#0C1022", color: "#cbd5e1", border: "1px solid #2A3555", borderRadius: 4, padding: "3px 6px", fontSize: 10, outline: "none", fontFamily: "inherit" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => {
            const ref = msDocDraft.ref.trim(), label = msDocDraft.label.trim();
            if (!ref && !label) return;
            saveWpDocs(wp.id, [...docs, { label: label || ref, ref, note: msDocDraft.note.trim() }]);
            setMsDocDraft({ label: "", ref: "", note: "" });
          }, style: { background: "transparent", color: "#f59e0b", border: "1px solid #f59e0b", borderRadius: 4, padding: "3px 9px", fontSize: 10, fontWeight: 700, cursor: "pointer", flexShrink: 0 } }, "+ Doc")));
        })()), /* @__PURE__ */ React.createElement("div", { style: { ...OS.card, flex: "0 0 24%" } }, /* @__PURE__ */ React.createElement("div", { style: OS.hdr }, /* @__PURE__ */ React.createElement("svg", { style: ic, viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2" }, /* @__PURE__ */ React.createElement("path", { d: "M3 3v18h18" }), /* @__PURE__ */ React.createElement("rect", { x: "7", y: "11", width: "3", height: "6", rx: ".5" }), /* @__PURE__ */ React.createElement("rect", { x: "12", y: "7", width: "3", height: "10", rx: ".5" }), /* @__PURE__ */ React.createElement("rect", { x: "17", y: "13", width: "3", height: "4", rx: ".5" })), "Metrics"), [["Impact", "impact", v.impact], ["Effort", "effort", v.effort], ["Testing", "testing", v.testing]].map(([label, field, lv]) => /* @__PURE__ */ React.createElement("div", { key: label, style: OS.mRow }, obadge(lv), /* @__PURE__ */ React.createElement("div", { style: { ...OS.mInfo, flex: 1 } }, /* @__PURE__ */ React.createElement("span", { style: OS.mName }, label), /* @__PURE__ */ React.createElement("span", { style: OS.mDesc }, DESC[label] && DESC[label][lv] || "Belum di-set")), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: lv || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, field, x) })))), /* @__PURE__ */ React.createElement(
          EstimatePanel,
          {
            wp,
            ctx: {
              subject: v.subject || wp.subject || "",
              description: v.desc || String(wp.description || ""),
              area: msDocs[wp.id] && msDocs[wp.id].area || "",
              category: msDocs[wp.id] && msDocs[wp.id].category || "",
              typeName: v.opType || wp.typeName || ""
            },
            effortFb: DEV_WEEKS[v.effort] || 4,
            testingFb: QA_WEEKS[v.testing] || 2,
            estWFb: estW
          }
        ), /* @__PURE__ */ React.createElement("div", { style: OS.div }), /* @__PURE__ */ React.createElement("div", { style: OS.sec }, /* @__PURE__ */ React.createElement("h5", { style: OS.secH }, /* @__PURE__ */ React.createElement("svg", { style: ic, viewBox: "0 0 24 24", fill: "none", stroke: "#f59e0b", strokeWidth: "2" }, /* @__PURE__ */ React.createElement("rect", { x: "3", y: "3", width: "18", height: "18", rx: "2" }), /* @__PURE__ */ React.createElement("path", { d: "M9 12l2 2 4-4" })), "Status & Actions"), /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, color: "#94a3b8" } }, /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600 } }, "Status:"), " ", v.status || "\u2014", " \xB7 ", /* @__PURE__ */ React.createElement("span", { style: { fontWeight: 600 } }, "Priority:"), " ", v.prio || "-"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => pushOpToOP(wp), disabled: push === "saving", style: OS.btn }, push === "saving" ? "Mengirim\u2026" : "Push ke OpenProject"), push === "ok" && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#22c55e" } }, "\u2713 Terkirim ke OP"), push && push !== "ok" && push !== "saving" && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, color: "#ef4444" } }, "\u2717 ", push), /* @__PURE__ */ React.createElement("a", { href: "https://pm.infradigital.id/projects/satuinbox-indonesia/work_packages/" + wp.id, target: "_blank", rel: "noreferrer", style: { fontSize: 10, color: "#f59e0b", textDecoration: "none" } }, "\u2197 Buka di OP"))));
      })();
    };
    if (monthView) {
      const q = QUARTERS.find((x) => x.label === monthView.qLabel) || QUARTERS[0];
      const monthAbs = QUARTERS.indexOf(q) * 3 + monthView.mi;
      const lk = qlGetMonth(qLink, q.label, monthView.mi);
      const lkScope = lk ? qlNorm(lk).scope : null;
      const lkInScope = !!lk && (lkScope.type !== "months" || (lkScope.months || []).includes(monthView.mi));
      const WK = ["W1", "W2", "W3", "W4"];
      let rc = 0;
      const monthOpRowsAll = opSortRows(mvOp.rows).filter((wp) => !relFocusIds || relFocusIds.has(wp.id)).filter((wp) => !rmFocusRel || rmFocusRel.ids.has(String(wp.id)));
      const mvQ = mvSearch.trim().toLowerCase();
      const mvNameById = Object.fromEntries((opPeople || []).map((p) => [String(p.id), (p.name || "").toLowerCase()]));
      const mvNameOf = (pid) => mvNameById[String(pid)] || "";
      const monthOpRows = !mvQ ? monthOpRowsAll : monthOpRowsAll.filter((wp) => {
        const v = opRowView(wp);
        const hay = [
          v.subject || "",
          wp.subject || "",
          wp.typeName || "",
          mvNameOf(v.assigneeId),
          mvNameOf(v.responsibleId),
          ...(v.qa || []).map(mvNameOf)
        ].join(" ").toLowerCase();
        return hay.includes(mvQ);
      });
      const RM_WK = 44, RM_MINM = 3, RM_MAXM = 36, RM_PXDAY = RM_WK / 7;
      const rmVerKey = (mvVerIds || []).join(",");
      const rmAnchorISO = rmAnchors[rmVerKey] || (window.PlannerEngine ? window.PlannerEngine.computeAnchor() : (/* @__PURE__ */ new Date()).toISOString().slice(0, 10));
      const rmWinStart = rmAnchorISO.slice(0, 8) + "01";
      const rmWinEndD = new Date(rmgParseISO(rmWinStart));
      rmWinEndD.setUTCMonth(rmWinEndD.getUTCMonth() + RM_MAXM);
      const rmWinEnd = rmWinEndD.toISOString().slice(0, 10);
      const rmInWin = (iso) => iso && iso >= rmWinStart && iso <= rmWinEnd;
      let rmMinISO = rmAnchorISO, rmMaxISO = rmAnchorISO, rmAny = false;
      monthOpRows.forEach((wp) => {
        const vv = opRowView(wp);
        const r = rmAutoOn && !rmDroppedAuto.has(String(wp.id)) ? rmAutoResult[String(wp.id)] : null;
        const mi = rmInWin(vv.startDate) && rmInWin(vv.dueDate);
        const s = mi ? vv.startDate : r && rmInWin(r.devStart) ? r.devStart : null;
        const e = mi ? vv.dueDate : r && rmInWin(r.qaEnd) ? r.qaEnd : null;
        if (rmInWin(s)) {
          rmAny = true;
          if (s < rmMinISO) rmMinISO = s;
        }
        if (rmInWin(e)) {
          rmAny = true;
          if (e > rmMaxISO) rmMaxISO = e;
        }
      });
      if (rmMaxISO > rmWinEnd) rmMaxISO = rmWinEnd;
      let rmMonths = rmgMonthsSpan(rmMinISO.slice(0, 8) + "01", rmMaxISO);
      if (rmMonths.length < RM_MINM) {
        let last = rmMonths[rmMonths.length - 1] || { y: 2026, m: 9 }, yy = last.y, mm = last.m;
        while (rmMonths.length < RM_MINM) {
          mm++;
          if (mm > 11) {
            mm = 0;
            yy++;
          }
          rmMonths.push({ y: yy, m: mm });
        }
      }
      if (rmMonths.length > RM_MAXM) rmMonths = rmMonths.slice(0, RM_MAXM);
      const rmTlW = rmMonths.reduce((a, mo) => a + rmgWeeksInMonth(mo.y, mo.m) * RM_WK, 0);
      const rmX = (iso) => rmgDateToX(rmMonths, iso, RM_WK);
      const rmXToISO = (px) => {
        let acc = 0;
        for (let i = 0; i < rmMonths.length; i++) {
          const mo = rmMonths[i], mw = rmgWeeksInMonth(mo.y, mo.m) * RM_WK;
          if (px < acc + mw || i === rmMonths.length - 1) {
            const into = Math.max(0, px - acc);
            const dayInMonth = Math.min(new Date(Date.UTC(mo.y, mo.m + 1, 0)).getUTCDate(), 1 + Math.floor(into / RM_WK * 7));
            const d = new Date(Date.UTC(mo.y, mo.m, dayInMonth));
            return d.toISOString().slice(0, 10);
          }
          acc += mw;
        }
        return rmMinISO;
      };
      const rmAnchorX = rmInWin(rmAnchorISO) ? rmX(rmAnchorISO) : -1;
      const rmTodayISO = (/* @__PURE__ */ new Date()).toISOString().slice(0, 10);
      const rmTodayX = rmTodayISO >= rmMinISO && rmTodayISO <= rmMaxISO ? rmX(rmTodayISO) : -1;
      const mvCatModeActive = groupMode === "category" || groupMode === "status-category";
      const monthOpRowsCat = mvCatModeActive && catFilter ? monthOpRows.filter((wp) => wpCategoryOf(wp) === catFilter) : monthOpRows;
      const mvGroups = groupMode === "category" ? groupOpByCategory(monthOpRowsCat) : groupMode === "status-category" ? groupOpStatusThenCategory(monthOpRowsCat) : groupOpByStatus(monthOpRows);
      const mvCatCounts = {};
      monthOpRows.forEach((wp) => {
        const c = wpCategoryOf(wp);
        mvCatCounts[c] = (mvCatCounts[c] || 0) + 1;
      });
      const mvCatChips = (msVocab || RM_CATEGORY_DEFAULTS).filter((c) => mvCatCounts[c.slug] > 0);
      const renderMonthRow = (wp, wi) => {
        const zebra = wi % 2 === 0 ? "#0f172a" : "#00000000";
        const v = opRowView(wp);
        const opWk = opWeeksForMonth(wp, monthAbs);
        const ouid = "op-" + wp.id;
        const oOpen = !!expanded[ouid];
        const opById = Object.fromEntries((opPeople || []).map((p) => [String(p.id), p]));
        const opChip = (pid) => {
          const p = opById[String(pid)];
          return p ? { ini: iniOf(p.name), color: colorOf(p.name), name: p.name } : null;
        };
        const opFlat = [opChip(v.assigneeId), ...(v.qa || []).map(opChip), opChip(v.responsibleId)].filter(Boolean);
        return /* @__PURE__ */ React.createElement(React.Fragment, { key: wp.id }, /* @__PURE__ */ React.createElement("div", { "data-rmwp": wp.id, onClick: () => {
          if (suppressClick.current) {
            suppressClick.current = false;
            return;
          }
          toggle(ouid);
        }, style: { display: "flex", alignItems: "stretch", gap: 0, background: rmHiRel && rmHiRel.ids.has(String(wp.id)) ? "#f59e0b2e" : zebra, boxShadow: rmHiRel && rmHiRel.ids.has(String(wp.id)) ? "inset 3px 0 0 #f59e0b" : "none", transition: "background .3s, box-shadow .3s", cursor: "pointer" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, padding: "7px 12px", position: "sticky", left: 24, zIndex: 3, background: rmHiRel && rmHiRel.ids.has(String(wp.id)) ? "#2a2418" : "#0B0F15", flexShrink: 0, borderRight: "1px solid #1e293b" } }, opBucketOf(wp) === "done" ? /* @__PURE__ */ React.createElement("div", { style: txt(COLW.num, "#475569", 10, false) }, oOpen ? "\u25BE" : "\u25B8", " ", wp.id) : /* @__PURE__ */ React.createElement("div", { className: "rm-idcell" + (estActiveSecs.has(opBucketOf(wp)) ? " rm-idcell-on" : "") + (estSelect.has(String(wp.id)) ? " rm-idcell-checked" : ""), style: txt(COLW.num, "#475569", 10, false) }, /* @__PURE__ */ React.createElement("span", { className: "rm-idtext" }, oOpen ? "\u25BE" : "\u25B8", " ", wp.id), /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "rm-estcb", checked: estSelect.has(String(wp.id)), onClick: (e) => e.stopPropagation(), onChange: () => toggleEstSelect(wp.id), title: "Centang untuk ikut bulk estimate", style: { accentColor: "#f59e0b" } })), /* @__PURE__ */ React.createElement("div", { style: { width: COLW.task, flexShrink: 0, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 600, color: "#f1f5f9", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, v.subject || wp.typeName || "\u2014"), opRelLabel(wp)), relBadge(wp.id), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.area, "#94a3b8", 10, false) }, wp.typeName || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { width: 40, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 } }, estDoneIds.has(String(wp.id)) && /* @__PURE__ */ React.createElement("span", { title: "Sudah diestimasi", style: { color: "#22c55e", fontSize: 11, fontWeight: 700, lineHeight: 1 } }, "\u2713"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: (e) => {
          e.stopPropagation();
          bdClick(wp.id, { id: wp.id, task: v.subject || wp.typeName, opId: wp.id, typeName: wp.typeName, assigneeName: wp.assigneeName, priorityName: wp.priorityName });
        }, style: { background: "none", border: "none", cursor: "pointer", padding: 0, color: "var(--accent-warning,#F59E0B)", fontSize: 14 }, title: "Breakdown \u2192 Subtask" }, "\u26A1")), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.prio, options: PRIO_OPTS, colorMap: prio, w: COLW.prio, radius: 4, onChange: (x) => setOpEdit(wp.id, "prio", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.status, options: ["now", "next", "backlog", "done", "hold", "blocked"], colorMap: stat, w: COLW.status, radius: 12, onChange: (x) => setOpEdit(wp.id, "status", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.impact || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "impact", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.effort || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "effort", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.testing || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "testing", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, avatars(ouid, v.subject || "", opFlat, () => setOpAssign({ wpId: wp.id }))), rmAutoOn && (() => {
          const wpId = String(wp.id);
          const auto = !rmDroppedAuto.has(wpId) ? rmAutoResult[wpId] : null;
          const hasManual = !!(v.startDate && v.dueDate);
          const hasAuto = !!auto;
          let tag, tagCol, btns = null;
          const btn = (label, title, bg, col, fn) => /* @__PURE__ */ React.createElement("button", { type: "button", title, onClick: (e) => {
            e.stopPropagation();
            fn();
          }, style: { fontSize: 9, fontWeight: 800, border: "none", borderRadius: 3, padding: "2px 4px", cursor: "pointer", lineHeight: 1, background: bg, color: col } }, label);
          if (hasManual && hasAuto) {
            tag = "\u270B+\u26A1";
            tagCol = "#c4b5fd";
            btns = /* @__PURE__ */ React.createElement(React.Fragment, null, btn("adopt", "Override manual: pakai usulan auto", "#a78bfa", "#1e1433", () => rmAdoptAuto(wpId)), btn("\u2715", "Buang usulan auto", "#ef444455", "#fca5a5", () => rmDropAuto(wpId)));
          } else if (hasManual) {
            tag = "\u270B";
            tagCol = "#93c5fd";
          } else if (hasAuto) {
            tag = "\u26A1";
            tagCol = "#fbbf24";
            btns = /* @__PURE__ */ React.createElement(React.Fragment, null, btn("\u2713", "Apply: jadikan jadwal resmi", "#22c55e", "#06240f", () => rmApplyAuto(wpId)), btn("\u2715", "Buang hasil auto", "#ef444455", "#fca5a5", () => rmDropAuto(wpId)));
          } else {
            tag = "\u2014";
            tagCol = "#64748b";
          }
          return /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation(), style: { width: 104, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center", gap: 3 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, fontWeight: 800, color: tagCol } }, tag), btns);
        })()), (() => {
          const wpId = String(wp.id);
          const hasManual = !!(v.startDate && v.dueDate && rmInWin(v.startDate) && rmInWin(v.dueDate));
          const autoR = rmAutoOn && !rmDroppedAuto.has(wpId) ? rmAutoResult[wpId] : null;
          const showAuto = !hasManual && autoR && rmInWin(autoR.devStart);
          const showGhost = hasManual && autoR && rmShowGhost && rmInWin(autoR.devStart);
          const pd = rmPxDrag && rmPxDrag.wpId === wp.id ? rmPxDrag : null;
          let sISO = v.startDate, eISO = v.dueDate;
          if (hasManual && pd) {
            if (pd.mode === "move") {
              sISO = rmAddDays(pd.origStart, pd.dDays);
              eISO = rmAddDays(pd.origDue, pd.dDays);
            } else if (pd.mode === "l") {
              sISO = rmAddDays(pd.origStart, pd.dDays);
              if (sISO > pd.origDue) sISO = pd.origDue;
            } else if (pd.mode === "r") {
              eISO = rmAddDays(pd.origDue, pd.dDays);
              if (eISO < pd.origStart) eISO = pd.origStart;
            }
          }
          const startDrag = (mode) => (e) => {
            if (!hasManual) return;
            e.stopPropagation();
            e.preventDefault();
            setRmPxDrag({ wpId: wp.id, mode, startX: e.clientX, pxPerDay: RM_PXDAY, origStart: v.startDate, origDue: v.dueDate, dDays: 0 });
          };
          const x1 = hasManual ? rmX(sISO) : showAuto ? rmX(autoR.devStart) : 0;
          const x2 = hasManual ? rmX(eISO) : showAuto ? rmX(autoR.qaEnd) : 0;
          const barW = Math.max(10, x2 - x1 + RM_PXDAY);
          const createOnEmpty = (e) => {
            e.stopPropagation();
            if (hasManual) return;
            const rect = e.currentTarget.getBoundingClientRect();
            const px = e.clientX - rect.left;
            const s = rmXToISO(px);
            const en = rmAddDays(s, 6);
            setOpEdit(wp.id, "startDate", s);
            setOpEdit(wp.id, "dueDate", en);
          };
          return /* @__PURE__ */ React.createElement("div", { onClick: createOnEmpty, title: hasManual ? void 0 : "Klik untuk set timeline manual (1 minggu) di sini \u2014 lalu drag untuk atur", style: { position: "relative", width: rmTlW, flexShrink: 0, height: 42, borderLeft: "1px solid #1e293b", backgroundImage: "linear-gradient(to right,#2f4056 1px,transparent 1px)", backgroundSize: RM_WK + "px 100%", cursor: hasManual ? "default" : "copy" } }, rmMonths.map((mo, mi) => mi === 0 ? null : /* @__PURE__ */ React.createElement("div", { key: "mb" + mi, style: { position: "absolute", left: rmMonths.slice(0, mi).reduce((a, m) => a + rmgWeeksInMonth(m.y, m.m) * RM_WK, 0), top: 0, bottom: 0, width: 2, background: "#7c8da3", pointerEvents: "none", zIndex: 1 } })), rmAnchorX >= 0 && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: rmAnchorX, top: 0, bottom: 0, width: 2, background: "#f59e0b", pointerEvents: "none" } }), rmTodayX >= 0 && /* @__PURE__ */ React.createElement("div", { style: { position: "absolute", left: rmTodayX, top: 0, bottom: 0, width: 2, background: "#ef4444", pointerEvents: "none" } }), hasManual && /* @__PURE__ */ React.createElement(
            "div",
            {
              ...barTip("MANUAL " + sISO + " \u2192 " + eISO + " \xB7 drag badan = geser, tepi = resize"),
              onMouseDown: startDrag("move"),
              style: { position: "absolute", left: x1, width: barW, top: 7, height: 12, background: "#3b82f6", borderRadius: 5, cursor: pd ? "grabbing" : "grab", display: "flex", alignItems: "center", zIndex: 2 }
            },
            /* @__PURE__ */ React.createElement("div", { onMouseDown: startDrag("l"), style: { position: "absolute", left: 0, top: 0, bottom: 0, width: 6, cursor: "ew-resize", borderRadius: "5px 0 0 5px", background: "#1d4ed8" } }),
            /* @__PURE__ */ React.createElement("b", { style: { fontSize: 8, color: "#fff", padding: "0 9px", whiteSpace: "nowrap", pointerEvents: "none" } }, "\u270B ", rmgFmtD(sISO)),
            /* @__PURE__ */ React.createElement("div", { onMouseDown: startDrag("r"), style: { position: "absolute", right: 0, top: 0, bottom: 0, width: 6, cursor: "ew-resize", borderRadius: "0 5px 5px 0", background: "#1d4ed8" } })
          ), showAuto && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
            "div",
            {
              ...barTip("AUTO dev " + autoR.devStart + " \u2192 " + autoR.devEnd + " (preview; Apply utk commit)"),
              style: { position: "absolute", left: rmX(autoR.devStart), width: Math.max(10, rmX(autoR.devEnd) - rmX(autoR.devStart) + RM_PXDAY), top: 6, height: 16, background: "#1e3a8a", backgroundImage: "repeating-linear-gradient(45deg,#60a5fa 0,#60a5fa 3px,transparent 3px,transparent 7px)", border: "1px solid #60a5fa", borderRadius: 5, display: "flex", alignItems: "center" }
            },
            /* @__PURE__ */ React.createElement("b", { style: { fontSize: 8, color: "#dbeafe", padding: "0 4px", whiteSpace: "nowrap" } }, "\u26A1 ", rmgFmtD(autoR.devStart))
          ), autoR.qaEnd && autoR.qaStart !== autoR.qaEnd && /* @__PURE__ */ React.createElement(
            "div",
            {
              ...barTip("AUTO qa " + autoR.qaStart + " \u2192 " + autoR.qaEnd),
              style: { position: "absolute", left: rmX(autoR.qaStart), width: Math.max(8, rmX(autoR.qaEnd) - rmX(autoR.qaStart) + RM_PXDAY), top: 24, height: 13, background: "#14532d", backgroundImage: "repeating-linear-gradient(45deg,#4ade80 0,#4ade80 3px,transparent 3px,transparent 7px)", border: "1px solid #4ade80", borderRadius: 4 }
            }
          )), showGhost && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
            "div",
            {
              ...barTip("usulan auto DEV " + autoR.devStart + " \u2192 " + autoR.devEnd),
              style: { position: "absolute", left: rmX(autoR.devStart), width: Math.max(6, rmX(autoR.devEnd) - rmX(autoR.devStart) + RM_PXDAY), top: 22, height: 7, background: "#1e3a8a", backgroundImage: "repeating-linear-gradient(45deg,#60a5fa 0,#60a5fa 2px,transparent 2px,transparent 5px)", borderRadius: 3, opacity: 0.8 }
            }
          ), autoR.qaEnd && autoR.qaStart && /* @__PURE__ */ React.createElement(
            "div",
            {
              ...barTip("usulan auto QA " + autoR.qaStart + " \u2192 " + autoR.qaEnd),
              style: { position: "absolute", left: rmX(autoR.qaStart), width: Math.max(6, rmX(autoR.qaEnd) - rmX(autoR.qaStart) + RM_PXDAY), top: 22, height: 7, background: "#14532d", backgroundImage: "repeating-linear-gradient(45deg,#4ade80 0,#4ade80 2px,transparent 2px,transparent 5px)", borderRadius: 3, opacity: 0.8 }
            }
          )));
        })()), oOpen && /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", left: 0, zIndex: 4, width: rmPinW || void 0, boxSizing: "border-box", overflow: "hidden" } }, /* @__PURE__ */ React.createElement(OpDetailPanel, { wp, opWk, monthLabel: q.months[monthView.mi] })));
      };
      return /* @__PURE__ */ React.createElement("div", { ref: rmScrollRef, style: { flex: 1, minHeight: 0, overflow: "auto", background: "#0B0F15", padding: "0 0 8px" } }, /* @__PURE__ */ React.createElement("div", { ref: rmHdrRef, style: { position: "sticky", top: 0, zIndex: 20, background: "#0B0F15", width: "max-content", minWidth: "100%" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap", padding: "8px 24px 6px", position: "sticky", left: 0, zIndex: 2, background: "#0B0F15", width: rmPinW || void 0, boxSizing: "border-box" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { onClick: () => setMonthView(null), style: { cursor: "pointer", padding: "5px 14px", borderRadius: 6, fontSize: 11, fontWeight: 700, color: "#94a3b8", background: "transparent" } }, "All"), /* @__PURE__ */ React.createElement("div", { style: { padding: "5px 14px", borderRadius: 6, fontSize: 11, fontWeight: 700, color: "#3b82f6", background: "#111827" } }, "Month")), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }), /* @__PURE__ */ React.createElement(
        "div",
        {
          onClick: (e) => {
            const r = e.currentTarget.getBoundingClientRect();
            setQPopup({ label: q.label, mi: monthView.mi, x: Math.max(8, Math.min(r.left, window.innerWidth - 456)), y: r.bottom + 6 });
          },
          title: lk ? "Ubah linked version" : "Link OP version ke " + q.label + " \xB7 " + q.months[monthView.mi],
          style: { cursor: "pointer", display: "inline-flex", alignItems: "center", gap: 6, padding: "4px 10px", borderRadius: 6, border: "1px solid " + (lk ? "#f59e0b" : "#263244"), background: lk ? "#f59e0b12" : "transparent" }
        },
        /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: lk ? "#f59e0b" : "#64748b" } }, q.label),
        lk ? /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(VerDiamonds, { lk }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#94a3b8" } }, qlNorm(lk).versions.length, " ver \xB7 ", qlScopeLabel(qlNorm(lk).scope, q.months))) : /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, fontWeight: 700, color: "#64748b" } }, "\u25C6 Link version")
      ), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, alignItems: "center" } }, q.months.map((mn, mi) => /* @__PURE__ */ React.createElement(
        "div",
        {
          key: mn,
          onClick: () => setMonthView({ qLabel: q.label, mi }),
          style: { cursor: "pointer", padding: "4px 14px", borderRadius: 6, fontSize: 12, fontWeight: 700, color: mi === monthView.mi ? "#3b82f6" : "#475569", background: mi === monthView.mi ? "#111827" : "transparent" }
        },
        mn
      ))), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAddModal("milestone"), style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "\u25C6"), " Milestone"), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }), (() => {
        const verKey = mvVerIds.join(",");
        const anchorVal = rmAnchors[verKey] || "";
        const targetVal = rmTargets[verKey] || "";
        return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6 }, onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 4, fontSize: 10, color: "#94a3b8", cursor: "pointer" }, title: "Aktifkan auto-schedule (non-destruktif, manual tetap menang)" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: rmAutoOn, onChange: (e) => setRmAutoOn(e.target.checked), style: { accentColor: "#3b82f6" } }), " Auto-schedule"), rmAutoOn && mvVerIds.length > 0 && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "mulai"), /* @__PURE__ */ React.createElement("input", { type: "date", value: anchorVal, onChange: (e) => setRmAnchors((p) => ({ ...p, [verKey]: e.target.value })), title: "Anchor date (tanggal mulai version ini)", style: { background: "#0b1220", border: "1px solid #263244", borderRadius: 6, color: "#E6EAF1", padding: "4px 6px", fontSize: 11, colorScheme: "dark" } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "target"), /* @__PURE__ */ React.createElement("input", { type: "date", value: targetVal, onChange: (e) => setRmTargets((p) => ({ ...p, [verKey]: e.target.value })), title: "Target endpoint / deadline (opsional) \u2014 dipakai hitung compression rate", style: { background: "#0b1220", border: "1px solid #263244", borderRadius: 6, color: "#E6EAF1", padding: "4px 6px", fontSize: 11, colorScheme: "dark" } }), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => rmComputeSchedule(monthOpRows, verKey), style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 6, padding: "5px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer" }, title: "Hitung jadwal dari anchor (preview, belum commit)" }, "\u26A1 Schedule"), rmCompression && rmCompression.versionId === verKey && rmCompression.endpoint && (() => {
          const c = rmCompression;
          const hasTarget = c.compressionRate != null;
          const over = c.sign === "OVER";
          const col = !hasTarget ? "#94a3b8" : c.fits ? "#22c55e" : "#ef4444";
          const bg = !hasTarget ? "#111827" : c.fits ? "#06240f" : "#2a0f0f";
          return /* @__PURE__ */ React.createElement(
            "span",
            {
              style: { display: "inline-flex", alignItems: "center", gap: 6, background: bg, border: "1px solid " + col, borderRadius: 6, padding: "4px 8px", fontSize: 10, fontWeight: 700, color: col },
              title: hasTarget ? "endpoint " + c.endpoint + " vs target " + c.target + " \xB7 window " + c.windowWorkdays + " wd, butuh " + c.neededWorkdays + " wd" : "endpoint " + c.endpoint + " (set target untuk lihat compression)"
            },
            /* @__PURE__ */ React.createElement("span", null, "\u21E5 ", c.endpoint),
            hasTarget && /* @__PURE__ */ React.createElement("span", { style: { opacity: 0.6 } }, "|"),
            hasTarget && /* @__PURE__ */ React.createElement("span", null, (c.compressionRate > 0 ? "+" : "") + c.compressionRate, "% ", c.sign),
            hasTarget && /* @__PURE__ */ React.createElement("span", null, c.fits ? "\u2705 MUAT" : "\u274C LEWAT")
          );
        })(), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => rmApplyAllAuto(monthOpRows), style: { background: "#22c55e", color: "#06240f", border: "none", borderRadius: 6, padding: "5px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer" }, title: "Apply semua auto-only jadi jadwal resmi (override di-skip, manual aman)" }, "\u2713 Apply semua"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => rmResetAuto(monthOpRows), style: { background: "transparent", color: "#94a3b8", border: "1px solid #263244", borderRadius: 6, padding: "5px 10px", fontSize: 11, fontWeight: 700, cursor: "pointer" }, title: "Buang semua hasil auto (manual tetap utuh)" }, "\u2715 Reset auto"), /* @__PURE__ */ React.createElement("label", { style: { display: "flex", alignItems: "center", gap: 3, fontSize: 10, color: "#64748b", cursor: "pointer" }, title: "Tampilkan usulan auto utk task yang sudah manual" }, /* @__PURE__ */ React.createElement("input", { type: "checkbox", checked: rmShowGhost, onChange: (e) => setRmShowGhost(e.target.checked), style: { accentColor: "#a78bfa" } }), " ghost")), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }));
      })(), (() => {
        const k = {
          total: monthOpRows.length,
          now: monthOpRows.filter((wp) => opBucketOf(wp) === "now").length,
          next: monthOpRows.filter((wp) => opBucketOf(wp) === "next").length,
          backlog: monthOpRows.filter((wp) => opBucketOf(wp) === "backlog").length,
          done: monthOpRows.filter((wp) => opBucketOf(wp) === "done").length
        };
        window._capRows.month = monthOpRows.map((wp) => {
          const o = opRowView(wp);
          return [null, o.subject || wp.subject, null, null, null, o.effort || "", o.impact || "", o.testing || "", null, [0, 0], null, null, "op-" + wp.id];
        });
        window._capRows.monthLabel = q.months[monthView.mi];
        window._capDirty = true;
        return /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 6, alignItems: "center", flexWrap: "wrap" } }, rmPill(k.total, "Total"), rmPill(k.now, "Now", stat.now), rmPill(k.next, "Next", stat.next), rmPill(k.backlog, "Backlog", stat.backlog), rmPill(k.done, "Done", stat.done), mvOp.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "sync\u2026"), /* @__PURE__ */ React.createElement("div", { style: { width: 1, height: 18, background: "#1e293b" } }), (() => {
          const PE = window.PlannerEngine;
          let sum = null;
          if (PE && PE.devHoursOf && PE.wpToTask) {
            const cfg = window._plannerCfg || {};
            const wh = cfg.workHoursPerDay > 0 ? cfg.workHoursPerDay : PE.WORK_HOURS_DEFAULT || 8;
            const cap = cfg.cap > 0 ? cfg.cap : 0.8;
            const anchor = PE.computeAnchor();
            const mv = window._mvScope || {};
            const a = PE.parseISO(anchor), yy = a.getUTCFullYear(), mm = a.getUTCMonth();
            const from = mv.monthStart || PE.iso(new Date(Date.UTC(yy, mm, 1)));
            const to = mv.monthEnd || PE.iso(new Date(Date.UTC(yy, mm + 1, 0)));
            const ppl = (() => {
              try {
                return window._plannerPeople || [];
              } catch (_) {
                return [];
              }
            })();
            let dev = 0, qa = 0, unest = 0;
            monthOpRows.forEach((wp) => {
              const t = PE.wpToTask(wp, (opEdits || {})[wp.id]);
              if (t.status === "done") return;
              const d = PE.devHoursOf(t), q2 = PE.qaHoursOf(t);
              if (d && d > 0 || q2 && q2 > 0) {
                dev += d > 0 ? d : 0;
                qa += q2 > 0 ? q2 : 0;
              } else unest++;
            });
            const devCap = PE.effectiveCapacityHours ? PE.effectiveCapacityHours(ppl, "dev", from, to, cap, wh) : 0;
            const qaCap = PE.effectiveCapacityHours ? PE.effectiveCapacityHours(ppl, "qa", from, to, cap, wh) : 0;
            sum = {
              dev,
              qa,
              unest,
              hasPeople: ppl.length > 0,
              pctD: devCap > 0 ? Math.round(dev / devCap * 100) : null,
              pctQ: qaCap > 0 ? Math.round(qa / qaCap * 100) : null
            };
          }
          return /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement(
            "button",
            {
              type: "button",
              title: "Buka Planner (capacity + kalender + people/absen)",
              onClick: () => {
                if (window.__setDashSub) window.__setDashSub("planner");
              },
              style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 6, padding: "4px 12px", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 }
            },
            "\u26A1 Planner"
          ), sum && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b", display: "inline-flex", gap: 8, alignItems: "center" }, title: sum.hasPeople ? "Estimasi jam vs kapasitas tim bulan aktif (identik dgn Capacity Analysis di Planner)" : "Set people di tab Planner untuk kapasitas akurat" }, /* @__PURE__ */ React.createElement("span", null, "Dev ", /* @__PURE__ */ React.createElement("b", { style: { color: "#e5e7eb" } }, sum.dev, "h"), sum.hasPeople && sum.pctD != null && /* @__PURE__ */ React.createElement("span", { style: { color: sum.pctD > 100 ? "#ef4444" : "#22c55e" } }, " \xB7 ", sum.pctD, "%")), /* @__PURE__ */ React.createElement("span", null, "QA ", /* @__PURE__ */ React.createElement("b", { style: { color: "#e5e7eb" } }, sum.qa, "h"), sum.hasPeople && sum.pctQ != null && /* @__PURE__ */ React.createElement("span", { style: { color: sum.pctQ > 100 ? "#ef4444" : "#22c55e" } }, " \xB7 ", sum.pctQ, "%")), sum.unest > 0 && /* @__PURE__ */ React.createElement("span", { style: { color: "#f59e0b" }, title: "task tanpa estimasi jam (dev & qa kosong) \u2014 tak dihitung" }, "\u26A0", sum.unest)));
        })());
      })()), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", flexDirection: "column", padding: "0 24px", background: "#0B0F15" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap", padding: "8px 4px 6px", position: "sticky", left: 24, zIndex: 2, background: "#0B0F15", width: rmPinW ? rmPinW - 48 : void 0, boxSizing: "border-box" } }, /* @__PURE__ */ React.createElement("div", { style: { position: "relative", display: "flex", alignItems: "center" } }, /* @__PURE__ */ React.createElement("span", { style: { position: "absolute", left: 8, fontSize: 11, color: "#64748b", pointerEvents: "none" } }, "\u{1F50D}"), /* @__PURE__ */ React.createElement(
        "input",
        {
          value: mvSearch,
          onChange: (e) => setMvSearch(e.target.value),
          placeholder: "Cari task / milestone / orang\u2026",
          style: { background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, color: "#e5e7eb", fontSize: 11, padding: "5px 24px 5px 26px", width: 220, outline: "none" }
        }
      ), mvSearch && /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => setMvSearch(""),
          title: "Bersihkan",
          style: { position: "absolute", right: 4, background: "none", border: "none", color: "#64748b", cursor: "pointer", fontSize: 13, lineHeight: 1, padding: "2px 4px" }
        },
        "\xD7"
      )), mvSearch.trim() && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, monthOpRows.length, " hasil"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 0, border: "1px solid #1e293b", borderRadius: 6, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b", padding: "0 6px" } }, "Group"), [["status", "Status"], ["category", "Kategori"], ["status-category", "Status\u2192Kat"]].map(([m, label]) => /* @__PURE__ */ React.createElement(
        "button",
        {
          key: m,
          type: "button",
          onClick: () => {
            setGroupMode(m);
            if (m === "status") setCatFilter("");
          },
          style: { background: groupMode === m ? "#3b82f6" : "transparent", color: groupMode === m ? "#fff" : "#94a3b8", border: "none", padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" }
        },
        label
      ))), /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => {
            setCatMgr({ scopeRows: monthOpRows });
          },
          title: "Kelola kategori \u2014 tambah / ubah nama / hapus",
          style: { background: "transparent", color: "#94a3b8", border: "1px solid #1e293b", borderRadius: 6, padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }
        },
        "\u2699 Kategori"
      ), mvCatModeActive && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" } }, /* @__PURE__ */ React.createElement(
        "button",
        {
          type: "button",
          onClick: () => setCatFilter(""),
          style: { background: catFilter === "" ? "#334155" : "transparent", color: catFilter === "" ? "#e5e7eb" : "#94a3b8", border: "1px solid #1e293b", borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" }
        },
        "Semua (",
        monthOpRows.length,
        ")"
      ), mvCatChips.map((c) => /* @__PURE__ */ React.createElement(
        "button",
        {
          key: c.slug,
          type: "button",
          onClick: () => setCatFilter(catFilter === c.slug ? "" : c.slug),
          title: c.name + (c.tier === "supporting" ? " (support)" : ""),
          style: { background: catFilter === c.slug ? categoryColor(c.slug, msVocab) : "transparent", color: catFilter === c.slug ? "#0B0F15" : categoryColor(c.slug, msVocab), border: "1px solid " + categoryColor(c.slug, msVocab) + "55", borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }
        },
        c.name,
        " (",
        mvCatCounts[c.slug],
        ")"
      ))), (() => {
        const nDirty = dirtyOpIds(monthOpRows).length;
        const bp = opBulkPush;
        const ready = nDirty > 0 && !(bp && bp.running);
        return /* @__PURE__ */ React.createElement("div", { style: { marginLeft: "auto", display: "flex", alignItems: "center", gap: 8 } }, opCache.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "sync\u2026"), opCache.ts && !opCache.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#475569" }, title: new Date(opCache.ts).toLocaleString() }, "synced"), /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            onClick: () => refreshOpCache(),
            disabled: opCache.loading,
            title: "Refresh cache dari OpenProject (sinkron desc & field terbaru)",
            style: { background: "transparent", color: "#3b82f6", border: "1px solid #3b82f6", borderRadius: 6, padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", opacity: opCache.loading ? 0.5 : 1, whiteSpace: "nowrap" }
          },
          "\u21BB Refresh"
        ), bp && /* @__PURE__ */ React.createElement(
          "span",
          {
            style: { fontSize: 10, fontWeight: 700, color: bp.running ? "#f59e0b" : bp.fail ? "#ef4444" : "#22c55e" },
            title: bp.errors && bp.errors.length ? bp.errors.map((e) => "#" + e.id + ": " + e.msg).join("\n") : ""
          },
          bp.running ? bp.note || `Push ${bp.done}/${bp.total}\u2026` : bp.total === 0 ? "Tak ada perubahan" : `\u2713 ${bp.ok} terkirim${bp.fail ? ` \xB7 \u2717 ${bp.fail} gagal` : ""}`
        ), /* @__PURE__ */ React.createElement(
          "button",
          {
            type: "button",
            disabled: bp && bp.running || nDirty === 0,
            onClick: () => {
              if (nDirty > 0) pushAllOpToOP(monthOpRows);
            },
            title: nDirty === 0 ? "Belum ada perubahan task di tampilan ini" : `Push ${nDirty} task berubah ke OpenProject`,
            style: { background: ready ? "#f59e0b" : "#1e293b", color: ready ? "#1c1917" : "#64748b", border: "none", borderRadius: 6, padding: "5px 12px", fontSize: 11, fontWeight: 700, cursor: ready ? "pointer" : "default", whiteSpace: "nowrap" }
          },
          "\u2B06 Push ke OP",
          nDirty > 0 ? ` (${nDirty})` : ""
        ), /* @__PURE__ */ React.createElement(
          BulkEstimateBar,
          {
            onRun: () => runBulkEstimate(monthOpRows),
            onClearSelect: () => setEstSelect(/* @__PURE__ */ new Set()),
            selectCount: estSelect.size,
            onStop: () => {
              estBulkStopRef.current = true;
              if (estBulkAbortRef.current) {
                try {
                  estBulkAbortRef.current.abort();
                } catch (_) {
                }
              }
              const l = window.__rmBulkLast || {};
              estPush({ ...l, current: null, note: "Menghentikan\u2026" });
            }
          }
        ), /* @__PURE__ */ React.createElement(BulkCategoryBar, { selectCount: estSelect.size, vocab: msVocab, onPick: (slug) => bulkSetCategory(slug) }));
      })()), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "stretch", gap: 0, padding: 0, background: "#111827", borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, padding: "8px 12px", position: "sticky", left: 24, zIndex: 5, background: "#111827", flexShrink: 0, borderRight: "1px solid #1e293b" } }, /* @__PURE__ */ React.createElement("div", { style: txt(COLW.num, "#e5e7eb", 10, true) }, "#"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.task, "#e5e7eb", 10, true, { width: COLW.task, flexShrink: 0 }) }, "Task"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.area, "#e5e7eb", 10, true) }, "Area"), /* @__PURE__ */ React.createElement("div", { style: { width: 40, flexShrink: 0, fontSize: 10, fontWeight: 700, color: "#e5e7eb", textAlign: "center" } }, "BD"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.prio, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Prio"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.status, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Status"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Impact"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Effort"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Test"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.assignee, "#e5e7eb", 10, true) }, "Assignee"), rmAutoOn && /* @__PURE__ */ React.createElement("div", { style: { width: 104, flexShrink: 0, fontSize: 10, fontWeight: 700, color: "#e5e7eb", textAlign: "center" } }, "Source")), /* @__PURE__ */ React.createElement("div", { style: { width: rmTlW, flexShrink: 0 } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, rmMonths.map((mo, i) => /* @__PURE__ */ React.createElement("div", { key: i, style: { width: rmgWeeksInMonth(mo.y, mo.m) * RM_WK, flexShrink: 0, borderLeft: i === 0 ? "none" : "2px solid #64748b" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 800, color: "#cbd5e1", textAlign: "center", padding: "1px 0 3px" } }, ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"][mo.m], " ", mo.y), /* @__PURE__ */ React.createElement("div", { style: { display: "flex" } }, Array.from({ length: rmgWeeksInMonth(mo.y, mo.m) }, (_, k) => /* @__PURE__ */ React.createElement("div", { key: k, style: { width: RM_WK, fontSize: 11, fontWeight: 700, color: "#cbd5e1", textAlign: "center", borderLeft: k === 0 ? "none" : "1px solid #3f4e63" } }, "W", k + 1)))))))))), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 598 + 4 * 152, width: "max-content", display: "flex", flexDirection: "column", padding: "0 24px" } }, lkInScope && /* @__PURE__ */ React.createElement(React.Fragment, null, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 8, padding: "14px 0 6px", position: "sticky", left: 24, zIndex: 14, background: "#0B0F15", width: rmPinW ? rmPinW - 48 : void 0, boxSizing: "border-box" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 4, height: 18, background: "#f59e0b", borderRadius: 2 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: "#f59e0b" } }, "OpenProject \xB7 ", qlNorm(lk).versions.map((v) => v.name).join(", ")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 1, background: "#f59e0b30" } })), mvOp.loading ? /* @__PURE__ */ React.createElement("div", { style: { padding: "12px", fontSize: 12, color: "#64748b" } }, "Loading OP tasks\u2026") : monthOpRows.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: "12px", fontSize: 12, color: "#64748b" } }, "Tidak ada task OP di version ini.") : mvGroups.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: "12px", fontSize: 12, color: "#64748b" } }, "Tidak ada task untuk filter ini.") : mvGroups.map(([bkey, blabel, bcolor, brows]) => {
        const nested = groupMode === "status-category";
        const flatRows = nested ? brows.flatMap((s) => s[3]) : brows;
        const gTotal = flatRows.length;
        const gDone = groupMode === "category" || nested ? flatRows.filter((wp) => opBucketOf(wp) === "done").length : 0;
        const gPct = gTotal ? Math.round(gDone / gTotal * 100) : 0;
        return /* @__PURE__ */ React.createElement("div", { key: "bucket-" + bkey, style: { display: "flex", flexDirection: "column", minWidth: "100%" } }, /* @__PURE__ */ React.createElement("div", { "data-sec": bkey, className: "rm-sechdr" + (estActiveSecs.has(bkey) ? " rm-sechdr-on" : ""), style: { position: "sticky", top: rmHdrH, left: 24, zIndex: 15, background: "#0B0F15", borderTop: "1px solid " + bcolor + "33", display: "flex", alignItems: "center", gap: 8, padding: "10px 12px 4px", width: rmPinW ? rmPinW - 48 : void 0, boxSizing: "border-box" } }, bkey !== "done" && /* @__PURE__ */ React.createElement(
          "input",
          {
            type: "checkbox",
            className: "rm-seccb",
            title: `${estActiveSecs.has(bkey) ? "Sembunyikan" : "Tampilkan"} checkbox per-task di ${blabel} untuk pilih yang mau diestimasi`,
            checked: estActiveSecs.has(bkey),
            onChange: () => toggleSectionSelect(bkey, flatRows),
            style: { flexShrink: 0, width: 13, height: 13, cursor: "pointer", accentColor: bcolor }
          }
        ), /* @__PURE__ */ React.createElement("div", { style: { width: 4, height: 14, background: bcolor, borderRadius: 2 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: bcolor, letterSpacing: 0.4 } }, blabel), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, gTotal), (groupMode === "category" || nested) && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 8.5, color: "#475569" } }, gDone, " done \xB7 ", gPct, "%"), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 1, background: bcolor + "22" } })), nested ? brows.map(([cslug, cname, ccolor, crows]) => /* @__PURE__ */ React.createElement(React.Fragment, { key: bkey + "-" + cslug }, catSubHeader(cslug, cname, ccolor, crows), crows.map((wp, wi) => renderMonthRow(wp, wi)))) : brows.map((wp, wi) => renderMonthRow(wp, wi)));
      }))), qPopupEl, tipEl, rmBarTipEl, roleTaskEl, opAssignEl, bdTargetEl, relFocusBanner, rmFocusBanner, addTaskModalEl, catMgrEl);
    }
    const rmQ = rmq.trim().toLowerCase();
    const allOpRows = (opCache.rows || []).filter((wp) => !relFocusIds || relFocusIds.has(wp.id)).filter((wp) => !rmFocusRel || rmFocusRel.ids.has(String(wp.id))).filter((wp) => !rmQ || String(wp.subject || "").toLowerCase().includes(rmQ) || String(wp.typeName || "").toLowerCase().includes(rmQ));
    const catModeActive = groupMode === "category" || groupMode === "status-category";
    const allOpRowsCat = catModeActive && catFilter ? allOpRows.filter((wp) => wpCategoryOf(wp) === catFilter) : allOpRows;
    const allGroups = groupMode === "category" ? groupOpByCategory(opSortRows(allOpRowsCat)) : groupMode === "status-category" ? groupOpStatusThenCategory(opSortRows(allOpRowsCat)) : groupOpByStatus(opSortRows(allOpRows));
    const rmKpi = {
      total: allOpRows.length,
      now: allOpRows.filter((wp) => opBucketOf(wp) === "now").length,
      next: allOpRows.filter((wp) => opBucketOf(wp) === "next").length,
      backlog: allOpRows.filter((wp) => opBucketOf(wp) === "backlog").length,
      done: allOpRows.filter((wp) => opBucketOf(wp) === "done").length
    };
    const catCounts = {};
    allOpRows.forEach((wp) => {
      const c = wpCategoryOf(wp);
      catCounts[c] = (catCounts[c] || 0) + 1;
    });
    const catChips = (msVocab || RM_CATEGORY_DEFAULTS).filter((c) => catCounts[c.slug] > 0);
    const renderOpRow = (wp, wi) => {
      const zebra = wi % 2 === 0 ? "#0f172a" : "#00000000";
      const v = opRowView(wp);
      const ouid = "op-" + wp.id;
      const oOpen = !!expanded[ouid];
      const opById = Object.fromEntries((opPeople || []).map((p) => [String(p.id), p]));
      const opChip = (pid) => {
        const p = opById[String(pid)];
        return p ? { ini: iniOf(p.name), color: colorOf(p.name), name: p.name } : null;
      };
      const opFlat = [opChip(v.assigneeId), ...(v.qa || []).map(opChip), opChip(v.responsibleId)].filter(Boolean);
      return /* @__PURE__ */ React.createElement(React.Fragment, { key: wp.id }, /* @__PURE__ */ React.createElement("div", { "data-rmwp": wp.id, onClick: () => {
        if (suppressClick.current) {
          suppressClick.current = false;
          return;
        }
        toggle(ouid);
      }, style: { display: "flex", alignItems: "center", gap: 4, padding: "7px 12px", background: rmHiRel && rmHiRel.ids.has(String(wp.id)) ? "#f59e0b2e" : zebra, boxShadow: rmHiRel && rmHiRel.ids.has(String(wp.id)) ? "inset 3px 0 0 #f59e0b" : "none", transition: "background .3s, box-shadow .3s", cursor: "pointer" } }, opBucketOf(wp) === "done" || estDoneIds.has(String(wp.id)) ? /* @__PURE__ */ React.createElement("div", { style: txt(COLW.num, "#475569", 10, false) }, oOpen ? "\u25BE" : "\u25B8", " ", wp.id) : /* @__PURE__ */ React.createElement("div", { className: "rm-idcell" + (estActiveSecs.has(opBucketOf(wp)) ? " rm-idcell-on" : "") + (estSelect.has(String(wp.id)) ? " rm-idcell-checked" : ""), style: txt(COLW.num, "#475569", 10, false) }, /* @__PURE__ */ React.createElement("span", { className: "rm-idtext" }, oOpen ? "\u25BE" : "\u25B8", " ", wp.id), /* @__PURE__ */ React.createElement("input", { type: "checkbox", className: "rm-estcb", checked: estSelect.has(String(wp.id)), onClick: (e) => e.stopPropagation(), onChange: () => toggleEstSelect(wp.id), title: "Centang untuk ikut bulk estimate", style: { accentColor: "#f59e0b" } })), /* @__PURE__ */ React.createElement("div", { style: { flex: 1, width: "auto", flexShrink: 1, minWidth: COLW.task, overflow: "hidden", display: "flex", flexDirection: "column", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { fontSize: 11, fontWeight: 600, color: "#f1f5f9", overflow: "hidden", textOverflow: "ellipsis", whiteSpace: "nowrap" } }, v.subject || wp.typeName || "\u2014"), opRelLabel(wp)), relBadge(wp.id), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.area, "#94a3b8", 10, false) }, wp.typeName || "\u2014"), /* @__PURE__ */ React.createElement("div", { style: { width: 40, flexShrink: 0, display: "flex", alignItems: "center", justifyContent: "center" } }, /* @__PURE__ */ React.createElement("button", { type: "button", onClick: (e) => {
        e.stopPropagation();
        bdClick(wp.id, { id: wp.id, task: v.subject || wp.typeName, opId: wp.id, typeName: wp.typeName, assigneeName: wp.assigneeName, priorityName: wp.priorityName });
      }, style: { background: "none", border: "none", cursor: "pointer", padding: 0, color: "var(--accent-warning,#F59E0B)", fontSize: 14 }, title: "Breakdown \u2192 Feature" }, "\u26A1")), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.prio, options: PRIO_OPTS, colorMap: prio, w: COLW.prio, radius: 4, onChange: (x) => setOpEdit(wp.id, "prio", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.status, options: ["now", "next", "backlog", "done", "hold", "blocked"], colorMap: stat, w: COLW.status, radius: 12, onChange: (x) => setOpEdit(wp.id, "status", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.impact || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "impact", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.effort || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "effort", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, /* @__PURE__ */ React.createElement(RoadmapDropdown, { value: v.testing || "\u2014", options: EIM_OPTS, colorMap: eim, w: COLW.eim, radius: 4, onChange: (x) => setOpEdit(wp.id, "testing", x) })), /* @__PURE__ */ React.createElement("div", { onClick: (e) => e.stopPropagation() }, avatars(ouid, v.subject || "", opFlat, () => setOpAssign({ wpId: wp.id }))), qStrip(QUARTERS.map((_q, qi) => barQuarterEdit(wp, qi)))), oOpen && /* @__PURE__ */ React.createElement("div", { style: { position: "sticky", left: 0, zIndex: 4, width: rmPinW || void 0, boxSizing: "border-box", overflow: "hidden" } }, /* @__PURE__ */ React.createElement(OpDetailPanel, { wp })));
    };
    return /* @__PURE__ */ React.createElement("div", { style: { flex: 1, minHeight: 0, overflow: "auto", background: "#0B0F15", padding: "8px 24px" } }, /* @__PURE__ */ React.createElement("div", { ref: rmHdrRef, style: { position: "sticky", top: 0, zIndex: 20, background: "#0B0F15" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "4px 0 10px" } }, rmPill(rmKpi.total, "Total"), rmPill(rmKpi.now, "Now", stat.now), rmPill(rmKpi.next, "Next", stat.next), rmPill(rmKpi.backlog, "Backlog", stat.backlog), rmPill(rmKpi.done, "Done", stat.done), opCache.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, "sync\u2026"), opCache.ts && !opCache.loading && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#475569" }, title: new Date(opCache.ts).toLocaleString() }, "synced"), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => refreshOpCache(), disabled: opCache.loading, style: { background: "transparent", color: "#3b82f6", border: "1px solid #3b82f6", borderRadius: 6, padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", opacity: opCache.loading ? 0.5 : 1 } }, "\u21BB Refresh"), /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 0, border: "1px solid #1e293b", borderRadius: 6, overflow: "hidden" } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b", padding: "0 6px" } }, "Group"), [["status", "Status"], ["category", "Kategori"], ["status-category", "Status\u2192Kat"]].map(([m, label]) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: m,
        type: "button",
        onClick: () => {
          setGroupMode(m);
          if (m === "status") setCatFilter("");
        },
        style: { background: groupMode === m ? "#3b82f6" : "transparent", color: groupMode === m ? "#fff" : "#94a3b8", border: "none", padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" }
      },
      label
    ))), /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => {
          setCatMgr({ scopeRows: allOpRows });
        },
        title: "Kelola kategori \u2014 tambah / ubah nama / hapus",
        style: { background: "transparent", color: "#94a3b8", border: "1px solid #1e293b", borderRadius: 6, padding: "4px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }
      },
      "\u2699 Kategori"
    ), /* @__PURE__ */ React.createElement(
      "input",
      {
        type: "search",
        value: rmq,
        onChange: (e) => setRmq(e.target.value),
        placeholder: "Search WP\u2026",
        style: { marginLeft: "auto", width: 200, background: "#0f172a", border: "1px solid #1e293b", borderRadius: 6, padding: "5px 10px", fontSize: 11, color: "#e5e7eb", outline: "none", fontFamily: "inherit" }
      }
    ), /* @__PURE__ */ React.createElement("button", { type: "button", onClick: () => setAddModal("milestone"), style: { background: "#f59e0b", color: "#1c1917", border: "none", borderRadius: 6, padding: "5px 14px", fontSize: 11, fontWeight: 700, cursor: "pointer", display: "flex", alignItems: "center", gap: 4 } }, /* @__PURE__ */ React.createElement("span", { style: { fontSize: 13 } }, "\u25C6"), " Milestone")), catModeActive && /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap", padding: "0 0 10px" } }, /* @__PURE__ */ React.createElement(
      "button",
      {
        type: "button",
        onClick: () => setCatFilter(""),
        style: { background: catFilter === "" ? "#334155" : "transparent", color: catFilter === "" ? "#e5e7eb" : "#94a3b8", border: "1px solid #1e293b", borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer" }
      },
      "Semua (",
      allOpRows.length,
      ")"
    ), catChips.map((c) => /* @__PURE__ */ React.createElement(
      "button",
      {
        key: c.slug,
        type: "button",
        onClick: () => setCatFilter(catFilter === c.slug ? "" : c.slug),
        title: c.name + (c.tier === "supporting" ? " (support)" : ""),
        style: { background: catFilter === c.slug ? categoryColor(c.slug, msVocab) : "transparent", color: catFilter === c.slug ? "#0B0F15" : categoryColor(c.slug, msVocab), border: "1px solid " + categoryColor(c.slug, msVocab) + "55", borderRadius: 999, padding: "3px 10px", fontSize: 10, fontWeight: 700, cursor: "pointer", whiteSpace: "nowrap" }
      },
      c.name,
      " (",
      catCounts[c.slug],
      ")"
    ))), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 640, display: "flex", flexDirection: "column", background: "#0B0F15" } }, /* @__PURE__ */ React.createElement("div", { style: { display: "flex", alignItems: "center", gap: 4, padding: "8px 12px", background: "#111827", borderRadius: 8 } }, /* @__PURE__ */ React.createElement("div", { style: txt(COLW.num, "#475569", 10, true) }, "#"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.task, "#e5e7eb", 10, true, { flex: 1, width: "auto", minWidth: COLW.task }) }, "Task"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.area, "#e5e7eb", 10, true) }, "Type"), /* @__PURE__ */ React.createElement("div", { style: { width: 40, flexShrink: 0, fontSize: 10, fontWeight: 700, color: "#e5e7eb", textAlign: "center" } }, "BD"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.prio, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Prio"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.status, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Status"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Impact"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Effort"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.eim, "#e5e7eb", 10, true, { textAlign: "center" }) }, "Test"), /* @__PURE__ */ React.createElement("div", { style: txt(COLW.assignee, "#e5e7eb", 10, true) }, "Assignee"), qStrip(QUARTERS.map((q) => {
      const qUnion = qlQuarterUnion(qLink, q.label);
      return /* @__PURE__ */ React.createElement(
        "div",
        {
          key: q.label,
          title: qUnion ? "Linked " + qUnion.versions.map((v) => v.name).join(", ") + " \u2014 klik: month view" : "Klik: month view \xB7 double-click: link version",
          onClick: (e) => {
            clearTimeout(qClickTimer.current);
            qClickTimer.current = setTimeout(() => setMonthView({ qLabel: q.label, mi: 0 }), 220);
          },
          onDoubleClick: (e) => {
            clearTimeout(qClickTimer.current);
            const r = e.currentTarget.getBoundingClientRect();
            setQPopup({ label: q.label, x: Math.max(8, Math.min(r.left, window.innerWidth - 456)), y: r.bottom + 4 });
          },
          style: { width: 152, flexShrink: 0, display: "flex", flexDirection: "column", gap: 1, justifyContent: "center", alignItems: "center", cursor: "pointer", borderRadius: 6, border: qUnion ? "1px solid #f59e0b" : "1px solid transparent", background: qUnion ? "#f59e0b10" : "transparent", padding: "2px 0" }
        },
        /* @__PURE__ */ React.createElement("div", { style: { display: "flex", gap: 4, alignItems: "center" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 6, height: 6, background: q.dot, borderRadius: 3 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 11, fontWeight: 700, color: qUnion ? "#f59e0b" : "#e5e7eb" } }, q.label)),
        /* @__PURE__ */ React.createElement("div", { style: { width: 152, display: "flex", gap: 2, justifyContent: "center", alignItems: "center" } }, q.months.map((mn) => /* @__PURE__ */ React.createElement("div", { key: mn, style: { width: 45, flexShrink: 0, fontSize: 10, color: "#94a3b8", textAlign: "center" } }, mn)))
      );
    }))))), /* @__PURE__ */ React.createElement("div", { style: { minWidth: 640, display: "flex", flexDirection: "column" } }, opCache.loading && allOpRows.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: 16, fontSize: 12, color: "#64748b" } }, "Loading OP work packages\u2026") : allOpRows.length === 0 ? /* @__PURE__ */ React.createElement("div", { style: { padding: 16, fontSize: 12, color: "#64748b" } }, "Tidak ada work package.") : allGroups.map(([bkey, blabel, bcolor, brows]) => {
      const nested = groupMode === "status-category";
      const flatRows = nested ? brows.flatMap((s) => s[3]) : brows;
      const gDone = groupMode === "category" || nested ? flatRows.filter((wp) => opBucketOf(wp) === "done").length : 0;
      const gNow = groupMode === "category" || nested ? flatRows.filter((wp) => opBucketOf(wp) === "now").length : 0;
      const gTotal = flatRows.length;
      const gPct = gTotal ? Math.round(gDone / gTotal * 100) : 0;
      return /* @__PURE__ */ React.createElement("div", { key: "allbucket-" + bkey, style: { display: "flex", flexDirection: "column" } }, /* @__PURE__ */ React.createElement("div", { "data-sec": bkey, style: { position: "sticky", top: rmHdrH, zIndex: 15, background: "#0B0F15", borderTop: "1px solid " + bcolor + "33", display: "flex", alignItems: "center", gap: 8, padding: "10px 0 6px" } }, /* @__PURE__ */ React.createElement("div", { style: { width: 4, height: 18, background: bcolor, borderRadius: 2 } }), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 12, fontWeight: 700, color: bcolor } }, blabel), /* @__PURE__ */ React.createElement("span", { style: { fontSize: 10, color: "#64748b" } }, gTotal), (groupMode === "category" || nested) && /* @__PURE__ */ React.createElement("span", { style: { fontSize: 9, color: "#64748b", display: "flex", alignItems: "center", gap: 6 } }, /* @__PURE__ */ React.createElement("span", { style: { color: "#22c55e" } }, gDone, " done"), /* @__PURE__ */ React.createElement("span", { style: { color: "#f59e0b" } }, gNow, " now"), /* @__PURE__ */ React.createElement("span", { style: { width: 54, height: 5, background: "#1e293b", borderRadius: 3, overflow: "hidden", display: "inline-block" } }, /* @__PURE__ */ React.createElement("span", { style: { display: "block", width: gPct + "%", height: "100%", background: bcolor } })), /* @__PURE__ */ React.createElement("span", null, gPct, "%")), /* @__PURE__ */ React.createElement("div", { style: { flex: "1 1 0", height: 1, background: bcolor + "30" } })), nested ? brows.map(([cslug, cname, ccolor, crows]) => /* @__PURE__ */ React.createElement(React.Fragment, { key: bkey + "-" + cslug }, catSubHeader(cslug, cname, ccolor, crows), crows.map((wp, wi) => renderOpRow(wp, wi)))) : brows.map((wp, wi) => renderOpRow(wp, wi)));
    })), qPopupEl, tipEl, rmBarTipEl, roleTaskEl, opAssignEl, bdTargetEl, relFocusBanner, rmFocusBanner, addTaskModalEl, catMgrEl);
  }
  window.roadmapAddQ = roadmapAddQ;
  return { RoadmapPage, roadmapAddQ };
})();
