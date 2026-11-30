# CHANGELOG — new-auth-flow TRD set v0.7

- Date (Asia/Jakarta): 2026-11-06
- Task: t_cd6afc31 (remove all downgrade paths, upgrade only; docs only)
- Basis: PM LOCKED 2026-11-06 "no downgrade package, upgrade only", and PM FINAL OQ-22a (+14 = `suspended`, +30 = `terminated`, both from invoice due date). PRD suite read after the parent PRD cards completed (`prd/new-auth-flow/` 00-MASTER v0.8, 00-index-dependency-map v0.7, PRD-subscription-redesign v0.8, 00-index-subscription v0.6, S3-lifecycle v0.5, P4 v0.4).
- Status: all TRD files remain **Draft — NOT frozen** (GOV-1). Scope: docs only. `backend/`, `frontend/` and `prd/` were not modified.

## 1. Decisions recorded

| Decision | Status | Where updated |
|---|---|---|
| No downgrade package, upgrade only (customer self-serve and SuperAdmin downgrade removed) | LOCKED 2026-11-06 (PM) | Consolidated: header revision row v0.7; §3.2 use-case diagram (UC14 "Manual expire"); §6.5.3 state diagram and status mapping (`downgrade_scheduled` row struck); §6.4.7/protected-behaviour paragraph after §6.4.6 (R4-3 removed); §10 FR-308 row (struck); §11.1 OQ-22 and OQ-NEW-A14 rows; §12.1 CF-3 and CF-4; §12.2 CF-14 wording. Foundation: §3.2 UC14 diagram, §11.1 OQ rows, §12.1 CF-3/CF-4, §12.2 CF-14. P4: Phase and Non-goals wording, §3.11 downgrade bullet, §4 R4-3 struck (DIHAPUS), §9 OQ-P4-3 and OQ-NEW-A14. P5: §1 S3 FR range, §2.5 diagram and mapping row, §2.5.3 removed, §2.5.4 governing rule, §3 OQ rows (OQ-8, OQ-22, OQ-NEW-3, A-6/A-7/A-10), §5.4 status list. S slice: §6.1 stamp, §7 OQ-S3-link and OQ-NEW-A14 downgrade part |
| Guard `LOWER_PACKAGE_NOT_ALLOWED` kept | Unchanged | Any package reduction is rejected (S1 FR-110, AC-7). Referenced in P4 R4-5 and P5 §2.5.3 |
| `downgrade_scheduled` status | Removed | S3 enum (FR-301), state diagram, P5 mapping table, P5 §5.4. OQ-NEW-3 closed as moot |
| R4-3 downgrade processor (`downgrade-transition.processor.ts`, `subscription.service.ts:687-689`) | Removed (target) | Struck as DIHAPUS in P4 §4 and removed from the consolidated protected list. Code is NOT changed in this card |
| FR-308 / A-10 (downgrade timing) | Removed | Consolidated §10, P5 §2.5.3 (removed), P5 §1 FR range, P5 §3 A-10 OQ row, S slice §6.1 |
| OQ-22a (+14 offset) | CLOSED 2026-11-06 (PM FINAL) | `suspended` at +14 from invoice due date (status change). `terminated` at +30 from due date (not from suspend). Grace +7 = features still active before suspend. Updated: consolidated §6.5.4, state diagram, §10 FR-302 row, §11.1 OQ-22 and OQ-22a rows, §12.1 CF-4; foundation §11.1 and §12.1 CF-4; P2 OQ table (row closed); P5 §2.5.4 diagram and governing rule, §3 OQ-8/OQ-22 rows; S slice §6.1 and OQ-S3-link |
| OQ-NEW-A14 / A-14 (span-time) | Downgrade part CLOSED. Mid-term cancel and upgrade span-time remain OPEN in this card (the A-14 rules are recorded by card t_912fd24b, not here) | Row wording in consolidated §11.1, foundation §11.1, P4 §9, S slice §7 now say "downgrade part CLOSED" |


## 2. Still OPEN (unchanged by this revision)

- OQ-22a CLOSED. Not reopened.
- Security findings F-01..F-20 (`review-trd-new-auth-flow-v0.2.md`): none closed by this revision.
- OQ-NEW-A14 mid-term cancel and upgrade span-time: owned by the A-14 card. Not decided here.
- Grace +7 and H-3/H-0 remain ASSUMED (A-8). No PM confirmation found for them.
- A-13 channel-granularity follow-up, OQ-P8-1, OQ-P4-1, OQ-S6-5, OQ-NEW-A2/A4, OQ-17: unchanged.

## 3. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.6 → v0.7 | Header PRD versions; revision row v0.7 (downgrade removal, OQ-22a closed); UC14 "Manual expire"; `downgrade_scheduled` removed from the state diagram and mapping (row struck); §6.5.4 dunning +14 = suspended, +30 = terminated; R4-3 removed from the protected paragraph in §6.4.5; FR-302 and FR-308 rows; OQ-22/OQ-22a, OQ-NEW-A14 downgrade part, CF-3, CF-4, CF-12, CF-14; status-enum count 7 in §2.2 and §12.1 CF-3; F-10 wording |
| `phases/trd-00-foundation.md` | v0.6 → v0.7 | Version and revision history; UC14; OQ-22a, OQ-22, OQ-NEW-A14 row; CF-3, CF-4, CF-14; §3 status-enum count |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.6 → v0.7 | Version and revision row; Phase/Non-goals scope; §3.11 downgrade bullet; §4 R4-3 struck (DIHAPUS); OQ-P4-3; OQ-NEW-A14 wording |
| `phases/trd-P5-subscription-gating.md` | v0.4 → v0.5 | Version and revision row; §2.5 diagram (downgrade_scheduled and downgrade lines removed; +14 suspend, +30 terminate); §2.5 mapping row removed; §2.5.3 removed; §2.5.4 governing rule with OQ-22a CLOSED; S3 FR range 304..307; CF-12 wording; OQ-8/OQ-22/OQ-NEW-3/A-10 OQ rows; §5.4 status list |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.5 → v0.6 | Version and revision row; §6.1 OQ-22a closed (+14/+30 from due date); OQ-NEW-A14 downgrade part; OQ-S3-link |
| `phases/trd-P2-register-email-first.md` | v0.2 (unchanged) | OQ-22a row closed (+14 suspended, +30 terminated). Version not bumped to avoid a second P2 revision row in this pass; flagged in §4 below |
| `phases/README.md` | (index) | Change log v0.7 line |
| `CHANGELOG-v0.7.md` | new | This file |

## 4. Not changed, and why

- `phases/trd-P2-register-email-first.md` version not bumped. It only carries the OQ-22a row. Flagged for the next revision.
- `phases/trd-P7-account-recovery-email-change.md`, `trd-P1`, `trd-P3`, `trd-P6`, `trd-P8`: no downgrade or OQ-22a references. Not edited.
- `audit-prd-vs-trd-delta.md`, `review-trd-new-auth-flow-v0.2.md`, `CHANGELOG-v0.2.md` to `v0.6.md`: historical records, not edited. They still say "upgrade/downgrade" and "A-14 OPEN" in their own context.
- Code-level evidence kept as current state, not as target: `subscription.constant.ts:147` ("Enum rejects downgrade" / "Tier downgrade error constant", S slice §2.1 and §8), `subscription.service.ts:687-729` (R4-3 delayed downgrade, marked as removal target), `downgrade-transition.processor.ts`. Code is NOT changed in this card; removal is a later code task.
- The guard `LOWER_PACKAGE_NOT_ALLOWED` (reduction rejected) is kept everywhere it appears.

## 5. Ambiguity noted

- OQ-22a: the PRD says grace +7 is the period before suspend, and suspend is at +14 from due date. The TRD mirrors this. No other offset is introduced.
- Whether the removed `downgrade_scheduled` status should be deleted from the runtime enum (`SCHEDULED`) is a code decision. The TRD records only that it is removed from the S3 canonical enum.
