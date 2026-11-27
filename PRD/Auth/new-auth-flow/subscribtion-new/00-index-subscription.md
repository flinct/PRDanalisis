# PRD Subscription Redesign — Index + Breakdown (S1-S6)

> **Artifact Type:** Sub-PRD suite index + dependency map
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/00-index-subscription.md`
> **Version:** `v0.4` | **Previous:** v0.3 | **Tanggal:** 2026-11-19 | **Status:** Draft (PRE-FREEZE)
> **PRD induk:** `PRD-subscription-redesign.md` (sumber FR lengkap; sub-PRD ini pecahannya per workstream).

---

## ⚠️ Governance Notice
Semua sub-PRD = **PRE-BRIEF** (bypass `change_intake_brief`/`reviewer_gates`/`requirement_package_freeze` — user 2026-10-29). Subscription = **money path**: regresi billing wajib sebelum ship. Wajib Brief → Gate A → Freeze sebelum implementasi.

**Naming LOCKED (PM 2026-11-04):** Basic (199k) · Pro (699k) · Business (1.499k) · Custom (sales). Sebelumnya Flow/Connect/Command.

**Perubahan 2026-11-04 (money path):** +MUV (kuota 300/500/1000, overage Rp 200/visitor post-paid arrears, sumber semua channel), +add-on channel (Rp 300k Basic&Pro) & akun channel (Rp 25k semua tier), +span-time 1/6/12 bln (6→bayar 5, 12→bayar 10). Broadcast Rp 100/pesan **TETAP** (entity terpisah). Brief: `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md`.

**Perubahan 2026-11-19:** MUV overage → Rp 200.000 / 1000 MUV; kuota channel premium gratis per tier (Basic 1 / Pro 2 / Business semua), opsional + terkunci (S1 v0.4 FR-116/117/119); WA API Basic on hold; onboarding Benefit & add-on jadi satu halaman. Brief v1.2.

**Perubahan 2026-11-19 (Brief v1.3):** grace period **14 hari** (config; S3 FR-309, A-8) menggantikan 10/+7; pasca-grace owner login tapi dipaksa pilih/perpanjang paket (P5-N14); layar **Perpanjang paket** (P4-N15, S3 FR-310); banner masa tenggang (P5-N13).

**Design (in-app):** `design-spec-subscription-inapp.md` (v1.1, sinkron canvas 2026-10-30) — **6 screen pen ada**: Subscription Page overview `BMIQW` · Manage Paket grid `RHLV9` · Wallet & Top Up (modal popup) `XwnuQ` · Custom Provisioning `b7uvTJ` · Cancel `d7A0o` · Proration `wG7SQ`. **Hilang vs v1.0:** Upgrade/Downgrade (di-superseded grid `RHLV9`), Invoice & Billing, Dunning/Suspend — kandidat rebuild. Surface onboarding (pilih paket/bayar) ada di `../design-spec/auth-subscription-design-spec.md`.

---

## 1. Daftar Sub-PRD

| Sub | File | Fokus | FR | Prioritas | Depend |
|---|---|---|---|---|---|
| **S1** | `S1-package-catalog.md` | 3 paket baru (Basic/Pro/Business) + deprecate lama | FR-100 | HIGH (fondasi) | — |
| **S2** | `S2-custom-package.md` | Custom = snapshot per-company + feature flag | FR-200 | HIGH | S1 |
| **S3** | `S3-lifecycle.md` | State machine + cancel/expire/auto-renewal/dunning/grace/suspend | FR-300 | HIGH | S1 |
| **S4** | `S4-money-path.md` | F-01 token reservation · F-02 idempotency · F-12 HMAC | FR-400 | **P0 (parallel-safe)** | — |
| **S5** | `S5-migration.md` | Ganti total: remap/grandfather existing subscriber + reconcile | FR-500 | HIGH (prasyarat rilis) | S1, S2 |
| **S6** | `S6-billing-contract.md` | F-04 arrears-voucher · F-05 free-month · F-06 feature-gate · F-09 credit-note · F-10 PPN · F-11 quota-reset | FR-600 | MEDIUM | S1, S3 |

---

## 2. Dependency Map

```mermaid
flowchart TD
    S4["S4 Money-Path (P0)"]
    S1["S1 Package Catalog"]
    S2["S2 Custom Package"]
    S3["S3 Lifecycle"]
    S5["S5 Migration"]
    S6["S6 Billing Contract"]

    S1 --> S2
    S1 --> S3
    S1 --> S5
    S2 --> S5
    S1 --> S6
    S3 --> S6

    classDef p0 fill:#fdd,stroke:#c00,color:#000;
    class S4 p0
```

### 2.1 Urutan eksekusi rekomendasi

| # | Batch | Sub | Alasan |
|---|---|---|---|
| 1 | **Money-path P0** | S4 | Parallel-safe, bug uang aktif (F-01/F-02), tak nunggu brief penuh |
| 2 | **Fondasi katalog** | S1 | Semua sub lain depend; feature-gate resolver (F-06) lahir di sini |
| 3 | **Custom + Lifecycle** | S2, S3 | Setelah katalog; S2 reuse resolver S1, S3 reuse route-lock P5 |
| 4 | **Migration** | S5 | Setelah S1+S2 siap (grandfather pakai Custom snapshot) |
| 5 | **Contract fixes** | S6 | Setelah S1+S3; kontrak antar-PRD (voucher/referral) |

---

## 3. Relasi ke Auth Suite (consumer)

| Auth phase | Konsumsi dari |
|---|---|
| **P4** subscribe | S1 (katalog paket) + S2 (Custom) |
| **P5** gating | S3 (state machine/status) |
| **P6** custom KYB | S2 (model Custom snapshot) |

> PRD subscription = **sumber kanonik**; auth suite = consumer. Lihat `PRD-subscription-redesign.md` §20 + `../00-index-dependency-map.md` row SUB.

---

## 4. Feature-gate resolver (shared, jangan dibangun 3×)

F-06 (feature-gate per tier) = **C-2 Custom flag** = **PKG-03 Open API gate** = satu mekanisme `plan → features[]` + resolver `entitlement ∩ owner-ceiling ∩ role`. Lahir di **S1 (FR-603)**, dikonsumsi S2 (Custom flag) & S6. Jangan implementasi terpisah. **Catatan code-verified (v2.7.0): `features[]` BELUM ada di `PackagePricing` schema → mekanisme ini = GAP dev baru, bukan sekadar config.**

---

## 5. Open Questions (konsolidasi, dari induk Appendix A)

| ID | Sub | Pertanyaan | Default/Status |
|---|---|---|---|
| A-1 | S1 | Naming | ✅ LOCKED Basic/Pro/Business/Custom |
| A-2 | S1 | Harga final | ASSUMED pakai gambar (blocker) |
| A-3 | S1 | Member incl. owner? | ASSUMED di luar owner (blocker) |
| A-4 | S5 | Kebijakan migrasi | ASSUMED remap+grandfather (blocker) |
| A-5 | S2 | Scope `PackagePricing` per-company | **RESOLVED code-verified v2.7.0: `ownerCompanyId` + `features[]` TIDAK ada → GAP dev (C-1/C-2); re-cek prod-2.8.1** |
| A-6 | S3 | Sisa token saat cancel | ASSUMED tetap pakai sampai habis |
| A-7 | S3 | Auto-renewal | ASSUMED toggle VA auto-debit |
| A-8 | S3 | Angka dunning/grace/suspend | ASSUMED H-3/+7/+14/+30 |
| A-9 | S6 | PPN token top-up | ASSUMED taxable |
