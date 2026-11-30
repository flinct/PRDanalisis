# Sub-PRD S1 — Package Catalog Redesign (Basic / Pro / Business)

> **Phase:** S1 dari 6 | **Mode:** Standard | **Prioritas:** HIGH (fondasi)
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S1-package-catalog.md`
> **Version:** `v0.4` (Draft — PRE-FREEZE) | **Previous:** v0.3 | **Tanggal:** 2026-11-19
> **Perubahan v0.4 (2026-11-19, PM):** MUV overage → **Rp 200.000 / 1000 MUV**; **kuota channel premium gratis per tier** (Basic 1 / Pro 2 / Business semua) menggantikan "WA Web + 1 semua tier"; pemilihan opsional + terkunci + peringatan saat bayar (FR-116/117/119, AC-16, AC-24..27); WA API Basic **on hold**; fix sisa angka lama span-time 12 bln (bayar 10). Brief `v1.2`.
> **Source (FR induk):** `PRD-subscription-redesign.md` §6 (FR-100) · Change Intake Brief `subscription-muv-addon-spantime-change-intake-brief.md` (2026-11-04) · assessment `2026-10-28-package-redesign-change-intake-review.md` v1.1
> **Evidence:** BE `v2.7.0` `3e2d9bc1` (engine `package_pricing_rules` data-driven). ⚠️ verify di `prod-2.8.1` (MUV type, add-on channel type, span-time prepay).
> **Depend:** — (fondasi; S2/S3/S5/S6 depend padanya)

---

## ⚠️ Governance Notice
PRE-FREEZE. Money path. **Naming LOCKED (PM 2026-11-04): Basic / Pro / Business / Custom** (mengganti Flow/Connect/Command). MUV + add-on channel/akun + span-time = perubahan money path — regresi billing wajib.

## 0. Ringkasan
Ganti **total** katalog paket → 3 paket baru (Basic/Pro/Business) + jalur Custom. Harga base **tetap** (199/699/1.499k). Tambah: **metrik MUV** (quota + overage arrears), **add-on channel & akun channel**, **span-time 1/6/12 bulan** (diskon prabayar). Mayoritas numerik = config/seed di atas engine data-driven; MUV counter + overage billing + span-time prepay + add-on channel type = **dev baru**.

> **Perubahan vs v0.1:** naming Flow/Connect/Command → Basic/Pro/Business; +MUV; +add-on channel & akun; +span-time. Model broadcast Rp 100/pesan **TETAP** (MUV = entity terpisah, bukan pengganti).

---

## 1. Tujuan & Non-Tujuan

**Tujuan:** seed 3 paket Basic/Pro/Business; deprecate paket lama; quota per-type per tier (termasuk **MUV**); add-on (member + channel + akun channel); span-time prepay; feature-gate resolver (shared S2/S6).
**Non-tujuan:** Custom provisioning (S2), lifecycle (S3), migrasi existing (S5), billing contract detail/PPN (S6). Harga base **tidak** berubah.

---

## 2. Spesifikasi Paket (LOCKED 2026-11-04)

| Atribut | Basic (199k) | Pro (699k ⭐) | Business (1.499k) |
|---|---|---|---|
| Team member | 2 | 3 | 5 |
| Add-on member/bln | 99k | 149k | 199k |
| Maks channel aktif | 2 (1 WA Web + 1 premium bebas) | 4 | semua |
| WA Web account | 1 | maks 3 | maks 3 |
| WA Business API | ❌ | ✅ | ✅ |
| Channel premium gratis (Widget/Email/IG/Messenger) — **opsional, dipilih sekali & terkunci** | **1** bebas pilih | **2** bebas pilih | **semua** (otomatis aktif) |
| **Kuota MUV / bln** | **300** | **500** | **1000** |
| **MUV overage** | **Rp 200.000 / 1000 MUV** (= Rp 200/visitor, post-paid arrears) | Rp 200.000 / 1000 MUV | Rp 200.000 / 1000 MUV |
| **Add-on channel** (buka jenis saluran) | **Rp 300.000** (IG/FB/Widget/Email; **WA API on hold**) | **Rp 300.000** (jenis yang belum aktif) | ❌ (semua channel sudah termasuk) |
| **Add-on akun channel** (tambah >1 akun dlm 1 channel) | **Rp 25.000** | **Rp 25.000** | **Rp 25.000** |
| Omnichannel / Sales+Ticketing / Statistic+Export | ✅ full | ✅ | ✅ |
| Broadcast WA Web | Rp 100/pesan | Rp 100/pesan | Rp 100/pesan |
| Broadcast WA API | ❌ | ✅ harga Meta | ✅ harga Meta |
| Open API & webhook | ❌ | ❌ | ✅ |
| Screenshot → internal app | ❌ | ❌ | ✅ |

> **Free tier MUV = 300** (konteks free / sebelum subscribe — di luar 3 paket berbayar). Custom = instance terpisah per-company (S2), bukan kolom di sini.
>
> **Add-on channel vs add-on akun channel (LOCKED):**
> - **Add-on channel (Rp 300k)** = membuka **jenis saluran baru** (IG, WhatsApp API, Facebook Messenger, Email, Widget) di luar kuota channel paket. Hanya **Basic & Pro** (Business sudah semua channel). **WA API tidak ditawarkan di Basic (on hold, PM 2026-11-19)** — Pro mendapat WA API sebagai benefit paket.
> - **Add-on akun channel (Rp 25k)** = menambah **lebih dari 1 akun dalam 1 channel** (mis. 2 akun WA Web). Berlaku **semua tier**.

### 2.1 Span-time (LOCKED)
| Durasi | Dibayar | Efektif |
|---|---|---|
| 1 bulan | 1 bulan | harga penuh |
| 6 bulan | **5 bulan** | diskon 1 bulan (prabayar) |
| 12 bulan | **10 bulan** | diskon 2 bulan (prabayar) |

> Diskon = line-item kredit prabayar atas harga base paket. PPN atas net (verify S6, OQ-10). Berlaku saat subscribe & renewal.

---

## 3. Functional Requirements

| ID | Requirement | Config/Dev |
|---|---|---|
| FR-101 | Seed 3 paket aktif: **Basic 199k · Pro 699k (⭐) · Business 1.499k** + jalur Custom. IDR/bln. Naming LOCKED (PM 2026-11-04). | Config (`PackagePricing`) |
| FR-102 | Quota per-type: AGENT (2/3/5), CHANNEL (2/4/unlimited), WA Web (1/3/3), BROADCAST fee-based, **MUV (300/500/1000)**. | Config (`PackageRulePrice`) + **Dev (MUV type baru)** |
| FR-103 | **Basic** komposisi channel: 1 WA Web + **1 channel premium gratis** bebas pilih dari {Widget, Email, IG, Messenger} (opsional, terkunci setelah dipilih — FR-116/117). WA API **tidak** tersedia di Basic (on hold). | **Dev (PKG-01)** |
| FR-104 | WA Business API gate: Basic OFF, Pro/Business ON. | Config + gate |
| FR-105 | Open API & webhook gate: Business-only. | **Dev (PKG-03, pakai resolver FR-120)** |
| FR-106 | Screenshot→internal gate: Business-only (depend FR-105). | **Dev (PKG-04)** |
| FR-107 | Add-on member per tier: 99k/149k/199k per member/bln. | Config (`isAddon`) |
| FR-108 | Broadcast WA Web Rp 100/pesan; WA API harga Meta (no upscale). **TETAP — entity terpisah dari MUV.** | Config (`Platform.billing.perBroadcast`) |
| FR-109 | Paket lama `isActive:false` (deprecate) — tak muncul di katalog self-serve. | Config |
| FR-110 | Urutan tier (`LOWER_PACKAGE_NOT_ALLOWED`): Basic<Pro<Business. | Config |
| FR-111 | **MUV overage charge**: Rp 200 × (MUV aktual - kuota) bila MUV > kuota tier (= Rp 200.000 / 1000 MUV), dihitung **linear per visitor** (OQ-13). Model **post-paid arrears** → masuk invoice periode berikut (BUKAN wallet pre-paid). | **Dev (overage billing — money path)** |
| FR-112 | **MUV counter**: hitung unique visitor per tenant per periode bulanan dari **semua channel**. Reset tgl 1 00:00 WIB (align broadcast, OQ-08). Definisi "unique visitor" (dedup lintas channel) = **OQ-10 OPEN**. | **Dev (counter engine — money path)** |
| FR-113 | **Add-on channel** (buka jenis saluran: IG/WA API/FB/Email/Widget) Rp 300k. Hanya tier **Basic & Pro**; **WA API tidak ditawarkan di Basic (on hold)**. Menaikkan kuota CHANNEL + membuka gate channel type. | **Dev (addon channel type) + Config harga** |
| FR-114 | **Add-on akun channel** (tambah >1 akun dalam 1 channel) Rp 25k. **Semua tier**. Menaikkan kuota akun per channel. | **Dev (addon akun type) + Config harga** |
| FR-115 | **Span-time** 1/6/12 bulan. 6 bln dibayar 5; 12 bln dibayar 10 (diskon prabayar atas harga base). Berlaku subscribe + renewal. | **Dev (prepay discount + proration × span-time — money path) + Config** |
| FR-116 | **Kuota channel premium gratis per tier** (benefit paket, bukan add-on): **Basic 1 · Pro 2 · Business semua** dari {Widget, Email, IG, FB Messenger}. WA Web selalu aktif (terkunci); Pro: WA API otomatis aktif (benefit). Pemilihan **opsional** — boleh dipilih saat subscribe **atau ditunda** ke halaman Langganan. Total channel aktif tetap dibatasi FR-102 (Basic 2 / Pro 4). | **Dev (FE + BE: `freeChannelQuota`, `freeChannelSelected[]`)** |
| FR-117 | **Channel gratis terkunci**: setelah owner memilih (saat subscribe atau di Langganan) dan konfirmasi, pilihan **tidak bisa diubah/ditukar**; hanya bisa menambah channel lain lewat add-on (berbayar) / menggunakan sisa kuota yang belum dipakai. Server-side enforce (bukan hanya FE). | **Dev (BE guard)** |
| FR-119 | **Peringatan sebelum bayar** (halaman Benefit & add-on): klik "Lanjut ke pembayaran" pada paket yang punya kuota gratis → tampil kotak peringatan mencolok **di atas tombol**, tombol berubah **"Lanjutkan"** (klik kedua baru lanjut bayar). **Kasus 1** (ada channel gratis dipilih): "channel yang dipilih sudah ditentukan dan tidak bisa diubah". **Kasus 2** (tidak memilih): "channel gratis dapat dipilih nanti di halaman Langganan". Perubahan pilihan membatalkan peringatan. Business (tanpa kuota pilihan) tanpa peringatan. | **Dev (FE)** |
| FR-120 | **Feature-gate resolver** `plan → features[]` + `entitlement ∩ owner-ceiling ∩ role`, enforce server-side. **SHARED** — dikonsumsi S2 (Custom flag) & S6. | **Dev (F-06 — GAP: `features[]` belum ada di schema, verified BE v2.7.0)** |

---

## 4. Acceptance Criteria

- **AC-1** Katalog menampilkan **hanya** Basic/Pro/Business + Custom; paket lama absen.
- **AC-2** Owner Basic connect channel ke-3 → ditolak `QuotaExceededException` (maks 2).
- **AC-3** Owner Basic coba tambah 2 channel premium → ditolak (hanya 1 premium bebas, FR-103).
- **AC-4** Owner Basic panggil Open API endpoint langsung → **403 server-side** `FEATURE_NOT_ENABLED` (bukan cuma hidden di FE).
- **AC-5** Add-on member Pro ditagih 149k/member.
- **AC-6** Broadcast WA Web 1 pesan → charge Rp 100 (terpisah dari MUV).
- **AC-7** Downgrade Business→Basic ditolak jika melanggar `LOWER_PACKAGE_NOT_ALLOWED` sesuai aturan existing.
- **AC-8 (MUV)** Tenant Pro dengan MUV 520 (kuota 500) → overage 20 × Rp 200 = Rp 4.000 masuk **invoice periode berikut** (arrears, bukan potong wallet).
- **AC-9 (MUV reset)** MUV counter reset ke 0 pada tgl 1 00:00 WIB; broadcast counter tetap jalan sendiri.
- **AC-10 (add-on channel)** Owner Basic beli add-on channel (Rp 300k) → jenis saluran baru (mis. Instagram) terbuka + kuota channel naik. Business tidak melihat opsi add-on channel.
- **AC-11 (add-on akun)** Owner tier mana pun beli add-on akun channel (Rp 25k) → bisa tambah akun ke-2 di channel yang sama.
- **AC-12 (span-time)** Pilih Pro 6 bulan → ditagih 5 × 699k; periode aktif 6 bulan. Pilih 12 bulan → ditagih 10 × 699k.

---

## 5. Data & Validation
- `PackagePricing`: seed 3 record (Basic/Pro/Business) + `basePrice` (199/699/1.499k), `isActive`, urutan tier.
- `PackageRulePrice`: quota per type × platform per paket + **type `MUV`** (kuota 300/500/1000) + harga overage Rp 300. **GAP: MUV type belum ada di schema (verify prod-2.8.1) — tambah type baru.**
- **MUV counter store**: unique-visitor ledger per tenant per periode (sumber semua channel). Field/collection baru.
- **Add-on channel / akun channel**: type add-on baru di `PackageRulePrice`/`isAddon` (channel Rp 300k Basic&Pro; akun Rp 25k semua tier). **GAP verify.**
- **Span-time**: durasi 1/6/12 + aturan prepay discount (bayar 5/10). Engine punya `pricingTiers`/durasi — verify dukungan diskon prabayar.
- **Channel gratis (FR-116/117)**: per company `freeChannelQuota` (turunan tier: 1/2/all), `freeChannelSelected[]`, `lockedAt`. Validasi server-side: jumlah ≤ kuota; jenis ∈ {Widget, Email, IG, FB}; **WA API tak boleh dipilih gratis di Basic**; update setelah `lockedAt` → ditolak (FR-117).
- `features[]` map per paket (FR-120) — boolean per fitur (openApi, screenshotToInternal, waApi, ...). **GAP: field belum ada (verified BE v2.7.0).**
- Validasi: komposisi channel Basic (FR-103) saat connect; overage MUV non-negatif; add-on channel hanya Basic&Pro.

## 6. Permission / RBAC
| Aksi | Owner | Admin | Agent | SuperAdmin |
|---|---|---|---|---|
| Pilih/upgrade paket + span-time | YES | ❌ | ❌ | ✅ |
| Beli add-on (member/channel/akun) | YES | ❌ | ❌ | ✅ |
| Seed/ubah katalog | ❌ | ❌ | ❌ | ✅ |

## 7. Dependency
**IN:** engine `package_pricing_rules` (ADA — schema punya name/basePrice/rulePrice[type × platform × quota × isUnlimited × isAddon]/pricingTiers/isActive/isCustom, code-verified v2.7.0). **Belum ada:** `features[]` (FR-120), MUV type (FR-112), add-on channel type (FR-113), span-time prepay discount (FR-115) → GAP dev. Verify prod-2.8.1.
**OUT:** S2 (Custom pakai resolver FR-120), S3 (lifecycle pakai paket + span-time), S4 (MUV overage = money path), S5 (migrasi target paket), S6 (feature-gate + MUV arrears billing + prepay PPN), auth P4 (katalog + add-on offer + span-time di D4).

## 8. Impact Area
- payment-service (seed, proration re-test × span-time, MUV overage billing, add-on charge), channel-service (enforcement quota channel/akun via gRPC + MUV visitor counting dari semua channel), api-gateway open controller (FR-105 gate), FE manage-package + add-on UI.
- **MUV counter dari semua channel = HIGH perf risk** — WAJIB zero-perf: visitor counting async/event-driven, bukan DB-hit per request di hot path (NFR-001).
- **Money path (FR-111/112/115)** = regresi billing wajib.

## 9. Open Questions
| ID | Pertanyaan | Status |
|---|---|---|
| OQ-08 | MUV reset tgl 1 00:00 WIB? | ASSUMED ya (align broadcast F-11) — PM verify |
| OQ-10 | Definisi "unique visitor" (dedup lintas channel? per identity? per periode?) | **OPEN (blocker money)** — PM + Eng |
| OQ-11 | Span-time prepay: upgrade/downgrade/cancel di tengah komitmen 6/12 bln | **OPEN (blocker money)** — PM |
| OQ-12 | Business: add-on akun channel saja (channel sudah unlimited)? | ASSUMED ya |
| OQ-13 | Format MUV overage "Rp 200.000 / 1000 MUV": linear per visitor (Rp 200 × selisih) atau per blok 1000 dibulatkan ke atas? | **ASSUMED linear** — PM konfirmasi (money) |
| OQ-14 | WA API di Basic ON HOLD — kapan & berapa harga dibuka? | LOCKED sementara: hold (PM 2026-11-19) |
| OQ-15 | Kuota channel gratis yang tidak pernah dipilih: hangus saat renewal atau tetap tersedia selama paket aktif? | ASSUMED tetap tersedia — PM konfirmasi |

## 10. Traceability
FR-101..110 ← induk §6 + Brief 2026-11-04. FR-111/112 ← MUV (Brief). FR-113/114 ← add-on channel/akun (Brief). FR-115 ← span-time (Brief). FR-120 ← F-06.


---

## 11. Add-on Detail & Channel Activation (LOCKED PM 2026-11-04 batch 2)

> Plan: `Assessments/audit/subscription/2026-11-04-addon-flow-detail-plan.md`. Semua add-on **recurring/bulan**.

### 11.1 Aturan add-on
| Item | Harga | Max | Recurring | Catatan |
|---|---|---|---|---|
| Add-on member | ikut paket aktif (Basic 99k / Pro 149k / Business 199k) /member/bln | **100** (terpisah dari kuota paket) | ya | FR-107. Total = kuota + add-on |
| Add-on channel (buka jenis) | Rp 300.000 /jenis/bln | Basic: 4 jenis (IG/FB/Widget/Email — **WA API on hold**) · Pro: jenis yang belum aktif | ya | FR-113. Business NA (sudah semua). Jenis yang sudah masuk kuota gratis **tidak** bisa dibeli lagi |
| Add-on akun channel | Rp 25.000 /akun/bln (flat) | WA Web 10 · WA API 10 · Widget 20 · Email 10 · FB 10 · IG 10 | ya | FR-114. Hanya jenis yang sudah aktif/dibuka |

### 11.2 Benefit & add-on (user baru) — FR-116/117/119 (REVISI v0.4)
> **Menggantikan** layar terpisah "Aktifkan Channel" (canvas `I7PVC`) + "Add-on" (`pjtSY`) dengan **satu halaman "Benefit & add-on"** setelah pilih paket + durasi, sebelum pembayaran. Ringkasan biaya sticky di kanan.
- **Kartu paket** memuat "Pilih channel aktif Anda": WA Web **Otomatis aktif** (terkunci); Pro: WA API **Benefit Paket Pro** (terkunci); kuota channel premium gratis **Basic 1 / Pro 2 / Business semua (otomatis aktif, tanpa pilihan)**. Penghitung `n/N dipilih`; kuota penuh → sisa baris nonaktif.
- **Opsional:** tombol bayar tetap aktif walau belum memilih. Pilihan boleh ditunda ke halaman **Langganan** (kartu "Channel aktif").
- **Terkunci:** setelah pembayaran/Simpan, channel gratis yang dipilih **tidak bisa diubah** (FR-117). Sisa kuota yang belum dipakai tetap bisa dipilih belakangan (sekali, lalu terkunci).
- **Peringatan saat klik bayar** (FR-119): dua kasus (dipilih / tidak dipilih) — lihat FR-119, AC-25/26. Kotak peringatan harus **mencolok** (kontras tinggi, ikon, `role=alert`), di **atas** tombol; tombol berubah "Lanjutkan".
- **Tiga add-on** berbentuk kartu collapsible (tombol +/−), tertutup secara default: member (stepper total, min = kuota paket, maks kuota + 100), channel (Rp 300k/jenis; jenis yang sudah di kuota gratis terkunci "Benefit pilihan"), akun channel (stepper total; akun bawaan WA Web Basic 1 / Pro & Business 3, lainnya 1; badge `Upgrade +N` = tambahan sebenarnya). **Menutup kartu add-on menghapus isiannya** dan menampilkan notice "Jika bagian ini ditutup, perubahan yang sudah Anda buat akan hilang".
- **Basic:** WA API **tidak** bisa dipilih gratis dan **tidak** bisa dibeli via add-on (on hold, OQ-14; dibuka via config tanpa ubah struktur).
- **Ringkasan biaya:** harga paket × durasi − diskon durasi + add-on (member/channel/akun × durasi) − voucher; **PPN = config global (saat ini 0% → baris PPN tidak tampil, S6 FR-605)**.
- Channel/akun lain = add-on berbayar, recurring.

### 11.3 AC tambahan
- **AC-13** Add-on member stepper tolak input > 100.
- **AC-14** Add-on akun per jenis tolak input > max jenis (mis. Widget > 20).
- **AC-15** Add-on akun hanya muncul untuk jenis channel yang sudah aktif/dibuka.
- **AC-16** User baru: WA Web terkunci aktif; pemilihan channel premium gratis **opsional** (Basic 1 / Pro 2 / Business semua otomatis) — boleh lanjut bayar tanpa memilih. *(Revisi v0.4: sebelumnya "wajib pilih 1".)*
- **AC-17** Harga add-on member = harga tier paket aktif (context-aware).
- **AC-18** Semua add-on tertagih recurring tiap bulan di invoice.

### 11.4 Open (confirm Gate A)
- **A2** max member 100 sama semua tier (ASUMSI ya).
- **A4 (CLOSED v0.4, PM 2026-11-19)** ~~channel awal WA Web+1 semua tier~~ → **dibatalkan.** Kuota channel premium gratis **berbeda per tier** (Basic 1 / Pro 2 / Business semua); pembeda tier kembali ke kuota + WA API + Open API.

### 11.5 In-app Add-on (existing subscriber — paket SUDAH aktif) — FR-118 (BARU)

> Beda dari 11.2 (onboarding/subscribe pertama). Ini jalur **owner yang sudah punya paket aktif** mau tambah add-on dari dalam app. Canvas verified: entry `BMIQW` (Subscription Page) → `pjtSY` (Add-on Management). Design: `design-spec-subscription-inapp.md` §12.

```mermaid
flowchart TD
    OV["Settings › Subscription (BMIQW)<br/>paket aktif + usage cards"] --> CARD["Card 'Add-on' → CTA 'Tambah member / channel'"]
    CARD --> AM["Add-on Management (pjtSY)"]
    AM --> M["Member (stepper, max 100, harga ikut tier aktif)"]
    AM --> CH["Channel — buka jenis (Rp 300k/bln, Basic&Pro; Business disabled)"]
    AM --> AK["Akun channel (Rp 25k/akun/bln, semua tier; hanya jenis aktif)"]
    M --> SUM["Ringkasan add-on + total"]
    CH --> SUM
    AK --> SUM
    SUM --> PAY["'Lanjutkan pembayaran' → widget APIBayar"]
    PAY --> EFF["Berlaku mulai periode penagihan BERIKUTNYA (align proration)"]
```

**Aturan kunci (beda vs onboarding 11.2):**
- Entry = **in-app** (Settings › Subscription), bukan step onboarding. Add-on bisa ditambah/dikurangi kapan saja selama paket aktif.
- **Efektif periode berikutnya** (tidak langsung prorata detik itu) — align downgrade timing (S3 FR-308). Line-item taxable (S6 FR-610).
- Harga add-on member **context-aware** = tier paket aktif saat ini (Basic 99k / Pro 149k / Business 199k).
- Add-on channel (buka jenis) **Basic & Pro saja**; Business disabled (semua channel sudah termasuk).
- Add-on akun channel hanya untuk jenis yang **sudah aktif/dibuka**; semua tier.
- Pembayaran add-on lewat **widget APIBayar** (reuse jalur P4 D5), bukan UI metode in-house.

### 11.6 FR & AC — in-app add-on

| ID | Requirement | Config/Dev |
|---|---|---|
| **FR-118** | **In-app Add-on management**: owner dengan paket aktif dapat menambah/mengurangi add-on (member/channel/akun channel) dari Settings › Subscription. Perubahan efektif **periode penagihan berikutnya**, tertagih sebagai line-item recurring. Pembayaran via widget APIBayar. | **Dev (FE screen + BE add-on mutation + proration-next-cycle) + Config harga** |

- **AC-19 (in-app entry)** Owner paket aktif buka Settings › Subscription → card "Add-on" tampil → klik "Tambah member / channel" → masuk Add-on Management.
- **AC-20 (efektif berikutnya)** Tambah add-on dari in-app → tidak langsung ditagih/aktif detik itu; berlaku & tertagih mulai periode penagihan berikutnya.
- **AC-21 (context price)** Harga add-on member = tier paket aktif (Pro → 149k), bukan harga tier lain.
- **AC-22 (Business channel disabled)** Owner Business buka Add-on Channel (buka jenis) → opsi disabled + note "semua channel sudah termasuk".
- **AC-23 (kurangi add-on)** Owner hapus add-on existing → kredit/penyesuaian berlaku periode berikutnya (bukan refund tengah periode).
- **AC-24 (Pro 2 gratis)** Owner Pro memilih 2 channel premium gratis → biaya channel Rp 0; channel ke-3 premium hanya via add-on Rp 300k.
- **AC-25 (peringatan, kasus 1)** Owner memilih ≥1 channel gratis lalu klik "Lanjut ke pembayaran" → kotak peringatan di atas tombol memuat "tidak bisa diubah"; tombol jadi "Lanjutkan"; klik kedua → widget pembayaran. Mengubah pilihan setelah peringatan → peringatan hilang, tombol kembali "Lanjut ke pembayaran".
- **AC-26 (peringatan, kasus 2)** Owner tidak memilih apa pun lalu klik bayar → peringatan "channel gratis dapat dipilih nanti di halaman Langganan"; tombol "Lanjutkan".
- **AC-27 (pilih di Langganan, lalu terkunci)** Owner yang menunda membuka Langganan → kartu "Channel aktif" + badge sisa kuota; memilih & Simpan → channel terkunci, kuota sisa 0, baris tidak bisa diklik lagi; API ubah/tukar → ditolak.
- **AC-28 (Basic WA API hold)** Owner Basic: WA API tidak bisa dipilih gratis dan tidak muncul sebagai opsi add-on yang bisa dibeli (ditandai "Belum tersedia untuk Basic").
