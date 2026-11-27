# PRD — Subscription Redesign (Paket Baru + Custom Snapshot + Lifecycle + Money-Path Fix + Migrasi)

> **PRD Mode:** Full (induk subscription — parent S1–S6; **BUKAN** induk auth flow) | **Domain:** Subscription / Billing (money path)  
> **Scope "induk":** parent dari sub-PRD subscription **S1–S6** saja. Induk/atasan suite auth = `../00-index-dependency-map.md` (P1–P7). Relasi ke auth: PRD ini = **sumber kanonik**, P4/P5/P6 = **consumer** (lihat §20).  
> **Owner:** PM: Dany Christian | **Engineering Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md`  
> **Version:** `v0.12` (Draft — PRE-BRIEF (GOV-1), NOT frozen) | **Previous:** v0.11 | **Tanggal:** 2026-11-10 | **Status:** Draft — PRE-BRIEF (GOV-1). Freeze gate (A1) OPEN — PM decision pending.  
> **Change Intake Brief (2026-11-04):** `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md` — naming Basic/Pro/Business + MUV + add-on channel/akun + span-time (LOCKED PM 2026-11-04).  
> **Source (assessment, code-verified):**  
> - `Assessments/audit/subscription/2026-10-28-package-redesign-change-intake-review.md` **v1.1** (paket baru, GANTI TOTAL, Custom snapshot, verdict engine config-vs-dev)  
> - `Assessments/audit/subscription/worker-internal-review-satuinbox.md` (16 findings F-01..F-16, lifecycle state table)  
> - `Assessments/audit/subscription/subscription-benchmark-dan-review-assessment.md` (decision REVISE_PRD)  
> - `Assessments/audit/subscription/package-naming-research.md` (12 opsi naming, belum lock)  
> **Evidence base:** BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1` — code-verified. ⚠️ Canonical prod = `prod-2.8.1` (delta 2.7→2.8 belum ditinjau untuk subscription — verify PKG-03/C-1 sebelum build).  
> **PRD lama yang di-supersede:** `PRD/Subscription/PRD Prepaid Billing and Subscription.md` (Appendix A-001 pricing matrix lama → deprecated), + addendum ke `PRD Billing Voucher Engine.md` & `PRD Billing - Referral Subscription Program.md` (kontrak arrears F-04/F-05).

---

## ⚠️ Governance Notice (WAJIB DIBACA)

PRD ini dibuat **SEBELUM Change Intake Brief + Reviewer Gate A + Requirement Package Freeze** — **bypass eksplisit** atas kontrol non-bypassable `Rules/profiles/satuinbox.yml` (`change_intake_brief`, `reviewer_gates`, `requirement_package_freeze`).

- **Keputusan bypass:** user (2026-10-29), sadar risiko.
- **Konsekuensi:** PRD ini **BELUM baseline implementasi**. Wajib Brief → Gate A → Freeze sebelum coding.
- **Money path:** subscription = jalur uang. Setiap perubahan quota/proration/wallet WAJIB lewat regresi billing sebelum ship (profil SatuInbox: traceability non-bypassable).

## Breakdown Plan (induk subscription → sub-PRD S1–S6)

> **Catatan scope:** "induk" di sini = parent dari **S1–S6** (subscription workstream), bukan payung seluruh auth flow. Auth phase P1–P7 **bukan** anak PRD ini — mereka **consumer** (P4 pakai S1/S2, P5 pakai S3, P6 pakai S2). Induk auth = `../00-index-dependency-map.md`.

PRD ini komprehensif by design; user minta "nanti breakdown lagi". **✅ Sudah di-breakdown (2026-10-29)** jadi 6 sub-PRD + index di folder yang sama (`00-index-subscription.md`):

| Sub | Judul | File | Isi | Depend |
|---|---|---|---|---|
| **S1** | Package Catalog Redesign | `S1-package-catalog.md` | §6 FR-100s (3 tier baru, quota, add-on, seed, deprecate lama, resolver FR-120) | — |
| **S2** | Custom Package (snapshot per-company) | `S2-custom-package.md` | §7 FR-200s (snapshot, feature flag, provisioning **SUPER_ADMIN only** — OQ-S2-1 PM 2026-11-09) | S1 |
| **S3** | Subscription Lifecycle | `S3-lifecycle.md` | §8 FR-300s (state machine, cancel/expire/auto-renewal, dunning/grace/suspend) | S1 |
| **S4** | Money-Path Hardening | `S4-money-path.md` | §9 FR-400s (F-01 reservation, F-02 idempotency, F-12 HMAC) — **P0 parallel** | — |
| **S5** | Migration (ganti total) | `S5-migration.md` | §10 FR-500s (remap/grandfather, reconcile over-quota) | S1, S2 |
| **S6** | Billing Contract Fixes | `S6-billing-contract.md` | §11 FR-600s (arrears-voucher, free-month, feature-gate, credit-note, PPN, quota-reset) | S1, S3 |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v0.1 | 2026-10-29 | Analyst | Init PRD induk dari assessment v1.1 + 16 findings. PRE-BRIEF. |
| v0.2 | 2026-11-04 | Analyst | Naming → Basic/Pro/Business (PM lock). +MUV (quota+overage arrears), +add-on channel/akun, +span-time prepay. Broadcast Rp 100/pesan TETAP. Lihat §6.1. |
| v0.3 | 2026-11-06 | Analyst | PM answers 2026-11-06: Broadcast flat Rp 100/pesan LOCKED → RESOLVED (A-15). Kuota MUV Basic 300 LOCKED intended → CONFIRMED (A-16). A-13 & A-14 tetap OPEN. Tidak ada perubahan FR. |
| v0.4 | 2026-11-06 | Analyst | OQ-NEW-A13 / A-13 RESOLVED — Rule A (PM 2026-11-06): MUV unique visitor = distinct inbound sender PER CHANNEL, dijumlah lintas channel; satu orang di N channel = N; dedup hanya dalam satu channel; identity key per channel = `sender.referenceId` (message collection). FR-112 diperbarui (dedup per channel, sum lintas channel). A-14 tetap OPEN. |
| v0.5 | 2026-11-06 | Analyst | PM batch 2 (2026-11-06): A-4 (= OQ-17) RESOLVED — LOCKED remap + grandfather; tag ASSUMED dihapus dari Appx A & FR-502. Isi tabel mapping & reconcile over-quota masih open. OQ-22a (S3) LOCKED — konflik FR-302 belum diselaraskan. OQ-NEW-A14 / A-14 tetap OPEN (tidak diubah). S1 A2/A4 & S6 OQ-S6-5 RESOLVED di sub-PRD masing-masing. Tidak ada perubahan FR-ID. |
| v0.6 | 2026-11-06 | Analyst | **LOCKED (PM 2026-11-06): tidak ada downgrade package — upgrade only.** Dihapus: status `downgrade_scheduled` (FR-301, §13), A-10 & EC-003 (timing downgrade SuperAdmin), F-08 mapping kini tertutup. FR-110 / AC-7 (S1) guard `LOWER_PACKAGE_NOT_ALLOWED` dipertahankan dengan makna: setiap pengurangan paket ditolak. A-14 dipersempit: bagian downgrade CLOSED; mid-term cancel & span-time upgrade tetap OPEN. Tidak ada FR-ID yang dihapus (FR-301 & FR-308-di-S3 diubah isi, ID tetap). |
| v0.7 | 2026-11-06 | Analyst | PM 2026-11-06: A-14 / OQ-NEW-A14 RESOLVED — cancel mid-term tanpa refund & tanpa kredit (akses sampai akhir periode berbayar, tidak diperpanjang); upgrade mid-term prorata hanya sisa hari periode berjalan (engine proration existing). FR-115 & A-14 diperbarui; §18 diperbarui. Tidak ada FR-ID baru/dihapus. |
| v0.8 | 2026-11-06 | Analyst | PM FINAL OQ-22a (2026-11-06): dunning +14 = status `suspended` (dari jatuh tempo); ~~+30 = `terminated`~~ **[HISTORIS — DIGANTI v0.9 + dipertegas PM 2026-11-09: `terminated` DIHAPUS, tidak ada +30, suspended = final]**. FR-302, state diagram, A-8 diperbarui; OQ-22a RESOLVED. Tidak ada FR-ID baru/dihapus. |
| v0.9 | 2026-11-06 | Analyst | PM LOCKED (human decision 2026-11-06): status `terminated` DIHAPUS; `suspended` = status final. Grace = +14 hari dari jatuh tempo (bukan +7). Reaktivasi dari suspended = subscription BARU (fresh start — owner pilih paket baru), bukan bayar invoice lama. D-P5-1 berlaku untuk suspended. FR-301/302/303, §13 state transition, A-8 diperbarui. Tidak ada FR-ID baru/dihapus. |
| v0.11 | 2026-11-09 | Analyst | Sync TRD→PRD 11 rulings PM 2026-11-09: (1) MUV per platform (A-13 follow-up), (2) terminated final, (3) route /settings/subscriptions/*, (4-5) OQ-P7-4/P7-5, (6) Sales=SUPER_ADMIN, (7) OQ-S6-5 voucher+arrears detail, (8) refresh 24h, (9) P1-N3 P0, (10) OQ-R1/RI-4 rollout no forced logout + RI-6, (11) OQ-S5-2/OQ-A4 over-quota, (12) fresh start tidak hapus utang. Status tetap Draft. |
| v0.10 | 2026-11-06 | Analyst | Human 2026-11-06 (minimal-impact + release-impact decisions): ditambahkan §21 Release impact / rollout (aturan baru berlaku untuk transisi baru; record existing tetap kecuali keputusan release-impact tertulis; OPEN items OQ-R1..R4; release comms). Tidak ada perubahan FR-ID, tidak ada renumber section. |
| v0.12 | 2026-11-10 | analist-coder | Mencatat jawaban PM 2026-11-10 (sumber: `../pm-decision-packet-2026-11-09.md` blok PM ANSWER A1/B1/B2.a/B2.b/B3/C1; `../rc1-release-notice-final-pm.md` §6/§8) + user ruling OQ-R4. (1) **OQ-R2 CLOSED = (a):** D-P5-1 satu-satunya aturan untuk `expired`; klausul "terapkan aturan baru sekarang" untuk `expired` di-strike dari RI-1; `expired` TIDAK direklasifikasi ke `suspended`. (2) **G-1** timingSafeEqual + length check = release blocker rilis subscription; kartu implementasi hanya setelah GOV-1. (3) **G-2 ownership = Shared** (Ops: secret per-env + koordinasi vendor; Backend: dukungan guard two-secret). (4) **G-2 cutover = two-secret window (a)**; kartu backend guard setelah GOV-1; coordinated cutover ditolak untuk endpoint money-path. (5) **G-3** IP allowlist = pending balasan vendor APIBayar; bukan release blocker; berlaku hanya bila APIBayar publish IP tetap. (6) **OQ-17:** policy tetap LOCKED (remap + grandfather); **tabel remap BLOCKED** pada daftar legacy package (OQ-S5-1), tidak di-draft. (7) **OQ-R4 DEFERRED** ke pre-release engineering task dengan production read access (user ruling 2026-11-10; mirror TRD v0.21 §11.3); bukan blocker finalisasi PRD. (8) **RC-1 content APPROVED** PM 2026-11-10 (copy only); belum boleh dikirim sampai config value di-set. Tetap OPEN — PM decision pending: OQ-R3, B1, B2, B3, B4, B5, A1 (§21.7). Diubah: header, §21.1, §21.2 RI-1/RI-2/RI-3/RI-5, §21.3, §21.4, Appendix A A-4/A-8; ditambah §21.6 + §21.7 (sub-section di §21, tanpa renumber). Tidak ada perubahan FR-ID, nomor section, atau keputusan LOCKED. **PRD status stays Draft, PRE-BRIEF (GOV-1).** |

---

## 2. Overview & Scope

### 2.1 Summary

| Item | Isi |
|---|---|
| Purpose | Mengganti **total** paket subscription lama dengan **3 tier baru + Custom (snapshot per-company)**, melengkapi **lifecycle billing** yang belum ada (cancel/expire/auto-renewal/dunning/grace/suspend), menutup **2 bug money-path** (F-01/F-02), dan **memigrasi semua existing subscriber**. |
| Outcome | Katalog paket tunggal yang konsisten, billing lifecycle lengkap & dapat di-enforce, revenue aman (no double-credit, no negative balance), Custom dapat diprovisikan per-company tanpa menyentuh katalog global. |

### 2.2 In-Scope

- Redefinisi 3 paket (ganti total) + Custom snapshot per-company + feature flag.
- Subscription lifecycle state machine (termasuk status yang saat ini gap: `cancelled`/`expired`/`suspended`/`grace`/auto-renewal).
- Dunning/grace/suspend untuk invoice tak berbayar.
- Money-path fix: F-01 (token reservation broadcast), F-02 (topup webhook idempotency), F-12 (webhook HMAC).
- Feature-gate per paket (resolver `entitlement ∩ owner-ceiling ∩ role`).
- Migrasi existing subscriber (remap/grandfather) + reconcile over-quota.
- Kontrak antar-PRD fix: F-04 (voucher vs arrears), F-05 (free-month referral).

### 2.3 Out-of-Scope (defer)

- Auth/register flow redesign (di-defer user; lihat `PRD/Auth/new-auth-flow/P1..P7`).
- Trial / free tier (keputusan produk terpisah — assessment catat SatuInbox satu-satunya tanpa trial).
- Redesign engine billing dari nol (engine sudah data-driven; ini config + gap-fill).
- Naming final paket: **LOCKED (PM, 2026-10-29) = Basic / Pro / Business / Custom** (opsi M naming-research). Harga: Basic 199k · Pro 699k · Business 1.499k · Custom (sales).

---

## 3. Problem Statement

1. **Paket lama tidak sesuai arah bisnis** — pricing matrix lama (`Prepaid Billing` A-001) semua quota "Unlimited", tidak merefleksikan tiering komersial baru (199/699/1.499k dengan pembeda channel/member/API).
2. **Lifecycle billing nol definisi** — `cancelled`/`expired`/`auto-renewal`/`grace`/`suspend` disebut di feature list tapi tanpa spesifikasi (F-03, F-07) → tenant bisa pakai tanpa bayar (revenue leakage).
3. **Dua bug money-path aktif** — F-01 race token broadcast (saldo bisa negatif / pesan terkirim tanpa bayar), F-02 topup webhook double-credit (code-verified) → kerugian finansial langsung.
4. **Feature-gate per paket tidak ada** — hanya limit kuantitatif; tak bisa enforce fitur Open API/screenshot per tier (F-06).
5. **Custom belum punya model** — `isCustom` flag ada tapi tak ada provisioning snapshot per-company.
6. **Ganti total butuh migrasi** — semua existing subscriber harus dipindah tanpa putus akses.

---

## 4. Objectives & Key Results

| Objective | Key Result |
|---|---|
| O1 Katalog paket tunggal baru | 3 tier ter-seed + paket lama deprecated; 0 subscriber di paket lama pasca-migrasi |
| O2 Billing lifecycle lengkap | State machine subscription + invoice ter-definisi & ter-enforce; dunning/grace/suspend jalan |
| O3 Revenue aman | 0 insiden saldo negatif (SM-002); 0 double-credit pada webhook replay |
| O4 Custom per-company | Provisioning Custom snapshot < X menit; 1 instance = 1 company terverifikasi isolasi |
| O5 Migrasi mulus | 100% existing subscriber ter-remap tanpa putus akses; over-quota ter-reconcile sesuai kebijakan |

---

## 5. User Stories & Acceptance Criteria

> Format Given/When/Then. ID `US-xxx`.

- **US-001 (Owner — pilih paket baru).** Given katalog paket baru aktif, When owner membuka halaman subscription, Then hanya 3 tier baru + jalur Custom yang tampil (paket lama tidak muncul).
- **US-002 (Owner — gate fitur per tier).** Given owner di **Basic**, When memanggil Open API endpoint, Then BE menolak (403 `FEATURE_NOT_ENABLED`) karena Open API = **Business**-only — bukan sekadar disembunyikan di FE.
- **US-003 (SUPER_ADMIN — provision Custom).** Given company X butuh paket khusus, When **SUPER_ADMIN** provision Custom (snapshot paket dasar + set feature flag), Then company X punya record `PackagePricing` custom ber-identifier unik yang hanya berlaku untuk X. _(Tidak ada role Sales — OQ-S2-1 PM 2026-11-09.)_
- **US-004 (Owner — broadcast tak boleh over-draw).** Given saldo token 200, When 2 broadcast estimasi 200 dikirim bersamaan, Then total deduct tidak pernah membuat saldo < 0 dan tiap pesan delivered tercatat exactly-once.
- **US-005 (System — topup idempotent).** Given webhook topup `Paid` di-replay, When handler memproses ulang, Then saldo bertambah **tepat sekali**.
- **US-006 (Owner — invoice tak dibayar).** Given invoice overdue, When lewat ambang grace, Then subscription transit `active → past_due → suspended` sesuai jadwal dunning + notifikasi; fitur ter-suspend.
- **US-007 (Owner — cancel).** Given subscription aktif, When owner cancel, Then berlaku akhir periode (sisa token sesuai kebijakan OQ-7), status `cancelled`, tak ada tagihan periode berikut.
- **US-008 (Existing subscriber — migrasi).** Given subscriber di paket lama, When migrasi dijalankan, Then ter-remap ke tier baru (atau grandfather via Custom) tanpa kehilangan akses; jika over-quota, ter-reconcile sesuai kebijakan.

---

## 6. Functional Requirements — S1 Package Catalog (FR-100)

> Verdict engine (assessment v1.1 §3.1): mayoritas **config/seed**, bukan rewrite.

| ID | Requirement | Config/Dev |
|---|---|---|
| FR-101 | Sistem MUST menyediakan 3 paket aktif baru: **Basic** (Rp 199.000) · **Pro** (Rp 699.000, ⭐Rekomendasi) · **Business** (Rp 1.499.000) + jalur **Custom** (sales). Naming LOCKED (PM 2026-10-29, opsi M). IDR/bln. | Config (seed `PackagePricing`) |
| FR-102 | Tiap paket MUST punya quota per-type: AGENT (Basic 2 / Pro 3 / Business 5), CHANNEL (2/4/unlimited), WA Web account (1/3/3), BROADCAST (fee-based). | Config (`PackageRulePrice`) |
| FR-103 | **Basic** MUST membatasi komposisi channel: **1 WA Web + 1 premium bebas** dari {Widget, Email, IG, Messenger}. | **Dev (PKG-01)** |
| FR-104 | WA Business API MUST di-gate: **Basic OFF, Pro/Business ON**. | Config + gate |
| FR-105 | Open API & webhook MUST di-gate **Business-only**. | **Dev (PKG-03/F-06 resolver)** |
| FR-106 | Screenshot→internal-app MUST **Business-only** (depend FR-105). | **Dev (PKG-04)** |
| FR-107 | Add-on member MUST berharga per tier: 99k/149k/199k per member/bln. | Config (`isAddon`) |
| FR-108 | Broadcast WA Web MUST di-charge Rp 100/pesan; WA API harga Meta (no upscale). | Config (`Platform.billing.perBroadcast`) |
| FR-109 | Paket lama MUST di-`isActive:false` (deprecate) — tidak muncul di katalog self-serve. | Config + migrasi |
| FR-110 | Urutan tier (`LOWER_PACKAGE_NOT_ALLOWED`) MUST konsisten dengan harga (199<699<1.499). Setiap pengurangan paket (tier lebih rendah) DITOLAK — tidak ada downgrade (LOCKED PM 2026-11-06). | Config |

### 6.1 Functional Requirements — MUV + Add-on + Span-Time (FR-111..115, LOCKED PM 2026-11-04, money path)

> Perubahan 2026-11-04. Detail + AC di S1 v0.2 (FR-111..115). Broadcast Rp 100/pesan (FR-108) **TETAP** — MUV = entity terpisah.

| ID | Requirement | Config/Dev |
|---|---|---|
| FR-111 | **MUV overage**: Rp 300 × (MUV aktual − kuota) bila MUV > kuota tier. Model **post-paid arrears** (masuk invoice periode berikut, BUKAN wallet pre-paid). Kuota MUV: free 300 / Basic 300 / Pro 500 / Business 1000. | **Dev — money path** |
| FR-112 | **MUV counter**: unique visitor **per PLATFORM** per tenant per bulan (dedup hanya dalam satu platform; key = `platformId` = ObjectId ref koleksi `Platform` di-resolve dari `channel.platform`; identity key = `sender.referenceId` pada message collection), lalu **dijumlahkan lintas platform** (satu orang di N platform = N; **2 akun WhatsApp tenant sama = 1**). Reset tgl 1 00:00 WIB (A-12). Definisi = **A-13 RESOLVED — Rule A** (PM 2026-11-06); granularitas per PLATFORM **PM 2026-11-09 (A-13 follow-up)** — MENURUNKAN billed MUV vs per-channel. TRD §6.7.1b. | **Dev — counter engine (zero-perf, async)** |
| FR-113 | **Add-on channel** (buka jenis saluran IG/WA API/FB/Email/Widget) Rp 300k — hanya **Basic & Pro**. | **Dev + Config** |
| FR-114 | **Add-on akun channel** (tambah >1 akun dalam 1 channel) Rp 25k — **semua tier**. | **Dev + Config** |
| FR-115 | **Span-time** 1/6/12 bulan; 6 bln dibayar 5; 12 bln dibayar 10 (diskon prabayar atas harga base). Subscribe + renewal. Mid-term (A-14 RESOLVED, PM 2026-11-06): cancel tanpa refund & tanpa kredit; upgrade prorata hanya sisa hari periode berjalan. | **Dev — prepay discount + proration × span-time (money path) + Config** |

## 7. Functional Requirements — S2 Custom Package (FR-200)

> Model koreksi v1.1 §3.3: snapshot per-company + feature flag, 1 instance = 1 company.

| ID | Requirement | Status |
|---|---|---|
| FR-201 | Provisioning Custom MUST membuat record `PackagePricing` baru ber-`isCustom:true`, hasil **snapshot** quota/benefit dari paket dasar (tier mana pun / kosong). | **Dev (C-3)** |
| FR-202 | Record Custom MUST di-scope ke 1 company (`ownerCompanyId` atau setara) — hanya berlaku untuk company itu. | **Dev (C-1 — GAP terkonfirmasi: field belum ada di schema, verified BE v2.7.0)** |
| FR-203 | Custom MUST mendukung **feature flag per-record** (mis. `features: {openApi, screenshotToInternal, ...}`) di atas quota numerik. | **Dev (C-2 = F-06 resolver — GAP terkonfirmasi: `features[]` belum ada di schema, verified BE v2.7.0)** |
| FR-204 | Company lain yang custom MUST dapat **record terpisah** (identifier berbeda) — tidak share satu paket Custom. | Dev |
| FR-205 | Record Custom MUST NOT muncul di katalog self-serve company manapun. | **Verify (C-4)** |
| FR-206 | Entitlement resolver MUST membaca snapshot quota + feature flag Custom, lalu tunduk owner-ceiling + role. | Dev (resolver) |
| FR-207 | Provisioning Custom MUST hanya oleh **SUPER_ADMIN** (bukan self-serve; tidak ada role Sales — OQ-S2-1 PM 2026-11-09). | Dev + permission |

## 8. Functional Requirements — S3 Lifecycle (FR-300)

> Menutup F-03, F-07. State machine = sumber kebenaran (jadikan PRD sumber, bukan feature-list).

| ID | Requirement |
|---|---|
| FR-301 | Subscription MUST punya status enum eksplisit: `inactive → active → {past_due → suspended}` + `cancelled`, `expired`. (`terminated` dihapus 2026-11-06 — suspended = status final. `downgrade_scheduled` dihapus 2026-11-06 — upgrade only.) |
| FR-302 | Invoice overdue MUST memicu dunning schedule (reminder H+N) → `past_due` → grace (+14 hari dari jatuh tempo, fitur masih aktif) → `suspended` (+14 hari dari jatuh tempo, grace berakhir, fitur terkunci). `suspended` = status final. Angka = Appendix A (A-8; +14 LOCKED PM 2026-11-06). |
| FR-303 | `suspended` MUST memblokir fitur produk. Hanya OWNER yang bisa login (force /settings/subscriptions/*; OQ-6 PM 2026-11-09); MEMBER force-logout + blok login (D-P5-1). Owner hanya boleh akses halaman subscription + logout (align P5 subscription-gating route-lock). Reaktivasi = subscription baru (fresh start; unpaid invoices survive, PM 2026-11-09). |
| FR-304 | Cancel MUST berlaku akhir periode (tak ada tagihan periode berikut); sisa token diperlakukan sesuai kebijakan (Appendix A OQ-7). |
| FR-305 | Manual-expire (SuperAdmin) MUST punya actor+guard+audit; efek akses & retensi data ter-definisi. |
| FR-306 | Auto-renewal MUST di-klarifikasi: toggle (VA auto-debit) vs invoice otomatis existing (FR-008 lama). Default: toggle di atas invoice otomatis (Appendix A OQ-5). |
| FR-307 | Grace period MUST ter-definisi (rujukan FR-030 Referral yang sebelumnya menunjuk rules tak-ada). |

## 9. Functional Requirements — S4 Money-Path Hardening (FR-400, P0)

> F-01/F-02/F-12 — jalur uang, prioritas P0, parallel-safe dari S1.

| ID | Requirement |
|---|---|
| FR-401 | Broadcast token MUST pakai **reserve-then-deduct**: reserve estimasi saat approve → deduct aktual on-delivery → release sisa. Operasi atomic + idempotency key per pesan. Saldo MUST NOT < 0 (invariant). |
| FR-402 | Topup webhook MUST idempotent: cek state sebelum credit; `Paid` yang sudah diproses → return sukses tanpa `$inc`. (F-02 = AUTH-12 P0). |
| FR-403 | Payment webhook MUST pakai HMAC signature + replay protection (timestamp), bukan static-secret. (F-12). |
| FR-404 | Definisi "delivered" pemicu deduct MUST punya tabel per-channel (WA Web/WA API/Email terminal status). (F-15). |

## 10. Functional Requirements — S5 Migration (FR-500)

| ID | Requirement |
|---|---|
| FR-501 | Migrasi MUST memindah **semua** existing subscriber dari paket lama ke paket baru (0 tersisa di paket lama). |
| FR-502 | Mapping default: paket lama → tier baru terdekat (tabel mapping = Appendix A). |
| FR-503 | Subscriber yang tak cocok tier baru MUST di-grandfather sebagai **Custom snapshot per-company** (reuse S2). |
| FR-504 | Migrasi MUST NOT memutus akses tenant aktif (protected behavior) — remap tanpa lock mendadak. |
| FR-505 | Over-quota pasca-migrasi (mis. channel existing > quota tier baru) MUST di-reconcile: grace **14 hari** (PM 2026-11-09, OQ-S5-2/OQ-A4 CLOSED), H-3/H-0 notice, block identik `suspended`/D-P5-1 saat expiry. Excess dicharge manual (SUPER_ADMIN-only, audit record). Invoice unpaid ikut ke invoice baru saat resubscribe. Voucher tidak mengurangi arrears. TRD §7.4. |
| FR-506 | Migrasi MUST dry-run + reversible (backup state subscription) sebelum eksekusi produksi. |

## 11. Functional Requirements — S6 Billing Contract Fixes (FR-600)

| ID | Requirement |
|---|---|
| FR-601 | Kunci model billing arrears: voucher "current period" MUST merujuk draft/kalkulasi periode berjalan, bukan invoice yang belum ada. (F-04). |
| FR-602 | Referral "free month" MUST diekspresikan sebagai line-item kredit invoice ber-periode (bukan manipulasi end-date yang tak ada). (F-05). |
| FR-603 | Feature-gate per paket MUST punya tabel `plan → features[]` + resolver `entitlement ∩ owner-ceiling ∩ role`, enforce server-side. (F-06). |
| FR-604 | Koreksi finansial MUST punya jalur credit-note (negative line-item, guard non-negative). (F-09). |
| FR-605 | PPN MUST punya tabel `line-item → taxable Y/N` + aturan PPN × diskon voucher. (F-10). |
| FR-606 | Quota reset MUST jadi aturan resmi di PRD: BROADCAST reset 00:00 WIB tgl 1; CHANNEL/AGENT carry-over. (F-11). |

---

## 12. Permission Matrix

| Aksi | Owner | Admin | Agent | SUPER_ADMIN |
|---|---|---|---|---|
| Pilih / upgrade paket | ✅ | ❌ | ❌ | ✅ (atas nama) |
| Cancel subscription | ✅ | ❌ | ❌ | ✅ |
| Provision Custom (snapshot+flag) | ❌ | ❌ | ❌ | ✅ |
| Manual-expire / suspend (manual) | ❌ | ❌ | ❌ | ✅ |
| Reaktivasi dari suspended | ✅ (self-service: pilih paket baru = subscription baru) | ❌ | ❌ | ❌ (tidak perlu — owner self-service) |
| Set feature flag Custom | ❌ | ❌ | ❌ | ✅ |
| Lihat invoice/usage | ✅ | ✅ (read) | ❌ | ✅ |

---

## 13. State Transition — Subscription

```
inactive ──(invoice pertama lunas)──► active
active ──(cancel)──► cancelled (efektif akhir periode)
active ──(invoice overdue)──► past_due ──(+14 hari dari jatuh tempo, grace berakhir)──► suspended
past_due ──(bayar)──► active
active ──(SuperAdmin manual-expire)──► expired
suspended = STATUS FINAL (tidak ada transisi keluar)
Reaktivasi dari suspended = subscription BARU (fresh start, pilih paket baru via /settings/subscriptions/*; invoice belum dibayar TETAP ADA & ikut invoice baru — PM 2026-11-09)
Custom: provisioned ──► active (scoped company) ; lifecycle sama dgn di atas
```

---

## 14. Error Handling

| ID | Kondisi | Perilaku |
|---|---|---|
| EH-001 | Topup webhook replay | Idempotent — return sukses, no double-credit (FR-402) |
| EH-002 | Broadcast deduct > saldo | Blokir/reserve gagal; pesan tak terkirim; no saldo negatif (FR-401) |
| EH-003 | Akses fitur di luar tier | 403 `FEATURE_NOT_ENABLED` server-side (FR-603) |
| EH-004 | Webhook signature salah/replay | Tolak, no mutasi wallet (FR-403) |
| EH-005 | Migrasi over-quota | Grace 14 hari + notice H-3/H-0, lalu block = `suspended` bila tetap over; invoice manual SUPER_ADMIN + audit; log (FR-505, PM 2026-11-09) |
| EH-006 | Provision Custom company yang sudah custom | Tolak duplikat / update record existing (bukan buat kedua) |

---

## 15. Edge Cases

| ID | Kasus | Penanganan |
|---|---|---|
| EC-001 | Broadcast "sent" tanpa delivery receipt | Tabel per-channel tentukan deduct/no (FR-404) |
| EC-002 | Voucher aktif + referral free-month bersamaan | Referral ≠ voucher; koeksistensi (F-16 Appendix A) |
| ~~EC-003~~ | ~~Downgrade SuperAdmin tengah periode~~ — **DIHAPUS 2026-11-06 (LOCKED PM):** tidak ada downgrade package; pengurangan paket ditolak `LOWER_PACKAGE_NOT_ALLOWED` (FR-110). |
| EC-004 | Company Custom di-cancel | Record Custom-nya ikut `cancelled`; snapshot tak dipakai ulang company lain |
| EC-005 | Migrasi subscriber dengan voucher aktif | Voucher re-evaluate vs paket baru (FR-045 void jika non-eligible) |

---

## 16. Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-001 | **Zero perf impact** ke service existing (standing rule). Feature-gate & quota resolver MUST baca dari claim/cache, bukan DB hit per-request di hot path (connect channel, broadcast send). |
| NFR-002 | Semua mutasi wallet/subscription MUST atomic + idempotent (money path). |
| NFR-003 | Billing data & webhook MUST aman (HMAC, no static-secret). |
| NFR-004 | Migrasi MUST reversible + dry-run (backup state). |

---

## 17. Success Metrics

| KPI | Target | Window | Source |
|---|---|---|---|
| Subscriber di paket lama pasca-migrasi | 0 | akhir migrasi | payment-service |
| Insiden saldo token negatif | 0 | rolling 30d | token ledger (SM-002) |
| Double-credit pada webhook replay | 0 | rolling 30d | wallet audit |
| Akses fitur di luar tier lolos | 0 | rolling 30d | gate log (403) |

---

## 18. Limitations

- Naming paket **LOCKED** = Basic/Pro/Business/Custom (PM 2026-11-04). Sebelumnya Flow/Connect/Command (2026-10-29).
- MUV (metrik unique-visitor, overage arrears), add-on channel/akun, span-time prepay = perubahan money path 2026-11-04 (lihat §6.1) — track terpisah; A-14 RESOLVED (PM 2026-11-06); A-13 RESOLVED — Rule A (PM 2026-11-06).
- Delta BE `v2.7.0` → `prod-2.8.1` belum ditinjau untuk subscription — PKG-03/C-1 wajib re-verify.
- APIBayar inquiry endpoint belum terkonfirmasi (lihat P4 subscribe pending gap).

## 19. Future Considerations (deferred — bukan limitation)

- Trial / free tier (keputusan produk).
- Day-pass pattern untuk agent musiman (benchmark Freshdesk).
- Self-serve Custom (saat ini **SUPER_ADMIN-gated**; tidak ada role Sales).

---

## 20. Dependencies & Risks

| Item | Catatan |
|---|---|
| Dep: engine `package_pricing_rules` data-driven | Fondasi — sudah ada (schema punya name/basePrice/rulePrice/pricingTiers/isActive/isCustom, code-verified v2.7.0). **Scope per-company (`ownerCompanyId`) & `features[]` TIDAK ada → GAP dev (C-1/C-2).** |
| Dep: P4 subscribe + P5 gating (auth suite) | Lifecycle gating (FR-303) reuse P5 route-lock; subscribe reuse P4 |
| Dep: owner-ceiling (P3) | Resolver entitlement tunduk ceiling |
| **Consumer: auth suite P4/P5/P6** | **PRD ini = sumber kanonik paket + lifecycle + Custom.** P4 konsumsi katalog paket (S1) & Custom (S2); P5 konsumsi state machine/status (S3 §13); P6 konsumsi model Custom snapshot (S2). Auth suite TIDAK mendefinisikan ulang paket/lifecycle — ikut PRD ini. Cross-link dua arah sudah dipasang di header `Source:` + Dependency IN tiap file. |
| Risk: money path | F-01/F-02 P0 harus landing sebelum billing diandalkan penuh |
| Risk: migrasi | Ganti total → salah remap = subscriber over/under quota massal; wajib dry-run |
| **Risk: drift naming lintas dokumen** | **RESOLVED (PM lock 2026-10-29 = Basic/Pro/Business/Custom).** Diterapkan serempak: PRD ini + design-spec §5.3 + canvas D4 (perlu update ke nama lock Basic/Pro/Business) + P5 copy. Canvas `auth.pen` D4 masih nama lama → tandai untuk sinkron ke Basic/Pro/Business. |

---

## 21. Release impact / rollout

> Dampak rilis terhadap subscription & auth yang SUDAH berjalan (existing clients). Default: minimal impact. Keputusan human 2026-11-06 di §21.2 meng-override default HANYA pada poin yang tertulis. Keputusan yang sudah LOCKED tidak dibuka ulang.

### 21.1 Default minimal impact

- Aturan baru (FR-301..FR-303, §13) berlaku untuk **transisi baru**.
- Record existing dengan status `active`, `past_due`, `suspended`, `cancelled`, `expired` **tetap pada status dan akses saat rilis**, kecuali poin yang tertulis di §21.2.
- Untuk record existing, kebijakan remap + grandfather **OQ-17 / A-4 (LOCKED)** adalah satu-satunya jalur yang berlaku, selain §21.2.
- Tidak ada flow login baru, aturan login baru, atau perilaku sesi baru di luar aturan owner-only untuk `suspended` (D-P5-1 diperluas ke suspended).
- Tidak ada migrasi yang didefinisikan di dokumen ini. Migrasi yang dibutuhkan §21.2 belum didesain (sizing: OQ-R4, DEFERRED ke pre-release engineering task, §21.3).

### 21.2 Keputusan release-impact (human 2026-11-06)

| # | Keputusan (sebagaimana tertulis) | Dampak ke existing customer | Status |
|---|---|---|---|
| RI-1 | Existing tenant `suspended` ~~dan `expired`~~: **terapkan aturan baru sekarang**. **Amandemen v0.12 (OQ-R2 CLOSED = (a), PM 2026-11-10, `../pm-decision-packet-2026-11-09.md` A1):** klausul "terapkan aturan baru sekarang" untuk `expired` di-strike; D-P5-1 satu-satunya aturan untuk `expired`; `expired` TIDAK direklasifikasi ke `suspended` (dua status tetap terpisah). Existing tenant `suspended` menjadi owner-only dan **wajib memilih paket lagi** (fresh start). **Klarifikasi PM 2026-11-09 (OQ-R1 CLOSED):** klausul "member langsung diblok login saat rollout" di-override oleh RI-4 — tidak ada forced logout saat rilis; member diblok pada perubahan status berikutnya. Fresh start **tidak menghapus utang**: invoice lama ikut ke invoice baru saat resubscribe. | **Customer action:** owner harus memilih paket dan berlangganan ulang. Member di tenant `suspended` **tidak di-logout saat rollout** (RI-4 governs, OQ-R1 CLOSED). Untuk `expired`: hanya D-P5-1, tanpa perilaku rollout tambahan (OQ-R2 CLOSED, PM 2026-11-10). | Keputusan. RI-1 member clause overridden RI-4 (2026-11-09). Klausul `expired` di-strike (OQ-R2, 2026-11-10) |
| RI-2 | Invoice overdue existing: **terapkan timing +14 baru**, dihitung dari **jatuh tempo SAAT INI** (current due date). | Invoice overdue existing yang saat rilis sudah melewati +14 dari jatuh tempo akan memenuhi kondisi `suspended` segera setelah rilis (konsekuensi langsung dari keputusan ini). Jumlah tenant terdampak belum diketahui (OQ-R4, DEFERRED — pre-release engineering task). | Keputusan. Dampak dicatat sebagai release-impact |
| RI-3 | Record existing dengan status `terminated`: **map ke `suspended`** (owner-only, fresh start; invoice belum dibayar tetap ada, PM 2026-11-09). | Sama seperti RI-1 untuk record tersebut. Keberadaan record `terminated` di data runtime belum diverifikasi (S3 §5; OQ-R4, DEFERRED — pre-release engineering task). | Keputusan. Dampak dicatat sebagai release-impact |
| RI-4 | Forced logout saat rilis: **TIDAK ADA**. Sesi existing tetap berjalan. Aturan owner-only untuk `suspended` berlaku **pada perubahan status berikutnya**, bukan saat rollout. | Tidak ada force-logout saat rilis. **GOVERNS (OQ-R1 CLOSED, PM 2026-11-09)** — RI-4 mengoverride klausul RI-1 soal member yang langsung diblok saat rollout; sesi existing member di tenant suspended tetap aktif dan diblok pada status change berikutnya. Aturan owner-only dan fresh-start RI-1 tetap berlaku; fresh start TIDAK menghapus utang (invoice lama ikut ke invoice baru). | Keputusan. GOVERNS. Konflik RI-1 diselesaikan (OQ-R1 CLOSED, 2026-11-09) |
| RI-5 | Pemberitahuan awal: beri tahu existing customer **via email dan in-app sebelum** timing grace dan suspend baru berlaku. | Customer menerima notifikasi sebelum perubahan timing. Copy RC-1 APPROVED PM 2026-11-10 (`../rc1-release-notice-final-pm.md` §8). Tanggal kirim dan nilai config belum ditentukan (OQ-R3, OPEN). | Keputusan. Release-comms item (§21.4) |
| RI-6 | **P1 session-lifecycle changes ship in their OWN release, separate from the subscription-gating release (OQ-12/OQ-16 CLOSED, PM 2026-11-09).** P1 (refresh-token hashing, reuse detection, the `expiresAt` unit fix, email normalization) forces a **one-time mass re-login for all users** — accepted, covered by release comms. The subscription-gating release (P5 / RI-1..RI-5) MUST NOT coincide with the P1 release, so RI-4's "no forced logout at rollout" promise stays true for the gating release. | Satu kali re-login semua user pada rilis P1 (diterima). Tidak ada forced logout pada rilis gating (RI-4 preserved). | Keputusan. Release-sequencing constraint. OQ-12/OQ-16 CLOSED. |

### 21.3 Open items (release impact)

OQ-R1 dan OQ-R2 CLOSED. OQ-R3 tetap OPEN. OQ-R4 DEFERRED ke pre-release engineering checklist (paragraf di bawah).

**OQ-R4 deferral (user ruling 2026-11-10; mirror TRD v0.21 §11.3).** Finalisasi PRD dan TRD TIDAK menunggu OQ-R4. OQ-R4 menanyakan berapa tenant existing yang tersentuh tiap aturan rollout RI-1 s.d. RI-3; OQ-R4 tidak menanyakan apa aturannya. Aturan RI-1..RI-6 sudah diputuskan di §21.2. Jumlah tenant dibutuhkan untuk release planning dan customer comms, bukan untuk finalisasi PRD atau TRD, dan membutuhkan production read access yang tidak tersedia di workspace saat ini. OQ-R4 pindah ke pre-release checklist, owner = engineering dengan production read access, dan MUST dijawab sebelum rilis subscription-gating ship. Bukan doc blocker.

| ID | Item | Owner | Status |
|---|---|---|---|
| ~~**OQ-R1**~~ **CLOSED** | **Owner-only enforcement untuk member di tenant `suspended` existing saat rilis.** | PM | **CLOSED (PM 2026-11-09): RI-4 governs** — tidak ada forced logout saat rollout; sesi existing member di tenant suspended tetap aktif dan diblok pada perubahan status berikutnya. Aturan owner-only dan fresh-start RI-1 tetap berlaku; fresh start tidak menghapus utang. |
| ~~**OQ-R2**~~ **CLOSED** | Expired: RI-1 menyebut aturan baru berlaku sekarang untuk expired, tetapi aturan expired sudah D-P5-1. Apakah ada perubahan expired existing selain D-P5-1? | PM | **CLOSED (PM 2026-11-10, `../pm-decision-packet-2026-11-09.md` A1) = (a):** D-P5-1 satu-satunya aturan untuk `expired` (owner login → halaman subscription; member force-logout; reaktivasi member saat bayar). Tidak ada perilaku rollout tambahan. Klausul "terapkan aturan baru sekarang" untuk `expired` di-strike dari RI-1. BUKAN reklasifikasi status: `expired` TIDAK dipindah ke `suspended`. |
| **OQ-R3** | Release comms: tanggal kirim notifikasi email & in-app, dan copy-nya. Tidak diisi di dokumen ini (tidak diasumsikan). **Update 2026-11-10:** copy RC-1 APPROVED (content only, `../rc1-release-notice-final-pm.md` §8). Yang tersisa = nilai config: tanggal rilis P1, tanggal rilis subscription-gating, lead days, send date, support contact — di-set saat jadwal deploy ditetapkan. | PM / product | **OPEN — PM decision pending** (nilai di-set saat schedule) |
| **OQ-R4** | Sizing dampak: jumlah tenant existing dengan status `overdue` (invoice lewat +14 dari jatuh tempo saat ini), `suspended`, `expired`, dan `terminated` (enum runtime belum diverifikasi) saat rilis. Dibutuhkan untuk menilai RI-1..RI-3 dan kebutuhan migrasi/komunikasi. **DEFERRED (user ruling 2026-11-10; mirror TRD v0.21 §11.3):** bukan blocker finalisasi PRD/TRD. OQ-R4 menjawab berapa tenant yang tersentuh tiap aturan rollout, bukan apa aturannya. Butuh production read access. Pindah ke pre-release checklist; MUST dijawab sebelum rilis subscription-gating ship. | PM / Eng | **DEFERRED — pre-release engineering task** |

### 21.4 Release comms

- **RC-1:** Email + in-app notice ke existing customer **sebelum** timing grace (+14) dan suspend (+14) baru berlaku. Owner: PM / product.
  - **Content APPROVED** oleh PM (Dany Christian) 2026-11-10 — copy only (`../rc1-release-notice-final-pm.md` §6, §8).
  - **Belum boleh dikirim** sampai semua nilai config di-set (tanggal rilis P1, tanggal rilis subscription-gating, send date, lead days, support contact) dan copy di-re-check terhadap TRD terbaru (GOV-1). Nilai config = OQ-R3, OPEN.

### 21.5 Section yang diubah pada revisi v0.10 (untuk review human)

- Revision History (tambah baris v0.10); header Version v0.9 → v0.10.
- §21 Release impact / rollout (baru; disisipkan sebelum Appendix A, tidak ada renumber section atau FR-ID).

### 21.6 Webhook release gates dan migrasi — jawaban PM 2026-11-10 (dicatat v0.12)

Sumber: `../pm-decision-packet-2026-11-09.md` (blok PM ANSWER B1, B2.a, B2.b, B3, C1). Gate G-1..G-3 berasal dari TRD §11.3 (F-4). Tidak ada gate yang sudah diimplementasi. Semua kartu implementasi hanya dibuka setelah GOV-1.

| ID | Item | Jawaban PM 2026-11-10 | Status |
|---|---|---|---|
| G-1 | `timingSafeEqual` + length check pada guard webhook pembayaran (panjang beda → 401, bukan 500) | **(a) Release blocker** untuk rilis subscription. Fix 401-bukan-500 termasuk G-1. Kartu implementasi backend (api-gateway) hanya setelah GOV-1. | Release blocker. Belum diimplementasi |
| G-2 (ownership) | Pemilik prosedur rotasi secret | **Shared:** Ops memegang secret per-env + koordinasi vendor; Backend menyediakan dukungan guard two-secret. | Diputuskan |
| G-2 (cutover) | Metode cutover rotasi secret | **(a) Two-secret window:** guard menerima secret lama + baru selama window rotasi. Butuh kartu backend guard setelah GOV-1. Coordinated cutover (b) DITOLAK untuk endpoint money-path. | Diputuskan. Kartu backend setelah GOV-1 |
| G-3 | IP allowlist APIBayar | **(c) Pending balasan vendor APIBayar.** Berlaku hanya bila APIBayar publish source IP tetap (lalu jadi kartu defense-in-depth, bukan pengganti G-1). **Bukan release blocker** dalam kedua kasus. | BLOCKED — pending vendor |
| OQ-17 | Tabel remap legacy package → tier baru | Policy tetap **LOCKED** (remap + grandfather, A-4). **Tabel BLOCKED** — tidak di-draft dan tidak ada mapping package yang dikarang. Blocked pada daftar legacy package dari runtime (OQ-S5-1, engineer code-tracing). Setelah itu PM memetakan tiap legacy package → tier baru (remap) atau grandfather (Custom snapshot). | Policy LOCKED. Tabel BLOCKED (OQ-S5-1) |

### 21.7 Open items — PM decision pending (per 2026-11-10)

Item ini TIDAK diputuskan di v0.12. Sumber pertanyaan: `../PM-DECISIONS-2026-11-10.md` §A–§B, kecuali dinyatakan lain.

| ID | Item | Catatan | Status |
|---|---|---|---|
| A1 | Freeze gate: tetap bypass GOV-1 (PRE-BRIEF) atau mulai Brief → Gate A → Freeze | PRD tetap Draft, PRE-BRIEF (GOV-1). | **OPEN — PM decision pending** |
| B1 | Konflik sumber reminder: H-3/H-0 (S3 FR-302 / A-8, ASSUMED) vs banner pre-expiry H-10 (P5-N6) | Tidak direkonsiliasi di sini. Copy RC-1 tidak memuat angka hari (`../rc1-release-notice-final-pm.md` §6 item 1). | **OPEN — PM decision pending** |
| B2 | Titik hitung batas email change (1 per 24 jam): hanya perubahan sukses atau tiap request; rolling 24 jam atau hari kalender | Default saat ini DERIVED, bukan ruling (TRD §6.10.2 / CHANGELOG-v0.18 D-1). Topik P7, dicatat di sini karena masuk RC-1. | **OPEN — PM decision pending** (default saat ini derived) |
| B3 | Waktu kebutuhan tabel remap OQ-17: sebelum freeze atau hanya sebelum rilis migrasi | Policy LOCKED; tabel BLOCKED (§21.6). | **OPEN — PM decision pending** |
| B4 | Owner penarikan daftar legacy package (OQ-S5-1) | Butuh production read access. | **OPEN — PM decision pending** |
| B5 | Ruling lead days: draft RC-1 menyebut `release_notice_lead_days` "fixed by PM ruling 2026-11-09", tetapi tidak ada changelog yang mencatatnya (`../pm-decision-packet-2026-11-09.md` §D, D-1) | Tidak dianggap closed. | **OPEN — PM to confirm whether a ruling exists** (PM decision pending) |
| OQ-R3 | Tanggal rilis, lead days, send date, support contact | Di-set saat schedule (§21.3, §21.4). | **OPEN — PM decision pending** |

## Appendix A — Open Questions (ASSUMED default, flag untuk koreksi PM)

> Preferensi user: pakai default engineering-pragmatic, flag tiap item.

| # | Item (sumber) | ASSUMED default | Status |
|---|---|---|---|
| A-1 | Naming paket final | **LOCKED (PM 2026-11-04) = Basic / Pro / Business / Custom** (sebelumnya Flow/Connect/Command) | ✅ RESOLVED |
| A-2 | Harga final (gambar 199/699/1.499k) | Pakai gambar | ASSUMED — blocker |
| A-3 | "2 member incl. owner?" | Member = di luar owner (owner tak dihitung quota AGENT) | ✅ RESOLVED — PM ruling 2026-11-09 (OQ-15): owner does not count toward quota; Basic = owner + 2 members |
| A-4 | Kebijakan migrasi ganti total | Remap by mapping tabel; grandfather via Custom untuk yang tak cocok | ✅ LOCKED remap + grandfather (PM 2026-11-06, = OQ-17); tag ASSUMED dihapus. Tabel remap **BLOCKED** pada OQ-S5-1 (PM 2026-11-10, §21.6); waktu kebutuhan tabel = B3, OPEN — PM decision pending |
| A-5 | Scope `PackagePricing` per-company (C-1) | Tambah field `ownerCompanyId` (+ `features[]` C-2) | **RESOLVED — code-verified BE v2.7.0: KEDUA field TIDAK ada di `package-pricing.schema.ts` → GAP (wajib dev). Re-cek prod-2.8.1.** |
| A-6 | Sisa token saat cancel/expire (OQ-7) | Token tetap bisa dipakai sampai habis (tidak refund, tidak hangus) | ASSUMED |
| A-7 | Auto-renewal (OQ-5) | Toggle VA auto-debit di atas invoice otomatis existing | ASSUMED |
| A-8 | Dunning/grace/suspend angka | reminder H-3/H-0, grace +14 (dari jatuh tempo), suspend +14 (dari jatuh tempo). Grace berakhir = suspend dimulai. Tidak ada +30. | +14 LOCKED (PM 2026-11-06); H-3/H-0 & grace ASSUMED. Konflik H-3/H-0 vs P5 banner H-10 = B1, OPEN — PM decision pending (§21.7) |
| A-9 | PPN token top-up (OQ-8) | Top-up token = taxable (nilai uang 1:1) | ASSUMED |
| ~~A-10~~ | ~~Timing downgrade SuperAdmin (F-08)~~ | — | **DIHAPUS 2026-11-06 (LOCKED PM): tidak ada downgrade (upgrade only)** |
| A-11 | Voucher × referral stacking (F-16) | Referral bukan voucher; koeksistensi dengan 1 voucher aktif | ASSUMED |
| A-12 | MUV reset timing | ASSUMED tgl 1 00:00 WIB (align broadcast F-11) | ASSUMED |
| A-13 (+ follow-up) | Definisi "unique visitor" MUV — **Rule A** (PM 2026-11-06); granularitas **per PLATFORM** (PM 2026-11-09): key = `platformId` (ObjectId ref koleksi `Platform`, di-resolve dari `channel.platform`), dijumlah lintas platform; satu orang di N platform = N; **2 akun WhatsApp tenant sama = 1**; dedup dalam satu platform; identity key = `sender.referenceId`. MENURUNKAN billed MUV vs per-channel. TRD §6.7.1b | **Rule A + per-platform** (PM 2026-11-06 / 2026-11-09) | ✅ RESOLVED |
| A-14 | Span-time prepay: upgrade/cancel di tengah komitmen 6/12 bln. | **RESOLVED (PM 2026-11-06)** — cancel mid-term: tanpa refund & tanpa kredit; akses sampai akhir periode berbayar, lalu tidak diperpanjang. Upgrade mid-term: prorata hanya sisa hari periode berjalan (engine proration existing). Downgrade: tidak ada (LOCKED). | RESOLVED (PM) |
| A-15 | Broadcast pricing (OQ-NEW-BC / MASTER `BC`): flat Rp 100/pesan vs kuota+overage | **LOCKED: flat Rp 100/pesan, tetap** (PM 2026-11-06) | ✅ RESOLVED |
| A-16 | Kuota MUV Basic 300 (OQ-NEW-MUVQ / MASTER `MUV-Q`): sama dengan free 300? | **LOCKED: 300 — intended, dikonfirmasi** (PM 2026-11-06) | ✅ CONFIRMED |

---

## Appendix B — Traceability (finding → FR)

| Finding | FR |
|---|---|
| Paket baru (assessment v1.1 §2) | FR-101..110 |
| Custom snapshot (§3.3 C-1..C-4, PKG-05) | FR-201..207 |
| F-01 race token | FR-401 |
| F-02 double-credit | FR-402 |
| F-03 dunning/grace/suspend | FR-302, FR-303, FR-307 |
| F-04 voucher arrears | FR-601 |
| F-05 free-month referral | FR-602 |
| F-06 feature-gate | FR-603, FR-203, FR-105 |
| F-07 cancel/expire/auto-renewal | FR-304, FR-305, FR-306 |
| F-08 downgrade timing | ~~A-10~~ — tertutup 2026-11-06 (downgrade dihapus; LOWER_PACKAGE_NOT_ALLOWED) |
| F-09 credit-note | FR-604 |
| F-10 PPN | FR-605 |
| F-11 quota reset | FR-606 |
| F-12 webhook HMAC | FR-403 |
| F-15 delivered status | FR-404 |
| Migrasi ganti total | FR-501..506 |

---

## Next Step (governance)

- Breakdown PRD induk ini → S1..S6 sub-PRD (dependency di "Breakdown Plan" atas).
- Jawab Appendix A blocker (harga, member-incl-owner, migrasi, naming) dengan PM Dany.
- Verify code: PKG-03 Open API gate di branch `prod-2.8.1`. (C-1/C-2 = **sudah di-verify v2.7.0: `ownerCompanyId` & `features[]` TIDAK ada → GAP dev**; re-cek saja apakah prod-2.8.1 sudah menambah keduanya.)
- Change Intake Brief → Reviewer Gate A → Freeze sebelum implementasi.
- Money-path (S4) bisa jalan paralel sebagai bug-fix P0 tanpa nunggu brief penuh.
