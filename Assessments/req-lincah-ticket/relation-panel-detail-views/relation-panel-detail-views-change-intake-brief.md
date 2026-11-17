# Change Intake Brief: §3 Detail Views — Unified Relation Panel (IA-1)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request 2026-11-06 (sesi analisa: generalisasi section relasi conversation detail → IA-1 Scope Tab × Object Filter + chip AWB); PRD Lincah V2 §3 (line 100-124), AC-34/35/36/37/38
> **Artifact Path:** `Assessments/req-lincah-ticket/relation-panel-detail-views/relation-panel-detail-views-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
> **Supporting Context:** `Memory/global-memory.md`, `PRD/req-lincah-ticket/README.md`, `PRD/req-lincah-ticket/12A`, `13A`, `17A`, `2A`, `1A`; FE repo v2.8.3 (`RelationLabelSection`, `TicketDetailsDrawer`, `ConversationChatDetailsContent`)
> **Prototype:** `prototypes/relation-panel-both-surfaces.html` (IA-1, 2 surface, chip AWB)
> **Tanggal Intake:** 2026-11-06
> **Status:** Scoped — Ready for PRD

---

## 0. Ringkasan Update Brief

- Initial version.
- Mengangkat §3 Detail Views (UNOWNED di README baris 107) jadi PRD baru dengan desain IA terkunci = **IA-1 (Scope Tab × Object Filter)**.
- Menambah chip filter **AWB** di tab Entity (keputusan user, Tafsir B — filter sebaris Semua/Conversation/Ticket).
- Keputusan arsitektur PM (user) yang mengubah WP existing: **AWB (`ref.tracking_no`) ditambahkan juga ke contact `metaData.refs[]` (13A)** — bertegangan dengan 17A (locked) yang menaruh AWB di ticket. Trade-off dicatat eksplisit (§4.3 + OQ-02).

---

## 1. Request Snapshot

**Request Summary:** Satukan beberapa jenis "relasi" yang muncul di conversation detail (dan mirror-nya di ticket detail) ke dalam satu panel ber-IA jelas, agar tidak menumpuk dan tidak membingungkan user. Ambil template **IA-1**: tab Scope (`This …` vs `Entity`) × chip objek (`Semua`/`Conversation`/`Ticket`) + chip nilai `AWB` pada tab Entity.

**Business Problem:** Konsep "relasi" di v2.8.3 sudah terpecah di ≥2 tempat (section Linked Tickets + section Relation chip `relationLabels`). Menambah entity-based discovery (12A, AC-35/36) ke desain existing membuat panel menumpuk — user harus membaca serius untuk membedakan maksud tiap relasi (linked eksplisit vs derived-by-entity vs hasil global search).

**Target User / Role / Stakeholder:** Agent CS (pembaca panel detail), 3PL/seller via Lincah (sumber entity-key). PM: Dany Christian. Eng Lead: Naftal Yunior.

**Expected Outcome:** Satu section "Relation" konsisten di conversation detail & ticket detail; dua dimensi kontrol (scope tab + object/value filter); global search dikeluarkan dari panel (jadi aksi search, hasil dapat dipromosikan jadi Linked). Reusable lintas client (bukan Lincah-only).

**Urgency / Why Now:** §3 Detail Views adalah konsumen 12A dan masih UNOWNED; tanpa PRD, 12A selesai tapi UI tak ada pemiliknya. Momen tepat mendesain generic sebelum dibangun Lincah-specific lalu digeneralisasi (anti-pattern).

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `MIXED_REQUEST` (NEW_FEATURE §3 PRD baru + BEHAVIOR_CHANGE 12A/13A + ADDITIVE 17A verify) |
| Primary Domain | `Cross-domain` (Conversation + Ticket + Contact) |
| Request Shape | Add (PRD §3) + Change (12A scope, 13A key) |
| Initial Complexity Signal | High |
| Needs Split? | Yes — PRD §3 (FE-heavy) terpisah dari patch BE 12A/13A/17A |

### Classification Rationale
- PRD §3 = greenfield FE (section baru, 2 surface) → NEW_FEATURE.
- 12A bertambah FR (filter AWB, index `ref.tracking_no`) + refinasi AC-35/36 → BEHAVIOR_CHANGE pada WP yang belum freeze.
- 13A bertambah key `ref.tracking_no` → BEHAVIOR_CHANGE (schema + migration).
- 17A hanya perlu verify `ref.tracking_no` sudah expose+indexed (sudah ada di §5.1) → ADDITIVE/verify.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | §3 Detail Views = **tak ada PRD** (README baris 107, UNOWNED). 12A/13A/17A/2A/1A ada. |
| PRD status | §3: Not found. 12A/13A: Draft (pending lock). 17A: Draft (OQ resolved). 2A: Draft conditional. |
| PRD treatment candidate | §3: New PRD. 12A/13A: Patch. 17A: verify/patch kecil. 2A/1A: note only. |

### 3.2 Implementation Status (code-verified v2.8.3)
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Partial — infra relasi sudah ada | `RelationLabelSection.tsx` (prop `domain: 'conversation'\|'ticket'`, chip `relationLabels`, list conv/ticket); `ConversationLinkedTicketsContent.tsx` (section Linked Tickets); `TicketDetailsDrawer.tsx:1709` pakai `RelationLabelSection domain="ticket"` + `LinkedConversationSection` |
| BE | Partial | 12A discovery belum; 17A `ref.tracking_no` reserved key + index ada di §5.1 (ticket `customAttributes`); 13A `metaData.refs[]` belum ada `tracking_no` |
| Runtime / Current Behavior | Conversation detail = kolom `divide-y` section accordion; relasi tersebar: Linked Tickets (accordion) + Relation (chip `relationLabels`). Ticket detail mirror via `TicketDetailsDrawer`. | `ConversationChatDetailsContent.tsx:75-109` |

### 3.3 Related Sources
- `PRD/req-lincah-ticket/README.md` baris 88, 107: AC-34..38 data di 12A; §3 detail views UI UNOWNED.
- `17A §5.1` + mapping: `awb → ref.tracking_no` di ticket customAttributes (reserved, indexed).
- `13A §6 FR-001`: `metaData.refs[]` = client_id/store_id/partner_id/namespace (tanpa tracking_no).
- Prototype: `prototypes/relation-panel-both-surfaces.html`.

---

## 4. Scope Boundary

### 4.1 In Scope
1. **PRD §3 baru** — Unified Relation Panel (IA-1), 2 surface (conversation detail + ticket detail), 1 komponen prop `domain`:
   - Tab Scope: `This [Conversation|Ticket]` (relasi eksplisit: linked + manual-link 2A) vs `Entity` (derived by `metaData.ref` + discovery 12A).
   - Chip objek: `Semua` / `Conversation` / `Ticket` (filter tipe).
   - Chip nilai: `AWB · <value>` hanya di tab Entity (filter **ticket** by `ref.tracking_no`).
   - Global search = **di luar panel** (search bar; hasil dapat dipromosikan jadi Linked).
2. **Patch 12A** — tambah FR filter discovery by `ref.tracking_no`; index `ref.tracking_no`; refinasi AC-35/36 ke struktur tab/chip IA-1.
3. **Patch 13A** — tambah reserved key `ref.tracking_no` ke `metaData.refs[]` (keputusan PM); render + search + index + migration mengikuti pola key existing.
4. **Verify/patch 17A** — pastikan `ref.tracking_no` di ticket tetap sumber per-shipment; konfirmasi dua-tempat (ticket 17A + contact 13A) dengan peran berbeda, bukan duplikasi tak sengaja.
5. **Note 2A** — hasil manual link tampil di tab `This …` (no FR change).
6. **Note 1A** — group-by AWB di ticket list ≠ chip AWB di panel relasi (surface beda), sumber nilai sama.

### 4.2 Out of Scope
- Contact Detail panel (AC-34) — surface ketiga, dikerjakan menyusul (pola IA-1 sama).
- Mengubah behavior filter/search ticket list existing (1A domain).
- Mengubah enforcement read-only / auth 17A.
- Promote-to-Link flow detail (hasil global search → Linked) — disebut tapi detail di iterasi lanjut.

### 4.3 Protected Existing Behavior
- `RelationLabelSection` dua-domain yang sudah ada — reuse, jangan fork jadi dua komponen.
- Section detail existing lain (Assignee/SLA/Attributes/Custom Attributes/Tracking) urutan & fungsi tetap.
- **17A locked:** AWB di ticket `customAttributes.ref.tracking_no` = sumber per-shipment untuk dedup 16A + discovery 12A. Penambahan AWB ke contact (13A) **tidak boleh** menggantikan peran ini.
- **Tegangan diterima (eksplisit, keputusan PM):** AWB disimpan di DUA tempat — ticket (17A, per-shipment, source of truth dedup) + contact (13A, katalog AWB milik seller untuk kebutuhan chip relasi). Konsekuensi: contact bisa punya banyak AWB; sinkronisasi/growth contact harus dijaga (lihat OQ-02 + Early Impact). Reviewer wajib menilai apakah katalog AWB di contact dibatasi/aktif-only agar tidak membengkak.
- Zero perf tolerance: chip AWB + discovery wajib index-backed (`$elemMatch` partial), tak boleh collection scan.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | Yes | `metaData.refs[]` (13A) + ticket `customAttributes` (17A) jadi sumber relasi; AWB dua-tempat |
| RBAC / visibility / assignment | Yes | panel relasi harus ikut workspace + RBAC existing (12A §4 #6) |
| API / webhook / socket / queue / cron | Yes | 12A discovery query baru + filter AWB; 13A search API tambah key; 17A webhook payload sudah bawa CP |
| SLA / reporting / export | No | panel read-only; tak sentuh SLA/report |
| Migration / rollback / feature flag | Yes | 13A migration init `ref.tracking_no` di `metaData.refs[]` + backfill index; reversible |
| Existing regression scope | Yes | section detail existing, `RelationLabelSection` dua-domain, search contact existing |

### Early Blast-Radius Notes
- **13A tambah key `tracking_no`:** schema sub-doc, proto, DTO, render, search clause, index, migration — semua mengikuti pola 4 key existing (additive), tapi volume AWB per contact jauh lebih besar dari client/store/partner → index sparse + batasan katalog wajib ditimbang (OQ-02).
- **12A filter AWB:** query tambahan `ref.tracking_no` pada discovery; hard-gate `explain()` IXSCAN (konsisten OQ-2e).
- **IA-1 restructure UI:** menggabungkan Linked Tickets + Relation chip jadi satu section Relation. Regresi risk pada komponen existing (`ConversationLinkedTicketsContent`, `RelationLabelSection`) — perlu keputusan apakah dua komponen itu di-refactor ke dalam panel baru atau panel baru membungkusnya.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `SPLIT_REQUEST` → `ROUTE_NEW_PRD` (§3) + `ROUTE_PATCH_EXISTING_PRD` (12A, 13A, 17A) |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md` |
| Recommended Next Artifact | PRD §3 (baru) + patch 12A/13A/17A + Assessment Report (jika reviewer minta) |
| Can Proceed to PRD? | Yes (dengan OQ-01/OQ-02 dicatat sebagai pre-dev lock, bukan blocker PRD draft) |

### Routing Rationale
- §3 UNOWNED → PRD baru. 12A/13A/17A sudah berPRD → patch, bukan rewrite.
- Split FE (§3) vs BE (12A/13A/17A) agar effort & reviewer gate terpisah.
- OQ-02 (AWB dua-tempat) adalah pre-dev lock untuk 13A — PRD boleh di-draft, dev 13A tunggu lock.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | IA-1 §3: Linked Tickets existing + Relation chip existing → di-refactor masuk panel baru, atau panel baru membungkus keduanya? | Menentukan regresi scope FE + effort | Yes (dev §3) | PM + FE |
| OQ-02 | AWB di contact `metaData.refs[]` (13A): dibatasi "AWB aktif" / TTL / cap jumlah, atau simpan semua? | Contact bisa membengkak (1 seller ribuan AWB); perf index + growth | Yes (dev 13A) | PM + BE |
| OQ-03 | Chip AWB filter ticket saja (locked user). Conversation ber-`ref.tracking_no` (jika ada) diabaikan oleh chip? | Konsistensi filter; hindari ekspektasi salah | No | PM |
| OQ-04 | Sinkronisasi AWB ticket (17A) ↔ contact (13A): siapa menulis katalog AWB di contact (Lincah upsert? derived dari ticket?) | Integritas data dua-tempat | Yes (dev 13A) | BE + Lincah |
| OQ-05 | Global search → promote-to-Link: masuk §3 iterasi ini atau iterasi lanjut? | Scope PRD §3 | No | PM |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst (Dany Christian) | Scope lock + keputusan AWB dua-tempat | Aligned (keputusan diberikan di sesi) | OQ-02/OQ-04 masih pre-dev lock |
| Stakeholder / Lincah | Katalog AWB di contact (sumber + sync) | Pending | OQ-04 |
| FE / BE / Tech Lead (Naftal Yunior) | Refactor panel (OQ-01) + index 13A (OQ-02) | Pending | sanity check teknis |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD §3 (baru) | `PRD/req-lincah-ticket/<nn>A-relation-panel-detail-views.md` (TBD WP) | source scope IA-1, current-state baseline, protected behavior |
| Patch 12A | `PRD/req-lincah-ticket/12A-entity-based-discovery.md` | FR filter AWB, index tracking_no, refinasi AC-35/36 |
| Patch 13A | `PRD/req-lincah-ticket/13A-contact-metadata-multiple-search.md` | key tracking_no, trade-off AWB dua-tempat |
| Verify 17A | `PRD/req-lincah-ticket/17A-custom-properties-api.md` | konfirmasi ref.tracking_no ticket = sumber per-shipment |
| QA Pre-Implementation Review | `Assessments/req-lincah-ticket/relation-panel-detail-views/` | impact flags, protected behavior, regresi section existing |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-06 | Initial brief — §3 IA-1 + chip AWB + keputusan AWB dua-tempat (13A) | Dany Christian (via analisa sesi) |
