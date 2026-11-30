# Impact Review — Subscription MUV + Add-on + Span-Time

> **Artifact Type:** Impact / Change-Intake Review (Phase 0, GOVERNED — money path)
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `Assessments/audit/subscription/2026-11-04-muv-addon-spantime-change-intake.md`
> **Version:** `v0.1` | **Tanggal:** 2026-11-04 | **Status:** Draft — menunggu keputusan PM
> **Evidence base:** PRD corpus `PRD/Auth/new-auth-flow/` (P4/P5) + `subscribtion-new/` (S1-S6 + 2 design-spec) + canvas `auth.pen` (frame `WRIND`, `DKbNZ`, `BMIQW`, OPT `j8oTiz`/`JEMSw`). BE `v2.7.0` (per sub-PRD, belum re-verify).

---

## ⚠️ Governance Notice
Request ini = **BEHAVIOR_CHANGE pada money path** + **reversal keputusan yang sudah di-LOCK PM** (naming + model broadcast). Profil `satuinbox.yml`: money path = `governed`, Phase 0 Change Intake Brief **non-bypassable**. Bypass PRE-BRIEF yang dulu diberikan user (2026-10-29) berlaku untuk corpus lama — **tidak otomatis berlaku untuk reversal LOCK**. Konflik LOCK wajib diputuskan PM sebelum draft PRD v-next atau patch canvas.

---

## 1. Request (12 butir) → klasifikasi perubahan

| # | Request | Kelas | Konflik dgn corpus LOCK? |
|---|---|---|---|
| 1 | Naming **Basic / Pro / Business** | BEHAVIOR_CHANGE | **YA** — bentrok lock Flow/Connect/Command/Custom (PM 2026-10-29) |
| 2 | Ketentuan **MUV** (Monthly Unique Visitor) | NEW_CAPABILITY | **YA** — metrik MUV tidak ada di corpus & schema BE |
| 3 | Kelebihan MUV **Rp 300 / 1 MUV** | NEW_CAPABILITY (money) | **YA** — model charge baru, tak ada di billing engine |
| 4 | Kuota MUV: free 300 / basic 300 / pro 500 / business 1000 | ADDITIVE (config) | **YA** — tipe quota `MUV` baru (di luar AGENT/CHANNEL/WA/BROADCAST) |
| 5 | Flow **add-on member & channel belum ada** → buat | NEW_CAPABILITY | sebagian — add-on member sudah ada di harga (per tier), **flow UX add-on belum ada** |
| 6 | Add-on channel basic & pro = **Rp 300.000** | ADDITIVE (money) | **YA** — add-on channel tidak ada; corpus cuma add-on member |
| 7 | Add-on **akun channel** = **Rp 25.000** | ADDITIVE (money) | **YA** — konsep "akun channel" add-on baru |
| 8 | Span-time **1 / 6 / 12 bulan** | BEHAVIOR_CHANGE (money) | **YA** — corpus = bulanan tunggal; engine ada `pricingTiers`/durasi (verify) |
| 9 | 6 bulan → bayar **5 bulan** | NEW_CAPABILITY (money) | **YA** — diskon prabayar belum ada |
| 10 | 12 bulan → bayar **11 bulan** | NEW_CAPABILITY (money) | **YA** — idem |
| 11 | First-register: pilih paket → **tawarkan add-on** | BEHAVIOR_CHANGE (flow) | **YA** — flow D4→D5 saat ini langsung bayar, tak ada step add-on |
| 12 | Existing subscriber: menu **Add-on** (member & channel) | NEW_CAPABILITY (flow) | sebagian — card "Add-on" ada di overview `BMIQW`, tujuannya belum dispesifikasi |

**Kelas gabungan:** **COMPOSITE_CHANGE** (money path). 9 dari 12 butir bertabrakan dengan keputusan yang sudah di-LOCK → bukan patch kecil, ini revisi fondasi katalog + billing.

---

## 2. Konflik LOCK (blocker — keputusan PM)

```
                      CORPUS LOCKED (PM 2026-10-29)          REQUEST BARU (2026-11-04)
 Naming ............  Flow / Connect / Command / Custom   ✗  Basic / Pro / Business
 Model charge ......  Broadcast Rp 100 / pesan            ✗  MUV Rp 300 / unique visitor (overage)
 Quota type ........  AGENT, CHANNEL, WA Web, BROADCAST   +  + MUV (free 300 / 300 / 500 / 1000)
 Add-on ............  Member per tier 99/149/199k         +  + Channel Rp 300k · akun channel Rp 25k
 Span-time .........  Bulanan tunggal                     ✗  1 / 6 / 12 bulan (bayar 5 / 11)
 Add-on flow .......  (tidak ada)                         +  Onboarding offer + in-app menu
```

**3 pertanyaan yang HANYA PM bisa jawab (tidak di-override sepihak — precedence `task-router` §13):**
1. **Naming** — Basic/Pro/Business **menggantikan** lock Flow/Connect/Command, atau ini paket/skema baru paralel?
2. **Model charge** — MUV Rp 300/visitor **mengganti** broadcast Rp 100/pesan, atau **berdampingan** (dua metrik)?
3. **Harga base** — 199/699/1.499k lama tetap untuk Basic/Pro/Business, atau harga baru?

> Butir 2 & 3 (MUV) dan 8-10 (span-time) = **money path**. Salah model = revenue leakage / double-charge. Wajib Brief → Gate A → regresi billing sebelum ship.

---

## 3. PRD / artifact terdampak

| Artifact | Dampak | Jenis |
|---|---|---|
| `subscribtion-new/PRD-subscription-redesign.md` (induk) | Naming §2.3/FR-101, model broadcast→MUV §6, Appendix A naming lock, state/money | **REVISI BESAR** |
| `subscribtion-new/S1-package-catalog.md` | Tabel paket, quota (+MUV type), add-on (member+channel+akun), span-time, harga | **REVISI BESAR** |
| `subscribtion-new/S4-money-path.md` | FR-401 deduct per-pesan → per-MUV overage; definisi "delivered"→"unique visitor counting" | **REVISI** (money) |
| `subscribtion-new/S6-billing-contract.md` | FR-606 quota-reset (+MUV reset), PPN line-item (+MUV charge + add-on), diskon prabayar span-time | **REVISI** (money) |
| `subscribtion-new/00-index-subscription.md` | Naming lock, design map | REVISI ringan |
| `design-spec/auth-subscription-design-spec.md` | §5 pricing cards, §5.3 SPEC, D4 naming, **step add-on baru (butir 11)** | **REVISI** |
| `subscribtion-new/design-spec-subscription-inapp.md` | §3 overview (usage MUV), §4 grid naming, **§ Add-on management (butir 12)** | **REVISI** |
| `P4-subscribe-payment-pending.md` | P4-N9 naming/harga, flow D4→add-on→D5 (butir 11), span-time di D4/D5 | **REVISI** (money) |
| `P5-subscription-gating.md` | Quota MUV exceed = gating/soft-charge? (verify) | REVISI ringan (verify) |
| `00-index-dependency-map.md` | X6 naming lock, OQ konsolidasi | REVISI ringan |
| `test-plan/00-test-scenario-plan.md` | Coverage MUV charge, add-on, span-time prabayar | **REVISI** |

**Pen (`auth.pen`) terdampak:** `WRIND` (SPEC-M naming), `DKbNZ`/`QarLx` (D4 pilih paket), `BMIQW` (overview usage + Add-on card), `RHLV9` (grid tier), **add-on screens (belum ada → perlu desain)**, **MUV usage card (belum ada)**. Frame OPT `j8oTiz` (Plus/Pro/Business) & `JEMSw` (Basic/Silver/Gold) = eksplorasi lama, bisa jadi basis naming baru.

---

## 4. Blast radius (BE — berdasarkan sub-PRD, belum re-verify kode)

```mermaid
flowchart TD
    REQ["Request: MUV + Add-on + Span-time"]
    REQ --> CAT["S1 Catalog: +quota type MUV, add-on channel/akun, span-time"]
    REQ --> MONEY["S4/S6 Money: MUV overage charge, prabayar discount"]
    REQ --> FLOW["P4 Flow: D4 to Add-on offer to D5; span-time picker"]
    REQ --> INAPP["In-app: Add-on menu (member+channel), MUV usage"]

    CAT --> SCHEMA["PackagePricing / PackageRulePrice schema: MUV type + addon channel (GAP verify)"]
    MONEY --> ENGINE["Billing engine: unique-visitor counter + overage billing (NEW)"]
    MONEY --> PRORATE["Proration x span-time (5/10-month prepay) (NEW)"]
    FLOW --> CANVAS["Canvas: add-on screens + MUV card (NEW)"]

    classDef gap fill:#fdd,stroke:#c00,color:#000;
    class SCHEMA,ENGINE,PRORATE,CANVAS gap
```

**Gap teknis besar (merah):**
- **MUV unique-visitor counter** — mekanisme menghitung unique visitor per bulan per tenant = subsistem baru (bukan config). Sumber "visitor" (widget? WA? semua channel?) **belum didefinisikan**.
- **MUV overage billing** — charge Rp 300 × (MUV − quota) = jalur uang baru, idempotent + reset bulanan.
- **Span-time prepay discount** — 6bln=5, 12bln=11 → proration & renewal engine harus handle multi-month prabayar.
- **Add-on channel + akun channel** — quota & charge type baru di schema.
- **Canvas** — add-on flow screens + MUV usage belum ada.

---

## 5. Protected behavior (jangan rusak)
- Money-path fix S4 (F-01 reserve-then-deduct, F-02 idempotency, F-12 HMAC) = tetap prasyarat; MUV charge harus ikut invariant saldo ≥ 0 + idempotent.
- Migrasi existing subscriber (S5) — jika naming/model ganti lagi, mapping migrasi berubah; existing subscriber tidak boleh putus akses.
- Zero perf impact (NFR-001) — MUV counter tidak boleh DB-hit per request di hot path.

---

## 6. Demand level
Request datang dari arah bisnis/PM (bukan L0 founder-anxiety). Diperlakukan **L4 (revenue model)** karena menyentuh harga & model charge → proceed ke klasifikasi + brief, TAPI keputusan konflik LOCK tetap milik PM.

---

## 7. Rekomendasi jalur
1. **PM putuskan 3 pertanyaan §2** (naming / MUV vs per-pesan / harga base).
2. Setelah diputuskan → **Change Intake Brief versioned** (money path, governed) → Reviewer Gate A.
3. Baru revisi PRD (S1/S4/S6 + P4 + design-spec) naik versi, lalu sinkron canvas.
4. **Butir 1-2 (MUV/span-time) wajib code-verify** schema `PackagePricing`/`PackageRulePrice` + billing engine di `prod-2.8.1` sebelum klaim "config vs dev".

---

## Appendix — Keputusan PM (LOCKED 2026-11-04) + sisa Open Questions

> Konflik §2 + turunan sudah ditutup PM. Brief: `subscription-muv-addon-spantime-change-intake-brief.md`.

| ID | Pertanyaan | Status |
|---|---|---|
| OQ-1 | Sumber "unique visitor" MUV | **LOCKED: semua channel** |
| OQ-2 | MUV reset kapan | ASSUMED tgl 1 00:00 WIB (align broadcast F-11) — PM verify |
| OQ-3 | MUV overage penagihan | **LOCKED: post-paid pay-as-you-go (arrears, invoice periode berikut)** |
| OQ-4 | Add-on channel Rp 300k vs akun Rp 25k | **LOCKED: channel = buka jenis saluran (IG/WA API/FB/Email/Widget); akun = tambah >1 akun dalam 1 channel** |
| OQ-5 | Span-time prabayar PPN | ASSUMED line-item diskon, PPN atas net — Finance verify |
| OQ-6 | Add-on channel cakupan tier | **LOCKED: Basic & Pro saja (add-on channel); akun channel semua tier** |
| OQ-7 | Harga base Basic/Pro/Business | **LOCKED: tetap 199/699/1.499k** |
| OQ-8 | Naming | **LOCKED: Basic/Pro/Business (ganti Flow/Connect/Command); Custom tetap** |
| OQ-9 | MUV vs broadcast | **LOCKED: entity berbeda (berdampingan); broadcast Rp 100/pesan tetap** |
| OQ-10 | Definisi "unique visitor" (dedup lintas channel? per periode?) | **RESOLVED 2026-11-06 (PM+Eng): dedup HANYA per-channel (identity key per-platform OP-3732), lalu SUM antar channel ("Aturan A"). TIDAK ada dedup lintas channel** — contact belum ter-unify (per-channel, no auto-merge; lihat s2-contact-entity-history-breakdown §2.2). 1 orang via N channel = N hitungan (over-count disadari). → WP 5271 (`PRD/Auth/new-auth-flow/P9-muv-definition-tafsir-a.md` §2). Unification parent→channel contact = WP 5299 (fase 5, human-merge only), tidak blocking MUV. |
| OQ-11 | Span-time prepay: upgrade/downgrade/cancel di tengah komitmen | **OPEN (blocker track span-time)** — PM |
