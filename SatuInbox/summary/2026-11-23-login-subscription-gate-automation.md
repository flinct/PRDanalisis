# 2026-11-23 — Automation Login Subscription Gate (force to subs page)

## Objective
Validasi flow baru login owner per state subscription: sukses login; ACTIVE → dashboard (conversation page); EXPIRED & PENDING → forced ke subscription page.

## Artefak
- Spec: `sixV2Automation/playwright/tests/e2e/auth-new/login-subscription-gate.spec.js` (project `chromium-auth`, grep `[LSG-`)
- List akun owner per state: `PRD/Auth/new-auth-flow/subscribtion-new/list-owner-subs-b2b-b2c.xlsx`

## Akun uji (owner, paket B2C era lama; kredensial dari `sixV2Automation/.env`, tidak di-hardcode)
| State | Akun | Tenant | Subs terakhir |
|---|---|---|---|
| ACTIVE | testerdummy01 | Testerdummy01 | B2C Suite s/d 2027-08-04 |
| EXPIRED | ***REDACTED*** | genz | B2C Basic berakhir 2026-06-12 |
| PENDING | satuinboxlincah | Satuinbox Lincah | B2C Basic PENDING isActive=false |

## Hasil run (dev-app.satuinbox.com, 2026-11-23)
- [LSG-1] login sukses — **PASS**
- [LSG-2] ACTIVE → /id/conversation/your-inbox + sidebar, tanpa lock banner — **PASS**
- [LSG-3] EXPIRED → forced /id/subscription — **FAIL (gap)**: login sukses tapi mendarat di inbox
- [LSG-4] PENDING → forced /id/subscription + banner `subscription-lock-banner` + direct access dibounce — **PASS**

## Finding (gap flow baru)
Tenant dengan subscription berakhir (endDate lewat, grace lewat) TIDAK di-force ke subs page:
- JWT claim `subscriptionStatus=active` meski `subscriptionEndDate=2026-06-12` (DB row sub masih `status=ACTIVE` — tidak ada transisi status→EXPIRED).
- FE `helpers/subscription-claim.ts isSubscriptionAccessAllowed` meloloskan `active` tanpa cek endDate (endDate hanya untuk `cancelled`).
- Mekanisme force-to-subs sendiri BEKERJA (dibuktikan LSG-4, claim `inactive` → lock).
- Arah fix: BE claim builder harus hasilkan `expired` saat endDate lewat (atau job transisi status), ATAU FE policy: active + endDate lewat = locked. Keputusan PM/Eng.

## Run command
```bash
cd Desktop/sixV2Automation
node node_modules/@playwright/test/cli.js test playwright/tests/e2e/auth-new/login-subscription-gate.spec.js --project=chromium-auth --workers=1 --retries=0 --reporter=list
```
Base URL UI default `https://dev-app.satuinbox.com` (override: `SUB_GATE_BASE_URL` / `DEV_BASE_URL`).

## Update 2026-11-23 (list v2 — klasifikasi berdasarkan row GATING)
Excel `list-owner-subs-b2b-b2c.xlsx` di-rebuild dengan logika `pickGatingSubscription` (prioritas ACTIVE>PAST_DUE>CANCELLED>terbaru), bukan row terbaru per created. 7 company berubah klasifikasi (mis. Oasis & Chicken KFC: PENDING → ternyata masih ada row ACTIVE = akses sah). Verdict non-QA: 53 SESUAI, 6 **GAP** (EXPIRED-by-date tapi claim masih active → masuk dashboard): Bandung Football, genz, dummy number, STechx, asdaasdadadada, subscriptiontestdua. Sheet: List-Owner (baris GAP di-highlight), B2B-B2C (12 baris gating), Validasi-Naming, Statistik-Paket.

## Update 2026-11-23 (implementasi automation subscription-gate, run pertama)
3 spec baru di `sixV2Automation/playwright/tests/e2e/auth-new/` + shared helper `support/helpers/subscription-gate.js` (fixtures F1–F17, claim probe dgn retry BLOCKED-INFRA, uiLogin, watcher 403). Hasil run (31 test, dev-app): **18 PASS, 6 EXPECTED-FAIL (gap A3 — semua company endDate-lewat masih masuk inbox), 1 FAIL, 5 SKIP jujur** (F1 creds 401, E1 start-email-registration belum ter-deploy di dev, E8–E11 BLOCKED-PM/VENDOR/SUPER_ADMIN).
- Grup C BERSIH: 4 tenant aktif (termasuk legacy plan=null) 0× error subscription di account channel/channel/member; API probe: tenant aktif lolos, tenant locked kena 403 SUBSCRIPTION_REQUIRED (negatif kontrol OK).
- **Temuan baru [LSG-E4] FAIL:** `/id/settings/subscriptions/billing` saat locked ikut dibounce ke `/id/subscription` — padahal `proxy.ts subscriptionLockAllowedPaths` (checkout lokal) mengizinkan billing reachable (order belum terbayar harus bisa dibayar). Cek build FE ter-deploy di dev-app vs checkout lokal.
- Multi-row pending upgrade (maman2, Oasis) tidak mengunci ✓; member non-owner tenant locked ikut forced ✓; direct-URL bypass 7 route dibounce ✓; banner copy ✓; logout dari halaman forced ✓; cancelled masa sisa sesuai policy ✓.
- Catatan infra: gateway dev flapping (502 Cloudflare / DNS ENOTFOUND) selama run → helper retry 3× lalu `BLOCKED-INFRA` (bukan FAIL palsu); background terminal Hermes butuh `pty: true` dan TANPA redirect output untuk Playwright.
