# Session Summary — Review Perubahan Paket Subscription B2C + Flow Auth

> Tanggal: 2026-10-28
> Tipe tugas: Change intake (Phase 0) + Analysis/Impact (existing shadow domain subscription)
> Rules applied: `Rules/core/task-router.md`, `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> Status: Review & analisa (BUKAN PRD) — sesuai instruksi user "review dan analisa dulu"

## Input
- User kirim slide "Usulan Paket Satuinbox & Benchmark Kompetitor" (b2c_concept) + teks detail 3 paket.
- Ada 2 opsi naming (A: Basic/Silver/Gold, B: Starter/Growth/Business) + paket Custom (hubungi sales).
- Auth flow change disebut tapi di-defer ("review dan analisa dulu") — belum di-scope.

## Yang dikerjakan
- Vision read slide, transcribe semua angka + feature matrix.
- Baca global-memory + audit auth/subscription (Track K / AUTH-01..12) → konfirmasi subscription = shadow domain (0 PRD, live).
- **Code-verified repo BE** (`Desktop/BE satuinbox/omnichannel-satuinbox-be` branch `v2.7.0`): schema package-pricing, subscription, quota-usage, platform; enforcement quota channel.

## Temuan kunci (verdict engine)
- Engine subscription **data-driven & fleksibel** — paket baru mayoritas = KONFIGURASI, bukan dev besar.
- `PackageRulePrice` = {type: AGENT/CHANNEL/BROADCAST/SCREENSHOT, platform, quota, isUnlimited, isAddon}. SCREENSHOT sudah jadi tipe quota.
- `PackagePricing.isCustom` sudah ada → paket Custom tinggal flag.
- `pricingTiers` MONTH/YEAR multiplier → diskon tahunan siap.
- Quota CHANNEL dienforce per-`platform.code` via gRPC `validateQuota` → `QuotaExceededException` (transaksional).
- `Platform.billing.perBroadcast`/`perAccount` → harga broadcast Rp100 WA Web / Meta WA API data-driven.
- Tier ordering dienforce (`LOWER_PACKAGE_NOT_ALLOWED`).

## Gap yang BUTUH dev (bukan config)
1. **Komposisi channel** ("1 WA Web + 1 bebas premium" di Basic) — engine hitung quota count per platform, TIDAK ada constraint komposisi silang. Butuh logika baru / modeling per-platform quota.
2. **"Broadcast 100 per BC"** — ambigu + engine BROADCAST reset bulanan (bukan per-campaign). Mismatch model.
3. **Open API/webhook sebagai Gold-only gate** — perlu cek feature-flag per package (belum terkonfirmasi ada).

## Diskrepansi teks vs gambar (blocker, belum dijawab user — form timeout)
- Harga Silver/Gold tidak disebut di teks; gambar = 699k / 1.499k (dipakai sebagai default).
- "2 member termasuk owner?" — user sendiri tandai belum jelas → OPEN QUESTION.
- Naming A vs B belum final.
- Paket Custom + "screenshot Gold" tidak ada di gambar → proposal baru.

## Output
- Assessment Report: `Assessments/audit/subscription/2026-10-28-package-redesign-change-intake-review.md`

## Next
- Tunggu keputusan user atas 5 open question (harga final, member incl. owner, naming, scope Custom/screenshot, format output lanjutan).
- Auth flow change belum di-scope — tunggu detail dari user.
