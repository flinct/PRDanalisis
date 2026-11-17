# Security & Performance Review — TRD new-auth-flow v0.2 (docs only)

**TRD set reviewed**: `trd/new-auth-flow/` at v0.2 (consolidated `trd-new-auth-flow-subscription-registration.md`, `phases/trd-00-foundation.md`, `phases/trd-P1..P8`, `phases/trd-S-subscription-catalog-billing-migration.md`, `phases/README.md`, `CHANGELOG-v0.2.md`)
**Parent card**: t_b624a0ec (round 5). **Review card**: t_7cf38a6b
**Reviewer**: security-performance-reviewer-coder
**Review date**: 2026-11-05 (Asia/Jakarta)
**Method**: Document review against the 8-point scope on the card. Code `path:line` cites were re-read against `backend/` (read-only grep and sed). Status of each cite is stated per finding. No code, build, or TRD edit was made.

---

## VERDICT: NOT APPROVED

Two CRITICAL findings block sign-off (F-01, F-02). Both route back to the TRD owner (t_b624a0ec, tech-analist-coder). Nine MAJOR findings require fixes before the owning phase card starts. Several items are blocked upstream (Lincah OAuth, APIBayar inquiry and HMAC, A-13, A-14, OQ-S6-5). Those are recorded in the "Blocked upstream" section and do not fail this TRD.

Blocking findings: **F-01, F-02** (CRITICAL), **F-03, F-05, F-07, F-09, F-10, F-11, F-12, F-13, F-16** (MAJOR, each blocks its own phase card, not the whole TRD).

Summary counts (final, see section 5): CRITICAL 2, MAJOR 12, MINOR 5. Total 19 findings.

---

## 0. Scope coverage (the 8 points on the card)

| # | Scope item | Result | Findings |
|---|---|---|---|
| 1 | MUV counter, arrears, idempotency, cutover, owner, unique key, hot path | Issues found | F-03, F-04, F-05, F-06, F-07 |
| 2 | Topup webhook, HMAC, skew, replay TTL, rotation, constant-time compare | Issues found; HMAC itself blocked upstream (F-4) | F-02, F-08, F-18 |
| 3 | Broadcast reserve-then-deduct, release, partial delivery, MUV interaction | Not specified in TRD | F-16, F-17 |
| 4 | APIBayar widget trust, redirect vs webhook, state binding | Not specified in TRD | F-09 |
| 5 | Add-on channel and akun, resolver precedence, audit trail | Issues found | F-10, F-11 |
| 6 | Span-time prepay, proration, credit note, S6 ordering | Mostly blocked on A-14 / OQ-S6-5; one issue | F-14 (minor), F-19 |
| 7 | Session/JWT C-1..C-5 regressions | Mandates preserved; one doc error in P1 | F-15, F-20 |
| 8 | Subscription gating fail-closed, owner-vs-member | Bypass found in API-key path; owner exclusion not in code | F-01, F-12, F-13 |

---

## 1. Findings

Severity: CRITICAL blocks sign-off. MAJOR routes back with a fix expectation. MINOR is logged.

### F-01 — CRITICAL — API-key cached path skips the subscription gate

- **Severity**: CRITICAL
- **Evidence**:
  - Code (verified this review): `backend/apps/api-gateway/src/guards/api-key.guard.ts:83-90`. A cache hit on `API_KEY:{key}` runs `request.user = { user }; return true;` at `:88-90`. This happens before `validateApiToken` at `:93`.
  - TRD: P5 §2.1 table row "REST API-key" (`phases/trd-P5-subscription-gating.md:73`) says the check is added "after `validateApiToken` (P5-N8)". Consolidated §6.5.1 row at `trd-new-auth-flow-subscription-registration.md:631` says the same. Both cite `api-key.guard.ts:93-98`.
- **Impact**: The gate for API-key callers is placed in a branch that a cache hit never reaches. A company whose subscription has expired keeps API access through any cached key until the cache entry expires. The TRD states the layer is covered, so an implementer following it would ship the bypass. This is a fail-open on the gating path (scope item 8).
- **Recommendation (docs change only)**: In P5 §2.1, consolidated §6.5.1, and P5-N8, state that the subscription check runs before the cache-hit `return true`, or on both branches. The check must read the company subscription key (`SUBSCRIPTION:{companyId}`, see F-13) and deny with `SUBSCRIPTION_REQUIRED`. Add a test case to §9.5: cached key plus expired company must return 403. Note the cache TTL of `API_KEY:*` as a residual risk.
- **Blocking?** **YES.** Blocks P5-N8 and the sign-off of the gating design.

### F-02 — CRITICAL — P0 topup double-credit fix is not crash-safe and depends on an unresolved deployment property

- **Severity**: CRITICAL (live money path, P0)
- **Evidence**:
  - Code (verified): `backend/apps/payment-service/src/app/services/wallet.service.ts:459-510`. Status write at `:488-494`-region is a plain `update`. Credit `updateToken` at `:494-496`. No conditional on status. Consistent with TRD §6.4.1 and S §3.1.
  - TRD: consolidated §6.4.1 Option A at `trd-new-auth-flow-subscription-registration.md:536-545` (conditional `findOneAndUpdate` with `{ session, new: false }`, then `updateToken(..., session)`). Option B at `:553`. OQ-10 (`:1258`-region) asks whether a replica set exists; it is still open (◐). S §3.1 at `phases/trd-S-subscription-catalog-billing-migration.md:262-268` repeats it.
- **Impact**:
  1. Option A is atomic only inside a Mongo transaction, which needs a replica set. OQ-10 is open, so the design cannot be implemented as written.
  2. Option B (pre-check) is explicitly non-atomic under concurrent webhooks.
  3. A non-transactional variant (transition the status, then credit) is not crash-safe. A crash between the two writes marks the transaction Paid without crediting the wallet. Reversing the order risks double credit. The TRD has no decision for either case.
  4. The S §3.5 second credit path (see F-18) is not covered by the same fix.
- **Recommendation (docs change only)**: Make the decision in §6.4.1 and S §3.1 explicit:
  - Preferred: verify the replica-set requirement (read-only check of the deployment config) and mandate Option A as a hard requirement. Document the failure mode if transactions are unavailable.
  - If transactions are not available: specify a credit ledger keyed by a unique `referenceId` (one credit row per topup, inserted in the same write path as the wallet credit) and derive the balance from the ledger or reconcile against it. State the crash-recovery rule.
  - Add the AC for both concurrent Paid webhooks and crash between writes (test §9.4).
- **Blocking?** **YES.** Blocks the P0 money-fix card (P4-N1 / FR-402).

### F-03 — MAJOR — MUV marker insert and counter increment are two non-atomic writes

- **Severity**: MAJOR (money path, under-billing risk; not a double charge)
- **Evidence**: consolidated §6.7.1b at `trd-new-auth-flow-subscription-registration.md:770-778`: "The counter increments only when the marker insert succeeds". Same in S §3.6 `phases/trd-S-subscription-catalog-billing-migration.md:295-302` and §8.3 `:1039`. No transaction or reconcile step is stated.
- **Impact**: If the process crashes after the marker insert and before `$inc`, the marker exists. On retry the duplicate-key error is read as "already counted", so the increment is never applied. The visitor is permanently uncounted and the overage is under-billed. The design claims idempotency but the failure path loses the count.
- **Recommendation (docs change only)**: Choose one and state it:
  (a) marker insert and counter `$inc` in one Mongo transaction (same session); or
  (b) do not store a counter. Define `muv_usage_counter.visitorCount` as a periodic count of `muv_visitor_marker` for the period, with the counter as a cache, and state the reconcile job; or
  (c) an outbox row that is retried until the increment is applied.
  Add an AC: kill the process between the two writes, then assert the final count equals the number of distinct markers.
- **Blocking?** **YES** for the FR-111/112 card. Also blocked on A-13 (dedup definition).

### F-04 — MAJOR — MUV period cutover has no close or freeze rule

- **Severity**: MAJOR
- **Evidence**: consolidated §6.7.1b (`:770-778`): window "00:00 WIB day 1 to 00:00 WIB next day 1 (17:00 UTC last day of prior month)". §6.9.1 (`:848-858`): overage "computed once at period close (job `muv-period-close`, runs after 00:00 WIB day 1)". The counter schema has no `closedAt` or status field (§6.7.1b `:770`, §7.1 `:949-950`). Event-to-period assignment (event time vs. receive time) is not stated.
- **Impact**: Inbound events that arrive or are retried after the close job runs still increment the period counter. The job has already frozen the overage. The idempotency key `muv-overage:{companyId}:{periodKey}` prevents a second arrears line, so the late visitors are never billed. There is no way to detect the drift. A retry that lands in the next period can also be credited to the wrong period.
- **Recommendation (docs change only)**: Add to §6.7.1b: (1) `periodKey` is derived from the event's source timestamp, not the processing time, and the rule is stated; (2) a lateness window (for example 24h) after which events go to the next period or a manual queue; (3) `closedAt` on the counter, set by the close job; writes to a closed period are rejected and logged; (4) the overage is computed from a snapshot of the marker count, stored with the arrears line for audit.
- **Blocking?** **YES** for the FR-405 arrears card.

### F-05 — MAJOR — `visitorHash` key rotation is TBD and rotation mid-period overcounts

- **Severity**: MAJOR
- **Evidence**: §6.7.1b (`:773`): `visitorHash` = HMAC-SHA256 with a server-side key. §8.1 row (`:1008`): "key rotation procedure TBD". §7.1 (`:949-950`): the unique index is `{companyId, periodKey, visitorHash}`.
- **Impact**: If the key rotates during a period, the same visitor produces a new hash. The marker index sees a new visitor and the count increases. Rotation therefore inflates the bill. The key is also a privacy control, so it cannot be left unmanaged.
- **Recommendation (docs change only)**: Store `keyId` on each marker. Derive the key per period (or pin the key for the whole period). Rotation happens only at a period boundary, and the procedure must say so. Specify where the key lives (ConfigService, not `.env` printed in docs; see CLAUDE.md rule in §8.1).
- **Blocking?** **YES** for the FR-112 card.

### F-06 — MAJOR — `muv_visitor_marker` has no TTL and a hot per-tenant counter document

- **Severity**: MAJOR (performance and storage)
- **Evidence**: §7.1 (`:950`): "TTL = TBD (retention decision, OQ-NEW-A13)". §8.3 (`:1039`): "one `muv_visitor_marker` upsert per inbound event across channels ... per-tenant hotspot". The NFR-001 benchmark is pending (changelog §2).
- **Impact**: Markers grow without bound: one row per distinct visitor per company per period, retained forever. The write path sits on every inbound event for every channel. The `$inc` on one counter document per company serialises all writes for that tenant. The TRD proposes batching the counter, but batching breaks the atomicity that F-03 requires.
- **Recommendation (docs change only)**: Set a retention value (period plus dispute window, for example 90 days) and a TTL index, even if the number is provisional. State the owning service for the marker write (currently not stated in §6.7.1b; see F-17 cross-reference). Give the hot-path budget as a number, and state the batching design together with its atomicity trade-off (see F-03).
- **Blocking?** **YES** for the perf sign-off of FR-112; not for the TRD as a whole.

### F-07 — MAJOR — recurring add-on and span-prepay line items have no unique idempotency key

- **Severity**: MAJOR (double-billing on retried renewal)
- **Evidence**: §7.1 (`:949-952`) defines a unique key only for `billing_arrears_line` (`muv-overage:{companyId}:{periodKey}`). §6.9.3 (FR-610, `:867-873`) makes add-ons "recurring per-period line-items". §6.9.4 (FR-609, `:874-880`) defines a span discount credit line. S §5.3 (`phases/trd-S-...:391-407`) gives keys only for referral credit (`referral-free-month:{referralId}:{targetPeriodKey}`).
- **Impact**: A retried renewal or a re-run of the period job can insert add-on lines or span-discount lines twice. Nothing in §7.1 prevents it.
- **Recommendation (docs change only)**: Add an idempotency key and unique index for every per-period line type. Suggested form: `addon:{subscriptionId}:{addonId}:{periodKey}` and `span-prepay:{subscriptionId}:{periodKey}`. Add the rows to §7.1 and to the S §5.2 contract table.
- **Blocking?** **YES** for the S6 billing card.

### F-08 — MAJOR — Webhook HMAC target has no constant-time compare, no replay TTL, and the interim guard uses `!==`

- **Severity**: MAJOR (blocked upstream for the HMAC scheme, F-4; the interim check and the target spec are in scope)
- **Evidence**:
  - Code (verified): `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:24-28`. Missing header throws at `:24`. `if (webhookKey !== expected)` at `:28` is a plain string compare, not constant-time.
  - TRD: §6.4.3 (`trd-new-auth-flow-subscription-registration.md:559-561`) gives HMAC over `timestamp + '.' + rawBody`, skew 300s, and replay cache keyed `(referenceId, signature)`. No compare method and no replay-cache TTL are stated. S §3.3 (`phases/trd-S-...:279-285`) repeats this.
  - Reference: `backend/libs/common/src/lib/utils/webhook.utils.ts:30` uses `crypto.timingSafeEqual`, but the buffers are not length-checked first. A length mismatch throws (see F-18).
- **Impact**: The interim static compare leaks timing (low practical risk over the network, but it is the live P0-adjacent control). The target spec leaves replay protection undefined: a replay cache that expires before the skew window allows replay of a captured request within the window.
- **Recommendation (docs change only)**:
  - §6.4.3 and S §3.3: mandate `crypto.timingSafeEqual` with a length check first, for both the interim secret and the HMAC.
  - Replay cache TTL must be at least twice the skew window (600s). Key on the signature, not `(referenceId, signature)` alone.
  - State the secret rotation rule: two active secrets during a rotation window, with a named end date.
- **Blocking?** **NO** for the TRD. The HMAC is **blocked upstream** on F-4 (APIBayar signing scheme). The interim `timingSafeEqual` fix is required before the static-secret phase ships.

### F-09 — MAJOR — APIBayar widget: no statement of what SatuInbox trusts from the redirect vs. the webhook

- **Severity**: MAJOR
- **Evidence**: P4 §3.8 sequence (`phases/trd-P4-subscribe-payment-pending.md:192-238`) shows the widget opening (`:224`) and the webhook (`:225`-region) but no return or redirect URL, no `state` value, and no rule for the post-payment page. Consolidated §6.4.5 (`trd-new-auth-flow-subscription-registration.md:581-608`) activates from `WebhookPaymentBill` only. Searched for `return url`, `callback`, `state`, `csrf` in P4, S and consolidated: no spec.
- **Impact**: The rule "only the webhook activates" is correct in the sequence, but it is not written as a requirement. A future implementer could activate on the widget's success redirect. There is no binding between the pending `referenceId` and the browser session that started it, so a redirect can be replayed or planted to a different company's pending record. Scope item 4 asks for this explicitly.
- **Recommendation (docs change only)**: Add to P4 §5 and consolidated §6.4.5:
  - The widget redirect carries no authority. The success page only reads state from the server.
  - Pending→active happens only in the webhook handler, after F-08 verification and the F-02 conditional transition.
  - The `referenceId` is bound to the owner's `companyId` and `userId` at creation. The status endpoint must check ownership.
  - Amount verification: compare the webhook amount to the stored `pending` amount, not the webhook payload alone.
- **Blocking?** **YES** for the P4-N1 widget card. Not blocking for the TRD. Note the APIBayar inquiry (F-2) is **blocked upstream**.

### F-10 — MAJOR — Add-on entitlement is not an input to the resolver; precedence vs tier gates is undefined

- **Severity**: MAJOR
- **Evidence**: consolidated §6.7.3 (`trd-new-auth-flow-subscription-registration.md:809-820`): `resolveEntitlement({ plan, ownerCeiling, role })` returns `features ∩ ceiling ∩ role`. No add-on input. X-D7 (`:293-299`) describes intersection. §6.7.1a (`:753-767`): add-on channel is "entitlement check in resolver FR-120 (`features[]` flag `addonChannelType`)". Add-on channel is a count per type per month, not a boolean.
- **Impact**: Intersection can only narrow. An add-on is meant to widen channel capacity. With the signature as written, a Basic tenant cannot be granted an extra channel type through the resolver, and the implementer will bolt on a second check in a second place, which is the "build three times" the TRD warns against (X-D7). Precedence between "tier allows" and "add-on paid" is not stated (scope item 5).
- **Recommendation (docs change only)**: Extend the resolver input with `addons: AddonEntitlement[]` and define the rule: `effective = tierLimit + sum(paidAddons)` for counts, and `tierAllows(feature) OR addonGrants(feature)` for booleans. State that the tier ceiling still bounds Business (add-on channel disabled, AC-22). Add one table row per precedence case to §9.5.
- **Blocking?** **YES** for the S1 channel and add-on card.

### F-11 — MAJOR — `subscription_addon_audit` has an index but no schema fields

- **Severity**: MAJOR (audit trail, scope item 5)
- **Evidence**: §7.1 (`trd-new-auth-flow-subscription-registration.md:952`) defines the collection with an index `{companyId, createdAt: -1}` only. S §2.1 FR-118 (`phases/trd-S-...:156`) says "audit of in-app add-on mutations". No actor, action, before/after, or effective-period field is defined anywhere in the TRD set.
- **Impact**: Audit requirement "who provisioned each add-on" (card item 5) cannot be answered from the schema as written. Add-on mutations change money, so the gap is material.
- **Recommendation (docs change only)**: Define the document: `{ companyId, subscriptionId, actorUserId, actorRole, action (add|remove), addonType, quantity, effectivePeriodKey, requestId, createdAt }`, append-only (no update path), with an index on `{companyId, createdAt}`. Note the same for SuperAdmin provisioning (S2 §6).
- **Blocking?** **YES** for the FR-118 card.

### F-12 — MAJOR — Owner exclusion is not in code; OQ-3 is still open while D-P5-1 is LOCKED; reactivation over-restores

- **Severity**: MAJOR (scope item 8, owner-vs-member)
- **Evidence**:
  - Code (verified): `backend/apps/people-service/src/app/repositories/member.repository.ts:638-646`. `findActiveByOrganization` matches `{ isActive: true, isDeleted: { $ne: true } }` only. No owner filter.
  - Code (verified): `backend/apps/people-service/src/app/services/member.service.ts:1378-1405`. Bulk deactivation at `:1395`, `SUBSCRIPTION_EXPIRED` emit per user at `:1401-1405`. No owner exclusion. The bug described in the card is still present in code.
  - TRD: §6.5.2 (`trd-new-auth-flow-subscription-registration.md:634-641`) marks the owner exclusion LOCKED. OQ-3 (`:1230`, P5 `:237`) asks "is the owner also a member row?" and is still open. The reactivation rule (§6.5.2, P5 §2.7) sets `isActive=true` for all non-owner members.
- **Impact**:
  1. The LOCKED design depends on a fact (OQ-3) that is not answered. Whether the owner is a member row decides the query shape (P5 `:237`).
  2. Reactivation restores every non-owner member, including members an admin deactivated manually before expiry. That is an access grant the owner did not make.
- **Recommendation (docs change only)**:
  - Close OQ-3 from code: check `company.owner.userId` against member rows. Record the result in §6.5.2. Until closed, the exclusion is not "decided".
  - Exclusion key: `userId !== company.owner.userId` (X-D8), not role code.
  - Reactivation restores only members deactivated by this path. Store `deactivationReason: SUBSCRIPTION_EXPIRED` on the member and on the auth record, and reactivate only rows with that reason.
- **Blocking?** **YES** for the P5 expiry and reactivation card.

### F-13 — MAJOR — Gating layers have no fail-closed rule on cache miss or Redis error; TTL is inconsistent

- **Severity**: MAJOR
- **Evidence**:
  - §6.5.1 table (`trd-new-auth-flow-subscription-registration.md:625-633`) and P5 §2.1 (`phases/trd-P5-subscription-gating.md:71-74`): latency "~0 DB", source "Redis". No row says what happens on a miss or Redis error.
  - P3 (`phases/trd-P3-...:144`) says "on miss, the guard fetches from auth-service and must give the same result". P5 has no equivalent.
  - TTL: consolidated §8.3 (`trd-new-auth-flow-subscription-registration.md:1037`) says "subscription key TTL ... proposed 5m". P5 (`phases/trd-P5-subscription-gating.md:277`, `:312`) says TTL 60s.
- **Impact**: If the subscription key is missing or Redis is unreachable, the guard has no defined outcome. An implementer who reads "cache is an optimisation" will default to allow. That is fail-open on the gating path (scope item 8). The two TTL values differ by 5x.
- **Recommendation (docs change only)**:
  - Add a row to §6.5.1 and P5 §2.1: on miss, read the source of truth (payment-service) or deny. On Redis error, deny (fail-closed) with a metric `subscription_gate_blocked_total{reason="cache_unavailable"}`.
  - Set one TTL value (60s recommended, matching P5), and fix §8.3.
- **Blocking?** **YES** for the P5-N7 card.

### F-14 — MINOR — Span-prepay and S6 ordering: clamped credit is silently discarded

- **Severity**: MINOR (escalate to MAJOR if the S6 card implements the clamp as written)
- **Evidence**: S §5.3 step 7 (`phases/trd-S-...:403`): "if any credit would make the grand total negative, clamp at 0 and record the excess as an audit note". §5.3 is PROPOSED (OQ-S6-5, blocked upstream).
- **Impact**: A customer's referral or credit excess is lost to a note. It should carry forward as a credit balance or ledger row. This affects money owed to the customer.
- **Recommendation (docs change only)**: Replace "audit note" with "carry excess forward as a credit ledger row keyed by `referral-free-month:{referralId}:{targetPeriodKey}` or the credit key". Keep OQ-S6-5 open.
- **Blocking?** **NO.**

### F-15 — MAJOR — P1 phase file misstates the `:814` expiresAt cite as correct; the fix must cover both lines

- **Severity**: MAJOR (doc error that would leave a live bug in place)
- **Evidence**:
  - Code (verified): `backend/apps/auth-service/src/app/app.controller.ts:3` imports `CacheTTLEnum` from `@omnichannel-satuinbox-be/cache`. `:814`: `expiresAt: new Date(Date.now() + CacheTTLEnum.ONE_WEEK)`. `:923`: `new Date(today + CacheTTLEnum.ONE_DAY)`.
  - `backend/libs/cache/src/lib/enums/cache.enum.ts:32-33`: `ONE_DAY = 86400`, `ONE_WEEK = 604800` (seconds). `backend/libs/common/src/lib/enums/index.ts:1085-1086` is the milliseconds duplicate.
  - TRD P1: §2 row at `phases/trd-P1-login-session-lifecycle.md:48` says "Login sets `expiresAt = Date.now() + ONE_WEEK` (correct unit, ms) ... `:814` ✔". The C-P1-2 row at `:65` repeats "`:814` is correct". This is wrong: `:814` uses the seconds enum and is also about 10 minutes.
  - The consolidated C-2 (`trd-new-auth-flow-subscription-registration.md:70`) correctly says login sets about now + 10 min. X-D1 (`:293`) and §6.1.1 (`:312-313`) mandate the fix at both `:814` and `:923`.
- **Impact**: An implementer who follows P1 §2 would fix `:923` only and leave login sessions with a 10-minute `expiresAt`. The Mongo TTL (30 days) and `DATE_NOW` filter (C-3) would then still misbehave on login sessions.
- **Recommendation (docs change only)**: In P1 §2 (`:48`) and C-P1-2 (`:65`), change "correct (ms)" to "wrong unit (seconds enum added to ms), fix per X-D1". Add an AC to P1 §4: unit test that both login and refresh `expiresAt` equal `now + 7d` (login) and `now + 7d` (refresh, per X-D1 note) in ms (regression for C-2 and C-3, see §9.1).
- **Blocking?** **YES** for the P1 bug-fix card (session regression, scope item 7).

### F-16 — MAJOR — Broadcast reserve-then-deduct has no state machine, release rule, or partial-delivery rule

- **Severity**: MAJOR (scope item 3; the TRD explicitly leaves it unsized)
- **Evidence**:
  - Code (verified): `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:104-121`. `deductToken` uses `$expr: { $gte: ['$token', amount] }`. This is the only atomic guard, and it covers a direct deduct only.
  - TRD: §6.4.2 (`trd-new-auth-flow-subscription-registration.md:555-557`) and S §3.2 (`phases/trd-S-...:273-278`): reserve state machine "NOT verified", "treated as scope to be sized". F-3 (`:1289`) blocked on sizing.
  - Broadcast reserve code in `apps/broadcast-service` (`spin-text.processor.ts:491-520`) is a CPS queue reservation, not a wallet reservation. The name collision should be flagged.
- **Impact**:
  1. Without a `reserved` field and an atomic `$expr` on `token - reserved >= amount`, two approvals can reserve the same balance.
  2. No rule for release when the send fails after approve (S AC-5 requires release).
  3. Partial delivery (some recipients delivered, some failed) has no defined charge or release per recipient. Leak is possible if the job crashes between deduct and release.
  4. The MUV interaction is not stated (see F-17).
- **Recommendation (docs change only)**: Specify in §6.4.2 and S §3.2: `wallet.reserved` with `$expr` guard on `token - reserved >= amount`; reserve per approval with an idempotency key `broadcast-reserve:{broadcastId}`; per-recipient deduct on terminal delivered status (FR-404 table); a release job for `reserved - deducted` on terminal broadcast state, retried until applied; crash recovery rule. Name the collision (`spin-text.processor.ts` reserve is queue-only).
- **Blocking?** **YES** for the FR-401 card. Sizing is an analyst item (F-3, blocked on benchmark).

### F-17 — MINOR — MUV and broadcast double-count invariant is not stated; MUV write owner is not stated

- **Severity**: MINOR
- **Evidence**: §6.9.1 (`trd-new-auth-flow-subscription-registration.md:858`): "Separate from broadcast ... Do not merge the two paths." This is a prohibition, not a rule. §6.7.1b (`:770-778`) does not name the service that performs the marker insert. Scope item 3 asks about one visitor action counted on both paths.
- **Impact**: The TRD does not state whether a broadcast send can create or increment a MUV marker, or whether a visitor who receives a broadcast and replies counts once or twice. This is a billing-correctness question with no written answer.
- **Recommendation (docs change only)**: Add an invariant to §6.9.1: "MUV counts inbound visitors only. Broadcast outbound sends do not create or increment markers. A visitor's inbound reply counts once per period regardless of prior broadcasts." Name the marker owner (for example conversation-service, the inbound pipeline).
- **Blocking?** **NO.**

### F-18 — MINOR — Second wallet credit path has no callers but is non-idempotent; `timingSafeEqual` length risk

- **Severity**: MINOR
- **Evidence**:
  - `backend/apps/payment-service/src/app/services/wallet.service.ts:515-528` `updateWalletCreditFromBilling` credits `totalAmount` through `updateToken` with no session and no key. Grep of `backend/apps` and `backend/libs` (non-spec) finds no caller. TRD S §3.5 (`phases/trd-S-...:305-309`) flags it as an open observation.
  - `backend/libs/common/src/lib/utils/webhook.utils.ts:30`: `timingSafeEqual` throws if lengths differ. Caller handling not verified.
- **Impact**: Dead code that would double-credit if re-wired. A malformed signature may return 500 instead of 401.
- **Recommendation (docs change only)**: In S §3.5, state "no callers: delete, or require F-02 idempotency before wiring". In F-08, require the length check before compare.
- **Blocking?** **NO.**

### F-19 — MINOR — Grace-period migration list is incomplete; D3 stamp missing in S slice

- **Severity**: MINOR
- **Evidence**:
  - Code (verified): `backend/apps/payment-service/src/app/services/payment.service.ts:1821-1825` `calculateGracePeriodEndDate` hard-codes `GRACE_PERIOD_DAYS = 10`. Not listed in the migration items. Migration items list only `subscription.constant.ts:70` and `subscription-expiry.processor.ts:95-109` (P5 `:184`).
  - D3 asked for the decision to be stamped into "the S slice S3 section". S has no S3 section (changelog §4b item 2 acknowledges). The decision is only in the OQ table at `phases/trd-S-...:477`.
- **Impact**: A migration that removes only the two listed sites leaves a live 10-day grace in the payment service.
- **Recommendation (docs change only)**: Add `payment.service.ts:1821-1825` to the P5 §2.5 and S §7 migration lists. Add a short S3 subsection (or a stamp in §6 of S) carrying the D3 decision, to meet the stated D3 requirement.
- **Blocking?** **NO.**

### F-20 — MINOR — Refresh-token hash key rotation and legacy-session reuse detection

- **Severity**: MINOR (MAJOR if the migration window is long)
- **Evidence**: X-D5 (`trd-new-auth-flow-subscription-registration.md:297`) uses `HMAC-SHA256(serverSecret, token)`. Rotation of `serverSecret` is not specified. §7.3 (`:966-971`) says dual-read accepts plaintext during the window, but does not say whether reuse detection (X-D6) applies to legacy sessions with no `refreshTokenHash`.
- **Impact**: Rotating the secret logs out everyone (undocumented). During the migration window, legacy sessions have no hash to compare, so reuse detection silently does not apply to them.
- **Recommendation (docs change only)**: Specify the secret rotation with a versioned key id on the hash. State that legacy sessions are force-revoked at cutover, or that reuse detection is off for them and the window is bounded.
- **Blocking?** **NO.**

---

## 2. Verified mandates preserved (scope item 7)

| Item | Mandated in v0.2? | Where |
|---|---|---|
| C-2 `expiresAt` unit fix | Yes | X-D1 (`trd-...:293`), §6.1.1 (`:312-313`), P1 §4 |
| C-3 `DATE_NOW` stale-now | Yes | X-D1, §6.1.1 (`:317`), P1 `:154` |
| C-5 refresh TTL 24h vs 7d | Still open (OQ-1 `:1227`), correctly not decided | consolidated §2.1, OQ-1 |
| Refresh-token reuse detection (X-D6) | Yes, with grace window OQ-18 open | §6.1.5 (`:360-382`), X-D6 (`:298`) |
| Refresh hashing (X-D5) | Yes; migration §7.3 | `:297`, `:966-971` |
| C-1 daily-logout claim | Corrected; not treated as cause | §2.1 |

Nothing was dropped. The only defect in this area is the P1 cite error (F-15).

---

## 3. Verified facts (for the record)

- `webhook-payment.guard.ts:17-30`: static header compare, no HMAC, no timing-safe compare (cite correct; `!==` at `:28`).
- `wallet.service.ts:459-510`: `handleTopupWebhook` with no status guard on Paid; credit `updateToken` at `:494-496`.
- `wallet.repository.ts:104-121`: `deductToken` uses `$expr` guard (cite correct).
- `app.controller.ts:814` and `:923`: both use the seconds enum (`CacheTTLEnum`, imported at `:3`). Consolidated C-2 is correct; P1 is wrong (F-15).
- `session.schema.ts:108-115`: `expireAfterSeconds: 2592000` on `expiresAt`.
- `member.service.ts:1378-1405` and `member.repository.ts:638-646`: no owner exclusion in code.
- `payment.service.ts:1821-1825`: second hard-coded 10-day grace (F-19).
- `api-key.guard.ts:83-106`: cache-hit early return before `validateApiToken` (F-01).

---

## 4. Blocked upstream (not failing the TRD)

| Item | Status | Affects |
|---|---|---|
| F-1 Lincah OAuth contract | BLOCKED (PRD open) | P8 §6.8; no design beyond placeholder |
| F-2 APIBayar inquiry endpoint (P4-N2) | BLOCKED (vendor) | P4 reconcile; fallback is TTL cron |
| F-4 APIBayar HMAC signing scheme | BLOCKED (vendor) | F-08 target only; interim fix still required |
| A-13 MUV unique-visitor dedup | OPEN, money blocker | F-03, F-05, F-06 design; FR-111/112 |
| A-14 span-time mid-term behaviour | OPEN, money blocker | Span-prepay mid-term; no cancel/downgrade rule (see F-14 context) |
| OQ-S6-5 invoice assembly order | PROPOSED | F-14 |
| OQ-22a S3 +14 offset trigger | OPEN (PM) | S3 dunning config |
| OQ-NEW-BC, OQ-NEW-MUVQ, A2/A4 | CONFIRM PM | MUV overage math; add-on caps |

---

## 5. Findings index

| ID | Severity | Blocking | Owner | One-line |
|---|---|---|---|---|
| F-01 | CRITICAL | YES | t_b624a0ec | API-key cache hit bypasses subscription gate |
| F-02 | CRITICAL | YES | t_b624a0ec | P0 topup fix not crash-safe; OQ-10 unresolved |
| F-03 | MAJOR | YES (FR-112) | t_b624a0ec | MUV marker and counter non-atomic |
| F-04 | MAJOR | YES (FR-405) | t_b624a0ec | MUV period close has no freeze or lateness rule |
| F-05 | MAJOR | YES (FR-112) | t_b624a0ec | visitorHash key rotation TBD; overcount risk |
| F-06 | MAJOR | YES (perf sign-off) | t_b624a0ec | marker no TTL; hot tenant counter |
| F-07 | MAJOR | YES (S6) | t_b624a0ec | add-on and span lines lack unique idempotency keys |
| F-08 | MAJOR | NO (HMAC blocked F-4) | t_b624a0ec | webhook compare, replay TTL undefined |
| F-09 | MAJOR | YES (P4-N1 widget) | t_b624a0ec | widget redirect trust and state binding unspecified |
| F-10 | MAJOR | YES (S1 channel) | t_b624a0ec | resolver has no add-on input; precedence undefined |
| F-11 | MAJOR | YES (FR-118) | t_b624a0ec | add-on audit has no schema fields |
| F-12 | MAJOR | YES (P5) | t_b624a0ec | owner exclusion not in code; OQ-3 open; over-restore |
| F-13 | MAJOR | YES (P5-N7) | t_b624a0ec | gate has no fail-closed rule; TTL 5m vs 60s |
| F-14 | MINOR | NO | t_b624a0ec | clamped credit discarded to note |
| F-15 | MAJOR | YES (P1 bug-fix) | t_b624a0ec | P1 says `:814` correct; it is seconds-enum bug |
| F-16 | MAJOR | YES (FR-401) | t_b624a0ec | broadcast reserve: no release, partial, or leak rule |
| F-17 | MINOR | NO | t_b624a0ec | MUV/broadcast invariant and marker owner not stated |
| F-18 | MINOR | NO | t_b624a0ec | dead second credit path; timingSafeEqual length |
| F-19 | MINOR | NO | t_b624a0ec | grace migration list incomplete; D3 stamp |
| F-20 | MINOR | NO | t_b624a0ec | refresh-hash key rotation; legacy reuse detection |

Severity counts: CRITICAL 2 (F-01, F-02). MAJOR 12 (F-03 to F-13, F-15, F-16; F-08 is MAJOR but non-blocking). MINOR 5 (F-14, F-17, F-18, F-19, F-20). Total 19.

---

## 6. Routing

- Blocking CRITICAL (F-01, F-02) → back to t_b624a0ec (TRD owner). TRD cannot be signed off until resolved.
- MAJOR → to be routed as a follow-up docs card for the TRD owner. No follow-up card has been created by this reviewer yet; the orchestrator should create it from section 5. Not inline edits by this reviewer.
- MINOR → logged here; no block.
- This reviewer did not amend any TRD file. Scope: `trd/new-auth-flow/` read-only for this review, plus this report file.

Verdict repeated: **NOT APPROVED** (two CRITICAL blockers, F-01 and F-02).
