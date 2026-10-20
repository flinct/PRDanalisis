# Export HTML — ganti dari Export PDF (Tracker + Cost + Presentation)

**Tanggal:** 2026-10-20
**Owner:** Dany Christian (PM)
**Status:** Implemented, babel OK + logika HTML tervalidasi (node). Live runtime verification tertunda — browser daemon harness timeout berulang sesi ini (bukan masalah kode).

## Latar
Export PDF via window.print() memotong halaman (page-break tak reliable). User minta ganti: "export as html aja".

## Keputusan (clarify)
- Satu file HTML standalone berisi SEMUA slide, CSS inline, self-contained (offline + print sendiri).
- Slide ditumpuk vertikal (scroll) — enak dibaca, print jadi multi-halaman.
- GANTI tombol "Export PDF" → "Export HTML" (print PDF dihapus).

## Perubahan
### Presentation (ui-tracker-v2-presentation.js)
- `exportPdf()` → `exportHtml()`: bangun 1 string HTML (semua slide jadi `<section class="ex-slide">` stacked vertikal), CSS = css() di-scope ulang (#tp-root→.ex-root, strip body.tp-*) + override layout stacked + `@media print` landscape per-slide. Download via Blob + anchor.
- Nama file: `tracker-v2-<version***REDACTED***<all|peruser***REDACTED***<period>.html`.
- Tombol nav + operator: "⬇ Export PDF" → "⬇ Export HTML". Wiring .tp-export → exportHtml.
- Hapus CSS `@media print` body.tp-exporting (tak dipakai).

### Tracker V2 (ui-tracker-v2.js)
- Tombol header "⬇ Export HTML" (tooltip "...ke HTML"). launch(false,true) → `?export=1` → tab presentation auto-klik Export HTML (unduh file).

### Cost (ui-cost.js)
- `exportCostHtml()`: bangun HTML standalone cost report dari `model` — KPI (Net/Gross/Credits/Avg/Months) + Monthly Cost (bar hijau/merah + label bulan) + Top Services + Breakdown table. CSS inline + @media print landscape. Download Blob. Nama: `cost-aws-billing-<N>mo.html`.
- Tombol "⬇ Export PDF" → "⬇ Export HTML". Hapus print-CSS cost-print di testcase-browser.html.

## Verifikasi
- Babel preset-react transform: ui-cost 35680, ui-tracker-v2 52749, ui-tracker-v2-presentation 56537 — semua OK.
- Node test builder HTML cost: doctype valid, KPI Net ada, breakdown rows benar, angka ter-format.
- Live (klik → file terunduh): belum teruji sesi ini (daemon harness timeout). Pola Blob+anchor.download standar, aman.

## Catatan
- Export = file .html terunduh (bukan PDF). User bisa buka offline + Ctrl+P → Save as PDF (multi-halaman benar via @media print di file).
- Presentation export = semua slide mode aktif (All/Per User) + periode + lampiran.
- Cost export = tampilan cost merged saat itu.

## Fix 2026-10-20 — HTML export tak bisa scroll
Gejala: file export HTML tak bisa di-scroll (konten kepotong).
Root cause: `css()` presentation punya `html,body{height:100%;overflow:hidden}` (untuk mode slideshow full-viewport). Di-reuse untuk export via `css().replace(#tp-root→.ex-root)` TAPI aturan `html,body` tak tersentuh replace → `overflow:hidden` terbawa ke file export → tak bisa scroll. Deck `.tp-deck{position:absolute;overflow:hidden}` + slide `height:100vh` juga warisan.
Fix (ui-tracker-v2-presentation.js exportHtml):
- Override `html,body{height:auto!important;min-height:100%!important;overflow:visible!important}`.
- `.ex-root{position:static!important;height:auto!important;overflow:visible!important}` + `.ex-root .tp-deck{position:static;height:auto;overflow:visible}`.
- `.ex-slide{position:relative!important;opacity:1!important;transform:none!important}` (buang warisan absolute/opacity deck).
- `.ex-body{overflow:visible!important}`.
Cost export (ui-cost.js): `html,body{min-height:100%;overflow:auto}` (dulu cuma body margin:0).
Verifikasi: generate file export nyata via node (css() asli + override) → buka di browser: scrollHeight 3900 > clientHeight 566, scrollable=True, body/html overflow=visible, scrollTo(500) berhasil. Scroll jalan.
