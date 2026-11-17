# CHANGELOG — new-auth-flow TRD set v0.20

- Date (Asia/Jakarta): 2026-11-09
- Task: t_6b2ed90e (PRD A-3 status fix; F-4 release gates G-1..G-3 into TRD phase docs; docs only)
- Basis: PM ruling 2026-11-09, option 2 for F-4 (webhook authentication, R-6). The static-secret check is accepted as interim. G-1..G-3 are release gates for the subscription release.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). The PRD suite is PRE-BRIEF. No implementation card may be cut from this set until GOV-1 opens. Docs only. No change to `backend/` or `frontend/`.
- F-4 is NOT closed. Nothing is implemented. The interim IP allowlist does NOT exist in code.

## 1. Files changed

| File | From | To | Change |
|---|---|---|---|
| `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` | v0.19 | v0.20 | Revision row; G-1..G-3 table added to §11.3 (before §12) |
| `trd/new-auth-flow/phases/trd-S-subscription-catalog-billing-migration.md` | v0.15 | v0.16 | Revision row; "Release gates (F-4)" block added to §3.3 after the F-4 interim paragraph; §8.1 item 2 rewritten to point to G-1..G-3 |
| `trd/new-auth-flow/phases/trd-P4-subscribe-payment-pending.md` | v0.14 | v0.15 | Revision row; §5 webhook-signing row and §7 forgery bullet updated; "Release gates (F-4)" block added to §7 |
| `trd/new-auth-flow/phases/README.md` | index | index | Version column bumped (S v0.16, P4 v0.15); v0.20 changelog line |
| `trd/new-auth-flow/CHANGELOG-v0.20.md` | — | new | this file |
| `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md` | — | status only | Appendix A row A-3: ASSUMED → RESOLVED, cites PM ruling 2026-11-09 (OQ-15). Value unchanged |
| `prd/new-auth-flow/subscribtion-new/00-index-subscription.md` | — | status only | §5 row A-3: same change |
| `prd/new-auth-flow/CHANGELOG-sync-2026-11-09.md` | — | one line | E-1 row: "closed by t_6b2ed90e" |

## 2. Release gates (F-4). As-built and target stated separately

| Gate | As-built (verified 2026-11-09) | Target | Status |
|---|---|---|---|
| G-1 timingSafeEqual | Plain `!==` at `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:28`, no length check | `crypto.timingSafeEqual` over equal-length Buffers, length checked first (unequal length gives 401, not 500). Do not reuse `libs/common/src/lib/utils/webhook.utils.ts:30` as is | OPEN, release gate. Owner: backend |
| G-2 secret rotation | No rotation procedure recorded. The guard holds one `payment.apiBayar.webhookSecret` (`:22`), with no two-secret support | Rotate once per environment (dev, staging, prod) before release, per a written ops procedure | OPEN, release gate. Owner: ops (procedure); backend if a two-secret window is needed |
| G-3 IP restriction | No application-level IP allowlist. The guard checks only the header | Applies ONLY if APIBayar publishes fixed source IPs | NOT APPLICABLE as of 2026-11-09. No published APIBayar source-IP list found in repo docs or public web search. Re-verify with APIBayar. Owner: PM |

## 3. Decisions and notes

- G-3 is recorded as NOT APPLICABLE with the reason above. This is conditional, not a closure. If APIBayar publishes fixed IPs, G-3 becomes an implementation card.
- The S-slice §8.1 item 2 "add IP allowlist" wording was changed to conditional G-3. The S-slice §3.3 interim paragraph changed the same way. Neither now implies an allowlist exists.
- The PRD A-3 change is status only. The value already matched the PM ruling.
- Nothing here marks F-4 closed. R-6 remains an open residual, owner PM.

## 4. Not touched

- No code under `backend/` or `frontend/`.
- No ruling from v0.10–v0.19 was reopened.
- No other PRD status changed.
- Implementation cards for G-1..G-2 (and G-3 if it becomes applicable) are NOT created. They wait for GOV-1.
