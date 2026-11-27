# Plan v3: Relation panel IA-1 — "This" hanya hasil relasi, "Entity" dari parameter di Contact

> Status: **PLAN ONLY — belum ada kode prototype yang diubah.**
> Tanggal: 2026-11-18
> Menggantikan: `2026-11-18_ia1-relation-panel-apply-v2-this-vs-entity.md` (v2 → SUPERSEDED)
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`
> Sumber desain: `prototypes/relation-panel-both-surfaces.html` (IA-1)
> Sumber aturan: PRD `req-lincah-ticket` 12A, 13A, 14A, 17A, 18A + brief `Assessments/req-lincah-ticket/relation-panel-detail-views/`
> Sumber kode: FE `omnichannel-satuinbox-fe` @ `c1d0dcc1`, BE `omnichannel-satuinbox-be` @ `842acd6f`

## 0. Keputusan yang sudah settled (jawaban user, 2026-11-18)

| # | Keputusan | Dampak ke desain |
|---|---|---|
| 1 | "Hasil relasi" = relation label dari Global Search; "linked" = ticket yang dibuat dari chat | Dua hal ini **mekanisme berbeda** dan tidak boleh dicampur |
| 3 | Tab **This** dan **Entity** tidak punya hubungan; tujuan datanya beda | **Tidak ada** de-duplikasi, **tidak ada** tag "Linked" di Entity, dua sumber data terpisah |
| 4 | Parameter Lincah **diatur di Contact**. Section Entity hanya menampilkan data berdasarkan parameter yang sudah di-set | **Tidak ada** blok "Parameter dari Lincah" di tab Entity (v2 salah) |
| 5 | Nama tab tetap **Entity**; client contact sudah mewakili nama entity | Tidak ada sufiks `Entity · SELLER-A` |
| 6 | `ref.*` / metadata jadi **section terpisah di Contact Information, paling bawah setelah field default** | Contact Information (yang baru dibuat) ditambah satu section |
| 7 | **Linked conversation seharusnya ada di Ticket; linked ticket ada di Conversation.** Jangan ditaruh di section Relation tab This | Linked Tickets tetap section sendiri seperti sekarang. Section Relation tidak memuat "Linked" |

### Dampak keputusan 7 (penting)
Ini cocok dengan repo: FE sudah punya section **Linked Tickets** di conversation detail dan section **Linked Conversation** di ticket detail (`TicketDetailsDrawer.tsx:1283`, tampil bila `conversationId` ada). Pemisahan "linked vs hasil relasi" jadi **otomatis lewat pemisahan section**, jadi pembeda tidak perlu dua grup di dalam satu tab (rencana v2 dibuang).

Ini juga **menjawab OQ-18a** di PRD 18A ("Linked Tickets existing di-refactor masuk panel atau dibungkus?"): jawabannya **tidak digabung**. PRD 18A FR-001 / AC-FR-001a (menggantikan Linked Tickets) dan FR-002 (tab This berisi linked tickets) harus dipatch setelah prototype disetujui (lihat bagian 9).

## 1. Struktur akhir drawer detail percakapan

```
… Cost Simulation
Linked Conversations   ← section lama prototype (lihat Q-B)
Linked Tickets  5      ← TETAP, tidak diubah (ticket.conversationId = chat ini)
Relation               ← BARU (IA-1), menggantikan hanya yang disebut di Q-B
   [ This ] [ Entity ]
   ( Semua ) Conversation  Ticket        [🔗 AWB · JNE123]   ← chip AWB hanya di Entity
   …
Conversation Attributes …
```

Posisi default section Relation: tepat setelah Linked Tickets (relasi berdekatan). Di FE asli ia ada paling bawah setelah Tags; posisi di prototype tidak mengikat.

## 2. Tab "This" — hasil relasi (relation label)

Isi = item yang berbagi **relation label** dengan chat aktif. Sama dengan perilaku `RelationLabelSection` di repo.

```
This                                       3
[🔗 AWB • JNE123 ×] [🔗 client • SELLER-A ×]   ← chip label (maks 7 lalu "+N More"), klik = ganti daftar
( Semua ) Conversation  Ticket
  [WA · CV-000123 …………… Conversation]   ← chat aktif dikecualikan
        via AWB • JNE123
  [TKT-1172 AWB belum update … Done]      ← hanya jika Q-A = ya
        via AWB • JNE123
  See all (N)
```

Aturan (semua dari repo):
- Daftar tergantung **chip label terpilih** (default chip pertama).
- Chat aktif **tidak ikut** tampil. Batas tampil 3, lalu "See all (N)".
- Chip label punya tombol × (unlink); di prototype hanya toast "Hapus label" (alur konfirmasi tidak dibangun).
- Keterangan "via <label>" di kartu menunjukkan **label penyebab relasi**.
- Tidak ada pengelompokan "Linked"/"Related" (itu pemisahan section, bukan grup di tab).
- Tidak ada label → empty state putus-putus (komponen `RelationEmptyState` repo): "Relation".

## 3. Tab "Entity" — berdasarkan parameter yang di-set di Contact

Sumber tunggal = **`metaData.refs[]` milik contact** (yang tampil di Contact Information, bagian 4). Tab ini **tidak menampilkan parameter**, hanya hasilnya.

Aturan dari PRD (dipakai sebagai ketentuan data):
| Ketentuan | Sumber | Penerapan di prototype |
|---|---|---|
| Entity dicocokkan dari `ref.client_id` / `ref.store_id` (dan `ref.partner_id`) | 12A FR-001, 17A | Item dicocokkan lewat parameter contact |
| `ref.namespace` membatasi semua key (client_id sama beda namespace = entity berbeda) | 17A | Dummy memakai satu namespace; tidak ada pencampuran |
| Chip AWB: hanya **ticket**, conversation hilang | 12A FR-005, 18A FR-004 | Persis |
| Ticket **tanpa conversation** tetap tampil | 12A FR-002 / AC-37 | Tag kecil `Tanpa conversation` |
| Conversation **closed** tetap tampil | 12A FR-002 / AC-37 | Tag kecil `Closed` |
| Paginasi / See all untuk entity besar | 18A FR-007 | Tampil 4, lalu "See all (N)" |
| WA group belum dipetakan tidak auto-menampilkan ticket tak terkait | 14A FR-005 / AC-32 | Empty state khusus |

Tampilan:
```
Entity                                     6
( Semua ) Conversation  Ticket   [🔗 AWB · JNE123] [🔗 AWB · JNT456]
  [TKT-1172 AWB belum update …… Done]
        cocok: ref.tracking_no · ref.client_id
  [TKT-1155 refund …… In Progress]  [Tanpa conversation]
        cocok: ref.client_id
  [WA · CV-000098 …… Conversation]  [Closed]
        cocok: ref.client_id
  See all (6)
```
Empty state (tiap kondisi teks sendiri):
| Kondisi | Teks |
|---|---|
| Contact belum punya `refs` | "Contact ini belum punya referensi eksternal. Referensi diatur di Contact Information." |
| Chat grup WA belum dipetakan | "Grup ini belum dipetakan ke seller. Pemetaan dilakukan dari detail grup." |
| Punya refs tetapi tidak ada item | "Belum ada ticket atau percakapan lain untuk entity ini." |
| Filter menyisakan 0 | "Tidak ada relasi di filter ini." |

Aturan chip AWB (18A AC-FR-004a/b/c, FR-005):
- Hanya di tab Entity; satu chip per AWB yang ada di katalog contact; warna ungu + prefix nilai (`AWB · JNE123`), beda dari chip objek biru.
- Aktif → hanya ticket ber-AWB itu, conversation hilang.
- Pindah ke tab This → chip AWB hilang dan filter reset; kembali ke Entity → chip tidak aktif.

## 4. Contact Information — section baru "External References" (keputusan 6)

Ditambah di bawah field default (setelah **Instagram**), **section terpisah**, bukan field biasa.

```
[… Facebook / Instagram (field default, tidak berubah) …]
─────────────────────────────────────
External References                       ← judul section terpisah, tampil bila ada set
┌ Set 1 · Toko Jakarta ──────────────┐
│ ref.namespace   lincah              │   ← read-only
│ ref.client_id   SELLER-A            │
│ ref.store_id    STORE-JKT-01        │
│ ref.partner_id  (kosong)            │
│ ref.tracking_no JNE123              │
└─────────────────────────────────────┘
┌ Set 2 · Toko Bandung ──────────────┐
│ … STORE-BDG-02 / JNT456 …           │
└─────────────────────────────────────┘
```
Aturan (13A FR-001/002, AC-FR-002b/c/d):
- Satu card per set, urutan stabil, label set opsional.
- Section **disembunyikan** bila contact tidak punya `refs` (form lama tidak berubah).
- Terpisah dari field Tag/field default; tidak ikut "submit".
- **Sumber data yang sama** dengan tab Entity: mengubah data `refs` di dummy mengubah Entity, jadi dua fitur terbukti konsisten.

## 5. Data dummy (per percakapan; semuanya DUMMY karena sisi Entity belum ada di BE)

| Percakapan | This | Entity | Contact Information |
|---|---|---|---|
| **c16 Budi Santoso** | label `AWB • JNE123` + `client • SELLER-A`; 3 conversation (+ ticket bila Q-A) | 2 set refs → 6 item (ticket ber-AWB, ticket standalone, conversation closed, dst) | 2 card External References |
| **c12 Ryan Brown** | tidak ada label → empty state | 1 set parsial (client_id saja) → 2 item | 1 card External References |
| **c1 Carlos (grup WA)** | empty | "Grup belum dipetakan" | section tidak tampil |
| Lainnya | empty | "Contact belum punya referensi" | section tidak tampil |

## 6. Yang TIDAK berubah (dijaga)

- Section **Linked Tickets** (apa adanya).
- Field default Contact Information, 11 field, urutan, ejaan, layar sub-drawer, Esc berlapis.
- Tags, Cost Simulation, template block, Create Ticket modal.

## 7. Langkah kerja

1. Data: perluas `CC_DATA` dengan `refs[]`; `REL_DATA` (label + related, entity items); satu helper `entityFor(convId)` yang membaca `refs` contact (sumber tunggal).
2. Contact Information: render section External References (tampil bersyarat, card per set, read-only).
3. CSS: blok `.rel-*` (tab, chip biru, chip AWB ungu, kartu, "via/cocok" caption, tag kecil, empty); `.cs-refs` untuk section contact.
4. Markup: satu `data-cdsec="rel"` (setelah Linked Tickets).
5. JS: `renderRelation`, `setRelTab`, `setRelChip`, `setRelLabel`; reset default saat `openCD()`.
6. Verifikasi (bagian 8) dengan klik mouse asli, lalu bersihkan probe; perbarui skill.

## 8. Rencana verifikasi

| Kelompok | Yang dicek |
|---|---|
| Struktur | Linked Tickets tetap ada dan tidak berubah; satu section `rel`; urutan section lain sama |
| Tab This | Chip label tampil; klik chip ganti daftar; chat aktif tidak ada; "via <label>" benar; tidak ada judul LINKED/RELATED; empty state Relation bila tak berlabel |
| Tab Entity | Tidak ada blok parameter; "cocok:" benar; `Tanpa conversation`, `Closed` tampil; limit 4 + See all (N) |
| Independensi | Klik chip di This tidak mengubah Entity; tidak ada tag "Linked" di Entity; item sama boleh di dua tab tanpa penanda |
| Chip AWB | Tidak di This; muncul di Entity; aktif = ticket saja; pindah ke This = hilang + reset; satu chip per AWB |
| Sumber tunggal | Data Entity c16 konsisten dengan refs di Contact Information (client_id/AWB sama) |
| Contact Information | Section di bawah Instagram; terpisah; read-only; card sesuai jumlah set; **tersembunyi** untuk contact tanpa refs; 11 field default tidak berubah |
| Empty state | 4 kondisi bagian 3 dan c1 grup |
| Regresi | Collapse header, Tags, Esc berlapis (Contact Info → tag picker → drawer), Create Ticket, Cost Simulation |
| Visual | Crop drawer dan layar Contact Information, scroll ke section, `vision_analyze` tiap tab |

## 9. Pertanyaan terbuka (dengan contoh dan rekomendasi)

| # | Pertanyaan | Contoh | Rekomendasi |
|---|---|---|---|
| **Q-A** | (Jawaban kamu atas "maksudnya tiket berlabel?": ya, ini maksudnya.) Di tab **This**, ikut tampilkan **tiket** yang berlabel sama dengan chat aktif? | Chat Budi berlabel `AWB • JNE123`. Tiket TKT-1172 juga berlabel `AWB • JNE123` (label bisa ditempel ke tiket lewat Global Search). Apakah TKT-1172 tampil di tab This chat Budi? Di repo sekarang **tidak** (halaman conversation hanya menampilkan conversation berlabel). Beda dengan **Linked Tickets**, yang hanya berisi tiket yang dibuat dari chat itu | **Ya, tampilkan.** Itu yang kamu minta awal ("ticket yang direlasikan ke conversation active"), dan BE sudah mendukung (filter `relationLabelKey` di tiket). Efeknya: chip `Semua/Conversation/Ticket` jadi berguna di tab This |
| **Q-B** | Section **"Linked Conversations"** yang sudah ada di prototype (4 kartu WA/Email/Telegram/Widget, dari screenshot kamu sebelumnya) mau diapakan? Di repo FE tidak ada section ini, dan keputusan 7 bilang linked conversation hidup di Ticket | Buka chat apa pun → tampil 4 kartu yang sama persis | **Biarkan dulu** (itu hasil replika screenshot-mu, bukan bagian tugas ini). Kalau memang harus dihapus dari drawer conversation, bilang |
| **Q-C** | Di Contact Information, parameter `ref.*` **read-only** atau bisa diedit agent? | Kamu bilang "diatur di contact". PRD 13A FR-002 menetapkan **read-only di UI agent**; penulisan lewat Open API Lincah, dan agent hanya boleh mengedit dari panel detail **grup** (14A) | **Read-only** (ikut PRD). Edit dari grup (14A) di luar scope sekarang |

Default yang saya pakai bila tidak ada koreksi (cukup sebut nomornya kalau mau ubah):
1. Kartu Entity memuat caption kecil "cocok: ref.client_id" (pembeda dasar kecocokan, **bukan** blok parameter).
2. Contact dengan beberapa set `refs` → **satu tab Entity** gabungan (PRD OQ-2a belum memutuskan hierarki client > store).
3. Satu chip AWB **per AWB** di katalog contact (PRD OQ-18b belum memutuskan "AWB mana").
4. Ticket Detail **tidak dibangun** (prototype tidak punya halaman itu); kartu tiket hanya toast.
5. Tombol Add tetap toast.
6. Kontak yang cocok dengan entity untuk **conversation** diasumsikan lewat contact yang membawa `ref.client_id` sama (PRD 12A hanya merinci filter ticket, bukan conversation; ini asumsi).

## 10. Tindak lanjut dokumen (BUKAN bagian pekerjaan sekarang)

Sesuai `AGENTS.md` (Phase 0), perubahan keputusan ini perlu masuk ke dokumen sebelum PRD dipatch. Usulan, dikerjakan **setelah prototype disetujui** dan dengan persetujuanmu:
1. Perbarui `relation-panel-detail-views-change-intake-brief.md` (OQ-01/OQ-18a dijawab: tidak digabung; Entity tanpa blok parameter; tab Entity tidak berhubungan dengan This).
2. Patch PRD `18A`: FR-001, FR-002 (tab This tidak berisi linked tickets), AC-FR-001a, AC-FR-002a/b, §6b, OQ-18a.
3. Patch PRD `13A`: tambah ketentuan posisi section External References (paling bawah, setelah field default) di FR-002-UI.
4. Catat bahwa `18A` AC-FR-002c ("isi Entity identik di dua surface") masih berlaku dan sudah sejalan dengan keputusan 3.

## 11. Risiko

| Risiko | Penjelasan |
|---|---|
| Sisi Entity belum ada kode di BE (0 kemunculan `ref.*`) | Prototype mensimulasikan PRD Draft; data semuanya dummy |
| Section Linked Tickets lama menampilkan 5 tiket identik di semua chat | Sudah begini sebelum tugas ini (data palsu menyebar antar percakapan). Tidak diubah di sini; **usulan terpisah** bila mau dibuat per percakapan |
| Cara conversation dicocokkan ke entity tidak dirinci PRD | Asumsi default #6 |
| PRD 18A dan 13A akan berselisih dengan prototype sampai dipatch | Ditandai di bagian 10 |
| Panel panjang di drawer 396px | Limit tampil + See all |

## 12. Di luar scope

Ticket Detail (surface kedua), alur unlink label sungguhan, Global Search + promote-to-link, Contact Detail AC-34 versi PRD, manual link 2A, edit `ref.*` dari grup (14A), perubahan modal Create Ticket.

## 13. Estimasi

Menengah: tiga bagian (Contact Information, tab This, tab Entity) dengan satu sumber data bersama, ±220 baris JS/CSS, tes CDP ±70 asersi.
