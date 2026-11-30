# Plan — Roadmap Auto-Schedule via Hermes (compression) → preview di roadmap, push manual

> Status: PLAN (belum eksekusi). Owner: Dany Christian. 2026-10-22.
> Keputusan user: hasil schedule DITARUH ke roadmap sebagai preview (overlay), PUSH ke OP tetap manual (fungsi push existing). Base logic = PlannerEngine + compression. Request ke Hermes via server (pola `/api/dashboard/estimate`).

---

## 0b. TEMUAN KUNCI (verified 2026-10-22): Planner SUDAH 90% jalan

User benar — konsep ini SUDAH ADA di Planner tab. Yang kurang cuma 2 output (targetEndDate + compression). JANGAN bangun engine baru. Apa yang sudah ada di `ui-planner.js`:

| Komponen | Status | Lokasi |
|---|---|---|
| `computeSchedule` (serial lane, dev→QA, deps, bucket>prio>metric) | ✅ ADA | line 197 |
| People roster dev/qa + absen (per-person = 1 lane) | ✅ ADA | line 304, addPerson/addOff |
| **Per-person lane dgn `opUserId`** (link ke assignee OP!) | ✅ ADA | line 438 `opUserId` |
| `doCompute` (hitung) + `doDiscard` | ✅ ADA | line 416-417 |
| `doApply` → tulis `opEdits` (startDate=devStart, dueDate=qaEnd) | ✅ ADA | line 420-435 |
| Capacity calc (jam-orang, absen-aware) | ✅ ADA | effectiveCapacityHours 259 |
| Snapshot reproducible | ✅ ADA | line 423 |
| `/api/dashboard/planner-people` (persist roster) | ✅ ADA | server line 487/509 |
| **`targetEndDate` input** | ❌ KURANG | tambah |
| **`compressionRate` output** | ❌ KURANG | tambah |

**Konsekuensi untuk OQ-2 (assignee):** person roster SUDAH punya `opUserId` → kalau assignee OP sudah di-set, bikin person per-assignee (role dev/qa) → otomatis per-assignee lane. Kalau belum set, pakai person generik "Dev"/"QA" (lane agregat). **Dua-duanya sudah didukung engine** — tinggal cara isi roster.

**Konsekuensi scope:** ini BUKAN "bangun scheduler", tapi "tambah target+compression ke Planner yang sudah jalan, lalu adaptasi tampilannya ke roadmap". Jauh lebih kecil dari draft awal plan ini.

---

## 0. Code-verified facts (sudah dicek, bukan asumsi)

- Backend QA Browser = `./server.js` (root PRDanalisis), Express, port 3001, `better-sqlite3`.
- **Pola request-ke-Hermes SUDAH ADA** 2×: `POST /api/hermes` (line 1291, spawn `hermes chat --query-file - --oneshot -Q`, localhost-guard) & `POST /api/dashboard/estimate` (line 1353, spawn Hermes → JSON draft → UI simpan sbg overridable overlay). **Endpoint schedule baru = clone pola ini.**
- Engine schedule = `window.PlannerEngine.computeSchedule` di `Test/modules/ui-planner.js` (jam-based, serial lane, dev→QA sequential, bucket>prio>metric, deps-aware). **TANPA** target/compression.
- Kalkulator Hermes = skill `satuinbox-roadmap-scheduler-compression` → `scripts/schedule_calc.py` (sudah dibuat + ditest 1:1 engine; ceil-per-task).
- Roadmap overlay keys (dari skill roadmap-scheduling-precedence): `roadmap_autoschedule_v1` (hasil auto, non-destruktif), `roadmap_op_edits_v1` (manual + sumber push-OP), `roadmap_op_estimate_v1` (estimate). **Precedence render: manual > auto > empty.**
- Push-to-OP = aksi eksplisit terpisah (sudah ada: `POST /api/dashboard/openproject/work-package/:id`), TIDAK auto-trigger dari scheduling.

---

## 1. Tujuan (apa yang dibangun)

Saat user klik **"Schedule"** di roadmap:
1. Roadmap kumpulkan 4 input (resource, anchor, targetEndDate, estimate per task) → payload JSON.
2. POST ke server `POST /api/dashboard/schedule`.
3. Server spawn Hermes/python `schedule_calc.py` → hitung → balikin `{endpoint, compressionRate, compressionSign, fits, schedule[], deferred}`.
4. Roadmap simpan hasil ke overlay `roadmap_autoschedule_v1` (PREVIEW, non-destruktif).
5. Roadmap tampilkan: **compression rate + endpoint + fits** (chip/banner) + bar per task (hatched = auto).
6. **Push ke OP = user klik tombol push existing** (manual). Tak otomatis.

---

## 2. Arsitektur (3 lapis, additive)

```
[Roadmap UI]  --POST /api/dashboard/schedule-->  [server.js]  --spawn-->  [schedule_calc.py]
   ui-roadmap.js                                   (localhost guard)         (skill script)
   kumpulkan 4 input                               clone pola estimate       hitung, print JSON
       |                                                                          |
       |<-------------------- {endpoint, compressionRate, schedule[]} <-----------|
       v
   simpan roadmap_autoschedule_v1 (overlay preview)
   render compression chip + bar auto (hatched)
       |
       v  (user klik PUSH — manual, existing)
   commit opEdits → POST /api/dashboard/openproject/work-package/:id
```

**Kenapa server-side spawn, bukan browser hitung sendiri?**
- Keputusan user = remote calc (Hermes hitung). Konsisten dgn pola estimate.
- `schedule_calc.py` jadi single source of truth, sinkron dgn PlannerEngine.
- **Catatan trade-off:** sebenarnya PlannerEngine SUDAH bisa hitung di browser (lokal, 0 latensi). Remote calc tambah round-trip + dependency ke Hermes CLI. Untuk compression (ekstensi), 2 opsi:
  - **(opsi ringan)** port compression ke `ui-planner.js` langsung (browser hitung, no server) — paling cepat, no spawn.
  - **(opsi user)** server spawn python — sesuai permintaan, tapi lebih berat.
  - **Rekomendasi: dua-duanya** — compression math identik di JS (browser, instan) DAN python (skill, canonical). Browser pakai JS untuk UX responsif; python = spec + validasi + mode A/B (min_resource/fit_scope yang berat). Konfirmasi di OQ-1.

---

## 3. Tahapan kerja (fase, additive, flag-gated)

### Fase 0 — Rollback checkpoint (WAJIB sebelum edit)
- `git add -A && git commit -m "pre-roadmap-schedule-compression checkpoint"`.
- `cp Test/modules/ui-roadmap.js ui-roadmap.js.bak-20261022`.
- Export `roadmap_op_edits_v1` + `roadmap_autoschedule_v1` ke JSON (restore point).

### Fase 1 — Server endpoint `POST /api/dashboard/schedule`
- Clone struktur `/api/dashboard/estimate` (localhost-guard + spawn).
- Body = payload 4-variabel (lihat kontrak skill). Mode: `schedule` | `min_resource` | `fit_scope`.
- Spawn `python <skill>/scripts/schedule_calc.py` dengan stdin = payload JSON (hindari arg-escaping).
  - Resolve path skill: `~/.hermes/skills/software-development/satuinbox-roadmap-scheduler-compression/scripts/schedule_calc.py`.
  - Windows: pakai `sys.executable`/python resolver yang benar (jangan `/tmp`, pakai stdin).
- Return JSON apa adanya dari stdout.
- Test: curl payload Lincah → harus balik compression 75.0% (1dev+1QA).

### Fase 2 — Roadmap: kumpulkan 4 input + panggil endpoint
- Tambah state RoadmapPage: `rmSchedResult` ({endpoint,compressionRate,schedule,deferred}), `rmSchedLoading`, `rmTargetEnd` (per-version), `rmResource` ({dev,qa}).
- Builder payload: `monthOpRows.map(opRowView)` + `rmWpToSchedTask` → convert estimate day→hours (×workHoursPerDay) → tasks[]. Sertakan `bucket` (status!), `priority`, `deps` (dari relasi OP), `devEffortHours`/`qaTestingHours`.
- Anchor = `rmAnchors[verKey]` (sudah ada). TargetEnd = input baru (date picker per-version).
- Action `rmRunSchedule(verKey)`: POST /api/dashboard/schedule → simpan `roadmap_autoschedule_v1`.

### Fase 3 — Roadmap: tampilkan compression + hasil
- **Compression chip/banner** (WAJIB tiap hit): `{endpoint} · {compressionRate}% {OVER|UNDER} · {fits ✅/❌}`.
- Bar auto per task (hatched tint di segment grid existing — pola layer-1 dari skill roadmap-scheduling-precedence).
- Panel deferred: task yang `no_estimate`/`waiting_dependency` (tak ter-jadwal).
- Mode A/B sebagai tombol opsional: "Butuh brp orang?" (min_resource) & "Task mana muat?" (fit_scope).

### Fase 4 — Push manual (reuse existing, JANGAN auto)
- Hasil auto HANYA di `roadmap_autoschedule_v1` (preview). TIDAK nulis ke `opEdits` sampai user klik.
- Tombol existing "Apply/Push": commit auto→opEdits (skip row yg sudah manual) → push `POST /api/dashboard/openproject/work-package/:id` (startDate=devStart, dueDate=qaEnd).
- Precedence render: manual (opEdits) menang > auto > empty.

### Fase 5 — Verifikasi + cleanup
- Regression 8-point (dari skill roadmap-scheduling-precedence): manual week-drag, quarter-drag, QLinkPopup, estimate panel, milestone/detail, push-OP tak auto, IDB intact reload, Planner tab intact.
- Named-session browser verify (bukan Chrome user). Screenshot + js() DOM assert.
- Bersihkan mutasi test (`roadmap_autoschedule_v1`→{}).

---

## 4. Payload nyata Lincah (siap test, dari OP data)

13 child, estimate (jam = dev-day×8), bucket=next (status New), deps dari relasi.
Endpoint test harus: **1dev+1QA → 75.0% OVER, 2027-01-27** (sudah tervalidasi via schedule_calc.py).
Assignee: 4446=Alfaz(16) sudah ada; 12 lain belum. Untuk lane count, resource = {dev:N, qa:M} agregat (bukan per-nama) — kecuali mau per-assignee lane (butuh set assignee dulu).

---

## 5. Prasyarat data (biar schedule pakai angka nyata, bukan deskripsi)

Supaya payload estimate real (bukan dari teks desc):
1. **Isi estimate ke overlay/OP** — `estimatedTime` (dev) + `qaTestingHours` (overlay, OP tak punya field QA). Sekarang `null`.
2. **Buat relasi dependency OP** (`POST .../relations`) — 11A precedes 12A/13A/14A/15A/1A/3A/8A; 4A precedes 6A; 12A precedes 2A. Sekarang 0 relasi.
3. **(opsional) set assignee** kalau mau per-person lane.

> Tanpa (1)(2), scheduler pakai fallback preset/no-dep → hasil kasar. Idealnya isi dulu, tapi bisa paralel: endpoint Fase 1-3 tetap jalan pakai payload dari deskripsi sementara.

---

## 6. Zero-break guard (preferensi user)

- Auto result → overlay TERPISAH (`roadmap_autoschedule_v1`), TIDAK nulis `opEdits`/OP langsung.
- Push OP = eksplisit, manual, terpisah. Scheduling TIDAK memicu push.
- Flag `rmSchedOn` default OFF → broken = matikan flag, no code revert.
- Endpoint server localhost-only (spawn agent di host).
- Semua UI additive (wrapper), jangan ubah signature `opRowView`/`renderMonthRow`/`renderOpRow`.
- Jangan clobber IDB keys existing.

---

## 7. Keputusan FINAL (locked 2026-10-22, user confirmed)

- **OQ-1 → KEDUANYA.** Compression math di JS (`ui-planner.js`, instan, browser) DAN python (`schedule_calc.py`, canonical + mode A/B berat). Math identik.
- **OQ-2 → KONDISIONAL assignee.** Kalau assignee OP sudah di-set → bikin person per-assignee (pakai `opUserId` yang SUDAH ada di roster) → per-assignee lane. Kalau belum → person generik → lane agregat. Engine sudah dukung dua-duanya.
- **OQ-3 → estimate diisi di ROADMAP dulu** (overlay `roadmap_op_estimate_v1`), push ke OP manual belakangan. Scheduler baca estimate dari overlay roadmap, bukan dari OP `estimatedTime`.
- **OQ-4 → date-picker** untuk targetEndDate (per-version).

---

## 8. Urutan eksekusi FINAL (scope-kecil, Planner sudah 90%)

### A. Core engine (tambah 2 hal ke PlannerEngine) — kecil
1. **`ui-planner.js`**: tambah fungsi `compressionOf(result, anchor, targetEndDate, wh)` → `{windowWorkdays, neededWorkdays, compressionRate, sign, fits, endpoint}`. Endpoint = max qaEnd dari `sched.result`. Export di `window.PlannerEngine`.
2. **`schedule_calc.py`**: SUDAH ada (skill) — ini canonical untuk mode A/B. Pastikan math == JS (keduanya ceil-per-task; sudah verified 75%).

### B. Roadmap wiring (adaptasi Planner → roadmap) — sedang
3. **Fase 0 checkpoint** (git commit + bak + export overlay).
4. **Roadmap estimate**: pastikan estimate bisa diisi di roadmap (overlay `roadmap_op_estimate_v1`) — cek apakah panel estimate roadmap sudah nulis ke situ (kemungkinan sudah, dari skill roadmap-scheduling-precedence).
5. **Roadmap schedule action**: `rmRunSchedule(verKey)` → baca estimate overlay + anchor + targetEndDate (date-picker baru) + roster (per-assignee kalau ada, agregat kalau tidak) → panggil `PlannerEngine.computeSchedule` (browser) + `compressionOf` → simpan `roadmap_autoschedule_v1`.
6. **Roadmap UI**: date-picker targetEndDate (per-version) + tombol Schedule + **compression chip** (endpoint·rate%·fits) + bar auto hatched + panel deferred. Mode A/B (min_resource/fit_scope) = tombol opsional → POST ke server `schedule_calc.py` (yang berat, python).

### C. Server endpoint (hanya untuk mode A/B + canonical) — kecil
7. **`POST /api/dashboard/schedule`** (clone `/api/dashboard/estimate`): spawn `schedule_calc.py`, stdin=payload, return JSON. Dipakai roadmap untuk mode A/B & validasi. Schedule biasa TAK perlu server (JS browser cukup).

### D. Push manual (reuse) — zero new
8. Hasil auto HANYA di `roadmap_autoschedule_v1`. Tombol push existing commit auto→opEdits (skip manual) → `POST /api/dashboard/openproject/work-package/:id`. TIDAK auto.

### E. Verify
9. Regression 8-point + named-session browser + cleanup.

**Catatan:** karena Planner sudah punya `computeSchedule`+`doApply`+roster, bobot kerja riil = (A) 1 fungsi compression + (B) wiring UI roadmap + date-picker + (C) 1 endpoint server tipis. Bukan bangun scheduler dari nol.
