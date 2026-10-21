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
