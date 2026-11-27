# Plan: Terapkan IA-1 (Relation panel — Tab × Filter) ke prototype inbox

> Status: **SUPERSEDED by `2026-11-18_ia1-relation-panel-apply-v2-this-vs-entity.md`** (v2 membaca kode FE/BE dan parameter Lincah; v1 hanya memakai data dummy referensi). Jangan dipakai lagi.
> Tanggal: 2026-11-18
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`
> Sumber desain: `prototypes/relation-panel-both-surfaces.html` (layout "IA-1 · Tab×Filter")
> Sumber aturan: `PRD/req-lincah-ticket/18A-relation-panel-detail-views.md` (Draft, desain terkunci = IA-1) dan brief `Assessments/req-lincah-ticket/relation-panel-detail-views/relation-panel-detail-views-change-intake-brief.md`

## 1. Tujuan (satu kalimat)

Di drawer detail percakapan, gabungkan **Linked Conversations** + **Linked Tickets** menjadi **satu section "Relation"** dengan dua tab (**This Conversation** / **Entity · <nama>**) dan chip filter (**Semua / Conversation / Ticket**, plus chip **AWB** di tab Entity).

## 2. Kondisi sekarang di prototype (sudah dicek ke kode)

| Hal | Sekarang | Lokasi |
|---|---|---|
| Section **Linked Conversations** | 4 kartu hardcoded (WA/Email/Telegram/Widget, semua "CV-000123"), tombol `Add` | `data-cdsec="lconv"` ± L1526 |
| Section **Linked Tickets** | 5 baris hardcoded, badge angka merah `5`, `See all` | `data-cdsec="ltic"` ± L1537 |
| CSS kartu | `.lc-*` (conversation), `.lt-*` (ticket), `.seeall` | ± L883, L909-929 |
| Handler | `Add` hanya diberi ikon `+` (belum ada aksi), `See all` hanya toast | L3358, L3516 |
| Data per percakapan | **Tidak ada.** Dua section ini sama persis untuk semua percakapan | — |
| Tombol "Create Ticket" (header drawer) | Membuka modal buat tiket, hanya toast "Tiket dibuat" | L3508, L3668 |
| Tag, Contact Info, Cost Simulation | Sudah per-percakapan / terpisah, **tidak boleh terganggu** | — |

Catatan: Section **Relation (chip ungu AWB/client)** yang ada di file referensi sebagai "kondisi sekarang v2.8.3" **tidak ada** di prototype inbox ini. Jadi untuk prototype ini yang digantikan hanya dua section di atas.

## 3. Hasil akhir yang dibayangkan (contoh nyata)

Buka percakapan **Budi Santoso** → drawer → satu section:

```
Relation                                   [ⓘ] [+ Add] [v]
┌──────────────────────┬───────────────────────────┐
│ This Conversation  3 │ Entity · PT Maju Jaya   5 │   ← tab (garis bawah biru di yang aktif)
└──────────────────────┴───────────────────────────┘
( Semua )  Conversation  Ticket                        ← chip objek (biru)
  [kartu TKT-1190 retur barang ........ In Progress]
  [kartu TKT-1188 salah kirim ......... Completed]
  [kartu WA  CV-000123 .................. Conversation]
  See all
```

Klik tab **Entity · PT Maju Jaya** → muncul chip ungu `🔗 AWB · JNE123`. Klik chip itu → hanya ticket ber-AWB JNE123. Pindah balik ke tab This → chip AWB hilang dan filter AWB direset.

## 4. Aturan yang harus diikuti (dari PRD 18A, bukan karangan)

| Aturan | Sumber | Dampak ke prototype |
|---|---|---|
| Dua tab: `This Conversation` (eksplisit) vs `Entity` (turunan dari `metaData.ref`) | FR-002 | Dua daftar data berbeda |
| Isi tab **Entity identik** di conversation detail dan ticket detail | AC-FR-002c | Satu fungsi `entityItems()` dipakai bersama |
| Chip objek `Semua/Conversation/Ticket` berlaku di **kedua** tab | FR-003 | Satu fungsi filter |
| Chip **AWB** hanya di tab Entity, hanya menyaring **ticket**, conversation diabaikan | FR-004a/b | Chip dirender kondisional |
| Pindah ke tab This saat AWB aktif → filter AWB **reset** | AC-FR-004c | Reset di `setTab` |
| Chip AWB ungu + prefix nilai, beda dari chip objek biru | FR-005 | Dua gaya chip |
| **Global search tidak ada di dalam panel** | FR-006 | Tidak membuat kolom search di panel |
| Entity besar → See all / paginasi, tidak muat semua | FR-007 | Tampil 4 teratas + "See all" |
| Reuse komponen, bukan fork | §8 | Kartu memakai satu renderer |

## 5. Pendekatan teknis

### 5.1 Data (per percakapan, mengikuti pola `S.xById` + resolver malas yang sudah dipakai di prototype ini)

```js
var REL = {                       // diisi malas lewat relFor(convId), seed dari ROWS
  // convId: { entity:{name, key:'ref.client_id', value:'SELLER-A'},
  //           awb:'JNE123',
  //           thisItems:[ {kind:'ticket'|'conv', ...} ],
  //           entityItems:[ ... ] }
};
```

- **Budi Santoso (c16)** = contoh lengkap (ada This + Entity + AWB), dipakai untuk demo.
- **Ryan Brown (c12)** = contoh sedang (ada ticket linked, entity kecil).
- Percakapan lain = **empty state** `Belum ada relasi` (garis putus-putus), supaya terlihat jelas tidak ada data palsu yang bocor (prinsip yang sama dengan unassigned/tag).
- Kartu conversation memakai gaya `.lc-*` lama (ikon channel bulat + id + cuplikan pesan).
- Kartu ticket memakai gaya `.lt-*` lama (judul + "created by" + badge status 4 warna) supaya konsisten dengan yang sudah dibuat. Badge conversation = pil biru "Conversation".

### 5.2 Markup (mengganti dua section)

Hapus `data-cdsec="lconv"` dan `data-cdsec="ltic"`, ganti satu:

```html
<div class="cd-sec" data-cdsec="rel">
  <div class="cd-sec-h"><span class="st">Relation</span><span class="info">INFO</span>
    <span class="addb" id="relAdd">PLUS Add</span><span class="chev">CHEV</span></div>
  <div class="cd-sec-b" id="relBody"></div>   <!-- dirender JS -->
</div>
```

Posisi section tetap di tempat Linked Conversations semula (setelah Cost Simulation, sebelum Conversation Attributes), supaya urutan section lain tidak berubah.

### 5.3 CSS (tambahan kecil, memakai ulang kelas lama)

- `.rel-tabs` / `.rel-tab(.on)` — garis bawah biru `#2563EB`, hitungan abu kecil (dari referensi).
- `.rel-chips` / `.rel-chip(.on)` — pil biru; `.rel-chip.awb` — ungu (`#FAF5FF` / `#7E22CE` / border `#E9D5FF`; `.on` = `#F3E8FF`).
- `.rel-empty` — kotak putus-putus.
- Variabel warna ungu tidak ada di `:root` prototype ini → ditulis lokal di blok `.rel-*` (tidak mengubah `:root` global).

### 5.4 JS

- `relState = {tab:'this', chip:'all'}` (di-reset saat `openCD()`, karena dibuka untuk percakapan lain).
- `renderRelation()` — tab + chip + daftar + "See all", satu jalur filter.
- `setRelTab(t)` — jika pindah ke `this` dan chip = `awb` → `chip='all'` (AC-FR-004c).
- Chip **AWB** dirender hanya jika `tab==='entity'` dan percakapan punya `awb`.
- Filter AWB: `item.kind==='ticket' && item.awb===AWB` (conversation tidak lolos).
- Hitungan di badge tab = jumlah **sebelum** filter chip (supaya angka tidak berubah-ubah saat difilter, sama seperti referensi).
- `See all` → tetap toast "Lihat semua relasi" (sama seperti section lain di prototype).
- Daftar tab Entity dipotong **4 item** + "See all (N)" (FR-007).
- Panggil `renderRelation()` dari `openCD()`; daftar ter-render ulang saat tab/chip diklik.

### 5.5 Tombol `Add` (Linked Conversations punya tombol ini sekarang)

Referensi IA-1 tidak punya tombol Add. Tapi tombol `Add` sudah ada di prototype dan hilang diam-diam akan terasa regresi. **Usulan:** pertahankan di header section Relation, klik → toast "Tautkan percakapan/tiket (manual link — 2A)". Jangan bangun alurnya (itu PRD 2A, di luar 18A).

## 6. Langkah kerja (urut, tiap langkah kecil)

1. **Seed data**: tulis `REL_DATA` untuk c16 dan c12 + `relFor(id)` (kosong untuk lainnya).
2. **CSS**: tambah blok `.rel-*` setelah blok `.lt-badge`. Hapus `.lc-*`/`.lt-*` **tidak** dilakukan (dipakai ulang oleh kartu baru).
3. **Markup**: ganti dua `cd-sec` jadi satu `data-cdsec="rel"`.
4. **JS render**: `renderRelation`, `setRelTab`, `setRelChip`, delegasi klik pada `#relBody`.
5. **Kait**: panggil dari `openCD()`; reset `relState`; pastikan `Add` + chevron header + ikon info tetap diberi ikon oleh loop boot yang sudah ada (L3356-3358: `.info`, `.addb`).
6. **Pastikan regresi nol**: urutan section lain, collapse header (klik header tidak boleh terpicu oleh tab/chip), tombol `.addb` tidak ikut toggle collapse (sudah dijaga di L3485).
7. **Verifikasi** (bagian 8), lalu **bersihkan probe**.
8. Perbarui referensi skill `satuinbox-html-prototype` (pola tab+chip, pelajaran dari tes).

## 7. Pertanyaan terbuka (butuh keputusan kamu) — tiap opsi dijelaskan dengan contoh

| # | Pertanyaan | Penjelasan + contoh | Rekomendasi |
|---|---|---|---|
| **A** | **Ticket Detail ikut dibuat?** | File referensi punya dua surface (Conversation Detail dan Ticket Detail). Prototype inbox ini **hanya punya drawer percakapan**, tidak ada halaman detail tiket. Contoh: kalau diklik kartu `TKT-1190`, sekarang tidak ada tujuan. | **Tidak** — hanya sisi Conversation. Kartu tiket cukup memunculkan toast "Membuka TKT-1190". |
| **B** | **Layar "Entity · …" menamai entity dengan apa?** | Tab Entity butuh nama kelompok. Contoh: `Entity · Seller A` (dari referensi) atau `Entity · PT Maju Jaya` (nama perusahaan di Contact Information Budi yang baru kita buat). | Pakai **nama perusahaan di Contact Information** (Budi → `PT Maju Jaya`), agar dua fitur terlihat saling nyambung. |
| **C** | **Chip AWB: nilai berapa yang ditampilkan?** (= OQ-18b di PRD, masih open) | Satu entity bisa punya banyak AWB. Contoh: chip tunggal `AWB · JNE123`, atau satu chip per AWB aktif. | Satu chip dengan satu AWB (`JNE123`), sama seperti referensi. Soal "AWB mana" itu keputusan PM/BE, bukan prototype. |
| **D** | **Percakapan lain (selain Budi dan Ryan) tampil apa?** | Sekarang semua percakapan memperlihatkan 5 tiket yang sama (data palsu yang bocor). Contoh: buka Carlos Newmann → "Belum ada relasi". | **Empty state.** Konsisten dengan aturan "jangan memalsukan nilai". Jika mau demo penuh di semua, bilang. |
| **E** | **Tombol `Add` dipertahankan?** | Lihat 5.5. | Pertahankan sebagai toast saja. |
| **F** | **Urutan section Relation** | Tetap di posisi Linked Conversations (setelah Cost Simulation) atau pindah naik ke dekat atas? Referensi menaruhnya di tengah, setelah Assignee/Attributes. | Tetap di posisi lama. |

## 8. Rencana verifikasi (klik mouse asli lewat CDP, bukan `.click()`)

Syntax: `node --check` pada skrip terakhir → harus `SYNTAX_OK`.

| Kelompok | Yang dicek |
|---|---|
| Struktur | Hanya satu section `rel`; `lconv` dan `ltic` tidak ada lagi; urutan section lain tidak berubah |
| Tab | Default tab This aktif; klik Entity → aktif, isi berganti; badge hitungan benar (3 dan 5 untuk Budi) |
| Chip objek | Semua/Conversation/Ticket menyaring benar di kedua tab; hitungan badge tab tidak berubah saat difilter |
| Chip AWB | Tidak ada di tab This (AC-FR-004b); muncul di Entity; klik → hanya ticket ber-AWB; **conversation hilang** (AC-FR-004a); pindah ke This → chip hilang **dan** filter reset (AC-FR-004c); balik ke Entity → chip tidak aktif |
| Gaya | Chip AWB ungu, chip objek biru (cek `getComputedStyle`); tab aktif garis biru |
| Skala | Entity > 4 item → hanya 4 tampil + `See all (N)` (FR-007) |
| Per percakapan | Budi dan Ryan beda isi; Carlos → empty state; tidak ada kebocoran data |
| Persisten | Tutup-buka drawer → tab dan chip kembali ke default (This / Semua) |
| Regresi | Collapse header; ikon info; tombol Add tidak menutup section; Tags picker, Contact Information, Create Ticket, Cost Simulation template block tetap jalan; Esc berlapis tetap benar |
| Visual | Crop drawer + `vision_analyze`; scroll ke section Relation sebelum screenshot (belajar dari sesi sebelumnya: screenshot satu layar sering tidak menangkap bagian bawah) |

Setelah selesai: `rm -rf _cp_* _*.py *.png` sehingga folder hanya berisi file HTML utama.

## 9. Risiko dan trade-off

| Risiko | Mitigasi |
|---|---|
| Data tiket/percakapan di panel baru **dibuat-buat** (dummy), bukan dari alur Create Ticket | Tandai jelas sebagai data dummy di laporan; Create Ticket yang sudah ada **tidak** diubah untuk menambah baris (di luar scope; bisa jadi tindak lanjut) |
| Dua section lama hilang → user yang hafal "Linked Tickets" mencari | Sama persis dengan keputusan PRD 18A (menggantikan, lihat AC-FR-001a) |
| PRD 18A masih **Draft**, OQ-18a (refactor vs bungkus) belum dikunci | Prototype menganut "satu section menggantikan"; itu sikap PRD, bukan fakta final. Catat di laporan |
| Chip AWB hanya relevan ke ticket | Diterapkan sesuai AC-FR-004a; dijelaskan di tooltip chip bila perlu (tidak dibangun kecuali diminta) |
| Panel panjang di drawer 396px | Entity dibatasi 4 item + See all |

## 10. Di luar scope (sengaja tidak dikerjakan)

- Ticket Detail surface (lihat pertanyaan A).
- Global search + promote-to-link (FR-006: di luar panel; OQ-18c).
- Contact Detail (AC-34, surface ketiga di PRD).
- Alur manual-link 2A sungguhan.
- Layout IA-3 dan tombol "Sekarang (v2.8.3)" dari file referensi (itu alat perbandingan desain, bukan fitur).
- Mengubah modal Create Ticket agar menambah baris ke panel.

## 11. Estimasi kerja

Kecil-menengah: sekitar 1 sesi (satu section, satu fungsi render, ±120 baris JS/CSS, tes CDP ±40 asersi). Tidak menyentuh file lain selain prototype dan skill.
