# Gap Matrix — Rekalibrasi Suite Playwright Subscription-Gate

> **Artifact:** change list konkret (KEEP/UPDATE/ADD/REMOVE) untuk coder — membandingkan **3 matrix aturan**
> (PRD `prd-rules.md`, OP `op-rules.md`, kode `code-truth.md` G1–G6) vs **suite test yang ada**.
> **Scope:** login-subscription-gate, feature-gate-active-tenant, subscription-lock-bypass + helper `subscription-gate.js` + test-plan 04.
> **Read-only:** tidak ada file test/dokumen yang diubah; artifact ini satu-satunya output.
> **Tanggal:** 2026-11-26.
> **Sumber aturan:**
> - `Assessments/reference/subscription-gate-recalibration/prd-rules.md` (RULE-PRD-01..69, GRACE-01..15, K1..K12)
> - `Assessments/reference/subscription-gate-recalibration/op-rules.md` (RULE-OP-xx, D-P5-1 LOCKED, C-1..C-7)
> - `Assessments/reference/subscription-gate-recalibration/code-truth.md` (perilaku kode `v2.8.4.0`, gap G1–G11, tabel "perilaku kode" #1..#35)
> **Sumber test:** 3 spec di `sixV2Automation/playwright/tests/e2e/auth-new/` + `support/helpers/subscription-gate.js` + `PRD/.../test-plan/04-...md`
> **Baseline:** `summary/2026-11-23-subscription-gate-run-report.md` → 18 PASS / 6 EXPECTED-FAIL / 1 FAIL / 6 SKIP.

---

## 0. Prinsip kalibrasi yang dipakai (dan konsekuensinya)

1. **Expected hanya dari status SUDAH DIPUTUSKAN**: `LOCKED` / `AS-BUILT-PROTECTED` / `DECIDED-D-P5-1` / `BUG-REPORTED`.
   Untuk `OPEN-OQ` / `AMBIGU` / `KONTRADIKSI` → **bukan assert**, tapi skip beralasan / annotasi / tunda ke PM (§3).
2. **KONTRADIKSI = bukan keputusan.** Di mana aturan **locked** bertabrakan dengan **kode ter-deploy** atau dokumen lain
   (mis. RULE-PRD-50/52 vs `subscriptionLockAllowedPaths`), yang menang = aturan **locked**; divergensi dicatat sebagai
   finding, bukan diselesaikan sendiri oleh test.
3. **Baseline aktual = run 2026-11-23.** `EXPECTED-FAIL` hanya sah bila expected berasal dari aturan locked dan actual dev
   menyimpang (bug). `FAIL` merah polos = test menuntut hal yang **bukan** aturan locked (harus di-UPDATE).
4. **Versi kode:** gating ada di `integration/full-test` & `v2.8.4.0` (bukan working tree `v2.8.4`).
   Test meng-assert **perilaku dev LIVE**; jika perilaku berubah antar deploy = **isu deploy**, jangan ubah expected agar cocok dengan satu build.
5. **Behavior-driven, fixture shared dev READ-ONLY.** Kasus yang butuh mutasi sub/DB → `test.skip(true, 'BLOCKED-*')` dengan alasan.

**Ringkasan disposisi:**

| Verdict | Jumlah ID | ID |
|---|---|---|
| **KEEP** (assertion tidak berubah) | 8 | LSG-A1, A2, B2, B3, C1, C2, E3, E6 |
| **KEEP** (BLOCKED, alasan skip masih valid) | 3 | LSG-E9, E10, E11 |
| **UPDATE** | 6 | LSG-A3, E1, E2, E4, E5, E8 |
| **REMOVE** | 0 | (kondisional: LSG-A3 → lihat catatan) |
| **ADD (test baru)** | 16 | lihat §2 |

> Catatan: `LSG-A1/A2/A3/B3` adalah ID loop di `login-subscription-gate.spec.js` (1 ID = N test, 1 per fixture). Disposisi berlaku untuk seluruh loop ID.

---

## 1. Disposition per test (per ID, urut prioritas P0 dulu)

### P0 — dampak langsung gating login / route-lock

| ID | Spec / baris | Fixture | Rule yang dicakup | Verdict | Perubahan expected | Alasan + aksi coder |
|---|---|---|---|---|---|---|
| **[LSG-A1]** | login-subscription-gate L28-108 | F2,F3,F4,F5,F15 (F1 skip creds) | RULE-PRD-13, -14, RULE-OP-02, RULE-OP-49 | **KEEP** | Tidak ada | Inti "ACTIVE → dashboard tanpa banner". Semua fixture endDate 2027+/2036 → memang `endDate−now > 10`. Assert sidebar terlihat + `subscription-lock-banner` count=0 + url ∉ `/subscription` = tepat. **Aksi kecil:** sempitkan precondition claim dari `['active','past_due','cancelled']` → `['active','past_due']` (fixture A1 = active murni; `cancelled` = ranah B3/dynamic). |
| **[LSG-A2]** | login-subscription-gate L28-108 | F6, F16 | RULE-PRD-23, -24 (non-ACTIVE → semua route force), RULE-OP-40, code-truth #9/#12 | **KEEP** | Tidak ada | F6/F16 claim `inactive` → deny → force `/subscription` + lock banner + sidebar hidden + bounce conversation. Persis RULE-PRD-23/24. **Aksi kecil:** pastikan bisa dua variasi copy: F6/F16 = `neverSubscribed` ("Belum ada paket"), bukan `expired` (G6). Cukup annotasi. |
| **[LSG-A3]** | login-subscription-gate L41-46 | F7–F12 (6) | GRACE-05, RULE-PRD-04/-07, RULE-OP-90 (BUG-REPORTED #5632) | **UPDATE** | Landing tetap `subscription` (tidak berubah) | **Expected benar, dasar rule salah-tulis.** Komentar menyebut "gate tidak cek endDate" — itu **bukan** pemicu lock (G1/R2: `endDate` lewat saja tidak mengunci; `ACTIVE` di-allow tanpa cek endDate). Pemicu lock yang benar = **status non-ACTIVE pasca-grace** (GRACE-05). Fixture F7–F12 endDate **bulan lalu** → jauh lewat grace 10/14 hari → **seharusnya** non-ACTIVE & forced. Jadi `test.fail(true)` **sah** tapi harus di-reframe: (a) ubah alasan → "status masih ACTIVE/pasca-grace tidak ditransisikan → BUG #5632 (RULE-OP-90)"; (b) tambah precondition claim = `active` dengan endDate lewat (agar expected-fail bermakna); (c) tambah ref `RULE-OP-90`, `GRACE-05`. Jangan ubah expected. |
| **[LSG-C1]** | feature-gate-active-tenant L38-78 | F2,F3,F4,F5 (4 halaman) | RULE-PRD-66, RULE-PRD-28, RULE-OP-49 | **KEEP** | Tidak ada | "Tenant aktif tidak boleh kena 403 subscription-class / false lock" — sesuai RULE-PRD-66 + RULE-PRD-14. Cover legacy plan=null juga. Pertahankan. |
| **[LSG-C2]** | feature-gate-active-tenant L80-128 | F3 (aktif) + F6 (locked) | RULE-PRD-66 (403 FEATURE_NOT_ENABLED/SUBSCRIPTION_REQUIRED server-side), RULE-PRD-23 | **KEEP** | Tidak ada | Klasifikasi BE otoritatif: aktif = 0×403; locked = 403 `SUBSCRIPTION_REQUIRED`. Bagus. **Aksi kecil:** tambah kode `FEATURE_NOT_ENABLED` di jalur negatif bila target memicu fitur di luar tier. |
| **[LSG-E3]** | subscription-lock-bypass L83-103 | F6 | RULE-PRD-23, -24, RULE-OP-40, code-truth #16/#18 | **KEEP** (+extend) | Tidak ada | Direct-URL bypass 7 route → semua bounce `/subscription`. Solid. **Extend:** tambah `'/id/settings/subscriptions/manage-package'` ke daftar (code-truth #18: TIDAK di allow-list → harus bounce), sebagai negatif-allow-list eksplisit. |
| **[LSG-E2]** | subscription-lock-bypass L66-81 | itapusspitasari @ Satuinbox Lincah (member) | RULE-PRD-19/44 vs AC-8 (K1); RULE-OP-20/24 (D-P5-1) | **UPDATE** | Jangan assert "member → forced `/subscription`" sebagai nilai lock | **Menyentuh kontradiksi K1/C-2 (AC-8 vs D-P5-1) + fixture salah sasaran.** F6 = tenant `PENDING`/`inactive` (belum pernah active), **bukan** `EXPIRED`; deaktivasi member hanya pada `SUSPENDED`/`EXPIRED` → jadi test ini **tidak** menguji D-P5-1. Assertion "member login → ter-gate" mewakili sisi **AC-8** yang **belum dikoreksi** (stale). **Aksi:** (a) ubah jadi assert **observasional** (annotasi `K1/C-2-UNRESOLVED`) atau ganti fixture ke member tenant yang benar-benar expired (→ BLOCKED, §2 `[LSG-E20]`); (b) pertegas di judul = "member tenant inactive", bukan klaim D-P5-1. |
| **[LSG-E4]** | subscription-lock-bypass L105-117 | F6 | RULE-PRD-50, RULE-PRD-52 (LOCKED) vs code-truth §6 (`subscriptionLockAllowedPaths`) | **UPDATE** | Dari "billing reachable" → **"dibounce ke `/subscription`"** | **FAIL aktual = expected test yang keliru terhadap aturan locked.** RULE-PRD-50 + RULE-PRD-52 (keduanya **LOCKED**) kata: saat locked **hanya `/subscription` + logout** yang boleh; surface billing **= `/subscription`**. Dev (bounce billing) **sesuai aturan locked**. Expected test (billing reachable) berasal dari checkout FE lokal (`proxy.ts` allow-list) — itu **divergensi kode↔aturan**, bukan aturan. **Aksi:** ubah expected → bounce ke `/subscription` (test jadi PASS), lalu catat konflik ini (`K13` di §3) untuk PM/Eng: allow-list FE yang mengizinkan `/settings/subscriptions/billing` bertentangan dengan RULE-PRD-50/52. **Catat:** ini mengubah 1 FAIL baseline → PASS (bukan regresi produk). |

### P1 — cakupan penting, bukan inti login

| ID | Spec / baris | Fixture | Rule yang dicakup | Verdict | Perubahan expected | Alasan + aksi coder |
|---|---|---|---|---|---|---|
| **[LSG-B2]** | subscription-lock-bypass L26-51 | F15 | RULE-PRD-13, code-truth `pickGatingSubscription` (ACTIVE > PAST_DUE > CANCELLED) | **KEEP** | Tidak ada | Multi-row: upgrade PENDING tidak mengunci sub lama. Sesuai prioritas snapshot. Pertahankan. |
| **[LSG-B3]** | login-subscription-gate L65-78 | F17 (dynamic) | RULE-PRD-06, -07, GRACE-08, code-truth G5 | **KEEP** (+note) | Tidak ada (dinamis) | Logika "stillValid" tahan terhadap drift fixture (sudah terbukti run 2→3). **Note risiko:** cabang `active/past_due` **dengan endDate lewat → `subscription`** meng-encode asumsi "endDate lewat = lock" (sama seperti A3). Bila F17 suatu saat kembali ke `active`+endDate lewat, test akan **FAIL merah polos** (bukan expected-fail) padahal itu bug #5632. **Aksi:** tambah `test.info().annotation` saat cabang ini aktif, atau arahkan ke expected-fail kondisional. |
| **[LSG-E1]** | subscription-lock-bypass L53-64 | disposable (F18) | RULE-PRD-17 (LOCKED perilaku), RULE-PRD-34 (copy OPEN-OQ/K8), RULE-PRD-22/K10, code-truth G2 (flag OFF) | **UPDATE** | Landing `subscription` OK; **copy jangan hard-assert**; expected jadi **flag-aware** | (a) **`p5NeverSubscribedGate` default OFF** (G2) → never-subscribed **ALLOWED** kecuali flag ON. Assertion "harus forced" hanya sah bila flag ON → tambah pengecekan/annotasi flag. (b) Copy "Belum ada paket" = **OPEN-OQ** (RULE-PRD-34/K8) → ganti hard-string dengan **"copy never-subscribed ≠ copy expired"** (validasi beda). (c) Tetap **SKIP** sampai registrasi non-custom ter-deploy (K10/P2) — saat ini memang `BLOCKED-DEPLOY`. |
| **[LSG-E5]** | subscription-lock-bypass L119-127 | F6 | RULE-PRD-39 (D7 copy), RULE-PRD-42 (lock banner ≠ D6/D6b), code-truth §7 | **UPDATE** | Assert **per-varian** sesuai lock reason, bukan regex gabungan | Regex `KNOWN_BANNER_COPY` mencakup `"Masa langganan Anda telah berakhir"` — **tidak cocok** i18n asli `"Langganan Anda telah berakhir"` (code-truth §7; test-plan E5 salah) + `"Akses dikunci"` yang tak ada di i18n gate. Longgarnya menutupi bug copy. **Aksi:** assert eksak per reason dari `subscription-gate/{en,id}.json`: `expired`="Langganan Anda telah berakhir", `neverSubscribed`="Belum ada paket", `suspended`="Akun ditangguhkan: tagihan belum dibayar". Untuk neverSubscribed → bandingkan saja ≠ expired (OPEN-OQ). |
| **[LSG-E6]** | subscription-lock-bypass L129-138 | F6 | RULE-PRD-50 (logout allowed), RULE-OP-10/11 | **KEEP** | Tidak ada | Logout dari halaman forced → `/login`. Pertahankan. |
| **[LSG-E8]** | subscription-lock-bypass L142-144 | (butuh fixture grace) | GRACE-03, GRACE-04, RULE-PRD-16, RULE-OP-01/-96 | **UPDATE (UNBLOCK)** | Dari `skip(BLOCKED-PM)` → test nyata: **grace = akses AKTIF** | **Alasan skip sudah STALE** — grace kini **LOCKED** (PM 2026-11-19/25; GRACE-01 = 14 hari; GRACE-03 = fitur tetap AKTIF). Ubah jadi test: tenant dalam window grace → login sukses → dashboard + banner D6b + claim lolos. **Jangan assert angka hari** (10 vs 14 = AMBIGU K5/GRACE-02). Fixture: F17 (dalam window endDate+grace) — READ-ONLY feasible. |

### P2 — sekarang BLOCKED (kecuali E8 di atas)

| ID | Spec / baris | Rule | Verdict | Aksi |
|---|---|---|---|---|
| **[LSG-E9]** | subscription-lock-bypass L146-148 | RULE-OP-01/-49/-50, code-truth #3/G3 (past_due = allow) | **KEEP (BLOCKED-FIXTURE)** | Tidak ada tenant `past_due` read-only. Pertahankan skip. **Jangan** assert copy/timing dunning (RULE-OP-62 A-8 = OPEN-OQ). |
| **[LSG-E10]** | subscription-lock-bypass L150-152 | RULE-PRD-48/51, RULE-OP-25/26, GRACE-12 (reaktivasi) | **KEEP (BLOCKED-VENDOR)** | Butuh transaksi APIBayar / `isPaid` (mutasi). Pertahankan. |
| **[LSG-E11]** | subscription-lock-bypass L154-156 | RULE-PRD-19/44/47, RULE-OP-20/24 (D-P5-1 force-logout) | **KEEP (BLOCKED-SUPER_ADMIN)** | Butuh `manual-expire` (mutasi). Pertahankan. |

**REMOVE:** tidak ada yang dihapus. **Kondisional:** bila PM memutuskan "endDate-lewat bukan pemicu lock" (menutup K5/K6 + bug #5632 dengan tidak menuntut transisi), maka `[LSG-A3]` → **REMOVE**, digantikan `[LSG-E15]` (§2) yang meng-assert transisi status, bukan tanggal.

---

## 2. Coverage gap — aturan terputuskan yang BELUM dicakup test (usulan test baru)

| Usulan ID | Rule ref | Langkah inti | Fixture | Feasibility (shared dev READ-ONLY) | Prioritas |
|---|---|---|---|---|---|
| **[LSG-A5] Claim kontrak** | RULE-PRD-58, RULE-OP-41 | Decode access token saat login → assert `subscriptionStatus`, `subscriptionEndDate`, `plan` ada & tipenya benar (plan ∈ basic/pro/business/custom) | semua fixture | **OK** (lipat ke `apiClaim`, assert field) | P1 |
| **[LSG-D1] Banner H-10 (D6)** | RULE-PRD-15/-29/-30/-31, RULE-OP-42/-49 | Login tenant `endDate−now ≤ 10 hari` → assert `subscription-expiry-banner-preExpiry` visible; fitur normal; cek **global** (incl `/subscription` & billing) + **tidak ada tombol close** | F14 (window 2026-12-08..12-18), F13 (mulai 12-10) | **OK** — hanya jalan di window tanggal | P1 |
| **[LSG-D2] Banner Grace (D6b)** | RULE-PRD-16/-32/-33/-36, GRACE-04 | Login tenant dalam window `endDate < now ≤ endDate+14` → app normal + banner `...-grace`; claim lolos; global + non-dismissible | F17 (window) | **OK** — jalan di window tanggal | P1 |
| **[LSG-D3] Boundary D6→D6b** | RULE-PRD-35 | Pada `endDate` masih D6; pada `endDate+1` jadi D6b | butuh fixture endDate = hari test | **HARD** → butuh kontrol tanggal; annotate/skip | P3 |
| **[LSG-D4] Banner global incl Langganan/Billing** | RULE-PRD-30/-33/-52 | Di state H-10/grace, buka `/subscription` + `/settings/subscriptions/billing` → banner tetap tampil | F14/F17 | **OK** (window) | P2 |
| **[LSG-E15] Bug #5632 — auto-transisi pasca-grace** | RULE-OP-90, GRACE-05, RULE-PRD-04 | Login tenant endDate **jauh** lewat grace (F7–F12) → claim **harus** non-ACTIVE + forced `/subscription`. Actual (masih `active`) = **EXPECTED-FAIL** = bukti bug | F7–F12 | **OK** (read-only, observasional) | P0 |
| **[LSG-E16] Feature-gate server-side (positif negatif)** | RULE-PRD-66/-68/-69 | Token tenant **non-Business/Basic** → panggil endpoint Business-only (Open API/webhook) → assert **403 `FEATURE_NOT_ENABLED`** (server-side, bukan UI hide) | Basic ACTIVE owner token (mis. F17 selama aktif) | **OK** (API probe) | P1 |
| **[LSG-E17] API-key gating** | RULE-PRD-54, RULE-OP-44 | Request via API-key tenant non-ACTIVE → ditolak (`ApiKeyGuard`) | butuh API-key tenant locked | **CONDITIONAL/BLOCKED** (butuh API-key) | P1 |
| **[LSG-E18] WS gating + socket-disconnect** | RULE-PRD-55/-56, RULE-OP-45/-46 | WS connect API-key tenant locked → ditolak; saat invalidasi → socket putus | infra WS + tenant locked | **BLOCKED** (infra + mutasi) | P2 |
| **[LSG-E19] Owner expired login OK + forced** | RULE-PRD-18/-44/-45, RULE-OP-20/-23/-28 (D-P5-1) | Tenant EXPIRED → owner login **sukses** → forced `/subscription`; owner tidak masuk bulk-deactivate; `auth.isActive`+`member.isActive` owner tetap true | butuh tenant expired | **BLOCKED-SUPER_ADMIN** (mutasi) | P0 (saat fixture tersedia) |
| **[LSG-E20] Member expired → login ditolak** | RULE-PRD-19/-47, RULE-OP-20/-24 (D-P5-1) | Tenant EXPIRED → member non-owner login **DITOLAK** / force-logout; `auth.isActive=false` | member tenant expired | **BLOCKED-SUPER_ADMIN** | P0 (saat fixture tersedia) |
| **[LSG-E21] Owner identifikasi via `company.owner.userId`** | RULE-PRD-43/-45, RULE-OP-21/-22 | Member ber-role ADMIN **yang bukan owner** → tetap kena (force-logout); owner di-resolve dari `company.owner.userId` | tenant expired + member ADMIN | **BLOCKED-SUPER_ADMIN** | P2 |
| **[LSG-E22] Toast alasan `SUBSCRIPTION_EXPIRED`** | RULE-PRD-62/-63, RULE-OP-06/-10 | Saat force-logout → assert toast alasan `SUBSCRIPTION_EXPIRED` (bukan logout tanpa sebab) | sesi member tenant expired | **BLOCKED** (butuh force-logout) | P2 |
| **[LSG-E23] Regresi 3 jalur lain tetap blokir login** | RULE-PRD-64, RULE-OP-07/-09 | MEMBER_DELETED/admin-deactivate/self-deactivate → login **tetap** diblok (tidak ikut dilepas patch) | akun ter-deactivate jalur non-subscription | **BLOCKED** | P2 |
| **[LSG-E24] Suspended → plan-selection page** | RULE-OP-91 (bagian actual sudah OK) | Tenant `suspended` login → dirutekan ke plan-selection (bukan dashboard) | tenant suspended | **BLOCKED** (butuh state suspended; RULE-OP-95 belum konfirmasi BE) | P3 |
| **[LSG-E25] Bayar dari `/subscription` saat locked** | RULE-PRD-51, code-truth #20 | Locked owner dengan invoice PENDING → `/subscription` menampilkan `subscription-pending-payment` (jalur bayar) | tenant locked + invoice pending | **CONDITIONAL** (tampilan read-only bila invoice ada; bayar = mutasi/BLOCKED) | P2 |

> **Aturan yang tercakup tapi tidak butuh test baru** (sudah cukup via existing): RULE-PRD-14/-15/-23/-24 (A1/A2/E3), RULE-PRD-66 klasifikasi (C1/C2), RULE-PRD-13 multi-row (B2).

---

## 3. Aturan yang TIDAK boleh di-assert + penanganan yang direkomendasikan

> Semua baris = `OPEN-OQ` / `AMBIGU` / `KONTRADIKSI` / `HOLD`. Jangan jadikan pass/fail final.

| ID konflik / rule | Kenapa tidak boleh di-assert | Penanganan yang direkomendasikan |
|---|---|---|
| **K1 / C-2** (member expired login) | P5 AC-8 ("member tetap bisa login, ter-gate") bertentangan D-P5-1 ("member force-logout + tidak bisa login"). AC-8 **stale** | Jangan assert login member saat expired. `D-P5-1` menang, tapi **tunggu koreksi AC-8**. `[LSG-E2]` → observasional/annotasi. Test D-P5-1 (`[LSG-E20]`) = BLOCKED-SUPER_ADMIN. |
| **K2 / C-3** ("semua user expired bisa login") | §0/AC-1 menyebut "login ulang tetap bisa" — dibatasi D-P5-1 ke owner saja | Baca sebagai **owner-only**; jangan assert member bisa login saat expired. |
| **K5 / GRACE-02** (grace 10 vs 14 hari) | As-built BE = 10, target PRD = 14; test di env as-built gagal bila assert 14 | Assert **konsep** (grace = akses AKTIF, GRACE-03) — **jangan** angka hari. Annotasi nilai teramati. Verifikasi env `payment.dunning.gracePeriodDays`. |
| **K6 / GRACE-15** (boundary hari +14) | "≤ endDate+14" (banner-doc) vs "endDate+14 berakhir → non-ACTIVE" (S3 AC-7) | Jangan kunci expected pada jam/hari ke-14. Skip boundary atau annotasi sampai klarifikasi. |
| **K4 / OQ-18** (`suspended` ≙ `expired`) | Kesetaraan status↔gate baru ASSUMED | Assert **observable** (locked/banner/copy), bukan nama status internal. |
| **C-1 / RULE-OP-95** (`suspended` sebagai status resmi processor) | Belum dikonfirmasi BE; #5632 needs BE confirm | Jangan assert `suspended` sebagai transisi otomatis. `[LSG-E24]` = BLOCKED sampai konfirmasi. |
| **K7** (path `/subscription` vs `/id/subscription`) | Bentuk final belum dikonfirmasi | **Sudah benar di suite**: gunakan regex `/\/(id\/)?subscription/` (helper pakai `/\/subscription/`). Pertahankan; jangan hardcode `/id/subscription` saja. |
| **K8 / RULE-PRD-34** (copy never-subscribed) | Copy & titik gate belum dikunci | Jangan hard-assert string. Assert **copy never-subscribed ≠ copy expired** (dua varian beda). |
| **K9 / RULE-PRD-57 / OQ-P5-4** (widget/embed license-key gating) | Default "Ya" belum dikunci | Jangan assert. Tunda. |
| **K10 / RULE-PRD-22** (gate never-subscribed bergantung P2) | P2 (X1 self-serve non-custom) status "Belum" | Jangan verifikasi end-to-end before P2 terpasang; tetap skip. |
| **K11** (CTA D7 versi mana) | design-spec lama vs revisi 2026-11-19 | Bila di-assert, pakai **versi revisi** (dua CTA: Perpanjang + Pilih paket) **setelah PM konfirmasi**; default annotasi. |
| **K12** ("halaman bayar" ≡ `/subscription`?) | Pemetaan belum pasti | Jangan assert route spesifik; note. |
| **K13 (BARU — dari §1 [LSG-E4])** (`subscriptionLockAllowedPaths` vs RULE-PRD-50/52) | Kode mengizinkan `/settings/subscriptions/billing` saat locked; aturan LOCKED bilang hanya `/subscription` | **Eskalasi ke PM/Eng.** Test pakai aturan locked (bounce). Bila kode yang benar → ubah RULE-PRD-50/52, bukan test. |
| **RULE-OP-62 / A-8** (angka dunning H-3/+7/+14/+30) | ASSUMED, belum dikonfirmasi | Jangan assert timing/copy dunning. |
| **RULE-OP-64 / A-6, RULE-OP-66 / A-7** (sisa token cancel, auto-renewal) | Blocker OQ | Jangan assert. |
| **RULE-OP-69 / F-03/F-07** (cancelled/expired/grace/suspend nol spesifikasi di S3) | Belum dispesifikasikan | Jangan assert perilaku status-status ini. |
| **RULE-OP-80..85** (T-4/T-5/T-6/T-7/T-9 backlog) | BELUM DITES / belum ada verdict | Jangan jadikan pass/fail tetap. |
| **RULE-PRD-61 / OQ-P5-3** (TTL cache 60s) | OPEN-OQ default | Jangan assert angka; verifikasi refresh event saja. |
| **RULE-PRD-09 / `terminated`** | HOLD | Jangan assert `terminated`. |
| **G2 flag `p5NeverSubscribedGate`** | Default OFF di kode; nilai env tak terverifikasi read-only | Assert never-subscribed lock **hanya bila flag ON** (cek/annotasi); kalau OFF → allow. Lihat `[LSG-E1]`. |
| **G7 fail-closed infra** | Redis/payment error → deny | Perlakuan infra error = `BLOCKED-INFRA` (helper sudah retry+skip), bukan FAIL produk. |

---

## 4. Perubahan test-plan `04-subscription-gate-login-and-feature-validation.md` yang diperlukan

1. **§1 & §2 — terminologi status.** Ganti label "expired" untuk F7–F12/F6 → **`inactive`/`ACTIVE`+endDate lewat** (`PENDING` untuk F6/F16). Tegaskan **lock final otomatis = `SUSPENDED`**; `EXPIRED` hanya via manual/QA (code-truth G4). Pisahkan gate login (`auth.isActive`) vs gate operasional (`member.isActive`).
2. **§1 gap note & §3 A3.** Reframe expected A3 dari "gate harus cek endDate" → **"pasca-grace → status non-ACTIVE → forced"** (GRACE-05), tandai sebagai **BUG #5632 (RULE-OP-90)**, bukan sekadar "Eng fix endDate".
3. **§3 B3/E8/E14 — grace.** Sinkronkan: **grace = 14 hari LOCKED (GRACE-01)** + catat **as-built 10 hari (GRACE-02) belum ter-deploy**; ubah E8 dari "TERJAWAB/BLOCKED-PM" → **LULUS/aktif** (grace = akses aktif); jangan hardcode tanggal batas (pakai `endDate + graceDays` yang dibaca runtime).
4. **§3 E4.** Ubah expected → **billing TIDAK reachable saat locked** (bounce ke `/subscription`) sesuai RULE-PRD-50/52; catat konflik allow-list FE (K13).
5. **§3 E2.** Anotasikan K1/C-2; pertegas fixture = member tenant **inactive**, bukan expired; pindahkan klaim D-P5-1 ke case BLOCKED.
6. **§3 E1.** Jadikan **flag-aware**; ganti assert copy eksak → "copy ≠ expired"; tandai dependency P2 (K10).
7. **§3 E5.** Perbaiki copy expired: **"Langganan Anda telah berakhir"** (bukan "Masa langganan…"); assert per-varian dari i18n.
8. **§3 E13/E14 (banner H-10/grace).** Naikkan dari "baru (blocked)" → **ADD `[LSG-D1]/[LSG-D2]`** (read-only, window tanggal); tambah assert **global incl Billing** + **non-dismissible** + CTA revisi (K11).
9. **§3 (baru) E15/E16.** Tambah baris bug #5632 auto-transisi + feature-gate 403 positif-negatif.
10. **§5 Mapping automation.** Perbarui daftar ID aktual (`[LSG-A1..E6]`) + tambahkan kolom **Rule ref (RULE-PRD/OP/GRACE)** untuk traceability; ganti rujukan `subscription-gate.util.ts` → tree `v2.8.4.0` + `subscription-gate.service.ts`/`subscription-gate.util.ts` (refactor processor→service; code-truth §1).
11. **§4 Prioritas.** Masukkan A3 = **BUG-expected-fail (P0)**, E4 = **UPDATE→PASS**, dan cantumkan `[LSG-E15]`/`[LSG-E16]` di P1.

---

## 5. Catatan versi & risiko (untuk coder)

- **Branch:** assert perilaku **dev LIVE**; kode rujukan `v2.8.4.0` (BE `4ac64e0f` / FE `4559a064`). Working tree lokal masih `v2.8.4` (tanpa kode gating) — **jangan** jadikan acuan.
- **Jangan ubah expected hanya agar cocok dengan satu build.** Bila dev berubah antar deploy → catat sebagai isu deploy.
- **Lag:** snapshot Redis TTL **60s**, claim access token **15m** (G9). Setelah mengubah state (bila memakai endpoint QA), **refresh token** sebelum assert UI; hindari flake (G10: tanpa endpoint QA, tunggu 60s).
- **Fail-closed (G7):** infra error → deny; helper sudah retry + `BLOCKED-INFRA` (bukan FAIL produk). Pertahankan.
- **README/T-9 dsb.** tetap di luar scope gating.

---

## 6. Peta cepat: aturan terkunci → status cakupan

| Rule (contoh kunci) | Status | Dicakup? |
|---|---|---|
| RULE-PRD-14/15 (ACTIVE normal / H-10) | LOCKED | Sebagian (A1 = normal); **H-10 belum** → `[LSG-D1]` |
| RULE-PRD-16 (grace = app normal + banner) | LOCKED | **Belum** → `[LSG-D2]` / `[LSG-E8]` |
| RULE-PRD-04/07, GRACE-05 (pasca-grace → lock) | LOCKED | `[LSG-A3]` (expected-fail) + `[LSG-E15]` |
| RULE-PRD-17 (never-subscribed) | LOCKED (copy OPEN) | `[LSG-E1]` (UPDATE; flag-aware) |
| RULE-PRD-18/19, D-P5-1 (owner vs member expired) | LOCKED/DECIDED | **Belum** → `[LSG-E19]/[LSG-E20]/[LSG-E21]` (BLOCKED) |
| RULE-PRD-23/24 (route-lock nol lolos) | LOCKED | `[LSG-A2]/[LSG-E3]` ✓ |
| RULE-PRD-48 (reactivate) | LOCKED | **Belum** → `[LSG-E10]` BLOCKED |
| RULE-PRD-50/52 (billing saat locked) | LOCKED | `[LSG-E4]` (UPDATE) |
| RULE-PRD-54/55/56 (API-key/WS/socket) | LOCKED net-new | **Belum** → `[LSG-E17]/[LSG-E18]` |
| RULE-PRD-62/63/64 (toast, 3 jalur regresi) | AS-BUILT | **Belum** → `[LSG-E22]/[LSG-E23]` |
| RULE-PRD-66/68 (feature-gate 403) | LOCKED | `[LSG-C1]/[LSG-C2]` sebagian + `[LSG-E16]` |
| RULE-OP-90..94 (#5632 bug) | BUG-REPORTED | `[LSG-A3]`/`[LSG-E15]` (90); sisanya `[LSG-E24]` BLOCKED |
