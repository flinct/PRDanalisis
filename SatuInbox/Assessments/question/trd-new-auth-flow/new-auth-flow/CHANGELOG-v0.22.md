# TRD new-auth-flow CHANGELOG — v0.22

**Date (Asia/Jakarta)**: 2026-11-10
**Task id**: t_9a314bba
**Author**: tech-analist-coder
**PRD source**: PRD-subscription-redesign v0.12 (2026-11-10, §21.6 / §21.7), 00-index-subscription v0.8

## 1. Basis

PM answers dated 2026-11-10, recorded as PM ANSWER blocks in `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` and summarised as the SYNC rows C1–C6 in `prd/new-auth-flow/PM-DECISIONS-2026-11-10.md`. The PRD side was already synced (PRD-subscription-redesign v0.12). This revision brings the TRD suite in line. It is documentation only: no code, no implementation card, no PRD edit.

Numbering note: the two PM files use different letters. In `pm-decision-packet-2026-11-09.md`, A1 = OQ-R2, B1 / B2.a / B2.b / B3 = gates G-1 / G-2 owner / G-2 cutover / G-3, and C1 = OQ-17. In `PM-DECISIONS-2026-11-10.md`, A1 = freeze gate and B1–B5 = reminder source / email-change counting / remap timing / OQ-S5-1 owner / lead-days ruling. Consolidated §11.4 uses the PM-DECISIONS lettering.

## 2. Decisions recorded

| Item | PM answer 2026-11-10 | TRD effect |
|---|---|---|
| OQ-R2 (`expired` behaviour) | (a) D-P5-1 alone governs `expired`. `expired` is not moved to `suspended` | OQ-R2 CLOSED. RI-1 `expired` clause struck (`~~and expired~~` plus a dated amendment). `expired` and `suspended` remain distinct states. Merging them is ruled out because RI-4 (no forced logout at rollout) and D-P5-1 (members force-logged-out) would conflict |
| G-1 `timingSafeEqual` | (a) Release blocker | Status OPEN, release gate, owner Backend (api-gateway). As-built remains the plain `!==` at `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:28` with no length check. Target: `crypto.timingSafeEqual` over equal-length Buffers, length checked first (401, not 500) |
| G-2 ownership | Shared (Ops + Backend) | Ops holds per-env secrets, the written procedure and vendor coordination. Backend supplies two-secret guard support |
| G-2 cutover | (a) Two-secret window | Guard accepts old and new secret during rotation. Coordinated single-secret cutover is rejected for the money-path endpoint. Status OPEN, release gate. Backend guard card is created only after GOV-1 opens |
| G-3 IP allowlist | Pending APIBayar vendor reply; NOT a release blocker either way | Status stays NOT APPLICABLE (conditional; re-verify). Owner PM, who sends the vendor question |
| OQ-17 remap table | Blocked; do not invent the table | Policy LOCKED (remap + grandfather). Mapping table BLOCKED on OQ-S5-1, an engineer code-tracing task with production read access, not a PM decision. No package mapping drafted. FR-506 dry-run stays mandatory |

F-4 is NOT closed. The static-secret check remains accepted as interim (residual R-6). HMAC stays blocked until APIBayar publishes a signing scheme.

## 3. Files changed

- `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`
  - Version v0.21 → v0.22, date 2026-11-10. Header Source PRD now cites PRD-subscription-redesign v0.12 and 00-index-subscription v0.8 (was v0.10 / v0.6). Status line notes "Freeze gate (A1) OPEN — PM decision pending"; still Draft — NOT frozen.
  - New revision row v0.22.
  - §11.1 OQ-17 row: "Policy LOCKED. Table BLOCKED (OQ-S5-1)".
  - §11.3 heading, intro source (PRD v0.12 §21), RI-1 (`expired` clause struck), open-items intro, OQ-R2 row (CLOSED), OQ-R3 row (v0.22 note; still OPEN).
  - §11.3 release gates G-1..G-3: 2026-11-10 rulings added, source cited.
  - New §11.4 "Open items — PM decision pending": A1, B1, B2, B3, B4, B5, OQ-R3.
  - Historical provenance citations (revision rows ≤ v0.21, §8.2 RBAC row source "PRD-subscription-redesign v0.10") are intentionally left at their original versions.
- `trd/new-auth-flow/phases/trd-S-subscription-catalog-billing-migration.md` v0.16 → v0.17
  - §3.3 F-4 ASSUMED paragraph: "follow the rotation rule above" → "rotate it through a two-secret window (G-2, PM 2026-11-10)".
  - §3.3 release-gate block and G-1..G-3 bullets updated with 2026-11-10 rulings and owners.
  - §4.1 mapping-table bullet: BLOCKED on OQ-S5-1, not drafted.
  - §8.1 item 2: gate statuses and owners updated.
  - §11 OQ-17 row: mapping table BLOCKED on OQ-S5-1.
  - New revision row v0.17.
- `trd/new-auth-flow/phases/trd-P4-subscribe-payment-pending.md` v0.15 → v0.16
  - §5 release-gate block and G-1..G-3 bullets updated.
  - §7 "Webhook signing" decision row: two-secret window; G-3 not a release blocker.
  - New revision row v0.16.
- `trd/new-auth-flow/phases/trd-00-foundation.md`: OQ-17 row gains "Mapping table BLOCKED on OQ-S5-1" (status-only sync, version not bumped).
- `trd/new-auth-flow/phases/README.md`: consolidated status row (was the stale "Draft v0.1 (1259 lines)") → Draft v0.22; S → v0.17; P4 → v0.16. Change-log entries v0.22 added, plus the missing v0.21 entry backfilled.
- `trd/new-auth-flow/review-reconciliation-F01-F20-v0.10.md`: the combined "OQ-R2, OQ-R3, OQ-R4 — OPEN" row split into an OQ-R2 CLOSED row (dated status note) and an OQ-R3/OQ-R4 status row. The review's own conclusions are unchanged.

No file under `backend/`, `frontend/` or `prd/` is touched.

## 4. Rules preserved / still open

- GOV-1 intact. TRD stays **Draft, NOT frozen**. PRD suite is PRE-BRIEF. Nothing here authorises an implementation card.
- Still OPEN, PM decision pending (consolidated §11.4): A1 (freeze gate), B1 (reminder source H-3/H-0 vs H-10), B2 (email-change counting point), B3 (remap table timing), B4 (OQ-S5-1 owner), B5 (lead-days ruling exists?), OQ-R3 (release dates and comms, decided at schedule time).
- OQ-R4 stays DEFERRED (v0.21). OQ-R1 stays CLOSED. RI-2..RI-6 unchanged.
- No security finding (F-01..F-20) closed. F-4 stays OPEN.
- §6, §7, §10, §12 of the consolidated TRD untouched.
