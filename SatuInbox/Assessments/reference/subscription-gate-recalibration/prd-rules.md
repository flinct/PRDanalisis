# PRD Rules — Subscription Gating (Rule Matrix Recalibration)

> **Artifact:** Matriks aturan testable dari **PRD saja** (bukan OP, bukan kode).
> **Scope:** Subscription-gate login/route-lock/feature-lock SatuInbox — lifecycle status, gating per-login, force-redirect, bantuan banner/copy, owner vs member saat locked, akses billing saat locked, API-key/WS gating.
> **Metode:** ekstraksi langsung dari dokumen PRD. Setiap baris menunjuk nomor requirement di sumber. Tidak ada aturan yang dikarang di luar dokumen.
> **Sumber PRD yang dibaca:**
> - `PRD/Auth/new-auth-flow/P5-subscription-gating.md` (v0.3, 2026-11-25)
> - `PRD/Auth/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md` (v0.4)
> - `PRD/Auth/new-auth-flow/subscribtion-new/S1-package-catalog.md` (v0.4)
> - `PRD/Auth/new-auth-flow/subscribtion-new/S3-lifecycle.md` (v0.3, 2026-11-25)
> - `PRD/Auth/new-auth-flow/subscribtion-new/S4-money-path.md` (v0.3)
> - `PRD/Auth/new-auth-flow/subscribtion-new/S6-billing-contract.md` (v0.3)
> - `PRD/Auth/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md` (v1.5)
> - (referensi kanonik yang di-consume P5) `PRD/Auth/new-auth-flow/banner-subscription-expiry.md` (v1.0) + `PRD/Auth/new-auth-flow/design-spec/auth-subscription-design-spec.md` §7 (v1.5)
> **Tanggal ekstraksi:** 2026-11-26
> **Batas:** dokumen ini read-only terhadap semua repo; hanya menulis artifact ini.

## Konvensi kolom

- **Status Keputusan:**
  - `LOCKED` = perilaku/keputusan yang dikunci eksplisit (PM lock / requirement final di PRD).
  - `AS-BUILT-PROTECTED` = perilaku as-built yang dipertahankan (R5-x) — jangan regress.
  - `OPEN-OQ` = pertanyaan terbuka / ASSUMED default belum dikunci — jangan dijadikan pass/fail final tanpa keputusan PM.
  - `HOLD` = sengaja di-defer (mis. `terminated`).
- **Implikasi Test** = apa yang harus divalidasi oleh suite (expected observable).

---

## 1. Tabel RULE-PRD — Lifecycle Status

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-01 | Subscription MUST punya enum status eksplisit: `inactive`, `active`, `downgrade_scheduled`, `past_due`, `suspended`, `cancelled`, `expired`. | S3 §2 / FR-301; P5 R5-3 | LOCKED | Verifikasi nilai status yang dipakai API/state; `expired` & `cancelled` ada; tidak ada status fantasi. |
| RULE-PRD-02 | Transisi `inactive → active` terjadi saat invoice pertama lunas. | S3 §2 / FR-301; PRD-redesign §13 | LOCKED | Login user yang baru bayar pertama → tidak ter-gate (state ACTIVE). |
| RULE-PRD-03 | Invoice overdue MUST memicu dunning: reminder **H-3/H-0** (email) → status `past_due`. | S3 FR-302; P5-N11 | LOCKED | Verifikasi trigger `past_due` + reminder email terkirim (copy align P5-N11). |
| RULE-PRD-04 | `past_due` → **grace 14 hari** (fitur tetap aktif) → `suspended` di akhir grace (+14). Berhenti di `suspended` (state akhir aktif). | S3 FR-302 / FR-309; A-8 | LOCKED | Boundary: fitur aktif selama 1..13 hari; di +14 → non-ACTIVE. (Lihat §Grace + catatan boundary.) |
| RULE-PRD-05 | `past_due`/`suspended` → `active` bila bayar. | S3 §2 / AC-5 | LOCKED | Bayar saat past_due/suspended → status kembali active + akses penuh. |
| RULE-PRD-06 | `active → cancelled` saat owner cancel, **efektif akhir periode** (tak ada tagihan periode berikut). | S3 FR-304 | LOCKED | Cancel mid-period → akses tetap s/d `endDate`; status `cancelled`; invoice periode depan tidak terbit. |
| RULE-PRD-07 | `cancelled → expired` setelah **`endDate` + grace 14 hari** habis. | S3 §2 / FR-304 (v0.3); banner-doc §2.5 | LOCKED (PM 2026-11-25) | Sub CANCELLED: masa sisa (banner D6) → grace (D6b) → lewat +14 = locked. |
| RULE-PRD-08 | `active → expired` via **SuperAdmin manual-expire** (wajib actor+guard+audit). | S3 FR-305 | LOCKED | Manual-expire tercatat audit; efek akses & retensi ter-definisi. |
| RULE-PRD-09 | `suspended → terminated` **DI-HOLD** — tidak masuk scope; lifecycle berhenti di `suspended`. | S3 §2 / §11 / FR-301 | HOLD | Jangan assert state `terminated` sebagai expected. |
| RULE-PRD-10 | **Grace = subscription tetap ACTIVE** (fitur terbuka). | P5 R5-1; S3 FR-309; S3 AC-7 | AS-BUILT-PROTECTED | Selama grace, login sukses + claim `active` + fitur normal. (Durasi berubah, semantik tetap.) |
| RULE-PRD-11 | Urutan tier tidak boleh dilanggar: `LOWER_PACKAGE_NOT_ALLOWED` (Basic < Pro < Business). | S1 FR-110; design-inapp §4 | LOCKED | Downgrade yang melanggar urutan → ditolak. |
| RULE-PRD-12 | `downgrade_scheduled → active` (level baru) berlaku tgl 1; timing downgrade SuperAdmin efektif tgl 1. | S3 §2 / FR-308; A-10 | LOCKED | Downgrade tidak langsung prorata; berlaku awal periode. |

## 2. Tabel RULE-PRD — Gating per-login

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-13 | Gating diputuskan dari **status subscription tenant** saat login (state machine kanonik S3 dikonsumsi P5). | P5 §0 / §3.1 / §6.1 | LOCKED | Login di berbagai status → hasil gating sesuai cabang state. |
| RULE-PRD-14 | ACTIVE & `endDate − now > 10 hari` → **app normal** (tanpa banner). | P5 §3.1 / AC-2 | LOCKED | Login tenant sehat → dashboard normal. |
| RULE-PRD-15 | ACTIVE & `endDate − now ≤ 10 hari` → **app normal + banner H-10**. | P5 §3.1 / AC-3 / P5-N6 | LOCKED | Login ≤10 hari s/d endDate → dashboard + banner H-10. |
| RULE-PRD-16 | ACTIVE & `endDate` sudah lewat ≤ 14 hari (GRACE) → **app normal + banner masa tenggang**. | P5 §3.1 / P5-N13 / AC-11 | LOCKED | Login di window grace → dashboard + banner D6b (bukan lock). |
| RULE-PRD-17 | **Never-subscribed** (belum pernah ada paket) → force `/subscription` dengan **copy berbeda** dari expired. Ini jalur utama semua registrasi baru non-custom (non-custom skip approval → langsung APPROVED). | P5-N7 | LOCKED (copy = OPEN, lihat RULE-PRD-34) | User baru tanpa paket → `/subscription`, bukan app; tanpa gate ini APPROVED lolos. |
| RULE-PRD-18 | Post-grace (EXPIRED): **owner** login **BERHASIL**, lalu dipaksa ke `/subscription` mode terkunci (semua route lain diblok). | P5-N14 / AC-12; S3 FR-309/AC-8 | LOCKED | Owner expired 14+ hari → login sukses → halaman paket; tidak ada route lolos. |
| RULE-PRD-19 | Post-grace (EXPIRED): **member non-owner** di-**force-logout** + **tidak bisa login** (auth.isActive=false). | P5-N3 (D-P5-1) / §12.5 | LOCKED (PM 2026-10-29) | Member expired → login ditolak / force-logout; bukan ter-gate tapi diblok. ⚠️ bertentangan dgn P5 AC-8 (lihat §Kontradiksi K1). |
| RULE-PRD-20 | Sesi yang **sedang berjalan** saat grace habis: navigasi/request berikutnya terkunci (claim refresh event-driven). | P5-N14 / AC-13; S3 AC-8 | LOCKED | User aktif di Conversation → saat grace habis, request/navigasi berikut → locked (bukan auto-kick instan di tengah render). |
| RULE-PRD-21 | Bayar (dari `/subscription`) → ACTIVE → akses penuh dipulihkan. | P5 §3.1 / N14 / §6.2 | LOCKED | Setelah bayar → Conversation dll dapat diakses lagi. |
| RULE-PRD-22 | Paywall non-custom bergantung pada **P2 (X1 self-serve non-custom)** yang statusnya "Belum". | P5 §6.1 Dependency IN | OPEN-OQ (dependency belum ada) | Gating never-subscribed tak bisa di-assert end-to-end sebelum P2 terpasang. |

## 3. Tabel RULE-PRD — Force-redirect / Route-lock

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-23 | `handleSubscriptionRedirect` di `proxy.ts`: subscription **tidak ACTIVE** → force **semua route** ke `/subscription` (kecuali `/subscription` + logout). | P5-N1 (G5-a) | LOCKED | Semua route ter-gate; hanya `/subscription` + logout yang boleh. |
| RULE-PRD-24 | **Nol route lolos** saat non-ACTIVE. | P5-N1 / §1.1 / AC-1 | LOCKED | Negative test: coba akses route langsung (bukan hanya via nav) → tetap kena redirect. |
| RULE-PRD-25 | `/subscription` tetap butuh `SettingPermission.MANAGE_SUBSCRIPTION` (existing). | P5 §5 | LOCKED (existing) | Permission gating tidak berubah. |
| RULE-PRD-26 | `suspended` MUST blokir fitur produk; owner hanya boleh akses **halaman bayar + logout** — **reuse route-lock P5** (bukan mekanisme baru). | S3 FR-303 / AC-2 | LOCKED | Status `suspended` → perilaku gate setara EXPIRED (owner login boleh, dipaksa bayar). |
| RULE-PRD-27 | Route lock = **route-level**, bukan per-tombol (locked ≠ tombol disembunyikan). | design-spec §7.2 design note | LOCKED | Validasi redirect di level route, bukan hanya UI hide. |
| RULE-PRD-28 | Tidak ada permission/RBAC baru untuk P5; owner-ceiling (P3) tidak berubah, tapi API-key path tunduk P3 ceiling + P5-N8. | P5 §5 | LOCKED | RBAC tetap; interaksi ceiling di API-key diuji. |

## 4. Tabel RULE-PRD — Banner & Copy (H-10 / Grace / Lock)

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-29 | Banner **H-10 (D6)**: tampil saat `endDate − 10 hari ≤ now ≤ endDate`; fitur **tidak** terkunci. | P5-N6; design-spec §7.1; banner-doc §3 | LOCKED | Banner muncul ≤10 hari sebelum endDate; fitur jalan normal. |
| RULE-PRD-30 | Banner H-10: **GLOBAL** di semua halaman workspace **termasuk Langganan/Billing**. | P5-N6 (v0.3); banner-doc §2.1; design-spec §7.1 | LOCKED (PM 2026-11-25) | Banner terlihat di setiap surface, termasuk Langganan. |
| RULE-PRD-31 | Banner H-10: **non-dismissible** (tanpa tombol close, tak bisa dismiss). | P5-N6 (v0.3); banner-doc §2.2 | LOCKED (PM 2026-11-25) | Tidak ada kontrol close; tidak bisa di-dismiss. |
| RULE-PRD-32 | Banner **Grace (D6b)**: tampil saat `endDate < now ≤ endDate + 14 hari`; app normal + banner **peringatan keras** "Paket [X] sudah berakhir — masa tenggang tersisa N hari" + "Bayar sebelum [tanggal] agar akses fitur tidak terkunci." + CTA **Perpanjang paket**. | P5-N13; banner-doc §3; design-spec §7.1b | LOCKED | Banner muncul tepat di `endDate+1`; copy mengikuti pola; hilang setelah bayar. |
| RULE-PRD-33 | Banner Grace: **GLOBAL** (semua halaman incl Langganan/Billing) + **non-dismissible**. | P5-N13 (v0.3); banner-doc §2; design-spec §7.1b | LOCKED (PM 2026-11-25) | Sama seperti D6: global, tanpa close. |
| RULE-PRD-34 | Copy **never-subscribed** harus **berbeda** dari expired ("belum ada paket"). | P5-N7; OQ-P5-1 (G-3) | OPEN-OQ (copy & titik gate belum dikunci) | Jangan hard-assert string final sebelum OQ-P5-1 ditutup; validasi bahwa dua copy memang berbeda. |
| RULE-PRD-35 | Switch **D6 → D6b** tepat di `endDate + 1 hari`; hari ke-0 (`endDate`) masih **D6** ("berakhir hari ini"), **bukan** grace. | banner-doc §3; P5-N13 | LOCKED | Boundary endDate: masih banner H-10; endDate+1: banner grace. |
| RULE-PRD-36 | Banner **persist** selama trigger terpenuhi; hilang **hanya** karena (a) bayar/perpanjang → aktif, atau (b) trigger lewat (D6 → D6b → D7 lock). | banner-doc §2.3 | LOCKED | Tidak ada auto-hide/timeout selain dua kondisi tsb. |
| RULE-PRD-37 | Banner berlaku untuk **semua user di tenant (owner + member)** sesuai state subscription tenant. | banner-doc §2.4 | LOCKED | Member tenant melihat banner sama dengan owner. |
| RULE-PRD-38 | CTA banner (D6 & D6b) mengarah ke **layar Perpanjang paket** (P4-N15), **bukan** langsung D4/D5. | banner-doc §4; design-spec §7.1 | LOCKED | Klik CTA → halaman Perpanjang, bukan picker paket. |
| RULE-PRD-39 | **D7 Lock** (pasca-grace): full-screen lock copy "Paket kamu sudah berakhir..." + indikator "Conversation · Broadcast · Ticket — terkunci" + CTA **"Perpanjang paket"** + **"Pilih paket lain"** (→ D4). | design-spec §7.2 (revisi 2026-11-19); P5-N14 | LOCKED | Setelah grace habis → layar locked dengan dua CTA. |
| RULE-PRD-40 | Copy banner/reminder konsisten antar-kanal: reminder email H-3/H-0 (S3 FR-302) harus align copy, tapi **bukan** pengganti banner. | P5-N11; banner-doc §5 | LOCKED | Email reminder ≠ banner; copy konsisten. |
| RULE-PRD-41 | Banner mengikuti state subscription terkini; klaim JWT di-embed saat token diterbitkan — **jangan assert auto-kick mid-session**. | banner-doc §5 (TSG-E7) | LOCKED | Mid-session tidak dipaksa keluar instan; berlaku di navigasi/refresh berikutnya. |
| RULE-PRD-42 | Banner lock D7 (`subscription-lock-banner`) = surface berbeda (halaman `/subscription` mode terkunci, global) — jangan tertukar dengan D6/D6b. | banner-doc §5 (TSG-B4) | LOCKED | Pisahkan test banner H-10/grace vs banner lock. |

## 5. Tabel RULE-PRD — Owner vs Member saat locked

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-43 | Owner diidentifikasi via **`company.owner.userId`**, BUKAN role code member (enum `RoleTypeEnum` = AGENT/ADMIN/SUPER_ADMIN; owner dibuat dgn role ADMIN). | P5 §12.5 | LOCKED | Identifikasi owner lewat data company, bukan role. |
| RULE-PRD-44 | Saat expired, **hanya OWNER** yang tetap aktif (`auth.isActive` + `member.isActive` tetap true) → bisa login → force `/subscription`. | P5 §12.5 (D-P5-1) | LOCKED (PM 2026-10-29) | Owner expired login sukses + ter-gate. |
| RULE-PRD-45 | `deactivateOrganizationMembers` MUST **kecualikan** `userId === company.owner.userId` dari bulk-deactivate + dari emit `SUBSCRIPTION_EXPIRED`. | P5 §12.5 / §12.6 | LOCKED | Owner tidak ikut di-deactivate / di-emit. |
| RULE-PRD-46 | Handler expired **gate per-userId**: skip owner, proses member (bukan hapus baris total). | P5-N3 (revisi) / §12.5 | LOCKED | Owner dilewati; member diproses. |
| RULE-PRD-47 | Member non-owner di-set `auth.isActive=false` **dan** `member.isActive=false` saat expired. | P5 §12.5 | LOCKED | Member force-logout + hilang dari operasional. |
| RULE-PRD-48 | **`reactivateOrganizationMembers` (komponen BARU)** wajib: reaktivasi member non-owner (auth + member) saat subscription kembali ACTIVE. Trigger saat `SUBSCRIPTION` kembali ACTIVE (webhook Paid → activate). | P5-N5 / §12.5 / §12.6; S3 FR-310 | LOCKED (komponen baru) | Setelah tenant bayar lagi → member otomatis balik aktif; tanpa ini member hilang permanen. |
| RULE-PRD-49 | Login **tidak** bergantung `member.isActive` (login bergantung `auth.isActive`); `member.isActive` = gate operasional (list/assign/pool agent). | P5 §12.2 | LOCKED | Dua gate terpisah: jangan campur uji login vs uji operasional. |

## 6. Tabel RULE-PRD — Akses Billing saat locked

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-50 | Saat locked (post-grace non-ACTIVE), route yang boleh hanya **`/subscription`** + **logout**; sisanya diblok. | P5-N1 / N14; S3 FR-303 | LOCKED | `/subscription` (billing) tetap dapat diakses saat lock. |
| RULE-PRD-51 | Owner dapat **membayar dari `/subscription`** (P4) → ACTIVE → akses penuh + reaktivasi member. | P5-N14 / §3.1 / §6.2; S3 FR-310 | LOCKED | Alur pulih: locked → bayar di `/subscription` → Conversation. |
| RULE-PRD-52 | Banner (H-10 & grace) tampil GLOBAL **termasuk Langganan/Billing**, **namun** saat **locked** hanya `/subscription` yang boleh diakses (surface billing = `/subscription`). | P5-N6/N13 vs P5-N1/N14 | LOCKED (dua kondisi berbeda) | Di state grace/h-10 banner muncul di Langganan; di state locked hanya `/subscription`. |
| RULE-PRD-53 | Perpanjang paket: masa aktif baru = **`endDate` + durasi** bila masih ACTIVE/grace (menumpuk); **hari ini + durasi** bila sudah EXPIRED; hari grace terpakai **tidak** ditagih & tidak menambah masa aktif. | S3 FR-310; A-11/A-12 (OQ-16/OQ-17) | LOCKED | Perpanjang saat grace/sisa hari → tanggal aktif menumpuk; saat expired → dari hari ini. |

## 7. Tabel RULE-PRD — API-key & WebSocket Gating

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-54 | **`ApiKeyGuard` subscription check** — tolak/degrade bila tenant tidak ACTIVE. Berlaku **11 open-controller**. | P5-N8 (G5-h/X2) | LOCKED (net-new) | API-key tenant expired → request ditolak (bukan lolos). |
| RULE-PRD-55 | **`WsAuthGuard` API_KEY path** subscription check — WS connect via API-key tenant expired → ditolak. | P5-N9 (§6.1) | LOCKED (net-new) | WS connect dgn API-key tenant expired → ditolak. |
| RULE-PRD-56 | **Socket-disconnect-on-invalidation** — saat `SUBSCRIPTION_EXPIRED`/force-logout → tutup socket aktif user tsb (`server.in(PREFIX_USER+userId).disconnectSockets(true)`). | P5-N10 (§6.1) | LOCKED (net-new, SHARED P1-N11) | User expired/force-logout → socket langsung putus. |
| RULE-PRD-57 | Widget/embed publik ikut gating via **license-key path**. | P5-N9; OQ-P5-4 | OPEN-OQ (default "Ya") | Jangan assert final sebelum OQ-P5-4 dikunci; validasi via license-key path. |

## 8. Tabel RULE-PRD — Zero-perf, Claim, Sesi & Feature-gate

| ID | Aturan (perilaku + kondisi) | Sumber | Status Keputusan | Implikasi Test |
|---|---|---|---|---|
| RULE-PRD-58 | Subscription state di **JWT claim** (`subscriptionStatus`, `subscriptionEndDate`, `plan`); refresh **event-driven**, BUKAN fetch per-request. | P5-N2 / §4 | LOCKED | FE tahu status tanpa round-trip tambahan. |
| RULE-PRD-59 | Cek subscription di guard via **cache** (pola `SESSION:`/`USER:`), bukan DB hit per request. | P5-N12; S3 §8; NFR-001 | LOCKED | Tidak ada latency tambahan terukur; guard baca cache. |
| RULE-PRD-60 | Claim basi → refresh event-driven + **revalidate di entry `/subscription`**. | P5 §4 | LOCKED | Entry `/subscription` memaksa revalidasi. |
| RULE-PRD-61 | Cache TTL claim = **60 detik + refresh event**. | P5 OQ-P5-3 | OPEN-OQ (default 60s) | Jangan assert angka final sebelum dikonfirmasi; verifikasi refresh event memicu update. |
| RULE-PRD-62 | **Pertahankan** `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` (berlaku owner (sesi lama) + member (force-logout)). | P5-N4; R5-2 | AS-BUILT-PROTECTED | User menerima toast alasan `SUBSCRIPTION_EXPIRED`. |
| RULE-PRD-63 | User mendapat **toast alasan** (`SessionInvalidationReasonEnum.SUBSCRIPTION_EXPIRED`). | P5 R5-2 / N4 | AS-BUILT-PROTECTED | Toast muncul saat sesi invalidated. |
| RULE-PRD-64 | **3 jalur lain** `deactivateAuthByUserId` (MEMBER_DELETED `:635`, admin `:742`/`:588`, self `:629`) **tetap blokir login** (tidak ikut dilepas). | P5 R5-5 / AC-9 | AS-BUILT-PROTECTED | Negative test: 3 jalur non-subscription tetap blokir login. |
| RULE-PRD-65 | Reminder schedule pre-expiry (basis banner H-10) tetap ada. | P5 R5-4 | AS-BUILT-PROTECTED | Reminder terjadwal sebelum endDate. |
| RULE-PRD-66 | **Feature-gate resolver** `plan → features[]` + `entitlement ∩ owner-ceiling ∩ role`, **enforce server-side**; akses di luar tier → **403 `FEATURE_NOT_ENABLED`**. | S1 FR-120; S6 FR-603/AC-3; PRD-redesign FR-603/EH-003 | LOCKED (requirement) | Basic panggil Open API langsung → 403 server-side (bukan hanya hidden). |
| RULE-PRD-67 | WA Business API gate: **Basic OFF, Pro/Business ON**. | S1 FR-104 | LOCKED | Basic → WA API off; Pro/Business → on. |
| RULE-PRD-68 | Open API & webhook gate: **Business-only**. | S1 FR-105 | LOCKED | Non-Business → ditolak. |
| RULE-PRD-69 | Screenshot→internal-app: **Business-only** (depend FR-105). | S1 FR-106 | LOCKED | Non-Business → ditolak. |

---

## 9. SECTION KHUSUS — SEMUA ATURAN GRACE PERIOD

> Kritis untuk update test. Grace = inti perubahan v0.2/v0.3 (10 → 14 hari).

| ID | Aturan Grace | Sumber | Status | Implikasi Test |
|---|---|---|---|---|
| GRACE-01 | **Durasi grace = 14 hari** setelah `endDate`, disimpan sebagai **config** (`graceDays`), bukan hardcode. | S3 FR-309; A-8; P5 v0.2 | LOCKED (PM 2026-11-19) | Nilai 14 dari config; perubahan tidak butuh deploy kode. |
| GRACE-02 | **As-built BE grace = 10 hari** (`SUBSCRIPTION_GRACE_PERIOD_DAYS` + `SUBSCRIPTION_EXPIRY.GRACE_PERIOD_DAYS`); target PRD = 14 → wajib ubah konstanta 10→14 + jadwal. | P5 R5-1; S3 FR-309 | AS-BUILT-PROTECTED (perlu diubah ke 14) | Test harus tahu BE as-built masih 10 hari → jangan salah-assert 14 sebelum perubahan ter-deploy. |
| GRACE-03 | Selama grace, subscription **tetap ACTIVE → fitur terbuka** (app normal). | P5 R5-1; S3 FR-309; S3 AC-7 | LOCKED | Login sukses + claim active + fitur jalan selama grace. |
| GRACE-04 | **Window grace** = `endDate < now ≤ endDate + 14 hari` → banner masa tenggang (D6b). | P5-N13; banner-doc §3 | LOCKED | Banner grace muncul tepat `endDate+1`. |
| GRACE-05 | `endDate + 14 hari` berakhir → status **non-ACTIVE** (`suspended`/EXPIRED) → route-lock P5 (owner login dipaksa pilih/perpanjang). | S3 FR-309/AC-7; P5-N14 | LOCKED | Lewat +14 → terkunci. |
| GRACE-06 | Batas: lewat `endDate` **13 hari masih terbuka**; lewat **14 hari → terkunci**. | P5 AC-11; S3 AC-7 | LOCKED | Boundary hari ke-13 open, ke-14 locked. |
| GRACE-07 | Expiry job + reminder dijadwalkan di **`endDate + graceDays`**. | S3 FR-309 | LOCKED | Scheduler expiry pakai `endDate + graceDays`. |
| GRACE-08 | **Cancelled** juga dapat **grace 14 hari** dari `endDate` (sama seperti sub aktif); lewat `endDate+14` → expired/locked sampai bayar. | S3 FR-304 (v0.3); banner-doc §2.5 | LOCKED (PM 2026-11-25) | Sub CANCELLED punya banner D6b lalu lock, tanpa perlakuan khusus. |
| GRACE-09 | Hari grace yang terpakai **tidak ditagih** dan **tidak menambah masa aktif**. | S3 FR-310; A-12 (OQ-17) | ASSUMED (OPEN-OQ default) | Perpanjang saat grace → masa aktif tidak menghitung hari grace. |
| GRACE-10 | Perpanjang saat masih ACTIVE/grace → masa aktif baru = **`endDate` + durasi** (menumpuk). | S3 FR-310; A-11 (OQ-16) | ASSUMED (OPEN-OQ default) | Perpanjang saat sisa 7 hari + 6 bln → sisa 7 + 180 hari. |
| GRACE-11 | Perpanjang saat sudah **EXPIRED** → masa aktif baru = **hari ini + durasi**. | S3 FR-310; S3 AC-9 | LOCKED | Perpanjang setelah expired → mulai dari hari ini. |
| GRACE-12 | Bayar saat grace/expired → kembali ACTIVE + **reaktivasi member** (P5-N5). | S3 FR-310 | LOCKED | Setelah bayar di grace → member balik aktif. |
| GRACE-13 | Dunning grace ≠ end-of-term grace (lihat §Kontradiksi K3): `past_due` (invoice overdue) masuk grace 14 hari (fitur aktif) → `suspended`. | S3 FR-302 | LOCKED (angka) / AMBIGU (relasi antar-grace) | Uji dua pemicu grace terpisah; konfirmasi apakah window sama. |
| GRACE-14 | Reminder dunning **H-3 / H-0** (email) dijadwalkan; copy align P5-N11. | S3 FR-302; A-8 | LOCKED | Email reminder terkirim pada H-3 & H-0. |
| GRACE-15 | **Boundary hari +14**: banner-doc bilang `≤ endDate+14` = grace (masih buka) **tetapi** S3 AC-7 bilang `endDate + 14 hari berakhir → non-ACTIVE`. | banner-doc §3 vs S3 AC-7/FR-309 | AMBIGU (lihat §Kontradiksi K6) | Jangan kunci expected pada jam/hari ke-14 tanpa klarifikasi. |

---

## 10. SECTION — ATURAN YANG BERTENTANGAN / AMBIGU ANTAR DOKUMEN

> **Jangan dipilih sendiri.** Tandai untuk keputusan PM/Analyst sebelum test di-freeze.

| ID | Tipe | Isi pertentangan | Dokumen A | Dokumen B | Dampak ke test |
|---|---|---|---|---|---|
| K1 | **KONTRADIKSI (dalam 1 file)** | "Member tenant expired → tetap bisa login, ter-gate" vs D-P5-1 "member non-owner force-logout + blok login". | P5 §8 AC-8 (baris: *"Member tenant expired → tetap bisa login, ter-gate"*) | P5-N3 (D-P5-1) + §12.5 (*"MEMBER force-logout + tidak bisa login"*) | Expected login member saat expired = **bentrok**. Jangan assert sampai PM memutuskan (D-P5-1 lebih baru & LOCKED, tapi AC-8 belum dikoreksi). |
| K2 | **KONTRADIKSI (dalam 1 file)** | Pernyataan umum "expired: login ulang TETAP BISA, tidak ada yang lolos ke app" vs pembatasan D-P5-1 bahwa hanya owner yang bisa login. | P5 §0 (ringkasan) | P5 §12.5 (D-P5-1) | Klaim "semua user expired bisa login" salah untuk member; pertegas scope di test. |
| K3 | **AMBIGU** | Dua konsep grace: (a) **dunning grace** setelah invoice overdue (`past_due`) dan (b) **end-of-term grace** setelah `endDate` tanpa renewal. Apakah satu window 14 hari yang sama atau dua konsep terpisah? | S3 FR-302 (dunning: past_due → grace 14 → suspended) | P5-N13 / S3 FR-309 (endDate → grace 14 → lock) | Test gating login bisa salah memetakan state (past_due vs expired). Perlu definisi relasi pemicu grace. |
| K4 | **AMBIGU (ASSUMED, belum LOCKED)** | Istilah pasca-grace: S3 pakai `suspended` sebagai state akhir aktif; P5 pakai **EXPIRED** untuk gating. Kesetaraan `suspended` ≙ `expired` hanya **ASSUMED**. | S3 §9 A-13 / OQ-18 (*"suspended (S3) = EXPIRED (P5) untuk gating — ASSUMED setara"*) | P5-N14 / S3 FR-303 (route-lock) | Jangan assert mapping status↔gate sebagai final sampai OQ-18 dikunci; bisa mengubah expected state. |
| K5 | **VERSION SKEW (bukan kontradiksi makna)** | Durasi grace: as-built BE **10 hari** vs target PRD **14 hari**. | P5 R5-1 (as-built 10) | S3 FR-309 / A-8 (target 14) | Test berjalan di env as-built (10) akan gagal kalau meng-assert 14 sebelum deploy. Tandai mana env. |
| K6 | **AMBIGU BOUNDARY** | Batas hari `+14`: "≤ endDate+14" masih grace (banner-doc) vs "endDate+14 berakhir → non-ACTIVE" (S3 AC-7). | banner-doc §3 | S3 AC-7 / FR-309 | Boundary +14 (jam/hari) tidak konsisten; jangan kunci expected tanpa klarifikasi. |
| K7 | **AMBIGU PATH** | Route target force-redirect ditulis `/subscription` di PRD. | P5-N1/N14 (`/subscription`) | (Konteks task menyebut `/id/subscription`) | Verifikasi path final (apakah pakai prefix locale `/id`); jangan hardcode satu bentuk sebelum dikonfirmasi. |
| K8 | **OPEN-OQ** | Copy never-subscribed vs expired & titik gate belum dikunci. | P5-N7 (copy beda) | P5 OQ-P5-1 (G-3) | Jangan hard-assert string; validasi bahwa dua copy memang berbeda. |
| K9 | **OPEN-OQ** | Gating widget/embed publik via license-key. | P5-N9 / OQ-P5-4 (default "Ya") | — | Jangan assert final sebelum OQ-P5-4 dikunci. |
| K10 | **OPEN-OQ (dependency)** | Gate never-subscribed non-custom bergantung P2 (X1 self-serve) yang status "Belum". | P5-N7 | P5 §6.1 (*"P2 Belum"*) | End-to-end never-subscribed tak dapat diverifikasi sebelum P2 terpasang. |
| K11 | **AMBIGU / VERSI** | CTA D7: `design-spec §7.2` (versi lama) menyebut "Pilih paket lain → D4/D5"; revisi 2026-11-19 + P5-N14 menambah "Perpanjang paket". | design-spec §7.2 (copy lama) | P5-N14 / design-spec revisi 2026-11-19 | Pastikan expected CTA = versi revisi (dua tombol: Perpanjang + Pilih paket). |
| K12 | **ASSUMED di FR-303** | FR-303 menyebut owner hanya akses "halaman bayar + logout"; P5 menyebut route `/subscription` + logout. Apakah "halaman bayar" ≡ `/subscription`? | S3 FR-303 | P5-N1/N14 | Perlu pemetaan "halaman bayar" = `/subscription`; kalau beda, expected route bisa keliru. |

> **Catatan tambahan non-gating (money path, dari review conformity 2026-11-23 — hanya referensi, di luar scope gating):** inkonsistensi internal PRD nilai MUV overage (Rp200 vs Rp300 di S1 §5) dan deviasi harga add-on (D1–D5) **tidak** menyentuh gating login/route-lock; tidak dimasukkan sebagai RULE di sini.

---

## 11. Ringkasan Status Keputusan

| Status | Jumlah RULE | Catatan |
|---|---|---|
| LOCKED | mayoritas (RULE-PRD-01..12, 13..21, 23..33, 35..42, 43..56, 58..60, 62, 66..69; GRACE-01, 03..08, 11..14) | Dapat langsung dijadikan pass/fail. |
| AS-BUILT-PROTECTED | RULE-PRD-10, 62, 63, 64, 65; GRACE-02 | Jangan regress; GRACE-02 perlu diubah ke 14. |
| OPEN-OQ | RULE-PRD-17(copy), 22, 34, 57, 61; GRACE-09, GRACE-10 | Butuh keputusan PM sebelum assert final. |
| HOLD | RULE-PRD-09 | `terminated` di-defer. |
| KONTRADIKSI/AMBIGU | K1–K12 (§10) | Tandai; jangan pilih sendiri. |

## 12. Catatan Metode

- Semua aturan disalin dari teks PRD; nomor requirement (P5-Nx, R5-x, S3 FR-30x, S1 FR-1xx, S6 FR-60x, §-section) dicantumkan sebagai sumber.
- Dokumen referensi kanonik (`banner-subscription-expiry.md`, `design-spec/auth-subscription-design-spec.md` §7) dibaca karena P5 secara eksplisit mendelegasikan perilaku banner ke sana ("Sumber kanonik (jangan definisi ulang)").
- Tidak ada aturan yang dikarang; item yang belum ada di dokumen ditandai `OPEN-OQ`/`AMBIGU` alih-alih diasumsikan.
