# Change Intake Brief: SatuInbox Public Documentation Site (Literasi Produk)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** Request PM di sesi 2026-11-17 (benchmark `documentation.qiscus.com/omnichannel-chat`) — tidak ada BRD tertulis
> **Artifact Path:** `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/profiles/satuinbox.yml` (lane: governed)
> **Supporting Context:** `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md`, `Feature List/satuinbox-feature-list.md`, `Memory/global-memory.md`, `summary/2026-11-17-domain-redirect-dev-app-prod-app.md`, `Release notes/`
> **Tanggal Intake:** 2026-11-17
> **Status:** Draft (menunggu alignment PM + Tech Lead — lihat §8)

---

## 0. Ringkasan Update Brief

- Initial version. Scope dikunci dari 6 keputusan PM (§1.1).
- Routing: **ROUTE_NEW_PRD** setelah blocking question OQ-01..OQ-03 terjawab.

---

## 1. Request Snapshot

**Request Summary:** Buat situs dokumentasi/literasi produk SatuInbox (gaya Qiscus Omnichannel Docs), publik, bilingual, terhubung ke app dan landing page, dihosting bersama landing page.

**Business Problem:** Calon pelanggan dan end-user belum punya sumber belajar publik tentang fitur SatuInbox. Pengetahuan tersebar di PRD internal, release note, dan tim support.

**Target User / Role / Stakeholder:** Prospek (via landing), Agent / Supervisor / Admin (end user). Developer (Open API & webhook) di section terpisah. Stakeholder: PM (Dany Christian), Engineering Lead (Naftal Yunior), Marketing/landing owner (belum teridentifikasi).

**Expected Outcome:** Docs publik ID + EN yang akurat terhadap fitur yang sudah live, dengan fitur belum developed ditandai "Soon".

**Urgency / Why Now:** Tidak ada dependensi tanggal. Release note per rilis sudah ada sebagai bahan.

### 1.1 Keputusan PM (2026-11-17) — terkunci

| # | Keputusan |
|---|---|
| 1 | **Linked ke app dan landing page; dihosting bareng landing page.** |
| 2 | **Bahasa: Indonesia + English.** |
| 3 | **Audiens: end user.** Open API & webhook = section terpisah. |
| 4 | **Akses: publik** (tanpa login). |
| 5 | **Fitur undeveloped: tampil dengan flag "Soon".** |
| 6 | **Pricing/biaya: diarahkan ke halaman Subscription**, tidak dijabarkan di docs. |

### Demand screen
Level **belum terbukti** (tidak ada evidence permintaan pelanggan di request). Dicatat sebagai asumsi: PM memutuskan sebagai inisiatif go-to-market/onboarding. Jika ada data (tiket support berulang, funnel drop-off onboarding), lampirkan untuk menaikkan ke L3.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `NEW_CAPABILITY` |
| Primary Domain | Cross-domain (Marketing/Landing + FE + Infra/Ingress) |
| Request Shape | Add |
| Initial Complexity Signal | Medium (konten besar, infra kecil-sedang) |
| Needs Split? | **Yes** — (a) Platform/hosting + routing, (b) Konten ID, (c) Konten EN, (d) Section Developer (Open API/webhook), (e) Link dari in-app ke docs |

### Classification Rationale
- Tidak mengubah behavior produk existing, tetapi menambah surface publik baru yang bersinggungan dengan domain/ingress dan landing page → lane `governed` per profil.
- Output utama = konten + satu surface hosting; tidak ada perubahan entity/RBAC/SLA.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | Tidak ada |
| PRD status | Not found |
| PRD treatment candidate | New PRD |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| Landing page | **Repo/stack belum teridentifikasi** — tidak ada di workspace atau Desktop | Pencarian workspace + `FE satuinbox/` |
| FE app | Monorepo Turborepo: `apps/omnichannel`, `apps/widget`; ada `packages/i18n`, `packages/ui`. **Belum ada app docs/marketing.** | `omnichannel-satuinbox-fe/apps`, `turbo.json` |
| App host | Pindah `v2.satuinbox.com` → `app.satuinbox.com` (prod: `app` masih placeholder; dev: `dev-app` live) | `summary/2026-11-17-domain-redirect-dev-app-prod-app.md`, OP #5502 |
| Widget locale | Sudah memakai prefix locale `/id` (307 → /id) | Summary domain redirect |
| Konten sumber | Release notes v2.7.0–v2.8.3 (bahasa ID, 3 varian: user/tech/gdoc); Feature List 25 domain; PRD V2 | `Release notes/`, `Feature List/` |

### 3.3 Related Sources
- `Memory/global-memory.md` (canonical rules, V2 = source of truth)
- `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md` (daftar ±55 halaman, status ✅/🟡/🔴)
- `Memory/comprehensive-undeveloped-features-analysis.md` (sumber daftar "Soon")
- `PRD/infra/prd-base-url-migration.md`

---

## 4. Scope Boundary

### 4.1 In Scope
- Situs docs publik ID + EN, struktur halaman per grup A–I (kecuali yang di Out of Scope).
- Template halaman baku, glossary, sitemap, search, navigasi per role.
- Flag **"Soon"** untuk fitur belum developed (teaser singkat tanpa komitmen tanggal).
- Section terpisah **Developer** (Open API, webhook).
- Link dua arah: landing → docs, docs → app (CTA login/daftar), app → docs (help link).
- Hosting bersama landing page.
- Halaman biaya/pricing hanya berupa **pointer** ke halaman Subscription.

### 4.2 Out of Scope
- Penjabaran harga, paket, limit biaya per fitur.
- Perilaku Hold/Snooze/SLA dan reopen (open risk — hanya rumus canonical).
- Video tutorial (Fase 6, opsional).
- Docs untuk mobile app (dipisah kecuali diminta).
- Perubahan behavior produk apa pun.

### 4.3 Protected Existing Behavior
- App tetap berjalan di host yang ada; docs **tidak boleh** memengaruhi routing/ingress app, widget, atau API (`v2-api` tetap serve apa adanya — constraint #5502).
- Cookie app host-only tidak boleh terdampak oleh host docs.
- Landing page existing tidak boleh turun performa/SEO akibat penambahan docs.
- Tidak ada PII produksi di screenshot/contoh.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | No | |
| RBAC / visibility / assignment | **Yes** (konten) | Docs publik menjelaskan RBAC & masking — pastikan tidak membuka detail sensitif keamanan |
| API / webhook / socket / queue / cron | **Yes** (konten) | Section Developer publik: konfirmasi endpoint/contoh yang boleh dipublikasikan |
| SLA / reporting / export | No (perilaku) | Hanya konten; pantang menjabarkan area open risk |
| Migration / rollback / feature flag | **Yes** | Host app sedang pindah (#5502) — semua link docs→app harus pakai host `app`, bukan `v2`; link dibuat configurable |
| Existing regression scope | **Yes** | Ingress/domain landing; SEO landing |

### Early Blast-Radius Notes
- **Link ke app**: gunakan satu konstanta/env untuk base URL app agar tidak hardcode `v2`/`dev-v2`.
- **Hosting bareng landing**: bila subpath (`/docs`) → perlu aturan proxy/ingress; bila subdomain (`docs.`) → DNS+TLS baru. Keduanya menyentuh infra bersama landing.
- **i18n ID/EN**: konten ganda = beban sinkronisasi tiap rilis. Perlu aturan "ID source, EN follow" + penanda versi per halaman.
- **Akurasi**: dev-app bisa lebih baru dari repo lokal — verifikasi di runtime sebelum publish.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `SPLIT_REQUEST` → lalu `ROUTE_NEW_PRD` per bagian |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md` |
| Recommended Next Artifact | PRD "Public Docs Site" (platform + IA + i18n + linking); konten diproduksi sebagai artefak terpisah |
| Can Proceed to PRD? | **Belum** — tunggu OQ-01..OQ-03 dan alignment §8 |

### Routing Rationale
Keputusan produk sudah jelas, namun **stack/host landing page tidak diketahui** → keputusan arsitektur hosting tidak bisa dikunci tanpa input pemilik landing.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | **Landing page: stack, repo, dan hosting-nya apa?** (static site, Next.js, WordPress, Webflow, dll) | Menentukan opsi hosting docs (subpath vs subdomain vs app baru) | **Yes** | PM / Marketing |
| OQ-02 | **Pola URL**: `satuinbox.com/docs/{id,en}/...` (subpath) atau `docs.satuinbox.com/{id,en}/...` (subdomain)? | SEO, ingress, cookie scope | **Yes** | PM + Tech Lead |
| OQ-03 | **Halaman Subscription yang dituju untuk pointer pricing** — halaman pricing di landing (publik) atau halaman Subscription di app (butuh login)? | Docs publik; link ke halaman login-gated bisa membingungkan prospek | **Yes** | PM |
| OQ-04 | Siapa **owner konten** & siapa yang menjaga sinkron ID↔EN tiap rilis? | Mencegah docs usang/berbeda antar bahasa | No | PM |
| OQ-05 | Section Developer publik: apakah **seluruh** Open API/webhook boleh publik, atau ada endpoint internal/partner-only? | Keamanan; pengungkapan | No | Tech Lead |
| OQ-06 | Fitur 🟡 (Telegram, TikTok, WA API, payment): tampil biasa, tampil "Beta", atau "Soon"? | Menghindari klaim berlebih | No | PM |
| OQ-07 | Kriteria & wording flag "Soon" (tanpa tanggal?) dan siapa yang boleh mencabutnya? | Konsistensi komunikasi | No | PM |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst | Scope lock (§1.1 sudah diputuskan; OQ-01..03 belum) | Pending | |
| Stakeholder / Marketing (landing owner) | Hosting + URL pattern | Pending | Owner belum teridentifikasi |
| FE / BE / Tech Lead | Arsitektur hosting, ingress, i18n | Pending | Naftal Yunior |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| Plan & sitemap | `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md` | Daftar halaman + keputusan |
| PRD Public Docs Site | `PRD/Platform/` (TBD) | Scope, protected behavior, routing |
| Assessment Report | `Assessments/cross-domain/docs-literacy-site/` | Risk & hosting options |
| QA Pre-Implementation Review | TBD | Link check (docs↔app↔landing), i18n parity, "Soon" flag audit |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-17 | Initial brief — 6 keputusan PM terkunci; OQ-01..07 dibuka | Analyst (Hermes) untuk Dany Christian |
