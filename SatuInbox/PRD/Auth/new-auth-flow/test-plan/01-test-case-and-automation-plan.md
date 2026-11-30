# Plan Test Case & Automation — Auth New-Flow

> **Artifact Type:** Test plan + automation plan (pre-implementation) | **Owner:** Analyst | **PM/QA:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/test-plan/01-test-case-and-automation-plan.md`
> **Version:** `v0.2` | **Previous:** v0.1 (2026-11-19) | **Tanggal:** 2026-11-20 | **Status:** Draft (PRE-FREEZE)
> **Perubahan v0.2:** recheck repo FE/BE 2026-11-20 — branch **`integration/full-test`** menggabungkan semua epic + kerja **PRD-gap** (`prdgap-*`) + v2.8.4. Sebagian besar case "belum ada fix" kini BERKODE. Endpoint QA verification link ADA dengan kontrak nyata. Dev belum ter-deploy.
> **Melengkapi:** `00-test-scenario-plan.md` (coverage map) dan `02-traceability-matrix.md` (137 baris, generated)
> **Spec:** `sixV2Automation/playwright/tests/e2e/auth-new/` (project `chromium-auth`)
> **Aturan:** tidak ada hasil Pass/Fail yang dikarang. Status di dokumen ini = kesiapan uji, bukan hasil run, kecuali §6 (hasil run nyata).

---

## 1. Keputusan kerja (user, 2026-11-19)

| # | Keputusan | Dampak |
|---|---|---|
| K1 | Fix ada di repo → test nyata; belum ada → kerangka `fixme` | Klasifikasi §3 |
| K2 | Semua case bisa di-automate; tidak ada "manual-only" | Yang belum bisa = BLOCKED, bukan manual |
| K3 | Tanpa DB/Redis/RMQ; semua lewat API | Case DB keluar dari E2E; case waktu perlu hook dev (O-1) |
| K4 | Folder `auth-new/`; automation lama tidak disentuh | — |
| K5 | Email dev = sandbox internal; **endpoint get-verification-link disediakan** | ✅ TERJAWAB v0.2 — kontrak di §5 |

## 2. Temuan bukti v0.2 (recheck 2026-11-20)

### 2.1 Repo: `integration/full-test` (BE `648d50e9`, FE `740ca126`)
Branch integrasi menggabungkan semua epic auth/subscription **ditambah** kerja PRD-gap yang sebelumnya tidak ada. Yang BERKODE sekarang (sebelumnya KERANGKA):

| Fase | Bukti commit / file di `integration/full-test` |
|---|---|
| **P2 lengkap** | `registration.controller.ts`: `POST /auth/start-email-registration` (email-only, 202 generik anti-enumeration, timing-parity 300ms), `POST /auth/complete-registration` (token+username+password+companyName+businessCategory[+Other→422]), `GET /auth/validate-registration-token` (read-only, tanpa sesi = P2-N11), `POST /auth/plan-intent/consume` (P4-N7). `account-exists-notice.hbs` (P2-N3), throttle contract doc (P2-N4), `normalize-emails.js` + spec (P2-N5), `@RequireCaptcha` (P2-N10), non-custom `APPROVED` langsung (P2-N9) |
| **P1** | reuse-detection HMAC + grace 30s (N1/N4), expiresAt ms-fix (N3), sessions/terminate/logout-all (N6), idle 30m+absolute 8h (N9), throttle per-IP (N10, flag default off), reason USER_DEACTIVATED (N5), `disconnectSockets` session-invalidation (N11) |
| **P3** | owner-ceiling 403 `OWNER_CEILING_EXCEEDED` + `GET /member/owner-ceiling` (N1-N4), FE ceiling UI + shift required (N5) |
| **P4** | pending-expiry + anti-stacking (N3/N4), Batalkan (N5), F-09 underpaid webhook hold, expiry copy (N8), MUV summary FE (N12), add-on prorata invoice FR-118 ralat (N10), span prepay discount pricing FE (N11, commit `740ca126`) |
| **P5** | REST gate (N1), JWT claim (N2), manual-expire owner (N3), reactivate (N5), never-subscribed flag (N7), ApiKeyGuard subscription check (N8), reason toast (N4) |
| **P6** | FE `custom-mode/` (CustomMode, ContactCsGate, KybForm, DocumentUpload) + `OnboardingRejectedCondition` (N9a/b), BE custom-mode + kyb-resubmit + apikey-flags (N3/N4/N8) |
| **P7** | `confirm-email-change.dto.ts` + constants (N1/N2), reset-revoke (R7) |
| **S1-S6** | MUV counter + arrears (FR-111/112), channel-addon quota, span discount (FR-115 rev), S3 dunning schedule, S5 overquota grace, S6 PPN/voucher/referral-trigger+code/entitlement-wiring |
| **QA endpoint** | `GET /qa/verification-link?email&type` + `X-QA-Key` (timing-safe), capture ke Redis `qa:verif-link:<type>:<email>`, tipe `welcome`/`reset-password`/`member-invite` — commit `f3b14d3b`, fix `648d50e9` |

**Masih TIDAK berkode:** P8 Lincah seluruhnya (0 commit), P5-N6 banner H-10 (tidak ditemukan di FE), P4-N2 inquiry APIBayar (OQ-P4-1 masih vendor — yang ada hanya fallback expiry).

### 2.2 Deploy: dev BELUM ter-deploy (probe 2026-11-20)
`/qa/verification-link`, `/auth/start-email-registration`, `/auth/complete-registration`, `/auth/validate-registration-token`, `/auth/sessions` → semua **404**; register lama masih 5-field. Runbook deploy ada: `docs(release) v2.8.4 full-integration deploy runbook` (BE `aa2c4f33`, FE `1e2f3fd6`). **Semua test fitur baru = siap ditulis, hasil run menunggu deploy.**

### 2.3 Deviasi PRD vs kode (catatan reconcile)
- P1-N4 PRD bilang SHA-256, kode = **HMAC-SHA256**.
- `prdgap-be-p6-kyb-resubmit` masuk, padahal keputusan PM 2026-11-18 (opsi b) menunda ajukan-ulang mandiri → **konfirmasi PM** (O-8): ralat atau perubahan keputusan?
- A-13 (definisi unique visitor) diimplementasi sebagai tafsir-A (`P9-muv-definition-tafsir-a.md`) — pastikan PM menerima sebelum test S1-MUV final (O-9).
- A-14 (upgrade/cancel di tengah komitmen span) masih OPEN — pengaruhi expected result S1-SPAN-1 (O-9).

## 3. Klasifikasi 137 requirement-case (v0.2 — sumbu ganda)

**Sumbu 1 — status kode** (di `integration/full-test`):

| Kelas kode | Jumlah | Arti |
|---|---|---|
| `IMPL-INT` | 111 | Kode ada di integration/full-test; test ditulis dari kontrak kode; skip `BLOCKED-awaiting-deploy` sampai dev ter-deploy |
| `NO-CODE` | 11 | P8 (10) + P5-N6 (1) |
| `BLOCKED-VENDOR` | 1 | P4-N2 (inquiry APIBayar; fallback expiry sudah ada) |
| `BLOCKED-PM` | 1 | P3-N7 (OQ-P3-5 invite sebelum bayar) |
| `OUT-OF-E2E-DB` | 9 | Inspeksi DB (K3) |
| `COVERED-EXISTING` | 4 | R1-2, R2-LEG, R6-3, R8-5 |

**Sumbu 2 — kebutuhan fixture saat run** (menentukan urutan penulisan):

| Fixture | Cakupan | Cara penuhi |
|---|---|---|
| Akun QA sekali-pakai | P1-N1/N3/N6/N7, P3-N1..N4, P5-N3, sebagian R | `createVerifiedUser` via QA endpoint (§5) ✅ jalan setelah deploy |
| Tenant status (expired / never-subscribed / rejected / custom) | P5-N1..N8, P6-N9, R4/R5 money | Register → subscribe → set status via API admin / expiry processor (perlu jalur API; O-5) |
| Kontrol waktu | P1-N9, P2-N7 | O-1 (P5-N6 sekarang NO-CODE) |
| Flag dev on | P1-N10, P2-N10, P5-N7, P3-N6 | O-3 |
| Webhook secret | P4-N1, S4 money | O-6 |

> "Tidak ada fix" ≠ "belum ter-deploy". Test `IMPL-INT` yang ditulis akan **skip bersih** sampai deploy; setelah deploy menjadi PASS/FAIL nyata.

## 4. Pembagian metode (K3 — API/UI only)

| Kelompok | Cara automate | Status v0.2 |
|---|---|---|
| Registrasi baru (P2) | Playwright API: start → QA link → complete → login | Kontrak lengkap; siap ditulis |
| UI (gating, custom mode, sessions, REJECTED) | Playwright `chromium-auth` + data-cy | FE sudah punya screen; perlu inventaris data-cy |
| API request-level | Playwright `request` | Siap |
| Email/invite | QA endpoint tipe `welcome`/`reset-password`/`member-invite` | ✅ menggantikan mail.tm |
| Webhook/money | replay HTTP + cek saldo via API | Butuh secret dev (O-6) |
| Socket | `socket.io-client` + token | Siap (kodenya ada) |
| Waktu | test-clock / TTL pendek | Masih O-1 |
| Inspeksi DB | OUT-OF-E2E (K3) | — |
| Perf P5-N12 | k6 controlled-burst | Setelah deploy |
| Lincah | mock IdP | NO-CODE + OQ-P8-1 |

## 5. Akun uji — kontrak NYATA (v0.2)

Endpoint QA (DEV only), commit `f3b14d3b`:
```
GET /api/qa/verification-link?email=<email>&type=<welcome|reset-password|member-invite>
Header: X-QA-Key: <QA_MAIL_CAPTURE_KEY>
-> 200 { link, sentAt, type } | 401 key salah | 404 belum tertangkap
```
Alur buat akun (diimplementasi di `support/helpers/disposable-user.js`):
1. `POST /auth/start-email-registration {email}` → 202.
2. `GET /qa/verification-link?type=welcome` → ambil `token` dari query param link.
3. `POST /auth/complete-registration {token, username, password, companyName, businessCategory}` → 201 `{userId, companyId, onboardingStatus}`.
4. `POST /auth/login` → token.

Undangan member: `type=member-invite` → token `validate-member`. Reset password: `type=reset-password`.

**Prasyarat:** `QA_MAIL_CAPTURE_KEY` di-set di `.env` automation (O-7: siapa yang distribusikan nilainya).

## 6. Hasil run nyata (2026-11-19, env=dev, build LAMA)

Run penuh `auth-new/`: **4 passed, 141 skipped, 0 failed** (145 test).

| Spec | Hasil | Arti |
|---|---|---|
| `regression-asbuilt.live.spec.js` (4 test) | **4 PASS** | Baseline as-built: password lemah → 400 (x2); akun belum terverifikasi → 401 identik dgn user tak dikenal; `validate-reset-token` invalid → 404 |
| `p1-sessions.live.spec.js` (4 test) | 4 skipped | BLOCKED — `GET /auth/sessions` 404 |
| `p3-owner-ceiling.live.spec.js` (2 test) | 2 skipped | BLOCKED — `GET /member/owner-ceiling` 500 objectId |
| `p7-resend-throttle.live.spec.js` (3 test) | 3 skipped | BLOCKED — request pertama 404 (as-built) |
| 132 stub scaffold | 132 skipped | `test.fixme` |

**Tidak ada FAIL.** 9 test fitur = BLOCKED (belum ter-deploy), bukan lulus. Baseline R1-4 baru `!emailVerified`; `lockUntil`/`!isActive` butuh akun. Baseline R7-1 baru token invalid; alur reset penuh butuh akun. Koreksi kualitas: `not.toBe(429)` sempat lolos palsu pada 404 → tiap test kini punya probe deploy di awal.

> Setelah deploy `integration/full-test`, baseline ini **wajib diulang** — register 5-field (R2-LEG) diganti email-first; validasi 400 pindah ke `complete-registration`.

## 7. Langkah berikutnya (v0.2)

1. **Deploy `integration/full-test` ke dev** — runbook `docs(release) v2.8.4 full-integration deploy runbook` (BE+FE). Ini kunci semua langkah lain.
2. **Set `QA_MAIL_CAPTURE_KEY`** di `.env` automation + pastikan `QA_MAIL_CAPTURE_KEY`/`REDIS_KEY_SERVICE` terkonfigurasi di dev (kontrak `648d50e9`). (O-7)
3. **Tulis test `IMPL-INT` by-phase dari kontrak kode** (urutan: P2 registrasi → P1 session → P3 ceiling → P5 gating → P4/S1 money → P6 custom): tulis sekarang, skip bersih sampai deploy.
4. **Jalankan + lapor** per case: PASS / FAIL / BLOCKED, tanpa hasil dikarang.
5. NO-CODE (P8, P5-N6) tetap kerangka sampai kodenya ada.

## 8. Keputusan terbuka (v0.2)

| ID | Pertanyaan | Pemilik | Status |
|---|---|---|---|
| ~~O-2~~ | Kontrak endpoint get-verification-link | Eng | ✅ RESOLVED — §5 |
| O-1 | Test-clock / TTL pendek di dev untuk case waktu? | Eng | open |
| O-3 | Flag dev (`AUTH_LOGIN_IP_THROTTLE_ENABLED`, `p5-never-subscribed-gate`) dinyalakan saat test? | Eng | open |
| O-4 | Inspeksi DB keluar dari E2E (dijamin unit test BE)? | PM/QA | open |
| O-5 | Jalur API untuk set status tenant (expired/rejected) demi fixture P5/P6 | Eng | baru v0.2 |
| O-6 | Webhook secret dev untuk harness money (P4-N1, S4) | Eng | baru v0.2 |
| O-7 | Distribusi `QA_MAIL_CAPTURE_KEY` ke `.env` automation | Eng | baru v0.2 |
| O-8 | `prdgap-be-p6-kyb-resubmit` masuk padahal PM 2026-11-18 menunda ajukan-ulang — ralat atau perubahan keputusan? | PM | baru v0.2 |
| O-9 | Tafsir-A MUV (A-13) dan A-14 span mid-commitment diterima sebelum test money final? | PM | baru v0.2 |
