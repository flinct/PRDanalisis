# Banner Masa Berakhir Paket — Perilaku Banner Subscription (H-10 / Masa Tenggang)

> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/banner-subscription-expiry.md`
> **Version:** `v1.0` (Draft) | **Tanggal:** 2026-11-25
> **Keterangan:** Dokumen terpisah (permintaan PM, chat 2026-11-25) — konsolidasi perilaku banner "paket akan berakhir" + masa tenggang yang sebelumnya tersebar di design-spec §7 dan P5-N6/N13.
> **Sumber kanonik (jangan definisi ulang):** `design-spec/auth-subscription-design-spec.md` §7 (D6/D6b/D7) · `P5-subscription-gating.md` (P5-N6, P5-N13, P5-N14) · `subscribtion-new/S3-lifecycle.md` (FR-302, FR-309, FR-310). Dokumen ini **mengonsolidasikan perilaku tampil**, bukan mengganti requirement.

---

## 1. Ruang lingkup

Perilaku banner untuk paket yang **akan berakhir / sudah berakhir tapi belum terkunci**:

| Banner | Kondisi | Sifat |
|---|---|---|
| **D6 · Banner Akan Habis (H-10)** | Pre-expiry, ≤10 hari sebelum `endDate` | Peringatan `--warn` |
| **D6b · Banner Masa Tenggang** | Grace, `endDate` sudah lewat s/d +14 hari | Peringatan keras (merah muda) |
| **D7 · Lock pasca-grace** *(konteks saja)* | Grace habis | Bukan banner — full-screen lock + route-lock (lihat P5-N14) |

---

## 2. Aturan tampil (PM 2026-11-25, LOCKED)

Berlaku **identik untuk D6 dan D6b**:

1. **GLOBAL** — tampil di **semua halaman workspace**, termasuk **Langganan/Billing** (konsisten; tidak ada pengecualian surface).
2. **Non-dismissible** — **tanpa tombol close**, tidak bisa ditutup/dismiss user. Tidak ada opsi "jangan tampilkan lagi".
3. **Persist** selama trigger terpenuhi — hilang **hanya** karena: (a) user bayar/perpanjang → subscription aktif kembali, atau (b) trigger lewat (H-10 → berganti banner grace; grace habis → D7 lock).
4. Berlaku untuk **semua user di tenant** (owner + member) yang melihat app, sesuai state subscription tenant.
5. **Berlaku untuk SEMUA sub termasuk CANCELLED (PM 2026-11-25):** grace = **14 hari dari `endDate`** untuk semua status sub; lewat `endDate+14` = expired, semua fitur locked sampai bayar lagi.

## 3. Matriks trigger

| Waktu | Trigger | Banner | CTA | State fitur |
|---|---|---|---|---|
| `endDate − 10 hari ≤ now ≤ endDate` | Pre-expiry (H-10) | D6: "**Paket [X] berakhir N hari lagi** — Perpanjang sekarang agar semua fitur tetap aktif." (hari ke-0: "berakhir hari ini") | **Perpanjang paket** → layar Perpanjang (P4-N15) | **Buka** — semua fitur jalan normal |
| `endDate < now ≤ endDate + 14 hari` | Grace (masa tenggang) | D6b: "**Paket [X] sudah berakhir — masa tenggang tersisa N hari**" + "Bayar sebelum [tanggal] agar akses fitur tidak terkunci." | **Perpanjang paket** → layar Perpanjang | **Buka** (FR-309: selama grace subscription tetap ACTIVE) |
| `now > endDate + 14 hari` | Grace habis | Bukan banner — **D7 lock** | **Perpanjang paket** + **Pilih paket lain** | **Terkunci** (route-lock P5: hanya `/subscription` + logout) |

> Switch D6 → D6b tepat di `endDate + 1 hari`. Hari ke-0 (`endDate`) masih D6. Grace = 14 hari, disimpan sebagai **config** `graceDays` (FR-309), bukan hardcode — as-built BE masih 10 hari (P5 R5-1).
>
> **Cancelled (PM 2026-11-25):** sub CANCELLED mengikuti pola yang sama — masa sisa s/d `endDate` (banner D6), grace `endDate+1..+14` (banner D6b), lewat itu expired/locked. Tidak ada perlakuan khusus.

## 4. Copy & referensi visual

- **D6:** token `--warn` / `--warnBg` (`#b45309` / `#fffbeb`), canvas `jYwdr` / `N2kwlN` — design-spec §7.1.
- **D6b:** latar merah muda + ikon/tombol merah (struktur sama D6) — design-spec §7.1b. **Canvas belum ada** (gap).
- CTA kedua banner mengarah ke **layar Perpanjang paket** (P4-N15), **bukan** langsung D4/D5 pilih paket.

## 5. Konsistensi dengan mekanisme lain

- **Reminder pre-expiry (H-3/H-0 email dunning, S3 FR-302)** = kanal terpisah (email), copy harus align (P5-N11) tapi **bukan** pengganti banner.
- **Sesi berjalan:** banner mengikuti state subscription terkini; klaim JWT di-embed saat token diterbitkan (TSG-E7) — jangan assert auto-kick mid-session.
- **Banner lock D7** (`subscription-lock-banner`) = surface berbeda (halaman `/subscription` mode terkunci), sudah global per TSG-B4 — jangan tertukar dengan D6/D6b.

## 6. Cross-reference

| Aspek | Lokasi |
|---|---|
| Requirement banner H-10 | `P5-subscription-gating.md` P5-N6 |
| Requirement banner grace | `P5-subscription-gating.md` P5-N13 |
| Pasca-grace / lock | `P5-subscription-gating.md` P5-N14 · design-spec §7.2 |
| Trigger + grace config | `subscribtion-new/S3-lifecycle.md` FR-302, FR-309 |
| Layar Perpanjang (CTA target) | `P4-subscribe-payment-pending.md` P4-N15 · S3 FR-310 |
| Test case banner | `test-plan/04-subscription-gate-login-and-feature-validation.md` TSG-E13 (H-10), TSG-E14 (grace) |

## 7. Open items

1. **Canvas D6b belum didesain** (design-spec §7.1b + changelog v1.4) — perlu frame pen untuk banner grace.
2. ~~Fixture test belum ada~~ **RESOLVED (2026-11-25):** cancelled-vs-grace dikunci — **cancelled dapat grace 14 hari** (PM 2026-11-25). **F17** (PT13 Testaka, endDate 2026-11-23) = fixture grace valid s/d **2026-12-07** (as-built grace 10 hari → 2026-12-03) untuk TSG-E8/E14. TSG-E13 (H-10) pakai **F14** (endDate 2026-12-18) di window run **2026-12-08..12-18** (alternatif F13 mulai 2026-12-10).
3. ~~TSG-E8 (BLOCKED-PM)~~ **RESOLVED:** grace = akses aktif (PM lock 2026-11-19 — FR-309/AC-7/P5 R5-1; konfirmasi 2026-11-25) — expected login sukses + claim `active` + banner D6b; tinggal run.
