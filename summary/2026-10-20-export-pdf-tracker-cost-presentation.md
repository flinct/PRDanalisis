# Export PDF — Tracker + Cost + Presentation (sesuai filter)

**Tanggal:** 2026-10-20
**Owner:** Dany Christian (PM)
**Status:** Implemented, babel OK. Verifikasi runtime live tertunda (browser daemon harness timeout berulang sesi ini — bukan masalah kode).

## Requirement (clarify)
- Export untuk: Tracker (poin b) + Cost; dan "apapun yang ditampilkan di presentation harus bisa di-export".
- Format: PDF (laporan/visual).
- Scope: hanya yang lolos filter saat ini (Tracker: time/version/user; Cost: bulan tampil).
- Teknik: `window.print()` + CSS print (tiap slide 1 halaman). Orientasi: landscape.

## Implementasi
### Presentation (ui-tracker-v2-presentation.js)
- Tombol "⬇ Export PDF" di nav + operator ctrl (class `.tp-export`).
- `exportPdf()`: lepas mode operator/present/paused → body.add('tp-exporting') → `window.print()` (delay 120ms) → cleanup di event `afterprint` (kembali ke operator bila tadinya operator).
- Print CSS `@media print`: `@page{size:A4 landscape;margin:0}`; `body.tp-exporting` → semua `.tp-slide` jadi `position:relative;opacity:1;height:100vh;page-break-after:always` (tiap slide 1 halaman), toolbar/nav/operator/close disembunyikan, `print-color-adjust:exact`.
- Karena presentation sudah mencerminkan mode/periode/user/lampiran + slide Cost → export = semua yang tampil, sesuai filter.

### Tracker V2 (ui-tracker-v2.js)
- Tombol "⬇ Export PDF" di header (samping Present/Operator).
- `launch(asOperator, autoExport)`: snapshot sama (data sesuai filter via periodMap) → buka `tracker-presentation.html?snap=KEY&export=1`.
- tracker-presentation.html: bila `?export=1` → auto-klik `.tp-export` (400ms setelah render) → langsung buka print dialog.

### Cost (ui-cost.js + testcase-browser.html)
- Tombol "⬇ Export PDF" di header Cost.
- Container Cost ditandai `data-cost-root="1"`.
- onClick: `body.add('cost-print')` → `window.print()` → cleanup.
- Print CSS di testcase-browser.html `@media print`: `@page A4 landscape`; `body.cost-print` → sembunyikan semua `#root *`, tampilkan hanya `[data-cost-root]` (absolute, full width), color-exact. Cost yang tampil (data merged sesuai yang di-render) ikut.

## Verifikasi
- Babel preset-react transform ketiga file: OK (ui-cost 30322, ui-tracker-v2 52747, ui-tracker-v2-presentation 54844).
- Selector/wiring konsisten lintas file (grep): tp-export/tp-exporting/afterprint/window.print; data-cost-root/cost-print match di html; export=1 → qp('export')==='1' → klik .tp-export.
- Runtime live (klik → print dialog) belum diuji sesi ini karena daemon harness timeout berulang; print dialog butuh interaksi user juga.

## Catatan
- PDF via dialog browser "Save as PDF" (native) — user pilih lokasi. Tak ada file auto-download.
- Export presentation = SEMUA slide mode aktif (All/Per User) + periode + lampiran.
- Cost export = tampilan cost page saat itu (data merged).
