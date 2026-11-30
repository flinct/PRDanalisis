# CHANGELOG — new-auth-flow TRD set v0.14

- Date (Asia/Jakarta): 2026-11-09
- Task: t_e5799a25 (fix MUV marker TTL "TBD" contradiction; index/table sweep; docs only)
- Basis: internal contradictions only. No new decision and no human ruling was made in this pass.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

## 1. Changes made

### 1.1 `muv_visitor_marker` TTL: TBD replaced with 90 days (item 1 of the card)

- File: `phases/trd-00-foundation.md` §7.1 index table, `muv_visitor_marker` row.
- Before: `... unique, TTL TBD | Dedup marker per platform ...`
- After: `... unique, TTL index on \`createdAt\` \`expireAfterSeconds: 7776000\` (90 days, [REV F-06]) | ...`
- Source of the value: consolidated `trd-new-auth-flow-subscription-registration.md` §6.7.1b (`:802`, retention 90 days, `expireAfterSeconds: 7776000`), §7.1 (`:1003`), and the S slice `phases/trd-S-subscription-catalog-billing-migration.md` (`:163`, `:330`, marked "90 days, provisional").
- "Provisional" is kept, as the card requires, because the S slice says "(90 days, provisional)" (`phases/trd-S-subscription-catalog-billing-migration.md:330`). The consolidated `:802` does not say it. Both are kept as written in their own files.

### 1.2 Subscription key TTL in foundation §8.3 (found by the sweep, not listed in the card)

- File: `phases/trd-00-foundation.md` §8.3.
- Before: `- Subscription key TTL shorter than session TTL (proposed 5m) so events plus periodic refresh bound staleness.`
- After: `- Subscription key TTL is **60 s** plus event refresh ([REV F-13]; single value matching OQ-P5-3; was "proposed 5m"). On miss or Redis error the gate fails closed (§6.5.1).`
- Source: consolidated §8.3 (`:1094`) already says 60 s, and it was fixed by [REV F-13]. P5 §5 (`phases/trd-P5-subscription-gating.md:281`, `:81`) also says 60 s. This is the same defect class as item 1: a value fixed in one file and left stale in a sibling.

### 1.3 MUV-Q "OPEN" reversed to CLOSED (found by the sweep, not listed in the card)

- File: `trd-new-auth-flow-subscription-registration.md` §6.7.1a catalog table, "MUV quota per tier" row (`:787`).
- Before: `MUV-Q (Basic 300 = free 300) is OPEN (00-MASTER §5 :164). ... Flag MUV-Q in §11.1`
- After: `Basic 300 = free 300 is CLOSED as intended (OQ-NEW-MUVQ, v0.4, 00-MASTER §5 :164)`.
- Source: consolidated §11.1 `OQ-NEW-MUVQ` row (`:1305`) is CLOSED (v0.4, 2026-11-06, PM: Basic MUV 300 intended). The `§11.1` cross-reference the row pointed at is still accurate because the closed row exists there.
- Same stale wording in `phases/trd-P4-subscribe-payment-pending.md` §3.12 (P4-N12) (`:203`): "Open: MUV-Q ... for the Basic display value". Changed to "Basic display value 300 is CLOSED as intended (OQ-NEW-MUVQ, v0.4)". P4 §7 (`:343`) already records it as CLOSED.

## 2. Version bumps

| File | From | To |
|---|---|---|
| `phases/trd-00-foundation.md` | v0.12 | v0.14 (header, revision history) |
| `trd-new-auth-flow-subscription-registration.md` | v0.13 | v0.14 (header, version table row added) |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.11 | v0.12 (item 1.3 only; header, revision note) |
| `phases/README.md` | index | foundation Draft v0.14, P4 Draft v0.12, change log entry v0.14 |

Note on v0.14 vs P4 v0.12: the set-level version is v0.14, as the card requires. P4 is a phase file with its own counter, so it moved only once. The card did not ask for per-file bumps, and the phase files carry their own counters by convention (see `phases/README.md`).

Note on the foundation file: `trd-00-foundation.md` has no separate version-history table. Its revision history is the inline paragraph at line 8, which was updated. The consolidated TRD's version table (`:20`) got a new v0.14 row. The foundation file was not given a table row because it has none.

## 3. Sweep: rows checked and changed

### 3.1 Counts

- `trd-00-foundation.md` §7.1 index table: **12 rows** checked. **1 changed** (`muv_visitor_marker`, TBD to 90 d). The other 11 contain no TBD, open, or unknown value, and match the consolidated §7.1 (14 rows; the 2 extra rows are the v0.3 `billing_arrears_line` add-on/span keys and `payment_logs`/`subscriptions` `durationMonths`, which foundation §7.1 does not list. That is a coverage gap in the foundation index, not a value conflict, so it is recorded under section 5 and NOT fixed here).
- `trd-00-foundation.md` "Index-to-phase ownership" table: **8 rows** checked. **0 changed**. No TBD values.
- Consolidated `trd-new-auth-flow-subscription-registration.md` §7.1 index table: **14 rows** checked. **0 changed**. The `muv_visitor_marker` row already says 90 days.
- Foundation §8.3 bullets: **4 bullets** checked. **1 changed** (subscription key TTL, proposed 5m to 60 s).
- Consolidated §8.3 bullets: **5 bullets** checked. **0 changed**.
- Consolidated §6.7.1a catalog table (MUV row group): **1 row changed** (MUV-Q OPEN to CLOSED) out of the rows that carry a MUV/quota value.
- Consolidated NFR rows in §10 (`NFR-001`..`NFR-004`): **4 rows** checked. **0 changed**. NFR-001 "Designed" matches §8.3. NFR-003 "B (F-4)" matches the F-4 blocker, which is open (vendor). NFR-002 and NFR-004 are "Designed".
- Foundation NFR references (`NFR-001..004` at `:52`, plus `NFR-003 / F-4` at `:566`): **2 rows** checked. **0 changed**.
- Phase P4 §3.12 MUV-Q note: **1 row changed** (see 1.3).

Totals: **about 47 table and bullet rows checked** across the index, ownership, §8.3, §10 NFR, and MUV catalog tables. **3 rows changed** (`muv_visitor_marker` TTL; foundation §8.3 subscription key TTL; MUV-Q OPEN to CLOSED, in two files).

### 3.2 Index-table coverage gap (noted, NOT fixed)

The foundation §7.1 table is missing two rows that the consolidated §7.1 has: the v0.3 `billing_arrears_line` add-on and span-prepay keys ([REV F-07]), and `payment_logs` / `subscriptions` (`durationMonths`). The foundation `subscription_addon_audit` row also omits the [REV F-11] field list. These are missing ROWS, not TBD values, and adding them is a new index registration, which the card does not authorise ("introduces no new decision"). Escalated for the next card (section 4).

## 4. Escalated, not resolved

These look like contradictions but I did not change them. They need a human ruling or a separate card.

1. **FR-306 auto-renew row (consolidated §10, `:1234`) reads "Open (A-7)"**, but P5 `phases/trd-P5-subscription-gating.md:245` records "A-6 / A-7 ... auto-renewal as toggle" as a decided item. Whether A-7 is closed is a substance question (is FR-306 designed or still open?). Not changed. Owner: PM.
2. **Foundation §7.1 is missing two index rows** that the consolidated §7.1 carries (section 3.2). Substance question: should the foundation index mirror the full set? The §7.1 rule says a new index must be listed there first. Owner: Eng Lead / analyst.
3. **Foundation §7.1 `subscription_addon_audit` row has no [REV F-11] field list.** Same class as item 2. Not changed.

## 5. Known-good, NOT changed (per card section 3)

These were checked and left as written, as the card requires.

- `trd-00-foundation.md:398` and consolidated `:1074`: "HMAC secret rotation procedure (S4 OQ-1, TBD Eng Lead)". Unassigned, Eng Lead call.
- `phases/trd-P4-subscribe-payment-pending.md:215`: "Activation endpoint (owner TBD, S1 FR-116)". Unassigned.
- `phases/trd-P8-register-via-lincah.md:162` and `:280`: P8 "Open" column and the OAuth state-mismatch error-code name. P8 is BLOCKED on F-1.
- `phases/trd-S-subscription-catalog-billing-migration.md:236`: Custom feature-flag list TBD in the PRD.
- `phases/trd-P1-login-session-lifecycle.md:262`: GOV-1 row "OPEN". Left OPEN.
- Every `[UNVERIFIED (not re-checked)]` code anchor. Not stripped, not re-verified.

## 6. Out of scope, NOT touched

- `prd/`, `CHANGELOG-v0.2..v0.13.md`, `review-*.md`, `audit-prd-vs-trd-delta.md`: not edited.
- No security finding closed or reopened. F-01..F-20 status unchanged.
- No OQ reopened. The PM-question set (OQ-R2/R3/R4, OQ-S2-1/2/3, OQ-S4-1/2, OQ-S5-1/2, OQ-A4, OQ-P1-9, OQ-17 S5 residual) untouched.
- Draft / NOT frozen status unchanged. GOV-1 still applies.

## 7. Verification

Command run over `trd/new-auth-flow/` (excluding CHANGELOG, review, audit files) for `TBD`, `TTL TBD`, `unknown`, `not set`, `proposed 5m`, `OPEN`:

- `TTL TBD`: **0 hits** (was 1).
- `proposed 5m`: **0 live hits**. The only remaining occurrences are deliberate history ("was proposed 5m") in foundation §8.3, consolidated §8.3 and the v0.14 changelog entries.
- `TBD` surviving hits: all on the known-good list in section 5, or are historical or changelog text:
  - `trd-00-foundation.md:398`, consolidated `:1074`: known-good (HMAC rotation, Eng Lead).
  - `phases/trd-P4-subscribe-payment-pending.md:215`: known-good (owner TBD).
  - `phases/trd-P8-register-via-lincah.md:280`: known-good (error-code name).
  - `phases/trd-S-subscription-catalog-billing-migration.md:236`: known-good (PRD gap).
  - `phases/trd-P2-register-email-first.md:108`: "404 unknown" is a response description (email not found), not a TBD. Not a defect.
  - `phases/trd-P4-subscribe-payment-pending.md:258`: "APIBayar's own redirect contract is unknown". Vendor (F-2) open. Not a defect.
  - `trd-new-auth-flow-subscription-registration.md:40`, `:1344`, `:1347`, `:1359`: vendor and PM open items (OQ-R3, OQ-R4, F-12). Not defects.
  - `phases/README.md`, `trd-00-foundation.md:8` and `:20` (version history), `phases/README.md:76` and `:77`: this changelog's own text, which describes the fix.
- `unknown` / `not set` hits in the rest of the set: all are in the code-analysis or PRD-vendor context (`unknown` stream error code, unknown correlation, unknown fields) and do NOT describe a decision that exists. Not defects.

## 8. Files changed in this card

- `trd/new-auth-flow/phases/trd-00-foundation.md` (v0.12 to v0.14; §7.1 `muv_visitor_marker` row; §8.3 subscription key TTL; revision history)
- `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.13 to v0.14; version table row; §6.7.1a MUV-Q row)
- `trd/new-auth-flow/phases/trd-P4-subscribe-payment-pending.md` (v0.11 to v0.12; §3.12 MUV-Q note; revision note)
- `trd/new-auth-flow/phases/README.md` (index rows for foundation and P4; change log v0.14)
- `trd/new-auth-flow/CHANGELOG-v0.14.md` (new)

Line endings: all edited existing files kept CRLF. This file is LF, matching the v0.12 and v0.13 changelogs.
