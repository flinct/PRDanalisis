# As-Built Security Audit: New User Register Flow (repo `v2.7.0`)

> **Assessment Type:** Security audit as-built (code-verified) — register endpoint
> **Owner:** Analyst (PM: Dany Christian) — Eng Lead: Naftal Yunior
> **Source Input:** User request (chat, 2026-10-28): "cek flow new user register, research soal flow, security."
> **Artifact Path:** `Assessments/audit/detail-auth/register-flow-security-deepdive.md`
> **Version:** `v1.1` | **Previous:** `v1.0` (dirampingkan 2026-10-28: bagian flow-design & research konversi dipindah ke `register-flow-new-design.md`)
> **Scope:** HANYA kondisi **as-built** (repo) register company-owner + temuan security code-verified. Desain flow BARU (email-first), carry-over, ancaman email-first, research konversi -> **`register-flow-new-design.md`**. Invited-member & login -> `session-lifecycle-review-asbuilt.md` + Track K.
> **Evidence base:** BE `omnichannel-satuinbox-be` (branch `v2.7.0`, commit `3e2d9bc1`) — **code-verified**. Research security: OWASP Email Validation CS, OWASP Bot Management CS.
> **Tanggal:** 2026-10-28 | **Status:** Draft
>
> **File ini = sumber temuan RG-01..07 (evidence).** Flow register BARU yang mengadaptasi kontrol valid + menutup RG = `register-flow-new-design.md` (NT5/6/7 di sana = RG-01/02/06 di sini).

---

## 1. As-Built Register Flow (code-verified)

### 1.1 Alur

```mermaid
flowchart TD
    A["POST /auth/register (RegisterDto: fullName, email, username, phone, password)"] --> B["@Throttle guard"]
    B --> C["Validasi DTO: strong-password, format fullName/username, IsEmail"]
    C --> D["Cek duplikat: email -> username -> phone (3 query terpisah)"]
    D -->|ada| E["GrpcConflictException (field-spesifik)"]
    D -->|unik| F["Hash password BCRYPT rounds=12"]
    F --> G["generateSecureToken (randomBytes hex) + expiry"]
    G --> H["Buat auth record: emailVerified=false, token+expiry, capture ipAddress+userAgent"]
    H --> I["Kirim email verifikasi (link token)"]
    I --> J["User klik link -> /auth/validate-email?token -> emailVerified=true"]
    J --> K["Login enforced: local.strategy reject bila !emailVerified"]
```

> Catatan: flow as-built = **5 field sekaligus**. Flow target BARU = email-first (bukan ini) -> `register-flow-new-design.md`.

### 1.2 Field & validasi (`RegisterDto`, `register.dto.ts`)

| Field | Aturan | Bukti |
|---|---|---|
| `fullName` | wajib, 3-35 char, regex `^[a-zA-Z\s'-]+$` | `register.dto.ts` + `DEFAULT_MIN/MAX_FULLNAME=3/35` |
| `email` | wajib, `@IsEmail` | — |
| `username` | wajib, 3-30, regex `^[a-zA-Z0-9_.]+$` | `DEFAULT_MIN/MAX_USERNAME=3/30` |
| `phone` | wajib, string (TANPA validasi format) | `@IsString()` saja — tak ada regex nomor |
| `password` | wajib, 8-128, `StrongPasswordValidator` (lower+upper+digit+special) | `strong-password.validation.ts`, `DEFAULT_MIN/MAX_PASSWORD=8/128` |

### 1.3 Security controls yang SUDAH BENAR (jangan diutak-atik — ini juga carry-over ke flow baru)

| Kontrol | Detail | Bukti |
|---|---|---|
| **Password hashing** | BCRYPT rounds **12** (kuat). Argon2 tersedia (memoryCost 65536, timeCost 3). | `security.constants.ts:21-25`, `hashing.service.ts` |
| **Strong password** | wajib lower+upper+digit+special, 8-128 char | `strong-password.validation.ts` |
| **Email verify token** | `crypto.randomBytes` -> hex (secure), time-limited, tak aktif sebelum verified | `token.service.ts:93-103` |
| **Email verify enforced** | login ditolak bila `!emailVerified` | `local.strategy.ts` (Track K) |
| **Throttle** | `@Throttle` pada endpoint register + seluruh auth | `auth.controller.ts:139` |
| **Audit trail** | `ipAddress` + `userAgent` dicatat saat register | `auth.controller.ts:145-151` |
| **Duplicate guard** | cek email + username + phone sebelum create | `app.service.ts:519-546` |

---

## 2. Temuan Security (gap vs OWASP) — RG-01..07

| ID | Temuan | Severity | Bukti | Referensi OWASP |
|---|---|---|---|---|
| **RG-01** | **Email/phone enumeration.** Duplicate check melempar error **field-spesifik** ("email exists" / "username exists" / "phone exists") -> attacker enumerate email & nomor HP terdaftar via endpoint register. | **P1** | `app.service.ts:519-546` (3 `GrpcConflictException` berbeda per field) | Email Validation CS — "Anti-Enumeration"; CWE-204 |
| **RG-02** | **Rate-limit jauh lebih longgar dari dokumentasi.** Komentar `// 5 attempts per minute`, tapi `DEFAULT_RATE_LIMIT_MAX = 100` (100/menit). Register bisa di-hit 100x/menit per IP -> bot signup / enumeration (perparah RG-01). | **P1** | `constants:44` `DEFAULT_RATE_LIMIT_MAX=100`, `TTL=60000`; komentar `auth.controller.ts:139` salah | Bot Management CS — "Signup OAT-019: velocity limits" |
| **RG-03** | **Tidak ada CAPTCHA / anti-bot** di register. Hanya throttle IP (mudah di-bypass IP rotation). | **P2** | `grep captcha/recaptcha/hcaptcha` = 0 hit di auth | Bot Management CS — layered defense (CAPTCHA risk-based) |
| **RG-04** | **Tidak ada blokir disposable email.** Email apa pun valid-format diterima -> akun sampah / bypass. | **P2** | tak ada daftar domain disposable | Email Validation CS — "Temporary Email Abuse" |
| **RG-05** | **Phone tanpa validasi format.** `@IsString()` saja -> nomor sampah/invalid tersimpan, tetap di-enumerate (RG-01). | **P2** | `register.dto.ts` phone `@IsString()` | — |
| **RG-06** | **Email TIDAK dinormalisasi — CONFIRMED.** Schema `user.email` `@Prop` tanpa `lowercase:true` (hanya `unique+sparse`); DTO tanpa `@Transform` lowercase; `getUserByEmail` query mentah. -> `User@X.com` != `user@x.com` (unique index case-sensitive) = **dua akun berbeda** -> akun duplikat + konfusi identitas + **bypass duplicate-check**. | **P1** | `user.schema.ts:137-142`, `user.service.ts:58-60`, `register.dto.ts` | Email Validation CS — "Email Canonicalization" |
| **RG-07** | **Token verify effectively single-use, TAPI tak dihapus — CONFIRMED (nuanced).** Reuse DICEGAH: `validateEmailToken` query `emailVerified:false` -> token tak dipakai 2x. TAPI `emailVerificationToken` **tak pernah di-`$unset`** setelah verify (owner `:173-179` & member `:702-710` cuma set emailVerified + unset `expiry`) -> token plaintext nyangkut permanen di DB. Bukan reuse-risk; **data hygiene**. | **P3** | `app.service.ts:641-645` (guard), `:173-179`, `:702-710` | Email Validation CS — "tokens single-use" (terpenuhi efektif) |

> **Catatan positif vs Track K:** register as-built lebih baik dari banyak temuan Track K — hashing kuat, token secure, verify enforced. Gap utama = **enumeration (RG-01) + rate-limit longgar (RG-02) + email tak dinormalisasi (RG-06)**, saling memperparah.

---

## 3. Referensi security (OWASP) — dasar temuan RG

### 3.1 Email verification token (OWASP Email Validation CS)
- Token **cryptographically random, single-use, time-limited**; **jangan aktifkan akun sebelum verified**; jangan log token/URL penuh; mask email di log (`j***@example.com`).
- As-built: token secure OK (RG-07 reuse aman, hygiene kurang).

### 3.2 Anti-enumeration (OWASP)
- **Respons konsisten** untuk semua kasus (ada/tidak ada akun) — jangan bocorkan field bentrok.
- Pola aman signup: **pesan generik** ("Jika email valid, kami kirim link verifikasi") + **email berbeda** ke alamat terdaftar. Hindari **timing discrepancy**.
- As-built: GAGAL - bocor (RG-01).

### 3.3 Anti-bot (OWASP Bot Management, OAT-019 Account Creation)
- **Layered defense 3 lapis:** email verification (ADA) + **velocity/rate-limit ketat** (RG-02 longgar) + **risk-based CAPTCHA** (RG-03 tak ada).
- **Disposable email** (RG-04): prefer risk-based, bukan blokir keras.

### 3.4 Email canonicalization (OWASP)
- Normalisasi domain lowercase; simpan original + canonical; policy konsisten lintas register/login/reset. As-built: GAGAL (RG-06).

> Research **flow-design & konversi** (field reduction, verify-gate drop-off, social login) **dipindah** ke `register-flow-new-design.md` section 4 — di sana relevan dengan desain target.

---

## 4. Rekomendasi (security-only, as-built)

| # | Aksi | Prioritas | Effort |
|---|---|---|---|
| R1 | **Tutup enumeration (RG-01):** respons generik di register + email berbeda untuk alamat terdaftar. Jangan ungkap field bentrok. | **P1** | S |
| R2 | **Perbaiki rate-limit (RG-02):** limit register khusus (5-10/menit/IP, bukan 100). Perbaiki komentar menyesatkan. | **P1** | S |
| R3 | **Normalisasi email (RG-06):** `lowercase:true`+trim di schema, `@Transform(toLowerCase)` di DTO, normalisasi di `getUserByEmail`. Konsisten lintas register/login/reset. **Migrasi:** merge akun existing bentrok case. | **P1** | S-M |
| R4 | **CAPTCHA risk-based (RG-03)** di register (hCaptcha/Turnstile) saat velocity tinggi. | **P2** | M |
| R5 | **Token hygiene (RG-07):** `$unset emailVerificationToken` setelah verify. Low-risk cleanup. | **P3** | S |
| R6 | **Disposable email (RG-04)** + **phone format E.164 (RG-05).** | **P3** | S-M |

> Rekomendasi **flow-design** (email-first, carry-over, Google SSO, token binding) -> `register-flow-new-design.md` section 5.

---

## 5. Open Questions (security)

1. **Enumeration fix (R1)** — ubah respons jadi generik meski UX "email sudah terdaftar" hilang dari form? Rekomendasi: generik + email terpisah.
2. **Rate-limit angka** final register (5/10/15 per menit per IP)?
3. **CAPTCHA** — adopsi sekarang atau tunggu bukti abuse?
4. **Normalisasi email (R3)** — termasuk migrasi merge akun existing bentrok case?

---

## 6. Next Step (governance)

- Konfirmasi RG-01, RG-02, RG-06 ke Eng Lead (P1 security — aktif di produksi).
- Jawab Open Questions section 5 (PM: Dany).
- Fold RG-01..07 ke register Track K bila diputuskan (jangan fold unprompted).
- Reviewer Gate A -> PRD v0 (digabung dengan `register-flow-new-design.md`).
