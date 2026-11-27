# T8 — Template Cutover Plan & Go/No-Go Checklist

> Fase 7–8. Owner: PM (A), Analis (koordinasi & reconciliasi). Dibahas di steering committee sebelum go-live.
> Prinsip: go/no-go diputuskan berdasarkan CHECKLIST, bukan berdasarkan tanggal yang sudah diumumkan.

## Bagian 1 — Cutover plan (T-minus)

| Waktu | Aktivitas | Pemilik | Ketergantungan | Durasi estimasi | Status | Bukti selesai |
|---|---|---|---|---|---|---|
| T-14 hari | Konfirmasi final load plan + semua data cleansing tuntas | Analis | Gate B | 2 hari | ☐ | |
| T-7 hari | Komunikasi freeze ke semua user: sistem lama TIDAK boleh diisi mulai T-1 | PM | – | 1 hari | ☐ | |
| T-7 hari | Backup penuh sistem lama + backup database ERP | Tim IT | – | 3 jam | ☐ | |
| T-3 hari | Final training tambahan / refresh untuk user yang belum lulus | Analis | Hasil training | 2 hari | ☐ | |
| T-1 hari (Jumat sore) | **Freeze sistem lama** — tutup akses input | Tim IT | Komunikasi | 1 jam | ☐ | |
| T-1 hari | Final extract data dari sistem lama | Vendor | Freeze | 3 jam | ☐ | |
| T-0 (Sabtu) | Final load ke ERP (urutan: master → saldo → dokumen open) | Vendor | Extract | 8–12 jam | ☐ | |
| T-0 | Validasi & reconciliasi (T4 Bagian 3) + spot check transaksi open | Analis + Finance | Load | 4 jam | ☐ | Report reconciliasi |
| T-0 | Smoke test skenario kritis (ambil dari T7) | Analis + key user | Validasi | 2 jam | ☐ | |
| T-0 | **Go/No-Go decision point** | PM + Sponsor | Checklist Bagian 2 | 1 jam | ☐ | Keputusan tertulis |
| T+1 (Senin) | Sistem live — war room dibuka (lokasi, kontak, jalur eskalasi) | PM | Go | Full day | ☐ | |
| T+1 s/d T+10 | Monitoring intensif: transaksi pertama tiap jenis didampingi | Analis | Live | – | ☐ | |

**Rencana rollback (wajib ada sebelum cutover):**
| Kondisi pemicu rollback | Keputusan oleh | Aktivitas rollback | Durasi | Dampak |
|---|---|---|---|---|
| *Contoh: reconciliasi keuangan gagal & tidak bisa diperbaiki <6 jam* | Sponsor | Kembali ke sistem lama (restore backup T-7), data transaksi T-0 dihapus | 6 jam | Go-live ditunda minimal 2 minggu |

## Bagian 2 — Go/No-Go checklist

| # | Kriteria | Terpenuhi? | Pengecualian (jika ada, wajib tertulis + disetujui sponsor) |
|---|---|---|---|
| 1 | Gate A (design sign-off), B (data readiness), C (UAT sign-off) semua lolos | ☐ | |
| 2 | Reconciliasi keuangan COCOK (AR/AP/inventory) | ☐ | |
| 3 | Data open (PO/SO/invoice belum lunas) terbawa lengkap | ☐ | |
| 4 | Semua user punya akun & role sesuai T6 (dicek nyata, bukan asumsi) | ☐ | |
| 5 | Training terlaksana, kehadiran ≥90% peran end-user | ☐ | |
| 6 | SOP baru tersedia & dibagikan | ☐ | |
| 7 | Integrasi (T5) lolos test end-to-end di environment final | ☐ | |
| 8 | Rollback plan ditinjau & disetujui | ☐ | |
| 9 | War room + jadwal piket hypercare siap | ☐ | |
| 10 | Support vendor tersedia sesuai kontrak selama cutover & hypercare | ☐ | |

**Keputusan:** ☐ GO ☐ NO-GO ☐ GO dengan pengecualian (sebutkan nomor baris)

| Peran | Nama | Keputusan | Tanggal | Tanda tangan |
|---|---|---|---|---|
| PM | | | | |
| Sponsor | | | | |

## Bagian 3 — Log war room (diisi saat cutover)

| Waktu | Kejadian / keputusan | Keputusan diambil oleh | Tindak lanjut | Status |
|---|---|---|---|---|
| | | | | |
