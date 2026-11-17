# PRD — 3A: Bulk Ticket Field Update (+ Select All Matching Filter)

| Field | Value |
|---|---|
| **WP** | 4442 (3A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-6a..6e)** |
| **Mode** | Standard PRD (new endpoint + async bulk job) |
| **Iteration** | 2 (Contact & Operational Scale) |
| **AC Covered** | AC-39, AC-40, AC-41 |
| **Gap IDs** | G6-1, G6-2, G6-3, G6-4, G6-5 (s6-bulk-operations-breakdown) |
| **Depends** | 11A (4862 — guard read-only, AC-41) |
| **Source** | PRD Lincah V2 §6.1 (line 300-329), AC-39/40/41; Assessment `section-breakdown/s6-bulk-operations-breakdown.md` §1 |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Depends 11A (4862) untuk guard read-only — AC-41. |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 7, FR→AC, current-state file:line, Open Questions (same-type/cap/append-replace). Status → Draft (OQ belum lock). |

## 2. Overview
Agent ubah banyak ticket sekaligus (ubah FIELD, bukan kirim pesan). Contoh: pilih 200 ticket hasil filter → ubah status/assignee/custom attribute dalam satu aksi. Bulk existing hanya operasi diskret (snooze/tags/resolve/reply) — belum ada bulk FIELD UPDATE.

## 3. Current State (code-verified v2.7.0 / branch `master`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Bulk ops existing = diskret | ✅ (bukan field-update) | `ticket.service.ts:2862,2918,3088,3128,3204` — `bulkSnooze/Unsnooze/AddTags/RemoveTags/Resolve`; `:4496` `bulkApplyRelationLabel`. **Tak ada `bulkUpdate`/generic field update** (grep `bulkUpdate`/`selectAllMatching` = 0 hits) |
| Async job infra | ✅ reuse | `bulk-job.schema.ts` — `totalCount/processedCount/successCount/failedCount` + `BulkJobStatusEnum` (QUEUED...) + idempotency key |
| Partial-success + error reason | ✅ reuse | `BulkOperationResponse` (success/failed) + `bulk-job.constant.ts` ErrorServiceType/ErrorSource enum (per-row reason) |
| Bulk limit | ⚠️ cap 100 explicit | `TICKET_BULK_LIMIT = 100` (`libs/common/.../base.constant.ts:163`) — bulk existing = explicit ticketIds array, bukan Select-All-Matching-Filter |
| Select All Matching Filter | 🔴 TIDAK ADA | 0 hits — bulk existing kirim explicit id dari FE (max 100). Resolve filter→id set server-side = greenfield |
| Read-only guard custom attr | 🔴 belum berfungsi | `isReadonly` kosmetik (casing bug) — 11A (4862) harus fix dulu agar AC-41 terpenuhi |
| Bulk update emit webhook/audit | 🟡 verify | bulk existing emit TICKET_UPDATED per row? perlu verify (G6-5) |

## 4. Scope (§6.1, line 304-329)
### In Scope
1. Seleksi: manual multi-select, Select All, **Select All Matching Filter** (seluruh halaman pagination), konfirmasi jumlah sebelum submit.
2. Field didukung: Selection/Dropdown, Text, Date, Image, Gallery (multiple image), File.
3. Update ikut field-level permission + read-only config (Custom Properties read-only TETAP tak bisa diubah — AC-41, guard 11A).
4. Partial success / skipped / failed per ticket + error reason.
5. Tiap ticket berubah → audit log + webhook.
6. Seleksi besar → async bulk job.
7. File/Gallery: tentukan perilaku append vs replace.

### Out of Scope
- Bulk kirim pesan (existing reply).
- Perubahan operasi bulk existing.

## 5. Functional Requirements
**FR-001 — Endpoint bulk field update (P0 · AC-40).** `POST /open-api/ticket/bulk-update` terpisah. AC: update 200 ticket → status per-ticket (success/skipped/failed). Field didukung: Selection/Dropdown, Text, Date, Image, Gallery, File (validasi per Ticket Type).
**FR-002 — Select All Matching Filter (P0 · AC-39).** Resolve filter query → id set server-side (bukan kirim ratusan id dari FE); konfirmasi jumlah sebelum submit. AC: pilih seluruh hasil filter lintas pagination + konfirmasi count.
**FR-003 — Guard read-only (P0, AC-41).** AC: custom attr read-only (11A) → di-skip dengan reason, tak terubah (API-only). Satu guard, dua entry point (single-edit + bulk).
**FR-004 — Audit + webhook per ticket (P0 · AC-40).** AC: tiap perubahan tercatat audit + emit TICKET_UPDATED webhook (8A).
**FR-005 — Async bulk job (P0).** AC: seleksi besar diproses async; progress/partial result terbaca (reuse bulk-job infra).

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 7)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-39 | Select All Matching Filter pada 200 ticket lintas pagination + count sebelum update | FR-002 | 🔴 greenfield |
| AC-40 | Bulk update Standard Fields/Custom Attr (semua field type) + audit + webhook | FR-001, FR-004 | 🔴 greenfield |
| AC-41 | Agent coba ubah read-only Custom Properties via Bulk → ditolak / API-only | FR-003 (dep 11A) | 🔴 guard belum (dep 11A) |

## 6. Regression Safety
Operasi bulk existing (snooze/tags/resolve/reply) TIDAK diubah — endpoint baru terpisah. Reuse infra bulk-job read-only.

## 7. Dependencies & Risks
- **Depends 11A (4862)** — guard read-only harus berfungsi (AC-41) sebelum bulk field update aman.
- R-001: bulk besar + webhook per-ticket → bebani consumer; async + batch.
- R-002: File/Gallery append vs replace harus didefinisikan sebelum dev.

## 7b. Open Questions / Pre-Dev Locks (dari s6 §6 — WAJIB lock sebelum dev)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-6a | Bulk update: same-ticket-type only (V1, seperti v1.0) atau cross-type? (cross-type = validasi per-type kompleks) | PM + BE | ☐ Open |
| OQ-6b | Select All Matching Filter: cap maksimal (ribuan?)? sinkron `TICKET_BULK_LIMIT=100` atau cap baru untuk async? | PM + BE + DevOps | ☐ Open |
| OQ-6c | File/Gallery bulk: append atau replace? konsisten dengan single-edit behavior? | PM | ☐ Open |
| OQ-6d | Guard read-only di bulk: skip diam-diam atau error row? (sinkron 11A: reject) | BE | ☐ Open |
| OQ-6e | Select-All-Matching-Filter perf: resolve filter→id server-side pakai query ticket-list existing + batch (zero-tolerance perf) — confirm index coverage | BE + DevOps | ☐ Open |

## 8. Effort
5-6d dev + 3d QA.
