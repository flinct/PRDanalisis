# PRD Lite — P2 New Register (Owner, Email-First)

> **PRD Mode:** Lite | **Phase:** P2 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P2-new-register-email-first.md`  
> **Version:** `v0.2` (Draft — PRE-BRIEF)  
> **Changelog:** v0.2 (2026-11-09) — Sync TRD→PRD: route subscription = `/settings/subscriptions/*` (OQ-6, PM 2026-11-09), menggantikan `/subscription`. Lihat `CHANGELOG-sync-2026-11-09.md`.  
> **Source:** `Assessments/audit/detail-auth/register-flow-new-design.md` §1-§6 · `auth-subscription-new-flow-phase-review.md` §3 · `auth-subscription-impact-blast-radius.md` §1 P2  
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; FE `data-cy`; canvas `auth.pen` (D1/D2/D3)  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice

Sama seperti P1: **PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

Ubah register owner dari **1-step 5-field** menjadi **email-first 2-step**: email → verifikasi → set credential + profil. Tujuan: kurangi friksi signup, hilangkan password sebelum email terbukti, cegah pre-account-takeover.

**Blocker utama (B1):** endpoint set-credential owner email-first **belum ada** (grep `complete-registration`/`set-credential` = 0 hit) — desain D3 lengkap, tapi submit belum punya tujuan.

**Kabar baik (code-verified 2026-10-29):** pola yang dibutuhkan B1 **sudah ada untuk member** — `validateMemberOnboarding(token, credentials)` (`app.service.ts:184`) set-credential via email token. B1 = **adaptasi pola ini untuk owner**, bukan bangun dari nol (effort lebih kecil).

### Temuan arsitektur yang membentuk scope (code-verified)

- `register()` (`app.service.ts:153`) saat ini **hanya `createUser` + `createAuthRecord`** — **TIDAK buat company inline**. Company dibuat di langkah onboarding terpisah → pada flow baru, pembuatan company tetap di D3/complete, bukan di step-1 email.
- `validateAndUpdateEmailToken` (`app.service.ts:172`) saat verify set `auth.expiry = undefined` → **mekanisme pending(TTL)→permanent sudah ada**, tinggal dipakai owner email-first.
- Approval = **manual admin**: `PATCH /company/:id/approve` (`company.controller.ts:126`) → emit `COMPANY_APPROVE` → set `APPROVED` (`app.controller.ts:549-555`). X1 non-custom = **skip langkah manual admin ini** untuk non-custom.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Register step-1 = **email only** (D1).
2. Verifikasi email = **gate** antar step (D2), bukan gate login saja.
3. Step-3 **Lengkapi Profil** (D3): username, password, nama usaha, jenis usaha → aktifkan akun + company.
4. Non-custom **self-serve**: lewati `waiting_approval` (X1/D9), langsung ke halaman subscription.
5. Tutup gap keamanan email-first: enumeration, rate-limit, normalisasi email, token binding.

### 1.2 Non-Tujuan

- Tidak mengubah flow register member (P3).
- Tidak mengubah subscription/pembayaran (P4).
- Tidak menambah verifikasi phone/OTP (out-of-scope).

---

## 2. Requirement

### 2.1 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P2-N1 (B1/R-1)** | **Endpoint set-credential email-first**: `POST /auth/complete-registration` (token + username + password + nama usaha + jenis usaha) → buat user aktif + company. Token = verifikasi email yang sudah diklaim. **CODE-VERIFIED:** endpoint owner belum ada (0 hit); **adaptasi `validateMemberOnboarding` (`app.service.ts:184`)** yang sudah lakukan set-credential-via-token untuk member. Company dibuat di sini (register step-1 tidak buat company — `app.service.ts:153`). | **P0** | D3 submit berhasil membuat akun aktif + company; token invalid/expired ditolak |
| **P2-N2 (R-2)** | **Split `RegisterDto`**: step-1 = email only. `fullName`/`phone` dibuang dari register (dipindah/dibuang sesuai OQ). **CODE-VERIFIED:** `RegisterDto` (`register.dto.ts:25-55`) masih 5-field (fullName+email+username+phone+password) — breaking change. | P1 | POST /auth/register hanya butuh email; tidak ada fullName/phone |
| **P2-N3 (R-3/RG-01)** | **Anti-enumeration**: respons generik ("link dikirim bila email valid") + email berbeda ke alamat terdaftar | P1 | Email belum/ sudah terdaftar → respons identik |
| **P2-N4 (R-3/RG-02)** | **Rate-limit ketat** register + resend (5-10/menit/IP); resend khusus 1/60s + maks 5/jam/email | P1 | Spam register/resend terblokir |
| **P2-N5 (R-3/RG-06 + X7)** | **Normalisasi email** (lowercase+trim) di DTO+schema+query + **migrasi data existing** (4 langkah, dry-run) | P1 | `User@X.com` == `user@x.com`; tidak ada duplikat case |
| **P2-N6 (R-4/NT4)** | **Token binding** ke pending identity (bukan string-match generic) | P1 | Token flow A tidak valid di flow B |
| **P2-N7 (R-4/NT1)** | **Pending identity non-usable** sebelum verif (no login/settings/2FA) + TTL auto-expire (reuse `expiry`+TTL index existing) | P1 | Pending tidak punya surface akses; auto-terhapus setelah TTL |
| **P2-N8 (R-5)** | **Field `jenis usaha`**: enum 18 kategori + `businessCategoryOther` (conditional free-text) + nama usaha di D3. **CODE-VERIFIED:** `businessCategory` = **0 hit** di BE → field benar-benar baru (bukan reuse), butuh tambah schema + DTO + enum. | P2 | D3 simpan jenis usaha; Other → free-text |
| **P2-N9 (X1/D9)** | **Non-custom self-serve**: skip `waiting_approval` → setelah set-credential langsung `approved`/aktif → halaman subscription. **Custom (KYB) tetap approval.** **CODE-VERIFIED:** saat create company, owner di-set `WAITING_APPROVAL` di **auth.schema:103-107 DAN session.schema:96-100** (`app.controller.ts:504-510`) → `WAITING_APPROVAL→APPROVED` hanya via **manual admin** `PATCH /company/:id/approve` (`company.controller.ts:126`). Non-custom = skip langkah manual admin ini (set langsung APPROVED/aktif). | **HIGH** | Register non-custom → tidak masuk waiting_approval; custom → tetap |
| **P2-N10 (X5)** | **CAPTCHA hook** (risk-based, wire-now-enable-on-abuse) di register + resend | MED | Hook tersedia; aktif saat sinyal abuse |
| **P2-N11 (N7)** | **Jangan auto-login** dari link verifikasi — klik link → buka form D3 (set credential), bukan sesi instan | P1 (pertahankan by-design) | Klik link → form, bukan dashboard |

### 2.2 Yang DIPERTAHANKAN (protected)

| # | Perilaku | Bukti |
|---|---|---|
| R2-1 | BCRYPT rounds 12 | `security.constants.ts:25` |
| R2-2 | StrongPasswordValidator (lower+upper+digit+special, 8-128) | `strong-password.validation.ts` |
| R2-3 | Verif token 48 jam (bukan 30m — itu reset) | `EMAIL_TOKEN_EXPIRY_MINUTES` |
| R2-4 | Pending TTL cleanup (`expiry` + TTL index) | `auth.schema.ts:144-149` |
| R2-5 | Approval gate untuk **custom/KYB** — jangan dihapus oleh X1 | `app.controller.ts:504-582` |

### 2.3 Keputusan Locked

| ID | Keputusan | Tanggal | Bukti/konteks |
|---|---|---|---|
| **D-P2-1 (X1 / OQ-P2-1)** | **Non-custom skip approval TOTAL** — setelah set-credential (P2-N1), langsung set `OnboardingStatusEnum.APPROVED` di auth+session, tanpa `WAITING_APPROVAL`, tanpa manual admin, tanpa layar waiting. | 2026-10-29 (PM Dany) | **Aman karena P5:** non-custom APPROVED **tetap ter-gate subscription** — "hanya bisa login, lalu di-force /settings/subscriptions/*; belum bayar = tidak masuk app" (user verbatim; OQ-6 PM 2026-11-09). KYC legal (NIB/NPWP/NIK) sudah `@IsOptional` (`register-company.dto.ts:15-42`) → tidak ada dokumen keras yang hilang. |

**Konsekuensi implementasi D-P2-1:**

- **BE:** P2-N1 complete-registration set `APPROVED` langsung untuk non-custom (bukan `WAITING_APPROVAL`). Custom tetap `WAITING_APPROVAL` → manual admin (P6).
- **FE:** `proxy.ts:406-415` gate onboarding **otomatis lolos** untuk non-custom (status sudah `APPROVED`) → tidak ada redirect ke `/onboarding`. Gerbang berikutnya = **P5 subscription redirect** (`/settings/subscriptions/*`, OQ-6 PM 2026-11-09).
- **Rantai gate baru non-custom:** set-credential → `APPROVED` (lolos onboarding gate) → **P5 force `/settings/subscriptions/*`** (OQ-6 PM 2026-11-09) → bayar → masuk app. Onboarding gate dilepas, subscription gate menggantikan.

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["D1 Register — email only"] --> B["POST /auth/register (email)"]
    B --> C["Pending identity + secure token + expiry(TTL)"]
    C --> D["Kirim link verifikasi (48 jam)"]
    D --> E["D2 Cek email (+ resend throttled)"]
    E --> F["Klik link → token valid?"]
    F -->|tidak| G["Error state → kirim ulang"]
    F -->|ya| H["D3 Lengkapi Profil<br/>username + password + nama usaha + jenis usaha"]
    H --> I["POST /auth/complete-registration (P2-N1)"]
    I --> J{"Non-custom?"}
    J -->|ya| K["Akun aktif + company → Pilih Paket (P4)"]
    J -->|tidak (custom)| L["waiting_approval → P6 KYB"]
```

> **State onboarding (code-verified, `OnboardingStatusEnum` `libs/common/.../enums/index.ts:533-535`):** `ONBOARDING` (default `auth.schema:103`/`session.schema:96`) → `WAITING_APPROVAL` (saat company dibuat, `app.controller.ts:504-510`) → `APPROVED` (manual admin `PATCH /company/:id/approve`) / `REJECTED`.  
>  
> **Perubahan P2-N9 untuk non-custom:** potong transisi `WAITING_APPROVAL → (manual admin)` → set langsung ke `APPROVED`/aktif setelah set-credential. Dua tempat harus konsisten (auth + session) karena keduanya menulis status → masuk JWT → `proxy.ts`. **Custom tetap lewat jalur manual admin (P6).**

---

## 4. Data & Validation

### 4.1 Field baru

- `company.businessCategory` — enum 18 (Agriculture, BioTech, Construction, Education, Energy, F&B, Healthcare, Hospitality, Insurance, Logistics, Manufacturing, Media, Real Estate, Retail, SaaS, Technology, Telecommunications, Transportation).
- `company.businessCategoryOther` — string, wajib bila `businessCategory = OTHER`.

### 4.2 Validation

- Email: `@IsEmail` + normalisasi lowercase+trim (P2-N5).
- Username: `^[a-zA-Z0-9_.]+$`, min/max existing, uniqueness check di complete-registration.
- Password: StrongPasswordValidator (existing).
- Token: single-use, 48 jam, bound ke pending identity.

### 4.3 Migrasi (P2-N5) — **WAJIB berurutan, jangan 1-shot**

1. Deploy normalisasi forward-fix.
2. Audit script: group `toLower(email)` → bucket >1 = collide.
3. Resolusi konflik **manual** (bukan auto-merge); cek owner-ceiling + company binding dulu.
4. Normalisasi existing + unique index case-insensitive (collation `strength:2`).
- **Prasyarat:** dry-run + backup. Menyentuh identitas → risiko tertinggi.

---

## 5. Permission / RBAC

- Register = publik (tidak butuh auth).
- Complete-registration = publik + token.
- Tidak ada permission baru.
- **Catatan:** role owner di-assign saat company dibuat (reuse `company-roles-created` event); owner-ceiling berlaku penuh (lihat P3).

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| **B1 endpoint set-credential** | Blocker utama — P2 tak bisa ship tanpa ini | **BELUM ADA** |
| **P5 Gating** | Setelah register, akun tanpa subscription → harus di-force ke /settings/subscriptions/* | P5 belum dibangun |
| **X7 migrasi email** | Normalisasi + migrasi wajib sebelum unique index | Belum |
| **Naming/harga paket** | D3 → Pilih Paket (D4) butuh paket final | Belum lock |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P3 Member | Konsistensi fullName/kredensial (OQ) |
| P4 Subscribe | Register berakhir di halaman paket |
| P5 Gating | Non-custom tanpa approval → gating via subscription |
| P6 Custom | Jalur custom dari register = waiting_approval |

### 6.3 Cross-cutting (HIGH)

- **X1 (P2-N9)** = behavior-change: `OnboardingStatusEnum` ditulis ke `auth.schema:103-107` **dan** `session.schema:96-100` → JWT → `proxy.ts:406` → `useLoginForm.ts:38`. Ubah = ripple ke SEMUA route.
- **X7 (P2-N5)** = satu-satunya yang menyentuh **data existing** bertipe identitas.
- **Mobile**: RegisterDto breaking split → mobile register ikut berubah.

---

## 7. Impact Area (ringkas — detail impact doc §1 P2)

| Dimensi | Nilai |
|---|---|
| Service | auth-service (register/complete), company-service (create+jenis usaha), api-gateway (DTO, proxy) |
| Shared behavior | **YA** — `OnboardingStatusEnum` → session → JWT → proxy semua route (X1) |
| Data/migration | **YA** — email normalisasi migrasi (X7) + schema `businessCategory` |
| API | `RegisterDto` breaking split; endpoint baru complete-registration; resend |
| RBAC | owner role assign saat create company |
| Regression | Semua register path; onboarding gate; mobile register |
| Cross-phase | X1 (P5), X7, P3 konsistensi, P4 paket |

**Verdict impact: HIGH-RIPPLE** (X1 + X7 + breaking DTO).

---

## 8. Acceptance Criteria

1. Register hanya email; tidak minta fullName/phone/password.
2. Email terdaftar vs belum → respons identik; email ke alamat terdaftar memberitahu.
3. Klik link → form D3 (bukan auto-login).
4. D3 submit → akun aktif + company + jenis usaha tersimpan.
5. **Non-custom tidak masuk waiting_approval**; custom masuk.
6. `User@X.com` == `user@x.com` (tidak buat 2 akun).
7. Pending tak terverifikasi auto-terhapus setelah TTL.
8. Token flow A tidak valid di flow B (binding).
9. Resend terbatas 1/60s + 5/jam/email.

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| ~~OQ-P2-1 (X1/Open-Q#3)~~ **RESOLVED** | Non-custom tanpa approval & tanpa KYC legal? | **LOCKED (PM Dany, 2026-10-29): skip approval TOTAL untuk non-custom** → set `APPROVED` langsung setelah set-credential. Lihat **D-P2-1** di §2.3. |
| OQ-P2-2 | `fullName` & `phone` dibuang total atau diminta nanti di settings? | Dibuang dari register; bisa ditambah di profil nanti |
| OQ-P2-3 | Custom (isCustom) dari halaman register ditampilkan atau hanya via upgrade P6? | Hanya via upgrade P6 (konsisten §12 change-intake) |
| OQ-P2-4 | Re-login massal saat migrasi email-normalisasi? | Ya, sekali (release note) |

---

## 10. Out of Scope

Verifikasi phone/OTP, SSO, 2FA, referral, social login.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P2-N1 | R-1/B1 (blocker) |
| P2-N2..N4 | R-2, R-3 (RG-01/02/06) |
| P2-N5 | X7 / O5 |
| P2-N6/N7 | R-4 (NT4/NT1) |
| P2-N8 | R-5 + canvas D3 (jenis usaha 18 enum) |
| P2-N9 | **X1 (D9)** — orchestrator review |
| P2-N10 | X5 / NT6 |
| P2-N11 | N7 / NT2 |
