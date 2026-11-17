# PRD — 2A: Link Chat to Ticket via Open API (P1 Fallback)

| Field | Value |
|---|---|
| **WP** | 4441 (2A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P1 (fallback — jalur utama = 12A) |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — conditional build (skip bila 12A cukup)** |
| **Mode** | Standard PRD (additive endpoint, conditional build) |
| **Iteration** | 3 (Supporting / P1) |
| **AC Covered** | AC-50 |
| **Gap IDs** | §2.4-adjacent (s2-contact-entity-history-breakdown); link endpoint belum ada |
| **Depends** | 12A (4863) |
| **Source** | PRD Lincah V2 §2.4 (line 99), §3 req-6 (119), AC-50; Assessment `section-breakdown/s2-contact-entity-history-breakdown.md`, `s3-detail-views-breakdown.md` |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Ditegaskan fallback; jalur utama 12A entity discovery. Bisa di-skip bila 12A cukup. |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 9 (AC-50), FR→AC, current-state file:line, Open Question (build decision). Status → Draft (conditional). |

## 2. Overview
Menghubungkan conversation/chat ke ticket tertentu via Open API secara MANUAL. **Fallback, bukan jalur utama.** PRD §2.4 line 99: sistem TIDAK boleh mengharuskan manual link untuk menampilkan related history — jalur utama = Entity Discovery otomatis (12A). 2A hanya dibangun bila ada kebutuhan link eksplisit yang tak tercover 12A.

## 3. Current State (code-verified v2.7.0 / branch `master`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Related history jalur utama | ✅ via 12A | entity discovery (12A), bukan manual link |
| Link/unlink conversation–ticket endpoint | 🔴 TIDAK ADA | belum ada endpoint link/unlink; relation via `conversationId?` + `relationLabels[]` manual |
| Relation-label (approx) | ✅ ada | `bulkApplyRelationLabel`/`bulkUnlinkRelationLabel` (`ticket.service.ts:4496,4552`) — manual label, bukan explicit conv-ticket link |

## 4. Scope (bila diperlukan — §3, line 119)
### In Scope
1. Endpoint `POST /open-api/ticket/:id/link-conversation` + unlink.
2. Satu contact/nomor → >1 ticket (1 customer banyak shipment).
3. Relasi dibuat + dibaca kembali via API.
4. Link/unlink tak hapus conversation/ticket history (AC-50).

### Out of Scope
- Auto-discovery (= 12A, jalur utama).
- Mengharuskan manual link untuk related history (dilarang §2.4 line 99).

## 5. Functional Requirements
**FR-001 — Link/unlink endpoint (P1 · AC-50).** AC: link conversation→ticket via API; unlink; keduanya readable.
**FR-002 — Many-to-one relasi (P1).** AC: 1 contact/nomor terhubung ke banyak ticket.
**FR-003 — Non-destructive (P1, AC-50).** AC: link/unlink tak hapus history.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 9)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-50 | Explicit Conversation-Ticket Link/Unlink tanpa hapus history | FR-001, FR-003 | 🟡 P1 — link endpoint belum (conditional build) |

## 6. Regression Safety
Endpoint baru = additive, 0 perubahan ke relasi conversation/ticket existing.

## 7. Dependencies & Risks
- **Depends 12A (4863)** — entity discovery jalur utama harus jalan dulu; 2A pelengkap.
- Dapat di-SKIP bila 12A sudah mencukupi kebutuhan related-history.

## 7b. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-2a-link | Build decision: 12A entity discovery cukup, atau ada kebutuhan explicit link yang tak tercover? (gate: bangun/skip) | PM + Architecture | ☐ Open — evaluasi setelah 12A GO |

## 8. Effort
2d dev + 1d QA (hanya bila dibangun).
