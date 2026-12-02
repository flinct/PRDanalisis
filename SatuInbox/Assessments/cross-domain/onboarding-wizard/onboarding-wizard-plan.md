# Plan: Onboarding Wizard untuk SatuInbox (diturunkan dari docs site)

> **Artefak:** Plan / Phase 0 output (bukan PRD)
> **Path:** `SatuInbox/Assessments/cross-domain/onboarding-wizard/onboarding-wizard-plan.md`
> **Version:** `v1.0` · **Tanggal:** 2026-12-02 · **Status:** Draft — menunggu OQ di §9
> **Brief pasangan:** `onboarding-wizard-change-intake-brief.md` (brief ini = kontrol Phase 0, plan ini = cara kerjanya)
> **Rules:** `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/requirements.md`, `Rules/profiles/satuinbox.yml`
> **Sumber isi:** docs site `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` (43 halaman)
> **Bukti kode:** FE `omnichannel-satuinbox-fe@0a6bbd78`, BE `omnichannel-satuinbox-be@92ebd515` (dibaca read-only, 2026-12-02)

---

## 1. Jawaban singkat

Docs itu **peta pengetahuan**, bukan peta tugas. Karena itu wizard yang "mengikuti urutan docs" akan salah: docs disusun per menu (Inbox, Channel, Ticket, Setting), sedangkan owner baru bekerja per **ketergantungan** (channel dulu, baru tim, baru SLA).

Yang benar: **ambil isi dari docs, ambil urutan dari ketergantungan teknis.**

Hasil verifikasi hari ini ada tiga hal yang mengubah bentuk rencana:

1. **Onboarding auth sudah ada** — `/onboarding` = satu form KYC (nama perusahaan, NIB, NIK, NPWP). Itu **bukan** wizard, dan tidak perlu diulang. Gate-nya di `proxy.ts:406`.
2. **Benefit & add-on belum dibangun** — P4 sudah merancang halaman pemilihan channel premium **sebelum bayar**, tetapi FE checkout belum punya langkah itu dan P5 (gate langganan) juga belum ada di `proxy.ts`.
3. **Tidak ada penanda "sudah setup"** — FE/BE tidak punya `isFirstLogin`, `setupCompleted`, atau `onboardingStep`. Jadi "kapan wizard muncul" dan "kapan dianggap selesai" harus diputuskan, tidak bisa diwarisi dari kode.

---

## 2. Apa yang sebetulnya diminta

User: *"kalau saya mau buat onboarding wizard berdasarkan docsite diatas gmn? apa aja yg berpotensi perlu onboarding wizard"*

Ada dua pertanyaan di dalamnya, dan yang kedua lebih penting:

| Pertanyaan | Jawaban ringkas |
|---|---|
| Gimana cara buatnya? | Pakai wizard in-app yang menjalankan setting nyata, bukan tour penjelasan. Isi tiap langkah = ringkasan 1 halaman docsite + aksi yang bisa diselesaikan tanpa pindah menu. |
| Apa saja yang perlu wizard? | **6 kandidat**, dipisah dua tingkat: 4 langkah **wajib** (tanpa ini produk tidak berfungsi benar) dan 3 langkah **opsional** (tanpa ini produk jalan tapi tidak terukur/tidak lengkap). Detail di §3. |

---

## 3. Kandidat langkah — dan kenapa masuk/tidak masuk

### 3.1 Tingkat 1 — wajib (produk tidak benar tanpa ini)

| # | Langkah | Kenapa wajib | Bukti ketergantungan | Halaman docs rujukan |
|---|---|---|---|---|
| L1 | **Hubungkan channel pertama** | Tanpa channel tidak ada pesan masuk; seluruh nilai produk nol | Docs `channel-ringkasan`, `wa-web`; FE rute `settings/channels/whatsapp-web` + `channels/addon` | `#/channel/wa-web` / `#/channel/livechat-widget` |
| L2 | **Team Inbox + masukkan channel ke dalamnya** | Channel yang tidak masuk Team Inbox = chat masuk tapi tidak muncul sebagai tanggung jawab tim. Ini keluhan support paling mahal | Docs `team-inbox` menyatakan perpindahan/pemasukan; release v2.8.0 menambah **auto-assign channel→Team Inbox** (pakai jalur ini, jangan bikin yang baru) | `#/inbox/team-inbox` |
| L3 | **Jam kerja + shift default** | RLT dan TTC **mengikuti jam kerja**; tanpa jam kerja, angka respons tampak buruk padahal tim cepat | Docs `tim-shift` (contoh eksplisit 60 menit vs 65 jam); FE `helpers/sla-office-hours` dipakai badge SLA di chat | `#/setting/tim-shift` |
| L4 | **Undang agen pertama** | Workspace satu-orang tidak bisa mengevaluasi apa pun (assignment, round-robin, performa) | Docs `assignment`, `peran-akses`; FE rute `settings/organization/members` | `#/setting/organisasi` + `#/mulai/peran-akses` |

L1 dan L2 **tidak boleh dipisah** dalam praktik: menyelesaikan L1 tanpa L2 menghasilkan keadaan yang terlihat "sudah setup" tapi salah. Wizard harus menutup langkah 1 hanya setelah channel punya Team Inbox.

### 3.2 Tingkat 2 — opsional (produk jalan, tapi tumpul)

| # | Langkah | Nilai | Kenapa opsional | Rujukan |
|---|---|---|---|---|
| L5 | **SLA dasar per channel** | Menjadikan respons terukur (FRT/RLT/TTC punya ambang) | Tanpa SLA, produk tetap membalas chat; hanya laporan yang kehilangan makna | `#/sla/sla-percakapan` |
| L6 | **CSAT** | Umpan balik pelanggan otomatis setelah tutup | Butuh email/kotak pengirim aktif dan keputusan teks survei | `#/sla/csat` |
| L7 | **Template broadcast pertama** | Jalur kampanye siap dipakai | Untuk WA API butuh peninjauan Meta (bisa berhari-hari) — jangan dijadikan langkah blocking | `#/broadcast/template` |

### 3.3 Yang **tidak** masuk wizard (dan alasannya)

| Kandidat | Alasan ditolak |
|---|---|
| WA API (official) | Butuh verifikasi bisnis Meta + OAuth. Bisa berhenti di tengah karena faktor eksternal → jadikan **pilihan di L1**, bukan langkah tersendiri |
| Widget embed | Butuh akses ke website pelanggan (di luar kendali user saat itu) → cukup tautan + panduan |
| Open API / Webhook | Audiens developer, bukan owner baru; butuh integrasi di sisi mereka |
| KYC (NIB/NIK/NPWP) | Sudah ada di `/onboarding` — mengulang = dua tempat input dokumen |
| Langganan/pembayaran | Sudah ditangani P4/P5 |
| Fitur belum rilis (Hold, Snooze, Related Merge, Auto-reply, WA Import Modes, Anti-spam) | Docs sudah menandainya `soon`; wizard tidak boleh menampilkan langkah untuk fitur yang tidak ada |
| Hold/Snooze + SLA reopen | **Open risk** di Memory — jangan dikunci lewat wizard sebelum keputusan produk |

---

## 4. Bentuk wizard — satu alur, bukan satu tur

```
[Bayar sukses / login pertama]
        │
        ▼
┌───────────────────────────────────────────┐
│  Setup  ·  Langkah 1 dari 4               │
│  ▓▓░░  (step bar 4 segmen)                │
├───────────────────────────────────────────┤
│  Hubungkan channel pertama                │
│  ┌─────────────┬─────────────┐            │
│  │ WhatsApp Web│ Livechat    │  ← pilih   │
│  │ (QR)        │ Widget      │     satu   │
│  └─────────────┴─────────────┘            │
│  "Butuh bantuan?"  → buka docs (ID/EN)    │
│                                           │
│  [Lewati dulu]            [Hubungkan →]   │
└───────────────────────────────────────────┘
        │  setelah channel tersambung
        ▼
   Langkah 2: Team Inbox  (otomatis menawarkan
   memasukkan channel yang baru dibuat)
        ▼
   Langkah 3: Jam kerja + shift default
        ▼
   Langkah 4: Undang agen (opsional: lewati)
        ▼
   ┌────────────────────────────────────┐
   │  Selesai — 4 dari 4                │
   │  Lanjut: SLA (opsional) · CSAT ·   │
   │  Template                          │
   │  [Masuk ke Inbox]                  │
   └────────────────────────────────────┘
        │
        ▼
   Checklist ringkas tetap di workspace
   sampai semua langkah opsional selesai
   atau user menutupnya
```

Prinsip desain:

- **Satu langkah = satu keputusan.** Jangan gabung "pilih channel + isi nama akun + pindai QR" dalam satu layar; QR punya waktu tunggu sendiri (kode berlaku ±1 menit).
- **Tiap layar menyebut akibatnya kalau dilewati** ("Tanpa Team Inbox, chat masuk tapi tidak muncul di kotak pesan siapa pun").
- **Tidak ada langkah yang memaksa** kecuali bila PM memutuskan blocking (OQ-03).
- **Setiap langkah punya tautan docsite** sesuai bahasa user — inilah jembatan dari docs ke produk, dan sekaligus menguji apakah halaman docs itu benar-benar berguna.

---

## 5. Peta docs → langkah (inilah "berdasarkan docsite"-nya)

| Langkah | Diambil dari halaman docs | Yang dipakai | Yang **tidak** dipakai |
|---|---|---|---|
| L1 | `channel-ringkasan`, `wa-web`, `livechat-widget`, `email-ig-messenger` | cara menghubungkan, batasan (QR 1 menit, widget butuh CSP), arti nama akun | daftar kolom tabel, statistik akun, multi-slot, grup WA |
| L2 | `team-inbox` | field wajib (nama, minimal 1 supervisor), perilaku pindah inbox, auto-assign | duplikat/arsip/mention tim |
| L3 | `tim-shift` | urutan prioritas shift, contoh 60 menit vs 65 jam, status agen | batas percakapan aktif, AUX detail |
| L4 | `peran-akses`, `authentication` | 5 peran + owner-ceiling, undangan 48 jam | tabel masking, area sales |
| L5 | `sla-percakapan` | 4 metrik, aturan `FRT = Wait + RLT`, 7 kartu channel | pengaturan reminder per metrik, kebijakan AUX |
| L6 | `csat` | pemicu (ticket resolved / convo closed), skala 5 | follow-up ticket skor rendah |
| L7 | `template` | aturan nama, kategori, batas karakter | sinkron Meta, status peninjauan |

Catatan: halaman `quick-start` di docs pada dasarnya **sudah** berupa wizard versi teks (5 langkah: daftar → onboarding org → hubungkan channel → widget → chat pertama). Wizard in-app = `quick-start` yang bisa diklik. Ini argumen kuat: isinya tidak perlu dirancang ulang, hanya dijadikan alur.

---

## 6. Keputusan teknis yang harus diambil lebih dulu

### 6.1 Titik sisip (paling rawan)

Urutan gate saat ini:

```
login → proxy.ts
   ├─ handleAuthRedirect
   ├─ handleProtectedRedirect
   ├─ handleGuardConvoPage
   ├─ handleOnboardingRedirect      ← KYC gate (ONBOARDING/WAITING/REJECTED → /onboarding)
   └─ handleRootPageRedirect
```

Wizard harus masuk **setelah** gate KYC dan **setelah** gate langganan (P5, belum ada). Kalau dipasang sebelum P5 dibangun, wizard muncul untuk owner yang belum bayar, lalu ditendang ke langganan — dua lompatan yang membingungkan.

Rekomendasi: bangun wizard **setelah** P5 gate ada di FE, atau bangun sekarang dengan flag mati dan sisipkan ke rantai itu saat P5 mendarat.

### 6.2 Sumber kebenaran "langkah selesai"

| Opsi | Cara | Kelebihan | Kekurangan |
|---|---|---|---|
| **A. Bendera manual** (disimpan saat user menyelesaikan langkah) | tabel `company_setup_state` | murah, cepat, tidak query banyak service | bisa bohong: channel dihapus, bendera tetap "selesai" |
| **B. Turunan data nyata** (cek service tiap buka wizard) | `GET` ke channel/team/shift/member | jujur, otomatis benar | butuh 4 query lintas service; organisasi lama langsung tampak "sebagian selesai" |
| **C. Hibrida** | bendera untuk langkah yang mahal dicek, turunan untuk yang murah | seimbang | lebih rumit dijelaskan ke QA |

Rekomendasi: **C** — L3 & L4 dicek dari data (murah, satu service masing-masing), L1 & L2 disimpan sebagai bendera + validasi ringan saat membuka wizard.

### 6.3 Feature flag dan tenant existing

- Flag `company.features.setupWizard` sebagai **usulan**, bukan pola yang sudah ada: `FeatureNotEnabledException` memang ada di `libs/common/.../http.exception.ts:413`, tetapi pembacaan `company.features.*` ada di service terkait (mis. gate `openApi` di payment/subscription), jadi flag baru harus ditambahkan di service yang membaca setting company. Default **off** untuk organisasi existing.
- Organisasi baru (dibuat setelah flag aktif) → wizard jalan.
- Organisasi existing di dev (mis. `chicken kfc`) → hanya checklist, tidak pernah wizard penuh. Ini keputusan OQ-07 tetapi arah defaultnya jelas: **jangan ganggu tenant aktif**.

---

## 7. Risiko (diurutkan menurut dampak)

| # | Risiko | Dampak | Mitigasi |
|---|---|---|---|
| R1 | **Dua tempat memilih channel** (P4 benefit & add-on vs wizard) | Owner memilih channel dua kali, kuota premium terpakai berbeda dari harapan | Putuskan OQ-04 sebelum PRD; kalau wizard yang memilih, P4 harus diubah (patch) |
| R2 | **Urutan salah** (channel selesai tanpa Team Inbox) | Chat masuk tapi tak terlihat tim — keluhan yang justru ingin dihilangkan | Langkah 1 tidak boleh ditandai selesai tanpa Team Inbox; tawarkan pembuatan Team Inbox di langkah 2 dengan channel terpilih otomatis |
| R3 | **Jam kerja ditulis salah** | Angka RLT/TTC semua organisasi bergeser; bukan bug tampilan | Wizard menampilkan zona waktu eksplisit; jangan menulis timezone baru karena field itu belum ada di General Settings (FE hardcode `Asia/Jakarta`) |
| R4 | **Wizard jadi gate kedua** | Owner buntu antara subscribe-gate dan setup-gate | Default: bisa dilewati. Blocking hanya bila PM memutuskan, dan harus ada jalan keluar |
| R5 | **Progres tidak persisten** | User ganti perangkat → wizard mengulang dari awal | OQ-05; kalau lokal, hapus ekspektasi "lanjut di perangkat lain" di copy |
| R6 | **Docs memuat 35 halaman `dev` (belum diverifikasi dev-app)** | Wizard mengajari langkah yang tidak sesuai app nyata | Hanya pakai bagian docs yang bertanda `ok` / sudah diverifikasi; untuk sisanya, verifikasi ke dev-app dulu |
| R7 | **Fitur `soon` bocor ke wizard** | Janji fitur yang belum ada | Sumber langkah dikunci ke daftar §3, bukan seluruh 43 halaman |
| R8 | **Permission** | Agen bisa memicu wizard dan mengubah setting organisasi | Wizard = halaman Admin (OQ-06); agen diarahkan ke tur/checklist peran |

---

## 8. Urutan pengerjaan (setelah OQ dijawab)

| Fase | Isi | Keluaran | Estimasi |
|---|---|---|---|
| F0 | Jawab OQ-01..OQ-10; verifikasi 4 halaman docs inti ke dev-app | brief final + catatan verifikasi | 2–3 j |
| F1 | PRD: lifecycle + state + permission + urutan invarian | PRD v0 (Lite→Full) | 6–8 j |
| F2 | Design spec layar (4 langkah wajib + 3 opsional + state kosong/gagal) | design spec / canvas | 8–10 j |
| F3 | FE wizard + wiring ke endpoint setting existing | wizard jalan di dev | 24–32 j |
| F4 | BE: state progres + flag + endpoint ringkas (bila OQ-05 = persisten) | API + schema | 8–12 j |
| F5 | Checklist in-app + tautan docs per langkah | checklist hidup di workspace | 8–10 j |
| F6 | Tur agen (kandidat B, hanya bila OQ-01 = satu paket) | tour ringan per peran | 10–14 j |
| F7 | QA pre/post + verifikasi dev-app | laporan QA | 8–10 j |

Total fase A (F0–F5, tanpa tur agen): **≈ 56–75 jam**. Dengan tur agen: **≈ 66–89 jam**. Angka ini kasar dan harus dipecah per work package saat masuk OpenProject — bukan janji.

---

## 9. Keputusan yang saya butuh dari Anda

Empat yang benar-benar memblokir (selebihnya bisa dijawab sambil jalan):

| ID | Pertanyaan | Kenapa memblokir |
|---|---|---|
| **OQ-01** | Satu paket (wizard + checklist + tur agen) atau wizard untuk owner saja, tur dipisah? | Menentukan jumlah PRD & estimasi |
| **OQ-02** | Wizard muncul **kapan**: setelah bayar, saat pertama masuk workspace, atau manual dari menu? | Menentukan titik sisip di `proxy.ts` dan risiko bentrok dengan P5 |
| **OQ-04** | Pemilihan channel dilakukan di **P4 (sebelum bayar)** atau di **wizard (setelah bayar)**? | Kalau keduanya ada, owner memilih dua kali |
| **OQ-07** | Organisasi yang sudah aktif (seperti tenant dev sekarang) — diberi checklist, atau dibiarkan tanpa wizard sama sekali? | Menentukan apakah "selesai" harus dihitung ulang dari data |

Catatan jujur: **empat halaman docs inti (channel, team inbox, tim-shift, peran-akses) belum saya verifikasi hari ini ke dev-app** — status `ok` di docs berasal dari walk 2026-11-27. Sebelum PRD ditulis, itu harus di-walk ulang, karena wizard yang mengajarkan langkah yang tidak ada di app lebih buruk daripada tidak ada wizard.

---

## 10. Change Log

| Date | Change | Author |
|---|---|---|
| 2026-12-02 | Plan v1.0 dibuat (verifikasi kode FE/BE, docs, PRD auth) | Analyst (Hermes) |
