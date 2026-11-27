# 2026-11-20 — Fill & verify auth-new P1/P4/P5 Playwright specs (LOCAL BE)

## Ringkasan
Mengisi 3 scaffold spec `sixV2Automation/playwright/tests/e2e/auth-new/` (p1-session-lifecycle,
p4-subscribe-payment, p5-subscription-gating) dari `test.fixme` menjadi test nyata terhadap LOCAL
BE (`http://localhost:3000`, AUTH_NEW_API_BASE di sixV2Automation/.env) + skip eksplisit yang jujur.
Run final (3 file sekaligus, --workers=2): **60 test = 14 passed + 46 skipped + 0 failed (4.3m)**.

## Hasil per file
- p1: 7 passed (P1-N2, P1-N5, P1-N7, R1-1, R1-3, R1-4, R1-5) / 10 skipped / 0 failed
- p4: 5 passed (P4-N5, P4-N9, P4-N12, R4-1, R4-2) / 20 skipped / 0 failed
- p5: 2 passed (P5-N2, R5-3) / 16 skipped / 0 failed

## Temuan as-built penting (probe lokal 2026-11-20)
1. **Snapshot sesi saat login**: `tenant.companyId` dibaca dari user snapshot Redis yang ditulis saat
   login. Binding user->company mendarat async (0-6 dtk setelah complete-registration) — login
   terlalu awal = sesi rusak permanen "Company context with id missing". Fixture `makeUser` login
   ulang sampai /auth/me membawa company.
2. **Subscription gate (JwtAuthGuard)**: route `/auth/sessions`, `/auth/deactivate` di-gate — tenant
   never-subscribed dpt 403 SUBSCRIPTION_REQUIRED kecuali sesi login pertama (snapshot
   onboardingStatus 'onboarding'). Payment routes TIDAK di-gate. Solusi deterministik fixture
   `makeUserGated` (P1): subscription aktif isPaid:true lalu tunggu snapshot cache gate (TTL 60s)
   kedaluwarsa (~60-65 dtk) -> gate terbuka.
3. **One-time reason**: force-logout/deactivate menyertakan `details.reason=USER_DEACTIVATED`
   hanya pada read PERTAMA token yang dicabut; read ke-2 polos.
4. **Lockout**: 5x gagal -> login benar ditolak (as-built 500 "Auth Locked Exception");
   forgot-password tetap jalan saat terkunci. Backoff/CAPTCHA (FLAG O-3) belum ada.
5. **Sesi stateful**: terminate sesi -> JWT valid kriptografis tapi 401 "Invalid or expired session".
6. **Refresh reuse TIDAK ada**: refresh token lama masih diterima 201 (reuse-detection belum ada).
7. **Payment**: POST /payment/subscriptions {isPaid:false} -> invoice 'pending'; payment-bills/cancel
   -> billingCycleCancelled:true + invoice ditutup ('failed'), idempotent. Proration UPGRADE:
   credit = price×remaining/total; invoice upgrade = netAmount quote. Packages: Basic 199k / Pro 699k
   / Business 1.499k, MUV 300/500/1000, overage Rp300. 6_MONTH=6x base, 12_MONTH=12x base (BELUM
   5x/10x S1-SPAN). Add-on prices BELUM S1 (agent 350k, channel 100-200k).
8. **JWT claim subscription** di-embed (plan, subscriptionEndDate, subscriptionStatus; enum 7 nilai
   SubscriptionClaimStatusEnum) — berubah never_subscribed -> active setelah snapshot cache 60s.
9. **Webhook payment**: shared-secret header `x-callback-token` (env APIBAYAR_WEBHOOK_SECRET /
   APIBAYAR_WEBHOOK_HEADER), BUKAN HMAC; AUTH_NEW_WEBHOOK_SECRET tidak ada di sixV2Automation/.env
   -> P4-N1 skip (guard 401 tetap diverifikasi).

## Keamanan
Tidak ada panggilan vendor pembayaran eksternal (APIBayar) dan tidak ada charge uang sungguhan;
requestPaymentBill (yang memanggil vendor) tidak pernah disentuh; webhook hanya diuji guard 401.

## Run
`npx playwright test playwright/tests/e2e/auth-new/{p1-session-lifecycle,p4-subscribe-payment,p5-subscription-gating}.spec.js --project=chromium-auth --workers=2`
