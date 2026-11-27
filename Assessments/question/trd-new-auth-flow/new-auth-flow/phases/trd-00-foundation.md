# TECHNICAL REQUIREMENT DOCUMENT (TRD) — PHASE 00 FOUNDATION

**Artifact type**: TRD phase file (foundation: index, as-is, target architecture, cross-cutting decisions, indexes, observability/security, testing, open questions, conflicts)
**Feature**: New Auth Flow — Re-engineering Registration & Subscription (P1–P8 auth suite + S1–S6 subscription redesign)
**Phase**: 00 Foundation (shared by all phases 01..07; no implementation scope of its own)
**Version**: v0.19
**Status**: Draft — NOT frozen. PRD suite is PRE-BRIEF (see §11.0 / GOV-1). Do not start implementation cards from this document until Brief → Gate A → Freeze is complete.
**Revision history** (v0.19, 2026-11-09): vendor blockers per PM ruling 2026-11-09: F-1 P8 moved to BACKLOG; F-2 P4-N2 ASSUMED with TTL fallback as the design (OQ-P4-1 RESOLVED-BY-CODE); F-4 webhook static secret ASSUMED accepted for now, residual R-6. Docs only. See `trd/new-auth-flow/CHANGELOG-v0.19.md`. Prev (v0.18, 2026-11-09): OQ-P1-2 (plain logout = this device only; explicit logout-all) and OQ-P7-2 (1 email change per 24 h, `auth.emailChange.minIntervalHours`) CLOSED by PM rulings (docs only). See `trd/new-auth-flow/CHANGELOG-v0.18.md`. Prev (v0.17, 2026-11-09): two DERIVED markers flipped to PM rulings 2026-11-09 (docs only): SUPER_ADMIN-only manual invoice injection and its append-only audit row (§8.2 RBAC row, §11.1 OQ-S5-2 row). See `trd/new-auth-flow/CHANGELOG-v0.17.md`. Prev (v0.16, 2026-11-09): OQ-S5-2 / OQ-A4 CLOSED (human ruling, docs only): §11.1 new row and OQ-17 note; §3.3 flowchart fresh-start arrow qualified (unpaid invoices survive); §8.2 RBAC row for manual invoice injection marked DERIVED, awaiting PM. See `trd/new-auth-flow/CHANGELOG-v0.16.md`. (v0.15, 2026-11-09): four human rulings CLOSED (docs only, no code): OQ-S4-1 (billing-credit idempotency key `billing-credit:{billingCycleId}`, §7.1 `wallet_transactions` row), OQ-S2-1 (SUPER_ADMIN only; Sales removed from the §3.2 diagram and the §8.2 RBAC matrix), OQ-S2-3 (Custom base is always a real tier), OQ-P1-9 (P1-N3 is P0; GOV-1 still applies; §4 row 0c). See `trd/new-auth-flow/CHANGELOG-v0.15.md`. Prev (v0.14, 2026-11-09): TRD-set table/NFR sweep (docs only, no ruling changed): `muv_visitor_marker` TTL set to 90 days [REV F-06] (was TBD); subscription key TTL 60 s [REV F-13] (was proposed 5m). See `trd/new-auth-flow/CHANGELOG-v0.14.md`. Prev (v0.12, 2026-11-09): final PM batch of open questions CLOSED (docs only; human rulings 2026-11-09). Refresh lifetime corrected to 24h (OQ-1/OQ-2, `.env.example:38`): C-5 resolved; CF-9 resolved; the `expiresAt`/key-retirement 7d default is now 24h. OQ-6/CF-5: subscription route stays `/settings/subscriptions/*` (code wins; PRD `/subscription` is a PRD defect, flagged for PM). OQ-21: pending-payment TTL 24h + sweep cron every 15 min, config under `payment.*`. OQ-7/9/11/12/13/15/16/18(30s)/19(≤15m)/20/A1 CLOSED as written. See `trd/new-auth-flow/CHANGELOG-v0.13.md`. Prev (v0.11, 2026-11-09): stale per-channel MUV wording purged (OQ-NEW-A13 row now states the v0.11 per-platform follow-up ruling; docs only; see `trd/new-auth-flow/CHANGELOG-v0.12.md`). Prev (v0.10, 2026-11-09): A-13 follow-up CLOSED (MUV dedup per PLATFORM, key `platformId` resolved from `channel.platform`; was `channelId` proposal); OQ-NEW-A14 residual CLOSED (`totalDays` = full paid span, `calculateProrata` span-input GAP); §8.1 marker key row, §11.1 A-13 follow-up and OQ-NEW-A14 rows, §12.2 F-10 row updated. Docs only. Full list: `trd/new-auth-flow/CHANGELOG-v0.11.md`. Prev (v0.9, 2026-11-06): LOCKED PM: `terminated` removed; `suspended` is the final state; grace +14, suspend +14 from due date; reactivation from suspended = NEW subscription (fresh start). OQ-22a, OQ-22, OQ-8, CF-3, CF-4 updated; release impact in consolidated TRD §11.3. Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md`. Prev (v0.8, 2026-11-06): batch-2 PM answers synced (docs only). OQ-NEW-A2/A4 CLOSED as written; OQ-17 CLOSED (remap + grandfather). OQ-P4-1 (vendor) and OQ-P8-1 stay OPEN. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md`. **Revision history** (v0.7, 2026-11-06): LOCKED PM no downgrade package, upgrade only: `downgrade_scheduled` removed (CF-3), UC14 → "Manual expire", CF-14 wording; OQ-22a CLOSED (+14 suspended, +30 terminated from due date); OQ-NEW-A14 downgrade part CLOSED. Full list: `trd/new-auth-flow/CHANGELOG-v0.7.md`. Prev (v0.6, 2026-11-06): OQ-NEW-A14 / A-14 CLOSED (PM LOCKED): cancel mid-term = no refund, no credit, access to end of paid period, no renewal; upgrade mid-term = prorata of remaining days of current period via `calculateProrata`. OQ-P7-3 CLOSED (owner changes own email and member email; member self-service = OQ-P7-5 undecided). Prev (v0.5, 2026-11-06): OQ-NEW-A13 CLOSED, Rule A (per-channel marker key `channelId`, counter sums per-channel counts); channel-granularity follow-up OPEN. Prev (v0.4, 2026-11-06): PM decisions recorded: OQ-P3-5 NO (invite requires ACTIVE subscription), OQ-P1-1 idle 30m / absolute 8h, OQ-NEW-BC flat Rp 100/msg (CLOSED), OQ-NEW-MUVQ Basic 300 (CLOSED). See `trd/new-auth-flow/CHANGELOG-v0.4.md`. (v0.3, 2026-11-05): security review fixes: OQ-3 closed (owner is a member row, [REV F-12]), OQ-10 closed (replica set confirmed, Option A mandatory, [REV F-02]), F-08 interim `timingSafeEqual` fix, F-15 P1 cites corrected. See consolidated TRD §1 for the full change list. Prev: (v0.2, 2026-11-05, Asia/Jakarta): tier names LOCKED Basic/Pro/Business/Custom; MUV, add-on, span-time, P4-N10..12 added; OQ-14 closed; OQs A-13, A-14, BC, MUV-Q opened. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md`.
**Source section line range**: consolidated TRD `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.1, 1259 lines). Extracted: §0 (L15–22), §1 (L25–45), §2 (L49–143), §3 (L146–253), §4 (L257–274), §5 (L278–292), §7.1 (L839–852), §8 (L897–940), §9 (L943–983), §11 (L1092–1131), §12 (L1135–1185), Appendix A (L1187–1212), Appendix B (L1216–1255).
**Parent PRD (index)**: [`prd/new-auth-flow/00-index-dependency-map.md`](../../../prd/new-auth-flow/00-index-dependency-map.md) (v0.1, 2026-10-29)
**Sub-PRD index (subscription)**: [`prd/new-auth-flow/subscribtion-new/00-index-subscription.md`](../../../prd/new-auth-flow/subscribtion-new/00-index-subscription.md) (v0.2, 2026-11-04)
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-05

> This TRD is codebase-grounded. Every "current state" claim cites `path:line` and is marked by verification status: **✔** verified by reading source in this pass, **◐** partially verified, **P** taken from the parent analysis or PRD and not re-checked, **✖** not verified (treat as assumption). When code and this document disagree, **the code wins — fix this file.** Repo rules followed: `.claude/rules/backend-*.md`, `.claude/rules/frontend-*.md`. Paths below are relative to repo root `C:\Workspaces\Orderfaz\AI\satuinbox` (`backend/...` and `frontend/...` are separate git repos).

---

## 0. Summary for the reader

- Login/session core is solid (stateful Redis session, per-request revocation check). Two defects are confirmed in it: no refresh-token reuse detection, and a unit bug in the DB session `expiresAt`. The parent analysis's "logout every 24h" claim is **not supported by the code** (§2.1, correction C-1).
- Registration is a single 5-field owner register that creates no company. Company creation happens later in company-service on `COMPANY_REGISTERED`, which sets `WAITING_APPROVAL`. Email-first registration, `complete-registration`, and owner-ceiling RBAC do not exist.
- Subscription gating does not exist in any enforcement layer (proxy, JWT, API-key, WS). The existing expiry path deactivates the owner along with members. Package catalog (S1) and custom-per-company (S2) are net-new fields.
- The money path has a confirmed P0 double-credit on topup webhook replay (`wallet.service.ts:472-496` [UNVERIFIED (not re-checked)]). The webhook "security" is a static header compare with no HMAC (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]).
- **Scope blockers for the analyst (§12.2):** Lincah OAuth contract absent (P8 is BACKLOG per PM 2026-11-09); APIBayar inquiry endpoint ASSUMED absent (F-2); webhook HMAC deferred, static secret accepted for now (F-4, R-6); D-P2-1 (non-custom skips approval) is unsafe to ship before P5-N7 (never-subscribed gate). Ship-order coupling must be decided.

---

## 1. How this maps to the PRD (traceability summary)

| PRD cluster | IDs | TRD section (full file) | Phase file | Phase (index §3.1 batch) |
|---|---|---|---|---|
| Login / session lifecycle | P1-N1..N11, R1-1..R1-6 | §6.1 | `trd-01-login-session.md` (planned) | Batch 2 (login hardening) |
| Register email-first + non-custom self-serve | P2-N1..N11, R2-1..R2-5, D-P2-1 | §6.2 | `trd-02-register-email-first.md` (planned) | Batch 1 (token flow) |
| Member invite + owner-ceiling RBAC | P3-N1..N8, R3-1..R3-6 | §6.3 | `trd-03-member-owner-ceiling.md` (planned) | Batch 1 (anchor) |
| Subscribe / payment pending | P4-N1..N9, R4-1..R4-8 | §6.4, §6.9 (S4) | `trd-04-subscribe-payment.md` (planned) | Batch 3 (billing) |
| Subscription gating | P5-N1..N12, R5-1..R5-5, D-P5-1 | §6.5 (+ §6.8 S3) | `trd-05-subscription-gating.md` (planned) | Batch 4 (gating, riskiest) |
| Custom mode / KYB | P6-N1..N9, R6-1..R6-8, D-P6-1..3 | §6.6 (+ §6.7 S2) | `trd-06-custom-mode-kyb.md` (planned) | Batch 5 |
| Account recovery / email change | P7-N1..N4, R7-1..R7-4 | §6.10 | `trd-07-recovery-email-change.md` (planned) | Batch 1 (with P2) |
| Register via Lincah | P8-N1..N10, R8-1..R8-5, D-P8-1..3 | §6.8 — **BACKLOG** (PM 2026-11-09, F-1) | `trd-08-register-lincah.md` (planned, backlog) | After the Lincah contract is received |
| S1 package catalog | FR-101..118, FR-120 | §6.7 (+ §6.7.1a..c, v0.2) | `trd-09-subscription-catalog-billing-migration.md` (exists: `phases/trd-S-subscription-catalog-billing-migration.md`) | Batch S2 |
| P4 v0.2 additions | P4-N10, P4-N11, P4-N12 (P4 v0.2 `:74-76`) | §6.4.7 (v0.2) | `phases/trd-P4-subscribe-payment-pending.md` (exists) | Batch 3 (billing) |
| MUV counter, overage arrears | FR-111, FR-112, FR-405, FR-606 ext, FR-608 | §6.7.1b, §6.9.1, §6.9.2 (v0.2) | `phases/trd-S-subscription-catalog-billing-migration.md` (exists) | Batch S2 / money |
| Add-on and in-app add-on | FR-107, FR-113, FR-114, FR-118, FR-610 | §6.7.1a, §6.9.3, §6.11 (v0.2) | `phases/trd-S-...` and `trd-P4-...` (exist) | Batch S2 / Batch 3 |
| Span-time prepay | FR-115, FR-609 | §6.7.1c, §6.9.4 (v0.2) | `phases/trd-S-...` and `trd-P4-...` (exist) | Batch S2 / money |
| S2 custom package | FR-201..207 | §6.7 | (same as S1 family, planned) | Batch S3 |
| S3 lifecycle | FR-301..308 | §6.5.3, §6.5.4 | (planned, with P5) | Batch S3 |
| S4 money path | FR-401..405 (405 added v0.2) | §6.4.1, §6.9.1 | `trd-04-subscribe-payment.md` (planned) | **P0, parallel-safe** (FR-405 after S1 counter) |
| S5 migration | FR-501..506 | §7.4 | (planned) | After S1+S2 |
| S6 billing contract | FR-601..610 (608–610 added v0.2) | §6.9, §6.9.2–§6.9.4 | (planned) | Last |
| Cross-cutting | NFR-001..004, EH-001..006, EC-001..005 | §5, §8, §6.x | **this file (00)** | — |

Every FR/P-N ID is mapped in §10 of the full TRD (acceptance traceability). Any ID not listed there is a gap to flag, not to drop.

> Phase file names marked "(planned)" are proposals. They do not exist yet. Their status is tracked in [`README.md`](README.md) in this folder.

---

## 2. Current-state architecture (verified)

### 2.1 Corrections to the parent analysis (C-series)

| ID | Parent claim | Verified finding | Evidence |
|---|---|---|---|
| **C-1** | Session truncated to 1 day on refresh, causing a logout every 24h (R-3, P1-N3 "bug nyata") | **Not supported as stated.** The gateway enforces the Redis session, and `updateSession` re-sets the Redis session TTL to `ONE_WEEK` on every refresh. The real defect is that the **DB `expiresAt` is computed with a seconds-based enum added to milliseconds**. See C-2. | `session.service.ts:83-93` [UNVERIFIED (not re-checked)] (update → delete+set cache), `session.service.ts:255` [UNVERIFIED (not re-checked)] (`CacheTTLEnum.ONE_WEEK`), `jwt.strategy.ts:64-73` [UNVERIFIED (not re-checked)] (gateway reads Redis, not `expiresAt`) ✔ (session.service lines P, not re-read this pass) |
| **C-2** | `expiresAt` = 7d at login, 1d at refresh (P1-N3) | **Unit bug confirmed and worse than described.** `CacheTTLEnum` (imported from `@omnichannel-satuinbox-be/cache`) is in **seconds** (`ONE_WEEK = 604800`, `ONE_DAY = 86400`). `cache.service.ts:84` [UNVERIFIED (not re-checked)] multiplies by 1000 for Redis, but `app.controller.ts` adds the raw value to `Date.now()` (milliseconds). Result: login sets `expiresAt` ≈ **now + 10 min** (604 800 ms); refresh sets ≈ **now + 86 s**. A second enum with the same names in `libs/common` is in **milliseconds** (`libs/common/src/lib/enums/index.ts:1080-1086` [UNVERIFIED (not re-checked)]), so the wrong one is easy to import. | `app.controller.ts:814` [UNVERIFIED (not re-checked)], `:923` ✔; `libs/cache/src/lib/enums/cache.enum.ts:32-33` [UNVERIFIED (not re-checked)] ✔; `cache.service.ts:84` [UNVERIFIED (not re-checked)] ✔; `libs/common/src/lib/enums/index.ts:1085-1086` [UNVERIFIED (not re-checked)] ✔ (see §2.3 note on refresh line) |
| **C-3** | Stale-"now" risk (not in parent) | `DATE_NOW` is a **module-load constant** (`new Date(Date.now())` evaluated once at import), used as "now" in `SessionRepository.findActiveOne` (`expiresAt: { $gt: DATE_NOW }`). After any process restart the filter compares against boot time, so sessions whose (wrong, short) `expiresAt` is older than boot are invisible. Callers: `updateOwnerSessionOnboardingStatus` (silently no-ops — `session.service.ts:113-115` [UNVERIFIED (not re-checked)]). Runtime impact requires confirmation in an environment (◐). | `session.repository.ts:27-30` [UNVERIFIED (not re-checked)] ✔; `base.constant.ts:103` [UNVERIFIED (not re-checked)] ✔ (`libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)]); `session.service.ts:113-115` [UNVERIFIED (not re-checked)] P |
| **C-4** | Topup double-credit at `wallet.service.ts:30-39` [UNVERIFIED (not re-checked)] (P0) | The bug is real but the citation is wrong. The guard and credit are inside `handleTopupWebhook` at `wallet.service.ts:459-510` [UNVERIFIED (not re-checked)]. The only short-circuit is `Cancelled` (`:472-477`). `Paid` credits unconditionally via `updateToken` (`:488-496` → `wallet.repository.ts:81-91` [UNVERIFIED (not re-checked)], `$inc` at `:88`). | ✔ |
| **C-5** | Refresh TTL (R1-2) | **RESOLVED (human ruling 2026-11-09, OQ-1/OQ-2 CLOSED): prod refresh lifetime is 24h.** `backend/.env.example:38` sets `JWT_REFRESH_EXPIRATION=24h`; `'7d'` at `jwt-token.service.ts:48` is only the env-absent fallback. Refresh JWTs expire after 24h, and that is the real daily re-login mechanism. If prod is 24h, refresh JWTs expire after 24h, and that is the real "daily re-login" mechanism. See OQ-1. | ✔ (`.env.example:38` ✔; jwt-token.service lines P) |

### 2.2 Verified as-is by area

**Login / session (P1)**

| Step | Where | Status |
|---|---|---|
| Login route | `api-gateway/src/app/auth/auth.controller.ts:103-104` [UNVERIFIED (not re-checked)] (throttled 100/min) | ✔ |
| Account gate `lockUntil` / `isActive` / `emailVerified` | `auth-service/src/app/strategies/local.strategy.ts:222-233` [UNVERIFIED (not re-checked)] | ✔ |
| Lockout 5 attempts / 15 min | `auth-service/src/app/constants/base.constant.ts:13-15` [UNVERIFIED (not re-checked)] | ✔ (resolves analysis ✖) |
| Token pair (access 15m; refresh 24h in prod per `.env.example:38`, code fallback `'7d'`) | `auth-service/src/app/services/jwt-token.service.ts:47-48` [UNVERIFIED (not re-checked)], `backend/.env.example:38` ✔, payload `:78-100` | ✔ |
| Refresh validation: session exists + `isActive` only, **no comparison** with stored token | `auth-service/src/app/strategies/refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] | ✔ (P1-N1 confirmed) |
| Refresh stored **plaintext** | `auth-service/src/app/schemas/session.schema.ts:45` [UNVERIFIED (not re-checked)] (`refreshToken: string`) | ✔ (P1-N4 confirmed) |
| Session rotation on refresh | `app.controller.ts:909-926` [UNVERIFIED (not re-checked)] (`handleSessionUpdate`) | ✔ |
| Per-request revocation: Redis `SESSION:{sid}` + `USER:{sub}`; invalidation reason from `SESSION_INVALIDATED:{userId}` | `api-gateway/src/strategies/jwt.strategy.ts:57-90` [UNVERIFIED (not re-checked)], `:96-107` (pull-based) | ✔ |
| Session Redis TTL = `ONE_WEEK`, refreshed on every update | `session.service.ts:255` [UNVERIFIED (not re-checked)], `:92-93` | P (not re-read this pass) |
| Idle / absolute timeout | none (grep 0) | ✔ (P1-N9 missing) |
| Socket disconnect on invalidation | none; `disconnectSockets` 0 hits in `api-gateway/src` | ✔ (P1-N11 missing) |
| Gateway already has RMQ consumers (precedent for a new gateway event consumer) | `api-gateway/src/websocket/controllers/channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] (`@MessagePattern`) | ✔ |

**Registration (P2, P3, P8, company)**

| Step | Where | Status |
|---|---|---|
| Owner user register: **5-field** DTO (fullName, email, username, phone, password) | `api-gateway/src/app/auth/dtos/register.dto.ts:23-55` [UNVERIFIED (not re-checked)]; route `auth.controller.ts:138-139` [UNVERIFIED (not re-checked)] | P (re-verified by parent) |
| Register service: uniqueness → create user → create auth; **no company** | `auth-service/src/app/app.service.ts:153-158` [UNVERIFIED (not re-checked)] | ✔ |
| Email conflict returns a **distinguishable** error (enumeration oracle) | `auth-service/src/app/app.service.ts:514-540` [UNVERIFIED (not re-checked)] (`GrpcConflictException` on email, `ERROR_CODES.EXISTING_USER`) | ✔ (P2-N3 confirmed) |
| Email verify + token TTL 48h | `auth.controller.ts:167` [UNVERIFIED (not re-checked)]; `app.service.ts:172-178` [UNVERIFIED (not re-checked)]; `base.constant.ts:10` [UNVERIFIED (not re-checked)] | P |
| Company creation via gateway | `api-gateway/src/app/company/company.controller.ts:80` [UNVERIFIED (not re-checked)] (`@Post('register')`) → company-service `RegisterCompany` (`proto/company.proto:8` [UNVERIFIED (not re-checked)]) | ✔ |
| Company-service emits `COMPANY_REGISTERED` to people + auth | `company-service/src/app/services/company.service.ts:400-406` [UNVERIFIED (not re-checked)] | ✔ |
| Auth handler sets owner **`WAITING_APPROVAL`** in auth and session | `auth-service/src/app/app.controller.ts:493-511` [UNVERIFIED (not re-checked)] (`:504-511`) | ✔ (P2-N9 conflict confirmed) |
| Manual approve/reject | `proto/company.proto:11-12` [UNVERIFIED (not re-checked)] (`ApproveCompany`, `RejectCompany`) | ✔ |
| Onboarding enum `ONBOARDING / WAITING_APPROVAL / APPROVED / REJECTED` | `libs/common/src/lib/enums/index.ts:531-536` [UNVERIFIED (not re-checked)] | ✔ |
| FE onboarding gate: `ONBOARDING` (`:19`) and `WAITING_APPROVAL` (`:40`) branches only; **no REJECTED / APPROVED** → blank page | `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx:19 [UNVERIFIED (not re-checked)],40` | ✔ (P6-N9 / AUTH-02 confirmed) |
| FE proxy onboarding redirect | `frontend/apps/omnichannel/proxy.ts` (`handleOnboardingRedirect`, parent cites `:394-416`; firstRedirect `:458-486`) | P |
| Register throttle 100/min; inline comment says "5 attempts per minute" (misleading) | `auth.controller.ts:139` [UNVERIFIED (not re-checked)]; constant `libs/common/src/lib/constants/base.constant.ts:44-45` [UNVERIFIED (not re-checked)] | ✔ (R-12). Source row cited `auth-service/.../base.constant.ts:44-45` [UNVERIFIED (not re-checked)]; corrected in §12.1 CF-7 |
| `businessCategory` | 0 hits in backend + frontend | P (parent grep) |
| Lincah | Only a shipping-vendor integration exists (`ticket-service/.../lincah.adapter.ts`, `libs/common/.../shipping.config.ts`); no OAuth IdP | P (parent grep) |
| Member invite handler: **no ceiling check** | `people-service/src/app/controllers/member.controller.ts:172-176` [UNVERIFIED (not re-checked)] → `member.service.ts` `inviteMember`; `proto/people.proto` | ✔ (P3-N1 missing). Gateway route `member.controller.ts:194` [UNVERIFIED (not re-checked)] and `updateRoles :261`: ✖ not re-read |
| Owner-ceiling logic anywhere | 0 hits (`ceiling|isSubset|subset`) | P (parent grep) |
| Role controller exposes only `@Get` (no `updatePermissions`) | `api-gateway/src/app/role/role.controller.ts:39` [UNVERIFIED (not re-checked)] | P |

**Subscription / billing (P4, P5, S1–S6)**

| Item | Where | Status |
|---|---|---|
| Subscription status enum: `ACTIVE, INACTIVE, CANCELLED, EXPIRED, PENDING, SCHEDULED` | `payment-service/src/app/constants/subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | ✔ (S3 requires 7 states, `downgrade_scheduled` removed 2026-11-06 — conflict, §12.1 CF-3) |
| `PackagePricing`: `name, basePrice, rulePrice[], pricingTiers[], isActive, isCustom`; **no `companyId`, no `features[]`** | `payment-service/src/app/schemas/package-pricing.schema.ts:73` [UNVERIFIED (not re-checked)] (`isCustom`); grep `companyId`/`features` 0 | ✔ (S1/S2 GAP confirmed) |
| Basic/Pro/Business seed | not found | ✔ |
| Payment log created `Pending` with no duplicate-cycle guard | `payment-service/src/app/services/payment.service.ts:520-525` [UNVERIFIED (not re-checked)] | ◐ (P4-N4) |
| Pending expiry cron | `@Cron` in payment-service: 0 hits | ✔ (P4-N3 missing) |
| Topup `referenceId` unique | `payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)] (`unique: true`) | ✔ |
| Topup double-credit | `wallet.service.ts:459-510` [UNVERIFIED (not re-checked)] (see C-4) | ✔ **P0** |
| Atomic wallet deduct (balance guard already present) | `wallet.repository.ts:104-121` (`$expr: { $gte: ['$token', amount] }`), re-read v0.3 | ✔ (direct deduct only). Broadcast reserve-then-deduct: ✖ not in code, contract in consolidated §6.4.2 [REV F-16] |
| Webhook auth: static header value compare, no HMAC, no timestamp | `api-gateway/src/guards/webhook-payment.guard.ts:17-30`; plain `!==` at `:28` (re-read v0.3); route `api-gateway/src/app/payment/payment-webhook.controller.ts:21-22` [UNVERIFIED (not re-checked)] | ✔ (F-12 confirmed). Not constant-time: [REV F-08] |
| Expiry chain: processor → people `deactivateOrganizationMembers` → emits `SUBSCRIPTION_EXPIRED` per user | `people-service/src/app/services/member.service.ts:1378-1410` [UNVERIFIED (not re-checked)] (bulk `:1395`, emit `:1405`); `people-service/src/app/repositories/member.repository.ts:674-676` [UNVERIFIED (not re-checked)] (`isActive:false`) | ✔ |
| **Owner excluded?** No. Function body has no owner exclusion | `member.service.ts:1378-1420` [UNVERIFIED (not re-checked)] | ✔ (P5-N3 conflict) |
| Auth handler deactivates **every** listed user | `auth-service/src/app/app.controller.ts:696-716` [UNVERIFIED (not re-checked)] (`:704` `deactivateAuthByUserId`, `:714` reason) | ✔ |
| `reactivateOrganizationMembers` | 0 hits in backend | ✔ (P5-N5 missing) |
| Manual expire (SuperAdmin) | `api-gateway/src/app/payment/payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] (`@RequireRoles(SUPER_ADMIN)`); `proto/payment.proto:35` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription RPCs present | `proto/payment.proto:32` [UNVERIFIED (not re-checked)] (`CreateSubscription`), `:34` (`CancelSubscription`), `:36` (`GetSubscriptionPackage`), `:37` (`CalculateSubscriptionProrate`) | ✔ |
| Superadmin create/assign custom package | none (`template-pricing` is WhatsApp template rate card) | P (parent) |
| Frontend subscription routes | `frontend/apps/omnichannel/app/[locale]/(main)/settings/subscriptions/*` (no top-level `/subscription`) | P |
| API-key guard: validates token only, no subscription/company status | `api-gateway/src/guards/api-key.guard.ts:83-106` (re-read v0.3: cache hit returns at `:88-91`, `validateApiToken` at `:93-98`) | ✔ (P5-N8 missing). **[REV F-01, CRITICAL]** The subscription check must run on the cache-hit branch too, not only after `validateApiToken`. See consolidated §6.5.1 and P5 §2.1. |
| WS guard: no subscription check (grep 0) | `api-gateway/src/guards/ws-auth.guard.ts` | ✔ (P5-N9 missing) |
| JWT payload has no subscription claim | `jwt-token.service.ts:78-100` [UNVERIFIED (not re-checked)] | P (parent) |
| Gating in `proxy.ts` | none (no subscription handler) | P |

**Account recovery (P7)**

| Item | Where | Status |
|---|---|---|
| Reset-password flow (send / validate / reset) | `auth.controller.ts:385 [UNVERIFIED (not re-checked)],416,447` | P |
| Reset expiry 30 min | `base.constant.ts:9` [UNVERIFIED (not re-checked)] | P (correct; do not change) |
| Resend verification **without** `@Throttle` | `auth.controller.ts:483-486` [UNVERIFIED (not re-checked)] | P (re-checked around `:476-486`) |
| Email change | not implemented (0 hits) | ✔ |

**Proto inventory (current)**

- `proto/auth.proto:12-39` [UNVERIFIED (not re-checked)]: `Login, Logout, RefreshToken, ValidateToken, Register, ValidateEmailToken, ValidateMemberOnboarding, GetUserInfo, CreateMemberAuthRecord, ChangePassword, revokeInvitedUser, GenerateApiKey, GetApiKey, GetApiKeyByLicenseKey, ValidateApiToken, ValidateResetToken, SendLinkResetPassword, ResetPassword, SendEmailRegister, GenerateMemberPassword, ResendMemberAuthToken, ActivateUser, DeactivateUser, GetUserIdsByAuthStatus, GetAuthStatusByUserIds, GetRoles, GetRolesById, UpdateRolePermissions`. **No** session list / terminate, no `CompleteRegistration`, no email change.
- `proto/people.proto:107-122` [UNVERIFIED (not re-checked)]: member RPCs incl. `UpdateRoleMember:112`, `InviteMember:115`, `DeactivateOrganizationMembers:122`. **No** `ReactivateOrganizationMembers`.
- `proto/company.proto:8-16` [UNVERIFIED (not re-checked)]: `RegisterCompany, GetCompany, ListCompanies, ApproveCompany, RejectCompany, ValidateWebhookUrl, UpdateWebhookStatus, UpdateCsatConfig, GetCsatConfig`. **No** KYB unlock / feature flags.
- `proto/payment.proto` (29 RPCs): `WebhookPaymentBill:29`, `RequestPaymentBill:28`, `TopupWallet:46`, `ValidateVoucher:62`, and the subscription RPCs above. **No** custom-package create/assign, no pending reconcile.

### 2.3 Verification pass for this phase file (added by Foundation author)

Citations re-read in source during this pass (read-only), result:

| Citation | Result |
|---|---|
| `libs/cache/src/lib/enums/cache.enum.ts` (ONE_DAY, ONE_WEEK in seconds) | ✔ matches |
| `libs/cache/src/lib/services/cache.service.ts:84` [UNVERIFIED (not re-checked)] (`cacheTtl * MILLISECONDS_IN_SECOND`) | ✔ matches |
| `auth-service/src/app/app.controller.ts:814` [UNVERIFIED (not re-checked)] (`Date.now() + CacheTTLEnum.ONE_WEEK`) | ✔ matches |
| `auth-service/src/app/app.controller.ts:923` [UNVERIFIED (not re-checked)] (`today + CacheTTLEnum.ONE_DAY`) | ✔ matches. Note: the inline comment reads `// One Week` but the value is `ONE_DAY`. Fix in code, not only doc |
| `libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)] (`DATE_NOW = new Date(Date.now())`) | ✔ matches |
| `auth-service/.../refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] (session exists and `isActive` only) | ✔ matches |
| `auth-service/.../session.schema.ts:45` [UNVERIFIED (not re-checked)] (`refreshToken: string`) | ✔ matches |
| `api-gateway/.../webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)] (static header compare, `!==`) | ✔ matches |
| `people-service/.../member.service.ts:1378-1410` [UNVERIFIED (not re-checked)] (no owner exclusion; emit per member) | ✔ matches |
| `payment-service/.../subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] (6-value enum) | ✔ matches |
| `libs/common/.../enums/index.ts` event names `subscription.expired` and `user.deactivated` (`:247-251`, `:279`) | ✔ matches |
| `libs/common/.../enums/index.ts:531-536` [UNVERIFIED (not re-checked)] (OnboardingStatusEnum) | ✔ matches |
| `.env.example:38` (`JWT_REFRESH_EXPIRATION=24h`) | ✔ matches |
| `api-gateway/.../auth.controller.ts:139` [UNVERIFIED (not re-checked)] (`@Throttle` 100/min, comment says 5/min) | ✔ matches. The login route at `:104` carries the same misleading comment and `:92` docstring says 5/min |
| `libs/common/.../base.constant.ts:44-45` [UNVERIFIED (not re-checked)] (`DEFAULT_RATE_LIMIT_MAX = 100`, `TTL = 60000`) | ✔ matches. The file is in `libs/common`, not `auth-service` (source citation corrected) |
| `auth-service/.../constants/base.constant.ts:13-15` [UNVERIFIED (not re-checked)] (`LIMIT_LOGIN_ATTEMPTS = 5`, `LIMIT_LOGIN_LOCK_TIME` = 15 min) | ✔ matches |
| `auth-service/.../constants/base.constant.ts:10` [UNVERIFIED (not re-checked)] (email token expiry 48h) | ✔ matches (`EMAIL_TOKEN_EXPIRY_MINUTES`) |

Not re-read this pass (kept as P or ◐): `session.service.ts:83-93 [UNVERIFIED (not re-checked)], 113-115, 255`, `jwt.strategy.ts:57-107` [UNVERIFIED (not re-checked)], `payment.service.ts:520-525` [UNVERIFIED (not re-checked)], `people-service` gateway member routes `:194` and `:261`, the FE proxy line numbers, and all `proto/*.proto` line numbers.

### 2.4 Verified as-is: summary for this phase

The as-is baseline is the input to every later phase. Any phase file that changes an as-is claim must update §2 of this file (Foundation owns the baseline).

---

## 3. Target architecture

### 3.1 Component view

```mermaid
flowchart LR
    subgraph FE[frontend omnichannel]
        PX[proxy.ts gate: onboarding plus subscription]
        RG[D1 to D3 register screens]
        SB[subscription and manage-package pages]
    end
    subgraph GW[api-gateway HTTP only]
        AG[AuthController and CompanyController]
        JWT[JwtStrategy: Redis SESSION and USER and SUBSCRIPTION]
        AK[ApiKeyGuard plus subscription check]
        WS[WsAuthGuard plus subscription check]
        WSC[WS invalidation consumer over RMQ]
        WHG[WebhookPaymentGuard to HMAC]
    end
    subgraph AUTH[auth-service gRPC plus RMQ]
        AS[Auth, Session, Register, Refresh, ReuseDetect]
        ASub[SUBSCRIPTION_EXPIRED and ACTIVATED consumers]
    end
    subgraph COMP[company-service]
        CS[RegisterCompany, Approve, KYB unlock]
    end
    subgraph PEO[people-service]
        PS[Member invite with ceiling, reconcile, reactivate]
    end
    subgraph PAY[payment-service]
        PY[Subscription state machine, dunning, pending expiry]
        PK[Package catalog and Custom snapshot]
        WL[Wallet topup idempotent, deduct atomic]
    end
    subgraph BRD[broadcast-service]
        BC[Reserve-then-deduct, unverified]
    end
    subgraph EXT[external]
        APB[APIBayar widget and webhook]
        LIN[Lincah OAuth IdP, contract missing]
    end
    RG --> AG
    PX --> AG
    AG --> AS
    AG --> CS
    AG --> PY
    AG --> PS
    JWT --> AS
    AK --> AS
    AK --> PY
    WSC -.consume.-> AS
    AS -.emit.-> ASub
    PY -.emit SUBSCRIPTION_EXPIRED.-> PS
    PY -.emit SUBSCRIPTION_EXPIRED.-> AS
    PS -.emit.-> AS
    APB -->|webhook| WHG --> PY
    WL --> PY
    BC -.deduct.-> WL
    AG -.optional.-> LIN
```

Rules respected: `api-gateway` stays HTTP-only (gRPC client + RMQ *consumer* only for WS fan-out, matching the existing `channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] precedent). No cross-DB reads; subscription state reaches auth/gateway by event + cache. Every tenant query scopes by `companyId` (+ `organizationId`).

### 3.2 Use case view

```mermaid
flowchart TB
    Anon([Anonymous visitor])
    Owner([Owner / company admin])
    Member([Invited member])
    SA([SuperAdmin])
    Ops([Finance / CS])
    Anon --> UC1[Register with email]
    Anon --> UC2[Register via Lincah - BACKLOG]
    Anon --> UC3[Login]
    Anon --> UC4[Reset password]
    Owner --> UC3
    Owner --> UC5[Complete registration: username, password, company, business category]
    Owner --> UC6[Pick package and pay via APIBayar widget]
    Owner --> UC7[Cancel subscription]
    Owner --> UC8[Manage sessions and logout all]
    Owner --> UC9[Invite member with ceiling]
    Owner --> UC10[Change email with two-way confirm]
    Owner --> UC11[Request Custom mode]
    Member --> UC3
    Member --> UC12[Validate invite and set fullName, password]
    SA --> UC13[Provision Custom package per company]
    SA --> UC14[Manual expire]
    Ops --> UC15[Approve or reject KYB, toggle kybUnlocked]
```

### 3.3 Activity view: login and gating

```mermaid
flowchart TD
    A[Login success] --> B{Company subscription state}
    B -->|never subscribed| C[Owner: force /subscription, copy: no package yet]
    B -->|ACTIVE and more than 10d left| D[App normal]
    B -->|ACTIVE and 10d or less left| E[App normal plus banner H-10]
    B -->|past_due or grace in progress| F[App normal, dunning reminders]
    B -->|suspended or expired post-grace| G{Is company owner?}
    G -->|yes| H[Login allowed: all routes except /subscription blocked]
    G -->|no| I[Force-logout, login blocked until reactivated]
    H --> J[Owner pays: ACTIVE event, reactivate members]
    C --> J
    I -.new subscription activated, fresh start: new record, unpaid invoices survive consolidated §6.5.4.-> K[Auto reactivate member auth and member, SUBSCRIPTION_EXPIRED rows only]
    J --> K
```

---

## 4. Phasing overview

Sequence follows PRD index §3.1 and the bug-fix track §3.2. Items marked **P0** ship first and do not wait for the brief.

| Order | Track | Items | Notes |
|---|---|---|---|
| 0a | Bug-fix P0 (money) | S4 FR-402 = P4-N1 topup idempotency | Parallel-safe. §6.4.1 |
| 0b | Bug-fix P0 (UI) | P6-N9 REJECTED / APPROVED screen | Frontend only. §6.6.3 |
| 0c | Bug-fix P0 (P1-N3, OQ-P1-9 CLOSED 2026-11-09); Bug-fix P1 (P7-N3) | P1-N3 unit fix in `expiresAt` (C-2, C-3); P7-N3 throttle resend. Priority sets order only; GOV-1 still applies | §6.1.2, §6.7 |
| 0d | Bug-fix P1 | X7 email normalization (forward-fix only; migration in §7.2) | §6.2.4 |
| 1 | Auth token flow | P3 (ceiling) → P2 (email-first + complete-registration) → P7 (email change) | Anchor P3. P2-N9 (skip approval) **gated by F-5** |
| 2 | Login hardening | P1-N1 reuse, P1-N4 hashing, P1-N6 session mgmt, P1-N11 socket disconnect (shared with P5-N10) | One socket implementation (OQ-9) |
| 3 | Billing | P4-N2..N8, S4 FR-401/403/404, S1 seed | After AUTH-12 fix (0a) and X6 naming (locked) |
| 4 | Gating | P5-N1..N12 + S3 state machine | Riskiest. Must land with or before P2-N9 for non-custom |
| 5 | Custom | P6-N1..N8 + S2 | After P4 and P5 are live |
| 6 | Migration | S5 FR-501..506 | After S1 and S2 are ready; dry-run and reversible |
| 7 | Contract fixes | S6 FR-601..607 | Last |
| — | Lincah | P8 | BACKLOG (PM 2026-11-09). Re-activate only when the Lincah contract is received (F-1) |

---

## 5. Cross-cutting decisions (proposed for engineering lead sign-off)

Status for all X-D items: **PROPOSED**. None is signed off. Sign-off by the Engineering Lead is required before a backend or frontend card depends on it.

| ID | Decision | Rationale |
|---|---|---|
| **X-D1** | Fix the `expiresAt` unit by computing `new Date(Date.now() + ttlSeconds * 1000)` with the **cache** enum, and set `expiresAt` from `new Date()` per call. Remove the `libs/common` ms duplicate from auth-service imports. | C-2, C-3 |
| **X-D2** | Subscription state is stored in the **Redis session** (`SESSION:{sid}`) as well as the JWT claim. Gateway enforcement reads the session cache (already read per request in `jwt.strategy.ts:64` [UNVERIFIED (not re-checked)]), so enforcement is not stale for up to the 15m access TTL. The JWT claim is for FE `proxy.ts` only. | Avoids the 15m staleness of a pure JWT claim (§12.4 R-JWT). Zero extra DB hits (NFR-001) |
| **X-D3** | Events on RabbitMQ are the only cross-service state propagation. Names: reuse `subscription.activated`, `subscription.expired`, `user.deactivated` (`libs/common/src/lib/enums/index.ts:279` [UNVERIFIED (not re-checked)], `:247-251`). New: `session.terminated` (remote-terminate, P1-N6), `subscription.reactivated` (members, P5-N5), `registration.completed` (P2-N1), `email.change.confirmed` (P7-N1). Every consumer is **idempotent** (P1-N8): dedup key = event `id` + `aggregateId`. | Single propagation model |
| **X-D4** | Socket invalidation consumer lives in `api-gateway/src/websocket/controllers/` (new `session-invalidation.controller.ts`, `@MessagePattern`). It joins events `user.deactivated`, `subscription.expired`, `session.terminated`, and force-logout, and calls `server.in(PREFIX_USER+userId).disconnectSockets(true)`. One implementation for P1-N11 and P5-N10. | Matches existing precedent (`channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)]). Socket room already exists (`auth.service.ts:172` [UNVERIFIED (not re-checked)], parent-verified) |
| **X-D5** | Refresh-token storage: store `refreshTokenHash = HMAC-SHA256(serverSecret, token)` (not bare SHA-256). Rationale: refresh tokens are high-entropy, so unsalted SHA-256 is acceptable, but a keyed HMAC prevents offline verification by a DB-only attacker. Migration per §7.3 (forced re-login, OQ-16). | P1-N4; R-6 |
| **X-D6** | Refresh reuse detection: compare `HMAC(incoming)` with `session.refreshTokenHash` before rotation. Mismatch on an active session → revoke all sessions of the user, reason `REFRESH_REUSE`, emit `session.terminated`. Concurrent legitimate refresh (multi-tab) needs a **grace window** (previous hash kept for N seconds). Window size **N = 30 s** (OQ-18 CLOSED, human ruling 2026-11-09). | P1-N1 |
| **X-D7** | Entitlement resolver (S1 FR-120 / S2 / S6 FR-603): `entitlement(plan) ∩ ownerCeiling ∩ role`, evaluated in one shared module, consumed by payment, channel, and api-gateway. Lives in `libs/common` as a pure function over a `features` map. | PRD index §4: build once, not three times |
| **X-D8** | Owner identity is `company.owner.userId` (`company.schema.ts:21-53` [UNVERIFIED (not re-checked)]). Never identify the owner by role code (owner member role is ADMIN, not OWNER). | D-P5-1 mechanics (P5 §12.5). Schema reference: `company.schema.ts:152` [UNVERIFIED (not re-checked)] (`owner: OwnerInfo`) ✔ |
| **X-D9** | Error model: typed `Grpc*Exception` with stable `internalCode` in each service's `constants/`. New codes listed in §6.x per phase. HTTP mapping done by gateway filter. | backend-conventions.md |
| **X-D10** | Anti-enumeration: all email-accepting public endpoints return the same response shape and timing bucket, regardless of existence (P2-N3). Existing-account signal goes by email, not in the response. | P2-N3 |
| **X-D11** | Rate limits are declared per route with explicit `@Throttle` (no inline misleading comments). Values per PRD: register and resend 1/60s and 5/h per email, plus 5 to 10 per minute per IP. | P2-N4, P7-N3, R-11, R-12, CF-7 |

---

## 6. Detailed design by surface

Not in scope for this phase file. Detailed design per phase is in the phase TRDs listed in [`README.md`](README.md). The full consolidated design (§6.1–§6.11) remains in `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` until the phase files are written.

---

## 7. Indexes and migration

### 7.1 Indexes (new)

| Collection | Index | Reason |
|---|---|---|
| `session` | `{ refreshTokenHash: 1 }` unique sparse | Reuse lookup |
| `session` | `{ userId: 1, isActive: 1 }` | Terminate all |
| `auth` | email unique, collation `strength: 2` | X7 (after §7.2 step 4) |
| `auth` | `{ registrationSource: 1 }` | Analytics and dedup |
| `package_pricing_rules` | `{ ownerCompanyId: 1 }` unique, partial `{ isCustom: true }` | EH-006 |
| `payment_logs` | `{ billingCyclesId: 1 }` unique, partial `{ status: 'Pending' }` | P4-N4 no stacking |
| `wallet_transactions` | `referenceId` unique (exists) | Topup idempotency; billing-credit idempotency `billing-credit:{billingCycleId}` (OQ-S4-1 CLOSED 2026-11-09) |
| `company` | `{ kybUnlocked: 1 }` | CS queue |
| `muv_usage_counter` (v0.2) | `{ companyId: 1, periodKey: 1 }` unique | MUV counter per tenant per WIB month (S1 FR-112) |
| `muv_visitor_marker` (v0.2, v0.11 per platform) | `{ companyId: 1, periodKey: 1, platformId: 1, visitorHash: 1 }` unique, TTL index on `createdAt` `expireAfterSeconds: 7776000` (90 days, provisional, [REV F-06]) | Dedup marker per platform (`platformId` from `channel.platform`), hot path (see §8.1, §8.3) |
| `billing_arrears_line` (v0.2) | `{ idempotencyKey: 1 }` unique, `muv-overage:{companyId}:{periodKey}` | Idempotent MUV overage line (S4 FR-405) |
| `subscription_addon_audit` (v0.2) | `{ companyId: 1, createdAt: -1 }` | In-app add-on mutations (S1 FR-118) |

Existing TTL/index caveat: `session.expiresAt` TTL index (`session.schema.ts:109-115` [UNVERIFIED (not re-checked)], 30 days) stays; do not change its unit.

> Migration sections 7.2 (email normalization), 7.3 (refresh hashing), and 7.4 (subscription migration) belong to phase files 02, 01, and 09 respectively. They are not copied here. Index ownership lives here: a new index must be listed in §7.1 first.

Index-to-phase ownership (Foundation rule):

| Index | Owning phase file |
|---|---|
| `session.refreshTokenHash` | 01 login/session |
| `session.userId+isActive` | 01 login/session |
| `auth.email` (case-insensitive unique) | 02 register (after migration §7.2) |
| `auth.registrationSource` | 02 register |
| `package_pricing_rules.ownerCompanyId` | 06 custom (S2) |
| `payment_logs.billingCyclesId` | 04 subscribe |
| `wallet_transactions.referenceId` | 04 subscribe (exists) |
| `company.kybUnlocked` | 06 custom/KYB |

---

## 8. Observability, security, performance

### 8.1 Security

| Concern | Control | Ref |
|---|---|---|
| Refresh theft | Hashing (X-D5) and reuse detection with revoke-all (X-D6) | P1-N1, P1-N4 |
| Enumeration | Generic responses (X-D10) | P2-N3 |
| Email bombing | Per-email throttle (X-D11) | P7-N3 |
| Webhook forgery | `timingSafeEqual` with length check ([REV F-08]); HMAC plus timestamp, replay TTL >= 600 s (blocked, F-4) | F-12 |
| Replay | Idempotency on `referenceId` (topup) and `pendingIdentityId` (register) | S4 AC-2 |
| CSRF on OAuth (P8) | `state` plus PKCE, one-shot (blocked) | P8-N7 |
| Token scope | Lincah token discarded after email read | P8-N7 |
| Cross-tenant leak | Custom package unique per company, catalog filter (§6.7.2) | S2 AC-2, AC-3 |
| Privilege escalation | Owner ceiling at invite and role update (§6.3); API-key honors ceiling (P6-N8) | P3-N1, P3-N2 |
| Secrets | Never print `.env`; secrets via ConfigService; HMAC secret rotation procedure (S4 OQ-1, TBD Eng Lead) | CLAUDE.md |
| Lockout DoS | CAPTCHA or backoff; forgot-password usable while locked | P1-N10 |

### 8.2 RBAC matrix (consolidated)

| Action | Owner | Admin | Agent | Finance | SuperAdmin | Source |
|---|---|---|---|---|---|---|
| Pick or upgrade package | ✅ | ❌ | ❌ | ❌ | ✅ | S1 §6, PRD §12 |
| Cancel subscription | ✅ | ❌ | ❌ | ❌ | ✅ | PRD §12 |
| Manual expire, suspend, reactivate | ❌ | ❌ | ❌ | ❌ | ✅ | S3 §6, PRD §12 |
| Inject a manual invoice record (over-quota charge, S slice §4.5) — **PM ruling 2026-11-09** | ❌ | ❌ | ❌ | ❌ | ✅ | OQ-S5-2 ruling 2026-11-09; precedent OQ-S2-1 |
| Provision custom, set flags | ❌ | ❌ | ❌ | ❌ | ✅ | S2 §6 |
| Toggle `kybUnlocked` | ❌ | ❌ | ❌ | ❌ | ✅ (SuperAdmin / CS) | P6 §5 |
| Issue credit note | ❌ | ❌ | ❌ | ✅ | ✅ | S6 §5 |
| Invite / role update | per `MemberSettingPermission` + ceiling | — | — | — | — | P3 §5 |
| Session list / terminate | self only | self only | self only | self only | self only | P1 §5 |

### 8.3 Performance (NFR-001)

- Gateway guards (JWT, API-key, WS) read Redis only. No new DB hit per request.
- Ceiling cache TTL 1h, invalidated on `ROLE_CHANGED`.
- Subscription key TTL is **60 s** plus event refresh ([REV F-13]; single value matching OQ-P5-3; was "proposed 5m"). On miss or Redis error the gate fails closed (§6.5.1).
- Broadcast send hot path: no new DB read except the already-existing wallet atomic deduct (§6.4.2). Reserve-then-deduct must be benchmarked (F-3).

### 8.4 Observability

- Structured logs with `companyId`, `userId`, `sessionId`, `referenceId`, `event`.
- Metrics: `refresh_reuse_detected_total`, `topup_duplicate_webhook_total`, `subscription_gate_blocked_total{route,layer}`, `socket_disconnect_total{reason}`, `reactivate_members_failed_total`.
- Alerts: any `refresh_reuse_detected` spike; wallet balance < 0 (should be impossible; alert if seen).

---

## 9. Testing strategy (mapped to test plan)

No test results are asserted here. Scenario IDs follow the test plan (`SIX-AUTH-NNN` to be assigned when cases are generated). Test plan: [`prd/new-auth-flow/test-plan/00-test-scenario-plan.md`](../../../prd/new-auth-flow/test-plan/00-test-scenario-plan.md).

### 9.1 Batch 2 — Session hardening (test plan batch 6)

Covers P1-N1, P1-N2, P1-N4, P1-N6, P1-N11. Harness: event harness for socket disconnect; API test for reuse; DB inspect for hash (non-UI).

### 9.2 Batch 4 — Register pipeline (test plan batch 4)

Covers P2-N1..N11. Negative: enumeration parity, rate limit, token binding, expired token. E2E candidate: register → verify → D3 → Pilih Paket (Playwright, per test plan §7).

### 9.3 RBAC ceiling (test plan batch 3)

Covers P3-N1..N4 with API role matrix (owner-permission subset cases, SUPER_ADMIN bypass, reconcile-on-drop event harness P3-N3).

### 9.4 Money (test plan batch 1, P0)

Covers P4-N1 and S4 FR-401..404. Concurrency: send the same `Paid` webhook twice concurrently; assert `token` delta equals amount exactly once. Webhook signature tests blocked on F-4. Regression for R4-1..R4-8 is mandatory before any ship (test plan §4).

### 9.5 Gating (test plan batch 5, HIGHEST)

Covers P5-N1..N12, R5-1..R5-5, D-P5-1. Matrix: owner/member × never-subscribed/ACTIVE/H-10/grace/expired/suspended. Route coverage: all routes except `/subscription` and logout blocked (P5-N1). API-key and WS negative cases. Perf: guard latency with cache hit (P5-N12).

### 9.6 Bug-fix quick wins (test plan batch 2)

P6-N9 REJECTED / APPROVED E2E; P1-N3 unit test that `expiresAt` equals `now + <refresh lifetime (24h in prod)>` in ms (regression for C-2); P7-N3 throttle test.

### 9.7 Custom and recovery (test plan batch 7)

P6-N1..N8, P7-N1..N4. Custom isolation (AC-2, AC-3 S2).

### 9.8 Lincah (test plan batch 8) — BACKLOG (PM 2026-11-09)

Cannot run until the Lincah contract is received (P8 BACKLOG, F-1). Placeholder cases only; no executed results.

### 9.9 Migration

S5 dry-run report verification (AC-5), rollback test (AC-6), email normalization collision audit (P2-N5 step 2).

---

## 10. Acceptance traceability (PRD → how verified)

The full FR-to-verification table is in §10 of the consolidated TRD (`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`, L985–1090). It is owned by the phase files for each cluster. Foundation holds only the rule: **every PRD ID must appear in exactly one phase file's acceptance table, or in §12.3 as a gap.** Unmapped IDs are a gap, not dropped.

Legend (from source): **T** = automated test, **M** = manual, **B** = blocked (§12.2), **I** = inspection or config.

---

## 11. Open questions and decisions needed from the human

Product and policy items are listed, not decided. Technical proposals are marked with their default. OQ IDs are kept from the source and must not be renumbered.

### 11.0 Governance risk (read first)

**GOV-1 (High, process):** All 7 auth PRDs and 6 subscription sub-PRDs are PRE-BRIEF. The PM bypassed `change_intake_brief`, `reviewer_gates` (Gate A), and `requirement_package_freeze` (`00-index-dependency-map.md:10-18`, decision 2026-10-29). The P0 money fixes are allowed to proceed as bug fixes. Everything else is design and **must not** be implemented from this TRD before Brief → Gate A → Freeze. Risk: requirements change after freeze and the TRD goes stale. Mitigation: freeze the TRD version with the PRD reconcile.

### 11.1 Blocking decisions (from the analyst / PM)

| ID | Question | Why it matters | Default in PRD |
|---|---|---|---|
| **OQ-A1** | ~~Where does the current-state analysis live? Workspace only, or `research/`?~~ **CLOSED (human ruling 2026-11-09): stays in the task WORKSPACE** — not `research/` and not `trd/` | Folder ownership (`trd/README.md`) | **Task workspace (CLOSED)** |
| **OQ-1** | ~~Production `JWT_REFRESH_EXPIRATION`: 24h or code default 7d?~~ **CLOSED (human ruling 2026-11-09): 24h — keep current production behaviour** (`.env.example:38`; `'7d'` is env-absent fallback only, C-5 resolved) | Source: `.env.example:38` | **24h (CLOSED)** |
| **OQ-2** | ~~Intended refresh lifetime for product: 7d or 24h?~~ **CLOSED (human ruling 2026-11-09): 24h** (same as OQ-1) | Same as OQ-1 (`.env.example:38`) | **24h (CLOSED)** |
| **OQ-3** | Is the owner also a `member` row? | Determines whether expiry deactivates the owner today (R-4) | **CLOSED v0.3 ([REV F-12]) from code: YES.** `createMemberOnRegister` (`member.service.ts:552`, `:583-591`) runs on `COMPANY_ROLES_CREATED` (`user.controller.ts:253`). `deactivateOrganizationMembers` therefore deactivates the owner today. Exclusion key: `member.user !== company.owner.userId` (X-D8). |
| **OQ-4** | Lincah IdP name and contract | Name collision with the shipping adapter (CF-10); P8 BACKLOG (PM 2026-11-09) | Assumed separate, no contract |
| **OQ-5** | **DECIDED 2026-11-05 (D2, human): gate first.** P2-N9 ships only after P5-N7 has landed. | §12.2 F-5 | Closed (ship order) |
| **OQ-6** | ~~Subscription route `/subscription` (PRD) vs `/settings/subscriptions/*` (code)~~ **CLOSED (human ruling 2026-11-09): keep the existing code route `/settings/subscriptions/*`.** No FE route migration, no `proxy.ts` route change. PRD `/subscription` is a PRD defect to be corrected PRD-side (flagged for PM). See CF-5. | — | **`/settings/subscriptions/*` (CLOSED)** |
| **OQ-7** | ~~SUPER_ADMIN ceiling bypass wording~~ **CLOSED (human ruling 2026-11-09): SUPER_ADMIN bypasses the member ceiling** (P3-N4) | Guard design (P3-N4) | **Bypass (CLOSED)** |
| **OQ-8** | **CLOSED 2026-11-05 (D3, human):** PRD dunning schedule (S3 FR-302, A-8) governs, amended 2026-11-06: H-3/H-0, grace +14, suspend +14. +10-day grace retired as target (migration item). | Gate behavior and reminder copy | Closed |
| **OQ-22a** | ~~S3 FR-302 +14 offset trigger undefined~~ **CLOSED (PM FINAL, 2026-11-06), amended 2026-11-06 (PM LOCKED):** `suspended` at +14 from due date is final; `terminated` removed; grace +14 (not +7). | S3 dunning config | Closed |
| **OQ-9** | ~~Single socket-disconnect owner for P1 and P5~~ **CLOSED (human ruling 2026-11-09): ONE shared socket-disconnect consumer for both P1 and P5** (X-D4); closed on "shared, not split", owning service named on the P1/P5 FR card | Avoid double build (X-D4) | **Shared, one consumer (CLOSED)** |
| **OQ-10** | Topup fix approach: conditional transition in a Mongo transaction (A, recommended) or pre-check (B) | P0 implementation choice (§6.4.1). Mongo transactions need a replica set | **CLOSED v0.3 ([REV F-02]):** 3-member replica set confirmed (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`); payment-service already uses transactions (`:306-307`, `:352-353`). Option A mandatory. |
| **OQ-11** | ~~Invalidate other sessions on email change~~ **CLOSED (human ruling 2026-11-09): YES — invalidate the user's other sessions** (consistent with OQ-P7-3/P7-4) | Security default | **Yes (CLOSED)** |
| **OQ-12** | ~~Accept one-time mass re-login at release~~ **CLOSED (human ruling 2026-11-09): YES, accepted; AND P1 ships in its own release, separate from gating** (consolidated §11.3 RI-6) | Release comms | **Yes; P1 released separately (CLOSED)** |
| **OQ-13** | ~~`businessCategory` 18 values plus Other: final list~~ **CLOSED (human ruling 2026-11-09): the PRD's 18 values plus `OTHER`** | Schema | **PRD 18 + Other (CLOSED)** |
| **OQ-14** | Plan prices and quotas (199k / 699k / 1.499k; members 2/3/5; add-on 99/149/199k) | Blocks S1 seed. Source is an image | **CLOSED (v0.2, 2026-11-05)**: names, base prices, add-on member prices LOCKED by PM 2026-11-04 (P4 v0.2 `P4:73, 181`; 00-MASTER §4 `:150`). MUV quotas 300/500/1000 PRD-fixed (S1 FR-102 `S1:76`). MUV-Q still open (below) |
| **OQ-NEW-A13** (v0.2) | MUV "unique visitor" dedup across channels | **CLOSED (v0.5, 2026-11-06): Rule A**; **follow-up CLOSED (v0.11, 2026-11-09): per PLATFORM, keyed by `platformId`** (identity `sender.referenceId`) (00-MASTER §5 A-13) | Counter input for FR-111/112 (now unblocked) |
| **A-13 follow-up** (v0.5; CLOSED v0.11) | MUV channel granularity: connected channel instance or platform type? | **CLOSED (human ruling 2026-11-09): per PLATFORM, key `platformId`** (ObjectId ref to `Platform`, resolved from `channel.platform`); not `channelId`, not `channelType`. Marker key, counter map (`perPlatformCount`) and index use `platformId`. One person on two WhatsApp accounts counts ONCE (LOWERS billed MUV). Rule A unchanged | §6.7.1b marker key and counter map key (consolidated TRD) |
| **OQ-NEW-A14** (v0.2; residual CLOSED v0.11) | Span-time behaviour on upgrade, mid-term cancel (downgrade part CLOSED 2026-11-06, LOCKED PM: no downgrade) | **CLOSED (v0.6, 2026-11-06, PM)**: rules in consolidated §6.7.1c (cancel: no refund/credit, access to period end; upgrade: prorata remaining days via `calculateProrata`). **Residual 'current period' detail CLOSED (human ruling 2026-11-09): `totalDays` = full paid span, not the transaction month; `calculateProrata` must take the span as input (GAP, §6.7.1c)** |
| **OQ-NEW-BC** (v0.2) | Broadcast flat Rp 100/msg or quota + overage | FR-108 | **CLOSED (v0.4, 2026-11-06)**: flat Rp 100/msg LOCKED by PM (00-MASTER §5 `:163`) |
| **OQ-NEW-MUVQ** (v0.2) | Basic MUV 300 = free 300: intended or artefact? | FR-102 / FR-111 Basic | **CLOSED (v0.4, 2026-11-06)**: Basic MUV quota 300 LOCKED as intended by PM (00-MASTER §5 `:164`) |
| **OQ-NEW-A2/A4** (v0.2) | Max member 100 same for all tiers (A2); channel start WA Web+1 all tiers (A4) | FR-107, FR-116 | **CLOSED (v0.8, PM 2026-11-06): confirmed as written** (S1 §11.4 `S1:184-188`) |
| **OQ-15** | ~~Does the owner count toward quota?~~ **CLOSED (human ruling 2026-11-09): NO — owner does not count.** Quota math: Basic quota 2 = owner + 2 members; Pro = owner + 3; Business = owner + 5 | Quota math (money/limit path) | **No, outside owner (CLOSED)** |
| **OQ-16** | ~~Forced re-login acceptable for refresh hashing~~ **CLOSED (human ruling 2026-11-09): YES** (see OQ-12; lands in the separate P1 release, consolidated §11.3 RI-6) | Release | **Yes (CLOSED)** |
| **OQ-17** | Migration policy for existing subscribers: remap plus grandfather | Money and access (S5) | **CLOSED (v0.8, PM 2026-11-06): remap + grandfather** (ASSUMED removed). Over-quota detail CLOSED v0.16 (OQ-S5-2 / OQ-A4, row below). **Mapping table BLOCKED on OQ-S5-1 (PM 2026-11-10, synced from consolidated v0.22):** policy LOCKED; table not drafted, no mapping invented |
| **OQ-S5-2 / OQ-A4** | ~~Over-quota reconcile at migration: grace vs grandfathered quota (PRD A-4)~~ | Money and access (S5 FR-505) | **CLOSED (human ruling 2026-11-09).** 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then block identical to `suspended` (D-P5-1; owner to `/settings/subscriptions/*`, OQ-6). Excess charged manually, recorded as a normal invoice injected by hand; included on resubscribe with a notice; vouchers never reduce it (OQ-S6-5). Fresh start governs the subscription, not the debt. Cross-refs: OQ-17, OQ-S6-5, OQ-6, D-P5-1. Design: S slice §4.5. **PM ruling 2026-11-09:** SUPER_ADMIN-only injection; append-only audit row ([REV F-11]). |
| **OQ-18** | ~~Refresh reuse grace window (X-D6), e.g. 10 to 30 seconds~~ **CLOSED (human ruling 2026-11-09): 30 seconds** (X-D6 multi-tab window) | False-positive risk | **30s (CLOSED)** |
| **OQ-19** | ~~Subscription claim staleness: accept ≤15m for FE `proxy.ts`~~ **CLOSED (human ruling 2026-11-09): ≤15 minutes for the FE claim,** real enforcement via the Redis gate (X-D2); does not weaken fail-closed §6.5.1 ([REV F-13]) | Architecture | **≤15m FE claim, Redis enforces (CLOSED)** |
| **OQ-20** | ~~Orchestrator of complete-registration (gateway vs auth-service)~~ **CLOSED (human ruling 2026-11-09): the GATEWAY orchestrates** (§6.2.2) | §6.2.2 | **Gateway (CLOSED)** |
| **OQ-21** | ~~Pending-payment TTL value and cron schedule (P4-N3)~~ **CLOSED (human ruling 2026-11-09): TTL = 24h, sweep cron = every 15 min,** config under `payment.*` via ConfigService (F-19 precedent). A `Pending` payment older than 24h is swept to Expired; the sweeper releases any reserved slot (e.g. PENDING voucher redemption via `VoucherService.releasePendingRedemptions`). See consolidated §6.4.4 / P4-N3 | Config `payment.*` | **TTL 24h, cron every 15 min (CLOSED)** |
| **OQ-22** | Dunning / grace numbers: grace +14 (features active), suspend +14 from due date, final (PM LOCKED 2026-11-06). No +30, no `terminated`. | S3 | A-8 |
| **OQ-23** | Is a never-subscribed tenant allowed to invite members before paying (OQ-P3-5)? | Member gating | **DECIDED (v0.4, 2026-11-06, PM): NO.** Invite requires an ACTIVE subscription |

### 11.2 Existing PRD open questions still open

OQ-P1-1 CLOSED (v0.4, 2026-11-06, PM: idle 30m / absolute 8h), OQ-P3-1 (member fullName, PRD default yes), OQ-P3-2 (perm split invite vs assign), OQ-P4-1 (APIBayar inquiry endpoint; RESOLVED-BY-CODE, PM 2026-11-09), OQ-P5-1 (copy and gate point), OQ-P6-1 (B2C active during KYB), OQ-P7-1 (= OQ-11, **CLOSED 2026-11-09**: invalidate other sessions), OQ-P8-1 (Lincah contract, = F-1; BACKLOG, PM 2026-11-09). A-1..A-11 in S-PRD appendices (mapped above).

### Open questions for this phase (Foundation)

Foundation-specific items, raised by this pass:

1. **FQ-00-1 (Eng Lead)**: Sign-off on X-D1..X-D11 is pending. No backend or frontend card may cite an X-D item as settled until sign-off is recorded.
2. **FQ-00-2 (Analyst)**: Which phase file owns the consolidated §10 acceptance table after the split? Proposed: each phase file owns its own rows; the README index holds the coverage check.
3. **FQ-00-3 (Analyst)**: Is `prd/new-auth-flow/subscribtion-new/` the correct folder name for the subscription sub-PRDs? The folder exists under that spelling. Keep it as-is; the typo is not to be corrected silently.
4. **FQ-00-4 (Eng Lead)**: Commit pin. `backend/` HEAD is `feat/3973-wa-web-multi-library` at `1017b2ea913f3a2b946942e21c300e181bc17f15`. The TRD was grounded on that checkout (CF-11). Confirm the target branch before S2 cards (S1 A-5 asks for prod-2.8.1 re-verification).
5. **FQ-00-5 (Analyst)**: Phase file naming. Three phase TRDs already exist as `trd-P1-login-session-lifecycle.md`, `trd-P2-register-email-first.md`, `trd-P3-register-member-owner-ceiling.md` (written by another task, not reviewed in this pass). The planned names for the rest use `trd-NN-<slug>.md`. Decide one convention before phases 04..09 are written. Listed in `phases/README.md`.

---

## 12. PRD vs code gaps, conflicts, and infeasibility

### 12.1 Conflicts (PRD or analysis wrong, evidence)

| ID | Conflict | Evidence | Action |
|---|---|---|---|
| **CF-1** | P1-N3 / R-3: "refresh cuts session to 1 day and logs users out". Gateway enforcement uses Redis (session TTL `ONE_WEEK`, refreshed each update). The real defect is the DB `expiresAt` unit | §2.1 C-1, C-2 | Correct P1-N3 wording. Keep the fix. The real daily re-login is the 24h refresh-JWT lifetime (OQ-1/OQ-2 CLOSED, `.env.example:38`), not this bug |
| **CF-2** | P2-N9 / D-P2-1 vs index batch order: non-custom skips approval (batch 1) before gating (batch 4). Without P5-N7, a non-custom user enters the app unpaid | `P5 §2.2 P5-N7`, `00-index §3.1` | Ship-order coupling (F-5) |
| **CF-3** | Subscription status enum: S3 needs `past_due, suspended` (`downgrade_scheduled` and `terminated` removed 2026-11-06, LOCKED PM); runtime has `ACTIVE, INACTIVE, CANCELLED, EXPIRED, PENDING, SCHEDULED` | `subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | Decide mapping for the remaining states (OQ-NEW-3 closed as moot for `downgrade_scheduled`, §6.5.3) |
| **CF-4** | Dunning / grace: PRD S3 H-3/H-0, grace +14, suspend +14 vs code +10d grace. `suspended` at +14 is final; `terminated` removed (2026-11-06). | `subscription-expiry.processor.ts` header, P5 R5-1 | **Resolved D3 (OQ-8):** PRD governs; code is a migration item |
| **CF-5** | Route `/subscription` (PRD) vs `/settings/subscriptions/*` (code) | `proxy.ts:101-102` [UNVERIFIED (not re-checked)] region, analysis §3.1 | **RESOLVED (OQ-6 CLOSED 2026-11-09) in favour of the code: keep `/settings/subscriptions/*`.** No FE/`proxy.ts` route change. PRD `/subscription` is a PRD defect to be corrected PRD-side (flagged for PM). |
| **CF-6** | Owner role code: PRD says owner member role is ADMIN; enum has no OWNER | P5 §12.5 note | Consistent; X-D8 |
| **CF-7** | Register throttle comment says 5/min; value is 100/min. Same drift on login: `auth.controller.ts:92` [UNVERIFIED (not re-checked)] docstring and `:104` comment say 5/min, value is 100 | `auth.controller.ts:92 [UNVERIFIED (not re-checked)],104,139`, `libs/common/src/lib/constants/base.constant.ts:44-45` [UNVERIFIED (not re-checked)] (source cited `auth-service` for this constant; corrected in this pass) | Fix comments; per-route throttles (X-D11) |
| **CF-8** | Topup citation `wallet.service.ts:30-39` [UNVERIFIED (not re-checked)] (parent) and `:459-498` (S4) vs actual `:459-510`, credit at `:488-496` | §2.1 C-4 | Use actual lines in cards |
| **CF-9** | Refresh TTL: env 24h vs code fallback `'7d'` | `.env.example:38`, `jwt-token.service.ts:48` [UNVERIFIED (not re-checked)] | **RESOLVED (OQ-1/OQ-2 CLOSED 2026-11-09): prod = 24h** (`.env.example:38`); `'7d'` is fallback only. |
| **CF-10** | `Lincah` name used for an existing shipping adapter | `ticket-service/.../lincah.adapter.ts` | OQ-4 |
| **CF-11** | S1 A-5 says C-1/C-2 `ownerCompanyId` and `features[]` "re-check prod-2.8.1". This pass verified only the checked-out branch (`backend/` HEAD `1017b2ea`, branch `feat/3973-wa-web-multi-library`) | `package-pricing.schema.ts` | Re-verify on prod-2.8.1 before S2 cards |
| **CF-12** (new, this pass) | C-2 refresh line: `app.controller.ts:923` [UNVERIFIED (not re-checked)] has inline comment `// One Week` on a `CacheTTLEnum.ONE_DAY` value | `app.controller.ts:923` [UNVERIFIED (not re-checked)] ✔ | Fix comment with the X-D1 change |
| **CF-13** (new, this pass) | Subscription sub-PRD folder path: the PRD index references `subscribtion-new/` under `prd/new-auth-flow/` (correct); the Foundation task brief referenced `prd/subscribtion-new/` (wrong) | Folder listing | Use `prd/new-auth-flow/subscribtion-new/` |

### 12.2 Infeasible or blocked (scope revision for the analyst)

| ID | Item | Why it is not buildable as written | Requested action |
|---|---|---|---|
| **F-1** | **P8 Lincah OAuth** (P0 in PRD) | No IdP contract (client id, authorize and token URLs, userinfo, `email_verified` field). Only a shipping integration with the same name exists | **BACKLOG (PM 2026-11-09, ASSUMPTION, owner PM).** Re-activation trigger: Lincah contract received. TRD holds placeholder §6.8 only |
| **F-2** | **P4-N2 APIBayar status inquiry** | Unknown whether APIBayar exposes an inquiry endpoint (OQ-P4-1) | **ASSUMED (PM 2026-11-09): no status-inquiry endpoint.** Verified: the only outbound APIBayar call is `POST {baseUrl}/widget/token/server` (`gateway.service.ts:34`). Design = P4-N3 TTL fallback. Note: the P4-N3 sweep is not yet built (no pending-expiry `@Cron` in payment-service). Re-verify when APIBayar publishes an inquiry endpoint |
| **F-3** | **S4 FR-401 broadcast reserve-then-deduct** | Wallet atomic deduct exists (`wallet.repository.ts:106-120` [UNVERIFIED (not re-checked)]). The reserve state machine in broadcast-service is not verified and touches the broadcast hot path (NFR-001) | Size after reading broadcast cost path (analyst), benchmark before ship |
| **F-4** | **S4 FR-403 / NFR-003 webhook HMAC** | Requires APIBayar to publish a signature scheme. Only a static secret exists (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]) | **ASSUMED (PM 2026-11-09): current static-secret design accepted for now.** Residual R-6: (a) no body signature, so a leaked secret allows forged webhooks; (b) plain `!==` compare at `webhook-payment.guard.ts:28`, not timing-safe. Re-verify when APIBayar confirms a signing scheme or the rotation policy changes |
| **F-5** | **D-P2-1 (non-custom skip approval) before P5-N7** | Without the never-subscribed gate, approved users enter the app unpaid (P5 §2.2 P5-N7; R-5 critical). Index orders P2 before P5 | **DECIDED 2026-11-05 (D2, human): gate first.** P2-N9 ships only after P5-N7 is live, behind a feature flag. |
| **F-6** | **P1-N9 idle and absolute timeout** | Numbers fixed (OQ-P1-1) | **CLOSED v0.4 (2026-11-06, PM):** idle 30m, absolute 8h |
| **F-7** | **P2-N8 businessCategory** | ~~Enum values not final (OQ-13)~~ **RESOLVED (OQ-13 CLOSED 2026-11-09): the PRD's 18 values + `OTHER`** | PM (closed) |
| **F-8** | **P4-N9 / S1 prices** | Source is an image; ASSUMED (OQ-14) | PM to confirm before seed |
| **F-9** | **FR-404 per-channel delivered table** | Channel terminal-status code not verified | Analyst to derive from code before ship |
| **F-10** (v0.2) | **MUV dedup (A-13, RESOLVED Rule A v0.5; follow-up CLOSED v0.11 per platform) and span-time transitions (A-14, CLOSED v0.6; residual CLOSED v0.11)** | Mid-term rules locked; MUV keyed on `platformId`; `calculateProrata` span-input GAP recorded | A-13 follow-up and A-14 residual CLOSED. Remaining engineering item: refactor `calculateProrata` to take the span as input (GAP). Seams in place |
| **F-11** (v0.2) | **Lincah OAuth, APIBayar inquiry, APIBayar HMAC, D-P2-1 vs P5-N7** | PRD roll 2026-11-04 did not answer them (00-MASTER §5 `:165-166`) | Remain blockers, dated 2026-11-05 |
| **CF-14** (v0.2) | `design-spec-subscription-inapp.md` v1.4 `:24-30`: Upgrade, Invoice & Billing, Dunning/Suspend are "rebuild candidates, design not in canvas" (v0.7: "Upgrade/Downgrade" → "Upgrade", no-downgrade LOCKED). S3 FR-301..307 require in-app dunning and suspend UI | P5/S3 surfaces | Flag. Design card needed |
| **CF-15** (v0.2) | TRD tier names were `Flow/Connect/Command`; PRD LOCKED `Basic/Pro/Business/Custom` (00-MASTER §4 `:150`) | All TRD tier references | Resolved in v0.2 |

### 12.3 Gaps (PRD requirement not in code, feasible)

Listed in §10 (full TRD) with status "Designed". Biggest effort items: P5 gating (all layers), P3 ceiling and reconcile, P2 `complete-registration` with cross-service orchestration, S2 schema plus resolver, S5 migration tooling.

### 12.4 Risks (TRD level)

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| R-JWT | Subscription claim staleness up to 15m | Medium | X-D2 session-cache enforcement; ≤15m FE-claim staleness accepted (OQ-19 CLOSED 2026-11-09); fail-closed §6.5.1 [REV F-13] unchanged |
| R-REUSE | False-positive reuse revoke on multi-tab refresh | High (UX lockout) | 30 s grace window (OQ-18 CLOSED 2026-11-09) |
| R-EXP | DB `expiresAt` unit bug; `DATE_NOW` stale after restart | High (silent no-op) | X-D1, test C-2 and C-3 |
| R-MONEY | Topup double-credit live | **P0** | §6.4.1 first |
| R-OWNER | Owner deactivated on expiry today | High | §6.5.2 |
| R-ENUM | Email enumeration | Medium | X-D10 |
| R-EMAILBOMB | Unthrottled resend | Medium | X-D11 |
| R-HASH | Plaintext refresh tokens in DB | High | X-D5 plus §7.3 |
| R-GOV | PRE-BRIEF bypass (GOV-1) | High (process) | Freeze before build |

---

## Appendix A — Evidence index (key citations)

| Claim | Citation | Status |
|---|---|---|
| Refresh validates session only | `backend/apps/auth-service/src/app/strategies/refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] | ✔ |
| Session expiry unit bug | `backend/apps/auth-service/src/app/app.controller.ts:814` [UNVERIFIED (not re-checked)], `:923`; `backend/libs/cache/src/lib/enums/cache.enum.ts:32-33` [UNVERIFIED (not re-checked)]; `backend/libs/cache/src/lib/services/cache.service.ts:84` [UNVERIFIED (not re-checked)] | ✔ |
| Session Redis TTL one week | `backend/apps/auth-service/src/app/services/session.service.ts:255` [UNVERIFIED (not re-checked)], `:92-93` | P (not re-read this pass) |
| Gateway per-request check | `backend/apps/api-gateway/src/strategies/jwt.strategy.ts:57-90` [UNVERIFIED (not re-checked)] | ✔ (lines per source; not re-read this pass) |
| Plaintext refresh | `backend/apps/auth-service/src/app/schemas/session.schema.ts:45` [UNVERIFIED (not re-checked)] | ✔ |
| DATE_NOW constant | `backend/libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)]; `session.repository.ts:27-30` [UNVERIFIED (not re-checked)] | ✔ |
| Lockout 5 / 15 | `backend/apps/auth-service/src/app/constants/base.constant.ts:13-15` [UNVERIFIED (not re-checked)] | ✔ |
| Enumeration oracle | `backend/apps/auth-service/src/app/app.service.ts:514-540` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| Owner WAITING_APPROVAL | `backend/apps/auth-service/src/app/app.controller.ts:504-511` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| COMPANY_REGISTERED emit | `backend/apps/company-service/src/app/services/company.service.ts:400-406` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| FE blank branch | `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx:19 [UNVERIFIED (not re-checked)],40` | ✔ (lines per source) |
| Topup double-credit | `backend/apps/payment-service/src/app/services/wallet.service.ts:459-510` [UNVERIFIED (not re-checked)] (guard `:472-477`, credit `:488-496`) | ✔ |
| updateToken `$inc` | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:81-91` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| Atomic deduct | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:106-120` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| Webhook static secret | `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)] | ✔ |
| Expiry deactivates all | `backend/apps/people-service/src/app/services/member.service.ts:1378-1410` [UNVERIFIED (not re-checked)]; `member.repository.ts:674-676` [UNVERIFIED (not re-checked)]; `backend/apps/auth-service/src/app/app.controller.ts:696-716` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription enum | `backend/apps/payment-service/src/app/constants/subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | ✔ |
| Gateway RMQ precedent | `backend/apps/api-gateway/src/websocket/controllers/channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] | ✔ |
| API-key guard | `backend/apps/api-gateway/src/guards/api-key.guard.ts:83-106` (cache hit returns at `:88-91` before `validateApiToken`, [REV F-01]) | ✔ (re-read v0.3) |
| Manual expire RBAC | `backend/apps/api-gateway/src/app/payment/payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| Topup referenceId unique | `backend/apps/payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)] | ✔ (lines per source) |
| Refresh TTL env | `backend/.env.example:38` | ✔ |
| Throttle constants | `backend/libs/common/src/lib/constants/base.constant.ts:44-45` [UNVERIFIED (not re-checked)] | ✔ (added this pass) |

---

## Appendix B — Handoff to backend and frontend cards

The orchestrator should stamp the **shared decisions** below into both backend and frontend card bodies (implementers cannot see each other's cards). No card may start before the governance gate (§11.0).

**Shared decisions (stamp into both):**

1. Email is normalized to lowercase and trimmed everywhere (`auth`, `member`, `session`).
2. Session source of truth: Redis `SESSION:{sid}`; JWT carries `sid`, `sub`, `companyId`, `organizationId`, `role`, and `subscriptionStatus` (display only).
3. Owner identity: `company.owner.userId` only. Never infer owner from role code.
4. Events: `subscription.activated`, `subscription.expired`, `user.deactivated` (existing); `session.terminated`, `subscription.reactivated`, `registration.completed`, `email.change.confirmed` (new). Idempotent consumers.
5. Error codes: `OWNER_CEILING_EXCEEDED`, `ROLE_NOT_ASSIGNABLE`, `SUBSCRIPTION_REQUIRED`, `FEATURE_NOT_ENABLED`, `EXISTING_USER` (existing), `BUSINESS_CATEGORY_OTHER_REQUIRED`, `CUSTOM_ALREADY_EXISTS`, `TOKEN_EXPIRED`, `TOKEN_INVALID`.
6. Naming: runtime package names `Basic`, `Pro`, `Business`, `Custom` (locked, PM 2026-11-04; P4 v0.2 P4-N9 `P4:73`). External IdP name is OQ-4 (do not use "Lincah" in code identifiers until decided).
7. (v0.2) MUV counter and overage: `muv_usage_counter`, `muv_visitor_marker`, `billing_arrears_line` (§7.1). Key `muv-overage:{companyId}:{periodKey}`. Overage is a next-period line-item, never a wallet deduct (S4 FR-405).
8. (v0.2) Span-time units `{1: 1, 6: 5, 12: 10}`, PPN on net (S6 FR-609). Add-on lines `isAddon:true`, `type` in `{member, channel-open, channel-akun}` (S6 FR-610).
9. Rate limits: per-route `@Throttle` only (X-D11). No inline comments that state a different value (CF-7).
10. (v0.13) Subscription route: the subscription area is **`/settings/subscriptions/*`** (OQ-6 CLOSED 2026-11-09, code wins). Wherever this TRD set, its diagrams or the PRD say `/subscription` (gate redirect target, route-lock allow-list, post-register redirect), read it as `/settings/subscriptions/*`. No FE route migration and no `proxy.ts` route rename.
11. (v0.13) Session timing: refresh lifetime **24h** (`.env.example:38`, OQ-1/OQ-2 CLOSED); session `expiresAt` window and [REV F-20] key-retirement / legacy-revoke window = 24h; refresh-reuse grace window **30 s** (OQ-18); FE subscription-claim staleness ≤15 min, Redis-enforced (OQ-19).
12. (v0.13) Release sequencing (§11.3 RI-6): the P1 session-lifecycle release (refresh hashing, reuse detection, `expiresAt` fix, email normalization) is its OWN release with an accepted one-time mass re-login; it MUST NOT be bundled with the subscription-gating release (P5), which keeps RI-4 (no forced logout).
13. (v0.13) Member quota excludes the owner (OQ-15): Basic quota 2 = owner + 2 members; Pro = owner + 3; Business = owner + 5.

**Backend card split (proposed, all blocked on gate):**

- BE-1 Money: topup idempotency (§6.4.1). Ship first, P0.
- BE-2 Session: `expiresAt` unit fix, `DATE_NOW` removal, refresh hashing, reuse detection, session list and terminate (§6.1).
- BE-3 RBAC: owner ceiling guard, reconcile, `ReactivateOrganizationMembers` (§6.3, §6.5.2).
- BE-4 Register: `StartEmailRegistration`, `CompleteRegistration`, email normalization, anti-enumeration (§6.2).
- BE-5 Gating: subscription state in session cache, API-key and WS checks, expiry owner exclusion, invalidation consumer (§6.5).
- BE-6 Catalog and custom: schema fields, resolver, provisioning, S3 enum mapping (§6.7, §6.5.3).
- BE-7 Migration tooling (§7).
- BE-8 Billing contract and broadcast reserve (blocked on F-3).

**Frontend card split (proposed):**

- FE-1 `ManageOnboardingPage` REJECTED and APPROVED (P0, §6.6.3).
- FE-2 `proxy.ts` subscription redirect and gate (§6.11).
- FE-3 Register screens (email-only, generic success, D3 form) (§6.2).
- FE-4 Session management UI and socket `session.terminated` handling (§6.1, §6.11).
- FE-5 Subscription pages, pricing cards, launcher D5 (§6.4.5, §6.11).
- FE-6 Custom mode entry and CS gate (§6.6.1).

**Frontend rule reminders for FE cards (from `.claude/rules/frontend-*.md`):** server state only through TanStack Query (no raw `useEffect` fetch); all protected calls through `useAxiosPrivateApi()`; all user-facing text through next-intl (`en` and `id`, default `id`); query keys from constants; socket via `initializeSocket` and `use-socket-connection`.

**Backend rule reminders for BE cards (from `.claude/rules/backend-*.md`):** `api-gateway` is HTTP-only (no gRPC server); every tenant query scoped by `companyId` (+ `organizationId`); typed `Grpc*Exception` with `internalCode`; gRPC clients extracted in `onModuleInit()`; proto change → `npm run generate-proto-types`; repositories are the only Mongoose layer.

**Cross-dependencies that must be explicit in both sides:**

- FE-2 depends on BE-5 claim and on the session subscription field.
- FE-3 depends on BE-4 endpoints and proto regeneration (`npm run generate-proto-types`).
- FE-1 is independent (bug fix).
- BE-5 socket invalidation depends on BE-2 `session.terminated` event.
- D-P2-1 release (BE-4 APPROVED path) must be feature-flagged behind BE-5 P5-N7 (F-5).
- (v0.13, RI-6) BE-2 session changes ship in a release of their own; BE-5 gating ships in a different, non-coinciding release. Do not cut one card or one release that bundles BE-2 with BE-5. FE-4 (session UI) travels with BE-2; FE-2 (gate) travels with BE-5.

---

*End of Phase 00 Foundation TRD (v0.1, Draft). No code, migration, or config was produced by this document. All "Designed" statuses are design intent, not implementation. Source (consolidated TRD v0.1) was not edited.*
