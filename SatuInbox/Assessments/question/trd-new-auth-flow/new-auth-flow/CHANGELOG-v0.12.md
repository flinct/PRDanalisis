# CHANGELOG — new-auth-flow TRD set v0.12

- Date (Asia/Jakarta): 2026-11-09
- Task: t_465e71b2 (purge stale per-channel MUV wording left by v0.11; docs only)
- Basis: human ruling 2026-11-09, A-13 follow-up (already recorded in v0.11 §6.7.1b and the S slice §3.6). No ruling is changed in this revision.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

## 1. What changed

Five places still described the pre-v0.11 per-CHANNEL MUV dedup after v0.11 had moved the key to per-PLATFORM (`platformId`). All five are now aligned. Rule A (PM-locked 2026-11-06) is unchanged in substance. Only the granularity key changed, and the history is kept, so each row names the v0.11 follow-up ruling rather than claiming Rule A always said platform.

| # | File | Location (v0.11) | Was | Now |
|---|---|---|---|---|
| 1 | `trd-new-auth-flow-subscription-registration.md` | §6.7.1a MUV catalog row (was `:785`) | "per channel per tenant ... dedup within one channel only, per-channel counts summed across channels; one person on N channels = N" | "per platform per tenant ... dedup within one platform only, keyed by `platformId`, per-platform counts summed across platforms; one person on N platforms = N" |
| 2 | same | §11.1 OQ-NEW-A13 row (was `:1298`) | Rule A stated as per channel; granularity left as open follow-up | Rule A kept; follow-up marked CLOSED (v0.11): per platform, `platformId`; v0.5 per-channel wording marked superseded |
| 3 | same | §6.9.1 [REV F-17] invariant (was `:906`) | "counts once per channel per period, through the per-channel marker unique index" | "counts once per platform per period, through the per-platform marker unique index `{ companyId, periodKey, platformId, visitorHash }`" |
| 4 | `phases/trd-00-foundation.md` | §11.1 OQ-NEW-A13 row (was `:507`) | "(dedup per channel, summed across channels)", no follow-up ruling | Rule A kept; follow-up CLOSED (v0.11): per PLATFORM, key `platformId` |
| 5 | `phases/trd-S-subscription-catalog-billing-migration.md` | §7 OQ-NEW-A13 row (was `:483`) | "(per-channel dedup, summed across channels)" | Rule A kept; follow-up CLOSED (v0.9 / v0.11): per PLATFORM, key `platformId` |

Reference row used for wording: `phases/trd-P4-subscribe-payment-pending.md:338` (already correct at v0.11).

## 2. Version bumps and index rows

| File | Version | Change |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.11 → v0.12 | Header version; revision row v0.12 added above v0.11; items 1–3 above |
| `phases/trd-00-foundation.md` | v0.10 → v0.11 | Header version; revision-history prefix line for v0.11; item 4 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.9 → v0.10 | Header version; revision row v0.10 added above v0.9; item 5 |
| `phases/README.md` | index | Change-log line v0.12 added above v0.11; §6.7.1a / §6.9.1 references |
| `CHANGELOG-v0.12.md` | new | This file |

P4 (v0.10) and P7 (v0.4) are unchanged. Their OQ rows were already correct and none of their text contained the stale wording.

## 3. Verification

Grep across `trd/new-auth-flow/`, excluding `CHANGELOG-v0.*`, `review-*`, and `audit-prd-vs-trd-delta.md`, for: `dedup per channel`, `per-channel dedup`, `summed across channels`, `per channel per period`, `perChannelCount`, `per channel per tenant`.

Result: one hit, `trd-new-auth-flow-subscription-registration.md:797`. It is the intentional historical note "`perPlatformCount` replaces the former `perChannelCount` map", not a live rule. Zero stale live statements remain.

Line endings: the four edited files are CRLF, and CRLF was preserved.

## 4. Out of scope (unchanged)

- No security finding closed. F-01..F-20 remain discharged per `review-reconciliation-F01-F20-v0.10.md`. Residuals R-1..R-5 are implementation-time items, not TRD edits.
- OQ-R2, OQ-R3, OQ-R4 remain OPEN. Other open OQs are untouched.
- Status stays Draft / NOT frozen. GOV-1 still applies: no implementation card may be cut from this TRD.
- Historical files (`CHANGELOG-v0.2..v0.11`, `review-*.md`, `audit-prd-vs-trd-delta.md`) are not edited.
- The `calculateProrata` span-input GAP (§6.7.1c) is an engineering item, not a docs item, and is not changed here.
