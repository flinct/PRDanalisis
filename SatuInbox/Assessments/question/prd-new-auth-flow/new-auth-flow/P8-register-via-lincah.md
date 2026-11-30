# PRD Lite — P8 Register via Lincah Account (OAuth, Email-First Reuse)

> **PRD Mode:** Lite | **Phase:** P8 (tambahan di luar 7-phase awal)  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P8-register-via-lincah.md`  
> **Version:** `v0.3` (Draft — PRE-BRIEF)  
> **Changelog:** v0.3 (2026-11-09) — Sync TRD→PRD: route `/settings/subscriptions/*` (OQ-6, PM 2026-11-09). OQ-P8-1 tetap OPEN. v0.2 (2026-11-06) — PM: OQ-P8-1 **NOT CONFIRMED**, tetap OPEN (owner tim Lincah). P8 belum bisa di-freeze  
> **Source:** keputusan user 2026-10-30 (register-by-Lincah) · reuse `P2-new-register-email-first.md` (email-first + non-custom self-serve)  
> **Evidence base:** reuse temuan code-verified P2 (BE `v2.7.0`); Lincah OAuth = **ASSUMED (unverified — belum ada kontrak OAuth)**  
> **Tanggal:** 2026-10-30 | **Status:** Draft

---

## ⚠️ Governance Notice

PRE-BRIEF bypass (konsisten seluruh suite, user 2026-10-29/30). Wajib **Change Intake Brief → Gate A → Freeze** sebelum implementasi.

**Blocker eksternal utama:** kontrak OAuth/SSO Lincah (endpoint authorize/token, scope email, cara verifikasi `email_verified`, client credential) **belum ada** — seluruh P8 bergantung pada ini. Tanpa kontrak Lincah, P8 tidak bisa di-freeze.

---

## 0. Ringkasan

Tambah **jalur register ketiga** di samping register email-first (P2) dan invite member (P3): **"Daftar pakai akun Lincah"**. User owner yang sudah punya akun Lincah menekan tombol di halaman register → redirect OAuth ke Lincah → approve → Lincah balikkan **email terverifikasi** → SatuInbox buat pending identity dari email itu dan **langsung lanjut ke D3 Lengkapi Profil** (skip step verifikasi email D2, karena Lincah sudah memverifikasi email).

**Prinsip inti (keputusan user 2026-10-30):**

1. **Email reuse** — email yang dipakai = email akun Lincah (tidak input email manual lagi).
2. **Email dianggap terverifikasi** — Lincah = IdP tepercaya → **skip D2** → langsung D3.
3. **Login tetap lokal** — Lincah HANYA dipakai untuk register/ambil email. Setelah register, user set **password SatuInbox** dan login pakai **identifier + password lokal** (P1). **Bukan SSO login penuh.**
4. Skema setelah D3 **identik dengan P2** (set credential + nama/jenis usaha → non-custom self-serve → subscription).

### Nilai bisnis

Kurangi friksi signup untuk user yang sudah ada di ekosistem Lincah: tidak perlu ketik email + tidak perlu tunggu/klik link verifikasi. Konversi register naik tanpa membangun ulang money-path atau RBAC (reuse total pipeline P2 dari D3 ke bawah).

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Sediakan tombol **"Daftar dengan Lincah"** di halaman register (D1) di samping jalur email manual.
2. Integrasi **OAuth/SSO Lincah**: redirect → authorize → callback → terima email + flag terverifikasi.
3. Buat **pending identity** dari email Lincah dengan status **email terverifikasi** (skip D2).
4. Arahkan user langsung ke **D3 Lengkapi Profil** (set username + password lokal + nama usaha + jenis usaha), lalu reuse pipeline P2 (complete-registration → non-custom self-serve → subscription).
5. Tutup gap keamanan OAuth: state/PKCE, CSRF, token binding, email-trust boundary, akun duplikat (Lincah vs email manual).

### 1.2 Non-Tujuan

- **Tidak** membuat SSO login (login tetap lokal identifier+password — P1). Lincah bukan jalur login.
- **Tidak** mengubah register member (P3) — invite tetap jalur sendiri.
- **Tidak** mengubah subscription/pembayaran (P4) atau gating (P5).
- **Tidak** menambah social login lain (Google/Facebook) — hanya Lincah.
- **Tidak** sinkronisasi profil berkelanjutan dari Lincah (one-shot ambil email saat register saja).

---

## 2. Requirement

### 2.1 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P8-N1** | **Tombol "Daftar dengan Lincah"** di D1 (halaman register) — di samping form email manual. Klik → mulai OAuth authorize ke Lincah. | **P1** | D1 punya 2 jalur: email manual (P2) + Lincah |
| **P8-N2 (blocker eksternal)** | **Integrasi OAuth Lincah**: endpoint `GET /auth/lincah/authorize` (redirect ke Lincah dgn `state`+PKCE) + `GET /auth/lincah/callback` (tukar `code`→token, ambil email + `email_verified`). **ASSUMED:** kontrak OAuth Lincah belum ada → butuh client_id/secret, authorize URL, token URL, userinfo scope email. | **P0** | Callback berhasil ambil email terverifikasi dari Lincah; `state` mismatch ditolak |
| **P8-N3** | **Trust-verified email**: email dari Lincah dgn `email_verified=true` → buat pending identity **langsung berstatus terverifikasi** (skip D2). Jika Lincah balikkan `email_verified=false` → **fallback ke jalur verifikasi email SatuInbox (D2)** seperti P2 (jangan trust buta). | **P0** | `email_verified=true` → skip D2; `=false` → kirim verifikasi SatuInbox |
| **P8-N4** | **Reuse complete-registration (P2-N1)**: setelah OAuth sukses, arahkan ke **D3** dan submit via `POST /auth/complete-registration` (token pending + username + password + nama usaha + jenis usaha). Pipeline identik P2. | **P0** | D3 submit → akun aktif + company (reuse P2-N1) |
| **P8-N5** | **Dedup lintas-jalur**: email Lincah yang **sudah terdaftar** (via email manual/Lincah sebelumnya) → **jangan buat akun ganda**. Jika sudah ada akun aktif → arahkan ke **login** (bukan register). Jika pending belum selesai → lanjutkan pending itu. | **P1** | Email terdaftar via Lincah → diarahkan login, bukan akun kedua |
| **P8-N6** | **Set password lokal WAJIB di D3** — karena login pasca-register = lokal (P1). Lincah tidak menyimpan kredensial login SatuInbox. | **P1** | D3 wajib isi password; tanpa password tidak bisa submit |
| **P8-N7** | **OAuth security**: `state` anti-CSRF + **PKCE** (code_challenge), callback validasi `state`, token Lincah **tidak disimpan** setelah ambil email (one-shot), scope minimal (email + email_verified saja). | **P1** | CSRF/replay callback ditolak; token Lincah tidak dipersist |
| **P8-N8** | **Normalisasi email (reuse P2-N5/X7)**: email dari Lincah di-lowercase+trim sebelum dedup/simpan, konsisten dgn unique index case-insensitive. | **P1** | Email Lincah `User@X.com` == `user@x.com` existing (tidak duplikat) |
| **P8-N9** | **Error/cancel handling**: user batalkan di layar Lincah, atau Lincah error/timeout → kembali ke D1 dengan state bersih + pesan "Gagal daftar via Lincah, coba lagi atau pakai email". | **P2** | Cancel/error → balik D1, tidak ada pending nyangkut |
| **P8-N10** | **Non-custom self-serve reuse (P2-N9/D-P2-1)**: akun hasil register-via-Lincah = non-custom → skip `waiting_approval`, langsung `APPROVED`, gerbang berikutnya subscription (P5; force ke /settings/subscriptions/*, OQ-6 PM 2026-11-09). | **HIGH** | Register via Lincah → tidak masuk waiting_approval → /settings/subscriptions/* |

### 2.2 Yang DIPERTAHANKAN (protected)

| # | Perilaku | Bukti |
|---|---|---|
| R8-1 | BCRYPT rounds 12 (password lokal) | `security.constants.ts:25` |
| R8-2 | StrongPasswordValidator (password D3) | `strong-password.validation.ts` |
| R8-3 | Pending TTL cleanup (`expiry`+TTL index) | `auth.schema.ts:144-149` |
| R8-4 | Approval gate untuk custom/KYB tidak dihapus | `app.controller.ts:504-582` |
| R8-5 | Login lokal P1 (identifier+password) tidak diubah | `local.strategy.ts:222-231` |

### 2.3 Keputusan Locked

| ID | Keputusan | Tanggal | Konteks |
|---|---|---|---|
| **D-P8-1** | **Lincah = register-only, bukan login.** Login pasca-register tetap lokal (identifier+password). Lincah dipakai one-shot untuk ambil email terverifikasi. | 2026-10-30 (user) | Hindari ketergantungan login runtime ke Lincah; login lokal P1 tidak berubah |
| **D-P8-2** | **Email Lincah dianggap terverifikasi → skip D2** (hanya jika `email_verified=true`). | 2026-10-30 (user) | Lincah = IdP tepercaya; `=false` fallback D2 (P8-N3) — jangan trust buta |
| **D-P8-3** | **Skema setelah D3 identik P2** (set credential + company + non-custom self-serve). P8 hanya mengganti jalur masuk D1→D3. | 2026-10-30 (user) | Reuse total pipeline P2; minim perubahan BE di luar OAuth |

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["D1 Register — pilih jalur"] --> A1["Tombol: Daftar dengan Lincah"]
    A --> A2["Form email manual (P2)"]
    A1 --> B["GET /auth/lincah/authorize (state+PKCE) → redirect Lincah"]
    B --> C["User approve di Lincah"]
    C --> D["GET /auth/lincah/callback (code, state)"]
    D --> E{"state valid & email_verified?"}
    E -->|tidak valid| Z["Error → balik D1 (state bersih)"]
    E -->|email_verified=false| V["Fallback: jalur verifikasi email SatuInbox (D2, P2)"]
    E -->|email_verified=true| F{"Email sudah terdaftar?"}
    F -->|akun aktif| G["Arahkan ke LOGIN (P1) — jangan buat akun ganda"]
    F -->|pending ada| H["Lanjutkan pending → D3"]
    F -->|belum ada| I["Buat pending identity (terverifikasi) → skip D2"]
    I --> J["D3 Lengkapi Profil<br/>username + password(lokal) + nama usaha + jenis usaha"]
    H --> J
    J --> K["POST /auth/complete-registration (reuse P2-N1)"]
    K --> L{"Non-custom?"}
    L -->|ya| M["Akun aktif + company → Pilih Paket (P4) → P5 gating"]
    L -->|custom| N["waiting_approval → P6 KYB"]
```

> **Perbedaan dari P2:** P8 mengganti **D1 (input email) + D2 (verifikasi email)** dengan **OAuth Lincah** yang menghasilkan pending identity terverifikasi. **Dari D3 ke bawah = identik P2** (reuse `complete-registration`, non-custom self-serve, subscription). Login pasca-register = lokal (P1).

---

## 4. Data & Validation

### 4.1 Field / data baru

- `auth.registrationSource` — enum `{ EMAIL, LINCAH }` (jejak jalur register; untuk analytics + dedup logic). **ASSUMED baru — verifikasi apakah ada field sejenis.**
- `auth.lincahSubject` (opsional) — subject/ID user Lincah untuk dedup lintas-sesi OAuth. One-shot; tidak untuk login. **ASSUMED baru.**
- Reuse `company.businessCategory` + `businessCategoryOther` (P2-N8) — tidak ada field tambahan di D3.

### 4.2 Validation

- OAuth `state`: single-use, bound ke sesi register, TTL pendek (mis. 10 menit).
- PKCE `code_verifier`/`code_challenge` (S256).
- Email Lincah: `@IsEmail` + normalisasi lowercase+trim (reuse P2-N5).
- `email_verified`: wajib `true` untuk skip D2; selain itu fallback D2.
- Password D3: StrongPasswordValidator (wajib — P8-N6).
- Username: `^[a-zA-Z0-9_.]+$`, uniqueness check di complete-registration.

### 4.3 Dedup (P8-N5) — urutan cek

1. Normalisasi email Lincah (lowercase+trim).
2. Cari akun **aktif** dgn email itu → ada ⇒ arahkan ke **login** (P1), stop register.
3. Cari **pending** dgn email itu → ada ⇒ lanjutkan pending ke D3.
4. Tidak ada ⇒ buat pending identity terverifikasi (source=LINCAH).

---

## 5. Permission / RBAC

- OAuth authorize/callback = publik (belum auth).
- complete-registration = publik + token pending (reuse P2).
- Tidak ada permission baru.
- Owner role di-assign saat company dibuat (reuse `company-roles-created`), owner-ceiling berlaku (P3).

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| **Kontrak OAuth Lincah** (client cred, authorize/token/userinfo, scope email_verified) | Blocker eksternal — P8 tak jalan tanpa ini | **BELUM ADA** |
| **P2-N1 complete-registration** | P8 reuse endpoint set-credential dari D3 | Belum ada (blocker P2 juga) |
| **P2-N5/X7 normalisasi email** | Dedup lintas-jalur butuh email ter-normalisasi | Belum |
| **P5 Gating** | Akun non-custom hasil register → force /settings/subscriptions/* | Belum |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P1 Login | User hasil register-via-Lincah login via jalur lokal P1 (identifier+password) |
| P2 Register | P8 reuse D3→complete-registration; dedup lintas-jalur email-vs-Lincah |
| P4 Subscribe | Register via Lincah berakhir di halaman paket |
| P5 Gating | Non-custom tanpa approval → gating via subscription |
| P6 Custom | Jalur custom (jika dipilih) = waiting_approval |

### 6.3 Cross-cutting

- **Reuse X1 (P2-N9)**: non-custom self-serve → `OnboardingStatusEnum` → JWT → `proxy.ts`. P8 tidak menambah ripple baru di luar yang sudah ada di P2.
- **Reuse X7 (P2-N5)**: email normalisasi + dedup.
- **OAuth adalah surface eksternal BARU** (authorize/callback) → tambah attack surface (CSRF, open-redirect, token leakage) → butuh review keamanan terpisah.
- **Mobile**: jika register Lincah juga di mobile → butuh OAuth flow mobile (custom tab/deep link) — **ASSUMED out-of-scope v0.1, konfirmasi.**

---

## 7. Impact Area (ringkas)

| Dimensi | Nilai |
|---|---|
| Service | auth-service (OAuth authorize/callback, pending dari Lincah), company-service (reuse create), api-gateway (route OAuth, proxy) |
| Shared behavior | Reuse `OnboardingStatusEnum` non-custom (X1) — tidak menambah baru |
| Data/migration | Field `registrationSource`/`lincahSubject` (additive, tanpa migrasi existing); reuse normalisasi email (X7) |
| API | Route baru `/auth/lincah/authorize` + `/auth/lincah/callback`; reuse complete-registration |
| RBAC | Tidak ada; owner assign reuse |
| Regression | Register path (jangan rusak email manual P2); dedup email-vs-Lincah; login lokal P1 |
| Eksternal | **Ketergantungan runtime ke Lincah hanya saat register** (OAuth), bukan saat login |

**Verdict impact: MEDIUM-HIGH** — reuse pipeline P2 (ripple terbatas), tetapi **menambah surface OAuth eksternal baru** + ketergantungan pada kontrak Lincah (blocker).

---

## 8. Acceptance Criteria

1. D1 punya tombol "Daftar dengan Lincah" di samping jalur email manual.
2. Klik → redirect OAuth Lincah dgn `state`+PKCE; callback validasi `state`.
3. `email_verified=true` → **skip D2**, langsung D3; `=false` → fallback verifikasi email SatuInbox.
4. Email Lincah sudah terdaftar (aktif) → **diarahkan ke login**, tidak buat akun kedua.
5. D3 wajib set **password lokal** + username + nama/jenis usaha → akun aktif + company (reuse P2-N1).
6. User hasil register-via-Lincah **login pakai identifier+password lokal** (P1), bukan via Lincah.
7. Non-custom → tidak masuk waiting_approval → di-force ke /settings/subscriptions/* (P5; OQ-6 PM 2026-11-09).
8. Email Lincah di-normalisasi (lowercase+trim) → tidak duplikat dgn akun email manual.
9. User batal/error di Lincah → balik D1 bersih, tidak ada pending nyangkut.
10. Token Lincah tidak dipersist setelah ambil email (one-shot, scope minimal).

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| OQ-P8-1 | Kontrak OAuth Lincah: tersedia endpoint authorize/token/userinfo + scope `email_verified`? | **OPEN — NOT CONFIRMED (PM 2026-11-06).** Owner: tim Lincah. P8 belum bisa di-freeze |
| OQ-P8-2 | Jika Lincah TIDAK kirim `email_verified`, trust email apa adanya atau selalu fallback D2? | **Selalu fallback D2** (jangan trust buta) — konfirmasi |
| OQ-P8-3 | Register via Lincah didukung di mobile v0.1? | Tidak (web dulu), mobile fase lanjut |
| OQ-P8-4 | `lincahSubject` disimpan untuk dedup/analytics atau benar-benar one-shot (buang setelah register)? | Simpan subject untuk dedup lintas-sesi, buang token |
| OQ-P8-5 | Jika email Lincah sudah jadi akun **pending** (belum selesai D3) via jalur manual, lanjutkan pending itu atau mulai baru? | Lanjutkan pending (P8-N5 step 3) |
| OQ-P8-6 | Perlu izin user eksplisit sebelum reuse email Lincah (consent screen Lincah sudah cukup)? | Consent OAuth Lincah cukup |

---

## 10. Out of Scope

- SSO login penuh via Lincah (login tetap lokal — D-P8-1).
- Social login lain (Google/Facebook/Apple).
- Sinkronisasi profil berkelanjutan dari Lincah.
- Register member (P3) via Lincah.
- Register via Lincah di mobile (v0.1).

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P8-N1 | Keputusan user 2026-10-30 (tombol Lincah di D1) |
| P8-N2/N7 | OAuth Lincah integrasi + security (ASSUMED kontrak) |
| P8-N3 | D-P8-2 (skip D2 jika email_verified) |
| P8-N4/N10 | Reuse P2-N1 + P2-N9 (D-P2-1) |
| P8-N5/N8 | Dedup lintas-jalur + reuse P2-N5 (X7) |
| P8-N6 | D-P8-1 (login lokal → password wajib) |
| P8-N9 | Error/cancel OAuth handling |

---

## 12. Catatan Reviewer (untuk Gate A)

1. **Blocker eksternal = kontrak OAuth Lincah.** Tanpa ini P8 tidak bisa di-freeze. Prioritaskan konfirmasi tim Lincah (OQ-P8-1).
2. **Trust boundary email** = titik risiko tertinggi: skip D2 HANYA jika `email_verified=true` terverifikasi dari sumber Lincah yang tervalidasi (signature/token), bukan parameter mentah yang bisa dipalsukan.
3. **Dedup lintas-jalur** (email manual vs Lincah) wajib solid sebelum ship — kalau tidak, 1 email bisa punya 2 akun.
4. **OAuth security** (state/PKCE/CSRF/open-redirect) = review keamanan terpisah, bukan reuse pola existing.
5. P8 reuse pipeline P2 dari D3 → **P8 tidak boleh ship sebelum P2-N1 (complete-registration) ada.**
