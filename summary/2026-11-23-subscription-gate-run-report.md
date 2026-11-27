# Laporan Run Subscription-Gate Automation — Perbandingan Run 2 vs Run 3

> **Tanggal:** 2026-11-23 | **Target:** FE `dev-app.satuinbox.com` + API `dev-v2-api.satuinbox.com`
> **Suite:** `sixV2Automation/playwright/tests/e2e/auth-new/` — `login-subscription-gate.spec.js`, `feature-gate-active-tenant.spec.js`, `subscription-lock-bypass.spec.js` (31 test, project `chromium-auth`, `--workers=1 --retries=0`)
> **Plan:** `PRDanalisis/PRD/Auth/new-auth-flow/test-plan/04-subscription-gate-login-and-feature-validation.md`

---

## 1. Ringkasan

| Metrik | Run 2 | Run 3 | Δ |
|---|---|---|---|
| PASS | 18 | 17* | −1 (lihat §3, bug test — sudah diperbaiki & diverifikasi) |
| EXPECTED-FAIL (gap A3, terdokumentasi) | 6 | 6 | 0 |
| FAIL | 1 | 2* | +1 (sama, efek §3) |
| SKIP jujur | 6 | 6 | 0 |
| **Status berubah vs run sebelumnya** | — | **1 dari 31** | suite stabil/deterministik |

\* Setelah perbaikan logika ekspektasi dinamis (§3) dan rerun verifikasi, B3 kembali **PASS** — run efektif: **18 PASS / 6 EXPECTED-FAIL / 1 FAIL / 6 SKIP**, identik dengan run 2.

## 2. Hasil per grup (kedua run konsisten)

| Grup | Validasi | Hasil run 2 | Hasil run 3 |
|---|---|---|---|
| A1 | B2C/B2B subs aktif → dashboard conversation | ✅ 5/5 (CS Admin, Testerdummy01, Oasis, Chicken KFC, maman2) | ✅ sama |
| A2 | B2C/B2B non-aktif → forced /subscription | ✅ 2/2 (Satuinbox Lincah, seperti2) | ✅ sama |
| A3 | endDate lewat → seharusnya forced | ⚠️ 6/6 EXPECTED-FAIL (gap gate: claim `active` tanpa cek tanggal) | ⚠️ sama |
| B | false lock (aktif kena forced) + multi-row + cancelled masa sisa | ✅ tidak ada false lock | ✅ sama |
| C | aktif kena error subscription di account channel / channel / member | ✅ 0× error (4 tenant UI + API); negatif kontrol locked 403 `SUBSCRIPTION_REQUIRED` | ✅ sama |
| E | never-subscribed / member locked / bypass / billing / banner / logout | ✅ E2, E3, E5, E6 PASS | ✅ sama |
| E4 | **billing tetap bisa diakses saat locked** | ❌ FAIL | ❌ FAIL (reproduksi ke-2) |
| SKIP | F1 (creds 401), E1 (register baru belum ter-deploy), E8 (BLOCKED-PM), E9–E11 (fixture/vendor/SUPER_ADMIN) | 6 | 6 |

## 3. Satu-satunya perubahan status: [LSG-B3] PT13 Testaka (PASS → FAIL → PASS)

**Bukan regresi produk — fixture drift + bug logika test, sudah diperbaiki.**

- Run 2: fixture `testakajr13` = sub `Basic CANCELLED`, claim `cancelled` end 2026-11-23 → dynamic expectation = forced → PASS (landing `/subscription`).
- Run 3: tenant menerima **sub baru** (claim berubah `active`, end 2026-12-24) — data test berubah di antara run. Produk **benar** mengizinkan akses (sub aktif → dashboard), tapi cabang `expect === 'dynamic'` pada test hanya menangani claim `cancelled` → salah mengharapkan forced → FAIL palsu.
- **Perbaikan (2026-11-23):** logika dynamic expectation disamakan dengan policy D1 — `active`/`past_due` dengan endDate belum lewat → inbox; `cancelled` masa sisa → inbox; selain itu → forced. Rerun verifikasi `[LSG-B3]` = **PASS (28.5s)**.
- Efek samping positif: PT13 Testaka sekarang punya sub aktif baru → fixture bergeser dari grup "cancelled masa sisa" ke "aktif". Fixture `F17` di helper tetap `expect: 'dynamic'` sehingga tahan terhadap perubahan state apa pun.

## 4. Temuan yang berdiri (untuk Eng)

1. **[LSG-A3] — GAP, reproduksi 6/6 di semua run.** Tenant dengan endDate lewat (Bandung Football, genz, subscriptiontestdua, STechx, dummy number, asdaasdadadada) tetap mendarat di inbox karena JWT claim `subscriptionStatus=active` tidak mengevaluasi tanggal (`pickGatingSubscription` memilih row per field status; `evaluateSubscriptionAccess`/FE meloloskan `active` tanpa cek endDate). Test berstatus EXPECTED-FAIL (`test.fail()`) — otomatis berubah "passed unexpectedly" saat fix masuk.
2. **[LSG-E4] — FAIL, reproduksi 2/2 run.** `/id/settings/subscriptions/billing` saat tenant locked dibounce ke `/id/subscription`, padahal `proxy.ts subscriptionLockAllowedPaths` (checkout lokal FE) mengizinkan billing reachable (order belum terbayar harus tetap bisa dibayar). Perlu perbandingan build FE ter-deploy di dev-app vs checkout lokal.

## 5. Daftar EXPECTED-FAIL / FAIL / SKIP (alasan per test)

**EXPECTED-FAIL (6)** — [LSG-A3], gap gate Eng (claim `active` tanpa cek endDate → landing inbox, seharusnya forced):
| Test | Company | endDate lewat |
|---|---|---|
| [LSG-A3] | Bandung Football (`rmrproject`) | 2026-06-03 |
| [LSG-A3] | genz (`***REDACTED***`) | 2026-06-12 |
| [LSG-A3] | subscriptiontestdua (`subscriptiontest2`) | 2026-07-31 |
| [LSG-A3] | STechx (`haltev12`) | 2026-07-28 |
| [LSG-A3] | dummy number (`dummynumber01`) | 2026-09-05 |
| [LSG-A3] | asdaasdadadada (`automation01`) | 2026-05-26 |

**FAIL (1):** [LSG-E4] billing saat locked dibounce ke `/id/subscription` (seharusnya reachable per `subscriptionLockAllowedPaths`) — reproduksi 2/2 run; bandingkan build FE dev-app vs checkout lokal.

**SKIP (6):** [LSG-A1] salfokdev `BLOCKED-CREDS` (password tidak ada di .env, 401 saat probe) · [LSG-E1] `BLOCKED-DEPLOY` (`start-email-registration` belum ter-deploy di dev) · [LSG-E8] `BLOCKED-PM` (aturan grace belum dikunci) · [LSG-E9] `BLOCKED-FIXTURE` (tidak ada tenant past_due read-only) · [LSG-E10] `BLOCKED-VENDOR` (butuh transaksi APIBayar) · [LSG-E11] `BLOCKED-SUPER_ADMIN` (butuh `manual-expire`).

## 6. Kesimpulan

- Suite **deterministik**: 30/31 test identik antar run; satu perubahan berasal dari drift data fixture + kekurangan logika test (bukan produk) dan sudah diperbaiki.
- Validasi inti flow baru **konsisten lulus**: aktif → dashboard; non-aktif → forced; tidak ada false lock; tidak ada error subscription keliru di account channel/channel/member; bypass diblock; banner/logout benar.
- Dua item menunggu tindakan Eng: **gap endDate (A3)** dan **billing terkunci (E4)**.

## 7. Lampiran

- Hasil mentah: `sixV2Automation/playwright/reports/results.json` (+ `playwright/reports/html`), snapshot run 2 di `~/.hermes/cache/scratch/lsg-run2-results.json`
- Bukti gagal (screenshot/video): `sixV2Automation/playwright/test-results/`
- Suite summary sebelumnya: `PRDanalisis/summary/2026-11-23-login-subscription-gate-automation.md`
- List fixture: `PRDanalisis/PRD/Auth/new-auth-flow/subscribtion-new/list-owner-subs-b2b-b2c-v2.xlsx`
