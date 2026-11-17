# CHANGELOG — new-auth-flow TRD set v0.9

- Date (Asia/Jakarta): 2026-11-06
- Task: t_57c569da (TRD new-auth-flow: suspended final, remove terminated, fresh start; docs only)
- Basis: LOCKED human/PM decisions 2026-11-06, plus release-impact decisions (task comments). PRD suite read after the parent PRD card (t_5ef3c7ac) completed: `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md` v0.10 (§21 Release impact), `S3-lifecycle.md` v0.6.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

## 1. Decisions recorded

| Decision | Where updated |
|---|---|
| `terminated` removed from status enum, state machine, dunning schedule | consolidated §5 flowchart, §6.5.3 diagram and mapping table, §6.5.4, §6.5.5 sequence (`SUSPENDED` final), §8.2 RBAC, §10 FR-302, §11.1 OQ-8/OQ-22/OQ-22a, §12.1 CF-3/CF-4; P5 §2.5 diagram/table/route-lock, §2.5.4, §4 OQ-8/OQ-22, §5.4 items 1/3, §5 item 9; foundation §5 flowchart, §11.1 OQ-8/OQ-22/OQ-22a, §12.1 CF-3/CF-4; P2 OQ-22a row; S slice header, §6 D3 stamp, OQ-S3-link |
| `suspended` is the final state (no +30 step) | as above |
| Grace +14 (not +7); suspend at +14 from due date (grace ends = suspend starts) | as above; dunning text in §6.5.4 and P5 §2.5.4 |
| Suspended: owner-only login, members force-logged-out and blocked (D-P5-1; FR-303 route-lock) | consolidated §5 flowchart, §6.5.4, §8.2 (unchanged gate behaviour); P5 §5.4 item 3 |
| Reactivation from suspended = NEW subscription (owner picks package, fresh start, no proration or carry-over) | consolidated §6.5.4, §8.2 RBAC row (owner self-serve, SuperAdmin no longer the reactivation actor), §6.5.5 flow; P4 (sub-section "Suspended reactivation" after the activation sequence) and revision row; P5 §2.5 diagram; README |
| `past_due` → `active` on payment unchanged | §6.5.3 diagram (unchanged) |
| Retention or cleanup rule depending on `terminated` | none found (FR-305 retention is for manual expire only, unchanged); nothing invented |
| Gate behaviour (fail-closed, 60 s cache, SUBSCRIPTION_REQUIRED) | unchanged |
| Release impact / rollout (RI-1..RI-5, OQ-R1..R4, RC-1) | consolidated §11.3 (new section); version row v0.9 |

## 2. Release impact (recorded as written; not resolved)

- RI-1 to RI-5 are recorded in consolidated §11.3 as written by the human, with the customer impact flagged, not assumed.
- **OQ-R1 is OPEN, owner PM:** RI-1 (existing suspended tenant members owner-only now) conflicts with RI-4 (no forced logout at rollout; rule applies at next status change). Both are recorded. The TRD does not resolve it.
- OQ-R2 (expired), OQ-R3 (release comms date and copy), OQ-R4 (sizing; includes whether any `terminated` records exist in runtime data) are OPEN.
- No migration is defined. No re-login, re-subscribe or re-pay is assumed beyond the flagged customer actions in RI-1.
- Existing records: no change except the points in §11.3. The OQ-17 remap and grandfather policy remains the only other path.

## 3. Remaining "terminated" mentions (kept on purpose)

- Revision history rows in every file (v0.2 to v0.8 and CHANGELOG-v0.2..v0.8): historical record, kept.
- `session.terminated` event, `TerminateSession`, "all sessions terminated" (P1, X-D3, X-D4, X-D6, socket consumer, FE-4): this is session termination, not subscription status. Unrelated, kept.
- §11.3 RI-3 and OQ-R4: "terminated" as a record status, kept on purpose because the locked release decision (RI-3) names it. The table says runtime presence is not verified.
- Foundation / P5 history rows that describe past decisions: kept.

## 4. Security findings

No F-xx security finding is marked closed by this revision.

## 5. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.8 → v0.9 | Header PRD version (v0.8 → v0.10); revision row v0.9; §5 flowchart (suspended final, reactivation arrow); §6.5.3 diagram and mapping table; §6.5.4 dunning text; §6.5.5 sequence; §8.2 RBAC row; §10 FR-302; §11.1 OQ-8, OQ-22, OQ-22a; new §11.3 Release impact / rollout; §12.1 CF-3, CF-4 |
| `phases/trd-00-foundation.md` | v0.8 → v0.9 | Header and revision history; §5 flowchart; §11.1 OQ-8, OQ-22, OQ-22a; §12.1 CF-3, CF-4 |
| `phases/trd-P5-subscription-gating.md` | v0.6 → v0.7 | Revision row; §2.5 diagram, mapping table, route-lock bullets, §2.5.4 governing rule and OQ-22a; §4 OQ-8, OQ-22; §5 item 1, item 3, item 9 |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.8 → v0.9 | Header and revision row; "Suspended reactivation" sub-section after the activation sequence (NEW subscription, fresh start) |
| `phases/trd-P2-register-email-first.md` | v0.2 → v0.3 | Header; revision row added; OQ-22a row |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.7 → v0.8 | Header; revision row added; D3 stamp (migration block); OQ-S3-link |
| `phases/README.md` | (index) | Change log row v0.9 |
| `CHANGELOG-v0.9.md` | new | This file |
