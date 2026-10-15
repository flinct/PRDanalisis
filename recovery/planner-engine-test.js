// Standalone test Planner engine — multi-scenario. Stub window.React, slice engine IIFE, eval, assert.
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "Test", "modules", "ui-planner.js"), "utf8");

// potong engine IIFE: dari awal file sampai `})();` pertama setelah `window.PlannerModule = ...`
const marker = "window.PlannerModule = window.PlannerModule || {};";
const idx = src.indexOf(marker);
const endIdx = src.indexOf("})();", idx);
const engineSrc = src.slice(0, endIdx + 5);

const fakeWindow = { React: { createElement: () => {} } };
new Function("window", engineSrc)(fakeWindow);
const E = fakeWindow.PlannerEngine;

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; } else { fail++; console.log("  ✗ FAIL:", name, extra != null ? "→ " + JSON.stringify(extra) : ""); } };
const section = (s) => console.log("\n## " + s);

// helper buat WP
const wp = (id, o = {}) => ({ id, subject: o.subject || ("WP" + id), typeName: o.typeName || "Task",
  priorityName: o.prio || "Normal", statusName: o.status || "New", estimatedTime: o.est || null,
  versionId: o.ver != null ? o.ver : 7, assigneeId: o.assignee || null });

// ── S1: anchor melewati weekend ──
section("S1 computeAnchor");
const anc = E.computeAnchor();
ok("anchor adalah workday", E.isWorkday(E.parseISO(anc)), anc);

// ── S2: devDaysOf precedence ──
section("S2 estimate precedence");
const tEst = E.wpToTask(wp(1, { est: "P2D" }), {});              // OP 2 hari
ok("OP estimatedTime P2D → 2d", E.devDaysOf(tEst) === 2, E.devDaysOf(tEst));
const tOverride = E.wpToTask(wp(2), { effort: "M" });            // override M=20
ok("override effort M → 20d", E.devDaysOf(tOverride) === 20, E.devDaysOf(tOverride));
const tBoth = E.wpToTask(wp(3, { est: "P1DT4H" }), { effort: "H" }); // OP menang: 1.5d→2
ok("OP est menang atas override", E.devDaysOf(tBoth) === 2, E.devDaysOf(tBoth));
const tNone = E.wpToTask(wp(4), {});                            // kosong → unestimated
ok("tanpa est & effort → 0d (unestimated)", E.devDaysOf(tNone) === 0, E.devDaysOf(tNone));
ok("unestimated flag true", tNone.unestimated === true);
const tQa = E.wpToTask(wp(5), { testing: "L" });
ok("testing L → qa 5d", E.qaDaysOf(tQa) === 5, E.qaDaysOf(tQa));
ok("testing kosong → qa 0", E.qaDaysOf(E.wpToTask(wp(6), {})) === 0);

// ── S3: parseOpDuration ──
section("S3 parseOpDuration");
ok("PT8H → 1d", E.parseOpDuration("PT8H") === 1, E.parseOpDuration("PT8H"));
ok("P1W → 5d", E.parseOpDuration("P1W") === 5, E.parseOpDuration("P1W"));
ok("P2D → 2d", E.parseOpDuration("P2D") === 2);
ok("invalid → 0", E.parseOpDuration("garbage") === 0);
ok("null → 0", E.parseOpDuration(null) === 0);

// ── S4: ordering status>prio>metric ──
section("S4 orderCmp");
const mk = (o) => E.wpToTask(wp(o.id, { prio: o.prio, status: o.status }), { impact: o.i, effort: o.e, testing: o.t });
const rows = [
  mk({ id: 10, status: "New", prio: "Low" }),         // next, P3
  mk({ id: 11, status: "In progress", prio: "Low" }), // now, P3
  mk({ id: 12, status: "In progress", prio: "Urgent" }), // now, P0
  mk({ id: 13, status: "On hold", prio: "High" }),    // backlog, P1
].sort(E.orderCmp);
ok("now+P0 pertama", rows[0].opId === 12, rows.map(r => r.opId));
ok("now+P3 kedua", rows[1].opId === 11, rows.map(r => r.opId));
ok("next sebelum backlog", rows[2].opId === 10 && rows[3].opId === 13, rows.map(r => r.opId));
// metric tiebreak: 2 task now P1, beda metric
const mA = mk({ id: 20, status: "In progress", prio: "High", i: "H", e: "L", t: "L" }); // quick-win
const mB = mk({ id: 21, status: "In progress", prio: "High", i: "L", e: "H", t: "H" });
const sorted = [mB, mA].sort(E.orderCmp);
ok("quick-win (H/L/L) menang metric", sorted[0].opId === 20, sorted.map(r => r.opId));

// ── S5: basic schedule 1 dev 1 qa ──
section("S5 basic schedule");
const ppl1 = [{ id: "dev-1", name: "Dev", role: "dev", off: [] }, { id: "qa-1", name: "QA", role: "qa", off: [] }];
const anchor = "2026-10-01"; // Kamis
const t1 = E.wpToTask(wp(30), { effort: "L", testing: "L" }); // dev10 qa5
const s1 = E.computeSchedule([t1], ppl1, 0.8, anchor);
const r1 = s1.result["op-30"];
ok("ada hasil schedule", !!r1, r1);
ok("devStart >= anchor workday", r1.devStart >= anchor, r1.devStart);
ok("qaStart setelah devEnd", r1.qaStart > r1.devEnd, { devEnd: r1.devEnd, qaStart: r1.qaStart });
ok("devStart adalah workday", E.isWorkday(E.parseISO(r1.devStart)));
ok("qaEnd adalah workday", E.isWorkday(E.parseISO(r1.qaEnd)));
// dev 10 workdays → start Kamis 10/01, 10 workdays = sampai 10/14
ok("dev 10 workday span benar", E.workdaysForPerson(ppl1[0], r1.devStart, r1.devEnd).length === 10,
  E.workdaysForPerson(ppl1[0], r1.devStart, r1.devEnd).length);

// ── S6: unestimated di-skip ──
section("S6 unestimated skip");
const sU = E.computeSchedule([t1, tNone], ppl1, 0.8, anchor);
ok("estimated terjadwal", !!sU.result["op-30"]);
ok("unestimated TIDAK terjadwal", !sU.result["op-4"], Object.keys(sU.result));

// ── S7: multi-lane paralel ──
section("S7 multi-lane");
const ppl2 = [{ id: "d1", name: "D1", role: "dev", off: [] }, { id: "d2", name: "D2", role: "dev", off: [] },
  { id: "q1", name: "Q1", role: "qa", off: [] }, { id: "q2", name: "Q2", role: "qa", off: [] }];
const tA = E.wpToTask(wp(40), { effort: "M", testing: "M" });
const tB = E.wpToTask(wp(41), { effort: "M", testing: "M" });
const s2 = E.computeSchedule([tA, tB], ppl2, 0.8, anchor);
const rA = s2.result["op-40"], rB = s2.result["op-41"];
ok("2 task dapat dev person beda (paralel)", rA.devPersonId !== rB.devPersonId, { a: rA.devPersonId, b: rB.devPersonId });
ok("keduanya devStart sama (paralel dari anchor)", rA.devStart === rB.devStart, { a: rA.devStart, b: rB.devStart });

// ── S8: absen-aware ──
section("S8 absen");
const offDev = [{ id: "d1", name: "D1", role: "dev", off: ["2026-10-02", "2026-10-05", "2026-10-06"] }, { id: "q1", name: "Q1", role: "qa", off: [] }];
const sAbs = E.computeSchedule([E.wpToTask(wp(50), { effort: "L", testing: "L" })], offDev, 0.8, "2026-10-01");
const rAbs = sAbs.result["op-50"];
const devSpan = E.workdaysForPerson(offDev[0], rAbs.devStart, rAbs.devEnd);
ok("off-days tidak masuk span dev", !devSpan.includes("2026-10-02") && !devSpan.includes("2026-10-05"), devSpan);
ok("tetap 10 workday efektif (absen diperpanjang)", devSpan.length === 10, devSpan.length);

// ── S9: dependency chain ──
section("S9 dependency");
const dep1 = E.wpToTask(wp(60), { effort: "L", testing: "L" });
const dep2 = E.wpToTask(wp(61), { effort: "L", testing: "L" });
dep2.dependency = ["op-60"]; // 61 depend 60
const sDep = E.computeSchedule([dep2, dep1], ppl1, 0.8, anchor); // sengaja urutan terbalik
const r60 = sDep.result["op-60"], r61 = sDep.result["op-61"];
ok("task dependen mulai setelah dep selesai", r61.devStart >= r60.qaEnd, { dep: r60.qaEnd, child: r61.devStart });

// ── S10: no people → anon fallback ──
section("S10 no-people fallback");
const sNo = E.computeSchedule([t1], [], 0.8, anchor);
ok("tetap terjadwal dgn anon lane", !!sNo.result["op-30"], Object.keys(sNo.result));

// ── S11: effectiveCapacity ──
section("S11 effectiveCapacity");
// 1 dev, window 2026-10-01..2026-10-31, no absen. workdays Okt 2026 = 22. ×0.8 = 17.6→18
const capD = E.effectiveCapacity(ppl1, "dev", "2026-10-01", "2026-10-31", 0.8);
const wdOct = E.workdaysForPerson(ppl1[0], "2026-10-01", "2026-10-31").length;
ok("cap = workdays×cap dibulatkan", capD === Math.round(wdOct * 0.8), { capD, wdOct });
ok("cap 0 untuk role tak ada", E.effectiveCapacity(ppl1, "qa", "2026-10-03", "2026-10-03", 0.8) === 0);

// ── S12: buildDayMap ──
section("S12 buildDayMap");
const tbById = { "op-30": t1 };
const dm = E.buildDayMap(tbById, ppl1, s1.result, "2026-09-01", "2026-12-31");
const chipDays = Object.keys(dm).sort();
ok("dayMap punya entri", chipDays.length > 0, chipDays.length);
ok("hari pertama = devStart", chipDays[0] === r1.devStart, { first: chipDays[0], devStart: r1.devStart });
const hasDevPhase = Object.values(dm).some(arr => arr.some(c => c.phase === "Dev"));
const hasQaPhase = Object.values(dm).some(arr => arr.some(c => c.phase === "QA"));
ok("ada chip Dev & QA", hasDevPhase && hasQaPhase);

console.log(`\n=== ${pass} pass, ${fail} fail ===`);
process.exit(fail ? 1 : 0);
