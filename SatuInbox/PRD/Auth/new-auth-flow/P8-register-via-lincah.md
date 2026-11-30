# PRD Lite — P8 Register via Lincah Account (OAuth, Email-First Reuse)

> **PRD Mode:** Lite | **Phase:** P8 (tambahan di luar 7-phase awal)
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/P8-register-via-lincah.md`
> **Version:** `v0.2` (Draft — PRE-BRIEF)
> **Source:** keputusan user 2026-10-30 (register-by-Lincah) + keputusan user 2026-11-11 (role+org mapping owner vs member) · reuse `P2-new-register-email-first.md` (email-first + non-custom self-serve) + `P3-register-member-owner-ceiling.md` (owner-ceiling)
> **Change Intake Brief:** `Assessments/auth/p8-lincah-role-org-mapping/p8-lincah-role-org-mapping-change-intake-brief.md` (v1.0)
> **Evidence base:** reuse temuan code-verified P2/P3 (BE `v2.7.0`); Lincah OAuth = **ASSUMED (unverified — belum ada kontrak OAuth)**
> **Tanggal:** 2026-10-30 (v0.1) · 2026-11-11 (v0.2) | **Status:** Draft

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

**Perluasan v0.2 — role+org mapping (keputusan user 2026-11-11):** Akun Lincah membawa **identitas organisasi** (`lincah_org_id`) + **role** (`seller-utama` | `member-seller`). SatuInbox memetakan:
- **seller-utama → OWNER** → buat company baru (flow di atas, D3↓ identik P2).
- **member-seller → MEMBER** → **auto-join tenant existing** yang `lincahOrgId`-nya sama (role default ≤ owner, kena owner-ceiling P3), **tanpa buat company baru**.
- **member-seller tapi tenant owner belum ada** (owner belum pernah register SatuInbox) → **TOLAK** ("Owner organisasi belum mendaftar"). Tidak membuat tenant, tidak mempromosikan member jadi owner (tenant-owner-first).

Tujuannya: 1 organisasi Lincah = **1 tenant SatuInbox** (1 owner + banyak member), bukan pecah jadi banyak tenant terpisah.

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
6. **(v0.2)** Petakan **role Lincah → role SatuInbox**: `seller-utama`→owner (buat company), `member-seller`→member (auto-join tenant owner, kena owner-ceiling P3).
7. **(v0.2)** Dedup berbasis **organisasi** (`lincah_org_id`), bukan hanya email, agar 1 org Lincah = 1 tenant SatuInbox (cegah tenant ganda).
8. **(v0.2)** Tolak member-seller bila tenant owner belum ada (tenant-owner-first).

### 1.2 Non-Tujuan
- **Tidak** membuat SSO login (login tetap lokal identifier+password — P1). Lincah bukan jalur login. **Perbedaan owner vs member berlaku di register/provisioning, bukan di login.**
- **Tidak** menghapus jalur invite member (P3) — invite tetap ada sebagai alternatif. **(v0.2)** Auto-join member via Lincah = jalur provisioning **tambahan**, bukan pengganti invite.
- **Tidak** mengubah subscription/pembayaran (P4) atau gating (P5).
- **Tidak** menambah social login lain (Google/Facebook) — hanya Lincah.
- **Tidak** sinkronisasi profil/role berkelanjutan dari Lincah (one-shot ambil email + role + org saat register/join saja; **perubahan role di Lincah pasca-join TIDAK auto-propagate** ke SatuInbox).

---

## 2. Requirement

### 2.1 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P8-N1** | **Tombol "Daftar dengan Lincah"** di D1 (halaman register) — di samping form email manual. Klik → mulai OAuth authorize ke Lincah. | **P1** | D1 punya 2 jalur: email manual (P2) + Lincah |
| **P8-N2 (blocker eksternal)** | **Integrasi OAuth Lincah**: endpoint `GET /auth/lincah/authorize` (redirect ke Lincah dgn `state`+PKCE) + `GET /auth/lincah/callback` (tukar `code`→token, ambil email + `email_verified` + **(v0.2)** `lincah_org_id` + `lincah_role` + `lincah_subject`). **ASSUMED:** kontrak OAuth Lincah belum ada → butuh client_id/secret, authorize URL, token URL, userinfo scope email **+ org + role (ter-signed/verifiable)**. | **P0** | Callback berhasil ambil email terverifikasi + org_id + role dari Lincah; `state` mismatch ditolak |
| **P8-N3** | **Trust-verified email**: email dari Lincah dgn `email_verified=true` → buat pending identity **langsung berstatus terverifikasi** (skip D2). Jika Lincah balikkan `email_verified=false` → **fallback ke jalur verifikasi email SatuInbox (D2)** seperti P2 (jangan trust buta). | **P0** | `email_verified=true` → skip D2; `=false` → kirim verifikasi SatuInbox |
| **P8-N4** | **Reuse complete-registration (P2-N1)**: setelah OAuth sukses, arahkan ke **D3** dan submit via `POST /auth/complete-registration` (token pending + username + password + nama usaha + jenis usaha). Pipeline identik P2. | **P0** | D3 submit → akun aktif + company (reuse P2-N1) |
| **P8-N5** | **Dedup lintas-jalur**: email Lincah yang **sudah terdaftar** (via email manual/Lincah sebelumnya) → **jangan buat akun ganda**. Jika sudah ada akun aktif → arahkan ke **login** (bukan register). Jika pending belum selesai → lanjutkan pending itu. | **P1** | Email terdaftar via Lincah → diarahkan login, bukan akun kedua |
| **P8-N6** | **Set password lokal WAJIB di D3** — karena login pasca-register = lokal (P1). Lincah tidak menyimpan kredensial login SatuInbox. | **P1** | D3 wajib isi password; tanpa password tidak bisa submit |
| **P8-N7** | **OAuth security**: `state` anti-CSRF + **PKCE** (code_challenge), callback validasi `state`, token Lincah **tidak disimpan** setelah ambil email (one-shot), scope minimal (email + email_verified saja). | **P1** | CSRF/replay callback ditolak; token Lincah tidak dipersist |
| **P8-N8** | **Normalisasi email (reuse P2-N5/X7)**: email dari Lincah di-lowercase+trim sebelum dedup/simpan, konsisten dgn unique index case-insensitive. | **P1** | Email Lincah `User@X.com` == `user@x.com` existing (tidak duplikat) |
| **P8-N9** | **Error/cancel handling**: user batalkan di layar Lincah, atau Lincah error/timeout → kembali ke D1 dengan state bersih + pesan "Gagal daftar via Lincah, coba lagi atau pakai email". | **P2** | Cancel/error → balik D1, tidak ada pending nyangkut |
| **P8-N10** | **Non-custom self-serve reuse (P2-N9/D-P2-1)**: akun hasil register-via-Lincah = non-custom → skip `waiting_approval`, langsung `APPROVED`, gerbang berikutnya subscription (P5). | **HIGH** | Register via Lincah → tidak masuk waiting_approval → /subscription |
| **P8-N11 (v0.2)** | **Role mapping Lincah→SatuInbox**: baca `lincah_role` dari callback. `seller-utama` → jalur OWNER (buat company, flow P8-N4). `member-seller` → jalur MEMBER (auto-join, P8-N12). `lincah_role` **wajib ter-signed/verifiable** (bukan query param mentah) sebelum dipercaya. | **P0** | Role Lincah menentukan jalur owner vs member; role palsu/unsigned → ditolak |
| **P8-N12 (v0.2)** | **Auto-join member ke tenant owner**: `member-seller` → cari tenant dgn `company.lincahOrgId == lincah_org_id`. Ada **+ tenant berlangganan (paid/ACTIVE, D-P8-9)** → **provision member** di tenant itu. **Role (D-P8-8):** jika Lincah kirim identifier role → map ke role SatuInbox (≤ owner, **ceiling P3-N1**); jika tidak → **default `Agent`**. Reuse pipeline set-credential member (P3 `validate-member`-style) tanpa buat company. Tenant **belum bayar** → tahan (tidak provision). | **P0** | member-seller → masuk tenant owner sebagai member (role map/Agent), bukan owner baru; ditahan bila tenant belum bayar |
| **P8-N13 (v0.2)** | **Tolak member tanpa owner**: `member-seller` tapi **tidak ada** tenant dgn `lincahOrgId` itu (owner belum pernah register) → **TOLAK** dengan pesan "Owner organisasi belum mendaftar di SatuInbox. Minta seller utama mendaftar dulu." **Tidak** buat tenant, **tidak** promosikan member jadi owner. | **P0** | member-seller tanpa tenant owner → ditolak, tidak ada tenant/akun baru |
| **P8-N14 (v0.2)** | **Org-dedup (perluas P8-N5)**: sebelum buat company (jalur owner), cek `lincahOrgId` sudah punya tenant? Jika ya + role=`seller-utama` → **jangan buat tenant kedua** (arahkan login owner / tolak sesuai kasus). Satu `lincahOrgId` = **satu tenant** (1:1). | **P1** | 1 org Lincah → maksimal 1 tenant SatuInbox |
| **P8-N15 (v0.2)** | **Fallback role absen (D-P8-7)**: jika Lincah **tidak** mengirim `lincah_role` → **TOLAK / minta klarifikasi** (jangan diam-diam jadikan owner). Default aman menghindari mis-provisioning. | **P1** | role absen → tidak auto-owner |

### 2.2 Yang DIPERTAHANKAN (protected)

| # | Perilaku | Bukti |
|---|---|---|
| R8-1 | BCRYPT rounds 12 (password lokal) | `security.constants.ts:25` |
| R8-2 | StrongPasswordValidator (password D3) | `strong-password.validation.ts` |
| R8-3 | Pending TTL cleanup (`expiry`+TTL index) | `auth.schema.ts:144-149` |
| R8-4 | Approval gate untuk custom/KYB tidak dihapus | `app.controller.ts:504-582` |
| R8-5 | Login lokal P1 (identifier+password) tidak diubah | `local.strategy.ts:222-231` |
| R8-6 **(v0.2)** | Owner-ceiling P3 (`permission(member) ⊆ permission(owner)`) berlaku ke member auto-join via Lincah | `P3-N1`, `member.controller.ts:194` |

### 2.3 Keputusan Locked

| ID | Keputusan | Tanggal | Konteks |
|---|---|---|---|
| **D-P8-1** | **Lincah = register-only, bukan login.** Login pasca-register tetap lokal (identifier+password). Lincah dipakai one-shot untuk ambil email terverifikasi. | 2026-10-30 (user) | Hindari ketergantungan login runtime ke Lincah; login lokal P1 tidak berubah |
| **D-P8-2** | **Email Lincah dianggap terverifikasi → skip D2** (hanya jika `email_verified=true`). | 2026-10-30 (user) | Lincah = IdP tepercaya; `=false` fallback D2 (P8-N3) — jangan trust buta |
| **D-P8-3** | **Skema setelah D3 identik P2** (set credential + company + non-custom self-serve). P8 hanya mengganti jalur masuk D1→D3. | 2026-10-30 (user) | Reuse total pipeline P2; minim perubahan BE di luar OAuth |
| **D-P8-4 (v0.2)** | **Role Lincah menentukan jalur:** `seller-utama`→owner (buat company), `member-seller`→member (auto-join tenant owner). | 2026-11-11 (user) | 1 org Lincah = 1 tenant; cegah member jadi owner tenant terpisah |
| **D-P8-5 (v0.2)** | **Member-seller tanpa tenant owner → TOLAK** ("Owner organisasi belum mendaftar"). Tidak buat tenant, tidak promosikan ke owner. | 2026-11-11 (user) | Tenant-owner-first; hindari pending menggantung + ambiguitas kepemilikan |
| **D-P8-6 (v0.2)** | **Login tetap out-of-scope** — perbedaan owner/member hanya di register/provisioning, login tetap lokal P1 (D-P8-1 dipertahankan). | 2026-11-11 (user) | Tidak menambah ketergantungan login runtime ke Lincah |
| **D-P8-7 (v0.2)** | **Email/role absen = jangan trust buta.** `email_verified` absen/`false` → fallback D2 (OQ-P8-2). `lincah_role` absen → **tolak/klarifikasi, jangan auto-owner** (OQ-P8-7). | 2026-11-11 (user) | Trust boundary; cegah mis-provisioning member→owner |
| **D-P8-8 (v0.2)** | **Role default member:** jika Lincah kirim **identifier role** → **map** ke role SatuInbox (≤ owner, ceiling P3); jika tidak → **default `Agent`**. Owner boleh override via P3. | 2026-11-11 (user) | Fleksibel: hormati role Lincah bila ada, fallback aman bila tidak (OQ-P8-8) |
| **D-P8-9 (v0.2)** | **Member auto-join DITAHAN sampai tenant berlangganan (paid/ACTIVE).** Tenant belum bayar → member tidak di-provision (sejajar OQ-P3-5). | 2026-11-11 (user) | Cegah quota AGENT drift sebelum bayar; konsisten dgn invite P3 (OQ-P8-9) |
| **D-P8-10 (v0.2)** | **1 company = 1 organization (`lincahOrgId` 1:1 tenant) untuk sekarang.** Roadmap: SatuInbox akan dukung **1 company multi-organization** (fase lanjut, out-of-scope v0.2). | 2026-11-11 (user) | v1 simpel + dedup mudah; model multi-org disiapkan arsitektur ke depan (OQ-P8-10) |

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["D1 Register — pilih jalur"] --> A1["Tombol: Daftar dengan Lincah"]
    A --> A2["Form email manual (P2)"]
    A1 --> B["GET /auth/lincah/authorize (state+PKCE) → redirect Lincah"]
    B --> C["User approve di Lincah"]
    C --> D["GET /auth/lincah/callback (code, state) → email, email_verified, org_id, role"]
    D --> E{"state valid & token/role ter-signed?"}
    E -->|tidak valid| Z["Error → balik D1 (state bersih)"]
    E -->|valid| EV{"email_verified?"}
    EV -->|false| V["Fallback: verifikasi email SatuInbox (D2, P2)"]
    EV -->|true| RL{"lincah_role?"}
    RL -->|absen| Z2["Tolak / klarifikasi (P8-N15, jangan auto-owner)"]
    RL -->|member-seller| MO{"tenant lincahOrgId ada?"}
    RL -->|seller-utama| OO{"lincahOrgId sudah punya tenant?"}
    MO -->|tidak ada| MX["TOLAK: Owner organisasi belum mendaftar (D-P8-5)"]
    MO -->|ada| MJ["Auto-join member ke tenant owner<br/>role ≤ owner (ceiling P3) → set-credential member"]
    OO -->|sudah ada| OX["Jangan buat tenant kedua → arahkan login owner (P8-N14)"]
    OO -->|belum ada| F{"Email sudah terdaftar?"}
    F -->|akun aktif| G["Arahkan ke LOGIN (P1) — jangan buat akun ganda"]
    F -->|pending ada| H["Lanjutkan pending → D3"]
    F -->|belum ada| I["Buat pending identity (terverifikasi) → skip D2"]
    I --> J["D3 Lengkapi Profil<br/>username + password(lokal) + nama usaha + jenis usaha"]
    H --> J
    MJ --> MS{"Tenant subscription ACTIVE? (P3-N7)"}
    MS -->|ya| MA["Member aktif di tenant (akses ≤ owner)"]
    MS -->|tidak| MG["Force /subscription (member ikut gating tenant)"]
    J --> K["POST /auth/complete-registration (reuse P2-N1)"]
    K --> L{"Non-custom?"}
    L -->|ya| M["Akun aktif + company → Pilih Paket (P4) → P5 gating"]
    L -->|custom| N["waiting_approval → P6 KYB"]
```

> **Perbedaan dari P2:** P8 mengganti **D1 (input email) + D2 (verifikasi email)** dengan **OAuth Lincah** yang menghasilkan pending identity terverifikasi. **(v0.2)** Callback kini membaca `lincah_role` + `lincah_org_id` → percabangan **owner vs member**: `seller-utama`→jalur owner (D3↓ identik P2), `member-seller`→auto-join tenant owner (reuse P3, kena owner-ceiling + gating), member tanpa owner→**tolak**. Login pasca-register tetap lokal (P1) untuk kedua role.

---

## 4. Data & Validation

### 4.1 Field / data baru
- `auth.registrationSource` — enum `{ EMAIL, LINCAH }` (jejak jalur register; untuk analytics + dedup logic). **ASSUMED baru — verifikasi apakah ada field sejenis.**
- `auth.lincahSubject` (opsional) — subject/ID user Lincah untuk dedup lintas-sesi OAuth. One-shot; tidak untuk login. **ASSUMED baru.**
- **(v0.2)** `auth.lincahRole` — enum `{ SELLER_UTAMA, MEMBER_SELLER }` (role dari Lincah saat register/join; untuk audit + routing provisioning). **ASSUMED baru, additive.**
- **(v0.2)** `company.lincahOrgId` — ID organisasi Lincah yang memiliki tenant. **Sumber org-dedup (1 org Lincah = 1 tenant, 1:1).** Di-set saat owner (`seller-utama`) buat company; dipakai member (`member-seller`) untuk cari tenant induk. **ASSUMED baru, additive tanpa migrasi existing.**
- Reuse `company.businessCategory` + `businessCategoryOther` (P2-N8) — tidak ada field tambahan di D3.

### 4.2 Validation
- OAuth `state`: single-use, bound ke sesi register, TTL pendek (mis. 10 menit).
- PKCE `code_verifier`/`code_challenge` (S256).
- Email Lincah: `@IsEmail` + normalisasi lowercase+trim (reuse P2-N5).
- `email_verified`: wajib `true` untuk skip D2; selain itu fallback D2.
- **(v0.2)** `lincah_role` + `lincah_org_id` **wajib ter-signed/verifiable** dari token Lincah (bukan query param mentah) — cegah eskalasi member→owner (P8-N11).
- **(v0.2)** `lincah_role` absen → tolak/klarifikasi (P8-N15), jangan default owner.
- Password D3: StrongPasswordValidator (wajib — P8-N6). **(v0.2)** Member auto-join juga wajib set password lokal (login lokal P1).
- Username: `^[a-zA-Z0-9_.]+$`, uniqueness check di complete-registration.

### 4.3 Dedup — urutan cek
**(v0.2) Routing role dulu, lalu dedup.** Setelah callback valid + `email_verified=true`:

**A. `lincah_role = seller-utama` (jalur OWNER):**
1. Normalisasi email Lincah (lowercase+trim).
2. **Org-dedup (P8-N14):** cek `company.lincahOrgId == lincah_org_id` sudah ada? Ada ⇒ **jangan buat tenant kedua** → arahkan login owner / tolak sesuai kasus.
3. Cari akun **aktif** dgn email itu → ada ⇒ arahkan ke **login** (P1), stop register.
4. Cari **pending** dgn email itu → ada ⇒ lanjutkan pending ke D3.
5. Tidak ada ⇒ buat pending identity terverifikasi (source=LINCAH, role=SELLER_UTAMA) → D3 → `complete-registration` set `company.lincahOrgId`.

**B. `lincah_role = member-seller` (jalur MEMBER):**
1. Normalisasi email Lincah.
2. **Cari tenant** dgn `company.lincahOrgId == lincah_org_id`:
   - **Tidak ada** (owner belum register) ⇒ **TOLAK** "Owner organisasi belum mendaftar" (P8-N13/D-P8-5). Stop, tidak buat apa pun.
   - **Ada** ⇒ cek email member sudah jadi member aktif tenant itu? Ya ⇒ arahkan **login** (P1). Belum ⇒ **provision member** (role default ≤ owner, ceiling P3) → set-credential member (password lokal wajib) → member aktif / gating subscription tenant.

**C. `lincah_role` absen ⇒** tolak/klarifikasi (P8-N15).

---

## 5. Permission / RBAC
- OAuth authorize/callback = publik (belum auth).
- complete-registration = publik + token pending (reuse P2).
- Tidak ada permission baru.
- Owner role di-assign saat company dibuat (reuse `company-roles-created`), owner-ceiling berlaku (P3).
- **(v0.2)** Member auto-join (`member-seller`) → role default ≤ owner (**owner-ceiling P3-N1** wajib), SUPER_ADMIN bypass tetap (P3-N4). Role default member harus ditetapkan (OQ-P8-8).
- **(v0.2)** `lincah_role` = klaim identitas eksternal → **harus terverifikasi** (signed token), bukan dasar permission langsung; permission tetap dari RBAC SatuInbox (ceiling owner).

---

## 6. Dependency

### 6.1 Dependency IN
| Item | Kenapa | Status |
|---|---|---|
| **Kontrak OAuth Lincah** (client cred, authorize/token/userinfo, scope email_verified **+ org_id + role, ter-signed** (v0.2)) | Blocker eksternal — P8 tak jalan tanpa ini; perluasan role+org harus masuk kontrak | **BELUM ADA** |
| **P2-N1 complete-registration** | P8 reuse endpoint set-credential dari D3 | Belum ada (blocker P2 juga) |
| **P2-N5/X7 normalisasi email** | Dedup lintas-jalur butuh email ter-normalisasi | Belum |
| **P3-N1 owner-ceiling + P3 provisioning member** (v0.2) | Member auto-join via Lincah reuse pola invite/set-credential P3 + kena ceiling | 0% implemented (P3) |
| **P5 Gating** | Akun non-custom hasil register → force /subscription; member ikut gating tenant | Belum |

### 6.2 Dependency OUT
| Phase | Ketergantungan |
|---|---|
| P1 Login | User hasil register-via-Lincah login via jalur lokal P1 (identifier+password) |
| P2 Register | P8 reuse D3→complete-registration; dedup lintas-jalur email-vs-Lincah |
| P3 Member (v0.2) | Member-seller auto-join reuse provisioning + owner-ceiling P3; invite P3 tetap ada sebagai alternatif |
| P4 Subscribe | Register via Lincah berakhir di halaman paket |
| P5 Gating | Non-custom tanpa approval → gating via subscription; member ikut gating tenant |
| P6 Custom | Jalur custom (jika dipilih) = waiting_approval |

### 6.3 Cross-cutting
- **Reuse X1 (P2-N9)**: non-custom self-serve → `OnboardingStatusEnum` → JWT → `proxy.ts`. P8 tidak menambah ripple baru di luar yang sudah ada di P2.
- **Reuse X7 (P2-N5)**: email normalisasi + dedup.
- **(v0.2) Reuse RBAC owner-ceiling (P3)**: member auto-join menyentuh RBAC core (ceiling + RoleInfo denormalized reconcile). Tidak menambah write-path baru di luar yang sudah dipetakan P3.
- **(v0.2) Org-dedup (`lincahOrgId`)**: menambah unique constraint logis 1 org = 1 tenant; perlu index + guard race (dua owner `seller-utama` dari org sama register bersamaan).
- **OAuth adalah surface eksternal BARU** (authorize/callback) → tambah attack surface (CSRF, open-redirect, token leakage, **(v0.2) spoof role untuk eskalasi member→owner**) → butuh review keamanan terpisah.
- **Mobile**: jika register Lincah juga di mobile → butuh OAuth flow mobile (custom tab/deep link) — **ASSUMED out-of-scope v0.1, konfirmasi.**

---

## 7. Impact Area (ringkas)

| Dimensi | Nilai |
|---|---|
| Service | auth-service (OAuth authorize/callback, pending dari Lincah, **(v0.2) routing role + provision member**), company-service (reuse create, **(v0.2) set+lookup `lincahOrgId`**), people-service **(v0.2)** (RoleInfo member sync), api-gateway (route OAuth, proxy) |
| Shared behavior | Reuse `OnboardingStatusEnum` non-custom (X1); **(v0.2) RBAC owner-ceiling (P3) dipakai member auto-join** |
| Data/migration | Field `registrationSource`/`lincahSubject` + **(v0.2) `lincahRole`/`company.lincahOrgId`** (additive, tanpa migrasi existing); reuse normalisasi email (X7) |
| API | Route baru `/auth/lincah/authorize` + `/auth/lincah/callback`; reuse complete-registration; **(v0.2) reuse jalur provisioning/set-credential member (P3)** |
| RBAC | **(v0.2) YA** — owner-ceiling berlaku ke member auto-join (sebelumnya "tidak ada") |
| Regression | Register path (jangan rusak email manual P2); dedup email-vs-Lincah **+ (v0.2) org-dedup**; **(v0.2) invite P3 + owner-ceiling**; login lokal P1 |
| Eksternal | **Ketergantungan runtime ke Lincah hanya saat register/join** (OAuth), bukan saat login |

**Verdict impact: HIGH (naik dari MEDIUM-HIGH v0.1)** — reuse pipeline P2/P3 (ripple terbatas), tetapi v0.2 **menyentuh RBAC core (owner-ceiling)** + menambah org-dedup + memperluas surface OAuth (spoof role) + memperluas kontrak Lincah (blocker).

---

## 8. Acceptance Criteria

1. D1 punya tombol "Daftar dengan Lincah" di samping jalur email manual.
2. Klik → redirect OAuth Lincah dgn `state`+PKCE; callback validasi `state`.
3. `email_verified=true` → **skip D2**, langsung D3; `=false` → fallback verifikasi email SatuInbox.
4. Email Lincah sudah terdaftar (aktif) → **diarahkan ke login**, tidak buat akun kedua.
5. D3 wajib set **password lokal** + username + nama/jenis usaha → akun aktif + company (reuse P2-N1).
6. User hasil register-via-Lincah **login pakai identifier+password lokal** (P1), bukan via Lincah.
7. Non-custom → tidak masuk waiting_approval → di-force ke /subscription (P5).
8. Email Lincah di-normalisasi (lowercase+trim) → tidak duplikat dgn akun email manual.
9. User batal/error di Lincah → balik D1 bersih, tidak ada pending nyangkut.
10. Token Lincah tidak dipersist setelah ambil email (one-shot, scope minimal).
11. **(v0.2)** `lincah_role=seller-utama` → jadi **owner** + company baru (`lincahOrgId` di-set). `member-seller` → **auto-join tenant owner** sebagai member (role ≤ owner), **bukan** owner/tenant baru.
12. **(v0.2)** `member-seller` tapi tenant `lincahOrgId` **belum ada** → **ditolak** "Owner organisasi belum mendaftar"; tidak ada tenant/akun dibuat.
13. **(v0.2)** `lincah_org_id` sudah punya tenant + role `seller-utama` → **tidak** buat tenant kedua (1 org = 1 tenant).
14. **(v0.2)** `lincah_role`/`lincah_org_id` di-validasi dari token ter-signed; role palsu/spoof → ditolak (tidak bisa eskalasi member→owner).
15. **(v0.2)** `lincah_role` absen → tidak diam-diam jadi owner (tolak/klarifikasi).
16. **(v0.2)** Member auto-join wajib set password lokal + login via P1 (identifier+password), bukan via Lincah.

---

## 9. Open Questions

| ID | Pertanyaan | Keputusan | Status |
|---|---|---|---|
| OQ-P8-1 | Kontrak OAuth Lincah: tersedia endpoint authorize/token/userinfo + scope `email_verified` **+ `org_id` + `role` ter-signed**? | Prioritaskan ke tim Lincah. Minta klaim di ID token/JWT ter-signed. | 🔴 **OPEN — blocker eksternal** (tim Lincah) |
| OQ-P8-2 | Jika Lincah TIDAK kirim `email_verified`, trust atau fallback? | **Selalu fallback D2** (jangan trust buta). | ✅ RESOLVED → D-P8-7 (user 2026-11-11) |
| OQ-P8-3 | Register via Lincah didukung di mobile v0.1? | **Tidak** — web dulu, mobile fase lanjut. | ✅ RESOLVED (user 2026-11-11) |
| OQ-P8-4 | `lincahSubject` disimpan atau one-shot buang? | **Simpan `lincahSubject`** (dedup lintas-sesi + audit), **buang token** (P8-N7). | ✅ RESOLVED (user 2026-11-11) |
| OQ-P8-5 | Email Lincah sudah jadi pending (via manual) belum selesai D3: lanjut atau baru? | **Lanjutkan pending** (P8-N5). | ✅ RESOLVED (user 2026-11-11) |
| OQ-P8-6 | Consent screen Lincah cukup? | **Consent OAuth Lincah cukup** — pastikan scope consent mencakup `org_id`+`role` (v0.2). | ✅ RESOLVED (user 2026-11-11) |
| OQ-P8-7 (v0.2) | Jika Lincah tidak kirim `lincah_role`, fallback owner atau tolak? | **Tolak/klarifikasi** — jangan auto-owner (P8-N15). | ✅ RESOLVED → D-P8-7 (user 2026-11-11) |
| OQ-P8-8 (v0.2) | Role default member-seller yang auto-join? | **Jika Lincah kirim identifier role → map** ke role SatuInbox (≤ owner, ceiling P3); **jika tidak → default `Agent`**. Owner boleh override via P3. | ✅ RESOLVED → D-P8-8 (user 2026-11-11) |
| OQ-P8-9 (v0.2) | Member auto-join saat tenant owner belum subscribe? | **Tahan sampai tenant berlangganan (paid/ACTIVE).** Belum bayar → tidak di-provision. | ✅ RESOLVED → D-P8-9 (user 2026-11-11) |
| OQ-P8-10 (v0.2) | `lincahOrgId` dikunci 1:1 dengan tenant? | **1 company = 1 organization untuk sekarang (1:1).** Roadmap: 1 company multi-organization (fase lanjut). | ✅ RESOLVED → D-P8-10 (user 2026-11-11) |
| OQ-P8-11 (v0.2) | Perubahan role di Lincah pasca-join perlu reconcile? | **One-shot, tidak sync.** Role SatuInbox dikelola owner via P3. | ✅ RESOLVED (user 2026-11-11) |

> **Status OQ (2026-11-11):** 10 dari 11 RESOLVED oleh user. Satu-satunya yang OPEN = **OQ-P8-1 (kontrak OAuth Lincah)** — blocker eksternal, menunggu tim Lincah. P8 **tidak bisa di-freeze** sampai OQ-P8-1 tertutup.

---

## 10. Out of Scope
- SSO login penuh via Lincah (login tetap lokal — D-P8-1/D-P8-6). **(v0.2) Perbedaan owner/member hanya di register/provisioning, bukan login.**
- Social login lain (Google/Facebook/Apple).
- Sinkronisasi profil/role berkelanjutan dari Lincah (one-shot).
- ~~Register member (P3) via Lincah~~ → **(v0.2) kini IN-SCOPE** sebagai auto-join member-seller (P8-N12). Invite P3 tetap jalur alternatif.
- **1 company multi-organization** — default v0.2 = 1 company 1 organization (1:1, D-P8-10). Dukungan multi-org (1 company banyak org Lincah) = **roadmap fase lanjut**, out-of-scope v0.2 tapi `lincahOrgId` didesain additive agar bisa berkembang ke 1:N.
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
| **P8-N11/N12/N13 (v0.2)** | D-P8-4/D-P8-5 (role mapping owner/member + tolak member tanpa owner) · keputusan user 2026-11-11 |
| **P8-N14 (v0.2)** | Org-dedup `lincahOrgId` (1 org = 1 tenant) |
| **P8-N15 (v0.2)** | Fallback role absen (OQ-P8-7) |

---

## 12. Catatan Reviewer (untuk Gate A)

1. **Blocker eksternal = kontrak OAuth Lincah.** Tanpa ini P8 tidak bisa di-freeze. Prioritaskan konfirmasi tim Lincah (OQ-P8-1). **(v0.2)** Kontrak kini harus mencakup `lincah_org_id` + `lincah_role` **ter-signed** — perluas negosiasi sebelum kontrak difinalisasi.
2. **Trust boundary** = titik risiko tertinggi: skip D2 HANYA jika `email_verified=true` terverifikasi dari sumber Lincah tervalidasi (signature/token). **(v0.2) `lincah_role` juga = trust boundary** — role palsu bisa eskalasi member→owner; wajib validasi signed token, bukan parameter mentah.
3. **Dedup lintas-jalur** (email manual vs Lincah) wajib solid sebelum ship. **(v0.2) Tambah org-dedup** (`lincahOrgId` 1:1 tenant) + guard race dua `seller-utama` dari org sama register bersamaan.
4. **OAuth security** (state/PKCE/CSRF/open-redirect/**spoof role**) = review keamanan terpisah, bukan reuse pola existing.
5. P8 reuse pipeline P2 dari D3 → **P8 tidak boleh ship sebelum P2-N1 (complete-registration) ada.** **(v0.2) Auto-join member reuse P3 → P8 member-path tidak boleh ship sebelum P3 provisioning + owner-ceiling ada (P3 0% implemented).**
6. **(v0.2)** Edge "member tanpa owner" dikunci = **tolak** (D-P8-5). Pastikan pesan UX jelas + tidak menciptakan pending menggantung.
7. **(v0.2)** Semua OQ internal (OQ-P8-2..11) **sudah RESOLVED** oleh user 2026-11-11 (§9) → PRD siap lanjut Gate A begitu OQ-P8-1 (kontrak Lincah) tertutup. Tidak ada lagi keputusan PM internal yang menahan.
