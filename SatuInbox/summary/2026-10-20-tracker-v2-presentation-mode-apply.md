# Tracker V2 — Presentation Mode + Responsive Fluid (apply ke dashboard)

**Tanggal:** 2026-10-20
**Owner:** Dany Christian (PM)
**Tipe:** Feature apply ke production dashboard (QA Browser `Test/`)
**Status:** Selesai, terverifikasi live (prod-2.8.3, Total 88 WP)

## Konteks
User minta terapkan ke `Dashboard > Tracker V2` (`Test/modules/ui-tracker-v2.js`):
1. Responsive fluid untuk HD/FHD/QHD/2K/4K
2. Presentation Mode lengkap (Present + slideshow + operator/viewer + upload lampiran PDF per-page)

Sebelumnya semua dikerjakan di prototype standalone (`prototypes/tracker-v2-presentation-v4.html`). Turn ini user eksplisit setuju apply ke production (`ui-tracker-v2.js`).

## Keputusan kunci (clarify)
- **Scope:** responsive fluid + Presentation Mode lengkap (dengan lampiran).
- **Arsitektur presentation:** Overlay DOM vanilla di-generate dari snapshot data React (BUKAN port penuh React) — jaga `ui-tracker-v2.js` ramping, reuse engine prototype.
- **Filter periode:** DI presentation (toolbar sendiri), bukan hanya ikut tracker. Default ikut filter tracker.
- **Scope periode presentation (GABUNGAN, beda dari tracker yang This/Last terpisah):**
  - This+Last Week = **14 hari** terakhir (`week14`)
  - This+Last Month = **60 hari** terakhir (`month60`)
  - All = semua
- **Lampiran:** sesi saja (tak persist). PDF dipecah **per halaman** jadi slide (PDF.js CDN, fallback embed). Gambar 1 slide; Office kartu download.

## Perubahan file
1. **`Test/modules/ui-tracker-v2.js`** (modified):
   - Responsive fluid: nilai px kunci di `col()`/`hbarCol()` chart → `clamp(min,vw,max)` (font, tinggi bar, lebar kolom). HD tetap, QHD/4K scale.
   - Tombol **▶ Present** + **◫ Operator** di header (muncul saat `total>0`), memanggil `window.TrackerPresentation.open(snapshot)`.
   - Snapshot kirim: version, `wps` (raw unfiltered — engine filter periode sendiri), `initialPeriod` (map dari timeFilter tracker), `catName/catTier/catOrder`, `suggestCat`, `mapStatus`.
2. **`Test/modules/ui-tracker-v2-presentation.js`** (NEW, ~43KB, vanilla JS):
   - Engine presentation: statBlock/computeData dari snapshot, slide Progress/Statistic/Milestone, All/Per User.
   - Toolbar: View (All/Per User) + Periode (All/week14/month60) + input Lampiran.
   - Operator (2 kolom: on-air kiri, slide list kanan) + Viewer window (BroadcastChannel sync idx+mode+period).
   - PDF per-page (PDF.js), image, Office; attachment chip + hapus per grup.
   - Keybind: ArrowDown/Right/Space=next, ArrowUp/Left=prev, P=pause, Esc=close.
3. **`Test/testcase-browser.html`** (modified): load `ui-tracker-v2-presentation.js` (plain `<script>`) sebelum `ui-tracker-v2.js`.

## Verifikasi (live, admin/***REDACTED*** — dev default UI)
- JSX transform OK (babel preset-react) untuk kedua file.
- `window.TrackerPresentation` loaded.
- Present → overlay 3 slide, Progress donut 19% / Task Status 88 (New 37/In Progress 27/Closed 17/On Hold 7).
- Per User → 16 slide (4 user × 4), divider "agung d".
- Periode: week14 = 79 task / All = 88 task (filter mengubah data — benar).
- Operator: aktif, slide list 3, period segment 3 tombol.
- Close: overlay hilang, **tracker tetap utuh** (no regresi).
- Responsive: 38 elemen clamp di tracker @ QHD.

## Catatan
- PDF per-page butuh internet (CDN cdnjs); offline → fallback embed 1 slide.
- Time Tracking terisi dari proxy (`spentTime`); over-budget warning muncul bila spent > est.
- Prototype lama: `prototypes/tracker-v2-presentation-v4.html` (rujukan, tak dihapus).

## Belum / open
- Viewer window (dari Operator "Buka Viewer") pakai channel kedua (`tracker-v2-presentation-view`) — belum smoke-test 2-window live. Perlu cek saat dipakai.

## Update 2026-10-20 (lanjutan) — Present buka TAB BARU
User: tombol close `✕ Tutup` menutupi segmen VIEW di operator; minta Present buka new tab tanpa tombol close.
Keputusan: Present/Operator buka **tab baru self-contained** (tutup = close tab). Lampiran di-upload DI tab presentation (tak pass base64 antar tab).
Perubahan:
- **`Test/tracker-presentation.html`** (NEW): halaman standalone, load React/ReactDOM/Babel (CDN) + `ui-roadmap.js` (text/babel) + `ui-tracker-v2-presentation.js`. Baca snapshot dari `localStorage` key via `?snap=`, hapus key setelah baca (one-shot), panggil `open({noClose:true})`. `?mode=operator` auto-klik Operator.
- **`ui-tracker-v2.js`** launcher: Present/Operator → simpan snapshot **data-only** (wps fields serializable, version, initialPeriod) ke localStorage → `window.open('./tracker-presentation.html?snap=KEY','_blank')`. Tak lagi pass function (suggestCat/mapStatus).
- **`ui-tracker-v2-presentation.js`**:
  - `catOf` fallback ke `window.rmSuggestCategory`; `statusOf` fallback ke `defMapStatus` inline (sid 1=New,12=Closed,13=On Hold,14=Rejected,else In Progress).
  - `open()` isi catName/catTier/catOrder dari `window.RM_CATEGORY_DEFAULTS` bila snapshot tak kirim.
  - Opsi `noClose` → `#tp-root.tp-noclose .tp-close{display:none}`.
  - Close btn juga di-hide di operator & viewer mode (fix overlap VIEW segmen).
  - Escape tak close bila noClose.
Verifikasi live: Present → tab baru terbuka (`tracker-presentation.html?snap=...`), boot OK, 3 slide, close `display:none`, noClose class, `rmSuggestCategory`=function, Progress 79 task (periode This+Last Week dari filter tracker), Milestone 15 cards (first "SuperAdmin Global Company Access" — kategori benar), Operator works + close tetap hidden.
