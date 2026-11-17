# Summary — 2026-10-29: Auth + Subscription New-Flow Phase Review

## Konteks
User minta review ulang detail semua auth + subscription, fokus **new flow**, cari gap, bagi per **phase** (login / new register / register member / subscribe / + phase lain bila perlu). Lanjutan sesi yang menambah subscribe-flow + pending-state ke `register-flow-new-design.md`.

## Yang dikerjakan
1. **`register-flow-new-design.md` → v1.1** (sesi sebelumnya dalam hari yang sama):
   - §8 Subscribe flow (D4→D5 widget APIBayar→Pembayaran Pending) + close-widget CW-1/CW-2 + rekomendasi N8-N11.
   - §8.5 Pending-state capabilities + guard matrix (G1-G7) + GAP-1..4 + N12/N13.
   - §8.6 flow diagram terpisah (fix `<br/>` overflow di zoom mode → em-dash satu baris).
2. **Artifact baru:** `Assessments/audit/detail-auth/auth-subscription-new-flow-phase-review.md` (v1.0, Assessment Report decision-bearing) — konsolidasi 6 artifact + 2 skill-ref ke **7 phase**:
   - P1 Login (matang), P2 New Register (blocker B1), P3 Register Member (matang), P4 Subscribe (gap pending), P5 Gating Lifecycle (blocker B2), P6 Custom Mode, P7 Recovery & Email Change.

## Temuan kunci (code-verified BE v2.7.0 + canvas auth.pen)
- **B1 (P0):** tidak ada endpoint set-credential email-first (step-3). `RegisterDto` masih 5-field 1-step. Blocker new register.
- **B2 (P1):** subscription gating belum ada di routing (JWT tak bawa subscription state).
- **B3 (P0):** AUTH-12 topup double-credit (money path).
- Canvas auth.pen jauh lebih lengkap dari terdokumentasi: error states per-step, loading, email preview owner+member, reset-password, **confirm-email-change (fitur baru, belum di BE)**, under-maintenance, form inline-validation → P7 phase baru.

## Next
- Reviewer Gate A atas phase-review.
- Lock 3 blocker + keputusan produk menggantung (locked semantik, grace, custom replace/add-on, member fullName konsistensi).
- Verifikasi R-4 (NT1 pending-surface + NT4 token-binding) di kode.

## Update lanjutan (v1.1)
- Koreksi R-6: D3 Lengkapi Profil SUDAH ada username+password (user benar). Gap desain register ditutup, sisa endpoint BE (B1).
- Canvas: dibuat form `M · Undang Member` (`AOFeM`, +field Shift) + `M2 · Gabung Organisasi` (`IhgKk`, member set-credential setelah verif).
- §4.3 owner-ceiling rule untuk flow invite (PR-1..5, M-6..8). Verified: owner-ceiling 0% enforced di kode.
- §13 Readiness per-phase ke Change Intake Brief.

## Verdict readiness brief (§13)
- **SIAP sekarang:** P3 Register Member (duluan, anchor owner-ceiling), P2 New Register, P1 Login.
- **SIAP bersyarat:** P4 Subscribe (butuh B3 AUTH-12 fix + konfirmasi N8 inquiry APIBayar), P7 Recovery/email-change.
- **BELUM:** P5 Gating (lock G-3 locked-def + G-4 grace), P6 Custom Mode (C-6/R10/superadmin-scope) — clarify PM dulu.
- Prinsip: blocker teknis (B1/B3/ceiling) → OQ di brief, TIDAK menghalangi. Keputusan-produk menggantung → menghalangi.

## Orchestrator review kelengkapan 7 phase (§17)
- Analyzer (deepseek-v4-flash code-verified) → Reviewer (mimo-2.6-pro, verdict revise_analysis). gpt-5.5 + mimo-2.5-pro gagal (upstream 401/provider issue) → fallback.
- Verdict: 7 phase CUKUP sebagai kerangka, TIDAK perlu phase ke-8. Tapi fold 7 work-item + 1 hardening sebelum brief.
- HIGH (wajib brief): X1 D9 approval-removal non-custom self-serve (balik AUTH-07), X2 API-key/widget @Public() auth ikut gating expired, X3 deactivateAuthByUserId 3-call-site/4-jalur (perluas §15.7).
- MED: X4 session-mgmt (P1), X5 CAPTCHA (P2/P3), X6 naming/harga lock (P4 prasyarat), X7 migrasi email O5 work-item (P2).
- Reviewer koreksi: B6 over-claim dibuang, B1 diturunkan (A-12 CAPTCHA + A-13 idempotensi yang genuine), B4=duplikat X3.
- Out-of-scope perlu disclaimer: 2FA/SSO/impersonation/audit-log/phone-OTP/referral (0 hit kode).

## Impact/blast-radius analysis (orchestrator, artifact baru)
- Jawaban "sudah dinilai impact area belum?": BELUM eksplisit → dibuat `Assessments/audit/detail-auth/auth-subscription-impact-blast-radius.md`.
- Analyzer (deepseek) → Reviewer (mimo-2.6-pro, revise_analysis + 3 miss). Matrix 7-dimensi per P1-P7 + X1-X7.
- HIGH-ripple: P2/P3/P4/P5/P6 + X1/X2/X3/X7. ISOLATED: P1/P7 + X4/X5/X6.
- Ripple terbesar: X3+P5 pada deactivateAuthByUserId (3 call-site/4 jalur, patch SPESIFIK :704 saja), X2 pada ApiKeyGuard (11 open-controller, 0 sub-check).
- Reviewer 3 coupling MISS (code-verified): (1) WsAuthGuard — WS API_KEY tanpa sub-check (perluas X2) + BEARER tanpa isActive + no socket-disconnect-on-logout (P5/X4 tidak efektif utk live socket); (2) notification reminder/comeback pipeline (P4/P5); (3) mobile consumer (P2/P1).
- Koreksi fakta terverifikasi: deactivateOrganizationMembers (bukan deactivateOrgMembers), 11 open-controller (bukan 10), proxy.ts ADA 2 hit subscription (permission-gate, bukan status-gating). Diterapkan ke phase-review.
- Gap keamanan baru setara X2: socket-disconnect-on-invalidation — tanpa itu gating P5 bocor via live WS.

## PRD Lite per-phase (v0.1, PRE-BRIEF bypass)
- User memilih bypass gate eksplisit (sadar risiko, brief menyusul) + OQ di dokumen.
- Dibuat di `PRD/Auth/new-auth-flow/`: `00-index-dependency-map.md` + P1..P7 (8 file, ~2944 baris).
- Tiap PRD: governance notice, tujuan/non-tujuan, requirement (as-built protected + baru dengan ID), flow state mermaid, data/validation, RBAC, dependency IN/OUT/cross-cutting, impact, acceptance criteria, OQ, out-of-scope, traceability.
- Dependency map: hardblock chain P2→P4→P5→P6; X3 bareng P1/P5; X7→P7; X6→P4.
- Bug-fix track terpisah: AUTH-12 (P0 money), C6-f/AUTH-02 (P0 REJECTED screen), X7 migration.
- Wajib ditindaklanjuti: Change Intake Brief + Gate A + freeze → reconcile PRD naik versi.

## Pembahasan PRD per-phase (code-verified)
- **P1** (sesi 2026-10-29): N1 reuse-detection (celah nyata `refresh.strategy.ts:94-105`), N3 refresh perpendek sesi (bug `app.controller.ts:922` ONE_DAY, fix one-liner), N11 socket-disconnect-on-invalidation baru (gap WS, shared dgn P5-N10).
- **P2** (code-verified): B1 endpoint owner belum ada (0 hit) tapi pola `validateMemberOnboarding` (`app.service.ts:184`) bisa diadaptasi; `register()` tidak buat company inline (`:153`); RegisterDto masih 5-field (`register.dto.ts:25-55`); businessCategory 0-hit = field baru; X1 chain: owner di-set WAITING_APPROVAL di auth+session schema (`app.controller.ts:504-510`), APPROVED hanya via manual admin `PATCH /company/:id/approve` → non-custom = skip manual-admin. State: ONBOARDING→WAITING_APPROVAL→APPROVED/REJECTED.
- **OQ-P2-1 RESOLVED (PM Dany 2026-10-29):** non-custom **skip approval TOTAL** → set APPROVED langsung, tanpa layar waiting. Aman karena P5 subscription gate (never-subscribed, P5-N7 naik ke P1) menahan masuk app. KYC legal sudah @IsOptional (`register-company.dto.ts:15-42`) → tak ada dokumen keras hilang. Rantai gate non-custom: set-credential→APPROVED (lolos onboarding gate `proxy.ts:406`)→P5 force /subscription→bayar→masuk. D-P2-1 locked di P2 §2.3.
- **P3** (code-verified): owner-ceiling 0% confirmed; write-path AKTIF hanya 2 (invite `member.controller.ts:194` + updateRoleMember `:261`) — `updatePermissions` (`role.service.ts:223`) tak ter-expose gateway (role.controller cuma @Get), create-role=seed → ceiling guard cukup 2 titik. OwnerInfo (`company.schema.ts:21-53`) punya userId required TAPI tak simpan permission → ceiling fetch role via owner.userId. RoleInfo denormalized (`member.schema.ts:117-144` permission[]+lastSyncedAt) → reconcile update copy. SUPER_ADMIN seed ADA. No migrasi (owner.userId required). OQ-P3-1 resolved (member tetap wajib fullName). OQ-P3-5 baru: tenant never-subscribed boleh invite member? default TIDAK (butuh quota AGENT).
- **P4** (code-verified): **AUTH-12 CONFIRMED pinpoint** — `handleTopupWebhook` (`wallet.service.ts:459-508`) tak cek status!=Paid sebelum `updateToken` ($inc murni `wallet.repository.ts:85`) → topup double-credit; billing (`payment.service.ts:722`) & zero-amount (`:588`) SUDAH idempoten (asimetri, hanya topup bocor). P4-N3: `cancelPendingByCompany` hanya TOPUP + dipicu topup-baru, no cron by-age → billing pending menggantung. P4-N4: `requestPaymentBill` (`:500/:521`) create Pending tanpa guard existing. P4-N8: cancelScheduledReminders SUDAH dipanggil saat Paid (`:729`) + pipeline reminder/comeback lengkap → scope = align copy saja.
- **P5** (code-verified, temuan terbesar): flow expired saat ini = `deactivateOrganizationMembers` (`member.service.ts:1373`) bulk-deactivate SEMUA member (`bulkDeactivateByIds` set member.isActive=false, `:1390`) + emit SUBSCRIPTION_EXPIRED per-userId SEMUA member (`:1400`) → handler `app.controller.ts:704` `deactivateAuthByUserId` (`app.service.ts:360` set auth.isActive=false) → **full tenant lockout owner+member**. P5-N3 fix: hapus deactivateAuthByUserId di `:704` SAJA (3 jalur lain tetap blokir). P5-N5 jadi 2-titik: auth handler + tinjau member bulkDeactivate. OQ-P5-5 BARU: member.isActive=false saat expired dibiarkan? default jangan-set, perlu verif dipakai gating lain. P5-N1/N2/N8 confirmed net-new (proxy no handleSubscription, JWT no sub-field, ApiKeyGuard 0 sub-check). OQ-P5-5 HIGH: member.isActive dipakai fetch-filter (`member.repository.ts:111`) + no reactivateOrganizationMembers → jangan-set jadi default kuat.
- **P6** (code-verified, koreksi reuse→net-new): isCustom ADA tapi companyId binding BARU (P6-N5); kybUnlocked+featureFlags 0-hit=BARU; superadmin surface = template-pricing (WhatsApp) BUKAN subscription → P6-N4 endpoint BARU (no manage-package endpoint, /payment/subscriptions=subscribe saja); updatePermissions tak ter-expose (P6-N7 butuh expose); AUTH-02 pinpoint: `ManageOnboardingPage.tsx` cuma handle ONBOARDING(:19)+WAITING_APPROVAL(:40), no REJECTED/APPROVED=blank. P6 lebih net-new dari framing: 3 field baru+1 endpoint+1 expose+1 bugfix; reuse=onboarding/approval/upgrade-engine/isCustom.
- **P7** (code-verified, ISOLATED): reset-password 3 endpoint confirmed (`:416/:385/:447`) + sesi invalid PASSWORD_RESET (`app.controller.ts:1050`); expiry reset 30m benar (`base.constant.ts:9`, beda dari EMAIL_TOKEN 48h verif register `:10`). change-password JwtAuthGuard (`:363`). Confirm-email-change 0-hit=fitur baru. P7-N3 pinpoint: `send-email-verification` (`:483`) TANPA @Throttle + global DEFAULT_RATE_LIMIT_MAX=100/mnt (`base.constant.ts:44`, komentar `//5 attempts` MENYESATKAN, RG-02) → email-bombing paling longgar.
- **SEMUA 7 PHASE code-verified.** OQ blocking tersisa: OQ-P5-5 (member.isActive saat expired — HIGH). OQ-P4-2 RESOLVED (naming Flow/Connect/Command 199/699/1499 dari spec M pen `WRIND`, +Custom). Soft: OQ-P3-5, OQ-P4-1.
- **OQ-P5-5 dijabarkan (P5 §12):** 2 gate terpisah — login=`auth.isActive` (`local.strategy.ts:227`), operasional=`member.isActive` (~10 `$match isActive:true`). member.isActive=false sembunyikan member dari list/assign TAPI tak blok login. No reactivateOrganizationMembers → bila dibiarkan false, member hilang permanen setelah bayar. 3 opsi: A(jangan set false, rekomendasi)/B(set+bangun reactivate)/C(status quo=bug, tolak).
- **OQ-P5-5 RESOLVED → D-P5-1 (PM 2026-10-29):** saat expired, HANYA OWNER (`company.owner.userId`) bisa login→force /subscription; MEMBER non-owner force-logout+blok login. Owner diidentifikasi via `company.owner.userId` (BUKAN role code — owner member = role ADMIN, enum tak punya OWNER). Mekanik: handler `:704` + `deactivateOrganizationMembers` (`:1373`) exclude owner. **Butuh komponen BARU `reactivateOrganizationMembers`** (reaktivasi auth+member non-owner saat subscription ACTIVE lagi). P5-N3/N5 direvisi.
- **OQ-P4-2 RESOLVED:** naming paket sementara pakai spec M pen `WRIND` — **Flow** 199rb(2 mbr) / **Connect** 699rb(3,Rekomendasi) / **Command** 1.499rb(5,👑) / **Custom**(Hubungi Sales). Add-on 99/149/199rb.
- **Status: semua OQ blocking TERTUTUP.** Sisa soft: OQ-P3-5 (never-sub invite), OQ-P4-1 (APIBayar inquiry).

## Push ke OpenProject (2026-10-29)
- Version: **prod-2.8.3** (versionId 89). Project SatuInbox (7). Type: parent = Epic, children = Feature (design = Task).
- **Parent WP 5089** `[setting] Auth & Subscription New Flow — Register → Paket → Bayar → Gating → Custom` (Epic) + Child index tabel id di description.
- 8 child: 5090 P1 login/session (24h, Normal) · 5091 P2 register email-first (40h, Normal) · 5092 P3 member+owner-ceiling (24h, Normal) · 5093 P4 subscribe/pending (32h, High) · 5094 P5 gating (56h, High) · 5095 P6 custom KYB (48h, Normal) · 5096 P7 recovery/email-change (16h, Low) · 5097 design spec UI (24h, Task, Normal). Total ±264 jam.
- Semua child: description Profil B (ROADMAP-META + Buat apa/Scope/Out of Scope/Current State code-verified/Regression/AC/Effort + pointer PRD) + notice PRE-BRIEF.
- Cross-ref dicatat di parent: WP 4927 (audit asal), 5085/5086 (payment method limit QA-3 & T-1..T-9 — tumpang-tindih P4), 4904 (referenceId bug), 2331 (SuperAdmin Phase 1 — konflik D-P2-1).
- Teknis: MCP project server adalah remote HTTP (`mcp-project.ordo.co.id:8080/mcp`) dengan Bearer token dari config; tool_call create mengembalikan WP penuh (~40KB) → batch 8 create dilakukan via MCP JSON-RPC langsung (initialize → tools/call) supaya output tidak membanjiri konteks. Helper ada di `%LOCALAPPDATA%\Temp\op_children.py`.

## Artifact tersentuh
- `Assessments/audit/detail-auth/register-flow-new-design.md` (v1.1)
- `Assessments/audit/detail-auth/auth-subscription-new-flow-phase-review.md` (v1.0, baru)
