# §6 Bulk Ticket Operations & Grouping — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§6** — §6.1 Bulk Ticket Update (P0), §6.2 Bulk 3PL Feedback (P0), §6.3 Configurable Ticket Grouping (P1).
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` + FE `omnichannel-satuinbox-fe` branch `data-cy` (2026-10-14).
> **Verdict §6:** **§6.2 Bulk 3PL Feedback = reuse-ready (full-stack).** **§6.1 Bulk Ticket Update = greenfield P0** (bulk existing = operasi diskret snooze/tags/resolve/message, BUKAN generic field update; Select-All-Matching-Filter tidak ada). **§6.3 Grouping = FE-only P1** (BE relation-label index ada).

---

## 0. Peta cepat §6

| Sub | Prioritas | Verdict | Effort |
|---|---|---|---|
| §6.1 Bulk Ticket Update (field) | P0 | 🔴 greenfield (+ Select All Matching Filter) | 6-8d |
| §6.2 Bulk 3PL Feedback | P0 | ✅ reuse full-stack | ~1-2d (verify/wiring) |
| §6.3 Configurable Grouping | P1 | 🟡 FE-only (BE ready) | 3-4d |

---

## 1. §6.1 — Bulk Ticket Update  🔴 greenfield P0

### Current State (verified)
Bulk ops existing di `ticket.service.ts` = **operasi diskret, bukan generic field-update**:
- `bulkSnoozeTickets` / `bulkUnsnoozeTickets`
- `bulkAddTicketTags` / `bulkRemoveTicketTags`
- `bulkResolveTickets`
- `bulkMessage` (bulk reply, via §6.2)
- `bulkApplyRelationLabel` / `bulkUnlinkRelationLabel`

Infra pendukung ✅:
- `BulkOperationResponse` (success/failed) + bulk-job constant (ErrorServiceType/ErrorSource enum) → **partial success + error reason** ada.
- `bulk-job.schema`: `totalCount`/`processedCount`/`successCount`/`failedCount` + `BulkJobStatusEnum` (QUEUED...) + idempotency key → **async job infra** ada.
- `TICKET_BULK_LIMIT = 100` (cap current, explicit ticketIds array).

### Gap vs PDF §6.1
| Req PDF | Status | Verdict |
|---|---|---|
| Bulk update **Standard Fields + Custom Attributes** (value set) | **`bulkUpdate`/`bulkUpdateTicket` = 0 hits** — tak ada generic field update | 🔴 **new P0** |
| Field types: Selection/Text/Date/Image/Gallery/File | per-type validation butuh engine baru (per Ticket Type) | 🔴 **new** |
| **Select All Matching Filter** (termasuk seluruh pagination) | **0 hits** — bulk existing = explicit ticketIds (max 100) | 🔴 **new** (resolve filter→id set server-side) |
| Manual multi-select + Select All | multi-select existing; "all matching filter" belum | 🟡/🔴 |
| Confirmation jumlah sebelum submit | FE count display (tambah) | 🟡 FE |
| Field-level permission + read-only config | `isReadonly` kosmetik (§4.2A); bulk harus **tolak Custom Properties** | 🔴 (= §4.2A G4-2 guard) |
| Partial success / skipped / failed + per-row reason | `BulkOperationResponse` + bulk-job error enum ✅ | ✅ reuse |
| Audit log + webhook per ticket berubah | bulk existing emit? (verify TICKET_UPDATED per row) | 🟡 verify |
| Large selection → async bulk job | bulk-job infra ✅ | ✅ reuse |
| File/Gallery: append vs replace behavior | tak terdefinisi | 🔴 **new** (behavior decision) |

### Analisa inti §6.1
Dua pekerjaan greenfield:
1. **Generic bulk field-update engine** — terima ticketIds + field updates, validasi per Ticket Type (customAttributes schema beda per type), partial-success. v1.0 assessment batasi **same-ticket-type** untuk V1 (cross-type deferred). Append/replace untuk File/Gallery harus ditentukan.
2. **Select All Matching Filter** — resolve filter query → id set di server (bukan kirim ratusan id dari FE), lalu async job. Butuh perhatian perf (zero-tolerance) + cap. Harus **exclude read-only Custom Properties** (§4.2A).

Infra reuse: bulk-job async, BulkOperationResponse partial-success, error enum per-row, idempotency.

---

## 2. §6.2 — Bulk 3PL Feedback  ✅ reuse full-stack

### Current State (verified)
`bulk-reply.service.ts` = full pipeline:
- `fetchAndParseFile` → `parseSpreadsheetBufferToJson` (XLSX parse via `fileUrlFetcherService.fetchXlsxFile`).
- `categorizeRows` → `{validRows, invalidRows}`.
- `BulkJobIdentifierTypeEnum` = map row ke **ticketNumber ATAU configured custom field** (identifier).
- `BulkJobRowStatusEnum` per-row status + `bulk-job-row.schema`.
- Idempotency (`checkIdempotency`), report (bulk-reply-report.service).
- Open API: `POST /open-api/ticket/bulk/message` (`bulk-reply.open.controller.ts`).

### Gap vs PDF §6.2
| Req PDF | Status | Verdict |
|---|---|---|
| 3PL balas via Ticket Message Room | `POST /:id/message` ✅ (§4.3) | ✅ |
| Existing spreadsheet/bulk reply untuk banyak ticket | `bulk-reply.service` full ✅ | ✅ reuse |
| Row → Ticket ID atau unique external case reference | `BulkJobIdentifierTypeEnum` (ticketNumber/customField) ✅; **external_case_id sebagai identifier** = butuh §4.2A | ✅/🟡 |
| Valid rows → message pada ticket tepat | validRows processing ✅ | ✅ |
| Invalid/ambiguous tak ubah ticket lain | categorizeRows + per-row status ✅ | ✅ |
| Success/failed report | bulk-reply-report ✅ | ✅ |
| Lincah terima event + next action | MESSAGE_CREATED webhook ✅ (§5) | ✅ |

**§6.2 verdict:** **reuse-ready penuh.** Satu catatan: jika identifier = `external_case_id` (bukan ticketNumber/custom field existing), butuh §4.2A Custom Properties dulu agar bisa jadi lookup key. Dengan ticketNumber = langsung jalan.

**Catatan PDF:** Bulk Reply (tambah pesan) ≠ Bulk Update (ubah field) — **dua operasi berbeda, keduanya harus tetap tersedia.** §6.2 ada, §6.1 belum.

---

## 3. §6.3 — Configurable Ticket Grouping  🟡 FE-only P1

### Current State (verified)
- **BE:** `relationLabels[]` + index `relationLabels.labelKey` (§3) → grouping by label-key **BE-ready**.
- **FE:** group-by dropdown di ticket list = **0 hits** (`groupBy`/`grouping` tak ada di `ticketing` components).

### Gap vs PDF §6.3
| Req PDF | Status | Verdict |
|---|---|---|
| Grouping by Custom Properties (client/store/partner/awb/issue_type/workflow_stage/action_required_by) | BE relation-label index ada; grouping by **Custom Properties** (bukan label) butuh §4.2A indexed | 🟡/🔴 (dep §4.2A untuk group by Custom Prop) |
| FE group-by UI | tidak ada | 🟡 **FE new** |
| Basic search/filter tetap P0 | search/filter/status existing ✅ (§3) | ✅ |
| Grouping tak hardcoded untuk Lincah | configurable by property key | 🟡 (generic design) |

**§6.3 verdict:** P1, FE-only kalau grouping by relation-label (BE ready). Kalau grouping by **Custom Properties** (sesuai PDF: client/store/partner/awb/workflow_stage) → butuh §4.2A Custom Properties indexed dulu. Prioritas P1 (sesuai PDF) — tidak blocker MVP.

---

## 4. Gap Summary §6

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G6-1 | Generic bulk field-update engine (Standard + Custom Attributes, per-type validation) | 🔴 P0 | new | — |
| G6-2 | Select All Matching Filter (resolve filter→id server-side, async, cap, perf) | 🔴 P0 | new | — |
| G6-3 | Bulk update **tolak read-only Custom Properties** (guard) | 🔴 P0 | new | §4.2A G4-2 |
| G6-4 | File/Gallery append vs replace behavior (bulk) | 🟡 P0 | decision | — |
| G6-5 | Verify bulk update emit TICKET_UPDATED + audit per row | 🟡 | verify | §5 |
| G6-6 | §6.2 external_case_id sebagai bulk-reply identifier | 🟡 | ext | §4.2A |
| G6-7 | §6.3 FE group-by UI | 🟡 P1 | FE new | relation-label (ada) / §4.2A (jika by Custom Prop) |

**Reuse-ready:** §6.2 bulk reply full pipeline (XLSX parse, row categorize, identifier mapping, per-row status, report, idempotency, Open API), bulk-job async infra, BulkOperationResponse partial-success + error enum, discrete bulk ops (snooze/tags/resolve), relation-label grouping index (BE).

---

## 5. Catatan arsitektur §6

1. **§6.1 ≠ bulk ops existing.** Jangan asumsikan "sudah ada bulk" = §6.1 done. Existing = operasi diskret (snooze/tags/resolve/message), bukan **generic field update dengan field-type validation**. Itu engine baru.
2. **Select All Matching Filter = perf-sensitive.** Resolve filter→id set di server (jangan kirim ribuan id dari FE). Async job + cap. Zero-tolerance perf → gunakan filter query existing (sama dengan ticket list) + batch.
3. **§6.1 guard Custom Properties** = sama dengan §4.2A G4-2. Bulk UI harus tolak edit read-only Custom Properties. Satu guard, dua entry point (single edit + bulk).
4. **§6.2 vs §6.1 beda operasi** — PDF tegaskan keduanya tetap ada. §6.2 reuse, §6.1 build.

---

## 6. Open Questions §6

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-6a | Bulk update: same-ticket-type only (V1, seperti v1.0) atau cross-type? (cross-type = validasi per-type kompleks) | PM + BE |
| OQ-6b | Select All Matching Filter: cap maksimal (ribuan?)? sinkron dgn TICKET_BULK_LIMIT=100 atau cap baru untuk async? | PM + BE + DevOps |
| OQ-6c | File/Gallery bulk: append atau replace? konsisten dgn single-edit behavior? | PM |
| OQ-6d | §6.3 grouping by relation-label (BE ready) atau by Custom Properties (butuh §4.2A)? | PM |
| OQ-6e | Bulk update read-only Custom Properties: skip diam-diam atau error row? (sinkron OQ-4c) | BE |

---

## 7. Files Referenced

| File | Checked |
|---|---|
| `apps/ticket-service/src/app/services/ticket.service.ts:2862,2918,3088,3128,3204,4496` | bulkSnooze/Unsnooze/AddTags/RemoveTags/Resolve/ApplyRelationLabel — no generic bulkUpdate |
| `apps/ticket-service/src/app/schemas/bulk-job.schema.ts` | totalCount/processed/success/failedCount + BulkJobStatusEnum + idempotency |
| `apps/ticket-service/src/app/constants/bulk-job.constant.ts` | ErrorServiceType/ErrorSource enum (per-row error reason) |
| `apps/ticket-service/src/app/services/bulk-reply.service.ts` | parseSpreadsheetBufferToJson, categorizeRows, BulkJobIdentifierTypeEnum, per-row status, idempotency |
| `apps/api-gateway/src/app/ticket/bulk-reply.open.controller.ts` | POST /open-api/ticket/bulk/message |
| `libs/common/src/lib/constants/base.constant.ts:163` | TICKET_BULK_LIMIT = 100 |
| grep `bulkUpdate`/`selectAllMatching` (BE+FE) | 0 hits — §6.1 greenfield |
| FE `components/molecules/ticketing/*` | no group-by UI, no select-all-matching |
