# T3 — Template Fit-Gap Matrix

> Fase 2. Owner: Analis. Keputusan gap besar: sponsor. Dasar Gate A (Design sign-off) — matrix ini harus 100% berstatus "Diputuskan".
> Sumber baris: requirement log (T1) + aturan bisnis (T2). Setiap baris WAJIB punya keputusan — tidak boleh kosong/menggantung.

## Header

```
Proyek / modul   : ...
Versi / tanggal  : v1.0 / ...
Dipresentasikan pada : workshop TO-BE tanggal ...
```

## Fit-Gap Matrix

| ID | Kebutuhan (REQ/BR) | Klasifikasi | Bukti kemampuan ERP (menu/fitur standar) | Opsi solusi | Estimasi biaya | Estimasi effort | Risiko | Rekomendasi analis | **Keputusan** | Oleh | Target selesai |
|---|---|---|---|---|---|---|---|---|---|---|---|
| FG-001 | REQ-001 blokir harga di bawah harga dasar | Fit | Modul Pricing > Price Check (OOTB) | Konfigurasi price list | – | 2 hari | Rendah | Pakai standar | **Konfigurasi standar** | PM | Fase 4 |
| FG-002 | BR-A02 laporan aging piutang per cabang | Gap-konfigurasi | Report standar ada, kolom cabang tidak | Ubah layout report standar | – | 1 hari | Rendah | Konfigurasi report | **Konfigurasi** | PM | Fase 4 |
| FG-003 | REQ-014 approval PO 2 level via mobile | Gap-kustomisasi | Approval workflow ada, mobile tidak | 1) Kustomisasi mobile 2) Pakai email approval | Rp45jt | 25 hari | Upgrade rapuh, jadwal molor | Email approval dulu | **Email approval (gel. 2 mobile)** | Sponsor | Fase 4 / gel. 2 |
| FG-004 | BR-B01 penomoran surat jalan format lama | Gap-proses | Format standar ERP berbeda | Ubah proses ke format standar | – | 0 | Resistensi user kecil | Standarkan proses | **Ubah proses** | Kepala gudang | Fase 7 (SOP) |
| FG-005 | | | | | | | | | | | |

## Klasifikasi (pilih satu per baris)

| Klasifikasi | Arti | Implikasi |
|---|---|---|
| **Fit** | Tersedia out-of-the-box | Konfigurasi saja |
| **Gap-konfigurasi** | Bisa dicapai lewat parameter/setting | Effort kecil, risiko rendah |
| **Gap-proses** | ERP tidak mengikuti cara lama → proses bisnis yang berubah | Biaya: adopsi & training. Ini keputusan bisnis |
| **Gap-kustomisasi** | Butuh pengembangan | Biaya seumur hidup: build + maintenance + upgrade. Minimalisir |
| **Won't do** | Ditolak/tunda dengan alasan tertulis | Wajib ada alasan + penerimaan peminta |

## Aturan keputusan (bantu memutuskan saat workshop)

1. **Ubah proses** jika ERP punya best practice lebih baik + dampak ke user bisa ditangani training.
2. **Konfigurasi** jika parameter standar cukup — jangan dikustomisasi "biar sama persis".
3. **Kustomisasi** hanya jika proses = diferensiasi bisnis / kepatuhan regulasi yang tidak bisa ditawar.
4. **Tunda gelombang 2** jika nice-to-have dan mengancam tanggal go-live.

## Ringkasan untuk steering committee

| Kategori | Jumlah | Estimasi biaya | Estimasi effort | Catatan |
|---|---|---|---|---|
| Fit | | – | | |
| Gap-konfigurasi | | | | |
| Gap-proses | | – | | Daftar dampak training |
| Gap-kustomisasi | | | | Item kritis vs bisa ditunda |
| Won't do / gel. 2 | | – | | |

**Pertanyaan yang wajib terjawab sebelum sign-off:** apakah total kustomisasi masih dalam anggaran dan apakah tanggal go-live masih realistis? Jika tidak → negosiasi ulang lingkup SEKARANG, bukan saat build.
