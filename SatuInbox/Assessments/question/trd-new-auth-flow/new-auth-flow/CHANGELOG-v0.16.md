# CHANGELOG — new-auth-flow TRD set v0.16

- Date (Asia/Jakarta): 2026-11-09
- Task: t_9672a865 (close OQ-S5-2 / OQ-A4, over-quota reconcile at migration; docs only)
- Basis: human rulings dated 2026-11-09. Each ruling is recorded as given. Two points the ruling did not state were recorded as **DERIVED** at v0.16. Both were confirmed as PM rulings on 2026-11-09 (see `CHANGELOG-v0.17.md`).
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). The PRD suite is PRE-BRIEF. No implementation card may be cut from this TRD, this card included. Docs only. No change to `backend/`, `frontend/` or `prd/`.
- Not touched: OQ-17, OQ-S6-5, OQ-6, OQ-R1/RI-4 and everything closed in v0.10 to v0.15 (not reopened); OQ-R2/R3/R4, OQ-S4-2, OQ-S5-1, OQ-S2-2 (still OPEN); security findings F-01..F-20 (status unchanged, residuals R-1..R-5 are implementation-time); `[UNVERIFIED (not re-checked)]` markers (R-1); vendor blockers F-1, F-2, F-4 (still BLOCKED).

## 1. Ruling: OQ-S5-2 / OQ-A4 CLOSED

Scope: a tenant whose CURRENT usage exceeds the quota of its remapped package (OQ-17 remap + grandfather).

| # | Ruling | Where it is in the TRD |
|---|---|---|
| a | Grace window: **14 days**. The tenant keeps working. It mirrors the dunning grace (S3 FR-302 / A-8), so there is ONE grace number. Config, not hardcoded: **`payment.dunning.graceDays`** (default 14), read via ConfigService. | S §4.5 a; consolidated §7.4 |
| b | Warning notices at **H-3 and H-0** before grace expiry (same offsets as dunning). Reuses the existing reminder emission (`EventTypeEnum.SUBSCRIPTION_REMINDER_SCHEDULE`). | S §4.5 b |
| c | At grace expiry, if still over quota: block **identical to `suspended` / D-P5-1**. The owner logs in, routed to `/settings/subscriptions/*` (OQ-6), plus logout. Members are force-logged-out and blocked. **No new access state:** the record moves to `suspended`, so P5 has one gate path. | S §4.5 c; P5 §2.5.1; consolidated §7.4 |
| d | The excess is charged **manually, outside the app**. No pricing engine, no auto line item. | S §4.5 d |
| e | The charge is a **normal invoice whose record is injected by hand**: a `billing_cycles` row (`billing-cycles.schema.ts:54`), same shape as a still-subscribed tenant's cycle, with its status set by hand. It is not a new collection and not a side-channel flag. | S §4.5 e; consolidated §7.4 |
| f | On resubscribe, the unpaid invoice is **included** and the owner is **notified**. Check location: in `createSubscription` (`subscription.service.ts:140`), **before** `cancelPendingRecords` (`:1259`). Today that sweep flips every PENDING `billing_cycles` row to FAILED (`:1301-1314`), which would silently void the debt. Debt rows are read, excluded from the sweep, and carried as an arrears line (S §5.3 step 3). A flag on `CreateSubscriptionResponse` drives the notice (proto-first, then `npm run generate-proto-types`). The notice is in the `billing` i18n namespace. EN: "You still have an unpaid invoice from your previous subscription. It has been added to this invoice." ID: "Anda masih memiliki tagihan yang belum dibayar dari langganan sebelumnya. Tagihan tersebut telah ditambahkan ke tagihan ini." | S §4.5 f, §8.1 item 10a, §8.2 item 7; P4 §3; consolidated §6.9.5 |
| g | **Vouchers never reduce it** (OQ-S6-5 extended). The assembly order is unchanged: referral credit, carried arrears, voucher, PPN, grand-total guard. | S §4.5 g, §5.3 step 3; consolidated §6.9.5 |

Cross-references recorded on the closed rows: OQ-17, OQ-S6-5, OQ-6, D-P5-1.

### 1.1 Fresh start vs debt (reconciled, both rules kept)

- **Fresh start governs the SUBSCRIPTION (unchanged, PM LOCKED 2026-11-06).** A new subscription record is created. The old record is not reactivated. There is no proration and no carry-over of unused time or benefits.
- **Fresh start does NOT forgive DEBT (human ruling 2026-11-09).** Unpaid invoices from the previous subscription survive and are included in the new invoice.
- The wording used in the TRD: *"no carry-over" refers to subscription time and benefits, not to outstanding invoices.*
- Written in full at consolidated §6.5.4 (new paragraph; the original sentence is qualified inline) and P5 §2.5.1 (new paragraph). The other "fresh start" and "carry-over" mentions are qualified inline or point to one of those two sections: consolidated §3.3 flowchart, §6.5.3 state diagram, §8.2 RBAC row, §11.3 RI-1, RI-3 and OQ-R1, Appendix B item 14, and revision rows v0.9/v0.10; foundation §3.3 flowchart; P5 §2.5 diagram and the v0.7 row; P4 §3 and the v0.9 row; README v0.9 entry.

### 1.2 Design additions made by the TRD (not rulings; the engineering lead may change them)

- `subscriptions.overQuotaGraceEndsAt` (Date, nullable). It is written at the S5 apply step for tenants the dry-run reports as over quota. The expiry check is scheduled on the existing `PAYMENT_SUBSCRIPTION_EXPIRY` delayed queue. No new queue is added.
- If usage is back within quota at expiry, the field is cleared and nothing else happens.
- Debt vs abandoned draft: an abandoned PENDING draft (its subscription never activated) is still swept to FAILED as today. Hand-injected rows and unpaid rows for service already rendered are kept. **The marker field is open: new S-slice OQ-S5-3.**
- Index table rows added (consolidated §7.1): the `subscriptions` field, the `billing_cycles` debt marker, and the manual-invoice audit (PM ruling 2026-11-09; was DERIVED at v0.16).
- Tests: S §4.4 item 4 (six cases); consolidated §9.9 and the §10 FR-501..506 row.

## 3. Files and versions

| File | From | To |
|---|---|---|
| `trd-new-auth-flow-subscription-registration.md` (consolidated) | v0.15 | v0.16 |
| `phases/trd-00-foundation.md` | v0.15 | v0.16 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.12 (header said v0.11) | v0.13 |
| `phases/trd-P5-subscription-gating.md` | v0.9 | v0.10 |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.12 | v0.13 |
| `phases/README.md` | index | index (versions, v0.16 entry, v0.9 entry qualified) |
| `CHANGELOG-v0.16.md` | — | new |

Drift fixed: the S-slice header `**Version**` line still said v0.11 after v0.12. It now reads v0.13.

## 4. Verification (run over `trd/new-auth-flow/`, excluding CHANGELOG, review and audit files)

- **`fresh start`**: every occurrence in TRD text now has the debt qualifier on the same line or points to consolidated §6.5.4 or P5 §2.5.1. A grep for lines with "fresh start" but no `debt|unpaid|invoice|outstanding|§6.5.4|§2.5.1` returns 0 lines.
- **Bare `carry-over` in a suspend, reactivate or fresh-start context**: 0 lines without the qualifier.
- **`OQ-S5-2`, `OQ-A4`**: no row lists them as open. They are CLOSED in consolidated §11.1, foundation §11.1 and S §7. The other mentions are the injection RBAC rows (PM rulings 2026-11-09, see v0.17) and the §9.9 test note.
- **`/subscription` in new text**: none. New text uses `/settings/subscriptions/*`. The one bare `/subscription` in a paragraph this card edited (consolidated §6.5.4) was changed to `/settings/subscriptions/*`. Older bare mentions elsewhere stay under Appendix B item 10 (v0.13), which says to read `/subscription` as that route.
- **Status agreement**: consolidated §11.1, S §7 and foundation §11.1 give the same ruling, the same cross-references and the same DERIVED note. P5 §2.5.1 and consolidated §6.5.4 state the same fresh-start split. P4 §3 agrees.
- **Line endings**: each touched file keeps its original line endings (CRLF for consolidated, foundation, S, P5 and README; LF for P4). README went through `sed` and was converted back with `unix2dos`.
- **Out of scope untouched**: no file in `prd/` is newer than the v0.15 changelog. Earlier `CHANGELOG-v0.*.md`, `review-*.md` and `audit-prd-vs-trd-delta.md` keep their earlier modification times. `backend/` and `frontend/` were only read; their existing uncommitted changes are not from this card.

## 5. PRD follow-ups for the PM (`prd/` out of scope)

- The S5 PRD A-4 / FR-505 wording ("grace vs grandfather quota") should record the ruling: 14-day grace, then the `suspended` block, a manual invoice, inclusion on resubscribe, and no voucher reduction.
- The S3 / FR-303 "fresh start" wording should add: fresh start does not forgive unpaid invoices.
- OQ-6 route (`/subscription` → `/settings/subscriptions/*`) is still pending PRD-side (carried from CHANGELOG-v0.13 and v0.15).

## 6. Open after v0.16

- New: **OQ-S5-3**, the debt-vs-abandoned-draft marker on `billing_cycles` (implementation detail).
- ~~PM confirm: the two DERIVED points~~ resolved 2026-11-09 (PM rulings; see `CHANGELOG-v0.17.md`).
- Unchanged: OQ-S5-1, OQ-S2-2, OQ-S4-2, OQ-R2/R3/R4, F-1/F-2/F-4.
