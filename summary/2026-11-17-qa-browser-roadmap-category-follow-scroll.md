# 2026-11-17 — QA Browser Roadmap: viewport follow saat ganti kategori

**Tipe tugas:** Bug fix (QA Browser tooling — `Test/modules/ui-roadmap.js`, bukan corpus PRD SatuInbox)
**Author:** Analyst (Hermes session)

---

## Masalah

Di QA Browser → Roadmap, saat **ganti kategori** task (dropdown Kategori di OpDetailPanel, atau bulk Ubah-kategori), task berpindah grup/section (Group = Kategori / Status→Kat) tetapi **viewport tidak mengikuti** — task "hilang" dari pandangan karena row-nya lompat ke section lain.

## Root cause

`saveWpCategory()` (dan `bulkSetCategory()`) hanya update `msDocs` → row di-regroup ulang oleh `wpCategoryOf()`/`groupOpByCategory()`, tanpa scroll/highlight follow. Pola follow yang sudah ada (`rmFlashRel`) selalu membawa **focus-filter** (hanya tampilkan parent+child) — tidak cocok untuk kasus pindah kategori.

## Fix (patched `Test/modules/ui-roadmap.js`)

1. **`rmFollowWp(id, beforeTop)`** (baru, dekat `rmFlashRel`):
   - flash highlight via `rmHiRel` (amber bg + inset bar, auto-clear 2.2s) — reuse styling yang sudah ada di kedua renderer (Month View + All View).
   - setelah re-render (80ms), cari `[data-rmwp="<id>"]`; scroll `block:'center', smooth` **hanya jika** row pindah (>8px dari `beforeTop`) atau keluar layar (top < 110 / bottom > innerHeight-20). Tidak ada focus-filter.
2. **`saveWpCategory()`** — capture `getBoundingClientRect().top` row SEBELUM setState → `rmFollowWp(opId, beforeTop)` sesudahnya.
3. **`bulkSetCategory()`** — follow id pertama dalam seleksi (sudah cukup sebagai anchor visual).

## Verifikasi

- Module transpile in-browser OK (`window.RoadmapV2Module` terbentuk, tidak ada SyntaxError Babel) — dicek via headless browser session terpisah (`roadmap-follow-verify`).
- **Live behavior test BELUM jalan** — QA Browser di `localhost:3001` punya login wall server-enforced (`POST /api/login`); vault kosong, masked prompt tidak tersedia di context ini. Menunggu user menambahkan login ke vault / verifikasi manual.

## Cara reproduce / cek manual

1. Buka QA Browser → Dashboard v2 → Roadmap.
2. Set Group = **Kategori** (atau Status→Kat).
3. Buka detail task (klik row) → ganti **Kategori**.
4. **Expected baru:** row pindah ke section kategori baru + viewport smooth-scroll ke posisi barunya + highlight amber ±2 detik. Jika row tidak pindah (Group=Status), viewport diam.

## Catatan

- Kategori bersifat LOCAL (`roadmap_ms_docs_v1` di IDB) — OP tidak punya field kategori; tidak ada efek samping ke OP.
- `catFilter` aktif yang menyembunyikan task tujuan: row hilang dari list → follow-skip (by design, filter menang).
