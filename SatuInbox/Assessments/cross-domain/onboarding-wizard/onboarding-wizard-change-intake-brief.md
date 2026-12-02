# Change Intake Brief: Setup Onboarding Wizard (In-App)

> **Artifact Type:** Change Intake Brief (Phase 0)
> **Source Request / BRD:** Request PM di sesi chat 2026-12-02 — "kalau saya mau buat onboarding wizard berdasarkan docsite diatas gmn? cb planning. apa aja yg berpotensi perlu onboarding wizard" (belum ada BRD tertulis)
> **Artifact Path:** `SatuInbox/Assessments/cross-domain/onboarding-wizard/onboarding-wizard-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml` (lane: governed)
> **Supporting Context:** docs-site prototype `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` (43 halaman, ID+EN), `SatuInbox/PRD/Auth/new-auth-flow/` (P1–P10 + design-spec), `SatuInbox/PRD/Company n people/PRD Setting - *.md`, `SatuInbox/PRD/Whatsapp web v2/`, FE checkout `omnichannel-satuinbox-fe@0a6bbd78`, BE checkout `omnichannel-satuinbox-be@92ebd515`, `summary/2026-11-27-qa-browser-generalization-multiuser-plan.md` (pola artefak)
> **Tanggal Intake:** 2026-12-02
> **Status:** Draft — menunggu keputusan PM di §7 (OQ-01..OQ-10). Belum boleh lanjut ke PRD.

---

## 0. Ringkasan

- Initial version.
- Permintaan awal = "buat onboarding wizard berdasarkan docs". Setelah verifikasi, ada **dua kandidat yang berbeda jauh** (lihat §2.1), dan mencampurnya akan menghasilkan artefak yang salah.
- Routing yang direkomendasikan: **SPLIT_REQUEST** — (A) lapisan panduan in-app yang dipetakan ke docs, (B) wizard konfigurasi workspace yang menjalankan task setting nyata. Boleh digabung jadi satu PRD hanya bila OQ-01 diputuskan "satu wizard".
- Temuan penting di luar dugaan: **onboarding auth sudah ada dan bukan wizard** (satu form), sedangkan **benefit & add-on di flow auth belum dibangun** (FE checkout) meski sudah ada di PRD P4.

---

## 1. Request Snapshot

**Request Summary:** Membangun onboarding wizard di dalam aplikasi SatuInbox, dengan isi/langkah yang diturunkan dari situs dokumentasi publik (docsite 43 halaman) yang sudah dibuat sebelumnya.

**Business Problem (asumsi, belum divalidasi data):** Setelah owner selesai auth+subscribe, ia masuk ke app kosong (tanpa channel, tanpa team inbox, tanpa jam kerja). Pengetahuan "apa yang harus dikonfigurasi dulu" hanya ada di docs publik dan di kepala tim CS — tidak di dalam produk. Akibat yang diduga: time-to-first-value panjang, tiket support berulang ("knapa chat ngga masuk", "SLA aneh"), dan fitur yang tidak pernah dipakai.

**Target User / Role / Stakeholder:** Owner/Admin organisasi baru (aktor utama). Agen baru (aktor sekunder, hanya butuh tur komunikasi). Stakeholder: PM (Dany Christian), Engineering Lead (Naftal Yunior), FE, BE, CS/Support (pemilik keluhan onboarding), Design.

**Expected Outcome:** Organisasi baru mencapai kondisi "siap kerja" tanpa perlu membaca docs: minimal satu channel terhubung, satu Team Inbox berisi channel itu, jam kerja & shift terisi, dan agen pertama diundang — dicapai lewat alur berpanduan di dalam app.

**Urgency / Why Now:** Tidak ada tanggal rilis terikat. Namun ada jendela alami: flow auth baru (P1–P7, epic #5089) masih dalam pengerjaan, dan P4 sudah merancang halaman "Benefit & add-on" yang menyentuh pemilihan channel. Kalau wizard dibuat tanpa mempertimbangkan itu, akan ada dua alur pemilihan channel bertumpuk.

### 1.1 Asumsi yang dipakai sampai dijawab PM

| # | Asumsi | Kalau salah |
|---|---|---|
| A1 | Wizard = **in-app, setelah login + subscribe**, bukan bagian dari flow auth | Kalau dimaksudkan sebagai bagian flow auth, artefak targetnya P2/P4 patch, bukan fitur baru |
| A2 | Audiens utama Owner/Admin; agen hanya menerima tur ringan | Kalau wizard harus untuk semua peran, jumlah varian langkah naik |
| A3 | Wizard boleh **melewati (skip)** langkah yang tidak wajib | Kalau wajib semua, wizard jadi gate dan butuh aturan blocking + risiko owner buntu |
| A4 | Tidak ada perubahan skema data inti; wizard hanya memanggil endpoint setting yang sudah ada | Kalau butuh progress state yang persisten, perlu schema baru (§5) |

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `NEW_CAPABILITY` |
| Primary Domain | Cross-domain (Auth→app handoff + Settings + Channel + Conversation/Team Inbox) |
| Request Shape | Add |
| Initial Complexity Signal | **Medium–High** (bukan karena logika berat, tapi karena menyentuh banyak modul setting + butuh progress state) |
| Needs Split? | **Yes** — lihat §2.1 |

### 2.1 Dua kandidat yang sering tertukar

| Kandidat | Isi | Yang dipakai user | Nilai utama | Risiko |
|---|---|---|---|---|
| **A. In-app setup wizard (konfigurasi)** | 4–7 langkah yang benar-benar memanggil endpoint setting: hubungkan channel → buat Team Inbox → set jam kerja/shift → undang agen → (opsional) SLA/CSAT/template | Owner/Admin baru | Menghilangkan langkah manual yang tersebar di 20+ menu | Menyentuh banyak modul; salah urutan = data tidak konsisten (channel tanpa team, SLA tanpa jam kerja) |
| **B. Guided tour / checklist produk** | Lapisan panduan di atas UI existing: checklist "aktifkan X", tooltip di elemen, tautan ke halaman terkait | Agen baru **dan** owner | Onboarding per peran, murah, tidak mengubah data | Hanya informatif — tidak menyelesaikan pekerjaan; mudah diabaikan |

Rekomendasi: **A sebagai inti**, **B sebagai kelanjutan wajib setelah A** (checklist yang menandai langkah A selesai + tur agen). Alasan: doksite sudah memuat isi "apa yang harus dilakukan", tetapi nilai yang benar-benar hilang adalah **eksekusi**, bukan penjelasan.

### Classification Rationale

- Menambah surface baru (rute wizard) di dalam area workspace yang dilindungi gate (`proxy.ts:406` onboarding gate, `P5` subscription gate), jadi bernaung di lane `governed`.
- Tidak mengubah entity inti; tetapi **urutan penyelesaian lintas modul** adalah behavior baru — inilah yang harus dijaga dengan benar.
- Ada ketergantungan tak terhindarkan ke flow auth baru (P4 "Benefit & add-on") — kalau keduanya tidak dikoordinasikan, user akan memilih channel dua kali.

---

## 3. Current State Verification

### 3.1 PRD Status

| Item | Finding | Bukti |
|---|---|---|
| PRD onboarding (auth) | **Ada, tapi ini form KYC, bukan wizard** — `OnboardingForm` + `onboardingSchema` (nama perusahaan, NIB 13 digit, NIK 16 digit, NPWP 15 digit, upload) | `apps/omnichannel/validations/onboardingSchema.ts`, `components/pages/ManageOnboardingPage.tsx` |
| PRD setup/settings | Ada per modul (`PRD Setting - general / office hour / shift / team inbox / invite member / tag management`) — **tidak ada PRD yang menyatukan urutan setup** | `SatuInbox/PRD/Company n people/` |
| PRD flow auth baru | `P4` sudah merancang halaman **"Benefit & add-on"** (pilih kuota channel premium gratis per tier + add-on) **sebelum bayar** | `PRD/Auth/new-auth-flow/P4-subscribe-payment-pending.md` §3.2 (P4-N10) |
| PRD docs / literasi produk | Ada — docs site 43 halaman (8 `ok` terverifikasi dev-app, 35 `dev`) | `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` |
| PRD on-app tutorial | **Tidak ada** | grep `tour`, `checklist`, `welcomeModal`, `isFirstTime` di FE = 0 hit |

### 3.2 Implementation Status

| Surface | Finding | Bukti |
|---|---|---|
| FE rute wizard | **Belum ada** | `apps/omnichannel/app/[locale]/(main)/` = broadcast, contacts, conversation, leads, notification, settings, statistic, ticketing **(tidak ada `/setup` atau `/welcome`)** |
| FE onboarding auth | Shipped: `/onboarding` (form KYC) kekang semua rute sampai `APPROVED` | `proxy.ts:406-417` |
| FE gating subscription | **Belum ada di FE checkout** — tidak ada `handleSubscriptionRedirect`, tidak ada filter status langganan di `proxy.ts` (P5 masih PRD, WP #5094) | `grep -n subscription apps/omnichannel/proxy.ts` = 0 |
| FE benefit & add-on post-subscribe | **Belum ada** — tidak ada rute/langkah pemilihan channel pasca-bayar | rute `(main)/settings/subscriptions/*` hanya overview/billing/manage-package/payment-details |
| BE progress onboarding | Status yang ada hanya `OnboardingStatusEnum` (ONBOARDING → WAITING_APPROVAL → APPROVED/REJECTED) untuk KYC — **bukan** progres setup workspace | `apps/auth-service/src/app/app.controller.ts:504-576` |
| BE flag "sudah setup" | **Tidak ada** `isFirstLogin` / `setupCompleted` / `onboardingStep` | grep di FE+BE = 0 hit |
| BE pemicu otomatis | Auto-assign percakapan ke team inbox saat channel ditambahkan **sudah ada** (release note v2.8.0) — artinya langkah "channel → Team Inbox" punya jalur otomatis yang harus dipakai wizard, bukan diduplikasi | `Release notes/v2.8.0-user.md` |
| Zona waktu organisasi | **Tidak ada field timezone di form General Settings** (form = organizationName, language, apiKey); FE menghardcode `Asia/Jakarta` di form shift | `components/molecules/settings/general/OrganizationForm.tsx`, `DefaultShiftHoursForm.tsx:119` |
| Runtime | dev-app live; verifikasi wizard wajib ke dev-app setelah ada (belum ada objek untuk diverifikasi) | — |

### 3.3 Related Sources

- `Memory/global-memory.md` — kanonik status fitur & risk open (Hold/Snooze/SLA reopen).
- `SatuInbox/Assessments/cross-domain/docs-literacy-site/` — content matrix 43 halaman + markdown ID/EN; **sumber isi wizard**.
- `SatuInbox/PRD/Auth/new-auth-flow/P2/P4` — titik handoff pasca-auth.
- `SatuInbox/PRD/Company n people/PRD Setting - auto tag.md` — relevance: aturan routing tag→team (calon langkah opsional).

---

## 4. Scope Boundary

### 4.1 In Scope (kandidat; final setelah OQ-01)

- Rute wizard in-app + state progres (per organisasi, per langkah).
- Langkah inti: (1) hubungkan channel, (2) buat/isi Team Inbox, (3) jam kerja + shift default, (4) undang agen pertama, (5) SLA dasar per channel (opsional), (6) CSAT + template broadcast (opsional).
- Invarian urutan: channel **tidak boleh** selesai tanpa Team Inbox; SLA **tidak boleh** disarankan sebelum jam kerja ada.
- Checklist lanjutan yang hidup di workspace (menandai sisa langkah, bisa ditutup).
- Pintu masuk bantuan: setiap langkah menautkan ke halaman docsite yang relevan (ID/EN mengikuti bahasa user).

### 4.2 Out of Scope

- Perubahan flow auth (register/verify/subscribe) — itu P2/P4, bukan brief ini.
- Field KYC (NIB/NIK/NPWP) — sudah ada di `/onboarding`, tidak diulang.
- Mengubah default SLA global yang sudah ada (hanya menyarankan nilai, tidak memaksa).
- Tur interaktif per elemen UI (tooltip spotlight) — kandidat B, fase terpisah.
- Notifikasi email "selesaikan setup" — belum diputuskan (OQ-08).
- Fitur yang belum rilis (Hold/Snooze/Related Merge/Auto-reply/WA Import Modes/Anti-spam) **tidak boleh** muncul sebagai langkah wizard.

### 4.3 Protected Existing Behavior

| Behavior | Kenapa dilindungi |
|---|---|
| `proxy.ts:406` onboarding KYC gate | Jangan digabung dengan gate wizard; dua konsep berbeda (KYC ≠ setup) |
| Auto-assign channel→Team Inbox (v2.8.0) | Wizard **memakai** jalur ini; jangan bikin jalur paralel |
| SLA engine membaca snapshot jam kerja (`helpers/sla-office-hours`) | Jam kerja bukan kosmetik; wizard yang menulis jam kerja salah akan menggeser FRT/TTC |
| Default shift = `Asia/Jakarta` di FE | Kalau timezone organisasi belum ada, wizard tidak boleh menulis timezone baru tanpa keputusan |
| Rute & izin Settings (`settingsPermissionRules` di `proxy.ts`) | Wizard harus menghormati permission, tidak boleh jadi bypass |
| Tenant yang sudah aktif | Wizard tidak boleh muncul/ganggu untuk organisasi yang sudah lewat masa onboarding |

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Yes** | Perlu state progres setup (organisasi-level). Kandidat: `company.setupProgress` atau koleksi `company_setup_state`. Belum ada schema seperti ini |
| RBAC / visibility / assignment | **Yes** | Wizard = aksi Admin; agen yang mencoba masuk harus diarahkan ke tur, bukan ke wizard. Butuh keputusan permission (`MANAGE_GENERAL_SETTING`? permission baru?) |
| API / webhook / socket / queue / cron | **Light** | Wizard memanggil endpoint yang sudah ada; mungkin perlu 1 endpoint `GET/PATCH setup-progress` |
| SLA / reporting / export | **Yes (tidak langsung)** | Menulis jam kerja & SLA via wizard memengaruhi RLT/TTC siklus berikutnya; report historis aman |
| Migration / rollback / feature flag | **Yes** | Butuh feature flag (mis. `company.features.setupWizard`) agar bisa dinyalakan bertahap. Organisasi existing: default **off** |
| Existing regression scope | **Yes** | Setting general, shift/hours, team inbox, channel WA Web/Widget, invite member, SLA — semua jalur harus tetap berfungsi tanpa wizard |

### Early Blast-Radius Notes

- **Urutan = risiko utama, bukan kode.** Channel tanpa Team Inbox = chat masuk tapi tak terlihat tim. SLA tanpa jam kerja = angka yang benar-benar salah, bukan sekadar kosmetik. Ini yang harus dijaga wizard.
- **Dua sumber pemilihan channel** (P4 benefit-and-add-on vs wizard) berpotensi membuat owner memilih channel dua kali dengan hasil berbeda. Harus diputuskan (OQ-04).
- **Timezone tidak seragam**: form general tidak punya timezone, form shift menghardcode Jakarta. Wizard yang menanyakan "jam kerja" wajib menyebut zona waktu secara eksplisit atau mewarisi default yang sama.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `SPLIT_REQUEST` (default) → boleh digabung ke satu PRD bila OQ-01 dijawab "satu wizard" |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md` |
| Recommended Next Artifact | 1 PRD brief→ PRD (Lifecycle + Setup Wizard), plus patch kecil ke P4 (pemilihan channel sekali saja) |
| Can Proceed to PRD? | **No** — menunggu OQ-01, OQ-02, OQ-04, OQ-07 |

### Routing Rationale

Kandidat A dan B punya pembaca berbeda (owner vs agen), artefak QA berbeda (data setup vs tour tidak mengubah data), dan estimasi berbeda jauh. Menggabungkannya sebelum OQ-01 dijawab berisiko menghasilkan PRD yang harus dipotong separuh.

---

## 7. Blocking Questions & Decisions Needed

| ID | Pertanyaan | Kenapa penting | Blocking? | Owner |
|---|---|---|---|---|
| OQ-01 | Wizard ini **satu** (setup+checklist+tur) atau **dipisah** (setup wizard untuk owner, tour untuk agen)? | Menentukan jumlah PRD, jumlah varian, dan artefak QA | **Yes** | PM |
| OQ-02 | Wizard dipicu **kapan**: (a) langsung setelah pembayaran sukses, (b) saat pertama masuk workspace, (c) manual dari menu? | Menentukan titik sisip di `proxy.ts` dan risiko bentrok dengan P5 gate | **Yes** | PM + FE |
| OQ-03 | Apakah setiap langkah **wajib** (blocking) atau boleh dilewati? | Menentukan apakah wizard jadi gate kedua setelah subscribe — risiko owner buntu | No (tapi mahal diubah) | PM |
| OQ-04 | Siapa yang memilih channel: **P4 "Benefit & add-on" (sebelum bayar)** atau **wizard (setelah bayar)**? | Kalau keduanya ada = user memilih dua kali; kalau ditunda ke wizard, P4 harus diubah | **Yes** | PM + FE + BE |
| OQ-05 | Apakah progres setup perlu **persisten** di DB (lintas perangkat) atau cukup lokal per browser? | Menentukan perlu schema/service baru atau tidak | No | PM + BE |
| OQ-06 | Siapa boleh menjalankan: Owner saja, atau Admin juga? | Menentukan permission + sanity check RBAC | No | PM |
| OQ-07 | Untuk organisasi yang **sudah aktif** (mis. "chicken kfc" di dev), apakah wizard dimunculkan sebagai checklist opsional atau tidak sama sekali? | Standar "sudah selesai" tanpa riwayat progres = harus dihitung ulang dari data | **Yes** | PM |
| OQ-08 | Apakah ada pengingat (email/notifikasi in-app) untuk langkah yang ditinggalkan? | Menambah surface notifikasi + risiko digest bercampur (lihat memory notifikasi) | No | PM |
| OQ-09 | Bahasa: wizard ikut bahasa user (ID/EN), atau hanya ID dulu seperti docs? | Menentukan beban copywriting & i18n | No | PM |
| OQ-10 | Marka "selesai" per langkah dihitung dari **data nyata** (`GET` ke service) atau dari bendera manual? | Data nyata lebih jujur tapi lebih banyak query saat buka wizard | No | BE + PM |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|---|---|---|---|
| PM (Dany) | OQ-01, OQ-02, OQ-04, OQ-07 | Pending | Menentukan bentuk artefak |
| FE + BE Lead (Naftal) | OQ-05, OQ-10, titik sisip gating | Pending | — |
| CS/Support | Daftar keluhan onboarding yang paling sering (untuk memilih 4 langkah pertama) | Pending | Belum ada data; lihat §1 asumsi |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | Cara brief ini dipakai |
|---|---|---|
| PRD Setup Onboarding Wizard | `SatuInbox/PRD/.../prd-setup-onboarding-wizard.md` (belum ada) | source scope, protected behavior, urutan invarian |
| Patch P4 (benefit & add-on) | `SatuInbox/PRD/Auth/new-auth-flow/P4-subscribe-payment-pending.md` | OQ-04 outcome |
| Assessment Report | `SatuInbox/Assessments/cross-domain/onboarding-wizard/` | routing rationale, blast radius |
| QA pre/post | template `qa-pre-implementation-review-template.md` / `qa-post-implementation-validation-template.md` | protected behavior + regression scope |
| Docsite | `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` | sumber isi langkah (setiap langkah harus punya halaman docsite rujukan) |

---

## 10. Change Log

| Date | Change | Author |
|---|---|---|
| 2026-12-02 | Initial brief created (Phase 0) | Analyst (Hermes) |
