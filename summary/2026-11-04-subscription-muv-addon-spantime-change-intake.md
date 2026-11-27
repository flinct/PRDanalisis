# Summary — Subscription MUV + Add-on + Span-Time Change Intake

> **Tanggal:** 2026-11-04 | **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Lane:** Requirement lifecycle — **Phase 0 Change Intake (GOVERNED, money path)**
> **Status:** Draft — menunggu keputusan PM atas konflik LOCK.

## Request user (2026-11-04)
Perubahan subscription:
1. Penamaan paket → **Basic, Pro, Business**.
2. Ketentuan **MUV (Monthly Unique Visitor)**.
3. Kelebihan MUV dibayar **Rp 300 / 1 MUV**.
4. Kuota MUV: free **300**, basic **300**, pro **500**, business **1000**.
5. Flow **add-on member & channel belum ada** → perlu dibuat.
6. Add-on channel paket basic & pro = **Rp 300.000**.
7. Add-on akun channel = **Rp 25.000**.
8. Span-time paket: **1 / 6 / 12 bulan**.
9. Paket 6 bulan → bayar **5 bulan**.
10. Paket 12 bulan → bayar **11 bulan**.
11. First-register: setelah pilih paket → **tawarkan add-on**.
12. Existing subscriber: menu **Add-on** berisi pilihan **add-on member & channel**.

## Temuan kunci
- Request **BERTABRAKAN** dengan corpus subscription yang sudah di-LOCK PM (2026-10-29):
  naming Flow/Connect/Command/Custom, harga 199/699/1.499k, model broadcast **Rp 100/pesan** (bukan MUV),
  add-on member per-tier 99/149/199k, span-time bulanan tunggal.
- Tidak ada konsep MUV, add-on channel, span-time multi-bulan, diskon prabayar di seluruh corpus.
- Canvas `auth.pen`: naming lock ada di `WRIND` (SPEC-M). Ada frame OPT `j8oTiz` (Plus/Pro/Business),
  `JEMSw` (Basic/Silver/Gold) = eksplorasi lama, bukan kanonik.

## Dampak (ringkas)
PRD terdampak: induk `PRD-subscription-redesign.md`, S1 (katalog), S4 (money-path), S6 (billing contract),
index subscription, 2 design-spec, P4 (subscribe), P5 (gating), index dependency map, test plan.
Pen terdampak: `WRIND`, `DKbNZ`/`QarLx` (D4), `BMIQW` (overview add-on), add-on screens (belum ada).

## Keputusan PM (LOCKED 2026-11-04)
1. **Naming** → Basic/Pro/Business (ganti Flow/Connect/Command); Custom tetap.
2. **MUV & broadcast = entity BERBEDA** → MUV berdampingan; broadcast Rp 100/pesan tetap.
3. **Harga base tetap** → 199/699/1.499k.
4. **Add-on channel Rp 300k** = buka jenis saluran (IG/WA API/FB/Email/Widget), **Basic & Pro saja**.
   **Add-on akun channel Rp 25k** = tambah >1 akun dalam 1 channel, **semua tier**.
5. **MUV** dihitung dari **semua channel**; overage Rp 300/visitor = **post-paid arrears** (invoice periode berikut).
   Kuota MUV: free 300 / Basic 300 / Pro 500 / Business 1000.
6. **Span-time** 1/6/12 bln; 6→bayar 5, 12→bayar 11 _(revisi PM 2026-11-18: 12 bln → bayar 10)_.

Sisa OPEN (blocker track money): definisi "unique visitor" (dedup lintas channel) + span-time prepay upgrade/downgrade/cancel policy.

## Artefak Phase 0 (dibuat)
- `Assessments/audit/subscription/2026-11-04-muv-addon-spantime-change-intake.md` (laporan dampak)
- `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md` (brief v1.0)

## Eksekusi revisi PRD (DONE 2026-11-04)
Patched + naik versi:
- `S1-package-catalog.md` v0.2 (rewrite: Basic/Pro/Business + MUV quota/overage + add-on channel/akun + span-time + AC)
- `PRD-subscription-redesign.md` v0.2 (naming + §6.1 FR-111..115 + Appendix A-12/13/14)
- `S4-money-path.md` v0.2 (FR-405 MUV arrears + AC)
- `S6-billing-contract.md` v0.2 (FR-608/609/610 MUV/span-time/add-on billing + PPN + quota reset)
- `00-index-subscription.md` v0.2, `00-index-dependency-map.md` (X6 note)
- `design-spec/auth-subscription-design-spec.md` v1.1 (§5.4 span-time + add-on offer + MUV)
- `subscribtion-new/design-spec-subscription-inapp.md` v1.2 (§12 Add-on mgmt + §13 MUV usage)
- `P4-subscribe-payment-pending.md` v0.2 (P4-N10 add-on offer, N11 span-time, N12 MUV + flow)
- `test-plan/00-test-scenario-plan.md` v0.2 (MUV/add-on/span-time coverage)
- P5/P6: naming references clean.

Canvas `auth.pen` sync (DONE): tier naming → Basic/Pro/Business di `WRIND`/`PCGtr`/`DKbNZ`/`BMIQW`. Belum dibangun (perlu desain): MUV card, add-on screen, span-time picker (tidak dibuat frame blank).

## OP work package sync (DONE 2026-11-04)
Deskripsi di-update (append "Perubahan 2026-11-04", body lama preserved):
- **#5116** S1 — subject + desc (Basic/Pro/Business, MUV, add-on, span-time)
- **#5119** S4 — MUV overage arrears
- **#5121** S6 — MUV/span-time/add-on billing
- **#5093** P4 — add-on offer + span-time + MUV disclosure (naming di embedded copy ikut diluruskan)
- **#5122** design in-app — naming + add-on/MUV surface
- **#5089** Epic — ringkasan keputusan 2026-11-04
- **#5097** design onboarding — via **comment #31752** (body 65KB tidak di-rewrite penuh; naming di-flag SUPERSEDED)
S2 #5117 / S3 #5118 / S5 #5120 = tidak berubah material.

## Next step
- Reviewer Gate A → Requirement Package Freeze sebelum implementasi.
- Tutup OPEN: A-13 definisi "unique visitor" (dedup lintas channel), A-14 span-time prepay upgrade/downgrade/cancel.
- Code-verify prod-2.8.1: MUV type, add-on channel type, span-time prepay discount di schema.
- Track money (MUV counter + overage arrears, span-time prepay) butuh regresi billing.



## Batch 2 (add-on detail + channel activation) — DONE 2026-11-04
Keputusan PM: add-on member max 100 (terpisah, harga ikut paket aktif); add-on channel Rp 300k/jenis/bln recurring (buka 5 jenis); add-on akun Rp 25k/akun/bln recurring (max WA Web/WA API/Email/FB/IG 10, Widget 20); channel awal = WA Web default + 1 pilihan (semua tier, tak bisa diganti).
- Plan: `Assessments/audit/subscription/2026-11-04-addon-flow-detail-plan.md`
- Pen desktop: Add-on Management (`pjtSY`) stepper+max+context, Pilih Channel Awal (`I7PVC`), span-time inline di D4, MUV card.
- PRD: S1 v0.3 §11, P4 2-step, design-spec onboarding v1.2 + in-app v1.3.
- FLAG A4: channel awal WA Web+1 semua tier → kuota channel paket tak lagi "gratis di awal" — confirm PM di Gate A.
- Pending: mobile, OP desc sync.
