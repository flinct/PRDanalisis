# CHANGELOG — new-auth-flow TRD set v0.5

- Date (Asia/Jakarta): 2026-11-06
- Task: t_d01cf1e4 (sync TRD with OQ-NEW-A13 Rule A)
- Basis: PRD FR-112 v0.4 and A-13 RESOLVED Rule A (PM 2026-11-06, LOCKED), recorded in `prd/new-auth-flow/` (00-MASTER v0.4, 00-index-subscription v0.4+, PRD-subscription-redesign v0.4+). PRD suite has since moved to v0.5 on other items; see §5 drift.
- Status: all TRD files remain **Draft — NOT frozen** (PRE-BRIEF governance, GOV-1); status was NOT changed.
- Scope: docs only. `backend/`, `frontend/` and `prd/` were not modified.

## 1. Decision recorded

| Decision | Status | Where updated |
|---|---|---|
| OQ-NEW-A13 / A-13: MUV unique-visitor definition, Rule A | CLOSED 2026-11-06 (PM, LOCKED). MUV = distinct inbound sender per channel, dedup within one channel only, per-channel counts summed across channels; one person on N channels = N; identity key = `sender.referenceId` | Consolidated §1 MUV row, §6.7.1a MUV row, §6.7.1b, §6.9.1 (F-17 note), §8.3, §10 FR-112 row, §11.1 OQ-NEW-A13 row; S slice revision row v0.4, §2.1.6 FR-112, §3.6, §7 OQ row, §8.3; foundation §7 index row, §11.1 OQ row, §12.2 F-10 row; P4 §1 P4-N12 row, §3.12 note, §9 OQ row; phases README |

## 2. Still OPEN (unchanged, not closed by this revision)

OQ-NEW-A14 (A-14, span-time transitions), OQ-S6-5, OQ-NEW-A2/A4, OQ-P4-1, OQ-P8-1, OQ-17, OQ-P1-2, OQ-P3-2, OQ-7, OQ-22a and every other OQ not listed in section 1.

New item, OPEN:

- **A-13 follow-up (channel granularity):** the locked wording does not say whether "channel" means a connected channel instance (for example, two WhatsApp accounts) or a platform type (WhatsApp, IG and so on). The TRD uses `channelId` (instance) as the proposal. PM must confirm. If the answer is platform type, rename `channelId` to `channelType` in the marker key, the unique index, and the `perChannelCount` map key. No other change is needed. Nothing in the decision answers this, so it was not guessed.

## 3. Security findings (review-trd-new-auth-flow-v0.2.md)

No finding is marked closed by this revision. The review document itself was not edited (historical record). Impact notes:

| Finding | Effect of Rule A | Status |
|---|---|---|
| F-03 MUV atomicity | Marker insert and `$inc` still in one transaction; `$inc` now also updates `perChannelCount.<channelId>`. Kill-test AC still applies | Open (not closed) |
| F-05 visitorHash key rotation | `visitorHash` input is now `<channelId>\|<sender.referenceId>`. Per-period `keyId` pinning is unchanged | Open (not closed) |
| F-06 marker TTL and hotspot | Unique index gains `channelId`. TTL and the write budget are unchanged | Open (not closed) |

## 4. Per-file change summary

| File | Version | Change summary |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.4 → v0.5 | Header version and PRD source (PRD-subscription-redesign v0.5, 00-index-subscription v0.5, 00-MASTER v0.4); revision row v0.5; §1 MUV row (per channel, summed); §6.7.1a MUV row; §6.7.1b schema (`perChannelCount`), marker key (`channelId`), counting rule, channel-field note, increment rule, invariant, hot path; §6.9.1 F-17 note; §8.3 counter line; §10 FR-111/112/405 rows (counter input unblocked; Rule A test added); §11.1 OQ-NEW-A13 CLOSED and new A-13 follow-up row; F-10 row; §7.1 index table rows for `muv_usage_counter` and `muv_visitor_marker` |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.3 → v0.4 | Revision row v0.4; §2.1.6 FR-112 row; §3.6 counting rule (replaces "blocked on A-13"); §7 OQ-NEW-A13 row CLOSED and follow-up row; §8.3 counter line no longer blocked |
| `phases/trd-00-foundation.md` | v0.4 → v0.5 | Version and revision history; §7 `muv_visitor_marker` index row; §11.1 OQ-NEW-A13 CLOSED and follow-up row; §12.2 F-10 row |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.4 → v0.5 | Version; §1 P4-N12 row; §3.12 open note; §9 OQ-NEW-A13 row CLOSED |
| `phases/README.md` | (index) | Blocker line (A-13 RESOLVED, A-14 open); migration item 10 unblocked; change log v0.5 line |
| `CHANGELOG-v0.5.md` | new | This file |

## 5. Not changed, and why

- `phases/trd-P8-register-via-lincah.md`, `trd-P1`, `trd-P5`, `trd-P2`, `trd-P7`: no MUV or A-13 references needing change. Version unchanged.
- `review-trd-new-auth-flow-v0.2.md`, `audit-prd-vs-trd-delta.md`, `CHANGELOG-v0.2.md` to `v0.4.md`: historical records, not edited.
- `prd/new-auth-flow/test-plan/00-test-scenario-plan.md`: outside TRD scope. Not edited.
- **PRD drift, NOT applied here.** The PRD suite has since recorded these as LOCKED or RESOLVED on PM batch 2 (2026-11-06): A-4 (= OQ-17, S5 remap + grandfather); OQ-S6-5 (S6 invoice assembly order); OQ-NEW-A2 and A4 (S1, as written); OQ-22a (S3, "notice only"); plus OQ-P4-3, OQ-P4-4, OQ-P5-2, OQ-P5-3, OQ-P6-2, OQ-P6-4, OQ-P7-3. This task said to keep OQ-17, OQ-S6-5 and OQ-NEW-A2/A4 open, so the TRD still lists them as OPEN. A separate sync card is needed to reflect the batch 2 closures.
- **Stale PRD cite (flagged for the PRD owner, not changed):** `prd/new-auth-flow/subscribtion-new/S1-package-catalog.md` line 68 cites "OQ-10" for a PPN question. In the PRD suite, OQ-10 now means the MUV question. Not changed, because `prd/` is read-only to this role.

## 6. Ambiguity noted

- The channel-granularity question (section 2) is the only point where Rule A does not fully define the key. It is recorded as OPEN and not decided.
- The S slice §3.6 kill-test AC ("final count equals number of distinct markers") still holds under the per-channel key, because `visitorCount` equals the marker row count across all channels.
