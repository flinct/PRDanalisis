# CHANGELOG — new-auth-flow TRD set v0.17

- Date (Asia/Jakarta): 2026-11-09
- Task: t_04bcbe76 (flip two DERIVED markers to PM rulings; docs only)
- Basis: PM confirmation dated 2026-11-09 of the two points that `CHANGELOG-v0.16.md` section 1.2/2 had recorded as DERIVED (orchestrator, awaiting PM confirmation).
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). The PRD suite is PRE-BRIEF. No implementation card may be cut from this TRD. Docs only. No change to `backend/`, `frontend/` or `prd/`.

## 1. PM rulings (DERIVED → PM ruling 2026-11-09)

| # | Point | Ruling | Precedent | Where it now reads "PM ruling 2026-11-09" |
|---|---|---|---|---|
| 1 | Manual over-quota invoice injection (hand-injected `billing_cycles` row) | **Restricted to `SUPER_ADMIN`** | OQ-S2-1 CLOSED v0.15 (SUPER_ADMIN only, no Sales role) | Consolidated: §7.4, §8.2 RBAC row, §11.1 OQ-S5-2 row, Appendix B item 14, §7.1-related text. Foundation: §8.2 RBAC row, §11.1 OQ-S5-2 row. S slice: §4.5 block, §7 OQ-S5-2 row, §8.1 item 10a, §8.2 item 7 (via 9), §8.3 revision row. P4/P5: no injection rule stated, unchanged. |
| 2 | Injection writes an audit record | **Append-only audit row** (who injected, when, amount, tenant, period) | `subscription_addon_audit` precedent, [REV F-11] | Consolidated: §7.1 manual-invoice audit row (`{ companyId, billingCycleId, actorUserId, actorRole, amount, periodKey, reason, requestId, createdAt }`), §11.1 OQ-S5-2 row, §7.4. S slice §4.5 block and §7 OQ-S5-2 row. Foundation §11.1 OQ-S5-2 row. |

Build gate: the v0.16 instruction "do not build the injection endpoint until the PM confirms" is discharged by this ruling. The endpoint is still not built here (docs only). Implementation still waits on GOV-1 Brief → Gate A → Freeze.

## 2. Files and versions

| File | From | To |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` (consolidated) | v0.16 | v0.17 |
| `phases/trd-00-foundation.md` | v0.16 | v0.17 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.13 | v0.14 |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.13 | unchanged (no injection rule; no marker) |
| `phases/trd-P5-subscription-gating.md` | v0.10 | unchanged (no injection rule; no marker) |
| `phases/README.md` | v0.16 index | v0.17 index (foundation and S rows bumped, v0.17 entry added) |
| `CHANGELOG-v0.16.md` | — | marker flip only (see section 3) |
| `CHANGELOG-v0.17.md` | — | new (this file) |

## 3. Edit to `CHANGELOG-v0.16.md` (permitted exception)

Only the DERIVED/PM-confirm state was changed, so v0.16 does not misreport the decision state:
- Basis line: "DERIVED … listed under PM confirm" → "recorded as DERIVED at v0.16; confirmed 2026-11-09".
- §1.2 manual-invoice audit index row: DERIVED → PM ruling 2026-11-09.
- The "PM confirm" section (old §2) is removed as empty. Its content is now the rulings in section 1 above. The remaining sections keep their v0.16 numbers (§1, then §3 to §6; §2 is left as a gap so v0.16 cross-references do not move).
- §6 "PM confirm" open item struck through and marked resolved.
- Nothing else in v0.16 history was rewritten.

## 4. Verification

Grep over `trd/` for `DERIVED`, `awaiting PM`, `pending PM`, `await PM`, `PM confirm`:
- Injection / audit DERIVED markers in the new-auth-flow TRD tree: **0 remaining** as live status. The only hits left are historical text describing v0.16 state (`CHANGELOG-v0.16.md` basis line, §1.2 row, the v0.16 verification bullet) and the v0.17 entries that say the marker was flipped.
- Unrelated hits, not DERIVED markers of this kind, left as-is: `CHANGELOG-v0.7.md:26` (v0.7 history, grace +7 ASSUMED); `trd-P6-custom-mode-kyb.md:198` ("unless PM confirms", OQ-P6-4); `trd-superadmin-phase-1-company-list-approval.md:70` ("Onboarding status is DERIVED, not an enum", a code-derivation note, outside this set).

Cross-file agreement on the two rules (both must match):
- Consolidated §11.1 OQ-S5-2 row, foundation §11.1 OQ-S5-2 row, S §7 OQ-S5-2 row: all say SUPER_ADMIN-only, append-only audit row, PM ruling 2026-11-09. Agree.
- Consolidated §8.2 and foundation §8.2 RBAC rows: "Inject a manual invoice record" = SUPER_ADMIN only (✅ on SUPER_ADMIN column, ❌ elsewhere). Agree.
- S §4.5 and S §8.1 item 10a: SUPER_ADMIN + append-only audit row. Agree.
- Audit field list: consolidated §7.1 and S §4.5 use the same fields (`companyId, billingCycleId, actorUserId, actorRole, amount, periodKey, reason, requestId, createdAt`). Agree.
- P4 §3 and P5 §2.5.1 do not state the injection actor or audit rule; no conflict. P5 §2.5.1 covers the fresh-start/debt split, which is unchanged.

Not touched: `prd/`, `review-*.md`, `audit-prd-vs-trd-delta.md`, `CHANGELOG-v0.2`..`v0.15`, `[UNVERIFIED (not re-checked)]` markers (R-1), security findings F-01..F-20 (status unchanged), vendor blockers F-1/F-2/F-4 (still BLOCKED).

## 5. Still OPEN after v0.17 (not changed here)

- OQ-S5-3: debt-vs-abandoned-draft discriminator on `billing_cycles` (S slice §7; implementation detail).
- OQ-S5-1: exact query for subscribers on deprecated packages.
- OQ-S2-2.
- OQ-S4-2: channel delivered table values (FR-404).
- OQ-R2, OQ-R3, OQ-R4.
- Vendor blockers: F-1 (Lincah OAuth), F-2 and F-4 (APIBayar).
- ASSUMED items (not DERIVED, not in scope): A-4 mapping table contents, A-8, A-9, A-11, OQ-14 prices, and the other ASSUMED tags already in the set.

No DERIVED marker belonging to another, still-unconfirmed item was found in the TRD tree, so none needed to be raised.

## 6. PRD follow-ups for the PM (`prd/` out of scope)

- The S5 PRD A-4 / FR-505 wording should record the two rulings: SUPER_ADMIN-only injection, and an append-only audit row ([REV F-11] precedent).
- The carried items from `CHANGELOG-v0.16.md` section 5 stay open: S3/FR-303 fresh-start debt wording; OQ-6 route `/subscription` → `/settings/subscriptions/*` on the PRD side.

## 7. Open after v0.17

- Nothing new opened. OQ-S5-2 and OQ-A4 stay CLOSED. The two injection points are now PM rulings.
