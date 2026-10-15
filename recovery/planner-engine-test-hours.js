// Standalone test Planner engine — HOUR MODEL, multi-scenario. Stub window.React, slice engine IIFE, eval, assert.
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "Test", "modules", "ui-planner.js"), "utf8");

const marker = "window.PlannerModule = window.PlannerModule || {};";
const idx = src.indexOf(marker);
const endIdx = src.indexOf("})();", idx);
const engineSrc = src.slice(0, endIdx + 5);

const fakeWindow = { React: { createElement: () => {} } };
new Function("window", engineSrc)(fakeWindow);
const E = fakeWindow.PlannerEngine;

let pass = 0, fail = 0;
const ok = (name, cond, extra) => { if (cond) { pass++; } else { fail++; console.log("  x FAIL:", name, extra != null ? "-> " + JSON.stringify(extra) : ""); } };
const section = (s) => console.log("\n## " + s);

const wp = (id, o = {}) => ({ id, subject: o.subject || ("WP" + id), typeName: o.typeName || "Task",
  priorityName: o.prio || "Normal", statusName: o.status || "New", estimatedTime: o.est || null,
  versionId: o.ver != null ? o.ver : 7, assigneeId: o.assignee || null });

const WH = E.WORK_HOURS_DEFAULT; // 8

section("S1 computeAnchor");
const anc = E.computeAnchor();
ok("anchor adalah workday", E.isWorkday(E.parseISO(anc)), anc);

section("S2 hour precedence");
const tEst = E.wpToTask(wp(1, { est: "P2D" }), {});
ok("OP est P2D -> 16h", E.devHoursOf(tEst) === 16, E.devHoursOf(tEst));
const tManual = E.wpToTask(wp(2), { devEffortHours: 24 });
ok("manual devEffortHours=24 -> 24h", E.devHoursOf(tManual) === 24, E.devHoursOf(tManual));
const tManualWins = E.wpToTask(wp(3, { est: "P2D" }), { devEffortHours: 10 });
ok("manual menang atas OP est", E.devHoursOf(tManualWins) === 10, E.devHoursOf(tManualWins));
const tPreset = E.wpToTask(wp(4), { effort: "M" });
ok("preset effort M -> 40h (back-compat)", E.devHoursOf(tPreset) === 40, E.devHoursOf(tPreset));
const tNone = E.wpToTask(wp(5), {});
ok("tanpa apa-apa -> null (unestimated)", E.devHoursOf(tNone) === null, E.devHoursOf(tNone));
ok("estStatus not_estimated", tNone.estStatus === "not_estimated", tNone.estStatus);
ok("unestimated flag true", tNone.unestimated === true);

section("S2b QA hours & zero-explicit");
const tQa = E.wpToTask(wp(10), { devEffortHours: 8, qaTestingHours: 4 });
ok("qa manual 4h", E.qaHoursOf(tQa) === 4, E.qaHoursOf(tQa));
ok("total = dev+qa = 12h", E.totalHoursOf(tQa) === 12, E.totalHoursOf(tQa));
ok("estStatus estimated", tQa.estStatus === "estimated", tQa.estStatus);
const tPartial = E.wpToTask(wp(11), { devEffortHours: 8 });
ok("dev isi qa null -> partial", tPartial.estStatus === "partial", tPartial.estStatus);
const tQaZero = E.wpToTask(wp(12), { devEffortHours: 8, qaTestingHours: 0 });
ok("qa 0 eksplisit -> qaHours 0 (bukan null)", E.qaHoursOf(tQaZero) === 0, E.qaHoursOf(tQaZero));
ok("dev8 qa0 -> estimated", tQaZero.estStatus === "estimated", tQaZero.estStatus);
ok("total dev8+qa0 = 8h", E.totalHoursOf(tQaZero) === 8, E.totalHoursOf(tQaZero));

section("S2c hours->days");
ok("8h -> 1d", E.hoursToDays(8, WH) === 1, E.hoursToDays(8, WH));
ok("12h -> ceil 1.5 = 2d", E.hoursToDays(12, WH) === 2, E.hoursToDays(12, WH));
ok("40h -> 5d", E.hoursToDays(40, WH) === 5, E.hoursToDays(40, WH));
ok("devDaysOf(preset M=40h) -> 5d", E.devDaysOf(tPreset, WH) === 5, E.devDaysOf(tPreset, WH));
ok("devDaysOf unestimated -> 0", E.devDaysOf(tNone, WH) === 0);
ok("devDaysOf wh=7 -> 6d", E.devDaysOf(tPreset, 7) === 6, E.devDaysOf(tPreset, 7));

section("S3 parse OP duration");
ok("PT8H -> 8h", E.parseOpHours("PT8H") === 8, E.parseOpHours("PT8H"));
ok("P1W -> 40h", E.parseOpHours("P1W") === 40, E.parseOpHours("P1W"));
ok("P1DT4H -> 12h", E.parseOpHours("P1DT4H") === 12, E.parseOpHours("P1DT4H"));
ok("invalid -> 0", E.parseOpHours("garbage") === 0);
ok("null -> 0", E.parseOpHours(null) === 0);
ok("parseOpDuration PT8H -> 1d (legacy)", E.parseOpDuration("PT8H") === 1);

section("S4 orderCmp");
const mk = (o) => E.wpToTask(wp(o.id, { prio: o.prio, status: o.status }), { impact: o.i, effort: o.e, testing: o.t });
const rows = [
  mk({ id: 100, status: "New", prio: "Low" }),
  mk({ id: 101, status: "In progress", prio: "Low" }),
  mk({ id: 102, status: "In progress", prio: "Urgent" }),
  mk({ id: 103, status: "On hold", prio: "High" }),
].sort(E.orderCmp);
ok("now+P0 pertama", rows[0].opId === 102, rows.map(r => r.opId));
ok("now+P3 kedua", rows[1].opId === 101, rows.map(r => r.opId));
ok("next sebelum backlog", rows[2].opId === 100 && rows[3].opId === 103, rows.map(r => r.opId));
const mA = mk({ id: 200, status: "In progress", prio: "High", i: "H", e: "L", t: "L" });
const mB = mk({ id: 201, status: "In progress", prio: "High", i: "L", e: "H", t: "H" });
ok("quick-win (H/L/L) menang metric", [mB, mA].sort(E.orderCmp)[0].opId === 200);

section("S5 basic schedule");
const ppl1 = [{ id: "dev-1", name: "Dev", role: "dev", off: [] }, { id: "qa-1", name: "QA", role: "qa", off: [] }];
const anchor = "2026-10-01";
const t1 = E.wpToTask(wp(300), { devEffortHours: 80, qaTestingHours: 40 });
const s1 = E.computeSchedule([t1], ppl1, 0.8, anchor, WH);
const r1 = s1.result["op-300"];
ok("ada hasil schedule", !!r1, r1);
ok("qaStart setelah devEnd", r1.qaStart > r1.devEnd, { devEnd: r1.devEnd, qaStart: r1.qaStart });
ok("dev 10 workday span (80h/8)", E.workdaysForPerson(ppl1[0], r1.devStart, r1.devEnd).length === 10,
  E.workdaysForPerson(ppl1[0], r1.devStart, r1.devEnd).length);
ok("result simpan devHours/qaHours", r1.devHours === 80 && r1.qaHours === 40, { d: r1.devHours, q: r1.qaHours });

section("S6 unestimated skip + reason");
const sU = E.computeSchedule([t1, tNone], ppl1, 0.8, anchor, WH);
ok("estimated terjadwal", !!sU.result["op-300"]);
ok("unestimated TIDAK terjadwal", !sU.result["op-5"], Object.keys(sU.result));
ok("reason no_estimate", sU.deferredReasons["op-5"] === "no_estimate", sU.deferredReasons);

section("S7 multi-lane");
const ppl2 = [{ id: "d1", name: "D1", role: "dev", off: [] }, { id: "d2", name: "D2", role: "dev", off: [] },
  { id: "q1", name: "Q1", role: "qa", off: [] }, { id: "q2", name: "Q2", role: "qa", off: [] }];
const tA = E.wpToTask(wp(400), { devEffortHours: 40, qaTestingHours: 24 });
const tB = E.wpToTask(wp(401), { devEffortHours: 40, qaTestingHours: 24 });
const s2 = E.computeSchedule([tA, tB], ppl2, 0.8, anchor, WH);
const rA = s2.result["op-400"], rB = s2.result["op-401"];
ok("2 task dapat dev person beda", rA.devPersonId !== rB.devPersonId, { a: rA.devPersonId, b: rB.devPersonId });
ok("keduanya devStart sama (paralel)", rA.devStart === rB.devStart, { a: rA.devStart, b: rB.devStart });

section("S8 absen");
const offDev = [{ id: "d1", name: "D1", role: "dev", off: ["2026-10-02", "2026-10-05", "2026-10-06"] }, { id: "q1", name: "Q1", role: "qa", off: [] }];
const sAbs = E.computeSchedule([E.wpToTask(wp(500), { devEffortHours: 80, qaTestingHours: 40 })], offDev, 0.8, "2026-10-01", WH);
const rAbs = sAbs.result["op-500"];
const devSpan = E.workdaysForPerson(offDev[0], rAbs.devStart, rAbs.devEnd);
ok("off-days tidak masuk span dev", !devSpan.includes("2026-10-02") && !devSpan.includes("2026-10-05"), devSpan);
ok("tetap 10 workday efektif", devSpan.length === 10, devSpan.length);

section("S9 dependency");
const dep1 = E.wpToTask(wp(600), { devEffortHours: 16, qaTestingHours: 8 });
const dep2 = E.wpToTask(wp(601), { devEffortHours: 16, qaTestingHours: 8 });
dep2.dependency = ["op-600"];
const sDep = E.computeSchedule([dep2, dep1], ppl1, 0.8, anchor, WH);
ok("dependen mulai setelah dep selesai", sDep.result["op-601"].devStart >= sDep.result["op-600"].qaEnd);
const c1 = E.wpToTask(wp(610), { devEffortHours: 16 }); c1.dependency = ["op-611"];
const c2 = E.wpToTask(wp(611), { devEffortHours: 16 }); c2.dependency = ["op-610"];
const sCirc = E.computeSchedule([c1, c2], ppl1, 0.8, anchor, WH);
ok("circular -> deferred (no crash)", sCirc.deferred.length === 2, sCirc.deferred);
ok("circular reason waiting_dependency", sCirc.deferredReasons["op-610"] === "waiting_dependency", sCirc.deferredReasons);

section("S10 no-people fallback");
const sNo = E.computeSchedule([t1], [], 0.8, anchor, WH);
ok("tetap terjadwal dgn anon lane", !!sNo.result["op-300"]);
ok("flag noDevPeople true", sNo.noDevPeople === true && sNo.noQaPeople === true);

section("S11 effectiveCapacityHours");
const wdOct = E.workdaysForPerson(ppl1[0], "2026-10-01", "2026-10-31").length;
const capH = E.effectiveCapacityHours(ppl1, "dev", "2026-10-01", "2026-10-31", 0.8, WH);
ok("cap jam = workdays×8×0.8", capH === Math.round(wdOct * WH * 0.8), { capH, expect: Math.round(wdOct * WH * 0.8) });
ok("cap 0 untuk role tak ada orang", E.effectiveCapacityHours(ppl1, "qa", "2026-10-03", "2026-10-03", 0.8, WH) === 0);
const ppl3dev = [1, 2, 3].map(i => ({ id: "d" + i, name: "D" + i, role: "dev", off: [] }));
const cap1day = E.effectiveCapacityHours(ppl3dev, "dev", "2026-10-01", "2026-10-01", 0.8, WH);
ok("CAP-01 3dev×8×0.8×1hari ~ 19", cap1day === 19, cap1day);

section("S12 buildDayMap");
const dm = E.buildDayMap({ "op-300": t1 }, ppl1, s1.result, "2026-09-01", "2026-12-31");
ok("dayMap punya entri", Object.keys(dm).length > 0);
ok("hari pertama = devStart", Object.keys(dm).sort()[0] === r1.devStart);
ok("ada chip Dev & QA", Object.values(dm).some(a => a.some(c => c.phase === "Dev")) && Object.values(dm).some(a => a.some(c => c.phase === "QA")));

section("SPEC EST/CAP");
const est01 = E.wpToTask(wp(700), { devEffortHours: 8, qaTestingHours: 4 });
ok("EST-01 total 12h", E.totalHoursOf(est01) === 12);
ok("EST-02 partial", E.wpToTask(wp(701), { devEffortHours: 8 }).estStatus === "partial");
const est03 = E.wpToTask(wp(702), { devEffortHours: 8, qaTestingHours: 0 });
ok("EST-03 total 8h & estimated", E.totalHoursOf(est03) === 8 && est03.estStatus === "estimated");

console.log(`\n=== ${pass} pass, ${fail} fail ===`);
process.exit(fail ? 1 : 0);
