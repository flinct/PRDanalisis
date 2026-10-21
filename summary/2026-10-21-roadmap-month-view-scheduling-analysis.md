# Session Summary — 2026-10-21

## Task
QA Browser → Roadmap Month View. User minta analisa + planning 2 opsi untuk timeline:
- **Opsi 1:** horizontal scroll agar bulan berikutnya terlihat (set bar lintas bulan manual).
- **Opsi 2:** auto-schedule — set anchor date per version, task auto-dihitung tanggal mulai dari estimate, placement by priority.

Keputusan: analyze-first, pilih opsi terbaik, research internet bila perlu.

## Findings (grounded di `Test/modules/ui-roadmap.js`, 215KB)
- Month View (`monthView` state, render dari line ~2178) = scope 1 bulan, timeline fixed **4 kolom W1–W4**, bar di-set **manual drag** (`barDrag` → startDate/dueDate).
- Data model sudah kaya: `devHours`+`qaHours` (AI estimate `/api/dashboard/estimate`, IDB `roadmap_op_estimate_v1`), `prio`, impact/effort/testing, `metricScore` ordering (status>prio>metric), startDate/dueDate.
- **Gap:** devHours/qaHours TIDAK dipakai untuk placement bar. Scheduling 100% manual.
- Anchor date / version start date: belum ada.

## Research
Jira Advanced Roadmaps, Tempo Gantt, dll = standar industri = forward auto-scheduling dari anchor + estimate + priority + capacity. = persis Opsi 2.

## Rekomendasi
**Opsi 2 (auto-schedule) sebagai arah utama**; Opsi 1 (horizontal scroll multi-month) = enhancement UI yang tetap berguna & bisa jalan paralel. Detail trade-off di bagian analisa chat.

## User decisions (Clarify)
1. Kapasitas = **serial per-resource** (dev berurutan, QA setelah dev, 8h/hari, skip weekend).
2. Dev+QA = **sekuensial** (dueDate = dev selesai + qaHours).
3. Scope = **gabung Opsi 2 engine + Opsi 1 multi-month view sekaligus**.

## KEY FINDING — engine Opsi 2 SUDAH ADA di Planner tab
`Test/modules/ui-planner.js` `window.PlannerEngine.computeSchedule(tasks, people, cap, anchor, workHoursPerDay)`:
- Greedy, **absen-aware, one lane per person**, skip weekend + off-days = serial per-resource. ✅
- Dev lalu QA **sekuensial**: `qaStart = max(qaFree, nextWorkday(devEnd))`; `result={devStart,devEnd,qaStart,qaEnd}`. ✅
- Order by `orderCmp` (status>prio>metric) + dependency-aware = placement by priority. ✅
- `wpToTask(wp, edit, rmEst)`; Apply menulis `startDate=devStart`,`dueDate=qaEnd` ke `opEdits` (planner ~line 430).
- `computeAnchor()` = anchor default (hari ini/next workday). **Belum ada anchor per-version manual.**

Opsi 2 ~90% jadi di Planner tab. Gap = (a) anchor per version, (b) wire schedule ke Month View, (c) grid W1–W4 fixed → real-date multi-month scrollable (Opsi 1).

## Rencana build (3 langkah, gabung)
1. **Anchor per version** — IDB `roadmap_version_anchor_v1`, input tanggal di Month View header; default computeAnchor.
2. **Wire scheduler ke Month View** — panggil `PlannerEngine.computeSchedule(anchor version)`, render bar dari hasil; manual drag = override.
3. **Multi-month scrollable grid (Opsi 1)** — ganti 4-kolom W1–W4 → grid hari/minggu lintas bulan, horizontal scroll (reuse scroll-sync All View `38vw overflowX`).

## Next
Implementasi 3 langkah. Verifikasi render di browser session terpisah (named session), jangan ganggu Chrome user.

---

## ⚠️ REVIEW SAFETY (2026-10-21) — rollback & non-breaking strategy

User concern: jangan sampai fungsi roadmap yang sudah di-build hilang/rusak. Plan 3-langkah di atas BELUM punya mitigasi regresi. Revisi:

### Fakta risiko (grounded)
- `ui-roadmap.js` = 2714 baris, git-tracked, working tree BERSIH → rollback via git tersedia.
- IDB keys existing yang TIDAK BOLEH ketimpa skema-nya: `roadmap_op_edits_v1`, `roadmap_op_estimate_v1`, `roadmap_op_meta_v1`, `roadmap_q_link_v1`, `roadmap_quarters_v1`, `roadmap_assignees_v1`, `roadmap_cfg_v1`, `roadmap_ms_docs_v1`, `roadmap_rels_v1`. Planner pakai `roadmap_people_v1`, `roadmap_plan_snapshot_v1`.
- **BAHAYA UTAMA**: Apply Planner (`ui-planner.js` ~line 430) menimpa `startDate`/`dueDate` ke `roadmap_op_edits_v1` — overlay SAMA yang dipakai Month View manual drag (`setWeekRange`/`setQuarterRange`). Auto-schedule yang langsung menulis ke sini = bisa MENGHAPUS bar manual user di semua task, dan `roadmap_op_edits_v1` juga sumber push ke OpenProject → risiko merembet ke data OP asli.

### Rollback method (berlapis)
1. **Git**: commit titik aman SEBELUM mulai (`git add -A && git commit -m "pre-roadmap-autoschedule checkpoint"`). Rollback = `git checkout <sha> -- Test/modules/ui-roadmap.js`. File tunggal, revert bersih.
2. **Backup file fisik**: `cp ui-roadmap.js ui-roadmap.js.bak-YYYYMMDD` sebelum edit (jaga-jaga di luar git).
3. **IDB snapshot**: sebelum fitur baca/tulis IDB, export `roadmap_op_edits_v1` + `roadmap_op_estimate_v1` ke file JSON (sudah ada backup `Test/backups/roadmap-seed-*.json` 20 Okt — itu restore point data).
4. **Feature flag**: fitur auto-schedule di belakang toggle (default OFF). Kalau rusak → matikan flag, perilaku lama kembali tanpa revert kode.

### Non-breaking design (WAJIB)
- **JANGAN tulis hasil auto-schedule langsung ke `roadmap_op_edits_v1`.** Simpan di overlay TERPISAH baru (`roadmap_autoschedule_v1`, keyed wpId → {devStart,devEnd,qaStart,qaEnd}). Month View bar render precedence: manual edit (`opEdits.startDate/dueDate`) MENANG > hasil auto-schedule > kosong. Auto-schedule = lapisan non-destruktif; manual user tak pernah tertimpa.
- **"Apply ke OP" tetap opsional & eksplisit** — hanya saat user klik tombol Apply, baru salin dari overlay auto-schedule ke `opEdits`. Default: auto-schedule cuma PREVIEW visual, tidak menyentuh data existing.
- **Grid multi-month = additive**, bukan ganti total. Pertahankan mode W1–W4 existing sebagai fallback; tambah mode multi-month di belakang toggle. Jangan hapus `monthWeeks`/`opWeeksForMonth`/`setWeekRange` (dipakai drag manual existing).
- **Tambah fungsi baru, jangan ubah signature fungsi existing.** `opRowView`, `opSortRows`, `renderMonthRow`, `renderOpRow` dipakai di banyak tempat — extend via wrapper, bukan modifikasi in-place.

### Verifikasi regresi (sebelum klaim selesai)
Checklist must-not-break, test di browser session terpisah:
1. Manual drag bar W1–W4 Month View masih set startDate/dueDate.
2. All View render + quarter bar drag masih jalan.
3. QLinkPopup (link version ke quarter) masih jalan.
4. Estimate panel / bulk estimate tidak terpengaruh.
5. Add Milestone, breakdown, OP detail panel utuh.
6. Push ke OP tidak ter-trigger otomatis oleh auto-schedule.
7. IDB existing (`roadmap_op_edits_v1` dll) tidak corrupt — reload page, data lama utuh.
8. Planner tab (sumber engine) tetap berfungsi normal.

### Urutan eksekusi aman
Phase 0: git checkpoint + backup file + export IDB. → Phase 1: anchor per-version (state baru, IDB baru, zero sentuh existing). → Phase 2: wire engine ke overlay TERPISAH + render preview (flag OFF default). → Phase 3: multi-month grid additive (toggle). → Setiap phase: jalankan checklist regresi 8-poin sebelum lanjut. Gagal di satu poin → stop, rollback phase itu.
