# PRD — 12A: Entity-Based Ticket & Conversation Discovery

| Field | Value |
|---|---|
| **WP** | 4863 (12A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 (bottleneck — gating §3 detail views) |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-2a, OQ-2d, OQ-2e)** |
| **Mode** | Standard PRD (query-layer, zero-perf) |
| **Iteration** | 2 (Contact & Operational Scale) |
| **AC Covered** | AC-34, AC-35, AC-36, AC-37, AC-38 |
| **Gap IDs** | G2-7, G2-8 (s2-contact-entity-history-breakdown §4); gating G3-1..G3-3, G3-5 |
| **Depends** | 13A (4864) |
| **Source** | PRD Lincah V2 §2.4 (line 85-99), §3 (124), AC-34..AC-38; Assessment `section-breakdown/s2-contact-entity-history-breakdown.md` §4 |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Koreksi: ticket SUDAH punya `contactInfo.contactId`; gap = filter DTO + index. Depends 13A (bukan 11A). |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 6, FR→AC, current-state file:line diperkaya, Open Questions (entity definition + index). Status → Draft. |
| v1.2 | 2026-11-06 | Dany Christian | Konsumen UI = **18A Relation Panel (IA-1)**. Tambah **FR-005 filter discovery by `ref.tracking_no` (chip AWB)** + index `ref.tracking_no`. Refinasi AC-35/36 ke struktur tab `This…`/`Entity` + chip objek/AWB (IA-1). Source brief `relation-panel-detail-views-change-intake-brief.md`. |

## 2. Overview
Agent menemukan SEMUA ticket & conversation satu seller/entity — walau ticket dibuat tanpa conversation atau conversation sudah closed. Jalur utama related-history Lincah; §3 detail views gating di WP ini.

## 3. Current State (code-verified v2.7.0 / branch `master`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Entry point entity di ticket | ✅ ADA (embedded) | `ticket.schema.ts` `ConversationInfo.contactInfo: TicketContactInfo` = `{contactId(ObjectId), referenceId(indexed), email(indexed), name, phone}` — embedded dari conversation |
| Filter by contactId/external | 🔴 TIDAK ADA | `GetTicketDto` filter = conversationId/ticketTypeId/status/stage/participants/dates/priority/tags/team/customFields/searchField/channel/relationLabelKey/view. **Tak ada `contactId`/external clause** |
| Ticket tanpa conversation | ✅ model ada | `conversationId?` optional (`ticket.schema.ts`); standalone ticket tetap punya `contactInfo` embedded → entry point entity ada |
| Index entity key | 🟡 parsial | `referenceId`/`email` di `contactInfo` indexed; `contactId` + external clause index untuk discovery = tambah (additive) |
| Discovery query | 🔴 belum | tak ada agregasi ticket+conversation by entity key |

## 4. Scope
### In Scope (§2.4, line 93-99)
1. Filter discovery ticket via `contactInfo.contactId`, `ref.client_id`, `ref.store_id`, **`ref.tracking_no` (AWB — chip AWB 18A, ticket-only)** (clause baru pada query existing, `$elemMatch` customAttributes).
2. Ticket tanpa conversation tetap ketemu (pakai contactId/external di ticket, bukan join conversation aktif).
3. Conversation closed tak memengaruhi discovery.
4. Satu entity → banyak ticket + conversation.
5. Search + filter status + filter Custom Properties + sort + pagination.
6. Ikut workspace + RBAC existing.
7. TIDAK mengharuskan manual link ticket–conversation (line 99 — jalur utama; 2A hanya fallback).
8. Index pendukung discovery by entity key.

### Out of Scope
- Manual link ticket–conversation (= 2A fallback).
- Perubahan filter existing.

## 5. Functional Requirements
**FR-001 — Filter by contactId/external (P0, indexed).** AC: query by contactId → semua ticket entity muncul via index (bukan collection scan).
**FR-002 — Discovery tanpa conversation (P0).** AC: ticket tanpa conversation / conversation closed tetap muncul.
**FR-003 — Search+filter+sort+pagination (P0).** AC: kombinasi berjalan; RBAC/workspace terjaga.
**FR-004 — Index entity key (P0).** AC: `explain()` index-backed.

**FR-005 — Filter discovery by `ref.tracking_no` / AWB (P0 · chip AWB 18A).** AC: discovery tab Entity dapat difilter by `ref.tracking_no` → hanya **ticket** dengan AWB match (locked: ticket saja, conversation diabaikan chip). Index `ref.tracking_no` wajib (sparse/partial, `$elemMatch`) — konsisten pola 17A §5.1. Feed chip AWB di 18A FR-004.
- **AC-FR-005a** — Given query discovery `ref.tracking_no=JNE123`, When dijalankan, Then hanya ticket AWB itu muncul, `explain()` index-backed (bukan collection scan).
- **AC-FR-005b** — Given filter AWB, When conversation punya AWB sama, Then conversation TIDAK difilter masuk (chip AWB = ticket-only, 18A AC-FR-004a).

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 5-6)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-34 | Contact Detail → Active Tickets/Conv + History by contact/entity | FR-001, FR-003 | 🔴 ticket-by-contact belum (dep ini) |
| AC-35 | Conversation Room → bedakan All Related vs Linked to This Conversation | FR-001 (feeds §3) | 🔴 All Related entity-based belum — UI = 18A (tab `This`/`Entity` + chip objek/AWB) |
| AC-36 | Ticket Detail → Linked Conv + Active Related + history tanpa wajib conv | FR-001, FR-002 | 🔴 — UI = 18A (mirror, prop `domain="ticket"`) |
| AC-37 | Conv closed saat ticket ongoing → ticket tetap ditemukan via entity discovery | FR-002 | 🔴 discovery belum |
| AC-38 | Seller 100+ active tickets → search/filter/sort/pagination tanpa muat semua | FR-003, FR-004 | 🟡/🔴 pagination ✅; entity scope 🔴 |
| AC-32 | WA Group 3PL banyak seller / belum mapping → tak auto-show ticket tak terkait | FR-001 (scope by entity) | 🔴 (depends discovery) |

## 6. Non-Functional (zero-perf)
Clause `contactId`/external = filter OPSIONAL tambahan pada query existing (tak ubah path existing). Index baru additive. Wajib index-backed — tak boleh collection scan.

## 7. Regression Safety
Filter existing (relationLabelKey/search/status) TIDAK diubah. `contactInfo` sudah di ticket (additive query). Query existing tetap jalan.

## 8. Dependencies & Risks
- **Depends 13A (4864)** — search contact by external ref → contactId sebagai entry point. **+ key `ref.tracking_no`** (13A patch 2026-11-06) untuk feed chip AWB.
- **Konsumen UI = 18A (Relation Panel IA-1)** — 12A menyediakan data tab Entity + filter AWB; 18A merender tab/chip. Gating §3 detail views.
- Gating §3 detail views + memblokir 2A (4441).
- R-001: index wajib benar agar discovery besar tak collection-scan.

## 8b. Open Questions / Pre-Dev Locks (dari s2 §7 — WAJIB lock sebelum dev)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-2a | "Entity" discovery = resolve by `ref.client_id`? `ref.store_id`? keduanya? hierarki client>store? termasuk standalone ticket? | PM + Architecture | ☐ Open |
| OQ-2d | Ticket dapat entity key via `contactInfo.contactId` existing vs tambah Custom Properties external vs keduanya? | Architecture | ☐ Open |
| OQ-2e | Discovery query perf: agregasi ticket+conversation by entity key — index strategy + pagination cursor (zero-tolerance perf), target latency 100+ ticket | BE + DevOps | 🟡 **Partial RESOLVED** — key discovery = reserved `ref.client_id`/`ref.store_id` sub-doc, query `$elemMatch` + partial index `isIndexed:true` (lock bareng OQ-4b/17A §5.1). Sisa open: pagination cursor + hard gate `explain()` 100+ ticket. |

## 9. Effort
6-8d dev + 3d QA. Critical path (13A→12A→2A).
