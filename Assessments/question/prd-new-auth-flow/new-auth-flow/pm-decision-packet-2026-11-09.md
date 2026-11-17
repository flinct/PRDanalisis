# PM DECISION PACKET — new-auth-flow + subscription release

> **PRE-BRIEF NOTICE.** This file is a question packet for the PM. It is NOT a decision record. No PRD or TRD section is amended by this file. Every answer below must be recorded later, in a separate PRD/TRD amendment card, after the PM answers. Nothing in this packet is a ruling. Nothing here authorises implementation (GOV-1 still applies: TRD v0.20 is Draft, NOT frozen).

- **Packet version:** v0.1
- **Card:** t_6bfb56b1 (analist-coder)
- **Authored:** 2026-11-10 (file name carries the stamped 2026-11-09 date from the card)
- **Source TRD:** `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` v0.20 (§11.1, §11.3, §11.3 release gates G-1..G-3)
- **Answer format:** Tick one option per row, or write free text. Every row is answered separately. Do not merge rows.

---

## 0. Already answered (dropped from this packet)

These items were checked against the TRD §11.1 open-question table and the changelogs. They are CLOSED, so they are NOT routed to the PM again.

| ID | Status | Closing source |
|---|---|---|
| OQ-R1 (members of existing `suspended` tenants at rollout) | CLOSED 2026-11-09. RI-4 governs: no forced logout at rollout; owner-only applies at next status change | `trd/new-auth-flow/CHANGELOG-v0.10.md` |
| OQ-S5-2 / OQ-A4 (over-quota reconcile at migration: 14-day grace, then block identical to `suspended`) | CLOSED 2026-11-09. Injection SUPER_ADMIN-only with audit row | `trd/new-auth-flow/CHANGELOG-v0.16.md`, `CHANGELOG-v0.17.md` |
| OQ-17 policy (remap + grandfather) | CLOSED 2026-11-06 (policy). Only the mapping-table contents remain open. See §C | `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| OQ-17 14-day grace detail | CLOSED (it is OQ-S5-2 above). Not reopened | `trd/new-auth-flow/CHANGELOG-v0.16.md` |
| OQ-P1-2 (plain logout = this device only; explicit logout-all added) | CLOSED 2026-11-09. Its release-comms residual is routed to OQ-R3 (A2.f below), not re-asked | `trd/new-auth-flow/CHANGELOG-v0.18.md` §1, §5 |
| OQ-P7-2 (email change 1 per 24 h) | CLOSED 2026-11-09 | `trd/new-auth-flow/CHANGELOG-v0.18.md` |
| OQ-1 / OQ-2 (refresh lifetime 24 h) | CLOSED 2026-11-09 | `trd/new-auth-flow/CHANGELOG-v0.13.md` A1 |
| OQ-12 / OQ-16 (P1 ships in its own release; mass re-login accepted) | CLOSED 2026-11-09 (RI-6) | `trd/new-auth-flow/CHANGELOG-v0.13.md` A2 |
| OQ-15 (owner not counted in member quota; A-3) | CLOSED 2026-11-09 | TRD §11.1 OQ-15 row and `trd/new-auth-flow/CHANGELOG-v0.13.md` item 13 (ruling 2026-11-09); PRD sync E-1 in `prd/new-auth-flow/CHANGELOG-sync-2026-11-09.md` |
| F-4 interim (static-secret webhook check accepted for now) | ASSUMED accepted, PM ruling 2026-11-09 option 2. F-4 itself stays OPEN; gates G-1..G-3 in §B | `trd/new-auth-flow/CHANGELOG-v0.20.md` |
| Naming Basic / Pro / Business / Custom | LOCKED 2026-11-04 | `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md` A-1 |
| `terminated` as product status | REMOVED 2026-11-06 (`suspended` final). Legacy-record question stays in A3 | `trd/new-auth-flow/CHANGELOG-v0.9.md` |
| MUV granularity (A-13) | CLOSED 2026-11-09 (per platform) | `trd/new-auth-flow/CHANGELOG-v0.11.md` |

**Not PM questions (engineering or vendor, out of this packet):** F-1 (Lincah OAuth, P8 BACKLOG), F-2 (APIBayar inquiry endpoint, P4-N2 ASSUMED), OQ-S4-2, OQ-S5-1 (query for subscribers on deprecated packages, code tracing), OQ-S5-3 (debt vs abandoned-draft field, implementation detail), OQ-S2-2 (Custom feature-flag list).

---

## A. Rollout and release impact (TRD §11.3)

### A1. OQ-R2: `expired` behaviour at rollout

**Question:** Does the new auth-flow release change anything for tenants already in `expired`, beyond the existing D-P5-1 rule (owner-only; members force-logged-out on next action)?

Context: RI-1 says "apply the new rules now" to existing `suspended` and `expired`. §11.3 says that for `expired`, D-P5-1 is the rule and no further change is defined.

- [x] a) NO. D-P5-1 is the only rule for `expired`. Strike the "apply the new rules now" clause for `expired` from RI-1.
- [ ] b) YES. Specify the additional behaviour for existing `expired` tenants: ______________________
- [ ] c) Other (free text): ______________________

> **PM ANSWER 2026-11-10 — A1 = (a).** D-P5-1 already fully governs `expired` (owner login → /subscription; member force-logout + `reactivateOrganizationMembers` on pay). No additional rollout behaviour. Strike the "apply the new rules now" clause for `expired` from RI-1. NOTE: this is NOT a status reclassification — `expired` tenants are NOT moved to `suspended`; `expired` and `suspended` stay distinct states (merging them would conflict with OQ-R1 no-force-logout vs D-P5-1 force-logout). Record in a separate RI-1 amendment card.

### A2. OQ-R3: release communication (RC-1)

> **PM ANSWER 2026-11-10 — A2 DEFERRED.** Direction: follow the approved RC-1 draft copy once finalised. BLOCKED: the RC-1 draft (`rc1-release-notice-draft.md`) is not readable from this repo and all A2.a–e values are still empty placeholders in the draft (lead days, `{{TANGGAL_RILIS_LANGGANAN}}`, `{{TANGGAL_RILIS_P1}}`, `{{TANGGAL_KIRIM}}`, `{{KONTAK_SUPPORT}}`). Also see mismatch D-1: the draft claims the `release_notice_lead_days` key was "fixed by PM ruling 2026-11-09" but no changelog records that ruling — orchestrator to confirm before A2.a is answered. A2 to be answered in a follow-up once the draft + D-1 are resolved.

Each row is its own question. Draft copy: `prd/new-auth-flow/rc1-release-notice-draft.md` v0.1 (NOT APPROVED, NOT SENT).

- **A2.a** `release_notice_lead_days`: how many days before the gating release is RC-1 sent?
  - Answer: ______ days
  - Also decide which date it counts back from: [ ] P1 release date  [ ] gating release date  [ ] the earlier of the two  (RC-1 draft §6 item 2; TRD RI-5 is silent)

- **A2.b** `{{TANGGAL_RILIS_LANGGANAN}}`: release date of the subscription-gating release (grace and suspend timing).
  - Answer: ____-__-__

- **A2.c** `{{TANGGAL_RILIS_P1}}`: release date of the P1 session release (logout change, re-login, and the email-change limit if it ships there). TRD RI-6 requires P1 and gating to be in separate releases.
  - Answer: ____-__-__
  - Also decide which release carries the 24 h email-change rule (P7): [ ] P1  [ ] gating  [ ] other: ______

- **A2.d** `{{TANGGAL_KIRIM}}`: confirm the actual RC-1 send date. It is derived from A2.a and A2.b, but the PM sets it.
  - Answer: ____-__-__
  - Also: one notice with two dates, or two notices? [ ] one  [ ] two

- **A2.e** `{{KONTAK_SUPPORT}}`: support contact shown in the notice. It is NOT in the TRD.
  - Answer: ______________________

- **A2.f** Logout-scope note (OQ-P1-2 residual, TRD CHANGELOG-v0.18 §5): does RC-1 also announce that plain logout now ends only this device, and that an explicit "log out everywhere" action exists?
  - [ ] Y: include the logout-scope announcement. Label and copy direction: ______________________
  - [ ] N: do not include it in RC-1. State where it is announced instead: ______________________

### A3. OQ-R4: sizing of existing tenants (BLOCKED on a sibling DB sizing card)

**Question:** As of the sizing-query run date, how many existing tenants are in each of: `overdue` (past +14 from the current due date), `suspended`, `expired`, and any records with status `terminated` (legacy record; runtime enum value NOT verified)?

**Analyst did NOT run a DB query.** The numbers come from the sibling sizing card, which the orchestrator will open. This packet holds only the answer slots.

Sibling sizing card: **t_689066e3** (backend-enginer-coder, read-only Mongo count). Runs in parallel with this packet. The slots below stay EMPTY until t_689066e3 posts its counts. Do not fill them from any other source.

| Bucket | Count (as of run date) | Source |
|---|---|---|
| `overdue` (past +14 from current due date) | ______ | t_689066e3 (pending) |
| `suspended` | ______ | t_689066e3 (pending) |
| `expired` | ______ | t_689066e3 (pending) |
| `terminated` legacy records (RI-3) | ______ | t_689066e3 (pending) |

Note: `overdue` is not a status name in the TRD. The runtime status it maps to (for example `past_due`) must be confirmed by the sizing card.

---

## B. Webhook security release gates (TRD §11.3 G-1..G-3, F-4)

All three gates are release gates for the subscription release. None is implemented. Implementation cards come only after GOV-1 opens.

### B1. G-1: `timingSafeEqual` with length check

As-built: plain `!==` at `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:28`, no length check. Target: `crypto.timingSafeEqual` over equal-length Buffers, length checked first (unequal length gives 401, not 500). Owner: backend (api-gateway).

**Question:** Is G-1 a release blocker for the subscription-gating release?

- [x] a) Confirm G-1 as a release blocker.
- [ ] b) Do not block the release on G-1. Accept the plain `!==` for this release and revisit next.
- [ ] c) Other: ______________________

> **PM ANSWER 2026-11-10 — B1 = (a).** Confirm as release blocker. This is the payment webhook (money path); timing-safe compare + length check is a small single-guard change, not a feature, and standard practice. The 401-not-500 fix is part of G-1. Opens a backend (api-gateway) implementation card after GOV-1.

### B2. G-2: secret rotation procedure

As-built: no rotation procedure recorded. The guard holds one `payment.apiBayar.webhookSecret` (`:22`); no two-secret support.

- **B2.a** Who owns the written ops rotation procedure (rotate once per environment: dev, staging, prod, before release)? Pick one.
  - [ ] Ops
  - [ ] Backend
  - [x] Shared

> **PM ANSWER 2026-11-10 — B2.a = Shared.** Rotation spans both sides: Ops holds per-env secrets + vendor coordination; Backend provides two-secret guard support. A single owner leaves a gap.

- **B2.b** Cutover method:
  - [x] a) Two-secret window. This needs a guard change, so a backend implementation card is required.
  - [ ] b) Coordinated cutover with APIBayar. Ops only, no code.
  - [ ] c) Other: ______________________

> **PM ANSWER 2026-11-10 — B2.b = (a) two-secret window.** Guard accepts old + new secret during the rotation window so no payment callback is rejected at cutover. Opens a backend card (guard holds two slots). Option (b) leaves a downtime gap at the switch and depends on APIBayar timing we don't control — rejected for a money-path endpoint.

### B3. G-3: IP allowlist (vendor question, BLOCKED on APIBayar reply)

Current status per TRD v0.20: NOT APPLICABLE. No published APIBayar source-IP list found in repo docs or public search, as of 2026-11-09. This gate applies only if APIBayar publishes fixed source IPs.

**Question for the PM to send to APIBayar:** Does APIBayar publish a fixed, stable source-IP list for its webhook callers? If yes, please provide the list and its change-notification channel.

Record once APIBayar replies:
- [ ] a) YES, with IP list attached. This opens a G-3 implementation card. List: ______________________
- [ ] b) NO. G-3 stays NOT APPLICABLE.
- [x] c) Pending vendor reply (BLOCKED).

> **PM ANSWER 2026-11-10 — B3 = (c) pending vendor reply.** PM to send APIBayar: "Do you publish a fixed, stable source-IP list for webhook callers? If yes, send the list + change-notification channel." If YES → open a G-3 card as defense-in-depth (NOT a replacement for G-1; signature verify stays mandatory). If NO (common for cloud gateways with dynamic IPs) → G-3 stays NOT APPLICABLE and does NOT block the release; G-1 covers the primary risk. G-3 is NOT a release blocker either way.

---

## C. S5 migration residual (OQ-17 mapping and reconcile detail)

**Policy is already LOCKED:** remap + grandfather (OQ-17, 2026-11-06). Over-quota reconcile is CLOSED (OQ-S5-2). What is still OPEN is the remap table contents and the reconcile-over-quota detail (TRD §11.1 OQ-17 row; S slice §9 A-4).

**Analyst could not draft a remap table.** The source S5 PRD (`prd/new-auth-flow/subscribtion-new/S5-migration.md` v0.4) states the rule (FR-502: "paket lama → tier baru terdekat") but does NOT list any legacy package. The legacy catalogue is in `PRD Prepaid Billing and Subscription.md` (A-001 pricing matrix, all quotas "Unlimited"), which is referenced by the PRD but NOT present in this repo. The legacy package names are therefore unverified. Per the card rule, no mapping is invented.

### C1. OQ-17: remap and grandfather table

**Question:** Confirm or amend the remap table, once it is populated.

| Legacy package (name in runtime data: NOT VERIFIED) | New tier (Basic / Pro / Business / Custom) | Path | Status |
|---|---|---|---|
| _(PM to supply: legacy package list from the Prepaid Billing source or runtime data)_ | _(PM)_ | Remap / Grandfather (Custom snapshot) | DRAFT — awaiting PM confirmation |

- [ ] a) Confirm the table as populated by the PM (after the sizing and legacy list are supplied).
- [ ] b) Amend: ______________________
- [x] c) Other: CANNOT CONFIRM NOW — blocked on OQ-S5-1 legacy-package query.

> **PM ANSWER 2026-11-10 — C1 = (c) blocked, do not invent the table.** Policy stays LOCKED (remap + grandfather). The mapping table cannot be filled yet because the authoritative legacy-package list is unverified: S5 FR-502 states only the rule, and `PRD Prepaid Billing and Subscription.md` (present in repo at `PRD/Subscription/`) names only example packages ("Individual"/"Enterprise", all quotas "Unlimited") — not a runtime catalogue. Two inputs required before the table is drafted/confirmed: (1) real active legacy-package list from runtime via OQ-S5-1 (engineer code-tracing, NOT a PM decision); (2) PM maps each legacy package → new tier (remap) or marks grandfather (Custom snapshot). Mis-remap = mass over/under-quota (highest S5 risk, FR-506 dry-run + reversible mandatory). Next step: engineer runs OQ-S5-1, then table is drafted for PM confirmation.

Dependency note (engineering, not PM): the legacy-package query (OQ-S5-1) must run before the table can be checked against real subscribers. That is a code-tracing item for an engineer, not a PM decision.

---

## D. Mismatches found by the analyst (for the orchestrator, not the PM)

No CLOSED ruling was reopened. Each mismatch is recorded here, and the orchestrator is flagged in the card comment.

| # | Item | Finding | Action |
|---|---|---|---|
| D-1 | RC-1 draft `rc1-release-notice-draft.md` §2 | Says the `release_notice_lead_days` config key name was "fixed by PM ruling 2026-11-09". No TRD changelog or CHANGELOG-sync entry records that ruling. | Orchestrator to confirm whether this is a real PM ruling. Not treated as closed here. |
| D-2 | TRD §11.3 RI-3 / OQ-R4 vs TRD v0.9 `terminated` removal | Both are consistent: `terminated` is removed as a product state, and legacy records are only a sizing question. Recorded here to prevent a re-route. | None. |
| D-3 | TRD §11.1 OQ-17 row: "mapping-table contents remain open in S5 (A-4 config, OQ-S5-1)" | OQ-S5-1 is a code-tracing item, not a PM decision. The OQ-17 row mixes the two. | Orchestrator may split OQ-S5-1 out of OQ-17 in the next TRD revision. |
| D-4 | PRD-subscription-redesign Appendix A-4 says "LOCKED remap + grandfather"; its revision v0.5 says "isi tabel mapping ... masih open" | Consistent with the packet: policy LOCKED, table OPEN. Flagged because the status column reads as fully resolved. | Covered by §C. |
| D-5 | TRD v0.20 G-3 status "NOT APPLICABLE (conditional; re-verify)" | Card B3 asks the PM to send the vendor question. Consistent with the TRD. | Covered by §B3. |

---

## E. Summary (step 2 of the card)

### E1. Question IDs that need a PM answer

Count: **11 rows**

- A1 (OQ-R2)
- A2.a, A2.b, A2.c, A2.d, A2.e, A2.f (OQ-R3): 6 rows
- B1 (G-1), B2.a, B2.b (G-2): 3 rows
- C1 (OQ-17 table)

Subtotal: 1 + 6 + 3 + 1 = 11.

### E2. Question IDs blocked on the sibling DB sizing card

Count: **1 row**

- A3 (OQ-R4). The sizing card must run first. The orchestrator opens it. This packet does NOT create it.

### E3. Question IDs blocked on APIBayar vendor reply

Count: **1 row**

- B3 (G-3). Blocked until APIBayar answers whether it publishes fixed source IPs. The PM sends the vendor question.

### E4. Totals

- Rows needing a PM answer: 11
- Rows blocked on sizing: 1
- Rows blocked on vendor: 1
- Total rows: 13

---

## F. Acceptance checklist (self-check by the analyst)

- [x] File exists at the stamped path, with the PRE-BRIEF notice at the top.
- [x] Every question in sections A, B, C has its own answerable row or option list.
- [x] §0 lists the CLOSED items with citations (the "already answered" section).
- [x] §E states the ID lists and counts.
- [x] No PRD or TRD file was edited by this card (see the verification note in the card comment).
- [x] No DB query was run. No backend or frontend code was touched.
- [x] No implementation card was created.
