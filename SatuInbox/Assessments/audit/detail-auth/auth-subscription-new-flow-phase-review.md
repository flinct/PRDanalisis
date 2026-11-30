# Assessment Report — Review New Flow Auth + Subscription (per-Phase + Gap Register)

> **Logical name:** Assessment Report | **File role:** decision-bearing
> **Assessment Type:** Konsolidasi review new-flow (bukan as-built umum) + gap analysis, dibagi per phase
> **Owner:** Analyst (PM: Dany Christian) — Eng Lead: Naftal Yunior
> **Source Input:** User (chat, 2026-10-29): "review ulang detail semua yang berhubungan dengan auth & subscription, fokus di new flow, cari gap, bagi phase-nya: login / new register / register member / subscribe / + phase lain bila perlu."
> **Artifact Path:** `Assessments/audit/detail-auth/auth-subscription-new-flow-phase-review.md`
> **Version:** `v1.1` | **Previous:** `v1.0` (2026-10-29 initial) | **v1.1:** koreksi R-6/M-0b (D3+form member), form invite+gabung+shift, owner-ceiling rule flow invite (§4.3), readiness per-phase (§13)
> **Evidence base:** BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1` (code-verified). Canvas `auth.pen` (dibaca via pencil MCP, teks per-node).
> **Konsolidasi dari (jangan duplikasi):** `register-flow-new-design.md` (email-first + subscribe §8), `auth-flow-redesign-change-intake.md` (Phase-0 redesign + §9 session lifecycle + §12 Custom mode), `auth-register-onboard-subscription-audit.md` (Track K AUTH-01..12), `auth-subscription-flow-deep-review-assessment.md` (A-1..13), `landing-pricing-to-register-preselect-flow.md`, skill refs `register-flow-security-asbuilt.md` + `auth-session-lifecycle.md`.
> **Tanggal:** 2026-10-29 | **Status:** Draft — untuk Reviewer Gate A

---

## 0. Ringkasan Eksekutif

Review ini **mengkonsolidasikan** semua analisa auth+subscription yang tersebar di 6 artifact + 2 skill-reference ke dalam **7 phase** yang runut, fokus **new flow** (target, bukan as-built lama), lalu menandai **gap tersisa** per phase dengan bukti kode / canvas.

**Temuan besar sejak dokumen sebelumnya:**
1. **Canvas `auth.pen` jauh lebih lengkap dari yang terdokumentasi.** Selain happy-path, canvas sudah punya: error states per-step (register/verifikasi/lengkapi-profil/pilih-paket/pembayaran), loading state, email preview (owner + member, mobile+desktop), reset-password, **confirm email change (fitur baru, ditandai "belum ada di BE")**, under-maintenance, form inline-validation. → Beberapa gap lama (G2 never-subscribed, error states) **sudah ditutup di desain**, tinggal gap implementasi BE.
2. **Gap register email-first yang PALING kritis masih berdiri: tidak ada endpoint set-credential terpisah.** `RegisterDto` masih 5-field 1-step; tidak ada `POST /auth/set-password` / `complete-onboarding` untuk step-3 email-first. Ini **blocker implementasi**, bukan sekadar desain.
3. **Subscribe + pending-state gap** sudah di-review tuntas di `register-flow-new-design.md` §8 (CW-1/CW-2, GAP-1..4, N8-N13) — di sini hanya di-roll-up ke phase-nya.

**Verdict:** new flow **layak**, tapi ada **3 blocker P0/P1** yang harus ke-lock sebelum PRD v0: (B1) endpoint set-credential email-first, (B2) subscription gating belum ada di routing, (B3) money-path idempotency (AUTH-12).

---

## 1. Peta Phase (overview)

| Phase | Nama | Cakupan | Status new-flow |
|---|---|---|---|
| **P1** | **Login** | Existing-user auth, session, refresh, lockout, force-logout, deactivate | ✅ as-built matang; delta = dokumentasi + gap kecil |
| **P2** | **New Register (owner, email-first)** | email-only → verif → set-credential → lengkapi profil → create company | ⚠️ desain ada; **endpoint set-credential belum ada (blocker)** |
| **P3** | **Register Member (invited)** | token invite → validate-member → set username/password → join tenant | ✅ as-built ada; delta = email-first alignment + gap kecil |
| **P4** | **Subscribe** | pilih paket → widget APIBayar → pending → webhook → aktif | ⚠️ ada; gap pending-state (sudah di §8 register-flow-new-design) |
| **P5** | **Subscription Lifecycle Gating** | gating per-login: none / expiring (H-10) / expired-lock | ❌ gating belum ada di routing (D4/D5 change-intake) |
| **P6** | **Custom Mode (KYB upgrade)** | upgrade B2C → Contact CS → KYB → approval → superadmin activation | ⚠️ desain kanonik ada (§12); banyak komponen baru |
| **P7** | **Account Recovery & Email Change** | reset password, confirm email change, resend verif | ⚠️ reset ada; **confirm-email-change = fitur baru (canvas, belum BE)** |

> Phase tambahan di luar 4 yang user sebut: **P5** (gating lifecycle — inti "login tanpa/subscription habis"), **P6** (Custom mode), **P7** (recovery/email-change — muncul dari canvas).

---

## 2. PHASE 1 — LOGIN (existing user)

**Status:** as-built matang & code-verified. Bukan greenfield. Delta = dokumentasi + gap kecil.

### 2.1 As-built (ringkas, bukti di `reference/session-lifecycle-review-asbuilt.md`)
- `POST /auth/login` → `local.strategy` orchestrasi `validateInput → authenticateUser → getAuthRecord → validateAccountStatus → verifyPassword`.
- Gate login: `lockUntil>now` (locked), `!isActive` (disabled), `!emailVerified` (not-verified).
- Session **stateful revocable** (dicek cache per-request di gateway `jwt.strategy`), refresh rotation, lockout 5/15m, force-logout + reason enum, deactivate-user propagasi lintas service.

### 2.2 Gap tersisa (Phase 1)

| ID | Gap | Bukti | Prioritas |
|---|---|---|---|
| L-1 | **Refresh tanpa reuse-detection** (token dicuri tetap valid selama sesi aktif) | `refresh.strategy.ts` cuma cek `isActive`, tak compare token (= A-1) | P1 |
| L-2 | **FE tak re-validate sesi saat bootstrap** → user nonaktif masuk shell sampai request pertama | `authOption.ts` no server round-trip (= A-3) | P1 |
| L-3 | **Refresh perpendek sesi 7d→1d** (komentar salah) | `app.controller.ts:814` `ONE_DAY` (= A-6) | P2 |
| L-4 | **Refresh token plaintext** di DB | `session.schema.ts:45` (= A-7) | P2 |
| L-5 | **`deactivateUser` tak set reason** → FE tak tahu kenapa logout | (= A-8 / D13) | P3 |
| L-6 | **Logout hapus SEMUA sesi** (bukan current device) | `/logout` → `deleteAllSessionsByUserId` (= A-9) | P3 |
| L-7 | **Idle/absolute timeout tak tegas** (`lastActivity` tak di-enforce) | (= A-10 / D14) | P3 |
| **L-8 (X4)** | **Session-management belum jadi work-item** — logout-this-device vs logout-all + daftar sesi aktif + remote-terminate. 7-phase cuma L-6 (= setengah scope A-9). Field pendukung sudah ada. | deep-review A-9 (`:59`); `session.schema` punya `deviceId/deviceInfo/location/ipAddress/userAgent` | MED |
| **L-9 (X3)** | **Self-deactivate semantik `isActive`** — `PATCH /auth/deactivate` (self, mobile) berbagi `deactivateAuthByUserId` dgn expired. Saat lepas isActive utk expired (G-3), self-deactivate HARUS tetap blokir login. | `auth.controller.ts:629` (self) vs `:704` (expired) — jalur beda, fungsi sama | HIGH (konsistensi §15.7) |
| **L-10 (X5/A-13)** | **Idempotensi consumer `USER_DEACTIVATED`** (RabbitMQ) — handler harus idempotent + rekonsiliasi bila event hilang | deep-review A-13 (hardening) | P3 |

> L-1..7 sudah tercatat di deep-review (A-1..10). **L-8/L-9/L-10 = temuan orchestrator review §17** (X4 session-mgmt, X3 self-deactivate, A-13 idempotensi). Koreksi klaim lama "tidak ada gap login BARU": ADA — session-management (X4) + self-deactivate semantik (X3). Login tetap mature, tapi 3 item ini belum jadi work-item.

#### 2.2.1 X4 — Session-management (detail)

> Fold ke P1. Deep-review A-9 minta eksplisit: "logout this device = current sessionId; sediakan logout all + daftar sesi aktif + remote-terminate". 7-phase baru menangkap gap-nya (L-6), belum mendefinisikan target.

- **Logout-this-device:** `/logout` saat ini `deleteAllSessionsByUserId` (hapus semua). Target: hapus hanya `current sessionId`.
- **Logout-all:** sediakan opsi eksplisit (bukan default).
- **Daftar sesi aktif:** list sesi per user (device/location/lastActivity) dari `session.schema` (field sudah ada).
- **Remote-terminate:** user akhiri sesi device lain.
- **Prioritas MED** — UX, bukan blocker. Change class: `ADDITIVE_IMPROVEMENT`. Protected: jangan rusak force-logout (expired/admin) yang memang hapus-semua by-design.

---

## 3. PHASE 2 — NEW REGISTER (owner, email-first)

**Status:** desain ada (canvas D1-D3 + `register-flow-new-design.md`), tapi **endpoint inti belum ada**. Ini phase dengan gap implementasi terbesar.

### 3.1 Target flow
email-only (D1) → kirim link verif → "cek email" (D2) → klik link → **set username + password** → lengkapi profil (jenis usaha + nama usaha, D3) → create account + company → forced ke Pilih Paket (P4).

### 3.2 As-built vs target (bukti kode)

| Area | As-built | Target | Bukti |
|---|---|---|---|
| Register DTO | **5-field 1-step** (`fullName, email, username, phone, password`) | email-only step-1 | `register.dto.ts:23-55` (verified) |
| Set credential | **TIDAK ADA endpoint terpisah** | step-3 set username+password setelah verif | `auth.controller.ts` routes: register/validate-email/validate-member/reset-password — **tak ada `set-password`/`complete-onboarding`** |
| Verif token | ✅ ada, expiry 48h, enforced pre-login | gate antar-step | `register-flow-security-asbuilt.md` |
| Pending TTL | ✅ ada untuk invited member | adaptasi ke owner | `auth.schema.ts` TTL index |
| Jenis usaha | **TIDAK ADA** | enum 18 + Other | resolved Open-Q#2 (change-intake §11.2) |

### 3.3 Gap tersisa (Phase 2)

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| **R-1 (BLOCKER B1)** | **Tidak ada endpoint set-credential email-first** | step-3 (set username+password setelah klik link) tak punya endpoint. Opsi: (a) endpoint baru `POST /auth/complete-registration` (token + username + password + profil), atau (b) reuse pola `reset-password` (token→set-password) + `validate-member` (token→set username+password). **Reuse lebih kecil** tapi beda konteks (owner vs reset). Perlu keputusan + build. | **P0** |
| R-2 | **`RegisterDto` harus di-split** | step-1 jadi email-only; `fullName`/`phone` dibuang/pindah (Open-Q#1 resolved parsial: dibuang dari step-1). Butuh DTO baru + account-pending creation dari email saja. | P1 |
| R-3 | **Enumeration + rate-limit + normalisasi email** (RG-01/02/06) | carry fix ke endpoint email-first (1-field publik makin rawan). Normalisasi butuh migrasi akun existing (O5). | P1 |
| R-4 | **Token binding (NT4) & pending-surface (NT1) belum diverifikasi** | token saat ini generic string-match; perlu bind ke pending identity + pastikan pending tak punya surface lain. | P1 (verify) |
| R-5 | **`jenis usaha` + create-company wiring** | field baru di schema + DTO + flow create company di step-3. | P2 |
| **R-7 (X1)** | **D9: hapus approval gate non-custom self-serve (BEHAVIOR_CHANGE/REMOVAL)** | detail §3.4 | **HIGH** |
| **R-8 (X5)** | **CAPTCHA / anti-bot** di register email-first (1-field = rawan bot) | detail §3.5 | MED |
| **R-9 (X7)** | **Migrasi email-normalisasi (O5) sebagai work-item tersendiri** | detail §3.6 | MED (P1 berurutan) |
| ~~R-6~~ | ~~Lokasi set username/password di canvas belum ada screen~~ | **DIKOREKSI 2026-10-29 (user):** desain SUDAH ADA. Canvas D3 "Lengkapi Profil" (`W9Ka3`) berisi **Username + Password + Nama usaha + Jenis usaha** (4 field via component instance — ter-skip di scan awal, terbukti via `resolveInstances`). CTA "Buat akun & lanjut". → gap desain DITUTUP; yang tersisa murni **endpoint BE** (R-1). | ~~closed~~ |

> **R-1 adalah blocker utama new register.** Desain step-3 (D3) lengkap — set username+password+profil dalam satu screen. Yang belum ada = **endpoint BE** tempat D3 submit (set-credential email-first). D3 "Buat akun & lanjut" belum punya tujuan di `auth.controller.ts`.

### 3.4 R-7/X1 — Hapus approval gate non-custom self-serve (detail)

> Temuan orchestrator review §17 (X1). Change-intake deklarasikan sebagai scope inti (D9, effort L, `auth-flow-redesign-change-intake.md:31,63,135,148,162`), tapi 7-phase cuma mengimplikasikan di happy-path P2 — behavior-change eksplisit HILANG.

**As-built:** SEMUA company register → `onboarding → waiting_approval → approved/rejected` (`OnboardingStatusEnum` 4-state), manual admin approval gate (= AUTH-07). `proxy.ts` paksa non-APPROVED ke `/onboarding`.

**Target (D9):** non-custom **skip `waiting_approval`** → bayar → fitur kebuka (self-serve, tanpa approval manual). Custom (KYB) **pertahankan** approval (P6).

**Yang harus di-brief (behavior-change):**
- Rework `OnboardingStatusEnum` flow: non-custom conditional **bypass** waiting_approval (by package type / non-KYB).
- **Proteksi regresi:** approval gate masih dipakai custom (P6) — jangan hapus total, buat **conditional**, bukan removal buta.
- **Hubungan dengan P5:** gating pakai subscription-active, BUKAN approval-status untuk non-custom. (Kalau approval dilepas, gating jatuh ke subscription — konsisten P5.)
- `proxy.ts` `handleOnboardingRedirect` harus tahu beda custom vs non-custom.

**Keputusan PM tersisa (Open-Q#3 change-intake):** "non-custom benar-benar tanpa approval & tanpa KYC legal?" — perlu konfirmasi final. Default: ya (self-serve murni untuk non-custom).

**Change class:** `DEPRECATION_OR_REMOVAL` (approval untuk non-custom) + `BEHAVIOR_CHANGE`. Membalik AUTH-07. **Wajib Phase-0 eksplisit di brief**, bukan implicit di happy-path.

### 3.5 R-8/X5 — CAPTCHA / anti-bot (detail)

> Temuan §17 (X5). Rate-limit covered (R-3/throttle), tapi CAPTCHA 0 hit. Register email-first 1-field = permukaan bot/enumeration paling mudah (NT6).

- **Keputusan O4 (sudah ada):** risk-based, bukan always-on. Luncurkan dengan rate-limit ketat + monitoring; aktifkan CAPTCHA (Turnstile/hCaptcha) saat sinyal abuse.
- **Yang di-brief:** **wire hook CAPTCHA dari desain** (jangan retrofit mahal), enable on abuse signal. Hindari friksi happy-path hari-1.
- **Fold juga ke P3** (invite) + **P1** (lockout-as-DoS, A-12).
- Prioritas MED.

### 3.6 R-9/X7 — Migrasi email-normalisasi O5 (detail)

> Temuan §17 (X7). Diverifikasi: lowercase/normalize email = **0 hit** di auth-service+libs (`v2.7.0`). RG-06 masih berdiri (`User@X.com` ≠ `user@x.com`). O5 belum jadi work-item tersendiri (tersebar di R-3 parenthetical).

**Ini satu-satunya item yang menyentuh DATA EXISTING → risiko migrasi tertinggi.** 4 langkah berurutan (jangan 1-shot):
1. Deploy normalisasi (lowercase+trim di DTO+schema+query) untuk pendaftaran baru.
2. **Audit script:** group by `toLower(email)` → bucket >1 = konflik collide.
3. **Resolusi konflik manual/aturan** (bukan auto-merge buta): akun aktif/terverifikasi menang; cek owner-ceiling + company binding sebelum merge.
4. Normalisasi seluruh email existing + aktifkan unique index case-insensitive (collation `strength:2`).

- **Prioritas:** P1 tapi **berurutan**, butuh dry-run + backup (menyentuh identitas).
- **Work-item terpisah di brief** — bukan parenthetical. Bisa jadi bug-fix track sendiri (seperti AUTH-12) karena menyentuh data existing, independen dari email-first flow baru.

---

## 4. PHASE 3 — REGISTER MEMBER (invited)

**Status:** as-built ada & code-verified. New-flow = alignment ke email-first, bukan bangun baru.

### 4.1 As-built (bukti kode)
- `POST /auth/validate-member` (`auth.controller.ts:187`) → `validateMemberOnboarding({fullName, password, token, username})`: member set username+password+fullName pakai invite token.
- `GET /auth/user-info?token=` → resolve profil dari invite token (email prefilled).
- `POST /auth/member/:id/generate-member-password` (admin-triggered, `MemberSettingPermission.UPDATE`).
- `member/:id/activate` + `member/:id/deactivate` (admin).
- Pending TTL + dual email template (`/verification-member`) sudah ada.
- Canvas: `Email Verify Member` + email preview member (mobile+desktop) ada.
- **Canvas: form "Undang Member" DIBUAT 2026-10-29 (user request)** — frame `M · Undang Member` (`AOFeM`): title + Email member + Role dropdown (Admin/Agent/Supervisor) + **Shift dropdown (wajib, ditambah 2026-10-29)** + Nama (opsional) + note "undangan berlaku 48 jam · role dibatasi owner-ceiling" + CTA "Kirim undangan". Align `InviteMemberDto` (`email[]`, `role`, `shiftId`). Sebelumnya canvas hanya punya email-preview + settings "Kelola member", TANPA form owner-mengundang.
- **Canvas: form "Gabung Organisasi" (member set-credential) DIBUAT 2026-10-29 (user request)** — frame `M2 · Gabung Organisasi` (`IhgKk`): email readonly (dari undangan, "terverifikasi") + **Nama lengkap** (wajib bila belum diisi owner) + **Username** (opsional) + **Password** + CTA "Aktifkan akun & masuk". Ini form yang muncul SETELAH member klik verify-link — sebelumnya canvas hanya punya email-preview + landing verify, TANPA form input credential. Align dgn `RegisterMemberDto` (`token, fullName, username?, password, email?`) + endpoint `POST /auth/validate-member`.

### 4.2 Gap tersisa (Phase 3)

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| ~~M-0~~ | ~~Form "Undang Member" belum ada di canvas~~ | **DITUTUP 2026-10-29:** form dibuat di `auth.pen` (`AOFeM`). Owner undang via email + pilih role. | ~~closed (desain)~~ |
| ~~M-0b~~ | ~~Form input setelah verify (member set username/password/fullName) belum ada~~ | **DITUTUP 2026-10-29 (user):** form "Gabung Organisasi" dibuat (`IhgKk`) — email readonly + fullName (wajib bila kosong) + username (opsional) + password + CTA aktifkan. Align `validate-member`. | ~~closed (desain)~~ |
| M-1 | **Member flow masih minta `fullName`** di `validate-member` | kalau owner email-first membuang fullName, member perlu diselaraskan (konsisten atau sengaja beda?). Keputusan konsistensi. | P2 |
| M-2 | **Enumeration/rate-limit** sama seperti owner (RG-01/02) juga kena endpoint member | carry fix. | P2 |
| M-3 | **Member tak lewat subscription gate** (join tenant existing) | pastikan member ikut status subscription tenant (kalau tenant expired, member juga locked — lihat P5). Wiring. | P2 |
| ~~M-4~~ | ~~Endpoint "undang member" perlu dikonfirmasi~~ | **DIVERIFIKASI 2026-10-29 — ADA:** `POST /member/invite` (`member.controller.ts:194`, `InviteMemberDto`: `email: string[]` + `role: ObjectId`, perms `MemberSettingPermission.CREATE`, throttle 10/mnt) + `POST /member/:id/resend-invitation` + `GET /member/invited` (pending list). Endpoint invite-send matang. | ~~closed~~ |
| M-5 | **BE support multi-email bulk invite (`email: string[]`), form canvas `AOFeM` single-email** | nuansa desain: endpoint bisa undang banyak sekaligus; form canvas 1 email. Keputusan: form single (sederhana) atau tambah multi-email chips sesuai kapabilitas BE. | P3 (desain) |
| **M-9 (X5)** | **CAPTCHA / anti-bot di endpoint invite** | invite 1-field email publik → carry hook CAPTCHA sama seperti register (§3.5). Risk-based, wire-now-enable-on-abuse. | MED |

> Member flow **paling matang** dari ketiga register path. Endpoint lengkap (invite-send + validate + resend). Gap utama = konsistensi dengan owner email-first + ikut gating tenant.

### 4.3 Permission rule untuk flow invite member (ditambah 2026-10-29)

> User: "tambahkan rule owner-ceiling ke flow invite member." Aturan owner-ceiling sudah di-lock di `owner-ceiling-permission-rule-assessment.md` tapi **0% terimplementasi** (grep `ceiling|ownerPermission|subset` di auth+people service = 0 hit). Flow invite baru adalah **write-path baru yang WAJIB kena guard ceiling** — bukan cuma `updatePermissions`.

**Aturan yang berlaku saat invite / assign role member:**

| # | Rule | Enforcement point | Status |
|---|---|---|---|
| **PR-1** | **Role yang di-assign saat invite HARUS ⊆ permission owner** (owner-ceiling). Member tak boleh diundang dengan role ber-permission > owner. | `POST /member/invite` (`member.controller.ts:194`) + `updateRoleMember` (`:263`) — tambah guard `rolePermissions ⊆ ownerPermissions` sebelum create pending member. | ❌ belum ada (gap baru) |
| **PR-2** | **FE: dropdown Role di form invite difilter** ke role yang ⊆ owner; role > owner disabled + badge "dibatasi owner". | Form canvas `AOFeM` role dropdown. | ❌ desain (note sudah ditambah) |
| **PR-3** | **Owner permission turun → member terundang/aktif dengan role out-of-ceiling di-reconcile** (strip) async event-driven. | Jalur reconcile owner-ceiling (Q4 async, `ROLE_CHANGED` session invalidate). | ❌ belum ada |
| **PR-4** | **SUPER_ADMIN bypass** ceiling (platform lintas tenant). Pengundang SUPER_ADMIN tak dibatasi owner company. | Guard skip bila aktor SUPER_ADMIN (Q5). | ❌ belum ada |
| **PR-5** | **Permission untuk MENGUNDANG** = `MemberSettingPermission.CREATE`; **mengubah role** = `MemberSettingPermission.UPDATE`. Perlu keputusan: pisah `invite` vs `assign_role` permission atau cukup ini. | `@RequirePermissions` di controller (sudah ada, perlu review granularity). | ⚠️ ada tapi perlu keputusan |

**Delta gap Phase 3 (permission):**

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| M-6 | **Owner-ceiling tak di-enforce di invite + updateRoleMember** | write-path invite/assign-role assign role apa saja tanpa cek ⊆ owner. Tambah guard (PR-1). Bagian dari implementasi owner-ceiling rule. | **P1** |
| M-7 | **FE role dropdown invite belum difilter owner-ceiling** (PR-2) | dropdown canvas statis; harus dibatasi ke role ⊆ owner + badge. | P2 |
| M-8 | **`shiftId` wajib di `InviteMemberDto`** — form canvas sebelumnya tak punya | **DITUTUP 2026-10-29:** field Shift ditambah ke `AOFeM`. (Keputusan tersisa: default shift bila belum ada data shift?) | P2 (sebagian closed) |

---

## 5. PHASE 4 — SUBSCRIBE

**Status:** ada; gap pending-state sudah di-review tuntas di `register-flow-new-design.md` §8. Di sini roll-up + pointer.

### 5.1 Ringkas
- Flow: Pilih Paket (D4) → **widget APIBayar hosted** (D5, metode di widget) → Pembayaran Pending → webhook `Paid/Expired/Cancelled`.
- Payment 100% webhook-driven, tak ada inquiry/polling.

### 5.2 Gap tersisa (Phase 4) — detail di §8 register-flow-new-design

| ID | Gap | Prioritas | Ref |
|---|---|---|---|
| S-1 (CW-1) | Tutup widget setelah bayar, webhook hilang → Pending abadi, tak ada reconcile | P1 | N8 |
| S-2 (CW-2) | Tutup widget tanpa bayar → Pending menggantung, tak ada expiry processor | P1 | N9 |
| S-3 (AUTH-12, **BLOCKER B3**) | Topup webhook double-credit (money path) | **P0** | N10 |
| S-4 (GAP-1) | `requestPaymentBill` tanpa guard pending → paymentLog menumpuk | P1 | N12 |
| S-5 (GAP-2) | Tombol "Batalkan" frame pending tanpa handler BE | P2 | N13 |
| S-6 | Frame pen `JTFiJ` masih tampilkan metode in-house (harus launcher widget) | P2 (desain) | N11 |
| S-7 | **Landing pricing → preselect plan** tidak ada (plan-intent handoff) | P2 | `landing-pricing-to-register-preselect-flow.md` |

---

## 6. PHASE 5 — SUBSCRIPTION LIFECYCLE GATING

**Status:** ❌ **belum ada di routing.** Ini inti skenario user "login tanpa subscription / subscription akan habis / subscription habis". Canvas punya hasil visual (banner H-10, lock) tapi logika gate tidak ada.

### 6.1 Target (change-intake §4.2)
- none/never-subscribed → force `/subscription`.
- ACTIVE, `endDate - now > 10d` → normal.
- ACTIVE, `endDate - now ≤ 10d` → normal + banner "akan habis" (fitur tetap buka).
- EXPIRED/past-grace → force `/subscription` + **semua fitur locked**.

### 6.2 As-built
- BE **punya** `SubscriptionStatusEnum` (ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING) + grace 10d + expiry processor set EXPIRED.
- **TAPI** tak terhubung ke JWT/routing FE. `proxy.ts` gating onboarding-only; token tak bawa subscription state.

### 6.3 Gap tersisa (Phase 5)

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| **G-1 (BLOCKER B2)** | **Subscription state tak masuk JWT + tak ada `handleSubscriptionRedirect`** | gating subscription belum ada sama sekali di routing. Zero-perf → state via JWT claim, refresh event-driven (bukan fetch per-request). | **P1** |
| G-2 | **Banner pre-expiry (H-10) belum ada** | hitung `daysUntilExpiry` dari `endDate`; beda dari grace. Canvas D6 ada, logika belum. | P2 |
| G-3 | **Definisi "locked" belum di-lock** | route-level (force `/subscription`) vs feature-level. Default lazy route-level. (Open-Q#5) | P1 (keputusan) |
| G-4 | **Grace 10d: buka atau lock?** | Open-Q#4 belum resolved. | P1 (keputusan) |
| G-5 | **JWT staleness** | bayar/expired tapi JWT lama → gating salah. Event refresh + revalidate di `/subscription` entry. | P2 |
| G-6 | **"never-subscribed" vs "expired" copy berbeda** (G2 lama) | keduanya force `/subscription` tapi pesan beda. Canvas punya D7 (habis) — cek apakah ada screen never-subscribed. | P3 |

---

## 7. PHASE 6 — CUSTOM MODE (KYB upgrade)

**Status:** desain kanonik ada (change-intake §12). Banyak komponen baru. Ringkas di sini; detail di §12 change-intake.

### 7.1 Flow (kanonik §12)
User sudah subscribe B2C → pilih "Custom mode" di halaman subscription → **Contact CS (gate)** → CS buka akses KYB → isi KYB (legal NIB/NPWP/NIK + jenis usaha) → waiting_approval → approve → **superadmin aktifkan fitur** → custom package spesifik aktif.

### 7.2 Gap tersisa (Phase 6)

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| C-1 | **Entry "Custom mode"** di halaman subscription belum ada | tombol + guard "hanya user subscribed" (D12). | P2 |
| C-2 | **Gate Contact CS → unlock KYB** | flag `kyb_unlocked` per company + channel CS (D13). CS manual atau in-app? (R10) | P2 |
| C-3 | **Custom package per-user** | assign `isCustom` package ke company post-approval, tampilkan hanya untuk user tsb (D14). | P2 |
| C-4 | **Superadmin feature activation** | feature-flag per company + UI + enforcement (D10). Default kasar per-paket (R7). | P2 |
| C-5 | **REJECTED screen (AUTH-02 P0)** | `ManageOnboardingPage` blank di REJECTED **dan** APPROVED. Canvas D8 cuma happy-path. | **P0** |
| C-6 | **Custom = replace paket atau add-on?** proration? (R8) | keputusan produk. | P1 (keputusan) |
| C-7 | **Status B2C selama proses KYB** (R9) | default B2C tetap aktif sampai custom approved. | P2 (keputusan) |

---

## 8. PHASE 7 — ACCOUNT RECOVERY & EMAIL CHANGE

**Status:** phase baru dari canvas. Reset-password ada; **confirm-email-change = fitur baru belum di BE**.

### 8.1 As-built vs canvas

| Kapabilitas | As-built | Canvas | Status |
|---|---|---|---|
| Reset password | ✅ `send-link-reset-password` + `validate-reset-token` + `reset-password` (expiry 30m) | ✅ reset screen mobile+desktop | ADA |
| Resend verif | ✅ `send-email-verification` | ✅ (D2 kirim ulang) | ADA, tapi throttle longgar |
| **Confirm email change** | ❌ **0 hit di BE** | ✅ canvas "CONFIRM EMAIL CHANGE — fitur baru, belum ada di BE" (ditandai sendiri) | **GAP — fitur baru** |
| Change password (logged-in) | ✅ `change-password` | — | ADA |

### 8.2 Gap tersisa (Phase 7)

| ID | Gap | Detail | Prioritas |
|---|---|---|---|
| E-1 | **Confirm email change = fitur baru** | canvas sudah desain screen-nya + menandai "belum ada di BE". Butuh endpoint + token flow (mirip verif) + binding ke akun existing + anti-takeover (konfirmasi ke email LAMA & BARU). | P2 |
| E-2 | **Resend verif throttle longgar** (RG-02 / O3) | butuh limit ketat khusus resend: 1/60s + max 5/jam/email (cegah email-bombing). | P1 |
| E-3 | **Reset-password expiry 30m** | sesuai best-practice (beda dari verif 48h). Tidak perlu diubah — dicatat agar tak salah fix. | — (OK) |

---

## 9. Gap Register — Konsolidasi (fokus permintaan user)

> User spesifik: "cari apakah masih ada gap" + "new register / register member". Rangkuman gap register murni (P2 + P3):

| # | Gap | Phase | Blocker? | Prioritas |
|---|---|---|---|---|
| 1 | **Tidak ada endpoint set-credential email-first** (step-3) — D3 submit belum punya tujuan BE | P2 | **YA (B1)** | P0 |
| 2 | `RegisterDto` masih 5-field 1-step, belum email-only | P2 | — | P1 |
| 3 | Enumeration + rate-limit + normalisasi email (RG-01/02/06) | P2+P3 | — | P1 |
| 4 | Token binding (NT4) + pending-surface (NT1) belum diverifikasi | P2 | — | P1 (verify) |
| ~~5~~ | ~~Screen set-credential belum ada di canvas~~ → **DIKOREKSI: D3 SUDAH ada username+password+profil** | P2 | — | ~~closed~~ |
| 6 | Member masih minta fullName (konsistensi owner) | P3 | — | P2 |
| 7 | Member ikut subscription gate tenant | P3 | — | P2 |
| 8 | `jenis usaha` schema + create-company wiring | P2 | — | P2 |
| 9 | Multi-email bulk invite (BE `string[]`) vs form single-email | P3 | — | P3 (desain) |

> **Koreksi 2026-10-29 (user):** (a) R-6/#5 salah — D3 Lengkapi Profil SUDAH berisi username+password+nama-usaha+jenis-usaha; gap desain register ditutup, sisa murni endpoint BE (B1). (b) Form "Undang Member" dibuat di canvas (`AOFeM`); endpoint invite-send `POST /member/invite` terverifikasi ADA.

---

## 10. Blocker Ringkas (harus lock sebelum PRD v0)

| ID | Blocker | Phase | Kenapa blocker |
|---|---|---|---|
| **B1** | Endpoint set-credential email-first belum ada | P2 | Seluruh new register bergantung step-3; belum ada endpoint sama sekali |
| **B2** | Subscription gating belum ada di routing | P5 | Inti skenario "login tanpa/subscription habis" tak bisa jalan tanpa ini |
| **B3** | AUTH-12 topup double-credit (money path) | P4 | Flow subscribe makin bergantung webhook; bug uang aktif |

Keputusan produk yang menggantung (bukan teknis): G-3/G-4 (locked + grace semantik), C-6 (custom replace/add-on), M-1 (member fullName konsistensi).

---

## 11. Diagram — Peta Phase & Dependency

```mermaid
flowchart LR
    P1["P1 Login — matang"] --> P5
    P2["P2 New Register — blocker B1"] --> P4
    P3["P3 Register Member — matang"] --> P5
    P4["P4 Subscribe — gap pending"] --> P5
    P5["P5 Gating Lifecycle — blocker B2"] --> P6
    P5 --> P7
    P6["P6 Custom Mode — komponen baru"]
    P7["P7 Recovery & Email Change — confirm-email baru"]

    classDef block fill:#fdd,stroke:#c00,color:#000;
    classDef ok fill:#d4edda,stroke:#28a745,color:#000;
    classDef warn fill:#fff3cd,stroke:#d39e00,color:#000;
    class P1,P3 ok
    class P2,P5 block
    class P4,P6,P7 warn
```

---

## 12. Next Step (governance)

- **Reviewer Gate A** atas review per-phase ini.
- Lock 3 blocker (B1 endpoint set-credential, B2 gating, B3 AUTH-12) + keputusan produk menggantung ke PM/Eng Lead.
- Verifikasi R-4 (NT1 pending-surface + NT4 token-binding) di kode — lanjutan code-check.
- Fold temuan baru (P7 confirm-email-change, canvas error-state coverage) ke change-intake / PRD v0.
- Dokumen ini **tidak menggantikan** artifact sumber — ia peta konsolidasi. Detail tetap di masing-masing (§8 subscribe, §12 custom, Track K, A-1..13).

---

## 13. Readiness ke Change Intake Brief — per Phase (2026-10-29)

> User: "suggest sudah bisa naik ke brief belum, per phase." Governance SatuInbox = **governed** (`change-management.md` §Proportionality): semua product-behavior change wajib brief versioned + approval. **Kriteria "siap brief":** (a) current-state code-verified ✓, (b) scope/behavior jelas, (c) blocker tersisa = **teknis/implementasi** (boleh jadi open-question DI brief), BUKAN **ambiguitas behavior yang belum diputuskan PM** (itu harus di-lock dulu). Blocker implementasi TIDAK menghalangi brief; keputusan-produk yang menggantung MENGHALANGI.

### 13.1 Verdict ringkas

| Phase | Siap brief? | Alasan singkat |
|---|---|---|
| **P1 Login** | ✅ **SIAP** (Document + minor Add) | as-built matang & code-verified; gap = hardening teknis, bukan behavior baru. Brief = dokumentasi + L-1..7 sebagai open-question. |
| **P2 New Register** | ✅ **SIAP** | current-state verified, desain D1-D3 lengkap, scope jelas. B1 (endpoint set-credential) = blocker TEKNIS → open-question di brief, bukan ambiguitas. 1 keputusan kecil (R-2 fullName/phone drop). |
| **P3 Register Member** | ✅ **SIAP** | paling matang; endpoint lengkap, form lengkap (invite+gabung+shift), rule owner-ceiling jelas. Blocker = implementasi ceiling (PR-1). Open-question: M-1 (fullName konsistensi), PR-5 (granularity perm). |
| **P4 Subscribe** | ⚠️ **SIAP BERSYARAT** | flow + pending-state tuntas di-review. TAPI 1 prasyarat eksternal: N8 inquiry APIBayar (kapabilitas vendor belum dikonfirmasi) + B3 AUTH-12 (money, harus fix). Brief boleh naik dengan N8 sebagai assumption/open-question eksplisit. |
| **P5 Gating Lifecycle** | ⚠️ **SIAP BERSYARAT** (revisi §15, naik dari BELUM) | BE grace+expiry matang; gap = FE routing. G-3 di-lock user 2026-10-29: expired = route-locked (login ulang TETAP bisa, force /subscription). **Konflik as-built:** expired saat ini `deactivateAuthByUserId` → blokir login → HARUS diubah (§15.7). COMPOSITE behavior-change. |
| **P6 Custom Mode** | ⚠️ **SIAP BERSYARAT** (revisi §16, naik dari BELUM) | 3 keputusan di-lock user 2026-10-29: C-6 replace, R10 manual admin toggle, C-sa hybrid (RBAC granular reuse + feature-flag tipis per-company). Scope bisa dikunci. Reuse: company.owner, isCustom, onboarding-4state, upgrade engine. |
| **P7 Recovery & Email Change** | ⚠️ **SIAP BERSYARAT** | reset/resend = as-built (dokumentasi). Confirm-email-change = fitur baru tapi desain canvas jelas + pola mirip verif → bisa brief. E-2 (throttle resend) teknis. |

### 13.2 Detail per phase

#### P1 Login — SIAP (brief tipe Document + minor Add)
- **Change class:** `ADDITIVE_IMPROVEMENT` (hardening) + dokumentasi. Bukan new behavior.
- **Current-state:** ✅ code-verified matang (session stateful, refresh rotation, lockout, force-logout, deactivate).
- **Scope jelas:** dokumentasikan lifecycle + fold L-1..7 sebagai hardening backlog.
- **Blocker:** tak ada yang menghalangi. L-1/L-2 (P1) = teknis, masuk open-question brief.
- **Keputusan produk menggantung:** tak ada.

#### P2 New Register — SIAP
- **Change class:** `BEHAVIOR_CHANGE` (register 1-step → email-first 2-step).
- **Current-state:** ✅ verified (`RegisterDto` 5-field, no set-credential endpoint, verif token 48h ada, pending TTL ada).
- **Scope jelas:** D1 email → D2 verif → D3 set username+password+profil. Desain canvas lengkap.
- **Blocker teknis (open-question di brief):** B1 endpoint set-credential, R-3 (enum/rate-limit/normalisasi + migrasi), R-4 (verify NT1/NT4).
- **Keputusan produk menggantung:** R-2 (fullName/phone benar dibuang?) — kecil, resolved parsial. **Tidak menghalangi brief**, catat sebagai 1 OQ.

#### P3 Register Member — SIAP
- **Change class:** `ADDITIVE_IMPROVEMENT` (endpoint & form ada; tambah ceiling + align email-first).
- **Current-state:** ✅ verified lengkap (invite/validate/resend endpoint, `InviteMemberDto` email[]+role+shiftId, form canvas invite+gabung+shift dibuat).
- **Scope jelas:** owner-ceiling rule PR-1..5 terdefinisi.
- **Blocker teknis:** M-6 (enforce ceiling di invite/updateRoleMember) — implementasi, bagian owner-ceiling rule.
- **Keputusan produk menggantung:** M-1 (member fullName konsistensi owner), PR-5 (pisah perm invite vs assign-role), M-8 (default shift). Semua **kecil → OQ di brief**, tidak menghalangi.

#### P4 Subscribe — SIAP BERSYARAT
- **Change class:** `ADDITIVE_IMPROVEMENT` + `BEHAVIOR_CHANGE` (pending-state handling + reconcile).
- **Current-state:** ✅ verified tuntas (webhook-driven, no inquiry, guard pending asimetris).
- **Scope jelas:** CW-1/CW-2 + N8-N13 terdefinisi.
- **Prasyarat eksternal (bukan keputusan internal):** N8 kapabilitas inquiry APIBayar — belum dikonfirmasi vendor. **Brief boleh naik** dengan ini sebagai assumption + OQ ke Eng Lead/vendor.
- **Blocker:** B3 AUTH-12 (money) — harus fix, tapi standalone, tak menghalangi scoping brief.

#### P5 Gating Lifecycle — BELUM (lock keputusan dulu)
- **Change class:** `NEW_CAPABILITY` (subscription gating di routing = nol as-built).
- **Current-state:** ✅ verified (status enum + grace + expiry processor ada; TIDAK terhubung routing).
- **Yang menghalangi:** 2 keputusan-produk mengubah behavior inti —
  - **G-3:** "locked" = route-level (force /subscription) atau feature-level disable? → beda scope implementasi jauh.
  - **G-4:** grace 10d = fitur buka atau lock?
  - Tanpa keputusan ini, in-scope/out-scope brief tak bisa dikunci.
- **Rekomendasi:** `HOLD_NEEDS_DISCOVERY` → clarify PM dulu (G-3/G-4), baru brief.

#### P6 Custom Mode — BELUM (paling ambigu)
- **Change class:** `NEW_CAPABILITY` (KYB upgrade + superadmin feature activation).
- **Current-state:** ✅ verified (isCustom flag ada; KYB/CS-gate/feature-flag/superadmin-UI = nol).
- **Yang menghalangi:** C-6 (custom replace paket vs add-on?), R10 (gate CS manual/in-app?), scope superadmin feature-flag (kasar per-paket vs granular per-fitur), C-5 REJECTED screen (P0 blank).
- **Rekomendasi:** `HOLD_NEEDS_DISCOVERY` — komponen terbanyak + keputusan produk terbanyak. Brief terakhir.

#### P7 Recovery & Email Change — SIAP BERSYARAT
- **Change class:** reset/resend = `ADDITIVE_IMPROVEMENT`/dokumentasi; confirm-email-change = `NEW_CAPABILITY`.
- **Current-state:** ✅ verified (reset/resend/change-password ada; confirm-email-change 0-hit BE, desain canvas ada).
- **Scope jelas:** pola confirm-email mirip verif (token + binding + konfirmasi email lama & baru).
- **Blocker teknis:** E-1 endpoint confirm-email (baru), E-2 throttle resend. Keduanya teknis → OQ.
- **Bisa brief** bersama atau terpisah dari P2 (keduanya auth-token flow).

### 13.3 Rekomendasi urutan brief

| Urutan | Phase(s) | Alasan |
|---|---|---|
| **1** | **P3 Register Member** | paling siap & lengkap; owner-ceiling rule jadi anchor. |
| **2** | **P2 New Register** (+ P7 confirm-email) | desain lengkap; satukan auth-token flow (verif + set-credential + confirm-email). |
| **3** | **P1 Login** | Document + hardening; cepat, standalone. |
| **4** | **P4 Subscribe** | setelah B3 (AUTH-12) + konfirmasi N8 APIBayar. |
| **5** | **P5 Gating** | SETELAH clarify G-3/G-4 ke PM. |
| **6** | **P6 Custom Mode** | terakhir; butuh discovery terbanyak. |

### 13.4 Keputusan PM yang WAJIB di-lock sebelum brief phase terkait

| OQ | Keputusan | Blokir phase |
|---|---|---|
| G-3 | "locked" = route-level vs feature-level | P5 |
| G-4 | grace 10d = fitur buka atau lock | P5 |
| C-6 | Custom = replace paket atau add-on | P6 |
| R10 | gate Contact CS = manual (admin toggle) atau in-app | P6 |
| C-sa | superadmin feature-flag = kasar per-paket atau granular | P6 |

> **Kesimpulan:** **P1, P2, P3 sudah bisa naik ke Change Intake Brief sekarang** (P3 duluan). **P4, P7 bersyarat** (prasyarat eksternal/standalone fix, boleh brief dengan OQ). **P5, P6 BELUM** — harus lock keputusan-produk (G-3/G-4, C-6/R10/superadmin-scope) via clarify PM dulu. Blocker teknis (B1/B3/ceiling) TIDAK menghalangi brief — masuk sebagai open-question.

---

## 14. Deep-dive P4 Subscribe — kesiapan brief (2026-10-29)

> User: "bahas P4 subscribe dulu." Analisa detail apakah P4 benar-benar bisa naik brief, pisahkan **yang sudah mature** vs **yang baru** vs **yang menghalangi**.

### 14.1 Revisi penilaian: P4 LEBIH SIAP dari verdict §13

Penilaian §13 menandai P4 "bersyarat" karena N8 (inquiry APIBayar) + B3 (AUTH-12). Setelah verifikasi kode lebih dalam, **inti mesin subscribe ternyata mature** — yang "baru" hanya lapisan pending-state. P4 **bisa naik brief sekarang** dengan N8 sebagai OQ eksplisit.

### 14.2 Yang SUDAH MATURE (code-verified `v2.7.0`) — jangan bangun ulang

| Kapabilitas | Bukti | Catatan |
|---|---|---|
| Pilih paket + add-on + voucher + proration | `payment.controller.ts`, `calculateProrata` | AUTH-08 verified |
| **Upgrade** (carry-over quota + cancel old) | `subscription.service.ts:707-729` (`isUpgrade` read old usage → carry-over → cancel old) | mature |
| **Downgrade** (delayed transition via processor) | `:687-689` `handleIsPaidDowngrade` + `downgrade-transition.processor.ts` | diaktifkan di `oldSub.endDate`, bukan instan |
| **Renewal** (extend period) | `payment.service.ts:777-788` (`periodStart >= endDate` → extend + re-emit auto-renew) | mature |
| Tier-order guard | `LOWER_PACKAGE_NOT_ALLOWED`, `SAME_PACKAGE_SHORTER_DURATION` | cegah downgrade ilegal |
| Quota roll-over type-dependent | `quota-usage.service.ts` (CHANNEL/AGENT carry, BROADCAST reset) | AUTH-09 verified |
| Wallet/topup/invoice/billing-cycle | `wallet.service.ts`, billing-cycle repo | ada |
| Payment gateway (APIBayar) + webhook | `gateway.service.ts`, `payment-webhook.controller.ts` | ada |

→ **Scope brief P4 TIDAK mencakup membangun ulang ini.** Ini protected existing behavior.

### 14.3 Yang BARU / GAP di P4 (isi scope brief)

| ID | Item | Jenis | Prioritas |
|---|---|---|---|
| S4-a (B3/AUTH-12/N10) | **Topup webhook double-credit** — guard idempotency sebelum `$inc` | Bug-fix money (standalone) | **P0** |
| S4-b (CW-1/N8) | **Status-inquiry/reconcile ke APIBayar** — tutup webhook-hilang | New (prasyarat vendor) | P1 |
| S4-c (CW-2/N9) | **Pending-payment expiry processor** (billing + topup) | New behavior | P1 |
| S4-d (GAP-1/N12) | **Guard pending di `requestPaymentBill`** (cegah paymentLog menumpuk) | Bug-fix | P1 |
| S4-e (GAP-2/N13) | **Handler tombol "Batalkan"** frame pending | New (kecil) | P2 |
| S4-f (N11) | **Revisi frame pen `JTFiJ`** jadi launcher widget (hapus metode in-house) | Desain | P2 |
| S4-g (S-7) | **Landing pricing → preselect plan** (plan-intent handoff) | New (lintas repo) | P2 |
| **S4-h (X6)** | **Dependency lock naming + harga paket** — prasyarat brief P4 (detail §14.6) | Sequencing blocker | MED |

### 14.4 Keputusan behavior P4 — status lock

> Yang menentukan apakah scope brief bisa dikunci. Cek: ada keputusan-produk menggantung yang menghalangi?

| OQ | Pertanyaan | Status | Menghalangi brief? |
|---|---|---|---|
| P4-OQ1 | Metode pembayaran di widget APIBayar (bukan layar SatuInbox) | ✅ **LOCKED** (user 2026-10-29, §8.0) | Tidak |
| P4-OQ2 | Ganti paket saat expired = proration atau fresh billing? (Open-Q#7 lama) | ⚠️ mekanisme ADA (upgrade/downgrade/renewal); tinggal pilih mana untuk "expired → bayar" | **Tidak** — default: renewal (paket sama) / upgrade-downgrade (ganti) pakai mesin existing. Catat OQ, tak blok. |
| P4-OQ3 | Kapabilitas inquiry APIBayar (N8) ada? | ❌ belum dikonfirmasi vendor | **Tidak** — OQ eksternal di brief; bila tak ada, fallback TTL-expiry (S4-c) |
| P4-OQ4 | "Batas waktu" pending = ikut APIBayar atau SatuInbox set TTL sendiri? | ⚠️ perlu align | **Tidak** — default ikut APIBayar + TTL-expiry SatuInbox sebagai jaring; catat OQ |

→ **Tidak ada keputusan-produk P4 yang benar-benar menghalangi.** P4-OQ1 sudah locked; sisanya punya default aman + mekanisme existing. Beda dari P5 (G-3/G-4 betul-betul mengubah scope).

### 14.5 Verdict P4 final

**✅ P4 SIAP naik Change Intake Brief sekarang**, dengan catatan:
- **Change class:** `COMPOSITE_CHANGE` — `ADDITIVE_IMPROVEMENT` (pending-state handling) + 1 `bug-fix` P0 standalone (AUTH-12).
- **Protected behavior (wajib di brief §4.3):** mesin proration/upgrade/downgrade/renewal/quota-rollover — JANGAN rusak.
- **In-scope:** S4-a..g (pending-state, inquiry/reconcile, expiry, guard, cancel handler, frame revisi, plan-preselect).
- **Open-question di brief (tak menghalangi):** P4-OQ2/3/4 + N8 vendor-check.
- **Prasyarat eksekusi (bukan prasyarat brief):** AUTH-12 fix sebaiknya jalan paralel/duluan (money bug aktif).

> **Rekomendasi:** P4 boleh naik brief **bareng atau setelah P3**. AUTH-12 bisa dipisah jadi bug-fix track sendiri (tak perlu nunggu brief). Satu aksi konkret yang mempercepat: **tanya Eng Lead/vendor apakah APIBayar punya endpoint inquiry status transaksi** — menentukan S4-b vs fallback S4-c.

### 14.6 S4-h/X6 — Dependency lock naming + harga paket (detail)

> Temuan orchestrator review §17 (X6). Change-intake §11.3 (`auth-flow-redesign-change-intake.md:244-253`): "Auth flow tak bisa final sebelum naming + angka paket di-lock." Bukan gap scope, tapi **sequencing blocker** — P4 mendarat di halaman Pilih Paket (D4) + Pembayaran (D5) yang menampilkan paket.

**Konflik yang belum diluruskan:**
- Canvas D4 (`QarLx`) masih pakai **angka LAMA**: Starter/Growth/Business 299rb/799rb/1.499rb.
- Spec final redesign: **199rb/699rb/1.499rb** + member 2/3/5.
- Naming paket belum di-lock: opsi Flow/Connect/Command vs Basic/Silver/Gold vs Essential/Premium/Enterprise (lihat `subscription/package-naming-research.md`).

**Implikasi P4:**
- D4/D5 brief **tak bisa final** sebelum naming + harga paket locked (dependency ke redesign subscription).
- Setelah lock: update canvas D4/D5 ke paket final + sinkron S4-g (plan-preselect pakai paket final).

**Bukan blocker SCOPE (isi P4 jelas), tapi blocker SEQUENCING** — brief P4 boleh disusun, tapi angka/nama paket jadi placeholder sampai redesign subscription di-lock. Catat sebagai prasyarat eksplisit + dependency ke artifact naming/pricing. Prioritas MED.

---

## 15. Deep-dive P5 Gating Lifecycle — kesiapan brief (2026-10-29)

> User: "bahas P5 gating." Verifikasi kode lebih dalam mengubah penilaian: **BE-side gating jauh lebih matang**, grace & expired-enforcement sudah ada. Gap sebenarnya **FE routing + JWT claim**, bukan "nol gating".

### 15.1 Revisi penilaian: sebagian besar BE SUDAH ADA

§13 menandai P5 "BELUM — gating nol". Setelah grep mendalam, yang nol **hanya sisi FE routing**. BE sudah punya rantai expiry→grace→force-logout lengkap.

### 15.2 Yang SUDAH MATURE di BE (code-verified `v2.7.0`)

| Kapabilitas | Bukti | Implikasi G-3/G-4 |
|---|---|---|
| **Grace 10 hari = subscription tetap ACTIVE** | `subscription.constant.ts:70` `GRACE_PERIOD_DAYS=10`; expiry processor **"bounce" selama grace belum lewat** (`subscription-expiry.processor.ts:95-109`) → EXPIRED hanya di-set **setelah grace + billing unpaid** | **G-4 sebagian terjawab:** selama grace, status masih ACTIVE → fitur BUKA by-design. Keputusan tersisa hanya "tampilkan banner/notice beda saat dalam grace?" |
| **Expired → force-logout + deactivate** | EXPIRED → `deactivateOrganizationMembers` (`member.service.ts:1373`) → emit `SUBSCRIPTION_EXPIRED` per user → auth-service `deactivateAuthByUserId` + `deleteAllSessionsByUserId` + set reason `SUBSCRIPTION_EXPIRED` (`app.controller.ts:696-716`) | **G-3 sebagian terjawab:** enforcement expired as-built = **full logout** (feature-level lock paling keras), bukan cuma route redirect |
| Reason enum + FE toast | `SessionInvalidationReasonEnum.SUBSCRIPTION_EXPIRED` + `SESSION_INVALIDATION_MESSAGES` | FE sudah bisa tampilkan alasan logout |
| Status enum lengkap | ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING | state machine ada |
| Reminder schedule (pre-expiry) | `REMINDER_DEFAULTS` + notification `SUBSCRIPTION_EXPIRED` | basis banner H-10 ada di notif |

### 15.3 Yang masih GAP (murni FE routing + claim)

| ID | Gap | Bukti | Jenis |
|---|---|---|---|
| G5-a | **`proxy.ts` tak punya `handleSubscriptionRedirect`** | `proxy.ts` punya handler onboarding/permission/sales/broadcast/export/statistic — TIDAK ada subscription (grep verified) | New (FE) |
| G5-b | **Session/JWT tak bawa subscription state** | `authOption.ts` session fields: onboardingStatus, company, role, org — **tak ada subscription/endDate/plan** | New (FE+wiring) |
| G5-c | **Banner pre-expiry (H-10) di FE belum ada** | notif reminder ada di BE; komponen banner FE belum | New (FE) |
| G5-d | **"never-subscribed" force /subscription** belum ada gate | tak ada handler | New (FE) |

### 15.4 G-3 & G-4 — dipersempit jadi keputusan sempit (bukan terbuka)

> Penilaian awal §13 bilang G-3/G-4 "ambigu, mengubah scope". Dengan temuan BE, keduanya menyempit drastis:

**G-4 (grace buka/lock):** kode SUDAH memutuskan — selama grace (endDate → endDate+10h), status tetap ACTIVE = **fitur BUKA**. EXPIRED (lock) baru setelah grace habis + unpaid. → **Keputusan tersisa SEMPIT:** apakah saat dalam grace, FE menampilkan notice/banner berbeda ("paket lewat jatuh tempo, bayar dalam N hari")? Behavior akses TIDAK berubah. **Tidak lagi blok scope** — default = ikut kode (grace = buka + banner).

**G-3 (locked = route vs feature):** as-built expired = **full logout** (member di-deactivate + session dihapus). Ini sudah "feature-level" paling keras. → **Keputusan tersisa SEMPIT:** apakah pertahankan full-logout (user ter-lempar ke login + reason) ATAU ganti jadi "tetap login tapi route-locked ke /subscription" (lebih lunak, user bisa langsung bayar tanpa login ulang)? Keduanya jelas & kecil. Default lazy: **route-locked** (lebih baik UX — user bayar tanpa re-login), tapi butuh MENGUBAH behavior as-built (yang sekarang full-logout).

### 15.5 Keputusan behavior P5 — status lock (revisi)

| OQ | Pertanyaan | Status | Menghalangi brief? |
|---|---|---|---|
| G-3 | Expired = full-logout (as-built) atau route-locked-tetap-login (lebih lunak)? | ⚠️ keputusan SEMPIT (2 opsi jelas, default route-locked) | **Tidak lagi** — ada default + as-built. Catat OQ. |
| G-4 | Saat grace: banner/notice beda? (akses sudah pasti BUKA per kode) | ⚠️ keputusan kosmetik | **Tidak** — akses behavior sudah locked by code |
| G-5 | "never-subscribed" (baru daftar, belum pernah bayar) → force /subscription, copy beda dari expired | ⚠️ perlu konfirmasi copy + gate | **Tidak** — mekanisme sama (gate), copy beda |
| G-6 | Zero-perf: subscription state via JWT claim (bukan fetch per-request) | ✅ standing constraint, jelas | Tidak |

→ **Revisi verdict:** P5 bergeser dari "BELUM" menjadi **SIAP BERSYARAT**. Yang tadinya dianggap ambiguitas scope besar ternyata keputusan sempit dengan default + as-built. Tidak ada lagi yang benar-benar memblok penyusunan brief — G-3 jadi OQ (dengan rekomendasi default), bukan blocker.

### 15.6 Verdict P5 final (revisi dari §13)

**⚠️→✅ P5 SIAP BERSYARAT naik brief** (naik dari "BELUM"):
- **Change class:** `NEW_CAPABILITY` (FE subscription gating) + `BEHAVIOR_CHANGE` bila G-3 pilih route-locked (ubah as-built full-logout).
- **Protected behavior:** rantai grace→expiry→event→force-logout BE (jangan rusak); zero-perf (gating via JWT claim, bukan fetch per-request — R1/R3 change-intake).
- **In-scope:** G5-a..d (handleSubscriptionRedirect, subscription di JWT claim, banner H-10, never-subscribed gate).
- **Open-question (tak menghalangi, ada default):** G-3 (default route-locked), G-4 (default grace=buka+banner), G-5 (copy never-subscribed).
- **Dependency:** butuh subscription state di JWT → wiring event refresh (pola `COMPANY_APPROVE`/`USER_DEACTIVATED` RabbitMQ sudah ada, reuse).

> **Koreksi penting vs §13:** P5 TIDAK perlu "clarify PM dulu baru brief". Keputusan G-3/G-4 sudah sempit + punya default + as-built sebagai baseline → bisa masuk brief sebagai OQ dengan rekomendasi. **P5 naik ke kelas P4** (siap bersyarat). Hanya P6 Custom Mode yang tetap butuh discovery dulu.

> **1 keputusan yang paling berdampak:** G-3. Bila pertahankan **full-logout** (as-built) → P5 jadi murni additive FE (banner + never-subscribed gate), lebih kecil. Bila pilih **route-locked** → tambah behavior-change (ubah expired handler jangan full-logout, tapi lock route). Rekomendasi: route-locked (UX bayar tanpa re-login lebih baik), tapi konfirmasi ke PM karena mengubah as-built.

### 15.7 KEPUTUSAN G-3 FINAL (user, 2026-10-29) + konflik as-built kritis

> User: "ketika expired, semua login ulang TETAP BISA, tapi di-force ke halaman subscribe dulu. Tidak ada yang boleh lolos masuk ke app-nya."

**Keputusan locked:** expired = **route-locked, BUKAN account-disable**. User expired harus tetap bisa login ulang, tapi setiap route (kecuali /subscription + logout) di-force ke /subscription. Nol kebocoran ke app.

**⚠️ KONFLIK AS-BUILT (code-verified — ini behavior-change, bukan additive):**

As-built expired flow **MEMBLOKIR login ulang** — bertentangan langsung dengan keputusan:
- `handleSubscriptionExpired` → `deactivateAuthByUserId` → set `auth.isActive=false` (`app.service.ts:360-365`).
- Login gate `validateAccountStatus` (`local.strategy.ts:227-228`) **reject `!isActive`** → `AUTH_DISABLED`.
- **Akibat as-built:** user expired coba login ulang → ditolak `AUTH_DISABLED`. **Melanggar "login ulang tetap bisa".**

**Yang HARUS diubah (BE behavior-change):**

| ID | Perubahan | Dari (as-built) | Ke (target) |
|---|---|---|---|
| G5-e | **Expired JANGAN `deactivateAuthByUserId`** | `handleSubscriptionExpired` set `isActive=false` (`app.controller.ts:704`) | JANGAN set isActive=false untuk expired. `isActive` khusus admin-deactivate, BUKAN subscription-expired. Pisahkan 2 jalur. |
| G5-f | **Expired = hapus session saja + set reason** (boleh), TAPI akun tetap bisa login ulang | `deleteAllSessionsByUserId` + reason (OK dipertahankan) | Pertahankan hapus-session + reason `SUBSCRIPTION_EXPIRED`; HAPUS pemanggilan `deactivateAuthByUserId`. Login ulang lolos gate (isActive tetap true). |
| G5-g | **Member juga jangan di-deactivate saat tenant expired** | `deactivateOrganizationMembers` set `member.isActive=false` (`member.service.ts:1373`) | Member tetap bisa login; gating per-tenant subscription, bukan disable member. Pisahkan expired-gating dari member-deactivation. |
| G5-a | **`handleSubscriptionRedirect` di `proxy.ts`** — force semua route → /subscription bila subscription tidak ACTIVE | tak ada | **Enforcement utama**: nol route lolos kecuali /subscription + logout. |

**Catatan penting:** keputusan ini menggeser enforcement expired dari **BE account-disable** (keras, blokir login) ke **FE route-gating** (lunak, login boleh tapi terkurung di /subscription). G5-a (FE gate) jadi **enforcement wajib** — tanpa itu, menghapus account-disable = user expired malah bisa masuk app. **Kedua harus seiring: lepas account-disable DAN pasang route-gate.**

**Revisi scope P5:** dari "additive FE" → **COMPOSITE: BEHAVIOR_CHANGE (BE: lepas account-disable untuk expired) + NEW_CAPABILITY (FE: route-gating)**. Keduanya tak boleh dipisah rilis (gap keamanan bila FE gate belum ada tapi account-disable sudah dilepas).

**Protected behavior baru (wajib di brief) — DIKOREKSI X3 (orchestrator review §17):** `deactivateAuthByUserId` punya **3 call-site / 4 jalur pemanggil**, BUKAN 2. Hanya **1 dari 4** yang dilepas dari account-disable:

| Jalur | Call-site | Trigger | Blokir login? |
|---|---|---|---|
| `MEMBER_DELETED` | `app.controller.ts:635` | member dihapus | **YA (pertahankan)** |
| `SUBSCRIPTION_EXPIRED` | `app.controller.ts:704` | subscription habis | **TIDAK — dilepas (G-3)** |
| `deactivateUser` (admin) | gateway `auth.controller.ts:588` (`RequirePermissions MemberSettingPermission.UPDATE`) | admin nonaktifkan | **YA (pertahankan)** |
| `deactivateUser` (self) | gateway `auth.controller.ts:629` (`PATCH /auth/deactivate`, mobile self) | user nonaktifkan sendiri | **YA (pertahankan)** |

**Implikasi fix:** jangan ubah `deactivateAuthByUserId` global — **patch SPESIFIK di handler `SUBSCRIPTION_EXPIRED` (`:704`) saja** agar tidak set `isActive=false`. Tiga jalur lain tetap memanggil fungsi apa adanya. Kalau dilepas global → member-deleted / admin-disabled / self-deactivated bisa login ulang = bocor keamanan. (Self-deactivate semantik `isActive` juga di-fold ke P1 — lihat §2.2 L-8.)

---

## 15.8 X2 — API-key / widget auth bypass gating (HIGH, security leak) — fold ke P5

> Temuan orchestrator review §17 (X2). Gating P5 berbasis FE `proxy.ts` (G5-a) + session TIDAK menutup permukaan API-key. Diverifikasi code-level.

**Permukaan bypass (code-verified `v2.7.0`):**
- **11 open-controller** pakai `@ApiKeyAuth()`: conversation, broadcast, ticket, ticket-type, bulk-reply, media, team, client-contact, account-channel (`apps/api-gateway/src/app/*/*.open.controller.ts`). Ini jalur kirim-pesan/broadcast/ticket **tanpa JWT login**.
- `@Public() GET /auth/api-key?licenseKey=` (`auth.open.controller.ts:53-56`) = widget ambil API-key via license-key, **unauthenticated**.

**Lubang (konfirmasi code):** `ApiKeyGuard` (`api-key.guard.ts:93-96`) hanya `validateApiToken` (cek token valid) — **TIDAK cek subscription/expired/quota** (grep `subscription|expired|quota` di guard = nihil).

**Akibat:** keputusan P5 = expired → FE route-locked. Tapi FE routing **tak menyentuh API-key path** (itu BE gRPC langsung). → **Tenant EXPIRED masih bisa kirim pesan/broadcast/ticket via API-key + widget license-key**, meski UI terkunci. G5-a (FE gate) TIDAK menutup ini.

**Yang HARUS ditambah ke P5 (mengubah scope):**

| ID | Aksi | Lokasi |
|---|---|---|
| G5-h | **Subscription check di `ApiKeyGuard`** — tolak/degrade bila tenant subscription tidak ACTIVE (expired/none) | `api-key.guard.ts` (saat validate token, resolve company → cek subscription) |
| G5-i | **Widget license-key path** (`/auth/api-key`) juga ter-gate subscription | `auth.open.controller.ts` / service |
| G5-j | **Zero-perf:** subscription status untuk API-key dicek via cache (pola `SESSION:`/`USER:` cache existing), bukan DB hit per-request | guard cache layer |

**Revisi scope P5:** dari "FE routing + BE lepas account-disable" → **+ BE ApiKeyGuard subscription check**. Tanpa ini, P5 punya lubang keamanan: expired bocor via 11 open-API endpoint + WS gateway. **X2 = HIGH, wajib brief, bukan backlog.**

> **Catatan owner-ceiling (P6):** API-key path juga harus tunduk owner-ceiling (PR-1..5) — permission via API-key tak boleh > owner. Fold ke P6 juga.
>
> **PERLUASAN (impact review 2026-10-29):** ripple X2 TIDAK berhenti di 11 REST open-controller. **`WsAuthGuard` (`ws-auth.guard.ts:100`) juga terima API_KEY tanpa subscription check** → WS conversation/ticket gateway bocor untuk tenant expired. Selain itu BEARER WS tak cek `isActive` + tak ada socket-disconnect saat force-logout → **P5 gating & X4 remote-terminate tidak efektif untuk live socket**. Detail + 2 coupling-miss lain (notification reminder pipeline, mobile consumer) di **`auth-subscription-impact-blast-radius.md` §6**.

---

## 16. Deep-dive P6 Custom Mode — kesiapan brief (2026-10-29)

> User: "lanjut P6 custom mode." Phase paling ambigu di §13. Verifikasi kode untuk pisahkan **reusable existing** vs **genuinely nol** vs **keputusan menggantung**, lalu persempit seperti P4/P5.

### 16.1 Yang REUSABLE (sudah ada, code-verified `v2.7.0`)

| Kapabilitas | Bukti | Pakai untuk |
|---|---|---|
| **`company.owner` (OwnerInfo embedded)** | `company.schema.ts:150-152` | entry Custom mode (owner teridentifikasi) + owner-ceiling. **Catatan: ini mengoreksi owner-ceiling assessment** yang bilang owner marker harus ditambah — `company.owner` SUDAH ada. |
| **`PackagePricing.isCustom` flag** | `package-pricing.schema.ts:73` | tandai custom package |
| **Custom disembunyikan dari self-serve** | `getPackages` filter `isCustom:false` (`package-pricing.repository.ts:40,53`) | custom TIDAK muncul di list B2C — konsisten "hubungi sales" |
| **Onboarding 4-state + KYB fields** | `OnboardingStatusEnum` (onboarding→waiting_approval→approved/rejected); `register-company.dto.ts` + `company.schema.ts` (businessLicenseNumber/taxNumber/identificationNumber + URL) | reuse untuk form KYB custom — TIDAK bangun field baru |
| **Approval gate + event** | `COMPANY_APPROVE`/`COMPANY_REJECTED` via RabbitMQ (dari audit) | reuse untuk approval custom |
| **Superadmin surface (minimal)** | `apps/api-gateway/src/app/system/template-pricing` + SUPER_ADMIN di payment (`manual-expire-subscription`) | basis system/superadmin ada, tapi TIPIS |

### 16.2 Yang GENUINELY NOL (harus bangun)

| ID | Gap | Bukti | Jenis |
|---|---|---|---|
| C6-a | **Superadmin assign/create custom package ke company** | grep `assignPackage/createCustomPackage/customPackage` = 0 hit | New (inti custom) |
| C6-b | **KYB unlock gate per-company** (CS buka akses KYB) | grep `kyb/unlock/companyGate` = 0 hit (cuma URL string) | New |
| C6-c | **Entry "Custom mode"** di halaman subscription | tak ada | New (FE) |
| C6-d | **Contact CS gate** (arahkan ke CS sebelum KYB) | tak ada | New |
| C6-e | **Feature-flag per company** (superadmin aktifkan fitur custom) | grep = 0 hit (cuma komentar schema) | New (scope besar) |
| C6-f | **REJECTED screen** (AUTH-02 P0 — blank di REJECTED & APPROVED) | `ManageOnboardingPage` 2-branch only | Bug-fix P0 |

### 16.3 Tiga keputusan menggantung — dipersempit

**C-6 (Custom = replace paket B2C atau add-on di atasnya?):**
- Mesin existing: upgrade = cancel-old + carry-over; add-on = `SubscriptionAddon` layer. **Keduanya ada di kode.**
- → Keputusan tetap perlu PM (bisnis), TAPI bukan "bangun dari nol" — dua mekanisme sudah tersedia. Default lazy: **replace** (custom package gantikan B2C, pakai jalur upgrade existing + proration). Masih **menggantung** karena menentukan billing + quota behavior.

**R10 (gate Contact CS = manual admin-toggle atau in-app?):**
- Tak ada mekanisme apa pun (C6-b nol). 
- → Keputusan **menyempit** ke 2 opsi: (a) manual — superadmin/CS toggle flag `kybUnlocked` per company (minimum, reuse pola approval); (b) in-app — form/ticket request CS. Default lazy: **(a) manual toggle** (minimum effort, reuse approval infra). Masih perlu konfirmasi karena menentukan apakah butuh channel CS in-app.

**C-sa (superadmin feature-flag = kasar per-paket atau granular per-fitur?):**
- Feature-flag per-company genuinely nol (C6-e). Granular = subsistem besar.
- → Default lazy (R7 change-intake): **kasar per-paket** (fitur = fungsi paket custom, bukan toggle granular). Granular hanya bila custom betul-betul minta per-fitur. **Menggantung** — menentukan scope C6-e (kecil vs besar).

### 16.4 Kenapa P6 TETAP belum siap brief (beda dari P4/P5)

Beda dari P4 (default aman + mesin existing) & P5 (keputusan sempit + as-built baseline), P6 punya **3 keputusan yang masing-masing mengubah scope besar**, dan **komponen inti genuinely nol** (C6-a, C6-b, C6-e):

| Keputusan | Kalau opsi A | Kalau opsi B | Selisih scope |
|---|---|---|---|
| C-6 replace vs add-on | reuse upgrade engine (kecil) | add-on layer baru untuk custom (sedang) | billing + quota behavior beda |
| R10 manual vs in-app | toggle flag (kecil) | channel CS in-app (sedang-besar) | butuh subsistem CS atau tidak |
| C-sa kasar vs granular | flag per-paket (kecil) | feature-flag granular per-fitur (BESAR) | subsistem feature-flag |

**Kombinasi worst-case (add-on + in-app + granular) = scope berkali lipat dari best-case.** In/out-scope brief tak bisa dikunci tanpa 3 keputusan ini. → **P6 = `HOLD_NEEDS_DISCOVERY`** (tetap, dikonfirmasi).

### 16.5 Verdict P6 final

**❌ P6 BELUM siap brief** (tetap, tapi lebih tajam):
- **Change class:** `NEW_CAPABILITY` (custom package + KYB gate + superadmin activation) + `BEHAVIOR_CHANGE` (approval scope).
- **Reusable (jangan bangun ulang):** `company.owner`, `isCustom`, onboarding-4state + KYB fields, approval event, superadmin template-pricing surface.
- **Genuinely nol:** C6-a (assign custom package), C6-b (KYB unlock gate), C6-e (feature-flag), C6-c/d (FE entry + CS gate), C6-f (REJECTED screen P0).
- **Blocker brief = 3 keputusan PM:** C-6 (replace/add-on), R10 (manual/in-app CS gate), C-sa (kasar/granular feature-flag). Masing-masing mengubah scope signifikan.

> **Rekomendasi:** P6 brief TERAKHIR, setelah 3 keputusan di-lock PM. **Quick-win yang bisa dipisah sekarang:** C6-f (REJECTED screen, AUTH-02 P0) — bug-fix standalone, tak perlu nunggu keputusan custom. Angkat ke bug-fix track (sejajar AUTH-12).
>
> **Penajaman keputusan untuk PM:** semua 3 keputusan punya default lazy (replace / manual-toggle / kasar-per-paket) yang semuanya **minimum effort + reuse infra existing**. Bila PM setuju ketiga default → P6 langsung menyempit jadi brief-able (scope kecil). Yang membuat P6 besar hanya bila PM pilih opsi B di salah satu (terutama C-sa granular).

### 16.6 KEPUTUSAN P6 FINAL (user, 2026-10-29) — 3 keputusan locked

| OQ | Keputusan | Konsekuensi scope |
|---|---|---|
| **C-6** | **REPLACE.** Custom package **menggantikan** paket B2C lama — paket lama tak kepakai lagi. | Reuse jalur upgrade existing (cancel-old + carry-over + proration). Paket B2C lama → CANCELLED saat custom aktif. Minimum: tak ada add-on layer baru. |
| **R10** | **Manual admin toggle (sementara).** Verifikasi KYB lolos/tidak **harus by human** — superadmin/CS toggle unlock KYB + approve. Tidak ada auto-approve. | C6-b = flag `kybUnlocked` per company + aksi manual superadmin. Reuse pola approval event existing. "Sementara" = bisa evolve ke semi-otomatis nanti. |
| **C-sa** | **Hybrid: RBAC granular existing SEBAGAI BASIS + feature-flag per-company untuk pembeda custom.** Permission pakai RBAC granular yang sudah ada (canvas "Permission Control — Owner", `Role.permission[]` 135 permission). TAPI package custom harus **KHUSUS untuk company yang request** — tambahan di luar RBAC tetap butuh feature-flag tersendiri per-company. | **Bukan opsi-A murni.** RBAC granular = reuse (kecil). **Feature-flag per-company = tetap perlu dibangun** (C6-e tidak nol-kan) tapi TIPIS — hanya untuk fitur non-RBAC + penanda custom-khusus-company. |

**Verifikasi canvas (user tanya "canvas pen RBAC - owner granular?"):** YA granular. Frame `uos94`/`x7uBi`/`pITzH`/`pDgbh` = **RBAC role-permission editor per-role** dengan toggle per-permission individual: "32/40 aktif", search permission, per-resource (Conversation/Ticket/Broadcast/Contact) dengan on/off tiap aksi (baca/kirim/ubah-status/star/assign/pull/read_client_data/mark-spam). Owner = "akses penuh, tidak dapat diedit". Admin 30/40, Agent 11/40. **Ini RBAC (sudah ada sebagian di kode), BUKAN feature-flag** — keduanya dipakai bersama per keputusan C-sa.

### 16.7 Revisi scope P6 setelah keputusan

| ID | Item | Status setelah keputusan | Jenis |
|---|---|---|---|
| C6-a | Superadmin assign custom package ke company | **REPLACE** via upgrade engine existing + tandai khusus company | New (kecil-sedang) |
| C6-b | KYB unlock gate | **manual toggle** `kybUnlocked` per company + aksi superadmin | New (kecil) |
| C6-c/d | FE entry Custom mode + Contact CS gate | tetap perlu | New (FE) |
| C6-e | Feature-flag per company | **TIPIS** — hanya pembeda custom-khusus-company + fitur non-RBAC (bukan subsistem granular penuh) | New (sedang) |
| C6-g (baru) | **Custom package terikat ke 1 company** (isCustom + company binding) | konsekuensi C-6/C-sa: custom package tak boleh bocor ke company lain | New |
| C6-f | REJECTED screen (AUTH-02 P0) | bug-fix standalone, pisah track | Bug-fix P0 |
| **C6-h (X2)** | **API-key path tunduk owner-ceiling** — permission via API-key tak boleh > owner (PR-1..5 juga berlaku di jalur `@ApiKeyAuth()`) | §15.8 / X2 | New |
| — | RBAC granular permission | **REUSE existing** (`Role.permission[]`, updatePermissions, canvas editor) | Reuse |

### 16.8 Verdict P6 REVISI (setelah keputusan)

**⚠️ P6 naik dari ❌ BELUM → ✅ SIAP BERSYARAT.** Ketiga keputusan sudah locked (user memilih opsi minimum di C-6 & R10; C-sa hybrid dengan feature-flag tipis). Scope sekarang bisa dikunci:
- **Change class:** `NEW_CAPABILITY` (custom package per-company + KYB manual gate + feature-flag tipis) + reuse (RBAC granular, upgrade engine, approval event).
- **In-scope:** C6-a (replace via upgrade), C6-b (manual toggle), C6-c/d (FE), C6-e (feature-flag tipis), C6-g (company binding).
- **Protected behavior:** RBAC existing jangan dirombak (reuse); upgrade/proration engine; owner-ceiling (bila sudah ada).
- **Open-question tersisa (tak menghalangi):** R9 (status B2C selama proses KYB — default: B2C tetap aktif sampai custom approved); batas "sementara" R10 (kapan evolve ke semi-auto).
- **Catatan C-sa:** feature-flag per-company TIDAK nol-kan — tetap dibangun, tapi tipis (pembeda + non-RBAC), bukan subsistem granular penuh. RBAC granular murni reuse.

> **Quick-win tetap pisah:** C6-f REJECTED screen (AUTH-02 P0) → bug-fix track, tak nunggu brief P6.
> **Hasil:** SEMUA 7 phase kini brief-able (P1/P2/P3 siap; P4/P5/P6/P7 siap bersyarat dengan OQ). P6 tak lagi perlu discovery — 3 keputusan sudah locked.

---

## 17. Review Kelengkapan 7 Phase (orchestrator: analyzer → reviewer, 2026-10-29)

> User: "apakah 7 phase ini cukup mencakup semua perubahan auth flow, atau ada yang kurang. Review ulang pakai orchestrator." Analyzer (deepseek-v4-flash, code-verified) → Reviewer (mimo-2.6-pro, verdict `revise_analysis` + koreksi presisi). Temuan di bawah = hasil final setelah koreksi reviewer. **Kesimpulan: 7 phase CUKUP sebagai kerangka — TIDAK perlu phase ke-8 — tapi ada 4 work-item cross-cutting + 3 sub-aspek yang HILANG/kurang eksplisit dan harus di-fold ke phase existing sebelum brief.**

### 17.1 Yang HILANG / kurang — harus di-fold (terverifikasi analyzer+reviewer)

| ID | Temuan | Fold ke | Severity | Bukti (code-verified) |
|---|---|---|---|---|
| **X1** | **D9 approval-removal non-custom self-serve** tidak jadi work-item eksplisit. Happy-path P2 *mengimplikasikan* self-serve (tanpa `waiting_approval`), tapi behavior-change eksplisit (balik AUTH-07 + rework `OnboardingStatusEnum` 4-state + proteksi regresi) HILANG dari 7-phase. | **P2 + P5** (+ catat sebagai behavior-change) | **HIGH** | `auth-flow-redesign-change-intake.md:31,63,135,148,162` deklarasi D9 effort L; grep D9/AUTH-07/non-custom di report = 0 hit |
| **X2** | **API-key / open-API + widget license-key auth** = 0 coverage. Permukaan `@Public()` bypass login → tenant EXPIRED bisa tetap akses via license/API-key (bocor gating P5). | **P5** (gating harus cakup API-key/widget) + **P6** (owner-ceiling) | **HIGH** | `auth.controller.ts:286` generate-api-key (JWT), `:316` get-api-key (JWT), `auth.open.controller.ts:53-54` `@Public() GET /api-key?licenseKey=` (unauth) |
| **X3** | **§15.7 split kurang jalur.** `deactivateAuthByUserId` = **3 call-site / 4 jalur pemanggil** (bukan "2 jalur"): `MEMBER_DELETED` (`app.controller.ts:635`), `SUBSCRIPTION_EXPIRED` (`:704`), `deactivateUser` (`:742`, dipanggil admin `auth.controller.ts:588` + self `:629`). Lepas isActive utk expired HARUS address semua, jangan bocor ke MEMBER_DELETED/self-deactivate. | **P5 §15.7** (perluas) + **P1** (self-deactivate semantik) | **HIGH** | grep `deactivateAuthByUserId app.controller.ts` = 3 baris (verified reviewer) |
| **X4** | **Session-management** (daftar sesi aktif + remote-terminate + logout-this-device vs logout-all) tak jadi work-item. 7-phase cuma L-6 (setengah scope A-9). Field `deviceId/deviceInfo/location` sudah ada. | **P1** | MED | deep-review A-9 (`auth-subscription-flow-deep-review-assessment.md:59`); L-6 hanya "logout hapus semua sesi" |
| **X5** | **CAPTCHA / anti-bot (N6/NT6)** = 0 hit di report. Rate-limit covered (E-2) tapi CAPTCHA tidak. | **P2 + P3** (+ P1 lockout) | MED | grep captcha = 0; sumber `register-flow-new-design.md` N6/NT6 |
| **X6** | **Dependency lock naming + harga paket** = blocker P4 tak tercatat. "Auth flow tak bisa final sebelum naming + angka paket di-lock" + konflik canvas D4 (299/799/1499 vs final 199/699/1499). | **P4** (prasyarat brief) | MED | `auth-flow-redesign-change-intake.md:244-253` (§11.3) |
| **X7** | **Migrasi email-normalisasi (O5)** belum jadi work-item dedicated (tersebar di R-3 + row + blocker, tapi tak ada item migrasi tersendiri: audit collide → resolusi konflik → unique index case-insensitive). | **P2** (work-item terpisah) | MED | O5 `register-flow-new-design.md` 4-langkah |

### 17.2 Dikoreksi reviewer — BUKAN gap (jangan di-fold sebagai temuan baru)

| Klaim analyzer | Verdict reviewer | Alasan |
|---|---|---|
| B6 (N7/NT2/NT5 belum eksplisit) | ❌ **over-claim, buang** | NT5=RG-01 sudah eksplisit di R-3/M-2; N7 (no-auto-login) = desain P2 by-design; NT2 = R-4/NT4. Sisa hanya nit label traceability. |
| B1 A-11 enumeration "di-drop" | ⚠️ **turunkan** | A-11 enumeration sudah tercakup R-3/M-2; yang hilang HANYA genericisasi pesan error LOGIN (nit). A-11/12/13 klasifikasi aslinya **hardening backlog**, bukan core drop. Yang genuine 0-hit: **A-12 CAPTCHA** (=X5) + **A-13 idempotensi consumer `USER_DEACTIVATED`**. |
| B4 (§15.7 4-caller) | 🔁 **duplikat X3**, merge | sama dengan X3. |

### 17.3 Konfirmasi out-of-scope (perlu disclaimer, bukan gap fungsional)

**2FA/MFA, SSO/social-login, impersonation, audit-log-auth, phone/OTP verification, referral** = semua **0 hit di kode** (verified). Bukan gap fungsional untuk flow baru, TAPI brief harus **menyatakan eksplisit out-of-scope** agar tak ambigu (terutama 2FA — disebut di NT1 sebagai "pending tak boleh punya 2FA", mengimplikasikan 2FA ada untuk akun aktif, perlu klarifikasi).

### 17.4 Verdict akhir (orchestrator)

**7 phase CUKUP sebagai kerangka — tidak perlu phase ke-8.** Tapi sebelum brief, fold 7 work-item (X1-X7) + 1 hardening (A-13 idempotensi consumer) ke phase existing:

- **P1:** + X3 (self-deactivate semantik), X4 (session-management), A-13 (idempotensi `USER_DEACTIVATED` consumer).
- **P2:** + X1 (approval-removal self-serve eksplisit), X5 (CAPTCHA), X7 (migrasi email O5 work-item).
- **P3:** + X5 (CAPTCHA invite).
- **P4:** + X6 (dependency lock naming/harga = prasyarat).
- **P5:** + X1 (gating non-custom), X2 (API-key/widget ikut ter-gate saat expired), X3 (perluas §15.7 ke 4 jalur).
- **P6:** + X2 (API-key owner-ceiling).
- **Semua brief:** disclaimer out-of-scope 2FA/SSO/impersonation/audit-log/phone-OTP/referral (§17.3).

> **X1, X2, X3 = HIGH** (behavior-change + security leak). Harus masuk brief, bukan backlog. X2 khususnya: tanpa gating API-key/widget, tenant EXPIRED masih bisa akses via `@Public()` license-key = lubang P5.
>
> **Doc-hygiene (reviewer catch):** §13.2 detail P5 masih bernarasi lama; §13.1 + §15 sudah "SIAP BERSYARAT". Sudah disinkronkan di §13.1. P6 juga sudah disinkronkan (§16.8).
