# CHANGELOG — new-auth-flow TRD set v0.11

- Date (Asia/Jakarta): 2026-11-09
- Task: t_752f39b3 (close A-13 follow-up platformId, OQ-NEW-A14 span, OQ-S6-5, OQ-P7-4, OQ-P7-5; docs only)
- Basis: five human rulings 2026-11-09. PRD suite unchanged (v0.10, 2026-11-06). No PRD file edited.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

## 1. Rulings recorded

### 1.1 A-13 follow-up — MUV channel granularity → PLATFORM, keyed by `platformId` (CLOSED)

Dedup is per **PLATFORM**, not per connected channel instance. The key is `platformId`
(an ObjectId ref to the `Platform` collection), NOT `channelId` and NOT a free-text
`channelType` string.

Code grounding: `Channel.platform` is an ObjectId ref to `Platform`
(`backend/apps/channel-service/src/app/schemas/channel.schema.ts:45`;
`platform.schema.ts` defines `name`, unique `code`, `isAddOns`, `isBroadcast`,
`billing`). The platform *type* is a real document with a stable id, so its ObjectId is
used as `platformId`, resolved from the inbound event's channel (`channel.platform`).

Applied throughout consolidated §6.7.1b (and the S-slice §3.6 mirror), replacing the
`channelId` reading:

- `muv_visitor_marker`: `{ companyId, periodKey, platformId, visitorHash, keyId, createdAt }`;
  unique index `{ companyId: 1, periodKey: 1, platformId: 1, visitorHash: 1 }`.
- `muv_usage_counter`: `perPlatformCount: { <platformId>: number }` (was `perChannelCount`).
- `visitorHash` = HMAC-SHA256 of `<platformId>|<sender.referenceId>`, period-pinned key.
- Counting rule: a MUV is a distinct inbound sender **per platform**; dedup inside one
  platform; summed across platforms; one person on N platforms counts N.
- Invariant: `visitorCount` = Σ over platforms of `perPlatformCount[p]` = marker rows.
- The `$inc` in the [REV F-03] transaction increments `perPlatformCount.<platformId>`.

**Billing consequence (stated in §6.7.1b and here):** one person messaging TWO WhatsApp
accounts of the same tenant now counts **ONCE**, not twice (both accounts share one
`Platform` document, so both hash to the same `platformId`). This **LOWERS** billed MUV
versus the previous `channelId` proposal. The human accepted this.

The existing [REV F-03..F-06] mechanics (transaction atomicity, period-close freeze +
24h lateness, `keyId` rotation, 90-day TTL) are unchanged — only the key changes. Rule A
itself is unchanged. The A-13 follow-up row in §11.1 is marked CLOSED.

### 1.2 OQ-NEW-A14 residual — "current period" → FULL SPAN (CLOSED)

`totalDays` = the full paid span. A mid-term upgrade on a 12-month span prorates over the
whole ~365-day span, NOT the calendar month of the transaction date.

This CONTRADICTS the current implementation: `calculateProrata`
(`backend/apps/payment-service/src/app/services/payment.service.ts:1237-1249`) derives
`totalDays` from the calendar month of the transaction date (`:1240-1244`, via
`new Date(year, month+1, 0).getDate()`). Recorded in §6.7.1c as a required behaviour
change with a **GAP** marker: the phase card that implements upgrade mid-term must
refactor `calculateProrata` to take the span as input (a `spanDays` parameter) rather
than deriving a month. No code written here — the gap is flagged only.

Charge formula stays `(newPrice - oldPrice) × remainingDays / totalDays`, with
`remainingDays` = days left in the paid span and `totalDays` = full span length. The
§6.7.1c open detail and the §11.1 OQ-NEW-A14 residual are marked CLOSED.

### 1.3 OQ-S6-5 — voucher vs arrears → NO (CLOSED)

A voucher NEVER reduces the arrears line. The voucher caps the base line at Rp 0 only;
carried arrears are always paid in full. Assembly order is unchanged (referral credit,
carried arrears, voucher, PPN, grand-total guard). Updated consolidated §6.9.5, the S6
slice §5.3 (and step 4 and step 7), and marked OQ-S6-5 CLOSED.

### 1.4 OQ-P7-4 — owner changes a member's email → TWO-WAY CONFIRMATION APPLIES (CLOSED)

Yes — confirm from BOTH the member's old and new address, same as an owner changing their
own email. Updated the P7 slice §3.2 (and §5.3 shared decision) and marked OQ-P7-4 CLOSED.

### 1.5 OQ-P7-5 — member self-service email change → NO (CLOSED)

Members cannot change their own email. Email change stays owner-only (consistent with
OQ-P7-3). Replaced the "BELUM DIPUTUSKAN" marker with the closed ruling in the P7 slice
§3.2, §4 and §5.3, and in consolidated §11.1. Marked OQ-P7-5 CLOSED, not deferred.

## 2. Files changed

| File | Version | Change |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.10 → v0.11 | Header version; revision row v0.11; §6.7.1b (schema, fields, counting rule, increment, invariant, hot path → `platformId`/`perPlatformCount`); §6.7.1c upgrade open-detail → GAP; §6.9.5 (voucher never reduces arrears); §6.10.2 scope (OQ-P7-4/5 CLOSED); §7.1 index (two muv rows); §8.3 hot-path note; §10 FR-112 test row; §11.1 A-13 follow-up / OQ-NEW-A14 / OQ-S6-5 / OQ-P7-4 / OQ-P7-5 rows; §12.2 F-10 row |
| `phases/trd-00-foundation.md` | v0.9 → v0.10 | Header version; revision history line; §8.1 `muv_visitor_marker` index row; §11.1 A-13 follow-up and OQ-NEW-A14 rows; §12.2 F-10 row |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.9 → v0.10 | Header version; revision row; §3.11 upgrade open-detail → GAP; §3.12 P4-N11/P4-N12 row + §3.12 dedup wording; §8 upgrade test row; §9 OQ-NEW-A13 and OQ-NEW-A14 rows |
| `phases/trd-P7-account-recovery-email-change.md` | v0.3 → v0.4 | Header version; revision line; §3.2 scope rule (OQ-P7-4/5 CLOSED); §4 OQ-P7-4 and OQ-P7-5 rows; §5.3 shared decision |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.8 → v0.9 | Header version; revision row; §2.1.6 FR-112 row; §3.6 counting rule → per platform; §5.3 heading + body + steps 4/7 (voucher never reduces arrears); §7 OQ-NEW-A13 follow-up, OQ-NEW-A14, OQ-S6-5 rows; §8 handoff lines |
| `phases/README.md` | index | Change-log v0.11 line; blockers line (F-10 residuals closed) |
| `CHANGELOG-v0.11.md` | new | This file |

## 3. Verification

Grepped the whole `trd/new-auth-flow/` tree (excluding historical changelogs
CHANGELOG-v0.2..v0.8 and the review files, which are frozen records of prior states) for:
`perChannelCount`, `channelId` in MUV contexts, `A-13`, `OQ-NEW-A14`, `OQ-S6-5`,
`OQ-P7-4`, `OQ-P7-5`, `BELUM DIPUTUSKAN`.

- No live (v0.9+) TRD file still carries the per-channel MUV key (`perChannelCount` /
  `channelId` marker key). The counter and marker now use `platformId` / `perPlatformCount`
  across the consolidated TRD, the foundation index, and the S slice.
- No live file describes A-13 follow-up, OQ-NEW-A14 residual, OQ-S6-5, OQ-P7-4 or OQ-P7-5
  as open; all five are marked CLOSED with the 2026-11-09 human ruling.
- "BELUM DIPUTUSKAN" no longer appears in any live file (only in the historical
  CHANGELOG-v0.6 record of the v0.6 state).

## 4. Out of scope (unchanged)

- No security finding (F-01..F-20) closed. OQ-R1 stays closed (v0.10); OQ-R2/R3/R4 OPEN.
- OQ-A1, OQ-1/2, OQ-6, OQ-7, OQ-9, OQ-11, OQ-12, OQ-13, OQ-15, OQ-16, OQ-17 residual,
  OQ-18..OQ-21 unchanged (later batch, still OPEN).
- Vendor blockers F-1, F-2, F-4 untouched.
- Status stays Draft / NOT frozen. GOV-1 still applies: no implementation card may be cut
  from this TRD.
