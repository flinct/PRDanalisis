# Register Flow BARU — Design + Carry-Over dari As-Built + Security Research (email-first)

> **Assessment Type:** Flow design (target BARU) + carry-over kontrol valid dari as-built + security research
> **Owner:** Analyst (PM: Dany Christian) — Eng Lead: Naftal Yunior
> **Source Input:** User (chat, 2026-10-28): "cek flow register BARU; dari flow lama ambil yang sudah valid-nya saja untuk diadaptasi; research lagi."
> **Artifact Path:** `Assessments/audit/detail-auth/register-flow-new-design.md`
> **Version:** `v1.1` | **Previous:** `v1.0` (2026-10-28)
> **Scope:** Flow register BARU (target) = email-first, per canvas pen D1-D3 + `auth-flow-redesign` D1-D3, **+ subscribe flow D4→D5 widget APIBayar→Pembayaran Pending (§8, ditambah v1.1)**. Bukan as-built repo (as-built = `register-flow-security-deepdive.md`).
> **Evidence base:** AS-BUILT BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1` (code-verified, sebagai sumber carry-over). Canvas `auth.pen` (flow baru, termasuk frame `QarLx`/`JTFiJ`/`lYYAQ` subscribe). Research: OWASP Email Validation CS, Pre-Account-Takeover (alwaysdata/CWE-287), FusionAuth Identity Pre-Verification, StackExchange security.
> **Tanggal:** 2026-10-28 (v1.0) · 2026-10-29 (v1.1 subscribe flow) | **Status:** Draft

---

## 0. Pembeda flow LAMA (as-built) vs BARU (target)

| | LAMA (repo `v2.7.0`) | BARU (canvas pen + redesign) |
|---|---|---|
| Register step-1 | **5 field sekaligus** (fullName, email, username, phone, password) | **email-only** ("Daftar" → kirim link) |
| Verifikasi | setelah register full → login ditolak bila !verified | verif = **gate antar-step** ("klik untuk lanjut isi profil") |
| Password/username | di step-1 | **di step-3 (Lengkapi Profil)**, setelah verif |
| fullName/phone | wajib step-1 | **dibuang** dari register; profil ramping = nama usaha + jenis usaha |
| Jenis usaha | tak ada | enum 18 + Other, di step-3 |

Flow baru = **email-first / deferred-credential**: akun/identity dibuat dari email, kredensial di-set setelah ownership email terbukti.

---

## 1. Flow Register BARU (target, kanonik)

```mermaid
flowchart TD
    A["D1: Register — email only"] --> B["Submit: POST /auth/register (email saja)"]
    B --> C["Buat PENDING identity (belum user aktif) + secure token"]
    C --> D["Kirim link verifikasi ke email"]
    D --> E["D2: 'Cek email kamu' (+ kirim ulang, throttled)"]
    E --> F["User klik link /verification?token"]
    F --> G{Token valid & belum dipakai & belum expired?}
    G -->|tidak| H["Error state (invalid/expired → kirim ulang)"]
    G -->|ya| I["D3: Lengkapi Profil — set username, password, nama usaha, jenis usaha"]
    I --> J["Submit: aktifkan akun (hash pw) + buat company"]
    J --> K["D4: Pilih Paket (forced)"]
    K --> L["D5: Widget APIBayar (hosted) — pilih metode + bayar"]
    L --> M["D-pending: Pembayaran Pending (nunggu webhook)"]
    M --> N{Webhook APIBayar}
    N -->|Paid| O["Akun/subscription aktif → dashboard"]
    N -->|Expired/Cancelled| P["Gagal → retry pilih paket"]
    N -."tak datang".-> M
```

> **Lanjutan flow subscribe (D4→D5→pending) ada di §8.** Diagram ini hanya ringkas; mekanisme close-widget & reconcile di §8.

---

## 2. Carry-Over: kontrol as-built yang SUDAH VALID → adaptasi ke flow baru

> Jangan bangun ulang; ambil yang sudah benar di repo dan pasang di posisi baru.

| # | Kontrol valid (as-built) | Bukti repo | Adaptasi ke flow baru |
|---|---|---|---|
| CV1 | **BCRYPT rounds 12** untuk hash password | `security.constants.ts:25`, `hashing.service.ts` | Pakai apa adanya — tapi **hashing terjadi di step-3** (saat set password), bukan step-1 |
| CV2 | **StrongPasswordValidator** (lower+upper+digit+special, 8–128) | `strong-password.validation.ts` | Pindah validasi ke **form step-3 (Lengkapi Profil)** |
| CV3 | **generateSecureToken** (`crypto.randomBytes` hex) + expiry | `token.service.ts:93-103` | Reuse untuk token verif email step-1. Expiry: naikkan ke 24–48 jam (research §4.2) |
| CV4 | **Guard token `emailVerified:false`** (reuse dicegah efektif) | `app.service.ts:641-645` | Pertahankan — tutup reuse. Tambah `$unset` token setelah verify (RG-07 hygiene) |
| CV5 | **@Throttle** di endpoint auth | `auth.controller.ts:139` | Pertahankan DI SEMUA endpoint flow baru (register, resend, verify, complete). **Perbaiki nilai** (RG-02, lihat §3) |
| CV6 | **Audit ipAddress + userAgent** | `auth.controller.ts:145-151` | Catat di step-1 register + step-3 complete |
| CV7 | **Username uniqueness check** di complete-onboarding | `app.service.ts` updateAuthRecord | Pindah ke step-3 (username baru di-set di sana) |
| CV8 | **Email verify enforced sebelum akun usable** | `local.strategy.ts` reject !emailVerified | **KRUSIAL untuk flow baru** — cegah pre-account-takeover (§3 NT1). Pertahankan + perkuat (akun pending tak bisa login/akses apa pun) |
| CV9 | **Dual template email** owner (`/verification`) vs member (`/verification-member`) | canvas + auth flow | Pertahankan pemisahan; member invite beda jalur |

---

## 3. Ancaman SPESIFIK flow email-first (research) + status as-built

> Flow email-first membuka kelas ancaman baru yang **tidak relevan** di flow 5-field lama. Harus ditutup di desain baru.

| ID | Ancaman | Penjelasan | Mitigasi (wajib di flow baru) | Status as-built |
|---|---|---|---|---|
| **NT1** | **Pre-Account Takeover** (CWE-287) | Attacker daftar email KORBAN. Kalau akun pending "usable" (login/settings/2FA) sebelum verif → attacker kuasai sebelum korban daftar; korban ter-lockout. | **Akun pending TIDAK usable** sebelum verif email: no login, no settings, no 2FA. CV8 sudah menegakkan "login ditolak !verified" — **tapi verifikasi: apakah pending identity bisa diakses jalur lain?** | ✅ login gate ada (CV8); ⚠️ perlu pastikan pending identity tak punya surface lain |
| **NT2** | **Verification-link guessing / auto-login** | Jika klik link → auto-login + langsung set password tanpa binding → tebak/brute link = ambil alih. | Token entropy tinggi (CV3 ✅) + **jangan auto-login dari link saja**; step-3 tetap minta user set credential (bukan link = instant session). **Bind token ke identity** yang dibuat step-1. | ✅ flow baru minta set password di step-3 (bukan auto-login) — aman by design |
| **NT3** | **Zombie / pending account clutter** | User record dibuat saat submit email → banyak pending tak selesai → clutter DB + skew analytics + **collision** ("email already in use" dari pending lama). | **Identity Pre-Verification (FusionAuth pattern):** jangan buat user record final sebelum verif; simpan pending minimal + **TTL auto-expire**. As-built SUDAH punya TTL `expiry` di member (invite) — **adaptasi untuk owner pending**. | ⚠️ parsial — TTL `expiry` ada untuk invited member (`member.schema.ts`), belum tentu untuk owner email-first |
| **NT4** | **Token binding** | Token verif harus hanya valid untuk registrasi/session yang menerbitkannya; tak boleh dipakai akun/sesi lain. | Bind token ke pending identity id + (opsional) fingerprint. | ⚠️ perlu verifikasi: token saat ini generic (cuma match by string) |
| **NT5** | **Email enumeration** (warisan RG-01) | Respons register beda untuk email ada/tidak → bocor. Di flow email-first makin sensitif (endpoint publik, 1 field). | Respons **generik** ("link verifikasi dikirim bila email valid") + email berbeda ke alamat terdaftar. | ❌ as-built bocor (RG-01) — **wajib fix di flow baru** |
| **NT6** | **Rate-limit longgar** (warisan RG-02) | `DEFAULT_RATE_LIMIT_MAX=100`/menit (komentar salah "5"). Endpoint email-first 1-field = target spam/enumeration mudah. | Rate-limit ketat register + resend (5–10/menit/IP) + **CAPTCHA risk-based** (makin penting karena 1 field). | ❌ as-built 100/menit — **wajib fix** |
| **NT7** | **Email tidak dinormalisasi** (warisan RG-06, P1) | `User@X.com` ≠ `user@x.com` → pending/akun duplikat + bypass dup-check. Di flow email-first = pintu utama collision. | Normalisasi lowercase+trim di DTO+schema+query, konsisten semua flow. | ❌ as-built case-sensitive (RG-06) — **wajib fix** |

---

## 4. Research — prinsip flow email-first

### 4.1 Identity Pre-Verification (FusionAuth)
- Buat user record **hanya setelah** ownership email terbukti → hilangkan zombie account, cegah collision ("email in use" dari registrasi lama tak selesai), kurangi PII tersimpan (compliance).
- Praktik: pending identity minimal + verification step **antara** collect email dan create account. **Persis pola flow baru SatuInbox** (email → verif → profil).

### 4.2 Token verif (OWASP + email-first)
- Cryptographically random, **single-use**, **time-limited**. Expiry link verif: 24–48 jam lazim (user sering cek inbox belakangan) — as-built default 30 menit **terlalu pendek** untuk verif register (OK untuk reset). **Naikkan ke 24 jam** untuk link register.
- **Bind token** ke registrasi/identity; token satu flow tak boleh valid di flow/akun lain (NT4).
- Jangan log token / URL penuh; mask email di log.

### 4.3 Deferred password (set password setelah verif)
- Plus: akun tak usable sebelum ownership terbukti (cegah NT1); hilangkan "password bocor saat akun belum diklaim".
- Drawback diakui research: jangan **auto-login** hanya dari link (NT2) — tetap minta user set credential setelah klik (flow baru sudah begini).

### 4.4 Anti-enumeration & anti-bot (makin kritis di email-first)
- 1-field email endpoint = permukaan enumeration/spam paling mudah. **Wajib**: respons generik (NT5) + rate-limit ketat (NT6) + CAPTCHA risk-based + normalisasi email (NT7).

---

## 5. Rekomendasi (untuk flow baru)

| # | Aksi | Sumber | Prioritas |
|---|---|---|---|
| N1 | **Identity Pre-Verification:** pending identity minimal + TTL auto-expire (adaptasi TTL `expiry` member existing ke owner). User record final hanya setelah verif. | NT3, §4.1 | **P1** |
| N2 | **Akun pending non-usable** sebelum verif (no login/settings/2FA). Verifikasi tak ada surface lain. Pertahankan CV8. | NT1 | **P1** |
| N3 | **Fix enumeration + rate-limit + normalisasi email** (carry fix RG-01/02/06) ke endpoint email-first. | NT5/6/7 | **P1** |
| N4 | **Token:** reuse CV3/CV4; naikkan expiry link register → 24 jam; `$unset` setelah verif; **bind ke identity**. | NT4, §4.2 | **P1/P2** |
| N5 | **Password+username di step-3:** reuse CV1/CV2/CV7; validasi strong-password + uniqueness saat complete. | CV | **P2** |
| N6 | **CAPTCHA risk-based** di register + resend (1-field = rawan bot). | NT6 | **P2** |
| N7 | **Jangan auto-login dari link.** Klik link → buka form step-3 (set credential), bukan langsung sesi. | NT2 | ✅ sudah by design — pertahankan |

> **Skipped (ponytail):** desain schema pending-identity, payload token binding, copy email → PRD v0 setelah lock. Reviewer Gate A dulu.

---

## 6. Pembahasan Open Questions (code-grounded)

> Sebagian jawaban berubah setelah verifikasi kode: mekanisme yang dikira "harus dibangun" ternyata **sudah ada** untuk jalur member, tinggal diadaptasi ke owner email-first.

### O1 — Pending identity: collection/flag baru vs reuse auth record + TTL?
**Temuan kode:** `auth.schema.ts` SUDAH punya pola pending: field `expiry?: Date` + **TTL index** `expireAfterSeconds:0` dengan `partialFilterExpression {expiry:{$exists}}` (`:144-149`). Komentar: "auto-cleanup of unverified **invitation** data. Set during invitation, removed (`$unset`) on successful registration." → **mekanisme pending-with-TTL sudah terpakai untuk invited member**, belum untuk owner email-first.
- **Rekomendasi:** **REUSE auth record** (`emailVerified:false` + `expiry` + TTL), JANGAN bikin collection baru. Tinggal set `expiry` juga saat owner register email-first, `$unset` saat complete-onboarding (step-3). Pola identik dengan member invite.
- **Efek:** zombie account auto-terbersihkan (N1/NT3 teratasi dengan infra existing). Minimum impact — tak ada schema baru.
- **Catatan:** komentar/filter TTL saat ini bernarasi "invitation" — pastikan owner email-first juga di-set `expiry`, bukan cuma member.

### O2 — Expiry link register: 24 atau 48 jam?
**Temuan kode:** `EMAIL_TOKEN_EXPIRY_MINUTES = 60 × expiryHours` dengan komentar **"48 hour for regular users"**; member = `EMAIL_TOKEN_MEMBER_EXPIRY_MINUTES` juga 48 jam; reset-password = 30 menit.
- **Koreksi asumsi sebelumnya:** dugaan "default 30 menit terlalu pendek" **KELIRU** — yang 30 menit itu RESET-PASSWORD. Token verif register **sudah 48 jam** (memadai, sesuai best-practice §4.2).
- **Rekomendasi:** **pertahankan 48 jam** untuk link verif register. Tak perlu diubah. (Open sebelumnya = tertutup oleh kode.)

### O3 — Rate-limit resend verif?
**Temuan kode:** resend lewat endpoint auth yang kena `@Throttle` global (RG-02: `DEFAULT_RATE_LIMIT_MAX=100`/menit — longgar). Tak ada throttle resend khusus.
- **Rekomendasi:** resend butuh limit LEBIH KETAT dari register (cegah email-bombing ke korban): **1 resend / 60 detik** (cooldown tombol) + **maks 5 / jam / email**. Terpisah dari limit register.
- **Dependensi:** sejalan dengan fix RG-02 (N3) — angka rate-limit auth harus ditetapkan per-endpoint, bukan 1 nilai global.

### O4 — CAPTCHA sejak awal atau menyusul?
**Konteks:** endpoint email-first = 1 field publik → permukaan bot/enumeration paling mudah (NT6). Tak ada CAPTCHA saat ini (RG-03).
- **Rekomendasi:** **risk-based, bukan selalu-on.** Luncurkan flow baru dengan rate-limit ketat (O3) + monitoring; **aktifkan CAPTCHA (Turnstile/hCaptcha) sebagai step berikutnya** saat ada sinyal abuse (velocity tinggi / lonjakan pending yang tak pernah verify). Hindari friksi CAPTCHA di happy-path sejak hari-1.
- **Trade-off:** menyusul = konversi lebih mulus di awal, tapi siapkan hook-nya dari desain (jangan retrofit mahal).

### O5 — Normalisasi email (RG-06) termasuk migrasi akun existing?
**Temuan kode:** email case-sensitive (RG-06 confirmed) — `User@X.com` ≠ `user@x.com`.
- **Rekomendasi:** **YA, wajib migrasi**, bukan cuma forward-fix. Urutan aman:
  1. Deploy normalisasi (lowercase+trim di DTO+schema+query) untuk pendaftaran baru.
  2. **Audit script:** cari email existing yang collide case-insensitif (group by `toLower(email)` → bucket >1 = konflik).
  3. **Resolusi konflik manual/aturan** (bukan auto-merge buta): akun mana yang aktif/terverifikasi menang; sisanya di-flag. Owner-ceiling & company binding harus dicek sebelum merge.
  4. Setelah bersih, normalisasi seluruh email existing + aktifkan unique index case-insensitif (atau collation `strength:2`).
- **Risiko:** migrasi menyentuh identitas → butuh dry-run + backup. **P1 tapi berurutan**, jangan 1 shot.

---

## 8. Subscribe Flow (D4 → D5 widget APIBayar → Pembayaran Pending) — as-built + gap

> **Ditambahkan 2026-10-29** (user: "input subscribe flow ini ke register-flow-new-design"). Canvas `auth.pen` sudah mendesain lanjutan setelah complete-profile: **D4 Pilih Paket → D5 Pembayaran → W Pembayaran Pending**. Diagram §1 register sebelumnya berhenti di "Halaman Subscription (forced)" — tahap ini tidak terdokumentasi. Keputusan user: **D5 = widget APIBayar (hosted), SatuInbox TIDAK build UI pemilihan metode.**

### 8.0 Keputusan desain (user, 2026-10-29)
- **D5 diperlakukan sebagai widget APIBayar hosted.** Pemilihan metode (VA / QRIS / Kartu kredit) terjadi DI DALAM widget APIBayar, **bukan** di layar SatuInbox. SatuInbox tidak build daftar metode.
- **Konsekuensi untuk pen:** frame `JTFiJ` (5 · Pembayaran) yang saat ini menampilkan daftar "Metode pembayaran: Virtual Account / QRIS / Kartu kredit" sebagai pilihan di layar SatuInbox **menyimpang dari keputusan ini** → frame harus direvisi jadi ringkasan paket + CTA "Lanjut ke pembayaran" yang me-launch widget APIBayar (bukan daftar metode in-house).

### 8.1 Frame canvas yang ada (auth.pen)

| Frame | Node | Isi desain |
|---|---|---|
| D4 Pilih Paket | `QarLx` | Starter Rp299rb / Growth Rp799rb (Populer) / Business Rp1.499rb / Enterprise (Sales). "Akun aktif setelah pembayaran berhasil." |
| D5 Pembayaran | `JTFiJ` | Ringkasan Paket/Periode/Total. **(revisi) jadi launcher widget APIBayar**, bukan daftar metode. |
| W Pembayaran Pending | `lYYAQ` | "Menunggu pembayaran" · instruksi VA `8808 1234 5678` · Jumlah · **Batas waktu 23:59 hari ini** · tombol Batalkan |
| Banner Akan Habis (H-10) | `jYwdr`, `N2kwlN` | Banner perpanjang paket H-10 (post-aktif) |

### 8.2 Arsitektur pembayaran as-built (BE code-verified `v2.7.0`)

- **100% webhook-driven. TIDAK ada status-inquiry/polling ke APIBayar** (grep `getStatus|checkStatus|inquiry` = nihil). Semua transisi status datang dari webhook APIBayar.
- `GatewayService.callApiBayar(referenceId, nominal)` (`gateway.service.ts:33`) hanya POST `{nominal, referenceId}` ke `/widget/token/server`. Tak ada parameter metode → konsisten dgn keputusan 8.0 (metode di widget).
- Status enum `ApibayarPaymentStatusEnum` (`libs/common/src/lib/enums/index.ts:1399`): `Pending → Paid | Expired | Cancelled`.
- Webhook subscribe/billing: `payment.service.ts:738-740` set `BillingCycle=FAILED` hanya saat webhook `Expired`/`Cancelled` datang. Topup: `wallet.service.ts:459` `handleTopupWebhook`.
- Transisi `Expired`/`Cancelled` **hanya di-set dari webhook APIBayar** — SatuInbox tidak pernah meng-expire sendiri.
- Satu-satunya cleanup pending di sisi SatuInbox: `cancelPendingByCompany` (`wallet-transaction.repository.ts:57`) — hanya terpicu saat user memulai **topup BARU**, dan **khusus TOPUP** (bukan billing/subscription). Tak ada expiry processor untuk pending payment.

### 8.3 Mekanisme close-widget — status & GAP

> Dua skenario yang ditanyakan user (2026-10-29): user menutup widget APIBayar (a) setelah bayar sebelum feedback, (b) tanpa bayar.

| Skenario | Happy path | Failure / edge | Gap |
|---|---|---|---|
| **CW-1** Bayar, tutup widget sebelum feedback | ✅ Webhook `Paid` datang async, independen dari widget terbuka/tidak → kredit/aktivasi jalan | ❌ Webhook telat/hilang → status **Pending abadi**, uang sudah keluar, tak ada self-heal | **Tak ada inquiry/reconcile aktif.** Frame "Pembayaran Pending" murni pasif (nunggu webhook); tak ada "cek status" yang query APIBayar |
| **CW-2** Tutup widget tanpa bayar (abandon) | — | ⚠️ Transaksi **Pending menggantung tanpa batas** di sisi SatuInbox | **Tak ada expiry processor.** `Expired` hanya dari webhook APIBayar; cleanup lokal cuma `cancelPendingByCompany` (topup saja, saat topup baru) |

**Catatan batas waktu:** "Batas waktu 23:59" di frame pending adalah milik **APIBayar**, bukan di-enforce SatuInbox. SatuInbox tak tahu kapan expired kecuali webhook memberitahu.

### 8.4 Rekomendasi gap subscribe/close-widget

| # | Aksi | Sumber | Prioritas |
|---|---|---|---|
| N8 | **Status-inquiry / reconcile ke APIBayar.** Tutup gap webhook-hilang (CW-1): tombol/polling di frame pending yang query status transaksi. **Prasyarat: konfirmasi APIBayar punya endpoint inquiry** (dokumentasi tak publik — perlu tanya vendor/Eng Lead). Tanpa ini CW-1 punya lubang uang-hilang. | CW-1, §8.2 | **P1** |
| N9 | **Pending-payment expiry processor.** Set `Expired` untuk pending yang lewat TTL (align batas waktu APIBayar), mencakup **billing DAN topup**, bukan cuma cleanup-saat-topup-baru. Tutup CW-2. | CW-2 | **P1** |
| N10 | **Idempotency guard topup webhook** (= AUTH-12 P0 di `auth-subscription-flow-deep-review-assessment.md`). Relevan karena CW-1 memperbesar peluang webhook re-delivery (double-credit). | AUTH-12 | **P0** |
| N11 | **Revisi frame pen `JTFiJ`** jadi launcher widget APIBayar (ringkasan + CTA), hapus daftar metode in-house — sesuai keputusan 8.0. | §8.0 | **P2 (desain)** |

> **Skipped (ponytail):** desain payload reconcile, copy state pending/expired, flow retry setelah FAILED → PRD v0. Konfirmasi kapabilitas inquiry APIBayar dulu (N8 prasyarat).

---

## 8.5 Pending State — Capabilities & Guarding (code-verified `v2.7.0`)

> Ditambah 2026-10-29 (user: "pada saat pending state apa saja yang bisa dilakukan, apa saja guarding-nya"). **3 jenis pending** dengan perilaku berbeda: (a) **subscription PENDING**, (b) **billing cycle PENDING**, (c) **topup Pending**. Flow diagram terpisah di §8.6.

### 8.5.1 Apa yang BISA / TIDAK dilakukan user saat pending

| Aksi | Bisa? | Mekanisme (bukti) |
|---|---|---|
| Mulai subscribe paket lain | ✅ | `createSubscription` → `cancelPendingRecords()` (`subscription.service.ts:150,1259`): pending/scheduled subscription + pending billing cycle lama → `CANCELLED`, lalu buat baru |
| Topup wallet ulang | ✅ | `topupWallet` → `cancelPendingByCompany()` (`wallet.service.ts:163`): pending topup lama → `Cancelled`, buat baru. **Hanya TOPUP** |
| Retry bayar bill yang SAMA (`requestPaymentBill`) | ⚠️ Bisa, tanpa guard | `payment.service.ts:500` **tidak cek paymentLog Pending existing** → buat paymentLog baru + call APIBayar lagi (GAP-1) |
| Pakai fitur produk saat subscription PENDING | ❌ | `findActiveByCompany` filter `status:ACTIVE` saja (`subscription.repository.ts:62`) → PENDING tidak usable |
| Batalkan pending manual (tombol "Batalkan" frame `lYYAQ`) | ❌ belum ada handler | Cancel hanya implisit saat transaksi baru / webhook Expired. Tak ada endpoint cancel (GAP-2) |

### 8.5.2 Guard yang AKTIF

| Guard | Lokasi | Fungsi |
|---|---|---|
| **G1** Auto-cancel pending subscription+billing sebelum subscribe baru | `cancelPendingRecords` `subscription.service.ts:1259` | Cegah tumpukan pending subscription/billing |
| **G2** Auto-cancel pending topup sebelum topup baru | `cancelPendingByCompany` `wallet-transaction.repository.ts:57` | Cegah double pending topup (TOPUP only) |
| **G3** Subscription usable hanya saat ACTIVE | `findActiveByCompany` `subscription.repository.ts:62` | Pending tak beri akses fitur |
| **G4** Webhook billing idempotent | `payment.service.ts:746` guard `status===PENDING` | Transisi Expired/Cancelled hanya untuk yang masih PENDING |
| **G5** Webhook topup partial-guard | `wallet.service.ts:474` skip bila `Cancelled` & bukan Paid | Cegah proses ulang topup dibatalkan |
| **G6** Zero-amount bypass | `payment.service.ts:516` `handleZeroAmountPayment` | Bill Rp0 (voucher 100%) langsung aktif, skip gateway |
| **G7** Voucher pending dedup | `voucher.service.ts:280` return existing bila voucher pending di cycle sama | Cegah double-redeem saat pending |

### 8.5.3 Lubang guarding (GAP)

| Gap | Risiko | Terkait |
|---|---|---|
| **GAP-1** `requestPaymentBill` tanpa guard pending | Retry bill sama → banyak paymentLog Pending + multi call APIBayar; tidak idempotent pada create (beda dari G1/G2) | N-baru |
| **GAP-2** Tak ada cancel-pending manual | Tombol "Batalkan" frame `lYYAQ` tanpa handler BE; pending hilang hanya via webhook/transaksi baru | §8.4 N8/N9 |
| **GAP-3** Topup double-credit (AUTH-12 P0) | Webhook `Paid` `$inc` tanpa guard status-sebelumnya → re-delivery double-credit | §8.4 N10 |
| **GAP-4** Tak ada expiry processor pending | Abandon menggantung tanpa batas sampai webhook/aksi baru (= CW-2) | §8.4 N9 |

### 8.5.4 Rekomendasi tambahan

| # | Aksi | Sumber | Prioritas |
|---|---|---|---|
| N12 | **Guard pending di `requestPaymentBill`**: sebelum create paymentLog, cek/cancel pending untuk billingCycle sama (samakan pola G1/G2) atau reuse paymentLog Pending existing. | GAP-1 | **P1** |
| N13 | **Endpoint cancel-payment manual** untuk tombol "Batalkan" frame pending → set transaksi `Cancelled` (+ opsional cancel di APIBayar bila didukung). | GAP-2 | **P2** |

---

## 8.6 Flow diagram — Pending State (terpisah)

### 8.6.1 Aksi user saat pending (3 jenis pending + guard)

```mermaid
flowchart TD
    P0(["Ada transaksi PENDING — subscription / billing / topup"])

    P0 --> A1["Akses fitur produk"]
    A1 --> G3{"G3 status ACTIVE?"}
    G3 -->|"PENDING, bukan ACTIVE"| X1["Ditolak: akun belum usable"]

    P0 --> A2["Subscribe paket lain"]
    A2 --> G1["G1 cancelPendingRecords — sub + billing jadi CANCELLED"]
    G1 --> OK2["Buat subscription baru"]

    P0 --> A3["Topup wallet ulang"]
    A3 --> G2["G2 cancelPendingByCompany — topup lama jadi Cancelled"]
    G2 --> OK3["Buat topup baru"]

    P0 --> A4["Retry bayar bill sama"]
    A4 --> GAP1{"Guard pending ada?"}
    GAP1 -->|"GAP-1: tidak"| X2["Pending menumpuk — multi call APIBayar"]

    P0 --> A5["Klik Batalkan"]
    A5 --> GAP2{"Handler cancel ada?"}
    GAP2 -->|"GAP-2: belum"| X3["No-op: pending tetap"]

    classDef warn fill:#fff3cd,stroke:#d39e00,color:#000;
    classDef ok fill:#d4edda,stroke:#28a745,color:#000;
    class X1,X2,X3 warn
    class OK2,OK3 ok
```

### 8.6.2 Lifecycle resolusi pending (bagaimana pending berakhir)

```mermaid
stateDiagram-v2
    [*] --> Pending: callApiBayar sukses
    Pending --> Paid: webhook Paid (G4/G5)
    Pending --> Expired: webhook Expired
    Pending --> Cancelled: webhook Cancelled
    Pending --> Cancelled: transaksi baru (G1/G2)
    Paid --> [*]
    Expired --> [*]
    Cancelled --> [*]
    note right of Pending
      GAP-4 tak ada expiry processor
      GAP-2 Batalkan belum trigger Cancelled
      CW-1 webhook hilang jadi stuck
    end note
```

---

## 9. Next Step (governance)

- Verifikasi NT1 (surface pending identity) & NT4 (token binding) di kode — lanjutan code-check.
- Konfirmasi carry-over list (§2) ke Eng Lead.
- Open Questions §6 sudah dibahas (code-grounded); keputusan final O3/O4/O5 menunggu PM/Eng Lead.
- Fold NT5/6/7 (= RG-01/02/06) ke Track K bila diputuskan.
- **Subscribe flow (§8):** konfirmasi kapabilitas inquiry APIBayar (prasyarat N8); putuskan N9 expiry processor + N10 idempotency (P0) ke Eng Lead; N11 revisi frame pen `JTFiJ`.
- **Pending-state (§8.5/§8.6):** eskalasi GAP-1 (N12 guard `requestPaymentBill`, P1) + GAP-3 (N10 double-credit, P0) ke Eng Lead; N13 handler tombol Batalkan + N9 expiry processor tutup GAP-2/GAP-4.
- Reviewer Gate A → PRD v0 flow register baru.
