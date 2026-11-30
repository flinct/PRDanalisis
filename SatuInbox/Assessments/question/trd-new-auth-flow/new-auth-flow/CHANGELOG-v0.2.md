# CHANGELOG — new-auth-flow TRD set v0.2

- Date (Asia/Jakarta): 2026-11-05
- Task: t_b624a0ec (child of audit t_7861223a)
- Basis: `audit-prd-vs-trd-delta.md` (47 amendments, 12 files)
- Status: all TRD files remain **Draft — NOT frozen** (PRE-BRIEF governance)
- Scope: docs only. `backend/`, `frontend/`, and PRD files were not modified.

## 1. Per-file change list

| File | Version | Sections amended (what changed) | PRD source |
|---|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` (consolidated) | v0.1 → v0.2 | Header source list (now cites 00-MASTER v0.1, master diagram, index v0.1, PRD-subscription-redesign v0.2, sub-index v0.2). Revision row. §1 traceability (S1 FR-111..118, P4-N10..12, MUV/overage, add-on, span-time). §6.4.7 P4 v0.2 additions. §6.7.1a catalog additions. §6.9.1 FR-405 MUV arrears. §6.11 canvas IDs and CF-12 gap. §7.1 new collections and `durationMonths`. §8.1 MUV `visitorHash`. §8.3 MUV hot path. §10 FR-401..405 and FR-111..118 rows. §11.1 pricing LOCKED. §11 OQ table (OQ-14 closed; A-13, A-14, BC, MUV-Q, A2/A4 added). §12.1 F-8 closed, F-9..F-11, CF-12, CF-13. Appendix B items 6–8. Closing line. Tier names renamed. PRD line cites corrected (grep-verified). | `S1:76, 82, 146, 164-188`; `S4:39, 50-51`; `S6:40-44, 57-59`; `P4:73-82, 126-156, 181`; `00-MASTER §4 :150`, `§5 :161-166` |
| `phases/trd-00-foundation.md` | v0.1 → v0.2 | Header (sub-index v0.2). Revision row (added this pass). Traceability: S1, S4 (FR-405), S6 (608..610) rows. §5 X-D-MUV and X-D-SPAN rows. §7.1 indexes. §11 OQ-14 closed and OQ-NEW rows. §12.1 F-10, F-11, CF-14, CF-15. Appendix B items 6–8 (item 9 is the renumbered rate-limit item). Tier names renamed. | as above |
| `phases/trd-P1-login-session-lifecycle.md` | v0.1 → v0.2 | Revision row and version bump only. | P1 v0.1 (2026-10-29), no content delta |
| `phases/trd-P2-register-email-first.md` | v0.1 → v0.2 | Revision row and version bump. F-5 (D-P2-1 vs P5-N7) kept OPEN. | P2 v0.1, no content delta |
| `phases/trd-P3-register-member-owner-ceiling.md` | v0.1 → v0.2 | Revision row and version bump. | P3 v0.1, no content delta |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.1 → v0.2 | Header rewritten (Draft NOT frozen, P4-N1 exception per TRD §4 track 0a). §1 traceability: P4-N9 resolved (OQ-14 closed); P4-N10, P4-N11, P4-N12, S4 FR-405 display-only rows. §3.6 D5 launcher reworded. §3.8 v0.2 note. §3.9 Activate Channel, §3.10 Add-on offer, §3.11 span-time picker, §3.12 MUV disclosure (all new). §6 data model v0.2 notes. §8 tests P4-N10/N11/N12. §9 OQ closure. §10 handoff items 4–6. §10.2 locked names/prices. D-P4-1 (payment method inside APIBayar widget, no SatuInbox picker). | `P4:73-82, 126-156, 181`; `00-MASTER §4 :150` |
| `phases/trd-P5-subscription-gating.md` | v0.1 → v0.2 | Revision row. §2.5 CF-12 note (design-spec `:24-30` lists Dunning/Suspend as a rebuild candidate, conflicting with S3 FR-301..307, flagged not redesigned). §5.4 tier names. | `design-spec-subscription-inapp` v1.3 `:24-30`; S3 FR-301..307 |
| `phases/trd-P6-custom-mode-kyb.md` | v0.1 → v0.2 | Revision row. §4 note: SuperAdmin Custom Provisioning canvas `b7uvTJ` (design-spec §5, `:108`) is internal admin, not the customer KYB flow. Tier names renamed. | P6 v0.1, no content delta; design-spec v1.3 |
| `phases/trd-P7-account-recovery-email-change.md` | v0.1 → v0.2 | Revision row and version bump. | P7 v0.1, no content delta |
| `phases/trd-P8-register-via-lincah.md` | v0.1 → v0.2 | Revision row. Status remains BLOCKED on F-1 (Lincah OAuth contract). Naming line updated. | 00-MASTER §5 `:165` (F-1 still OPEN) |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.1 → v0.2 | Header rewritten (S1 v0.3, S2 v0.1, S4 v0.2, S6 v0.2). Phase map. Traceability (S1 FR-111..118, S4 FR-405, S6 FR-608..610). §2.1.6 FR-111..118 backend contract. §3.6 FR-405 MUV arrears. §5.2 FR-608..610 contract. GAP-S1c (MUV counter missing), GAP-S1d (span-time prepay discount missing in `PackagePricing`), GAP-S1e (add-on entitlements missing in `features[]`). §7 OQ table. §8.3 shared decisions (prices locked, MUV counter blocked on A-13, span-time mid-term blocked on A-14). Revision row. | `S1:76, 82, 146, 164-188`; `S4:39, 50-51`; `S6:40-44, 57-59` |
| `phases/README.md` | v0.1 → v0.2 | Phase table (statuses, S slice row, planned trd-04/09 names retired). Coverage check (per PRD file). Blockers list. Migration order (steps 7, 10, 12 amended). Change log entry. | 00-index-dependency-map; audit §4 |

## 2. Audit impact matrix → diff (the 47 amendments)

Each audit item is mapped to the diff that landed. Items marked **PARTIAL** or **OPEN** are not fully executed. They are listed in §4.

| Audit § | Amendment | Landed in | Status |
|---|---|---|---|
| §4.1 #1 | Tier names Flow/Connect/Command → Basic/Pro/Business | All 12 files (sed) | DONE. Residual generic "flow" hits: see §3 |
| §4.1 #2 | Header source list, v0.2 version and revision row | consolidated + all 11 phase files | DONE |
| §4.1 #3 | Traceability §1 rows (S1 FR-111..118, S4 FR-405, S6 FR-608..610) | consolidated §1, foundation §1, S slice, P4 §1 | DONE |
| §4.1 #4 | MUV counter entity, aggregation window, idempotency key, arrears | consolidated §6.7.1b, §6.9.1, §7.1; S slice §3.6 | DONE (A-13 dedup still OPEN) |
| §4.1 #5 | Add-on channel and akun (catalog, entitlement, billing schema) | consolidated §6.7.1a, §7.1, App B item 8; S slice §2.1.6, GAP-S1e | DONE |
| §4.1 #6 | Span-time 1/6/12 prepay, proration/credit-note | consolidated §6.7.1c, §6.9.4; S slice GAP-S1d; P4 §3.11 | PARTIAL: proration and mid-term transitions OPEN (A-14) |
| §4.1 #7 | Broadcast stays flat; MUV separate path | consolidated §6.7.1b, §8.3; OQ-NEW-BC | DONE (confirm pending, BC) |
| §4.1 #8 | P4 payment method inside APIBayar widget; no picker | P4 §3.6, D-P4-1, §6 | DONE |
| §4.1 #9 | S6 arrears vs voucher ordering, free-month referral reconcile | slice §5.3 (PROPOSED invoice assembly order, OQ-S6-5); consolidated §6.9.5; slice §5.2 (FR-608..610) | PARTIAL: the rules are cited from S6 FR-601/602/607/608. The ordering is PROPOSED (the PRD does not state it). Open as OQ-S6-5 (§4) |
| §4.1 #10 | Source list: master index, sub-index, design-spec, test-plan | consolidated header, foundation header, README coverage table | DONE |
| §4.1 #11 | Revision-history row dated 2026-11-05 in every file | all 12 files (foundation row added after its first insert failed) | DONE |
| §3.x / §4.2 | Canvas IDs and design gap (CF-12) | consolidated §6.11; P5 §2.5 | DONE (design card still needed) |
| §3.x / §4.2 | Privacy `visitorHash` HMAC | consolidated §8.1 | DONE (key rotation TBD) |
| §3.x / §4.2 | MUV counter hot path | consolidated §8.3 | DONE (benchmark pending NFR-001) |
| §3.x / §4.2 | Naming LOCKED (OQ-14 closed) | consolidated §11, §11.1; foundation §11; P4 §9; S §7 | DONE |
| §3.x / §4.2 | Appendix B locked-naming and new items | consolidated App B items 6–8; foundation App B items 6–9 | DONE |

### 2a. Code `path:line` cites re-read against source (2026-11-05)

Checked by reading the file at the cited lines. ✔ = matches the claim. Anything not on this list is UNVERIFIED (not re-checked) in the v0.2 pass.

| Cite | Claim | Result |
|---|---|---|
| `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:17-30` | Static header value compare | ✔ (lines 17-33 read; 17-30 hold the compare) |
| `backend/apps/api-gateway/src/app/payment/payment-webhook.controller.ts:21-22` | Route guarded | ✔ (`:19-23` read: `:21` `@Controller('payment-webhook')`, `:22` `@UseGuards(WebhookPaymentGuard)`; cite is correct, no drift) |
| `backend/apps/payment-service/src/app/services/wallet.service.ts:459-510` | `handleTopupWebhook` no Paid guard, update, `$inc` | ✔ (459-498 read) |
| `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:81-101` | `updateToken` `$inc`, optional session | ✔ (`:81-91` read) |
| `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:106-120` | `deductToken` `$expr` guard | ✔ |
| `backend/apps/payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` | `referenceId` unique | ✔ (`:9-13` read; the unique prop is on the `referenceId` field) |
| `backend/apps/payment-service/src/app/repositories/wallet-transaction.repository.ts` (`findByReferenceId`, `update`, `cancelPendingByCompany`) | No session-aware conditional update | ✔ (`:30-66` read) |
| `backend/libs/common/src/lib/repositories/index.ts:129-135` | `findOneAndUpdate` third arg is `userId` | ✔ |
| `backend/libs/common/src/lib/enums/index.ts:1399-1404` | `ApibayarPaymentStatusEnum` | ✔ (`:1397-1405` read) |
| `backend/apps/payment-service/src/app/services/payment.service.ts:306-307`, `:352-353` | Mongo transactions in use | ✔ (`:304-308`, `:350-353` read) |
| `backend/apps/payment-service/src/app/services/payment.service.ts:500`, `:520-526`, `:525` | `requestPaymentBill`, Pending create | ✔ (`:498-527` read) |
| `backend/apps/payment-service/src/app/services/payment.service.ts:586-589` (`!== COMPLETED`) | Zero-amount idempotency | ✔ (`:586-589` read) |
| `backend/apps/payment-service/src/app/services/payment.service.ts:720-731` | Billing webhook idempotency and reminder cancel | ✔ (`:720-731` read; the `!== COMPLETED` guard is at `:723`) |
| `backend/apps/payment-service/src/app/services/payment.service.ts:775-789` | Renewal branch | ✔ (`:775-789` read) |
| `backend/apps/payment-service/src/app/services/wallet.service.ts:162-165` | `cancelPendingByCompany` call | ✔ (the call is at `:164`) |
| `backend/apps/payment-service/src/app/services/quota-usage.service.ts:283-296` | Carry-over excludes BROADCAST | ✔ (`:281-297` read) |
| `backend/apps/payment-service/src/app/services/quota-usage.service.ts:426-428` | BROADCAST anchor to `startDate` | ✔ (`:424-429` read; `:426` is the `if`, `:427-428` the two assignments; cite correct, no drift) |
| `backend/apps/payment-service/src/app/processors/broadcast-reset.processor.ts:177` | Next reset +1 month | ✔ (`:175-178` read) |

Not re-read this pass: every other code `path:line` in the TRD set (about 150 distinct cite strings across the 12 files, including `wallet.service.ts:459-510` beyond line 498, and all auth-service, people-service, company-service, and frontend cites). They are UNVERIFIED (not re-checked) and must not be read as verified. The consolidated TRD and phase files carry that legend.


## 3. Tier-name grep (acceptance)

Command: `grep -rn "Flow\|Connect\|Command" trd/new-auth-flow/ --include=*.md` (excluding the audit file).

Remaining hits are **not** tier names. They are listed so they can be checked:

- `phases/README.md:3`, `trd-00-foundation.md:4`, `trd-P2…:4`, `trd-P4…:4`, `trd-P8…:4`, consolidated `:3` — "New Auth Flow" (feature name). Kept.
- `trd-P2…:73` "2. Flow and states"; `trd-P2…:240` "Flow A token invalid in flow B" — generic (auth flow A/B). Kept.
- `trd-P6…:85` "3.1 Flow and entry gate"; `trd-P6…:233` "Flow: §3.1" — generic. Kept.
- Consolidated `:393` "6.2.1 Flow and states"; `:708` "6.6.1 Flow" — generic. Kept.
- `trd-00-foundation.md:572` (CF-15) and consolidated `:18`, `:1291` (CF-13) — these are **intentional historical references** that name the old tier names to record the rename. Kept on purpose.

Ambiguity flag: none in tier context. Every subscription-tier hit was renamed.

## 4. Review status

### 4a. Round-2 review items (reviewer comment on t_b624a0ec, 2026-11-05 14:11)

| # | Requested change | Status | Where |
|---|---|---|---|
| 1 | S6 referral reconcile rule (audit §4.1 #9) | PARTIAL. The concrete ordering is written as a PROPOSED rule. The PRD does not state the ordering, so it is not PRD-sourced. Opened as OQ-S6-5 for PM | slice §5.3; consolidated §6.9.5; §11 OQ-S6-5 |
| 2 | Re-draw P4 §3.8 sequence diagram to include P4-N10, N11, N12 | DONE | P4 §3.8 |
| 3 | Re-read and fix P4 §3.11 and §3.12 against §3.6 and D-P4-1 | DONE (read in full; no contradiction with §3.6 or D-P4-1) | P4 §3.6, §3.11, §3.12 |
| 4 | FR-402 duplicate in consolidated §10 (one row) | DONE. FR-402 has one §10 row; the P4-N1 row cross-refers it. FR-606 duplicate also narrowed (FR-601..605 and FR-607 in one row; FR-606 in its own extension row) | consolidated §1 and §10 |
| 5 | Verify code cites or tag UNVERIFIED | PARTIAL. 18 table rows (several with a line range) were re-read against source (§2a). The `callApiBayar` cite marked ✔ without a confirmed file is now UNVERIFIED. The remaining cites carry a file-level legend, not per-cite tags | §2a; consolidated and P4 headers |
| 6 | Update CHANGELOG §2/§4 to match | DONE (this file) | this file |

### 4b. Known gaps (honest list)

1. **FR exactly-once check.** Done by grep of the consolidated §10 window only, not a full table parse. FR-402 and FR-606 were each duplicated and are now single rows. No other duplicate found by that check.
2. **Line citations.** 555 code `path:line` cites were tagged per-cite `[UNVERIFIED (not re-checked)]` by one scripted run of `tag_cites.pl` (human decision D1, 2026-11-05). Dry run counted 555 and the apply matched. Only the cites in §2a (18 rows) and P4 §2 `gateway.service.ts:33` were actually re-read and carry no tag. Every other cite is tagged, so none reads as verified. Scope: `trd/new-auth-flow/` only. Backup of the pre-tag state is in the tech-analist-coder scratch folder (`backup-pre-tag/`).
3. **S6 referral reconcile** (audit §4.1 #9): the ordering is PROPOSED, not PRD-sourced. It stays open as OQ-S6-5 until PM answers.
4. **P4-N10 activation endpoint owner** is not fixed by S1 FR-116. Open in P4 §9 and §10.1 item 7.
5. **Non-TRD artefacts** (`diagram/`, `prd/`, `summary/`) were not touched, per scope.
6. **Python execution blocked** in this session. All checks were grep, sed and read based. No script-based verification ran.

### 4c. Blockers and open items carried forward (not resolved here)

Blockers (PRD still OPEN): F-1 Lincah OAuth contract, F-2 APIBayar inquiry, F-4 APIBayar HMAC. Dated 2026-11-05.

F-5 (D-P2-1 vs P5-N7) is DECIDED 2026-11-05 (D2, human): gate first. See §4e.

Open from the PRD: A-13 MUV unique-visitor dedup (blocker for FR-111/112 money path), A-14 span-time on upgrade/downgrade/cancel (blocker), BC broadcast flat vs quota (CONFIRM PM), MUV-Q Basic 300 vs free 300 (CONFIRM PM), A2 max member 100 and A4 channel start WA Web+1 (CONFIRM PM, `S1:184-188`).

New in this round: OQ-S6-5 invoice assembly order (PROPOSED, no PRD source); P4-N10 activation endpoint owner (open).

### 4d. Acceptance checks

1. **FR exactly-once in consolidated §10.** Checked 2026-11-05 by reading §10 (lines 1091–1212) against the PRD FR ids (S1 `S1-package-catalog.md` FR-101..120, S4 `S4-money-path.md` FR-401..405, S6 `S6-billing-contract.md` FR-601..610). Result:

| FR set | §10 row(s) | Count | Result |
|---|---|---|---|
| S4 FR-401 | L1180 | 1 | OK |
| S4 FR-402 | L1181 (P4-N1 row L1130 is a cross-reference only) | 1 | OK (deduped in v0.2 round 3) |
| S4 FR-403 | L1182 | 1 | OK |
| S4 FR-404 | L1183 | 1 | OK |
| S4 FR-405 | L1185 | 1 | OK |
| S1 FR-101..106, FR-108..110 | L1169 (combined row) | 1 | OK. Edited this pass: was "FR-101..110" and overlapped FR-107 |
| S1 FR-107 | L1194 | 1 | OK. Duplicate removed this pass (was also in the L1169 range) |
| S1 FR-111 | L1186 | 1 | OK |
| S1 FR-112 | L1187 | 1 | OK |
| S1 FR-113 | L1188 | 1 | OK |
| S1 FR-114 | L1189 | 1 | OK |
| S1 FR-115 | L1190 | 1 | OK |
| S1 FR-116 | L1191 | 1 | OK |
| S1 FR-117 | L1192 | 1 | OK |
| S1 FR-118 | L1193 | 1 | OK |
| S1 FR-119 | none | 0 | GAP: no FR-119 exists in `S1-package-catalog.md` (grep 2026-11-05). The "FR-101..120" range has a hole. Flag to PM; not invented here |
| S1 FR-120 | L1170 | 1 | OK |
| S6 FR-601..605, FR-607 | L1198 (combined row) | 1 | OK |
| S6 FR-606 | L1199 (own extension row) | 1 | OK |
| S6 FR-608 | L1200 | 1 | OK |
| S6 FR-609 | L1201 | 1 | OK |
| S6 FR-610 | L1202 | 1 | OK |

Scope note: this checks §10 rows only. Coverage in §1 traceability is not part of this table. The S1 FR-119 gap is a PRD question, not a TRD defect.
2. **Tier-name grep.** See §3. Two intentional history rows (CF-13, CF-15) contain the old names. Flagged.
3. **Audit impact matrix.** §2 maps each audit §4.1 row to its diff. Rows #6 and #9 are PARTIAL (A-14 and OQ-S6-5).
4. **Draft status.** All 12 files remain `Draft — NOT frozen`.

### 4e. Human decisions applied (2026-11-05, Clarify answers recorded on card t_b624a0ec)

| Decision | Ruling | Where applied | PRD source |
|---|---|---|---|
| D1 per-cite UNVERIFIED tags | One scripted run of `tag_cites.pl`, dry run first, scope `trd/new-auth-flow/` only | 555 cites tagged across 12 TRD files (CHANGELOG and README: 0). See §4b item 2 | Card rule (cite verification) |
| D2 F-5 gate first | P2-N9 (non-custom skip approval) ships only after P5-N7 (never-subscribed gate) has landed, behind a feature flag. F-5 status is DECIDED (ship order) | Consolidated §6.2.1 / §10 P2-N9 / §11 OQ-5 / §12.2 F-5 / §12.1 CF-2 / §1 ship order; P2 §Handoff item 7 and §11 OQ-5; P5 §5 Handoff and §11; P8 §11 and release gate | Card decision; P5-N7 |
| D3 OQ-8 dunning | PRD dunning governs: reminder H-3/H-0, past_due at due date, suspended +7, terminated +30, +14 in the PRD. The +10-day grace (R5-1) is retired as the target and logged as a migration item (not a TRD decision) | Consolidated §6.5 route-lock and §6.5.4 / §11 OQ-8, OQ-22, OQ-22a (new) / §12.1 CF-4; P5 §2.5 route-lock, §2.5.4 and §11 OQ-8 and OQ-22; S slice §7 OQ-S3-link. The S slice has no standalone S3 section, so the decision is recorded in its §7 and in the consolidated and P5 files | S3 FR-302 `subscribtion-new/S3-lifecycle.md:57`; A-8 `:109` |
| D4 OQ-S6-1 quota anchor | PRD wins: BROADCAST and MUV reset 00:00 WIB on the 1st. Code anniversary anchor is a migration item (S5/S6), not kept as the target | Consolidated §6.9.2 and §12.1 CF-S6 reference; S slice §5.1 CF-S6 row, §7 OQ-S6-1, §6 (FR-606 ext row), §8.1 item 11 | S6 FR-606 `subscribtion-new/S6-billing-contract.md:40`, AC-6 |

Stale references fixed in the same pass: consolidated §10 FR-302 and FR-307 (were Open; now Decided D3) and D-P2-1 in §10; foundation §11 OQ-5, OQ-8, OQ-22, §12.1 CF-4, §12.2 F-5; P8 §11 OQ-5 and §10 release gate; README blockers and migration batch 1.

Not changed: F-1, F-2, F-4 (still open). OQ-S6-5 (invoice assembly ordering, PROPOSED). Status stays Draft NOT frozen in all 12 files.

New open items created by the decisions: **OQ-22a** (S3 FR-302 +14 offset trigger is not defined in the PRD). Ask PM before the backend cards set `payment.dunning.*` defaults.

## 5. Revision-history rows (per file)

| File | v0.2 row present |
|---|---|
| consolidated | yes |
| foundation | yes (added this pass) |
| P1, P2, P3, P4, P5, P6, P7, P8, S | yes |
| README | change log entry (not a revision table) |
