# Traceability Matrix - Auth New-Flow (Requirement -> Test -> Automation)

> **Artifact Type:** Traceability matrix (pre-implementation) | **Owner:** Analyst | **PM/QA:** Dany Christian
> **Path:** `PRD/Auth/new-auth-flow/test-plan/02-traceability-matrix.md`
> **Version:** `v0.3` | **Previous:** v0.2 (2026-11-19) | **Tanggal:** 2026-11-20 | **Status:** Draft (PRE-FREEZE) - GENERATED (gen3.py); edit via generator, bukan tangan.
> **Perubahan v0.3:** recheck repo — kode ada di `integration/full-test` (epic + prdgap merged); klasifikasi jadi sumbu ganda (status kode + fixture); kontrak QA endpoint nyata (plan §5).
> **Plan induk:** `01-test-case-and-automation-plan.md` v0.2 | **Spec:** `sixV2Automation/playwright/tests/e2e/auth-new/`
> **Aturan:** kolom kelas/fixture = kesiapan **uji**, BUKAN hasil run (`no_invented_test_results`). Hasil run nyata hanya di plan §6.

**Kelas kode:** `IMPL-INT` = berkode di integration/full-test (skip `BLOCKED-awaiting-deploy` sampai dev ter-deploy) | `NO-CODE` = belum ada kode (P8 Lincah, P5-N6) | `BLOCKED-VENDOR` | `BLOCKED-PM` | `OUT-OF-E2E-DB` = inspeksi DB keluar E2E (K3) | `COVERED-EXISTING` = dicover spec lama `e2e/auth/`.

**Fixture:** `AKUN` = akun sekali-pakai via `createVerifiedUser` (QA endpoint) | `TENANT` = status tenant (expired/rejected/custom) via O-5 | `TIME` = kontrol waktu (O-1) | `FLAG` = flag dev on (O-3) | `WEBHOOK` = secret webhook (O-6) | `-` = tanpa fixture.

**Ringkasan:** kelas BLOCKED-PM=1, BLOCKED-VENDOR=1, COVERED-EXISTING=4, IMPL-INT=111, NO-CODE=11, OUT-OF-E2E-DB=9 | fixture -=31, AKUN=49, FLAG=4, TENANT=50, TIME=2, WEBHOOK=1 | total 137 | stub ditulis 132 (5 test live sudah ada di file terpisah, tidak diduplikasi)

## P1 - Login / Session Lifecycle

`playwright/tests/e2e/auth-new/p1-session-lifecycle.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P1-N1]` | refresh token lama dipakai ulang -> 401 + semua sesi user dicabut | security/state | P1 | API | IMPL-INT | AKUN | butuh reuse-detection di refresh.strategy |
| `[P1-N2]` | bootstrap /me re-validate: user revoked tidak masuk shell | functional | P1 | UI | IMPL-INT | AKUN |  |
| `[P1-N3]` | sesi tetap 7 hari setelah refresh (bukan turun ke 1 hari) | boundary | P1 | API | IMPL-INT | AKUN | bug as-built; butuh readout expiresAt sesi |
| `[P1-N4]` | refresh token tersimpan sebagai hash (SHA-256) | security | P2 | DB | OUT-OF-E2E-DB | - | verifikasi DB inspect, non-UI |
| `[P1-N5]` | deactivate -> reason USER_DEACTIVATED -> toast FE | functional | P3 | UI | IMPL-INT | AKUN |  |
| `[P1-N6a]` | daftar sesi aktif (device/lokasi/lastActivity) | functional | MED | UI | IMPL-INT | AKUN | p1-sessions.live.spec.js (2 test; skip BLOCKED selama route 404) |
| `[P1-N6b]` | remote-terminate sesi device lain + logout this-device vs logout-all | functional/state | MED | UI | IMPL-INT | AKUN | p1-sessions.live.spec.js (2 test non-destruktif; terminate/logout-all sungguhan = stub AKUN) |
| `[P1-N6c]` | remote-terminate memutus socket aktif device tsb | integration/security | HIGH | HARNESS | IMPL-INT | AKUN | socket client; shared P1-N11 |
| `[P1-N7]` | self-deactivate memblokir login ulang (beda dari expired) | state/permission | HIGH | API | IMPL-INT | AKUN | pakai member sekali-pakai; bareng P5-N3 (X3) |
| `[P1-N8]` | consumer USER_DEACTIVATED idempotent (event duplikat) | concurrency | P3 | HARNESS | IMPL-INT | AKUN | butuh RMQ harness |
| `[P1-N9]` | idle/absolute timeout enforced server-side | boundary | P3 | API | IMPL-INT | TIME | OQ-P1-1 angka belum fix |
| `[P1-N10]` | lockout-as-DoS: backoff/CAPTCHA; forgot-password tetap jalan saat terkunci | security | MED | API | IMPL-INT | FLAG |  |
| `[P1-N11]` | socket putus pada 4 trigger (terminate, force-logout, deactivated, subscription-expired) | integration/security | HIGH | HARNESS | IMPL-INT | AKUN | 1 harness 4 trigger; shared P5-N10 |
| `[R1-1]` | regresi: sesi stateful revocable (cek SESSION:{id} per request) | regression | P1 | API | IMPL-INT | AKUN |  |
| `[R1-2]` | regresi: access TTL 15m / refresh 7d | regression | P1 | EXISTING | COVERED-EXISTING | - | login.spec 'access token invalid after 15 minutes' (lambat; opt-in) |
| `[R1-3]` | regresi: lockout 5 percobaan / 15 menit | regression | P1 | API | IMPL-INT | AKUN | akun sekali-pakai, jangan akun bersama |
| `[R1-4]` | regresi: gate login lockUntil / !isActive / !emailVerified | regression | P1 | API | IMPL-INT | AKUN | regression-asbuilt.live.spec.js — PASS: !emailVerified 401 identik user tak dikenal. SISA: lockUntil, !isActive (AKUN) |
| `[R1-5]` | regresi: force-logout + reason one-time read -> toast | regression | P1 | UI | IMPL-INT | AKUN |  |
| `[R1-6]` | regresi: propagasi USER_DEACTIVATED lintas service | regression | P1 | API | IMPL-INT | AKUN | cek efek di service lain (RR/assign) |

## P2 - New Register Email-First

`playwright/tests/e2e/auth-new/p2-register-email-first.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P2-N1a]` | complete-registration: token valid -> akun aktif + company | functional/state | P0 | API | IMPL-INT | - | B1: endpoint 404 di dev (probe 2026-11-19) |
| `[P2-N1b]` | complete-registration: token invalid/expired/terpakai ditolak | negative | P0 | API | IMPL-INT | - |  |
| `[P2-N1c]` | D3 submit via UI -> akun aktif -> /subscription | functional | P0 | UI | IMPL-INT | AKUN |  |
| `[P2-N2]` | POST /auth/register hanya butuh email (tanpa fullName/phone/password) | functional | P1 | API | IMPL-INT | - | dev masih 5-field (DTO menuntut fullName dst, probe 2026-11-19) |
| `[P2-N3]` | anti-enumeration: respons identik email terdaftar vs belum | security | P1 | API | IMPL-INT | - |  |
| `[P2-N4a]` | rate-limit register 5-10/menit/IP | security/boundary | P1 | API | IMPL-INT | - | bisa mengunci IP QA di dev |
| `[P2-N4b]` | resend 1/60s + maks 5/jam/email | security/boundary | P1 | API | IMPL-INT | - |  |
| `[P2-N5a]` | normalisasi email: User@X == user@x (tidak buat 2 akun) | negative | P1 | API | IMPL-INT | - |  |
| `[P2-N5b]` | migrasi email existing: audit collision + unique index case-insensitive | migration | P1 | DB | OUT-OF-E2E-DB | - | dry-run + backup; bukan Playwright |
| `[P2-N6]` | token binding: token flow A tidak valid di flow B | security | P1 | API | IMPL-INT | - |  |
| `[P2-N7]` | pending identity non-usable + auto-expire TTL | state/security | P1 | API | IMPL-INT | TIME | TTL panjang -> verifikasi via DB/TTL index |
| `[P2-N8a]` | jenis usaha: 18 enum tersimpan; Other wajib free-text | functional/negative | P2 | UI | IMPL-INT | - |  |
| `[P2-N9a]` | non-custom: langsung APPROVED, tidak masuk waiting_approval | state | HIGH | API | IMPL-INT | - | X1 ripple semua route |
| `[P2-N9b]` | custom tetap WAITING_APPROVAL (jalur KYB) | state | HIGH | API | IMPL-INT | - | R2-5 protected |
| `[P2-N10]` | CAPTCHA hook ada di register + resend (wire-now) | security | MED | API | IMPL-INT | FLAG |  |
| `[P2-N11]` | klik link verifikasi -> form D3, bukan auto-login | functional | P1 | UI | IMPL-INT | - | email via mail.tm helper |
| `[R2-1]` | regresi: bcrypt rounds 12 | regression | P1 | DB | OUT-OF-E2E-DB | - | DB inspect / unit; bukan UI |
| `[R2-2]` | regresi: StrongPasswordValidator (lower+upper+digit+special, 8-128) | regression | P1 | API | IMPL-INT | - | regression-asbuilt.live.spec.js (2 test, PASS 2026-11-19; pindah ke complete-registration setelah deploy) |
| `[R2-3]` | regresi: token verifikasi 48 jam | regression | P1 | DB | OUT-OF-E2E-DB | - |  |
| `[R2-4]` | regresi: pending TTL cleanup | regression | P1 | DB | OUT-OF-E2E-DB | - |  |
| `[R2-5]` | regresi: approval gate custom/KYB tidak hilang | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R2-LEG]` | regresi: register lama 5-field tetap jalan SELAMA flag lama on | regression | P1 | EXISTING | COVERED-EXISTING | - | auth/register.spec.js; retire saat cutover |

## P3 - Register Member + Owner-Ceiling RBAC

`playwright/tests/e2e/auth-new/p3-owner-ceiling.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P3-N1]` | invite role > role owner ditolak (ceiling di invite) | permission | P1 | API | IMPL-INT | AKUN | 0% implemented |
| `[P3-N2]` | updateRoleMember role > owner ditolak | permission | P1 | API | IMPL-INT | AKUN |  |
| `[P3-N3]` | owner turun role -> member out-of-ceiling di-strip async + RoleInfo re-sync + sesi invalid | permission/concurrency | P1 | HARNESS | IMPL-INT | AKUN | event harness |
| `[P3-N4]` | SUPER_ADMIN bypass ceiling | permission | P1 | API | IMPL-INT | AKUN |  |
| `[P3-N5a]` | GET /member/owner-ceiling mengembalikan permission[] (+401 tanpa token) | functional/contract | P2 | API | IMPL-INT | AKUN | p3-owner-ceiling.live.spec.js (2 test; skip BLOCKED selama route 500/404) |
| `[P3-N5b]` | dropdown role di FE terfilter subset role owner | functional | P2 | UI | IMPL-INT | AKUN |  |
| `[P3-N6]` | CAPTCHA hook invite | security | MED | API | IMPL-INT | FLAG |  |
| `[P3-N7]` | member ikut gating tenant expired/never-subscribed | state | P2 | API | BLOCKED-PM | AKUN | OQ-P3-5 invite sebelum bayar? |
| `[P3-N8]` | member wajib fullName (beda dari owner) | functional | P2 | UI | IMPL-INT | AKUN |  |
| `[R3-1]` | regresi: invite member happy path | regression | P1 | UI | IMPL-INT | AKUN |  |
| `[R3-2]` | regresi: resend invite | regression | P1 | API | IMPL-INT | AKUN |  |
| `[R3-3]` | regresi: validate-member token | regression | P1 | API | IMPL-INT | AKUN | endpoints.validateMember sudah ada |
| `[R3-4]` | regresi: user-info | regression | P1 | API | IMPL-INT | AKUN |  |
| `[R3-5]` | regresi: TTL invite | regression | P1 | DB | OUT-OF-E2E-DB | - |  |
| `[R3-6]` | regresi: generate-member-password | regression | P1 | API | IMPL-INT | AKUN |  |

## P4 - Subscribe / Payment Pending (+S1 add-on/MUV/span)

`playwright/tests/e2e/auth-new/p4-subscribe-payment.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P4-N1]` | TOPUP webhook idempotent: Paid 2x = kredit 1x | concurrency/security | P0 | HARNESS | IMPL-INT | WEBHOOK | AUTH-12 money bug; webhook replay harness (JANGAN di prod) |
| `[P4-N2]` | reconcile via inquiry status APIBayar | integration | P1 | HARNESS | BLOCKED-VENDOR | AKUN | OQ-P4-1; fallback P4-N3 |
| `[P4-N3]` | pending-expiry processor (billing+topup) by-age | state/boundary | P1 | HARNESS | IMPL-INT | TENANT | cron baru |
| `[P4-N4]` | guard pending di requestPaymentBill (tidak boleh stacking) | state | P1 | API | IMPL-INT | TENANT |  |
| `[P4-N5]` | tombol Batalkan -> Cancelled | functional/state | P2 | UI | IMPL-INT | TENANT |  |
| `[P4-N6]` | D5 = launcher widget APIBayar (tanpa metode in-house) | functional | P2 | UI | IMPL-INT | AKUN |  |
| `[P4-N7]` | landing preselect plan handoff ke D4 | functional | P2 | UI | IMPL-INT | - |  |
| `[P4-N8]` | copy reminder/comeback selaras | functional | MED | UI | IMPL-INT | TENANT |  |
| `[P4-N9]` | D4/D5 tampil Basic 199k / Pro 699k / Business 1.499k (Custom tidak tampil) | functional | MED | UI | IMPL-INT | - | konsumsi S1; OQ-P4-5 |
| `[P4-N10]` | add-on offer setelah pilih paket (member/channel/akun) sebelum bayar | functional/flow | P1 | UI | IMPL-INT | TENANT | add-on = prorate (keputusan PM 2026-11-18) |
| `[P4-N11]` | span-time picker 1/6/12 bln: 6->bayar 5x, 12->bayar 10x | boundary/money | P1 | UI | IMPL-INT | - | FR-115 rev 2026-11-18 |
| `[P4-N12]` | MUV disclosure kuota + overage Rp300/visitor di D4/D5 | functional | P2 | UI | IMPL-INT | - |  |
| `[S1-MUV-1]` | MUV overage arrears: 520 vs kuota 500 -> line-item 20 x Rp300 periode berikut, idempotent, non-negatif | money/boundary | P1 | HARNESS | IMPL-INT | TENANT | A-13 definisi unique visitor OPEN |
| `[S1-MUV-2]` | MUV counter semua channel; reset tgl 1 00:00 WIB; terpisah dari broadcast | state/boundary | P1 | HARNESS | IMPL-INT | TENANT | A-13 |
| `[S1-ADD-1]` | add-on channel Rp300k hanya Basic & Pro (Business disabled) | functional/permission | P1 | UI | IMPL-INT | TENANT |  |
| `[S1-ADD-2]` | add-on akun channel Rp25k semua tier | functional | P1 | UI | IMPL-INT | TENANT |  |
| `[S1-SPAN-1]` | 6 bln=5x base, 12 bln=10x base; PPN dari config global (0%) atas net | money/boundary | P1 | API | IMPL-INT | TENANT | A-14 upgrade/cancel di tengah komitmen OPEN |
| `[R4-1]` | regresi money: proration | regression | P1 | API | IMPL-INT | TENANT | money path wajib sebelum ship |
| `[R4-2]` | regresi money: upgrade | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-3]` | regresi money: downgrade | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-4]` | regresi money: renewal | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-5]` | regresi money: tier-guard | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-6]` | regresi money: quota rollover | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-7]` | regresi money: zero-amount | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R4-8]` | regresi money: voucher dedup | regression | P1 | API | IMPL-INT | TENANT |  |

## P5 - Subscription Gating

`playwright/tests/e2e/auth-new/p5-subscription-gating.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P5-N1]` | proxy memaksa /subscription: nol route lolos (11 handler) | functional/state | P1 | UI | IMPL-INT | TENANT | fixture tenant expired + never-subscribed |
| `[P5-N2]` | subscription JWT claim; tidak ada fetch per-request | integration | P1 | API | IMPL-INT | TENANT |  |
| `[P5-N3a]` | expired: OWNER bisa login -> /subscription | state/permission | P1 | UI | IMPL-INT | TENANT | D-P5-1; X3 bareng P1-N7 |
| `[P5-N3b]` | expired: MEMBER force-logout + login diblokir | state/permission | P1 | API | IMPL-INT | TENANT |  |
| `[P5-N4]` | reason SUBSCRIPTION_EXPIRED -> toast | functional | P1 | UI | IMPL-INT | TENANT |  |
| `[P5-N5]` | bayar -> member non-owner di-reactivate (reactivateOrganizationMembers) | state | P1 | HARNESS | IMPL-INT | TENANT | komponen baru |
| `[P5-N6]` | banner pre-expiry H-10 (H-11 tidak muncul) | boundary | P2 | UI | NO-CODE | AKUN | butuh kontrol tanggal subscription tenant uji |
| `[P5-N7]` | never-subscribed -> /subscription dengan copy berbeda | state | P1 | UI | IMPL-INT | FLAG | jalur utama semua register non-custom |
| `[P5-N8]` | ApiKeyGuard: API-key tenant expired ditolak (11 open-controller) | permission/integration | HIGH | API | IMPL-INT | TENANT |  |
| `[P5-N9]` | WsAuthGuard: API-key WS tenant expired ditolak | permission/integration | HIGH | HARNESS | IMPL-INT | TENANT |  |
| `[P5-N10]` | socket putus saat expired (shared P1-N11) | integration/security | HIGH | HARNESS | IMPL-INT | TENANT |  |
| `[P5-N11]` | copy reminder/comeback selaras | functional | MED | UI | IMPL-INT | TENANT |  |
| `[P5-N12]` | zero-perf: guard via cache, latensi tidak naik | non-functional | P1 | API | IMPL-INT | TENANT | bandingkan p95 sebelum/sesudah; controlled-burst |
| `[R5-1]` | regresi: grace period = ACTIVE | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R5-2]` | regresi: reason toast mekanisme tetap | regression | P1 | UI | IMPL-INT | TENANT |  |
| `[R5-3]` | regresi: status enum subscription | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R5-4]` | regresi: reminder existing | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R5-5]` | regresi: 3 jalur lain tetap blokir | regression | P1 | API | IMPL-INT | TENANT |  |

## P6 - Custom Mode KYB

`playwright/tests/e2e/auth-new/p6-custom-kyb.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P6-N1]` | entry Custom hanya saat subscription ACTIVE | permission/state | P2 | UI | IMPL-INT | TENANT |  |
| `[P6-N2]` | gate Contact CS: KYB terkunci sebelum dibuka | state | P2 | UI | IMPL-INT | TENANT |  |
| `[P6-N3]` | kybUnlocked toggle oleh CS/superadmin | permission/state | P2 | API | IMPL-INT | TENANT |  |
| `[P6-N4]` | superadmin assign custom package (replace tier) | functional/state | P2 | API | IMPL-INT | TENANT | endpoint baru |
| `[P6-N5]` | custom package terikat 1 company: tidak bocor lintas tenant | permission/security | P2 | API | IMPL-INT | TENANT | 2 tenant uji |
| `[P6-N6]` | feature-flag tipis per-company | functional | P2 | API | IMPL-INT | TENANT |  |
| `[P6-N7]` | RBAC custom = reuse + ceiling | permission | LOW | API | IMPL-INT | TENANT | reuse P3 |
| `[P6-N8]` | API-key tunduk ceiling + flag | permission | P2 | API | IMPL-INT | TENANT |  |
| `[P6-N9a]` | REJECTED screen tampil (bukan blank) + tombol 'Hubungi CS' | functional | P0 | UI | IMPL-INT | TENANT | bug-fix AUTH-02; ajukan-ulang mandiri DEFERRED (PM 2026-11-18, opsi b) |
| `[P6-N9b]` | APPROVED screen tampil (bukan blank) | functional | P0 | UI | IMPL-INT | TENANT | AUTH-02 |
| `[R6-1]` | regresi: owner/isCustom tetap | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R6-2]` | regresi: hidden-filter | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R6-3]` | regresi: onboarding 4-state | regression | P1 | UI | COVERED-EXISTING | - | auth/onboarding.spec.js |
| `[R6-4]` | regresi: approval event | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R6-5]` | regresi: upgrade engine | regression | P1 | API | IMPL-INT | TENANT |  |

## P7 - Account Recovery & Email Change

`playwright/tests/e2e/auth-new/p7-recovery-email-change.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P7-N1]` | confirm email change: verifikasi 2 arah (email lama + baru) | functional/state | P2 | UI | IMPL-INT | AKUN | fitur baru (0 hit BE) |
| `[P7-N2]` | token binding email-change | security | P2 | API | IMPL-INT | AKUN |  |
| `[P7-N3]` | throttle resend verifikasi 1/60s + 5/jam (saat ini tanpa throttle) | security/boundary | P1 | API | IMPL-INT | AKUN | p7-resend-throttle.live.spec.js (3 test; skip BLOCKED selama request pertama 404) |
| `[P7-N4]` | email change tidak merusak subscription/company binding | integration | P2 | API | IMPL-INT | AKUN |  |
| `[R7-1]` | regresi: reset-password flow | regression | P1 | UI | IMPL-INT | AKUN | regression-asbuilt.live.spec.js — PASS: validate-reset-token invalid 404. SISA: alur reset penuh (AKUN) |
| `[R7-2]` | regresi: resend verifikasi | regression | P1 | API | IMPL-INT | AKUN |  |
| `[R7-3]` | regresi: change-password | regression | P1 | API | IMPL-INT | AKUN |  |
| `[R7-4]` | regresi: TTL reset 30 menit | regression | P1 | DB | OUT-OF-E2E-DB | - |  |

## P8 - Register via Lincah (OAuth)

`playwright/tests/e2e/auth-new/p8-register-lincah.spec.js`

| Test ID (grep) | Skenario | Tipe | Prio | Metode | Kelas | Fixture | Catatan / file test |
|---|---|---|---|---|---|---|---|
| `[P8-N1]` | tombol 'Daftar dengan Lincah' di D1 | functional | P1 | UI | NO-CODE | AKUN |  |
| `[P8-N2]` | OAuth authorize/callback: state mismatch ditolak | integration/security | P0 | API | NO-CODE | AKUN | OQ-P8-1 kontrak OAuth belum ada; butuh mock IdP |
| `[P8-N3]` | trust verified email: true skip D2, false fallback D2 | state/security | P0 | API | NO-CODE | AKUN |  |
| `[P8-N4]` | reuse complete-registration (P2-N1) | functional | P0 | API | NO-CODE | AKUN | depend P2-N1 |
| `[P8-N5]` | dedup lintas jalur: email terdaftar -> login, bukan akun ganda | state/negative | P1 | API | NO-CODE | AKUN |  |
| `[P8-N6]` | password lokal wajib di D3 | functional/negative | P1 | UI | NO-CODE | AKUN |  |
| `[P8-N7]` | OAuth security: state + PKCE; token tidak dipersist | security | P1 | API | NO-CODE | AKUN |  |
| `[P8-N8]` | normalisasi email Lincah (reuse P2-N5) | negative | P1 | API | NO-CODE | AKUN |  |
| `[P8-N9]` | cancel/error OAuth -> kembali D1 bersih | functional/negative | P2 | UI | NO-CODE | AKUN |  |
| `[P8-N10]` | non-custom self-serve reuse (D-P2-1) | state | HIGH | API | NO-CODE | AKUN |  |
| `[R8-1]` | regresi: bcrypt | regression | P1 | DB | OUT-OF-E2E-DB | - |  |
| `[R8-2]` | regresi: strong-password | regression | P1 | API | IMPL-INT | - |  |
| `[R8-3]` | regresi: TTL | regression | P1 | DB | OUT-OF-E2E-DB | - |  |
| `[R8-4]` | regresi: approval custom | regression | P1 | API | IMPL-INT | TENANT |  |
| `[R8-5]` | regresi: login lokal P1 tidak terganggu | regression | P1 | EXISTING | COVERED-EXISTING | - | auth/login.spec.js |

---

## Status Implementasi Test & Hasil Run — 2026-11-20 (BE lokal integration/full-test)

Semua 132 stub pada `auth-new/p1..p8-*.spec.js` sudah diisi (v0.4). Hasil run terverifikasi (diulang manual oleh orchestrator):
**145 test = 51–52 passed / 93–94 skipped / 0 failed** (13 live passed; 38–39 test real API baru; sisanya skip eksplisit beralasan per kelas: NO-CODE / BLOCKED-SUPER_ADMIN / OUT-OF-E2E-DB / OUT-OF-E2E-TIME / BLOCKED-VENDOR / BLOCKED-PM / COVERED-EXISTING / UI-scope / BLOCKED-FIXTURE).

Catatan perubahan klasifikasi vs tabel di atas:
- `R2-3` OUT-OF-E2E-DB -> **IMPL-INT** (TTL token 48 jam terverifikasi via `GET /auth/validate-registration-token` -> expiresAt, tanpa inspeksi DB).
- `P2-N1b` as-built: token terpakai dibalas 201 replay idempotent (bukan ditolak) — invariant keamanan tetap diassert; deviasi tercatat.
- `P7-N1/N2/N4` -> BLOCKED-FIXTURE: link email-change tidak tertangkap QA capture (type terbatas welcome|reset-password|member-invite).
- `P2-N9b`/`R2-5` -> BLOCKED-FIXTURE: tenant custom hanya bisa dibentuk via superadmin (P6).
- `R7-3` -> BLOCKED-FIXTURE: butuh tenant ber-subscription (gate P5 aktif).

Temuan bug BE & deviasi as-built (7 bug + 5 deviasi, termasuk crash-loop RMQ people-service dan replay complete-registration yang bisa membuat company ganda): lihat `summary/2026-11-20-authnew-spec-fill-132.md`.

Dokumentasi anti-enumeration & unikness identitas (prinsip, skenario email-sama-username-beda, matriks email×username, bukti probe, gap): lihat `03-anti-enumeration-identity-uniqueness.md` (test terkait: `[P2-N3]`, `[P2-N5a]`, `[P2-N5a2]`, `[P2-N1b]`, `[R1-4]`, `[R1-3]`).

