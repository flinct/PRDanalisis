# Plan v2: IA-1 Relation panel — pisahkan "This" (hasil relasi vs linked) dan "Entity" (parameter Lincah)

> Status: **SUPERSEDED by `2026-11-18_ia1-relation-panel-apply-v3-this-entity-contact.md`** (v3: "This" hanya hasil relasi; Linked Tickets tetap section sendiri; Entity tanpa blok parameter; `ref.*` jadi section di Contact Information).
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`
> Sumber desain: `prototypes/relation-panel-both-surfaces.html` (IA-1)
> Sumber aturan: `PRD/req-lincah-ticket/` 12A, 13A, 14A, 17A, 18A, 2A + brief `Assessments/req-lincah-ticket/relation-panel-detail-views/`
> Sumber kode (dibaca langsung): FE `Desktop/FE satuinbox/omnichannel-satuinbox-fe` @ `c1d0dcc1` (prod-2.8.3.1-3), BE `Desktop/BE satuinbox/omnichannel-satuinbox-be` @ `842acd6f` (prod-2.8.3.1-15, merge ke v2.8.4)

## 0. Keputusan yang sudah settled (jangan ditanya ulang)

| # | Keputusan | Sumber |
|---|---|---|
| 1 | Pakai layout **IA-1**: satu section Relation, tab Scope × chip filter | user |
| 2 | Tab **This** = relasi terhadap conversation yang sedang dibuka. Harus ada **pembeda** mana "linked" dan mana "hasil relasi" | user (pesan terakhir) |
| 3 | Tab **Entity** = berdasarkan **parameter yang dikirim Lincah** + ketentuan PRD | user (pesan terakhir) |
| 4 | Global search tidak masuk panel (hanya hasilnya yang tampil) | PRD 18A FR-006 |
| 5 | Chip AWB hanya di tab Entity dan hanya menyaring ticket | PRD 18A FR-004, 12A FR-005 |

## 1. Temuan repo (diverifikasi, bukan asumsi)

### 1a. Sisi "This" — apa yang benar-benar ada sekarang

| Hal | Fakta dari kode | Lokasi |
|---|---|---|
| **Linked ticket** = ticket yang `conversationId`-nya = conversation aktif | `useFetchTicket({conversationId, limit:100})`; BE `buildConversationIdFilter`. Collapsed 5 item, "See All", badge hitungan = `pagination.total` | FE `ConversationLinkedTicketsContent.tsx`; BE `ticket.repository.ts:2731` |
| Arti `ticket.conversationId` | "Originating conversation ID" — conversation tempat ticket dibuat | BE `ticket.schema.ts` |
| Aturan buat ticket dari conversation | Ditolak (409) bila conversation itu **sudah punya ticket OPEN**, kecuali dibuat dari pilihan bubble (`messageIds`) | BE `ticket.service.ts:681`, `ensureNoActiveTicket` |
| **Hasil relasi** = relation label | Label sistem (`labelKey` mis. `rel.awb.jne123`, tampil `AWB • JNE123`) ditempel ke conversation/ticket lewat **Global Search → bulk apply** (`source: search_bulk_apply`) | BE `search-relation-label.controller.ts` (`POST search/relation-labels/apply`), `relation-label.schema.ts` |
| Tampilan hasil relasi di conversation | Section "Relation": chip label (maks 7 lalu "+N More") → klik chip → daftar **conversation** yang punya label sama, **tanpa conversation aktif**. Collapsed 3, "See all (N)", load more. Chip bisa di-unlink (modal konfirmasi) | FE `RelationLabelSection.tsx`, `RelationConversationList.tsx` |
| Ticket yang berlabel sama di halaman conversation | **Tidak ditampilkan.** Domain `conversation` hanya merender daftar conversation, domain `ticket` hanya daftar ticket | FE `RelationLabelSection.tsx` (`RelatedItemsPanel`) |
| Link **conversation ↔ conversation** langsung | **TIDAK ADA** di BE maupun FE. Yang mendekati: `parentReOpenId` (rantai reopen), `Conversation History` (conversation lain dengan kontak yang sama, section terpisah) | BE `conversation.schema.ts:385`; FE `ConversationHistoryContent.tsx` |
| Section "Linked Conversations" di FE | **Tidak ditemukan** di repo FE ini. Ada di prototype kita (hasil replika desain), jadi kemungkinan desain baru atau ada di build dev yang lebih baru dari repo lokal | grep FE+i18n |
| Link manual conversation ↔ ticket (2A) | Belum ada endpoint; PRD 2A bersifat fallback bersyarat | PRD 2A |

### 1b. Sisi "Entity" — apa yang ada

| Hal | Fakta |
|---|---|
| Kode `ref.client_id`, `ref.store_id`, `ref.tracking_no`, `ref.namespace`, `ref.partner_id`, `metaData.refs` di BE | **0 kemunculan** (apps, libs, proto, non-spec). Seluruh sisi Entity **belum dibangun**; PRD 12A/13A/17A/18A masih Draft |
| Yang sudah ada sebagai fondasi | `ticket.contactInfo` (contactId, referenceId, email); `ticket.customAttributes[]` dengan `isReadonly`; `conversation.metaData` (Mixed); `client-contact.metaData` (Mixed); Contact Open API `POST` upsert |
| Konsekuensi | Tab Entity di prototype = **simulasi spesifikasi PRD**, bukan meniru fitur yang sudah ada |

## 2. Definisi pembeda (inti permintaan kamu)

Setiap kartu di panel punya dua sumbu yang harus terlihat jelas:

| Sumbu | Nilai | Cara tampil |
|---|---|---|
| **Jenis objek** | Conversation / Ticket | Ikon + badge kanan kartu (Conversation = biru; Ticket = badge status 4 warna yang sudah ada) |
| **Dasar relasi** | **Linked** (ticket dibuat dari chat ini) · **Related** (hasil relasi: label dari Global Search) · **Entity** (cocok dengan parameter Lincah) | Judul grup + teks alasan di kartu |

> Interpretasi saya atas kalimat kamu: "hasil relasi" = relation label dari Global Search, "linked" = ticket yang `conversationId`-nya chat ini. Ini yang cocok dengan dua mekanisme berbeda di repo. Mohon konfirmasi di pertanyaan Q1.

## 3. Tab "This Conversation"

Tab ini berisi **dua grup bertingkat**, bukan satu daftar campur:

```
This Conversation                                          3
( Semua )  Conversation  Ticket

LINKED · tiket yang dibuat dari chat ini                   2
  [TKT-1190 retur barang ............ In Progress]
  [TKT-1188 salah kirim ............. Completed]

RELATED · hasil relasi (label)                             1
  [🔗 AWB • JNE123 ×]  [🔗 client • SELLER-A ×]            ← chip label, seperti repo
  [WA  CV-000123 · via AWB • JNE123 ......... Conversation]
  See all (N)
```

Aturan, semuanya mengikuti repo:
- **Linked** hanya berisi **ticket** (`ticket.conversationId` = chat aktif). Tidak ada Conversation di grup ini karena tidak ada sumbernya di repo; jangan dikarang.
- **Related** berisi **conversation** yang berbagi label dengan chat aktif, chat aktif **dikecualikan**, dan dipilih lewat chip label (klik chip = ganti daftar). Teks kecil "via AWB • JNE123" di kartu menunjukkan label penyebab relasi.
- Ticket berlabel sama **tidak** ditampilkan di Related (mengikuti perilaku repo); lihat Q2.
- Batas tampil: Linked 5 lalu See All; Related 3 lalu See all (N). Persis angka di FE.
- Chip objek `Semua/Conversation/Ticket` berlaku untuk kedua grup: `Ticket` menyembunyikan grup Related, `Conversation` menyembunyikan grup Linked.
- Badge angka tab = jumlah sebelum filter chip.
- Unlink label (tombol × di chip) ada di repo; di prototype hanya toast, tidak dibangun alur konfirmasinya (di luar scope).

## 4. Tab "Entity · <nama>" — berdasarkan parameter Lincah

### 4a. Parameter yang dikirim Lincah (dari PRD, lengkap dengan ketentuannya)

| Parameter | Dikirim lewat | Ketentuan | Dipakai untuk |
|---|---|---|---|
| `ref.namespace` | Contact upsert (`metaData.refs[]`) dan ticket `customAttributes` | Namespace tenant eksternal. **Membatasi semua key lain**: `client_id` yang sama di namespace berbeda = entity berbeda | Penentu scope entity |
| `ref.client_id` | Sama | ID seller/klien | **Kunci utama discovery** (12A FR-001) |
| `ref.store_id` | Sama | ID store/sub-entity | Discovery; hierarki client>store belum diputuskan (OQ-2a) |
| `ref.partner_id` | Sama | ID partner/3PL | Discovery/grouping |
| `ref.tracking_no` (AWB) | Ticket `customAttributes` (sumber per-shipment, 17A) dan katalog AWB di contact (13A) | **Chip AWB: hanya ticket**; conversation diabaikan (AC-FR-005b) | Chip filter AWB |
| `ref.external_id` | Ticket | ID kasus eksternal | Dedup (16A), bukan discovery |
| `issue_type`, `workflow_stage`, `action_required_by`, `action_due_at` | Ticket | Free-form, **tidak diindeks, tidak masuk discovery** | Tidak dipakai di panel |

Ketentuan penyimpanan dan penggunaan:
1. Semua `ref.*` bersifat **read-only di UI agent**; hanya ditulis lewat Open API (17A, `isReadonly:true` + `isIndexed:true`, value string non-kosong, format `^ref\.[a-z_]+$`).
2. Ticket dari **Open API wajib membawa minimal satu `ref.*`** (kalau tidak, ditolak 422). Ticket buatan agent boleh tanpa `ref.*` dan ditemukan lewat `contactInfo.contactId`.
3. Satu contact bisa punya **banyak set** `refs[]` (multi-store); tiap set berisi key di atas + `label` opsional.
4. Discovery harus index-backed, paginasi cursor, tunduk workspace + RBAC; tidak boleh scan penuh (zero perf).
5. Conversation yang sudah **closed** tidak memengaruhi discovery; ticket **tanpa conversation** tetap ketemu (AC-37).
6. Grup WA yang **belum dipetakan** tidak boleh otomatis menampilkan ticket tak terkait (AC-32, PRD 14A).

### 4b. Desain tampilan tab Entity

```
Entity · SELLER-A                                          5
┌ Parameter dari Lincah (read-only) ───────────────────┐
│ namespace  lincah     client_id  SELLER-A            │
│ store_id   STORE-JKT-01          AWB  2 nomor        │
└──────────────────────────────────────────────────────┘
( Semua )  Conversation  Ticket   [🔗 AWB · JNE123]
  [TKT-1172 AWB belum update ..... Done]
      cocok: ref.tracking_no = JNE123 · ref.client_id = SELLER-A
  [TKT-1155 refund ............... In Progress]   [Tanpa conversation]
      cocok: ref.client_id = SELLER-A
  [WA  CV-000098 · closed ........ Conversation]
      cocok: kontak yang sama
  See all (N)
```

Tiga hal yang menjawab "diliat dari parameter yang dikirim Lincah":
1. **Blok "Parameter dari Lincah"** menampilkan persis parameter yang dipakai mencocokkan (read-only, tanpa input edit).
2. **Teks "cocok: …"** di tiap kartu menyebut key mana yang membuat item itu masuk.
3. Tag kecil untuk kondisi khusus PRD: `Tanpa conversation` (standalone ticket), `Closed` (conversation tertutup tetap tampil), `Linked` (item yang juga muncul di tab This, lihat Q3).

Empty state (tiap kondisi dibedakan, tidak digeneralisasi):

| Kondisi | Teks |
|---|---|
| Kontak tidak punya `refs` | "Kontak ini belum punya referensi eksternal dari Lincah." |
| Grup WA belum dipetakan (AC-32) | "Grup ini belum dipetakan ke seller. Pemetaan dilakukan dari detail grup." |
| Punya refs, tidak ada item | "Belum ada ticket atau percakapan lain untuk entity ini." |
| Filter chip tidak menyisakan item | "Tidak ada relasi di filter ini." |

Aturan chip AWB di prototype (sesuai AC-FR-004):
- Hanya muncul di tab Entity, hanya bila entity punya AWB.
- Aktif → hanya ticket ber-AWB itu; **conversation hilang**.
- Pindah ke tab This → chip hilang **dan** filter direset; kembali ke Entity → chip tidak aktif.
- Warna ungu + prefix nilai (`AWB · JNE123`), beda dari chip objek biru (FR-005).

## 5. Data dummy di prototype (per percakapan, pola `S.xById` + resolver malas)

| Percakapan | This/Linked | This/Related | Entity |
|---|---|---|---|
| **c16 Budi Santoso** (contoh lengkap) | 2 ticket | label `AWB • JNE123` + `client • SELLER-A`, 2–3 conversation | parameter lengkap, 6 item (ticket ber-AWB, standalone ticket, conversation closed, conversation lintas channel) |
| **c12 Ryan Brown** (contoh sedang) | 1 ticket | tidak ada label → blok Related tidak tampil | parameter parsial (client_id saja), 2 item |
| **c1 grup WA** | kosong | kosong | state "grup belum dipetakan" (AC-32). *Asumsi: c1 = WA Web Group seperti banner "No Connected Number"* |
| Lainnya | empty state "Belum ada relasi" | — | state "kontak belum punya referensi" |

Semua data ini **dummy** karena sisi Entity belum ada di BE. Akan dinyatakan jelas di laporan.

## 6. Langkah kerja

1. Data: `REL_DATA` (linked, related{labels,items}, lincah{...}, entity[]) + `relFor(id)`.
2. CSS: blok `.rel-*` (tab, chip objek biru, chip AWB ungu, judul grup, blok parameter, teks alasan, tag kecil, empty state). Kartu memakai ulang `.lc-*` / `.lt-*` yang sudah ada.
3. Markup: ganti section `lconv` + `ltic` dengan satu `data-cdsec="rel"` (posisi tetap di tempat lama).
4. JS: `renderRelation()`, `setRelTab()`, `setRelChip()`, `setRelLabel()`; reset ke default saat `openCD()`.
5. Kait: header info + Add (toast), chevron, collapse; pastikan klik tab/chip tidak memicu collapse.
6. Verifikasi (bagian 8), bersihkan probe, perbarui referensi skill.

## 7. Pertanyaan terbuka (tiap opsi dengan contoh + rekomendasi)

| # | Pertanyaan | Contoh | Rekomendasi |
|---|---|---|---|
| **Q1** | Benar "hasil relasi" = **relation label dari Global Search**, dan "linked" = **ticket yang dibuat dari chat ini**? | Agent cari "JNE123" di Global Search, pilih 3 chat, klik apply → ketiganya berlabel `AWB • JNE123` = hasil relasi. Agent klik Create Ticket dari chat → ticket itu = linked | Ya, sesuai repo. Kalau maksudmu lain, bilang sebelum saya bangun |
| **Q2** | Ticket yang berlabel sama dengan chat aktif: tampil di grup Related? | Chat berlabel `AWB • JNE123` dan ada ticket TKT-1172 berlabel sama | **Tidak** dulu (ikut repo). Di repo, ticket berlabel hanya muncul di detail ticket |
| **Q3** | Item yang sama (mis. TKT-1190) muncul di tab This dan tab Entity: bagaimana? | TKT-1190 linked ke chat ini, juga ber-`client_id` SELLER-A | Tampil di **keduanya** (PRD: Entity = semua se-entity), di Entity diberi tag kecil `Linked` supaya tidak terlihat sebagai duplikat |
| **Q4** | Kolom "Parameter dari Lincah" tampil terbuka atau ringkas? | Terbuka = 4 baris selalu terlihat; ringkas = satu baris "SELLER-A · STORE-JKT-01 ▾" | **Ringkas** satu baris, bisa dibuka (hemat ruang drawer 396px) |
| **Q5** | Nama tab Entity: pakai `ref.client_id`, atau `label` set `refs[]`, atau nama perusahaan kontak? | `Entity · SELLER-A` vs `Entity · Toko Maju` vs `Entity · PT Maju Jaya` | Pakai `label` bila ada, jika tidak `ref.client_id` (sesuai 13A: `label?` per set) |
| **Q6** | Kontak dengan **beberapa set** `refs[]` (multi-store): satu tab Entity atau satu pilihan scope? | Seller punya STORE-JKT-01 dan STORE-BDG-02 | Satu tab, hasil gabungan; pemisahan per store ditunda (OQ-2a PRD masih open) |
| **Q7** | Perlu saya cek build **dev-app** untuk memastikan "Linked Conversations" memang sudah ada di sana? | Repo lokal prod-2.8.3.1; dev bisa lebih baru | Ya, hanya bila kamu berkenan login dev. Tanpa itu, grup Related tetap mengikuti repo |

Dari v1 yang belum dijawab, defaultnya tetap rekomendasi sebelumnya: Ticket Detail tidak dibangun (A), Add tetap toast (E), posisi section tidak berubah (F).

## 8. Rencana verifikasi (klik mouse asli lewat CDP, `node --check` dulu)

| Kelompok | Yang dicek |
|---|---|
| Struktur | Hanya satu section `rel`; `lconv` dan `ltic` hilang; urutan section lain tidak berubah |
| Pembeda This | Judul grup LINKED dan RELATED ada; Linked hanya Ticket; Related hanya Conversation; chat aktif tidak ada di Related; teks "via label" ada |
| Chip label | Klik chip ganti daftar Related; maks 7 chip lalu "+N More" |
| Chip objek | `Ticket` menyembunyikan Related; `Conversation` menyembunyikan Linked; badge tab tetap |
| Batas tampil | Linked 5, Related 3, Entity 4, lalu See all (N) |
| Entity | Blok parameter read-only (tidak ada input); teks "cocok:" benar per kartu; `Tanpa conversation` dan `Closed` tampil; tag `Linked` sesuai Q3 |
| Chip AWB | Tidak ada di This; muncul di Entity; aktif = hanya ticket ber-AWB, conversation hilang; pindah ke This = hilang + reset |
| Empty state | 4 kondisi bagian 4b masing-masing teksnya benar; c1 menampilkan state grup |
| Per percakapan | c16/c12/c1/lainnya beda isi, tanpa kebocoran antar percakapan |
| Persisten | Tutup-buka drawer → tab This, chip Semua |
| Regresi | Collapse header, Tags picker, Contact Information, Create Ticket, Cost Simulation, Esc berlapis |
| Visual | Crop drawer, scroll ke section Relation, `vision_analyze` pada tiap tab |

Setelah selesai: bersihkan `_cp_*`, skrip probe, dan PNG.

## 9. Risiko dan batasan

| Risiko | Penjelasan |
|---|---|
| Sisi Entity tidak punya implementasi sama sekali | 0 kode `ref.*` di BE; prototype hanya mensimulasikan PRD Draft |
| Spesifikasi masih open | OQ-2a (client vs store, hierarki), OQ-2d (contactId vs custom property), OQ-18b (AWB mana), OQ-18c (promote-to-link). Prototype memilih default dan akan menandainya |
| Conversation masuk entity lewat apa? | PRD 12A hanya merinci filter **ticket**; cara conversation dicocokkan ke entity tidak dirinci. Prototype mengasumsikan lewat kontak yang sama atau kontak ber-`client_id` yang sama; ini asumsi |
| Repo lokal bisa lebih lama dari dev | Catatan memori: build dev bisa lebih baru dari checkout lokal (lihat Q7) |
| Panel menjadi panjang di drawer 396px | Dibatasi lewat limit tampil, parameter ringkas, dan See all |
| Contact Information (desain dari gambar) tidak punya section "External References" | PRD 13A FR-002 mengharuskannya di Contact Detail. Tidak diubah di sini karena desain gambar sudah dikunci; dicatat sebagai tindak lanjut |

## 10. Di luar scope

Ticket Detail (surface kedua), alur unlink label sungguhan, Global Search + promote-to-link, Contact Detail (AC-34), alur manual-link 2A, perubahan modal Create Ticket agar menambah baris ke panel, edit external-ref dari grup (14A).

## 11. Estimasi

Menengah: satu section tetapi dua tab dengan data berlapis, sekitar 200 baris JS/CSS, dan tes CDP sekitar 60 asersi. Hanya menyentuh prototype dan skill.
