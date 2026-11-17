# Change Intake Brief: Migrasi Base URL Aplikasi `v2.satuinbox.com` → `app.satuinbox.com`

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** Permintaan user 2026-10-29 — "base url satuinbox sekarang v2.satuinbox.com, kalau mau berubah jadi yg lain gmn? lebih baik menggunakan apa?"
> **Artifact Path:** `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/profiles/satuinbox.yml`
> **Supporting Context:** `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-impact-analysis.md` (code-verified impact analysis)
> **Tanggal Intake:** 2026-10-29
> **Status:** Ready for PRD

---

## 0. Ringkasan Update Brief
- Initial version. Request: ganti base URL aplikasi dari subdomain versioned `v2.satuinbox.com` ke subdomain stabil non-versioned.
- Scope dikunci ke **perpindahan domain aplikasi, API, dan widget** + redirect host lama. Landing `satuinbox.com` di luar scope.
- Routing: `ROUTE_NEW_PRD` — tidak ada PRD existing untuk topik infra/domain.
- **Update v1.1 (2026-11-17):** dev sudah pindah ke `dev-app.satuinbox.com` (verified live). Host lama `dev-v2.*` masih serve paralel (dual-serve, belum redirect). User minta auto-redirect host lama (`dev-v2` → `dev-app`, `v2` → `app`). Verified via curl: `app.satuinbox.com` (prod) masih **placeholder** "Launching to SatuInbox v2…" → redirect prod `v2.*` → `app.*` **boleh baru dipasang saat/after cutover P4**, bukan sekarang. Scope bertambah: host pasangan dev (`dev-v2-api`, `dev-v2-widget`) ikut diperlakukan sama jika ikut rename.
- **Update v1.2 (2026-11-17, constraint dari user):** (a) semua FE path harus bisa diakses via kedua host (lama + baru) — terpenuhi via redirect 301 wildcard path+query utuh; (b) URL yang mengandung `v2` (FE host lama) → redirect ke host baru; (c) **Open API endpoint & API request yang mengandung `v2` (`v2-api.*`) WAJIB tetap dapat diakses apa adanya — serve normal, TANPA redirect, TANPA retire.** Konsekuensi: rename host API menjadi opsional; jika `api.satuinbox.com` dibuat = alias serve tambahan saja, `v2-api` tetap hidup. FE env `NEXT_PUBLIC_BASE_URL`/`NEXT_PUBLIC_SOCKET_URL` tidak berubah.

---

## 1. Request Snapshot

**Request Summary:** Pindahkan base URL aplikasi SatuInbox dari `v2.satuinbox.com` ke domain baru yang lebih baik; landing page tetap `satuinbox.com`.

**Business Problem:** `v2` adalah version number yang bocor ke URL yang dilihat user. Begitu ada V3, subdomain usang tapi bookmark, link email, embed widget, dan integrasi pihak ketiga sudah telanjur memakai `v2` → terjebak mempertahankan `v2` selamanya atau migrasi besar berulang.

**Target User / Role / Stakeholder:** Semua user aplikasi (agent, admin), pelanggan penerima link publik (transcript, widget), tenant integrator Open API, tim Eng/DevOps.

**Expected Outcome:** Aplikasi diakses via domain stabil lintas versi (`app.satuinbox.com`), API via `api.satuinbox.com`, widget via `widget.satuinbox.com`. Host lama `v2.*` redirect permanen tanpa memutus link/integrasi existing.

**Urgency / Why Now:** Belum ada V3 — biaya migrasi paling rendah **sekarang** sebelum lebih banyak link/integrasi mengunci ke `v2`.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `BEHAVIOR_CHANGE` (infra/platform — URL contract berubah) |
| Primary Domain | `Cross-domain` (Auth, Channels, Payment, Widget, DevOps) |
| Request Shape | Change |
| Initial Complexity Signal | High |
| Needs Split? | No (satu objektif, satu owner DevOps/Eng; bug CORS key dicatat sebagai item terpisah tapi dibundel delivery) |

### Classification Rationale
- Bukan fitur baru, bukan removal. Behavior URL/host berubah untuk user dan integrasi eksternal → `BEHAVIOR_CHANGE`.
- Blast radius lintas domain + external dependency (Meta OAuth, WA webhook, payment callback) → lane **governed** (shared + external contract + high-risk). Phase 0 + Gate A non-bypassable.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | Tidak ada PRD untuk base URL / domain / infra |
| PRD status | Not found |
| PRD treatment candidate | New PRD |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Shipped (env-driven) | `FE/.env` `NEXT_PUBLIC_BASE_URL/SOCKET_URL`; hardcode di `devops/k8s/ingress.yaml:45,56`, `packages/constants/src/media.ts:46` |
| BE | Shipped (env-driven) | `BE/.env.example` `APP_URL/FRONTEND_URL/CORS_ORIGINS/redirect URI/webhook`; hardcode `devops/k8s/03.ingress.yaml:46`, `instagram/webhook.controller.ts:227`, `livechat-transcript.constant.ts:6`, `widget/info.constant.ts:11` |
| Runtime / Current Behavior | `v2.satuinbox.com` (app), `v2-api` (API), `v2-widget` (widget) di prod; `dev-v2.*` di dev | ingress + env |

**Temuan penting:** BE sudah hardcode `https://app.satuinbox.com` sebagai fallback `FRONTEND_URL` di `payment-service/subscription.constant.ts:101` dan `livechat-transcript-webhook.service.ts:205` → target `app.` sudah diantisipasi.

### 3.3 Related Sources
- `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-impact-analysis.md` — impact analysis lengkap code-verified
- FE: `FE satuinbox/omnichannel-satuinbox-fe`; BE: `BE satuinbox/omnichannel-satuinbox-be`; Automation: `sixV2Automation`

---

## 4. Scope Boundary

### 4.1 In Scope
- App host `v2.satuinbox.com` → `app.satuinbox.com` (FE browser host)
- **Constraint (v1.2):** Open API / API request yang mengandung `v2` (`v2-api.*`) **tetap dapat diakses** — serve normal, tanpa redirect, tanpa retire
- API host `v2-api.satuinbox.com` → `api.satuinbox.com` **opsional** — jika dibuat, hanya alias serve tambahan (bukan redirect; `v2-api` tetap hidup)
- Widget host `v2-widget.satuinbox.com` → `widget.satuinbox.com`
- Redirect 301 host lama FE → host baru (wildcard, path+query utuh) — FE path harus valid di kedua host
- Repoint external callback (Meta OAuth FB/IG, WA/Messenger webhook, payment gateway)
- Fix bug key `CORS_ORIGIN` → `CORS_ORIGINS` (ditemukan saat analisa)
- Update automation `.env` + storage state

### 4.2 Out of Scope
- Landing `satuinbox.com` / `www` (dikelola di luar 2 repo ini)
- `files.satuinbox.com`, `monitoring.satuinbox.com` (tetap)
- Perubahan versi API path (`/api/v1`) — tetap
- Refactor NextAuth cookie ke cross-subdomain (opsional, dicatat sebagai keputusan terpisah)

### 4.3 Protected Existing Behavior
- **Zero perf impact** pada service existing (hanya config/DNS, tidak sentuh hot path) — zero-tolerance.
- Inbound WhatsApp/Messenger/Instagram tidak boleh putus selama migrasi.
- Public transcript link `/t/{share_token}` yang sudah terkirim ke pelanggan harus tetap valid.
- Widget embed di situs pelanggan tidak boleh rusak.
- Login/session tetap fungsional (walau user perlu login ulang sekali saat cutover).

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | Yes | URL contract dipakai lintas semua domain |
| RBAC / visibility / assignment | No | Tidak ada perubahan permission |
| API / webhook / socket / queue / cron | Yes | Socket URL, webhook path, OAuth redirect, CORS semua terikat host |
| SLA / reporting / export | No | — |
| Migration / rollback / feature flag | Yes | Butuh fase bertahap + 301 + window rollback; host lama hidup paralel |
| Existing regression scope | Yes | Login, channel connect, inbound messaging, payment, widget, transcript |

### Early Blast-Radius Notes
- Titik paling rawan = external dashboard (Meta/payment) yang tidak bisa diubah dari repo. 301 tidak selalu di-follow untuk POST webhook → repoint di sumber.
- Cookie NextAuth host-only → user logout sekali saat pindah host.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_NEW_PRD` |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | PRD baru (`PRD/Infra/`) + QA pre-implementation review |
| Can Proceed to PRD? | Yes |

### Routing Rationale
- Tidak ada PRD existing; topik infra/platform baru. Impact analysis sudah dibuat. Lanjut PRD penuh + Gate A sebelum eksekusi.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | Nama final app: `app.` (rekomendasi) vs `my.`/`inbox.`? | Mengunci seluruh config | Yes | PM / Eng Lead |
| OQ-02 | Cookie NextAuth jadikan cross-subdomain (`.satuinbox.com`)? | Menentukan apakah user logout saat cutover | No | Eng Lead |
| OQ-03 | Nilai env **prod aktual** CORS key singular/plural? | Konfirmasi bug CORS fallback `*` | Yes | DevOps |
| OQ-04 | Inventaris link `v2.*` di materi non-repo (email, QR, doc sales, Open API tenant)? | Cakupan redirect | No | PM / Sales |
| OQ-05 | Landing `satuinbox.com` ada di repo mana (untuk `www`/apex handling)? | Scope redirect apex | No | DevOps |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst (Dany Christian) | Scope lock + nama final | Pending | OQ-01 |
| Eng Lead (Naftal Yunior) | Technical direction + cookie decision | Pending | OQ-02 |
| DevOps | DNS/TLS/ingress + external repoint | Pending | OQ-03, Fase 4 |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD | `PRD/Infra/prd-base-url-migration.md` | source scope, change class, current-state baseline |
| Impact Analysis | `Assessments/infra/base-url-migration-v2-to-app/base-url-migration-impact-analysis.md` | evidence + impact |
| QA Pre-Implementation | TBD | impact flags, protected behavior, regression scope |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-10-29 | Initial brief created | Dany Christian |
| 2026-11-17 | v1.1 — dev sudah migrate ke `dev-app.*` (verified); redirect request untuk `dev-v2`/`v2`; `app.satuinbox.com` masih placeholder → redirect prod wajib tunggu cutover | Dany Christian |
| 2026-11-17 | v1.2 — constraint: Open API/API request `v2-api.*` tetap serve tanpa redirect (backward compat tenant); redirect hanya FE host; rename API host jadi opsional | Dany Christian |
