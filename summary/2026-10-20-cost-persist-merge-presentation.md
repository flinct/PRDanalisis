# Cost — persist + merge + tampil di presentation

**Tanggal:** 2026-10-20
**Owner:** Dany Christian (PM)
**Tipe:** Feature apply ke production (QA Browser `Test/`, Dashboard > Cost)
**Status:** Selesai, terverifikasi live

## Requirement
1. File upload di Cost belum persist → buat persist; upload baru **merge** (data lama tak tertimpa), bisa lihat statistik gabungan.
2. Cost ikut ditampilkan di presentation (Tracker V2 Present).

## Keputusan (clarify)
- **Makna merge:** union kolom bulan. "data1 a,b,c → upload data2 a,b,c,d,e,f → tampil a,b,c,d,e,f". Bulan baru ditambah, bulan yang sudah ada **di-overwrite nilai terbaru**. Service di-match by nama.
- **Persist:** localStorage (per-device, tanpa backend) — key `cost_store_v1`.
- **Cost di presentation:** slide ringkas = KPI (Net/Gross/Credits/Avg/Months) + Monthly chart + Top Services.

## Store shape (localStorage `cost_store_v1`)
`{ months: [label...], services: { name: { monthLabel: value } }, files: [name...] }`

## Perubahan file
1. **`Test/modules/ui-cost.js`**:
   - `loadStore`/`saveStore`/`storeToData`/`mergeIntoStore` — merge union bulan, overwrite nilai bulan existing, skip baris summary `Total`, match service by nama.
   - State init dari localStorage (auto-load saat mount). `ingest` → merge+persist (bukan replace).
   - `onFile` reset `input.value` (bisa re-upload file sama).
   - UI: tombol "+ Upload / Merge" + "Reset data" + label "N file · M bulan (merged)".
   - Expose `window.__COST_STORE__` untuk presentation.
2. **`Test/modules/ui-tracker-v2-presentation.js`**:
   - `loadCostStore` (snap.cost → window.__COST_STORE__ → localStorage), `costModel`, `slideCost` (KPI + Monthly bars + Top Services).
   - Slide Cost di-push di All View setelah Milestone (hanya bila ada data cost).
   - CSS `.tp-cost-kpis`/`.tp-kpi`/`.tp-cost-row` (fluid clamp).
3. **`Test/modules/ui-tracker-v2.js`**: snapshot launcher sertakan `cost` (dari localStorage) → ikut ke tab presentation baru.

## Verifikasi live (admin/***REDACTED***, 2 CSV sample)
- Upload cost1 (Jan/Feb/Mar, 3 service) → store 3 bulan, Net 671. Persist ✓.
- Upload cost2 (Mar/Apr/May/Jun + Lambda) → **MERGE**: months Jan→Jun (6, union), Mar di-overwrite 125 (nilai cost2), Lambda service baru muncul, files=[cost1,cost2]. Render: 6 bulan di tabel, label "2 file · 6 bulan".
- Reload → store tetap 6 bulan (persist). Nav Cost → auto-load tanpa re-upload. `__COST_STORE__` exposed.
- Present → 4 slide All View, slide ke-4 "Cost — AWS Billing": KPI Net 1,436/Gross 1,436/Credits 0/Avg 239.33/#Months 6; Monthly 6 bulan (Jan-Jun); Top Services EC2/RDS/S3/Lambda.

## Catatan
- Merge menimpa nilai bulan yang namanya sama (bukan akumulasi) — sesuai permintaan "update untuk data baru".
- Cost slide hanya muncul di All View presentation bila store ada; Per User tak ada cost slide.
- Reset data → hapus localStorage, kembali ke empty state.

## Fix 2026-10-20 — perbedaan angka cost page vs presentation
Gejala (data real user): presentation ≈ 2× cost page (Net -5,340.48 vs -10,680.97; #Months 31 vs 33; ELB 3,569.94 vs 7,019.88).
Root cause: data AWS punya baris/kolom "Total costs". Cost page `model` meng-exclude (summaryRowIdx + totalColIdx). Presentation `costModel` dulu menjumlahkan SEMUA entry `store.months`/`store.services` termasuk "Total" → net ter-hitung ~2× (Total = Σ semua, ditambahkan lagi) + months bertambah.
Fix: `costModel` (ui-tracker-v2-presentation.js) filter `/total/i` dari `months` dan `services` → parity dengan Cost page.
Verifikasi (repro CSV format AWS asli: service baris, bulan kolom, + baris & kolom "Total costs"):
- Cost page: Net -453.15, Gross 4,557.75, Credits -5,010.90, Avg -151.05, #Months 3.
- Presentation (setelah fix): IDENTIK — Net -453.15, Gross 4,557.75, Credits -5,010.90, Avg -151.05, #Months 3, label bulan = tanggal, Top Services sama.

## Fix 2026-10-20 — rapihkan Monthly Cost chart (cost page + presentation)
Keluhan: bar "naik turun ga enak dilihat". Dulu: tinggi=abs(v), warna acak per-index (colorFor(i)) → bar warna beda-beda, tak ada makna plus/minus.
Keputusan user: semua bar dari bawah + warna konsisten (hijau positif / merah negatif), urut kronologis.
Perubahan:
- `ui-cost.js` Monthly Cost: bar warna `#63e6be` (positif) / `#ff8787` (negatif), nilai di atas bar ikut warna, label bulan dipisah ke baris bawah (ellipsis), legend Positif/Negatif, baseline border-bottom, bar width 72% max 48px (rapih tak penuh).
- `ui-tracker-v2-presentation.js` `slideCost` monthHtml: samakan — var(--grn)/var(--red), legend, label bulan baris bawah (clamp fluid), baseline.
Verifikasi live (repro CSV 3 bulan, semua negatif): cost page 3 bar merah tinggi proporsional + label 2026-07/08/09; presentation idem (bar --red, legend, label kronologis). Positif → hijau.
