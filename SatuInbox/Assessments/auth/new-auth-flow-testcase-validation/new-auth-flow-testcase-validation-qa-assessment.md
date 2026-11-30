# Assessment Report: Validasi Test Case Auth New-Flow (SatuInbox Test Case Scenario V2)

> **Assessment Type:** QA Test-Case Validation (review PRD ↔ test case ↔ as-built)
> **Owner:** Analyst | **PM/QA:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Source PRD / Source Input:** `PRD/Auth/new-auth-flow/` (P1–P9) + `subscribtion-new/` (S1–S6) · Google Sheet "SatuInbox Test Case Scenario V2" tab Redesign-Auth Register / Login / Invitation / Subscriptions / Custom / KYB (gid 2133821290 / 106739323 / 396789173 / 442108838 / 1757941258 / 353539947)
> **Source Change Intake Brief:** `Assessments/audit/detail-auth/auth-flow-redesign-change-intake.md` (existing — item perubahan rule-value di §3 laporan ini wajib masuk brief ini sebelum PRD/FE di-patch)
> **Assessment Artifact Path:** `Assessments/auth/new-auth-flow-testcase-validation/new-auth-flow-testcase-validation-qa-assessment.md`
> **Version:** `v1.0` | **Previous Version:** `none`
> **Rules Applied:** `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md`, `Rules/profiles/satuinbox.yml`
> **Reference Context:** `Memory/global-memory.md`, `PRD/Auth/new-auth-flow/test-plan/00-test-scenario-plan.md` (v0.4), `PRD/Auth/new-auth-flow/test-plan/02-traceability-matrix.md` (v0.2), FE checkout `omnichannel-satuinbox-fe` v2.8.4 (`c1d0dcc1`), `Test/auth/AUTH.tsv`
> **Tanggal Analisa:** 2026-11-20 | **Status:** Reviewed (keputusan PM tercatat 2026-11-20)
> **Dokumen pendamping (human-readable, untuk tim QA menjalankan penyusunan):** `Assessments/auth/new-auth-flow-testcase-validation/assessment-testcase-manual-ringkas.md`

---

## 0. Ringkasan Perubahan Analisa

- Initial version. Validasi 270 case (230 terisi, 40 placeholder kosong) di 6 tab sheet terhadap PRD new-auth-flow + artefak test-plan lokal + aturan field as-built (FE v2.8.4).
- Keputusan rule-value PM (2026-11-20) mengubah verdict 12 temuan "aturan berbeda": username/nama/phone memakai **rule baru** (sheet benar, PRD/FE stale), organization name KYB memakai **rule lama** (sheet salah), entry Custom = **dual path** (sheet benar untuk jalur register; jalur upgrade belum teruji).
- Tidak ada perubahan pada sheet, PRD, FE/BE, atau test-case lokal oleh assessment ini — sesuai instruksi user "jangan buat perubahan apapun". Semua koreksi tercatat sebagai action item.

---

## 1. Overview

**Feature / Issue:** Suite test case manual "Redesign-Auth Register/Login/Invitation/Redesign-Subscriptions/Redesign-Custom/Redesign-KYB" untuk Auth & Subscription New Flow.

**Objective:** Memvalidasi apakah 270 test case di sheet sesuai PRD `new-auth-flow`, konsisten dengan keputusan rule-value PM, dan cukup coverage-nya untuk menjadi basis eksekusi QA/UAT.

**Business Context:** Suite ini adalah greenfield untuk flow baru (register email-first, gating subscription, Custom KYB, katalog Basic/Pro/Business). PRD masih **PRE-BRIEF (Draft, pre-freeze)** — requirement bisa bergerak; seluruh validasi wajib di-reconcile ulang setelah Requirement Package Freeze.

**Change Class / Routing Decision:** Test design review + pencatatan keputusan rule-value (Phase 0 change items CI-VAL-1..5, §3). Patch PRD/FE = change request terpisah yang wajib lewat Change Intake Brief → Gate A.

**Protected Existing Behavior:** As-built session (R1-1..R1-6), money path (R4-1..R4-8), approval gate custom (R2-5), reset-password (R7-1..R7-4) — test case tidak boleh "meluluskan" penyimpangan dari protected behavior ini.

**Scope In:**
- 6 tab sheet (Register 79, Login 47, Invitation 35, Subscriptions 57, Custom 14, KYB 38) — validasi isi, kontradiksi, kualitas data.
- Pembanding: PRD P1–P9 + S1–S6 + design-spec + FE as-built v2.8.4 + `Test/auth/AUTH.tsv` + `test-plan/` lokal.

**Scope Out:**
- Eksekusi test di dev (tidak ada Pass/Fail yang dikarang — `no_invented_test_results`).
- Edit sheet / patch PRD / patch FE-BE (menunggu approval user).
- Regenerasi `02-traceability-matrix.md` (rekomendasi terpisah, §13).

---

## 2. Decision Summary

### 2.1 Final Decision

**Decision Enum:** `PROCEED_WITH_CAUTION`
**Decision Class:** `CONDITIONAL_GO`

**Decision Statement:**
> Suite sheet valid dijadikan basis eksekusi **setelah** 15 defect case diperbaiki (§5.1) dan keputusan rule-value PM disinkronkan ke PRD + FE (§3). Coverage gap besar di P7 (ganti email), S1 (MUV/kuota channel gratis), P6-N9 (layar REJECTED/APPROVED) dan perpanjangan paket (P4-N15) wajib ditambah sebelum sign-off UAT.

### 2.2 Required Actions Before Execution / Sign-off

- [ ] Perbaiki 15 defect case di sheet (§5.1) — daftar eksplisit, menunggu approval user.
- [ ] Sinkronkan rule-value baru ke PRD (P2 §4.2, OQ-P2-2, P3 §4, P6-N1) via Change Intake Brief → Gate A (item CI-VAL-1..5, §3).
- [ ] Sinkronkan FE `VALIDATION_LIMITS` + mobile (§4).
- [ ] Tambah case gap prioritas: P6-N9 (P0), P7-N1..N4, S1 MUV/free-channel/FR-119, P4-N13..N15, P5-N13, S3 grace 14 hari, jalur upgrade Custom.
- [ ] Regenerasi `test-plan/02-traceability-matrix.md` (angka Rp300→Rp200, req v0.3/v0.4) + kolom mapping `SIX-<Area***REDACTED***NNN` ↔ `Pn-Nk`.
- [ ] Rapikan sheet: 40 baris kosong, counter header, typo (§7).

### 2.3 Key Blocking Reasons / Conditions

- PRD pre-freeze → angka/requirement bisa bergerak; hasil validasi = baseline pra-freeze.
- Endpoint `complete-registration` belum ada (B1) dan kontrak OAuth Lincah belum ada (OQ-P8-1) → sebagian case tetap `blocked-on-impl` saat eksekusi nanti (bukan alasan untuk tidak menulis case).

### 2.4 Complexity and Risk Snapshot

- **Complexity Level:** Medium (katalog luas tapi mekanis; asumsi nilai rule)
- **Risk Level:** **High** pada 2 kasus money/safety: span-time salah (SUBS-002) dan sesi 1 hari (LOGIN-026) bisa meluluskan bug di produksi.
- **Primary Impact Areas:** UI, API, Security/RBAC, Financial (money path), Automation mapping.

---

## 3. Keputusan Rule-Value PM (2026-11-20) — Phase 0 Change Items

| ID | Keputusan (verbatim user) | Nilai terikat | Change item (sebelum PRD/FE di-patch) |
|---|---|---|---|
| **D-VAL-1** | "batas username … ikuti rule baru" | Username **5–50 karakter, huruf kecil + angka** (spasi/huruf besar/karakter khusus tidak tersimpan — dibuang). Berlaku: D3 lengkapi profil (REG-025..030), form gabung member (INV-016), field login (LOGIN-002..006) | **CI-VAL-1:** patch `P2-new-register-email-first.md` §4.2 (regex `^[a-zA-Z0-9_.]+$` → `^[a-z0-9]+$`, bounds 5–50), `P3` RegisterMemberDto, FE `VALIDATION_LIMITS.USERNAME` (6–30 → 5–50), mobile |
| **D-VAL-2** | "batas … nama … rule baru" | Nama lengkap: **huruf + spasi, maks 200 karakter** (angka/simbol dibuang), **wajib** di D3 owner (REG-051..054) dan tetap wajib untuk member (INV-013..015, 021). Konsekuensi: OQ-P2-2 (fullName owner) terjawab = **diminta di D3**, bukan dibuang | **CI-VAL-2:** tutup OQ-P2-2 ke "nama di D3, wajib, maks 200"; patch P2 §4 + `RegisterMemberDto` bounds; FE `VALIDATION_LIMITS.NAME` (3–35 → min 3, maks 200) |
| **D-VAL-3** | "batas … phone … rule baru" | Phone: **maks 16 digit, digit-only**, dengan pemilih kode negara (+62/+60) (REG-055..058) | **CI-VAL-3:** patch P2 OQ-P2-2/A-1 (phone di D3, opsional — konfirmasi §12 OQ-VAL-2); FE `VALIDATION_LIMITS.PHONE` (9–12 → maks 16) |
| **D-VAL-4** | "organization ikuti rule lama" | Organization name (KYB): **min 3 / max 50** (rule lama = as-built `VALIDATION_LIMITS.ORGANIZATION` 3–50 + `AUTH.tsv` SIX-Test-043). **Bukan min 8** | **CI-VAL-4:** koreksi test case KYB-001 & KYB-003 (§5.1) — PRD tidak menyebut angka 8; tidak ada patch PRD, cukup perbaiki ekspektasi test |
| **D-VAL-5** | "entry custom bisa d pilih lewat flow register atau lewat halaman subscription" | **Dual entry**: (a) kartu Custom di D4 saat register (belum bayar → state "Hubungi CS" mengunci app); (b) halaman Subscription saat paket tier ACTIVE (upgrade; OQ-P6-1: paket tetap aktif selama proses) | **CI-VAL-5:** patch `P6-custom-mode-kyb.md` P6-N1 (entry "hanya saat ACTIVE" → dual) + design-spec §8; tambah case jalur upgrade (gap §6) |

**Status change-intake:** kelima item di atas = perubahan rule-value/behavior yang **belum** masuk Change Intake Brief. Sebelum siapapun patch PRD/FE, brief `auth-flow-redesign-change-intake.md` wajib di-update dan lewat Gate A (`profiles/satuinbox.yml` — non-bypassable). Assessment ini hanya mencatat, bukan mengeksekusi patch.

---

## 4. Tabel Drift Rule (diputuskan vs sheet vs PRD vs as-built)

| Parameter | Keputusan 2026-11-20 | Sheet | PRD saat ini | As-built FE v2.8.4 | Aksi |
|---|---|---|---|---|---|
| Username bounds | 5–50 | ✅ 5–50 | tidak eksplisit | 6–30 | CI-VAL-1 |
| Username charset | huruf kecil+angka (buang lain) | ✅ REG-026/029 | `^[a-zA-Z0-9_.]+$` (P2 §4.2) | `^[a-z0-9]+$` | CI-VAL-1 |
| Nama lengkap | wajib, huruf+spasi, maks 200 | ✅ REG-051..054 | OQ-P2-2 "dibuang"; A-1 "ASSUMED ada" | 3–35 | CI-VAL-2 |
| Phone | kode negara + maks 16 digit | ✅ REG-055..058 | A-1 opsional | 9–12 digit | CI-VAL-3 |
| Organization name (KYB) | **min 3 / max 50 (rule lama)** | ❌ KYB-001 "minimal 8" | tidak menyebut | 3–50 ✅ | Koreksi test case (§5.1) |
| Nama usaha (register) | (tidak berubah) 3–100 | ✅ REG-039..041 (maks 100, trim) | tidak eksplisit | COMPANY 3–100 ✅ | — |
| Password | (tidak berubah) 8–16 | ✅ 8–16 | R2-2: 8–128 (BE validator) | 8–16 | OQ-VAL-3 (drift minor PRD) |
| TTL link verifikasi | 48 jam (kanonik A-6) | ❌ REG-019 "24 jam" | 48 jam | `EMAIL_TOKEN_EXPIRY_MINUTES` | Koreksi copy test case |
| Masa sesi | 7 hari (P1-N3 fix `ONE_DAY`→`ONE_WEEK`) | ❌ LOGIN-026 "1 hari" | 7 hari | bug as-built 1 hari | Koreksi test case (bukan ikut bug) |
| Span-time 12 bln | bayar 10 bulan | ❌ SUBS-002 "11 bulan" | FR-115/AC-12: 10 | — | Koreksi test case |
| Entry Custom | dual (register + subscription) | ✅ jalur register; ❌ jalur upgrade tak ada | P6-N1 "hanya ACTIVE" | — | CI-VAL-5 + tambah case |

---

## 5. Hasil Validasi Temuan

### 5.1 Defect test case (perlu diperbaiki — 15 item)

| # | Case | Severity | Masalah | Dasar |
|---|---|---|---|---|
| 1 | **SUBS-002** | **HIGH (money)** | 12 bulan = "harga 11 bulan" | S1 FR-115/AC-12: 12 bln = bayar **10** (revisi PM 2026-11-18). Angka 11 = sisa versi lama |
| 2 | **LOGIN-026** | **HIGH** | Expected: "Sesi berakhir setelah 1 hari" | P1-N3: sesi tetap **7 hari**; angka 1 hari = bug as-built yang harus diperbaiki. Case ini meluluskan bug |
| 3 | **REG-012** | **HIGH (security)** | Expected: warning "email sudah terdaftar" | P2-N3 anti-enumeration: respons identik terdaftar vs belum. Design note D1 juga melarang teks ini |
| 4 | **REG-015** | MED | Email valid `budi@gmail.com` via API diharapkan 400 "email tidak valid" | Data uji salah — seharusnya email invalid |
| 5 | **INV-019** | MED | Password `Budianto@2026` ≠ konfirmasi `Budi@2026`, expected: "kedua field diterima" | Step bertentangan dengan expected |
| 6 | **KYB-023 vs KYB-030** | MED | Precondition sama (legal approve saat owner di halaman tunggu), expected berlawanan: otomatis pindah vs harus refresh | Salah satu salah, atau bedakan kondisi (real-time push vs polling) |
| 7 | **KYB-027 / KYB-028** | LOW | Referensi silang self: KYB-027 merujuk "TC-KYB-27", KYB-028 merujuk "TC-KYB-28" | Harusnya TC-KYB-26 dan TC-KYB-27 |
| 8 | **SUBS-005 / SUBS-008** | MED | Memakai layar "Aktifkan Channel" (`I7PVC`) yang **SUPERSEDED** (P4-N10/S1 §11.2 → halaman "Benefit & add-on"); WA Business API di Pro dianggap channel awal/add-on | Pro dapat WA API sebagai benefit paket (FR-104/FR-116); pemilihan channel gratis = opsional 2 untuk Pro (AC-24) |
| 9 | **SUBS-031** | MED | Route webhook `/api/v1/payments/apibayar/callback` | Tidak ada di BE checkout lokal (`payment-webhook/webhook-bills` + `WebhookPaymentGuard`). Dev bisa beda → **probe read-only dulu** |
| 10 | **LOGIN-024 / LOGIN-035** | LOW | Catatan "belum ada di dokumen" | Salah: lockout 5×/15 mnt ada (R1-3), TTL reset 30 mnt ada (R7-4). Expected bisa diisi angka pasti |
| 11 | **INV-001** | MED | Expected: owner otomatis berubah jadi "Admin" | Tidak ada dasar di PRD; owner tetap owner (ceiling justru dibangun di atas role owner P3) |
| 12 | **LOGIN-032** | MED | Email tak terdaftar di reset-password → error eksplisit | Ini oracle enumeration, kontradiksi dengan semangat LOGIN-022. Label tombol "Kirim link pemulihan" vs design "Kirim link reset" |
| 13 | **REG-019** | LOW | Expected: verifikasi berlaku **24 jam** | Kanonik **48 jam** (A-6, R2-3). Copy 24 jam di design-spec = known inconsistency, jangan diadopsi ke test |
| 14 | **REG-008 / LOGIN-010** | LOW | Spasi awal/akhir email → "email tidak valid" | P2-N5: normalisasi **lowercase+trim** → seharusnya diterima. Konfirmasi ke PM (bisa jadi keputusan baru, tapi di luar D-VAL-1..5) |
| 15 | **KYB-001 / KYB-003** | MED | KYB-001 expects "minimal 8 karakter"; KYB-003 pakai boundary 8 & 50 | D-VAL-4: rule lama min **3**/maks 50 → KYB-001 salah (7 karakter = valid); KYB-003 boundary jadi 3 & 50 |

**OPEN-case yang jujur (tidak perlu diubah, tapi jangan lupa ditutup saat eksekusi):** LOGIN-009 (case handling email di login), LOGIN-015/016/017 (perilaku field password di login — ditandai `[OPEN — Product/Design/Dev]`, sikap yang benar).

### 5.2 Diklarifikasi oleh keputusan PM (sebelumnya "konflik" → kini VALID)

- **REG-025..030, REG-046..058, LOGIN-002..006, INV-013..019 (subset)** → **VALID** sesuai D-VAL-1..3 (username 5–50, nama 200, phone 16 digit). PRD + FE yang stale, bukan test case-nya.
- **CUSTOM-001..008, KYB-032** → **VALID** untuk jalur register (Custom dipilih di D4 sebelum bayar, owner terkunci di "Hubungi CS" — konsisten D-VAL-5). Catatan: untuk jalur **upgrade** (sudah subscribe ACTIVE), OQ-P6-1 menyatakan paket tier tetap aktif → precondition case harus dibedakan per jalur (lihat gap §6).

### 5.3 Catatan minor (belum defect, tapi perlu keputusan/perapian)

- **LOGIN-005/006**: field login "membuang" karakter `_`, `!`, huruf besar (`BudiSantoso` → `udiantoso`). Konsisten dengan D-VAL-1 (buang, bukan lower-kan) tapi UX-nya quirky — pastikan design menghendaki stripping, bukan penolakan input.
- **REG-017**: "sudah terverifikasi ATAU diarahkan ke langkah berikutnya" — token single-use harus tegas (P2-N11/R2-3), jangan ambigu.
- **REG-024**: typo copy ("memveridikasi tautan kembali", "betuliskan") — rapikan sebelum eksekusi.
- **INV-018 vs INV-019**: INV-018 (konfirmasi beda → tolak) benar; INV-019 salah (lihat §5.1 #5).

---

## 6. Coverage vs PRD (gap — valid terlepas dari keputusan rule)

✅ ada · ⚠️ sebagian/salah · ❌ tidak ada

| Fase | Status | Detail gap (case yang hilang) |
|---|---|---|
| P1 Login/session | ⚠️ | N2 (bootstrap /me), **N3 (sesi 7 hari — hanya ada versi salah LOGIN-026)**, N5 (toast deactivate), N7 (self-deactivate), N8 (idempotency event), N9 (idle/absolute timeout), N10 (lockout-as-DoS) |
| P2 Register | ⚠️ | N6 (token binding), N7 (pending TTL non-usable), N9b (custom tetap WAITING_APPROVAL), N10 (CAPTCHA hook), duplikat email case-insensitive (X7), rate-limit register per IP |
| P3 Member/ceiling | ✅ | N6 (CAPTCHA invite) + resend undangan (R3-2) belum ada |
| P4 Subscribe | ⚠️ | N4 (guard stacking paymentLog), N5 (tombol Batalkan), N12 (MUV disclosure), **N13/N14 (peringatan sebelum bayar — FR-119/AC-25..27)**, **N15 (Perpanjang paket 1/6/12 bln)** |
| P5 Gating | ⚠️ | N5 (reactivate member), N12 (zero-perf), **N13 (banner masa tenggang grace)** |
| P6 Custom/KYB | ⚠️ | **N9 (REJECTED/APPROVED screen — P0 bug AUTH-02!)**, N4 (superadmin assign package), N6 (feature-flag), N8 (API-key ceiling), + **jalur upgrade dari subscription (D-VAL-5)** |
| P7 Recovery/email | ❌ | **N1/N2/N4 (ganti email verifikasi 2 arah) + N3 (throttle resend verifikasi 1/60s, 5/jam)** — tab Login hanya cover reset-password |
| P8 Lincah | ⚠️ | N1 (tombol Lincah D1), N8 (normalisasi email Lincah), N9 (cancel/error kembali D1), skenario `emailVerified=false` |
| S1 Katalog | ❌ | **MUV (kuota 300/500/1000 + overage Rp200/visitor arrears)**, kuota channel gratis 1/2/all + terkunci (FR-116/117), add-on member maks 100 (AC-13), Business add-on channel disabled (AC-22), Basic WA API hold (AC-28) |
| S3 Lifecycle | ❌ | Grace 14 hari (batas +13 buka / +14 terkunci — S3 FR-309/AC-7), perpanjang menumpuk (FR-310) |
| P9 MUV | ❌ | Definisi Tafsir A + billing dedup (wajar — fase terakhir, tapi catat) |

**Gap paling mahal:** P6-N9 (bug P0 layar blank), money-path S1 (MUV overage), dan perpanjangan paket (P4-N15) — semuanya menyentuh uang/status akun.

---

## 7. Kualitas Data Sheet (hygiene)

| # | Temuan | Detail |
|---|---|---|
| 1 | **40 baris kosong ikut terhitung** | Register 060–079 (20), Login 045–047 (3), Invitation 033–035 (3), Subscriptions 054–057 (4), Custom 011–014 (4), KYB 033–038 (6). `total cases` tiap tab = jumlah blok, bukan jumlah case terisi (230) |
| 2 | **Counter header tidak konsisten** | Register: DEV No Status 58 / STAGGING 79 / PROD 58. PROD ikut angka DEV tanpa alasan; kolom STAGGING tidak relevan (environment hanya dev + prod, keputusan 2026-11-17) |
| 3 | **Source ID bergeser** | LOGIN-030..044 memakai TC-LOG-31..45 (TC-LOG-30 hilang). Case #001 tiap tab (selain Register) tanpa Source ID |
| 4 | **Judul Scenario duplikat** | 8× "Register - Field Email" (REG-006..012, 015), 6× "Link Verifikasi Email (Register)", 6× "Field username", 5× "Field password", 6× "Field Nama Usaha", dst. — bikin case terlihat duplikat di UI test-management |
| 5 | **Typo** | `filed` (REG-008/011/012/013/028/036/037, LOGIN-011/013, INV-001/009), `usrname` (REG-025), `Chexbox` (SUBS-009), `substotal` (SUBS-006), `kalkuklasi` (SUBS-016), `Paymend Failde` (SUBS-028), `menjana` (SUBS-030), `veridikasi`/`betuliskan` (REG-024), `otoritasasi` (SUBS-020), `bangking` (SUBS-023), `formt` (REG-033) |
| 6 | **Email uji tidak sejajar ID** | `qa+reg59` dipakai di SIX-Register-046, `qa+inv24` di INV-021, `qa+subs20` di SUBS-037, `qa+kyb32` di KYB-031 (penomoran lama, offset ±1) |
| 7 | **Status eksekusi** | Hanya case #001 per tab yang berstatus (`NEED TO TEST`); 32 baris NEED TO TEST sebagian besar = baris kosong |

---

## 8. Cross-check Artefak Lokal

| Artefak | Temuan |
|---|---|
| TSV lokal `SIX-Register-*` dst. | **Tidak ada** — sheet = satu-satunya suite manual new-flow saat ini. Test case "yang sudah dibuat di lokal" = `test-plan/` + scaffold Playwright `sixV2Automation/.../auth-new/` (136 `fixme` + 7 live test) + `Test/auth/AUTH.tsv` (flow lama) |
| `test-plan/02-traceability-matrix.md` v0.2 | **Stale vs PRD v0.4**: masih menulis MUV overage **Rp300/visitor** (kanonik Rp200), belum memuat P4-N13..15, P5-N13/14, S1-FREE-1..3 / S1-ADD/MUV v0.4, S3-GRACE-1/2. Wajib regenerasi |
| Skema ID | Sheet `SIX-<Area***REDACTED***NNN` ↔ plan `SIX-AUTH-NNN` ↔ matrix `Pn-Nk` ↔ Source `TC-REG-nn` — **tidak ada satu kolom mapping pun** (traceability honesty: mapping harus dibuat, jangan diandalkan ingatan) |
| `Test/auth/AUTH.tsv` (79 case, flow lama) | Tumpang tindih topik (username/password/phone/org/NIB/NPWP/login). Bounds berubah: username 6–30→5–50, nama 35→200, phone 9–12→16, organisasi tetap 3–50. **Case lama yang tidak terbawa ke sheet:** password mengandung username/email (SIX-Test-035/036), ukuran file upload & file korup (SIX-Test-058..061) → gap |
| Playwright `auth-new/` | Mapping case sheet → kelas kesiapan (IMPLEMENTED / NEEDS-ACCOUNT / BLOCKED-TIME / KERANGKA-NO-FIX) belum dibuat untuk suite sheet; jadikan kolom tambahan saat regenerasi matrix |

---

## 9. Impact Analysis (sinkronisasi rule-value)

| Dimension | What Changes | Affected | Impact Level | Notes |
|---|---|---|---|---|
| API/DTO | Username 5–50 alnum-lower; nama maks 200; phone 16 digit | `complete-registration`, `validate-member`, `RegisterDto`/`RegisterMemberDto` | MEDIUM | Endpoint baru belum ada (B1) — aturan baru bisa langsung dipakai saat build |
| UI/UX | Bounds + validasi inline D3 & form gabung | FE register/member/login | MEDIUM | `VALIDATION_LIMITS` (packages/constants) |
| Mobile | Register/invite ikut bounds baru | mobile app | MEDIUM | breaking DTO per P2 §6.3 |
| Security/RBAC | Anti-enumeration (REG-012), throttle P7-N3 | auth | **HIGH** | jangan sampai test case "mengunci" perilaku enumeration |
| Financial | Span-time 10 (bukan 11), MUV overage Rp200 | payment/billing | **HIGH** | money path — regresi wajib |
| Automation | 15 case di atas + gap baru | sixV2Automation auth-new | LOW-MED | regenerate scaffold setelah sheet final |

---

## 10. Risk Analysis

| Risk ID | Scenario | Likelihood | Severity | Level | Mitigation |
|---|---|---|---|---|---|
| R-01 | SUBS-002 dibiarkan → QA "meluluskan" tagihan 12 bln = 11 bulan | Medium | **Critical** (uang) | **Critical** | Perbaiki sebelum eksekusi; assert ke S1 AC-12 |
| R-02 | LOGIN-026 dibiarkan → bug sesi 1 hari lolos regresi | Medium | High | **High** | Ganti expected jadi 7 hari (P1-N3) |
| R-03 | REG-012/LOGIN-032 mengunci perilaku enumeration | Medium | High (security) | **High** | Samakan dengan P2-N3; label OPEN |
| R-04 | Gap P7/S1/P6-N9 tak tertutup → sign-off UAT prematur | High | High | **High** | Tambah case gap §6 sebelum UAT |
| R-05 | Skema ID tak terpetakan → traceability putus saat freeze | Medium | Medium | Medium | Kolom mapping saat regenerasi matrix |
| R-06 | 40 baris kosong + counter header → eksekusi/dummy-report menyesatkan | Medium | Low | Low | Rapikan sheet (menunggu approval) |

---

## 11. Test Strategy (ringkas)

- **Eksekusi:** dev (`dev-app.satuinbox.com` + `dev-v2-api.satuinbox.com`); tidak ada staging. Kolom STAGGING di sheet = legacy.
- **Prioritas eksekusi:** (1) money: SUBS-002/N15 + S1 MUV, (2) security: REG-012 + P7-N3, (3) gating P5, (4) register pipeline P2, (5) KYB/Custom, (6) validasi field reguler.
- **Regression scope:** AUTH.tsv flow lama tetap dijalankan selama flag register lama on (R2-LEG); retest bounds baru di 2 suite.
- **Automation candidates:** validasi field + login + redirect → Playwright (`auth-new/`); webhook idempotency (SUBS-052, P4-N1) → replay harness; ceiling (INV-023..029) → API role-matrix.
- **UAT:** owner path register→bayar→gating + jalur upgrade Custom (baru, D-VAL-5).

---

## 12. Open Questions

| OQ ID | Question | Why It Matters | Blocking? |
|---|---|---|---|
| OQ-VAL-1 | Batas minimum nama lengkap (tetap 3 seperti as-built, atau baru)? | REG-052/053 hanya menguji maks 200 | No |
| OQ-VAL-2 | Phone di D3 wajib atau opsional (A-1: opsional)? Berapa digit minimum per kode negara? | REG-055/056 hanya kasus positif | No |
| OQ-VAL-3 | Password login/profil 8–16 (sheet+FE) vs 8–128 (PRD R2-2 BE validator) — mana yang final? | drift kecil tapi nyata | No |
| OQ-VAL-4 | Route webhook APIBayar di dev yang sebenarnya (SUBS-031)? | case bisa salah target endpoint | Yes (utk SUBS-031) |
| OQ-VAL-5 | Case handling email di field login (LOGIN-009): normalize lowercase atau tolak? | sudah ditandai [OPEN] di case | No |
| OQ-VAL-6 | KYB approve real-time (tanpa refresh) atau polling/refresh (KYB-023 vs KYB-030)? | dua case kontradiksi | No |
| OQ-VAL-7 | Copy error spasi email (REG-008/LOGIN-010): ikut normalisasi P2-N5 (trim) atau keputusan baru? | di luar D-VAL-1..5 | No |

---

## 13. Recommendation

### 13.1 Recommendation Rationale

Suite ini ditulis dengan kualitas langkah/ekspektasi yang baik dan sebagian besar sudah selaras PRD; cacatnya terkonsentrasi pada (a) angka yang masih memakai versi pra-revisi 2026-11-18/19 (span 11, sesi 1 hari, Rp300), (b) aturan field yang kini diputuskan PM (sudah tuntas lewat D-VAL-1..5), dan (c) gap fitur yang sama sekali belum tersentuh (P7 email change, S1 MUV, P6-N9). Dengan 15 perbaikan §5.1 + penambahan gap §6, suite layak jadi basis eksekusi.

### 13.2 Operational Recommendation

| Item | Value |
|---|---|
| Final Decision Enum | `PROCEED_WITH_CAUTION` |
| Owner for Follow-up | QA (koreksi sheet + tambah case gap) · Analyst (sinkron PRD via brief) · PM (OQ-VAL-1..7) |
| Required Revisions | 15 defect case (§5.1), gap case (§6), regenerasi matrix (§8), hygiene sheet (§7) |
| Suggested Delivery Strategy | Batch 1: defect money/security (SUBS-002, LOGIN-026, REG-012) → Batch 2: gap P6-N9+P7+S1 → Batch 3: hygiene |
| Earliest Safe Next Step | Approval user untuk koreksi sheet → lalu eksekusi batch 1 di dev |

---

## 14. Traceability Matrix (ringkas — full mapping menyusul di regenerasi `02-traceability-matrix.md`)

| Req ID | Requirement | Finding | Impact | Test Case (sheet) | Status |
|---|---|---|---|---|---|
| P2-N3 | Anti-enumeration | REG-012 kontradiksi | Security | SIX-Register-012 | **Defect** |
| P2-N5 | Normalisasi email trim | REG-008/LOGIN-010 kontradiksi | API | SIX-Register-008, SIX-Login-010 | Open (OQ-VAL-7) |
| P2-N11 | Link → D3, bukan auto-login | REG-016 ✅, REG-017 ambigu | UI | SIX-Register-016/017 | Covered / Partial |
| P3-N1/N2/N3/N4 | Owner-ceiling | INV-023..029 ✅ | RBAC | SIX-Invitation-023..029 | Covered |
| P4-N11 / S1 FR-115 | Span-time 12=10 | SUBS-002 = 11 | Financial | SIX-Subscriptions-002 | **Defect** |
| P4-N13/N14 | Peringatan sebelum bayar | tidak ada | UI/flow | — | **Gap** |
| P4-N15 | Perpanjang paket | tidak ada | Financial | — | **Gap** |
| P1-N3 | Sesi tetap 7 hari | LOGIN-026 = 1 hari | Security | SIX-Login-026 | **Defect** |
| P1-N1 | Refresh reuse revoke-all | LOGIN-040 ✅ | Security | SIX-Login-040 | Covered |
| P5-N6 | Banner H-10 | SUBS-043..051 ✅ (H-11/H-10/update/hilang/gagal) | UI | SIX-Subscriptions-043..051 | Covered |
| P5-N13 | Banner masa tenggang (grace) | tidak ada | UI | — | **Gap** |
| P6-N9 | REJECTED/APPROVED screen (P0) | tidak ada | UI | — | **Gap (P0)** |
| P7-N1..N4 | Ganti email + throttle resend | tidak ada | Security | — | **Gap** |
| P8-N2/N7 | OAuth state/PKCE, token tak persist | REG-002/004 ✅ | Security | SIX-Register-002/004 | Covered |
| S1 FR-111 | MUV overage Rp200 | tidak ada | Financial | — | **Gap** |
| S1 FR-116/117 | Channel gratis kuota + terkunci | SUBS-005 pakai desain lama | UI/flow | SIX-Subscriptions-005 | **Defect** |
| S3 FR-309 | Grace 14 hari | tidak ada | State | — | **Gap** |
| D-VAL-5 (baru) | Entry Custom dual | Custom-001..008 jalur register ✅; jalur upgrade ❌ | State | SIX-Custom-001..008 | Partial |

---

## 15. Change Log

| Date | Change | Author |
|---|---|---|
| 2026-11-20 | Initial assessment created — validasi 270 case vs PRD new-auth-flow + keputusan rule-value PM (D-VAL-1..5) | Analyst |
