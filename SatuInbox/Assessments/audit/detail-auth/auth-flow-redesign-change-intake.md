# Assessment Report: Redesign Flow Auth / Register / Onboarding / Subscription (Change Intake)

> **Assessment Type:** Phase 0 Change Intake & Classification + Gap/Delta analysis (target flow vs as-built code-verified)
> **Owner:** Analyst (PM: Dany Christian) — Engineering Lead: Naftal Yunior
> **Source Input:** User request (chat, 2026-10-02): redesign 6 skenario flow (new user register, login tanpa subscription, subscribe, subscription akan habis, subscription habis, enterprise KYB)
> **Assessment Artifact Path:** `Assessments/audit/detail-auth/auth-flow-redesign-change-intake.md`
> **Version:** `v1.1` | **Previous Version:** `v1.0 (inline — no separate file yet)`
> **Depends on:** `detail-auth/auth-register-onboard-subscription-audit.md` (as-built audit, register Track K `AUTH-01..12`, FE+BE code-verified)
> **Rules Applied:** `Rules/core/task-router.md`, `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Evidence base:** FE `omnichannel-satuinbox-fe` (branch `data-cy`), BE `omnichannel-satuinbox-be` (branch `v2.7.0`, commit `3e2d9bc1`) — keduanya code-verified
> **Tanggal:** 2026-10-02 | **Status:** Draft — butuh Reviewer Gate A (requirement intake) sebelum PRD v0

---

## 0. Ringkasan Perubahan Analisa

Request mengubah **behavior inti** 4 domain shadow (auth/register/onboarding/subscription) yang baru di-audit. Per `change-management.md`, ini **Phase 0 Change Intake** wajib sebelum draft PRD. Dokumen ini: klasifikasi perubahan, delta target-vs-as-built (code-verified), blast radius, risk, dan diagram flow target. **Bukan** PRD final, bukan patch kode.

**Perubahan paling fundamental:** flow target **membelah onboarding/approval jadi 2 jalur** — non-custom **self-serve** (bayar → fitur kebuka, TANPA approval manual) vs custom **KYB + approval + aktivasi fitur via superadmin**. Ini **membalik kondisi as-built** di mana *semua* user kena manual approval gate (temuan `AUTH-07`). Juga menambah **subscription-gating** yang saat ini **tidak ada sama sekali** di routing FE.

> **Istilah (2026-10-28):** semua sebutan "Enterprise" (mode/paket/KYB) **diganti "Custom"** — karena salah satu opsi naming paket memakai nama tier "Enterprise" (hindari tabrakan). Kemunculan "Enterprise" yang tersisa di dokumen ini HANYA di kolom "Lama/superseded" (record delta), bukan istilah aktif.

> **v1.1 — tambahan scope (existing-user session lifecycle):** dokumen v1.0 hanya mencakup flow yang berkaitan dengan subscription. Ditambahkan **§9 flow terpisah existing-user session lifecycle** (login, invalidate/force-logout, refresh token, inactive-user-tanpa-logout). **Temuan code-verified: lifecycle ini SUDAH ADA dan matang di BE** — jadi deltanya adalah **dokumentasi + wiring/gap**, bukan bangun dari nol (koreksi anggapan "yang ada hanya subscription").

---

## 1. Change Classification (Phase 0)

| Aspek | Nilai |
|---|---|
| Change type | **Modify behavior** (register, gating) + **Add behavior** (subscription gate, expiring banner, custom KYB branch, superadmin feature activation) + **Remove behavior** (approval gate untuk non-custom) |
| Domain tersentuh | Auth, Register, Onboarding, Subscription, **+ Routing/Middleware (`proxy.ts`)**, **+ Superadmin/system** |
| Shared behavior? | **YA** — `proxy.ts` `firstRedirect[]` chain dipakai SEMUA route; JWT/session shape dipakai semua auth |
| Blast radius | **Besar** — middleware gating + token shape + register BE DTO + onboarding schema + billing state machine FE |
| Removal / revive? | **Removal:** approval gate untuk self-serve. **Revive:** mendekati usulan dual-registration 2026-06 (`auth/dual-registration-flow`) tapi sumbu beda (custom-vs-self-serve, bukan personal-vs-org) |
| Decision class (sementara) | `CONDITIONAL_GO` — perlu lock kebijakan produk + Reviewer Gate A |

---

## 2. Flow Target (ringkas, per skenario user)

1. **New user register:** email-only → verif email → isi `username, password, nama usaha, jenis usaha` → submit → **halaman subscription**.
2. **Login tanpa subscription aktif:** semua halaman lain diblok → force ke halaman subscription.
3. **Subscribe:** pilih paket → pilih payment method → bayar → tunggu response gateway → notif success/failed → fitur kebuka sesuai paket.
4. **Login dgn subscription akan habis (≤10 hari):** masuk ke halaman utama (conversation) + **banner/popup** paket akan habis; semua fitur tetap kebuka.
5. **Login dgn subscription habis:** force ke halaman subscription + notice; **semua fitur locked** sampai bayar paket sama / ganti paket lalu bayar.
6. **Custom mode (upgrade dari dalam):** user yang **sudah subscribe paket B2C** pilih "Custom mode" di halaman subscription → **diarahkan ke Contact CS dulu** → setelah komunikasi, CS buka **halaman KYB** → isi field legal → submit → **tunggu approval** → **custom package spesifik** muncul untuk user tsb, fitur diaktifkan **via superAdmin**. (Flow kanonik di **§12**; menggantikan flow "pilih enterprise langsung".)

---

## 3. Delta: Target vs As-Built (code-verified)

| # | Area | As-built (verified) | Target | Delta | Effort |
|---|---|---|---|---|---|
| D1 | **Register step** | **1 step**, `RegisterDto` minta `fullName, email, username, phone, password` sekaligus (`api-gateway/.../auth/dtos/register.dto.ts:23-56`) | **2 step**: email-only → verif → `username, password, nama usaha, jenis usaha` | Split DTO + flow; email-first account creation; `fullName`/`phone` saat ini wajib → perlu keputusan (drop/pindah) | M |
| D2 | **Email verification** | Sudah ENFORCED di BE login (`local.strategy.ts:231` reject `!emailVerified`) + token verif ada | Verif email **sebagai gate antar-step register** (bukan cuma gate login) | Reposisi: verif harus selesai sebelum step-2 form muncul. Mekanisme BE sudah ada, tinggal wiring FE | S |
| D3 | **"Jenis usaha" field** | **TIDAK ADA**. `RegisterCompanyDto` cuma `name` (wajib) + NIB/NPWP/NIK (optional) (`company-service/.../register-company.dto.ts`) | Field baru `jenis usaha` (kategori bisnis) wajib di step-2 | Tambah field BE schema + DTO + FE `onboardingSchema.ts`. Perlu daftar enum kategori | S |
| D4 | **Subscription gate (routing)** | **NOL**. `proxy.ts` `firstRedirect[]` (11 handler) gating **onboarding-only** (`handleOnboardingRedirect:394-416`). Token **tak bawa** subscription/package/expiry (`authOption.ts` session fields: onboardingStatus, company, role, organization — no subscription) | Gate: no-active-subscription → force `/subscription`; expired → lock all + force `/subscription` | **Baru total**: (a) subscription state masuk JWT, (b) handler `handleSubscriptionRedirect` di chain, (c) definisi "active" | **L** |
| D5 | **Subscription state → FE** | BE **punya** `SubscriptionStatusEnum` (ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING) + `isActive` + grace 10d + expiry processor set EXPIRED (`subscription.constant.ts:14-19`, `subscription-expiry.processor.ts:107,137`). Tapi **tak terhubung ke token/routing FE** | FE tahu status + endDate real-time untuk gating + banner | Wiring: endpoint "my subscription" → inject ke JWT callback / fetch di middleware. Hati-hati: JWT basi (lihat Risk R3) | M |
| D6 | **Expiring banner (≤10 hari)** | **TIDAK ADA**. Grace 10d yang ada = **setelah** endDate (`SUBSCRIPTION_GRACE_PERIOD_DAYS=10`), beda semantik | Banner saat `now ≥ endDate - 10d` (SEBELUM habis), fitur tetap buka | Hitung `daysUntilExpiry` di FE dari `endDate`; jangan samakan dgn grace. Komponen banner baru | S |
| D7 | **Expired → lock all** | Expiry processor set status EXPIRED tapi **tak ada enforcement FE** (tak ada lock) | Semua fitur locked, hanya `/subscription` + logout yang boleh | Gate D4 + definisi "locked" (route-level block vs feature-level). Grace 10d: apakah grace = masih buka atau sudah lock? **Perlu lock kebijakan** | M |
| D8 | **Custom package** | `custom`/`enterprise` = **0 hit** di payment+company service. Paket = package/addon generic, `PackagePricing.isCustom` flag ada | Custom mode → cabang ke KYB + approval + superadmin activation | **Baru**: tandai package sbg custom (`isCustom`); cabang flow by package type | M |
| D9 | **Approval gate scope** | **SEMUA** user lewat onboarding→waiting_approval→approved/rejected (`OnboardingStatusEnum`, 4-state). Manual admin approval (`AUTH-07`) | Approval **hanya custom (KYB)**. Non-custom **self-serve** (bayar → langsung buka) | **Membalik AUTH-07.** Non-custom: lewati waiting_approval. Custom: pertahankan. Perlu rework state machine onboarding | **L** |
| D10 | **Superadmin feature activation** | `superadmin` ada di konteks lain; **tak ada** per-feature activation untuk custom | Superadmin aktifkan fitur custom per permintaan | **Baru**: model feature-flag per-company + UI superadmin + enforcement | **L** |
| D11 | **Payment flow** | Sudah ada: package/payment-method/gateway (APIBayar)/webhook. **Tapi** topup webhook double-credit (`AUTH-12` P0) | "tunggu response gateway → notif success/failed → fitur kebuka" | Flow sudah ada; **fix `AUTH-12` dulu** (money path) + wiring "fitur kebuka" ke D4 gate | S (+AUTH-12) |

Effort: S=kecil, M=sedang, L=besar.

---

## 4. Diagram Flow Target

### 4.1 Lifecycle new user → active (non-custom self-serve)

```mermaid
flowchart TD
    A[Landing] --> B["Register: email only"]
    B --> C["Verif email (BE token, sudah ada)"]
    C --> D["Step 2: username, password, nama usaha, jenis usaha"]
    D --> E[Submit - create account + company]
    E --> F["Halaman Subscription (forced)"]
    F --> G["Pilih paket B2C (self-serve, no custom di sini)"]
    G --> H[Pilih payment method]
    H --> I[Bayar - APIBayar gateway]
    I --> J{Response gateway}
    J -->|Success| K["Fitur kebuka sesuai paket (self-serve, NO approval)"]
    J -->|Failed| L[Notif failed - retry]
    L --> H
    K --> M[Halaman utama: Conversation]
    M -.->|"Upgrade ke Custom mode (lihat §12)"| CM["Custom mode: Contact CS → KYB → approval"]
```

> **Catatan (2026-10-28):** Custom **tidak lagi** jadi pilihan saat register/subscribe awal. Saat register, user hanya pilih paket B2C. Custom mode = **upgrade dari dalam** setelah ber-subscription aktif (garis putus ke §12).


### 4.2 Gating per login (subscription state machine)

```mermaid
flowchart TD
    A[Login sukses] --> B{Subscription state?}
    B -->|none / never subscribed| C["Force /subscription (semua route lain blok)"]
    B -->|EXPIRED / past grace| D["Force /subscription + notice habis — SEMUA fitur locked"]
    B -->|ACTIVE, endDate - now > 10d| E[Halaman utama normal]
    B -->|ACTIVE, endDate - now ≤ 10d| F["Halaman utama + banner 'akan habis' — fitur tetap buka"]
    D --> G{Bayar paket sama / ganti paket}
    G -->|Success| E
    C --> H{Subscribe}
    H -->|Success non-custom| E
```

### 4.3 Custom KYB branch (dengan gate Contact CS)

> **Updated 2026-10-28:** rename Enterprise→Custom + **wajib fase Contact CS sebelum halaman KYB dibuka**. Diagram ini = ringkas; flow kanonik lengkap (entry dari halaman subscription, prasyarat sudah subscribe B2C) ada di **§12**.

```mermaid
flowchart TD
    A["Pilih Custom mode (dari halaman subscription, user sudah subscribe B2C)"] --> CS["Contact CS (gate — KYB masih terkunci)"]
    CS --> OPEN["CS buka akses KYB untuk user ini"]
    OPEN --> B["Halaman KYB (reuse onboarding fields + jenis usaha + legal NIB/NPWP/NIK)"]
    B --> C[Submit]
    C --> D["Status: waiting_approval (gate 4-state existing)"]
    D --> E{Admin / Superadmin review}
    E -->|Approve| F["Superadmin aktifkan fitur per permintaan (feature-flag per company) — BARU"]
    E -->|Reject| G["Halaman REJECTED (fix AUTH-02: saat ini blank)"]
    F --> H["Custom package spesifik aktif untuk user ini (isCustom)"]
```

---

## 5. Risk & Konflik (analysis-and-risk)

| ID | Risk | Dampak | Mitigasi |
|---|---|---|---|
| R1 | **Zero-perf-impact (standing user constraint):** gating subscription di `proxy.ts` jalan **tiap request**. Kalau fetch subscription per-request → latency semua route | Perf regresi global | Taruh subscription state di **JWT claim** (bukan fetch per-request); refresh saat login/renewal via event (pola `COMPANY_APPROVE` sudah ada) |
| R2 | **Removal approval gate (D9) membalik AUTH-07** — kebijakan produk, bukan bug | Keputusan bisnis; salah ambil = KYC hilang untuk yang butuh | **Lock PM:** mana paket butuh KYB (hanya custom?); non-custom benar-benar tanpa verifikasi legal? |
| R3 | **JWT staleness:** subscription baru dibayar / baru expired, tapi JWT lama masih "active"/"none" → gating salah (sama kelas dgn `AUTH-05` session-refresh) | User bayar tapi masih ke-lock; atau expired tapi masih bisa akses | Event-driven refresh (RabbitMQ sudah dipakai company approve) + TTL pendek untuk subscription claim, ATAU revalidate di `/subscription` entry |
| R4 | **"10 hari" ambigu vs grace 10d** | Salah implementasi (banner muncul setelah habis, bukan sebelum) | Pisahkan: `endDate - 10d` = banner (pre-expiry); `endDate + 10d` (grace) = window bayar sebelum hard-lock. **Konfirmasi: saat grace, fitur buka atau lock?** |
| R5 | **AUTH-12 (P0 money path) belum fix** — flow baru makin bergantung payment webhook | Double-credit saldo saat subscribe/topup | Fix `AUTH-12` (idempotency guard) **sebelum** flow subscribe baru live |
| R6 | **"Locked" belum terdefinisi:** route-level block vs feature-level disable | Scope implementasi beda jauh | Default lazy: **route-level** (force `/subscription`, semua route lain redirect) — lebih kecil dari feature-flag per-fitur. Konfirmasi cukup/tidak |
| R7 | **Superadmin feature-flag per company (D10)** = subsistem baru | Scope besar, bisa jadi over-eng | Default lazy: mulai dari **flag kasar per-paket** (fitur = fungsi paket), bukan toggle granular per-fitur, kecuali custom memang minta per-fitur |

---

## 6. Open Questions (butuh keputusan sebelum PRD v0)

1. **`fullName` & `phone`** saat ini wajib di register step-1. Flow baru email-only → keduanya dibuang, dipindah ke step-2, atau diminta nanti?
2. **"Jenis usaha"** = enum kategori (daftar tetap) atau free-text? Butuh daftar kategori.
3. **Non-custom = benar-benar tanpa approval & tanpa KYC legal?** (membalik AUTH-07 penuh)
4. **Grace period 10d (existing):** saat grace, fitur **buka** (masih bisa pakai, cuma diingatkan) atau **lock** (sudah di halaman subscription)? Ini beda dari banner pre-expiry.
5. **"Locked"** = route-level (hanya `/subscription` + logout) atau feature-level disable per-tombol?
6. **Custom feature activation** = per-paket (kasar) atau per-fitur granular via superadmin?
7. **Ganti paket saat expired:** downgrade/upgrade proration (`calculateProrata` existing) berlaku atau fresh billing?

---

## 7. Rekomendasi Urutan Eksekusi (lazy-first, blast radius naik)

1. **Fix `AUTH-12`** (P0 money path) — prasyarat semua flow subscribe. Kecil.
2. **D5 + D4** subscription state ke JWT + `handleSubscriptionRedirect` di `proxy.ts` — fondasi gating. Reuse pola event refresh (R1/R3).
3. **D6/D7** banner pre-expiry + lock expired (route-level default) — setelah gating ada.
4. **D1/D2/D3** split register 2-step + jenis usaha — independен, bisa paralel.
5. **D9** split approval (self-serve vs custom) — butuh keputusan R2 dulu.
6. **D8/D10** custom KYB + superadmin feature activation — terakhir, scope terbesar; mulai kasar (R7).

> **Skipped (ponytail):** tidak mendesain skema feature-flag granular, enum jenis-usaha, atau UI superadmin di dokumen ini — itu PRD v0 setelah open questions ke-lock. Reviewer Gate A dulu.

---

## 9. Flow Terpisah: Existing-User Session Lifecycle (BARU v1.1)

> Scope v1.0 cuma subscription. Section ini flow **user yang sudah punya akun** — login, invalidasi/force-logout, refresh token, dan inactive-user-tanpa-logout. **Semua code-verified di BE `v2.7.0`/`3e2d9bc1`.** Temuan utama: **lifecycle ini sudah ada & matang** — delta = dokumentasi + wiring FE + gap kecil, bukan greenfield.

### 9.1 As-Built (code-verified)

| Kapabilitas | Bukti kode | Status |
|---|---|---|
| **Login + session create** | `auth.controller.ts:103 /login`; auth-service buat session + access/refresh token, track ipAddress/userAgent; **lockout failed-attempts** (`app.controller.ts:117,130`) | ADA |
| **Session model** | `session.schema.ts` — `sessionId, accessToken, refreshToken, ipAddress, userAgent, deviceId, deviceInfo, location, isActive, lastActivity, expiresAt, invalidatedAt, reason` | ADA |
| **Refresh token (rotation)** | `auth.controller.ts:228 /refresh-token` — "token rotation … old refresh token invalidated after successful refresh" (:218-219); `refresh.strategy.ts:94-95` cek `session && session.isActive`, reject kalau tidak | ADA |
| **Logout** | `auth.controller.ts:343 /logout` → `authService.logout` | ADA |
| **Force-logout / invalidate session** | `session.service.ts` — `setSessionInvalidationReason(userId, reason)` (set `invalidatedAt`+`reason`), `getAndClearSessionInvalidationReason` (one-time read → toast FE), `deleteActiveSessionByUserId`, `deleteAllSessionsByUserId` | ADA |
| **Invalidation reason enum** | `libs/common/.../enums/index.ts:1577` `SessionInvalidationReasonEnum` = `MEMBER_DELETED, PASSWORD_RESET, ROLE_CHANGED, SUBSCRIPTION_EXPIRED` + `SESSION_INVALIDATION_MESSAGES` (pesan toast FE per reason) | ADA |
| **Inactive user tanpa logout** (user sedang login lalu dinonaktifkan) | `app.controller.ts:741 deactivateUser` → `deactivateAuthByUserId` (soft: `auth.isActive=false`, :360) + `deleteAllSessionsByUserId` (**paksa logout semua sesi**) + emit `USER_DEACTIVATED` → people-service set `member.isActive=false` + `currentState.status=LOGOUT` (:735-742) | ADA |
| **Reactivate** | `app.controller.ts:721 activateUser` → `auth.isActive=true` | ADA |
| **FE handling** | `app/api/auth/[...nextauth]/authOption.ts` (session fields + refresh), reason → toast via `SESSION_INVALIDATION_MESSAGES` | ADA (partial) |

### 9.2 Delta: yang perlu dikerjakan

| # | Area | As-built | Gap / Target | Effort |
|---|---|---|---|---|
| D12 | **Dokumentasi flow** | Lifecycle ada di kode, **tak terdokumentasi** di change-intake/PRD | Section/diagram resmi (ini) → masuk PRD v0 sebagai flow eksplisit | S |
| D13 | **Reason enum coverage** | 4 reason (`MEMBER_DELETED/PASSWORD_RESET/ROLE_CHANGED/SUBSCRIPTION_EXPIRED`) | Tambah `USER_DEACTIVATED` (admin nonaktifkan) & `FORCE_LOGOUT`? `deactivateUser` hapus sesi tapi **tak set reason** → FE tak tahu kenapa ter-logout | S |
| D14 | **Idle/expiry → refresh UX** | `expiresAt` + rotation ada; `lastActivity` disimpan | Definisikan: idle-timeout vs absolute-expiry; silent refresh vs force re-login. Belum ada kebijakan FE tegas | M |
| D15 | **Overlap dgn subscription gate** | `SUBSCRIPTION_EXPIRED` sudah ada di reason enum | Flow §4.2 (subscription) harus pakai mekanisme invalidation ini, **bukan** bikin paralel. Wiring, bukan baru | S |

### 9.3 Diagram — Existing-User Session Lifecycle

```mermaid
flowchart TD
    A[Login] -->|credentials valid| B[Create session + access/refresh token]
    A -->|invalid x N| LCK[Account lockout sementara]
    B --> C[Pakai app normal]
    C -->|access token expired| R{Refresh token valid & session.isActive?}
    R -->|Ya| RT[Rotate: new access+refresh, invalidate old] --> C
    R -->|Tidak / session dihapus| F[Force re-login]
    C -->|User logout| LO[/logout → hapus sesi/]
    C -->|Admin nonaktifkan user| DA[deactivateUser: isActive=false + deleteAllSessions + USER_DEACTIVATED]
    DA --> F
    C -->|Password reset / role changed / subscription expired| INV[setSessionInvalidationReason + hapus sesi]
    INV --> TOAST[FE baca reason sekali → toast] --> F
```

### 9.4 Catatan governance

- Ini **bukan removal/revive** — menambah dokumentasi + gap kecil atas behavior existing. Change type: **Document + minor Add** (reason coverage, policy idle).
- Zero-perf: refresh & session check sudah pakai cache (`handleGetCacheSession`) — jangan tambah fetch per-request. Pertahankan.
- Hubungkan ke `AUTH-05` (session-refresh staleness) di Track K bila relevan.

---

## 11. Validasi vs Canvas Pen (BARU — 2026-10-28)

> User: "di pen sudah ada sekilas auth flow baru, analisa dulu." Canvas `auth.pen` sudah memvisualkan flow target. Section ini = cross-check desain visual vs change-intake ini (§2–§4), resolusi 2 open question, dan temuan baru dari canvas. **Canvas dibaca via pencil MCP (teks per screen), bukan render.**

### 11.1 Screen canvas yang MENGONFIRMASI flow target

| Screen pen (id) | Skenario / delta | Status |
|---|---|---|
| `D1 Register Email` (IFmU0) — "Mulai dengan email kerja. Kami kirim link verifikasi" | §2.1 / D1 email-only | ✅ confirm — **email-only, TIDAK ada fullName/phone di form** |
| `D2 Verifikasi Email` (d1VY7) — "klik untuk lanjut isi profil" | §2.1 / D2 verif gate | ✅ confirm — verif = gate antar-step |
| `D3 Lengkapi Profil` (nW8Hx) — field "Jenis usaha" + dropdown | §2.1 / D3 | ✅ confirm (lihat 11.3) |
| `Dropdown Jenis Usaha` (Yu3No) — "18 kategori resmi + opsi lainnya", search, Other free-text | Open Q#2 | ✅ **menjawab Open Q#2** (lihat 11.2) |
| `D5 Pembayaran` (BWoss) — VA / QRIS / Kartu, "Menunggu konfirmasi gateway…" | §2.3 / D11 | ✅ confirm payment-method + wait-gateway |
| `D6 Banner Akan Habis H-10` (jYwdr) — "berakhir 10 hari lagi", fitur tetap jalan | §2.4 / D6 | ✅ confirm banner pre-expiry (fitur buka) |
| `D7 Subscription Habis Lock` (UJb05) — "semua fitur terkunci … pilih paket lalu bayar" | §2.5 / D7 | ✅ confirm lock + force subscription |
| `D8 Enterprise KYB + SuperAdmin` (h8kWqb) — "verifikasi bisnis … fitur diaktifkan setelah disetujui … lewat SuperAdmin" | §2.6 / §4.3 / D8-D10 | ✅ confirm KYB + approval + superadmin activation |
| `Email Verify Member` (Uqti5) — "Gabung Organisasi", `/verification-member?token=` | dual registration (invited member) | ✅ confirm jalur member invite ADA di desain |

### 11.2 Resolusi Open Question (lock)

- **Open Q#2 (jenis usaha enum vs free-text) → RESOLVED (user 2026-10-28): ENUM 18 kategori + "Other" free-text.** Daftar dari canvas dropdown: Agriculture, BioTech, Construction, Education, Energy, Food & Beverage, Healthcare, Hospitality, Insurance, Logistics, Manufacturing, Media, Real Estate, Retail, Software as a Service, Technology, Telecommunications, Transportation, + **Other (tulis jenis usaha lain)**. Dropdown punya search. → D3 schema: `businessCategory` enum 18 + `businessCategoryOther` string (conditional).
- **Open Q#1 (fullName & phone) → RESOLVED sebagian (user 2026-10-28):** D1 canvas **email-only** (tak ada fullName/phone di form register). D3 "Lengkapi Profil" **ramping = hanya jenis usaha (+ nama usaha)**. **username & password dibuat di step lain** (bukan di D1 register, bukan di D3 profil). → `fullName`/`phone` **dibuang dari register step-1**; `username`/`password` di-set terpisah (kemungkinan via link verifikasi email → set-password, mirip reset-password flow). **Perlu konfirmasi: di screen mana username/password di-set?** (lihat 11.4 gap G1).

### 11.3 Konflik canvas vs spec paket terbaru (HARUS diluruskan)

| Konflik | Canvas (lama) | Spec final (redesign 2026-10) | Aksi |
|---|---|---|---|
| **D4 Pilih Paket naming** | Starter / Growth / Business / Enterprise | opsi final: Flow/Connect/Command (atau Basic/Silver/Gold, dll) — **belum di-lock**, lihat `audit/subscription/package-naming-research.md` | Sinkronkan D4 ke paket final setelah naming di-lock |
| **D4 harga** | 299rb / 799rb / 1.499rb | **199rb / 699rb / 1.499rb** + member 2/3/5 | Update angka D4 |
| **D5 ringkasan** | "Growth · Rp 799.000" | ikut paket final | Update setelah naming lock |
| **D4 Enterprise card** | "Enterprise · Hubungi sales · KYB" | redesign: paket ke-4 = **Custom** (hubungi sales). Enterprise/KYB = cabang approval, bukan nama paket | Luruskan: "Custom" (paket) vs jalur KYB (cabang). **Catatan penting**: §4.3 pakai istilah "Enterprise package" → di spec baru = **Custom + KYB branch** |

> **Dependency:** D4/D5 auth **mendarat di halaman Pilih Paket** → harus pakai paket final hasil redesign subscription. **Auth flow tak bisa final sebelum naming + angka paket di-lock.**

### 11.4 Gap yang canvas TIDAK tunjukkan (tetap open)

| Gap | Keterangan |
|---|---|
| **G1 — set username/password** | D1 email-only, D3 cuma jenis usaha. **Tak ada screen set-username/password di canvas.** Perlu screen baru (set-password via verif link?) atau konfirmasi lokasi. |
| **G2 — "never subscribed" vs "expired"** | Canvas punya D7 (habis/lock) tapi **tak ada screen "login tanpa pernah subscribe → forced /subscription"** (§2.2). Keduanya force ke subscription tapi copy beda ("berakhir" vs "belum ada paket"). |
| **G3 — subscription-gating middleware** | Canvas hanya hasil akhir (Lock), bukan logika gate `proxy.ts` (D4 doc). Wajar (middleware tak bervisual), tapi catat agar PRD tak lupa. |
| **G4 — REJECTED screen enterprise KYB** | D8 cuma happy-path (submit → waiting). **Tak ada cabang REJECTED** (= AUTH-02 P0 blank page). §4.3 sudah sebut; canvas belum punya screen-nya. |
| **G5 — grace-period behavior** | Canvas D6 (banner pre-expiry) & D7 (lock) jelas, tapi **window grace 10d setelah endDate** (buka atau lock?) tak tervisual — tetap Open Q#4. |

### 11.5 Kesimpulan validasi

- **Canvas = visual confirmation flow target §2–§4.** Tidak ada kontradiksi arah; desain mendukung analisa.
- **2 open question ter-resolve** (Q#1 parsial, Q#2 penuh) dari detail canvas.
- **Blocker sinkronisasi:** D4/D5 masih naming+angka paket LAMA → harus diupdate ke paket redesign (dependency ke keputusan naming).
- **5 gap desain (G1–G5)** perlu ditutup sebelum PRD v0 — terutama G1 (set-password) & G4 (REJECTED screen, P0).

---

## 12. Custom Mode — Upgrade Path B2C → KYB (BARU — 2026-10-28, kanonik)

> User (2026-10-28) mengubah cara user masuk ke jalur KYB/custom. **Ini menggantikan §2.6 & §4.3** (yang mengasumsikan "pilih paket Enterprise langsung" saat subscribe awal). Dua perubahan: **(a) rename Enterprise → Custom** (karena salah satu opsi naming paket memakai nama "Enterprise" — hindari tabrakan istilah), **(b) Custom mode = upgrade path dari DALAM**, bukan cabang di halaman register/subscribe awal.

### 12.1 Alasan perubahan

- **Konflik nama:** opsi naming paket C1 (`Essential/Premium/Enterprise`) memakai "Enterprise" sebagai nama **tier paket self-serve**. Kalau jalur KYB juga disebut "Enterprise mode" → ambigu. → jalur KYB di-rename **"Custom mode"**, konsisten dengan **paket Custom** (card ke-4 "Hubungi Sales").
- **Entry berubah:** sebelumnya enterprise = pilihan langsung (user baru pilih Enterprise → KYB). Sekarang **user harus sudah subscribe paket biasa (B2C) dulu**, lalu memutuskan upgrade ke Custom dari halaman subscription. Menambah **gate kontak CS** sebelum form KYB dibuka (bukan self-serve KYB).

### 12.2 Flow Custom Mode (kanonik)

1. User **sudah bayar** salah satu paket B2C (Flow/Connect/Command atau opsi final) — fitur aktif, dia user normal.
2. Di **halaman subscription**, user pilih **"Custom mode"** (opsi terpisah, bukan paket self-serve).
3. Sistem **arahkan ke Contact CS** dulu (bukan langsung KYB) — user TIDAK bisa isi KYB sendiri tanpa kontak.
4. Setelah ada **komunikasi dengan CS** (CS buka akses), **halaman KYB dibuka** untuk user tersebut.
5. User **isi KYB** (legal: NIB/NPWP/NIK + dokumen + jenis usaha).
6. **Approval** (admin/superadmin review).
7. Setelah approved → muncul **custom package spesifik** untuk user tersebut (quota/harga/fitur hasil negosiasi CS, via `PackagePricing.isCustom`).

### 12.3 Diagram — Custom Mode upgrade path

```mermaid
flowchart TD
    A["User sudah subscribe paket B2C (Flow/Connect/Command) — aktif"] --> B[Halaman Subscription]
    B --> C{"Pilih 'Custom mode'"}
    C --> D["Diarahkan ke Contact CS (gate — belum boleh isi KYB)"]
    D --> E["Komunikasi dgn CS — CS buka akses KYB untuk user ini"]
    E --> F["Halaman KYB terbuka (legal NIB/NPWP/NIK + dokumen + jenis usaha)"]
    F --> G[User isi KYB + submit]
    G --> H["waiting_approval (gate 4-state existing)"]
    H --> I{Admin / Superadmin review}
    I -->|Approve| J["Custom package SPESIFIK muncul untuk user ini (isCustom, quota/harga hasil negosiasi CS)"]
    I -->|Reject| K["Halaman REJECTED (fix AUTH-02 P0 — saat ini blank)"]
    J --> L[Fitur custom aktif sesuai negosiasi]
```

### 12.4 Delta vs flow lama (§4.3)

| Aspek | Lama (§4.3, superseded) | Baru (§12, kanonik) |
|---|---|---|
| **Istilah** | "Enterprise mode / paket Enterprise" | **"Custom mode"** (hindari tabrakan nama paket) |
| **Entry point** | Pilih paket Enterprise **langsung** saat subscribe awal (user baru) | Dari **halaman subscription, user yang SUDAH bayar paket B2C** (upgrade dari dalam) |
| **Prasyarat** | Tidak ada (bisa dari register) | **Harus sudah punya subscription B2C aktif** dulu |
| **Gate sebelum KYB** | Tak ada — langsung ke form KYB | **Kontak CS dulu** (CS buka akses), baru KYB terbuka |
| **Hasil akhir** | "Fitur enterprise aktif via superadmin" | **Custom package spesifik per-user** (hasil negosiasi CS, `isCustom`) |

### 12.5 Delta tambahan ke tabel §3 (as-built)

| # | Area | As-built | Target | Delta | Effort |
|---|---|---|---|---|---|
| D12 | **Entry Custom mode** | Tak ada; paket Custom hanya "Hubungi Sales" statis di D4 | Opsi "Custom mode" di halaman subscription untuk user ber-subscription aktif | Tombol/opsi baru + guard "hanya user subscribed" | S |
| D13 | **Gate Contact CS → KYB** | Tak ada; `/company/register` (KYB) bisa diakses langsung saat onboarding | KYB form **terkunci** sampai CS membuka akses (flag per-company) | Flag "kyb_unlocked" per company + enforcement; channel kontak CS | M |
| D14 | **Custom package per-user** | `isCustom` flag ada di `PackagePricing` (verified, subscription audit) | Package custom dibuat CS/admin, muncul **hanya untuk user tsb** setelah approve | Wiring: assign custom package ke company + tampilkan post-approval | M |

### 12.6 Risk / open question tambahan

| ID | Item | Catatan |
|---|---|---|
| R8 | **"Custom mode" = ganti paket atau add-on di atas paket aktif?** | User sudah bayar B2C lalu upgrade Custom — apakah paket B2C di-replace (proration `calculateProrata`) atau Custom jadi layer baru? **Perlu keputusan.** |
| R9 | **Status subscription selama proses KYB** | Saat user sudah pilih Custom mode + nunggu CS/approval, paket B2C lama **tetap aktif** (fitur jalan) atau pending? Default lazy: **B2C tetap aktif** sampai custom package approved. |
| R10 | **Gate Contact CS = manual atau in-app?** | "Diarahkan ke Contact CS" — link WhatsApp/email CS, atau ada ticket/form in-app? Menentukan apakah "CS buka akses KYB" manual (admin toggle) atau otomatis. |
| OQ#8 | **Rename Enterprise→Custom konsisten** | Pastikan semua referensi (D4 card, §2.6, §4.3, canvas D8 "Enterprise KYB", RBAC) di-rename ke "Custom" agar tak ada sisa istilah "Enterprise mode". Canvas D8 (`h8kWqb`) masih berjudul "Enterprise KYB + SuperAdmin". |

> **Dampak ke canvas:** flow baru butuh screen tambahan yang BELUM ada: (1) opsi "Custom mode" di halaman subscription, (2) screen "Diarahkan ke Contact CS", (3) rename D8 "Enterprise KYB" → "Custom KYB". Gap G4 (REJECTED screen) tetap berlaku.

---

## 10. Next Step (governance)

- **Reviewer Gate A** (requirement intake) atas change intake ini — `satuinbox.yml`.
- Jawab Open Questions §6 (PM: Dany).
- Setelah lock → PRD v0 per `requirements.md`, dengan freeze package per `satuinbox.yml`.
- Update register Track K bila ada finding baru dari redesign (saat ini murni change-intake, belum fold finding).
