# PRD — 1A: Configurable Ticket Grouping by Custom Properties

| Field | Value |
|---|---|
| **WP** | 4440 (1A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P1 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-6d grouping source)** |
| **Mode** | Standard PRD (FE-heavy, view layer) |
| **Iteration** | 3 (Supporting / P1) |
| **AC Covered** | AC-48 |
| **Gap IDs** | G6-7 (s6-bulk-operations-breakdown §3) |
| **Source** | PRD Lincah V2 §6.3 (line 344-357), AC-48; Assessment `section-breakdown/s6-bulk-operations-breakdown.md` §3 |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Koreksi dependency: grouping pakai custom-attribute EXISTING (bukan read-only 11A). |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 9, FR→AC, current-state file:line, Open Question (group by relation-label vs Custom Prop). Status → Draft. |

## 2. Overview
Agent mengelompokkan daftar ticket berdasarkan atribut bisnis (seller, AWB, partner, issue type, workflow stage) supaya banyak ticket dari Lincah mudah dibaca/ditangani. Grouping harus **configurable** — bukan hardcode field logistik.

## 3. Current State (code-verified v2.7.0 / branch `data-cy`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Ticket list + filter | ✅ ADA | search/filter/status existing jalan (§3) |
| Group-by UI | 🔴 TIDAK ADA | FE `components/molecules/ticketing/*` — `groupBy`/`grouping` = 0 hits |
| Relation-label grouping (BE) | ✅ ADA | `relationLabels[]` + index `relationLabels.labelKey` (BE-ready untuk group-by-label) |
| Custom attributes (sumber nilai) | ✅ ADA | `ticket.customAttributes` editable — sumber nilai grouping |
| Group by Custom Properties | 🟡 dep | kalau grouping by Custom Properties (`ref.client_id`/`ref.store_id`/`ref.partner_id`/`ref.tracking_no`), butuh §4.2A indexed; by relation-label = BE-ready |

## 4. Scope
### In Scope (§6.3, line 348-357)
1. Dropdown group-by di ticket list.
2. Opsi grouping: External Client, External Store, Partner/3PL, AWB, Issue Type, Workflow Stage, Action Required By.
3. Group-by pakai Custom Properties (custom-attribute existing), bukan relation-label hardcode.
4. Basic search/filter ticket tetap jalan (P0, tak dihilangkan).

### Out of Scope
- Perubahan ticket list / filter existing.
- Model custom property baru.

## 5. Functional Requirements
**FR-001 — Dropdown group-by (P1 · AC-48).** AC: pilih group-by → ticket list ter-kelompok per nilai atribut.
**FR-002 — Opsi grouping configurable (P1 · AC-48).** AC: opsi grouping dari custom attribute (bukan hardcode); default (tanpa grouping) = perilaku sekarang.
**FR-003 — Search/filter tetap jalan (P0).** AC: grouping aktif + filter/search → keduanya bekerja bersama.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 9)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-48 | Configurable Ticket Grouping by Custom Properties | FR-001, FR-002 | 🟡 P1 — FE (by relation-label BE-ready; by Custom Prop dep §4.2A) |

## 6. Regression Safety
Ticket list + filter existing TIDAK diubah — grouping = layer tampilan tambahan di atas hasil list. Default tanpa grouping = perilaku sekarang.

## 7. Dependencies & Risks
- **Butuh custom-attribute EXISTING** sebagai sumber nilai grouping (DIKOREKSI: bukan "11A read-only" — grouping baca nilai attribute, tak butuh flag read-only berfungsi).
- Mayoritas kerja FE (dropdown + grouped list render).
- Prioritas P1 (bukan First Mile MVP) — dikerjakan setelah fondasi P0 stabil.

## 7b. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-6d | Grouping by relation-label (BE-ready) atau by Custom Properties (butuh §4.2A indexed)? Menentukan dependency & effort | PM + BE | ☐ Open |
| OQ-1a | Cursor/pagination saat grouping aktif + 100+ ticket per grup (perf) | BE | ☐ Open |

## 8. Effort
3d dev + 2d QA.
