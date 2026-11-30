# Code Truth — Subscription Gating & Lifecycle Status (Recalibrasi Suite Playwright)

> Tujuan: memverifikasi **apa yang sebenarnya dilakukan kode** (read-only) untuk subscription gating &
> lifecycle, agar ekspektasi test Playwright subscription-gate tidak salah. Semua klaim di bawah
> diverifikasi ke kode dengan `file:line`. Tidak ada kode/test yang diubah, tidak ada test dijalankan,
> tidak ada DB dimutasi.

## Sumber & versi (penting)

| Repo | Branch | Head commit | Tanggal |
|---|---|---|---|
| BE `omnichannel-satuinbox-be` | **`origin/v2.8.4.0`** | `4ac64e0ffd733f86fbf919ed68b617ca9b31d015` | 2026-11-26 04:21 UTC |
| FE `omnichannel-satuinbox-fe` | **`origin/v2.8.4.0`** | `4559a064da6b056cf24203a3ebbc44c6c5737e77` | 2026-11-26 02:02 UTC |

- `v2.8.4.0` adalah branch **paling baru (hari ini, 2026-11-26)** di kedua repo dan satu-satunya release branch
  yang memuat seluruh kode gating yang disebut di brief (`libs/cache/.../subscription-gate.util.ts`,
  `apps/api-gateway/src/guards/subscription-gate.service.ts`, `apps/auth-service/.../subscription-claim.service.ts`,
  FE `proxy.ts`, `helpers/subscription-claim.ts`, `components/molecules/subscription-onboarding/*`).
- **⚠️ Working tree lokal kedua repo TIDAK di branch ini**: BE & FE masing-masing checkout di `v2.8.4`
  (BE `92ebd515` 2026-11-17, FE `0a6bbd78` 2026-11-16). Di `v2.8.4` file gating **tidak ada sama sekali**
  (`grep evaluateSubscriptionAccess` = 0). Karena itu verifikasi dilakukan terhadap tree `origin/v2.8.4.0`
  via `git show` (read-only, tanpa checkout). Bila test dijalankan terhadap deploy `v2.8.4`, seluruh matriks
  ini **tidak berlaku** — lihat Risiko.
- `epic/subscription-p0-money-safety` (BE/FE, 2026-11-15/16) dan `feat/5094-subscription-gating-foundation`
  adalah pendahulu; sejumlah detail sudah bergeser di `v2.8.4.0` (mis. `...processor.ts` → `...service.ts` +
  cron DB-driven).

---

## Jawaban per pertanyaan (dengan bukti file:line)

### 1. Gate memutuskan dari apa persisnya, per lapis

**Keputusan di semua lapis = STATUS ternormalisasi saja. `endDate` hanya dibaca untuk satu kasus: status `cancelled`.**

- **Pembentuk claim (auth-service)** — `apps/auth-service/src/app/services/subscription-claim.service.ts:60-84`:
  `getClaim(companyId)` → `readSubscriptionSnapshot(...)` → `toSubscriptionClaim(snapshot)`.
  Bila snapshot tidak tersedia → return `null` (claim dihilangkan dari token, tidak pernah jadi "allow").
  Bila status `never_subscribed` **dan flag `p5NeverSubscribedGate` OFF** → return `null` (baris 75-82).
  Claim disuntik ke access token di `apps/auth-service/src/app/services/jwt-token.service.ts:98-106`.
- **Gate BE (api-gateway)** — `apps/api-gateway/src/guards/subscription-gate.service.ts:68-92`:
  `check(companyId)` → `readSubscriptionSnapshot` (Redis `subscription:company:{companyId}`, TTL 60s) →
  `evaluateSubscriptionAccess(snapshot, now, flag)` → allow/deny. **Fail-closed**: cache/source error → deny
  (`cache_unavailable` / `source_unavailable`), `companyId` kosong → `company_unresolved` (baris 69-71, 80-82).
  Dipakai di `JwtAuthGuard.assertSubscriptionAllows` (`apps/api-gateway/src/guards/jwt-auth.guard.ts:119-136`),
  guard API-key (`api-key.guard.ts:126-133`) dan WS (`ws-auth.guard.ts:134-135`).
- **Kebijakan (satu sumber, dipakai semua)** — `libs/cache/src/lib/utils/subscription-gate.util.ts:143-163`
  `evaluateSubscriptionAccess`:
  - `never_subscribed` && `!neverSubscribedGateEnabled` → **allow** (baris 149-151)
  - `ACTIVE` **atau** `PAST_DUE` → **allow** (baris 152-157) — *tanpa* melihat `endDate`
  - `CANCELLED` → allow **hanya bila** `endDate` ter-parse dan `endTime > now` (baris 158-161)
  - sisanya (`inactive`, `never_subscribed` saat gate ON, `suspended`, `expired`, apa pun tak dikenal) → **deny**
- **Gate FE** — `apps/omnichannel/helpers/subscription-claim.ts`:
  `isSubscriptionAccessAllowed` (baris 77-90) dan `getSubscriptionLockReason` (baris 98-112) menerapkan
  kebijakan identik dari `subscriptionStatus` claim (`active`/`past_due` lolos; `cancelled` lolos selama
  `subscriptionEndDate > now`; sisanya ditolak). `decodeSubscriptionClaim` (baris 51-62) hanya membaca
  klaim dari payload access token; claim `null` → FE **tidak** mengunci (gateway tetap menegakkan).
- **Pemetaan snapshot → status** — `subscription-gate.util.ts:97-105` `toSubscriptionClaimStatus`:
  sentinel `'NONE'` → `never_subscribed`; nilai tak dikenal → `inactive` (tidak bisa lolos). Snapshot dibentuk
  oleh `apps/payment-service/src/app/utils/subscription-snapshot.util.ts` (`pickGatingSubscription` baris 50-58:
  prioritas `ACTIVE` > `PAST_DUE` > `CANCELLED` > newest; `buildSubscriptionSnapshotResponse` baris 111-125:
  `found=false` bila tak ada subscription).

### 2. Status enum & siapa yang menulis/berubah status

**Enum DB** — `apps/payment-service/src/app/constants/subscription.constant.ts:14-23`:
`ACTIVE, INACTIVE, CANCELLED, EXPIRED, PENDING, SCHEDULED, PAST_DUE, SUSPENDED`.

**Enum claim** (lowercase) — `subscription-gate.util.ts:14-22`:
`active, cancelled, expired, inactive, never_subscribed, past_due, suspended`.

**Status "live" (memberi akses)** — `subscription.constant.ts:274-277` `LIVE_SUBSCRIPTION_STATUSES = [ACTIVE, PAST_DUE]`.

Penulis status per transisi:

| Status | Ditulis oleh | Pemicu | Bukti |
|---|---|---|---|
| `PENDING` / `ACTIVE` | create subscription | `isPaid ? ACTIVE : PENDING` | `subscription.service.ts:1651`, `:1670-1672` |
| `ACTIVE` | `activateSubscription` (isActive true) + emit `subscription.activated` | pembayaran sukses | `subscription.service.ts:560-563`, `:585-604` |
| `PAST_DUE` (+ `gracePeriodDate`) | `AutoRenewalService.startDunning` | renewal invoice terbit tanpa autoPaid (endDate tercapai, invoice belum dibayar) | `auto-renewal.service.ts:247-256` |
| `ACTIVE` (extend) | `updateAutoPaidSubscription` / `extendSubscriptionPeriod` | autoPaid / renewal dibayar | `auto-renewal.service.ts:258-269`, `subscription.service.ts:617-633` |
| `CANCELLED` | `finalizeCancellation` | `cancelAtPeriodEnd` saat endDate (auto-renewal) | `subscription.service.ts:745-757`, `auto-renewal.service.ts:66-72` |
| `CANCELLED` | `cancelPreviousSubscription` | upgrade (langsung) | `subscription.service.ts:675-679` |
| `CANCELLED` | `downgradeTransition.performTransition` | transisi downgrade legacy | `downgrade-transition.service.ts:90-99` |
| `CANCELLED` | `cancelIfPending` | cancel subscription PENDING | `subscription.repository.ts:412-434` |
| `SUSPENDED` (isActive false) | `claimSuspendIfLive` via `SubscriptionExpiryService` | dunning lewat `suspendAfterDays` **atau** over-quota grace habis | `subscription.repository.ts:533-552`; `subscription-expiry.service.ts:74-97`, `:105-122`, `:138-151` |
| `EXPIRED` (isActive false) + audit | `manualExpireSubscription` (`expireWithAudit`, hanya SUPER_ADMIN) | manual expire setelah `gracePeriodDate` lewat | `subscription.service.ts:773-798`, `:1763-1797`, `assertManualExpireActor:1742-1757` |
| (semua status) | QA override | `PATCH /qa/subscriptions/condition` (X-QA-Key) | `qa-subscription.controller.ts:56-103`; `subscription.service.ts:3427-3452` |

**Apakah ADA cron/sweeper yang menulis EXPIRED/PAST_DUE/SUSPENDED otomatis saat endDate lewat?**
Ada cron harian **`SubscriptionLifecycleCronService`** (`apps/payment-service/src/app/services/subscription-lifecycle-cron.service.ts`),
primary `0 1 * * *` + catch-up `0 2 * * *` WIB (konstanta `subscription-lifecycle-cron.constant.ts:11,23`),
Multi-replica aman (Redis lock) dengan rantai fase (`runAllPhases` baris 241-290):
1. `downgradeTransition` → tulis `CANCELLED`/`ACTIVE` (legacy).
2. `renewal` (`findDueForRenewal`: `status=ACTIVE & isActive & endDate<=now`, repository `:444-458`) →
   `AutoRenewalService.processSubscription` → `PAST_DUE` (startDunning) **atau** `CANCELLED` (finalizeCancellation
   bila `cancelAtPeriodEnd`) **atau** extend (bila autoPaid).
3. `dunningSuspend` (`findDueForDunningSuspend`: `status=PAST_DUE & endDate<=now-suspendAfterDays`, repository `:467-481`)
   → `SUSPENDED`.
4. `overQuotaExpiry` → `SUSPENDED` bila masih over kuota.
5. broadcast quota reset.

**Tidak ada** kode yang menulis `EXPIRED` otomatis. `EXPIRED` hanya dari manual-expire (SUPER_ADMIN) atau QA endpoint.
> Koreksi brief: `apps/payment-service/src/app/processors/{subscription-expiry,auto-renewal,downgrade-transition}.processor.ts`
> **tidak ada** di `v2.8.4.0` — sudah direfaktor menjadi `services/*.service.ts` + cron DB-driven
> (konstanta `subscription-lifecycle-cron.constant.ts:1-4` menyatakan eksplisit "Replaces RabbitMQ x-delayed-message").

### 3. Grace period — apakah ada perlakuannya, `gracePeriodDate` dibaca di mana

- Perhitungan: `calculateGracePeriodDate(endDate, gracePeriodDays) = endDate + gracePeriodDays`
  — `subscription.constant.ts:298-300`.
- Sumber panjang grace: config **`payment.dunning.gracePeriodDays`** via `readDunningConfig`
  — `apps/payment-service/src/app/utils/dunning.util.ts:23-25` (`getOrThrow`, **tanpa default di kode**).
- Ditulis: saat create (`subscription.service.ts:1646`), startDunning (`auto-renewal.service.ts:253`), extend (`:629`).
- Dibaca:
  - Precondition manual-expire: `subscription.service.ts:938` (`if (!subscription.gracePeriodDate || gracePeriodDate > now) → tolak`).
  - Jeda suspend (dunning): `subscription-lifecycle-cron.service.ts:242-243` → `dunningCutoff = now - suspendAfterDays`;
    `calculateSuspendDate` di `dunning.util.ts:33-35`.
  - QA override: `subscription.service.ts:3495-3510`.
  - FE banner grace: `apps/omnichannel/helpers/subscription/expiry-banner.ts:28-36` (`resolveGraceEnd`;
    fallback default **14 hari** bila `gracePeriodDate` absen/≤ endDate).
- **Gate/claim TIDAK membaca `gracePeriodDate`.** Grace hanyalah efek samping dari tetap berstatus `PAST_DUE`
  (yang lolos gate). Tidak ada logika "deny saat grace habis" di gate — lock dihasilkan oleh transisi status
  ke `SUSPENDED`/`EXPIRED`.

### 4. Owner vs member saat locked/expired

- **Login**: pemilik tetap bisa login. Saat suspend/expired, member dideaktivasi **kecuali owner**:
  - auto (suspend): `subscription-expiry.service.ts:168-196` — resolve `Company.owner.userId`; bila tidak
    ketemu, deaktivasi **dilewati** (owner tak pernah terkunci karena bug). Lalu
    `memberService.deactivateOrganizationMembers({ excludeUserIds: [ownerUserId] })`.
  - manual expire: `subscription.service.ts:808-834` (logika sama).
- people-service — `apps/people-service/src/app/services/member.service.ts:1665-1719`
  `deactivateOrganizationMembers`: `bulkDeactivateByIds(..., MemberDeactivationReasonEnum.SUBSCRIPTION_EXPIRED)`
  + emit **`subscription.expired`** per user ke auth-service (record auth dinonaktifkan & sesi dihapus).
- **Reaktivasi ADA**: `reactivateOrganizationMembers` — `member.service.ts:1730-1760` (hanya baris dengan
  `deactivationReason = SUBSCRIPTION_EXPIRED` yang dipulihkan; member yang dinonaktifkan manual tetap nonaktif;
  idempotent) + gRPC `member.controller.ts:323-330` + proto `proto/people.proto:125,577`.
  Dipicu event **`subscription.activated`** — handler `member.controller.ts:339-348`; event diemit
  payment-service `activateSubscription` (`subscription.service.ts:553-604`, `buildSubscriptionActivatedEvent`)
  + emit `subscription.reactivated` per user (`member.service.ts:1746-1754`).
- Kontrak event: `libs/common/src/lib/interfaces/subscription-event.interface.ts` (base + user + activated),
  util dedup `subscription-event.utils.ts:41-66`.
- Catatan: deaktivasi/aktivasi bersifat best-effort (error di-log, tidak melempar); jika owner tak ter-resolve,
  **tidak ada** member yang dideaktivasi.

### 5. Isi claim JWT + TTL + kapan di-refresh

- Field claim: `subscriptionStatus`, `subscriptionEndDate`, `plan` — `subscription-gate.util.ts:33-40`
  (plan ∈ `basic|pro|business|custom`, `toSubscriptionPlanClaim:112-117`). Di basis payload token juga ada
  `companyId, organizationId, email, sessionId, sub, username` + `role` (`jwt-token.service.ts:89-106`).
- TTL:
  - Access token default **`15m`** (`jwt.access.expiresIn`) — `jwt-token.service.ts:50`; refresh default **`7d`** (`:51`).
  - `expiresIn` yang dikembalikan = detik access token (`:115`).
  - Sesi/refresh lifetime **24h** — `app.controller.ts:96-97`.
- Kapan di-refresh: claim hanya berubah saat access token **diterbitkan ulang**; FE memicunya lewat
  `apps/omnichannel/hooks/subscription/use-subscription-claim-refresh.ts` (setelah pembayaran/expiry)
  → `refreshAccessToken`. Redis snapshot TTL **60s** (`subscription-cache.util.ts:86`).
- Claim bersifat **informational untuk FE saja** (X-D2): gateway **tidak pernah** membaca claim, selalu Redis snapshot.

### 6. Route yang diizinkan saat locked

**FE `subscriptionLockAllowedPaths`** — `apps/omnichannel/proxy.ts:426-430`:
```
/subscription                                  (SUBSCRIPTION_ONBOARDING.ROOT_PAGE_KEY)
/settings/subscriptions/billing                (SECTION.BILLING)
/forbidden
```
Logika: `handleSubscriptionRedirect` (`proxy.ts:446-479`) — bila `getSubscriptionLockReason(claim)` truthy dan
path TIDAK `startsWith` salah satu allow-list → redirect ke `/{locale}/subscription`
(`subscriptionLockedLandingPath`). Jadi **hanya `/settings/subscriptions/billing` yang boleh dibuka** di area
subscriptions; `manage-package`, `overview`, `addon`, `cancel`, `renew`, `payment-details` **dialihkan**.
Konstanta kunci: `SUBSCRIPTION_ONBOARDING.ROOT_PAGE_KEY='subscription'`,
`SUBSCRIPTIONS_SETTINGS.ROOT_PAGE_KEY='settings/subscriptions'`, `SECTION.BILLING='billing'`
(`apps/omnichannel/constants/pages.ts:98-110`). Billing page = `ManageBillingPage`
(`.../settings/subscriptions/billing/page.tsx`). Banner kunci muncul di semua `/settings/subscriptions/*`
via `layout.tsx:10-17` (`SubscriptionLockBanner`).

**BE `@AllowSubscriptionLocked()`** — `apps/api-gateway/src/decorators/allow-subscription-locked.decorator.ts`:
- `auth.controller.ts:276` (`GET /auth/me`) dan `:357` (`POST /auth/logout`).
- **`payment.controller.ts:82` di level CONTROLLER** → **seluruh** `/payment/*` boleh saat locked, termasuk
  `POST /payment/subscriptions`, `/subscriptions/renew`, `/subscriptions/cancel`, `/subscriptions/manual-expire`,
  `GET /subscriptions`, `/subscriptions/packages`, `/subscriptions/calculate-proration`, `billing-cycles/*`,
  `vouchers/*`, `credit-notes`, `addons/*` (daftar route `payment.controller.ts:128-1017`).
- `wallet.controller.ts:47` level controller.
- Semua route JWT lain (tanpa decorator, dengan company) → **403 `SUBSCRIPTION_REQUIRED`**
  (`jwt-auth.guard.ts:129-135`). Pengecualian yang tidak digate: principal tanpa company, atau onboarding
  belum `APPROVED` (`gatedCompanyId`, `jwt-auth.guard.ts:32-37`).

> **Asimetri**: BE mengizinkan **seluruh** controller payment; FE hanya mengizinkan `/settings/subscriptions/billing`.

### 7. Apa yang ditampilkan `/subscription` untuk user locked + banner per lock reason

- Halaman: `apps/omnichannel/app/[locale]/(subscription)/subscription/page.tsx` → `OnboardingSubscription`
  (`components/molecules/subscription-onboarding/OnboardingSubscription.tsx:52-62`).
- **Pemilihan konten** (`OnboardingContent`, `OnboardingSubscription.tsx:32-44`):
  1. loading → `Skeleton`;
  2. `isPaid` → **PaymentSuccessCard**;
  3. `pendingInvoice` (invoice PAYABLE) → **PendingPaymentCard** (bukan pilih paket);
  4. selain itu → **wizard pilih paket** (`PlanStep`→`ChannelStep`→`AddonStep`).
  Pointer order pending disimpan di localStorage (`helpers/subscription/onboarding-pending-order.ts`),
  invoice di-re-read dari API (`use-onboarding-payment.ts:189-193`).
- **Banner per lock reason** — `OnboardingSubscriptionHeader.tsx:51-89` (`data-cy="subscription-lock-banner"`)
  memakai `getSubscriptionLockReason` (`helpers/subscription-claim.ts:98-112`):
  - `SUSPENDED` → **`suspended`**
  - `EXPIRED` **atau** `CANCELLED` (endDate lewat) → **`expired`**
  - `INACTIVE` / `NEVER_SUBSCRIBED` → **`neverSubscribed`**
  Copy (i18n `packages/i18n/src/translations/subscription-gate/{en,id}.json`):
  - expired: **"Langganan Anda telah berakhir"** / "Your subscription has expired"
  - neverSubscribed: **"Belum ada paket"** / "No package yet"
  - suspended: **"Akun ditangguhkan: tagihan belum dibayar"** / "Account suspended: unpaid invoice"
  - 403 error copy: `errors.subscriptionRequired` (**"Langganan diperlukan"**)
- `PendingPaymentCard` — `components/molecules/subscription-onboarding/PendingPaymentCard.tsx`
  (`data-cy="subscription-pending-payment"`), aksi: pay / check-status / change-plan.
- Banner kedaluwarsa non-dismissible global (pre-expiry/grace) = `SubscriptionExpiryBanner` +
  `helpers/subscription/expiry-banner.ts` (`PRE_EXPIRY_WINDOW_DAYS=10`, `DEFAULT_GRACE_PERIOD_DAYS=14`,
  terminal `suspended`/`expired` tidak di-banner) — hanya tampil saat **tidak** locked
  (`SubscriptionExpiryBanner.tsx:102-117`), `data-cy=subscription-expiry-banner-{preExpiry|grace}`.
- 403 dari gateway → provider `SubscriptionApiErrorProvider` + `helpers/subscription-error.ts` (`parseSubscriptionApiError`).

### 8. Selisih perilaku kode vs ekspektasi umum "expired → force subs" (daftar gap aktual)

- **G1 — Row `ACTIVE` dengan `endDate` lewat TETAP LOLOS gate.** `evaluateSubscriptionAccess` meng-allow
  `ACTIVE` tanpa cek `endDate` (`subscription-gate.util.ts:152-157`). Cron baru mengubahnya menjadi `PAST_DUE`
  (masih lolos) pada sweep berikutnya. Jadi "lewat endDate" **bukan** pemicu lock.
- **G2 — `never_subscribed` di-ALLOW secara default.** Flag `features.p5NeverSubscribedGate` default **OFF**
  (`feature-flags.config.ts:34`, `subscription-gate.service.ts:87`, `subscription-claim.service.ts:75-79`).
  Company tanpa subscription **tidak** di-gate dan claim-nya dihilangkan (FE tidak mengunci). Ekspektasi
  "belum subscribe → force subs" **salah** kecuali flag dinyalakan.
- **G3 — `PAST_DUE` = di-ALLOW (grace window), berapa pun lamanya.** Tidak ada batas waktu di gate.
- **G4 — Tidak ada auto-`EXPIRED`.** Lock final otomatis adalah **`SUSPENDED`** (dunning/over-quota), bukan EXPIRED.
  `EXPIRED` hanya via manual-expire (SUPER_ADMIN) atau QA endpoint.
- **G5 — `CANCELLED` sebelum endDate lolos; sesudah endDate ditolak** dengan copy `expired`.
- **G6 — `INACTIVE` dipetakan ke copy `neverSubscribed`** (bukan `expired`) — `getSubscriptionLockReason:104-112`.
- **G7 — Fail-closed:** Redis/payment-service error → deny (`cache_unavailable`/`source_unavailable`).
  Test tidak boleh mengasumsikan "allow" saat infra error.
- **G8 — Asimetri allow-list BE vs FE** (lihat §6): BE seluruh `/payment/*`, FE hanya `/settings/subscriptions/billing`.
- **G9 — Lag status:** snapshot Redis TTL 60s; claim dari access token TTL 15m. Setelah perubahan status,
  BE bisa sudah deny sementara FE (claim lama) belum mengunci (≤15m) sampai token di-refresh.
- **G10 — Invalidation cache:** hanya endpoint QA dan mutasi subscription yang memanggil
  `invalidateSnapshotCache` (repository `:45-56`, dll). Perubahan DB langsung (tanpa endpoint) menunggu TTL 60s.
- **G11 — Onboarding belum APPROVED tidak di-gate** di BE dan ditahan di FE onboarding (`jwt-auth.guard.ts:32-37`,
  `proxy.ts:462-463`), bukan dialihkan ke `/subscription`.

---

## Tabel "perilaku kode saat ini"

> Kondisi → Perilaku aktual (kode `v2.8.4.0`) → Implikasi untuk test.

| # | Kondisi | Perilaku aktual | Implikasi untuk test |
|---|---|---|---|
| 1 | Row status `ACTIVE`, `isActive=true`, `endDate` **sudah lewat** | Gate **allow** (ACTIVE di-allow tanpa cek endDate) — `subscription-gate.util.ts:152-157` | Jangan ekspektasi lock hanya karena endDate lewat; butuh transisi status eksplisit |
| 2 | Row `ACTIVE` endDate lewat, cron sudah jalan | Menjadi `PAST_DUE` (+`gracePeriodDate`), gate tetap **allow** — `auto-renewal.service.ts:247-256` | Assert `PAST_DUE` masih bisa pakai app; lock belum terjadi |
| 3 | `PAST_DUE` (+ grace) | Gate **allow** — `subscription-gate.util.ts:152-157` | PAST_DUE = grace window, bukan locked |
| 4 | `PAST_DUE` dan `endDate <= now - suspendAfterDays` | Cron dunning → `SUSPENDED`, `isActive=false` — `subscription-expiry.service.ts:74-97,138-151` | Lock final otomatis = SUSPENDED (bukan EXPIRED) |
| 5 | `SUSPENDED` | Gate **deny**, `reason=suspended`; FE copy `suspended` — `subscription-gate.util.ts:162`, `helpers/subscription-claim.ts:105-106` | Assert 403 `SUBSCRIPTION_REQUIRED` + banner "Akun ditangguhkan…" |
| 6 | `EXPIRED` (manual/QA) | Gate **deny**; FE copy `expired` — `subscription-gate.util.ts:162`, `:107-109` | EXPIRED hanya muncul dari aksi eksplisit |
| 7 | `CANCELLED` dan `endDate > now` | Gate **allow** — `subscription-gate.util.ts:158-161` | Cancel mid-period = masih bisa pakai |
| 8 | `CANCELLED` dan `endDate <= now` | Gate **deny**, FE copy `expired` — `:158-161`, `:107-109` | Cancel pasca-endDate = locked, copy "expired" |
| 9 | `INACTIVE` | Gate **deny**; FE copy **`neverSubscribed`** — `:162`, `:110-111` | Jangan assert copy "expired" untuk INACTIVE |
| 10 | Tidak ada subscription / sentinel `NONE` **dan flag OFF (default)** | Gate **allow** (bypass), claim **dihilangkan** dari token — `subscription-gate.util.ts:149-151`, `subscription-claim.service.ts:77-82` | Default: belum-subscribe TIDAK locked. Uji lock hanya bila flag ON |
| 11 | Tidak ada subscription **dan flag ON** (`FEATURE_P5_NEVER_SUBSCRIBED_GATE`) | Gate **deny**, claim `never_subscribed`, FE copy `neverSubscribed` — `:149-151`, `:98-100` | Lock "no package yet" hanya saat flag ON |
| 12 | Status apa pun tak dikenal di snapshot (mis. `'FOO'`) | Dinormalisasi → `inactive` → **deny** — `:97-105` | Nilai tak dikenal tidak pernah lolos |
| 13 | Redis/payment-service tidak tersedia saat gate | **Deny** (`cache_unavailable`/`source_unavailable`) — `subscription-gate.service.ts:80-82` | Fail-closed: jangan asumsikan allow saat infra error |
| 14 | Principal tanpa `companyId` | **Tidak digate** (lanjut) — `jwt-auth.guard.ts:32-37,126-127` | Route platform-admin/registrasi tidak terpengaruh |
| 15 | Onboarding status ≠ `APPROVED` | BE tidak digate, FE ditahan di `/onboarding` — `jwt-auth.guard.ts:32-37`, `proxy.ts:462-463` | Bukan kasus subscription-lock |
| 16 | Locked (`expired`/`suspended`/flag-ON `never`) membuka path app biasa | FE redirect ke `/{locale}/subscription`; BE 403 `SUBSCRIPTION_REQUIRED` — `proxy.ts:446-479`, `jwt-auth.guard.ts:129-135` | Assert redirect FE **dan** 403 BE |
| 17 | Locked membuka `/settings/subscriptions/billing` | **Diizinkan** FE; BE juga (controller payment) — `proxy.ts:426-430` | Billing reachable saat locked (bayar order pending) |
| 18 | Locked membuka `/settings/subscriptions/manage-package` | FE redirect ke `/subscription` (tidak di allow-list) — `proxy.ts:426-430` | Manage-package TIDAK reachable saat locked |
| 19 | Locked membuka `/subscription` | Reachable; menampilkan **wizard pilih paket** | Jalur utama "pilih paket" saat locked |
| 20 | Locked + ada invoice PENDING (payable) | `/subscription` menampilkan **PendingPaymentCard** (`data-cy=subscription-pending-payment`) — `OnboardingSubscription.tsx:39-43` | Bukan wizard; assert kartu pending |
| 21 | Locked + invoice sudah PAID | `/subscription` menampilkan **PaymentSuccessCard** — `OnboardingSubscription.tsx:41` | Assert success card + refresh claim |
| 22 | Owner saat suspend/expired | **Tidak** dideaktivasi (excludeUserId = `Company.owner.userId`); tetap bisa login — `subscription-expiry.service.ts:174-186` | Owner login OK; sesi owner tidak dihapus |
| 23 | Member saat suspend/expired | Dideaktivasi + `subscription.expired` (sesi dihapus) — `subscription-expiry.service.ts:181-187`, `member.service.ts:1665-1719` | Member force-logout; login member gagal sampai reaktivasi |
| 24 | Owner tak ter-resolve saat deaktivasi | Deaktivasi **dilewati** seluruhnya — `subscription-expiry.service.ts:175-180` | Jangan assert member nonaktif bila owner tak ada |
| 25 | `subscription.activated` (bayar/aktivasi) | Member dipulihkan (hanya reason `SUBSCRIPTION_EXPIRED`) + `subscription.reactivated` — `member.controller.ts:339-348`, `member.service.ts:1730-1760` | Assert reaktivasi member setelah bayar |
| 26 | Member dinonaktifkan manual (alasan ≠ SUBSCRIPTION_EXPIRED) | **Tidak** dipulihkan oleh reaktivasi — `member.service.ts:1723-1737` | Reaktivasi tidak mengembalikan member manual-deactivated |
| 27 | Claim tidak ada / token lama | FE **tidak** mengunci; BE tetap menegakkan — `helpers/subscription-claim.ts:49-54`, komentar `proxy.ts:440-444` | FE-only tidak bisa dijadikan bukti enforcement |
| 28 | Status berubah (mis. QA set SUSPENDED) | BE lock instan (cache invalidated oleh QA endpoint); FE menunggu access token di-refresh (≤15m) — `subscription.service.ts:3495-3531`, `use-subscription-claim-refresh.ts` | Setelah ubah status, refresh token sebelum assert UI locked |
| 29 | Ubah status langsung di DB (tanpa endpoint QA) | Tidak invalidate cache; tunggu TTL 60s — `subscription-cache.util.ts:86` | Hindari flake; pakai endpoint QA atau tunggu |
| 30 | QA `PATCH /qa/subscriptions/condition` (X-QA-Key) | Set status/isActive/grace/overQuotaGrace; default isActive diturunkan; invalidate cache — `qa-subscription.controller.ts:56-103`, `subscription.service.ts:3412-3452` | Leverage utama untuk menyiapkan kondisi; tersedia semua env |
| 31 | Manual-expire saat `gracePeriodDate` belum lewat / status ≠ ACTIVE | Ditolak — `subscription.service.ts:938` | Prasyarat manual-expire: ACTIVE + grace lewat |
| 32 | Manual-expire oleh non-SUPER_ADMIN / user id invalid | Ditolak (`PERMISSION_DENIED`, fail-closed) — `subscription.service.ts:1742-1757` | Guard ganda (gateway + service) |
| 33 | `cancelAtPeriodEnd=true` saat endDate tercapai | `CANCELLED` (`finalizeCancellation`) tanpa renewal — `auto-renewal.service.ts:66-72`, `subscription.service.ts:745-757` | Cancel = berhenti di akhir periode, bukan langsung |
| 34 | Renewal dibayar saat `PAST_DUE` | Kembali `ACTIVE` + endDate diperpanjang — `subscription.service.ts:624-633` | Dunning berakhir saat bayar |
| 35 | Bayar invoice lama saat `SUSPENDED`/`EXPIRED` | Status **tidak** revive (hanya PAST_DUE→ACTIVE) — `subscription.service.ts:606-633` | Reinstate sub berbayar-but-locked perlu jalur create/aktivasi baru |

---

## Open Questions

- Apakah `FEATURE_P5_NEVER_SUBSCRIBED_GATE` (config `features.p5NeverSubscribedGate`) aktif di lingkungan
  target test? Bila ya, kasus "no subscription" berubah dari allow→deny (lihat G2). Nilai env tidak dapat
  diverifikasi read-only dari repo.
- Nilai `payment.dunning.gracePeriodDays` dan `suspendAfterDays` (env per-lingkungan) menentukan kapan
  `PAST_DUE → SUSPENDED`; tidak ada default di kode (`dunning.util.ts:24` `getOrThrow`). Test yang mengandalkan
  durasi grace harus membaca env nyata.
- Branch deploy lingkungan QA/staging: apakah benar-benar `v2.8.4.0`? Working tree lokal masih `v2.8.4`
  (tanpa kode gating).

## Risiko

- **R1 (tinggi)**: Jika test dijalankan terhadap deploy `v2.8.4` alih-alih `v2.8.4.0`, semua perilaku gating di
  dokumen ini tidak ada; suite akan gagal/keliru. Wajib konfirmasi branch/tag deploy lebih dulu.
- **R2**: Ekspektasi "expired → force subs" tidak sesuai kode: endDate lewat tidak mengunci (G1) dan
  `never_subscribed` lolos default (G2). Skenario test perlu ditulis ulang ke pemicu status eksplisit.
- **R3**: Ketergantungan pada levers eksternal (X-QA-Key `QA_MAIL_CAPTURE_KEY`, Redis, gRPC payment-service)
  membuat test sensitif infra; gate fail-closed bisa menggagalkan test saat layanan down.
- **R4**: Lag klaim JWT (≤15m) & snapshot (≤60s) berpotensi flaky bila test mengubah status tanpa
  refresh token / invalidasi cache.

## Rekomendasi / Next Action

1. Kunci branch/data source: jalankan suite hanya terhadap deploy `v2.8.4.0` (atau build dari commit
   `4ac64e0f`/`4559a064`), dan catat flag `FEATURE_P5_NEVER_SUBSCRIBED_GATE` + `payment.dunning.*` lingkungan test.
2. Standarkan penyiapan kondisi via `PATCH /qa/subscriptions/condition` (bukan update DB langsung) agar cache
   ter-invalidasi; setelah itu refresh access token sebelum assert UI.
3. Pisahkan assertion menjadi dua lapis yang independen: **BE 403 `SUBSCRIPTION_REQUIRED`** (otoritatif,
   snapshot) dan **FE redirect/banner** (klaim), karena keduanya bisa divergen.
4. Tulis ulang skenario "expired" memakai status eksplisit (`SUSPENDED` untuk lock final otomatis,
   `EXPIRED` untuk manual/QA), bukan "endDate lewat".
