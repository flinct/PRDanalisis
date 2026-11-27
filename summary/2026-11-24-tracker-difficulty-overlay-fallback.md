# 2026-11-24 — Tracker Difficulty: fallback baca IET overlay roadmap

## Scope
Patch QA Browser tracker supaya card Difficulty tidak "Unknown" untuk WP yang IET-nya sudah diisi di Roadmap tapi belum di-push ke OpenProject.

## Akar masalah (investigasi sebelumnya di sesi ini)
- Difficulty = turunan baris `Impact/Effort/Testing: X / Y / Z` (Effort+Testing saja; H=3/M=2/L=1; avg ≥2.5 Hard, ≥1.5 Medium, <1.5 Easy) di **deskripsi OP** — bukan dari hasil estimate jam.
- IET yang diisi di Roadmap disimpan dulu di overlay lokal `roadmap_op_edits_v1` (`Assessments/audit/00-Timeline/.roadmap-seed.json`) dan baru masuk OP lewat push manual (`pushOpToOP` / `pushAllOpToOP`).
- Kasus ver 2.8.4: 33 WP Unknown → 30 overlay terisi tapi belum push (sudah di-bulk-push user siang ini), 3 memang kosong (#5581, #5355, #5372).
- `pushAllOpToOP` menghapus entry overlay setelah push sukses (ui-roadmap.js:1806-1808) → overlay = antrian "belum di-push".

## Perubahan
1. `Test/modules/ui-tracker-v2.js`
   - `diffFromIet(effort, testing)` — skoring H/M/L dipisah sebagai helper.
   - `wpDifficulty(wp, ietOverlay)` — OP menang bila baris ada; fallback ke `ietOverlay[wp.id]` bila tidak ada; else Unknown.
   - TrackerPage: state `ietOverlay` + loader (`window.loadRoadmapIDB('roadmap_op_edits_v1')`, fallback fetch `/api/files/content?path=window.RM_SEED_PATH`).
   - Call site diffGroups + taskRow meneruskan `ietOverlay`.
   - Snapshot presentation: `ietOverlay` di-trim ke 3 field (impact/effort/testing) agar snapshot tidak bengkak.
2. `Test/modules/ui-tracker-v2-presentation.js`
   - `diffOf(wp)` + `diffFromIet` — fallback `snap.ietOverlay` (sumber data lintas tab via localStorage snapshot).

## Verifikasi
- Node (fungsi diekstrak verbatim dari file): 9/9 PASS — OP menang atas overlay; fallback H/H→Hard, M/M→Medium, L/L→Easy; Unknown saat kosong; nilai aneh `S`, lowercase, `-`.
- Browser (session tracker-verify): kedua module compile (`TrackerV2Module`/`TrackerPresentation` ada); `loadRoadmapIDB('roadmap_op_edits_v1')` live return 360 entry / 22 IET; fetch fallback endpoint OK.
- Visual card UI di balik login belum dilihat (login `POST /api/login` real; vault kosong; password tidak disentuh).

## Pitfall
- Jangan tulis regex literal dengan escape ganda lewat patch tool — parameter diterima literal, `\\n` di patch = `\\n` di file (kelas karakter salah). Tulis `\n` apa adanya.
