# CHANGELOG — new-auth-flow TRD set v0.6

- Date (Asia/Jakarta): 2026-11-06
- Task: t_912fd24b (sync TRD with OQ-NEW-A14 and OQ-P7-3 decisions, docs only)
- Basis: PM decisions 2026-11-06 recorded in `prd/new-auth-flow/` (00-MASTER v0.8, 00-index-dependency-map v0.7, P7 v0.4, PRD-subscription-redesign v0.7, S1 v0.7, S3 v0.5). Status: all TRD files remain **Draft — NOT frozen** (GOV-1). Scope: docs only. `backend/`, `frontend/` and `prd/` were not modified.

## 1. Decisions recorded

| Decision | Status | Where updated |
|---|---|---|
| OQ-NEW-A14 / A-14: span-time behaviour mid-term | CLOSED 2026-11-06 (PM, LOCKED). Cancel mid-term: no refund, no credit, access to end of paid period, no renewal. Upgrade mid-term: prorate only remaining days of current period via existing `calculateProrata`; charge = price difference for remaining days. No downgrade (PRD LOCKED) | Consolidated header row v0.6, §6.7.1c (replaces "do not implement mid-term" text), §6.9.4 (partial-span cancellation), §10 FR-115 row, §11.1 OQ-NEW-A14 row, §12.2 F-10; foundation §11.1 OQ-NEW-A14 row and §12.2 F-10; P4 §1 P4-N11 row, §3.11 (replaces "OPEN" note), §8 mid-term test row, §9 OQ-NEW-A14 row, §10 item 8; S slice §2.1.6 FR-115 row, §7 OQ-NEW-A14 row, §8 mid-term line; `phases/README.md` blocker line and change log |
| OQ-P7-3: who may change email | CLOSED 2026-11-06 (PM, LOCKED). Owner can change the owner's own email. Owner can also change a member's email. The earlier "per user" wording is replaced | Consolidated §6.10.2 scope note, §11.1 OQ-P7-3 row; P7 slice v0.3 revision line, §3.2 scope rule, §4 OQ table, §5.3 shared decision |
| OQ-P7-4: owner changes member email, two-way confirm still applies? | OPEN (PM). Not decided | Consolidated §11.1; P7 §4 |
| OQ-P7-5: member self-service email change | BELUM DIPUTUSKAN (undecided), OPEN (PM). Not decided. Not designed here | Consolidated §11.1; P7 §4 |

## 2. Still OPEN (unchanged by this revision)

- OQ-P8-1 (Lincah contract, = F-1)
- OQ-P4-1 (APIBayar inquiry endpoint, vendor item)
- A-13 channel-granularity follow-up (`channelId` vs `channelType`)
- OQ-S6-5, OQ-NEW-A2/A4, OQ-17 (unchanged from v0.5; PRD drift tracked in CHANGELOG-v0.5 §5)
- OQ-P7-4, OQ-P7-5 (new open items from the P7 decision)
- **New detail, OPEN:** "current period" for upgrade on 6- and 12-month spans. `calculateProrata` (`backend/apps/payment-service/src/app/services/payment.service.ts:1237-1249`) takes `totalDays` from the calendar month of the transaction date (`:1240-1244`), not from the span or subscription period. The PRD wording "sisa hari periode berjalan" does not say which period `totalDays` counts. PM to confirm before the upgrade code is written. Upgrade assertions in P4 §8 wait on this.

Not reopened: OQ-NEW-A13 (CLOSED v0.5).

## 3. Security findings

No security finding (F-01..F-20 in `review-trd-new-auth-flow-v0.2.md`) is closed by this revision.

## 4. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.5 → v0.6 | Version; revision row v0.6; §6.7.1c mid-term rules replace "OPEN" text; §6.9.4 partial-span cancel rule; §10 FR-115 row; §11.1 OQ-NEW-A14 CLOSED, OQ-P7-3 CLOSED, OQ-P7-4 and OQ-P7-5 added; §6.10.2 scope note; §12.2 F-10 A-14 part |
| `phases/trd-00-foundation.md` | v0.5 → v0.6 | Version; revision history; §11.1 OQ-NEW-A14 CLOSED; §12.2 F-10 A-14 part; revision-history line notes OQ-P7-3 CLOSED (no OQ-P7-3 table row in this file) |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.5 → v0.6 | Version; date 2026-11-06; revision row v0.6; §1 P4-N11 row; §3.11 mid-term rules; §8 mid-term test row; §9 OQ-NEW-A14 row; §10 item 8 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.4 → v0.5 | Version; revision row v0.5; §2.1.6 FR-115 row; §7 OQ-NEW-A14 CLOSED; §8 mid-term line |
| `phases/trd-P7-account-recovery-email-change.md` | v0.2 → v0.3 | Version; date 2026-11-06; revision line v0.3; §3.2 scope rule; §4 OQ-P7-3 CLOSED, OQ-P7-4 and OQ-P7-5 rows; §5.3 shared decision |
| `phases/README.md` | (index) | Change log v0.6 line; blocker lines (A-14 CLOSED, upgrade "current period" detail open) |
| `CHANGELOG-v0.6.md` | new | This file |

## 5. Not changed, and why

- `phases/trd-P1`, `trd-P2`, `trd-P3`, `trd-P5`, `trd-P6`, `trd-P8`: no A-14 or OQ-P7-3 references. Version unchanged.
- `audit-prd-vs-trd-delta.md`, `review-trd-new-auth-flow-v0.2.md`, `CHANGELOG-v0.2.md` to `v0.5.md`: historical records, not edited.
- `prd/`: read-only to this role. The PRD suite already reflects both decisions.
- **Credit-ledger note:** the TRD does not state a "no credit ledger row for cancel" open question. Nothing was removed. The §6.7.1c text says no credit-ledger row is created for cancel, which follows from "no credit". No credit ledger was added.

## 6. Ambiguity noted

- Upgrade "current period" detail (section 2). This is the only point where the locked wording does not fully define the calculation.
- OQ-P7-4 and OQ-P7-5 are open. They are not inferred from OQ-P7-3.
