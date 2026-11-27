# Plan: Kirim Template Pesan — Pilihan Template + Isi Lengkap (WA API, jendela 24 jam)

> Status: IMPLEMENTED 2026-11-18. Keputusan user: modal 2 panel, template terkunci ditampilkan, **composer langsung terbuka setelah kirim** (override rekomendasi), biaya dicatat di Cost Simulation drawer, gambar contoh = banner yang sudah ada, prefill hanya nama kontak, template EN ikut tampil.
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`
> Pemicu: tombol **Kirim Template Pesan** di banner "Percakapan Tidak Aktif" (`#fbTemplate`, ~L1070). Sekarang hanya toast (`~L2898`).

## Goal
Klik **Kirim Template Pesan** → muncul **pemilih template** berisi daftar template **lengkap beserta isinya** (header, body, footer, tombol), agent memilih satu, mengisi variabel, melihat preview bubble WhatsApp, lalu mengirim. Setelah terkirim, template muncul sebagai bubble di thread.

## Dasar produk (dari PRD, bukan karangan)
Sumber: `PRD/Broadcast/prd-whatsapp-api-template-builder.md`, `PRD/Broadcast/PRD Broadcast - approval workflow.md`.
| Fakta | Dampak ke UI |
|---|---|
| Komponen template: **Header** (NONE/TEXT/IMAGE/VIDEO/DOCUMENT/LOCATION), **Body** (variabel `{{1}}` atau `{{nama}}`), **Footer**, **Buttons** (QUICK_REPLY, URL, PHONE_NUMBER, COPY_CODE) | Preview harus menampilkan keempat komponen |
| Kategori: **MARKETING** dan **UTILITY** saja (AUTHENTICATION di luar scope) | Badge kategori; tidak ada template OTP |
| Status dari webhook Meta: APPROVED / PENDING / REJECTED / DISABLED | Hanya **APPROVED** yang bisa dikirim; lainnya tampil terkunci |
| Tiap variabel wajib punya sample; satu format parameter per template | Form variabel: semua field wajib diisi |
| Bahasa saat ini EN / ID | Badge bahasa |
| UTILITY di dalam jendela 24 jam biasanya gratis; di luar jendela **berbayar**; MARKETING selalu berbayar | Percakapan ini di **luar** jendela 24 jam → semua template berbayar. Tampilkan catatan indikatif |
| Template dikelola di Meta/halaman Broadcast, bukan dibuat di inbox (PRD WhatsApp official: shortcut only) | Tidak ada "buat template" di pemilih; cukup tautan **Kelola template** |

## Desain UX

### 1. Bentuk: modal dua panel (bukan dropdown kecil)
Isi template panjang (header+body+footer+tombol) tidak muat di dropdown. Rekomendasi: **modal ~860×560**, reuse `.ov` + `.md` (pola `#linkOv` / `#mxOv`), satu panel kiri untuk daftar, satu kanan untuk isi.

```
┌ Kirim Template Pesan ───────────────────────────────  ✕ ┐
│ Ke: Ryan Brown · +62 896 5505 7778 · WhatsApp API        │
├───────────────────────┬──────────────────────────────────┤
│ [🔍 Cari template   ] │  Konfirmasi Pesanan              │
│ [Semua][Utility][Mkt] │  UTILITY · Bahasa ID · Disetujui │
│                       │  ┌─ bubble WhatsApp ───────────┐ │
│ ● Konfirmasi Pesanan  │  │ [header]                    │ │
│   UTILITY · ID        │  │ Halo Ryan Brown, pesanan    │ │
│   Halo {{1}}, pesanan…│  │ #INV-2041 sudah kami …      │ │
│ ○ Update Pengiriman   │  │ footer                      │ │
│ ○ Pengingat Pembayaran│  │ [ Lacak Paket ] [ Hubungi ] │ │
│ ○ Survei Kepuasan     │  └─────────────────────────────┘ │
│ ○ Promo Akhir Tahun   │  Variabel                        │
│ 🔒 Verifikasi (Pending)│  {{1}} Nama   [Ryan Brown     ]  │
│                       │  {{2}} No.Order[INV-2041      ]  │
│ Kelola template ↗     │  Biaya indikatif: ± Rp … / pesan │
├───────────────────────┴──────────────────────────────────┤
│                              [ Batal ] [ Kirim Template ]│
└───────────────────────────────────────────────────────────┘
```

### 2. Panel kiri — daftar template
- Pencarian (nama + isi body), chip filter kategori: **Semua / Utility / Marketing**.
- Tiap kartu: nama template, badge kategori (UTILITY biru muda, MARKETING ungu muda), badge bahasa, **cuplikan body 2 baris** (variabel tampil sebagai `{{1}}`).
- Template tidak APPROVED: tampil di bagian bawah, abu-abu + ikon gembok + badge status (PENDING kuning, REJECTED merah, DISABLED abu), **tidak bisa dipilih**; hover memberi alasan ("Menunggu persetujuan Meta" / "Ditolak Meta" / "Dinonaktifkan").
- Item pertama yang APPROVED otomatis terpilih saat modal dibuka (isi langsung terlihat tanpa klik tambahan).
- Link **Kelola template ↗** di bawah (shortcut, sesuai PRD) → toast "membuka halaman Broadcast › Template".
- Empty state: "Tidak ada template yang cocok".

### 3. Panel kanan — isi lengkap + variabel
- Judul, badge kategori/bahasa/status.
- **Preview bubble WhatsApp**: header (teks atau thumbnail media placeholder), body dengan variabel diganti nilai yang diketik live, footer abu kecil, tombol sebagai baris yang bisa dilihat (QUICK_REPLY = chip, URL = ikon link, PHONE = ikon telepon, COPY_CODE = ikon salin). Variabel yang masih kosong tampil sebagai chip kuning bertanda `{{1}}` supaya terlihat jelas mana yang belum diisi (sesuai US-WT-05: placeholder, bukan raw).
- **Form variabel**: satu input per variabel, label dari deskripsi (mis. "Nama pelanggan"), **prefill otomatis dari data percakapan** (nama kontak, nomor telepon) bila ada.
- Catatan biaya indikatif (satu baris, abu): "Di luar jendela 24 jam — template dikenakan biaya per pesan (indikatif)". Sesuai PRD (harga hanya indikatif, tidak ada metering).
- Tombol **Kirim Template** disabled sampai semua variabel terisi; **Batal** / ✕ / Esc / klik overlay menutup.

### 4. Setelah Kirim
- Modal tutup, toast "Template “Konfirmasi Pesanan” terkirim".
- Bubble keluar baru di thread (pakai pola `doSend` + `enhanceBubbles`): isi template yang sudah terisi, label kecil **Template** + nama template di atas teks, tombol template tampil sebagai baris di bawah bubble. Footer/header ikut tampil.
- **Banner footer berubah**: setelah template terkirim, banner "Percakapan Tidak Aktif" **tetap** sampai pelanggan membalas (aturan Meta: jendela baru terbuka saat pelanggan membalas). Karena itu: banner tetap, tombol tetap aktif (boleh kirim template lain), ditambah satu baris status kecil di banner "Template terakhir dikirim 14.20 — menunggu balasan pelanggan". Composer **tidak** dibuka.
  - Alasan keputusan ini: membuka composer setelah kirim template salah secara produk (agent akan mengira bisa chat bebas padahal Meta menolak).
  - Opsi demo opsional (di luar rekomendasi): tombol kecil "Simulasikan balasan pelanggan" untuk menunjukkan composer terbuka kembali — lihat Open Question 3.

## Katalog template dummy (dibuat realistis, bukan data produksi)
Semua berbahasa Indonesia dan relevan dengan konteks percakapan (paket tertunda). Contoh isi final akan ditulis lengkap saat implementasi.

| # | Nama | Kategori | Bahasa | Status | Header | Body (ringkas) | Footer | Tombol |
|---|---|---|---|---|---|---|---|---|
| 1 | Konfirmasi Pesanan | UTILITY | ID | APPROVED | TEXT "Pesanan #{{2}}" | "Halo {{1}}, pesanan Anda #{{2}} sudah kami terima dan sedang diproses." | "Terima kasih telah berbelanja" | URL "Lihat Pesanan" |
| 2 | Update Pengiriman | UTILITY | ID | APPROVED | NONE | "Halo {{1}}, paket {{2}} sedang dalam perjalanan. Estimasi tiba {{3}}." | "SatuInbox Support" | URL "Lacak Paket", PHONE "Hubungi Kami" |
| 3 | Tindak Lanjut Komplain | UTILITY | ID | APPROVED | NONE | "Halo {{1}}, kami menindaklanjuti laporan Anda terkait paket {{2}}. Apakah masih membutuhkan bantuan?" | — | QUICK_REPLY "Ya, masih" / "Sudah selesai" |
| 4 | Pengingat Pembayaran | UTILITY | ID | APPROVED | NONE | "Halo {{1}}, tagihan {{2}} sebesar {{3}} jatuh tempo {{4}}." | — | URL "Bayar Sekarang" |
| 5 | Survei Kepuasan | UTILITY | ID | APPROVED | NONE | "Halo {{1}}, bagaimana pengalaman Anda dengan layanan kami?" | — | QUICK_REPLY ×3 |
| 6 | Promo Akhir Tahun | MARKETING | ID | APPROVED | IMAGE (placeholder) | "Halo {{1}}, diskon {{2}} khusus untuk Anda. Berlaku sampai {{3}}." | "Balas STOP untuk berhenti" | COPY_CODE "Salin Kode", URL "Belanja" |
| 7 | Order Confirmation (EN) | UTILITY | EN | APPROVED | NONE | "Hi {{1}}, your order {{2}} has been confirmed." | — | — |
| 8 | Verifikasi Akun | UTILITY | ID | PENDING | — | — | — | — (terkunci) |
| 9 | Penawaran Spesial | MARKETING | ID | REJECTED | — | — | — | — (terkunci) |
| 10 | Notifikasi Lama | UTILITY | ID | DISABLED | — | — | — | — (terkunci) |

- 7 template APPROVED (6 ID + 1 EN) agar daftar terasa penuh dan filter kategori/pencarian bermakna; 3 terkunci untuk menunjukkan aturan status.
- Template yang relevan dengan percakapan aktif (#3 Tindak Lanjut Komplain, #2 Update Pengiriman) diurutkan paling atas.

## Struktur data (satu sumber kebenaran)
```js
var WA_TEMPLATES = [{
  id:'tp-1', name:'Konfirmasi Pesanan', cat:'UTILITY', lang:'ID', status:'APPROVED',
  header:{type:'TEXT', text:'Pesanan #{{2}}'},            // NONE | TEXT | IMAGE | VIDEO | DOCUMENT
  body:'Halo {{1}}, pesanan Anda #{{2}} sudah kami terima…',
  footer:'Terima kasih telah berbelanja',
  buttons:[{type:'URL', text:'Lihat Pesanan'}],           // QUICK_REPLY | URL | PHONE_NUMBER | COPY_CODE
  vars:[{k:'1', label:'Nama pelanggan', from:'contactName'}, {k:'2', label:'Nomor pesanan'}]
}, …];
```
- Helper tunggal `renderTpl(tpl, values)` menghasilkan HTML bubble (dipakai preview **dan** bubble di thread, supaya tampilannya identik; satu tempat untuk diperbaiki).
- `tplVars(tpl)` menurunkan daftar variabel dari `{{n}}` di header+body (guard: variabel tanpa deskripsi tetap muncul sebagai "Variabel n").
- `status !== 'APPROVED'` → `selectable:false` (guard juga di commit, bukan hanya disabled di UI).

## Langkah implementasi (urut, kecil)
1. **Data**: `WA_TEMPLATES` (10 item) + `tplVars`, `tplFill(text, values)`, `renderTpl`.
2. **CSS**: `.tp-md` (modal 2 panel), `.tp-list`, `.tp-card` (+ `.sel`, `.locked`), badge kategori/status, `.tp-prev` (bubble WA: `#E8F0FE`/hijau lembut konsisten dengan bubble keluar yang sudah ada), `.tp-btn` (baris tombol), `.tp-var` (chip variabel kosong kuning), `.tp-fields`, `.tp-note`, footer modal.
3. **Markup**: `#tpOv` setelah `#linkOv`; `role="dialog"`, `aria-label`.
4. **JS modal**: `openTplModal()` (prefill nama kontak dari `rhName`, nomor dari `rhPhone`), `renderTplList(q,cat)`, `selectTpl(id)`, `renderTplPreview()` (live saat mengetik), validasi `allFilled()`, `closeTplModal()`; Esc/✕/overlay/Batal.
5. **Kirim**: `sendTpl()` → guard `status==='APPROVED'` + semua variabel terisi → bubble keluar ke `#thread` via pola `doSend`, `enhanceBubbles()`, scroll, toast; update status di banner (`#fbInactive`), composer tetap tersembunyi.
6. **Hubungkan tombol**: ganti handler `#fbTemplate` (toast) → `openTplModal()`.
7. **Daftarkan ke `closePops()`/Esc**: modal menutup popup lain yang terbuka; z-index di atas drawer.
8. **Verifikasi** (di bawah), bersihkan probe.

## Verifikasi (CDP headless, klik mouse nyata untuk tombol-tombol utama + vision)
- Buka c12 (Ryan Brown, WA API) → banner `Percakapan Tidak Aktif` tampil; klik **Kirim Template Pesan** → modal terbuka (bukan toast).
- Daftar: 7 APPROVED terpilih-able, 3 terkunci (gembok, tidak bisa dipilih, tooltip alasan); item pertama otomatis terpilih; isi lengkap (header, body, footer, tombol) tampil di panel kanan.
- Pencarian "pengiriman" → hanya template terkait; chip Utility/Marketing memfilter; tidak ada hasil → empty state.
- Variabel: `{{1}}` prefilled "Ryan Brown"; variabel lain kosong → chip kuning di preview + tombol Kirim disabled; isi semua → preview terganti, tombol aktif; hapus satu → disabled lagi.
- Pindah template → form variabel & preview diganti, nilai tidak bocor antar template.
- Klik template terkunci → tidak terpilih; guard `sendTpl()` menolak jika dipaksa via JS.
- Kirim → modal tutup, bubble keluar baru dengan label Template + isi terisi + tombol; banner tetap, composer tetap tersembunyi, status "Template terakhir dikirim …".
- Tutup via Batal/✕/Esc/overlay; saat tertutup nilai form ter-reset saat dibuka lagi.
- Percakapan lain: c1 (WA Web Group, banner "No Connected Number") tetap tidak punya tombol template; c10 (composer biasa) tidak terpengaruh.
- Regresi: modal link QR, message menu, bulk assign tetap berfungsi.
- Screenshot: modal awal (default terpilih), state variabel kosong, state terisi + bubble di thread.

## Risiko / trade-off
- **Modal 2 panel** lebih besar dari dropdown, tetapi satu-satunya bentuk yang memuat "isi lengkap" tanpa terpotong. Layar sempit (< 900px): panel kanan turun di bawah daftar (stacked) agar tetap bisa dipakai.
- **Preview ≠ rendering WhatsApp asli** (PRD sendiri menyatakan emulasi pixel-perfect di luar scope); satu bubble yang konsisten sudah cukup.
- **Biaya hanya teks indikatif**, tanpa angka rupiah spesifik, karena PRD menyatakan tarif Meta berubah dan tidak ada sumber tunggal; mengarang angka akan menyesatkan. Kalau mau angka dummy, lihat Open Question 4.
- Template dummy ditulis sendiri; tidak ada jaminan sesuai template riil tenant. Diberi label jelas di plan, dan struktur data siap diganti sumber nyata.
- Pelanggan tidak membalas setelah template → banner tetap (sesuai aturan Meta). Bisa terasa "tidak ada perubahan" bagi yang menonton demo; mitigasi lewat baris status + opsi simulasi balasan.

## Open Questions (rekomendasi di tiap item)
1. **Bentuk**: modal 2 panel (rekomendasi) atau popover dropdown kecil berisi daftar saja lalu isi di langkah berikutnya?
2. **Template terkunci** (Pending/Rejected/Disabled) ditampilkan di daftar (rekomendasi, supaya aturan status terlihat) atau disembunyikan?
3. **Setelah kirim**: banner tetap menunggu balasan (rekomendasi, sesuai aturan Meta) — atau ingin demo composer langsung terbuka? Opsi tengah: tombol "Simulasikan balasan pelanggan" di status banner.
4. **Biaya**: hanya catatan indikatif tanpa angka (rekomendasi), atau tampilkan angka dummy per pesan (mis. "± Rp 350") dengan label "indikatif"?
5. **Ada gambar contoh isi template dari desain asli?** Jika ya, kirim — isi katalog dummy di atas akan disesuaikan persis (nama, teks, tombol).
6. **Variabel prefill otomatis** dari data kontak (rekomendasi) atau semua kosong?
7. **Bahasa**: tampilkan template EN juga (rekomendasi, 1 item) atau hanya ID?
