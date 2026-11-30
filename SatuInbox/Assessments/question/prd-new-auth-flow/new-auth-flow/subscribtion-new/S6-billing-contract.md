# Sub-PRD S6 — Billing Contract Fixes (Voucher/Referral/Feature-Gate/PPN/Credit-Note/Quota-Reset)

> **Phase:** S6 dari 6 | **Mode:** Standard | **Prioritas:** MEDIUM  
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S6-billing-contract.md`  
> **Version:** `v0.4` (Draft — PRE-FREEZE) | **Previous:** v0.3 | **Tanggal:** 2026-11-09  
> **Changelog:** v0.4 (2026-11-09) — Sync TRD→PRD: OQ-S6-5 detail RESOLVED (PM 2026-11-09) — voucher tidak pernah mengurangi arrears. v0.3 (2026-11-06) — PM: OQ-S6-5 RESOLVED — LOCKED urutan assembly invoice (§8)  
> **Source:** `PRD-subscription-redesign.md` §11 (FR-600) · findings F-04, F-05, F-06, F-09, F-10, F-11, F-16  
> **Addendum ke:** `PRD/Subscription/PRD Billing Voucher Engine.md`, `PRD Billing - Referral Subscription Program.md`, `PRD Prepaid Billing and Subscription.md`  
> **Depend:** S1 (feature-gate resolver FR-120) + S3 (lifecycle/grace)

---

## ⚠️ Governance Notice

PRE-BRIEF. Money path. Memperbaiki kontrak antar-PRD yang kontradiktif (F-04/F-05) + gap pajak/kuota/credit (F-09/F-10/F-11).

## 0. Ringkasan

PRD billing lama saling kontradiksi: voucher "current period invoice" vs model **arrears** (F-04); referral "free month" vs subscription tanpa end-date (F-05). Plus gap: feature-gate per tier (F-06), credit-note (F-09), definisi PPN (F-10), aturan quota-reset (F-11), voucher×referral stacking (F-16). S6 kunci satu model konsisten.

---

## 1. Tujuan & Non-Tujuan

**Tujuan:** kunci model arrears untuk voucher; free-month sebagai line-item kredit; feature-gate resolver; credit-note; tabel PPN; aturan quota-reset resmi; stacking voucher×referral.

**Non-tujuan:** katalog (S1), lifecycle state (S3) — S6 fokus kontrak billing/invoice.

---

## 2. Functional Requirements

| ID | Requirement | Finding |
|---|---|---|
| FR-601 | Kunci model **arrears**: voucher "current period" MUST merujuk draft/kalkulasi periode berjalan, bukan invoice yang belum ada. Hapus/ubah EC-020 Voucher. | F-04 |
| FR-602 | Referral "free month" MUST = line-item kredit invoice ber-periode (reuse mekanisme voucher FR-037/038), bukan manipulasi end-date yang tak ada. | F-05 |
| FR-603 | Feature-gate per paket MUST pakai resolver `plan → features[]` (= S1 FR-120) `entitlement ∩ owner-ceiling ∩ role`, enforce server-side. | F-06 |
| FR-604 | Koreksi finansial MUST punya jalur **credit-note** (negative line-item, guard non-negative total). | F-09 |
| FR-605 | PPN MUST punya tabel `line-item → taxable Y/N` + aturan PPN × diskon voucher. Token top-up taxable (A-9). | F-10 |
| FR-606 | Quota reset MUST jadi aturan resmi PRD: BROADCAST **dan MUV** reset 00:00 WIB tgl 1; CHANNEL/AGENT carry-over. | F-11 + MUV |
| FR-607 | Voucher × referral stacking: referral **bukan** voucher; dapat koeksistensi dengan 1 voucher aktif. | F-16 |
| FR-608 | **MUV overage line-item (arrears)** MUST muncul di invoice periode berikut = Rp 300 × (MUV − kuota); taxable PPN (nilai uang). Reset counter tgl 1 00:00 WIB. | MUV (Brief 2026-11-04) |
| FR-609 | **Span-time prepay discount** MUST diekspresikan sebagai harga efektif: 6 bln = 5 × base, 12 bln = 10 × base. PPN atas **net** (setelah diskon prabayar). Berlaku subscribe + renewal. | Span-time (Brief 2026-11-04) |
| FR-610 | **Add-on billing**: member (99/149/199k per tier), channel (Rp 300k, Basic&Pro), akun channel (Rp 25k, semua tier) MUST jadi line-item ber-periode + taxable PPN. | Add-on (Brief 2026-11-04) |

---

## 3. Acceptance Criteria

- **AC-1** Redeem voucher diskon tgl 10 → diskon diterapkan ke **draft periode berjalan**, bukan invoice periode lalu. (F-04)
- **AC-2** Grant referral free-month → invoice bulan target = Rp 0 untuk base plan (addon tetap), ledger tercatat, no duplikasi saat retry. (F-05)
- **AC-3** Tenant tier rendah panggil API fitur tier tinggi → 403 server-side (resolver). (F-06)
- **AC-4** Mis-charge → credit-note terbit, grand total akurat, ter-audit. (F-09)
- **AC-5** Invoice dengan semua kombinasi line-item → subtotal pajak sesuai tabel. (F-10)
- **AC-6** Broadcast jam 23:59 vs 00:01 boundary → counter bulanan reset sesuai aturan. (F-11)
- **AC-7** Tenant voucher aktif + referral qualified → line-item invoice sesuai aturan koeksistensi. (F-16)
- **AC-8 (MUV)** MUV 520 kuota 500 → line-item overage Rp 6.000 di invoice periode berikut, PPN dihitung. (FR-608)
- **AC-9 (span-time)** Pro 12 bln → subtotal = 10 × 699k, PPN atas net. (FR-609)
- **AC-10 (add-on)** Add-on channel Rp 300k (Basic) + akun Rp 25k → dua line-item taxable terpisah. (FR-610)

---

## 4. Data & Validation

- Voucher: FR-037/038 revisi ke "draft periode berjalan" (F-04).
- Referral reward: line-item kredit (F-05), reward ledger immutable.
- `features[]` resolver (reuse S1 FR-120) — field `features[]` belum ada di schema (verified BE v2.7.0), lahir di S1.
- Tabel PPN `line-item → taxable` (F-10).
- Credit-note: negative line-item + guard non-negative (F-09).

## 5. Permission / RBAC

| Aksi | Finance/SuperAdmin | Owner |
|---|---|---|
| Terbitkan credit-note | ✅ | ❌ |
| Redeem voucher | — | ✅ |

## 6. Dependency

**IN:** S1 (resolver FR-120), S3 (grace rujukan FR-030 referral). PRD billing existing (voucher/referral/prepaid) — S6 = addendum.

**OUT:** — (kontrak billing final).

## 7. Impact Area

- payment-service (voucher, referral reward, invoice, credit-note, PPN calc), broadcast (quota reset).
- Kontrak antar-PRD: patch Voucher Engine (EC-020), Referral (free-month), Prepaid (PPN/quota-reset Appendix).

## 8. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| A-9 | Token top-up kena PPN? | taxable (nilai uang 1:1) |
| A-11 | Voucher × referral stacking | referral ≠ voucher; koeksistensi |
| ~~OQ-S6-5~~ | Urutan assembly invoice | **RESOLVED — LOCKED (PM 2026-11-06):** (1) referral credit → (2) carried arrears → (3) voucher setelah arrears → (4) PPN → (5) grand-total guard. Voucher meng-cap base line di Rp 0. **Detail RESOLVED (PM 2026-11-09): voucher TIDAK PERNAH mengurangi line arrears** — arrears selalu dibayar penuh; voucher hanya meng-cap base line di Rp 0. |

## 9. Traceability

FR-601..607 ← induk §11 ← F-04/F-05/F-06/F-09/F-10/F-11/F-16. FR-603 = S1 FR-120.
