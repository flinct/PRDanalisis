# TRD — Phase P5 + S3: Subscription gating and lifecycle

**Artifact type**: Technical Requirement Document, phase slice (extracted from the consolidated TRD)
**Phase**: P5 (auth gating, `subscription-expiry` route lock) + S3 (subscription lifecycle state machine)
**Version**: v0.10
**Status**: Draft — NOT frozen. PRE-BRIEF (GOV-1). Do not start implementation cards until Brief → Gate A → Freeze is complete.
**Date (Asia/Jakarta)**: 2026-11-09
**Author**: Technical Analyst (`tech-analist-coder`)
**Engineering Lead**: Naftal Yunior (per PRD)
**Source section (consolidated TRD)**: `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` lines 603–685 (§6.5), line 963–965 (§9.5 gating row), line 278–285 (§5 X-D2, X-D3, X-D4). Consolidated TRD is read-only for this slice.
**Parent PRD**: [`prd/new-auth-flow/P5-subscription-gating.md`](../../../../prd/new-auth-flow/P5-subscription-gating.md) (v0.1, 2026-10-29), with S3 [`prd/new-auth-flow/subscribtion-new/S3-lifecycle.md`](../../../../prd/new-auth-flow/subscribtion-new/S3-lifecycle.md) (v0.1, 2026-10-29) as the canonical lifecycle source.

> Verification legend (same as consolidated TRD): ✔ verified against source in this pass, ◐ partially verified, P taken from PRD / parent analysis, ✖ not verified (assumption). When code and this document disagree, **the code wins — fix this file.**

**Revision (v0.10, 2026-11-09):** OQ-S5-2 / OQ-A4 CLOSED (human ruling 2026-11-09; docs only). The over-quota block at migration reuses `suspended` (§2.5.1, no new state). Fresh start governs the subscription, not the debt: unpaid invoices survive reactivation (§2.5.1, §2.5 diagram). No security finding closed. **Prev (v0.9, 2026-11-09):** final PM batch CLOSED (docs only, human rulings 2026-11-09): OQ-9 (ONE shared socket-disconnect consumer for both P1 and P5 — X-D4; decided "shared, not split", owning service named on the FR card) and OQ-19 (accept subscription-claim staleness ≤15 minutes for the FE `proxy.ts`, with real enforcement via the Redis gate X-D2; does not weaken the fail-closed §6.5.1 / [REV F-13] rule). Route: OQ-6 CLOSED 2026-11-09 — `/subscription` in this file means the existing `/settings/subscriptions/*` area (no route rename). Release: this gating release must not coincide with the P1 session release (consolidated §11.3 RI-6), so RI-4 stays true. No security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.10 | 2026-11-09 | OQ-S5-2 / OQ-A4 CLOSED (human ruling 2026-11-09; docs only): §2.5.1 states the over-quota block reuses `suspended` (one gate path) and that fresh start governs the subscription, not the debt; §2.5 diagram qualified. Full list: `trd/new-auth-flow/CHANGELOG-v0.16.md` |
| v0.8 | 2026-11-09 | OQ-R1 CLOSED (human ruling 2026-11-09): RI-4 governs. No forced logout at rollout for existing `suspended` tenants; the owner-only rule and member login block apply at the NEXT status change. RI-1 member clause ("blocked from login NOW at rollout") overridden. §2.5 suspended bullet and new §2.5.1 rollout note updated. Gate behaviour, route lock and D-P5-1 mechanics unchanged. Full list: `trd/new-auth-flow/CHANGELOG-v0.10.md` |
| v0.7 | 2026-11-06 | LOCKED PM (2026-11-06): `terminated` removed from §2.5 enum, state diagram and mapping; `suspended` is the final state. Grace +14 (not +7); suspend +14 from due date. Suspended = owner-only login, members force-logged-out (D-P5-1). Reactivation = NEW subscription (fresh start; [v0.10 note: unpaid invoices survive, §2.5.1]). Gate behaviour unchanged. Release impact in consolidated TRD §11.3. Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md` |
| v0.6 | 2026-11-06 | Batch-2 PM answers synced (docs only). OQ-P5-2 CLOSED: different grace banner copy, "bayar dalam N hari". OQ-P5-3 CLOSED: gate cache TTL 60 s plus event refresh. Dunning +14 = `suspended`, +30 = `terminated` from due date (OQ-22a, already in §2.5.4). Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.5 | 2026-11-06 | LOCKED PM no downgrade package (upgrade only): `downgrade_scheduled` removed from §2.5 enum, state diagram, mapping table and §5.4 shared decision; FR-308 and A-10 removed (§2.5.3 struck); OQ-NEW-3 closed as moot; CF-12 wording "Upgrade/Downgrade" → "Upgrade". OQ-22a CLOSED (PM FINAL): `suspended` at +14 from due date, `terminated` at +30 from due date (§2.5.4, state diagram, §4 OQ table). Full list: `trd/new-auth-flow/CHANGELOG-v0.7.md` |
| v0.2 | 2026-11-05 | Metadata and cross-link to 00-MASTER v0.1. S3 sources at v0.1 (unchanged on disk). §2.5 note: design-spec-subscription-inapp v1.3 (`:24-30`) lists Dunning/Suspend UI as a rebuild candidate, conflicting with S3 FR-301..307 (flagged CF-12, not redesigned). §5.4 names Basic/Pro/Business. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |

---

## 0. Scope of this slice

Covers the subscription gate at every entry point (FE `proxy.ts`, REST JWT, REST API-key, WebSocket), the owner-vs-member rule on expiry (D-P5-1, locked by PM), the S3 subscription state machine and dunning schedule, the pre-expiry banner, and the cross-cutting event and socket decisions this phase consumes (X-D2, X-D3, X-D4).

Out of scope for this slice: money path and topup (P4 / S4), catalog and custom snapshot (S1 / S2), custom mode (P6), session hardening beyond the shared socket consumer (P1). Those are referenced where they touch P5.

---

## 1. Traceability (PRD requirement → this document)

| PRD req | Summary | Section here | Status |
|---|---|---|---|
| P5-N1 (G5-a) | FE `handleSubscriptionRedirect`, non-ACTIVE → `/subscription` | §2.1, §3.1 | Designed |
| P5-N2 (G5-b) | Subscription state in JWT claim (`subscriptionStatus`, endDate, plan) | §2.1, §3.2, X-D2 | Designed |
| P5-N3 (G5-e/X3) | Expired: gate per userId (owner skipped, member deactivated) | §2.2, D-P5-1 | Designed |
| P5-N4 (G5-f) | Keep `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` | §2.2 | Designed |
| P5-N5 (G5-g) | Member reactivation on subscription return (`ReactivateOrganizationMembers`) | §2.2, §3.4 | Designed (new RPC) |
| P5-N6 (G2) | Pre-expiry banner H-10 | §2.3 | Designed |
| P5-N7 (G6) | Never-subscribed gate → `/subscription`, distinct copy | §2.1 | Designed; **must precede P2-N9** (see §5 Handoff, CF-2 / F-5) |
| P5-N8 (G5-h/X2) | API-key guard subscription check | §2.1, §3.3 | Designed |
| P5-N9 | WS API-key path subscription check | §2.1, §3.3 | Designed |
| P5-N10 | Socket disconnect on invalidation (shared with P1-N11) | X-D4, §2.1 | Designed |
| P5-N11 | Reminder/comeback copy aligned to new expiry semantics | §2.3 | Designed; copy is OQ-P5-1 |
| P5-N12 (G5-j) | Zero-perf: guard reads cache, not DB | §2.1, X-D2 | Designed |
| R5-1 | Grace 10 days = ACTIVE (protected) | §2.4 | Protected |
| R5-2 | `SessionInvalidationReasonEnum.SUBSCRIPTION_EXPIRED` + FE toast (protected) | §2.2 | Protected |
| R5-3 | Status enum ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING (protected) | §2.4 | Protected |
| R5-4 | Reminder schedule pre-expiry (protected) | §2.3 | Protected |
| R5-5 | 3 other `deactivateAuthByUserId` paths still block login (protected) | §2.4 | Protected |
| S3 FR-301 | Explicit status enum and transitions | §2.5 | Designed; gap on 3 states |
| S3 FR-302 | Dunning schedule | §2.5.4 | ASSUMED (OQ-8 / OQ-22) |
| S3 FR-303 | `suspended` blocks features; reuse P5 route lock | §2.5.1 | Designed |
| S3 FR-304..307 | Cancel, manual-expire, auto-renewal, grace | §2.5 | Out of this slice unless noted; see §4. (FR-308 downgrade timing removed 2026-11-06.) |
| D-P5-1 | Owner stays, members force-logout (LOCKED, PM 2026-10-29) | §2.2 | Locked |
| X-D2 | Subscription state in Redis session plus JWT claim | §4 | OQ-19 CLOSED 2026-11-09 (≤15m FE claim, Redis enforces) |
| X-D3 | RabbitMQ is the only cross-service propagation; idempotent consumers | §4 | Proposed |
| X-D4 | One socket invalidation consumer for P1 and P5 | §4 | OQ-9 CLOSED 2026-11-09 (shared, one consumer) |
| X-D8 | Owner identity = `company.owner.userId` | §2.2 | Proposed |

---

## 2. Detailed design

### 2.1 Enforcement layers (no leak) — §6.5.1

| Layer | Mechanism | Source of truth | Latency budget |
|---|---|---|---|
| FE `proxy.ts` | Redirect non-ACTIVE to `/subscription` (P5-N1) | JWT claim `subscriptionStatus` (P5-N2) | Up to 15m stale; refresh-on-transition via event |
| REST JWT | `jwt.strategy.ts` reads `SUBSCRIPTION:{companyId}` or `SESSION` cache (X-D2) and rejects with `SUBSCRIPTION_REQUIRED` | Redis | ~0 DB |
| REST API-key | `api-key.guard.ts:83-106` (verified in review t_7cf38a6b): a cache hit on `API_KEY:{key}` returns `true` at `:88-91` before `validateApiToken` at `:93`. **[REV F-01, CRITICAL]** The subscription check (P5-N8) runs on **both** branches: before the cache-hit `return true`, and after `validateApiToken` on the miss path. A check placed only after `validateApiToken` is never reached by a cached key and would leave a bypass for every expired company until the `API_KEY:*` entry expires. Residual risk: the `API_KEY:*` entry TTL (`session.service.ts:194`) is not the authority; `SUBSCRIPTION:{companyId}` is. | Redis company subscription key | ~0 DB |
| WS | `ws-auth.guard.ts` API_KEY path rejects (P5-N9); WS invalidation consumer (X-D4) disconnects on `subscription.expired` | Redis + RMQ | Immediate on event |
| **Miss / Redis error (all layers)** | **[REV F-13]** Fail-closed. On a `SUBSCRIPTION:{companyId}` miss, read the source of truth (payment-service gRPC) once and repopulate; if that fails, or Redis errors, **deny** with `SUBSCRIPTION_REQUIRED`. Never default-allow. Metric `subscription_gate_blocked_total{reason="cache_unavailable"}`. Single TTL: **60 s** plus event refresh (same value as OQ-P5-3 and consolidated §8.3). | Redis, fallback payment-service | one gRPC on miss |

Verified as-is (code wins):

- `backend/apps/api-gateway/src/strategies/jwt.strategy.ts:55-68` [UNVERIFIED (not re-checked)] ✔ — session read by `CacheKeyPrefixEnum.SESSION:{sessionId}`; no subscription check. (Consolidated TRD cites `jwt.strategy.ts:64` [UNVERIFIED (not re-checked)]; the file lives under `strategies/`, not `auth/`.)
- `backend/apps/api-gateway/src/guards/api-key.guard.ts:83-106` ✔ (re-read) — cache hit returns at `:88-91` before `validateApiToken` (`:93`); no subscription or company-status check on either branch (P5-N8 is net-new and must cover both, [REV F-01]).
- `backend/apps/api-gateway/src/guards/ws-auth.guard.ts:100` [UNVERIFIED (not re-checked)] ✔ — `AuthorizationTypeEnum.API_KEY` branch; no subscription check.
- `backend/apps/api-gateway/src/websocket/services/auth.service.ts:172` [UNVERIFIED (not re-checked)] ✔ — `client.join(SocketEventEnum.PREFIX_USER + user.id)`. Room exists.
- `backend/apps/api-gateway/src/websocket/controllers/` ✔ — contains `channel-emit`, `conversation-emit`, `notification-emit`, `ticket-emit` only. **No invalidation consumer yet** (P5-N10 / P1-N11 net-new).
- `frontend/apps/omnichannel/proxy.ts:455-487` [UNVERIFIED (not re-checked)] ✔ — `firstRedirect` chain has no subscription handler. Chain is auth, convo, protected, onboarding, sales, broadcast, statistic, export, settings, root.

Note on X-D2 / OQ-19: the REST JWT path is gated by Redis session data, so enforcement is not stale for up to the 15m access TTL. The JWT claim is display and FE-routing only.

### 2.2 Owner vs member on expiry (D-P5-1, LOCKED) — §6.5.2

Decision (PM, 2026-10-29): when the subscription is EXPIRED, only the **owner** can log in (forced to `/subscription`). **Every member is force-logged-out and cannot log in** until the tenant is active again.

- **Owner identity**: `company.owner.userId` (X-D8). Never identify the owner by member role code. ✔ The owner member is created with role ADMIN, and `RoleTypeEnum` (`backend/libs/common/src/lib/enums/index.ts:14-21` [UNVERIFIED (not re-checked)]) has no OWNER value. **Correction to the PRD (P5 §12.5):** the enum has 7 values (AGENT, ADMIN, MANAGER, SUPER_ADMIN, SUPERVISOR, TEAM_LEAD, USER), not the 3 the PRD lists. The conclusion (no OWNER role, so identify by `company.owner.userId`) still holds.
- Owner (`company.owner.userId`) is **excluded** from `deactivateOrganizationMembers` and from per-user `SUBSCRIPTION_EXPIRED` emission. Code: `backend/apps/people-service/src/app/services/member.service.ts:1378-1420` [UNVERIFIED (not re-checked)] ✔ (bulk `bulkDeactivateByIds` at `:1395`; per-user emit `:1401-1405`). No owner exclusion exists today. Consolidated TRD and PRD cite `member.service.ts` without the `app/services/` segment; the correct path is used here.
- Owner keeps `auth.isActive=true` and `member.isActive=true`, is routed to `/subscription` (P5-N1), can pay (P4) and manage packages, and does not get full app access.
- Member (non-owner): `deactivateAuthByUserId` (auth-service `app.controller.ts:704` [UNVERIFIED (not re-checked)], `@MessagePattern(EventTypeEnum.SUBSCRIPTION_EXPIRED)` at `:696`) + `deleteAllSessionsByUserId` + `setSessionInvalidationReason(SUBSCRIPTION_EXPIRED)` at `:713-716` ✔. Member `member.isActive` **remains** `false` (status quo) and is restored on reactivation.
- `deactivateAuthByUserId` is at `backend/apps/auth-service/src/app/app.service.ts:360-366` [UNVERIFIED (not re-checked)] ✔ (soft deactivation, sets `isActive: false`).
- Handler `:704` is **not** deleted. It is gated per userId: skip owner, process member. The other three call sites (MEMBER_DELETED `:635`, admin `:742`, self) are unchanged and keep blocking login (R5-5).
- On `subscription.activated`, a new `ReactivateOrganizationMembers` (gRPC, people-service) sets `member.isActive=true` and `auth.isActive=true` **only for non-owner rows whose `deactivationReason === 'SUBSCRIPTION_EXPIRED'`** ([REV F-12]), clears the reason, is idempotent per member, and emits `subscription.reactivated` (X-D3). Members an admin deactivated manually before expiry stay inactive. `deactivationReason` is a new nullable typed-enum field on `member` and on `auth`, written only by the expiry path (verified absent today: `member.repository.ts:674-676` and `auth-service app.service.ts:360-365` only set `isActive: false`). Rows deactivated by past expiries carry no reason; the migration card decides between an audit-log backfill and manual reactivation. Partial failure: retry queue with dead-letter; surface count to owner. Verified: `ReactivateOrganizationMembers` has 0 hits in `backend/` and `frontend/` ✔ (net-new).

Alternative A (keep `member.isActive` true and gate only by subscription; see P5 §12.4 and PRD option A) is recorded but **not decided here**. D-P5-1 as locked requires the reactivate component (option B). Option A stays as a PM-reversible fallback (OQ-P5-5 resolved to D-P5-1; reopen only by PM).

Why it matters (R-OWNER): today the owner is deactivated on expiry. **[REV F-12] OQ-3 is CLOSED from code (v0.3): the owner IS a `member` row.** `createMemberOnRegister` (`backend/apps/people-service/src/app/services/member.service.ts:552`, `createWithTenant` at `:583-591`, `{ user: ownerUserId, role: ADMIN, isActive: true }`) runs on `COMPANY_ROLES_CREATED` (`backend/apps/people-service/src/app/controllers/user.controller.ts:253`). `findActiveByOrganization` (`member.repository.ts:638-646`, `{ isActive: true, isDeleted: { $ne: true } }`) therefore returns the owner, and `deactivateOrganizationMembers` (`member.service.ts:1378-1405`) bulk-deactivates the owner row and emits `SUBSCRIPTION_EXPIRED` for the owner. The bug is live. The exclusion key is `member.user !== company.owner.userId` (`company-service/src/app/schemas/company.schema.ts:20-26`, X-D8), applied to the bulk id list and to the per-user emit loop. Never filter by role code: the owner has role ADMIN, shared with other admins.

### 2.3 Pre-expiry banner and copy (P5-N6, P5-N11) — §6.5.6

- FE banner shown at `endDate - 10d` (H-10, R5-4).
- Copy must match semantics:
  - Grace (ACTIVE, past endDate, not yet expired): "subscription ends, you still have access until X" / PRD OQ-P5-2 default: "lewat jatuh tempo, bayar dalam N hari".
  - Never subscribed: "no package yet" (distinct from expired, P5-N7).
- i18n keys only (`frontend-coding-patterns.md`, no hardcoded copy). Copy text is a product decision: **OQ-P5-1**.

### 2.4 Protected behavior (must not break) — consolidated §6.1.6 subset

| # | Behavior | Evidence |
|---|---|---|
| R5-1 | Grace 10 days; subscription stays ACTIVE in grace; EXPIRED only after grace and unpaid | `backend/apps/payment-service/src/app/constants/subscription.constant.ts:70` [UNVERIFIED (not re-checked)], `:103`, `:178-184` ✔; `subscription-expiry.processor.ts:95-109` [UNVERIFIED (not re-checked)] (P) |
| R5-2 | `SUBSCRIPTION_EXPIRED` invalidation reason + FE toast | `backend/libs/common/src/lib/enums/index.ts:1581` [UNVERIFIED (not re-checked)] (`SUBSCRIPTION_EXPIRED = 'SUBSCRIPTION_EXPIRED'`) ✔ |
| R5-3 | Status enum ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING | `subscription.constant.ts` (P) |
| R5-5 | `deactivateAuthByUserId` at MEMBER_DELETED `:635`, admin `:742`, self `:629` still block login | `app.controller.ts` ✔ (`:635`, `:742` verified) |

Note: `SUBSCRIPTION_EXPIRED` event name is `subscription.expired` in `EventTypeEnum` at `backend/libs/common/src/lib/enums/index.ts:249` [UNVERIFIED (not re-checked)] ✔. The reason enum (`:1581`) and the event name (`:249`) are different enums.

### 2.5 S3 subscription lifecycle (canonical state machine) — §6.5.3

S3 is the canonical source for status and transitions (PRD S3 §2, FR-301..307). P5 consumes it.

> **v0.2 gap (CF-12, 2026-11-05):** `subscribtion-new/design-spec-subscription-inapp.md` v1.4 `:24-30` lists Upgrade, Invoice & Billing, and Dunning/Suspend as "rebuild candidates, design not in canvas" (v0.5: "Upgrade/Downgrade" → "Upgrade", no-downgrade LOCKED). S3 FR-301..307 require in-app dunning and suspend UI. This TRD does not redesign those screens. A design card is needed before the P5 FE card.

```mermaid
stateDiagram-v2
    [*] --> inactive: registration
    inactive --> active: first invoice paid
    active --> cancelled: cancel, effective period end
    active --> past_due: invoice overdue, dunning starts
    past_due --> active: paid
    past_due --> suspended: +14 from due date (OQ-22a CLOSED)
    suspended --> [*]: FINAL. Reactivation = NEW subscription (fresh start; unpaid invoices survive, §2.5.1)
    active --> expired: SuperAdmin manual expire
    cancelled --> [*]
    expired --> [*]
```

| S3 state | Runtime `SubscriptionStatusEnum` today | Gap |
|---|---|---|
| `inactive` | `INACTIVE` | maps |
| `active` | `ACTIVE` | maps |
| `past_due` | none | **add** |
| `suspended` | none | **add** |
| ~~`terminated`~~ | — | **Removed 2026-11-06 (LOCKED PM).** `suspended` is the final state. |
| `cancelled` | `CANCELLED` | maps |
| `expired` | `EXPIRED` | maps |
| — | `PENDING` (payment pending) | keep as a separate payment dimension, not a subscription state |

Route lock by state:

- `inactive` / never subscribed → `/subscription` (P5-N7), copy "belum ada paket".
- `active` (grace included) → app normal.
- `past_due` → **DECIDED 2026-11-05 (D3, human): the PRD dunning schedule governs** (S3 FR-302, A-8: H-3/H-0, grace +14, suspend +14; updated 2026-11-06). The code's 10-day grace (R5-1) is retired as the governing rule and recorded as a migration item for `subscription-expiry.processor.ts`, not a TRD target. Route lock during `past_due`: app stays open until the `suspended` offset (see §2.5.4).
- `suspended` → owner: `/subscription` plus logout only (FR-303, reuse P5 route lock). Members: per D-P5-1 (force-logout), applied at the next status change (RI-4, 2026-11-09). Not applied at rollout.
- `expired` → owner: `/subscription`; member: force-logout, login blocked.

#### 2.5.1 FR-303: suspended reuses the P5 route lock

No new mechanism. `suspended` is one more input to the same proxy redirect and guard checks as `expired`.

**Over-quota block reuses this path (v0.10, OQ-S5-2 / OQ-A4 CLOSED 2026-11-09).** A tenant still over quota when the 14-day over-quota grace ends (S slice §4.5, consolidated §7.4) is moved to `suspended`. There is no new access state and no separate gate check: the owner logs in and is routed to `/settings/subscriptions/*` (OQ-6) plus logout; members are force-logged-out and blocked (D-P5-1). P5 gating has one code path for dunning suspension and over-quota suspension.

**Reactivation from `suspended`: fresh start for the subscription, NOT for the debt (PM LOCKED 2026-11-06; human ruling 2026-11-09).** Reactivation is a fresh start: the owner picks a package again, a NEW subscription record is created, the old record is not reactivated, and there is no proration or carry-over. "No carry-over" refers to subscription time and benefits, not to outstanding invoices. Unpaid invoices from the previous subscription (for example a hand-injected over-quota invoice, or `muv_overage` arrears) survive, are included in the new invoice as carried arrears, and the owner is notified (S slice §4.5 f, §5.3; consolidated §6.5.4). Resubscribing does not clear a debt, and it does not revive the old subscription.

**Rollout note (RI-4, human ruling 2026-11-09, OQ-R1 CLOSED).** Existing tenants already in `suspended` at rollout are not force-logged-out. Their member sessions continue. The owner-only login and the member block apply when the record next changes status (for example, a payment that moves it, or a new subscription). The RI-1 clause that blocks members at rollout is overridden. Consolidated TRD §11.3 is the source.

#### 2.5.2 Cancel and expire rules (FR-304, FR-305)

Specified in PRD S3 (cancel effective end of period; SuperAdmin manual expire with actor, guard, audit). Not expanded here. Open: A-6 (remaining token on cancel/expire, default: keep until used up).

#### 2.5.3 Downgrade (FR-308): REMOVED

Removed 2026-11-06 (LOCKED PM: no downgrade package, upgrade only). There is no downgrade timing rule and no downgrade transition. A package reduction is rejected by the guard `LOWER_PACKAGE_NOT_ALLOWED` (S1 FR-110, AC-7).

#### 2.5.4 Dunning schedule (FR-302, ASSUMED A-8)

**Governing rule (D3, human decision 2026-11-05; source S3 FR-302 and A-8, `subscribtion-new/S3-lifecycle.md:57,109`).** The PRD dunning schedule governs, as updated 2026-11-06: reminder at H-3 and H-0; `past_due` at due date; grace +14 (features still active); `suspended` at +14 (final). All offsets from the invoice due date. There is no +30 step and no `terminated` status.

**OQ-22a CLOSED (PM FINAL, 2026-11-06), amended 2026-11-06 (PM LOCKED):** `suspended` at +14 days from due date is the final state (status change, not a notice). `terminated` is removed (no +30 step). Grace is +14 (not +7). This supersedes the earlier "notice only" answer.

Config, not hardcoded: `payment.dunning.*` env with defaults, read via ConfigService (`backend-coding-patterns.md` Config section). Migration items (**[REV F-19] three sites, not two**): `subscription.constant.ts:70 [UNVERIFIED (not re-checked)]` (`GRACE_PERIOD_DAYS = 10`), `subscription-expiry.processor.ts:95-109` [UNVERIFIED (not re-checked)], and `backend/apps/payment-service/src/app/services/payment.service.ts:1821-1825` (`calculateGracePeriodEndDate`, hard-coded `GRACE_PERIOD_DAYS = 10`, verified in review t_7cf38a6b). All three implement the retired +10-day grace. They are changed under migration, not kept as the target. Removing only the first two would leave a live 10-day grace in payment-service.

### 2.6 Sequence: expiry with owner exclusion and reactivation — §6.5.5

```mermaid
sequenceDiagram
    participant CRON as subscription-expiry processor
    participant PY as payment-service
    participant PS as people-service
    participant AS as auth-service
    participant MQ as RabbitMQ
    participant WS as WS consumer
    CRON->>PY: grace elapsed, unpaid
    PY->>PY: status EXPIRED
    PY->>PS: DeactivateOrganizationMembers, owner excluded
    PS->>PS: bulk deactivate non-owner members
    PS->>AS: SUBSCRIPTION_EXPIRED per non-owner user
    AS->>AS: deactivate auth, delete sessions, reason SUBSCRIPTION_EXPIRED
    AS->>MQ: emit session.terminated per user
    MQ->>WS: disconnect sockets
    Note over PY,AS: Owner untouched, owner sessions kept, owner routed to /subscription
```

Caveat (✖ not verified): the diagram shows `PY → PS` for `DeactivateOrganizationMembers`. The current trigger chain (which service calls `deactivateOrganizationMembers` today) was not traced in this pass. Verify before implementation. The diagram also shows `AS → MQ session.terminated` as a per-user event; that is the X-D3 event and is not yet in code.

### 2.7 Sequence: subscription return → member reactivation (new)

Trigger: payment webhook Paid → `subscription.activated` (existing event, `enums/index.ts:247` [UNVERIFIED (not re-checked)]).

1. people-service consumer or gateway calls gRPC `ReactivateOrganizationMembers` (new RPC, proto-first; see §5 Handoff).
2. For each non-owner member of the company, set `member.isActive=true` (people-service) and request `auth.isActive=true` (auth-service, via `subscription.reactivated` event or direct RPC per the proto decision).
3. Idempotent per member. Partial failure → retry queue with dead-letter; surface count to owner.
4. Emit `subscription.reactivated` (X-D3, consumers idempotent by event `id` + `aggregateId`).

The exact call direction (RPC vs event for auth-side reactivation) is a backend design decision and is listed as an open item in §3 below.

---

## 3. Open questions for this phase

These are product or policy items and remain OPEN. Each keeps its source OQ id.

| ID | Question | Default in PRD / source | Blocking? |
|---|---|---|---|
| **OQ-P5-1** | Expired = route-locked, login allowed: confirm copy and gate point | Route-locked, login allowed | Blocks copy (P5-N11) |
| ~~**OQ-P5-2**~~ | Grace banner differs from ACTIVE? | **CLOSED (PM 2026-11-06):** yes, different copy, "lewat jatuh tempo, bayar dalam N hari" | No |
| ~~**OQ-P5-3**~~ | Claim cache TTL | **CLOSED (PM 2026-11-06):** 60 seconds plus event refresh | No |
| **OQ-P5-4** | Public widget / embed gating? | Yes, via license-key path (P5-N9) | Confirm |
| **OQ-8** | **CLOSED 2026-11-05 (D3, human):** PRD dunning schedule governs (S3 FR-302, A-8), amended 2026-11-06: H-3/H-0, grace +14, suspend +14. Code +10-day grace (R5-1) retired as the target and logged as migration. | ASSUMED PRD, now decided | Closed |
| **OQ-22** | Dunning and grace numbers final (2026-11-06): grace +14 (features active), suspend +14 from due date (final). No +30 step, no `terminated`. | A-8 | Closed |
| **OQ-19** | ~~Subscription claim staleness: accept ≤15m for FE `proxy.ts`~~ **CLOSED (human ruling 2026-11-09): accept ≤15 minutes for the FE claim,** real enforcement via the Redis gate (X-D2); does not weaken fail-closed §6.5.1 ([REV F-13]) | ≤15m FE claim | **CLOSED** |
| **OQ-9** | ~~Single socket-disconnect owner for P1 and P5~~ **CLOSED (human ruling 2026-11-09): ONE shared consumer for both P1 and P5** (X-D4; shared, not split; owning service named on the FR card) | Shared, one consumer | **CLOSED** |
| **OQ-23** | Is a never-subscribed tenant allowed to invite members before paying (OQ-P3-5)? | **DECIDED 2026-11-06 (PM): NO**, invite requires ACTIVE subscription | Member gating |
| **OQ-3** | Is the owner also a `member` row? Determines whether expiry deactivates the owner today (R-4). | **CLOSED v0.3 ([REV F-12]) from code: YES.** See §2.2 (`member.service.ts:552`, `:583-591`; `user.controller.ts:253`; `member.repository.ts:638-646`). | Query shape fixed: exclude `member.user === company.owner.userId` |
| **OQ-5 / CF-2 / F-5** | **DECIDED 2026-11-05 (D2, human): gate first.** Non-custom skip-approval (P2-N9 / D-P2-1) ships ONLY after P5-N7 (never-subscribed gate) has landed. Enforced by feature flag. | Gate replaces approval | Closed (ship order) |
| **OQ-NEW-3** | Naming: runtime `SCHEDULED` vs S3 `downgrade_scheduled` | CLOSED as moot 2026-11-06 (LOCKED PM: no downgrade; `downgrade_scheduled` removed) | No |
| **OQ-P1-1 (cross-ref)** | Idle 30m / absolute 8h session timeouts (shares session cache with X-D2) | **CLOSED 2026-11-06 (PM)**: idle 30m / absolute 8h | Cross-phase |
| **A-6 / A-7** | Cancel token rule; auto-renewal as toggle. (A-10 downgrade timing DIHAPUS 2026-11-06, LOCKED PM: no downgrade.) | keep until used up; toggle VA auto-debit | No (S3) |
| **GOV-1** | PRE-BRIEF bypass: all PRDs are pre-brief. No implementation before Brief → Gate A → Freeze. | Freeze before build | **Yes (process)** |

Additional open items from this pass (not in source):

- **OQ-P5-A (new)**: Which service triggers `deactivateOrganizationMembers` on expiry today (the sequence in §2.6 assumes payment-service calls people-service). Verify in code before implementation.
- **OQ-P5-B (new)**: Auth-side reactivation direction: RPC from people-service (`ReactivateOrganizationMembers` calls auth) or event `subscription.reactivated` consumed by auth-service. Backend design decision; propose event (X-D3 pattern) unless the proto decision says otherwise.
- **OQ-P5-C (new)**: The "11 open-controller" count for ApiKeyGuard (P5 PRD) was not re-counted here. My grep found 7 controllers with `ApiKeyGuard` or `@Public`. Verify the count before estimating the P5-N8 change.

---

## 4. Cross-cutting decisions consumed by P5 (proposed; from consolidated §5)

| ID | Decision | Rationale | Status |
|---|---|---|---|
| **X-D2** | Subscription state is stored in the Redis session (`SESSION:{sid}`) as well as the JWT claim. Gateway enforcement reads the session cache (already read per request in `jwt.strategy.ts:55-68` [UNVERIFIED (not re-checked)]). The JWT claim is for FE `proxy.ts` only. | Avoids the 15m staleness of a pure JWT claim (R-JWT). Zero extra DB hits (NFR-001). | Decided (OQ-19 CLOSED 2026-11-09) |
| **X-D3** | Events on RabbitMQ are the only cross-service state propagation. Reuse `subscription.activated`, `subscription.expired`, `user.deactivated` (`libs/common/src/lib/enums/index.ts:279` [UNVERIFIED (not re-checked)], `:247-251`). New: `session.terminated` (P1-N6), `subscription.reactivated` (members, P5-N5), `registration.completed` (P2-N1), `email.change.confirmed` (P7-N1). Every consumer is idempotent (P1-N8): dedup key = event `id` + `aggregateId`. | Single propagation model | Proposed |
| **X-D4** | Socket invalidation consumer lives in `backend/apps/api-gateway/src/websocket/controllers/session-invalidation.controller.ts` (new, `@MessagePattern`). Joins events `user.deactivated`, `subscription.expired`, `session.terminated`, and force-logout, and calls `server.in(PREFIX_USER+userId).disconnectSockets(true)`. One implementation for P1-N11 and P5-N10. | Matches existing precedent (`channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)]). Socket room exists (`auth.service.ts:172` [UNVERIFIED (not re-checked)]). | Decided (OQ-9 CLOSED 2026-11-09: shared) |
| **X-D8** | Owner identity is `company.owner.userId` (`backend/apps/company-service/src/app/schemas/company.schema.ts`). Never identify the owner by role code. | Owner member role is ADMIN, not OWNER. | Proposed |

Note on X-D2: the consolidated TRD cites `jwt.strategy.ts:64` [UNVERIFIED (not re-checked)]. Verified location is the session read at `backend/apps/api-gateway/src/strategies/jwt.strategy.ts:55-68` [UNVERIFIED (not re-checked)].

Note on X-D4: the new controller file does not exist yet (`backend/apps/api-gateway/src/websocket/controllers/` has no `session-invalidation` file). The `disconnectSockets` call is net-new. Verified for the room and the controller precedent only.

---

## 5. Handoff

### 5.1 Backend (`backend/`, read `.claude/rules/backend-*.md` first)

Rules that govern these items: gRPC changes are proto-first (`proto/<domain>.proto`, then `npm run generate-proto-types`). Typed `Grpc*Exception` only (`backend-conventions.md`). Multi-tenant queries must include `companyId` (+ `organizationId`) (`backend-coding-patterns.md` Repositories). No hardcoded env values (config factory + validation). `api-gateway` is HTTP only; never add a gRPC server there.

1. **Owner exclusion on expiry** (people-service): the owner **is** a member row ([REV F-12], OQ-3 closed). In `deactivateOrganizationMembers` (`backend/apps/people-service/src/app/services/member.service.ts:1378-1420` [UNVERIFIED (not re-checked)]; `findActiveByOrganization` at `member.repository.ts:638-646` has no owner filter), exclude `company.owner.userId` from `bulkDeactivateByIds` and from the per-user `SUBSCRIPTION_EXPIRED` emit. Use `member.user !== company.owner.userId` (X-D8), not role code.
2. **Expiry handler gate** (auth-service): `backend/apps/auth-service/src/app/app.controller.ts:696-717` [UNVERIFIED (not re-checked)] (`SUBSCRIPTION_EXPIRED` handler). Keep behavior for members. Skip `deactivateAuthByUserId` for the owner. Do not change `deactivateAuthByUserId` in `app.service.ts:360` [UNVERIFIED (not re-checked)] or the other three call sites (MEMBER_DELETED `:635`, admin `:742`, self) (R5-5).
3. **Reactivation** (new): `ReactivateOrganizationMembers` gRPC in people-service (`proto/people.proto`, name per proto convention), idempotent per member, **restores only rows with `deactivationReason = SUBSCRIPTION_EXPIRED` ([REV F-12])**, retry plus dead-letter for partial failures, emits `subscription.reactivated`. Add the nullable `deactivationReason` enum to the `member` and `auth` schemas and write it in the expiry path. Auth-side reactivation direction is OQ-P5-B. Verify `ReactivateOrganizationMembers` has 0 hits before adding (confirmed ✔).
4. **Session claim** (api-gateway / auth): add `subscriptionStatus`, `subscriptionEndDate`, and `plan` to the JWT payload (session schema and `authOption.ts`). Display and FE routing only (X-D2). Reuse `jwt-token.service.ts` infra claim pattern (`companyId` is present at `:87`).
5. **Session-cache subscription key** (X-D2): on `SESSION:{sid}` and/or `SUBSCRIPTION:{companyId}` Redis key, TTL 60s plus event refresh (OQ-P5-3; single value, [REV F-13]). On miss: one payment-service read, then deny if it fails. On Redis error: deny. The JWT strategy at `backend/apps/api-gateway/src/strategies/jwt.strategy.ts` rejects non-ACTIVE with `SUBSCRIPTION_REQUIRED` (new error code, `X-D9` typed error).
6. **API-key guard** (P5-N8, **[REV F-01] CRITICAL**): `backend/apps/api-gateway/src/guards/api-key.guard.ts`. Run the company subscription check (`SUBSCRIPTION:{companyId}`, reject if not ACTIVE with `SUBSCRIPTION_REQUIRED`) on the **cache-hit branch before `return true` at `:88-91`** and again after `validateApiToken` (`:93-98`) on the miss branch. Fail-closed per [REV F-13]. Required test: a hot `API_KEY:*` entry for an expired company returns 403. Verify the 11-controller count (OQ-P5-C).
7. **WS API-key guard** (P5-N9): `backend/apps/api-gateway/src/guards/ws-auth.guard.ts` API_KEY branch (`:100`), reject if subscription not ACTIVE.
8. **Socket invalidation consumer** (X-D4): new `backend/apps/api-gateway/src/websocket/controllers/session-invalidation.controller.ts` (`@MessagePattern`). Joins `user.deactivated`, `subscription.expired`, `session.terminated`, force-logout. Calls `server.in(PREFIX_USER+userId).disconnectSockets(true)`. Shared with P1-N11. Do not build twice (OQ-9).
9. **Subscription state machine** (payment-service, S3): add `past_due`, `suspended` to the status enum (`backend/apps/payment-service/src/app/constants/subscription.constant.ts`; no `terminated`, 2026-11-06). Dunning offsets from config (`payment.dunning.*`), not constants. Blocked on OQ-8 / OQ-22 for final numbers.
10. **Idempotent consumers** (X-D3): every new consumer dedups on event `id` + `aggregateId`.

Blocking for backend: items 1–3 wait on D-P5-1 and GOV-1 freeze. Items 6–8 (OQ-9 and OQ-19 CLOSED 2026-11-09) now wait only on the GOV-1 freeze. Item 9 waits on OQ-8 / OQ-22 (both closed 2026-11-06).

### 5.2 Frontend (`frontend/`, read `.claude/rules/frontend-*.md` first)

Rules that govern these items: never fetch protected data without `useAxiosPrivateApi()`. Query keys come from constants. No hardcoded UI copy (i18n keys only). Reuse `@satuinbox/*` packages.

1. **`handleSubscriptionRedirect`** (P5-N1): add to the `firstRedirect` chain in `frontend/apps/omnichannel/proxy.ts`, before the root redirect (current chain verified at `:458-485`). Allow `/subscription` and logout only. Read claim `subscriptionStatus`. Must be placed so that it covers all protected routes. Blocks: BE item 4 (claim present).
2. **Never-subscribed vs expired copy** (P5-N7 / P5-N11): two distinct i18n keys (`belum ada paket` vs expired copy). Copy text is OQ-P5-1.
3. **Pre-expiry banner** (P5-N6): at `endDate - 10d`. Grace banner copy is OQ-P5-2.
4. **Claim refresh on transition**: refetch or re-login path on `subscription.*` transitions, so the claim does not stay stale beyond the event window.
5. **Reason toast** (P5-N4 / R5-2): show `SUBSCRIPTION_EXPIRED` reason on forced logout (existing toast; keep).

### 5.3 Cross-dependencies (must be explicit)

| From | To | What |
|---|---|---|
| BE item 4 (claim) | FE item 1 (redirect) | FE needs `subscriptionStatus` in the session. FE cannot gate without it. |
| BE item 8 (socket consumer) | P1 socket (P1-N11) | One implementation, shared (OQ-9 CLOSED 2026-11-09: shared, not split; owning service named on the FR card). |
| BE items 1–3 (owner exclusion, reactivate) | D-P5-1 (locked) | Do not implement option A (keep member.isActive) unless PM reverses. |
| P2 (D-P2-1, non-custom skip approval) | P5-N7 (never-subscribed gate) | **Release ordering (F-5, DECIDED 2026-11-05 D2):** P2-N9 ships only after P5-N7 has landed. Feature-flagged behind P5-N7. Without P5-N7, non-custom APPROVED users enter the app unpaid. |
| P4 (pay) | P5 (activate) | Paid → `subscription.activated` → reactivation (BE item 3). |
| P6 (custom, KYB) | P5 | Active custom package releases gating (PRD P5 §6.2). |

### 5.4 Shared decisions to stamp into both cards

1. Subscription status values (S3 canonical): `inactive, active, past_due, suspended, cancelled, expired` (`downgrade_scheduled` and `terminated` removed 2026-11-06, LOCKED PM). `suspended` is the final state.
2. Owner identity: `company.owner.userId` only (X-D8).
3. Route-lock target: `/subscription`, plus logout. Login allowed for owner only when expired or suspended (suspended added 2026-11-06). Tier names are Basic/Pro/Business/Custom (PM-locked 2026-11-04; P4 v0.2 `P4:73`).
4. Redis keys: session `SESSION:{sid}` (existing), subscription `SUBSCRIPTION:{companyId}` (new, TTL 60s plus event refresh; fail-closed on miss or Redis error, [REV F-13]).
5. Event names: `subscription.activated`, `subscription.expired`, `user.deactivated` (existing); `subscription.reactivated`, `session.terminated` (new).
6. Error code: `SUBSCRIPTION_REQUIRED` (X-D9, typed error).

---

## 6. Diagrams and references

- Lifecycle state machine: §2.5 (inline; S3 canonical). Consider moving to `diagram/` if reused by other docs (per `trd/README.md` and house rules). Not moved in this pass.
- Expiry sequence: §2.6 (inline).
- Consolidated TRD: `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (read-only source for this slice).
- Phase siblings: `trd/new-auth-flow/phases/trd-P1-login-session-lifecycle.md`, `trd-P2-register-email-first.md`, `trd-P3-register-member-owner-ceiling.md`, `trd-P4-subscribe-payment-pending.md`, `trd-P8-register-via-lincah.md`.

### Corrections found in this pass (vs. consolidated TRD / PRD)

1. `RoleTypeEnum` has 7 values (`backend/libs/common/src/lib/enums/index.ts:14-21` [UNVERIFIED (not re-checked)]), not the 3 the PRD lists. Conclusion unchanged.
2. Consolidated TRD cites `jwt.strategy.ts:64` [UNVERIFIED (not re-checked)]. Real path `backend/apps/api-gateway/src/strategies/jwt.strategy.ts`; session read at `:55-68`.
3. Consolidated TRD cites `member.service.ts:1378-1420` [UNVERIFIED (not re-checked)] without path. Real path `backend/apps/people-service/src/app/services/member.service.ts`. Line range confirmed.
4. PRD P5 cites `member.service.ts:1373` [UNVERIFIED (not re-checked)]; actual function declaration is `:1378` (doc comment at `:1375`).
5. `api-key.guard.ts:93-98` [UNVERIFIED (not re-checked)] is the correct span for the validation block.
