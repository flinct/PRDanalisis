# Plan Test — Subscription Gate Login & Feature Validation (B2C/B2B)

> **Scope:** validasi flow baru force-to-subs untuk akun owner berpaket legacy B2C/B2B + anomaly checks.
> **Referensi:** `subscribtion-new/list-owner-subs-b2b-b2c-v2.xlsx` (fixture data), `PRD-subscription-redesign.md` (P5/S3),
> BE `libs/cache/subscription-gate.util.ts` + `apps/payment-service/.../subscription-snapshot.util.ts` (gate as-built),
> FE `proxy.ts handleSubscriptionRedirect` + `helpers/subscription-claim.ts` (gate FE).
> **Automation existing:** `sixV2Automation/playwright/tests/e2e/auth-new/login-subscription-gate.spec.js` ([LSG-]).
> **Target:** FE `https://dev-app.satuinbox.com` (UI) + `https://dev-v2-api.satuinbox.com` (API claim/403 probe).
> **Kredensial:** password QA bersama `E2E_DEV_ADMIN_PASSWORD` di `sixV2Automation/.env` (lincah = `E2E_lincah_AGENT1_PASSWORD`) — baca in-code, jangan hardcode/print. Semua fixture = akun shared dev, **read-only** (tanpa mutasi sub/DB; case yang butuh mutasi = BLOCKED-SUPER_ADMIN).

> **Terminologi status (rekalibrasi 2026-11-26):** lock final otomatis = **`SUSPENDED`** (dunning/over-quota), **`EXPIRED` hanya via manual-expire SUPER_ADMIN / QA endpoint** (bukan hasil job otomatis). F7–F12 = row `ACTIVE` dengan **endDate lewat** (pasca-grace, belum ditransisikan non-ACTIVE = bug #5632); F6/F16 = `PENDING` tanpa row aktif → claim `inactive` → copy **neverSubscribed** ("Belum ada paket", bukan expired). **Dua gate terpisah:** gate login = `auth.isActive`; gate operasional = `member.isActive` (~10 filter list/assign).

---

## 1. Ringkasan validasi (4 poin user + tambahan)

| Grup | Validasi | Ekspektasi |
|---|---|---|
| A | Company B2C/B2B yang bisa login → dashboard | hanya yang subs-nya benar-benar aktif |
| B | Company B2C/B2B yang bisa login → forced ke /subscription | yang tidak aktif (pending tanpa sub aktif / pasca-grace non-ACTIVE) |
| C | Paket aktif tapi kena forced to subs | **tidak boleh terjadi** (false lock) |
| D | Paket aktif, bisa masuk conversation/page lain, tapi kena error subscription (account channel, channel, member) | **tidak boleh terjadi**; error harus 0 atau terklasifikasi benar |
| E | [TAMBAHAN] kasus yang terlewat (§4) | lihat per case |

**Gap yang SUDAH DIKETAHUI (bug #5632, RULE-OP-90):** tenant dengan endDate lewat tapi row status masih `ACTIVE`
masih dapat claim `active` → TIDAK di-force (6 company, §2 grup FIX-GAP). Pemicu lock yang benar = **status non-ACTIVE
pasca-grace** (GRACE-05), bukan sekadar "endDate lewat". Case Grup A3 untuk fixture ini = **EXPECTED-FAIL sampai Eng fix
(transisi status otomatis pasca-grace)**.

---

## 2. Fixture — 12 company B2C/B2B (row gating, non-QA)

### Grup FIX-AKTIF — expected: login sukses → `/id/conversation/your-inbox` (dashboard)
| # | Company | Owner (login) | Paket gating | Berlaku s/d | Catatan |
|---|---|---|---|---|---|
| F1 | salfokdev | salfokdev | B2C Suite ACTIVE | 2027-09-29 | |
| F2 | Satuinbox CS Admin | satuinboxcsadmin01 | B2C Suite ACTIVE | 2027-06-05 | |
| F3 | Testerdummy01 | testerdummy01 | B2C Suite ACTIVE | 2027-08-04 | |
| F4 | Oasis | noelgallagher | B2C Suite ACTIVE | 2027-06-25 | punya row PENDING (B2B Basic upgrade) — multi-row |
| F5 | Chicken KFC | chickentester01 | B2C Suite ACTIVE | 2037-05-12 | punya row PENDING (Basic Plan, mulai 2027) — multi-row |

### Grup FIX-LOCK — expected: login sukses → forced `/id/subscription` + banner lock
| # | Company | Owner (login) | Paket gating | Alasan lock | Catatan |
|---|---|---|---|---|---|
| F6 | Satuinbox Lincah | satuinboxlincah | B2C Basic PENDING | claim `inactive` (tidak ada row aktif) → copy neverSubscribed | terverifikasi [LSG-A2] |
| F16 | seperti2 / PT Jayasentosa / PT Agritech | seperti2 / aksaradinata / ozama90 | Basic PENDING tanpa row aktif | claim `inactive` → copy neverSubscribed | forced |

### Grup FIX-GAP — row ACTIVE endDate lewat (bug #5632: pasca-grace belum ditransisikan non-ACTIVE)
| # | Company | Owner (login) | Paket gating | End lewat | Row pending ikut? |
|---|---|---|---|---|---|
| F7 | Bandung Football | rmrproject | B2C Basic ACTIVE | 2026-06-03 | tidak |
| F8 | genz | ***REDACTED*** | B2C Basic ACTIVE | 2026-06-12 | tidak (99 row) |
| F9 | subscriptiontestdua | subscriptiontest2 | B2C Basic ACTIVE | 2026-07-31 | tidak |
| F10 | STechx | haltev12 | B2C Basic ACTIVE | 2026-07-28 | ya (B2C Suite) |
| F11 | dummy number | dummynumber01 | B2C Suite ACTIVE | 2026-09-05 | ya (B2C Basic) |
| F12 | asdaasdadadada | automation01 | B2C Basic ACTIVE | 2026-05-26 | ya (B2B Suite) |

### Fixture pendukung (di luar B2C/B2B, untuk case Grup D/E)
| # | Company | Owner | Kondisi | Pakai untuk |
|---|---|---|---|---|
| F13 | halodotcom | halosatu1 | Business ACTIVE s/d 2026-12-20 | tenant aktif paket baru (banner H-10 window mulai 12-10) |
| F14 | maman | mamanasd | Basic Plan ACTIVE s/d 2026-12-18 | tenant aktif paket transisi (banner H-10 window 12-08..12-18) |
| F15 | maman2 | tesregis | Pro ACTIVE + row PENDING Business | multi-row upgrade pending |
| F17 | PT13 Testaka | testakajr13 | Basic CANCELLED, masa sisa s/d 2026-11-23 | cancelled masa sisa + grace (D6b) |
| F18 | akun baru hasil register (disposable) | dibuat saat run | never-subscribed | P5 never-subscribed gate |

---

## 3. Test case inti

### Grup A — Login & landing company B2C/B2B

| ID | Judul | Fixture | Steps | Expected | Automasi |
|---|---|---|---|---|---|
| TSG-A1 | Subs aktif B2C/B2B → login sukses ke dashboard | F1–F5 (loop) | login UI `/id/login` → amati landing | mendarat `/id/conversation/your-inbox`, sidebar terlihat, TANPA banner lock, tidak ada redirect `/subscription` | [LSG-A1] loop F1–F5 |
| TSG-A2 | Subs non-aktif B2C/B2B → forced ke subscription | F6 (+F16) | login UI → amati landing | mendarat `/id/subscription`, banner `subscription-lock-banner` terlihat, sidebar tidak terlihat | [LSG-A2] utk F6 → extend F16 |
| TSG-A3 | Subs pasca-grace (endDate lewat) → forced (bug #5632) | F7–F12 (loop) | login UI → amati landing | **flow baru (GRACE-05):** pasca-grace → status non-ACTIVE → forced `/id/subscription`. **As-built saat ini:** claim masih `active` = mendarat inbox = **EXPECTED-FAIL (BUG #5632, RULE-OP-90)** — test tetap ditulis sesuai ekspektasi flow baru | [LSG-A3] loop F7–F12 |
| TSG-A4 | Login sukses untuk SEMUA fixture (tanpa error banner) | F1–F12 | login UI, abaikan landing | tidak ada `Auth-Error`; sesi terbentuk (URL meninggalkan `/login`) | extend [LSG-A1] |

### Grup B — Anomali: paket aktif kena forced to subs (false lock)

| ID | Judul | Fixture | Steps | Expected | Automasi |
|---|---|---|---|---|---|
| TSG-B1 | Tenant aktif tidak boleh terkunci | F1–F5, F13, F14 | login → cek landing + banner | tidak pernah muncul `/subscription` + `subscription-lock-banner`; navigasi ke conversation/settings normal | [LSG-A1] + extend loop |
| TSG-B2 | Multi-row: upgrade PENDING di atas sub aktif tidak mengunci | F4, F5, F15 | login → landing + buka Settings | tetap dashboard; fitur & quota = paket lama (bukan paket pending) | [LSG-B2] |
| TSG-B3 | CANCELLED masa sisa + grace tetap dapat akses | F17 (endDate 2026-11-23) | login di masa sisa / grace | **revisi PM 2026-11-25:** cancelled dapat grace 14 hari — akses s/d `endDate+14` + banner D6b (global, non-dismissible) saat grace; lewat itu → forced. As-built grace 10 hari (GRACE-02, belum ter-deploy). **K5:** jangan hardcode angka hari — baca `endDate + graceDays` runtime | [LSG-B3] dynamic |
| TSG-B4 | Banner lock TIDAK muncul di sesi tenant aktif | F1–F5 | buka conversation, ticketing, settings | `subscription-lock-banner` count=0 di semua halaman | [LSG-A1] |

### Grup C — Paket aktif tapi kena error subscription di account channel / channel / member

> Konteks: claim tenant legacy B2C/B2B = `plan=null` (paket legacy tidak dipetakan ke basic/pro/business/custom di `derivePlan`) → feature flags bisa kosong → halaman yang mengecek fitur/quota berpotensi salah menolak (`FEATURE_NOT_ENABLED` EH-003) atau `SUBSCRIPTION_REQUIRED` (X-D9). Cek terutama 3 area ini.

| ID | Judul | Fixture | Steps | Expected | Automasi |
|---|---|---|---|---|---|
| TSG-C1 | Account channel (Settings → Account Channel / Saluran): tenant aktif tanpa error subscription | F1–F5 | buka halaman account channel; list/add/monitor account channel; pantau response API `/api/account-channel*` + toast | 0× 403 `SUBSCRIPTION_REQUIRED` / `FEATURE_NOT_ENABLED`; toast error subscription tidak muncul | [LSG-C1] (UI + API probe) |
| TSG-C2 | Channel (Settings → Channels: Widget, WA Web, add-on): tenant aktif tanpa error subscription | F1–F5 | buka setiap halaman channel; toggle/aktivasi channel (aksi aman/readonly dulu); pantau response `/api/channel*` + widget settings | sama: 0× 403 subscription-class; jika ada fitur di luar paket → `FEATURE_NOT_ENABLED` dengan copy benar dan TANPA redirect ke /subscription | [LSG-C1] |
| TSG-C3 | Member (Settings → Member): tenant aktif tanpa error subscription | F1–F5 | buka list member; buka form tambah member (tanpa submit); pantau `/api/member*` | 0× 403 subscription-class; quota member (jika penuh) = pesan quota, bukan error subscription | [LSG-C1] |
| TSG-C4 | Klasifikasi error API: `SUBSCRIPTION_REQUIRED` vs `FEATURE_NOT_ENABLED` | F1–F5 + F6 | probe API terotentikasi ke route account-channel/channel/member pada tenant aktif vs tenant locked | tenant aktif: 2xx/4xx normal (bukan 403 subscription); tenant locked: 403 `SUBSCRIPTION_REQUIRED` (atau `FEATURE_NOT_ENABLED` bila fitur di luar tier) | [LSG-C2] (API mode) |
| TSG-C5 | Error handler FE: `SUBSCRIPTION_REQUIRED` → toast + redirect hanya utk user dengan `manage_subscription` | F6 (owner) + member tenant locked | picu 403 `SUBSCRIPTION_REQUIRED` | owner: toast + redirect `/id/subscription`; member tanpa permission: toast saja (tidak di-bounce antar halaman) | baru (UI) |

### Grup E — [TAMBAHAN] case yang terlewat

| ID | Judul | Fixture | Steps | Expected | Automasi |
|---|---|---|---|---|---|
| TSG-E1 | Never-subscribed (register baru) → forced, **flag-aware** + copy berbeda | F18 | registrasi disposable via API → login UI | **flag `p5NeverSubscribedGate` ON** → forced `/id/subscription` + copy neverSubscribed ≠ expired; **flag OFF (default, G2)** → TIDAK ter-gate (allow), annotasi. **K10/RULE-PRD-22:** skip sampai P2 ter-deploy | [LSG-E1] (API create + UI) |
| TSG-E2 | Member (non-owner) tenant **INACTIVE** — observasional | akun member tenant F6 (mis. `itapusspitasari`) | login UI | **K1/C-2-UNRESOLVED:** AC-8 (member login ter-gate) vs D-P5-1 (member force-logout). Observasional + annotasi; klaim D-P5-1 pindah ke [LSG-E20] (BLOCKED) | [LSG-E2] |
| TSG-E3 | Direct-URL bypass diblokir untuk semua route protected | F6 | setelah forced, `goto` manual ke route app | setiap URL dibounce kembali ke `/id/subscription` (incl `/id/settings/subscriptions/manage-package`) | [LSG-E3] |
| TSG-E4 | Billing saat locked | F6 | `goto` `/id/settings/subscriptions/billing` | **RULE-PRD-50/52:** billing **TIDAK reachable** — dibounce ke `/subscription` (surface billing = `/subscription`). K13: divergensi allow-list FE diekskalasi | [LSG-E4] (UPDATE → bounce) |
| TSG-E5 | Banner copy per lock reason (expired / neverSubscribed / suspended) | F6 (reason dari claim) | amati banner di /subscription | per-varian dari `subscription-gate` i18n: expired = "**Langganan Anda telah berakhir**"; suspended = "Akun ditangguhkan…"; neverSubscribed = "Belum ada paket" (OPEN-OQ → bandingkan ≠ expired) | [LSG-E5] (per-variant) |
| TSG-E6 | Logout dari halaman /subscription berhasil | F6 | klik tombol Logout di halaman forced | kembali ke `/login`, sesi habis | [LSG-E6] |
| TSG-E7 | Stale claim saat sub berubah mid-session | F6→aktif / F1→berakhir | (a) tenant diaktifkan saat user masih terkunci → akses baru setelah re-login / refresh claim (cache snapshot TTL 60s); (b) sub berakhir saat sesi berjalan → user TIDAK langsung terkunci (claim di-embed saat token diterbitkan) | perilaku terdokumentasi & deterministik; jangan assert auto-kick | baru (API claim probe, dokumentasikan) |
| TSG-E8 | Grace period = akses AKTIF | F17 (window grace) | login + claim probe + amati banner | **grace = AKSES AKTIF (GRACE-03):** login sukses → dashboard, claim lolos, banner D6b tampil. **Jangan assert angka hari (K5)** — pakai `endDate + graceDays` runtime | [LSG-E8] (UNBLOCK) |
| TSG-E9 | Past_due (tagihan belum dibayar) masih dapat akses + copy dunning | butuh fixture past_due | login + amati | policy D1: `past_due` lolos; **RULE-OP-62/A-8:** jangan assert angka/timing dunning (OPEN-OQ) | BLOCKED-fixture |
| TSG-E10 | Reaktivasi setelah bayar → akses kembali | F6 + pembayaran | bayar → poll re-login sampai claim `active` (snapshot 60s) → masuk dashboard | akses kembali tanpa deploy | BLOCKED-VENDOR (butuh transaksi APIBayar / `isPaid`) |
| TSG-E11 | Invalidasi sesi member saat tenant jadi locked (force-logout D-P5-1) | member tenant aktif → expire | jalankan sesi lalu expire sub (SUPER_ADMIN `manual-expire`) | member kena force-logout / ditolak login sesuai D-P5-1 | BLOCKED-SUPER_ADMIN |
| TSG-E12 | Workspace-setup (`/id/sync`) vs force subs: urutan untuk owner never-subscribed | F18 | login pertama kali owner baru | tidak deadlock antara layar "Menyiapkan workspace" dan halaman /subscription; urutan sesuai flow baru (P5-N7) | baru (UI) |
| TSG-E13 | Banner H-10 (D6): global + non-dismissible | F14 (endDate 2026-12-18) — run window **2026-12-08..12-18**; alternatif F13 (12-20) mulai 2026-12-10 | login → keliling conversation, ticketing, broadcast, statistic, settings, `/id/subscription`, billing | banner "Paket [X] berakhir N hari lagi" tampil di SEMUA halaman (termasuk Langganan/Billing); TIDAK ada tombol close; CTA revisi (K11) | [LSG-D1] — window tanggal |
| TSG-E14 | Banner masa tenggang (D6b): global + non-dismissible | F17 (grace) | sama: keliling semua halaman + cek tombol close | banner varian keras "masa tenggang tersisa N hari" tampil di SEMUA halaman (termasuk Langganan/Billing); non-dismissible | [LSG-D2]/[LSG-D4] |
| TSG-E15 | Bug #5632 — auto-transisi pasca-grace (claim-level) | F7–F12 | decode claim | claim **harus non-ACTIVE** pasca-grace; actual `active` = **EXPECTED-FAIL** (bukti bug) | [LSG-E15] |
| TSG-E16 | Feature-gate server-side 403 (positif-negatif) | F17 (Basic) | token non-Business panggil endpoint Business-only (Open API/webhook) | 403 `FEATURE_NOT_ENABLED` (server-side, bukan UI hide) | [LSG-E16] |

---

## 4. Prioritas & run scheme

- **P0 (wajib lulus sebelum rilis flow baru):** TSG-A1, A2, B1, C1–C4, E3.
- **P0 (bug, EXPECTED-FAIL):** A3 + E15 (bug #5632, RULE-OP-90).
- **P1:** A4, B2, C5, E1, E2 (observasional), E5, E6, E16.
- **P2:** B3, E4 (UPDATE → bounce/PASS), E7, E12, E8 (grace aktif), E13/[LSG-D1] (jadwal run window pakai F14), E14/[LSG-D2]+[LSG-D4] (F17 — segera, sebelum grace habis).
- **Blocked:** E9 (fixture past_due), E10 (vendor), E11 (SuperAdmin), E17–E25 (API-key/WS/owner-member expired/toast/regresi/suspended/pending-payment).
- **Run:** serial (`--workers=1 --retries=0`), project `chromium-auth`; UI login 1× per akun per test (fresh context). Claim precondition via API login → decode JWT (lihat `login-subscription-gate.spec.js`). Jangan mutasi shared dev accounts.
- **Klasifikasi hasil (jujur):** PASS / FAIL(bug) / EXPECTED FAIL (gap terdokumentasi, mis. TSG-A3/E15 sebelum fix) / BLOCKED-* / SKIP. Jangan vacuous pass — assert precondition (claim harus sesuai state fixture, login harus sukses sebelum assert landing).

## 5. Mapping ke automation

| Spec | Status | Cakup |
|---|---|---|
| `auth-new/login-subscription-gate.spec.js` ([LSG-A1..A3, B3]) | UPDATE | A1 (F1–F5 loop), A2 (F6/F16), A3 (F7–F12 bug #5632), B3 (F17 dynamic) |
| `auth-new/feature-gate-active-tenant.spec.js` ([LSG-C1, C2]) | KEEP | C1–C4 (UI + API response capture; C2 negatif path terima `SUBSCRIPTION_REQUIRED`/`FEATURE_NOT_ENABLED`) |
| `auth-new/subscription-lock-bypass.spec.js` ([LSG-B2, E1..E6, E8]) | UPDATE | B2, E1 (flag-aware), E2 (observasional), E3 (+manage-package), E4 (bounce), E5 (per-variant), E6, E8 (grace unblock) |
| `auth-new/subscription-claim-contract.spec.js` ([LSG-A5]) | BARU | A5 claim kontrak JWT (RULE-PRD-58/OP-41) |
| `auth-new/subscription-expiry-banner.spec.js` ([LSG-D1..D4]) | BARU | D1 H-10, D2/D4 grace global+non-dismissible, D3 boundary (skip) |
| `auth-new/subscription-bug-5632-auto-transition.spec.js` ([LSG-E15]) | BARU | E15 claim-level bug #5632 |
| `auth-new/feature-gate-server-side.spec.js` ([LSG-E16]) | BARU | E16 403 FEATURE_NOT_ENABLED server-side |
| `auth-new/subscription-owner-member-expired.spec.js` ([LSG-E19..E21]) | BARU | D-P5-1 owner/member expired (BLOCKED-SUPER_ADMIN) |
| `auth-new/subscription-api-key-ws-gating.spec.js` ([LSG-E17, E18]) | BARU | API-key/WS gating (BLOCKED) |
| `auth-new/subscription-force-logout-and-regression.spec.js` ([LSG-E22..E25]) | BARU | toast/regresi/suspended/pending-payment (BLOCKED) |
| API claim probe util (shared) | ada | precondition semua test |

> **Traceability rule ref:** `login-subscription-gate.spec.js` = RULE-PRD-13/14/23/24, RULE-OP-90, GRACE-05;
> `subscription-lock-bypass.spec.js` = RULE-PRD-17/50/52, RULE-OP-20/24/40/49, GRACE-03;
> `feature-gate-*.spec.js` = RULE-PRD-66/68/69; `subscription-expiry-banner.spec.js` = RULE-PRD-15/16/29–33/35/36, GRACE-04.
> Rujukan kode gate: tree **`v2.8.4.0`** (BE `4ac64e0f` / FE `4559a064`) — `subscription-gate.util.ts` +
> `apps/api-gateway/src/guards/subscription-gate.service.ts` (refactor processor→service) + `subscription-claim.service.ts`.
> **Bukan** working tree lokal `v2.8.4` (tanpa kode gating).
