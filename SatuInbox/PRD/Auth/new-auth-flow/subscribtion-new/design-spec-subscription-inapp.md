# Design Spec — Subscription In-App (Manage · Upgrade/Downgrade · Custom Provisioning)

> **Artifact Type:** Design Spec (visual/UX, screen-by-screen) — **untuk tim Design** — referensi canvas pen `auth.pen`
> **Owner:** Design (PM: Dany Christian) — Engineering Lead: Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md`
> **Version:** `v1.5` | **Previous:** v1.4 | **Tanggal:** 2026-11-19 | **Status:** Draft (PRE-FREEZE)
> **Perubahan v1.5 (2026-11-19):** §7 timeline: grace 14 hari (bukan +7); + §14 **Perpanjang paket**.
> **Perubahan v1.4 (2026-11-19):** + §12.2 kartu **Channel aktif** di Langganan (pilih sisa kuota channel gratis → terkunci); MUV overage Rp 200.000/1000 MUV.
> **Perubahan v1.2 (2026-11-04):** naming → Basic/Pro/Business (PM lock); + surface **Add-on management** (member/channel/akun) + **MUV usage** di overview. Lihat §3/§12.
> **Design source (authoritative):** canvas pen `C:/Users/MyBook SAGA 12/Documents/auth.pen` — screen SUB·* diekstrak via pencil MCP. **v1.1 = disinkronkan ke state canvas aktual 2026-10-30** (lihat ⚠️ di bawah).

> ## ⚠️ Koreksi v1.1 (2026-10-30) — baca sebelum section lain
>
> Spec v1.0 **tidak sinkron** dengan canvas. Disesuaikan ke pen aktual (hasil ekstraksi `Get` per node):
> 1. **Node Manage Subscription dipakai ulang jadi grid "Manage Paket".** `RHLV9` sekarang = **grid 4 tier** (Basic/Pro/Business/Custom), BUKAN overview. Keputusan PM 2026-10-30: grid Manage Paket resmi menempati `RHLV9`.
> 2. **Overview langganan ada di `BMIQW` ("SUB · Subscription Page")** — current-plan + 4 usage + Channel Terhubung + Pemakaian Broadcast + Lainnya. Inilah yang v1.0 §3 keliru petakan ke `RHLV9`.
> 3. **3 screen hilang dari canvas** (ID v1.0 sudah tidak ada setelah revert): Upgrade/Downgrade (`lSbgT`), Invoice & Billing (`y8GaX`), Dunning/Suspend (`lQjHL`). Grid tier yang dulu di Upgrade/Downgrade kini hidup di `RHLV9`. Invoice & Dunning = **kandidat rebuild** (belum ada di canvas).
> 4. **`XwnuQ` ("Wallet & Top Up") = modal popup** — modal "Top up Wallet Token" (736×678) di atas Subscription Page yang di-dim (3 child: `Full` + `dim` + `modal`). Bukan screen full-page, bukan rusak (lihat §9).
> 5. ID node v1.0 `lSbgT`/`y8GaX`/`lQjHL` = **superseded** (tidak ada di canvas).
> **PRD sumber (requirement):** `PRD-subscription-redesign.md` + sub-PRD `S1-package-catalog` / `S2-custom-package` / `S3-lifecycle`.
> **Design-spec terkait (flow onboarding):** `../design-spec/auth-subscription-design-spec.md` §5 (pilih paket) · §6 (pembayaran) · §7 (banner/lock) — surface onboarding; dokumen INI = surface **in-app** (manajemen subscription setelah login).

---

## 0. Posisi dokumen

Design subscription terbagi 2 permukaan:

| Permukaan | Dokumen | Isi |
|---|---|---|
| **Onboarding flow** (register → pilih paket → bayar) | `../design-spec/auth-subscription-design-spec.md` §5-§9 | D0 Landing, D4 Pilih Paket, D5 Pembayaran, D6 Banner, D7 Lock, D8 Custom KYB |
| **In-app management** (setelah login) | **dokumen ini** | Manage Subscription, Upgrade/Downgrade, Custom Provisioning |

**Naming LOCKED:** Basic (199k) · Pro (699k) · Business (1.499k) · Custom (per-company snapshot).

---

## 1. Design system (sama dengan auth design-spec)

Palette hardcoded hex (no pen variables), font Roboto:
pri `#155dfc` · priD `#1447e6` · priBg `#eff6ff` · bg `#f1f5f9` · card `#ffffff` · border `#e2e8f0` · line `#cad5e2` · text `#1d293d` · muted `#62748e` · faint `#90a1b9` · ok `#16a34a`/`#f0fdf4` · warn `#b45309`/`#fffbeb` · danger `#e11d48`/`#fff1f2`.

Komponen: card (radius 14, border `#e2e8f0`), button primary (fill pri) / ghost (border line), badge pill (padding 4×10 radius 999), stat card (title muted 13 + value pri 22 + sub faint 12).

Shell desktop: 1440×1080, inner `Full` bg `#f1f5f9` padding [40,60] vertical gap 20.

---

## 2. Screen inventory (status canvas — aktual 2026-10-30)

| Screen | Node pen | x, y | Status | PRD |
|---|---|---|---|---|
| **Subscription Page (overview)** | `BMIQW` | 0, 24640 | ✅ ada | S1/S3 |
| **Manage Paket (grid 4 tier)** | `RHLV9` | 0, 25995 | ✅ ada (nama frame masih "Manage Subscription") | S1 |
| **Wallet & Top Up (modal popup)** | `XwnuQ` | 1730, 25995 | ✅ ada (modal top-up di atas overview di-dim) | S4 |
| **Custom Provisioning (SuperAdmin)** | `b7uvTJ` | -2490, 27880 | ✅ ada | S2 |
| **Cancel Subscription** | `d7A0o` | 0, 27880 | ✅ ada | S3 |
| **Proration Preview (konfirmasi)** | `wG7SQ` | 0, 29526 | ✅ ada | S1/S3 |
| ~~Upgrade / Downgrade~~ | ~~`lSbgT`~~ | — | ❌ tidak ada di canvas (grid pindah ke `RHLV9`) | S1 |
| ~~Invoice & Billing~~ | ~~`y8GaX`~~ | — | ❌ tidak ada (kandidat rebuild) | S6 |
| ~~Dunning / Suspend state~~ | ~~`lQjHL`~~ | — | ❌ tidak ada (kandidat rebuild) | S3 |

> **Catatan:** nama frame `RHLV9` di canvas masih "SUB · Manage Subscription (desktop)" walau isinya grid Manage Paket. Overview langganan ada di `BMIQW`. Rename frame = opsional (kosmetik), isi yang authoritative.

---

## 3. Screen: Subscription Page — overview (`BMIQW`)

> Surface utama owner melihat ringkasan langganan aktif. Entry: Settings › Subscription. (Node ini yang v1.0 keliru beri label `RHLV9`.)

| Elemen | Isi |
|---|---|
| Breadcrumb/Header | "Settings › Subscription" + judul **"Langganan"** |
| Hero current-plan (3 zona) | **Paket aktif** Pro + badge "Aktif" (ok) + "Rp 699.000 / bulan · Perpanjang 12 Nov 2026" · **Wallet token** Rp 132.000.000 + chevron · CTA **"Manage paket"** (primary, gear) → ke `RHLV9` |
| Usage cards (5) | **Member** 2/3 (67%) · **Channel terhubung** 3/4 (75%) · **Akun WhatsApp Web** 2/3 (67%) · **Broadcast bulan ini** 1.240 + pill "Rp 100 / pesan" · **MUV bulan ini** 420/500 + pill "overage Rp 200/visitor" (tier Pro) |
| Channel Terhubung (kiri) | 7 channel row (WhatsApp API/Web, Widget, Messenger, Telegram, Instagram, Email) + CTA "Tambah channel" |
| Pemakaian Broadcast (kanan) | WhatsApp Web Broadcast 29 pesan · WhatsApp API Broadcast 9 pesan + callout "Biaya broadcast dihitung per pesan yang berhasil terkirim." |
| Lainnya (3 card) | **Invoice & tagihan** · **Add-on** · **Batalkan langganan** (danger) |

**Design notes:**
- Usage card = pola stat (title muted + value besar + progress bar + footer). Card Broadcast tanpa bar, pakai pill harga.
- "Manage paket" → grid Manage Paket (`RHLV9`, §4). "Batalkan langganan" → Cancel flow (`d7A0o`, §8).
- Badge "Aktif" konsumsi status S3 (active/past_due/suspended).

---

## 4. Screen: Manage Paket — grid 4 tier (`RHLV9`)

> Owner pilih/pindah tier dari dalam app. Entry: CTA "Manage paket" di Subscription Page. (Node ini namanya masih "Manage Subscription" di canvas; isinya grid.)

| Elemen | Isi |
|---|---|
| Topbar | "‹ Kembali ke Langganan" + "SatuInbox Support" |
| Header | **"Manage Paket"** + "Pilih paket yang sesuai dengan kebutuhan Anda. Anda dapat melakukan upgrade atau downgrade paket kapan saja." |
| Summary card (3 zona) | Paket saat ini **Pro** + badge "Aktif" + renewal · **Wallet token** Rp 132.000.000 + chevron · info box "Perubahan paket akan berlaku pada awal periode penagihan berikutnya." |
| 4 card tier | **Basic** Rp 199.000 (2 member · 2 channel: 1 WA Web + 1 premium · modul Omnichannel/Ticketing/Statistic · Broadcast WA Web Rp 100) — footnote add-on 99k — tombol **"Downgrade ke Basic"** · **Pro** Rp 699.000 (highlight biru 2px + pill "Paket saat ini"; 3 member · maks 4 channel · maks 3 WA Web · WA API no-upscale) — footnote 149k — tombol disabled **"Paket saat ini"** · **Business** Rp 1.499.000 (5 member · semua channel · Open API & webhook · screenshot premium) — footnote 199k — tombol primary **"Upgrade ke Business"** · **Custom** "Hubungi Sales" (quota custom · negosiasi harga · provisioning via sales) — tombol **"Hubungi Sales"** |
| Banner bawah | "Perubahan paket akan diproses pada awal periode penagihan berikutnya. Data, channel, dan wallet token Anda tetap aman." |

**Design notes:**
- Paket aktif (Pro) = **highlighted + tombol disabled** (tak bisa pilih sendiri). Tiap card punya tombol sekunder "Lihat detail fitur →".
- Harga/benefit/naming = sesuai spec paket (change-intake §2, naming LOCKED Basic/Pro/Business/Custom).
- Downgrade → hormati `LOWER_PACKAGE_NOT_ALLOWED` (S1 FR-110) + proration preview (`wG7SQ`, §10) sebelum konfirmasi.
- Custom → bukan self-serve, arahkan ke Contact CS (flow P6 auth).
- Card top-aligned, tinggi tak sama (feature list beda panjang) — sengaja, bukan bug.

---

## 5. Screen: Custom Provisioning — SuperAdmin (`b7uvTJ`)

> SuperAdmin/Sales membuat paket Custom untuk 1 company (snapshot + feature flag). Entry: panel admin (sisi internal, bukan owner).

| Elemen | Isi |
|---|---|
| Header | **"Custom Provisioning"** |
| Subtitle | "SuperAdmin · buat paket Custom per-company (snapshot paket dasar + feature flag). **1 instance = 1 company.**" |
| Card: Company | value "PT Contoh" + "target provisioning" + tombol **Pilih company** |
| Card: Paket dasar | value "Pro" + "disalin jadi snapshot" + tombol **Ganti dasar** |
| Card: Feature flags | value "3 aktif" + "Open API · Webhook · Screenshot" + tombol **Kelola flag** |
| Card: Status | value "Draft" + "belum ter-provision" + "identifier: cust-xxxx" + tombol **Provision** |

**Design notes (dari S2 model):**
- **Snapshot:** "Paket dasar" (Pro) di-**salin** jadi record `PackagePricing` baru `isCustom:true`, scoped ke company terpilih. Ubah paket dasar global **tak** memengaruhi snapshot ini (S2 FR-201/202).
- **1 instance = 1 company:** company lain custom → identifier berbeda (`cust-yyyy`). Status "Draft" → "Provisioned" setelah tombol Provision.
- **Feature flags** (Open API/Webhook/Screenshot) = reuse resolver `plan → features[]` (S1 FR-120 = S2 FR-203).
- Akses: **hanya Sales/SuperAdmin** (S2 FR-207) — screen ini tidak terlihat owner.

---

## 6. Screen: Invoice & Billing (`y8GaX`)

> Owner lihat riwayat invoice + unduh PDF + bayar yang jatuh tempo. Entry: link "Invoice & tagihan" di Manage.

| Elemen | Isi |
|---|---|
| Header | **"Invoice & Tagihan"** + "Riwayat pembayaran langganan Pro. Unduh PDF per invoice." |
| Invoice cards (3) | INV-202611-0042 Rp 699.000 · 12 Nov · LUNAS · Unduh PDF · INV-202610-0041 · LUNAS · Unduh PDF · INV-202609-0040 · **JATUH TEMPO** (merah) · Bayar |
| Summary card | **Total 2026** Rp 8.388.000 · 12 invoice · 1 jatuh tempo · PPN termasuk · Bayar tagihan |

**Design notes:** status LUNAS/JATUH TEMPO beda warna (ok/danger). Jatuh tempo → tombol "Bayar" (bukan Unduh). PPN termasuk (S6 FR-605). Credit-note (S6 FR-604) = kandidat detail invoice.

## 7. Screen: Dunning / Suspend State (`lQjHL`)

> State saat invoice tak dibayar — timeline eskalasi. Reuse route-lock P5 saat suspend.

| Elemen | Isi |
|---|---|
| Header | **"Tagihan jatuh tempo"** + "Invoice INV-… belum dibayar. Bayar sebelum masa tenggang habis agar akun tidak di-suspend." |
| Timeline (4) | **Past due** H+0 (oranye) · fitur lewat jatuh tempo · Bayar sekarang · **Reminder** H-3/H-0 (biru) · email dunning · **Grace** 14 hari (amber) · fitur masih aktif + banner masa tenggang · **Suspend** +14 hari (merah) · fitur terkunci (route-lock), owner login lalu dipaksa pilih/perpanjang paket · Bayar untuk buka _(terminate DI-HOLD — tidak ditampilkan)_ |

**Design notes (S3 FR-302/303):** timeline warna eskalasi (oranye→biru→amber→merah). Hanya tahap butuh aksi (Past due, Suspend) punya tombol. Suspend = route-lock reuse auth P5. Angka H-3/+7/+14 = ASSUMED (A-8). Suspend = state akhir aktif; terminate DI-HOLD.

## 8. Screen: Cancel Subscription (`d7A0o`)

> Konfirmasi cancel — berhenti akhir periode. Entry: link "Batalkan langganan" di Manage.

| Elemen | Isi |
|---|---|
| Header | **"Batalkan Langganan"** + "Paket Pro akan berhenti di AKHIR periode (12 Nov 2026). Kamu tetap bisa pakai semua fitur sampai tanggal itu." |
| Info cards (4) | **Akses** s/d 12 Nov · fitur aktif sampai akhir periode · **Tetap berlangganan** (biru primary) · **Sisa token** Tetap · bisa dipakai s/d habis · **Data** Aman · tersimpan · **Reaktivasi** Kapan saja · tak ada biaya · **Batalkan langganan** (merah danger) |

**Design notes (S3 FR-304):** cancel efektif akhir periode (bukan langsung). Sisa token tetap bisa dipakai (A-6). CTA "Tetap berlangganan" = primary (default aman), "Batalkan langganan" = danger. Data aman (retensi).

## 9. Screen: Wallet & Top Up — modal popup (`XwnuQ`)

> Top up saldo token broadcast. Pola = **modal popup** di atas Subscription Page yang di-dim. Entry: CTA "Top up" / card Wallet di overview. (3 child: `Full` background overview + `dim` overlay + `modal`.)

| Elemen | Isi |
|---|---|
| Backdrop | Subscription page overview di-dim (slate `#0F172A` ~30%) |
| Modal header | ikon wallet + **"Top up Wallet Token"** + "Top up saldo token untuk kebutuhan broadcast Anda." + close X |
| Input nominal | label "Nominal top up (Rp)" + field `100.000` |
| Preset chips | 100.000 (selected) · 200.000 · 300.000 · 400.000 · 500.000 · 1.000.000 · 2.000.000 + helper "Minimum Rp 100.000 · 1 token = Rp 1" |
| Rincian biaya | "Nominal top up (Rp) Rp 100.000" · "Token yang ditambahkan 100.000 token" |
| Info banner | "Token akan ditambahkan setelah pembayaran terkonfirmasi. Pembayaran akan diproses melalui halaman metode pembayaran." |
| Footer | "Batal" (ghost) + "Lanjutkan pembayaran" (primary) |

**Design notes (S4):** 1 token = Rp 1, Rp 100/pesan. Modal 736×678 centered di atas backdrop dim. Top up → widget APIBayar hosted (§8.0 auth design-spec). Idempotency topup (S4 FR-402 = AUTH-12 P0) — webhook replay tak double-credit.

## 10. Screen: Proration Preview / Konfirmasi (`wG7SQ`)

> Review selisih prorata sebelum commit upgrade/downgrade. Entry: tombol "Upgrade ke X" di grid Manage Paket (`RHLV9`, §4).

| Elemen | Isi |
|---|---|
| Header | **"Konfirmasi Upgrade"** + "Upgrade Pro → Business. Sisa 18 hari periode ini dihitung prorata. Review sebelum konfirmasi." |
| Cards (4) | **Paket sekarang** Pro · Rp 699.000/bln · **Batal** · **Paket baru** Business · Rp 1.499.000/bln · **Prorata periode ini** Rp 480.000 (amber) · selisih 18 hari tersisa · **Tagihan berikutnya** Rp 1.499.000 · mulai 12 Nov · siklus penuh Business · **Konfirmasi upgrade** (biru primary) |

**Design notes:** prorata = (hari tersisa / hari bulan) × selisih harga — 18/30 × 800.000 = 480.000 (verify divisor 30-day di billing engine). Downgrade: efektif tgl 1 (bukan prorata langsung, S3 FR-308). Batal (ghost) + Konfirmasi (primary) di ujung berlawanan.

---

## 12. Screen: Add-on Management (BARU 2026-11-04)

> Owner existing kelola add-on dari dalam app. Entry: card **"Add-on"** di Subscription Page overview (`BMIQW`) → "Tambah member / channel". Juga dipakai di onboarding (P4-N10) setelah pilih paket.

| Elemen | Isi |
|---|---|
| Header | **"Add-on"** + "Tambah kapasitas di luar paket Anda. Berlaku mulai periode penagihan berikutnya." |
| Tab / section | **Member** · **Channel** · **Akun channel** |
| Add-on Member | per tier (Basic 99k / Pro 149k / Business 199k) per member/bln + stepper jumlah + subtotal |
| Add-on Channel | **buka jenis saluran** (Instagram / WhatsApp API / Facebook Messenger / Email / Widget) Rp 300.000 — **hanya Basic & Pro** (Business: disabled + note "semua channel sudah termasuk") |
| Add-on Akun Channel | **tambah >1 akun dalam 1 channel** (mis. akun WA Web ke-2) Rp 25.000 — **semua tier** + pilih channel target |
| Ringkasan | daftar add-on terpilih + total + "Lanjutkan pembayaran" (→ widget APIBayar) |

**Design notes:**
- Add-on channel hanya untuk Basic & Pro (FR-113); Business sembunyikan/disable opsi ini.
- Add-on akun channel semua tier (FR-114).
- Perubahan add-on berlaku mulai periode berikutnya (align proration). Line-item taxable (S6 FR-610).
- Sumber requirement: S1 FR-107/113/114, P4-N10 (onboarding offer).

### 12.1 Detail stepper & max (2026-11-04 batch 2)
- **Member:** stepper (max 100), badge "Harga ikut paket aktif: <tier>" (context-aware: Basic 99k / Pro 149k / Business 199k).
- **Channel (buka jenis):** daftar 5 jenis (IG/FB/Widget/WA API/Email) dengan checkbox; yang sudah aktif ditandai "sudah aktif"; buka = Rp 300k/jenis/bln recurring. Business NA.
- **Akun channel:** stepper per jenis yang **sudah aktif**; Rp 25k/akun/bln; max WA Web/WA API/Email/FB/IG 10, Widget 20.
- Canvas desktop: node `pjtSY` (sudah dibangun 2026-11-04). **Catatan 2026-11-19:** jalur *onboarding* kini memakai halaman **Benefit & add-on** (S1 §11.2); `pjtSY` tetap acuan untuk **in-app** Add-on Management, perlu disegarkan agar konsisten (kartu collapsible + notice).

### 12.2 Kartu "Channel aktif" di Langganan (BARU 2026-11-19 — pilih channel gratis belakangan)

| Elemen | Isi |
|---|---|
| Kartu | **"Channel aktif"** — daftar 6 channel: bawaan paket (WA Web "Otomatis aktif", Pro: WA API "Benefit Paket Pro") · pilihan gratis ("Benefit pilihan · terkunci") · add-on ("Add-on") · belum aktif (nonaktif) |
| Badge | **"N kuota gratis tersisa"** bila owner belum memakai seluruh kuota (Basic 1 / Pro 2) |
| Pilih | Baris channel premium bisa dicentang sampai sisa kuota; peringatan amber "Setelah disimpan, channel yang dipilih sudah ditentukan dan **tidak bisa diubah**" |
| Simpan | Tombol **"Simpan pilihan (n/N)"** (disabled bila 0) → toast "Channel gratis tersimpan dan tidak dapat diubah" → baris terkunci |
| Kuota habis | Pesan "Semua kuota channel gratis sudah digunakan. Untuk menambah channel, gunakan add-on." |

Sumber: S1 FR-116/117, AC-27. Business: kartu tampil tanpa pilihan (semua channel otomatis aktif).

## 13. MUV Usage (overview + detail)

> MUV = **Monthly Unique Visitor** dari **semua channel**. Card di overview (§3) + detail opsional.

| Elemen | Isi |
|---|---|
| Card overview | "MUV bulan ini" value `X / kuota` + progress bar + pill "overage Rp 200/visitor" |
| Kuota per tier | Basic 300 · Pro 500 · Business 1000 (free 300) |
| Overage note | "Kelebihan MUV ditagih Rp 200/visitor pada **invoice periode berikutnya**" (post-paid arrears, S1 FR-111) |
| Reset | tgl 1 00:00 WIB (align broadcast) |

**Design notes:** MUV = entity **terpisah** dari broadcast (Rp 100/pesan). Overage arrears (bukan potong wallet). Counter dari semua channel (S1 FR-112).

## 14. Perpanjang paket (BARU 2026-11-19 — canvas belum ada)

> Entry: CTA banner H-10 / masa tenggang / halaman terkunci, dan tombol "Perpanjang / ganti paket" di Langganan. Sumber: P4-N15, S3 FR-310.

| Elemen | Isi |
|---|---|
| Header | Breadcrumb "Langganan › Perpanjang paket" + judul **"Perpanjang paket"** |
| Hero paket | Nama paket + badge status (**Aktif** / **Segera berakhir** / **Masa tenggang** merah / **Berakhir** merah) + harga/bln + keterangan sisa hari / tenggang tersisa / "dihitung dari hari ini" + tombol **"Ganti paket"** |
| Pilih durasi | 3 radio: **1 bulan** · **6 bulan** (badge "Diskon 1 bulan", bayar 5) · **12 bulan** (badge "Diskon 2 bulan", bayar 10); tiap baris menampilkan **tanggal aktif sampai** + harga |
| Add-on aktif | Kartu info bila ada add-on recurring (ikut diperpanjang, tanpa diskon durasi) |
| Catatan | Aktif: "sisa N hari tidak hangus" · Grace: "dihitung dari tanggal berakhir tanpa jeda; hari tenggang tidak menambah masa aktif" · Expired: "dihitung dari hari ini" |
| Ringkasan | Perpanjang [Paket] (N bln) − Diskon durasi + Add-on aktif (× N) [+ PPN config 0%] = Total; CTA **"Lanjut ke pembayaran"** → widget APIBayar |
| Sukses | "Paket [X] berhasil diperpanjang N bulan. Masa aktif sekarang sampai [tanggal]." + baris "Masa aktif sampai" |

**Design notes:** Custom tidak self-serve → toast "diperpanjang lewat CS" + ke Langganan. Never-subscribed tidak punya layar ini (→ D4). Bayar dibatalkan → sisa hari tidak berubah.


## 11. Gap tersisa (kandidat berikutnya)

Status canvas 2026-10-30: **6 screen ada** (Subscription Page overview, Manage Paket grid, Wallet modal popup, Custom Provisioning, Cancel, Proration Preview). **3 screen hilang** vs v1.0. Kandidat rebuild/berikutnya:
- **Invoice & Billing** — tidak ada di canvas, rebuild (S6)
- **Dunning / Suspend state** — tidak ada di canvas, rebuild (S3)
- **Upgrade/Downgrade terpisah** — TIDAK diperlukan lagi (grid tier sudah jadi Manage Paket `RHLV9`); proration preview `wG7SQ` tetap screen konfirmasi
- Invoice **detail** (line-item + PPN + credit-note) — S6
- ~~**Add-on** management~~ → **di-spec §12** (member/channel/akun)
- ~~**MUV usage**~~ → **di-spec §13** (overview card + detail)
- **Mobile** variant tiap screen — semua

---

## Appendix — Peta screen → node pen (aktual 2026-10-30)

| Screen | Node | Isi aktual |
|---|---|---|
| Subscription Page (overview) | `BMIQW` | current-plan + usage + channel + broadcast + lainnya |
| Manage Paket (grid 4 tier) | `RHLV9` | Basic/Pro/Business/Custom (nama frame masih "Manage Subscription") |
| Wallet & Top Up (modal popup) | `XwnuQ` | modal "Top up Wallet Token" 736×678 di atas overview di-dim (child: Full+dim+modal) |
| Custom Provisioning | `b7uvTJ` | Company/Paket dasar/Flags/Status |
| Cancel Subscription | `d7A0o` | Batalkan Langganan (4 info card) |
| Proration Preview | `wG7SQ` | Konfirmasi Upgrade (prorata 480k) |
| ~~Upgrade/Downgrade~~ `lSbgT` | — | ❌ hilang (di-superseded `RHLV9`) |
| ~~Invoice & Billing~~ `y8GaX` | — | ❌ hilang |
| ~~Dunning/Suspend~~ `lQjHL` | — | ❌ hilang |

> Metode canvas: Copy frame terbukti-render + Update teks in-place (lihat skill `satuinbox-prd-workflow` → `references/pen-canvas-new-screens.md`). Insert child baru ke frame kosong = render blank, jangan dipakai.

---

## Next Step (governance)
- **Canvas sync 2026-11-04 (DONE):** tier naming Flow/Connect/Command → Basic/Pro/Business di `WRIND`/`PCGtr`/`DKbNZ`/`BMIQW` + overview current-plan. OPT frames (`JEMSw`/`j8oTiz`) = eksplorasi lama, tidak diubah.
- **Canvas BELUM dibangun (perlu desain):** MUV usage card (overview, §13), span-time picker. Tidak dibuat sebagai frame blank (risiko render pen) — tunggu desain eksplisit. _(Add-on Management screen §12 = **SUDAH dibangun**, node `pjtSY` + entry `BMIQW`, verified 2026-11-05.)_
- **Sinkron spec ↔ canvas (2026-10-30):** spec v1.1 disesuaikan ke 6 screen aktual. `RHLV9` = grid Manage Paket (keputusan PM), `BMIQW` = overview.
- **Rebuild** 2 screen hilang bila diperlukan: Invoice & Billing, Dunning/Suspend. (Wallet top-up `XwnuQ` sudah ada sebagai modal popup.)
- Opsional kosmetik: rename frame `RHLV9` jadi "SUB · Manage Paket (desktop)" agar nama = isi.
- Design = lapisan visual; requirement di sub-PRD S1-S6.
- PRE-BRIEF → wajib Change Intake Brief → Gate A → Freeze sebelum implementasi.
- Sinkron canvas onboarding **SELESAI** (2026-10-29): D4 `DKbNZ` + 11 frame flow nyata (QarLx/JTFiJ/N2kwlN/BWoss/jYwdr/UJb05/yNoJp/bnRJo/yBWiy/h3xJif/E71t6) → Basic/Pro/Business/Custom + harga 199/699/1.499rb. Frame OPT eksplorasi (Basic/Silver/Gold, Essential/Premium, Plus/Pro) & "WhatsApp Business API" (nama produk Meta) sengaja TIDAK diubah.
