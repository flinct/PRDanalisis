# Plan — Tracker ⇄ Roadmap ⇄ Planner capacity selaras + estimate end-date flag + planner per-ver

Tanggal: 2026-11-10
Status: SELESAI (semua 6 bagian A-F diimplementasi + verified parse/endpoint; menunggu verifikasi UI runtime user)
Author: Dany Christian (PM)

## Konteks & ground truth (sudah diverifikasi dari kode)

| Fakta | Lokasi | Catatan |
|---|---|---|
| img-1 (Dev 1329h · 471% / QA 336h · 80% / ⚠9) = **roadmap Month-View header** | `ui-roadmap.js:3084-3108` | over-capacity dev/qa SUDAH ada di roadmap |
| `pctD = ΣdevHours / devCap`, `pctQ = ΣqaHours / qaCap` | `ui-roadmap.js:3090-3096` | devCap/qaCap = `effectiveCapacityHours(ppl, role, from, to, cap, wh)` |
| `effectiveCapacityHours(people, role, from, to, cap, wh)` = hari-kerja efektif (absen-aware) × wh × cap | `ui-planner.js:290-295` | ENGINE siap, tinggal dipakai |
| People/cap/wh = **GLOBAL**, persist server `planner_people_v1` | `ui-planner.js:336-425`, `server.js:599-649` | expose `window._plannerPeople`/`_plannerCfg` |
| Absen per-user (`p.off[]` ISO dates) absen-aware di scheduler | `ui-planner.js:60-61,231,237` | sudah jalan |
| Engine: `computeSchedule`, `compressionOf`, `endpointOf`, dev/qa split | `ui-planner.js:197-281` | TIDAK rebuild — reuse |
| Tracker end-date = `estEnd \|\| target \|\| anchor` dari `version_schedule_v1` | `ui-tracker-v2.js:383-397` (sesi 2026-11-10) | estEnd = max(qaEnd) auto-schedule |
| CalendarView (Month/Week) di planner | `ui-planner.js:342,530` | user minta REMOVE |

## Permintaan user (7 poin)

1. Auto estimate HARUS set anchor start date dulu → baru bisa estimate end date.
2. End date hasil estimate harus punya **flag `auto`** di DB.
3. Bisa set end date **manual** (override flag → `manual`).
4. Field start/end date sudah ada → pakai yang ada.
5. Kalkulasi: **end-date estimasi (hour)** vs **end-date manual** = berapa **% over capacity**, berdasarkan setting di tab Planner.
6. Tab Planner:
   - sudah ada people+absen (jam kerja, cap, add dev, add qa, cuti/ijin per user) → **pertahankan**.
   - setup ini harus bisa di-set **per version**.
   - **REMOVE calendar view**.
7. Keselarasan: tracker over-capacity HARUS mengacu ke planner (planner punya kalkulasi capacity). Planner & roadmap estimate dipecah jadi **qa dan dev**. Tracker pakai rumus "estimate end-date manual vs end-date hour" yang **selaras** dengan jumlah over-capacity di roadmap + planner.

## Keputusan user (OQ answered 2026-11-10)

- **OQ-3 = COMPRESSION DURASI** (`compressionOf`), BUKAN metrik beban-jam img-1. Tracker tampilkan compression rate: (neededWorkdays − windowWorkdays)/window × 100. needed = anchor→estEnd (hour schedule), window = anchor→target (manual). +OVER = lewat deadline, −UNDER = muat. Ini "end-date manual vs end-date hour" yang user maksud.
  - Dev/qa split: hitung compression terpisah utk lane dev vs qa (atau endpoint dev-only vs qa-inclusive). Engine `computeSchedule` kasih devEnd+qaEnd per task → endpoint dev = max(devEnd), endpoint full = max(qaEnd).
- **OQ-1** = planner ikut `window._mvScope` + selector override.
- **OQ-2** = window kapasitas/compression = rentang version penuh (anchor → target).
- **OQ-4** = clone global → per-ver saat version pertama dibuka.
- **OQ-5** = build semua sekaligus.
- Flag `auto`/`manual` di DB = atribut end-date pada `version_schedule_v1`. `estEnd` (auto, hour) sudah ada; tambah `endMode` (`auto`|`manual`). `target` = end manual.

## Rencana perubahan (6 bagian)

### A. Planner config PER-VERSION (people/cap/wh/absen)
**Masalah:** sekarang `planner_people_v1` global → capacity sama untuk semua version. User mau per-ver (v2.8.3 beda tim/absen dari v2.8.4).

- **Server (`server.js`):** key baru `planner_people_by_version_v1` shape `{ [versionId]: {people[], cap, workHoursPerDay} }`. Endpoint `GET/PUT /api/dashboard/planner-people?versionId=` (atau body `versionId`). GLOBAL `planner_people_v1` jadi **fallback/default** saat version belum punya config.
- **Planner (`ui-planner.js`):** tambah selector version di header planner; load/save config per `versionId` (pakai `window._mvScope` version aktif, atau selector). `window._plannerPeople`/`_plannerCfg` jadi **config version aktif** (bukan global).
- **Migrasi:** saat version belum ada config → clone dari global default. Non-breaking.
- **OQ-1:** version aktif planner ikut `window._mvScope` (sinkron roadmap) ATAU selector sendiri di planner? (rekomendasi: ikut _mvScope + selector manual override)

### B. REMOVE calendar view dari planner
- Hapus `view` state + tombol Month/Week (`ui-planner.js:342,530`) + render CalendarView.
- Sisakan: Capacity Analysis + People/Absen editor. Scope (from/to) tetap dari `window._mvScope` version+bulan.
- **OQ-2:** Capacity window saat kalender dihapus — pakai rentang version (anchor→estEnd) ATAU tetap per-bulan? (rekomendasi: rentang version penuh, biar % konsisten dgn tracker yang per-version)

### C. End-date flag `auto`/`manual` di DB
- **Server:** `version_schedule_v1` tambah field `endMode: "auto"|"manual"`.
  - `auto` → end = `estEnd` (hasil hour estimate).
  - `manual` → end = `target` (user set tangan), estEnd tetap disimpan utk perbandingan.
- **Roadmap:** saat auto-schedule jalan → set `endMode="auto"`, isi `estEnd`. Saat user isi target manual → `endMode="manual"`.
- **Guard permintaan #1:** estEnd hanya dihitung bila anchor sudah di-set (anchor = input wajib scheduler). Tanpa anchor → estEnd null, endMode tak bisa auto.

### D. Tracker: tampilkan end-date + sumber + % over-capacity dev/qa
- End-date = `endMode==="manual" ? target : estEnd` (fallback anchor). Label sumber sudah ada (sesi lalu) → tambah badge `auto`/`manual`.
- **Tambah strip over-capacity dev/qa di tracker** (identik img-1):
  - Fetch planner config per-version (dari A) + Σdev/qa hours WP version.
  - `pctD/pctQ` via `effectiveCapacityHours` — SAMA fungsi, SAMA input → angka identik roadmap.
  - Tampilkan: `Dev Nh · P% / QA Nh · Q% / ⚠unest`.
- **Perbandingan manual-vs-hour (permintaan #5):** tampilkan delta: end-date hour (estEnd) vs end-date manual (target) + selisih hari + over-capacity %. Satu baris ringkas di header tracker.

### E. Sumber capacity tunggal (keselarasan)
- Ekstrak satu helper `window.computeVersionCapacity(versionId, wps, plannerCfg)` → `{dev, qa, devCap, qaCap, pctD, pctQ, unest}` dipakai roadmap (ganti inline 3084-3096) DAN tracker. Satu rumus → mustahil beda.
- Planner config per-version (A) = satu-satunya sumber cap/wh/people. Roadmap + tracker + planner baca sama.

### F. Server endpoint estEnd + endMode (lanjutan sesi lalu)
- `version-schedule` PUT terima `endMode`, normalisasi (`auto`|`manual`, default `auto` bila estEnd ada). Sudah ada estEnd dari sesi lalu.

## Dependency antar bagian
```
A (planner per-ver) ──┬─> E (helper capacity tunggal) ──┬─> D (tracker strip)
                      │                                  └─> roadmap pakai helper
C (endMode DB) ───────┴─> D (badge auto/manual + delta)
B (remove calendar) = independen
```

## OQ (butuh keputusan user sebelum build)
- **OQ-1:** version aktif planner — ikut `window._mvScope` atau selector sendiri?
- **OQ-2:** capacity window setelah kalender dihapus — rentang version penuh atau per-bulan?
- **OQ-3:** "% over capacity" di tracker = metrik beban-jam/kapasitas (img-1, dev+qa terpisah) — konfirmasi BUKAN compression durasi?
- **OQ-4:** planner config per-version — migrasi global→per-ver sekali (clone) atau mulai kosong per-ver?
- **OQ-5:** urutan build — semua sekaligus atau bertahap (A+E dulu sbg fondasi, lalu C+D, lalu B)?

## Non-breaking contract
- Jangan clobber IDB: `roadmap_op_edits_v1`, `roadmap_op_estimate_v1`, `roadmap_autoschedule_v1`, `roadmap_version_anchor_v1`, `roadmap_version_target_v1`.
- Global `planner_people_v1` tetap ada sbg fallback.
- `version_schedule_v1` tambah field (`endMode`) — backward compat (default auto).
- Engine `PlannerEngine` TIDAK diubah signature-nya — reuse `effectiveCapacityHours`/`computeSchedule`/`compressionOf`.
- Verifikasi JSX pakai esbuild (bukan node --check).

## File yang tersentuh
- `server.js` — planner-people per-ver endpoint, version-schedule endMode.
- `Test/modules/ui-planner.js` — per-ver config, remove calendar.
- `Test/modules/ui-roadmap.js` — pakai helper capacity, set endMode.
- `Test/modules/ui-tracker-v2.js` — strip over-capacity dev/qa, badge auto/manual, delta manual-vs-hour.
- (baru) helper `computeVersionCapacity` — di testcase-browser.html atau module shared.
