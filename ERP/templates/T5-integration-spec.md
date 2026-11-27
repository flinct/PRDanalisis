# T5 — Template Spesifikasi Integrasi

> Fase 3 (desain) → Fase 4 (build). Owner: Analis (functional), vendor/integrator (teknis).
> Satu bagian per antarmuka. Jangan mulai build integrasi sebelum bagian 1–4 diisi lengkap.

## Bagian 1 — Katalog antarmuka

| ID | Nama antarmuka | Sistem A | Sistem B | Arah data | Frekuensi | Trigger | Prioritas (Must/Should) | Pemilik bisnis |
|---|---|---|---|---|---|---|---|---|
| INT-01 | *Sinkronisasi invoice → sistem billing pelanggan* | ERP (Finance) | Sistem Billing | ERP → Billing | Real-time | Event (invoice issued) | Must | Kepala finance |
| INT-02 | *Impor absensi bulanan untuk payroll* | Mesin absensi | ERP (HRD) | Absensi → ERP | Bulanan | Jadwal (tgl 25) | Must | HRD |
| INT-03 | | | | | | | | |

## Bagian 2 — Detail per antarmuka (isi per INT-xxx)

### INT-01: Nama antarmuka

| Aspek | Isi |
|---|---|
| **Tujuan bisnis** | *Contoh: pelanggan tidak menerima 2 tagihan untuk transaksi yang sama* |
| **Trigger & frekuensi** | Event `invoice.issued` / batch jam 02:00 |
| **Metode** | REST API (JSON) / file CSV via SFTP / DB view — pilih & jelaskan |
| **Volume** | ±40 invoice/hari, puncak 100/hari akhir bulan |
| **Field mapping** | *tabel: field sumber → field target → transformasi* (format seperti T4 Bagian 2) |
| **Aturan bisnis** | *Contoh: hanya invoice status FINAL yang dikirim; invoice kredit memo memakai format berbeda* |
| **Error handling** | Retry 3x interval 5 menit → jika gagal: notifikasi email ke admin + status `FAILED` di log, jangan silent drop |
| **Idempotensi** | Wajib: kirim ulang tidak boleh membuat duplikat (key: nomor invoice) |
| **Keamanan** | Auth (API key/OAuth), enkripsi transport HTTPS/SFTP |
| **SLA teknis** | Latency <5 detik (real-time) / selesai <30 menit (batch) |
| **Konfirmasi & reconciliasi** | Laporan harian jumlah terkirim vs diterima; selisih = alert |
| **Rencana fallback** | Jika sistem B mati >1 jam: prosedur manual (ekspor CSV) + rekonsiliasi keesokan hari |
| **Environment & akses** | URL dev/staging/prod, pemilik kredensial, siapa yang approve akses |
| **Ketergantungan** | Modul Finance build selesai; akun API dari tim sistem B |

## Bagian 3 — Matriks kegagalan & tanggung jawab

| Skenario kegagalan | Dampak bisnis | Deteksi oleh | Ditangani oleh | Eskalasi ke | Target penyelesaian |
|---|---|---|---|---|---|
| API sistem B down | Invoice tidak terkirim | Monitoring/alert otomatis | Tim integrator | PM + kepala finance | <4 jam |
| Data ditolak validasi | Transaksi terlewat | Log error | Analis + pemilik data | Kepala divisi | <1 hari kerja |
| Duplikat terkirim | Tagihan ganda ke pelanggan | Reconciliasi harian | Tim integrator | Kepala finance (kompensasi) | <1 hari |

## Bagian 4 — Skenario test integrasi (disalin ke T7 saat UAT)

| ID | Skenario | Data input | Hasil yang diharapkan | Status |
|---|---|---|---|---|
| IT-01 | Kirim invoice normal | INV-TEST-001 | Diterima sistem B dalam <5 dtk, 1 record | ☐ |
| IT-02 | Kirim ulang invoice yang sama (idempotensi) | INV-TEST-001 | Tidak ada duplikat di sistem B | ☐ |
| IT-03 | Sistem B down saat kirim | INV-TEST-002 | Retry 3x → status FAILED + alert, tidak hilang diam-diam | ☐ |
| IT-04 | Data invalid (field wajib kosong) | INV-TEST-003 | Ditolak + error jelas di log + notifikasi | ☐ |
