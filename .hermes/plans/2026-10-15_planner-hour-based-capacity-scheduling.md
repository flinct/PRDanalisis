# Planner — Hour-Based Capacity & Scheduling (Fase 1+2)

**Tanggal:** 2026-10-15
**File utama:** `Test/modules/ui-planner.js` (`window.PlannerEngine` IIFE + `PlannerPage` JSX IIFE)
**Spec sumber:** `C:/Users/MyBook SAGA 12/Downloads/task-effort-capacity-scheduling-spec.md`
**Verifikasi:** `recovery/planner-engine-test.js` (Node harness) + Babel compile head-to-head.

## Keputusan terkunci (user, 2026-10-15)
1. Unit internal = **jam-orang**. L/M/H → **preset-saran** jam yang bisa di-override (bukan durasi mati). Tunda integrasi repo (git diff/LOC).
2. **8 jam/hari**, configurable di UI.
3. **Single-role** per orang (MVP) — tidak ada Dev+QA dobel.
4. Kerjakan **Fase 1 + 2 sekaligus**.

## Verdict arahan #3 (didokumentasikan)
Estimasi otomatis dari ukuran perubahan repo nyata = **tidak feasible & keliru metodologi**: ukuran repo baru ada SETELAH kerja (bukan estimasi), tak ada link WP↔MR, FE tak punya test (0 coverage signal). Ganti: estimasi jam manual/judgment Dev+QA, QA dinilai independen dari dev. Kalibrasi opsional (Fase 3) via `estimatedTime` vs `spentTime` OP historis — satu-satunya "data nyata" yang sah tanpa integrasi repo.

## Fakta data (dari memory, terverifikasi)
- OP project 7: ~1537 WP, non-done 395, hanya 41 punya `estimatedTime` (jam, ISO-8601, workday 8h). effort/testing/impact 0 native → overlay lokal `opEdits` (IDB `roadmap_op_edits_v1`). `spentTime` ada, story points tidak.

## Model baru (jam)
- Overlay fields baru: `devEffortHours: number|null`, `qaTestingHours: number|null`. `null`=belum diestimasi, `0`=eksplisit tak perlu (QA bisa 0). JANGAN default ke angka.
- Dev-hours precedence: `opEdits.devEffortHours` (manual, menang) → OP `estimatedTime` (jam) → `null` (unestimated).
- QA-hours: `opEdits.qaTestingHours` only (OP tak punya). `null`=belum, `0`=tak perlu.
- Preset L/M/H → jam (configurable, default): DEV `{L:16,M:40,H:80}h`, QA `{L:8,M:24,H:40}h` (≈ hari lama ×8). Tombol "isi cepat" tulis ke `devEffortHours`/`qaTestingHours`, bukan simpan level.
- `total_effort_hours = dev + qa`. Tampilan hari = `jam / workHoursPerDay`.
- Estimate status: `estimated` (dev≠null & qa≠null), `partial` (salah satu null), `not_estimated` (dua-duanya null). `0` dihitung sebagai terisi.

## Kapasitas (jam, hari-kerja aktual)
- `effective_capacity_hours = workdaysForPerson(bulan) × workHoursPerDay × multiplier`.
- `workHoursPerDay` parameter UI (default 8, 0.1..1 range cap TETAP terpisah).
- Utilization = workload_hours / capacity_hours. Div-by-zero: cap 0 & workload>0 → `N/A`; dua-duanya 0 → `—`; >100% → overload + selisih jam.
- HAPUS `Math.max(1,...)` yang menyembunyikan kapasitas 0.

## Scheduler (jam-aware, QA sequential tetap)
- Alokasi dalam jam → hari via `ceil(jam / workHoursPerDay)` per orang (1 lane/orang, tetap). QA mulai setelah dev selesai (sudah ada).
- Hanya schedule task `estimated`/`partial`-dev (dev-hours>0). `partial` tanpa dev-hours tak dijadwalkan.
- Alasan tak terjadwal granular: `no_estimate` / `no_assignee` / `capacity_exceeded` / `waiting_dependency`.

## UI tabel Capacity Analysis
- Kolom: Task · Status(estimate) · Dev(jam) · QA(jam) · Total · DevAssignee · QAAssignee · Sched start/end.
- Unit eksplisit (`16h` / `2d`). Kosong = `—` bukan `0`. Tooltip header Eff/Test/Total.
- Filter/sort: Not estimated / Over capacity / Estimated / Priority.
- Preset L/M/H jadi tombol quick-fill, bukan kolom level mati.

## Compute / Apply / Discard
- Compute = preview (sudah). Apply = tulis `startDate/dueDate` ke overlay scope (sudah) **+ simpan snapshot parameter** (people/cap/workHoursPerDay/scope) ke overlay/IDB untuk reproducibility. Discard buang preview, JANGAN hapus estimasi tersimpan.

## Langkah eksekusi
1. Engine: tambah `WORK_HOURS_DEFAULT`, `PRESET_DEV_H`/`PRESET_QA_H`, `devHoursOf`/`qaHoursOf`/`estimateStatus`/`totalHours`, konversi `hoursToDays`. Pertahankan `devDaysOf`/`qaDaysOf` sebagai wrapper (hari = jam/wh) agar scheduler & header lama tak pecah.
2. `wpToTask`: map `devEffortHours`/`qaTestingHours` + precedence OP estimatedTime. Pertahankan `opEstDays`→`opEstHours`.
3. Scheduler: pakai jam→hari via `workHoursPerDay`, tambah `deferredReason`.
4. `effectiveCapacity`: kembalikan jam (`×wh`). `capStats`: jam, div-by-zero handling.
5. PlannerPage state: `workHoursPerDay` (default 8), wire ke capStats/scheduler/Apply snapshot.
6. PeoplePanel: input Work hours/day + tooltip multiplier.
7. CapacityPanel: tabel jam + status + assignee split + filter + tooltip + lane N/A handling.
8. DetailPanel + MonthGrid/WeekGrid chip: tampil jam.
9. Apply snapshot.
10. Harness `recovery/planner-engine-test.js`: tambah skenario EST-01..03, CAP-01..04, SCH-01..02 dari spec §10. Jalankan `node recovery/planner-engine-test.js`.
11. Babel compile `ui-planner.js` → clean. Hard-refresh smoke (user).

## Risiko
- Blank page dari JSX unbalanced → Babel compile wajib tiap batch.
- Apply nulis tanggal ke overlay salah scope → pakai `sched.result` (sudah scoped), jangan ubah.
- Migrasi overlay H/M/L→jam non-destruktif: biarkan field `effort/testing` lama tetap ada, BACA sebagai preset fallback bila `devEffortHours`/`qaTestingHours` null (back-compat), jangan hapus.
