# CHANGELOG — new-auth-flow TRD set v0.4

- Date (Asia/Jakarta): 2026-11-06
- Task: t_1dfe09be (sync TRD with PRD PM answers, 2026-11-06)
- Basis: PM answers recorded in the PRD suite (00-MASTER v0.2, 00-index-dependency-map v0.2, P1 v0.2, P3 v0.2, subscribtion-new/PRD-subscription-redesign v0.3, subscribtion-new/00-index-subscription v0.3)
- Status: all TRD files remain **Draft — NOT frozen** (PRE-BRIEF governance, GOV-1); status was NOT changed
- Scope: docs only. `backend/`, `frontend/` and `prd/` were not modified.
- Security review `review-trd-new-auth-flow-v0.2.md`: still NOT approved. No security-review finding (F-01..F-20) was closed by this revision. The §11.1 blocker-table row labelled "F-6" (P1-N9 timeout numbers, a PM open item, not a security finding) is marked CLOSED because the numbers are now fixed in the TRD text.

## 1. Decisions recorded

| Decision | Status | Where updated |
|---|---|---|
| OQ-P3-5 / OQ-23: never-subscribed tenant invite before paying | DECIDED 2026-11-06 (PM): NO. Invite requires an ACTIVE subscription | consolidated §6.3.4, §6.5 ref, §10 P3-N7 row, §11.1 OQ-23 row, §11.2 list; foundation §11.1 OQ-23 and §11.2; P3 §3.5, §9 row 6, §11 OQ table; P5 §11 OQ-23 row |
| OQ-P1-1: idle / absolute session timeout | CLOSED 2026-11-06 (PM): idle 30 m, absolute 8 h | consolidated §6.1.1 P1-N9 table row, §10 P1-N9 row, §11.1 F-6, §11.2 list; foundation §11.1 F-6 and §11.2; P1 §1 table, §4.4 (blocker text removed), §8.2 BE-P1-g, §9 P1-N9 row, §11 OQ-P1-1; P5 §11 OQ-P1-1 cross-ref |
| OQ-NEW-BC: broadcast model | CLOSED 2026-11-06 (PM): flat Rp 100/msg | consolidated §11.1; foundation §11.1; P4 open-question table; S slice open-question table; README confirm-items line |
| OQ-NEW-MUVQ: Basic MUV quota | CLOSED 2026-11-06 (PM): Basic MUV quota 300 intended | consolidated §11.1; foundation §11.1; P4 open-question table; S slice open-question table; README confirm-items line |

## 2. Still OPEN (unchanged)

OQ-NEW-A13, OQ-NEW-A14 (money-path blockers), OQ-S6-5, OQ-NEW-A2/A4, OQ-P4-1, OQ-P8-1, OQ-P1-2, OQ-P3-2, OQ-7, OQ-22a, OQ-17, OQ-NEW-A14 wording, and every other OQ not listed in section 1.

## 3. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.3 → v0.4 | Header (version, date, source PRD versions), revision history row v0.4, §6.1.1 P1-N9 row, §6.3.4 member gating note, §10 P1-N9 and P3-N7 rows, §11.1 OQ-NEW-BC / OQ-NEW-MUVQ / OQ-23 / F-6 rows, §11.2 OQ-P1-1 line |
| `phases/trd-00-foundation.md` | v0.3 → v0.4 | Version, revision history, §11.1 OQ-NEW-BC / OQ-NEW-MUVQ / OQ-23 rows, §11.2 OQ-P1-1 line, F-6 row |
| `phases/trd-P1-login-session-lifecycle.md` | v0.3 → v0.4 | Version, §1 P1-N9 row, §4.4 heading (blocked label removed) and body, §5 OQ-P1-1 row CLOSED, OQ-P1-2 still open note, §8.2 BE-P1-g, §9 P1-N9 test row |
| `phases/trd-P3-register-member-owner-ceiling.md` | v0.2 → v0.3 | Version, §3.5 OQ-P3-5 bullet DECIDED NO, §9 row 6 (status changed), §10 expired-member row, §11 OQ-23 / OQ-P3-5 row DECIDED |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.3 → v0.4 | Version, OQ-NEW-BC and OQ-NEW-MUVQ open-question rows CLOSED |
| `phases/trd-P5-subscription-gating.md` | v0.3 → v0.4 | Version, OQ-23 row DECIDED NO, OQ-P1-1 cross-ref row CLOSED |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.2 → v0.3 | Version, OQ-NEW-BC and OQ-NEW-MUVQ rows CLOSED |
| `phases/README.md` | (index) | Confirm-items line: BC and MUV-Q CLOSED |
| `CHANGELOG-v0.4.md` | new | This file |

## 4. Not changed, and why

- `prd/new-auth-flow/test-plan/00-test-scenario-plan.md` lines 67, 99, 224 still say OQ-P1-1 and OQ-P3-5 are open. The task asked for this file to be updated, but the folder rules make `prd/` read-only to the Technical Analyst. Not edited; needs the analyst or orchestrator to apply it.
- The security review `review-trd-new-auth-flow-v0.2.md` was not modified and is not approved.
- The MUV-Q and BC rows in `phases/trd-P8` and `trd-P6` were not present, so nothing changed there.
- `audit-prd-vs-trd-delta.md` and `CHANGELOG-v0.2.md` / `CHANGELOG-v0.3.md` are historical records and were not edited.
- Lines OQ-NEW-A13 / A14 / S6-5 / A2/A4 were kept open as instructed.

## 5. Ambiguity noted

- The TRD README index still says "Draft v0.1 (1259 lines)" for the consolidated file. This was already stale before v0.4 and was left alone.
- The PRD test plan (see §4) is outside this card's TRD scope.
