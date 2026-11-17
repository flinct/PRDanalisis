# CHANGELOG — new-auth-flow TRD set v0.15

- Date (Asia/Jakarta): 2026-11-09
- Task: t_6b9bd160 (close four human rulings: OQ-S4-1, OQ-S2-1, OQ-S2-3, OQ-P1-9; docs only)
- Basis: four human rulings dated 2026-11-09. Each ruling is recorded as given. Where a ruling required a derivation, the derivation is stated in the TRD and flagged for confirmation (see 1.1).
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.
- Not touched (per card section 6): OQ-S5-2 and OQ-A4 (over-quota reconcile), OQ-R2/R3/R4, OQ-S4-2, OQ-S5-1, OQ-17 S5 residual, OQ-S2-2 feature-flag list, security findings F-01..F-20 (status unchanged), `[UNVERIFIED (not re-checked)]` markers (R-1), vendor blockers F-1, F-2, F-4 (still BLOCKED).

## 1. Rulings and changes

### 1.1 OQ-S4-1: `updateWalletCreditFromBilling` needs an idempotency key (CLOSED)

Ruling: **yes, add an idempotency key, following [REV F-07].**

- Key: `billing-credit:{billingCycleId}`, where `billingCycleId` is `billingCycle._id`.
- Scope: global over `wallet_transactions`, enforced by the existing unique index on `referenceId` (`wallet-transaction.schema.ts:11`).
- Same attempt means same `billing_cycles._id`. Retries and redeliveries collide. A different billing cycle always gets its own key.
- Atomicity: key insert and `$inc` in one Mongo transaction (F-02 pattern, OQ-10 Option A). A duplicate key aborts with no `$inc`.
- Files changed: `phases/trd-S-subscription-catalog-billing-migration.md` §3.5 (rewritten), §6 OBS-S4, §7 OQ-S4-1 row, §8.3 shared decisions (`referenceId` line); `trd-new-auth-flow-subscription-registration.md` §6.9 F-18 bullet, §7.1 `wallet_transactions` row; `phases/trd-00-foundation.md` §7.1 `wallet_transactions` row.

**Deviation from F-07, flagged for confirmation.** F-07 keys per-period lines as `{kind}:{subscriptionId}:{periodKey}`. I used the billing cycle id instead, because the `periodKey` form is unsafe here. `createSubscriptionBillingCycle` (`subscription.service.ts:1321-1340`) has no existence check, `billing_cycles` has no unique index on `(subscriptionId, cycleMonth)`, and auto-renewal dedups on `periodStart` (`auto-renewal.processor.ts:123`). Two legitimate cycles for one subscription in one month would collide and silently drop the second credit. The mechanism and the `{kind}:` prefix match F-07. If the human prefers the F-07 form, the cycle uniqueness must be verified first, and the ruling should be recorded in §3.5.

**Tests required** (S §3.5): double credit for one cycle (one row, one credit); two cycles in one month (two credits); kill between key insert and `$inc` (no row, no credit).

### 1.2 OQ-S2-1: SUPER_ADMIN only; no Sales role (CLOSED)

Ruling: **SUPER_ADMIN only. Drop "Sales" from the TRD. The PRD wording is the defect.**

- Consolidated: §3.2 use-case diagram (`Sales` actor renamed `SA`, SuperAdmin), §6.7.4 retitled and states no Sales role, §8.2 RBAC column `Sales / SuperAdmin` → `SuperAdmin`, §7.1 `wallet_transactions` row (billing-credit key, see 1.1).
- S slice: §2.2.1 Provisioning row, §2.2.4 RBAC text and table column, §7 OQ-S2-1 row, §8.3 item 4 ("sales-provisioned" → "SuperAdmin-provisioned"), revision row.
- Foundation: §3.2 diagram, §8.2 RBAC column.
- P3 §6 RBAC column and note; P6 §3.4 RBAC note. Both had Sales wording.
- No RBAC role is added or changed in code.

### 1.3 OQ-S2-3: Custom package must snapshot a real base tier (CLOSED)

Ruling: **no, "empty" is not allowed as a base. A Custom package always inherits from a real base package.**

- S slice §2.2.1 "Shape" row: "any tier, or empty" replaced by "a real base tier (`Basic`, `Pro` or `Business`). Never empty."
- S slice §2.2.2: new **Base tier is mandatory** paragraph. The snapshot always has a concrete tier to read quota and feature defaults from, so there is no "no base" branch. The provisioning request names the base tier as a required, catalog-validated field.
- Consolidated §6.7.2 "Snapshot model" sentence: same rule.
- No "if base is empty" text existed in the TRD set. The only "empty" wording was the Shape row and the OQ-S2-3 question itself.

### 1.4 OQ-P1-9: P1-N3 is P0, ahead of the PRD's P2 (CLOSED)

Ruling: **P0 bug fix. The TRD's "bug fix P0" framing wins over PRD §9's P2.**

Recorded reason: the `expiresAt` unit bug is severe in production today. Login sets `expiresAt` to about now + 10 min (604 800 read as ms), and refresh to about now + 86 s (86 400 read as ms), instead of 7d and 1d. Sessions are effectively broken.

- P1 phase (`trd-P1-login-session-lifecycle.md`): §1 P1-N3 row (P2 → **P0**), §4.1 heading and a new Priority bullet (the earlier "quick win" wording is removed from the heading), §4.1 Severity bullet, §7 new **OQ-P1-9 CLOSED** row, §10 item 5 (the proposal is now the ruling). Version v0.5 → v0.6. Note: this file is LF-only in the source; the edits preserve that and do not change line endings.
- Consolidated §11.1: **OQ-P1-9 CLOSED** row added, as P1 note 5 asked. §10 P1-N3 row: "Designed (bug fix P0)" → "Designed (bug fix **P0**, OQ-P1-9 CLOSED; GOV-1 still applies)". §4 phasing row 0c: "Bug-fix P1" → "Bug-fix P0 (P1-N3...)". §10 heading area unchanged.
- Foundation §4 row 0c and README migration list item 3: same P0 wording.

**GOV-1 is not waived.** P0 sets order only. The PRD suite is still PRE-BRIEF, and no implementation card may be cut from this TRD before Brief → Gate A → Freeze. The earlier P0 framing for P4-N1 is the only pre-approved money fix. P1-N3 being P0 means it is first in line when the gate opens. It is not authorisation to start coding. This is stated in each file that uses "P0" for P1-N3 (consolidated §4, §10, §11.1; foundation §4; P1 §4.1, §7, §10; README).

### 1.5 Version bumps

| File | From | To | Why |
|---|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` (consolidated) | v0.14 | v0.15 | set version (card) |
| `phases/trd-00-foundation.md` | v0.14 | v0.15 | rulings touch index, RBAC, §4 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.11 | v0.12 | rulings touch §2.2, §3.5, §7, §8.3 |
| `phases/trd-P1-login-session-lifecycle.md` | v0.5 | v0.6 | OQ-P1-9 |
| `phases/trd-P3-register-member-owner-ceiling.md` | v0.4 | v0.5 | Sales column removed |
| `phases/trd-P6-custom-mode-kyb.md` | v0.3 | v0.4 | Sales wording removed |
| `phases/README.md` | index | index | version counters, migration list item 3, change log v0.15 |

Phase files carry their own counters (see `phases/README.md`). Each one moved once for the rulings that touch it. Files with no ruling text (P2, P4, P5, P7, P8) were not bumped.

## 2. PRD follow-ups (for the PM; NOT actioned here, `prd/` is out of scope)

One running list. Earlier per-version notes are kept as they are, and the items below consolidate them.

- **OQ-S2-1 (Sales role):** the PRD still says "Sales/SuperAdmin". Affected PRD locations (grep `Sales/SuperAdmin` or `Sales / SuperAdmin` under `prd/`):
  - `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md`
  - `prd/new-auth-flow/subscribtion-new/S2-custom-package.md` (line 35 Shape, line 39 Provisioning, line 54 FR-207, line 64 AC-5, line 77 RBAC table)
  - `prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md`
  - Ask: amend to "SuperAdmin" and drop "Sales". The TRD now states SUPER_ADMIN only.
- **OQ-6 (subscription route), from CHANGELOG-v0.13 §3:** the PRD still says `/subscription`. Amend to `/settings/subscriptions/*` (human ruling 2026-11-09). Carried forward here so there is one list.
- **OQ-S2-3 (base tier):** the PRD S2 §2 "Bentuk" row says "tier mana pun / kosong" (any tier, or empty). Amend to "real tier only". Line 35 of `S2-custom-package.md`.
- **OQ-P1-9 (P1-N3 priority):** PRD §9 places P1-N3 at P2. Amend to P0 bug fix, per the ruling. Locate with grep `P1-N3` under `prd/new-auth-flow/`.
- **OQ-S4-1 (billing-credit key):** no PRD change requested. The PRD S4 FR-402 and FR-405 wording does not state the billing credit path. If the PM wants it in the PRD, that is a PM decision.

## 3. Verification

Commands run over `trd/new-auth-flow/` (excluding `CHANGELOG-*`, `review-*`, `audit-*`):

- **`Sales`**: no TRD text still implies a Sales role. Remaining hits are:
  - Revision and change-log text that describes the removal (consolidated v0.15 row, foundation revision line, S v0.12 row, P3 v0.5 row, P6 v0.4 row, README v0.15 entry, S §2.2.4 "no Sales role" sentence).
  - `phases/trd-P5-subscription-gating.md:90`: the frontend route name `sales` in the `proxy.ts` redirect chain. This is an app route, not a role.
- **`OQ-S4-1`, `OQ-S2-1`, `OQ-S2-3`, `OQ-P1-9`**: no open or bare-proposal row remains. Each appears in its own file as CLOSED (32 CLOSED matches). The S slice §6 OBS-S4 row, consolidated §7.1, §11.1 and the P1 §7 row all carry the closed status.
- **§11.1 vs phase files**: the consolidated §11.1 OQ-P1-9 row and the P1 §7 OQ-P1-9 row carry the same ruling. The consolidated §10 P1-N3 row and P1 §10 item 5 agree (P0). The foundation §4 row 0c and README migration item 3 agree (P0).
- **Line endings**: all touched files are CRLF, matching their originals. An earlier pass left several files LF-only; these were normalised back to CRLF and re-counted. `phases/trd-P1-login-session-lifecycle.md` was LF-only in the source and is kept LF.

## 4. Known gaps

- The consolidated §6.9 F-18 bullet and the foundation §7.1 row now name the billing-credit key, but the foundation §7.1 index is still missing the `billing_arrears_line` add-on and span-prepay keys and the `payment_logs` / `subscriptions` (`durationMonths`) rows (CHANGELOG-v0.14 §3.2, escalated there). This card does not fix that; it is a new index registration.
- The F-07 vs `billing-credit:{billingCycleId}` deviation (1.1) is a derivation choice, flagged for the human to confirm. It is not yet a ruling.
- `billing_cycles` uniqueness is unverified. The `billing-credit` key sidesteps it, but the add-on and span keys in F-07 depend on the same unverified assumption. Not changed here.

## 5. Files changed in this card

- `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.14 to v0.15)
- `trd/new-auth-flow/phases/trd-00-foundation.md` (v0.14 to v0.15)
- `trd/new-auth-flow/phases/trd-S-subscription-catalog-billing-migration.md` (v0.11 to v0.12)
- `trd/new-auth-flow/phases/trd-P1-login-session-lifecycle.md` (v0.5 to v0.6)
- `trd/new-auth-flow/phases/trd-P3-register-member-owner-ceiling.md` (v0.4 to v0.5)
- `trd/new-auth-flow/phases/trd-P6-custom-mode-kyb.md` (v0.3 to v0.4)
- `trd/new-auth-flow/phases/README.md` (index versions, migration item 3, change log v0.15)
- `trd/new-auth-flow/CHANGELOG-v0.15.md` (new)

No file outside `trd/new-auth-flow/` was changed. `prd/`, `backend/`, `frontend/`, `review-*.md`, `audit-prd-vs-trd-delta.md` and earlier `CHANGELOG-v0.*.md` files were not touched.
