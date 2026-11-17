# Summary — Test Scenario Planning: Auth New-Flow (P1-P8 + S1-S6)

> **Session:** 2026-10-30 | **Owner:** Analyst | **PM/QA:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Task type:** Test design (pre-implementation) — kerangka test scenario
> **Rules loaded:** `core/task-router.md`, `core/test-design.md`, `profiles/satuinbox.yml`, `formats/satuinbox-manual-tsv.md`, skill `test-generation`

## Scope
Kerangka test scenario untuk suite `PRD/Auth/new-auth-flow/` — 8 PRD phase (P1-P8) + 6 sub-PRD subscription (S1-S6). Semua PRD = **PRE-BRIEF (Draft v0.1)**.

## Status PRD (governance)
- Seluruh suite dibuat PRE-BRIEF = bypass eksplisit (user 2026-10-29/30). Belum lewat Change Intake Brief → Gate A → Freeze.
- **Konsekuensi untuk test:** test scenario ini = **kerangka pre-implementation** (test strategy + coverage map), BUKAN test case final yang bisa dieksekusi. Requirement bisa berubah setelah freeze → test harus di-reconcile pasca-freeze.

## Temuan kunci
- Existing `Test/auth/AUTH.tsv` (79 cases) = auth LAMA (register 5-field, login existing). TIDAK cover new-flow. New-flow = greenfield test scope.
- Governance test yang berlaku (non-bypassable): `traceability` (tiap requirement → test / alasan tak-teruji), `no_invented_test_results`, `no_production_pii`, ID format `TC-{FEATURE}-NNN`.
- TSV format adapter = `formats/satuinbox-manual-tsv.md` (pola `SIX-AUTH-NNN`).

## Deliverable session
- Planning doc: `PRD/Auth/new-auth-flow/test-plan/00-test-scenario-plan.md` (coverage map P1-P8 + S1-S6, risk-priority, traceability skeleton, blocker/un-testable list).

## Next step (menunggu keputusan user)
Setelah plan di-ACK: generate TSV skeleton per phase (`SIX-AUTH-NNN`) atau test-case detail per requirement.

---

## Transkrip

### Turn 1 — User
cek di folder ini @folder PRD/Auth/new-auth-flow — saya mau buat kerangka test scenario nya. cek dulu lalu planning dulu

### Turn 1 — Assistant
Baca task-router + test-design rule + governance profile + skill test-generation. Scan 8 PRD phase (P1-P8), subscription index (S1-S6), format TSV adapter, dan existing Test/auth. Simpulkan: existing AUTH.tsv cover auth lama, new-flow greenfield. Buat summary + planning doc kerangka test scenario dengan coverage map + traceability + blocker list.
