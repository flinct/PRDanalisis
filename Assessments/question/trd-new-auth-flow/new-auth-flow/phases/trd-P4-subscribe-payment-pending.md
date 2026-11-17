# TECHNICAL REQUIREMENT DOCUMENT (TRD) — PHASE P4 SUBSCRIBE, PAYMENT PENDING, TOPUP MONEY PATH

**Artifact type**: TRD phase file (P4: subscribe flow, pending-payment lifecycle, topup money path)
**Feature**: New Auth Flow — Re-engineering Registration & Subscription (P1–P8 auth suite + S1–S6 subscription redesign)
**Phase**: P4 of 7 (PRD numbering). Owns P4-N1..N12 (N10..N12 added in v0.2) and S4 FR-401..404 (money path). S4 FR-405 is display-only in this phase (P4-N12); the money line is owned by consolidated §6.9.1. Subscription machinery (proration, upgrade, renewal) is protected as-is. Downgrade is removed (LOCKED PM 2026-11-06).
**Version**: v0.16
**Status**: Draft — NOT frozen. PRD suite is PRE-BRIEF (see GOV-1). Do not start implementation cards from this document until Brief → Gate A → Freeze is complete. **Exception:** P4-N1 (AUTH-12 topup double-credit, P0) may proceed as a bug fix per the PRD governance notice and TRD §4 track 0a. **v0.3:** OQ-10 closed/Option A mandatory ([REV F-02]), F-08 timingSafeEqual fix, F-09 widget redirect trust rules — see §5 decisions.
**Source section line range**: consolidated TRD `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.1, 1259 lines). Extracted: §6.4 (L521–602, incl. §6.4.1 L523–543 topup fix) and §9.4 (L959–961). Cross-references to §5, §7.1, §10 and §11 are noted inline. Source file not edited.
**Parent PRD**: [`prd/new-auth-flow/P4-subscribe-payment-pending.md`](../../../prd/new-auth-flow/P4-subscribe-payment-pending.md) (v0.1, 2026-10-29, Draft, PRE-BRIEF bypass). Index: [`prd/new-auth-flow/00-index-dependency-map.md`](../../../prd/new-auth-flow/00-index-dependency-map.md). Sub-PRD for packages and lifecycle (canonical source for P4-N9 names and prices): `prd/new-auth-flow/subscribtion-new/`.
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-06

**Verification marks**: **✔** verified by reading source in this pass, **◐** partially verified, **P** taken from the PRD or source TRD, **✖** not verified (assumption). **v0.2 code-cite status:** cites listed in `trd/new-auth-flow/CHANGELOG-v0.2.md` §2a were re-read against source on 2026-11-05. Every other pre-v0.2 code `path:line` in this file is **UNVERIFIED (not re-checked)**. When code and this document disagree, **the code wins. Fix this file.**

**Revision (v0.13, 2026-11-09):** OQ-S5-2 CLOSED (human ruling 2026-11-09; docs only): §3 suspended-reactivation paragraph now states that "no carry-over" covers subscription time and benefits only; unpaid invoices from the previous subscription are kept and included in the new invoice (S slice §4.5 f). See `trd/new-auth-flow/CHANGELOG-v0.16.md`. **Prev (v0.12, 2026-11-09):** consistency sweep (docs only): MUV-Q note in §3.12 (P4-N12) changed from "Open" to CLOSED (OQ-NEW-MUVQ, v0.4, Basic 300 intended); no ruling changed. See `trd/new-auth-flow/CHANGELOG-v0.14.md`. **Prev (v0.11, 2026-11-09):** OQ-21 CLOSED (human ruling): pending-payment TTL = **24h**, sweep cron = **every 15 minutes**, both config under a `payment.*` env key read via ConfigService (F-19 precedent). A `Pending` payment older than 24h is swept to `Expired`; on expiry the sweeper releases any slot it reserved (voucher-backed subscribe flows: delete the PENDING voucher redemption and decrement the voucher global-usage counter via `VoucherService.releasePendingRedemptions`, `voucher.service.ts:945-964`, restoring the voucher quota). OQ-6 CLOSED (route stays `/settings/subscriptions/*`; PRD `/subscription` is a PRD defect, flagged for PM). Docs only; no security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.16 | 2026-11-10 | **G-1..G-3 wording synced to PM answers 2026-11-10 (docs only, no code; F-4 NOT closed).** G-1 confirmed release blocker (OPEN, release gate, owner Backend). G-2 owner Shared (Ops + Backend), cutover = two-secret window (OPEN, release gate; backend guard card after GOV-1). G-3 pending APIBayar vendor reply, NOT a release blocker, stays NOT APPLICABLE (conditional; re-verify). Changed: §5 webhook row and gate bullets, §7 gate line. Full list: `trd/new-auth-flow/CHANGELOG-v0.22.md` |
| v0.15 | 2026-11-09 | **F-4 release gates G-1..G-3 added to §5 and §7 (docs only, no code; F-4 NOT closed).** Webhook signing row and forgery bullet now point to the gates; IP allowlist conditional (G-3, NOT APPLICABLE as of 2026-11-09). Full list: `trd/new-auth-flow/CHANGELOG-v0.20.md` |
| v0.14 | 2026-11-09 | Vendor blockers per PM ruling 2026-11-09 (docs only): F-2 P4-N2 ASSUMED, no APIBayar status-inquiry endpoint (verified: only outbound call is `gateway.service.ts:34`); P4-N3 TTL fallback is the design; OQ-P4-1 RESOLVED-BY-CODE. F-4 webhook static secret ASSUMED accepted for now, residual R-6. Full list: `trd/new-auth-flow/CHANGELOG-v0.19.md` |
| v0.13 | 2026-11-09 | OQ-S5-2 CLOSED (docs only): suspended reactivation keeps unpaid invoices from the previous subscription (fresh start governs the subscription, not the debt). Full list: `trd/new-auth-flow/CHANGELOG-v0.16.md` |
| v0.10 | 2026-11-09 | Human rulings synced (docs only): OQ-NEW-A14 residual CLOSED (`totalDays` = full paid span, not transaction month; `calculateProrata` span-input GAP) — §3.11 upgrade note, §8 upgrade test row, §9 OQ-NEW-A14 row. A-13 follow-up CLOSED (MUV dedup per PLATFORM, `platformId`) — §9 OQ-NEW-A13 follow-up and P4-N12 wording. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.11.md` |
| v0.9 | 2026-11-06 | Reactivation path clarified (docs only): from `suspended` the owner's package choice is a NEW subscription via CreateSubscription (fresh start, no reuse or carry-over; [v0.13 note: "carry-over" means subscription time and benefits; unpaid invoices survive, §3 suspended-reactivation paragraph]). Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md` |
| v0.8 | 2026-11-06 | Batch-2 PM answers synced (docs only). OQ-P4-3 and OQ-P4-4 CLOSED. P4-N2 row: B on vendor confirmation (OQ-P4-1); fallback = P4-N3, decided. OQ-NEW-A2/A4 CLOSED as written. OQ-P4-1 vendor item stays OPEN. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | P4 PRD v0.2 (2026-11-04) additions: P4-N10 (2-step activate channel and add-on), P4-N11 (span-time), P4-N12 (MUV disclosure). D-P4-1 explicit (payment method inside APIBayar widget, no SatuInbox picker). Prices LOCKED, OQ-14 closed. Tier names Basic/Pro/Business/Custom. Tests and handoff added. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.7 | 2026-11-06 | LOCKED PM no downgrade package (upgrade only): R4-3 struck and DIHAPUS; "downgrade" removed from scope/non-goals/§3.11/OQ-P4-3; OQ-NEW-A14 downgrade part CLOSED (mid-term cancel and upgrade span-time rules unchanged). Full list: `trd/new-auth-flow/CHANGELOG-v0.7.md` |
| v0.6 | 2026-11-06 | OQ-NEW-A14 / A-14 CLOSED (PM 2026-11-06 LOCKED): mid-term cancel = no refund, no credit, access to end of paid period, no renewal; mid-term upgrade = prorata of remaining days of current period via `calculateProrata`. §3.11 'mid-term OPEN' note replaced by the rules; §1 P4-N11 row, §8 mid-term test row, §9 OQ-NEW-A14 row and §10 item 8 updated. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.6.md` |

---

## 0. Scope of this phase

P4 = user picks a package (D4) → launcher (D5) opens the APIBayar hosted widget → payment log is `Pending` → webhook activates the subscription or credits the wallet.

The subscribe engine is mature. The gaps are:

1. **Pending-state handling**: reconcile when a webhook is lost, expiry processor, no stacking on retry, cancel handler.
2. **P0 money bug**: topup webhook double-credit (P4-N1 = FR-402 = AUTH-12).
3. **Frontend**: D5 becomes a launcher. The in-house method list is removed.

Non-goals (PRD §1.2): no rebuild of proration, upgrade, renewal or quota model. No in-house payment gateway. No in-house method picker.

---

## 1. Traceability (PRD → this phase)

| PRD item | Requirement | Source TRD section | Priority | Blocked by |
|---|---|---|---|---|
| P4-N1 (AUTH-12/B3, FR-402) | Topup webhook idempotency | §6.4.1 | **P0** | OQ-10 CLOSED v0.3 ([REV F-02]); Option A mandatory |
| P4-N2 (CW-1/N8) | Status inquiry / reconcile to APIBayar | §6.4.4 | P1 | **ASSUMED not used (F-2, PM 2026-11-09); P4-N3 TTL is the design** |
| P4-N3 (CW-2/N9) | Pending-payment expiry processor (billing and topup) | §6.4.4 | P1 | OQ-21 **CLOSED (2026-11-09): TTL 24h, cron every 15 min** |
| P4-N4 (GAP-1/N12) | Guard against stacking pending logs on retry | §6.4.4 | P1 | none |
| P4-N5 (GAP-2/N13) | "Batalkan" (cancel) handler sets `Cancelled` | §6.4.4 | P2 | as-built handler not verified (see §5) |
| P4-N6 (N11, D-P4-2) | D5 revised to APIBayar widget launcher | §6.4.5, §6.11 | P2 (design) | none |
| P4-N7 (S-7) | Landing pricing preselects plan | §6.11 (out of P4 body; listed for traceability) | P2 | new intent store |
| P4-N8 (§6.2) | Reminder and comeback copy aligned with new expiry semantics | §6.5.6 (out of P4 body) | MED | partly exists (`payment.service.ts:729` [UNVERIFIED (not re-checked)]) |
| P4-N9 (X6) | Package naming and prices | §6.4.6 | MED (resolved naming and prices, v0.2) | none (OQ-14 closed v0.2) |
| P4-N10 (v0.2, P1) | 2-step onboarding: Activate Channel (`I7PVC`) then optional Add-on offer (`pjtSY`) before D5 | §3.9, §3.10, §3.8 | P1 | none (S1 FR-116/117 are config and dev) |
| P4-N11 (v0.2, P1) | D4 span-time picker 1/6/12 months; D5 effective prepay price | §3.11 | P1 | A-14 CLOSED (v0.6): mid-term rules §3.11 |
| P4-N12 (v0.2, P2) | D4/D5 disclose MUV quota and Rp 300/visitor overage (information, not charge) | §3.12 | P2 | MUV-Q (`00-MASTER §5 :164`) for Basic value shown; A-13 closed (Rule A) + A-13 follow-up CLOSED v0.11 (per platform) for dedup wording |
| S4 FR-405 (v0.2) | MUV overage arrears: P4 only displays; the money line is S4 §3.6 | §3.12 (display only) | — | **A-13** (counter input) |
| R4-1..R4-8 | As-built protected behavior | §6.4.5 | must not regress | none |
| S4 FR-401 | Broadcast reserve-then-deduct | §6.4.2 | — | **F-3** (not sized) |
| S4 FR-403 / NFR-003 | Webhook HMAC and replay protection | §6.4.3 | — | **F-4** (APIBayar signing scheme) |
| S4 FR-404 | Per-channel delivered table | §6.9 (out of P4 body) | — | **F-9** |

---

## 2. Current-state (verified, P4 surface)

| Claim | Evidence | Status |
|---|---|---|
| Topup webhook handler `handleTopupWebhook` has no `status !== Paid` guard. It always updates the transaction, then does `$inc` on the wallet when status is Paid | `backend/apps/payment-service/src/app/services/wallet.service.ts:459` [UNVERIFIED (not re-checked)] (handler), `:480` (tx update), `:488` (Paid branch), `:494` (`walletRepository.updateToken`) | ✔ |
| Only a `Cancelled` short-circuit exists before the update (not a Paid check) | `wallet.service.ts:473-478` [UNVERIFIED (not re-checked)] | ✔ |
| `walletRepository.updateToken` is a plain `$inc`, optional `session` param, no status condition | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:81-101` [UNVERIFIED (not re-checked)] (session param at `:82-85`) | ✔ |
| `deductToken` has an atomic `$expr: { $gte: ['$token', amount] }` guard | `wallet.repository.ts:106-120` [UNVERIFIED (not re-checked)] | ✔ |
| `wallet_transactions.referenceId` is `unique: true` | `backend/apps/payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)] | ✔ |
| Topup lookup is by referenceId | `wallet-transaction.repository.ts:34-36` [UNVERIFIED (not re-checked)] (`findByReferenceId`) | ✔ |
| The base repository `findOneAndUpdate` takes `(filter, update, userId?, populate?, options?)`. The third argument is `userId`, not a session | `backend/libs/common/src/lib/repositories/index.ts:129-135` [UNVERIFIED (not re-checked)] | ✔ |
| The wallet-transaction repository has no session-aware conditional update | `wallet-transaction.repository.ts` (no such method) | ✔ |
| Mongo transactions are already in use in payment-service (`startSession` + `startTransaction`) | `backend/apps/payment-service/src/app/services/payment.service.ts:306-307` [UNVERIFIED (not re-checked)], `:352-353` | ✔ (evidence the deployment supports transactions; replica-set topology still to confirm, ◐) |
| `cancelPendingByCompany` only touches `type: TOPUP` and runs only when a new topup starts | `wallet-transaction.repository.ts:57-65` [UNVERIFIED (not re-checked)]; called at `wallet.service.ts:164` [UNVERIFIED (not re-checked)] | ✔ |
| No `@Cron` in payment-service | grep of `backend/apps/payment-service/src` returns no `@Cron` | ✔ (P4-N3 missing) |
| Billing pending logs are created `Pending` with no existing-cycle check | `payment.service.ts:500` [UNVERIFIED (not re-checked)] (`requestPaymentBill`), `:520-526` (`paymentLogRepository.create`, Pending at `:525`) | ✔ (P4-N4 gap) |
| Zero-amount bypass | `payment.service.ts:516-518` [UNVERIFIED (not re-checked)] (`handleZeroAmountPayment` at `:517`) | ✔ |
| Zero-amount path is idempotent on billing cycle status | `payment.service.ts:588` [UNVERIFIED (not re-checked)] (`!== COMPLETED` check) | ✔ |
| Billing webhook path is idempotent on billing cycle status | `payment.service.ts:723` [UNVERIFIED (not re-checked)] (`!== COMPLETED`). PRD cites `:722`. Drift of 1 line | ✔ |
| Renewal branch | `payment.service.ts:777-788` [UNVERIFIED (not re-checked)] (`periodStart >= endDate` → `extendSubscriptionPeriod`) | ✔ |
| Reminder cancel on Paid | `payment.service.ts:729-731` [UNVERIFIED (not re-checked)] (`cancelScheduledReminders`) | ✔ (P4-N8 partly exists) |
| Webhook auth is a static header value compare, no HMAC, no timestamp | `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]; route `backend/apps/api-gateway/src/app/payment/payment-webhook.controller.ts:21-22` [UNVERIFIED (not re-checked)] | ✔ (F-4) |
| `ApibayarPaymentStatusEnum` = `Pending \| Paid \| Expired \| Cancelled` | `backend/libs/common/src/lib/enums/index.ts:1399-1404` [UNVERIFIED (not re-checked)] | ✔ |
| `callApiBayar(referenceId, nominal)` posts to `/widget/token/server` | `backend/apps/payment-service/src/app/services/gateway.service.ts:33` [UNVERIFIED (not re-checked)] (method at `:33`, URL build `:34`) | ✔ (file read 2026-11-05: `:33` is `async callApiBayar(referenceId, nominal)`, `:34` builds `/widget/token/server`) |
| APIBayar exposes a status-inquiry endpoint | Verified absent: the only outbound APIBayar call is `gateway.service.ts:34` (`POST /widget/token/server`) | ASSUMED (F-2, PM 2026-11-09) |
| Other packages-related service behavior (proration formula, quota roll-over) | Source TRD §6.4.5 (R4-1, R4-6) | P (not re-verified in this pass) |

**Correction to source TRD §6.4.1 (flag for the analyst):** the source snippet calls `walletTxRepo.findOneAndUpdate(filter, update, { session, new: false })`. That does not work against the current repository. The third argument is `userId`, so the `{ session }` object would be passed as a user id, and the session is silently dropped. The conditional transition therefore needs a **new, session-aware repository method** on `WalletTransactionRepository`. The snippet is kept as the target shape, not as copy-paste code.

---

## 3. Target design

### 3.1 P4-N1 — Topup idempotency (P0, FR-402 = AUTH-12)

**[REV F-02] OQ-10 is closed (v0.3). Option A is mandatory; Option B is rejected.** The deployment runs a 3-member MongoDB replica set (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`), and payment-service already runs transactions (`payment.service.ts:306-307`, `:352-353`). Crash-safety rule: the status transition and the credit commit in one transaction or not at all. A crash between them must roll back to pre-Paid, never leave "Paid without credit" and never credit twice. If a test environment cannot run transactions, raise it with the tech lead; do not ship the non-transactional variant.

```ts
// wallet.service.ts, inside a Mongo transaction (session param already exists: wallet.repository.ts:82-85 [UNVERIFIED (not re-checked)])
// NOTE: the call below requires a NEW session-aware method on WalletTransactionRepository (not existing today).
const transitioned = await walletTxRepo.findOneAndUpdateIfNotPaid(  // proposed name
  { referenceId, status: { $ne: ApibayarPaymentStatusEnum.Paid } },
  { $set: { status: webhookData.status, transactionId: webhookData.id, webhooksResponse: webhookData, paymentChannel: webhookData.channel, paymentMethod: webhookData.method } },
  { session, new: false },
);
if (!transitioned) return; // already Paid, idempotent success
await walletRepo.updateToken(wallet._id, requestToken, session); // credit once
```

Rules:

- Keep the existing `Cancelled` short-circuit at `wallet.service.ts:473-478` [UNVERIFIED (not re-checked)] before this step.
- The status write and the credit must be in the same transaction. The current code writes the status first (`:480`) and credits later (`:494`) with no transaction. Both must move inside one session.
- Unique `referenceId` (`wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)]) bounds replays.
- Acceptance AC-2: same `Paid` webhook replayed twice → token increases exactly once (test in §8; source §9.4). **[REV F-02] Crash ACs (required):** (1) kill the process after the status write and before `updateToken`; after restart the transaction is rolled back and the token is unchanged, and a redelivered `Paid` webhook then credits exactly once; (2) two concurrent `Paid` webhooks credit exactly once.
- **[REV F-18]** `wallet.service.ts:515-528` `updateWalletCreditFromBilling` is a second, non-idempotent credit path with no non-spec callers (verified). Delete it, or apply this same pattern before wiring it.

~~Option B (fallback)~~ **Rejected ([REV F-02]).** `if (tx.status === Paid) return;` before update is not atomic under concurrent webhooks. Kept here only so the history is readable.

### 3.2 P4-N3 — Pending expiry processor (by-age, billing and topup)

- New `@Cron` processor in payment-service. Expires `Pending` rows older than TTL, for both `wallet_transactions` (topup) and `payment_logs` (billing). Target status `Expired`.
- Schedule and TTL are **CLOSED (OQ-21, human ruling 2026-11-09): TTL = 24h, sweep cron = every 15 minutes.** Both are config under `payment.*` read via ConfigService (F-19 precedent), e.g. `payment.pendingTtlHours` = 24 and `payment.pendingSweepCron` = `*/15 * * * *` — never hardcoded. This SatuInbox TTL is the backstop to APIBayar's own expiry (OQ-P4-4): a `Pending` row older than 24h is swept to `Expired`. On expiry the sweeper releases any slot the pending payment reserved — for voucher-backed subscribe flows it deletes the PENDING voucher redemption and decrements the voucher global-usage counter (`VoucherService.releasePendingRedemptions`, `voucher.service.ts:945-964`), restoring the voucher quota; the subscription stays non-ACTIVE and the owner is routed to `/settings/subscriptions/*`.
- Keep `cancelPendingByCompany` (`wallet-transaction.repository.ts:57` [UNVERIFIED (not re-checked)]) unchanged. It stays as a topup-start cleanup.

### 3.3 P4-N4 — No stacking on retry (billing)

- In `requestPaymentBill` (`payment.service.ts:500` [UNVERIFIED (not re-checked)]), before `paymentLogRepository.create` (`:520`), look up an existing `payment_logs` row with the same `billingCyclesId` and `status: Pending`. Reuse it. Do not create a second one.
- Index: partial unique `{ billingCyclesId: 1 }` with `partialFilterExpression: { status: 'Pending' }` (source §7.1). This is ✖ until schema is read. Confirm no existing unique index conflicts before creating it.

### 3.4 P4-N2 — Reconcile (ASSUMED not used, PM 2026-11-09)

- **F-2 ASSUMED: APIBayar exposes no status-inquiry endpoint.** Verified: `backend/apps/payment-service/src/app/services/gateway.service.ts` has exactly one outbound APIBayar call, `POST {baseUrl}/widget/token/server` (`:34`). No status call exists.
- The design is the P4-N3 TTL fallback (§3.2). P4-N2 is not built. **Gap to note:** the P4-N3 sweep is itself not yet built; there is no pending-expiry `@Cron` in payment-service today.
- Re-verify trigger: APIBayar publishes an inquiry endpoint. Only then is a reconcile call designed.

### 3.5 P4-N5 — Cancel handler

- The PRD asks for a "Batalkan" button on the pending frame to set the transaction `Cancelled`. The as-built handler was not located in this pass (✖). Analyst or backend engineer must confirm the existing cancel path before designing a new RPC. Any new RPC is proto-first (`backend/proto/payment.proto`, then `npm run generate-proto-types`).

### 3.6 P4-N6 — D5 launcher (frontend)

- D5 becomes a launcher: package summary plus a CTA that opens the APIBayar widget. The in-house method list is removed. Method choice happens inside the widget (D-P4-1, `P4:82`). SatuInbox builds no method picker.

### 3.7 Lifecycle (target)

```mermaid
stateDiagram-v2
    [*] --> Pending: request bill or topup, widget opened
    Pending --> Paid: webhook Paid, idempotent
    Pending --> Expired: webhook Expired or TTL cron
    Pending --> Cancelled: webhook Cancelled or user cancel
    Pending --> Pending: retry reuses same pending for same cycle, no stacking
    Paid --> [*]
    Expired --> [*]
    Cancelled --> [*]
```

### 3.9 P4-N10 — Activate Channel (step 1 after D4, v0.2)

Source: P4 v0.2 `P4:74`, flow `P4:126-156` (§3.2), canvas `I7PVC`. Backend contract in S1 FR-116/117 (`S1-package-catalog.md:168-174`).

- Screen after D4 (plan and span pick). WA Web is active and locked by default.
- User picks exactly 1 additional channel from {IG, FB, Widget, WA API, Email}. WA API is selectable only on Pro and Business (`P4:74`, S1 `:170`).
- Initial channel set is immutable after activation (FR-117, `S1:173`). Later changes go through add-on or remove-add-on (§3.10, FR-118).
- Backend: activation endpoint writes the initial channel set and enforces the tier rule. Tier check goes through the FR-120 resolver, not the FE.
- A user cannot proceed without a valid extra pick (AC-16, `S1:180`).

### 3.10 P4-N10 — Add-on offer (step 2, optional, v0.2)

Source: P4 v0.2 `P4:74`, S1 §11.1 (`S1:164-166`), FR-107 (`S1:81`), FR-113/114 (`S1:87-88`), AC-13/14/15/17 (`S1:177-181`), canvas `pjtSY`.

- Optional and skippable. Sections: Add-on Member (stepper max 100, price = active tier 99k/149k/199k, AC-13, AC-17), Add-on Channel (open a channel type Rp 300.000 per type per month, Basic and Pro only, Business disabled with note, AC-22 `S1:225`), Add-on Akun (Rp 25.000 per account per month, only for open types, per-type max WA Web 10, WA API 10, Widget 20, Email 10, FB 10, IG 10, AC-14/15).
- Every add-on is recurring and taxable (S6 FR-610, `S6:44`). Shown in the summary before D5.
- Data: `isAddon:true`, `type` in `{member, channel-open, channel-akun}` (§6 below).

### 3.11 P4-N11 — Span-time picker (D4, v0.2)

Source: P4 v0.2 `P4:75`; S1 FR-115 (`S1:89`); table `S1:61-65`; S6 FR-609 (`S6:43`, AC-9 `S6:58`).

- D4 offers 1, 6 and 12 months. 6 months bills 5 months of base price. 12 months bills 11 months.
- D5 summary shows duration and effective prepay price, for example Pro 12 months = 11 × 699k = Rp 7.689.000 before PPN (PPN on net, FR-609).
- **Mid-term rules (A-14 CLOSED, PM 2026-11-06, LOCKED; v0.6):**
  - Cancel mid-term: no refund and no credit for the unused time; no credit-ledger row. Access continues until the end of the paid period; no renewal after that.
  - Upgrade mid-term: prorate only the remaining days of the current period with the existing `calculateProrata` (`backend/apps/payment-service/src/app/services/payment.service.ts:1237-1249`). Charge = price difference (new minus old effective price) for the remaining days.
  - Downgrade: removed, no downgrade package (LOCKED PM 2026-11-06, upgrade only). Any package reduction is rejected by `LOWER_PACKAGE_NOT_ALLOWED` (R4-5). The downgrade transition processor (R4-3) is a removal target, not a protected behaviour.
  - **[GAP — OQ-NEW-A14 residual CLOSED 2026-11-09] `calculateProrata` must take the full paid span as input.** Human ruling: `totalDays` = the full paid span (e.g. ~365 days for 12 months), NOT the calendar month of the transaction date. The current code (`payment.service.ts:1240-1244`) derives `totalDays` from the transaction month. The upgrade-mid-term card must refactor `calculateProrata` to accept `spanDays` as a parameter and pass the span length (from `Subscription.durationMonths` + start date); formula `(newPrice - oldPrice) × remainingDays / totalDays` unchanged (consolidated §6.7.1c).
- Subscribe and renewal are in scope.

### 3.12 P4-N12 — MUV disclosure on D4 and D5 (v0.2)

Source: P4 v0.2 `P4:76`; S1 FR-111/112 (`S1:85-86`); S1 FR-102 MUV row (`S1:76`).

- Display only: tier MUV quota (Basic 300, Pro 500, Business 1000) and the overage rule (Rp 300 per visitor above quota, billed post-paid on the next invoice).
- No charge at subscribe time. The amount is computed by S4 FR-405 (consolidated TRD §6.9.1). P4 reads the quota only.
- Basic display value 300 is CLOSED as intended (OQ-NEW-MUVQ, v0.4, `00-MASTER §5 :164`). A-13 is RESOLVED (Rule A) with the follow-up CLOSED (v0.11): "unique visitor" is dedup per PLATFORM (keyed by `platformId`), summed across platforms; one person on two accounts of the same platform (e.g. two WhatsApp accounts) counts ONCE, one person on N distinct platforms = N.

### 3.8 Sequence: subscribe, pay, activate (v0.2 redrawn 2026-11-05)

> v0.2: redrawn to match §3.9 to §3.12 and D-P4-1. Order: span pick (P4-N11) and MUV disclosure (P4-N12) on D4, Activate Channel (P4-N10 step 1), optional Add-on offer (P4-N10 step 2), totals with add-on lines and span multiplier, D5 launcher (P4-N6), then the APIBayar widget, where the buyer picks the payment method (D-P4-1). SatuInbox sends no method list. The section sits after §3.12 by design: it is the end-to-end view of §3.9 to §3.12.

```mermaid
sequenceDiagram
    participant U as Owner
    participant FE as Frontend (omnichannel)
    participant GW as api-gateway
    participant PY as payment-service
    participant CH as Activation endpoint (owner TBD, S1 FR-116)
    participant APB as APIBayar widget
    participant AS as auth-service
    participant PS as people-service
    U->>FE: pick plan and span 1, 6 or 12 months (D4, P4-N11)
    FE->>GW: GET catalog for plan
    GW->>PY: catalog from S1 config (prices, MUV quota)
    PY-->>FE: prices, span effective prices, MUV quota and overage rule (P4-N12, display only)
    U->>FE: pick exactly 1 extra channel (P4-N10 step 1)
    FE->>GW: POST activate channel set
    GW->>CH: ActivateChannelSet, tier check via FR-120 resolver
    CH-->>FE: initial channel set stored (immutable, FR-117)
    U->>FE: optional add-ons (P4-N10 step 2, skippable)
    FE->>GW: POST add-on quote
    GW->>PY: quote with add-on lines and span multiplier
    PY-->>FE: totals with add-on lines, PPN on net
    U->>FE: continue to D5 launcher (P4-N6)
    FE->>GW: POST payment subscriptions (plan, span, add-ons, channels)
    GW->>PY: CreateSubscription
    PY->>PY: ensure no existing Pending for cycle (P4-N4)
    PY->>APB: callApiBayar referenceId, amount
    PY-->>FE: Pending and widget token
    FE->>APB: open hosted widget
    U->>APB: choose payment method and pay inside widget (D-P4-1)
    APB->>GW: POST payment-webhook Paid
    GW->>PY: WebhookPaymentBill, static-secret guard (F-4)
    PY->>PY: conditional transition, credit once (P4-N1)
    PY->>AS: subscription.activated (name not verified)
    PY->>PS: subscription.activated (name not verified)
    PS->>PS: reactivate non-owner members
    PS->>AS: user.reactivated per member (name not verified)
```

**Suspended reactivation (v0.9, 2026-11-06).** From `suspended` the owner chooses a package again. This is `CreateSubscription` on a NEW subscription record, not a transition of the suspended record. The suspended record stays `suspended`. No proration or carry-over of subscription time or benefits from the old subscription. **Debt is not forgiven (v0.13, OQ-S5-2 CLOSED 2026-11-09):** unpaid invoices from the previous subscription are read before `cancelPendingRecords` (`subscription.service.ts:1259`), kept out of its PENDING→FAILED sweep, and included in the new invoice as carried arrears, with a notice to the owner (S slice §4.5 f). The `subscription.activated` on the new record triggers the member restore shown above (only rows with `deactivationReason = SUBSCRIPTION_EXPIRED`, P5 §2.2).

Note: the event names `subscription.activated` and `user.reactivated` come from the source TRD. They are ✖ (not verified against the queue/publisher code in this pass). The activation endpoint owner is not fixed by S1 FR-116 and is an open item for §10.1.

**[REV F-09] Widget redirect and webhook trust (required).** The sequence above shows no return URL because none carries authority:

1. The widget's success or failure redirect is **display only**. The page it lands on reads subscription and payment state from the server. Nothing is activated, credited, or marked Paid because a browser reached a URL.
2. `Pending → Paid/active` happens only in the `WebhookPaymentBill` handler, after the [REV F-08] guard and the [REV F-02] conditional transition.
3. At creation, the pending record stores `companyId` and `userId` of the owner who started it. The status endpoint for a `referenceId` checks that the caller's `companyId` matches, and returns 404 otherwise (no existence leak). A `referenceId` taken from another tenant's URL therefore returns nothing.
4. Amount verification: the webhook handler compares `webhookData.amount` to the stored pending amount (`requestAmount` for billing, `requestToken` price basis for topup) and rejects with no state change on mismatch. It never trusts the webhook amount alone.
5. State binding: if a `state` or return token is added to the widget URL, it is an opaque server-generated value stored on the pending row, single use, and only used to resume the UI. It never authorises a state change. APIBayar's own redirect contract is unknown (F-2 inquiry blocked upstream); design no more than this.

---

## 4. Protected behavior (must not change in P4 work)

R4-1 proration `calculateProrata`. R4-2 upgrade carry-over and cancel of old subscription (`subscription.service.ts:707-729` [UNVERIFIED (not re-checked)]). ~~R4-3 downgrade delayed to old endDate (`:687-689`, `downgrade-transition.processor.ts`)~~ **DIHAPUS 2026-11-06 (LOCKED PM: no downgrade package).** R4-4 renewal extend (`payment.service.ts:777-788` [UNVERIFIED (not re-checked)]). R4-5 tier-order guard (`LOWER_PACKAGE_NOT_ALLOWED`, `SAME_PACKAGE_SHORTER_DURATION`, `subscription.constant.ts`). R4-6 quota roll-over (`quota-usage.service.ts`). R4-7 zero-amount bypass (`payment.service.ts:516` [UNVERIFIED (not re-checked)]). R4-8 voucher pending dedup (`voucher.service.ts:280` [UNVERIFIED (not re-checked)]).

Regression of R4-1..R4-8 is mandatory before any ship (test plan §4).

---

## 5. Cross-cutting decisions for this phase

| Decision | Choice | Status |
|---|---|---|
| Topup idempotency approach | Option A: conditional transition + credit in one Mongo transaction | **Decided v0.3 ([REV F-02]); OQ-10 closed**, replica set confirmed |
| Widget redirect and webhook trust | Redirect carries no authority; only the verified webhook activates; `referenceId` bound to owner `companyId` + `userId`; webhook amount compared to stored `requestAmount` | **[REV F-09]** required |
| Webhook compare | `crypto.timingSafeEqual` with a length check first; replay cache keyed on signature, TTL >= 600 s | **[REV F-08]** interim fix required; HMAC blocked on F-4 |
| ReferenceId contract (asymmetric; do not unify) | Topup `INV-TU-<unixMs>` → `findByReferenceId`. Billing `paymentLog._id` (ObjectId 24 char) → `findById` | P4 PRD §4, locked |
| Pending statuses | `Pending \| Paid \| Expired \| Cancelled` only | Locked |
| Payment method | Chosen inside APIBayar widget. SatuInbox does not store a method list. `paymentMethod`/`paymentChannel` filled from webhook | D-P4-1, locked |
| Package naming and prices | Basic / Pro / Business / Custom; 199k / 699k / 1.499k; add-on 99k / 149k / 199k | LOCKED names. Prices ASSUMED (OQ-14) |
| Webhook signing | Static secret plus rotation (G-2, two-secret window per PM 2026-11-10) until APIBayar confirms a scheme. IP allowlist only if APIBayar publishes fixed IPs (G-3, NOT APPLICABLE as of 2026-11-09, not a release blocker) | F-4 |
| Notification semantics | Reminder copy follows new expired semantics; renew cancels scheduled reminders | P4-N8 |

---

## 6. Data model and indexes (P4 scope)

- `payment_logs`: `referenceId, billingCyclesId, amount, requestAmount, status, transactionId, paymentMethod, paymentChannel, webhooksResponse`. `paymentMethod`/`paymentChannel` come from the webhook.
- `wallet_transactions`: same plus `type, requestToken, lastToken`. `referenceId` unique (`wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)]).
- New index (proposed, ✖ until schema read): `payment_logs` partial unique `{ billingCyclesId: 1 }`, `partialFilterExpression: { status: 'Pending' }`. Reason: P4-N4 no stacking.
- No new collection for the P4 pending flow. No schema migration for P4 (PRD §7). TTL processor is new code only.
- v0.2 additions (P4-N10..12): add-on lines as `isAddon:true` with `type` in `{member, channel-open, channel-akun}` (`S1:164-166`); span-time `durationMonths ∈ {1,6,12}` on `Subscription` and `PaymentLog`; activation writes the initial channel set (FR-116/117). MUV is read-only here (`muv_usage_counter`, consolidated §7.1 and §6.7.1b). Owned by S1/S4 work.

---

## 7. Observability, security, performance (P4)

- **Money**: webhook handler must log `referenceId`, `webhookData.status`, and whether the credit was applied or skipped (idempotent path). No token amounts in logs beyond what exists today.
- **Webhook forgery**: static secret today (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]). HMAC and timestamp are blocked on F-4 (ASSUMED accepted for now, R-6). Until then, the release gates below apply.

**Release gates (F-4): G-1..G-3** (v0.15, PM ruling 2026-11-09, option 2; PM answers 2026-11-10 synced v0.16; F-4 NOT closed). G-1 and G-2 are release gates; G-3 is NOT a release blocker. As-built and target are stated separately. Nothing here is implemented.

- **G-1 timingSafeEqual.** As-built: plain `!==` at `apps/api-gateway/src/guards/webhook-payment.guard.ts:28` (verified 2026-11-09). Target: `crypto.timingSafeEqual` with a length check first, per [REV F-08] (§3.3 and §8). **PM 2026-11-10: confirmed release blocker.** Owner: Backend. Status: OPEN, release gate.
- **G-2 secret rotation.** As-built: no rotation procedure recorded; one secret only (`:22`). Target: rotate once per environment with a written ops procedure, using a **two-secret window** in the guard (old and new accepted during rotation; coordinated single-secret cutover rejected for the money-path endpoint). Owner: **Shared (Ops + Backend)**. Status: OPEN, release gate; backend guard card after GOV-1.
- **G-3 IP restriction.** As-built: no application-level IP allowlist. Target: only if APIBayar publishes fixed source IPs. Status: **NOT APPLICABLE (conditional; re-verify)**, pending the APIBayar vendor reply (PM sends the question). **NOT a release blocker** either way. Owner: PM.
- **Expiry cron**: must be idempotent across multiple pods. Use a conditional update (`status: Pending` and `createdAt < cutoff`) so repeats are no-ops.
- **Broadcast reserve-then-deduct (FR-401, §6.4.2)**: out of P4 implementation scope. Blocked on F-3. Benchmark before any ship (NFR-001).
- **Per-channel delivered table (FR-404)**: out of P4 scope. Blocked on F-9.

---

## 8. Testing strategy (P4)

Source §9.4, mapped to test plan batch 1 (P0).

- **Concurrency (AC-2)**: send the same `Paid` webhook twice concurrently. Assert token delta equals amount exactly once.
- **Webhook signature tests (FR-403)**: blocked on F-4.
- **Regression R4-1..R4-8**: mandatory before ship (test plan §4).
- **P4-N2 reconcile**: not used (F-2 ASSUMED, PM 2026-11-09). No row to mark B.
- **P4-N3 TTL**: time-travel test on cutoff; assert both topup and billing rows expire, and terminal rows are untouched.
- **P4-N4 no stacking**: retry `requestPaymentBill` for same cycle; assert one `Pending` row.
- **P4-N5 cancel**: Pending → Cancelled. Assert no credit and no subscription activation.
- **P4-N12 MUV disclosure**: D4 and D5 display the tier MUV quota and overage rule; assert no charge is created at subscribe (`P4:76`).
- **P4-N10 activation**: WA Web locked; exactly 1 extra channel required; WA API rejected for Basic (AC-16, AC-4 pattern, `S1:180`).
- **P4-N10 add-on**: stepper rejects > 100 members (AC-13); akun rejects > per-type max (AC-14); akun offered only for open types (AC-15); Business channel add-on disabled (AC-22).
- **P4-N11 span-time**: 6 months → subtotal 5 × base; 12 months → 11 × base; PPN on net (S6 AC-9 `S6:58`).
- **Mid-term span transition**: cancel (no refund or credit, access to period end, no renewal) and upgrade (prorata of remaining days = price difference) per §3.11. **The upgrade assertion must use `totalDays` = the full paid span (OQ-NEW-A14 residual CLOSED, human ruling 2026-11-09); the `calculateProrata` span-input refactor is a GAP, see §3.11.**

Scenario IDs `SIX-AUTH-NNN` assigned when cases are generated (not here).

---

## 9. Open questions for this phase

These are product or policy items. They stay open and are not decided here.

| ID | Question | Default in PRD / TRD | Blocks |
|---|---|---|---|
| **OQ-10** | Topup fix approach: Option A (transaction) or Option B (pre-check). Does the deployment run Mongo transactions (replica set)? | **CLOSED v0.3 ([REV F-02]):** 3-member replica set confirmed (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`); payment-service already uses transactions (`payment.service.ts:306-307`, `:352-353`). Option A mandatory. | P4-N1 (P0) |
| **OQ-P4-1 (N8)** = **F-2** | Does APIBayar expose a status-inquiry endpoint? | **RESOLVED-BY-CODE (PM 2026-11-09):** no status-inquiry call exists; design = P4-N3 TTL fallback. Re-verify when APIBayar publishes an endpoint | P4-N2 (not used) |
| **OQ-21** | ~~Pending TTL value and cron schedule for P4-N3~~ **CLOSED (human ruling 2026-11-09): TTL = 24h, sweep cron = every 15 min,** config under `payment.*` via ConfigService (F-19 precedent) | **24h / every 15 min (CLOSED)** | P4-N3 |
| ~~**OQ-P4-4**~~ | Pending "batas waktu": follow APIBayar, or SatuInbox TTL? | **CLOSED (PM 2026-11-06):** timeout APIBayar, with SatuInbox TTL as safety net | P4-N3 |
| ~~**OQ-P4-3**~~ | Changing package while expired: proration or fresh? | **CLOSED (PM 2026-11-06):** same package = renewal; package change = upgrade via existing engine | Closed |
| **OQ-P4-5** | Is custom mode (4th package) shown in D4? | No. Reached via upgrade in P6 | Confirm only |
| **OQ-14 / F-8** | ~~Plan prices and quotas~~ | **CLOSED v0.2 (2026-11-05)**: names, base prices, add-on member prices LOCKED by PM 2026-11-04 (P4 v0.2 `P4:73, 181`). MUV quotas PRD-fixed (S1 FR-102 `S1:76`) | S1 seed unblocked |
| **OQ-NEW-A13** (v0.2) | MUV unique-visitor dedup across channels | **CLOSED (v0.5, 2026-11-06): Rule A**; **follow-up CLOSED (v0.11, 2026-11-09): per PLATFORM, keyed by `platformId`** | P4-N12 wording; FR-112 |
| **OQ-NEW-A14** (v0.2) | Span-time behaviour on upgrade, mid-term cancel (downgrade part CLOSED, no downgrade package) | **CLOSED (v0.6, 2026-11-06, PM)**: see §3.11. **Residual 'current period' detail CLOSED (v0.11, 2026-11-09): `totalDays` = full paid span; `calculateProrata` span-input GAP (§3.11)** | P4-N11 mid-term rules |
| **OQ-NEW-BC** (v0.2) | Broadcast flat Rp 100/msg vs quota + overage | **CLOSED (v0.4, 2026-11-06, PM): flat Rp 100/msg** (00-MASTER §5 `:163`) | none in P4 |
| **OQ-NEW-MUVQ** (v0.2) | Basic MUV 300 = free 300 | **CLOSED (v0.4, 2026-11-06, PM): Basic MUV 300 intended** (00-MASTER §5 `:164`) | P4-N12 Basic display value |
| **OQ-NEW-A2/A4** (v0.2) | Max member 100 for all tiers (A2); channel start WA Web+1 for all tiers (A4) | **CLOSED (v0.8, PM 2026-11-06): confirmed as written** (S1 §11.4 `S1:184-188`) | P4-N10 |
| **F-4** (webhook, no OQ id in source) | APIBayar signing scheme for HMAC | **ASSUMED (PM 2026-11-09): current static-secret design accepted for now.** Residual R-6 (owner PM): no body signature; plain `!==` compare. Re-verify on APIBayar signing scheme or rotation-policy change | FR-403, NFR-003 |
| **F-3** | Broadcast reserve-then-deduct sizing (S4 FR-401) | Analyst sizes after reading broadcast cost path | FR-401 (not P4-N1) |
| **GOV-1** | PRE-BRIEF bypass. Brief → Gate A → Freeze before any P4 build beyond P0 bug fix | Required | All P4 items except P4-N1 |

---

## 10. Handoff

### 10.1 Backend (payment-service, api-gateway)

1. **P4-N1 (P0, may start now as bug fix)**: in `apps/payment-service/src/app/services/wallet.service.ts` `handleTopupWebhook` (L459+), replace the unconditional update at L480 with a conditional transition inside one Mongo transaction (mandatory, [REV F-02]). Add a session-aware method to `WalletTransactionRepository` (`apps/payment-service/src/app/repositories/wallet-transaction.repository.ts`). Do not pass `{ session }` as the third argument to the base `findOneAndUpdate` (it is `userId`). Credit via `walletRepository.updateToken` with the session. Keep the `Cancelled` short-circuit. Add the two crash ACs in §3.1. **[REV F-08]** In `apps/api-gateway/src/guards/webhook-payment.guard.ts:28`, replace `!==` with `crypto.timingSafeEqual` after a length check. **[REV F-09]** Add the amount and ownership checks from §3.8.
2. **P4-N3**: new `@Cron` processor in payment-service. Expire `Pending` for `wallet_transactions` and `payment_logs` past TTL. Idempotent conditional update. **TTL = 24h and cron = every 15 min, both config under `payment.*` via ConfigService (OQ-21 CLOSED, F-19 precedent; e.g. `payment.pendingTtlHours` = 24, `payment.pendingSweepCron` = `*/15 * * * *`).** On expiry, release any reserved slot — for voucher-backed flows delete the PENDING voucher redemption and decrement the voucher global-usage counter (`VoucherService.releasePendingRedemptions`, `voucher.service.ts:945-964`).
3. **P4-N4**: guard in `requestPaymentBill` (`payment.service.ts:500` [UNVERIFIED (not re-checked)], create at `:520`). Reuse existing Pending for same `billingCyclesId`. Add partial unique index on `payment_logs` after confirming existing indexes.
4. **P4-N2**: not built. F-2 ASSUMED (PM 2026-11-09): no APIBayar status-inquiry endpoint; P4-N3 TTL fallback is the design.
5. **P4-N5**: confirm the as-built cancel path first. If a new RPC is needed, name it in `backend/proto/payment.proto` and run `npm run generate-proto-types`.
6. Do not change R4-1..R4-8 code paths (`subscription.service.ts`, `payment.service.ts:516` [UNVERIFIED (not re-checked)], `:777-788`, `quota-usage.service.ts`, `voucher.service.ts:280` [UNVERIFIED (not re-checked)]).
7. **P4-N10 (P1, v0.2)**: activation endpoint writes the initial channel set once (FR-117, immutable after activation) and enforces the tier rule (WA API only Pro and Business) through the FR-120 resolver. Add-on quote endpoint returns add-on lines (`isAddon:true`, `type` in `{member, channel-open, channel-akun}`) and totals. Owner service for the activation endpoint is not fixed by S1 FR-116 (open, see §9). Proto-first if a new RPC is needed (`backend/proto/payment.proto`, then `npm run generate-proto-types`).
8. **P4-N11 (P1, v0.2)**: span-time units `{1: 1, 6: 5, 12: 11}` on the quote and on the subscribe path. Persist `durationMonths` on `Subscription` and `PaymentLog`. PPN on net (FR-609). Mid-term span transitions follow §3.11 (A-14 CLOSED, v0.6).
9. **P4-N12 (P2, v0.2)**: read-only quota and overage display from the S1 catalog config. Create no charge at subscribe time. Overage money is S4 FR-405 (§6.9.1).
10. Backend rules to follow (`.claude/rules/backend-*.md`): gRPC typed exceptions with `internalCode`; every query scoped by `companyId` (+ `organizationId`); no Mongoose outside repositories; no hardcoded values (TTL via ConfigService with default).

### 10.2 Frontend (apps/omnichannel)

1. **P4-N6**: rework D5 (`JTFiJ`) into a launcher. Remove the in-house method list. CTA opens the APIBayar widget. Path under `app/[locale]/(main)/settings/subscriptions/*` (route **OQ-6 CLOSED 2026-11-09: keep `/settings/subscriptions/*`, code wins**; the PRD `/subscription` is a PRD defect, flagged for PM; source CF-5).
2. **P4-N5 UI**: "Batalkan" button on the pending frame calls the cancel path from 10.1 item 5. Show errors as toasts with i18n keys.
3. Data fetching via React Query `useQueryWithSession`. No `useEffect` fetch. No hardcoded UI strings (`en` and `id` i18n). Forms (if any) use React Hook Form plus Zod.
4. Package names and prices come from the S1 catalog (P4-N9, locked v0.2). Do not hardcode prices in the FE. Add-on price shown = active tier price (AC-17/21). MUV quota shown from config (P4-N12).
5. P4-N10 (P1): Activate Channel and Add-on offer screens, canvas `I7PVC` and `pjtSY`. Add-on stepper max 100 (AC-13). Business channel add-on row disabled with note (AC-22). Design spec: `prd/new-auth-flow/design-spec/auth-subscription-design-spec.md` v1.0 and `prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md` v1.3 §11.5.
6. P4-N11 (P1): D4 span picker with 1/6/12 and effective price in D5 summary.
7. P4-N12 (P2): D4 and D5 show the tier MUV quota and the Rp 300/visitor overage rule as information. Quota values come from config (never hardcoded). No charge is created at subscribe (P4:76).

### 10.3 Shared decisions to copy into both cards

- ReferenceId contract: topup `INV-TU-<unixMs>` via `findByReferenceId`; billing `paymentLog._id` via `findById`. Do not unify.
- Pending statuses: `Pending | Paid | Expired | Cancelled`.
- Method selection happens inside the APIBayar widget. SatuInbox stores no method list.
- Locked package names: Basic / Pro / Business / Custom.
- Locked decisions (PM 2026-10-29, carried in P4 v0.2 §2.3): D-P4-1 (payment method chosen inside APIBayar widget; SatuInbox builds no method picker) and D-P4-2 (D5 is a launcher, summary plus CTA).
- Locked prices (PM 2026-11-04, P4-N9): 199k / 699k / 1.499k; add-on member 99k / 149k / 199k. Add-on channel Rp 300k (Basic and Pro); add-on akun Rp 25k (all tiers).
- Protected behavior R4-1..R4-8 must not regress.
- **[REV F-02]** Topup fix is Option A only: status transition and credit in one Mongo transaction. **[REV F-09]** Widget redirect has no authority; only the verified webhook activates; `referenceId` is bound to owner `companyId` + `userId`; webhook amount is checked against the stored pending amount. **[REV F-08]** Webhook secret compare uses `timingSafeEqual` with a length check.

### 10.4 Do not start

No P4 card beyond P4-N1 may start before Brief → Gate A → Freeze (GOV-1). P4-N2 is blocked (F-2). P4-N9 display is blocked on OQ-14. P4-N1 webhook signature work is blocked on F-4.
