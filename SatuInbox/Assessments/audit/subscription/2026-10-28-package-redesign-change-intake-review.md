# Assessment Report: Review Perubahan Paket Subscription (3 Tier + Custom) — GANTI TOTAL

> **Assessment Type:** Change Intake (Phase 0) + Impact/Interconnection Analysis terhadap existing shadow domain subscription
> **Owner:** Analyst (PM: Dany Christian)
> **Source Input:** User request (chat, 2026-10-28): slide "Usulan Paket Satuinbox & Benchmark Kompetitor" + teks detail 3 paket, 2 opsi naming, paket Custom. Auth flow change di-defer ("review dan analisa dulu"). **Koreksi arah user (2026-10-29): semua paket lama DIGANTI TOTAL, tidak ada lagi istilah B2C/B2B, Custom = snapshot per-company + feature flag.**
> **Assessment Artifact Path:** `Assessments/audit/subscription/2026-10-28-package-redesign-change-intake-review.md`
> **Version:** `v1.1` | **Previous Version:** `v1.0` (2026-10-28)
> **Rules Applied:** `Rules/core/task-router.md`, `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Evidence base:** BE repo `omnichannel-satuinbox-be` (branch `v2.7.0`, commit `3e2d9bc1`) — **code-verified sesi ini**. Konteks: `Memory/global-memory.md`, audit Track K (`Assessments/audit/detail-auth/auth-register-onboard-subscription-audit.md`).
> **Status:** Draft — REVIEW ONLY (bukan PRD). Menunggu keputusan open question.

---

## ⚠️ Koreksi v1.1 (user 2026-10-29) — baca sebelum section lain

Tiga keputusan arah yang mengubah framing v1.0:

1. **GANTI TOTAL, bukan tambahan.** Semua paket lama (matrix di `PRD/Subscription/PRD Prepaid Billing and Subscription.md` Appendix A-001) **di-deprecate total**. Paket baru = satu-satunya set paket. **Migrasi WAJIB** untuk semua existing subscriber (remap/grandfather) — bukan koeksistensi. Ini menaikkan severity item migrasi §4 dari "blocker operasional" jadi **prasyarat rilis**.
2. **Hapus istilah B2C/B2B.** Tidak ada lagi pembedaan segmen. Cukup "paket". Semua sebutan "B2C"/"B2B" di dokumen ini + sibling (`README.md`, naming research) = **superseded**; baca sebagai "paket" saja.
3. **Model Custom dikoreksi (penting).** Custom **BUKAN** tier lanjutan dan **BUKAN** template reusable. Custom =
   - **snapshot** dari paket yang ada (salin quota/benefit paket dasar saat provisioning) **+ feature flag** untuk fitur khusus,
   - **milik 1 company saja** (per-company instance),
   - company lain yang custom → **identifier Custom berbeda lagi** (instance terpisah, bukan share satu record),
   - entitlement di-set manual / via SuperAdmin per-company.
   → Ini mengganti asumsi v1.0 "Custom = `isCustom` flag generic di `PackagePricing`". `isCustom` tetap dipakai sebagai penanda, tapi **satu dokumen `PackagePricing` per company custom** (snapshot), bukan satu paket Custom bersama. Lihat §3.3 (baru).

---

## 0. Classification (Phase 0)

| Field | Nilai |
|---|---|
| **Change class** | `REPLACE_ALL` — semua paket lama di-deprecate & diganti set paket baru (BEHAVIOR_CHANGE menyeluruh) + ADDITIVE (Custom per-company snapshot, screenshot) + MIGRATION (remap existing subscriber) |
| **Demand level** | **L4** (revenue/pricing — monetisasi langsung) → proceed |
| **Lane** | **Governed** (subscription = money path + shadow domain, profil set semua product-behavior change ke governed) |
| **Protected behavior** | Proration existing, quota carry-over CHANNEL/AGENT, broadcast reset bulanan, enforcement `validateQuota`. **Zero perf impact ke service existing** (user standing rule). **Jangan putus akses existing subscriber selama migrasi** (ganti-total → migrasi tak boleh men-downgrade/lock tenant aktif tanpa remap). |
| **Non-goal tahap ini** | PRD drafting, test authoring, coding, redesign billing. Auth flow change (di-defer user). |

---

## 1. Decision Summary

**Decision Enum:** `ANALYZE_THEN_DOCUMENT` (belum GO untuk build)
**Decision Class:** `CONDITIONAL` — mayoritas perubahan feasible sebagai **konfigurasi data** di atas engine existing; sebagian kecil butuh dev baru.

**Statement:**
> Engine subscription SatuInbox **sudah data-driven** (`package_pricing_rules` collection dengan rule per-type/per-platform + pricing tiers + flag isCustom). Mendefinisikan 3 paket baru (ganti total paket lama) **mayoritas = seed/config package baru**, bukan rewrite — tapi karena **GANTI TOTAL**, ada beban **migrasi existing subscriber** (remap ke paket baru) yang jadi prasyarat rilis, bukan opsional. DUA hal butuh dev: (1) constraint **komposisi channel** ("1 WA Web + 1 bebas"), (2) **gate Open API/webhook per-package** (belum terkonfirmasi ada feature-flag). Broadcast Rp 100/pesan = fee data-driven (bukan gap). **Custom = snapshot `PackagePricing` per-company + feature flag** (satu record per company custom, bukan paket bersama) — butuh dev provisioning snapshot + flag resolver (lihat §3.3). Selain itu ada open question produk (termasuk blocker: harga final & "member incl. owner" & kebijakan migrasi).

---

## 2. Spesifikasi Paket (konsolidasi — gambar sebagai source angka)

> ⚠️ Teks chat tidak menyebut harga tier-2 & tier-3; **gambar dipakai sebagai default**. Konflik lihat §6. **Naming LOCKED (PM 2026-10-29) = Flow / Connect / Command / Custom** (opsi M `package-naming-research.md`). Tidak ada lagi label B2C/B2B.

| Atribut | Flow (199k) | Connect (699k, ⭐Rekomendasi) | Command (1.499k) |
|---|---|---|---|
| Harga/bulan | **Rp 199.000** | **Rp 699.000** | **Rp 1.499.000** |
| Team member | 2 | 3 | 5 |
| Add-on member mulai | Rp 99.000/mbr/bln | Rp 149.000/mbr/bln | Rp 199.000/mbr/bln |
| Maks channel aktif | 2 | 4 | Semua |
| WA Web account | 1 | Maks 3 | Maks 3 |
| WA Business API | ❌ | ✅ | ✅ |
| Channel premium lain (Widget/Email/IG/Messenger) | 1 bebas pilih | included | semua |
| Omnichannel (Conversation) | ✅ full | ✅ | ✅ |
| Sales + Ticketing module | ✅ | ✅ | ✅ |
| Statistic + Export | ✅ full | ✅ | ✅ |
| Broadcast WA Web | ✅ Rp 100 / pesan (1 pesan = Rp 100) | ✅ Rp 100 / pesan | ✅ Rp 100 / pesan |
| Broadcast WA API | ❌ | ✅ harga Meta (no upscale fee) | ✅ harga Meta |
| Open API & webhook | ❌ | ❌ | ✅ |
| Screenshot premium → internal app | ❌ | ❌ | ✅ (teks; TIDAK di gambar) |

> **Paket Custom** = instance terpisah per-company (snapshot + feature flag), BUKAN kolom tier di tabel ini. Jalur "hubungi sales". Detail model di **§3.3**.

---

## 3. Verdict Engine (code-verified BE v2.7.0)

### 3.1 Yang SUDAH didukung (config, bukan dev)

| Kebutuhan paket | Dukungan engine | Evidence |
|---|---|---|
| Multi-tier dengan base price berbeda | `PackagePricing.basePrice` + `isActive` per package | `schemas/package-pricing.schema.ts` |
| Quota per type (AGENT/CHANNEL/BROADCAST/SCREENSHOT) | `PackageRulePrice.type` + `platform` + `quota` + `isUnlimited` | idem |
| Quota per-platform (WA Web vs WA API vs IG…) | `PackageRulePrice.platform` + enforcement per `platform.code` | `payment.service.ts:305` `validateQuota(platform.code, CHANNEL)` |
| Add-on member/channel dengan harga per tier | `PackageRulePrice.isAddon` + `SubscriptionAddon` | `subscription.schema.ts` |
| Screenshot sebagai benefit/quota | type `SCREENSHOT` sudah ada di enum rule | `package-pricing.schema.ts` komentar + `QuotaTypeEnum` |
| **Paket Custom** | `PackagePricing.isCustom` boolean sudah ada | `package-pricing.schema.ts:isCustom` |
| Diskon tahunan | `PricingTier` {duration, unit MONTH/YEAR, multiplier} | idem |
| Broadcast price Rp100 WA Web / Meta WA API | `Platform.billing.perBroadcast` (Money) per platform | `platform.schema.ts:BillingDocument` |
| Enforcement "maks N channel aktif" | `validateQuota` lempar `QuotaExceededException` saat connect | `payment.service.ts:309-317` |
| Carry-over CHANNEL/AGENT, reset BROADCAST | sudah ada (AUTH-09) | audit Track K |
| Proration perubahan paket | `calculateProrata` + upgrade/downgrade layer | AUTH-08 |
| Blokir downgrade tier | `LOWER_PACKAGE_NOT_ALLOWED` | `subscription.constant.ts` |

### 3.2 Yang BUTUH dev baru (gap)

| # | Gap | Kenapa engine existing tak cukup | Severity |
|---|---|---|---|
| **PKG-01** | **Komposisi channel** "1 WA Web + 1 bebas premium" (Basic) | Engine hitung quota COUNT per platform. Tidak ada constraint "total 2 channel, salah satu WAJIB WA Web, sisanya bebas dari subset". Opsi: model sebagai quota per-platform terpisah (WA Web=1, + 1 pool premium) — tapi "pool bebas 1 dari 4 platform" belum ada mekanisme. | **P1** |
| ~~**PKG-02**~~ | ~~"Broadcast 100 per BC"~~ **DIBATALKAN** (klarifikasi user 2026-10-28) | Bukan cap kuota. Rp 100 = **fee per pesan broadcast** (1 broadcast = 1 pesan = Rp 100). Tidak ada angka "100" sebagai kuota. Sudah data-driven di `Platform.billing.perBroadcast` → **config, bukan dev**. | ~~P1~~ RESOLVED |
| **PKG-03** | **Open API/webhook = Gold-only gate** | Belum terkonfirmasi ada feature-flag per-package untuk toggle akses `*.open.controller.ts`. Perlu cek apakah akses Open API dicek vs subscription tier. | **P1** (verify) |
| **PKG-04** | **Screenshot "sent to internal app" (Gold)** | SCREENSHOT quota ada, tapi "kirim ke internal app" = integrasi webhook/Open API → tergantung PKG-03. | **P2** |
| **PKG-05** | **Jalur sales untuk Custom** | `isCustom` flag ada, tapi flow "hubungi sales → provisioning snapshot per-company + set feature flag" (bukan self-serve checkout) belum ada di FE/flow. Lihat §3.3. | **P2** |

---

## 3.3 Model Paket Custom (koreksi v1.1) — snapshot per-company + feature flag

> Custom **bukan** tier ke-4 di katalog, **bukan** template yang di-share. Tiap company custom punya **record `PackagePricing` sendiri** (identifier unik), hasil snapshot + flag.

**Definisi:**
- **Snapshot:** saat sales/SuperAdmin provision Custom untuk company X, sistem **menyalin** quota/benefit dari paket dasar (tier mana pun, atau kosong) menjadi record `PackagePricing` baru ber-`isCustom:true`, **di-scope ke company X** (mis. `ownerCompanyId = X`).
- **Feature flag:** fitur khusus di luar paket dasar diaktifkan via flag per-record (mis. `features: { openApi:true, screenshotToInternal:true, ... }`), bukan mengubah katalog paket global.
- **1 instance = 1 company.** Company Y yang juga custom → **record `PackagePricing` berbeda** (identifier lain), snapshot & flag independen. Tidak ada satu paket "Custom" bersama yang di-subscribe banyak company.
- **Entitlement resolver** membaca: snapshot quota (seperti paket biasa) **+** feature flag record custom. Role/owner-ceiling tetap berlaku di atasnya.

**Implikasi engine (code-verified v2.7.0, 2026-10-30):**

| # | Kebutuhan | Dukungan existing | Status |
|---|---|---|---|
| C-1 | `PackagePricing` bisa di-scope per-company (bukan global katalog) | `isCustom` ada, TAPI **`ownerCompanyId`/scope per-company TIDAK ADA** di `package-pricing.schema.ts` (verified v2.7.0) — `PackagePricing` global | **GAP** (semula VERIFY → terkonfirmasi butuh field baru) |
| C-2 | Feature flag per-record (bukan hanya quota numerik) | Belum ada `features[]` boolean map per package (verified v2.7.0; F-06 feature-gate juga nol) → **butuh dev** | **GAP** (= PKG-03/PKG-04/F-06 satu rumpun) |
| C-3 | Provisioning snapshot (salin paket dasar → record custom scoped) | Tidak ada; seed/clone manual | **GAP** |
| C-4 | Custom tidak muncul di katalog self-serve company lain | Filter katalog by `isCustom`/scope — bergantung C-1 (scope belum ada) | **VERIFY** (cek query katalog prod-2.8.1) |

> **Code check 2026-10-30:** `apps/payment-service/src/app/schemas/package-pricing.schema.ts` (branch v2.7.0) — `PackagePricing` = {name, description?, basePrice, rulePrice[], pricingTiers[], isActive, isCustom}. `PackageRulePrice` = {type (AGENT/CHANNEL/BROADCAST/SCREENSHOT), platform, pricePerUnit, quota, isUnlimited, isAddon}. **Katalog/quota/tier/add-on/isCustom = ADA (config-only). `ownerCompanyId` & `features[]` = TIDAK ADA (C-1/C-2 GAP dev).** Re-cek prod-2.8.1.

> **Catatan dedup konsep:** C-2 (feature flag per paket) = **sama rumpun** dengan F-06 (feature-gate per tier) dari `worker-internal-review-satuinbox.md` dan PKG-03 (Open API gate). Satu mekanisme `plan → features[]` menutup ketiganya — jangan dibangun 3 kali. Snapshot Custom hanya memberi nilai flag berbeda per-company di atas mekanisme yang sama.

---

## 4. Impact / Interconnection Analysis

| Dimensi | Temuan |
|---|---|
| **Module** | payment-service (package seed, proration), channel-service (enforcement quota channel via gRPC), broadcast (PKG-02), api-gateway open controllers (PKG-03), FE manage-package UI. |
| **Data migration** | **GANTI TOTAL → migrasi WAJIB (prasyarat rilis, bukan opsional).** Semua existing subscriber di paket lama HARUS di-remap ke paket baru. Strategi: (a) **remap** by mapping tabel (paket lama → tier baru terdekat), atau (b) **grandfather** (snapshot paket lama sebagai record Custom per-company untuk yang tak cocok tier baru — reuse §3.3). Tier baru dengan quota berbeda bisa membuat existing user over/under quota → butuh kebijakan reconcile (§bawah). |
| **Proration** | Perubahan harga paket memengaruhi `calculate-proration` untuk upgrade/downgrade existing. Harus uji ulang dengan angka baru. |
| **Quota reconciliation** | User pindah ke tier dengan channel LEBIH SEDIKIT → sudah punya channel > quota baru. Engine `validateQuota` hanya cek saat ADD, tidak retroaktif → user bisa tetap over-quota. Perlu kebijakan. |
| **Perf** | Tidak ada perf impact ke service existing jika murni seed data + config (sejalan standing rule zero-perf-impact). PKG-01/02/03 bila dev → harus hati-hati di hot path (connect channel, broadcast send). |
| **Naming (A vs B)** | `packageName` string bebas → aman untuk rename. Tier ordering (`LOWER_PACKAGE_NOT_ALLOWED`) butuh urutan eksplisit; pastikan mapping A↔B konsisten. |

---

## 5. Benchmark (dari audit existing, konteks)

- Gambar slide sudah punya benchmark kompetitor (Socialchat 199k, Barantum 897k, TapTalk 900k, Qiscus 1.5jt, SleekFlow 1.8jt, Qontak 2jt, Kommo $15/user).
- SatuInbox entry 199k = **paling murah setara Socialchat** → positioning low-entry konsisten dengan temuan audit (satu-satunya dengan manual approval + no free trial).
- **Catatan strategi (audit AUTH-07):** paket baru TIDAK menambahkan free trial/free tier. Deviasi 100% dari kompetitor tetap ada. Jika paket Basic 199k ditujukan untuk akuisisi (PLG), tanpa trial friksi tetap tinggi. **Keputusan produk terpisah.**

---

## 6. Diskrepansi Teks Chat vs Gambar (harus diselesaikan)

| Item | Teks chat | Gambar | Resolusi default |
|---|---|---|---|
| Harga Silver | tidak disebut | Rp 699.000 | pakai gambar ⚠️ |
| Harga Gold | tidak disebut | Rp 1.499.000 | pakai gambar ⚠️ |
| "2 member incl. owner?" | "masih blm jelas" | tidak jelas | **OPEN — blocker** |
| Naming paket | 2 opsi (A & B) | opsi A (lama) | **OPEN** — belum lock; tak ada lagi label B2C/B2B |
| Paket Custom | ada | TIDAK ada | **model dikoreksi v1.1 §3.3** (snapshot per-company + flag) |
| Screenshot Gold | ada | TIDAK ada | proposal baru |

---

## 7. Open Questions (perlu keputusan PM/user)

1. **[BLOCKER]** Angka final paket: pakai gambar (199/699/1.499k) atau ada revisi?
2. **[BLOCKER]** "2 team member" — termasuk owner atau di luar owner? (memengaruhi quota AGENT, add-on billing, onboarding).
3. Naming final: **LOCKED (PM 2026-10-29) = Flow / Connect / Command / Custom** (opsi M). Opsi lama (Basic/Silver/Gold, Starter/Growth/Business) superseded.
4. Scope Custom package + screenshot Gold: masuk sekarang atau catat sebagai proposal terpisah?
5. ~~"Broadcast 100 per BC"~~ **RESOLVED** (user 2026-10-28): Rp 100 = fee per pesan broadcast (1 broadcast = 1 pesan = Rp 100), bukan kuota. PKG-02 dibatalkan.
6. **[BLOCKER — koreksi v1.1]** Kebijakan migrasi existing subscriber ke tier baru (GANTI TOTAL): remap by mapping tabel, grandfather via Custom-snapshot per-company, atau forced re-pick? + aturan reconcile over-quota. **Ini sekarang prasyarat rilis, bukan opsional.**
7. **[Custom — koreksi v1.1, UPDATE 2026-10-30]** Scope `PackagePricing` per-company (`ownerCompanyId`) **sudah dicek: TIDAK ADA di schema v2.7.0 → GAP dev (C-1), sama untuk `features[]` (C-2)**. Sisa keputusan PM: daftar feature flag yang bisa di-set Custom. Re-cek prod-2.8.1.
8. Format output lanjutan: Change Intake Brief formal → Lite/Standard PRD subscription?

---

## 8. Production Safety

- Analisa **read-only** — tidak ada perubahan kode/produksi.
- BE evidence branch `v2.7.0` (lebih lama dari canonical `prod-2.8.1` — delta 2.7→2.8 belum ditinjau untuk subscription). Verifikasi ulang PKG-03 (Open API gate) & PKG-02 (broadcast cap) di branch produksi sebelum build.
- Subscription = money path: setiap perubahan quota/proration wajib lewat test regresi billing sebelum ship.

---

## 9. Rekomendasi Next Steps

1. User jawab open question (blocker: harga + member-incl-owner + **kebijakan migrasi GANTI TOTAL** + **scope Custom per-company**).
2. Verifikasi: PKG-03 (feature-flag Open API per package) di branch produksi. **C-1/C-2 sudah dicek v2.7.0: `ownerCompanyId` & `features[]` TIDAK ada → GAP dev (satu rumpun mekanisme `plan → features[]`); C-4 re-cek query katalog prod-2.8.1.**
3. Putuskan kebijakan migrasi existing subscriber (§4) — **wajib sebelum rilis** (ganti total).
4. Bila GO: Change Intake Brief formal → seed `package_pricing_rules` 3 paket baru (+ drop/deprecate paket lama) + provisioning Custom-snapshot → Standard PRD subscription (money path, paling kompleks) + skrip migrasi existing subscriber.
5. **Auth flow change** (di-defer user) — tunggu detail, scope terpisah.
