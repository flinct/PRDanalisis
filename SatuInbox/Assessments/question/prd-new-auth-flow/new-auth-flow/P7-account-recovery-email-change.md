# PRD Lite — P7 Account Recovery & Email Change

> **PRD Mode:** Lite | **Phase:** P7 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P7-account-recovery-email-change.md`  
> **Version:** `v0.5` (Draft — PRE-BRIEF)  
> **Changelog:** v0.5 (2026-11-09) — Sync TRD→PRD: OQ-P7-4 RESOLVED (konfirmasi 2 arah); OQ-P7-5 RESOLVED (member tidak ganti email sendiri). v0.4 (2026-11-06) — PM: OQ-P7-3 RESOLVED (owner ganti email sendiri + email member). Koreksi: klaim member self-service yang sebelumnya tertulis sebagai inferensi DIHAPUS dari §5, §9 dan changelog; member self-service email change = **BELUM DIPUTUSKAN (undecided)** → OQ-P7-5 baru (owner PM). OQ-P7-4 tetap OPEN (owner PM). v0.3 (2026-11-06) — PM: OQ-P7-3 RESOLVED — owner ganti email sendiri + email member; [klaim member — dikoreksi di v0.4]; §5 & §9 disesuaikan; OQ-P7-4 baru (alur konfirmasi owner→member). v0.2 (2026-11-06) — PM: OQ-P7-3 RESOLVED (LOCKED as written; [wording ditandai untuk konfirmasi — dikoreksi di v0.4])  
> **Source:** `auth-subscription-new-flow-phase-review.md` §8 · `auth-subscription-impact-blast-radius.md` §1 P7  
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; canvas (RESET PASSWORD mobile+desktop, CONFIRM EMAIL CHANGE mobile+desktop)  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P7 = **reset password** (as-built ada) + **confirm email change** (fitur BARU, canvas sudah desain, BE 0 hit). Impact **ISOLATED** — additive token flow, tak sentuh JWT/proxy/RBAC.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Dokumentasikan reset-password as-built.
2. Bangun **confirm email change** (ganti email akun dgn verifikasi dua arah).
3. Throttle resend verifikasi lebih ketat.

### 1.2 Non-Tujuan

- Tidak mengubah login (P1).
- Tidak mengubah register (P2).
- Tidak menambah verifikasi phone/OTP.

---

## 2. Requirement

### 2.1 As-Built DIPERTAHANKAN

| # | Perilaku | Bukti |
|---|---|---|
| R7-1 | Reset password: `send-link-reset-password` (`:416`) → `validate-reset-token` (`:385`) → `reset-password` (`:447`), **sesi lama invalid** reason `PASSWORD_RESET` (`app.controller.ts:1050`) | code-verified |
| R7-2 | Resend verif: `send-email-verification` (`:483`) — **CODE-VERIFIED: TANPA `@Throttle`** (beda dari endpoint lain) → paling rawan email-bombing (lihat P7-N3) | `auth.controller.ts:483` |
| R7-3 | Change password (logged-in): `change-password` (`:363`) `@UseGuards(JwtAuthGuard)` | `auth.controller.ts:363` |
| R7-4 | TTL reset 30m **sudah benar** — `RESET_PASSWORD_EMAIL_TOKEN_EXPIRY_MINUTES=30` (`base.constant.ts:9`). Jangan diubah jadi 48h (itu `EMAIL_TOKEN_EXPIRY_MINUTES` = verif register, `:10`) | `base.constant.ts:9` |

### 2.2 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P7-N1 (E-1)** | **Confirm email change** — user ganti email akun; verifikasi ke **email LAMA + BARU** (anti-takeover). Token single-use + expiry. **CODE-VERIFIED: fitur baru** (grep email-change/changeEmail = 0; yang ada `validateAndUpdateEmailToken` = verif register). | P2 | Ganti email → konfirmasi 2 arah → email berubah |
| **P7-N2 (E-1)** | **Binding token** ke user id + email lama/baru; token tak bisa dipakai akun lain | P2 | Token akun A tak valid di akun B |
| **P7-N3 (E-2)** | **Throttle resend verif ketat** — 1/60s + maks 5/jam/email. **CODE-VERIFIED (2 masalah):** (1) `send-email-verification` (`:483`) **TANPA `@Throttle` sama sekali**; (2) throttle global `DEFAULT_RATE_LIMIT_MAX=100`/menit (`base.constant.ts:44`) — **komentar inline `// 5 attempts per minute` MENYESATKAN, nilai asli 100** (RG-02). Resend = permukaan email-bombing paling longgar. | P1 | Spam resend terblokir |
| **P7-N4 (E-1)** | Email change **tidak** mengubah identitas subscription/company binding tanpa konfirmasi | P2 | Company/subscription tetap utuh |

### 2.3 Catatan penting

- **Reset-password expiry 30 menit = SUDAH BENAR** (best-practice). Jangan "fix" jadi 48 jam — itu untuk verifikasi register.
- **Confirm email change = fitur baru** (0 hit BE). Canvas sudah desain screen mobile+desktop dan menandai "belum ada di BE".

---

## 3. Flow (state)

### 3.1 Reset password (as-built)

```mermaid
flowchart TD
    A["Lupa password"] --> B["POST /auth/send-link-reset-password"]
    B --> C["Email link (30 menit)"]
    C --> D["POST /auth/validate-reset-token"]
    D --> E{Token valid?}
    E -->|ya| F["Form password baru (StrongPassword)"]
    F --> G["POST /auth/reset-password"]
    G --> H["Sesi lama di-invalidate (PASSWORD_RESET)"]
    E -->|tidak| I["Error → kirim ulang"]
```

### 3.2 Confirm email change (BARU)

```mermaid
flowchart TD
    A["User minta ganti email"] --> B["Input email baru"]
    B --> C["Kirim link konfirmasi ke EMAIL LAMA (P7-N1)"]
    C --> D{User konfirmasi di email lama?}
    D -->|tidak| E["Batal — email tidak berubah"]
    D -->|ya| F["Kirim link verifikasi ke EMAIL BARU"]
    F --> G{User verifikasi email baru?}
    G -->|tidak| E
    G -->|ya| H["Update email akun + normalisasi (P2-N5)"]
    H --> I["Invalidate sesi lain (opsional) / notif ke email lama"]
```

---

## 4. Data & Validation

- Token: single-use, time-limited, bound ke `userId` + `{oldEmail, newEmail}`.
- Email baru: validasi `@IsEmail` + normalisasi lowercase+trim (konsisten P2-N5) + cek tidak collide dgn akun lain.
- Reset password: expiry 30m (existing).
- Tidak ada schema baru (email sudah ada di auth/user).

---

## 5. Permission / RBAC

- Reset password = publik (via token).
- Confirm email change: ganti email **owner sendiri** oleh owner; ganti email **member** oleh **owner** (PM 2026-11-06). Konfirmasi dua arah (email LAMA + email BARU) berlaku untuk kedua kasus (OQ-P7-4 RESOLVED, PM 2026-11-09).
- Member **TIDAK** bisa ganti email sendiri — email change **owner-only** (OQ-P7-5 RESOLVED, PM 2026-11-09).
- Tidak ada permission baru.

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| **P2-N5 normalisasi email (X7)** | Email change harus konsisten dgn normalisasi + unique index | Belum |
| Token service existing | reuse `generateSecureToken` + expiry | ✅ ADA |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P2 | Email change memakai normalisasi P2 |

### 6.3 Cross-cutting

- **Identity coupling ke X7** — email change menyentuh identitas (uniqueness + normalisasi).
- **Mobile** — canvas punya versi mobile; koordinasi rilis.

---

## 7. Impact Area (ringkas — impact doc §1 P7)

| Dimensi | Nilai |
|---|---|
| Service | auth-service (token, email), notification (email send) |
| Shared behavior | **TIDAK** — additive token flow |
| Data/migration | tidak ada (email field existing) |
| API | endpoint baru confirm-email-change |
| RBAC | tidak berubah |
| Regression | reset password; resend verif |
| Cross-phase | P2 (normalisasi) |

**Verdict impact: ISOLATED** (kecuali coupling identitas ke X7).

---

## 8. Acceptance Criteria

1. Reset password: link 30 menit, token single-use, sesi lama invalid.
2. Resend verif: 1/60s + 5/jam/email.
3. Confirm email change: konfirmasi ke email **lama** dulu, baru verifikasi email **baru**.
4. Token email-change bound user → tak bisa dipakai akun lain.
5. Email baru dinormalisasi + tidak collide.
6. Company/subscription binding tidak rusak setelah ganti email.

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| OQ-P7-1 | Ganti email → invalidate semua sesi atau hanya notif? | Invalidate sesi lain + notif (lebih aman) |
| OQ-P7-2 | Batas frekuensi ganti email? | 1x per 24 jam (cegah abuse) |
| ~~OQ-P7-3~~ **RESOLVED** | Siapa bisa ganti email? | **RESOLVED (PM 2026-11-06):** owner ganti email sendiri + owner dapat ganti email member. |
| ~~OQ-P7-4~~ **RESOLVED** | Owner ganti email member: konfirmasi dua arah (email lama + baru) tetap berlaku ke email member? | **RESOLVED (PM 2026-11-09): YA** — konfirmasi dari email LAMA member + email BARU, sama seperti owner ganti email sendiri. |
| ~~OQ-P7-5~~ **RESOLVED** | Member self-service email change (member ganti email sendiri)? | **RESOLVED (PM 2026-11-09): TIDAK** — email change owner-only (konsisten OQ-P7-3); baru diputuskan, bukan restorasi. |

---

## 10. Out of Scope

Phone/OTP verification, account deletion self-service lengkap, SSO email linking.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P7-N1/N2 | E-1 (fitur baru, canvas) |
| P7-N3 | E-2 / RG-02 |
| P7-N4 | coupling identitas |
