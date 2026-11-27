# T6 — Template Role & Authorization Matrix

> Fase 3 (desain) → Fase 4 (setup). Owner: Analis, di-review kepala divisi + tim keamanan/IT.
> Prinsip: role mengikuti **tanggung jawab kerja**, bukan orang. Satu orang bisa pegang beberapa role. SoD (Segregation of Duties) dicek di sini, bukan saat audit.

## Bagian 1 — Daftar role ERP

| Role ID | Nama role | Divisi | Tanggung jawab inti | Jumlah user khas |
|---|---|---|---|---|
| R-01 | *Sales Order Clerk* | Penjualan | Buat & ubah SO sebelum approve | 6 |
| R-02 | *AR Accountant* | Finance | Invoice, penerimaan kas, klaim piutang | 3 |
| R-03 | *Finance Controller* | Finance | Tutup periode, laporan keuangan, koreksi jurnal | 1 |
| | | | | |

## Bagian 2 — Matriks hak akses per transaksi

Isi nilai: **C** = create, **R** = read, **U** = update, **D** = delete, **A** = approve/post, **–** = tidak ada akses.

| Transaksi / menu | R-01 | R-02 | R-03 | Catatan pembatasan |
|---|---|---|---|---|
| Sales Order | CRU | R | R | Hapus hanya draft, oleh pembuat |
| Sales Order approval (disc >10%) | – | – | A | Sesuai BR-A01 |
| Invoice | R | CRU | RA | Koreksi setelah post → jurnal balik, bukan edit |
| Penerimaan kas | – | CRU | A | |
| Tutup periode akuntansi | – | – | A | Hanya controller |
| Master harga | CRU | R | RA | Perubahan harga butuh approve |
| Master pelanggan | CRU | R | R | |
| | | | | |

## Bagian 3 — Cek Segregation of Duties (SoD)

Pasangan yang TIDAK BOLEH dipegang satu role/user yang sama:

| No | Konflik | Contoh risiko | Status | Mitigasi |
|---|---|---|---|---|
| 1 | Buat vendor + buat pembayaran | Vendor fiktif, bayar ke rekening sendiri | ☐ Aman ☐ Konflik | Pisah role; butuh dual control |
| 2 | Buat SO + approve diskon | Fraud diskon ke pelanggan terafiliasi | ☐ | Approval by level berbeda |
| 3 | Entri jurnal + tutup periode | Manipulasi angka setelah closing | ☐ | Hanya controller tutup periode |
| 4 | Kelola master harga + buat invoice | Harga manipulatif | ☐ | |

## Bagian 4 — Aturan approval & level

| Transaksi | Syarat approval | Level 1 | Level 2 | Batas nilai | Fallback saat approver absen |
|---|---|---|---|---|---|
| SO dengan disc 10–20% | 1 level | Supervisor penjualan | – | s/d Rp100jt | Delegasi tertulis sementara |
| SO disc >20% / >Rp100jt | 2 level | Supervisor penjualan | Kepala divisi | – | Eskalasi ke direktur |
| Pembelian PO >Rp50jt | 2 level | Kepala gudang | Direktur | – | |

## Bagian 5 — Mapping user → role (isi menjelang go-live)

| Nama user | NIP/ID | Divisi | Role ERP | Aktif sejak | Catatan |
|---|---|---|---|---|---|
| | | | | | |

Catatan implementasi: pastikan role di-set di **environment UAT sama persis** dengan produksi — banyak temuan hak akses baru muncul saat UAT karena role UAT terlalu longgar.
