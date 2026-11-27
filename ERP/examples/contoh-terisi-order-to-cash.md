# Contoh Terisi — Order-to-Cash (End-to-End)

> Versi 1.0 (2026-11-26). Bahan latihan referensi: semua data **dummy** (PT Sinar Niaga, distributor FMCG mid-size, 3 cabang, ±40 invoice/hari).
> Tujuan: memperlihatkan bagaimana T1 → T9 saling terkait untuk SATU proses, lengkap dengan traceability. ERP produk apa pun — kolom disesuaikan.
> Baris contoh sengaja konsisten dengan contoh di template (PT Maju Jaya, aturan disc >10%, INV-2026-1021).

## 0. Konteks

```
Perusahaan : PT Sinar Niaga (distribusi FMCG, 3 cabang: Jakarta, Bandung, Surabaya)
Proses     : Order-to-Cash (dari PO pelanggan sampai piutang diterima)
Peran utama: Staff penjualan, supervisor penjualan, staff AR, kepala finance
Pain point : 6% invoice salah harga (cek manual), closing AR 5 hari, piutang jatuh tempo sering terlewat
Tujuan ERP : closing AR ≤ 2 hari, invoice error < 0,5%, aging piutang real-time
```

## 1. T1 — Requirement Log (excerpt terisi)

| ID | Kebutuhan | Peran peminta | Aturan bisnis / contoh nyata | Volume | Prioritas | Pain point AS-IS |
|---|---|---|---|---|---|---|
| REQ-001 | Sistem memblokir invoice dengan harga di bawah harga dasar tanpa approval supervisor | Staff AR | Disc >10% butuh approval manager; kasus INV-2026-1021 (harga salah, rugi Rp2,3jt) | ±40 invoice/hari | Must | Cek manual oleh Pak Budi, 6% invoice tetap lolos salah |
| REQ-002 | Invoice dibuat otomatis dari surat jalan, tanpa input ulang | Staff AR | Surat jalan = sumber kuantitas & harga yang disepakati | ±40/hari | Must | Input ulang 2x → salah ketik qty |
| REQ-003 | Aging piutang per cabang tersedia kapan saja | Kepala finance | Cabang = unit laporan internal | Laporan harian | Must | Rekap manual 5 hari saat closing |
| REQ-004 | Pengingat otomatis H-7 dan H-1 sebelum jatuh tempo | Staff AR | TOP 30/60; reminder ke pelanggan + sales terkait | ±200 invoice aktif | Should | Sering terlewat, piutang macet naik 12% |
| REQ-005 | Penerimaan kas bisa dicocokkan ke banyak invoice sekaligus (pelunasan sebagian) | Staff AR | Pelanggan bayar Rp50jt untuk 8 invoice, sisanya pelunasan parsial | ±15/hari | Must | Matching manual di spreadsheet |
| REQ-006 | Laporan profitabilitas per pelanggan | Kepala finance | Termasuk biaya kirim | Bulanan | Could | Butuh 2 hari kerja manual |

## 2. T2 — AS-IS → TO-BE (excerpt terisi)

### AS-IS (5 langkah inti)

| Step | Aktivitas | Pelaku | Alat | Masalah |
|---|---|---|---|---|
| 1 | Terima PO via WA/email, cetak | Staff penjualan | WA + printer | PO sering tanpa NPWP/tanggal |
| 2 | Cek harga & stok manual ke spreadsheet | Staff penjualan | Excel "harga_2026.xlsx" | File sering versi lama → harga salah |
| 3 | Kirim barang, buat surat jalan kertas | Gudang | Kertas rangkap 3 | Qty kadang tidak cocok dengan PO |
| 4 | Input ulang ke spreadsheet penjualan, buat invoice manual | Staff AR | Excel | Input 2x → salah ketik, invoice error 6% |
| 5 | Catat piutang & reminder manual | Staff AR | Excel AR + WA | Aging tidak real-time, reminder terlewat |

### TO-BE (6 langkah inti di ERP)

| Step | Aktivitas di ERP | Role ERP | Perubahan vs AS-IS | REQ |
|---|---|---|---|---|
| 1 | Sales buat SO dari template quotation; validasi harga & stok otomatis | Sales Order Clerk | Baru — PO langsung jadi SO, harga dari master | REQ-001, 002 |
| 2 | Harga di bawah dasar / disc >10% → tertahan, approval supervisor di sistem | Sales Supervisor | Ubah — approval tercatat, bukan chat | REQ-001 |
| 3 | Gudang kirim dari SO; surat jalan dibuat sistem | Warehouse Clerk | Ubah — tidak ada kertas rangkap | REQ-002 |
| 4 | Invoice otomatis dari surat jalan (tanpa input ulang) | AR Accountant | Hapus langkah input ulang | REQ-002 |
| 5 | Reminder H-7/H-1 otomatis; aging per cabang real-time | AR Accountant | Baru — tidak ada lagi rekap manual | REQ-003, 004 |
| 6 | Penerimaan kas di-match otomatis ke invoice (bisa parsial) | AR Accountant | Ubah — matching otomatis | REQ-005 |

## 3. T3 — Fit-Gap (excerpt terisi)

| ID | Kebutuhan | Klasifikasi | Opsi solusi | Estimasi | Risiko | **Keputusan** | Oleh |
|---|---|---|---|---|---|---|---|
| FG-001 | REQ-001 blokir harga di bawah dasar | Fit | Konfigurasi price check + approval workflow OOTB | 2 hari | Rendah | **Konfigurasi standar** | PM |
| FG-002 | REQ-002 invoice otomatis dari surat jalan | Fit | Standard delivery→invoice flow | 3 hari | Rendah | **Konfigurasi standar** | PM |
| FG-003 | REQ-003 aging per cabang | Gap-konfigurasi | Report standar ada, dimensi cabang via custom field + layout | 1 hari | Rendah | **Konfigurasi report** | PM |
| FG-004 | REQ-004 reminder otomatis H-7/H-1 | Gap-konfigurasi | Scheduler + email template standar | 3 hari | Sedang (butuh email server) | **Konfigurasi** | PM |
| FG-005 | REQ-005 matching kas multi-invoice parsial | Fit | Payment matching wizard OOTB | 2 hari | Rendah | **Konfigurasi standar** | PM |
| FG-006 | REQ-006 profitabilitas per pelanggan (termasuk biaya kirim) | Gap-kustomisasi | 1) Custom report Rp18jt 2) Excel manual dulu | Rp18jt / 10 hari | Jadwal molor | **Tunda gelombang 2** | Sponsor |

## 4. T4 — Data mapping (excerpt terisi, Master Pelanggan)

| Field sumber | Contoh nilai | Field target | Transformasi | Cleansing | Status |
|---|---|---|---|---|---|
| `cust_name` | "PT Maju Jaya" | `Customer.Name` | Trim spasi ganda | Duplikat dicek (nama+NPWP): 14 duplikat ditemukan mock 1 | ☑ |
| `npwp` | "01.234.567.8-092.000" | `Customer.TaxID` | Format 15 digit | 23 record NPWP tidak valid → dikembalikan ke penjualan | ☑ |
| `top` | "30" | `Customer.PaymentTerm` | Map ke NET30 | Nilai "30/60/14" → 3 record aneh ditanyakan ke pemilik data | ☑ |

**Reconciliasi Gate B (hasil mock 3):** jumlah pelanggan 1.204 = 1.204 ✓ · saldo AR Rp4,82M = neraca lama ✓ · error rate 0 record kritis ✓.

## 5. T5 — Integrasi (excerpt INT-01: ERP → Sistem Billing)

| Aspek | Isi |
|---|---|
| Tujuan | Pelanggan tidak menerima tagihan ganda dari sistem billing lama |
| Trigger | Event `invoice.issued`, real-time |
| Idempotensi | Key = nomor invoice; kirim ulang tidak membuat duplikat |
| Error handling | Retry 3x / 5 menit → `FAILED` + email admin, tidak silent drop |
| Skenario test | IT-01 normal ✓ · IT-02 kirim ulang → 1 record ✓ · IT-03 down → alert ✓ |

## 6. T6 — Role (excerpt, untuk O2C)

| Transaksi | Sales Order Clerk | Sales Supervisor | AR Accountant | Finance Controller |
|---|---|---|---|---|
| Sales Order | CRU (draft) | A (disc >10%) | R | R |
| Invoice | R | R | CRU | RA |
| Penerimaan kas | – | – | CRU | A |
| Tutup periode | – | – | – | A |

**SoD:** buat SO ≠ approve diskon ✓ · entri jurnal ≠ tutup periode ✓.

## 7. T7 — UAT (excerpt terisi)

| ID | REQ/FG | Skenario | Data test | Hasil diharapkan | Prioritas | Hasil |
|---|---|---|---|---|---|---|
| UAT-001 | REQ-001 / FG-001 | SO disc 15% minta approval | PT Maju Jaya, item X-100, disc 15% | SO tertahan → approve → aktif + audit trail | Kritis | ☑ Lulus |
| UAT-002 | REQ-001 / FG-001 | SO disc 5% langsung proses | Item X-100, disc 5% | SO langsung aktif | Kritis | ☑ Lulus |
| UAT-003 | REQ-002 / FG-002 | Surat jalan → invoice otomatis, qty & harga cocok | SO-TEST-011 (20 karton, @Rp120.000) | Invoice Rp2.400.000 tanpa input ulang | Kritis | ☑ Lulus |
| UAT-007 | REQ-005 / FG-005 | Pelunasan Rp50jt ke 8 invoice sebagian | 8 invoice open PT Maju Jaya | Sisa piutang per invoice terhitung benar | Kritis | ☑ Lulus |

**Temuan:** F-001 (reminder email telat 1 jam saat daylight saving server — defect Sedang, diperbaiki & diverifikasi) · F-002 (kolom catatan di laporan AR — CR, post-go-live backlog).

## 8. T8/T9 (excerpt)

- **Go/no-go:** Gate A/B/C lolos, reconciliasi COCOK, role dicek nyata untuk 42 user → **GO** (2026-xx-xx, ditandatangani PM + sponsor).
- **CR-001** (contoh terisi): "Tambah kolom cabang di laporan AR" — diusul kepala finance, dampak +1 hari, klasifikasi Permintaan user, keputusan **Diterima** oleh PM, target Fase 4, status Selesai → T3 FG-003 di-update versi keputusannya.

## 9. Traceability Matrix — mahkota analis

| REQ | Kebutuhan (pendek) | BR | FG | Langkah TO-BE | UAT | Status akhir |
|---|---|---|---|---|---|---|
| REQ-001 | Blokir harga bawah dasar | BR-A01 | FG-001 | Step 2 | UAT-001, 002 | Live ✓ |
| REQ-002 | Invoice otomatis dari surat jalan | BR-A04 | FG-002 | Step 3–4 | UAT-003 | Live ✓ |
| REQ-003 | Aging per cabang | BR-A05 | FG-003 | Step 5 | UAT-005 | Live ✓ |
| REQ-004 | Reminder H-7/H-1 | BR-A06 | FG-004 | Step 5 | UAT-006 | Live ✓ (fix F-001) |
| REQ-005 | Matching kas parsial | BR-A07 | FG-005 | Step 6 | UAT-007 | Live ✓ |
| REQ-006 | Profitabilitas per pelanggan | BR-A08 | FG-006 | – | – | Gelombang 2 (diputuskan sponsor) |

**Cara membaca:** setiap baris = satu kebutuhan yang nasibnya jelas dari discovery sampai go-live. Baris tanpa UAT = memang diputuskan tidak dikerjakan (dan alasannya tercatat) — bukan terlupa. Inilah yang dibuktikan Gate A & Gate C.
