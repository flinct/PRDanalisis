# 2026-12-02 — Plan Onboarding Wizard (dari Docs Site)

## Konteks
User minta planning onboarding wizard berdasarkan docs site `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` (43 halaman, ID+EN), plus daftar apa saja yang berpotensi butuh wizard.

## Yang dikerjakan
- Verifikasi docs: 43 halaman semua punya body ID+EN; 8 berstatus `ok` (terverifikasi dev-app 2026-11-27), 35 `dev`; hanya 26 halaman punya tabel "pesan yang mungkin muncul".
- Verifikasi kode (read-only):
  - FE `omnichannel-satuinbox-fe@0a6bbd78`: `/onboarding` = form KYC (nama perusahaan, NIB 13, NIK 16, NPWP 15), gate `proxy.ts:406-417`. Tidak ada rute wizard/checklist/tur (`tour`, `checklist`, `welcomeModal`, `isFirstTime` = 0 hit).
  - FE **tidak punya** gate langganan (P5) — `grep subscription proxy.ts` = 0; rute `settings/subscriptions/*` hanya overview/billing/manage-package/payment-details.
  - FE General Settings tidak punya field timezone (`OrganizationForm`: name/language/apiKey); shift form hardcode `Asia/Jakarta`.
  - BE `@92ebd515`: hanya `OnboardingStatusEnum` (KYC), tidak ada penanda setup workspace; `FeatureNotEnabledException` ada tapi flag fitur dibaca per-service.
- Artefak dibuat:
  - `SatuInbox/Assessments/cross-domain/onboarding-wizard/onboarding-wizard-change-intake-brief.md` (Phase 0, v1.0, Status Draft)
  - `SatuInbox/Assessments/cross-domain/onboarding-wizard/onboarding-wizard-plan.md` (v1.0)

## Kesimpulan inti
- Docs = peta pengetahuan; wizard butuh peta tugas. Isi diambil dari docs, urutan dari ketergantungan teknis.
- 4 langkah wajib: channel → Team Inbox (channel tanpa team = chat tak terlihat tim) → jam kerja/shift (RLT & TTC ikut jam kerja) → undang agen.
- 3 langkah opsional: SLA dasar, CSAT, template broadcast.
- Ditolak masuk wizard: WA API (butuh verifikasi Meta), widget embed (akses website), Open API/webhook (audiens dev), KYC (sudah ada), langganan (P4/P5), fitur `soon`, Hold/Snooze/SLA reopen (open risk).
- Risiko terbesar: **dua tempat memilih channel** (P4 "Benefit & add-on" yang belum dibangun vs wizard) dan urutan salah (channel tanpa Team Inbox).

## Keputusan menunggu PM (blocking)
OQ-01 (satu paket vs pisah owner/agen), OQ-02 (pemicu: setelah bayar / pertama masuk / manual), OQ-04 (pilih channel di P4 atau wizard), OQ-07 (tenant existing: checklist atau tidak).

## Sisa pekerjaan
- Walk ulang 4 halaman docs inti ke dev-app sebelum PRD (status `ok` masih dari 2026-11-27).
- Setelah OQ dijawab → PRD (F1) sesuai `Rules/core/requirements.md`.
