# 2026-10-15 — QA Browser Roadmap: Category CRUD (tambah / ubah / hapus)

## Request
QA Browser → Roadmap: kategori selain bisa diubah (per-task), vocab kategori bisa **ditambah baru** dan **dihapus**.

## Perubahan — `Test/modules/ui-roadmap.js`
1. **`mergeCategoryVocab(cfgVocab, removedSlugs)`** (module top):
   - entry cfg dengan slug sama = override name/tier default (edit), slug tidak pernah berubah saat rename
   - `removedSlugs` = tombstone untuk default yang dihapus; re-add slug yang sama menang atas tombstone
   - helper baru `slugifyCategory(name)` (lowercase, non-alnum → `-`, unik-ified caller-side)
2. **Persist** ke IDB `roadmap_cfg_v1`: `categoryVocab` (daftar penuh hasil merge) + `categoryVocabRemoved` (tombstone). Read-modify-write, key lain utuh.
3. **State + actions** di RoadmapPage: `persistCategoryVocab`, `addCategory` (slug collision → `-2` dst), `renameCategory` (commit-on-blur, uncontrolled input), `setCategoryTier`, `deleteCategory` (2-step confirm; reset `msDocs[].category` override task terkait → fallback auto-suggest; clear `catFilter` jika aktif).
4. **Modal `catMgrEl`** (shared-element pattern — didefinisikan SEBELUM `if (monthView)`, dirender `{catMgrEl}` di return Month View DAN All View):
   - form tambah (nama + tier primary/supporting + Enter/Tambah)
   - daftar: color dot, rename inline, tier select, usage count (`N task`), 🗑 hapus dengan konfirmasi inline
5. **Entry points**:
   - tombol `⚙ Kategori` di toolbar kedua view (sebelah toggle Group)
   - link `＋ kategori baru` di dropdown Kategori form New Milestone + detail panel OP

## Verifikasi
- Babel transpile `ui-roadmap.js`: OK (node --check false-alarm JSX — sesuai skill)
- 13 structural assert + 14 logic test (merge override/tombstone/round-trip/slugify/collision): PASS
- Browser smoke (headless, admin/***REDACTED***): modal buka dari ⚙ Kategori; add 18→19; delete 2-step confirm 18→17; rename commit-on-blur terpersist di `roadmap_cfg_v1` (verified via IDB read); data survive reload; override rename nyata ("Release Engineering v2.8.x") render benar
- Catatan: selama smoke, test pertama salah scope dan men-delete kategori `superadmin` — sudah di-restore via IDB patch (tombstone cleared) dan diverifikasi kembali: 18 kategori utuh, tidak ada sisa data test

## Fix lanjutan — ngetik lag/patah (sesi sama)
**Root cause:** input form (tambah kategori `catDraft`, New Milestone `msForm`/`msDocDraft`, doc-entry `msDocDraft` di OpDetailPanel) nyimpen state di `RoadmapPage` → tiap keystroke re-render seluruh list ~1500 baris.
**Fix:** form dipecah jadi komponen ber-state lokal:
- `AddMilestoneModal` (module-level) — own `msForm/msState/msDocDraft`; parent `createMilestone(form)` terima argumen, return error string|null
- `CatManagerModal` (module-level) — own `catDraft/catDel`; parent `addCategory(name,tier)` diparameterisasi
- OpDetailPanel — `msDocDraft` jadi state lokal panel (nama sama, JSX tidak diubah)
- `catUsage` di-memoize (`React.useMemo` pada `[opCache.rows, msDocs]`)
- Bug yang ditemukan saat smoke: tombol ⚙ Kategori & link ＋ kategori baru masih memanggil `setCatDel(null)` (state terhapus) → ReferenceError, modal tidak terbuka. Dihapus.
**Hasil (headless smoke):** form tambah kategori 37,5 ms / 25 keystroke; form Milestone 19,9 ms / 25 keystroke (~1 ms/huruf, sebelumnya 1 re-render 1500 baris per huruf). Add/delete kategori tetap bekerja.

## Follow-up user
- Hard-refresh (`Ctrl+Shift+R`) QA Browser untuk memuat JS baru
- Server `node server.js` (port 3001) dinyalakan untuk smoke test — masih running
