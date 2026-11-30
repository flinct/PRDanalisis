# CHANGELOG — new-auth-flow TRD set v0.10

- Date (Asia/Jakarta): 2026-11-09
- Task: t_b1f1207e (TRD new-auth-flow v0.10: close OQ-R1, RI-4 governs; docs only)
- Basis: human ruling 2026-11-09 (OQ-R1 CLOSED). PRD suite unchanged (v0.10, 2026-11-06). No PRD file edited.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

## 1. Ruling recorded

**RI-4 governs.** There is no forced logout at rollout. Existing sessions continue. The owner-only rule for `suspended` takes effect at the next status change, not at rollout.

**Overridden clause (named explicitly):** RI-1's sentence "Members of an existing `suspended` tenant are blocked from login NOW at rollout" is overridden by RI-4.

**Still in force from RI-1:** the owner-only rule for `suspended` (applied at the next status change), and the fresh-start rule (the owner picks a package again; a NEW subscription record is created; no proration or carry-over).

**Unchanged:** RI-2, RI-3, RI-5, OQ-R2, OQ-R3, OQ-R4 (all still OPEN). RI-3 still says "owner-only, fresh start" for `terminated` records. Only the RI-1 member clause is overridden.

## 2. Files changed

| File | Version | Change |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.9 → v0.10 | Header version and date; revision row v0.10; §11.3 heading; §11.3 default bullet on login/session behaviour; §11.3 RI-1 (member clause overridden, named); §11.3 RI-4 (governs); §11.3 OQ-R1 (CLOSED, owner PM); §11.3 open-items lead-in; §6.5.4 scope note (member block at next status change) |
| `phases/trd-P5-subscription-gating.md` | v0.7 → v0.8 | Header version and date; revision row v0.8; §2.5 `suspended` bullet (member block at next status change); §2.5.1 new rollout note (RI-4) |
| `phases/README.md` | index | Change log row v0.10 |
| `CHANGELOG-v0.10.md` | new | This file |

## 3. Files checked, not changed

| File | Reason |
|---|---|
| `phases/trd-00-foundation.md` | Carries no OQ-R or RI row. Its "Force-logout, login blocked until reactivated" (§5 flowchart) describes the general expiry flow, not the rollout, so it is not changed. |
| `phases/trd-P4-subscribe-payment-pending.md` | No mention of the RI-1/RI-4 conflict. Its suspended-reactivation text (fresh start) is unaffected. |
| `phases/trd-S-subscription-catalog-billing-migration.md` | No mention of the RI-1/RI-4 conflict. |
| `phases/trd-P1-login-session-lifecycle.md` | Its "force-logout at release" is about refresh-token hashing (P1-N4 / OQ-16), not the suspended rule. Unaffected. |

## 4. Grep check (whole `trd/new-auth-flow/` tree)

- `OQ-R1`: the only live status is CLOSED (consolidated §11.3). The remaining "OPEN" text is in the historical v0.9 changelog (`CHANGELOG-v0.9.md` lines 20 and 25), which is kept as the record of the v0.9 state.
- `RI-1`, `RI-4`: no file describes the conflict as unresolved. The remaining mentions are the RI-1 row (member clause marked overridden) and the RI-4 row (GOVERNS).

## 5. Security and gating

- No security finding (F-01..F-20) is closed by this revision.
- Gate behaviour (fail-closed, 60 s cache, `SUBSCRIPTION_REQUIRED`), route lock, and D-P5-1 mechanics are unchanged. Only the timing of the member block for existing `suspended` tenants changes (next status change, not rollout).
- OQ-R2, OQ-R3, OQ-R4, and the OQ-16 / OQ-P1-5 items are not changed.

## 6. Open items after this revision

- OQ-R2 (expired beyond D-P5-1), OQ-R3 (release comms date and copy), OQ-R4 (sizing) — PM / Eng, OPEN.
- Migration design for RI-1 to RI-3 is still not defined (OQ-R4 blocks it).
- Behaviour at the next status change for an existing `suspended` tenant is implied by RI-4. Engineering must implement it as "block members on the next status change", and this should be confirmed in the P5 test matrix before any implementation card starts.
