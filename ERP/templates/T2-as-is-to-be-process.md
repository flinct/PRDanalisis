# T2 — Template Pemetaan Proses AS-IS → TO-BE

> Fase 1–2. Owner: Analis. Sign-off AS-IS: kepala divisi. Sign-off TO-BE: key user + sponsor (bagian dari Gate A).
> Satu dokumen per proses inti (mis. Order-to-Cash, Procure-to-Pay, Record-to-Report, Hire-to-Retire).

## Header

```
Proses          : *contoh: Order-to-Cash*
Pemilik proses  : Kepala Finance
Versi / tanggal : v1.0 / 2026-xx-xx
Terlibat        : (daftar peran yang diwawancarai)
```

## Bagian 1 — Peta AS-IS (kondisi hari ini, apa adanya)

### 1a. Alur langkah demi langkah

| Step | Aktivitas | Pelaku (peran) | Input | Output | Sistem/alat | Durasi khas | Masalah yang terjadi |
|---|---|---|---|---|---|---|---|
| 1 | *Contoh: Terima PO pelanggan via email/WA* | Staff penjualan | PO kertas/email | Entri ke spreadsheet penjualan | Email + Excel | 10 mnt | PO sering tidak lengkap (tanpa NPWP) |
| 2 | | | | | | | |

### 1b. Diagram alur AS-IS (opsional tapi sangat membantu)

```mermaid
flowchart TD
    A[PO masuk via WA/Email] --> B{Cek harga & stok manual}
    B -->|OK| C[Entri spreadsheet penjualan]
    B -->|Disc >10%| D[Approval manager via chat]
    D --> C
    C --> E[Kirim barang + surat jalan kertas]
    E --> F[Finance buat invoice terpisah]
    F --> G[Piutang dicatat manual ke spreadsheet AR]
```

### 1c. Aturan bisnis AS-IS (termasuk yang tidak tertulis)

| ID | Aturan | Tertulis/tidak | Pengecualian | Catatan |
|---|---|---|---|---|
| BR-A01 | *Contoh: Disc >10% harus approval manager* | Tidak (kebiasaan) | Klien besar kadang langsung dilayani | Perlu diformalkan di TO-BE |
| | | | | |

## Bagian 2 — Peta TO-BE (proses di ERP)

### 2a. Alur TO-BE

| Step | Aktivitas di ERP | Pelaku | Role ERP | Perubahan vs AS-IS (baru/ubah/hapus) | Referensi REQ |
|---|---|---|---|---|---|
| 1 | *Contoh: SO dibuat dari template quotation; validasi harga otomatis* | Staff penjualan | Sales Order Clerk | Ubah — tidak lagi spreadsheet | REQ-001 |
| | | | | | |

### 2b. Diagram alur TO-BE

```mermaid
flowchart TD
    A[Quotation di ERP] --> B[SO otomatis saat deal]
    B --> C{Validasi harga & kredit otomatis}
    C -->|Lolos| D[Picking & pengiriman dari SO]
    C -->|Disc >10%| E[Approval workflow di sistem]
    E --> D
    D --> F[Invoice otomatis dari pengiriman]
    F --> G[Piutang & aging otomatis di AR]
```

### 2c. Dampak perubahan (untuk persiapan Fase 7 — training & SOP)

| Perubahan proses | Peran terdampak | Dampak cara kerja | Kebutuhan training/SOP |
|---|---|---|---|
| | | | |

## Bagian 3 — Keputusan yang diambil saat penyusunan TO-BE

| ID keputusan | Pertanyaan | Keputusan | Oleh siapa | Alasan | Dampak ke biaya/jadwal |
|---|---|---|---|---|---|
| D-01 | *Contoh: Historis piutang dimigrasi 2 tahun atau saldo awal?* | Saldo awal + arsip read-only | Sponsor | Waktu cleansing tidak cukup | -2 minggu effort migrasi |
| | | | | | |
