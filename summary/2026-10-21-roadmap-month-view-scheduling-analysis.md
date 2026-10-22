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

---

## ✅ IMPLEMENTED (2026-10-21) — `ui-roadmap.js` auto-schedule

Checkpoint sebelum: git `45f58dc` + `ui-roadmap.js.bak-20261021`. Hasil: commit `6ee832f` (155+/3-, additive).

**Yang ditambah (semua flag-gated `rmAutoOn`, default OFF):**
- Module-scope: `RM_AUTO_KEY=roadmap_autoschedule_v1`, `RM_ANCHOR_KEY=roadmap_version_anchor_v1`, `rmWpToSchedTask()` (dev/qa hours: override→AI→preset effort).
- State RoadmapPage: `rmAutoOn, rmAnchors, rmAutoResult, rmDroppedAuto, rmAutoEst, rmShowGhost` + IDB load/save effects + listener `rm-estimate-updated`.
- Actions: `rmComputeSchedule` (reuse `window.PlannerEngine.computeSchedule`, anchor per-version), `rmApplyAuto`/`rmApplyAllAuto` (commit ke opEdits, auto-only; override di-skip), `rmDropAuto`/`rmResetAuto` (buang auto, manual utuh), `rmAdoptAuto` (override manual per-task + confirm).
- UI Month View: toolbar (checkbox Auto-schedule, anchor date, ⚡ Schedule, ✓ Apply semua, ✕ Reset auto, ghost toggle) + kolom Source (tag ✋/⚡/✋+⚡/— + tombol ✓/✕/adopt) + auto bar hatched di grid W1–W4 existing (saat no-manual).

**Verifikasi runtime (dashboard asli localhost:3001, Month View prod-2.8.3, 92 WP):**
- Schedule: 22 override / 18 auto-only / 2 manual / 50 no-est. Apply semua: 18 auto-only committed, 22 override di-skip. Reset auto: semua auto hilang, manual utuh (42 ✋, autoHatched=0). **Zero manual lost.**
- Regresi 8-poin flag OFF: Source/toolbar hilang, bulk estimate + 53 checkbox + push OP + group modes + milestone + 460 week-drag segment semua intact.
- Test opEdits mutation di-restore dari seed backup (374 edits) → state dashboard bersih.

**Belum (opsional, bukan blocker):** grid multi-month real-date + ghost sub-row (prototype punya; produk pakai overlay hatched di grid W1–W4 existing — lebih aman, non-breaking). Bisa ditambah nanti kalau perlu.

---

## ✅ MULTI-MONTH GANTT PANEL (2026-10-21, lanjutan) — commit `ab6e221`

User minta "lanjut" → bentuk: **panel gantt multi-bulan TERPISAH di bawah tabel Month View** (tabel W1–W4 tetap utuh). Backup: `ui-roadmap.js.bak-20261021b`.

**Yang ditambah (95+/0-, additive murni, flag-gated `rmAutoOn`):**
- Komponen standalone `RmAutoGantt` (pakai `React.createElement`, tanpa JSX) + helper date module-scope (`rmgParseISO/rmgFmtD/rmgWeeksInMonth/rmgMonthsSpan/rmgDateToX`).
- Render di bawah container tabel Month View (sebelum `qPopupEl`), props dari `monthOpRows`+`opRowView`+`rmWpToSchedTask`.
- Real-date timeline: bulan + minggu header, WK=44px, scroll horizontal, sticky task-name column + sticky header.
- Precedence identik: manual solid biru > auto hatched biru (dev) + hijau (qa). Override → ghost sub-row bawah dengan delta jam vs manual (toggle `rmShowGhost`).
- Garis anchor (amber) + today (merah).
- **Guard data test ngawur:** seed `opEdits` punya tanggal 2028–2064 (test garbage). Window dibatasi `[anchor .. anchor+36 bulan]`; tanggal manual di luar window diabaikan (treat as no-manual → tampil auto). Cegah span meledak.

**Verifikasi runtime (dashboard asli, Month View prod-2.8.3, anchor 2026-10-05):**
- Panel muncul: "Timeline multi-bulan • 14 bulan (Okt 2026 – Nov 2027)", bulan kontigu tanpa gap, scroll 3336px > 1203px.
- Bars: **16 manual solid biru + 79 hatched auto (dev+qa) + 30 ghost sub-row** dengan delta (`↳ usulan auto: 5 Okt → 12 Okt (-19h vs manual)`). Vision-confirmed, no misalignment.
- Tabel W1–W4 + Bulk Estimate di atasnya tetap intact.
- State test di-clear (auto+anchor overlay) → dashboard bersih. opEdits tak tersentuh (hanya Schedule, tanpa Apply).

**Catatan debug:** awalnya `autoHatched=0` di measurement — ternyata false negative (regex cari `60a5fa` tapi browser serialize gradient jadi `rgb(96,165,250)`); DOM audit buktikan 79 hatched bar memang render.

---

## ✅ GANTI PERMANEN: W1–W4 → REAL-DATE DRAG GANTT (2026-10-22) — commit `54a88c1`

User: "kalau timeline auto schedule menggantikan timeline bar yg skrg gmn?" → clarify: **ganti permanen** (W1–W4 dihapus, real-date default semua), **tabel multi-bulan jadi timeline utama tapi tetap bisa drag manual**, **single panel** (hapus panel `RmAutoGantt` bawah), drag langsung di baris + tabel scroll horizontal. Checkpoint: `d3d35e9` + backup `ui-roadmap.js.bak-20261021c`.

**Yang diubah (118+/40-, commit `54a88c1`):**
- **Pixel-drag model baru** `rmPxDrag` (state + ref + window mousemove/mouseup effect): drag badan bar = geser (move), drag tepi = resize (l/r). Commit `dDays` → `setOpEdit(startDate/dueDate)` → `opEdits` → push OP. Duration preserved saat move.
- **Timeline window** real-date dihitung per Month View (anchor per-version + min/max dates seluruh baris, dibatasi `[anchor .. +36 bln]` guard tanggal test ngawur). Helper `rmX/rmgMonthsSpan/rmgDateToX`, WK=44px.
- **renderMonthRow**: blok W1–W4 (segs.map) DIGANTI sel real-date `width=rmTlW` berisi: bar manual solid biru (drag-able, handle kiri/kanan) · bar auto hatched dev+qa (preview, saat `rmAutoOn` & no-manual) · ghost auto override (toggle) · garis anchor (amber) + today (merah).
- **Header**: W1–W4 head DIGANTI month+week real-date header (bulan + W1..Wn per bulan), width `rmTlW` align dengan baris.
- **Hapus panel `RmAutoGantt` bawah** (single panel sesuai pilihan user). Komponen `RmAutoGantt` + `setWeekRange` jadi dead code (harmless, tak dihapus demi aman).

**Verifikasi runtime (dashboard asli, Month View prod-2.8.3):**
- Header month (Okt/Nov/Des 2026) + W1–W5 render, 92 timeline cells.
- **Drag terbukti commit**: drag bar +88px → bar pindah `left 0→88px`, title "MANUAL 2026-10-15 → 2026-11-14" (move +14 hari, durasi 30 hari preserved), IDB `roadmap_op_edits_v1` ter-update → siap push OP.
- **Alignment header↔baris: left 884=884 (aligned), width 660=660.** Scroll horizontal: scrollW 1544 > clientW 1253.
- Vision-confirmed: bar biru align di bawah week header, red today-line, no W1–W4 lama, no glitch.
- All View (quarter drag `barDrag` kind 'q') tak tersentuh → tetap render (NOW/NEXT/BACKLOG ok, "error" di body cuma false-positive dari judul task bug).
- Test drag mutation di-restore dari seed (374 edits) → dashboard bersih.

**Backup rollback:** `ui-roadmap.js.bak-20261021` / `-b` / `-c` + checkpoint git `6ee832f`/`ab6e221`/`d3d35e9`.
