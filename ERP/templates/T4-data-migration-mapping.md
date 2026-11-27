# T4 — Template Data Migration Mapping & Rencana Migrasi

> Fase 3 (desain) + Fase 5 (eksekusi). Owner: Analis, dibantu pemilik data per divisi + tim vendor (load).
> Gate B (Data readiness) memakai hasil template ini. Prinsip: **cleansing dimulai sejak Fase 1**, bukan saat migrasi.

## Bagian 1 — Scope migrasi (keputusan, wajib diisi di Fase 3)

| Objek data | Migrasi / tidak | Strategi | Alasan | Pemilik data |
|---|---|---|---|---|
| Master pelanggan | Ya | Penuh (termasuk non-aktif 2 tahun) | Referensi piutang | Kepala penjualan |
| Master item/stok | Ya | Penuh | Operasional harian | Kepala gudang |
| Saldo awang piutang/utang | Ya | Saldo per invoice open per cut-off | Reconciliasi keuangan | Kepala finance |
| Historis transaksi (2023 ke bawah) | Tidak | Arsip read-only di sistem lama | Biaya cleansing > nilai | Sponsor |
| Transaksi open (PO berjalan, SO belum kirim) | Ya | Migrasi sebagai dokumen open | Kelangsungan operasi | Per divisi |
| Data karyawan | Ya | Penuh | Payroll | HRD |

## Bagian 2 — Field mapping per objek

### Contoh: Master Pelanggan (Customer)

| Field sumber (sistem lama) | Contoh nilai | Field target (ERP) | Aturan transformasi | Wajib diisi? | Aturan cleansing | Status cleansing |
|---|---|---|---|---|---|---|
| `cust_name` | "PT Maju Jaya" | `Customer.Name` | Trim spasi ganda | Ya | Cek duplikat (nama+NPWP) | ☐ |
| `npwp` | "01.234.567.8-092.000" | `Customer.TaxID` | Format standar ERP `012345678092000` | Ya | Validasi 15 digit | ☐ |
| `alamat` (1 field) | "Jl. Merdeka 10 Jakarta" | `Customer.Address.*` | Split jalan/kota/propinsi | Ya | Mapping kota → master wilayah ERP | ☐ |
| `telp` | "0812xxxx" | `Customer.Phone` | Format E.164 (+62) | Tidak | Buang karakter non-digit | ☐ |
| `top` | "30" | `Customer.PaymentTerm` | Map ke Payment Term code ERP (NET30) | Ya | Nilai selain 30/60/14 → tanya pemilik data | ☐ |

Konvensi: setiap objek = satu sub-bagian seperti di atas. Objek wajib: pelanggan, vendor, item, harga, saldo awang (AR/AP/inventory), dokumen open, karyawan.

## Bagian 3 — Aturan validasi & reconciliasi (Gate B)

| No | Validasi | Kriteria lolos | Cara cek | Hasil mock 1 | Mock 2 | Mock 3 | Final |
|---|---|---|---|---|---|---|---|
| 1 | Jumlah record pelanggan | Selisih = 0 vs sumber | Count comparison | | | | |
| 2 | Saldo total AR | COCOK dengan neraca lama per tanggal cut-off | Reconciliasi manual finance | | | | |
| 3 | Nilai persediaan | COCOK dengan kartu stok | Reconciliasi gudang | | | | |
| 4 | Record gagal load | <0,5% dan 0 record kritis | Log error load | | | | |
| 5 | Data open (PO/SO) | 100% terbawa, status open benar | Spot check 20 dokumen | | | | |

## Bagian 4 — Rencana siklus migrasi

| Siklus | Target tanggal | Lingkup | Tujuan | Kriteria selesai |
|---|---|---|---|---|
| Mock 1 | | Semua objek, data apa adanya | Ukur kualitas data & temukan error pattern | Laporan error rate + daftar cleansing |
| Cleansing | | Sesuai temuan mock 1 | Perbaiki data di sumber | Owner data menandatangani hasil cleansing |
| Mock 2 | | Semua objek setelah cleansing | Validasi aturan mapping & transformasi | Error rate turun sesuai target |
| Mock 3 | | Full dress rehearsal (termasuk load akhir pekan) | Ukur durasi load & urutan | Reconciliasi COCOK, durasi muat < jendela cutover |
| Final load | (saat cutover, T8) | Freeze → extract → load → validasi | Go-live | Checkpoint di T8 |

## Bagian 5 — Pemilik & tanggung jawab

| Tugas | Analis | Pemilik data (divisi) | Vendor (load) | PM |
|---|---|---|---|---|
| Mapping & aturan transform | R/A | C | C | I |
| Cleansing data di sumber | C | **R/A** | I | I |
| Extract & load | I | I | **R** | I |
| Validasi & reconciliasi | **R** | **A** (tanda tangan hasil) | C | I |
| Keputusan scope historis | R | C | C | **A** |
