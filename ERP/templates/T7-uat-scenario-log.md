# T7 — Template UAT Scenario & Test Log

> Fase 6. Owner: Analis (desain skenario), key user (eksekusi), PM (sign-off).
> Traceability: setiap requirement (T1) & gap keputusan (T3) wajib punya minimal 1 skenario. Gate C memakai exit criteria di bawah.

## Bagian 1 — Test plan ringkas

```
Lingkup UAT     : modul ..., proses ...
Lingkungan      : (nama environment UAT, versi build)
Peran terlibat  : (key user per divisi + jadwal)
Data test       : (dari mock migration ke-2/3 — data realistis, bukan "Test1/Test2")
Aturan main     : semua temuan dicatat di Bagian 3 (bukan chat verbal); klasifikasi disetujui analis sebelum dihitung defect
```

## Bagian 2 — Skenario UAT

| ID | REQ/FG terkait | Skenario (bahasa bisnis) | Langkah ringkas | Data test | Hasil yang diharapkan | Prioritas (Kritis/Lainnya) | Status | Penguji | Tanggal |
|---|---|---|---|---|---|---|---|---|---|
| UAT-001 | REQ-001 / FG-001 | SO dengan diskon 15% harus dimintakan approval supervisor | 1. Buat SO, item X, qty 10, disc 15% 2. Submit 3. Cek notifikasi approval 4. Approve oleh supervisor | Pelanggan: PT Maju Jaya; item: X-100 | SO tertahan di status "menunggu approval"; setelah approve, SO aktif; audit trail tercatat | Kritis | ☐ | | |
| UAT-002 | REQ-001 / FG-001 | SO diskon 5% langsung diproses tanpa approval | 1. Buat SO disc 5% 2. Submit | | SO langsung aktif | Kritis | ☐ | | |
| UAT-003 | BR-A03 | Retur penjualan mengurangi piutang & mengembalikan stok | | | | Kritis | ☐ | | |
| UAT-004 | | Tutup buku bulan berjalan & buka periode berikut | | | | Kritis | ☐ | | |
| UAT-005 | | Laporan stok minimum menampilkan item di bawah batas | | | | Lainnya | ☐ | | |

**Skenario wajib untuk semua proyek ERP (sering terlupa):** retur/pembatalan, koreksi dokumen yang sudah di-post, tutup periode & buka periode, transaksi lintas cabang/mata uang (jika ada), beban puncak akhir bulan, dan user tanpa hak akses mencoba transaksi.

## Bagian 3 — Test log & temuan

| ID temuan | Tanggal | Skenario | Deskripsi temuan | Klasifikasi | Severity (Tinggi/Sedang/Rendah) | Pemilik | Status | Bukti (screenshot/nomor dokumen) | Verifikasi fix |
|---|---|---|---|---|---|---|---|---|---|
| F-001 | | UAT-001 | *Contoh: notifikasi approval tidak muncul untuk supervisor* | Defect | Tinggi | Vendor dev | Terbuka | | ☐ |
| F-002 | | UAT-003 | *Contoh: keinginan baru — kolom keterangan di laporan* | CR | Rendah | PM | Post-go-live backlog | | |

**Klasifikasi temuan (wajib disepakati di awal UAT):**
- **Defect** → tim build memperbaiki; fix diverifikasi ulang oleh penguji.
- **Gap requirement** → spec kurang; analis update SDD + CR log.
- **Change request** → keinginan baru; masuk T9, diputuskan PM/sponsor (bukan memperlambat UAT).
- **User error / gap training** → bukan defect; perbaiki materi training.

## Bagian 4 — Exit criteria UAT (Gate C)

| Kriteria | Target | Terpenuhi? |
|---|---|---|
| Skenario berprioritas Kritis lulus | 100% | ☐ |
| Defect severity Tinggi terbuka | 0 | ☐ |
| Defect Sedang terbuka | 0 atau ada rencana fix tertentu + disetujui PM | ☐ |
| Sisa temuan | Terdokumentasi sebagai post-go-live backlog dengan pemilik & tenggat | ☐ |
| Traceability | Setiap REQ Must punya hasil test | ☐ |
| Sign-off | Tertulis dari kepala divisi terkait (bukan lisan) | ☐ |

## Bagian 5 — Sign-off

| Peran | Nama | Keputusan (Lulus / Lulus bersyarat / Gagal) | Tanggal | Tanda tangan |
|---|---|---|---|---|
| Kepala Finance | | | | |
| Kepala Penjualan/Gudang | | | | |
| PM | | | | |
