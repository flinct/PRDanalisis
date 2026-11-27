# Panduan Per Fase Implementasi ERP — POV Analis

> Versi 1.0 (2026-11-26). Scope: lifecycle implementasi ERP end-to-end untuk perusahaan mid-size (single entity sederhana, 1 produk ERP, timeline 6–9 bulan). Untuk enterprise multi-entitas/multi-negara, tambah fase pilot per entitas.

## Peta alur fase

```mermaid
flowchart LR
    F0[Fase 0<br/>Inisiasi &<br/>Perencanaan] --> F1[Fase 1<br/>Discovery &<br/>Requirement]
    F1 --> F2[Fase 2<br/>Analisis &<br/>Fit-Gap]
    F2 --> F3[Fase 3<br/>Desain Detail<br/>SDD]
    F3 --> F4[Fase 4<br/>Build:<br/>Konfigurasi &<br/>Kustomisasi]
    F4 --> F5[Fase 5<br/>Migrasi<br/>Data]
    F5 --> F6[Fase 6<br/>Testing<br/>SIT & UAT]
    F6 --> F7[Fase 7<br/>Training, SOP &<br/>Kesiapan]
    F7 --> F8[Fase 8<br/>Cutover &<br/>Go-Live]
    F8 --> F9[Fase 9<br/>Hypercare &<br/>Optimasi]
    F1 -.AS-IS .-> F2
    F2 -.TO-BE + Fit-Gap .-> F3
    F4 & F5 & F6 -.CR log terbuka sejak Fase 3.-> F9
```

Catatan pola: Fase 4/5/6 berjalan **paralel** (build per modul → migrasi mock per modul → test per modul, biasanya gelombang). Yang wajib berurutan adalah **sign-off-nya**, bukan aktivitasnya.

---

## Fase 0 — Inisiasi & Perencanaan Proyek

| Aspek | Isi |
|---|---|
| **Tujuan** | Sepakati lingkup, sponsor, tata kelola, dan definisi "berhasil" sebelum uang & waktu terbakar |
| **Durasi khas** | 2–4 minggu |
| **Input** | Business case, anggaran, daftar kandidat ERP hasil seleksi (jika sudah), struktur organisasi |
| **Aktivitas analis** | Susun scope statement (in-scope/out-scope modul & entitas), definisikan KPI proyek (mis. "cut-off closing bulanan turun dari 10 hari ke 3 hari"), identifikasi stakeholder per divisi, usulkan tata kelola (steering committee, forum mingguan, jalur eskalasi), bantu RFP/demo script kalau ERP belum dipilih |
| **Output** | Project charter, scope statement, RACI proyek, komunikasi plan, daftar risiko awal |
| **Gate** | Charter ditandatangani sponsor; definisi "berhasil" terukur (bukan "semua jadi lebih baik") |
| **Pitfall** | Scope "ERP lengkap semua modul" tanpa prioritas → meledak di tengah jalan. Selalu keluarkan modul non-kritis (mis. manufacturing) ke gelombang 2 |

## Fase 1 — Discovery & Requirement Gathering (AS-IS)

| Aspek | Isi |
|---|---|
| **Tujuan** | Paham proses bisnis hari ini apa adanya — termasuk pekerjaan bayangan (spreadsheet, WhatsApp, kertas) yang tidak pernah didokumentasikan |
| **Durasi khas** | 4–6 minggu (sejajar dengan Fase 0 akhir) |
| **Input** | Struktur organisasi, form & dokumen eksisting, laporan yang dipakai manajemen, SOP lama (jika ada) |
| **Aktivitas analis** | Wawancara per peran (bukan per divisi — beda level beda kebutuhan), observasi lapangan ("show me how you actually do it, bukan SOP-nya"), kumpulkan 1 contoh dokumen nyata per transaksi (PO, invoice, surat jalan), dokumentasikan pain point + volume transaksi + periode sibuk, petakan aturan bisnis eksplisit ("disc >10% butuh approval manager") DAN implisit ("Pak Budi selalu cek manual") |
| **Output** | Requirement log (T1), peta AS-IS (T2 bagian AS-IS), daftar pain point terprioritas, katalog laporan/dokumen eksisting |
| **Gate** | Requirement log di-review & di-acknowledge kepala divisi terkait; AS-IS diparaf sebagai "ini memang cara kerja kami" |
| **Pitfall** | (1) Mewawancarai hanya manajer → kehilangan realitas eksekusi. (2) Menerima "kami pakai standar" → hampir selalu ada pengecualian yang justru jadi gap terbesar. (3) Mengabaikan proses bayangan — disinilah kritikalitas sesungguhnya |

## Fase 2 — Analisis & Desain Solusi (TO-BE + Fit-Gap)

| Aspek | Isi |
|---|---|
| **Tujuan** | Tentukan proses TO-BE di ERP dan putuskan setiap gap: standarkan proses, konfigurasi, atau kustomisasi |
| **Durasi khas** | 4–6 minggu |
| **Input** | Requirement log, peta AS-IS, dokumentasi kemampuan ERP (best practice vendor), hasil demo/workshop konfigurasi |
| **Aktivitas analis** | Workshop TO-BE per proses inti (order-to-cash, procure-to-pay, record-to-report) bersama key user, klasifikasi tiap requirement: **Fit** (OOTB) / **Gap-konfigurasi** (parameter) / **Gap-proses** (ubah cara kerja) / **Gap-kustomisasi** (dev), untuk tiap gap usulkan 2–3 opsi + estimasi biaya/risiko/effort, minta keputusan bisnis (bukan keputusan analis!) |
| **Output** | Peta TO-BE (T2), fit-gap matrix (T3), daftar keputusan desain yang sudah di-sign, estimasi kustomisasi |
| **Gate** | **Design sign-off**: fit-gap matrix 100% berstatus "diputuskan" (boleh "tunda ke gelombang 2" — tapi diputuskan, bukan menggantung) |
| **Pitfall** | (1) Membiarkan gap "nanti dilihat pas build" → pasti jadi CR mahal. (2) Kustomisasi dipilih karena "biar user nyaman" tanpa menghitung biaya upgrade. (3) TO-BE didesain mengikuti AS-IS 1:1 → membuang seluruh value ERP (standardisasi best practice) |

**Aturan praktis keputusan gap:**
- Ubah proses jika: ERP menyediakan best practice yang lebih baik, dan volume/risiko proses lama rendah.
- Konfigurasi jika: parameter standar bisa menutup kebutuhan.
- Kustomisasi jika: proses adalah **diferensiasi bisnis** atau **kepatuhan regulasi** yang memang tidak bisa ditawar.
- Tunda ke gelombang 2 jika: nice-to-have dan mengancam jadwal go-live.

## Fase 3 — Desain Detail (Solution Design Document)

| Aspek | Isi |
|---|---|
| **Tujuan** | Terjemahkan TO-BE + keputusan fit-gap menjadi spesifikasi siap build: konfigurasi, kustomisasi, integrasi, data, hak akses |
| **Durasi khas** | 3–5 minggu |
| **Input** | Fit-gap matrix signed, peta TO-BE, template dokumen standar vendor |
| **Aktivitas analis** | Tulis Solution Design Document (SDD) per modul: alur transaksi detail (step + role + dokumen yang dihasilkan), aturan bisnis terformat, desain numbering/document type/master data hierarchy, spesifikasi kustomisasi (functional spec untuk developer), spesifikasi integrasi (T5), rencana migrasi (T4), desain role & hak akses (T6), daftar laporan custom kebutuhan manajemen |
| **Output** | SDD per modul, functional spec kustomisasi, integration spec, data migration plan, role matrix, report spec |
| **Gate** | SDD di-review 3 sisi: key user (benar secara bisnis), vendor/developer (bisa dibangun), project manager (sesuai scope & anggaran) |
| **Pitfall** | (1) SDD terlalu teoretis — setiap alur HARUS punya contoh transaksi nyata dengan angka. (2) Hak akses dianggap "nanti saja" → jadi PR raksasa menjelang go-live. (3) Laporan manajemen diremehkan — jika laporan kunci tidak tersedia saat go-live, user kembali ke spreadsheet = adopsi gagal |

## Fase 4 — Build: Konfigurasi & Kustomisasi

| Aspek | Isi |
|---|---|
| **Tujuan** | Bangun sistem sesuai SDD: konfigurasi parameter, develop kustomisasi, siapkan laporan |
| **Durasi khas** | 8–16 minggu (biasanya gelombang per modul, paralel dengan Fase 5) |
| **Input** | SDD signed, functional spec, environment dev |
| **Aktivitas analis** | Jaga SDD tetap hidup (update saat keputusan berubah lewat CR log — T9), review hasil konfigurasi/development terhadap SDD (bukan terhadap ingatan), koordinasi dependency antar modul (master data dipakai bersama), siapkan skenario smoke test per gelombang, kelola scope creep |
| **Output** | Sistem terkonfigurasi per gelombang, unit test result developer, SDD versi ter-update + CR log |
| **Gate** | Gelombang dianggap selesai jika smoke test skenario utama lolos di environment dev |
| **Pitfall** | (1) Developer build dari interpretasi sendiri karena spec ambigu — wajib walkthrough spec sebelum build. (2) CR diterima verbal tanpa log → akhir proyek semua pihak ingatannya beda. (3) Konfigurasi dilakukan langsung di environment produksi/"setengah jadi" tanpa baseline |

## Fase 5 — Migrasi Data

| Aspek | Isi |
|---|---|
| **Tujuan** | Pindahkan data master + data transaksi historis yang dibutuhkan ke ERP dengan kualitas yang divalidasi |
| **Durasi khas** | 4–8 minggu (3 siklus mock + 1 final; sejajar Fase 4/6) |
| **Input** | Data mapping (T4), data sumber dari sistem lama/database/spreadsheet, keputusan scope historis (mis. "transaksi 2 tahun terakhir + saldo awal") |
| **Aktivitas analis** | Definisikan sumber & pemilik data tiap objek, mapping field (T4) termasuk konversi satuan/mata uang/tanggal, susun aturan cleansing (duplikat, format alamat, kode item lama), tentukan **strategi historis**: migrasi penuh vs saldo awal + arsip read-only, validasi hasil mock dengan pemilik data (bukan dengan script saja), siapkan skenario reconciliasi (saldo piutang di ERP = di laporan lama per tanggal cut-off) |
| **Output** | Data mapping signed, hasil cleansing, 3x hasil mock migration + validation report, rencana final load |
| **Gate** | Mock migration terakhir: error rate di bawah ambang yang disepakati (mis. <0,5% record gagal, 0 record kritis), reconciliasi angka keuangan COCOK per sub-ledger |
| **Pitfall** | (1) "Data lama pasti bersih" — asumsi terburuk dalam proyek ERP; alokasikan effort cleansing 2x estimasi awal. (2) Migrasi master data dikerjakan terlambat → test pakai data dummy yang tidak representatif. (3) Data transaksi open (PO belum berjalan, invoice belum lunas) dilupakan → putus rantai di bulan pertama operasi |

## Fase 6 — Testing (SIT & UAT)

| Aspek | Isi |
|---|---|
| **Tujuan** | Buktikan sistem memenuhi requirement (SIT oleh tim teknis) dan memenuhi kebutuhan bisnis nyata (UAT oleh key user) |
| **Durasi khas** | 4–6 minggu (SIT 2–3 minggu, UAT 2–3 minggu) |
| **Input** | Requirement log (jadi sumber skenario), SDD, sistem hasil build + data hasil migrasi mock |
| **Aktivitas analis** | Desain skenario UAT dari requirement + proses TO-BE (T7) — setiap requirement WAJIB punya minimal 1 skenario (traceability), siapkan data test yang realistis, fasilitasi UAT key user, klasifikasi temuan: defect (dev salah) / gap requirement (spec kurang) / change request (keinginan baru) / user error (training kurang), verifikasi hasil fix sebelum close |
| **Output** | Test plan, skenario & test log (T7), defect/CR list, UAT sign-off |
| **Gate** | **UAT exit criteria**: 100% skenario kritis lulus, 0 defect severity tinggi terbuka, sisa temuan disepakati sebagai post-go-live backlog dengan pemilik & tenggat |
| **Pitfall** | (1) UAT dipakai untuk menemukan bug teknis (itu tugas SIT) → user frustrasi. (2) Skenario hanya happy path → edge case (retur, pembatalan, koreksi periode tutup) muncul di bulan pertama operasi. (3) Sign-off UAT lisan → bulan ke-3 semua orang lupa pernah setuju |

## Fase 7 — Training, SOP & Kesiapan Go-Live

| Aspek | Isi |
|---|---|
| **Tujuan** | Pastikan orang siap: tahu cara kerja baru, punya SOP, dan organisasi punya rencana cutover |
| **Durasi khas** | 3–5 minggu (sejajar akhir Fase 6) |
| **Input** | Sistem final, skenario UAT, peta TO-BE, role matrix |
| **Aktivitas analis** | Susun materi training berbasis skenario nyata perusahaan (bukan demo generik vendor), tulis SOP baru per proses (T2 jadi dasar), siapkan quick-reference card per peran, susun cutover plan T-minus (T8) + rencana rollback, koordinasi kesiapan infrastruktur & security (akun, device, network cabang) |
| **Output** | Materi & jadwal training, SOP baru, cutover plan + rollback plan, go/no-go checklist (T8) |
| **Gate** | Training terlaksana untuk semua peran end-user (kehadiran tercatat); cutover plan di-review steering committee |
| **Pitfall** | (1) Training hanya untuk key user → operator yang benar-benar pakai tidak pernah sentuh sistem. (2) SOP ditulis setelah go-live (terlambat). (3) Tidak ada rencana rollback — "kalau gagal ya perbaiki" bukanlah rencana |

## Fase 8 — Cutover & Go-Live

| Aspek | Isi |
|---|---|
| **Tujuan** | Peralihan terkendali dari sistem lama ke ERP pada tanggal cut-off yang disepakati |
| **Durasi khas** | 1–2 minggu aktivitas cutover (sering di akhir pekan/bulan tutup buku) |
| **Input** | Cutover plan, data final yang sudah divalidasi, go/no-go checklist |
| **Aktivitas analis** | Koordinasi urutan cutover (freeze data lama → final extract → load → reconciliasi → smoke test → buka ke user), pimpin war room (jalur eskalasi, log keputusan real-time), validasi reconciliasi angka bersama finance, komunikasi status ke semua user (bukan hanya tim proyek), putuskan go/no-go bersama PM & sponsor berdasarkan checklist — **hormati checklist, bukan tekanan tanggal** |
| **Output** | Log cutover, hasil reconciliasi final, keputusan go/no-go terdokumentasi, sistem live |
| **Gate** | Go/no-go: checklist terpenuhi ATAU pengecualian disetujui sponsor secara tertulis dengan mitigasi |
| **Pitfall** | (1) Go-live dipaksakan karena "sudah diumumkan ke direksi" meski checklist merah. (2) Tidak ada freeze period → data bergerak selama migrasi final. (3) War room tanpa orang yang berwenang memutuskan → semua keputusan menumpuk ke eskalasi |

## Fase 9 — Hypercare & Pasca Go-Live

| Aspek | Isi |
|---|---|
| **Tujuan** | Stabilkan operasi, tangkap masalah cepat, lalu transisi ke mode operasi normal + evaluasi manfaat |
| **Durasi khas** | Hypercare 4–8 minggu, lalu review manfaat di bulan ke-3 dan ke-6 |
| **Input** | Sistem live, UAT backlog, CR log |
| **Aktivitas analis** | Kelola lantai bantuan (triage: defect / gap / user error / CR), prioritaskan fix kritis operasional vs backlog, update SOP berdasarkan temuan nyata, jalankan review pasca implementasi ("apa yang kita rencanakan vs yang terjadi"), ukur KPI manfaat dari Fase 0 (closing time, akurasi stok, dsb), serah-terima ke tim support + serahkan dokumentasi final |
| **Output** | Hypercare issue log, backlog post-go-live, SOP final, post-implementation review (lessons learned + benefits realization) |
| **Gate** | Exit hypercare: volume isu turun di bawah ambang 2 minggu berturut-turut, semua kritis closed, support model aktif |
| **Pitfall** | (1) Hypercare berakhir berdasarkan tanggal, bukan berdasarkan kondisi. (2) Lessons learned tidak pernah dibuat → kesalahan sama terulang di proyek berikutnya. (3) Manfaat tidak pernah diukur → tidak ada bahan untuk perbaikan lanjutan / gelombang 2 |

---

## Prinsip lintas fase (cheat-sheet analis)

1. **Setiap fase punya exit criteria tertulis.** Tanpa itu, proyek bergerak atas dasar optimism.
2. **Traceability requirement → desain → skenario → hasil test.** Satu requirement yang tidak terlacak = satu risiko tersembunyi.
3. **Semua keputusan lewat CR log (T9)** sejak design sign-off. Ingatan bukan artefak.
4. **Durasi terbesar bukan di build, tapi di data & manusia** (Fase 5 + 7). Kurangi di sana = go-live berantakan.
5. **Tiga kegagalan klasik proyek ERP** (semua bisa dideteksi analis sejak Fase 1–2):
   - Fit-gap menggantung → CR mahal di tengah build.
   - Data kotor tidak dibersihkan sejak awal → go-live tertunda berminggu-minggu.
   - User tidak dilibatkan nyata (hanya "diwakili manajer") → penolakan pasca go-live.
