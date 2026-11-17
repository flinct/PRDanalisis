# CHANGELOG — new-auth-flow TRD set v0.3

- Date (Asia/Jakarta): 2026-11-05
- Task: t_b443db71 (security review follow-up for t_7cf38a6b)
- Basis: `trd/new-auth-flow/review-trd-new-auth-flow-v0.2.md` — all 20 findings (F-01..F-20)
- Status: all TRD files remain **Draft — NOT frozen** (PRE-BRIEF governance); status was NOT changed
- Scope: docs only. `backend/`, `frontend/`, and PRD files were not modified.

## 1. Findings disposition

| ID | Severity | Blocking | Action taken |
|---|---|---|---|
| F-01 | CRITICAL | YES | Fixed: §6.5.1 enforcement table now states the subscription check runs on BOTH branches (cache-hit AND miss). §2 current-state table row updated. §9.5 test AC added. §10 P5-N8 traceability row. P5 §2.1, §5.1 item 6 updated. foundation §2.2 row and appendix row updated. |
| F-02 | CRITICAL | YES | Fixed: OQ-10 CLOSED. Deployment confirmed as a 3-member replica set (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`). Option A is mandatory; Option B rejected. §6.4.1 decision block updated. Crash-safety rule and two new crash ACs added to §9.4. P4, S slice, foundation OQ-10 rows all closed. |
| F-03 | MAJOR | YES (FR-112) | Fixed: §6.7.1b atomicity rule (transaction or reconcile job or outbox, stated explicitly). Atomicity AC added. S slice §3.6 updated. |
| F-04 | MAJOR | YES (FR-405) | Fixed: §6.7.1b period close rule: `periodKey` from source timestamp, 24 h lateness window, `closedAt` on the counter, snapshot stored with arrears line. S slice §3.6 updated. |
| F-05 | MAJOR | YES (FR-112) | Fixed: §6.7.1b `keyId` on each marker, key pinned per period, rotation only at a period boundary, key in ConfigService. §8.1 security table updated. S slice §3.6 updated. |
| F-06 | MAJOR | YES (perf sign-off) | Fixed: §6.7.1b marker TTL 90 days (TTL index `expireAfterSeconds: 7776000`). §7.1 index table updated. §8.3 hot-path budget stated. S slice §3.6 updated. |
| F-07 | MAJOR | YES (S6) | Fixed: §6.9.3 idempotency keys for all add-on and span-prepay line types (`addon:{subscriptionId}:{addonType}:{periodKey}`, `span-prepay:{subscriptionId}:{periodKey}`). §7.1 index rows added. S slice §5.2 updated. |
| F-08 | MAJOR | NO (HMAC blocked on F-4) | Fixed: §6.4.3 interim `timingSafeEqual` with length check required before static-secret phase ships. Replay cache keyed on signature (not pair), TTL >= 600 s. Secret rotation: two active secrets, named end dates. P4 §5 decisions, S slice §3.3 updated. |
| F-09 | MAJOR | YES (P4-N1 widget) | Fixed: §6.4.5 widget redirect trust rules (redirect has no authority, only webhook activates, `referenceId` bound to owner, amount verified). P4 §3.8 and §5 decisions updated. |
| F-10 | MAJOR | YES (S1 channel) | Fixed: §6.7.3 resolver extended with `addons?: AddonEntitlement[]`. Precedence rules stated (counts: tier + add-on; booleans: OR; Business channel-open stays disabled AC-22). §9.5 precedence test rows. S slice §2.1.3 and §8 updated. |
| F-11 | MAJOR | YES (FR-118) | Fixed: §7.1 `subscription_addon_audit` schema fields stated: `{ companyId, subscriptionId, actorUserId, actorRole, action, addonType, quantity, effectivePeriodKey, requestId, createdAt }`, append-only. S slice §2.1.6 FR-118 and §8.1 updated. |
| F-12 | MAJOR | YES (P5) | Fixed: OQ-3 CLOSED from code (owner IS a member row; `createMemberOnRegister` at `member.service.ts:552`, `:583-591`, on `COMPANY_ROLES_CREATED` at `user.controller.ts:253`). Exclusion key: `member.user !== company.owner.userId`, never role code. Reactivation scope: only rows with `deactivationReason = SUBSCRIPTION_EXPIRED`; new nullable typed-enum field on `member` and `auth`; backfill note. Consolidated §6.5.2, §9.5, §11.1 OQ-3 updated. P5 §2.2, §5.1 item 1, §3 OQ-3 updated. foundation §11.1 OQ-3 updated. |
| F-13 | MAJOR | YES (P5-N7) | Fixed: §6.5.1 fail-closed row added (miss → one source-of-truth read; Redis error → deny; metric). §8.3 TTL changed from "proposed 5m" to 60s (matches P5 OQ-P5-3). §9.5 fail-closed ACs added. P5 §2.1, §5.1 item 5, §5.4 updated. |
| F-14 | MINOR | NO | Fixed: §6.9 (§6.9 bullet) replaced "audit note" with carry-forward credit ledger row. S slice §5.3 step 7 updated. |
| F-15 | MAJOR | YES (P1 bug-fix) | Fixed: P1 §1 current-state table row `:814`: changed from "correct" to "wrong unit (seconds enum added to ms), fix per X-D1". P1 §1.1 C-P1-2 row corrected: "fix both `:814` and `:923`". P1 §4.1 header updated. P1 §8.2 BE-P1-a updated. P1 §9 test row updated. P1 Appendix cite corrected. |
| F-16 | MAJOR | YES (FR-401) | Fixed: §6.4.2 broadcast reserve-then-deduct contract added: `wallet.reserved` field, atomic `$expr` reserve, per-recipient deduct, release on terminal, crash sweeper, partial-delivery rule, name collision note. §10 FR-401 traceability row updated. S slice §3.2 and §8.1 item 3 updated. |
| F-17 | MINOR | NO | Fixed: §6.9.1 MUV/broadcast invariant added. S slice §3.6 updated. §8.3 marker owner stated. |
| F-18 | MINOR | NO | Fixed: §6.9 bullet added: `updateWalletCreditFromBilling` has no non-spec callers (verified), delete or require [REV F-02] pattern. S slice §3.5 updated. |
| F-19 | MINOR | NO | Fixed: consolidated §6.5.3 route-lock paragraph (grace migration list) extended to three sites: added `payment.service.ts:1821-1825` (`calculateGracePeriodEndDate`, verified). P5 §2.5.4 migration note updated. S slice §8.1 item 11 updated. S slice new §6.1 carries the D3 stamp (the S slice has no S3 section). |
| F-20 | MINOR | NO | Fixed: §7.3 refresh-hash key rotation rule added (`refreshTokenKeyId` on session, rotation without mass logout). Legacy-session reuse-detection rule: off during migration window, force-revoke at window end. P1 §5.2 updated. |

## 2. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.2 → v0.3 | Header (version row). §2.2 current-state table (F-01, F-08 cites). §6.4.1 (F-02 decision, crash rule, AC). §6.4.2 (F-16 reserve contract). §6.4.3 (F-08 timingSafeEqual). §6.4.5 (F-09 widget rules). §6.5.1 (F-01 both-branches rule, F-13 fail-closed row). §6.5.2 (F-12 OQ-3 closed, exclusion key, reactivation scope). §6.7.1b (F-03 atomicity, F-04 close rule, F-05 keyId, F-06 TTL). §6.7.3 (F-10 resolver addons). §6.9 bullet (F-14 carry-forward, F-18 dead path). §6.9.1 (F-17 invariant). §6.9.3 (F-07 idempotency keys). §7.1 (F-06 TTL, F-07 keys, F-11 schema). §7.3 (F-20 rotation). §8.1 (F-05 key rotation, F-08 timingSafeEqual). §8.3 (F-06 budget, F-13 TTL). §9.4 (F-02 crash ACs). §9.5 (F-01, F-10, F-12, F-13 ACs). §10 traceability rows (F-02..F-13, F-16, F-17, F-19 notes). §11.1 (OQ-3 closed, OQ-10 closed). Revision history row v0.3 added. |
| `phases/trd-00-foundation.md` | v0.2 → v0.3 | Version. Revision history. §2.2 rows: wallet deduct, webhook compare, API-key guard (F-01, F-08, F-16). §8.1 webhook-forgery row (F-08). §11.1 OQ-3, OQ-10. Appendix API-key row (F-01). |
| `phases/trd-P1-login-session-lifecycle.md` | v0.2 → v0.3 | Version. §1 current-state table `:814` row (F-15). §1.1 C-P1-2 (F-15 corrected). §4.1 header (F-15 fix both lines). §4.1 test (F-15). §5.2 (F-20 keyId, legacy rule). §8.2 BE-P1-a (F-15). §9 test row (F-15). Appendix cite (F-15). |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.2 → v0.3 | Version and status line. §1 P4-N1 row (OQ-10 closed). §3.1 OQ-10 closed, Option A mandatory, crash ACs (F-02), F-18 dead path note, Option B rejected. §3.8 F-09 widget redirect and webhook trust rules. §5 decisions (F-02, F-08, F-09). §9 OQ-10 closed. §10.1 item 1 (F-02, F-08, F-09). §10.3 shared decisions (F-02, F-08, F-09). |
| `phases/trd-P5-subscription-gating.md` | v0.2 → v0.3 | Version. §2.1 enforcement table (F-01 both-branches, F-13 fail-closed). verified-as-is cite updated. §2.2 OQ-3 closed (F-12), reactivation scope (F-12). §2.5.4 migration list three sites (F-19). §3 OQ-3 (F-12). §5.1 items 1, 3, 5, 6 (F-01, F-12, F-13). §5.4 Redis keys (F-13). |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.2 → v0.3 | Version row. §2.1.3 resolver addons (F-10). §2.1.6 FR-112 (F-03..F-06), FR-118 audit schema (F-11). §3.1 OQ-10 closed, Option A mandatory, crash ACs (F-02). §3.2 broadcast reserve contract (F-16). §3.3 F-08 interim fix, replay TTL, rotation. §3.5 F-18 dead path. §3.6 F-03..F-07, F-17 (MUV atomicity, close, keyId, TTL, invariant). §5.2 F-07 idempotency keys column. §5.3 step 7 F-14 carry-forward. new §6.1 D3 stamp and three-site grace list (F-19). §7 OQ-10 (F-02 closed). §8.1 items 1–3, 6, 9, 11 (F-02, F-08, F-10, F-11, F-16, F-19). §8.3 resolver (F-10). |
| `CHANGELOG-v0.3.md` | — | This file (new). |

## 3. Blocked upstream (not changed)

| Item | Status |
|---|---|
| F-1 Lincah OAuth | Still blocked (PRD open) |
| F-2 APIBayar inquiry | Still blocked (vendor) |
| F-4 APIBayar HMAC | Still blocked (vendor); interim fix [REV F-08] is NOT blocked |
| A-13 MUV dedup | Still open (PM+Eng) |
| A-14 span-time mid-term | Still open (PM) |
| OQ-S6-5 invoice assembly order | Still PROPOSED |
| OQ-22a S3 +14 offset trigger | Still open (PM) |

## 4. Status unchanged

All 12 TRD files remain **Draft — NOT frozen**. The PRE-BRIEF / GOV-1 freeze requirement is unchanged. Do not start implementation cards until Brief → Gate A → Freeze is complete (exception: P4-N1 P0 bug fix, which may proceed per GOV-1 bypass for P0 money fixes).

## 5. Later status update (2026-11-06, v0.6)

Historical rows above are as of v0.3 and are not rewritten. Status change recorded in `CHANGELOG-v0.6.md`:

| Item | Status (2026-11-06) |
|---|---|
| A-14 span-time mid-term | CLOSED (PM). Rules in consolidated TRD §6.7.1c. "Current period" detail for upgrade on 6/12-month spans still open |
| OQ-P7-3 email-change scope | CLOSED (PM). Owner changes own email and member email. Member self-service = OQ-P7-5, undecided |
