# T9 — Template Change Request Log

> Berlaku sejak Gate A (design sign-off) sampai exit hypercare. Owner: Analis.
> Aturan emas: **tidak ada perubahan keputusan desain tanpa baris di log ini** — termasuk yang "kecil" dan yang disepakati di koridor. Ingatan bukan artefak.

## Change Request Log

| CR ID | Tanggal masuk | Pengusul | Judul singkat | Deskripsi perubahan | Alasan | Dampak (biaya / effort / jadwal / proses / user) | Klasifikasi (Gap baru / Revisi keputusan fit-gap / Perbaikan defect / Permintaan user) | Prioritas | Keputusan (Ditolak / Ditunda gel.2 / Diterima) | Diputuskan oleh | Target | Status |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| CR-001 | | | *Contoh: tambah kolom cabang di laporan AR* | | Laporan existing memakai kolom cabang | +1 hari effort, jadwal netral | Permintaan user | Should | Diterima | PM | Fase 4 | Terbuka |
| CR-002 | | | | | | | | | | | | |

**Status:** Terbuka → Dianalisis → Diputuskan → Dikerjakan → Diverifikasi → Selesai.

## Aturan penanganan

| Kondisi | Jalur keputusan | Tenggat keputusan |
|---|---|---|
| Dampak <1 hari effort & tidak mengubah proses | Analis + PM | 3 hari kerja |
| Dampak ke jadwal/biaya atau mengubah proses TO-BE | PM + kepala divisi | 5 hari kerja |
| Dampak besar (go-live, anggaran, lintas divisi) | Steering committee / sponsor | Forum steering berikutnya |
| Masuk saat/after UAT | Default: post-go-live backlog — kecuali blocking operasi | |

## Ringkasan berkala (untuk forum mingguan / steering)

| Periode | CR masuk | Diterima | Ditunda gel. 2 | Ditolak | Dampak kumulatif effort | Dampak kumulatif jadwal |
|---|---|---|---|---|---|---|
| | | | | | | |

## Kaitan dengan dokumen lain

- CR yang mengubah keputusan fit-gap → update baris terkait di **T3** (tandai versi keputusan).
- CR yang mengubah desain → update **SDD/T4/T5/T6** yang terpengaruh + catat versi baru.
- CR yang dikerjakan → skenario verifikasinya ditambahkan ke **T7**.
