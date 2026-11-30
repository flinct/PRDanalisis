# Review Conformity — Subscription vs PRD (Brief v1.2 / S1 v0.4)

**Tanggal:** 2026-11-23 · **Reviewer:** QA/Analyst · **Sumber PRD:** `S1-package-catalog.md` v0.4 (FR-101..120, AC-1..28) · `PRD-subscription-redesign.md` · `design-spec-subscription-inapp.md` v1.4
**Sumber as-built:** katalog live `dev-v2-api.satuinbox.com` (`GET /payment/subscriptions/packages`, `GET /payment/addons/prices` — read-only, 2026-11-23) · kode `payment-service` `integration/full-test` · hasil suite `auth-new` (P4/P5/S1).

---

## A. SESUAI PRD (verified)

| # | PRD | As-built | Bukti |
|---|---|---|---|
| 1 | Harga base 199k / 699k / 1.499k (FR-101) | 199.000 / 699.000 / 1.499.000 | katalog live |
| 2 | Katalog = Basic/Pro/Business (+Custom) saja (AC-1) | 3 paket, naming LOCKED ✓ | katalog live |
| 3 | WA API gate: Basic OFF, Pro/Business ON (FR-104) | `features.waApi` false/true/true | katalog live |
| 4 | Open API & Screenshot → Business-only (FR-105/106) | `openApi`/`screenshotToInternal` true hanya Business | katalog live |
| 5 | Feature-gate resolver `features[]` (FR-120 — dulu GAP) | **SUDAH ADA** di payload paket → gap F-06 CLOSED | katalog live |
| 6 | Kuota MUV 300/500/1000 (FR-102) | `muv.quota` 300/500/1000 | katalog live |
| 7 | Overage MUV **linear per visitor** (FR-111, OQ-13) | `calculateMuvOverageAmount = pricePerUnit × overage` | `muv-overage.util.ts:38` |
| 8 | Model **post-paid arrears**: line-item invoice periode berikut, non-negatif, idempotent, terpisah broadcast Rp100 (FR-111) | `billing_arrears_line` keyed `muv-overage:{companyId}:{periodKey}`; tidak menyentuh wallet | `muv-overage.service.ts` + test [S1-MUV-1] harness |
| 9 | Span-time 1/6/12 bulan tersedia (FR-115) | `billingPeriods` = 1_MONTH/6_MONTH/12_MONTH | katalog live |
| 10 | P5 gate never-subscribed: 403 `SUBSCRIPTION_REQUIRED` | verified suite P5 (flag ON, cache 60s) | run lokal 20 Nov |
| 11 | Broadcast WA Web Rp 100/pesan, terpisah dari MUV (FR-108) | jalur terpisah (komentar kode + test) | `muv-overage.service.ts:30` |

## B. DEVIASI (money path — butuh keputusan PM / perbaikan Eng)

| # | PRD | As-built (dev) | Selisih |
|---|---|---|---|
| D1 | **MUV overage Rp 200/visitor** (Rp200.000/1000; FR-111, AC-8: 520 vs 500 → 20×200 = **Rp4.000**) | **Rp 300/visitor** (`muv.pricePerUnit` semua tier = 300) | **+50%** lebih mahal. ⚠️ **PRD tidak konsisten internal**: FR-111 & tabel §2 & AC-8 = Rp200, tapi `S1 §5` masih menulis *"harga overage Rp 300"* (jejak nilai lama). Seed dev mengikuti nilai lama. Test `[S1-MUV-1]` juga meng-encode **Rp300** → **mengunci deviasi**, harus dikoreksi saat harga dikunci. |
| D2 | **Add-on member per tier** 99k/149k/199k per member/bln, context-aware (FR-107, AC-5, AC-17) | **flat Rp350.000** (`members/AGENT`) untuk semua tier | 3,5× harga PRD tier Business; tidak context-aware |
| D3 | **Add-on channel Rp300.000 flat**/jenis/bln (FR-113; WA API on hold di Basic / benefit Pro — OQ-14) | **per jenis berbeda**: IG/FB/Telegram Rp100k · Email Rp150k · **WA API Rp200k (dijual sebagai add-on!)** | harga tidak sesuai; **WA API dijual** padahal PRD hold/benefit; **Telegram** = platform di luar katalog PRD {Widget, Email, IG, Messenger} |
| D4 | **Add-on akun channel Rp25.000**/akun/bln, semua tier (FR-114, AC-11) | **TIDAK ADA** di `GET /addons/prices` | GAP implementasi (FR-114 belum ada) |
| D5 | **Span-time prepay**: 6 bulan bayar **5**, 12 bayar **10** (FR-115, AC-12; diskon = line-item kredit) | Katalog dev: total 6_MONTH = **6×harga**, 12_MONTH = **12×harga** (tanpa diskon terlihat) | ⚠️ **perlu verifikasi lanjut**: kode `integration/full-test` SUDAH benar (`SUBSCRIPTION_SPAN_BILLED_UNITS {6:5, 12:10}` + line `span_prepay_discount`, `subscription-span.constant.ts:22`) → kemungkinan diskon diterapkan saat assembly invoice (bukan di katalog) ATAU dev belum deploy engine prepay. Uji invoice aktual 6-bulan dengan disposable account (menunggu QA key dev). |

## C. GAP / OPEN

| # | Item | Status |
|---|---|---|
| G1 | **FR-116/117/119** — kuota channel premium gratis (Basic 1/Pro 2/Business semua), pemilihan opsional + **terkunci** (server-side enforce) + peringatan prepay | Tidak terlihat di response katalog (`freeChannelQuota`/`freeChannelSelected` tidak ada); guard FR-117 belum terverifikasi ada → diduga **belum diimplementasi** (FE+BE) |
| G2 | **OQ-11** — upgrade/downgrade/cancel di tengah komitmen span 6/12 bulan | **OPEN** (money blocker, PM) |
| G3 | **OQ-15** — kuota channel gratis tak terpakai saat renewal: hangus/tetap? | **OPEN** (PM) |
| G4 | **A-13 / OQ-10** — definisi "unique visitor" (dedup lintas channel) | **OPEN** (money; MUV counter sudah ada di BE: `MuvVisitorMarker/MuvUsageCounter/MuvPeriodCloseService`) |
| G5 | Invoice dibatalkan berstatus **`failed`** (enum tanpa `cancelled`) | deviasi lifecycle (S3/S6) — tercatat summary 2026-11-20 |
| G6 | PPN config 0% → baris PPN tidak tampil (S6 FR-605) | belum terverifikasi di invoice aktual |
| G7 | Quota per tier (AGENT 2/3/5 · CHANNEL 2/4/unlimited · WA Web 1/3/3) + max add-on (member 100, akun per jenis) | Basic terkonfirmasi dari deskripsi paket; Pro/Business + max-limit belum terverifikasi detail |
| G8 | Add-on in-app (FR-118, efektif periode berikutnya, AC-19..23) | belum terverifikasi (butuh tenant ber-subscribe aktif) |

---

## Verdict

**Struktur & gate: SESUAI** (tier, harga base, WA API/Open API/Screenshot gate, kuota MUV, formula overage linear, arrears, P5 gate). **Harga add-on & MUV overage: TIDAK SESUAI** — 4 deviasi harga (D1–D4) yang seluruhnya adalah *money path*, plus 1 butuh verifikasi (D5 span prepay). Satu FR hilang sama sekali (D4 add-on akun channel). Sebagian deviasi tampak mengikuti **nilai pra-Brief v1.2** (harga add-on lama, overage Rp300) → indikasi **seed/config dev belum ikut revisi PM 2026-11-19**.

**Rekomendasi (urut):**
1. PM tutup dulu inkonsistensi PRD D1 (Rp200 vs Rp300 di §5) — jangan biarkan PRD menunjuk dua angka.
2. Seed/config dev disamakan ke Brief v1.2: overage Rp200/visitor, add-on member per-tier, add-on channel Rp300k flat, tambah add-on akun Rp25k (FR-114), cabut/bekukan penjualan WA API add-on (OQ-14) dan platform Telegram (di luar katalog PRD).
3. Verifikasi invoice 6-bulan aktual (D5) setelah QA key dev tersedia — pastikan line `span_prepay_discount` muncul dan tertagih 5/10.
4. Koreksi test `[S1-MUV-1]` (Rp300 → Rp200 setelah diputus) — jangan mengunci deviasi jadi PASS.
5. Implementasi FR-116/117/119 (G1) + putuskan OQ-11/OQ-15 (G2/G3).
