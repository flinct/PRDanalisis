# PRD — 18A: Relation Panel §3 Detail Views (Unified, IA-1)

| Field | Value |
|---|---|
| **WP** | TBD (18A — minta nomor OP) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Design Lead** | TBD |
| **Priority** | P0 (konsumen 12A; menutup §3 Detail Views UNOWNED) |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-18a refactor scope, OQ-18b AWB katalog)** |
| **Mode** | Full PRD (FE-heavy; restructure panel + 2 surface) |
| **Iteration** | 2 (Contact & Operational Scale — konsumen 12A) |
| **AC Covered** | AC-35, AC-36 (UI); feed AC-34 (Contact Detail — surface lanjut) |
| **Gap IDs** | §3 Detail Views UNOWNED (README baris 107) |
| **Source** | PRD Lincah V2 §3 (line 100-124), AC-35/AC-36; Change Intake Brief `Assessments/req-lincah-ticket/relation-panel-detail-views/relation-panel-detail-views-change-intake-brief.md`; Prototype `prototypes/relation-panel-both-surfaces.html` |
| **Depends** | 12A (4863 discovery), 13A (4864 contact key), 17A (5257 CP index) |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-11-06 | Dany Christian | PRD baru menutup §3 Detail Views UNOWNED. Desain IA terkunci = **IA-1 (Scope Tab × Object Filter)**. Tab `This…`/`Entity` + chip objek `Semua`/`Conv`/`Ticket` + chip nilai `AWB` (tab Entity, filter ticket). Global search dikeluarkan dari panel. 2 surface (conversation detail + ticket detail), 1 komponen prop `domain`. |

---

## 2. Overview

Satukan semua jenis "relasi" di conversation detail (dan mirror ticket detail) ke **satu section "Relation"** dengan information architecture jelas, agar tidak menumpuk/membingungkan. Mengganti kondisi v2.8.3 yang memecah relasi ke ≥2 tempat (section Linked Tickets + section Relation chip `relationLabels`), dan menyediakan permukaan UI untuk entity-based discovery (12A) yang selama ini UNOWNED.

**Desain terkunci: IA-1.**
- **Tab Scope** — `This [Conversation|Ticket]` (relasi eksplisit) vs `Entity` (derived dari `metaData.ref` / discovery 12A).
- **Chip objek** — `Semua` / `Conversation` / `Ticket` (filter tipe benda).
- **Chip nilai** — `AWB · <value>` hanya di tab Entity (filter **ticket** by `ref.tracking_no`).
- **Global search = di luar panel** (aksi search; hasil dapat dipromosikan jadi Linked — detail iterasi lanjut).

Satu komponen reusable prop `domain='conversation'|'ticket'` — bukan dua komponen. Desain generic (bukan Lincah-only): entity-key dari `metaData.ref` yang vendor-agnostic.

## 3. Taksonomi Relasi (akar masalah yang dipecahkan)

| Kode | Jenis | Basis | Tab | Chip |
|---|---|---|---|---|
| R1 | Linked (langsung) | relasi eksplisit existing | This … | objek |
| R2 | Entity conversation | `metaData.ref` match (12A) | Entity | objek Conversation |
| R3 | Entity ticket | `metaData.ref` match (12A) | Entity | objek Ticket / AWB |
| R4 | Manual link conv↔ticket (2A) | 2A endpoint | This … | objek |
| R5 | Global search | aksi user | **di luar panel** | — (search bar) |

**Prinsip IA-1:** dua sumbu dipisah ke dua kontrol — Scope (tab) vs Object/Value (chip). Basis teknis (link table vs `metaData.ref`) **tidak** diekspos sebagai kategori; user hanya melihat intent "This" (eksplisit) vs "Entity" (derived).

## 4. Current State (code-verified v2.8.3)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Panel detail = kolom section accordion | ✅ ADA | `ConversationChatDetailsContent.tsx:66-109` (`divide-y`, `DefaultDetailsView`) |
| Section Linked Tickets | ✅ ADA | `ConversationLinkedTicketsContent.tsx` (AccordionDetails + See All, `useFetchTicket{conversationId}`) |
| Section Relation (chip) | ✅ ADA | `RelationLabelSection.tsx` prop `domain:'conversation'\|'ticket'`, chip `relationLabels`, list `RelationConversationList`/`RelationTicketList` |
| Ticket detail mirror | ✅ ADA | `TicketDetailsDrawer.tsx:1709` `RelationLabelSection domain="ticket"`; `LinkedConversationSection` (bila `conversationId`) |
| Tab Scope (This/Entity) | 🔴 TIDAK ADA | tak ada struktur tab scope; relasi flat per section |
| Chip objek (Semua/Conv/Ticket) | 🟡 parsial | chip = `relationLabels` (label key), bukan filter objek |
| Chip nilai AWB | 🔴 TIDAK ADA | tak ada filter by `ref.tracking_no` di panel |
| Entity discovery feed | 🔴 belum | 12A belum; data entity conv+ticket belum tersedia |

## 5. Scope

### In Scope
1. **Section "Relation" tunggal** di conversation detail & ticket detail (1 komponen, prop `domain`).
2. **Tab Scope** `This [Conversation|Ticket]` vs `Entity`:
   - `This Conversation` = linked tickets + conv yang di-link (R1) + manual-link (R4).
   - `This Ticket` = linked conversation (asal ticket) + ticket manual-link 2A (R4).
   - `Entity` = conv + ticket se-`metaData.ref` (R2+R3) via discovery 12A.
3. **Chip objek** `Semua`/`Conversation`/`Ticket` (filter tipe, kedua tab).
4. **Chip nilai `AWB · <value>`** hanya di tab Entity → filter **ticket** by `ref.tracking_no` (locked: ticket saja).
5. **Global search di luar panel** — search bar; hasil dapat di-Link (promote → R1/R4). Detail promote = OQ-18c (iterasi lanjut).
6. Ikut **workspace + RBAC existing** (12A §4 #6). Pagination/See All untuk entity besar (AC-38, 100+).
7. Reuse `TicketCard`, `AccordionDetails`, `RelationLabelChip`, `RelationLabelSection` dua-domain.

### Out of Scope
- **Contact Detail panel (AC-34)** — surface ketiga, PRD/iterasi lanjut (pola IA-1 sama).
- Perubahan behavior ticket list / filter existing (1A domain).
- Promote-to-Link flow detail (disebut, detail iterasi lanjut).
- Discovery query & index (= 12A); contact key (= 13A); CP index (= 17A).

## 6. Functional Requirements

**FR-001 — Section Relation tunggal, 2 surface (P0 · AC-35/36).** Satu komponen prop `domain`; conversation detail & ticket detail memakai komponen sama.
**AC-FR-001a** — Given conversation detail, When panel render, Then section "Relation" tampil (menggantikan Linked Tickets terpisah + Relation chip terpisah — lihat OQ-18a).
**AC-FR-001b** — Given ticket detail (`TicketDetailsDrawer`), When render, Then section "Relation" tampil dengan tab `This Ticket`/`Entity` (mirror), komponen sama prop `domain="ticket"`.

**FR-002 — Tab Scope This vs Entity (P0 · AC-35).** Tab pisahkan relasi eksplisit (This) dari derived-by-entity (Entity).
**AC-FR-002a** — Given conversation punya linked ticket + manual-link + entity relation, When buka tab `This Conversation`, Then hanya linked + manual-link tampil (eksplisit); tab `Entity` menampilkan conv+ticket se-entity.
**AC-FR-002b** — Given ticket detail, When tab `This Ticket`, Then linked conversation (asal) + manual-link 2A tampil; `Entity` = conv+ticket se-`metaData.ref`.
**AC-FR-002c** — Given tab `Entity`, When beda surface (conv vs ticket) tapi entity sama, Then isi tab Entity **identik** (sumber sama `metaData.ref`).

**FR-003 — Chip objek (P0).** `Semua`/`Conversation`/`Ticket` saring tipe benda, kedua tab.
**AC-FR-003a** — Given tab manapun, When pilih chip `Ticket`, Then hanya ticket tampil; `Conversation` → hanya conversation; `Semua` → keduanya.

**FR-004 — Chip nilai AWB (P0 · tab Entity).** Chip `AWB · <value>` hanya pada tab Entity; filter **ticket** by `ref.tracking_no` (locked: ticket saja).
**AC-FR-004a** — Given tab Entity + contact punya AWB, When klik chip `AWB · JNE123`, Then hanya ticket dengan `ref.tracking_no=JNE123` tampil (conversation diabaikan oleh chip — OQ-03 brief).
**AC-FR-004b** — Given tab `This …`, When render, Then chip AWB **tidak** muncul (AWB hanya relevan di scope entity).
**AC-FR-004c** — Given chip AWB aktif lalu pindah ke tab `This …`, When pindah, Then filter AWB reset (tak nyangkut).

**FR-005 — Visual: AWB chip beda dari chip objek (P0, anti-ambiguity).** Chip AWB = skema ungu + prefix nilai (`AWB · <value>`), visual terpisah dari chip objek (biru) → user paham ini filter nilai, bukan tipe.
**AC-FR-005a** — Given panel Entity, When render, Then chip AWB tampil ungu dengan nilai, chip objek tampil netral/biru — dapat dibedakan tanpa membaca teks panjang.

**FR-006 — Global search di luar panel (P0 · keputusan terkunci).** Panel relasi tak memuat hasil global search; search = aksi di search bar.
**AC-FR-006a** — Given panel Relation, When render, Then tak ada list "hasil search" di dalamnya; search tersedia sebagai bar (hasil dapat dipromosikan jadi Linked — OQ-18c).

**FR-007 — Scalable entity besar (P0 · AC-38).** Tab Entity dengan 100+ item → See All / pagination, tak muat semua sekaligus.
**AC-FR-007a** — Given entity 100+ ticket, When tab Entity, Then list ter-paginate / See All; tak collection scan (index-backed via 12A); panel tak freeze.

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 6)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-35 | Conversation Room → bedakan All Related vs Linked to This Conversation | FR-001, FR-002, FR-003 | 🔴 UI (WP ini) — refinasi struktur tab/chip IA-1 |
| AC-36 | Ticket Detail → Linked Conv + Active Related + history tanpa wajib conv | FR-001, FR-002 | 🔴 UI (WP ini) mirror |
| AC-34 | Contact Detail → Active Tickets/Conv + history by entity | (feed) | 🟡 surface lanjut (out of scope PRD ini) |
| AC-38 | Seller 100+ active tickets → search/filter/sort/pagination tanpa muat semua | FR-007 | 🟡 UI pagination (data = 12A) |

## 7. Non-Functional (zero-perf)

- Semua list tab Entity + chip AWB **index-backed** via 12A (`$elemMatch` partial). Panel tak memicu query berat; pagination cursor.
- Render section = FE additive; tak menambah query hot-path pada panel existing yang tak dibuka.

## 8. Regression Safety

- `RelationLabelSection` dua-domain **di-reuse** (tidak fork). Keputusan refactor (OQ-18a) menentukan apakah Linked Tickets + Relation chip existing di-merge ke panel atau dibungkus.
- Section detail lain (Assignee/SLA/Attributes/Custom Attributes/Tracking) tak berubah urutan & fungsi.
- Default (tak buka tab/chip) = perilaku setara sekarang + tambahan tab.

## 9. Dependencies & Risks

- **Depends 12A (4863):** data entity conv+ticket + filter AWB (`ref.tracking_no`).
- **Depends 13A (4864):** key `ref.tracking_no` di contact (sumber chip AWB — keputusan PM, lihat brief §4.3).
- **Depends 17A (5257):** `ref.tracking_no` di ticket ter-index (sumber per-shipment).
- **Depends 2A (4441):** manual-link → tab `This …` (bila 2A dibangun).
- R-001: restructure panel (merge Linked Tickets + Relation) → regresi komponen existing. Mitigasi: reuse komponen, keputusan OQ-18a sebelum dev.
- R-002: chip AWB "ticket saja" vs ekspektasi user AWB juga di conv → AC-FR-004a eksplisit.

## 10. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-18a | Linked Tickets existing + Relation chip existing → di-refactor masuk panel baru, atau panel baru membungkus keduanya? | PM + FE | ☐ Open (= OQ-01 brief) |
| OQ-18b | Chip AWB: nilai AWB mana yang ditampilkan (AWB aktif? semua? dari contact 13A) | PM + BE | ☐ Open (= OQ-02 brief) |
| OQ-18c | Global search → promote-to-Link: scope iterasi ini atau lanjut? | PM | ☐ Open (= OQ-05 brief) |

## 11. Effort

8-10d dev (FE restructure 2 surface + tab/chip + pagination + reuse komponen) + 4d QA (regresi section existing + 2-surface + entity besar). Konsumen 12A — jadwalkan setelah 12A data siap.
