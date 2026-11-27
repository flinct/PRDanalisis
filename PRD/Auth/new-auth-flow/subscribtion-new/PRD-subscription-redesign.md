# PRD — Subscription Redesign (Paket Baru + Custom Snapshot + Lifecycle + Money-Path Fix + Migrasi)

> **PRD Mode:** Full (induk subscription — parent S1–S6; **BUKAN** induk auth flow) | **Domain:** Subscription / Billing (money path)
> **Scope "induk":** parent dari sub-PRD subscription **S1–S6** saja. Induk/atasan suite auth = `../00-index-dependency-map.md` (P1–P7). Relasi ke auth: PRD ini = **sumber kanonik**, P4/P5/P6 = **consumer** (lihat §20).
> **Owner:** PM: Dany Christian | **Engineering Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md`
> **Version:** `v0.4` (Draft — PRE-FREEZE) | **Previous:** v0.3 | **Tanggal:** 2026-11-19 | **Status:** Draft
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
| **S2** | Custom Package (snapshot per-company) | `S2-custom-package.md` | §7 FR-200s (snapshot, feature flag, provisioning sales/SuperAdmin) | S1 |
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
| v0.3 | 2026-11-19 | Analyst | MUV overage → Rp 200.000/1000 MUV. Kuota channel premium gratis per tier (Basic 1 / Pro 2 / Business semua), opsional + terkunci (FR-116/117/119 di S1 v0.4). WA API Basic on hold. Brief v1.2. |
| v0.4 | 2026-11-19 | Analyst | Grace period 14 hari (config); pasca-grace owner login tapi dipaksa pilih/perpanjang paket; layar Perpanjang paket; banner masa tenggang (S3 v0.2 FR-309/310, P5 v0.2, P4 v0.4). Brief v1.3. |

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
- **US-003 (Sales/SuperAdmin — provision Custom).** Given company X butuh paket khusus, When sales/SuperAdmin provision Custom (snapshot paket dasar + set feature flag), Then company X punya record `PackagePricing` custom ber-identifier unik yang hanya berlaku untuk X.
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
| FR-103 | **Basic** MUST membatasi komposisi channel: **1 WA Web + 1 channel premium gratis** bebas pilih dari {Widget, Email, IG, Messenger} (opsional, terkunci; detail S1 FR-116/117). WA API tidak tersedia di Basic (on hold). | **Dev (PKG-01)** |
| FR-104 | WA Business API MUST di-gate: **Basic OFF, Pro/Business ON**. | Config + gate |
| FR-105 | Open API & webhook MUST di-gate **Business-only**. | **Dev (PKG-03/F-06 resolver)** |
| FR-106 | Screenshot→internal-app MUST **Business-only** (depend FR-105). | **Dev (PKG-04)** |
| FR-107 | Add-on member MUST berharga per tier: 99k/149k/199k per member/bln. | Config (`isAddon`) |
| FR-108 | Broadcast WA Web MUST di-charge Rp 100/pesan; WA API harga Meta (no upscale). | Config (`Platform.billing.perBroadcast`) |
| FR-109 | Paket lama MUST di-`isActive:false` (deprecate) — tidak muncul di katalog self-serve. | Config + migrasi |
| FR-110 | Urutan tier (`LOWER_PACKAGE_NOT_ALLOWED`) MUST konsisten dengan harga (199<699<1.499). | Config |

### 6.1 Functional Requirements — MUV + Add-on + Span-Time (FR-111..115, LOCKED PM 2026-11-04, money path)

> Perubahan 2026-11-04. Detail + AC di S1 v0.2 (FR-111..115). Broadcast Rp 100/pesan (FR-108) **TETAP** — MUV = entity terpisah.

| ID | Requirement | Config/Dev |
|---|---|---|
| FR-111 | **MUV overage**: Rp 200 × (MUV aktual − kuota) bila MUV > kuota tier. Model **post-paid arrears** (masuk invoice periode berikut, BUKAN wallet pre-paid). Kuota MUV: free 300 / Basic 300 / Pro 500 / Business 1000. | **Dev — money path** |
| FR-112 | **MUV counter**: unique visitor per tenant per bulan dari **semua channel**; reset tgl 1 00:00 WIB (A-12). Definisi "unique visitor" (dedup lintas channel) = **A-13 OPEN**. | **Dev — counter engine (zero-perf, async)** |
| FR-113 | **Add-on channel** (buka jenis saluran IG/WA API/FB/Email/Widget) Rp 300k — hanya **Basic & Pro**. | **Dev + Config** |
| FR-114 | **Add-on akun channel** (tambah >1 akun dalam 1 channel) Rp 25k — **semua tier**. | **Dev + Config** |
| FR-115 | **Span-time** 1/6/12 bulan; 6 bln dibayar 5; 12 bln dibayar 10 (diskon prabayar atas harga base). Subscribe + renewal. | **Dev — prepay discount + proration × span-time (money path) + Config** |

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
| FR-207 | Provisioning Custom MUST hanya oleh Sales/SuperAdmin (bukan self-serve). | Dev + permission |

## 8. Functional Requirements — S3 Lifecycle (FR-300)

> Menutup F-03, F-07. State machine = sumber kebenaran (jadikan PRD sumber, bukan feature-list).

| ID | Requirement |
|---|---|
| FR-301 | Subscription MUST punya status enum eksplisit: `inactive → active → {past_due → suspended}` + `downgrade_scheduled`, `cancelled`, `expired`. (`terminated` DI-HOLD — tidak masuk scope sekarang; lihat S3 §11.) |
| FR-302 | Invoice overdue MUST memicu dunning schedule (reminder H-3/H-0) → `past_due` → **grace 14 hari (fitur aktif)** → `suspended`. **Berhenti di `suspended`** (state akhir aktif); transisi `→ terminated` DI-HOLD. Angka = Appendix A (A-8 direvisi v0.4). |
| FR-303 | `suspended` MUST memblokir fitur produk; owner hanya boleh akses halaman bayar + logout (align P5 subscription-gating route-lock). |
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
| FR-502 | Mapping default: paket lama → tier baru terdekat (tabel mapping = Appendix A, ASSUMED). |
| FR-503 | Subscriber yang tak cocok tier baru MUST di-grandfather sebagai **Custom snapshot per-company** (reuse S2). |
| FR-504 | Migrasi MUST NOT memutus akses tenant aktif (protected behavior) — remap tanpa lock/downgrade mendadak. |
| FR-505 | Over-quota pasca-migrasi (mis. channel existing > quota tier baru) MUST di-reconcile sesuai kebijakan (grace untuk kurangi, atau grandfather quota). Appendix A OQ-6. |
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

| Aksi | Owner | Admin | Agent | Sales/SuperAdmin |
|---|---|---|---|---|
| Pilih / upgrade paket | ✅ | ❌ | ❌ | ✅ (atas nama) |
| Cancel subscription | ✅ | ❌ | ❌ | ✅ |
| Provision Custom (snapshot+flag) | ❌ | ❌ | ❌ | ✅ |
| Manual-expire / suspend / reactivate | ❌ | ❌ | ❌ | ✅ |
| Set feature flag Custom | ❌ | ❌ | ❌ | ✅ |
| Lihat invoice/usage | ✅ | ✅ (read) | ❌ | ✅ |

---

## 13. State Transition — Subscription

```
inactive ──(invoice pertama lunas)──► active
active ──(downgrade request)──► downgrade_scheduled ──(tgl 1)──► active (level baru)
active ──(cancel)──► cancelled (efektif akhir periode)
active ──(invoice overdue)──► past_due ──(grace habis)──► suspended   [state akhir aktif; terminate DI-HOLD]
past_due/suspended ──(bayar)──► active
active ──(SuperAdmin manual-expire)──► expired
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
| EH-005 | Migrasi over-quota | Reconcile sesuai kebijakan, log, notifikasi owner (FR-505) |
| EH-006 | Provision Custom company yang sudah custom | Tolak duplikat / update record existing (bukan buat kedua) |

---

## 15. Edge Cases

| ID | Kasus | Penanganan |
|---|---|---|
| EC-001 | Broadcast "sent" tanpa delivery receipt | Tabel per-channel tentukan deduct/no (FR-404) |
| EC-002 | Voucher aktif + referral free-month bersamaan | Referral ≠ voucher; koeksistensi (F-16 Appendix A) |
| EC-003 | Downgrade SuperAdmin tengah periode | Efektif tgl 1 (FR-013 lama) atau segera + kredit prorata (Appendix A) |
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
- MUV (metrik unique-visitor, overage arrears), add-on channel/akun, span-time prepay = perubahan money path 2026-11-04 (lihat §6.1) — track terpisah, OPEN A-13/A-14.
- Delta BE `v2.7.0` → `prod-2.8.1` belum ditinjau untuk subscription — PKG-03/C-1 wajib re-verify.
- APIBayar inquiry endpoint belum terkonfirmasi (lihat P4 subscribe pending gap).

## 19. Future Considerations (deferred — bukan limitation)

- Trial / free tier (keputusan produk).
- Day-pass pattern untuk agent musiman (benchmark Freshdesk).
- Self-serve Custom (saat ini sales-gated).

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

## Appendix A — Open Questions (ASSUMED default, flag untuk koreksi PM)

> Preferensi user: pakai default engineering-pragmatic, flag tiap item.

| # | Item (sumber) | ASSUMED default | Status |
|---|---|---|---|
| A-1 | Naming paket final | **LOCKED (PM 2026-11-04) = Basic / Pro / Business / Custom** (sebelumnya Flow/Connect/Command) | ✅ RESOLVED |
| A-2 | Harga final (gambar 199/699/1.499k) | Pakai gambar | ASSUMED — blocker |
| A-3 | "2 member incl. owner?" | Member = di luar owner (owner tak dihitung quota AGENT) | ASSUMED — blocker |
| A-4 | Kebijakan migrasi ganti total | Remap by mapping tabel; grandfather via Custom untuk yang tak cocok | ASSUMED — blocker |
| A-5 | Scope `PackagePricing` per-company (C-1) | Tambah field `ownerCompanyId` (+ `features[]` C-2) | **RESOLVED — code-verified BE v2.7.0: KEDUA field TIDAK ada di `package-pricing.schema.ts` → GAP (wajib dev). Re-cek prod-2.8.1.** |
| A-6 | Sisa token saat cancel/expire (OQ-7) | Token tetap bisa dipakai sampai habis (tidak refund, tidak hangus) | ASSUMED |
| A-7 | Auto-renewal (OQ-5) | Toggle VA auto-debit di atas invoice otomatis existing | ASSUMED |
| A-8 | Dunning/grace/suspend angka (**direvisi v0.4**) | reminder H-3/H-0, **grace 14 hari (config)**, suspend/lock di +14 (terminate +30 DI-HOLD) | LOCKED (PM 2026-11-19) |
| A-9 | PPN token top-up (OQ-8) | Top-up token = taxable (nilai uang 1:1) | ASSUMED |
| A-10 | Timing downgrade SuperAdmin (F-08) | Efektif tgl 1 (FR-013); suspend untuk kasus abuse | ASSUMED |
| A-11 | Voucher × referral stacking (F-16) | Referral bukan voucher; koeksistensi dengan 1 voucher aktif | ASSUMED |
| A-12 | MUV reset timing | ASSUMED tgl 1 00:00 WIB (align broadcast F-11) | ASSUMED |
| A-13 | Definisi "unique visitor" MUV (dedup lintas channel, per identity/periode) | **OPEN — blocker track MUV** | OPEN (PM+Eng) |
| A-14 | Span-time prepay: upgrade/downgrade/cancel di tengah komitmen 6/12 bln | **OPEN — blocker track span-time** | OPEN (PM) |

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
| F-08 downgrade timing | A-10 |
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
