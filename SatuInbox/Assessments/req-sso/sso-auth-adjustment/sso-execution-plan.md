# SSO + Adjustment Auth Service — Plan & Analisa (Task H, Desember)

> **Artifact Type:** Execution Plan + Feasibility Analysis
> **Path:** `Assessments/req-sso/sso-auth-adjustment/sso-execution-plan.md`
> **Owner:** Dany Christian · Engineering Lead: Naftal Yunior
> **Version:** v1.0 — 2026-12-02
> **Status:** **BLOCKED** pada 4 keputusan (K-01..K-04) — fondasi boleh jalan, spike tidak
> **Pasangan:** Change Intake Brief `sso-change-intake-brief.md` (verifikasi kode lengkap di sana)

---

## 1. Verdict Ringkas

### 1.0 KONTEKS PENTING (2026-12-02) — SatuInbox sebagai *Consumer*, bukan *Provider*

PM mengonfirmasi arah: **"SatuInbox yang mengadaptasi SSO yang sedang dipersiapkan"**. Artinya IdP (identity provider) dibangun **pihak lain**, SatuInbox hanya **Relying Party / OAuth client**. Ini mengubah plan secara fundamental:

| Aspek | Plan awal (SatuInbox bangun IdP sendiri) | Arah final (consumer) |
|---|---|---|
| IdP config UI per tenant | besar (~80-96 jam) | **tidak perlu** — config milik SatuInbox, satu kali |
| Protokol | pilih sendiri (SAML/OIDC) | **mengikuti IdP** — harus dipastikan OIDC |
| Blocker | 4 keputusan tenggat | **1 blocker eksternal**: kontrak OIDC dari tim IdP |
| Match dengan PRD existing | P8 "bukan SSO" | **selaras** dengan P8 §1.2 non-tujuan — P8 bisa jadi fase register, SSO jadi fase login |
| **BENTROK YANG HARUS DIPUTUSKAN** | — | P8 D-P8-1/D-P8-6 mengunci **"login tetap lokal, Lincah bukan jalur login"**. SSO login penuh **membatalkan** keputusan itu. Harus di-revisi eksplisit, bukan diabaikan |

**Risiko terbesar kini bukan teknis, tapi konsistensi keputusan:** kalau SSO login dijalankan tanpa merevisi P8, akan ada dua dokumen yang saling bertentangan dan engineer akan bingung mana yang berlaku.

| Pertanyaan | Jawaban |
|---|---|
| Apakah SSO bisa selesai (GA) ≤ 20 Des? | **Tidak.** 13 hari kerja untuk identity provider baru di sistem multi-tenant + stateful session = tidak realistis |
| Apakah ada progress nyata yang bisa dikerjakan sekarang? | **Ya** — 5 fondasi (F-1..F-5) yang tidak bergantung protokol, ~4-5 hari dev |
| Apakah kode SSO sudah ada? | **Tidak ada sama sekali** — 0 hit `saml`/`oidc`, 0 dependency, 0 route, 1 provider NextAuth (Credentials saja) |
| Apakah ini "adjustment" atau fitur baru? | **Fitur baru**, additive + cross-cutting, blast radius besar |
| Apa blocker terbesar? | Bukan effort — **kontrak OIDC dari tim IdP** + revisi keputusan P8 |

---

## 2. As-Is Auth Architecture (code-verified)

```
┌─────────────┐   1. identifier+password     ┌──────────────────────┐
│  FE Next.js │ ───────────────────────────► │ api-gateway          │
│  authOption │                              │ auth.controller.ts   │
│  Credentials│ ◄─── accessToken+refresh ─── │ :113 @Post('login')  │
│  Provider   │                              └──────────┬───────────┘
└─────────────┘                                         │ gRPC
                                                        ▼
                                             ┌──────────────────────────┐
                                             │ auth-service             │
                                             │ LocalStrategy            │
                                             │  ├─ HashingService verify│
                                             │  ├─ lockUntil > now?     │
                                             │  ├─ isActive?            │
                                             │  └─ emailVerified?       │
                                             │ JwtTokenService          │
                                             │  ├─ access 15m           │
                                             │  └─ refresh 7d           │
                                             │ SessionService (stateful)│
                                             └──────────┬───────────────┘
                                                        │ gRPC
                                                        ▼
                                             ┌──────────────────────────┐
                                             │ people-service           │
                                             │  user lookup by email /  │
                                             │  username                │
                                             └──────────────────────────┘

Titik masuk SSO yang HILANG: tidak ada cabang di dalam
box auth-service. Artinya SSO = menambah kolom kedua
pada diagram di atas, bukan memperlebar kolom pertama.
```

**Konsekuensi arsitektural:** SSO bukan varian dari `LocalStrategy`. Ia butuh **strategi kedua** + **gate login yang sama** (lockout/isActive/emailVerified harus tetap dievaluasi) + **session service yang sama** (agar revoke tetap bekerja). Yang boleh dibeda-bedakan hanya **sumber identitas**, bukan **kontrol akses**.

---

## 3. Empat Tabrakan Teknis (alasan effort bukan kecil)

| # | Konflik | Detail | Keputusan yang dituntut |
|---|---|---|---|
| T-1 | `Auth.password` **required** | `auth.schema.ts:33-36`. User SSO tidak punya password | Schema relax + guard, atau password placeholder |
| T-2 | `emailVerified` sebagai gerbang | `local.strategy.ts` gate; IdP bisa kirim email belum terverifikasi | Percaya IdP, verifikasi lokal, atau tolak |
| T-3 | Lockout berbasis password | 5 attempt / 15 menit tidak bermakna untuk SSO | Tetap per-email atau delegasi ke IdP |
| T-4 | `LoginIdentifierEnum {EMAIL, USERNAME}` | Tidak ada `loginMethod`/`idpId` di session | Tambah attribution agar audit/revoke konsisten |

---

## 4. Plan Bertahap

### Fase 0 — Yang Ditanyakan ke Tim IdP (blocker eksternal, bukan keputusan internal)

**Keputusan PM yang sudah masuk:**
- **K-02: SSO berlaku SEMUA tenant** (bukan allowlist). Tidak ada flag per-company; fallback password tetap ada untuk user tanpa akun SSO.
- **K-03: penautan pakai EMAIL**, dengan syarat S-1 (`email_verified===true` wajib), S-2 (`iss`+`aud` diverifikasi), dan mitigasi S-3 (simpan `sub` sebagai audit + deteksi anomali + audit log). Detail di `sso-change-intake-brief.md` §3 K-03.
- **K-04: login SSO yang belum punya akun SatuInbox → diarahkan ke HALAMAN REGISTER** (bukan ditolak, bukan auto-provision buta). Detail di §4b di bawah.

Karena SatuInbox = **consumer**, mediator utama bukan pilihan kita, tapi **kontrak dari tim IdP**. Yang WAJIB diminta:

| ID | Yang diminta | Kenapa krusial |
|---|---|---|
| **E-01** | Protokol: **OIDC** (wajib dipastikan; kalau hanya SAML, plan berubah besar) | Menentukan library + effort. SAML-only = +40-60 jam |
| **E-02** | `issuer`, `authorization_endpoint`, `token_endpoint`, `jwks_uri`, `end_session_endpoint` | Tanpa ini tidak bisa mulai |
| **E-03** | `client_id` + `client_secret` per environment (dev/prod) + redirect URI yang diizinkan | Registrasi client |
| **E-04** | Klaim yang dikirim: `sub`, `email`, `email_verified`, `name`, `org_id`, `role` | Menentukan K-03 & P8 mapping |
| **E-05** | **Apakah `sub` stabil seumur akun?** (tidak berubah saat email ganti) | Kalau tidak stabil, penautan akun jadi rapuh |
| **E-06** | Siapa yang mengelola role/keanggotaan: IdP atau SatuInbox? | Menentukan apakah RBAC lokal tetap otoritatif |
| **E-07** | Apakah ada **back-channel logout** / session revocation notification? | Kalau tidak ada, logout di IdP tidak memutus session SatuInbox |
| **E-08** | Kebijakan rotasi `client_secret` + JWKS | Operasional jangka panjang |
| **E-09** | Apakah IdP satu instance global, atau per-org dengan issuer berbeda? | Menentukan apakah K-02 masih relevan |

> **E-01 dan E-04 adalah yang paling mendesak.** Tanpa keduanya, Fase 2 tidak bisa dirancang.

### Fase 0b — Keputusan Internal (masih perlu, tapi lebih sedikit)

| ID | Keputusan | Opsi | Rekomendasi analis |
|---|---|---|---|
| K-01 | Protokol fase 1 | **mengikuti IdP** (E-01) | Kalau IdP OIDC → OIDC. Jangan bikin SAML sendiri kalau IdP OIDC |
| K-02 | ~~Cakupan tenant~~ | — | ✅ **DIJAWAB: semua tenant** |
| K-03 | Kunci penautan | `sub` / `email` | ✅ **DIJAWAB: email** + syarat S-1/S-2 + mitigasi S-3 |
| K-04 | Provisioning | auto / pre-invite / **arahkan ke register** | ✅ **DIJAWAB: arahkan ke register**, bercabang owner vs member (§4b) |
| **K-05** | **Revisi P8** | revisi / tambah PRD baru | **Tambah PRD baru P11** + tandai D-P8-1/D-P8-6 **superseded**. Detail §4c |

### 4b. K-04 — Alur "belum punya akun" yang ditetapkan PM (dan verifikasinya)

**Keputusan PM:** saat login SSO, kalau user belum punya akun SatuInbox → **arahkan ke halaman register**. Data dari SSO (full name, email, dsb.) **di-prefill**; user tinggal melengkapi yang belum dikirim SSO.

**Cabang menurut role dari IdP:**

| Role dari IdP | Alur |
|---|---|
| **Owner** (`seller-utama` / setara) | Redirect ke register → prefill identitas dari SSO → **user hanya melengkapi form company** (nama usaha, jenis usaha) → lanjut pipeline P2/P8 dari D3 | 
| **Member** (`member-seller` / setara) | **SatuInbox WAJIB cek dulu apakah member ini sudah di-invite.** Belum di-invite → **TOLAK, minta owner meng-invite dulu** (tidak boleh self-register jadi member) |

**Analisa saya: arah ini BENAR, dan lebih baik dari dua opsi yang saya ajukan sebelumnya.** Alasannya:

1. **Konsisten dengan PRD P8 yang sudah ada** — P8-N4 (`reuse complete-registration`), P8-N11 (`role menentukan jalur`), P8-N12 (`member auto-join`), P8-N13 (`member tanpa owner → TOLAK`). Yang PM tetapkan **bukan dokumen baru**, tapi pemakaian ulang pipeline yang sudah dirancang.
2. **Menghindari auto-provision buta** — risiko yang saya tandai (siapa pun dengan akun IdP bisa masuk gratis) **hilang**, karena owner tetap harus melewati form company + pipeline onboarding yang sama dengan register normal.
3. **Menghindari UX "ditolak"** untuk owner baru — user tidak melihat error, dia melihat form register yang sudah setengah terisi.

**Namun ada 3 hal yang belum tertutup dan harus diputuskan:**

| # | Celah | Kenapa penting |
|---|---|---|
| **C-1** | **Owner baru: apakah tetap harus bayar sebelum bisa dipakai?** | Register SatuInbox = non-custom self-serve → gerbang berikutnya subscription (P5). Jadi owner SSO baru tetap harus subscribe. **Perlu konfirmasi ini yang diinginkan**, karena artinya "login SSO" tidak otomatis memberi akses produk |
| **C-2** | **Member yang belum di-invite: TOLAK itu bentuknya apa?** | Ditolak di halaman login SSO, atau diarahkan ke halaman "menunggu invite" yang menjelaskan langkahnya? Pengalaman user beda jauh |
| **C-3** | **Bagaimana SatuInbox tahu user itu member, kalau dia belum pernah ada di SatuInbox?** | Role dari IdP (`role` claim) adalah satu-satunya sumber. Kalau IdP **tidak** mengirim role (E-04), SatuInbox tidak bisa membedakan owner vs member → harus ada perilaku default yang aman |

**Untuk C-3 ini kritis.** P8-N15 sudah mengunci: *"role absen → TOLAK/klarifikasi, jangan auto-owner"*. Jadi kalau E-04 menunjukkan IdP tidak mengirim role, seluruh cabang owner/member **tidak bisa dijalankan**, dan alur PM harus direvisi. **Ini alasan E-04 jadi pertanyaan nomor satu ke tim IdP.**

### 4c. K-05 — Verifikasi: apakah keputusan lama P8 masih bertentangan?

Saya cek ulang isi P8 terhadap keputusan K-04 yang baru. Hasilnya:

| Keputusan P8 | Isi | Status terhadap K-04 |
|---|---|---|
| **D-P8-1** (2026-10-30) | "Lincah = register-only, bukan login" | ⚠️ **BERTENTANGAN** — K-04 membuat SSO jadi jalur login. **Harus di-supersede** |
| **D-P8-6** (2026-11-11) | "Login tetap out-of-scope" | ⚠️ **BERTENTANGAN** — sama, harus di-supersede |
| D-P8-2 | Email IdP dianggap terverifikasi → skip D2 | ✅ **SELARAS** — justru jadi dasar syarat S-1 pada K-03 |
| D-P8-3 | Skema setelah D3 identik P2 | ✅ **SELARAS** — K-04 memakai pipeline ini |
| D-P8-4 | `seller-utama`→owner, `member-seller`→member | ✅ **SELARAS** — persis percabangan K-04 |
| D-P8-5 | Member tanpa tenant owner → TOLAK | ✅ **SELARAS**, dan **memperkuat** cabang member pada K-04 |
| D-P8-7 | Email/role absen = jangan trust buta | ✅ **SELARAS** — jadi dasar celah C-3 |
| D-P8-9 | Member di-provision hanya bila tenant sudah bayar | ✅ **SELARAS** — relevan untuk member yang sudah di-invite |
| P8-N6 | Set password lokal WAJIB di D3 | ⚠️ **PERLU REVISI** — dengan SSO sebagai jalur login, password tidak lagi wajib untuk user SSO. Ini konsekuensi langsung K-03/K-04 |

**Kesimpulan K-05: ya, revisi memang diperlukan, dan cakupannya lebih sempit dari yang saya kira sebelumnya.** Yang berubah cukup:
- **D-P8-1 & D-P8-6** → ditandai *superseded untuk kasus SSO*
- **P8-N6** → password lokal jadi *opsional* untuk user yang punya identitas SSO (tetap wajib untuk jalur email manual)
- Sisanya (**D-P8-2/3/4/5/7/9**) **tetap berlaku** dan justru jadi pondasi K-04

**Bentuk realisasinya (rekomendasi):** jangan ubah isi P8 secara destruktif. Tambah PRD baru `P11-sso-federated-login.md` yang menunjuk P8, lalu di P8 tambahkan satu baris governance di header: *"Untuk jalur login via SSO, lihat P11 — D-P8-1/D-P8-6 di-supersede, P8-N6 dilonggarkan."* Dengan begitu seorang engineer yang membaca P8 tidak akan salah paham.

### Fase 1 — Fondasi tanpa protokol (bisa jalan sekarang, ~4-5 hari)

| ID | Deliverable | File yang disentuh | Selesai bila |
|---|---|---|---|
| F-0 | **Login via dev IdP** — buktikan E-01/E-04/E-05 dengan login manual sekali ke IdP | — | Dapat id token sample + daftar klaim nyata (bukan asumsi) |
| F-1 | Audit jalur "user punya password" | baca: `local.strategy.ts`, `app.service.ts`, `app.controller.ts` (change/reset/generate-password), FE `useLoginForm` | Ada dokumen daftar titik + klasifikasi "wajib password" vs "boleh tanpa" |
| F-2 | Model `AuthIdentity` (provider + externalId) | schema baru `auth-identity.schema.ts`, migration | Migration jalan di dev, `Auth` existing **tidak** berubah strukturnya |
| F-3 | Session attribution | `session.schema.ts` +2 prop (`loginMethod`, `idpId`) | Session password lama tetap valid; session baru mencatat `loginMethod='password'` |
| F-4 | `SsoConfig` — **satu config global/env, bukan per-tenant** (karena consumer) | config env + service pembaca | Config dari env, tidak ada UI, tidak ada tabel per-tenant |
| F-5 | Mock IdP harness | script mock OIDC issuer + JWKS | Mock bisa melayani `/.well-known/openid-configuration` + token |

**Perubahan F-4 vs plan awal:** karena SatuInbox consumer, **tidak perlu tabel `SsoConfig` per tenant** maupun UI pengaturan IdP. Ini memotong Fase 3 dari ~80-96 jam menjadi jauh lebih kecil.

**Kenapa F-1..F-5 aman dikerjakan sebelum E-01 final:** semuanya menerima **nilai** `provider`, bukan mengunci perilaku protokol. Kalau IdP ternyata SAML-only, F-2 cukup menambah enum `'saml'`; F-3/F-5 tidak terpengaruh.

### Fase 2 — Integrasi nyata, 1 environment pilot (8-12 Des, **syarat: E-01 & E-04 diterima ≤ 8 Des**)

| Deliverable | Definition of Done |
|---|---|
| Route `GET /api/auth/sso/authorize` + `POST /api/auth/sso/callback` | Redirect ke IdP, callback menerima code, tukar token, verifikasi signature/`aud`/`iss`/`exp`/nonce |
| `SsoStrategy` (OIDC) | Verify → resolve `AuthIdentity` → jalankan **gate login yang sama** (`isActive`, `emailVerified`, lockout) |
| Session creation via SSO | Session tercatat `loginMethod='sso'`, revocable lewat `session.service.ts` existing |
| Login end-to-end dev | User pilot login SSO berhasil, `/api/auth/me` mengembalikan user yang benar |
| Negative test minimum | token expired, signature invalid, `aud` salah, replay nonce → **semua ditolak** |

**Yang TIDAK dikerjakan di Fase 2 (jujur):** UI tombol SSO di login page (baru setelah flow stabil), SAML, multi-IdP, auto-provision.

### Fase 3 & 4 — Geser Januari

- Fase 3: tombol SSO di login page + UX error (IdP down, akun tidak ditemukan) + audit log + regression penuh jalur password. **Tanpa** IdP config editor — itu tidak diperlukan di model consumer.
- Fase 4: SAML (hanya bila IdP menambah dukungan yang diminta customer).

---

## 5. Peta File yang Akan Disentuh

| Layer | File | Perubahan |
|---|---|---|
| Schema BE | `apps/auth-service/src/app/schemas/auth.schema.ts` | `password` required → false (bersyarat), atau tidak disentuh + tabel identity |
| Schema BE (baru) | `apps/auth-service/src/app/schemas/auth-identity.schema.ts` | `userId`, `provider`, `externalId`, `idpConfigId`, `lastLoginAt` |
| Schema BE (baru) | `apps/auth-service/src/app/schemas/sso-config.schema.ts` | per-tenant: `companyId`, `organizationId`, `protocol`, `discoveryUrl`, `clientId`, `clientSecretRef`, `allowedDomains[]`, `isActive` |
| Schema BE | `apps/auth-service/src/app/schemas/session.schema.ts` | +`loginMethod`, +`idpId` |
| Strategy BE (baru) | `apps/auth-service/src/app/strategies/sso.strategy.ts` | OIDC verify + identity resolve |
| Strategy BE | `apps/auth-service/src/app/strategies/local.strategy.ts` | ekstrak gate ke service reusable (**refactor minimal, no behavior change**) |
| Service BE | `apps/auth-service/src/app/services/session.service.ts` | terima `loginMethod` di create |
| Gateway | `apps/api-gateway/src/app/auth/auth.controller.ts` | +2 route SSO (Fase 2 saja) |
| Gateway | `apps/api-gateway/src/app/auth/dtos/*` | +`sso-callback.dto.ts` |
| FE | `apps/omnichannel/app/api/auth/[...nextauth]/authOption.ts` | tambah provider (Fase 3), **Credentials tetap** |
| Deps BE | `package.json` | `openid-client` (+`jose` bila perlu) — **hanya setelah K-01** |

---

## 6. Risiko & Mitigasi

| # | Risiko | Tingkat | Mitigasi |
|---|---|---|---|
| R-1 | **Auto-link by email → account takeover** | **KRITIS** | Kunci = `sub`; auto-link hanya bila email lokal sudah `emailVerified`; opsional wajib konfirmasi password sekali |
| R-2 | Session SSO tidak revocable | Tinggi | Wajib lewat `session.service.ts` existing, bukan JWT stateless baru |
| R-3 | Owner ceiling (P3) ditembus via auto-provision | Tinggi | K-04 pre-invite fase 1 |
| R-4 | Subscription gate terlewati | Tinggi | Verifikasi gate di branch implementasi (**gate tidak terlihat di `v2.8.4` lokal**) sebelum menambah route |
| R-5 | SAML/OIDC sign/verify salah | Tinggi | Pakai library matang, jangan parse sendiri; negative test wajib |
| R-6 | Regression jalur password | Sedang | Gate di-refactor **tanpa** ubah perilaku + regression test jalur password existing |
| R-7 | Secret IdP tersimpan plaintext | Sedang | Simpan referensi ke secret manager/env, bukan plaintext di DB |
| R-8 | Scope melebar ke SAML + OIDC sekaligus | Sedang | Satu protokol fase 1, tegas |

---

## 7. Estimasi (hour-based, konsisten dengan konvensi OP)

Direvisi ke bawah setelah konfirmasi model **consumer** (tidak membangun IdP, tidak ada UI config per tenant):

| Fase | Estimasi | Catatan |
|---|---|---|
| Fase 0 (E-01..E-09 dari tim IdP + login dev IdP) | **~4-8 jam** | Blocker eksternal, bukan effort kita |
| Fase 1 (F-0..F-5) | **~32-40 jam** (4-5 hari) | Bisa Desember |
| Fase 2 (integrasi OIDC 1 environment pilot) | **~40-56 jam** (5-7 hari) | Bergantung E-01/E-04 ≤ 8 Des |
| Fase 3 (tombol login + UX error + audit + regression) | **~40-48 jam** (5-6 hari) | Januari |
| Fase 4 (SAML — hanya bila IdP menyediakan) | **~40-60 jam** (5-7 hari) | Opsional, permintaan customer |
| **Total sampai GA 1 protokol (OIDC consumer)** | **~116-152 jam** (15-19 hari) | Turun dari 160-200 jam versi provider |

> Penurunan terbesar datang dari hilangnya IdP config UI per tenant (~80-96 jam → 0). Angka tetap **estimasi analis berbasis kompleksitas komponen**, bukan hitung otomatis LOC; verifikasi engineering sebelum masuk komitmen.

---

## 8. Definition of Done per Level

| Level | Arti | Bukti |
|---|---|---|
| **Fondasi selesai** | F-1..F-5 merged, migrasi jalan, 0 perilaku berubah | `npm run test` auth-service hijau, regression jalur password lulus |
| **Spike berhasil** | 1 user 1 tenant login via SSO di lokal, 4 negative test ditolak | Log + test file, bukan screenshot |
| **GA (siap prod)** | Config UI, provisioning, audit, multi-tenant, regression penuh, ops runbook | Belum tercapai Desember |

---

## 9. Hal yang Tidak Saya Klaim

- Tidak ada klaim bahwa SSO "sudah sebagian ada" — nol kode SSO di BE dan FE.
- Tidak ada klaim gate subscription ada di branch lokal; gate diverifikasi di `origin/integration/full-test` saja, dan itu **bukan** bukti runtime.
- Tidak ada klaim perilaku dev/prod; semua temuan berbasis kode statis.
- Estimasi jam tidak diverifikasi oleh engineering.

---

## 10. Next Action

1. **Minta kontrak IdP (E-01..E-09)** ke tim yang sedang membangun SSO. Prioritaskan **E-01 (protokol)**, **E-04 (klaim)**, **E-05 (stabilitas `sub`)**.
2. PM jawab **K-02..K-05** (cakupan tenant, kunci identitas, provisioning, revisi P8).
3. Saya buat PRD `P11-sso-federated-login.md` + TRD setelah E-01/E-04 final.
4. Fase 1 (F-0..F-5) bisa mulai **sekarang** — F-0 (login dev IdP) bahkan sebelum kontrak lengkap, cukup untuk memastikan asumsi klaim.
5. WP OpenProject dibuat setelah brief + PRD lolos Reviewer Gate A (governance non-bypassable).

## 11. Ringkasan Perubahan Plan (v1.0 → v1.1, 2026-12-02)

| Item | v1.0 (asumsi provider) | v1.1 (consumer, dikonfirmasi PM) |
|---|---|---|
| K-01 protokol | pilih sendiri | **ikut IdP** (E-01) |
| K-02 | IdP partner vs per-tenant | **cakupan tenant** (semua vs allowlist) |
| F-4 | tabel `SsoConfig` per tenant | **config env global** |
| Fase 3 | IdP config UI (~80-96 jam) | tombol login + UX + audit (~40-48 jam) |
| Blocker | 4 keputusan internal | **kontrak IdP** + revisi P8 |
| Keputusan baru | — | **K-05 revisi P8** (D-P8-1/D-P8-6 superseded untuk SSO) |
| Total GA | ~160-200 jam | **~116-152 jam** |
