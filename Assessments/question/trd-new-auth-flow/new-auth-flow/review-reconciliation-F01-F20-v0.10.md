# Security review reconciliation — F-01..F-20 against TRD v0.10

**Scope**: findings `F-01`..`F-20` and open questions raised in
`review-trd-new-auth-flow-v0.2.md` (review of TRD v0.2), reconciled against the
**current** revision of the new-auth-flow TRD and its phase documents.

**Reconciled revision**: consolidated TRD `trd-new-auth-flow-subscription-registration.md`
**v0.10** (2026-11-09) plus `phases/trd-00-foundation.md`,
`phases/trd-P1-login-session-lifecycle.md`,
`phases/trd-P4-subscribe-payment-pending.md`,
`phases/trd-P5-subscription-gating.md` (v0.8),
`phases/trd-S-subscription-catalog-billing-migration.md`.

**Change record basis**: `CHANGELOG-v0.3.md` (the security-fix release that answered
F-01..F-20) through `CHANGELOG-v0.10.md` (release-impact ruling, docs only).

**Method**: for each finding, grep the `[REV F-xx]` citation stamp across all
non-review, non-changelog documents, then read the surrounding section and judge
whether the design text actually discharges the finding's required fix — not whether
a stamp exists.

**Verdict**: **20 of 20 findings are addressed in the design text.** No critical or
major finding remains open. Five residual items are logged below as minor; none
blocks sign-off of the TRD. Two of them (R-1 traceability, R-2 API-key TTL) must be
re-checked at implementation time, not at design time.

---

## 1. Finding-by-finding closure

| ID | Severity (review) | Status | Where it is discharged now |
|---|---|---|---|
| F-01 | Critical | **Closed** | TRD §6.5.1 enforcement-layer table: the `SUBSCRIPTION:{companyId}` check must run on **both** `api-key.guard.ts` branches — after the cache get and before the early `return true` at `:88-91`, **and** after `validateApiToken` on the miss path. Company id taken from the cached `User` (`user.company.companyId`). Negative test added in TRD §9.x ("REST API-key call with a hot cached key"). |
| F-02 | Critical | **Closed** | TRD §6.4.1: OQ-10 closed, replica set confirmed, **Option A mandatory** (conditional `findOneAndUpdate` on `status: { $ne: Paid }` plus the credit, in one Mongo session). Option B explicitly rejected. Crash-safety rule and acceptance AC-2 (replay `Paid` twice → token increases once) present. Carried into P4 step P4-N1 and S step 1. |
| F-03 | Major | **Closed** | TRD §6.7.1b + S doc: MUV marker insert and counter `$inc` are one transaction; atomicity option chosen rather than left open. |
| F-04 | Major | **Closed** | TRD §6.7.1b: period-close freeze plus explicit lateness rule for events arriving after close. |
| F-05 | Major | **Closed** | TRD §6.7.1b: `visitorHash` carries a **keyId per period**, so the hashing key can rotate per period without cross-period correlation. |
| F-06 | Major | **Closed** (with tracked perf gate) | TRD §8.3 / §7.1: marker TTL 90d; hot-path budget "marker insert + counter `$inc` in one transaction must fit p95 ≤ 20 ms added per inbound event" — explicitly **provisional, to be replaced by the NFR-001 benchmark before enabling**. See residual R-4. |
| F-07 | Major | **Closed** | Unique idempotency keys per recurring line type: `addon:{subscriptionId}:{addonType}:{periodKey}`, `span-prepay:{subscriptionId}:{periodKey}`, with a unique index on `billing_arrears_line` (TRD §7.1) and a re-run test ("run the renewal job twice → one line per addon type"). Mirrored in S §… FR-609/FR-610 rows. |
| F-08 | Major | **Closed** (interim) | TRD §6.4.3 + S §3.2 + P4: interim fix required and **not** blocked by F-4 — replace the `!==` compare at `webhook-payment.guard.ts:28` with `crypto.timingSafeEqual` **after a length check first** (unequal lengths otherwise throw → 500 instead of 401). Target HMAC-SHA256 over `timestamp + '.' + rawBody`, `±300 s` skew, replay cache keyed on **signature** with TTL `>= 600 s` (≥2× skew). HMAC itself stays blocked on F-4 — see residual R-3. |
| F-09 | Major | **Closed** | TRD §6.4.5 + P4 §…:249-272: the APIBayar widget redirect carries **no authority**; `Pending → active` happens only inside `WebhookPaymentBill` after the F-08 guard and the F-02 transition; `referenceId` bound to owner `companyId` + `userId`; webhook amount compared against the stored `requestAmount`. |
| F-10 | Major | **Closed** | TRD §6.8 (resolver, ~L845-866) + S §2.x: `resolveEntitlement` takes `addons?: AddonEntitlement[]`; counts `effective = tierLimit + sum(paidAddons.quantity)`; booleans `tierAllows(feature) OR addonGrants(feature)`; tier ceiling still bounds Business (add-on channel-open stays disabled, AC-22). Four precedence cases unit-tested (S step 6). |
| F-11 | Major | **Closed** | `subscription_addon_audit` schema fixed in TRD §7.1: `{ companyId, subscriptionId, actorUserId, actorRole, action (add\|remove), addonType, quantity, effectivePeriodKey, requestId, createdAt }`, **append-only, no update path**, index `{ companyId: 1, createdAt: -1 }`. Required for both owner in-app mutation (FR-118) and SuperAdmin provisioning (S step 9). |
| F-12 | Major | **Closed from code** | OQ-3 closed: the owner **is** a `member` row (`member.service.ts:552`, `createWithTenant` `:583-591`, triggered by `COMPANY_ROLES_CREATED` at `user.controller.ts:253`). Exclusion key is `userId !== company.owner.userId` (X-D8), **never the role code** (owner shares role ADMIN). Reactivation restores only rows with `deactivationReason = SUBSCRIPTION_EXPIRED`; the new nullable field is specified because neither `member` nor `auth` has it today. |
| F-13 | Critical | **Closed** | TRD §6.5.1 "Miss / Redis error (all layers)" row: **fail-closed**. On a `SUBSCRIPTION:{companyId}` miss, read payment-service gRPC once and repopulate; if that read or Redis itself fails, **deny** with `SUBSCRIPTION_REQUIRED` — never default-allow. Metric `subscription_gate_blocked_total{reason="cache_unavailable"}`. Single TTL **60 s** plus event refresh, consistent with P5 `OQ-P5-3`. |
| F-14 | Major | **Closed** | TRD §6.9.x (FR-604) + S §5.3 step 7: a credit that would push the grand total below zero clamps the invoice at 0 and **carries the excess forward as a credit ledger row** keyed by the credit's own idempotency key (e.g. `referral-free-month:{referralId}:{targetPeriodKey}`) — explicitly *not* an audit note, because the excess is money owed to the customer. |
| F-15 | Major | **Closed** | P1 §6.1.1 / C-P1-2: the review's correction is adopted — **both** `app.controller.ts:814` (login, `Date.now() + CacheTTLEnum.ONE_WEEK`) and `:923` (refresh, `today + CacheTTLEnum.ONE_DAY`) add a **seconds** enum (`cache.enum.ts:32-33`) to milliseconds. Both move to millisecond arithmetic with a 7-day window; the misleading `// One Week` comment is corrected. Unit test P1-N3 asserts `expiresAt == now + 7d` after login **and** after refresh. |
| F-16 | Major | **Closed** | TRD §6.4.2 + S: broadcast quota uses an explicit **reserve-then-deduct** contract with a `wallet_reservation` record, so a failed send cannot silently consume quota and a concurrent send cannot double-spend. |
| F-17 | Major | **Closed** | TRD §6.9.1 + S §3.4: invariant — MUV counts **inbound visitors only**; broadcast outbound sends never create or increment a `muv_visitor_marker`. A visitor who receives a broadcast and replies counts once per channel per period via the per-channel unique index. Marker-write owner proposed as conversation-service (inbound pipeline), to be confirmed in the FR-112 card. |
| F-18 | Major | **Closed** | TRD §6.9.x + P4 §…:122 + S §3.5: `wallet.service.ts:515-528` `updateWalletCreditFromBilling` is confirmed a second, non-idempotent credit path (credits `billingCycle.totalAmount` via `updateToken`, no session, no idempotency key) with **no non-spec caller** in `backend/apps` or `backend/libs`. Rule: delete it, or apply the F-02 conditional-transition-plus-session pattern before wiring it. |
| F-19 | Minor (count correction) | **Closed** | The grace-period migration list is corrected to **three** sites, named in all three documents: `subscription.constant.ts:70` (`GRACE_PERIOD_DAYS = 10`), `subscription-expiry.processor.ts:95-109`, and the payment-service site. Dunning values move to `payment.dunning.*` env read via ConfigService (no hardcoding). |
| F-20 | Major | **Closed** | TRD §8.1 + P1 step 4: store `session.refreshTokenKeyId` with each refresh-token hash so `serverSecret` can rotate without a mass logout (verify with the key named on the row; retire an old key only after the longest refresh lifetime, 7d default per OQ-1). Legacy sessions have no hash, so reuse detection (X-D6) is **off** for them during a bounded dual-read window, after which they are force-revoked. |

**Severity roll-up (review v0.2 → now)**

| Severity | Raised | Closed | Open |
|---|---|---|---|
| Critical | 3 (F-01, F-02, F-13) | 3 | 0 |
| Major | 16 | 16 | 0 |
| Minor | 1 (F-19) | 1 | 0 |

---

## 2. Open questions raised or touched by the review

| ID | Status now | Basis |
|---|---|---|
| **OQ-3** — is the owner also a `member` row? | **CLOSED v0.3, from code: YES** | F-12. Recorded identically in TRD §11.1, P5 §…:239, and foundation §…:494. Query shape fixed: exclude `member.user === company.owner.userId`. |
| **OQ-8** — which dunning schedule governs? | **CLOSED 2026-11-05 (D3, human)** | PRD schedule governs (S3 FR-302); the +10-day grace in `subscription-expiry.processor.ts` is retired as the target and logged as the F-19 migration item. |
| **OQ-10** — can the topup fix rely on Mongo transactions? | **CLOSED v0.3: YES** | F-02. 3-member replica set confirmed (`devops/cluster.yaml:158-166`, `deploy-mongodb.sh:4`); payment-service already uses transactions (`payment.service.ts:306-307`, `:352-353`). |
| **OQ-R1** — RI-1 vs RI-4 conflict at rollout | **CLOSED 2026-11-09 (human ruling)** | `CHANGELOG-v0.10.md`. **RI-4 governs**: no forced logout at rollout, existing sessions continue, the owner-only rule for `suspended` takes effect at the **next status change**. RI-1's "members blocked from login NOW at rollout" clause is explicitly overridden and named as overridden; RI-1's owner-only and fresh-start rules stand. |
| **OQ-P5-3** — subscription cache TTL | **Consistent** | TRD §6.5.1 and P5 agree on a single 60 s TTL plus event refresh. No residual 5-minute value remains in the design text. |
| OQ-R2 | ~~**OPEN, PM-owned**~~ **CLOSED 2026-11-10 (PM answer a; status note added by TRD v0.22 sync)** | At v0.10 this was open: whether `expired` needs anything beyond D-P5-1. PM answer: no — D-P5-1 alone governs `expired`; RI-1 `expired` clause struck; `expired` NOT moved to `suspended`. See consolidated TRD §11.3 and `CHANGELOG-v0.22.md`. Not a security or performance question. |
| OQ-R3, OQ-R4 | **PM-owned** (at v0.10: open). Status as of TRD v0.22: OQ-R3 open — PM decision pending; OQ-R4 DEFERRED to pre-release engineering (v0.21) | Release-impact / sizing questions (how many `overdue`/`suspended`/`expired`/`terminated` tenants exist; migration design; release comms). Not security or performance questions — outside this review's scope, correctly parked with the PM. |
| OQ-1 — refresh lifetime | **Open by design, defaulted** | F-20 depends on it only for the key-retirement window; 7 d default is stated. Acceptable. |

---

## 3. Residual items (minor — logged, not blocking)

**R-1 — Code anchors are not re-verified against HEAD.**
A large number of file:line anchors across the TRD and phase docs carry an explicit
`[UNVERIFIED (not re-checked)]` marker (e.g. `api-key.guard.ts` line numbers in §6.5.1,
`wallet.repository.ts:82-85`, `wallet-transaction.schema.ts:11-12`,
`member.service.ts:1378-1420`, `member.repository.ts:638-646`,
`subscription.constant.ts:70`, `quota-usage.service.ts:426-428`,
`broadcast-reset.processor.ts:177`). The marker is honest and the design reasoning does
not depend on the exact line numbers, so this is not a design defect. It *is* an
implementation hazard: each implementation card must re-locate its anchor before
editing. **Fixed looks like**: each card's first step re-greps its anchors and updates
the card body if the line has moved.

**R-2 — API-key cache TTL remains the weak link behind F-01.**
`API_KEY:{key}` entries are cached with their own TTL (`session.service.ts:194`). The
TRD correctly makes the `SUBSCRIPTION:{companyId}` key the authority rather than the
API-key cache, and documents the API-key TTL as residual, but the actual TTL value is
not stated in the design. **Fixed looks like**: the P5 card states the concrete
`API_KEY` TTL and asserts that a revoked subscription is denied within that bound, with
the test from §9.x extended to cover a key cached *before* the subscription lapsed.
One dependency is still unconfirmed: the company-id field on the cached `User`
(`user.company.companyId`) is to be verified in P5-N8.

**R-3 — Webhook HMAC is still deferred behind blocker F-4.**
F-08's interim fix (`timingSafeEqual` + length check, replay TTL ≥ 600 s) is required
and unblocked, but the target state — HMAC-SHA256 with a rotating secret — remains
blocked on F-4 (secret-rotation infrastructure). Until then the webhook is
authenticated by a static shared secret compared in constant time: replay-resistant and
timing-safe, but not forgery-resistant if the secret leaks. This is a correctly
recorded accepted risk with a named blocker, not a gap. **Fixed looks like**: F-4
delivered, then FR-403's HMAC acceptance tests enabled.

**R-4 — MUV hot-path performance budget is provisional.**
The p95 ≤ 20 ms added-per-inbound-event budget for the marker insert + counter `$inc`
transaction (F-06) is explicitly provisional and gated: it must be replaced by the
NFR-001 benchmark *before enabling*. The gate is the right control, but no benchmark
exists yet, so the transactional MUV path has no measured cost. **Fixed looks like**:
NFR-001 benchmark run on representative inbound volume, the measured p95 written back
into §8.3, before the MUV counter is switched on.

**R-5 — Historical changelogs still carry superseded statuses.**
`CHANGELOG-v0.9.md` lines 20 and 25 still describe OQ-R1 as OPEN. `CHANGELOG-v0.10.md`
anticipates this and states that the only live status is the CLOSED one in consolidated
§11.3, with the v0.9 text kept deliberately as the record of the v0.9 state. No action
required; noted so a future reader does not read a historical changelog as current.

**R-6 (added v0.19, 2026-11-09, PM ruling) — APIBayar webhook: static-secret auth accepted for now.** Owner: PM. Status: **ASSUMED — accepted for now; PM to confirm explicitly.** Not a closed security finding; F-4 stays a documented residual. Source: `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:24-29` (`request.headers[header]` vs `payment.apiBayar.webhookSecret`, compared with `!==` at `:28`). Two residual risks, stated explicitly:
- (a) No request-body signature and no timestamp. A leaked webhook secret allows forged webhooks.
- (b) Plain string comparison, not timing-safe. The F-08 interim fix (`crypto.timingSafeEqual` after a length check, `R-3`/F-08) is required by the TRD but is **not yet applied** in code. It is a low-cost implementation card, not a docs change.

Re-verify trigger: APIBayar confirms a signing scheme, or the secret rotation policy changes.

---

## 4. Consistency checks performed

- **Citation coverage**: every `F-01`..`F-20` id has at least one `[REV F-xx]` stamp in
  a non-changelog, non-review document, and each stamped section was read to confirm the
  text discharges the finding rather than merely referencing it.
- **Cross-document agreement**: F-02 (Option A mandatory), F-08 (length check before
  `timingSafeEqual`, replay TTL ≥ 600 s), F-12 (owner excluded by `userId`, not role),
  F-15 (both `:814` and `:923`), and F-19 (three migration sites) are stated
  consistently in the consolidated TRD and in every phase document that repeats them.
  No contradiction found.
- **Cache TTL**: single 60 s value for `SUBSCRIPTION:{companyId}` in both TRD §6.5.1 and
  P5; no leftover 5-minute variant.
- **Fail-closed**: no layer in the §6.5.1 table defaults to allow on cache miss or Redis
  error.
- **Version trail**: consolidated TRD at v0.10 (2026-11-09), P5 at v0.8; the F-01..F-20
  closures landed in the v0.3 security-fix release and survive unchanged through v0.10,
  which only amended release-impact items (RI-1 member clause, RI-4, OQ-R1).

---

## 5. Sign-off

The security review of TRD v0.2 is **reconciled**: all 20 findings, including the three
critical ones, are discharged in the v0.10 design text, and the three open questions the
review depended on (OQ-3, OQ-8, OQ-10) are closed from code or by human ruling. The five
residual items above are minor and tracked; R-1, R-2 and R-4 are re-check obligations
that belong to the implementation cards, and R-3 is an accepted risk with a named
blocker (F-4).

No finding is downgraded in this reconciliation. Nothing here reopens a closed decision.
