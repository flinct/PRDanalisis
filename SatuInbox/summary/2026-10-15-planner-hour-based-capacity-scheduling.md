# 2026-10-15 — Planner Hour-Based Capacity & Scheduling (Fase 1+2)

**Task type:** Bug/feature implementation — QA Browser Planner (Roadmap → Planner)
**Scope:** `Test/modules/ui-planner.js`, `server.js` (planner-people), `recovery/planner-engine-test-hours.js`

## Perubahan
Migrasi model estimasi Planner dari **hari/L-M-H hardcoded** ke **jam-orang** (selaras OP `estimatedTime`).

- **Engine:** `devEffortHours`/`qaTestingHours` nullable di overlay (`null`=belum diestimasi, `0`=eksplisit tak perlu). Precedence dev: manual → OP estimatedTime → preset L/M/H (back-compat) → null. QA independen. `estimateStatus` (estimated/partial/not_estimated), `totalHoursOf`, `hoursToDays`, `effectiveCapacityHours` (hari-kerja aktual × workHoursPerDay × cap). Preset: DEV `{L:16,M:40,H:80}h`, QA `{L:8,M:24,H:40}h` = saran, bukan durasi mati.
- **Scheduler:** jam→hari via `workHoursPerDay`, `deferredReasons` granular (`no_estimate`/`waiting_dependency`), stale-guard saat ganti jam/hari.
- **UI:** PeoplePanel input Jam/hari (default 8) + tooltip multiplier; CapacityPanel tabel jam editable + quick-fill L/M/H, kolom status estimasi, Dev/QA PIC terpisah, jadwal, filter bar; div-by-zero util (`N/A`/`—`/overload+selisih); Apply simpan snapshot `roadmap_plan_snapshot_v1`.
- **Server:** GET/PUT `/api/dashboard/planner-people` persist `workHoursPerDay` (restarted, verified live).

## Keputusan
- Estimasi otomatis dari ukuran perubahan repo (LOC/diff) = DITOLAK — ukuran repo post-mortem, bukan planning; tak ada link WP↔MR; FE tanpa test. Kalibrasi via `estimatedTime` vs `spentTime` OP = alternatif sah (Fase 3, belum).
- 8 jam/hari configurable · single-role per orang · Fase 1+2.

## Verifikasi
- `recovery/planner-engine-test-hours.js` → **56/56 pass**
- `node --check server.js` → OK
- Babel transpile `ui-planner.js` → **TRANSPILE OK**
- GET `/api/dashboard/planner-people` → `workHoursPerDay: 8` live

## Dokumen
Plan: `.hermes/plans/2026-10-15_planner-hour-based-capacity-scheduling.md`
Spec: user-supplied `task-effort-capacity-scheduling-spec.md` (Fase 3 analytics/rework belum).

## UI polish (2026-10-15, sesi lanjutan)
- Spinner up/down native pada semua `<input type="number">` di Planner disembunyikan (Jam/hari, Cap ×, kolom Dev/QA h). CSS global `#planner-hide-number-spin` di-inject sekali saat module load di `Test/modules/ui-planner.js` (pseudo-element spinner tidak bisa dimatikan via inline style).

## Koreksi arah display (2026-10-15, sesi lanjutan)
- **Roadmap metric (Impact/Effort/Test H/M/L) → tampil READ-ONLY di Planner** (kolom `Metric` 3 badge).
- **DILARANG** menampilkan kalkulasi jam Planner di row Roadmap (sudah dicoba → direvert atas koreksi user).
- Exception yang disetujui: header stat Month View (`Dev Nh · Q Nh · %`) — ganti stat hari lama, baca `window._plannerCfg` dari Planner.
- Verified: TRANSPILE OK `ui-planner.js` + `ui-roadmap.js`, harness 56/56.
