# Plan — Add-on Flow Detail (Member/Channel/Akun) + Channel Activation (user baru)

> **Artifact Type:** Plan (design + requirement, Phase 0 lanjutan) — review sebelum eksekusi pen + patch PRD
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `Assessments/audit/subscription/2026-11-04-addon-flow-detail-plan.md`
> **Version:** `v0.2` | **Tanggal:** 2026-11-04 | **Status:** Executed (PRD + pen desktop done; mobile + Gate A pending)
> **Lanjutan dari:** Change Intake Brief `subscription-muv-addon-spantime-change-intake-brief.md` (money path, governed)

---

## 0. Konteks

Request lanjutan (2026-11-04) mempertajam model add-on + menambah flow aktivasi channel untuk user baru. Semua jawaban PM sudah LOCKED (lihat §1). Ini **money path** → eksekusi tetap tunduk Gate A sebelum implementasi BE.

---

## 1. Keputusan LOCKED (PM 2026-11-04)

| # | Keputusan |
|---|---|
| L1 | **Add-on member = jumlah add-on terpisah** dari kuota paket. Max **100** add-on. Total = kuota paket + add-on (Basic 2+n, Pro 3+n, Business 5+n). |
| L2 | **Harga add-on member context-aware** = ikut paket terpilih (onboarding) / paket existing (in-app): Basic 99k · Pro 149k · Business 199k per member/bln. |
| L3 | **Flow user baru:** pilih paket → **arahkan pilih channel awal** (WhatsApp Web aktif default + **1 channel pilihan** tambahan) → **section add-on terpisah** (member/channel/akun). |
| L4 | **Add-on channel** = buka **jenis channel baru** (IG / Facebook / Widget / WhatsApp API / Email) di luar channel yang sudah diaktifkan. Rp **300k per jenis** (sekali). Sampai **5 jenis** terbuka. |
| L5 | **Add-on akun channel** = tambah **lebih dari 1 akun dalam 1 jenis channel**. Rp **25k flat** semua jenis. Max akun per jenis: **WA API 10 · Widget 20 · Email 10 · Facebook 10 · IG 10**. |
| L6 | Input add-on = **stepper** (set jumlah) dengan max per item. |

**LOCKED tambahan (PM 2026-11-04, batch 2):**
- **L7:** Add-on channel Rp 300k = **recurring/bulan** (OQ-B1).
- **L8:** Add-on akun Rp 25k = **recurring/bulan** (OQ-B2).
- **L9:** WA Web max akun add-on = **10** (A1).
- **L10:** Channel awal = **WhatsApp Web (default) + 1 channel pilihan** untuk **semua tier** (OQ-B3). Channel/akun lain = via add-on berbayar.
- **L11:** Channel awal **tidak bisa diganti**; user hanya bisa **add-on atau remove add-on** (OQ-B4).

**ASUMSI (flag):**
- **A2:** Max member **100** sama untuk semua tier. _Konfirmasi saat Gate A._
- **A3:** Add-on akun channel hanya untuk jenis yang **sudah aktif/dibuka**. Tak bisa tambah akun untuk jenis yang belum dibuka.
- **A4 (IMPACT L10):** Channel awal cuma WA Web + 1 untuk SEMUA tier → **kuota channel paket (Basic 2 / Pro 4 / Business semua) tidak lagi "termasuk gratis" di awal.** Interpretasi: pembeda tier channel bergeser ke **gating jenis** (WA API Pro+) + harga add-on, BUKAN jumlah channel gratis. **Perlu PM confirm di Gate A** — ini menggeser value proposition tier.

---

## 2. Model data & aturan (untuk PRD S1/S6)

### 2.1 Entitas kuota (revisi S1)
- **Member:** `kuota_paket` (2/3/5) + `addon_member` (0..100). Harga add-on = fungsi(paket aktif).
- **Channel (jenis):** bawaan paket + `addon_channel_types[]` (subset dari {IG, FB, Widget, WA API, Email}). WA Web selalu ada (default). Harga Rp 300k/jenis sekali (one-time unlock, bukan recurring? → **OQ-B1**).
- **Akun per jenis channel:** `kuota_akun_default` + `addon_akun[jenis]` (0..max[jenis]). Rp 25k/akun. Max: WA API 10, Widget 20, Email 10, FB 10, IG 10, WA Web 10 (A1).

### 2.2 Aturan harga (money path)
- Add-on member subtotal = `addon_member × harga_tier`.
- Add-on channel subtotal = `jumlah_jenis_dibuka × 300.000`.
- Add-on akun subtotal = `Σ addon_akun[jenis] × 25.000`.
- Add-on channel Rp 300k = **recurring/bln** (L7). Add-on akun Rp 25k = **recurring/bln** (L8). Semua add-on recurring per bulan.


### 2.3 Validasi
- `addon_member ≤ 100`.
- `addon_akun[jenis] ≤ max[jenis]`.
- Add-on akun hanya untuk jenis yang aktif (A3).
- Add-on channel hanya jenis yang belum dibuka; Business tak lihat opsi ini (semua channel sudah termasuk).

---

## 3. Flow user baru (L3) — gap yang ditutup

```
D4 Pilih Paket (+ span-time toggle)
        │  (bayar / lanjut)
        ▼
[BARU] Pilih Channel Awal
   • WhatsApp Web — aktif (default, locked on)
   • + 1 channel pilihan dari {Widget, Email, IG, FB, WA API*}
     (*WA API hanya Pro/Business)
   • jumlah channel pilihan = sesuai kuota paket
        │
        ▼
[BARU] Section Add-on (opsional, bisa skip)
   • Add-on Member  (stepper, max 100, harga per paket)
   • Add-on Channel (buka jenis lain di luar yg sudah dipilih, Rp 300k/jenis)
   • Add-on Akun Channel (tambah akun per jenis aktif, Rp 25k, max per jenis)
        │
        ▼
D5 Pembayaran (ringkasan: paket + durasi + channel + add-on)
```

**Catatan flow:**
- "Pilih Channel Awal" = screen baru. Basic: WA Web + 1 premium (total 2). Pro: WA Web + 3 (total 4). Business: semua (skip/aktif semua).
- Add-on channel di section add-on hanya menampilkan jenis yang **belum** dipilih di langkah channel awal.
- Section add-on bisa **skip** (user baru boleh langsung bayar tanpa add-on).

### 3.1 Flow user existing (in-app)
- Menu Add-on (dari overview `BMIQW` card "Add-on") → langsung ke section add-on (member/channel/akun), harga ikut **paket existing**. Channel awal sudah ada; add-on channel hanya jenis yang belum aktif.

---

## 4. Dampak PRD (patch)

| Doc | Perubahan |
|---|---|
| `S1-package-catalog.md` | FR-107 (member max 100, terpisah), FR-113 (add-on channel = buka jenis, max 5 jenis, 300k/jenis), FR-114 (akun channel max per jenis + 25k flat), FR baru: channel-activation user baru + context-aware pricing. +OQ-B1/B2. |
| `S6-billing-contract.md` | FR-610 revisi: breakdown add-on member (×tier) / channel (×jenis) / akun (×25k); recurring vs one-time (OQ-B1). |
| `P4-subscribe-payment-pending.md` | P4-N10 revisi jadi 2 step: **Pilih Channel Awal** + **Section Add-on**; ringkasan D5 breakdown add-on. |
| `design-spec/auth-subscription-design-spec.md` | §5.4 revisi: span-time inline (done) + **screen Pilih Channel Awal** + **section Add-on** (stepper, max, context pricing). |
| `design-spec-subscription-inapp.md` | §12 Add-on Management revisi: stepper + max + harga context-aware (paket existing) + add-on channel = buka jenis. |

---

## 5. Dampak pen (canvas desktop) — eksekusi

| Screen | Node | Aksi |
|---|---|---|
| **D4 Pilih Paket** `DKbNZ` | existing | span-time toggle **sudah inline (done)** |
| **[BARU] Pilih Channel Awal (desktop)** | buat baru | WA Web (locked on) + grid channel pilihan (sesuai kuota paket) |
| **Add-on Management (desktop)** `pjtSY` | revisi | ganti baris harga statis → **stepper + max** per item; member harga context (badge "paket: Pro"); channel = daftar jenis belum-aktif (checkbox + 300k); akun = per jenis aktif (stepper + max + 25k); ringkasan subtotal live |
| **MUV card** `jEoql` | done | — |

> Catatan pen: stepper/checkbox = statis (pen tak punya interaksi) — digambarkan sebagai state contoh (mis. "2 add-on member", "IG dicentang"). Angka max ditulis di helper text tiap item.

---

## 6. Urutan eksekusi (usul)

1. **Konfirmasi OQ** (A1 WA Web max, OQ-B1 channel recurring/one-time, OQ-B2 akun /bln) — money path, jangan ditebak.
2. Patch PRD S1/S6/P4 + 2 design-spec (naik versi).
3. Revisi pen desktop: Add-on Management (stepper+max+context) + screen Pilih Channel Awal.
4. Sinkron OP desc (#5116/#5121/#5093 + design #5097/#5122).
5. Mobile menyusul (terpisah).

---

## 7. Open Questions (blocker money, untuk PM/Eng)

| ID | Pertanyaan | Status |
|---|---|---|
| OQ-B1 | Add-on channel recurring vs one-time | **LOCKED: recurring/bln (L7)** |
| OQ-B2 | Add-on akun per bulan? | **LOCKED: recurring/bln (L8)** |
| A1 | WA Web max akun add-on | **LOCKED: 10 (L9)** |
| OQ-B3 | Channel awal | **LOCKED: WA Web + 1 pilihan, semua tier (L10)** |
| OQ-B4 | Ganti channel awal | **LOCKED: tak bisa ganti, hanya add/remove add-on (L11)** |
| A2 | Max member 100 sama semua tier? | ASUMSI ya — confirm Gate A |
| A3 | Add-on akun hanya jenis aktif? | ASUMSI ya |
| A4 | Channel awal WA Web+1 semua tier → kuota channel paket bukan "gratis di awal" lagi? | **FLAG — menggeser value prop tier, confirm PM Gate A** |

---

## 8. Risiko
- **Money path:** salah model recurring vs one-time (OQ-B1) = salah tagih. Wajib tutup sebelum implementasi BE.
- **Schema BE:** add-on per-jenis-channel + max per jenis + context pricing = kemungkinan GAP di `PackageRulePrice` (verify prod-2.8.1).
- **Flow channel-awal** = screen BE baru (pilih channel saat onboarding) — belum ada; perlu endpoint aktivasi channel pra-bayar atau pasca-bayar.


---

## 9. Status eksekusi (2026-11-04)
- **Pen desktop DONE:** `pjtSY` Add-on Management (stepper+max+context+5 jenis channel+akun per jenis), `I7PVC` Pilih Channel Awal (WA Web locked + 1 pilihan), D4 span toggle inline, MUV card `jEoql`. Screen span-time terpisah dihapus.
- **PRD DONE:** S1 v0.3 (§11 add-on detail + channel activation FR-116/117 + AC-13..18), P4 (P4-N10 jadi 2-step), design-spec onboarding v1.2 (§5.5), in-app v1.3 (§12.1).
- **Pending:** mobile variant; OP desc sync (comment); Gate A confirm A2/A4.
