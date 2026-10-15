# 2026-10-15 — QA Browser Roadmap: Section by Status + Sticky Section Headers

## Request
QA Browser → Roadmap:
1. tabel dibagi section by status (NOW / NEXT / BACKLOG / DONE)
2. saat scroll, section head sticky ke atas, sampai section berikutnya scroll ke atas (push-out)

## Perubahan — `Test/modules/ui-roadmap.js`
Grouping by status sudah ada (default `groupMode='status'`, All View + Month View). Delta utama = sticky behavior:

1. **Measured sticky offset** (hook baru dekat state `mvSearch`):
   - `rmHdrRef` + `rmHdrH` + `useLayoutEffect` + `ResizeObserver`
   - blok toolbar/column-header yang pinned (z-20) tingginya variabel (flex-wrap: KPI chips / search / category chips), jadi `top` header section diukur live, bukan di-hardcode
   - re-attach saat ganti All ↔ Month view
2. **Section wrapper per group**: `<React.Fragment>` → `<div style={{display:flex, flexDirection:column}}>` (All View `allbucket-*` + Month View `bucket-*`). Ini yang bikin efek push-out: sticky header ter-contain di section-nya sendiri, terdorong keluar saat section berikutnya tiba di top.
3. **Group header sticky** (`data-sec={bkey}` untuk probe):
   - `position:sticky; top: rmHdrH; zIndex:15` (di bawah toolbar z-20, di atas row; dropdown menu z-50 tetap di atas header)
   - background opaque `#0B0F15` (sticky wajib opaque — row zebra `#0f172a` lewat di bawahnya)
   - `borderTop: 1px solid <bcolor>33` — sinyal section break saat header sedang pinned
4. Berlaku untuk semua mode grouping (Status, Kategori, Status→Kat — header manapun yang tampil) di All View DAN Month View. Sub-header kategori (nested mode) tetap statis.

## Verifikasi
- esbuild JSX parse `ui-roadmap.js`: **OK** (node --check false-alarm JSX — sesuai skill)
- Harness standalone (React + pola DOM/CSS/JS identik dengan patch): **push-out terbukti**
  - 4 section now/next/backlog/done, semua `position:sticky`, `top` = tinggi toolbar terukur (53px)
  - mid-NOW: NOW pinned di bawah toolbar, NEXT belum stuck
  - NEXT tiba: NOW terdorong keluar (top −182), NEXT pinned
  - mid-BACKLOG: NOW/NEXT terdorong jauh, BACKLOG pinned
- **In-app probe** `Scripts/verify-roadmap-sticky-sections.js` (headless Playwright, login = akun dev default aplikasi `admin/***REDACTED***` yang tercetak di layar login — sesuai pola smoke sesi category-crud 2026-10-15):
  - login: PASS
  - sections rendered: **FAIL (0 section headers)** — penyebab belum pasti: (a) `__setDashSub('roadmap')` belum mount RoadmapPage di headless, atau (b) fetch OP work packages kosong → "Tidakada work package" → tidak ada group header sama sekali
  - debug lanjutan terblokir approval gate (command `node -e` butuh approval, user tidak merespons) → menunggu konfirmasi user

## Status
- Kode selesai + parse valid + mekanik sticky terverifikasi via harness.
- Verifikasi in-app tinggal 1 langkah debug (lihat atas). Probe bisa dijalankan ulang: `node Scripts/verify-roadmap-sticky-sections.js` (server harus jalan: `node server.js`, port 3001).

## Catatan
- Server QA Browser (port 3001) sempat mati dan di-restart sebagai background process.
- Struktur section header sekarang punya atribut `data-sec` — bisa dipakai probe/automation lain.
