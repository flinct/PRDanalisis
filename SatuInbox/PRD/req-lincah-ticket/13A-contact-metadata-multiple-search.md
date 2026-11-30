# PRD — 13A: Contact Metadata (Multiple External References) — Render, Search & Index

| Field | Value |
|---|---|
| **WP** | 4864 (13A) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Design Lead** | TBD |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-13a, OQ-13b)** |
| **Mode** | Full PRD (schema change + cross-service + migration) |
| **Iteration** | 2 (Contact & Operational Scale — fondasi 12A/14A) |
| **AC Covered** | AC-29, AC-33 |
| **Gap IDs** | G2-1, G2-2, G2-3, G2-4 (s2-contact-entity-history-breakdown §1) |
| **Source** | PRD Lincah V2 §2.1 (line 31-56), AC-29 & AC-33; Assessment `section-breakdown/s2-contact-entity-history-breakdown.md` §1/§3 (update 2026-10-26) |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal diturunkan dari Assessment Report. metaData single→multiple, render read-only, search+index external-ref (Opsi 2). Fondasi 12A & 14A. |
| v1.1 | 2026-11-04 | Dany Christian | Penamaan identifier → reserved `ref.*` (general, vendor-agnostic, sinkron 17A OQ-4b). **External-ref = sub-doc `metaData.refs[]` (external injection) DI DALAM metaData existing — field metaData lain TIDAK disentuh.** Keys: `ref.client_id`/`ref.store_id`/`ref.partner_id`/`ref.namespace` + `label?` per set. |
| v1.2 | 2026-11-04 | Dany Christian | R-001 reader audit SELESAI (§7.1, code-verified v2.8.3): metaData existing dipakai contact-sync (`thirdPartyAttributes`/`thirdPartySync`, FR-077/078) + widget-name export cross-service → **mengkonfirmasi injection `refs[]` benar** (restructure akan rusak). Writer upsert wajib merge, bukan replace. |
| v1.3 | 2026-11-06 | Dany Christian | **Tambah reserved key `ref.tracking_no` (AWB) ke `metaData.refs[]`** (keputusan PM — feed chip AWB di 18A Relation Panel). ⚠️ **Tegangan dengan 17A (locked):** 17A menaruh AWB di ticket `customAttributes.ref.tracking_no` (per-shipment, source dedup 16A). 13A menyimpan AWB di contact sebagai **katalog AWB milik seller** untuk kebutuhan chip relasi — DUA tempat, peran beda (bukan duplikasi tak sengaja). Trade-off: contact bisa membengkak (1 seller ribuan AWB) → batasan katalog = OQ-13c. Source brief `relation-panel-detail-views-change-intake-brief.md`. |

---

## 2. Overview

Lincah (automation engine seller/3PL) adalah sumber data seller. SatuInbox perlu mampu menyimpan, menampilkan, dan **mencari** Contact berdasarkan ID eksternal milik seller (`ref.client_id`, `ref.store_id`, `ref.partner_id`, `ref.namespace`) — bukan hanya lewat nomor HP/email. Identifier disimpan sebagai **sub-doc `metaData.refs[]` (external injection) di dalam `metaData` existing** — field `metaData` lain tidak disentuh (konsisten reserved `ref.*`, sinkron 17A OQ-4b).

13A adalah **fondasi** dua WP downstream:
- **12A (4863)** — entity discovery butuh search contact→`contactId` sebagai entry point filter ticket.
- **14A (4865)** — edit external-ref contact dari panel grup WA, reuse search 13A sebagai picker + storage multiple.

## 3. Problem Statement

- Contact `metaData` **sudah ada** sebagai storage (`client-contact.schema.ts:55` `metaData?: Record<string,any>`), tapi **tak punya sub-doc external-ref multiple**. Seller multi-store butuh >1 set external-ref → butuh `metaData.refs[]` (sub-doc injection, tak bongkar metaData existing).
- **UI contact detail TIDAK menampilkan** metaData (agent tak bisa lihat external ref).
- **TIDAK ada search/index** by external-ref — `buildSearchFilter` hanya name/phone/email/phoneLast4.
- Akibat: 12A & 14A tak bisa dikerjakan tanpa fondasi ini.

## 4. Current State (code-verified v2.7.0)

| Aspek | Status | Bukti |
|---|---|---|
| metaData storage | ✅ ADA (Record) | `apps/people-service/src/app/schemas/client-contact.schema.ts:55` `metaData?: Record<string,any>` (Mixed) — belum ada sub-doc `refs[]` |
| Proto | ✅ Struct | `proto/people.proto:182` `google.protobuf.Struct metaData=8` — tambah `refs` repeated message (injection) |
| API persist | ✅ ADA | DTO `create-client-contact.dto.ts:74` `@IsObject metaData?`; upsert/createManual persist `...updateData` |
| UI render | ❌ TIDAK ADA | `ContactDetailForm.tsx` — field: phone/email/referenceId/name/jobTitle/officeName/businessType/address/officePhone/tags. Nol metaData |
| Search | ❌ TIDAK ADA | `buildSearchFilter` hanya name/phone/email/phoneLast4 |
| Index | ❌ TIDAK ADA | indexes: name/phoneLast4/phone/referenceId/channelId — metaData tak terindex |

## 5. Scope

### In Scope
1. Tambah sub-doc `metaData.refs[]` (array set external-ref) DI DALAM metaData existing — field metaData lain tak disentuh (external injection).
2. Render `metaData.refs[]` read-only di Contact Detail (FE).
3. Search contact by external-ref `ref.*` (Opsi 2 — field terindex).
4. Expose search ke Contact Open API.
5. Migration: inisialisasi sub-doc `metaData.refs[]` + backfill index untuk contact existing (tak ubah metaData field lain).

### Out of Scope
- Insert/edit metaData via UI contact (Lincah = source via API; edit-from-group = 14A).
- Perubahan model metadata ticket (`customAttributes`) atau conversation (`sessionDetails`).
- Endpoint **Upsert/Update** Contact Open API baru — SUDAH ADA (`@Post()` upsert), reuse (lihat §5.1).

### 5.1 Catatan Write-Path — "read-only" hanya di FE
**Penting (klarifikasi scope):** "render read-only" (FR-002) berlaku **hanya di UI agent**. metaData **tetap editable via Open API**:
- Write-path existing: `client-contact.open.controller.ts:58` `@Post()` → `upsertClientContact` → service persist `...updateData` (termasuk `metaData`). DTO `create-client-contact.dto.ts:74` `metaData?`.
- Jadi Lincah (source of data) **UPDATE/backfill metaData via upsert existing** — §2.1 req-1 (Upsert) & req-5 (backfill mapping) SUDAH tercover, 0 endpoint write baru.
- Agent tak bisa edit dari UI contact (read-only). Edit dari konteks grup WA = 14A (menulis ke metaData yang sama via contact).
- §2.1 **tidak meminta GET-by-id** dedicated — hanya Upsert (req-1) + Search (req-2). Get per-id bukan scope.

## 6. Functional Requirements

### FR-001 — Sub-doc `metaData.refs[]` (schema injection)
`metaData` existing TETAP (Record). Tambah sub-doc array `metaData.refs[]` — tiap set minimal memuat: `ref.client_id`, `ref.store_id`, `ref.partner_id`, `ref.namespace`, **`ref.tracking_no` (AWB — katalog AWB milik seller, feed chip AWB 18A)**, + `label` opsional. Field `metaData` lain tidak disentuh (external injection).
> **Catatan AWB dua-tempat (keputusan PM):** `ref.tracking_no` di contact = **katalog** AWB milik seller untuk chip relasi (18A). Source-of-truth AWB per-shipment tetap di **ticket** `customAttributes.ref.tracking_no` (17A, dedup 16A). 13A tidak menggantikan 17A. Lihat OQ-13c untuk batasan katalog.
- **P0.** Schema `client-contact.schema.ts` (+ sub-doc `refs`) + proto `people.proto` (tambah `refs` repeated message di samping `Struct metaData`) + DTO (`@IsArray @ValidateNested` untuk `refs`).

**AC-FR-001a** — Given contact punya 2 store, When Lincah upsert 2 set `refs[]`, Then kedua set tersimpan & terbaca utuh (tak saling timpa), field metaData lain tak berubah.
**AC-FR-001b** — Given contact lama tanpa `refs[]`, When migration jalan, Then `metaData.refs` diinisialisasi (dari external-ref lama bila ada, atau kosong) tanpa menghapus/mengubah metaData existing.

### FR-002 — Render read-only di Contact Detail
- **P0.** FE `ContactDetailForm` menampilkan daftar set external-ref (read-only), tiap set menampilkan 4 field + label.

**AC-FR-002a** — Given contact punya N set external-ref, When agent buka Contact Detail, Then N set tampil read-only, tak ada input edit.
**AC-FR-002b** — Given contact tanpa metaData, When agent buka Contact Detail, Then section external-ref kosong/hidden, form existing tak berubah.

### FR-002-UI — Desain tampilan (code-verified v2.7.0 + screenshot detail view)
**Lokasi:** Contact Detail panel = **drawer kanan** (`ContactDetailSheet`), tab **"Detail Informasi"** (tab lain: "Chat history"). Form 2-kolom editable (footer Reset/Simpan). Field existing: Name, Title, Office Name, Bussiness Type, **Tag** (chip vip/retail/jakarta), Office Number, Address, Source Channel, WhatsApp, Telegram, Email, Facebook, Instagram, Blocked. **NOL section metaData/external-ref** (satu-satunya metadata = "Created <date>" di header subtitle). → konfirmasi gap §4.

**metaData ditaruh di tab "Detail Informasi"** sebagai section read-only baru, BUKAN jadi Tag, BUKAN tab baru.

**Reuse komponen existing (jangan bikin baru):**
- `ReadOnlyField` (`ContactDetailForm.tsx:69-85`) — `{label, value, icon?}`, sudah render box read-only abu (`bg-slate-50 border`). Dipakai utk tiap field external-ref.
- Letak: dalam `ContactDetailFieldsGrid` (`:312-354`), tambah blok setelah `<TagField />` (`:334`). Pakai `sm:col-span-2` bila set ditampilkan sebagai grup.
- **Catatan:** form detail = EDITABLE (ada Simpan), tapi section metaData tetap **read-only** (pakai `ReadOnlyField`, bukan `EditableField`) — edit metaData hanya via Open API / 14A, bukan dari form ini.

**Struktur render (per set `metaData.refs[]`, MULTIPLE):**
```
[Section heading: "External References" + optional label per set]
  ReadOnlyField label="ref.client_id"    value=<...>
  ReadOnlyField label="ref.store_id"     value=<...>
  ReadOnlyField label="ref.partner_id"   value=<...>
  ReadOnlyField label="ref.namespace"    value=<...>
  (set berikutnya dipisah divider / card)
```

**Beda eksplisit dari Tag (penting):**
- metaData **BUKAN** `TagField`/`SearchableMultiSelect` (`:291-310`). Tag = chip editable, pakai `useFetchTag` (master tag company-service, struktur `{tagId,name}`).
- `metaData.refs[]` = **key→value read-only** (`ref.client_id → "seller@x.com"`), tak ada master, tak editable dari UI (FR-002). Jadi render via `ReadOnlyField`, bukan chip.

**AC-FR-002c** — Given contact punya external-ref, When Contact Detail (tab "Detail Informasi") render, Then section "External References" tampil via `ReadOnlyField` (box read-only), TERPISAH dari field "Tag" (chip).
**AC-FR-002d** — Given metaData MULTIPLE (N set), When render, Then tiap set tampil sebagai grup/card terpisah dengan label-nya, urutan stabil.
**AC-FR-002e** — Given form detail editable (ada Simpan), When agent klik Simpan, Then section external-ref TIDAK ikut ter-submit (read-only, edit hanya via Open API/14A).

### FR-003 — Search contact by external-ref (indexed)
- **P0.** Promote `ref.client_id` & `ref.store_id` (dalam `metaData.refs[]`) jadi field terindex (sparse/partial, `$elemMatch`). Tambah clause ke `$or` search existing. **Hindari regex Mixed** (collection scan — zero perf tolerance).

**AC-FR-003a** — Given contact dengan `ref.store_id=STORE-123`, When search `STORE-123`, Then contact itu muncul, query pakai index (bukan collection scan).
**AC-FR-003b** — Given keyword bukan external-ref, When search, Then perilaku search existing (name/phone/email) tetap jalan.

### FR-004 — Expose search ke Contact Open API
- **P0.** Contact Open API (saat ini hanya `POST` upsert) tambah endpoint search by external-ref `ref.*` untuk Lincah.

**AC-FR-004a** — Given Lincah panggil search API dengan external-ref `ref.*`, When match, Then response berisi `contactId` + set `metaData.refs[]`.

### FR-005 — Dedup upsert tetap
- **P0.** Upsert no-duplicate (`channelId+referenceId`) existing tak berubah.

**AC-FR-005a** — Given upsert contact yang sudah ada, When referenceId+channelId sama, Then update (bukan create baru).

### FR-006 — Audit log perubahan mapping external-ref (§2.1 req-7)
- **P0.** Setiap perubahan metaData external-ref via upsert (backfill/update mapping Lincah) tercatat di audit log. Perubahan ref **tidak menghapus** conversation/ticket history (§2.1 req-6).

**AC-FR-006a** — Given Lincah update `ref.client_id` contact via upsert, When tersimpan, Then perubahan tercatat di audit log (before/after), history conversation/ticket utuh.
**AC-FR-006b** — Given email seller berubah (`ref.client_id` baru), When upsert mapping, Then mapping ter-update tanpa memutus historical relationship (§2.1 catatan email normalisasi).

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 5)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-29 | Upsert/Search Contact by phone/email/ref.client_id/ref.store_id, no dup | FR-001, FR-003, FR-004, FR-005 | 🟡/🔴 upsert+phone/email ✅; external refs `ref.*` search 🔴 (WP ini) |
| AC-33 | Lincah backfill/update client email/ref → mapping update, history tak hilang | FR-006 | 🟡 upsert ✅; backfill bulk = M-002 |
| AC-30 | Seller banyak PIC/WA/Email dengan client/store ref sama → terpisah tapi terkait | FR-001 (multiple set `refs[]`) | 🟡 no-auto-merge ✅; "terkait" via external ref = WP ini |

## 7. Migration & Backfill

- **M-001:** Inisialisasi sub-doc `metaData.refs[]` untuk contact existing (dari external-ref lama bila ada → set 1-elemen; selain itu kosong). **TIDAK menghapus/mengubah `metaData` field lain.** Idempotent, reversible.
- **M-002:** Build index `ref.client_id`/`ref.store_id` di `metaData.refs[]` (sparse/partial, `$elemMatch`, background). Backfill nilai dari refs.
- **Reader `metaData.refs`** di BE di-audit & di-update (reader metaData existing lain tak terpengaruh karena field lama utuh). Daftar reader `refs` wajib di-list sebelum merge (lihat Risk R-001).

### 7.1 Reader/Writer `metaData` existing (audit R-001 — code-verified v2.8.3)

**Bukti keputusan injection benar:** `metaData` contact SUDAH dipakai consumer existing — kalau di-restructure (single→multiple seperti desain lama) akan rusak. `metaData.refs[]` additive tak sentuh key existing:

| Konsumen | Key metaData | Operasi | Dampak `refs[]` |
|---|---|---|---|
| `contact-sync.utils.ts:221` `buildSyncMetaData` | `thirdPartyAttributes`, `thirdPartySync` | WRITE (insert-only, FR-077/078) | ✅ 0 — key beda |
| `contact-sync-runner.service.ts:387` | `metaData` (provenance block) | WRITE | ✅ 0 — tak sentuh `refs` |
| `conversation-export.service.ts:241` `getWidgetContactName(doc.metaData)` | baca metaData (widget name) | READ cross-service | ✅ 0 — baca key lain |
| `client-contact.service.ts` upsert | `...updateData` (termasuk metaData) | WRITE | ⚠️ pastikan merge `refs` tak timpa `thirdParty*` (merge, bukan replace) |
| `client-contact.schema.ts:56` | `metaData: Record<string,any>` | storage | tambah sub-doc `refs` (additive) |

**Aksi pre-merge:** writer upsert (`client-contact.service.ts`) WAJIB **merge** `metaData.refs` tanpa menimpa `thirdPartyAttributes`/`thirdPartySync` (bukan `metaData = {...}` replace). Test: upsert `refs` → `thirdParty*` tetap utuh, dan sebaliknya.

## 8. Non-Functional

- **Perf (zero-tolerance):** search external-ref `ref.*` WAJIB index-backed (`$elemMatch` partial). Dilarang regex pada field Mixed un-indexed. Index sparse agar tak membebani contact tanpa external-ref.
- Migration background, tak lock collection.

## 9. Regression Safety

- **`metaData.refs[]` = ADDITIVE sub-doc injection** (bukan breaking schema metaData). Field `metaData` existing TIDAK disentuh → reader metaData lama tak terpengaruh (regresi risk turun drastis vs desain single→multiple).
- Render read-only = FE additive.
- Search clause = additive ke `$or`. Index = additive (sparse `$elemMatch`).
- Upsert dedup = 0 perubahan.

## 10. Dependencies & Risks

- **Enabler untuk:** 12A (4863) search→contactId, 14A (4865) edit ext-ref dari grup.
- **Tidak depend** WP lain ("butuh 11A" DIKOREKSI — 11A kini bug read-only ticket, tak terkait contact).

| ID | Risk | Mitigasi |
|---|---|---|
| R-001 | Reader `metaData.refs` terlewat → baca sub-doc belum ada → undefined/error | ✅ Audit lengkap §7.1 (code-verified). Konsumen existing (`thirdPartyAttributes`/`thirdPartySync`/widget-name/export) tak terpengaruh — `refs` additive. Writer upsert WAJIB merge (bukan replace metaData). |
| R-002 | Migration gagal separuh | Idempotent + reversible; dry-run di staging |
| R-003 | Index tak dipakai query planner | Verify `explain()` index-backed |

## 11. Effort

5-7d dev + 3d QA (sub-doc `metaData.refs[]` injection + migration init + reader refs + render + index + search + expose + backfill).

## 12. Open Questions

- [ ] OQ-13a: `label` set external-ref — wajib atau opsional? (default: opsional)
- [ ] OQ-13b: Batas jumlah set external-ref per contact? (default: tak dibatasi, index sparse)
- [ ] OQ-13c: **AWB katalog (`ref.tracking_no`) di contact** — simpan semua, atau hanya AWB aktif / cap jumlah / TTL? ⚠️ 1 seller bisa ribuan AWB → contact membengkak + index growth. **Pre-dev lock (keputusan PM + BE).** Sumber tulis katalog = Lincah upsert vs derived dari ticket = OQ-04 brief.
