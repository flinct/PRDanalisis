# Change Intake Brief — SSO + Adjustment Auth Service (P-11)

> **Brief ID:** CIB-P11-SSO
> **Artifact Path:** `Assessments/req-sso/sso-auth-adjustment/sso-change-intake-brief.md`
> **Owner:** Analyst · **PM:** Dany Christian · **Engineering Lead:** Naftal Yunior
> **Version:** v1.0 — 2026-12-02
> **Status:** Draft — menunggu 4 keputusan blocking (K-01..K-04)
> **Klasifikasi Phase 0:** **FEATURE BARU (NEW CAPABILITY)** · Change Class: **ADDITIVE + CROSS-CUTTING** · Blast Radius: **BESAR**
> **Governance:** `Rules/core/change-management.md`, `Rules/profiles/satuinbox.yml` — freeze gate aktif, tidak boleh bypass

---

## 0. Ringkasan Satu Paragraf

SatuInbox hari ini **hanya** punya satu jalur login: `POST /api/auth/login` dengan `identifier` + `password`, diverifikasi `LocalStrategy` terhadap `Auth.password` (bcrypt), lalu diterbitkan JWT stateful + refresh token oleh `JwtTokenService`, dan FE membungkusnya di NextAuth `CredentialsProvider`. **Tidak ada satu baris pun kode SSO** di BE maupun FE, dan PRD P1 secara eksplisit menulis "Tidak menambah SSO/2FA (out-of-scope)". Artinya "SSO + adjustment auth service" **bukan penyesuaian kecil** — ini penambahan **identity provider baru** ke sistem autentikasi yang harus hidup berdampingan dengan model stateful-revocable, lockout, subscription gating, dan multi-tenant (`companyId`/`organizationId`). Plan ini memisahkan **yang harus diputuskan** (4 keputusan blocking) dari **yang bisa dikerjakan** (fondasi yang tidak bergantung protokol), supaya tidak ada satu hari pun dev terbuang untuk arah yang nanti dibatalkan.

---

## 1. Verifikasi Kode — Apa yang Benar-Benar Ada

Diperiksa `2026-12-02` pada checkout lokal BE (`v2.8.4`, `92ebd515`) **dan** remote `origin/integration/full-test` (branch rilis aktif). Verifikasi dilakukan di **dua branch** karena checkout lokal bisa tertinggal.

### 1.1 Autentikasi existing (as-built)

| Aspek | Status | Bukti |
|---|---|---|
| Jalur login tunggal | ADA | `apps/api-gateway/src/app/auth/auth.controller.ts:113` `@Post('login')` — 19 route auth total, **nol route SSO/callback/authorize** |
| Strategi password | ADA (satu-satunya) | `apps/auth-service/src/app/strategies/local.strategy.ts` — `PassportStrategy(Strategy, 'local')`, verifikasi `HashingService` |
| Strategi refresh | ADA | `apps/auth-service/src/app/strategies/refresh.strategy.ts` |
| Password storage | ADA | `apps/auth-service/src/app/schemas/auth.schema.ts:33-36` — `password: string` **required** |
| Multi-tenant scoping | ADA | `auth.schema.ts` — `companyId`, `organizationId` (`index: true`), `role` (ref `Role`) |
| Status akun | ADA | `auth.schema.ts:116-120` `isActive: boolean`, `onboardingStatus` enum |
| Email verified gate | ADA | `auth.schema.ts:37-40` `emailVerified: boolean` |
| Login identifier | ADA, 2 tipe | `libs/common/src/lib/enums/index.ts:542-545` `LoginIdentifierEnum = { EMAIL, USERNAME }` — **tidak ada tipe `SSO`/`FEDERATED`** |
| Session stateful revocable | ADA | `session.service.ts` + `session.schema.ts` (18 `@Prop`) — JWT dicek ke `SESSION:{sessionId}` per request |
| Lockout brute-force | ADA | `constants/base.constant.ts` (`LIMIT_LOGIN_ATTEMPTS`, `LIMIT_LOGIN_LOCK_TIME`), dipakai `local.strategy.ts` |
| FE auth wrapper | ADA (satu provider) | `apps/omnichannel/app/api/auth/[...nextauth]/authOption.ts:114-172` — `providers: [CredentialsProvider({...})]` saja |

### 1.2 Bukti KETIADAAN SSO

| Pencarian | Hasil |
|---|---|
| `grep -rn "saml\|oidc\|openid"` di `apps/` + `libs/` (lokal & `origin/integration/full-test`) | **0 hit** (hit `sso` di app.controller/service ternyata kata "asso**ciated**" — false positive) |
| Route `sso`, `callback`, `authorize`, `acs`, `metadata` di `auth.controller.ts` | **0** |
| Dependency SSO di `package.json` | **tidak ada** `passport-saml`, `openid-client`, `@node-saml/*`, `jose` (hanya `jsonwebtoken ^9.0.2`) |
| Provider NextAuth non-Credentials | **0** (hanya `CredentialsProvider`) |
| Tabel/schema IdP config (`auth.schema.ts`, `session.schema.ts`) | **tidak ada** field IdP, `externalId`, `ssoSubject`, `idpMetadata` |
| PRD | `P1-login-session-lifecycle.md:41,175` — SSO 0 hit & out-of-scope. `P2:211`, `P3:191`, `P7:172` juga menaruh SSO di out-of-scope |
| Catatan PRD lain | `P8-register-via-lincah.md:29,57,292` — **Lincah bukan jalur login**; D-P8-1/D-P8-6 mengunci "login tetap lokal". Ini **bukan** SSO dan tidak boleh dijadikan dasar SSO |

### 1.3 Yang TIDAK bisa saya verifikasi dari repo (jujur)

- **Gate subscription tidak ada di branch lokal `v2.8.4`.** `grep "subscription-gate"` di checkout lokal = 0 hit, sementara memori sesi mencatat `api-gateway guards/subscription-gate.service.ts` + `libs/cache subscription-gate.util.ts` ada. Di `origin/integration/full-test` gate itu ada di `apps/api-gateway/src/guards/api-key.guard.ts` dan `open-api.module.ts`. **Implikasi:** desain SSO-5 (urutan gate) harus diverifikasi ulang di branch yang **benar-benar** dipakai implementasi, bukan dari dokumen ini.
- **Perilaku runtime dev/prod tidak diuji.** Semua di atas adalah kode, bukan hasil walk aplikasi. Tidak ada klaim "berjalan" di brief ini.

---

## 2. Kenapa Ini Bukan "Adjustment Kecil"

Empat sifat auth existing yang **langsung bertabrakan** dengan SSO:

| # | Sifat existing | Kenapa bentrok |
|---|---|---|
| 1 | `password` **required** di `Auth` schema | User SSO tidak punya password. Pilihan: `required:false` + guard baru, atau password acak (boros & rawan). Perubahan schema = migration, dan menyentuh **semua** user existing |
| 2 | `emailVerified` sebagai gerbang login | IdP mungkin mengirim email **belum** terverifikasi → harus diputuskan: percaya IdP atau tetap verifikasi lokal |
| 3 | Lockout 5x/15m berbasis password | Tidak relevan untuk SSO. Harus diputuskan: tetap berlaku per-email, atau pindah tanggung jawab ke IdP |
| 4 | Session stateful + `LoginIdentifierEnum {EMAIL, USERNAME}` | SSO butuh asal-session baru (`loginMethod: sso`, `idpId`, `externalSubject`) agar audit & revoke konsisten |

**Kesimpulan:** effort sebenarnya **bukan** "tambah route callback", tapi **memisahkan model identitas** dari model password tanpa merusak 5 kontrol di atas.

---

## 3. Keputusan Blocking — REVISI setelah arah "consumer" dikonfirmasi

> **PENTING (2026-12-02):** PM mengonfirmasi **SatuInbox mengadaptasi SSO yang sedang dipersiapkan pihak lain** → SatuInbox = **consumer / Relying Party**, bukan provider.
>
> Konsekuensi: **K-01 (pilih protokol) dan K-02 (IdP partner vs per-tenant) tidak lagi keputusan kita** — keduanya ditentukan IdP. Yang menggantikan:
> - **E-01..E-09** (kontrak dari tim IdP) → lihat `sso-execution-plan.md` §4 Fase 0
> - **K-02 versi baru** (cakupan tenant: semua vs allowlist), **K-05** (revisi P8)
>
> Tabel di bawah dipertahankan sebagai **riwayat penalaran** (kenapa tiap opsi punya konsekuensi berbeda), dengan kolom status baru.

### K-03 · Kunci penautan identitas — **STATUS: DIJAWAB PM (2026-12-02): pakai EMAIL**

**Keputusan PM:** akun SatuInbox di-lock ke identitas IdP **berdasarkan email**, bukan `sub`.

**Justifikasi analis — ini BISA dipakai, tapi dengan syarat keras.** Alasannya masuk akal: SatuInbox **sudah** punya model email sebagai identitas (`P8-N8` normalisasi lowercase+trim, `P8-N5` dedup lintas jalur, unique index case-insensitive), dan P8 sudah menetapkan bahwa email dari IdP dengan `email_verified=true` **dipercaya** (D-P8-2). Jadi memilih email = **konsisten dengan model yang sudah ada**, dan menghindari kolom baru yang harus di-backfill.

**TAPI**, ada tiga kondisi yang membuat email-lock aman, dan semuanya harus dipenuhi. Kalau satu saja dilewati, ini jadi jalur account takeover:

| # | Syarat keras | Kenapa wajib | Kalau dilewati |
|---|---|---|---|
| **S-1** | **WAJIB `email_verified === true`** dari IdP. Bukan "ada email", bukan "email tidak kosong" | Email yang belum terverifikasi = siapa pun bisa mendaftar ke IdP dengan email orang lain | Penyerang daftar di IdP pakai `budi@perusahaan.com` → login SSO → **masuk ke akun Budi di SatuInbox** |
| **S-2** | **`iss` + `aud` WAJIB diverifikasi** terhadap konfigurasi IdP kita, bukan sekadar parse payload | Tanpa ini, token bisa dibuat sendiri | Siapa pun bisa memalsukan token dengan `email: budi@perusahaan.com` |
| **S-3** | **Saat email berubah di IdP, penautan ikut pindah** — harus diputuskan dan ditest | Dengan `sub`, identitas tidak pernah putus. Dengan email, identitas **runtuh saat ganti email** | User ganti email di IdP → tidak bisa login ke akun lamanya (bikin akun ganda), ATAU email lama diberikan ke orang lain di IdP → **orang itu masuk ke akun lamanya** |

**S-3 adalah kelemahan struktural email-lock, bukan bug implementasi.** Ini tidak bisa "diperbaiki dengan hati-hati koding" — ini konsekuensi langsung dari memilih email sebagai kunci. Mitigasi yang saya sarankan (**wajib, bukan opsional**):

1. **Tetap simpan `sub` sebagai kolom audit** (`AuthIdentity.externalId`) walaupun **lookup** pakai email. Biaya: 1 kolom, ~0 effort. Manfaat: saat kejadian email berubah, kita punya jejak untuk rekonsiliasi manual, dan ke depan bisa migrasi ke `sub`-lock tanpa migration data.
2. **Deteksi anomali:** kalau `email` cocok dengan user existing TAPI `sub`-nya **berbeda** dari yang terakhir tercatat → **JANGAN auto-login**. Tahan + minta verifikasi (password lama atau konfirmasi admin). Ini menutup skenario S-3 kasus terburuk.
3. **Audit log** setiap login SSO dengan `{email, sub, ip, userAgent, idpIssuer}`.

> **Verdict analis: arah email-lock DITERIMA** — dengan S-1, S-2 wajib mutlak, dan S-3 ditangani lewat mitigasi 1-3. Tanpa mitigasi S-3, saya **tidak merekomendasikan** email-lock untuk dipakai.

### K-01 · Protokol: SAML 2.0 vs OIDC — **status: DITENTUKAN IdP (E-01)**

| | SAML 2.0 | OIDC |
|---|---|---|
| Kecocokan IdP korporat | Sangat kuat (ADFS, Azure AD legacy, Okta klasik) | Kuat (Azure AD modern, Google Workspace, Okta) |
| Library BE | `@node-saml/passport-saml` (Passport-native, cocok dengan pola `local.strategy.ts`) | `openid-client` (bukan Passport-native, perlu custom) |
| Kompleksitas metadata | XML, signing cert, rotasi sertifikat | JSON, JWKS URL, rotasi otomatis |
| Test lokal | Perlu IdP simulator | Lebih mudah (mock JWKS) |
| Effort relatif | Sedang | **Sedikit lebih ringan** untuk tim yang sudah pakai JWT/JWKS |

> **Rekomendasi:** **OIDC** sebagai fase 1 (selaras dengan `jsonwebtoken` yang sudah dipakai dan pola JWT existing), SAML sebagai fase 2 bila ada tenant yang menuntut. Tapi ini **keputusan PM**, bukan keputusan analis.

### K-02 · Siapa IdP-nya per tenant

- **Opsi A — Partner IdP tunggal:** SatuInbox mendaftar sebagai OAuth client di satu IdP (mis. Satu Group SSO), berlaku untuk semua tenant.
- **Opsi B — IdP per tenant:** Setiap company/organization membawa konfigurasi IdP sendiri (`discoveryUrl`, `clientId`, `clientSecret`, `allowedDomains`).

**Dampak:** A = 1 record config (murah, tapi SSO jadi "Satu internal only"). B = tabel config per tenant + UI pengaturan + validasi domain (mahal, tapi ini yang biasanya dimaksud PM saat minta "SSO untuk enterprise"). **Tidak bisa dikerjakan tanpa jawaban ini** — model datanya beda.

### K-03 · Model penautan identitas

- Kunci apa? `email` (mudah, tapi bisa bentrok antar IdP) vs `sub`/`NameID` (stabil, tapi butuh kolom baru).
- Bagaimana kalau user sudah punya akun password dengan email sama? Auto-link (risiko account takeover kalau IdP tidak terverifikasi) atau tolak + minta login password dulu?

### K-04 · Provisioning & ceiling

- Login SSO pertama: **auto-provision** member baru, atau **wajib pre-invite** oleh owner?
- Interaksi dengan **owner ceiling** (PRD P3): SSO tidak boleh menembus batas member subscription.

---

## 4. Fondasi yang Bisa Dikerjakan Tanpa Menunggu K-01..K-04

Ini yang membuat SSO punya progres nyata di Desember walaupun keputusan belum lengkap:

| # | Deliverable | Kenapa bisa jalan duluan |
|---|---|---|
| F-1 | **Audit jalur login** — daftar seluruh titik yang menganggap "user punya password": `LocalStrategy`, `change-password`, `reset-password`, `generate-member-password`, seed, dan FE `useLoginForm` | Benar apa pun protokolnya |
| F-2 | **Model data identitas terpisah** — `AuthIdentity { userId, provider: 'password' \| 'sso', externalId, idpConfigId }` sebagai tabel baru, dengan migrasi `Auth` existing dipertahankan utuh | Benar apa pun protokolnya; ini yang mencegah pemaksaan `password: required` |
| F-3 | **Session attribution** — tambah `loginMethod` + `idpId` di `session.schema.ts` (18 prop → +2) untuk audit & revoke | Benar apa pun protokolnya |
| F-4 | **IdP config storage** — tabel `SsoConfig` (tenant-scoped) kosong, belum dipakai | Diperlukan A **dan** B (B hanya menambah UI + validasi) |
| F-5 | **Test harness IdP mock** — mock OIDC issuer + JWKS lokal untuk e2e | Diperlukan apa pun pilihan protokolnya |

**Ketidaktergantungan yang diklaim:** F-1..F-5 tetap berguna kalau K-01 memilih SAML (faktor `provider` tinggal ditambah nilai `'saml'`). **Yang TIDAK boleh jalan duluan:** route callback, verifikasi tanda tangan token, UI tombol "Login dengan SSO". Ketiganya terikat protokol & model IdP.

---

## 5. Blast Radius

| Area | Dampak | Mitigasi |
|---|---|---|
| `auth.schema.ts` | `password: required` kemungkinan jadi `false` | Migration + backfill tetap aman (semua user existing punya password); guard baru di `LocalStrategy` untuk user tanpa password |
| `local.strategy.ts` | Gate login (`lockUntil`, `!isActive`, `!emailVerified`) | Ekstrak ke `LoginGateService` reusable agar SSO memakai gate yang **sama** |
| `session.service.ts` / `session.schema.ts` | +2 field, semua create-session | Backfill `loginMethod: 'password'` untuk session historis (atau `null` = legacy) |
| Subscription gating | SSO tidak boleh bypass | **Verifikasi di branch implementasi dulu** — gate tidak terlihat di `v2.8.4` lokal |
| FE `authOption.ts` | Provider bertambah | Jangan ubah `CredentialsProvider`; tambah provider baru, jaga callback `jwt`/`session` tetap kompatibel |
| RBAC/permission | Role dari IdP vs lokal | Keputusan: role **selalu** lokal (rekomendasi), IdP hanya identitas |
| Audit/log | Login via SSO tak tercatat kalau tak ditambah | `loginMethod` + `idpId` (F-3) |
| Security | SAML/OIDC salah implementasi = account takeover | Wajib: validasi signature, `aud`, `iss`, `exp`, nonce, anti-replay; **jangan** percaya klaim tanpa verifikasi |

**Risiko tertinggi yang saya tandai:** *auto-link by email*. Kalau `emailVerified` dari IdP tidak benar-benar diperiksa, penyerang yang bisa mendaftar di IdP (atau IdP yang salah konfigurasi) bisa mengambil alih akun password existing yang email-nya sama. Ini bukan risiko teoretis — ini pola CVE klasik di SSO.

---

## 6. Plan Eksekusi Desember (jujur soal apa yang selesai 20 Des)

**Keputusan PM sebelumnya (P-01):** SSO = target Desember. **Realitas:** SSO **tidak akan GA** dalam 13 hari kerja, dan menyatakannya GA adalah klaim palsu. Yang realistis:

| Fase | Isi | Selesai 20 Des? |
|---|---|---|
| **Fase 0** (sekarang) | Brief ini + 4 keputusan K-01..K-04 dijawab PM | Bisa, **hari ini** |
| **Fase 1** | F-1 audit + F-2 model `AuthIdentity` + F-3 session attribution + F-4 `SsoConfig` (migration, tanpa route) | **Ya**, ~4-5 hari dev |
| **Fase 2** | F-5 mock IdP + spike implementasi 1 protokol untuk **1 tenant pilot**, login jalan end-to-end di lokal | **Ya, dengan syarat** K-01 & K-02 dijawab sebelum 8 Des |
| **Fase 3** | IdP config UI + auto/manual provisioning + regression seluruh jalur password | **Tidak** — geser Januari |
| **Fase 4** | SAML (bila fase 1 pilih OIDC) | **Tidak** |

**Syarat keras:** tanpa K-01 & K-02, Fase 2 **tidak boleh mulai** — spike di protokol yang salah = kerja terbuang total.

---

## 7. Pasangan Artefak yang Diperlukan Sebelum Freeze

| Artefak | Status | Catatan |
|---|---|---|
| Change Intake Brief (dokumen ini) | ✅ Draft | — |
| PRD `PRD/Auth/new-auth-flow/P11-sso-federated-login.md` | ❌ belum | Dibuat setelah K-01..K-04 dijawab |
| TRD (IdP contract, sequence diagram login SSO, session mapping) | ❌ belum | Butuh protokol final |
| Test plan (happy path, expired token, signature invalid, replay, tenant-mismatch, auto-link abuse) | ❌ belum | — |
| OpenProject WP | ❌ belum | Tidak dibuat sebelum brief disetujui (sesuai governance) |
| Reviewer Gate A | ❌ belum | Gate non-bypassable |

---

## 8. Keputusan yang Diminta

| ID | Pertanyaan | Owner | Menghambat |
|---|---|---|---|
| **E-01** | Protokol dari tim IdP: OIDC atau SAML? | tim IdP | Semua. SAML-only = effort naik ~40-60 jam |
| **E-04** | Klaim yang dikirim IdP (`sub`, `email`, `email_verified`, `org_id`, `role`) | tim IdP | Skema, PRD, K-03 |
| **E-05** | Apakah `sub` stabil seumur akun? | tim IdP | K-03 (kunci penautan) |
| **E-07** | Ada back-channel logout? | tim IdP | Desain revoke session |
| **K-02 (baru)** | SSO berlaku untuk semua tenant atau allowlist companyId? | PM | Rollout, flag |
| **K-03** | Kunci identitas (`sub` vs `email`) + perilaku auto-link akun existing | PM + Security | Skema, PRD |
| **K-04** | Auto-provision vs pre-invite; interaksi owner ceiling | PM | PRD, RBAC |
| **K-05** | Revisi P8: D-P8-1/D-P8-6 ("login tetap lokal") **superseded** untuk SSO? | PM | Konsistensi dokumen — **kalau tidak diputuskan, ada 2 PRD bertentangan** |

> E-01..E-09 lengkap ada di `sso-execution-plan.md` §4 Fase 0.

---

## Transkrip Verbatim

### Turn — User
plan untuk SSO + adjustment auth service (H), analisa juga

### Turn — Assistant
Memverifikasi di dua branch (lokal `v2.8.4` + `origin/integration/full-test`): autentikasi SatuInbox hanya punya satu jalur (`LocalStrategy` password), `Auth.password` required, `LoginIdentifierEnum` hanya EMAIL/USERNAME, dependency SSO nol (`saml`/`oidc` tidak ada di `package.json`), FE hanya satu `CredentialsProvider`, dan PRD P1/P2/P3/P7 menaruh SSO di out-of-scope. Disimpulkan ini FEATURE BARU bukan adjustment. Brief memisahkan 4 keputusan blocking (protokol, IdP per-tenant, kunci identitas, provisioning) dari 5 fondasi yang bisa dikerjakan tanpa keputusan itu, plus blast radius dengan risiko utama auto-link by email.
