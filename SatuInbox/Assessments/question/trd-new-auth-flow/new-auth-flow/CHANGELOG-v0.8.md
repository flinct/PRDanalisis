# CHANGELOG — new-auth-flow TRD set v0.8

- Date (Asia/Jakarta): 2026-11-06
- Task: t_c2f5f0f9 (sync remaining 2026-11-06 PM batch-2 answers, docs only)
- Basis: PRD suite as on disk at the time of this revision (`prd/new-auth-flow/` and `subscribtion-new/`). PRD version labels were NOT re-verified line by line in this pass; check the PRD headers before relying on them.
- Status: all TRD files remain **Draft — NOT frozen** (GOV-1). Scope: docs only. `backend/`, `frontend/` and `prd/` were not modified.
- Sibling cards already applied in this same set (not repeated here): OQ-NEW-A14 and OQ-P7-3 (t_912fd24b, CHANGELOG-v0.6.md); downgrade removal and OQ-22a +14 suspended / +30 terminated (t_cd6afc31, CHANGELOG-v0.7.md).

## 1. Decisions recorded in this revision

| Decision | Status | Where updated |
|---|---|---|
| OQ-P4-3: same package = renewal; package change = upgrade via existing engine | CLOSED | P4 §9 OQ-P4-3 row struck |
| OQ-P4-4: pending timeout follows APIBayar, SatuInbox TTL as safety net | CLOSED | P4 §9 OQ-P4-4 row struck |
| OQ-P5-2: grace banner copy differs, "bayar dalam N hari" | CLOSED | P5 §4 OQ-P5-2 row struck |
| OQ-P5-3: gate cache TTL 60 s plus event refresh | CLOSED | P5 §4 OQ-P5-3 row struck (already in TRD body) |
| OQ-22a: +14 = `suspended`, +30 = `terminated`, from due date (PM FINAL) | CLOSED (v0.7) | Consolidated §6.5.4 and §11.1; foundation, P5, P2 rows (already in place) |
| OQ-P6-2: manual KYB until a need is proven; trigger still undefined | CLOSED | P6 §9 OQ-P6-2 row |
| OQ-P6-4: Superadmin/system UI, manual input | CLOSED | P6 §9 OQ-P6-4 row |
| OQ-S6-5: invoice assembly order decided (referral credit, carried arrears, voucher after arrears, PPN, grand-total guard; voucher caps base line at Rp 0) | DECIDED (order). Open detail: whether the voucher may reduce the arrears line | Consolidated §6.9.5 (heading and body now "DECIDED"); slice §5.3 (heading and step 4); §11.1 row; S slice OQ table |
| OQ-NEW-A2 / A4: confirmed as written | CLOSED | Consolidated §11.1; S slice; P4 §9; foundation §11.1 |
| OQ-17 (= A-4): remap + grandfather, ASSUMED tag removed | CLOSED | Consolidated §11.1; S slice; foundation §11.1 |
| P4-N2 row: "B on vendor confirmation; fallback = P4-N3, decided" | Updated | Consolidated §10 row; P4 §1 row |

## 2. Still OPEN (deliberately unchanged)

- **OQ-P4-1** APIBayar status-inquiry endpoint (vendor item). NOT confirmed. Fallback (P4-N3 TTL) is decided.
- **OQ-P8-1** Lincah OAuth contract (= F-1). NOT confirmed. P8-N2, P8-N3 and P8-N7 stay blocked.
- **OQ-NEW-A14** (downgrade part): CLOSED in v0.6 and v0.7 (PM LOCKED). This revision does not reopen it.
- **OQ-S6-5 detail**: whether the voucher can reduce the arrears (`muv_overage`) line. The PRD order is decided, but the PRD text does not say this.
- **OQ-P7-4 / OQ-P7-5**: not re-verified in this pass. Left as they are in the P7 file.
- A-13 channel-granularity follow-up, OQ-S5-2 (over-quota policy detail), A-4 mapping-table contents: unchanged.

## 3. Security findings

No F-xx security finding is marked closed by this revision. The F-xx items in `review-trd-new-auth-flow-v0.2.md` are not edited.

## 4. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.7 → v0.8 | Revision row v0.8; §6.9.5 heading and body set to DECIDED (order), voucher-on-arrears detail left OPEN; §10 P4-N2 row set to "B on vendor confirmation; fallback = P4-N3, decided"; §11.1 OQ-S6-5, OQ-NEW-A2/A4 and OQ-17 rows CLOSED/DECIDED |
| `phases/trd-00-foundation.md` | v0.7 → v0.8 | Revision history line v0.8; §11.1 OQ-NEW-A2/A4 and OQ-17 rows CLOSED |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.7 → v0.8 | Version and revision row v0.8; §1 P4-N2 row (fallback decided); §9 OQ-P4-3 and OQ-P4-4 struck and CLOSED; OQ-NEW-A2/A4 CLOSED |
| `phases/trd-P5-subscription-gating.md` | v0.5 → v0.6 | Version and revision row v0.6; §4 OQ-P5-2 and OQ-P5-3 struck and CLOSED |
| `phases/trd-P6-custom-mode-kyb.md` | v0.2 → v0.3 | Version and revision row v0.3; OQ-P6-2 and OQ-P6-4 CLOSED |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.6 → v0.7 | Version and revision row v0.7; §5.3 heading and text set to DECIDED (order), step 4 updated, open detail kept; OQ-NEW-A2/A4 and OQ-17 CLOSED; OQ-S6-5 row DECIDED |
| `phases/README.md` | (index) | Change log v0.8 line |
| `CHANGELOG-v0.8.md` | new | This file |

Not changed by this revision:
- `phases/trd-P7-*`, `phases/trd-P8-*`, `phases/trd-P1-*`, `phases/trd-P2-*`, `phases/trd-P3-*`: no open item in this batch needed a change. P2's OQ-22a row was already closed by t_cd6afc31. P7's OQ-P7-3 was closed by t_912fd24b. P8 stays blocked (OQ-P8-1 OPEN).
- `audit-prd-vs-trd-delta.md`, `review-trd-new-auth-flow-v0.2.md`, `CHANGELOG-v0.2.md` to `v0.7.md`: historical records, not edited.
- `prd/`: read-only to this role.

## 5. Notes and ambiguities for the PM or orchestrator

1. **Task text vs PRD drift on OQ-P7-3.** The task asked for a "wording to confirm" note. The PRD suite (P7 v0.4, 00-MASTER v0.8) no longer carries that note; the wording is now "owner changes own email; owner can change a member's email". The TRD follows the PRD. Not re-added.
2. **Task text vs PRD on OQ-NEW-A14.** The task asked to keep OQ-NEW-A14 open. The PRD and t_912fd24b record it as CLOSED (PM LOCKED). This revision leaves it closed. Please confirm that is the intended state.
3. **Task text vs PRD on OQ-22a.** The task body said "notice only". The later orchestrator correction and the PRD FINAL say `suspended` at +14 and `terminated` at +30. The TRD follows the FINAL rule (already applied by t_cd6afc31).
4. **OQ-S6-5 detail.** The PRD says the voucher applies after arrears and caps the base line at Rp 0. It does not say whether the voucher may reduce the arrears line. Left OPEN, not inferred.
5. **Sequence diagrams.** The consolidated §6.5.5 and P5 §2.6 "grace elapsed → EXPIRED" diagrams were not re-checked in this pass. Verify them against the +14 / +30 rule before the next freeze.
6. **Tooling.** `execute_code` and `python` were blocked in this unattended session, so edits were made with the Edit tool and shell reads only.
