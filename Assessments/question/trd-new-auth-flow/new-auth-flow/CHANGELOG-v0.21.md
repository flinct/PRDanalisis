# TRD new-auth-flow CHANGELOG — v0.21

**Date (Asia/Jakarta)**: 2026-11-10
**Task id**: t_cf224970
**Author**: tech-analist-coder
**PRD source**: unchanged

## 1. Basis

User ruling 2026-11-10, delivered via orchestrator-coder on behalf of the user: finalize PRD and TRD docs now; OQ-R4 is reclassified as a pre-release engineering sizing task, not a doc blocker. OQ-R4 answers how many tenants each of the rollout rules RI-1..RI-3 touches, not what the rules are. Rollout rules RI-1..RI-6 are already decided and locked in §11.3. The tenant counts are needed for release planning and customer comms, and producing them requires production read access that is not available in the current workspace. OQ-R4 therefore moves to the pre-release checklist, owned by engineering with production read access, to be answered before the subscription-gating release ships.

## 2. One-line rule summary

§11.3 OQ-R4 row: OPEN → DEFERRED. One paragraph added above the open-items table restating the rule in prose. No other section changed.

## 3. Files changed

- `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`
  - Version bumped v0.20 → v0.21; date 2026-11-09 → 2026-11-10.
  - New revision-history row for v0.21.
  - §11.3: OQ-R4 row status changed from `OPEN` to `DEFERRED — pre-release engineering task`; row text extended with the deferral reason, owner trigger (production read access), and release trigger (before the subscription-gating release ships).
  - §11.3: one paragraph added just above the open-items table, titled "OQ-R4 deferral (ruling 2026-11-10, orchestrator-coder on behalf of user; recorded v0.21)", restating in prose that PRD/TRD finalization does not wait on OQ-R4.
  - §11.3 intro sentence above the open-items table adjusted from "OQ-R2, OQ-R3 and OQ-R4 remain open" to "OQ-R2 and OQ-R3 remain open. OQ-R4 is DEFERRED to the pre-release engineering checklist (see paragraph below)".

No other TRD phase file is touched. No PRD file is touched. No file under `backend/` or `frontend/` is touched.

## 4. Rules preserved

- OQ-R2, OQ-R3: unchanged, still OPEN.
- OQ-R1: unchanged, still CLOSED.
- RI-1..RI-6: unchanged.
- G-1, G-2, G-3 (F-4 release gates): unchanged.
- §6, §7, §10, §12: untouched.
- GOV-1: intact. TRD stays **Draft**, NOT frozen. This amendment is bookkeeping only; it does not open any implementation gate.
- OQ-R4 is NOT closed. It is DEFERRED, with an owner (PM / Eng) and a trigger (production read access + before the subscription-gating release ships).
