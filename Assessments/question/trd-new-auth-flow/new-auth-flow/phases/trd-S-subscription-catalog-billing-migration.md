# TECHNICAL REQUIREMENT DOCUMENT (TRD) — PHASE SLICE: S1, S2, S4, S5, S6

**Artifact type**: TRD phase slice (extract of the consolidated TRD)
**Phases covered**: S1 package catalog · S2 custom package snapshot · S4 money path (remainder) · S5 subscription migration · S6 billing contract
**Version**: v0.17
**Status**: Draft — NOT frozen. Subscription PRD suite is PRE-BRIEF (GOV-1). Do not start implementation cards from this slice until Brief → Gate A → Freeze is complete. P0 money fixes (S4 FR-402) may proceed as bug fixes per GOV-1.
**Source TRD (read-only, not edited)**: [`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) (v0.2, 2026-11-05). Source sections: §6.7 (S1+S2, incl. §6.7.1a..c added v0.2), §6.9 (S4 remainder + S6, incl. §6.9.1..4 added v0.2), §7.4 (S5), §9.9, §11.
**Parent PRDs**:
- [`prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md`](../../../prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md) (v0.2, 2026-11-04) — induk
- [`prd/new-auth-flow/subscribtion-new/00-index-subscription.md`](../../../prd/new-auth-flow/subscribtion-new/00-index-subscription.md) (v0.2, 2026-11-04)
- [`prd/new-auth-flow/subscribtion-new/S1-package-catalog.md`](../../../prd/new-auth-flow/subscribtion-new/S1-package-catalog.md) (v0.3, 2026-11-04)
- [`prd/new-auth-flow/subscribtion-new/S2-custom-package.md`](../../../prd/new-auth-flow/subscribtion-new/S2-custom-package.md) (v0.1, 2026-10-29)
- [`prd/new-auth-flow/subscribtion-new/S4-money-path.md`](../../../prd/new-auth-flow/subscribtion-new/S4-money-path.md) (v0.2, 2026-11-04)
- [`prd/new-auth-flow/subscribtion-new/S5-migration.md`](../../../prd/new-auth-flow/subscribtion-new/S5-migration.md) (v0.1, 2026-10-29)
- [`prd/new-auth-flow/subscribtion-new/S6-billing-contract.md`](../../../prd/new-auth-flow/subscribtion-new/S6-billing-contract.md) (v0.2, 2026-11-04)
- [`prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md`](../../../prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md) (v1.3, 2026-11-04)
- Umbrella: [`prd/new-auth-flow/00-MASTER-auth-subscription.md`](../../../prd/new-auth-flow/00-MASTER-auth-subscription.md) (v0.1, 2026-11-05)

**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-05

> Codebase-grounded. Verification marks: **✔** verified by reading source in this pass, **◐** partially verified, **P** from PRD/parent analysis, **✖** not verified (treat as assumption). Line numbers were checked against the checked-out `backend/` branch (commit not pinned). When code and this document disagree, the code wins. Per CF-11, re-verify all S1/S2 schema claims on `prod-2.8.1` before S2 cards are written.

**Revision (v0.17, 2026-11-09):** two DERIVED markers flipped to PM rulings 2026-11-09 (docs only, no code, no PRD change). SUPER_ADMIN-only injection and its append-only audit row are PM rulings (§4.5, §7, §8.1 item 10a, §8.2 item 7, §8.3). **Prev (v0.13, 2026-11-09):** OQ-S5-2 and OQ-A4 CLOSED (human rulings 2026-11-09; docs only, no code, no PRD change). Over-quota at migration: 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then the existing `suspended` block (D-P5-1); excess charged manually as a hand-injected normal invoice; included on resubscribe with a notice; vouchers never reduce it (§4.5, §5.3 step 3, §7, §8). Fresh start governs the subscription, not the debt. SUPER_ADMIN-only injection and its audit row are DERIVED and await PM confirmation. **Prev (v0.12, 2026-11-09):** OQ-S2-1, OQ-S2-3 and OQ-S4-1 CLOSED (human rulings 2026-11-09; docs only, no code, no PRD change). SUPER_ADMIN only, no Sales role (§2.2.1, §2.2.4). Custom base is always a real tier (§2.2.1, §2.2.2). The billing-credit idempotency key is defined in §3.5. **Prev (v0.11, 2026-11-09):** final PM batch CLOSED (docs only, human rulings 2026-11-09): OQ-15 (owner does NOT count toward the member quota — Basic quota 2 = owner + 2 members; Pro = owner + 3; Business = owner + 5), OQ-19 (accept feature/subscription-claim staleness ≤15 minutes with Redis enforcement, X-D2), OQ-6 (subscription route stays `/settings/subscriptions/*`; PRD `/subscription` is a PRD defect, flagged for PM). No security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.10 | 2026-11-09 | Stale per-channel MUV wording purged (docs only). §7 OQ-NEW-A13 row now states the v0.11 follow-up ruling: dedup per PLATFORM, keyed by `platformId`; the v0.4 per-channel wording is superseded. No ruling changed. Full list: `trd/new-auth-flow/CHANGELOG-v0.12.md` |
| v0.17 | 2026-11-10 | **G-1..G-3 wording synced to PM answers 2026-11-10 (docs only, no code; F-4 NOT closed).** G-1 confirmed release blocker (OPEN, release gate, owner Backend). G-2 owner Shared (Ops + Backend), cutover = two-secret window (OPEN, release gate; backend guard card after GOV-1); coordinated cutover rejected. G-3 pending APIBayar vendor reply, NOT a release blocker, stays NOT APPLICABLE (conditional; re-verify). Changed: §3.3 F-4 paragraph and gate bullets, §8.1 item 2, header version. Full list: `trd/new-auth-flow/CHANGELOG-v0.22.md` |
| v0.16 | 2026-11-09 | **F-4 release gates G-1..G-3 added to §3.3 and §8.1 item 2 (docs only, no code; F-4 NOT closed).** G-3 IP allowlist made conditional on APIBayar publishing fixed IPs (NOT APPLICABLE as of 2026-11-09). Full list: `trd/new-auth-flow/CHANGELOG-v0.20.md` |
| v0.15 | 2026-11-09 | Vendor blockers per PM ruling 2026-11-09 (docs only): F-4 webhook static secret ASSUMED accepted for now; residual R-6 (plain `!==`/no body signature; `timingSafeEqual` still not applied in code). Full list: `trd/new-auth-flow/CHANGELOG-v0.19.md` |
| v0.14 | 2026-11-09 | Two DERIVED markers flipped to PM rulings (docs only, no code, no PRD change): §4.5 injection restricted to SUPER_ADMIN and append-only audit row (PM rulings 2026-11-09; §4.5 block, §7 OQ-S5-2 row, §8.1 item 10a). Full list: `trd/new-auth-flow/CHANGELOG-v0.17.md` |
| v0.13 | 2026-11-09 | Human rulings CLOSED (docs only): OQ-S5-2 / OQ-A4 over-quota reconcile — new §4.5 (14-day grace, H-3/H-0, `suspended`-equivalent block, manual normal invoice, resubscribe includes unpaid invoice with notice, voucher never reduces it); §4.1 bullet, §4.4 item 4, §5.3 step 3, §7 rows (OQ-A4, OQ-S5-2, OQ-17 note, new OQ-S5-3), §8.1 item 10a, §8.2 item 7, §8.3. DERIVED for PM confirm: SUPER_ADMIN-only injection, audit row. Header version corrected (was left at v0.11 by v0.12). Full list: `trd/new-auth-flow/CHANGELOG-v0.16.md` |
| v0.12 | 2026-11-09 | Human rulings CLOSED (docs only): OQ-S2-1 SUPER_ADMIN only, Sales dropped from §2.2.1, §2.2.4 and §7; OQ-S2-3 Custom base must be a real tier, "empty" removed (§2.2.1, §2.2.2); OQ-S4-1 `updateWalletCreditFromBilling` needs idempotency key `billing-credit:{billingCycleId}` following [REV F-07] (§3.5, §6 OBS-S4, §8.3). Full list: `trd/new-auth-flow/CHANGELOG-v0.15.md` |
| v0.9 | 2026-11-09 | Human rulings synced (docs only). A-13 follow-up CLOSED: MUV dedup per PLATFORM (marker key `platformId` resolved from `channel.platform`, counter map `perPlatformCount`; was `channelId` proposal) — §2.1.6 FR-112 row, §3.6 counting rule, §7 OQ-NEW-A13 follow-up row. OQ-S6-5 open detail CLOSED: voucher NEVER reduces arrears line — §5.3, §7 OQ-S6-5 row. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.11.md` |
| v0.8 | 2026-11-06 | LOCKED PM (2026-11-06): dunning now grace +14 and `suspended` at +14 from due date (final); `terminated` removed (+30 step deleted). OQ-S3-link and the D3 stamp (migration block) updated. Docs only. Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md` |
| v0.7 | 2026-11-06 | Batch-2 PM answers synced (docs only). OQ-S6-5 DECIDED (PM 2026-11-06): §5.3 order is now stated as decided, not proposed. OQ-17 CLOSED: remap + grandfather (ASSUMED removed). OQ-NEW-A2/A4 CLOSED as written. Open detail: whether the voucher may reduce the arrears line. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | S1 v0.3 (FR-111..118, §2.1.6), S4 v0.2 (FR-405, §3.6), S6 v0.2 (FR-606 ext, FR-608..610, §5.1-5.2). Tier renames to Basic/Pro/Business. OQ-14 closed (prices LOCKED 2026-11-04). New OQs A-13, A-14, BC, MUV-Q. Status stays Draft. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.3 | 2026-11-05 | Security review fixes: [REV F-02] OQ-10 closed/Option A mandatory/crash ACs; [REV F-03..F-07] MUV atomicity, period close, keyId, TTL, idempotency; [REV F-08] timingSafeEqual+replay TTL; [REV F-10] resolver add-on input; [REV F-11] addon_audit schema; [REV F-14] clamp carry-forward; [REV F-16] broadcast reserve contract; [REV F-17] MUV/broadcast invariant; [REV F-18] dead credit path; [REV F-19] grace migration three sites | security review t_7cf38a6b |
| v0.4 | 2026-11-06 | OQ-NEW-A13 CLOSED, Rule A (PM 2026-11-06 LOCKED): per-channel MUV dedup (marker key `channelId`, identity `sender.referenceId`), counter `visitorCount` = Σ per-channel counts (`perChannelCount`). Changed: header version, §2.1.6 FR-112 row, §3.6 counting rule, §7 OQ-NEW-A13 row CLOSED and new follow-up row; §8.3 shared decision (counter no longer blocked). Still OPEN: OQ-NEW-A14, A13 channel-granularity follow-up, OQ-S6-5, OQ-NEW-A2/A4. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.5.md` | PRD FR-112 v0.4, A-13 RESOLVED Rule A (task t_d01cf1e4) |
| v0.6 | 2026-11-06 | LOCKED PM no downgrade package (upgrade only): FR-308 and A-10 removed from S3 mapping (S3 FR-308 struck); OQ-NEW-A14 downgrade part CLOSED (mid-term cancel/upgrade rules unchanged); OQ-22a CLOSED (PM FINAL): `suspended` at +14 and `terminated` at +30 from due date (dunning, OQ-S3-link). The code-level "Enum rejects downgrade" evidence (`subscription.constant.ts:147`) is kept as current-state. Full list: `trd/new-auth-flow/CHANGELOG-v0.7.md` |
| v0.5 | 2026-11-06 | OQ-NEW-A14 / A-14 CLOSED (PM 2026-11-06 LOCKED): FR-115 mid-term rules = cancel no refund/no credit, access to end of paid period, no renewal; upgrade prorata of remaining days via `calculateProrata`. Changed: header version, §2.1.6 FR-115 row, §7 OQ-NEW-A14 row, §8 mid-term line. Full rules in consolidated §6.7.1c. Still OPEN: OQ-S6-5, OQ-NEW-A2/A4, OQ-17, 'current period' detail for 6/12-month spans. No security finding closed. |

---

## 0. Phase map and order

| Phase | Subject | FR IDs | Depends on | Ship order (source §4) |
|---|---|---|---|---|
| S4 | Money path hardening (P0) | FR-401..404, FR-405 (v0.2) | none, parallel-safe | 0a, now (bug fix); FR-405 after S1 counter |
| S1 | Package catalog | FR-101..118, FR-120 | none (foundation) | after S4 |
| S2 | Custom package snapshot | FR-201..207 | S1 (resolver FR-120, base-tier snapshot) | after S1 |
| S5 | Migration | FR-501..506 | S1 + S2; S4 solid first | after S1 + S2 |
| S6 | Billing contract fixes | FR-601..610 (608-610 v0.2) | S1 (FR-120), S3 (grace), S4 (FR-405) | last |

Source references: §4 phasing table (lines 257–275), §1 traceability (lines 37–42).

```mermaid
flowchart LR
    S4[S4 money path P0] --> S1[S1 catalog + resolver FR-120]
    S1 --> S2[S2 custom snapshot]
    S1 --> S5[S5 migration]
    S2 --> S5
    S3[S3 lifecycle - other slice] --> S6[S6 billing contract]
    S1 --> S6
```

---

## 1. Traceability (this slice)

| PRD cluster | FR IDs | Section below | Phase |
|---|---|---|---|
| S1 catalog | FR-101..118 (111–118 added v0.2) | §2.1, §2.1.6 | S1 |
| S1 resolver (shared) | FR-120 | §2.1.3, also §2.2.3 | S1 (consumed by S2, S6) |
| S2 custom | FR-201..207 | §2.2 | S2 |
| S4 money | FR-401..404 + FR-405 (v0.2, MUV arrears) | §3, §3.6 | S4 (P0 for 401–404) |
| S5 migration | FR-501..506 | §4 | S5 |
| S6 billing | FR-601..607 + FR-606 ext, FR-608, FR-609, FR-610 (v0.2) | §5 | S6 |
| S1 MUV counter, add-on, span-time (v0.2) | FR-111, FR-112, FR-113, FR-114, FR-115, FR-116, FR-117, FR-118 | §2.1.6 (catalog), §3.6 (money) | S1 |

Every FR in this slice is mapped. No FR is dropped. Gaps and conflicts are listed in §6 and §7.

---

## 2. S1 — Package catalog and S2 — Custom snapshot

### 2.1 S1 — Package catalog (FR-101..110, FR-120)

#### 2.1.1 Catalog seed (FR-101, FR-102, FR-107..110)

- Seed via migration script, data only, no hardcoded package values in code. Target collection: `package_pricing_rules` (`payment-service/src/app/schemas/package-pricing.schema.ts:52` [UNVERIFIED (not re-checked)] ✔).
- Three active `PackagePricing` rows: Basic, Pro, Business. Locked names (FR-101, PRD S1 §2).
- Quotas per type per platform through `PackageRulePrice` (existing `rulePrice[]`, `package-pricing.schema.ts:60 [UNVERIFIED (not re-checked)]–66` ✔ area).
- Old packages set `isActive:false` (FR-109). They must not appear in self-serve listings.
- Tier order Basic < Pro < Business (FR-110), enforced by `LOWER_PACKAGE_NOT_ALLOWED` (`payment-service/src/app/constants/subscription.constant.ts:147` [UNVERIFIED (not re-checked)] ✔).
- Add-on member per tier: 99k / 149k / 199k, `isAddon` (FR-107).
- Broadcast: WA Web Rp 100/msg, WA API at Meta price (FR-108, `Platform.billing.perBroadcast`).

Locked values (PRD S1 §2, "Naming LOCKED"; prices are ASSUMED from image until OQ-14 confirms):

| Attribute | Basic (199k) | Pro (699k) | Business (1.499k) |
|---|---|---|---|
| Team member | 2 | 3 | 5 |
| Add-on member / month | 99k | 149k | 199k |
| Active channels max | 2 (1 WA Web + 1 premium free) | 4 | unlimited |
| WA Web accounts | 1 | up to 3 | up to 3 |
| WA Business API | off | on | on |
| Open API and webhook | off | off | on |
| Screenshot to internal | off | off | on |

Quota per type (FR-102): AGENT 2/3/5; CHANNEL 2/4/unlimited; WA Web 1/3/3; BROADCAST fee-based.

Blocking: OQ-14 CLOSED (v0.2). OQ-15 CLOSED (human ruling 2026-11-09): the owner does NOT count toward the member quota — Basic quota 2 = owner + 2 members (3 seats), Pro = owner + 3, Business = owner + 5. A-2 and A-3 from PRD S1 §9 remain open.

#### 2.1.2 Non-data developer work (FR-103..106)

| FR | Requirement | Implementation point | Note |
|---|---|---|---|
| FR-103 | Basic composition: 1 WA Web + 1 premium free channel from {Widget, Email, IG, Messenger} | channel-service, validated at connect time via gRPC `channel` quota check | Dev ticket PKG-01 |
| FR-104 | WA Business API gate: Basic off | config + gate | Config + gate |
| FR-105 | Open API and webhook gate: Business only | api-gateway open controller via FR-120 resolver | Dev PKG-03 |
| FR-106 | Screenshot to internal gate: Business only | depends on FR-105 | Dev PKG-04 |

Quota rejection on a 3rd channel for Basic uses `QuotaExceededException` (PRD S1 AC-2).

#### 2.1.3 Feature-gate resolver (FR-120, shared with S2 and S6)

Pure function in `libs/common`, unit-testable, no DB access (X-D7, source §5).

```ts
// libs/common/src/lib/entitlement/resolve-entitlement.ts (pure)
export function resolveEntitlement(input: {
  plan: PackageSnapshot;          // features + rulePrice
  ownerCeiling: PermissionSet;    // from owner role
  role: PermissionSet;            // requester role
  addons?: AddonEntitlement[];    // paid add-ons, [REV F-10]
}): { features: Record<string, boolean>; allowed: PermissionSet; effectiveLimits: Record<string, number> }
```

- Semantics: `entitlement(plan) ∩ ownerCeiling ∩ role`, widened by paid add-ons **[REV F-10]**. Counts: `effective = tierLimit + sum(paidAddons.quantity)`. Booleans: `tierAllows(feature) OR addonGrants(feature)`. The tier ceiling still bounds Business: add-on channel-open is disabled there even when purchased (AC-22). The intersection alone can only narrow, so add-ons must be a resolver input, not a second check elsewhere (X-D7 "build once").
- `AddonEntitlement` = `{ addonType, quantity, paidThrough: periodKey }`, loaded from the subscription's active add-on lines.
- Tests: Basic with 0 add-ons (tier limit only); Basic with N channel-open add-ons (tier + N); Pro boolean granted only by an add-on; Business with a channel-open add-on (denied, AC-22).
- Enforced server-side: `403 FEATURE_NOT_ENABLED` (EH-003, AC-4 S1). Frontend hiding is not a control.
- Feature claim and cache: the gate reads the claim or cache, not a DB hit per request (NFR-001, PRD S1 §8). Staleness bound is OQ-19 (**CLOSED 2026-11-09: ≤15 min**, Redis-enforced).
- Consumers: payment-service, channel-service, api-gateway (X-D7).

#### 2.1.4 Current state (verified)

| Item | Where | Status |
|---|---|---|
| `PackagePricing` fields: `name, basePrice, rulePrice[], pricingTiers[], isActive, isCustom` | `payment-service/src/app/schemas/package-pricing.schema.ts:73` [UNVERIFIED (not re-checked)] (`isCustom`) ✔ | ✔ |
| No `features` field, no `ownerCompanyId` field on the schema | grep on `backend/apps` returns 0 for `ownerCompanyId` and `features` on package schema | ✔ GAP |
| Catalog query excludes custom | `payment-service/src/app/repositories/package-pricing.repository.ts:40` [UNVERIFIED (not re-checked)] (`findActive`) and `:53` (aggregation `$match`) ✔ | ✔ |
| Basic/Pro/Business seed | not found in repo | ✔ |
| Enum rejects downgrade | `subscription.constant.ts:147` [UNVERIFIED (not re-checked)] | ✔ |

#### 2.1.6 FR-111..118 additions (v0.2): MUV, add-ons, span-time, channel activation

Source: S1 v0.3 FR-111..118 (`S1-package-catalog.md:85-89`), §11.1 add-on table (`:164-166`), §11.2 channel activation (`:168-174`), §11.5-§11.6 in-app add-on (`:189-226`), AC-13..23 (`:177-226`). Full design lives in the consolidated TRD §6.7.1a..c, §6.9.1..4 (v0.2); this section gives the backend contract only.

| FR | Contract (backend) | Config / Dev | Gate |
|---|---|---|---|
| FR-111 | `billing_arrears_line` written at period close; amount `300 × max(0, MUV − quota)`; attached to next invoice; taxable (FR-608) | Dev (money path) | Blocked on A-13 for input counter |
| FR-112 | `muv_usage_counter` + `muv_visitor_marker`; unique `{companyId, periodKey}`; reset 00:00 WIB day 1. **Rule A (v0.4; follow-up CLOSED v0.9/v0.11):** dedup per PLATFORM (marker key includes `platformId` resolved from `channel.platform`); `visitorCount` = Σ per-platform distinct counts (`perPlatformCount` map). Marker insert and `$inc` in one transaction ([REV F-03]); `closedAt` on the counter and 24 h lateness rule ([REV F-04]); `keyId` per period ([REV F-05]); marker TTL 90 d ([REV F-06]). See §3.6 | Dev (counter engine, money path) | Channel-granularity follow-up CLOSED (per platform, see §7) |
| FR-113 | Add-on channel-open: `isAddon:true, type: channel-open`; Rp 300k per type per month; entitlement via FR-120 (`addonChannelType`) Basic and Pro only; Business rejected server-side | Dev + config price | AC-22 |
| FR-114 | Add-on akun: `isAddon:true, type: channel-akun`; Rp 25k per account per month; per-type max (WA Web 10, WA API 10, Widget 20, Email 10, FB 10, IG 10); only for open types | Dev + config price | AC-14, AC-15 |
| FR-115 | Span-time `durationMonths ∈ {1,6,12}`; billed units `{1,5,10}`; discount as prepay credit line-item; applies to subscribe and renewal | Dev (prepay + proration × span) + config | **A-14 CLOSED (v0.5)**: mid-term rules in consolidated §6.7.1c |
| FR-116 | Activation writes initial channel set = WA Web (locked) + exactly 1 of {IG, FB, Widget, WA API (Pro/Business), Email} | Dev | AC-16 |
| FR-117 | Initial channel pick immutable after activation; only add-on or remove-add-on changes channel set | Dev | — |
| FR-118 | In-app add-on mutation endpoint (add/remove member, channel-open, channel-akun) + `subscription_addon_audit`; effective next billing period; payment via APIBayar widget (no in-house method UI). **[REV F-11]** Audit row is append-only (no update path): `{ companyId, subscriptionId, actorUserId, actorRole, action (add\|remove), addonType, quantity, effectivePeriodKey, requestId, createdAt }`, index `{ companyId: 1, createdAt: -1 }`. Same row for SuperAdmin provisioning (S2 §6 / FR-207), with `actorRole = SUPER_ADMIN`. | Dev (FE screen + BE mutation) + config | AC-19..23 |

Shared rule: all add-ons are recurring per billing period and taxable (FR-610). Add-on member price follows the active tier at the time the line is generated (AC-17/21).



```ts
// payment-service/src/app/schemas/package-pricing.schema.ts (additions)
@Prop({ type: SchemaTypes.ObjectId, index: true, default: null })
ownerCompanyId?: Types.ObjectId;            // null for catalog packages

@Prop({ type: SchemaTypes.Mixed, default: {} })
features: Record<string, boolean>;          // openApi, screenshotToInternal, waApi, ...
```

Both fields are new. The schema uses `{ timestamps: true }` (`package-pricing.schema.ts:52` [UNVERIFIED (not re-checked)]). Per `backend-conventions.md`, every `@Prop` needs an explicit `type`. The `features` prop above uses `SchemaTypes.Mixed`. Engineering may prefer a typed sub-document; that choice is open (see Open questions, item 4).

Proto: `features` and `ownerCompanyId` will reach callers via `proto/payment.proto` (`GetSubscriptionPackage` at line 36). Any change there must follow proto-first and run `npm run generate-proto-types`.

---

### 2.2 S2 — Custom package snapshot (FR-201..207)

#### 2.2.1 Model (canonical)

| Property | Value |
|---|---|
| Shape | new `PackagePricing` record with `isCustom:true`, a snapshot of quota and benefits from a real base tier (`Basic`, `Pro` or `Business`). Never empty (OQ-S2-3 CLOSED 2026-11-09) |
| Scope | exactly 1 company (`ownerCompanyId`). Applies to that company only. |
| Feature flags | `features: {openApi, screenshotToInternal, waApi, ...}` boolean per record on top of numeric quota |
| Multi-company | each company gets its own record with a unique identifier. Snapshot and flags are independent. |
| Provisioning | SuperAdmin only, never self-serve (FR-207; OQ-S2-1 CLOSED 2026-11-09: no Sales role) |
| Entitlement | resolver FR-120 reads the Custom snapshot quota and flags; still subject to owner-ceiling and role |

Custom is not a fourth shared tier (PRD S2 §0).

#### 2.2.2 Snapshot semantics

The custom record copies the base tier's `rulePrice[]` at provisioning time. It is a snapshot, not a reference. Later catalog changes do not change the custom record (source §6.7.2). This is also the grandfather mechanism used by S5 (§4.3).

**Base tier is mandatory (OQ-S2-3 CLOSED, human ruling 2026-11-09).** A Custom package always inherits from a real base package (`Basic`, `Pro` or `Business`). "Empty" is not a valid base. Consequence for provisioning: the snapshot always has a concrete tier to read quota and feature defaults from, so there is no "no base" branch to implement. The provisioning request names the base tier as a required, catalog-validated field. Feature flags are set on the record independently of the base (§2.2.1).

#### 2.2.3 Isolation (FR-202, FR-204, FR-205)

- Catalog filter. Every self-serve query adds `{ isCustom: false }` and `{ $or: [{ ownerCompanyId: null }, { ownerCompanyId: <companyId> }] }`. The existing `isCustom:false` at `package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)],53` (P6 R6-3) already hides custom records from self-serve. The owner-scope clause is the new part, needed for the company-specific custom path (FR-204).
- Uniqueness: one custom snapshot per company (EH-006). Partial unique index:

```ts
PackagePricingSchema.index(
  { ownerCompanyId: 1 },
  { unique: true, partialFilterExpression: { isCustom: true } },
);
```

  Index recorded in source §7.1 (collection `package_pricing_rules`).
- Duplicate provisioning for a company that already has a Custom record is an update, not a second record (PRD S2 §5).
- Tenant isolation rule: every query scopes to `companyId`, per `backend-architecture.md`. The `ownerCompanyId` filter satisfies that for this collection. Exact query shapes must be reviewed by the backend engineer against the pre-completion checklist.

#### 2.2.4 Provisioning RBAC (FR-207, PRD S2 §6)

`RoleTypeEnum.SUPER_ADMIN` only (matches the pattern at `apps/api-gateway/src/app/payment/payment.controller.ts`, `@RequireRoles(RoleTypeEnum.SUPER_ADMIN)` on `subscriptions/manual-expire`, verified ✔). OQ-S2-1 CLOSED (human ruling 2026-11-09): SUPER_ADMIN only. No Sales role is introduced. PRD S2 §6 and FR-207 say "Sales/SuperAdmin"; that wording is the PRD defect, flagged to PM in `CHANGELOG-v0.15.md` (PRD follow-ups), not actioned here.

| Action | SuperAdmin | Others |
|---|---|---|
| Provision Custom (snapshot + flags) | yes | no |
| Set or change Custom feature flags | yes | no |

#### 2.2.5 Feature-flag list

PRD S2 §9 lists the minimum as `openApi`, `screenshotToInternal`, `waApi`. The full list is TBD in the PRD. Treat the three as the minimum set for the schema.

#### 2.2.6 Acceptance (PRD S2 §4, reproduced for test mapping)

- AC-1: SuperAdmin provisions Custom for company X → new `isCustom:true` record, `ownerCompanyId=X`.
- AC-2: company Y gets its own record (different identifier). Changing X's flags does not affect Y.
- AC-3: a non-custom company browsing the catalog does not see X's or Y's Custom records.
- AC-4: Custom X with `openApi:true` lets X's owner use Open API even if the snapshot came from Basic.
- AC-5: Agent or Admin provisioning Custom is rejected.
- AC-6: Custom resolver output stays under owner-ceiling (no member exceeds owner).

AC-2 and AC-3 are mandatory before any S2 release (cross-tenant leak risk, source §8.1 row "Cross-tenant leak").

---

## 3. S4 — Money path hardening (FR-401..404, P0)

Parallel-safe. This is a live production money bug and can proceed as a bug fix without the full brief (GOV-1, source §11.0). S4 is a remainder slice here because the FR-402 topup fix is already described in source §6.4.1. Only the S4 remainder is restated below.

### 3.1 FR-402 — Topup webhook idempotency (F-02 = AUTH-12 = P4-N1), P0

Current behaviour (verified ✔):

- `payment-service/src/app/services/wallet.service.ts:459` [UNVERIFIED (not re-checked)] `handleTopupWebhook(referenceId, webhookData)`.
- Read: `walletTransactionRepository.findByReferenceId` (line ~461).
- Cancelled short-circuit at lines ~472–477.
- Transaction status write at lines ~480–486, a plain `update`, no session.
- Credit at lines ~488–497: `walletRepository.updateToken(wallet._id, topupTransaction.requestToken)`, with no session.
- Result: a read-then-write with no transaction and no conditional on status. Two concurrent `Paid` webhooks can both pass the check and both credit. The unique index on `referenceId` (`wallet-transaction.schema.ts:11 [UNVERIFIED (not re-checked)]–12`, ✔) stops duplicate transaction rows, but does not stop a second `$inc`, because the credit is a separate write on the wallet.
- `walletRepository.updateToken` (`wallet.repository.ts:81 [UNVERIFIED (not re-checked)]–88`) already accepts an optional `ClientSession` (`session?` at line 84) ✔, so Option A is possible.

Target (Option A, **mandatory, [REV F-02]**; OQ-10 CLOSED v0.3):

```ts
// wallet.service.ts, inside a Mongo transaction (session param exists: wallet.repository.ts:84 [UNVERIFIED (not re-checked)])
const transitioned = await walletTxRepo.findOneAndUpdate(
  { referenceId, status: { $ne: ApibayarPaymentStatusEnum.Paid } },
  { $set: { status: webhookData.status, transactionId: webhookData.id, webhooksResponse: webhookData, paymentChannel: webhookData.channel, paymentMethod: webhookData.method } },
  { session, new: false },
);
if (!transitioned) return; // already Paid, idempotent success
await walletRepo.updateToken(wallet._id, requestToken, session); // credit once
```

Keep the existing `Cancelled` short-circuit. **[REV F-02] OQ-10 is closed:** the deployment runs a 3-member MongoDB replica set (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`) and payment-service already uses transactions (`payment.service.ts:306-307`, `:352-353`), so Option A is mandatory. Option B (`if status === Paid return` pre-check) is **rejected**: it is not atomic under concurrent webhooks. A non-transactional "transition, then credit" variant is also rejected: a crash between the two writes marks the topup Paid with no credit, and reversing the order risks a double credit. If a test environment cannot run transactions, raise it with the tech lead before shipping.

Note for the backend engineer: the source snippet assumes a repository method `findOneAndUpdate` on `walletTxRepo`. The current repo has `findByReferenceId` and `update`. The repository method must be added in the repository layer, not Mongoose calls in the service (`backend-architecture.md`, layering).

AC-2: replay the same `Paid` twice → token increases exactly once. Test: concurrent duplicate `Paid` (§9.4 of the source). **[REV F-02] Crash ACs (required):** (1) kill the process after the status write and before `updateToken`: after restart the transaction is rolled back, the token is unchanged, and a redelivered `Paid` credits exactly once; (2) two concurrent `Paid` webhooks credit exactly once.

### 3.2 FR-401 — Broadcast reserve-then-deduct (F-01), not sized

- Wallet atomic deduct exists: `payment-service/src/app/repositories/wallet.repository.ts:104-121` (`deductToken` with `$expr: { $gte: ['$token', amount] }`, ✔ re-read v0.3). It covers a direct deduct only.
- Broadcast reserve state machine (approve → reserve; on delivery → deduct; release remainder) is not in code. It touches the broadcast hot path (NFR-001, NFR-002). Sizing is an analyst item (source F-3, §12.2). **[REV F-16] The contract below is mandatory when it is built:**
  - `wallet.reserved: number` (default 0, new on `wallet.schema.ts`; only `token` exists today). Available = `token - reserved`.
  - Reserve at approve: atomic `updateOne` guarded by `$expr: { $gte: [{ $subtract: ['$token', '$reserved'] }, amount] }`, then `$inc: { reserved: amount }`. A failed guard blocks the approval. Idempotency key `broadcast-reserve:{broadcastId}` on a `wallet_reservation` row (unique index).
  - Deduct per recipient on terminal delivered status only (FR-404): `$inc: { token: -unit, reserved: -unit }`, key `broadcast-deduct:{broadcastId}:{recipientId}` (unique).
  - Release on terminal broadcast state (completed, failed, cancelled): return `reserved - deducted`, retried until applied, idempotent through `releasedAt` on the reservation row (S4 AC-5).
  - Partial delivery: delivered recipients are charged, failed and undelivered ones are released; none is charged twice, none is charged without a delivered status.
  - Crash recovery: a sweeper finds reservations in a terminal broadcast state with `releasedAt` null and releases them, so a crash between deduct and release cannot leak reserved balance.
  - Name collision: `apps/broadcast-service/src/app/processors/spin-text.processor.ts` "reserves" the sender CPS queue (`isCpsQueueScheduled`, `:477`, `:493-495`). That is queue pacing, not money. Use `wallet_reservation` for the money path.
- Open: OQ-1 in S4 PRD (deduct on delivery when balance is below the estimate). PRD default: reserve at approve; block when the reserve fails.

### 3.3 FR-403 — Webhook HMAC and replay protection (F-12)

Current behaviour (verified ✔): static header compare only. `apps/api-gateway/src/guards/webhook-payment.guard.ts:17–32` reads the header from `payment.apiBayar.webhookHeader` and compares it to `payment.apiBayar.webhookSecret`. Missing header gives `PERMISSION_REQUIRED`, mismatch gives `INSUFFICIENT_PERMISSION`. The compare at `:28` is a plain `!==` (re-read v0.3), so it is not constant-time.

**[REV F-08] Interim fix (required, not blocked by F-4):** compare with `crypto.timingSafeEqual` over equal-length buffers, **checking length first** (unequal lengths make `timingSafeEqual` throw, which would surface as a 500 instead of a 401). The existing helper `libs/common/src/lib/utils/webhook.utils.ts:30` calls `timingSafeEqual` without a length check, so do not reuse it as is.

Target (source §6.4.3): HMAC-SHA256 over `timestamp + '.' + rawBody`, headers `X-Signature` and `X-Timestamp`, reject when `|now − ts| > 300 s`. **[REV F-08]** Replay cache keyed on the signature (not `(referenceId, signature)` alone), TTL >= 600 s (at least twice the skew window, so a captured request cannot be replayed after the cache entry expires but inside the skew window). Secret rotation: two active secrets during a rotation window, each with a named end date; the guard accepts either until the old one's end date.

ASSUMED (F-4, PM 2026-11-09): APIBayar has not published a signing scheme. The static secret is accepted for now (residual R-6, owner PM, not a closed finding). Keep the static secret with the interim compare above, rotate it through a two-secret window (G-2, PM 2026-11-10), and add an IP allowlist only if APIBayar publishes fixed source IPs (G-3). The HMAC itself stays blocked until the scheme is published.

#### Release gates (F-4): G-1..G-3 (v0.16, PM ruling 2026-11-09, option 2; PM answers 2026-11-10 synced v0.17)

F-4 stays OPEN. The static-secret check is accepted as interim, not as a closed finding. G-1 and G-2 are **release gates for the subscription release**; G-3 is **NOT a release blocker** (PM 2026-11-10). Each gate states as-built and target separately. No gate is implemented by this document. Implementation cards come only after GOV-1 opens. Source of the 2026-11-10 answers: `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` B1, B2.a, B2.b, B3.

- **G-1 timingSafeEqual.** As-built (verified 2026-11-09): plain `!==` compare at `apps/api-gateway/src/guards/webhook-payment.guard.ts:28`, no length check. Target: `crypto.timingSafeEqual` over equal-length Buffers, length checked first (unequal length returns 401, not 500; the 401-not-500 fix is part of G-1), per [REV F-08] above. **PM 2026-11-10: confirmed release blocker.** Owner: Backend (api-gateway). Status: **OPEN, release gate**; implementation card after GOV-1.
- **G-2 secret rotation.** As-built: no rotation procedure recorded in the repo or the TRD set. The guard reads one `payment.apiBayar.webhookSecret` value (`webhook-payment.guard.ts:22`); two-secret support does not exist. Target: rotate once per environment (dev, staging, prod) before release, following a written ops procedure. **PM 2026-11-10: cutover = two-secret window (a)** — the guard accepts the old and the new secret during the rotation window so no payment callback is rejected at cutover; this needs a guard change (two secret slots). Coordinated single-secret cutover (b) is REJECTED for this money-path endpoint. Owner: **Shared (Ops + Backend)** — Ops holds per-env secrets, the procedure and vendor coordination; Backend provides two-secret guard support. Status: **OPEN, release gate**; backend guard card after GOV-1.
- **G-3 IP restriction.** As-built: no application-level IP allowlist. The guard checks only the header (`webhook-payment.guard.ts`); the route applies only `WebhookPaymentGuard` (`apps/api-gateway/src/app/payment/payment-webhook.controller.ts:21-22`). Target: applies ONLY if APIBayar publishes fixed source IPs. Status 2026-11-09: **NOT APPLICABLE**. Reason: no published APIBayar source-IP list was found in the repo docs or in a public web search. **PM 2026-11-10: pending APIBayar vendor reply (PM sends the question); NOT a release blocker either way.** If APIBayar publishes fixed IPs, this gate becomes a defense-in-depth implementation card (not a replacement for G-1). Owner: PM. Status: **NOT APPLICABLE (conditional; re-verify)**.

### 3.4 FR-404 — "Delivered" definition per channel (F-15)

FR-404 requires a table: which terminal status triggers deduct, per channel (WA Web, WA API, Email). The table lives in broadcast-service config. Deduct happens only on terminal delivered.

✖ Channel terminal-status codes are not verified. Treat the table as an open item until someone reads the broadcast and channel status handling. Owner: analyst or PM to supply status values; backend to verify against source.

Acceptance from S4 PRD §3: AC-1 (concurrent broadcast, no negative balance), AC-3 (bad signature rejected, no wallet mutation), AC-4 (stuck "sent" follows the FR-404 table), AC-5 (approved but failed send → reserve released).

### 3.6 FR-405 — MUV overage arrears (v0.2, S4 money path)

Source: S4 v0.2 FR-405 (`S4-money-path.md:39`), AC-6 (`:50`), AC-7 (`:51`). Owner: payment-service. Full design in consolidated TRD §6.9.1 and §6.7.1b.

- Compute once at period close: `overage = max(0, MUV − quota)`; `amount = 300 × overage`.
- Idempotency key `muv-overage:{companyId}:{periodKey}`, unique index on `billing_arrears_line.idempotencyKey`. A retry inserts nothing new (AC-6).
- Next-period invoice line-item only. Never a wallet deduct. Separate from the broadcast Rp 100/msg path (S1 FR-108 `S1:82`).
- Guard: overage 0 creates no line (AC-7).
- Counter input is `muv_usage_counter` (S1 FR-112). A-13 RESOLVED (Rule A) + A-13 follow-up CLOSED (v0.9/v0.11, per platform): see the counting rule below.
- **Rule A counting (A-13 RESOLVED + follow-up CLOSED, human ruling 2026-11-09):** a MUV is a distinct inbound sender **per platform**; dedup happens only within one platform; per-platform counts are **summed across platforms**; one person on N distinct platforms = N. One person using two accounts of the same platform (e.g. two WhatsApp accounts of the same tenant) counts as **ONE** — this LOWERS billed MUV vs the former per-channel proposal. Identity key = `sender.referenceId` (message collection), per platform. `platformId` = the ObjectId of the `Platform` document referenced by `channel.platform` (`channel-service/schemas/channel.schema.ts:45`; `platform.schema.ts` has unique `code`). Marker: `{ companyId, periodKey, platformId, visitorHash, keyId, createdAt }`, unique `{ companyId, periodKey, platformId, visitorHash }`. Per inbound event on a channel whose platform is `p`: insert marker, and on success `$inc: { visitorCount: 1, "perPlatformCount.<p>": 1 }` in the same transaction. Duplicate key = no increment. `visitorHash` = HMAC over `<platformId>|<sender.referenceId>`.
- **[REV F-03] Atomicity:** the `muv_visitor_marker` insert and the `muv_usage_counter` `$inc` run in one Mongo transaction (replica set confirmed, [REV F-02]). Alternatives allowed only if the card records the choice: (b) `visitorCount` derived from a marker count with a reconcile job, or (c) an outbox row retried until the increment applies. AC: kill the process between the two writes; the final count equals the number of distinct markers.
- **[REV F-04] Period close:** `periodKey` comes from the event's source timestamp, not processing time. Lateness window 24 h; later events go to the next period and are logged. The close job sets `closedAt` on the counter; writes to a closed period are rejected and logged. The overage is computed from a snapshot of `visitorCount` taken at close and stored on the arrears line for audit.
- **[REV F-05] Key rotation:** `keyId` on every marker; the HMAC key is pinned per period and rotates only at a period boundary; the key lives in `ConfigService`.
- **[REV F-06] Retention and hotspot:** TTL index on `muv_visitor_marker.createdAt`, `expireAfterSeconds: 7776000` (90 days, provisional). Hot-path budget p95 20 ms added per inbound event, provisional until the NFR-001 benchmark. Batching the counter breaks the single-transaction invariant, so a batched counter is a cache and `visitorCount` comes from the marker count.
- **[REV F-17] Invariant:** MUV counts inbound visitors only; broadcast sends never create or increment a marker. Marker write owner proposed as conversation-service (inbound pipeline), confirmed in the FR-112 card.

### 3.5 Second wallet credit path: idempotency key required ([REV F-18]; OQ-S4-1 CLOSED 2026-11-09)

Current state (verified, unchanged): `wallet.service.ts:515-528` `updateWalletCreditFromBilling` credits `billingCycle.totalAmount` through `walletRepository.updateToken` (`wallet.repository.ts:81-88`) with no session and no idempotency key. No non-spec caller in `backend/apps` or `backend/libs` (review t_7cf38a6b, re-checked 2026-11-09).

**Human ruling (2026-11-09): YES. The path needs an idempotency key, following the same pattern as [REV F-07].** Without one, a retried or redelivered billing event can double-credit a tenant wallet. That is the identical failure mode [REV F-07] guards on the add-on and span-prepay lines. The three money-mutating paths (topup §3.1, add-on and span lines §5.2, billing credit here) must stay consistent.

Default while the path has no caller: **delete it** (F-18). The design below is the requirement for any future wiring.

**Key (normative):**
- Form: `billing-credit:{billingCycleId}`, where `billingCycleId` is `billingCycle._id` (`billing_cycles`, `apps/payment-service/src/app/schemas/billing-cycles.schema.ts`).
- Identity: two credit attempts are the same attempt if and only if they credit the same `billing_cycles._id`. Retries and redeliveries carry the same `_id` and collide. A different billing cycle always gets a different key and is never dropped.
- Uniqueness scope: global over the `wallet_transactions` collection, enforced by the existing unique index on `referenceId` (`wallet-transaction.schema.ts:11`). It is not per company or per wallet, because that index is global.
- Stability: `billingCycle._id` is stable across retries. `payment.service.ts:1150-1152` updates an existing cycle in place instead of creating a new one.

**Deviation from [REV F-07], flagged for confirmation.** F-07 keys per-period lines as `{kind}:{subscriptionId}:{periodKey}`. This key uses the billing cycle document id instead of `{subscriptionId}:{periodKey}`. The mechanism is the same (deterministic key, unique index, insert-or-no-op inside the credit transaction), and the `{kind}:` prefix convention is kept. The reason for the different scope: the `periodKey` form assumes one billing cycle per subscription per period, and that is unverified. `createSubscriptionBillingCycle` (`subscription.service.ts:1321-1340`) has no existence check, `billing_cycles` declares no unique index on `(subscriptionId, cycleMonth)`, and auto-renewal dedups on `periodStart` (`auto-renewal.processor.ts:123`), not `cycleMonth`. If two cycles share a subscription and a month, a coarser key silently drops the second legitimate credit, which is silent money loss. If the human prefers the F-07 form, verify cycle uniqueness first and record that ruling here.

**Atomicity (F-02 pattern; Option A mandatory, OQ-10).** The key insert and the `$inc` run in one Mongo transaction. Insert the `wallet_transactions` row first. On duplicate key, abort and return success without applying `$inc`. Do not catch the duplicate and continue inside the transaction: a failed write aborts a MongoDB transaction.

```ts
// wallet.service.ts, sketch only
try {
  await session.withTransaction(async () => {
    await walletTxRepo.create({ referenceId: `billing-credit:${billingCycle._id}`, /* ... */ }, session);
    await walletRepo.updateToken(wallet._id, totalAmountValue, session); // credit once
  });
} catch (error) {
  if (isDuplicateKeyError(error)) return; // already credited, nothing applied
  throw error;
}
```

**Tests (required before any wiring):** (1) call the credit twice for the same billing cycle; assert one `wallet_transactions` row and a token delta of `totalAmount` exactly once. (2) two different billing cycles for the same subscription and month; assert two credits (guards the scope decision above). (3) kill the process between the key insert and `$inc`; assert no row and no credit.


---

## 4. S5 — Subscription migration (FR-501..506)

Source: §7.4 (lines 869–894). Migration is a release prerequisite, not optional (PRD S5 §0). Protected behaviour: no cut-off of active tenants (FR-504).

### 4.1 Scope and strategy

- Every existing subscriber on a deprecated package moves to a new tier, or to a grandfathered Custom snapshot. Zero subscribers remain on deprecated packages after the run (FR-501, AC-1).
- Mapping table (A-4, ASSUMED; BLOCKED on OQ-S5-1, PM 2026-11-10): old package → nearest new tier. Stored as versioned config, not code (source §7.4). Table is NOT drafted here until OQ-S5-1 is resolved.
- Remap (FR-502): old package has a tier equivalent.
- Grandfather (FR-503): quota or features do not fit any tier. Create a Custom snapshot per company through S2 (`isCustom:true`, `ownerCompanyId`).
- Over-quota reconcile (FR-505, AC-4): when a resource count exceeds the new tier (e.g., 5 channels on a tier that allows 2), the policy (OQ-S5-2 / OQ-A4 CLOSED, human ruling 2026-11-09) is a **14-day grace, then a `suspended`-equivalent block, with the excess charged by a manually-injected normal invoice**. See §4.5. Do not auto-disconnect channels.
- Owner and member entitlement change emits events. No access cut for active tenants (FR-504).
- Vouchers are re-evaluated against the new package (EC-005).

### 4.2 Run procedure

```mermaid
sequenceDiagram
    participant OPS as Ops script
    participant DB as payment DB
    participant BK as backup collection
    OPS->>DB: dry-run read, report remap, grandfather, over-quota
    OPS->>BK: snapshot subscription collection
    OPS->>DB: apply remap and snapshot, idempotent by subscriptionId
    OPS->>DB: verify count of deprecated subscribers equals 0
    alt verify fails
        OPS->>DB: restore from backup
    end
```

Requirements:

- FR-506 / AC-5: dry-run produces a report (who is remapped, who is grandfathered, who is over-quota) with no mutation.
- FR-506 / AC-6: backup of subscription state before execution. Rollback restores from backup on failure. Rollback is tested before production (source §9.9).
- Apply step is idempotent, keyed by `subscriptionId`, so a re-run is safe.
- Audit required (PRD S5 §6). Operation is internal (SuperAdmin or ops script), not user-driven.

### 4.3 Dependencies and code notes

- Target packages: S1 (§2.1). Grandfather target: S2 (§2.2).
- Quota carry-over: `quota-usage.service.ts:283 [UNVERIFIED (not re-checked)]–296` (`getCarryOverQuotaMap`) includes CHANNEL and AGENT and excludes BROADCAST (✔). `applyCarryOverQuota` at `:305–315`. Reuse this carry-over logic for remap rather than creating a new path (confirm in implementation).
- Subscription status enum (`subscription.constant.ts:14 [UNVERIFIED (not re-checked)]–21` ✔) has no deprecated-package flag. "Deprecated" is a package property (`isActive:false` on `package_pricing_rules`, FR-109), not a subscription status. Confirm the query for "subscribers on deprecated packages" against the subscription's package reference (✖ not read).
- Proration: remap and tier change may trigger proration re-check (PRD S5 §8). Proration handlers live in `payment.service.ts` (proto `ProrationCurrentPackage` / `ProrationNewPackage`, `proto/payment.proto:258 [UNVERIFIED (not re-checked)]–276`).

### 4.4 Migration testing (source §9.9)

1. S5 dry-run report verification (AC-5).
2. Rollback test (AC-6).
3. Email normalization collision audit (P2-N5 step 2). This belongs to the identity slice, listed here because both are release-gating migrations.
4. Over-quota (§4.5, v0.13): (a) tenant over quota at apply → grace end = apply + `payment.dunning.graceDays`, H-3 and H-0 notices emitted; (b) usage back within quota before expiry → no block, field cleared; (c) still over at expiry → status `suspended`, owner reaches `/settings/subscriptions/*` only, members force-logged-out (same assertions as the P5 `suspended` matrix); (d) resubscribe with an unpaid hand-injected invoice → new subscription record, old record stays `suspended`, the unpaid row is NOT set to FAILED by `cancelPendingRecords`, it appears as a carried-arrears line, the response flag is set; (e) same with an active voucher → base line capped at Rp 0, arrears line unchanged; (f) an abandoned PENDING draft (subscription never active) is still swept to FAILED.

### 4.5 Over-quota reconcile at migration (FR-505, AC-4; OQ-S5-2 / OQ-A4 CLOSED 2026-11-09)

Applies when a tenant's CURRENT usage exceeds the quota of the package it is remapped to under OQ-17 (remap + grandfather). Human rulings, 2026-11-09. This is the money path for the over-quota case; the no-conflict remap and the grandfather-via-Custom paths (§4.1) are unchanged.

**a) Grace window — 14 days.** During grace the tenant keeps working. The window mirrors the existing dunning grace (`grace +14` from due date, S3 FR-302 / A-8, consolidated §6.5.4) so the system carries ONE grace number, not two. The duration is config, not hardcoded, read via ConfigService — reuse the `payment.dunning.*` precedent: key **`payment.dunning.graceDays`** (default 14). Do not introduce a second grace constant. (Code precedent for the hardcoded value to replace: `subscription.constant.ts:70` `SUBSCRIPTION_GRACE_PERIOD_DAYS = 10` and the two other sites in [REV F-19]; this over-quota path reads the same config key.) **Mechanism (TRD design, proposed):** grace starts at the S5 apply timestamp for each tenant the dry-run reported as over-quota (FR-506 report). The apply step writes `overQuotaGraceEndsAt` (Date, nullable, new field on the `subscriptions` record) and schedules the expiry check on the existing delayed expiry queue (`MessageQueuePatterns.PAYMENT_SUBSCRIPTION_EXPIRY`, `libs/common/src/lib/enums/index.ts:874`, queue `:1048`) rather than a new queue. At expiry the handler re-reads usage against the remapped quota (`quota_usages`, `quota-usage.schema.ts:11`); if usage is back within quota, it clears the field and does nothing else.

**b) Warning notices — H-3 and H-0 before grace expiry.** Same offsets as the dunning reminders (S3 FR-302), for the same consistency reason. Reuse the reminder-schedule emission path (`reminder-schedule.service.ts`, event `EventTypeEnum.SUBSCRIPTION_REMINDER_SCHEDULE` to notification-service) rather than a new scheduler.

**c) At grace expiry, if still over quota — block, identical to `suspended` / D-P5-1.** Do NOT invent a new access state. Reuse the existing `suspended` gating path (P5 §2.5.1, consolidated §6.5.4): only the **owner** can log in, routed to `/settings/subscriptions/*` (OQ-6 CLOSED v0.13; the PRD's `/subscription` is stale wording) plus logout. **Members are force-logged-out and blocked**, exactly as in `suspended` and `expired` (D-P5-1). P5 route-lock and the owner-exclusion logic serve this case with one code path, not two. Concretely, the expiry handler moves the subscription to `suspended` through the same transition the dunning path uses (consolidated §6.5.4); there is no `over_quota` status and no separate gate check. Because it IS `suspended`, the final-state and fresh-start rules apply unchanged, and the way out is a new subscription (f).

**d) The excess is charged MANUALLY, outside the app.** The app does not compute or collect the over-quota amount. Finance raises it outside the system. There is no over-quota pricing engine and no auto-generated line item for the excess.

**e) The manual charge is recorded as a NORMAL invoice whose record is injected manually.** This is the ordinary invoice path — a `billing_cycles` record, the invoice-equivalent in code (`billing-cycles.schema.ts:54`, `collection: 'billing_cycles'`, carrying `billingDetails[]`, `totalAmount`, `dueDate`, `status`, and `referenceCode` used as the invoice number at `payment.service.ts:1868`). The over-quota charge is created as such a record directly (same shape as a still-subscribed tenant's cycle), **but its `status` is set by hand** (a record created without the billing engine running) rather than produced by `createSubscriptionBillingCycle` (`subscription.service.ts:1321`). It is NOT a new collection and NOT a side-channel flag. Treat it as a hand-created row in the existing invoice table, not a bespoke record type.

**f) On resubscribe, the unpaid invoice is INCLUDED and the user is NOTIFIED.** When the owner subscribes again from the blocked state (the fresh-start path, P5 §2.5.1 / consolidated §6.5.4 — a NEW subscription via `CreateSubscription`), the resubscribe flow checks for unpaid invoices from the previous subscription and includes them in the new invoice. **Where the check happens:** inside `createSubscription` (`subscription.service.ts:140`), after `validateSubscriptionRequest` and **before** `cancelPendingRecords` (`:150`, defined `:1259`). Today `cancelPendingRecords` flips every PENDING `billing_cycles` row of the company to FAILED (`:1301-1314`) and releases voucher redemptions; left unchanged it would silently void the debt. So: (1) read the company's unpaid **debt** rows (scoped by `companyId` + `organizationId` through `billing-cycle.repository`, cf. `findPendingByCompany` at `:218`); (2) exclude them from the `cancelPendingRecords` sweep; (3) carry each into the new cycle's `billingDetails[]` as a separate carried-arrears line, assembled per §5.3 (always paid in full, never reduced by a voucher — OQ-S6-5); (4) return a flag on `CreateSubscriptionResponse` so the FE shows the notice. **Debt vs abandoned draft (✖ discriminator to confirm at implementation, OQ-S5-3):** a debt row is (i) a manually injected over-quota record (e), or (ii) an unpaid cycle of a subscription that reached `active` (service was rendered). A PENDING cycle whose subscription never activated (an abandoned P4 subscribe attempt) is NOT debt and is still swept to FAILED as today. The proto change for the response flag is proto-first in `proto/payment.proto` (`CreateSubscriptionResponse`), then `npm run generate-proto-types`. **Notice copy** (next-intl, `billing` namespace, `en` + `id` — no hardcoded string): EN *"You still have an unpaid invoice from your previous subscription. It has been added to this invoice."* / ID *"Anda masih memiliki tagihan yang belum dibayar dari langganan sebelumnya. Tagihan tersebut telah ditambahkan ke tagihan ini."*

**g) Vouchers never reduce it.** OQ-S6-5 extends to this charge: a voucher caps the base-plan line at Rp 0 only; carried arrears (including this over-quota invoice) are always paid in full. Keep the existing assembly order (§5.3): referral credit, carried arrears, voucher, PPN, grand-total guard.

**Fresh start vs debt (OQ-S5-2 / OQ-A4 CLOSED, do not drop either rule).** Both rules hold at once: fresh start governs the SUBSCRIPTION (new record, no reactivation of the old one, no proration or carry-over of time or benefits — unchanged); fresh start does NOT forgive DEBT (the unpaid over-quota invoice survives and is included in the new invoice per (f)). "No carry-over" refers to subscription time and benefits, not to outstanding invoices. See consolidated §6.5.4 and P5 §2.5.1.

- **PM ruling 2026-11-09** (was DERIVED; the PM confirmed both points). A manually-injected invoice record is a hand-editable money path. The two points below are PM rulings:
- Restrict injection to **SUPER_ADMIN** (consistent with OQ-S2-1 CLOSED v0.15: SUPER_ADMIN only, no Sales role).
- Require an audit record following the `subscription_addon_audit` precedent ([REV F-11]): who injected, when, amount, which tenant, which period — append-only, no update path.

---

## 5. S6 — Billing contract fixes (FR-601..607)

Source: §6.9 (lines 783–792). Addendum to the existing billing PRDs (`PRD Billing Voucher Engine`, `PRD Billing - Referral Subscription Program`, `PRD Prepaid Billing and Subscription`). Money path, so regression is mandatory.

| FR | Contract | Owner / note |
|---|---|---|
| FR-601 | Arrears model. Voucher "current period" applies to the running period draft, not a future invoice. Change EC-020 in the Voucher Engine PRD. | F-04 |
| FR-602 | Referral free month = invoice line-item credit (reuse voucher mechanism FR-037/038). Not an end-date change. Ledger immutable. | F-05. Invoice target month = Rp 0 for base plan, add-ons still charged. Idempotent on retry (AC-2). |
| FR-603 | Feature-gate per package via resolver `plan → features[]` (= S1 FR-120), enforced server-side. | F-06. Depends on §2.1.3. |
| FR-604 | Credit note: negative line-item, guard against negative grand total. Role Finance or SuperAdmin. | F-09 |
| FR-605 | PPN: table `line-item → taxable Y/N`, plus PPN × voucher discount rule. Top-up token is taxable (A-9, ASSUMED). | F-10 |
| FR-606 | Quota reset rule: BROADCAST resets 00:00 WIB on the 1st. CHANNEL and AGENT carry over. | F-11. **Conflict with code, see §5.1.** |
| FR-607 | Voucher × referral: referral is not a voucher, and may coexist with one active voucher (A-11). | F-16 |
| FR-606 (ext, v0.2) | BROADCAST and MUV reset 00:00 WIB day 1; CHANNEL and AGENT carry over (S6 v0.2 `S6-billing-contract.md:40`). BROADCAST conflict in §5.1 DECIDED D4 2026-11-05 (OQ-S6-1 closed, PRD wins). | F-11 + MUV |
| FR-608 (v0.2) | MUV overage line-item at next invoice = Rp 300 × (MUV − quota); taxable PPN. AC-8 example MUV 520, quota 500 → Rp 6.000 (S6 `:42`, `:57`) | MUV (Brief 2026-11-04) |
| FR-609 (v0.2) | Span-time prepay as effective price: 6 months = 5 × base, 12 months = 10 × base; PPN on net; applies subscribe and renewal. AC-9 Pro 12 bln = 10 × 699k (S6 `:43`, `:58`) | Span-time (Brief 2026-11-04) |
| FR-610 (v0.2) | Add-on billing: member (99/149/199k per tier), channel-open (Rp 300k, Basic and Pro), channel-akun (Rp 25k, all tiers) as recurring taxable line-items. AC-10 two separate taxable lines (S6 `:44`, `:59`) | Add-on (Brief 2026-11-04) |

### 5.2 FR-608..610 contract (v0.2)

| Line-item type | Recurring | Taxable | Idempotency key (unique index) | Source |
|---|---|---|---|---|
| `muv_overage` (arrears) | No (one per period) | Yes | `muv-overage:{companyId}:{periodKey}` | FR-608, S4 FR-405 |
| `span_prepay_discount` (credit) | Per span | Applied to base, PPN on net | `span-prepay:{subscriptionId}:{periodKey}` **[REV F-07]** | FR-609 |
| `addon_member` / `addon_channel_open` / `addon_channel_akun` | Yes, each period | Yes | `addon:{subscriptionId}:{addonType}:{periodKey}` **[REV F-07]** | FR-610 |
| `credit_note` (negative) | No | Mirror of original | credit note id | FR-604 |
| referral free-month credit | No | Applied to base | `referral-free-month:{referralId}:{targetPeriodKey}` | FR-602 |

**[REV F-07]** A retried renewal or a re-run period job inserts nothing new for a key that already exists. Test: run the renewal job twice for the same subscription and period; assert one add-on line per addon type and one span-prepay line.


### 5.3 Invoice assembly order: referral credit, arrears, voucher (v0.7 DECIDED; v0.9 detail CLOSED)

Source: S6 FR-601 (`S6-billing-contract.md:35`), FR-602 (`:36`), FR-605 (`:39`), FR-607 (`:41`), FR-608 (`:42`), FR-610 (`:44`), AC-2 (`:51`), AC-7 (`:56`). The order below is **decided**: PM 2026-11-06, S6 §8 OQ-S6-5 LOCKED (`S6-billing-contract.md:96`). It is: (1) referral credit, (2) carried arrears, (3) voucher after arrears, (4) PPN, (5) grand-total guard, with the voucher capping the base-plan line at Rp 0. **OQ-S6-5 open detail CLOSED (human ruling 2026-11-09): a voucher NEVER reduces the arrears line.** Carried arrears are always paid in full; the voucher applies only to the base-plan line (capped at Rp 0) and does not touch arrears.

Order for the invoice of period N:

1. Base plan line (span-adjusted, §6.7.1c) and recurring add-on lines (`addon_member`, `addon_channel_open`, `addon_channel_akun`, FR-610).
2. Referral free-month credit (FR-602). It applies to the base-plan line only, and sets it to Rp 0 for the target month. Add-on lines stay charged (AC-2). The credit is a line item with its own idempotency key `referral-free-month:{referralId}:{targetPeriodKey}`. Retries insert nothing new.
3. Carried arrears from period N-1 (`muv_overage`, FR-608, §6.9.1). Arrears are not base plan, so the referral credit never touches them. **v0.13 (OQ-S5-2 CLOSED):** on a resubscribe after a fresh start, unpaid invoices from the previous subscription (including a hand-injected over-quota invoice, §4.5) enter at this step too, as carried arrears.
4. Voucher discount (FR-601: applied to the running period draft). Per PM (OQ-S6-5): applied after arrears, and it caps the base-plan line at Rp 0. **It never reduces the arrears line (OQ-S6-5 detail CLOSED, human ruling 2026-11-09): arrears are always paid in full.**
5. Span-prepay discount is already in step 1 (FR-609). It is not repeated here.
6. PPN (FR-605): computed per line on the net amount after steps 2 to 4, using the taxable Y/N table.
7. Grand total guard (FR-604): if any credit would make the grand total negative, clamp at 0 and **carry the excess forward as a credit ledger row** keyed by the credit's own idempotency key (for example `referral-free-month:{referralId}:{targetPeriodKey}`) **[REV F-14]**. It is not recorded as an audit note: the excess is money owed to the customer. A credit-note (negative line) is the correction path, not an edit of the original invoice. OQ-S6-5 is CLOSED (order decided; voucher never reduces arrears).

Coexistence (FR-607, A-11): a referral credit and one active voucher may both apply to the same invoice in the order above. Referral is not a voucher and does not consume the voucher. Stacking beyond one voucher is out of scope.

Permissions (PRD S6 §5): credit-note issue is Finance or SuperAdmin (not Owner). Voucher redeem is Owner.

### 5.1 FR-606 — Conflict between PRD and code (verified)

| Item | PRD (FR-606, S6 §3 AC-6) | Code (verified ✔) |
|---|---|---|
| BROADCAST reset anchor | 00:00 WIB on the 1st of each month | `quota-usage.service.ts:426 [UNVERIFIED (not re-checked)]–428`: `lastResetAt = subscription.startDate`, `nextResetAt = calculateSubscriptionEndDate(startDate)`. Anchored to the subscription start date (day-of-month of start), not to the 1st. |
| Monthly advance | implied: calendar month | `broadcast-reset.processor.ts:177` [UNVERIFIED (not re-checked)]: next reset = current `nextResetAt` + 1 month. |
| Timezone | WIB explicit | no WIB reference found in `payment-service/src/app` (grep ✔). Time is not pinned to Asia/Jakarta in this path. |
| CHANNEL / AGENT carry-over | carry-over | matches: `quota-usage.service.ts:283 [UNVERIFIED (not re-checked)]–296` excludes BROADCAST from carry-over (✔). |

Impact: broadcast quota resets on each subscription's anniversary day, not on the 1st. The PRD AC-6 test (23:59 vs 00:01 boundary) will fail against current behaviour. This is a PRD vs code decision, not an implementation defect. Do not change code to fit the PRD and do not change the PRD to fit code without PM sign-off. Logged as a new decision item (OQ-S6-1 below).

---

## 6. Gaps and conflicts (this slice)

| ID | Type | Item | Ref |
|---|---|---|---|
| GAP-S1 | GAP (verified) | `features` and `ownerCompanyId` not in `PackagePricing` schema | §2.1.4, CF-11 |
| GAP-S1b | GAP | Basic/Pro/Business seed not in repo | §2.1.4 |
| GAP-S1c (v0.2) | GAP | MUV counter engine missing in BE v2.7.0 (no `muv_usage_counter`, no marker collection) | §2.1.6, FR-112 |
| GAP-S1d (v0.2) | GAP | Span-time prepay discount missing in `PackagePricing` (no `durationMonths` / prepay rule) | §2.1.6, FR-115 |
| GAP-S1e (v0.2) | GAP | Add-on channel-type and akun-type entitlements not in `features[]` (resolver FR-120 GAP, S1 `:81-89`) | §2.1.6 |
| GAP-S2 | GAP (verified) | Custom scope and flags not present; partial unique index needed | §2.2.3 |
| **CF-S6** | Conflict | BROADCAST quota reset anchor: PRD 1st-of-month WIB vs code subscription start date | §5.1. **DECIDED 2026-11-05 (D4): PRD wins; code is a migration item** |
| GAP-S4a | Bug (verified) | `handleTopupWebhook` read-then-write, no transaction, double-credit possible | §3.1, F-02 |
| GAP-S4b | BLOCKED | HMAC webhook needs APIBayar signing scheme | §3.3, F-4 |
| GAP-S4c | ✖ | Broadcast reserve-then-deduct not sized | §3.2, F-3 |
| GAP-S4d | ✖ | Per-channel "delivered" status codes not verified | §3.4, F-15 |
| OBS-S4 | Observation (OQ-S4-1 CLOSED) | `updateWalletCreditFromBilling` credit path: idempotency key `billing-credit:{billingCycleId}` required before any wiring | §3.5 |

Source CF-9 and CF-11 (`package-pricing.schema.ts`) apply: re-verify on `prod-2.8.1` before S2 cards.

### 6.1 S3 lifecycle stamp: D3 dunning decision ([REV F-19])

This slice has no standalone S3 section (S3 is owned by the P5 slice). The D3 decision (human, 2026-11-05) is stamped here so the S slice carries it: the PRD dunning schedule (S3 FR-302, A-8, `subscribtion-new/S3-lifecycle.md:57,109`, as updated 2026-11-06: H-3/H-0, grace +14, suspend +14) governs. `suspended` at +14 from the invoice due date is the final state; `terminated` was removed 2026-11-06 (LOCKED PM). The +10-day code grace is retired as the target. Migration list for the retired grace is **three sites**: `subscription.constant.ts:70`, `subscription-expiry.processor.ts:95-109`, and `payment-service/src/app/services/payment.service.ts:1821-1825` (`calculateGracePeriodEndDate`, hard-coded `GRACE_PERIOD_DAYS = 10`, verified in review t_7cf38a6b). Detail in P5 §2.5.4.

---

## 7. Open questions for this phase

Keep the source OQ IDs. New items are marked `OQ-S*` and are proposed for PM or Eng Lead.

| ID | Question | Default / current | Blocks |
|---|---|---|---|
| **GOV-1** | PRE-BRIEF bypass: all subscription PRDs must go through Brief → Gate A → Freeze before build. P0 S4 bug fixes may proceed. | Governance risk, source §11.0 | Everything except S4 FR-402 |
| **OQ-14** | Final plan prices and quotas (199k / 699k / 1.499k; members 2/3/5; add-ons 99/149/199k). Source is an image. | CLOSED v0.2 (2026-11-05): LOCKED by PM 2026-11-04 (P4 v0.2 `P4:73, 181`; S1 v0.3 `S1:75`). Quota MUV 300/500/1000 PRD-fixed (`S1:76`) | S1 seed unblocked |
| **OQ-NEW-A13** (v0.2) | MUV unique-visitor dedup across channels | **CLOSED (v0.4, 2026-11-06): Rule A**; **follow-up CLOSED (v0.9 / v0.11, 2026-11-09): per PLATFORM, keyed by `platformId`** (identity `sender.referenceId`) (00-MASTER §5 A-13) | FR-112, FR-111 input (now unblocked) |
| **OQ-NEW-A13 follow-up** (v0.4; CLOSED v0.9) | MUV channel granularity: connected channel instance or platform type? | **CLOSED (human ruling 2026-11-09): per PLATFORM, key `platformId`** (ObjectId ref to `Platform`, resolved from `channel.platform`); not `channelId`, not `channelType`. One person on two accounts of the same platform counts ONCE (LOWERS billed MUV) | Marker key and counter map key (§3.6) |
| **OQ-NEW-A14** (v0.2; residual CLOSED v0.9) | Span-time behaviour on upgrade, mid-term cancel (downgrade part CLOSED 2026-11-06, LOCKED PM: no downgrade) | **CLOSED (v0.5, 2026-11-06, PM)**: cancel mid-term = no refund/credit, access to period end, no renewal; upgrade mid-term = prorata of remaining days via `calculateProrata` (consolidated §6.7.1c). **Residual 'current period' detail CLOSED (human ruling 2026-11-09): `totalDays` = full paid span; `calculateProrata` span-input GAP** | FR-115, §2.1.6 |
| **OQ-NEW-BC** (v0.2) | Broadcast flat Rp 100/msg vs quota + overage | **CLOSED (v0.4, 2026-11-06, PM): flat Rp 100/msg** (00-MASTER §5 `:163`) | FR-108 |
| **OQ-NEW-MUVQ** (v0.2) | Basic MUV 300 = free 300: intended or artefact? | **CLOSED (v0.4, 2026-11-06, PM): Basic MUV 300 intended** (00-MASTER §5 `:164`) | FR-102, FR-111 for Basic |
| **OQ-NEW-A2/A4** (v0.2) | Max member 100 same for all tiers (A2); channel start WA Web+1 for all tiers (A4, value-prop change) | **CLOSED (v0.7, PM 2026-11-06): confirmed as written** (S1 §11.4 `S1:184-188`) | FR-107, FR-116 |
| **OQ-15** | ~~Does the owner count toward member quota?~~ **CLOSED (human ruling 2026-11-09): NO.** Basic quota 2 = owner + 2 members; Pro = owner + 3; Business = owner + 5 | No, outside owner | S1 quota math |
| **OQ-17** | Migration policy for existing subscribers: remap plus grandfather | **CLOSED (v0.7, PM 2026-11-06): remap + grandfather** (ASSUMED removed). Over-quota detail CLOSED v0.13 (OQ-S5-2 / OQ-A4, §4.5). **Mapping table BLOCKED on OQ-S5-1 (PM 2026-11-10): engineer code-tracing with production read access, not a PM decision; table not drafted, no mapping invented.** | S5 |
| **OQ-10** | Topup fix approach: conditional transition inside a Mongo transaction (A) or pre-check (B). Confirm replica set. | **CLOSED v0.3 ([REV F-02]):** replica set confirmed (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`); Option A mandatory, B rejected | S4 FR-402 |
| **OQ-1 (S4 PRD)** | Deduct on delivery when balance is below estimate | reserve at approve; block if reserve fails | S4 FR-401 |
| **F-4** | APIBayar webhook signing scheme | **ASSUMED (PM 2026-11-09): current static-secret design accepted for now.** Residual R-6 (owner PM): no body signature; plain compare at `webhook-payment.guard.ts:28`. Not a closed security finding | S4 FR-403 |
| **F-3** | Broadcast reserve-then-deduct sizing | analyst to size | S4 FR-401 |
| **F-15** | Per-channel delivered status codes | not verified | S4 FR-404 |
| **OQ-19** | ~~Feature-claim staleness, accept ≤15 min with Redis enforcement (X-D2)~~ **CLOSED (human ruling 2026-11-09): accept ≤15 minutes; Redis gate (X-D2) enforces** | ≤15 min | S1 FR-120 |
| **OQ-A4 (S2 PRD A-4)** | ~~Migration policy: remap plus grandfather, plus over-quota reconcile (grace vs grandfather quota)~~ | **CLOSED (human ruling 2026-11-09).** Remap + grandfather stands (OQ-17). Over-quota: 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then `suspended`-equivalent block (D-P5-1, owner to `/settings/subscriptions/*` per OQ-6), excess charged manually as a normal hand-injected invoice, included on resubscribe, never reduced by a voucher (OQ-S6-5). Same ruling as OQ-S5-2; design in §4.5 | S5 FR-505 |
| **OQ-S2-1 (new)** | ~~Is a Sales role defined?~~ FR-207 and PRD S2 §6 say "Sales/SuperAdmin"; code only has SUPER_ADMIN. | **CLOSED (human ruling 2026-11-09): SUPER_ADMIN only. No Sales role.** PRD wording is the defect; flagged to PM (`CHANGELOG-v0.15.md`). | S2 RBAC |
| **OQ-S2-2 (new)** | Full list of Custom feature flags (PRD minimum: openApi, screenshotToInternal, waApi) | minimum three | S2 schema |
| **OQ-S2-3 (new)** | ~~Custom package base-tier snapshot: is "empty" allowed as base (PRD S2 §2)?~~ | **CLOSED (human ruling 2026-11-09): no. A Custom package always snapshots a real base tier.** No "no base" branch in provisioning. | S2 provisioning |
| **OQ-S4-1 (new)** | ~~Does `updateWalletCreditFromBilling` (§3.5) need an idempotency key?~~ | **CLOSED (human ruling 2026-11-09): yes.** Key `billing-credit:{billingCycleId}`, mirroring [REV F-07]; derivation, scope and tests in §3.5. | S4 |
| **OQ-S4-2 (new)** | Channel delivered table (FR-404) values per channel | open | S4 FR-404 |
| **OQ-S5-1 (new)** | Exact query for "subscribers on deprecated packages" (subscription to package reference) | open, not read | S5 AC-1 |
| **OQ-S5-2 (new)** | ~~Over-quota policy: grace duration vs grandfathered quota (PRD A-4)~~ | **CLOSED (human ruling 2026-11-09):** 14-day grace, then block identical to `suspended` (D-P5-1); excess charged manually outside the app and recorded as a normal invoice whose record is injected by hand; on resubscribe the unpaid invoice is included and the owner is notified; vouchers never reduce it (OQ-S6-5). Fresh start governs the subscription, not the debt. Cross-refs: OQ-17, OQ-S6-5, OQ-6, D-P5-1. **PM ruling 2026-11-09:** SUPER_ADMIN-only injection and an append-only audit row ([REV F-11] precedent). Design in §4.5 | S5 FR-505 |
| **OQ-S5-3 (new, v0.13)** | Debt vs abandoned-draft discriminator on `billing_cycles` for the resubscribe check (§4.5 f): which field marks a hand-injected or rendered-service cycle so `cancelPendingRecords` does not void it? | open (implementation detail; no product decision needed unless the PM wants abandoned drafts treated as debt) | S5 FR-505 |
| **OQ-S6-1 (new)** | FR-606: keep PRD (1st of month 00:00 WIB) or code (subscription anniversary)? | **CLOSED 2026-11-05 (D4, human): PRD wins.** Code anniversary anchor is a migration item (S5/S6), not kept as target. Source S6 FR-606 `S6-billing-contract.md:40` | S6 FR-606 and AC-6 |
| **OQ-S6-2 (new)** | FR-605 PPN and voucher discount ordering. Token top-up taxable (A-9) is ASSUMED | ASSUMED | S6 FR-605 |
| **OQ-S6-3 (new)** | FR-602 referral free month: is it applied only on base plan, add-ons still billed (AC-2)? | as written | S6 FR-602 |
| **OQ-S6-4 (new)** | FR-607 voucher × referral co-existence rule (A-11) | ASSUMED | S6 FR-607 |
| **OQ-S6-5 (new, v0.2; DECIDED v0.7; detail CLOSED v0.9)** | Invoice assembly order (§5.3): order DECIDED by PM 2026-11-06 (referral credit, carried arrears, voucher after arrears, PPN, grand-total guard; voucher caps base line at Rp 0). Open detail: does the voucher ever reduce the arrears (`muv_overage`) line? | **CLOSED (human ruling 2026-11-09): NO — a voucher never reduces the arrears line; arrears are always paid in full** | S6 FR-601 / FR-602 / FR-607 / FR-608 ordering |
| **OQ-S3-link** | S6 depends on S3 grace (FR-030). Grace policy DECIDED 2026-11-05 (D3): PRD dunning (S3 FR-302, A-8) governs, as updated 2026-11-06 (H-3/H-0, grace +14, suspend +14); `suspended` is final, `terminated` removed 2026-11-06; the +10d code grace is retired as target (migration item). | closed (D3, OQ-22a) | S6 FR-602 |

---

## 8. Handoff

Backend and frontend cards cannot see this document. Decisions below must be copied into the card bodies.

### 8.1 Backend (payment-service, api-gateway, wallet, broadcast, channel)

1. S4 FR-402 (P0, can start as bug fix): `wallet.service.ts:459` [UNVERIFIED (not re-checked)] `handleTopupWebhook` must become a conditional transition inside one Mongo transaction (mandatory, [REV F-02]; OQ-10 closed). Add a repository method in `wallet-transaction.repository` (no Mongoose in service). Add crash ACs. **[REV F-08]** In `webhook-payment.guard.ts:28`, replace `!==` with `crypto.timingSafeEqual` after a length check; replay cache on signature, TTL >= 600 s.
2. S4 FR-403 release gates (§3.3; PM answers 2026-11-10): G-1 `timingSafeEqual` (interim fix above) — confirmed release blocker, owner Backend; G-2 secret rotation per environment with a written ops procedure and a two-secret window in the guard — release gate, owner Shared (Ops + Backend), backend guard card after GOV-1; G-3 IP allowlist only if APIBayar publishes fixed source IPs — NOT APPLICABLE (conditional; re-verify), pending vendor reply, NOT a release blocker. F-4 is NOT closed. Do NOT implement HMAC until APIBayar publishes a signing scheme (F-4, ASSUMED per PM 2026-11-09; residual R-6).
3. S4 FR-401: do not implement until F-3 is sized. When built, follow the reserve-then-deduct contract in §3.2 ([REV F-16]): `wallet.reserved`, atomic reserve guard, per-recipient deduct, release on terminal, crash sweeper. S4 FR-404: do not implement until F-15 is sized. Broadcast hot path (NFR-001/002).
4. S1 schema (`package-pricing.schema.ts`, collection `package_pricing_rules`): add `ownerCompanyId` (ObjectId, index, default null) and `features` (typed). Any proto change for `GetSubscriptionPackage` (`proto/payment.proto:36` [UNVERIFIED (not re-checked)]) is proto-first, then `npm run generate-proto-types`.
5. S1 seed: data-only migration script. Values only after OQ-14.
6. S1 FR-120 resolver: pure function in `libs/common/src/lib/entitlement/resolve-entitlement.ts`. Add `addons?: AddonEntitlement[]` input ([REV F-10]). Counts: `effective = tierLimit + sum(paidAddons.quantity)`. Booleans: `tierAllows OR addonGrants`. Business channel-open stays disabled (AC-22). Unit-tested (four precedence cases). Consumed by payment, channel, and api-gateway.
7. S1 FR-103: channel-service validates Basic composition at connect via gRPC quota check. Do NOT query another service's DB.
8. S2 indexes and filters: partial unique index `{ ownerCompanyId: 1 }` where `isCustom: true`. Self-serve queries add the owner-scope `$or` clause (`package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)],53`).
9. S2 provisioning endpoint: `@RequireRoles(RoleTypeEnum.SUPER_ADMIN)`. Auth guard on every new endpoint. Write an append-only `subscription_addon_audit` row for every provisioning mutation ([REV F-11]).
10. S5 migration: versioned config for the mapping table (not code). Dry-run report, backup, idempotent apply keyed by `subscriptionId`, verify step, rollback path. Do not run in production before AC-5 and AC-6 are tested.
10a. S5 over-quota (§4.5, OQ-S5-2 CLOSED): grace from `payment.dunning.graceDays` (ConfigService, default 14, no new constant); H-3/H-0 via the existing reminder emission; expiry on the existing `PAYMENT_SUBSCRIPTION_EXPIRY` queue moves the record to `suspended` (no new status). The over-quota charge is a hand-injected `billing_cycles` row (no engine, no new collection). `createSubscription` reads unpaid debt rows BEFORE `cancelPendingRecords` and excludes them from the sweep, then carries them as an arrears line (§5.3). Proto-first flag on `CreateSubscriptionResponse`, then `npm run generate-proto-types`. Injection endpoint: SUPER_ADMIN + append-only audit row (PM ruling 2026-11-09).
11. S6: the BROADCAST quota-reset change (PRD 1st of month 00:00 WIB, D4 decided 2026-11-05) is a migration item. Change `quota-usage.service.ts:426 [UNVERIFIED (not re-checked)]–428` and `broadcast-reset.processor.ts:177` [UNVERIFIED (not re-checked)] under a separate S5/S6 card, not inside the contract card. **[REV F-19]** Grace migration is three sites, not two: add `payment.service.ts:1821-1825` (`calculateGracePeriodEndDate`) to the migration list.

Backend rules to read before coding: `.claude/rules/backend-architecture.md`, `backend-conventions.md`, `backend-coding-patterns.md`. Key checks: layering (no Mongoose outside repositories), `companyId` scope on all queries, typed `Grpc*Exception` with `internalCode`, `timestamps: true, versionKey: false`, explicit `type` on every `@Prop`.

### 8.2 Frontend (apps/omnichannel)

1. S1 pricing cards: read catalog through React Query (`useQueryWithSession`). No `useEffect` data fetch (`frontend-architecture.md`, `frontend-conventions.md`).
2. Subscription pages: route is **`/settings/subscriptions/*`** (OQ-6 CLOSED 2026-11-09: code wins; the PRD `/subscription` is a PRD defect, flagged for PM). Do not hardcode; use the shared route constant.
3. Feature gating UI: hiding a feature is not enforcement. Server returns `403 FEATURE_NOT_ENABLED` (EH-003). Show an i18n message.
4. Custom package UI: none for customers (SuperAdmin-provisioned). Do not expose the Custom tier in self-serve listings (FR-205).
5. All user-facing text through next-intl (`en` and `id`). ESLint fails on hardcoded strings.
6. Pricing values come from the API. Do not hardcode prices (OQ-14).
7. S5 over-quota notice (§4.5 f): when `CreateSubscriptionResponse` flags included unpaid invoices, show the notice from the `billing` i18n namespace (`en` + `id`), with the carried line visible in the invoice breakdown. Blocked owner lands on `/settings/subscriptions/*` (OQ-6), same as `suspended`.

### 8.3 Shared decisions to copy into both card bodies

- Package names are locked: `Basic`, `Pro`, `Business`, `Custom` (PM 2026-11-04; P4 v0.2 P4-N9).
- Custom is a per-company `PackagePricing` record with `isCustom:true` and `ownerCompanyId`. It is not a catalog tier.
- Feature-gate entitlement: `plan.features ∩ ownerCeiling ∩ role` widened by paid add-ons ([REV F-10]); `effectiveLimits = tierLimit + sum(paidAddons.quantity)`; `tierAllows OR addonGrants` for booleans. Business channel-open stays disabled (AC-22). Error code `FEATURE_NOT_ENABLED` (403).
- Topup idempotency key is `referenceId` (unique, existing).
- Billing-credit idempotency key is `billing-credit:{billingCycleId}` in `wallet_transactions.referenceId` (unique, existing), written in the same transaction as the credit (OQ-S4-1 CLOSED 2026-11-09, §3.5).
- S5 over-quota (OQ-S5-2 / OQ-A4 CLOSED 2026-11-09, §4.5): one grace number, `payment.dunning.graceDays` = 14; block = existing `suspended` (no new status); the charge is a hand-injected normal `billing_cycles` row; on resubscribe unpaid rows are included as carried arrears and the owner sees the `billing`-namespace notice; voucher never reduces it. Fresh start = new subscription record, no carry-over of time or benefits; it does NOT clear unpaid invoices.
- Prices are locked (OQ-14 closed v0.2). Still do not hardcode; read from `PackagePricing` / `PackageRulePrice` config.
- MUV counter and arrears (FR-111/112/405/608): A-13 is RESOLVED (Rule A) and the channel-granularity follow-up is CLOSED (per PLATFORM, `platformId`). The counter engine may be built against the per-platform key (§3.6, §7).
- Span-time mid-term transitions (FR-115 × A-14): rules locked (A-14 CLOSED v0.5, consolidated §6.7.1c). The residual 'current period' detail is CLOSED (`totalDays` = full paid span); `calculateProrata` must be refactored to take the span as input (GAP) before the upgrade is built. Prepay at subscribe and renewal may proceed.
- BROADCAST reset rule is decided (OQ-S6-1 closed, D4, 2026-11-05): 00:00 WIB on the 1st, per S6 FR-606. The code change (`quota-usage.service.ts`, `broadcast-reset.processor.ts`) is a migration item under S5/S6 and must not be done without a separate card. MUV reset (FR-606 ext) follows the same 00:00 WIB day-1 rule.

---

## Appendix — Evidence (this slice)

| Claim | Citation | Verified |
|---|---|---|
| `isCustom` field exists on `PackagePricing` | `backend/apps/payment-service/src/app/schemas/package-pricing.schema.ts:73` [UNVERIFIED (not re-checked)] | ✔ |
| Collection name `package_pricing_rules` | `package-pricing.schema.ts:52` [UNVERIFIED (not re-checked)] | ✔ |
| Catalog filter `isCustom:false` (find) | `backend/apps/payment-service/src/app/repositories/package-pricing.repository.ts:40` [UNVERIFIED (not re-checked)] | ✔ |
| Catalog filter `isCustom:false` (aggregate) | same file, `:53` | ✔ |
| Tier downgrade error constant | `backend/apps/payment-service/src/app/constants/subscription.constant.ts:147` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription status enum | `subscription.constant.ts:14 [UNVERIFIED (not re-checked)]–21` | ✔ |
| Topup webhook (read, write, credit) | `backend/apps/payment-service/src/app/services/wallet.service.ts:459 [UNVERIFIED (not re-checked)]–498` | ✔ |
| Billing credit path (no idempotency) | `wallet.service.ts:515 [UNVERIFIED (not re-checked)]–528` | ✔ |
| `updateToken` with optional session | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:81 [UNVERIFIED (not re-checked)]–88` | ✔ |
| `deductToken` atomic guard | `wallet.repository.ts:106 [UNVERIFIED (not re-checked)]–120` | ✔ |
| `referenceId` unique | `backend/apps/payment-service/src/app/schemas/wallet-transaction.schema.ts:11 [UNVERIFIED (not re-checked)]–12` | ✔ |
| Static webhook secret guard | `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:17 [UNVERIFIED (not re-checked)]–32` | ✔ |
| Super-admin-only endpoint pattern | `backend/apps/api-gateway/src/app/payment/payment.controller.ts` (`@RequireRoles(RoleTypeEnum.SUPER_ADMIN)`) | ✔ |
| Carry-over excludes BROADCAST | `backend/apps/payment-service/src/app/services/quota-usage.service.ts:283 [UNVERIFIED (not re-checked)]–296` | ✔ |
| BROADCAST reset anchor to subscription start | `quota-usage.service.ts:426 [UNVERIFIED (not re-checked)]–428` | ✔ |
| Broadcast next reset +1 month | `backend/apps/payment-service/src/app/processors/broadcast-reset.processor.ts:177` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription end-date helper | `subscription.constant.ts:53` [UNVERIFIED (not re-checked)] (`calculateSubscriptionEndDate`) | ✔ |
| No `@Cron` in payment-service | grep returned 0 | ✔ (P4-N3 missing) |
| No WIB reference in payment-service quota path | grep returned 0 | ✔ |
| `GetSubscriptionPackage` RPC | `backend/proto/payment.proto:36` [UNVERIFIED (not re-checked)] | ✔ |
| Proration messages | `backend/proto/payment.proto:258 [UNVERIFIED (not re-checked)]–276` | ✔ |
| Frontend rules | `.claude/rules/frontend-architecture.md` (no `useEffect` fetch), `frontend-conventions.md` (no hardcoded strings) | ✔ |

Line numbers may drift on `prod-2.8.1`. Re-verify before implementation cards.
