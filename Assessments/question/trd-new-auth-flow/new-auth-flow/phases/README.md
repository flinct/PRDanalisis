# trd/new-auth-flow/ — Phase TRD index

Index of the technical requirement documents for the New Auth Flow (P1–P8 auth suite + S1–S6 subscription redesign). Source PRD index: [`prd/new-auth-flow/00-index-dependency-map.md`](../../../prd/new-auth-flow/00-index-dependency-map.md). Subscription sub-PRD index: [`prd/new-auth-flow/subscribtion-new/00-index-subscription.md`](../../../prd/new-auth-flow/subscribtion-new/00-index-subscription.md).

**Status of the whole set: Draft, NOT frozen.** All PRDs are PRE-BRIEF (GOV-1). No implementation card may start until Brief → Gate A → Freeze is done.

## Consolidated source

| File | Status | Notes |
|---|---|---|
| [`trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) | Draft v0.22 (NOT frozen, GOV-1) | Consolidated source. Still the full reference. Cites PRD-subscription-redesign v0.12. |

## Phase files

| Phase | File | Status | Scope |
|---|---|---|---|
| 00 Foundation | [`trd-00-foundation.md`](trd-00-foundation.md) | Draft v0.19 | Index, as-is baseline (§2), target architecture (§3), phasing (§4), cross-cutting X-D1..X-D11 + X-D-MUV, X-D-SPAN (§5), indexes (§7.1), security/RBAC/perf/observability (§8), testing (§9), open questions (§11), conflicts and infeasibility (§12), evidence (App. A), handoff (App. B) |
| 01 Login / session | [`trd-P1-login-session-lifecycle.md`](trd-P1-login-session-lifecycle.md) | Draft v0.7 | §6.1, §7.3 |
| 02 Register email-first | [`trd-P2-register-email-first.md`](trd-P2-register-email-first.md) | Draft v0.4 | §6.2, §7.2 |
| 03 Member / owner ceiling | [`trd-P3-register-member-owner-ceiling.md`](trd-P3-register-member-owner-ceiling.md) | Draft v0.5 | §6.3 |
| 04 Subscribe / payment | [`trd-P4-subscribe-payment-pending.md`](trd-P4-subscribe-payment-pending.md) | Draft v0.16 | P4-N1..N12, §6.4 (+§6.4.7), D-P4-1/2, §6.9 (S4 money path reference) |
| 05 Subscription gating (+S3) | [`trd-P5-subscription-gating.md`](trd-P5-subscription-gating.md) | Draft v0.10 | §6.5, §6.5.3 (S3) |
| 06 Custom mode / KYB | [`trd-P6-custom-mode-kyb.md`](trd-P6-custom-mode-kyb.md) | Draft v0.4 | §6.6, §6.7 (S2 reference) |
| 07 Recovery / email change | [`trd-P7-account-recovery-email-change.md`](trd-P7-account-recovery-email-change.md) | Draft v0.6 | §6.10 |
| 08 Register via Lincah | [`trd-P8-register-via-lincah.md`](trd-P8-register-via-lincah.md) | **BACKLOG** (PM 2026-11-09, F-1), Draft v0.4 | §6.8, placeholder only; not in the active set, not in the GOV-1 freeze set |
| S Catalog + billing + migration | [`trd-S-subscription-catalog-billing-migration.md`](trd-S-subscription-catalog-billing-migration.md) | Draft v0.17 | S1 (FR-101..118, FR-120), S2, S4 (FR-401..405), S5 (FR-501..506), S6 (FR-601..610) |

Naming: the files above keep their P-prefix and S-prefix names (matching the PRD file names). The earlier planned `trd-04-…` / `trd-09-…` names are not used.

## Coverage check (v0.2, 2026-11-05)

Every PRD file under `prd/new-auth-flow/` and the TRD that covers it:

| PRD file | Version (on disk) | TRD coverage |
|---|---|---|
| `00-MASTER-auth-subscription.md` | v0.1 (2026-11-05) | Umbrella: cited in every phase TRD header (v0.2) |
| `00-auth-flow-master-diagram.md` | Draft, 2026-11-05 (no version field) | Cited in consolidated header and foundation §3 (v0.2) |
| `00-index-dependency-map.md` | v0.1 (2026-10-29) | Cited in consolidated and foundation headers |
| `design-spec/auth-subscription-design-spec.md` | v1.0 (2026-10-29) | Cited in P4 §10.2, consolidated §6.11 (v0.2) |
| `P1` … `P8` | P1–P3, P5–P8 v0.1; P4 v0.2 | P1 §, P2 §, P3 §, P4 §, P5 §, P6 §, P7 §, P8 § |
| `subscribtion-new/00-index-subscription.md` | v0.2 (2026-11-04) | Cited in foundation §1 and S slice headers |
| `subscribtion-new/PRD-subscription-redesign.md` | v0.2 (2026-11-04) | Cited in consolidated and S headers |
| `subscribtion-new/design-spec-subscription-inapp.md` | v1.3 (2026-11-04) | Cited in consolidated §6.11 and P5 §2.5 (v0.2) |
| `subscribtion-new/S1-package-catalog.md` | v0.3 (2026-11-04) | S slice §2.1, §2.1.6 (FR-101..118, FR-120) |
| `subscribtion-new/S2-custom-package.md` | v0.1 (2026-10-29) | S slice §2.2 |
| `subscribtion-new/S3-lifecycle.md` | v0.1 (2026-10-29) | Consolidated §6.5.3; P5 §2.5 |
| `subscribtion-new/S4-money-path.md` | v0.2 (2026-11-04) | S slice §3, §3.6 (FR-401..405); P4 §3.1 (FR-402) |
| `subscribtion-new/S5-migration.md` | v0.1 (2026-10-29) | S slice §4 |
| `subscribtion-new/S6-billing-contract.md` | v0.2 (2026-11-04) | S slice §5, §5.1–5.2 (FR-601..610) |
| `test-plan/00-test-scenario-plan.md` | v0.1 (2026-10-30) | Cited in consolidated header; §9 testing (v0.2) |

FR coverage: a grep in this pass confirmed each FR-401..405, FR-101/111/112/118/120, FR-601/606/608/609/610 string appears in the consolidated TRD. A row-by-row check that each ID sits exactly once in §10 has NOT been run (open, see CHANGELOG-v0.2.md §3).

Blockers still OPEN (do not answer in this card): F-1 Lincah OAuth (now BACKLOG, PM 2026-11-09), F-2 APIBayar inquiry (ASSUMED absent, PM 2026-11-09), F-4 APIBayar HMAC (ASSUMED, static secret accepted for now; residual R-6, PM to confirm), F-5 is DECIDED 2026-11-05 (D2: P2-N9 ships only after P5-N7). Still OPEN: F-4 (PM confirmation of R-6). New money-path blockers: none for A-14 (CLOSED v0.6); A-13 RESOLVED Rule A (v0.5). Confirm items: BC and MUV-Q CLOSED 2026-11-06 (PM).

Blocking items: F-1, F-3, F-4, F-10 (A-14 CLOSED v0.6, residual CLOSED v0.11; A-13 RESOLVED Rule A v0.5, follow-up CLOSED v0.11 per platform; `calculateProrata` span-input GAP). F-5 decided (D2). See Foundation §12.2.

## Migration phase (ordered)

1. P0 money fix (S4 / P4-N1 topup idempotency). Parallel-safe, ships first.
2. P0 UI fix (P6-N9 REJECTED / APPROVED screen).
3. P1 bug-fix: `expiresAt` unit (C-2 / X-D1); P7-N3 resend throttle.
4. P1 bug-fix: email normalization forward fix (X7). Migration §7.2 runs in strict order.
5. Batch 1 token flow: P3 → P2 → P7. P2-N9 (non-custom skip) ships only after P5-N7 (D2, F-5 decided).
6. Batch 2 login hardening: P1 reuse / hashing / session management.
7. Batch 3 billing: P4 after AUTH-12 fix and naming lock. P4-N10..12 ship with it (v0.2).
8. Batch 4 gating: P5 + S3. Riskiest. Must land before any non-custom skip-approval release.
9. Batch 5 custom: P6 + S2.
10. Batch S2: S1 catalog (FR-101..118). MUV counter engine unblocked (A-13 Rule A, v0.5).
11. Migration: S5 after S1 and S2.
12. Contract fixes: S6 (FR-601..610), FR-405 after S1 counter. Last.
13. Lincah P8: BACKLOG (PM 2026-11-09). Re-activate only when the Lincah OAuth contract is received.

## Change log

- v0.22 (2026-11-10): PM answers 2026-11-10 recorded (source `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` PM ANSWER blocks; docs only, no code, no PRD edit). OQ-R2 CLOSED (a): D-P5-1 alone governs `expired`, RI-1 `expired` clause struck, `expired` NOT moved to `suspended`. G-1 release blocker confirmed (OPEN, release gate, owner Backend). G-2 Shared (Ops + Backend), two-secret window (OPEN, release gate, backend guard card after GOV-1). G-3 pending APIBayar reply, NOT a release blocker, stays NOT APPLICABLE (conditional; re-verify). OQ-17 policy LOCKED, table BLOCKED on OQ-S5-1. OQ-R4 DEFERRED (unchanged). Consolidated now cites PRD-subscription-redesign v0.12. Still OPEN — PM decision pending: OQ-R3, A1 (freeze gate), B1–B5 (consolidated §11.4). Consolidated v0.22, S v0.17, P4 v0.16. Status unchanged: Draft, NOT frozen (GOV-1). Full list: `trd/new-auth-flow/CHANGELOG-v0.22.md`.
- v0.21 (2026-11-10): OQ-R4 OPEN → DEFERRED (pre-release engineering task). Consolidated §11.3 only. Full list: `trd/new-auth-flow/CHANGELOG-v0.21.md`.
- v0.20 (2026-11-09): F-4 release gates G-1..G-3 recorded (docs only, no code; F-4 NOT closed). Gates in consolidated §11.3, S slice §3.3 and §8.1 item 2, P4 §5 and §7. G-3 NOT APPLICABLE as of 2026-11-09. Full list: `trd/new-auth-flow/CHANGELOG-v0.20.md`.
- v0.19 (2026-11-09): vendor blockers per PM ruling (docs only, no code, no PRD change). F-1 P8 BACKLOG (P8 v0.4, out of active set and GOV-1 freeze set). F-2 P4-N2 ASSUMED: no APIBayar status-inquiry endpoint, TTL fallback is the design, OQ-P4-1 RESOLVED-BY-CODE (P4 v0.14). F-4 webhook static secret ASSUMED accepted for now, residual R-6 (S v0.15; residual register in `review-reconciliation-F01-F20-v0.10.md` §3). Foundation v0.19, consolidated v0.19. See `trd/new-auth-flow/CHANGELOG-v0.19.md`.
- v0.18 (2026-11-09): OQ-P1-2 CLOSED (plain logout = this device only; explicit logout-all `LogoutAllSessions`) and OQ-P7-2 CLOSED (1 email change per account per 24 h, `auth.emailChange.minIntervalHours`). Docs only, no code, no PRD change. P1 v0.7, P7 v0.6, foundation v0.18. See `trd/new-auth-flow/CHANGELOG-v0.18.md`.

- v0.17 (2026-11-09): two DERIVED markers flipped to PM rulings (docs only, no code, no PRD change). Over-quota manual invoice injection restricted to SUPER_ADMIN; injection writes an append-only audit row ([REV F-11] precedent). Consolidated v0.17, foundation v0.17, S v0.14. P4 and P5 unchanged (neither states the injection rule). Full list: `trd/new-auth-flow/CHANGELOG-v0.17.md`
- v0.16 (2026-11-09): OQ-S5-2 / OQ-A4 CLOSED (human ruling, docs only, no PRD change). Over-quota at migration: 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then the existing `suspended` block (D-P5-1); excess charged manually as a hand-injected normal invoice; included on resubscribe with a notice; vouchers never reduce it. Fresh start governs the subscription, not the debt (consolidated §6.5.4, P5 §2.5.1, P4 §3). SUPER_ADMIN-only injection and its audit row are PM rulings 2026-11-09 (v0.17). Consolidated v0.16, foundation v0.16, S v0.13, P5 v0.10, P4 v0.13. Full list: `trd/new-auth-flow/CHANGELOG-v0.16.md`
- v0.15 (2026-11-09): four human rulings CLOSED (docs only, no code, no PRD change). OQ-S4-1: billing-credit idempotency key `billing-credit:{billingCycleId}` (S slice §3.5; consolidated §6.9 bullet). OQ-S2-1: SUPER_ADMIN only, Sales removed (consolidated §3.2, §6.7.4, §8.2; S §2.2; P3 §6; P6 §3.4). OQ-S2-3: Custom base must be a real tier (S §2.2.1-2.2.2; consolidated §6.7.2). OQ-P1-9: P1-N3 is P0, GOV-1 still applies (P1 §4.1, §7, §10; consolidated §4, §10, §11.1). Index rows and version counters bumped. See `trd/new-auth-flow/CHANGELOG-v0.15.md`.
- v0.14 (2026-11-09): TRD-set consistency sweep (docs only). Foundation index MUV marker TTL set to 90 days ([REV F-06], was TBD); foundation §8.3 subscription key TTL 60 s ([REV F-13], was proposed 5m). Full list: `trd/new-auth-flow/CHANGELOG-v0.14.md`
- v0.13 (2026-11-09): final PM batch of open questions CLOSED (docs only, human rulings 2026-11-09). Refresh lifetime corrected to **24h** (OQ-1/OQ-2, source `.env.example:38`) across the consolidated TRD, foundation and P1 — C-5/CF-9 resolved, [REV F-20] key-retirement/legacy-revoke window and the `expiresAt` target now 24h, not 7d. OQ-12/OQ-16: mass re-login accepted AND P1 ships in its own release, separate from gating (new consolidated §11.3 RI-6, interacts with RI-4). OQ-6/CF-5: subscription route stays `/settings/subscriptions/*` (code wins; PRD `/subscription` is a PRD defect, flagged for PM). OQ-21: pending-payment TTL 24h + sweep cron every 15 min, config under `payment.*`. CLOSED as written: OQ-7, OQ-9, OQ-11, OQ-13, OQ-15, OQ-18 (30s), OQ-19 (≤15m FE claim), OQ-20, OQ-A1. Still OPEN: F-1/F-2/F-4 (vendor), OQ-R2/R3/R4, OQ-17 S5 residual. Files bumped: consolidated v0.13, foundation v0.12, P1 v0.5, P2 v0.4, P3 v0.4, P4 v0.11, P5 v0.9, P7 v0.5, P8 v0.3, S v0.11. Full list: `trd/new-auth-flow/CHANGELOG-v0.13.md`
- v0.12 (2026-11-09): stale per-channel MUV wording purged (docs only, no ruling changed). Consolidated TRD §6.7.1a MUV row, §6.9.1 F-17 invariant, §11.1 OQ-NEW-A13 row, foundation §11.1 and S slice §7 OQ-NEW-A13 rows now state per-platform dedup (`platformId`) as the v0.11 follow-up ruling. Consolidated TRD v0.12, foundation v0.11, S slice v0.10; P4, P7 unchanged. Full list: `trd/new-auth-flow/CHANGELOG-v0.12.md`
- v0.11 (2026-11-09): five human rulings CLOSED (docs only). A-13 follow-up: MUV dedup per PLATFORM, key `platformId` (resolved from `channel.platform`), was `channelId` proposal — one person on two WhatsApp accounts counts ONCE (LOWERS billed MUV). OQ-NEW-A14 residual: `totalDays` = full paid span (not transaction month), `calculateProrata` span-input GAP. OQ-S6-5: voucher never reduces arrears. OQ-P7-4: owner→member email change uses two-way confirmation. OQ-P7-5: members cannot change their own email (owner-only). Consolidated TRD v0.11, foundation v0.10, P4 v0.10, P7 v0.4, S slice v0.9. Full list: `trd/new-auth-flow/CHANGELOG-v0.11.md`
- v0.10 (2026-11-09): OQ-R1 CLOSED (human ruling): RI-4 governs. No forced logout at rollout; owner-only rule for `suspended` (member block) applies at the next status change. RI-1 member clause overridden; RI-1 owner-only and fresh-start rules stand. Consolidated TRD §11.3 and P5 §2.5.1 updated. OQ-R2..R4 stay OPEN. Full list: `trd/new-auth-flow/CHANGELOG-v0.10.md`
- v0.9 (2026-11-06): LOCKED PM: `terminated` removed; `suspended` is the final state; grace +14, suspend +14 from due date; reactivation from suspended = NEW subscription (fresh start; [v0.16 note: fresh start does not forgive unpaid invoices, consolidated §6.5.4]). Release impact in consolidated TRD §11.3. Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md`
- v0.8 (2026-11-06): batch-2 PM answers synced (docs only). CLOSED: OQ-P4-3, OQ-P4-4, OQ-P5-2, OQ-P5-3, OQ-P6-2, OQ-P6-4, OQ-NEW-A2/A4, OQ-17, OQ-S6-5 (order decided; voucher-on-arrears detail still open). P4-N2 = B on vendor confirmation, fallback P4-N3 decided. OQ-P4-1 vendor item and OQ-P8-1 stay OPEN. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md`
- v0.7 (2026-11-06): LOCKED PM no downgrade package (upgrade only). OQ-22a CLOSED (PM FINAL): `suspended` at +14 and `terminated` at +30 from due date. OQ-NEW-A14 downgrade part CLOSED; mid-term cancel and upgrade span-time remain as recorded in v0.6. Full list: `trd/new-auth-flow/CHANGELOG-v0.7.md`.
- v0.6 (2026-11-06): OQ-NEW-A14 / A-14 CLOSED (PM LOCKED): cancel mid-term = no refund/credit, access to paid period end, no renewal; upgrade mid-term = prorata of remaining days via `calculateProrata`. OQ-P7-3 CLOSED (owner changes own and member email; member self-service OQ-P7-5 undecided). Consolidated, foundation, P4, S and P7 bumped (see `CHANGELOG-v0.6.md`).
- v0.5 (2026-11-06): OQ-NEW-A13 CLOSED, Rule A (PM LOCKED): MUV = distinct inbound sender per channel, dedup within a channel, summed across channels (one person on N channels = N); identity `sender.referenceId`. Consolidated TRD §6.7.1b marker key gains `channelId`, counter gains `perChannelCount`. Channel-granularity follow-up (instance vs platform type) OPEN. See `trd/new-auth-flow/CHANGELOG-v0.5.md`.
- v0.2 (2026-11-05): TRD set amended to PRD suite v0.2–v0.3 (sub-PRDs S1 v0.3, S4 v0.2, S6 v0.2, P4 v0.2, sub-index v0.2, design-spec-inapp v1.3) and new umbrella `00-MASTER-auth-subscription.md` v0.1. Tier names LOCKED to Basic/Pro/Business/Custom. Added MUV counter and overage arrears, add-on channel and akun, span-time prepay, channel activation, in-app add-on, P4-N10..12. OQ-14 closed. New OQs A-13, A-14, BC, MUV-Q. Status stays Draft. Per-file change list: `trd/new-auth-flow/CHANGELOG-v0.2.md`. Audit basis: `trd/new-auth-flow/audit-prd-vs-trd-delta.md`.
- v0.1 (2026-11-03): Foundation phase file (`phases/trd-00-foundation.md`) written; this index created. Consolidated source unchanged.
