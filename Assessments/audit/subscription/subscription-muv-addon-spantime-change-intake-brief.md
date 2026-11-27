# Change Intake Brief: Subscription MUV + Add-on + Span-Time (Basic/Pro/Business)

> **Artifact Type:** Change Intake Brief (Phase 0, GOVERNED — money path)
> **Source Request:** User chat 2026-11-04 (12 butir) + folder `PRD/Auth/new-auth-flow/new-auth-flow`
> **Artifact Path:** `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md`
> **Version:** `v1.3`
> **Previous Version:** `v1.2` (arsip: `versions/subscription-muv-addon-spantime-change-intake-brief-v1.2.md`)
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Supporting Context:** `Memory/global-memory.md`, impact review `2026-11-04-muv-addon-spantime-change-intake.md`
> **Tanggal Intake:** 2026-11-04
> **Status:** Scoped — menunggu Reviewer Gate A (keputusan PM sudah LOCKED)

---

## 0. Ringkasan Update Brief
- Initial version. Lahir dari request subscription baru (MUV/add-on/span-time) yang **me-reverse** sebagian keputusan LOCK PM 2026-10-29.
- **5 keputusan konflik + 2 turunan sudah di-LOCK PM (2026-11-04)** — lihat §7. Scope dikunci.
- Routing: **PATCH + REWRITE sebagian** corpus `subscribtion-new/` + P4 + design-spec + canvas.
- **v1.1 (2026-11-18):** revisi PM — skema span-time 12 bln: bayar 11 → **bayar 10** (hemat 2 bulan). Scope & keputusan lain tidak berubah.
- **v1.2 (2026-11-19):** keputusan PM — (a) **MUV overage = Rp 200.000 / 1000 MUV** (sebelumnya Rp 300/visitor); (b) **kuota channel premium gratis per tier** (Basic 1 · Pro 2 · Business semua) menggantikan "WA Web + 1 semua tier" (FR-116/AC-16/A4 direvisi); pemilihan **opsional** (bisa ditunda ke halaman Langganan) dan **terkunci** setelah dipilih; (c) **WA API tidak ditawarkan di Basic (on hold)**; (d) halaman onboarding "Aktifkan Channel + Add-on" digabung menjadi satu halaman **Benefit & add-on**; (e) PPN = config global 0% (tidak ada perubahan PRD, hanya konfirmasi). Scope lain tidak berubah.
- **v1.3 (2026-11-19):** keputusan PM — (a) **grace period 14 hari** setelah endDate (mengganti 10 hari di P5/BE dan "+7" di S3 A-8); (b) setelah grace habis owner **bisa login tapi dipaksa ke pilih/perpanjang paket**; (c) **layar Perpanjang paket** (CTA banner H-10 / masa tenggang / halaman terkunci) menjadi bagian flow; (d) banner **masa tenggang** (menutup OQ-P5-2). Scope lain tidak berubah. **Dampak BE:** `SUBSCRIPTION_GRACE_PERIOD_DAYS` (`subscription.constant.ts:70`, `:103`) dan jadwal expiry/reminder harus ikut 14 hari.

---

## 1. Request Snapshot

**Request Summary:** Revisi model subscription: naming Basic/Pro/Business, metrik MUV (Monthly Unique Visitor) dengan overage charge, add-on channel & akun channel, span-time 1/6/12 bulan dengan diskon prabayar, dan flow add-on (onboarding + in-app).

**Business Problem:** Model komersial bergeser — butuh penagihan berbasis trafik pengunjung (MUV) + fleksibilitas add-on + komitmen prabayar (diskon 6/12 bulan).

**Target User / Role:** Owner tenant (pilih paket, beli add-on), Finance/Billing (MUV arrears + prepay), existing subscriber (menu add-on).

**Expected Outcome:** Katalog Basic/Pro/Business + MUV charge + add-on channel/akun + span-time prepay ter-definisi, flow add-on onboarding & in-app jalan, billing aman (arrears MUV, no double-charge).

**Urgency / Why Now:** Arah pricing bisnis (L4 — revenue model). Menyentuh money path → governed.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | **MIXED_REQUEST** (BEHAVIOR_CHANGE naming+span-time + NEW_FEATURE MUV/add-on channel) |
| Primary Domain | **Subscription / Billing (money path)** + Auth (P4 flow) |
| Request Shape | Change + Add |
| Initial Complexity Signal | **High** (money path, subsistem counter baru) |
| Needs Split? | **Yes** — pisah track: (A) catalog+naming config, (B) MUV counter+billing [money, berat], (C) add-on flow, (D) span-time prepay [money] |

### Classification Rationale
9 dari 12 butir ubah fondasi katalog + billing yang sudah di-lock. MUV counter + overage billing + span-time prepay = dev baru di jalur uang, bukan config. Pisah agar track money (B/D) bisa regresi billing terpisah dari naming (A).

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | `subscribtion-new/` S1-S6 + induk + 2 design-spec; `P4`, `P5` |
| PRD status | Existing (Draft v0.1 PRE-BRIEF) |
| PRD treatment candidate | **Patch** S4/S6/P4/design-spec + **Rewrite sebagian** S1 (katalog) + induk §2.3/§6 |

### 3.2 Implementation Status
| Surface | Finding | Evidence |
|---------|---------|----------|
| FE | Partial (canvas onboarding+in-app ada, add-on screen & MUV card belum) | `auth.pen` `WRIND`/`DKbNZ`/`BMIQW` |
| BE | Engine `package_pricing_rules` data-driven ada; **MUV type, add-on channel, counter, overage billing = GAP** | sub-PRD S1/S4 (BE v2.7.0, re-verify prod-2.8.1) |
| Runtime | Broadcast Rp 100/pesan existing; MUV tidak ada | canvas `BMIQW` + S4 |

### 3.3 Related Sources
- `Memory/global-memory.md`: canonical product rules (money path non-bypassable).
- Impact review: `Assessments/audit/subscription/2026-11-04-muv-addon-spantime-change-intake.md`.
- Corpus LOCK sebelumnya: assessment `2026-10-28-package-redesign-change-intake-review.md` v1.1.

---

## 4. Scope Boundary

### 4.1 In Scope
- Naming **Basic/Pro/Business** (+ Custom tetap) — ganti Flow/Connect/Command di corpus + canvas.
- **MUV**: kuota free 300 / Basic 300 / Pro 500 / Business 1000; overage **Rp 200/visitor**; sumber **semua channel**; model **post-paid arrears** (invoice periode berikut).
- **Add-on channel** (buka jenis saluran: IG/WA API/FB/Email/Widget) **Rp 300k** — **Basic & Pro saja**.
- **Add-on akun channel** (tambah >1 akun dalam 1 channel) **Rp 25k** — **semua tier**.
- **Add-on member** (existing, per tier 99/149/199k) — dimasukkan ke flow add-on.
- **Span-time** 1/6/12 bulan; 6 bln → bayar 5; 12 bln → bayar 10 (diskon prabayar; revisi PM 2026-11-18 — sebelumnya bayar 11).
- **Flow add-on**: onboarding (pilih paket → halaman **Benefit & add-on** → bayar) + in-app menu add-on (member & channel).
- **Kuota channel premium gratis (v1.2)**: Basic 1 · Pro 2 · Business semua; opsional; dipilih sekali, terkunci; peringatan saat klik bayar (S1 §11.2, FR-116/117/119).
- **Grace 14 hari + banner masa tenggang + layar Perpanjang paket + lock pasca-grace (v1.3)**: P5-N13/N14, P4-N15, S3 FR-309/310.

### 4.2 Out of Scope
- Harga base paket berubah — **TETAP 199/699/1.499k** (locked).
- Model broadcast Rp 100/pesan — **TETAP** (MUV = entity terpisah, bukan pengganti).
- Custom package model (S2) — tidak berubah.
- Payment gateway (APIBayar) in-house.

### 4.3 Protected Existing Behavior
- Broadcast Rp 100/pesan (MUV berdampingan, tidak mengganti).
- Money-path invariant S4 (saldo ≥ 0, idempotent, HMAC) — MUV overage harus patuh.
- Migrasi existing subscriber (S5) — no putus akses saat remap naming/model.
- Zero perf (NFR-001) — MUV counter tidak DB-hit per request di hot path.
- Harga base 199/699/1.499k.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Yes** | `PackagePricing`/`PackageRulePrice` (+MUV type, +add-on channel/akun); subscription span-time |
| RBAC / visibility / assignment | No | pilih paket/add-on = owner (existing perm) |
| API / webhook / socket / queue / cron | **Yes** | MUV counter (cron reset bulanan), overage billing processor, arrears invoice line-item |
| SLA / reporting / export | **Yes** | MUV usage di overview + invoice; statistic export |
| Migration / rollback / feature flag | **Yes** | naming remap + add-on/MUV seed; span-time prepay affect renewal/proration |
| Existing regression scope | **Yes** | proration × span-time, broadcast charge, voucher/PPN × add-on & MUV |

### Early Blast-Radius Notes
- **Track B (MUV)** = subsistem counter unique-visitor semua channel + overage arrears billing = paling berat, money path.
- **Track D (span-time)** = proration & renewal engine harus handle prabayar multi-bulan (5/10) + PPN atas net.
- Naming (A) = config/seed + canvas text, paling ringan.
- Add-on (C) = quota type baru (channel/akun) + 2 surface flow (onboarding + in-app).

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | **SPLIT_REQUEST** → `ROUTE_PATCH_EXISTING_PRD` (A/C) + `ROUTE_REWRITE_EXISTING_PRD` (S1 katalog) + money-path track (B/D) |
| Recommended Next Rules | `core/requirements.md`, `core/analysis-and-risk.md`, `core/test-design.md` |
| Recommended Next Artifact | Revisi S1 (katalog) + patch S4/S6/P4/design-spec, naik versi; sinkron canvas |
| Can Proceed to PRD? | **Yes** (keputusan konflik sudah LOCKED) — setelah Reviewer Gate A |

### Routing Rationale
Keputusan konflik LOCK sudah ditutup PM (§7). Engine subscription data-driven → naming & add-on sebagian config; MUV + span-time prepay butuh dev baru → masuk money-path track dengan regresi billing wajib. Code-verify schema di `prod-2.8.1` sebelum klaim config-vs-dev final.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Decision | Blocking? | Owner |
|----|----------------|----------|-----------|-------|
| OQ-01 | Naming Basic/Pro/Business vs lock lama | **LOCKED: Basic/Pro/Business ganti Flow/Connect/Command; Custom tetap** | ~~Yes~~ closed | PM |
| OQ-02 | MUV vs broadcast | **LOCKED: entity berbeda — MUV berdampingan, broadcast Rp 100/pesan tetap** | ~~Yes~~ closed | PM |
| OQ-03 | Harga base | **LOCKED: tetap 199/699/1.499k** | ~~Yes~~ closed | PM |
| OQ-04 | Add-on channel vs akun | **LOCKED: channel Rp 300k = buka jenis saluran (IG/WA API/FB/Email/Widget); akun Rp 25k = tambah >1 akun dalam 1 channel** | ~~Yes~~ closed | PM |
| OQ-05 | Sumber MUV | **LOCKED: semua channel** | ~~Yes~~ closed | PM |
| OQ-06 | MUV overage penagihan | **LOCKED: post-paid pay-as-you-go (arrears, invoice periode berikut)** | ~~Yes~~ closed | PM |
| OQ-07 | Add-on channel cakupan tier | **LOCKED: Basic & Pro saja (add-on channel); akun channel semua tier** | ~~Yes~~ closed | PM |
| OQ-08 | MUV reset kapan | ASSUMED tgl 1 00:00 WIB (align broadcast F-11) | No | PM verify |
| OQ-09 | Definisi "unique visitor" (per channel-identity? per periode? dedup lintas channel?) | **OPEN** — butuh Eng/PM; menentuk counter engine | **Yes** | PM + Eng |
| OQ-10 | PPN atas harga penuh atau net (span-time prepay + add-on + MUV) | ASSUMED PPN atas net; MUV arrears taxable | No | Finance |
| OQ-11 | Span-time prepay: upgrade/downgrade/cancel di tengah komitmen 6/12 bln | **OPEN** — proration & refund policy | **Yes** | PM |
| OQ-12 | Business tier: add-on akun channel saja (channel sudah unlimited)? | ASSUMED ya | No | PM |
| OQ-13 | Format MUV overage "Rp 200.000 / 1000 MUV": **linear per visitor** (Rp 200 × selisih) atau **per blok 1000 dibulatkan ke atas**? | **ASSUMED linear (Rp 200/visitor)** — PM konfirmasi sebelum Gate A | Yes (money) | PM |
| OQ-14 | WA API di Basic: **ON HOLD** (tidak ditawarkan gratis maupun add-on). Kapan dibuka & dengan harga berapa? | **LOCKED sementara: hold (PM 2026-11-19)**; dibuka lewat config, tanpa ubah PRD struktur | No | PM |
| OQ-15 | Kuota channel gratis opsional & terkunci: bila owner **tidak pernah memilih**, apakah kuota kedaluwarsa/hangus saat renewal, atau tetap tersedia selama paket aktif? | **ASSUMED tetap tersedia selama paket aktif** — PM konfirmasi | No | PM |
| OQ-16 | **Perpanjangan menumpuk** di ujung masa aktif (endDate + durasi, sisa hari tidak hangus; saat expired dihitung dari hari ini) atau reset dari tanggal bayar? | **ASSUMED menumpuk** — PM konfirmasi | Yes (money) | PM |
| OQ-17 | Hari yang terpakai di masa tenggang: **gratis (tidak ditagih)** dan tidak menambah masa aktif baru? | **ASSUMED gratis** — PM konfirmasi | Yes (money) | PM |
| OQ-18 | Status pasca-grace: P5 menyebut **EXPIRED**, S3 menyebut **suspended** (state terpisah dari `expired` manual SuperAdmin). Disatukan jadi satu istilah? | **ASSUMED setara untuk gating** (non-ACTIVE → route-lock); penamaan final = Eng | No | PM + Eng |

> **Catatan:** OQ-09 & OQ-11 masih blocking untuk track B & D (money). Track A (naming) & C (add-on member/akun flow) bisa jalan duluan.

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM (Dany Christian) | Scope lock | **Aligned** | 7 keputusan LOCKED 2026-11-04 |
| Stakeholder / Business | MUV pricing intent | Pending | OQ-09 definisi visitor |
| Eng Lead (Naftal Yunior) | MUV counter + billing feasibility | **Pending** | code-verify schema prod-2.8.1; OQ-09/OQ-11 |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | Reuse |
|---------------------|------|-------|
| PRD (S1 katalog) | `subscribtion-new/S1-package-catalog.md` | naming, quota+MUV, add-on channel/akun, span-time |
| PRD (S4 money) | `subscribtion-new/S4-money-path.md` | MUV overage invariant (arrears) |
| PRD (S6 billing) | `subscribtion-new/S6-billing-contract.md` | MUV arrears line-item, prepay discount, PPN, quota reset |
| PRD (P4 flow) | `P4-subscribe-payment-pending.md` | naming, add-on offer step, span-time picker |
| Design-spec | `design-spec/*` + `subscribtion-new/design-spec-subscription-inapp.md` | pricing cards, add-on screens, MUV usage |
| QA / Test plan | `test-plan/00-test-scenario-plan.md` | MUV charge, add-on, prepay coverage |
| Canvas | `auth.pen` `WRIND`/`DKbNZ`/`BMIQW`/`RHLV9` + add-on/MUV screens | naming + new surfaces |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-04 | Initial brief; 7 keputusan konflik LOCK ditutup PM | Analyst |
| 2026-11-19 | Revisi PM (v1.3): grace 14 hari; pasca-grace owner login tapi dipaksa pilih/perpanjang paket; layar Perpanjang paket; banner masa tenggang. PRD terdampak: P5 v0.2, S3 v0.2, P4 v0.4, induk v0.4, design-spec v1.4 / in-app v1.5, index v0.4, test-plan v0.4, matrix v0.3 | PM (Dany Christian) |
| 2026-11-19 | Revisi PM: MUV overage Rp 200.000/1000 MUV; kuota channel premium gratis per tier (Basic 1 / Pro 2 / Business semua), opsional + terkunci + peringatan saat bayar; WA API Basic hold; Benefit & add-on jadi satu halaman; PPN tetap config 0%. PRD terdampak: S1 v0.4, PRD induk v0.3, S4 v0.3, S6 v0.3, P4 v0.3, design-spec v1.3 / in-app v1.4, index v0.3, test-plan v0.3 | PM (Dany Christian) |
| 2026-11-18 | Revisi PM: span-time 12 bln bayar 11 → bayar 10 (hemat 2 bulan); FR-115 & turunan (S1/S6/P4/design-spec/test-plan/TRD) disesuaikan | PM (Dany Christian) |
