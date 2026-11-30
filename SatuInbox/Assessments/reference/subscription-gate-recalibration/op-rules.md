# Aturan Perilaku dari Ticket OpenProject — Subscription Gating (Rule Matrix)

> **Sumber tunggal:** ekstrak dari ticket OpenProject (bukan PRD file, bukan kode).
> - WP **#5094** — `fase 3 [billing] Subscription — Lifecycle gating (expired owner-only, API-key & WS)` (PRD Lite P5 embedded)
> - WP **#5118** — `fase 2 [billing] Subscription — S3 Lifecycle (state machine, cancel/expire/dunning/grace/suspend)`
> - WP **#5086** — `[subscription][payment][QA] Test Backlog T-1..T-9`
> - WP **#5632** — `Subscription [grace period] bug`
>
> **Sifat artefak:** reference / non-decision-bearing (Recalibrasi suite Playwright subscription-gate). Semua isi dikutip dari ticket; tidak ada interpretasi implementasi di luar teks sumber.
> **Tanggal ekstrak:** 2026-11-26.

## Legenda status

| Tag | Arti |
|---|---|
| `AS-BUILT` | Perilaku terkode-verifikasi yang **dipertahankan** (protected) atau status quo yang didokumentasikan di ticket (#5094 §2.1 R5-x, §Current State). |
| `DECIDED-D-P5-1` | Keputusan PM **LOCKED 2026-10-29** (#5094 §12.5). Sudah dikunci → boleh jadi dasar assert. |
| `REQ-DEFINED-P5` | Requirement baru bernomor (P5-N1..N12) dengan acceptance criteria eksplisit di #5094 §2.2/§8. PRD masih `v0.1 PRE-BRIEF` (wajib Gate A + freeze sebelum implementasi), tetapi perilaku & AC sudah didefinisikan. |
| `OPEN-OQ` | Masih pertanyaan terbuka / butuh keputusan / ASSUMED (#5094 §9 OQ-P5-1..5, #5118 Blocker OQ A-6/A-7/A-8, #5632 needs BE confirmation). **Jangan dijadikan assert test.** |
| `BUG-REPORTED` | Dilaporkan sebagai bug (#5632) dengan expected vs actual. |
| `BACKLOG-UNTESTED` | Item test backlog yang belum dites / belum ada verdict (#5086 T-1..T-9). **Jangan dijadikan assert test.** |

> Catatan: tag `REQ-DEFINED-P5` adalah label klasifikasi turunan (bukan dikutip verbatim dari ticket) karena set tag utama di brief tidak memuat kategori "requirement terdefinisi tapi net-new & belum implementasi".

---

## 1. RULE-OP — Ekspektasi Perilaku Testable

### 1.1 As-built / protected (dipertahankan)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-01 | Grace 10 hari = subscription **tetap `ACTIVE`** (app terbuka); status **`EXPIRED` hanya setelah grace + unpaid**. | WP#5094 §2.1 R5-1 (bukti `subscription.constant.ts:70`, `subscription-expiry.processor.ts:95-109`); §Current State; konfirmasi WP#5632 Catatan ticket | AS-BUILT | Assert: selama ≤10 hari dari endDate, user tetap bisa akses app. Jangan assert EXPIRED sebelum grace habis. |
| RULE-OP-02 | **Login dicek via `auth.isActive`** (`local.strategy.ts:227`), **bukan** `member.isActive`. Login tidak bergantung `member.isActive`. | WP#5094 §Current State; §12.2 | AS-BUILT | Assert login-block/grant lewat perilaku login, bukan lewat filter list member. Deaktivasi `member.isActive` sendiri tidak memblok login (lihat RULE-OP-24 untuk blokir member). |
| RULE-OP-03 | `member.isActive` dipakai ~10 filter operasional (list member, assign conversation/ticket, pool agent) — `$match {isActive:true}` (`member.repository.ts:111/223/390/586/644` dll). | WP#5094 §Current State; §12.2 | AS-BUILT | Assert member ter-deactivate **hilang dari list / tidak bisa di-assign** — perilaku operasional, terpisah dari gate login. |
| RULE-OP-04 | Status quo expired (sebelum patch P5) = **full tenant lockout**: `deactivateOrganizationMembers` bulk-deactivate **SEMUA** member + emit `SUBSCRIPTION_EXPIRED` per userId → `deactivateAuthByUserId` set `auth.isActive=false` → login diblok. | WP#5094 §Current State | AS-BUILT (status quo yang akan diubah oleh D-P5-1) | Baseline sebelum recalibrasi; **jangan dipakai sebagai expected final** karena D-P5-1 mengubahnya (owner dilewati). |
| RULE-OP-05 | Status enum: **`ACTIVE / INACTIVE / CANCELLED / EXPIRED / PENDING`**. | WP#5094 §2.1 R5-3; WP#5632 Catatan ticket | AS-BUILT | Set nilai status valid untuk assert; jangan pakai nilai di luar enum ini (mis. `suspended` — lihat §3.1). |
| RULE-OP-06 | `SessionInvalidationReasonEnum.SUBSCRIPTION_EXPIRED` + FE toast → **user tahu alasan** invalidasi. | WP#5094 §2.1 R5-2; §2.2 P5-N4; §Regression Safety | AS-BUILT (dipertahankan) | Assert user menerima alasan `SUBSCRIPTION_EXPIRED` saat force-logout, bukan logout tanpa sebab. |
| RULE-OP-07 | **3 jalur lain `deactivateAuthByUserId` tetap memblokir login** dan tidak ikut dilepas: MEMBER_DELETED (`:635`), admin-deactivate (`:742`/`:588`), self-deactivate (`:629`). | WP#5094 §2.1 R5-5; §Regression Safety; §8 AC-9 | AS-BUILT | Regression: jalur MEMBER_DELETED/admin/self **tetap** blok login. Hanya jalur SUBSCRIPTION_EXPIRED yang berubah. |
| RULE-OP-08 | Reminder schedule pre-expiry (`REMINDER_DEFAULTS` / reminder processors) ada = **basis banner H-10**. | WP#5094 §2.1 R5-4 | AS-BUILT | Konteks kota banner H-10; jangan asumsikan schedule baru. |
| RULE-OP-09 | `deactivateAuthByUserId` punya **3 call-site / 4 jalur**; **hanya jalur `SUBSCRIPTION_EXPIRED` yang berubah**, 3 lainnya harus tetap blokir login. | WP#5094 §Regression Safety | AS-BUILT | Test regresi presisi: pastikan patch tidak merusak 3 jalur lain. |
| RULE-OP-10 | **Jangan hapus** `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` (user harus tahu alasannya); berlaku owner (sesi lama) + member (force-logout). | WP#5094 §Regression Safety; §2.2 P5-N4 | AS-BUILT (protected) | Assert sesi lama dibersihkan & alasan dipertahankan. |
| RULE-OP-11 | `/subscription` route tetap butuh `SettingPermission.MANAGE_SUBSCRIPTION` (existing). Tidak ada permission baru. | WP#5094 §5 | AS-BUILT | Assert RBAC route /subscription tidak berubah. |

### 1.2 Keputusan terkunci — D-P5-1 (PM LOCKED 2026-10-29)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-20 | **Saat expired HANYA OWNER yang bisa login** (force `/subscription`); **SEMUA MEMBER di-force-logout + tidak bisa login** sampai tenant aktif lagi. | WP#5094 §12.5; §0; §2.2 P5-N3/P5-N5 | DECIDED-D-P5-1 | Assert 2 jalur: owner → login sukses → force /subscription; member → force-logout + login ditolak. |
| RULE-OP-21 | **Owner diidentifikasi via `company.owner.userId`** (`company.schema.ts`), **BUKAN role code member** (enum `RoleTypeEnum` = AGENT/ADMIN/SUPER_ADMIN; tidak ada OWNER; owner member dibuat role ADMIN). | WP#5094 §12.5 | DECIDED-D-P5-1 | Fixture owner: jangan identifikasi lewat role code — pakai `company.owner.userId`. Member ber-role ADMIN yang bukan owner **tetap** kena force-logout. |
| RULE-OP-22 | Di `deactivateOrganizationMembers` (`member.service.ts:1373`): **kecualikan member `userId === company.owner.userId`** dari `bulkDeactivateByIds` **DAN** dari emit `SUBSCRIPTION_EXPIRED`. | WP#5094 §12.5; §12.6 | DECIDED-D-P5-1 | Assert owner tidak masuk bulk-deactivate dan tidak menerima event SUBSCRIPTION_EXPIRED. |
| RULE-OP-23 | **Owner saat expired:** `auth.isActive` tetap `true` + `member.isActive` tetap `true` → bisa login → force `/subscription` (P5-N1). | WP#5094 §12.5 | DECIDED-D-P5-1 | Assert kedua flag owner tetap true; owner masih muncul/valid secara operasional. |
| RULE-OP-24 | **Member non-owner saat expired:** tetap kena `deactivateAuthByUserId` (`auth.isActive=false`) + `deleteAllSessions` → **force-logout + tidak bisa login**. | WP#5094 §12.5; §2.2 P5-N5 | DECIDED-D-P5-1 | Assert member non-owner tidak bisa login (bukan hanya ter-gate). Logout paksa + sesi dibersihkan. |
| RULE-OP-25 | **`reactivateOrganizationMembers` (komponen BARU)** — reaktivasi `auth.isActive` + `member.isActive` member non-owner **saat subscription ACTIVE lagi**, **tanpa intervensi manual**. Tanpa ini member hilang permanen setelah bayar. | WP#5094 §12.5/§12.6; §2.2 P5-N5; §8 AC-3 | DECIDED-D-P5-1 | Assert setelah subscription pulih, member non-owner otomatis aktif kembali (login + muncul di list). |
| RULE-OP-26 | **Trigger reactivate:** saat `SUBSCRIPTION` kembali ACTIVE (webhook Paid → activate) → emit event reactivate ke people-service. | WP#5094 §12.6 | DECIDED-D-P5-1 | Skenario: bayar → webhook Paid → activate → reactivate member. Uji end-to-end, bukan manual. |
| RULE-OP-27 | Handler expired `app.controller.ts:704` **tidak dihapus total** — menjadi **gate per-userId** (skip owner, tetap proses member). | WP#5094 §12.5 | DECIDED-D-P5-1 | Assert handler tetap ada & membedakan owner vs member (bukan remove-bar). |
| RULE-OP-28 | **Owner tidak pernah di-deactivate saat expired** (login + force /subscription). | WP#5094 §12.6 | DECIDED-D-P5-1 | Assert owner tidak masuk jalur deactivate pada skenario expired. |

### 1.3 Requirement baru terdefinisi (P5-N1..N12, PRD PRE-BRIEF)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-40 | **P5-N1** `handleSubscriptionRedirect` di `proxy.ts` — subscription **tidak ACTIVE → force semua route** ke `/subscription` (kecuali `/subscription`, logout). **Nol route lolos.** | WP#5094 §2.2 P5-N1; §8 AC-1 | REQ-DEFINED-P5 (P1) | Assert semua route ter-gate; hanya `/subscription` + logout yang boleh diakses saat tidak ACTIVE. |
| RULE-OP-41 | **P5-N2** Subscription state ke **JWT claim** (`subscriptionStatus`, `subscriptionEndDate`, `plan`) — refresh **event-driven**, **bukan fetch per-request**. | WP#5094 §2.2 P5-N2; §4 | REQ-DEFINED-P5 (P1) | Assert FE tahu status tanpa round-trip tambahan. Catat risiko staleness claim (revalidate di `/subscription`). |
| RULE-OP-42 | **P5-N6** **Banner pre-expiry H-10** di FE (fitur tetap buka); muncul ≤10 hari sebelum endDate. | WP#5094 §2.2 P5-N6; §8 AC-3; flow §3.1 | REQ-DEFINED-P5 (P2) | Assert banner muncul saat `ACTIVE` dan `endDate - now ≤ 10d`; app tetap normal. |
| RULE-OP-43 | **P5-N7** Gate **"never-subscribed"** → force `/subscription` dengan **copy berbeda** dari expired. **Jalur utama SEMUA registrasi baru non-custom** (non-custom skip approval → `APPROVED` tanpa subscribe; gate ini satu-satunya penahan). | WP#5094 §2.2 P5-N7; §8 AC-4 | REQ-DEFINED-P5 (P1) | Assert user baru belum pernah bayar → `/subscription` + copy beda dari expired. Bukan edge case — jalur utama. |
| RULE-OP-44 | **P5-N8** Subscription check di **`ApiKeyGuard`** — tolak/degrade bila tenant tidak ACTIVE; berlaku **11 open-controller**. | WP#5094 §2.2 P5-N8; §8 AC-5 | REQ-DEFINED-P5 (HIGH) | Assert request via API-key tenant expired → ditolak. |
| RULE-OP-45 | **P5-N9** Subscription check di **`WsAuthGuard` API_KEY path** — WS connect via API-key tenant expired → ditolak. | WP#5094 §2.2 P5-N9; §8 AC-6 | REQ-DEFINED-P5 (HIGH) | Assert connect WS via API-key tenant expired ditolak. |
| RULE-OP-46 | **P5-N10** **Socket-disconnect-on-invalidation** — saat SUBSCRIPTION_EXPIRED/force-logout → tutup socket aktif user tsb (**= shared P1-N11, 1 implementasi 4 event**). | WP#5094 §2.2 P5-N10; §8 AC-7 | REQ-DEFINED-P5 (HIGH) | Assert user expired/force-logout → socket langsung putus (bukan sekadar tak bisa reconnect). |
| RULE-OP-47 | **P5-N11** Reminder/comeback copy align dengan semantik expired baru (user di-remind tapi masih bisa login). | WP#5094 §2.2 P5-N11 | REQ-DEFINED-P5 (MED) | Assert konsistensi copy; bukan blocker gating. |
| RULE-OP-48 | **P5-N12** Zero-perf: cek subscription di guard via **cache** (pola `SESSION:`/`USER:`), **bukan DB hit per request**; **tidak ada latency tambahan terukur**. | WP#5094 §2.2 P5-N12; §8 AC-10 | REQ-DEFINED-P5 (P1) | Assert tidak ada penambahan latency terukur (NDS/baseline). |
| RULE-OP-49 | **ACTIVE >10 hari → app normal**; **ACTIVE ≤10 hari → app normal + banner H-10**. | WP#5094 §8 AC-2/AC-3; flow §3.1 | REQ-DEFINED-P5 | Assert dua kondisi waktu endDate berbeda. |
| RULE-OP-50 | **Enforcement berlapis** (nol kebocoran): FE `proxy.ts` (P5-N1) + REST JWT (session+jwt.strategy) + REST API-key (`ApiKeyGuard`, P5-N8) + WebSocket (`WsAuthGuard`, P5-N9); invalidasi (expired/force-logout) → socket-disconnect (P5-N10). | WP#5094 §3.2 | REQ-DEFINED-P5 | Assert tiap lapisan independen menolak (tidak cukup hanya gating FE). |

### 1.4 WP #5118 — S3 Lifecycle (state machine & FR)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-60 | State machine subscription: `inactive → active → {past_due → suspended → terminated}` + `downgrade_scheduled`, `cancelled`, `expired`. | WP#5118 State machine | REQ-DEFINED-P5 (S3, PRE-BRIEF) | Referensi nama status; **catat** `suspended`/`past_due`/`terminated`/`downgrade_scheduled` belum ada di enum #5094 (lihat §3.1). |
| RULE-OP-61 | **FR-301** status enum eksplisit. | WP#5118 FR | REQ-DEFINED-P5 | Butuh enum final sebelum assert status baru. |
| RULE-OP-62 | **FR-302** invoice overdue → dunning (reminder H-N) → `past_due` → grace → `suspended` (+M) → `terminated`. **Angka ASSUMED (A-8: H-3/+7/+14/+30).** | WP#5118 FR; Blocker OQ A-8 | OPEN-OQ (angka ASSUMED) | **Jangan assert** angka dunning/grace/suspend sampai A-8 dikonfirmasi. |
| RULE-OP-63 | **FR-303** `suspended` blok fitur; **owner hanya akses halaman bayar + logout** (reuse P5 route-lock #5094). | WP#5118 FR | REQ-DEFINED-P5 | Selaras dengan #5094 owner force `/subscription`. Assert alignment, hindari duplikasi. |
| RULE-OP-64 | **FR-304** cancel berlaku **akhir periode**; sisa token sesuai kebijakan (**A-6: tetap pakai s/d habis**). | WP#5118 FR; Blocker OQ A-6 | OPEN-OQ (A-6) | Open — sisa token cancel belum final. |
| RULE-OP-65 | **FR-305** manual-expire (SuperAdmin) + actor/guard/audit. | WP#5118 FR | REQ-DEFINED-P5 | Assert jalur manual SuperAdmin + audit bila diuji. |
| RULE-OP-66 | **FR-306** auto-renewal: toggle VA auto-debit di atas invoice otomatis (**A-7**). | WP#5118 FR; Blocker OQ A-7 | OPEN-OQ (A-7) | Open — jangan assert auto-renewal. |
| RULE-OP-67 | **FR-307** grace period ter-definisi. | WP#5118 FR | REQ-DEFINED-P5 | Definisi grace S3 harus sinkron dengan RULE-OP-01 (10 hari = ACTIVE). |
| RULE-OP-68 | **Pembagian tanggung jawab:** S3 = **definisi state machine + dunning**; #5094 = **enforcement expired owner-only / API-key / WS**. **Selaraskan, jangan duplikasi.** | WP#5118 Impact Area | REQ-DEFINED-P5 | Saat menyusun suite: bedakan test definisi-status (S3) vs test enforcement-gating (#5094). |
| RULE-OP-69 | Current state S3: `cancelled`/`expired`/`auto-renewal`/`grace`/`suspend` disebut di feature list tapi **NOL spesifikasi** (F-03, F-07). | WP#5118 Current State | OPEN-OQ | Jangan assert perilaku status-status ini sebelum dispesifikasikan. |

### 1.5 WP #5086 — Test backlog (belum dites)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-80 | **T-5** Expired package (lewat grace period) — perilaku **akses & billing SETELAH** melewati grace period. | WP#5086 T-5 | BACKLOG-UNTESTED | Perlu diverifikasi; belum ada verdict → jangan jadikan assert pass/fail tetap. |
| RULE-OP-81 | **T-6** Package **dalam** grace period — perilaku akses, reminder, opsi pembayaran SELAMA grace. | WP#5086 T-6 | BACKLOG-UNTESTED | Perlu diverifikasi; belum ada verdict. Selaras RULE-OP-01 (grace = ACTIVE, app buka). |
| RULE-OP-82 | **T-4** Change package berkali-kali — rate limit? idempotency, double-charge, state konsisten. | WP#5086 T-4 | BACKLOG-UNTESTED | Belum dites. |
| RULE-OP-83 | **T-7** Change package remove add-ons — channel account harus di-adjust (provisioning turun). | WP#5086 T-7 | BACKLOG-UNTESTED | Belum dites. |
| RULE-OP-84 | **T-9** Limit add-on: saat ini **TIDAK ada limit** — perlu definisikan & uji batas qty add-on. | WP#5086 T-9 | BACKLOG-UNTESTED | Belum ada limit → tidak bisa assert batas. |
| RULE-OP-85 | Konteks #5086: parent bug **#4904** (referenceId APIBayar kepanjangan); relates **#5085**. | WP#5086 header | BACKLOG-UNTESTED | Konteks relasi, bukan aturan testable. |

### 1.6 WP #5632 — Bug grace period (expected vs actual)

| ID | Aturan (testable) | Sumber (WP# + section) | Status | Implikasi test |
|---|---|---|---|---|
| RULE-OP-90 | **Expected:** grace period expiry → status **OTOMATIS `suspended` tanpa intervensi manual**. **Actual:** status TIDAK berubah ke suspended otomatis — hanya berubah kalau di-set manual via DB/API. | WP#5632 Expected#1 / Actual#1 | BUG-REPORTED | Bug terkonfirmasi di prod-2.8.5. Assert auto-transition setelah grace; bila gagal → bug. |
| RULE-OP-91 | **Expected:** setelah suspended & login lagi → user **DIRUTEKAN ke plan selection page** (bukan dashboard). **Actual:** memang ke plan selection page (sesuai harapan). | WP#5632 Expected#2 / Actual#2 | BUG-REPORTED (bagian ini sudah sesuai) | Assert redirect plan-selection saat suspended. Perilaku ini **sudah OK** menurut actual. |
| RULE-OP-92 | **Expected:** setelah pilih Basic → **add-ons aktif mengikuti paket baru**. **Actual:** add-ons page masih menampilkan add-on paket lama (Pro) setelah user pilih Basic. | WP#5632 Expected#3 / Actual#3 | BUG-REPORTED | Assert reconcile add-ons setelah downgrade. |
| RULE-OP-93 | **Expected:** jumlah WA Web turun ke limit paket Basic (akun di atas limit **di-deactivate/flag**). **Actual:** WA Web tetap jumlah Pro. | WP#5632 Expected#4 / Actual#4 | BUG-REPORTED | Assert reconcile channel quota (WA Web) setelah downgrade. |
| RULE-OP-94 | **Expected:** penambahan Widget **DIBLOKIR** saat limit Basic tercapai, **dengan pesan limit yang jelas**. **Actual:** Widget masih bisa ditambah melebihi limit Basic. | WP#5632 Expected#5 / Actual#5 | BUG-REPORTED | Assert block + pesan limit jelas pada penambahan Widget melebihi limit. |
| RULE-OP-95 | **Needs BE confirmation:** apakah `suspended` status resmi yang diproduksi processor, atau hanya `EXPIRED` yang ada sehingga `suspended` **tak pernah dicapai otomatis** — jika yang terakhir, ini **requirement gap** (bukan pure FE bug). | WP#5632 Catatan ticket | OPEN-OQ (needs confirmation) | **Jangan assert** `suspended` sebagai transisi otomatis sampai BE mengkonfirmasi. |
| RULE-OP-96 | Product reference #5632: **10-day grace = still ACTIVE; EXPIRED only after grace + unpaid**; status enum `ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING` + `Add ons/PRD Add ons` (per-plan channel/add-on limits). | WP#5632 Catatan ticket | AS-BUILT | Konfirmasi silang RULE-OP-01 & RULE-OP-05. Root cause diduga: (a) expiry processor tidak memindahkan tenant ke suspended setelah grace habis; (b) plan change/add-on reconciliation tidak reset add-on aktif / channel quota. |

---

## 2. Keputusan yang SUDAH DIKUNCI

### 2.1 D-P5-1 — LOCKED PM 2026-10-29 (#5094 §12.5)

**Keputusan:** *Saat expired, HANYA OWNER yang bisa login (di-force ke `/subscription`). SEMUA MEMBER non-owner di-force-logout + tidak bisa login sampai tenant aktif lagi.*

**Rasional (dikutip):** hanya owner yang bisa membayar; member tak perlu akses sampai subscription pulih.

**Konsekuensi untuk test (jabaran dari §12.5/§12.6):**

1. **Owner tetap aktif, member tidak.** Saat tenant `EXPIRED`, hanya owner (via `company.owner.userId`) yang dapat login; seluruh member non-owner di-force-logout + login diblok. (RULE-OP-20, -23, -24)
2. **Identifikasi owner ≠ role code.** Owner HARUS dikenali lewat `company.owner.userId`; enum role hanya AGENT/ADMIN/SUPER_ADMIN (tak ada OWNER). Member ber-role ADMIN yang bukan owner tetap force-logout. (RULE-OP-21)
3. **Dua gate terpisah.** Gate login = `auth.isActive`; gate operasional = `member.isActive` (~10 filter). Saat expired: `auth.isActive` owner tetap true; `member.isActive` owner tetap true. Member non-owner: keduanya `false` → force-logout + hilang dari operasional. (RULE-OP-02, -03, -23, -24)
4. **Perubahan bukan "hapus baris".** Handler expired `app.controller.ts:704` tetap ada dan menjadi **gate per-userId** (skip owner, proses member); `deactivateOrganizationMembers` mengecualikan owner dari bulk-deactivate + dari emit `SUBSCRIPTION_EXPIRED`. (RULE-OP-22, -27)
5. **Reaktivasi wajib (komponen BARU).** Karena member di-set `auth.isActive=false` + `member.isActive=false`, saat subscription `ACTIVE` lagi **BUTUH `reactivateOrganizationMembers`** (reaktivasi auth+member non-owner). Tanpa ini member hilang permanen setelah bayar → regresi operasional serius. (RULE-OP-25)
6. **Trigger reaktivasi event-driven.** Saat `SUBSCRIPTION` kembali `ACTIVE` (webhook Paid → activate) → emit event reactivate ke people-service. Owner sudah aktif → bisa trigger. (RULE-OP-26, -28)
7. **Perilaku yang harus tetap (regresi).** 3 jalur lain `deactivateAuthByUserId` (MEMBER_DELETED/admin/self) **tetap blokir login**; `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` tidak boleh dihapus. (RULE-OP-07, -09, -10)
8. **OQ-P5-5 dinyatakan RESOLVED → D-P5-1** (#5094 §9 legenda) — semua OQ blocking P5 tertutup oleh keputusan ini.

### 2.2 Keputusan lain yang terkunci / protected

- **R5-1 s/d R5-5** (#5094 §2.1) — perilaku as-built yang **DIPERTAHANKAN**; termasuk grace 10 hari = `ACTIVE` dan 3 jalur lain tetap blokir login. (RULE-OP-01, -05, -06, -07, -08)
- **Semantik grace 10 hari** dikonfirmasi silang oleh #5632 (10-day grace = still ACTIVE; EXPIRED only after grace + unpaid). (RULE-OP-01, -96)
- **Pembagian scope** #5118 (state machine + dunning) vs #5094 (enforcement owner-only/API-key/WS) — jangan duplikasi. (RULE-OP-68)

---

## 3. Yang Masih OPEN / Belum Dites

> Semua item di bawah **belum layak dijadikan assert test** sampai statusnya jelas.

### 3.1 Open Questions (OQ)

| OQ | Isi | Default di ticket | Sumber |
|---|---|---|---|
| **OQ-P5-1 (G-3)** | Expired = route-locked — konfirmasi **copy & titik gate**. | Route-locked, login boleh (dikutip locked user 2026-10-29) | WP#5094 §9 |
| **OQ-P5-2 (G-4)** | Saat **grace**: banner beda? (akses sudah pasti buka). | Ya, copy "lewat jatuh tempo, bayar dalam N hari" | WP#5094 §9 |
| **OQ-P5-3 (G-6)** | Zero-perf: claim cache **TTL berapa**? | 60 detik + refresh event | WP#5094 §9 |
| **OQ-P5-4** | Apakah **widget/embed publik** juga perlu gating? | Ya — via license-key path (P5-N9) | WP#5094 §9 |
| ~~OQ-P5-5~~ | Saat expired, member non-owner diapakan? | **RESOLVED → D-P5-1** | WP#5094 §9/§12.5 |

**OQ #5118 (Blocker):**

| OQ | Isi | Sumber |
|---|---|---|
| **A-8** | Angka dunning/grace/suspend (ASSUMED: H-3/+7/+14/+30). | WP#5118 Blocker OQ / FR-302 |
| **A-6** | Sisa token saat cancel. | WP#5118 Blocker OQ / FR-304 |
| **A-7** | Auto-renewal (toggle VA auto-debit). | WP#5118 Blocker OQ / FR-306 |

**OQ #5632:** Needs BE confirmation — apakah `suspended` status resmi processor, atau hanya `EXPIRED` yang ada (→ requirement gap, bukan pure FE bug). (RULE-OP-95)

### 3.2 Belum dites (BACKLOG-UNTESTED)

- **T-5** (#5086) — Expired package (lewat grace period): perilaku akses & billing setelah grace. **Belum ada verdict.**
- **T-6** (#5086) — Package dalam grace period: akses, reminder, opsi pembayaran selama grace. **Belum ada verdict.**
- Terkait lain (belum dites): T-4 (change package berkali-kali), T-7 (remove add-on vs provisioning), T-9 (limit add-on belum ada). (RULE-OP-82..84)

### 3.3 Bug terbuka tapi butuh konfirmasi BE

- **#5632** — auto-transition ke `suspended` tidak terjadi (BUG-REPORTED), tetapi apakah `suspended` memang status resmi processor **belum dikonfirmasi BE**. Jangan assert sampai dikonfirmasi. (RULE-OP-90, -95)

---

## 4. Konflik / Overlap Antar Ticket

| # | Konflik / Overlap | Sumber | Dampak untuk test |
|---|---|---|---|
| C-1 | **`suspended` vs `EXPIRED`.** #5094 hanya memakai enum `ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING` (tak ada `suspended`); #5118 state machine menambah `past_due/suspended/terminated/downgrade_scheduled`; #5632 melaporkan bahwa setelah grace status seharusnya otomatis `suspended` tapi hanya `EXPIRED` yang ada (needs BE confirm). | WP#5094 §2.1 R5-3; WP#5118 State machine; WP#5632 Catatan + Expected#1 | **Istilah status terminal setelah grace belum seragam.** Jangan hardcode `suspended` sebagai expected sampai enum dikonfirmasi. |
| C-2 | **AC-8 vs D-P5-1.** #5094 §8 AC-8 menyatakan *"Member tenant expired → tetap bisa login, ter-gate"*, sedangkan D-P5-1 (§12.5) menyatakan **SEMUA MEMBER force-logout + tidak bisa login**. | WP#5094 §8 AC-8 vs §12.5 | **AC-8 tampak stale (pra-D-P5-1).** Untuk assert, **D-P5-1 menang** (LOCKED). Perlu penegasan ticket. |
| C-3 | **"login ulang TETAP BISA" untuk siapa?** §0/§8 AC-1 menyebut expired → login ulang berhasil; D-P5-1 membatasi hanya OWNER. | WP#5094 §0, §8 AC-1 vs §12.5 | Baca AC-1/§0 sebagai **owner-only**. Jangan assert member bisa login saat expired. |
| C-4 | **Status selama/sesudah grace.** #5094: grace = `ACTIVE` (buka) → setelah grace+unpaid = `EXPIRED`. #5632: setelah grace → `suspended`. #5086 T-6 (selama grace) & T-5 (setelah grace) belum dites. | WP#5094 R5-1; WP#5632; WP#5086 T-5/T-6 | Overlap defensible hanya untuk "grace = ACTIVE/buka"; status **setelah** grace masih konflik (`EXPIRED` vs `suspended`) + belum dites. |
| C-5 | **Owner route-lock reuse.** #5094 (owner expired → force `/subscription`) dan #5118 FR-303 (`suspended` → owner hanya akses bayar + logout, reuse P5 route-lock). | WP#5094 §2.2 P5-N1; WP#5118 FR-303 | Selaras secara arah; pastikan satu implementasi route-lock, bukan dua. |
| C-6 | **Scope ganda lifecycle.** #5118 = "definisi state machine + dunning"; #5094 = "enforcement expired owner-only/API-key/WS". Keduanya menyentuh lifecycle subscription. | WP#5118 Impact Area; #5094 judul/scope | Beda tanggung jawab; test harus dipisah (definisi status vs enforcement) dan diselaraskan — jangan duplikasi. |
| C-7 | **`member.isActive` sebagai cerminan status bayar.** D-P5-1 (Opsi B) menyetel `member.isActive=false` untuk member, padahal #5094 §12.1/12.4 mencatat bahwa `member.isActive` juga dipakai ~10 filter operasional & "tak lagi mencerminkan status bayar" adalah minus opsi A. | WP#5094 §12.2/§12.4/§12.5 | Test operasional (list/assign) harus memperhitungkan member non-owner hilang saat expired dan kembali setelah reactivate. |

---

## 5. Ringkasan Artefak

- **Total aturan:** 54 baris RULE-OP (RULE-OP-01..11, 20..28, 40..50, 60..69, 80..85, 90..96).
- **Sudah dikunci / protected:** RULE-OP-01..11 (as-built), RULE-OP-20..28 (D-P5-1).
- **Terdefinisi (net-new, PRE-BRIEF):** RULE-OP-40..50, 60..61, 63, 65, 67..68.
- **OPEN / ASSUMED:** RULE-OP-62, -64, -66, -69, -95 (+ OQ-P5-1..4).
- **BUG-REPORTED:** RULE-OP-90..94.
- **BACKLOG-UNTESTED:** RULE-OP-80..85.
