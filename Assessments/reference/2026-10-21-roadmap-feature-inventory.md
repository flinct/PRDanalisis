# Inventaris Fungsi & Fitur Roadmap (`ui-roadmap.js`) — Ganti vs Pertahankan

**Tanggal:** 2026-10-21
**Konteks:** Sebelum implementasi auto-schedule (anchor→tanggal) + multi-month grid. Tujuan: zero regresi — tandai fitur existing mana yang DIPERTAHANKAN, mana yang DIGANTI/DI-EXTEND.
**File:** `Test/modules/ui-roadmap.js` (2714 baris). Author roadmap: tim PRDanalisis.

> Klarifikasi terminologi: yang user sebut "auto-schedule 2 versi (bulk + single via detail)" = **AI ESTIMATE** (hasil `devHours`/`qaHours`), BUKAN scheduling. Estimate = INPUT untuk scheduler baru. Estimate & scheduler hidup berdampingan; estimate TIDAK diganti.

---

## A. ESTIMATE (AI devHours/qaHours) — ⚠️ WAJIB DIPERTAHANKAN PENUH

| Fitur | Lokasi | Status |
|---|---|---|
| **Single estimate** (via detail) — `EstimatePanel` | line 1859, dipanggil dari `OpDetailPanel` line 2157 | **PERTAHANKAN** — tak disentuh |
| **Bulk estimate** — `runBulkEstimate` + `BulkEstimateBar` | line 1292, 1806, dipanggil line 2431 | **PERTAHANKAN** — tak disentuh |
| **Select untuk bulk** — `estSelect`, `toggleEstSelect`, checkbox `rm-estcb` | line 1246, 1251, row 2233 | **PERTAHANKAN** — tak disentuh |
| Section 3-state toggle (auto-check row belum-estimasi) | line 1268–1281 | **PERTAHANKAN** |
| `estDoneIds` snapshot (row sudah diestimasi) | line 1248, 1255 | **PERTAHANKAN** |
| Stop/abort bulk (AbortController) | line 1250, 1305 | **PERTAHANKAN** |
| Estimate helpers module-scope: `rmBuildEstimateCtx`, `rmPostEstimate`, `rmPersistEstimate` | line 16, 29, 56 | **PERTAHANKAN** — scheduler BACA output-nya (`roadmap_op_estimate_v1`) read-only |
| IDB `roadmap_op_estimate_v1` | — | **PERTAHANKAN** — scheduler read-only, tak menulis |

---

## B. TIMELINE / BAR — DI-EXTEND (additive, mode lama tetap ada)

| Fitur | Lokasi | Status |
|---|---|---|
| Month View grid W1–W4 fixed (`monthWeeks`, `opWeeksForMonth`) | line 914, 934 | **PERTAHANKAN sbg fallback** + tambah mode multi-month (toggle) |
| Manual drag bar minggu (`barDrag`, `setWeekRange`) | line 1593, 1614 | **PERTAHANKAN** — jadi OVERRIDE di atas auto-schedule |
| Quarter bar drag All View (`setQuarterRange`, `barQuarterEdit`) | line 1609, ~1623 | **PERTAHANKAN** — tak disentuh |
| Bar render dari `startDate`/`dueDate` (`opWeeksForMonth`) | line 934, row 2250 | **PERTAHANKAN** — precedence: manual menang > auto |

**BARU (additive):** overlay `roadmap_autoschedule_v1` (terpisah, non-destruktif), anchor per-version (`roadmap_version_anchor_v1`), mode grid multi-month, panggilan `PlannerEngine.computeSchedule`.

---

## C. STRUKTUR TABEL & VIEW — DIPERTAHANKAN

| Fitur | Lokasi | Status |
|---|---|---|
| All View / Month View toggle (`monthView` state) | line 539, render 2178 | **PERTAHANKAN** |
| Kolom tabel (`COLW`, `txt`, header) | line 1412, 2437 | **PERTAHANKAN** |
| `RoadmapDropdown` (prio/status/impact/effort/testing inline edit) | line 161 | **PERTAHANKAN** |
| `opRowView`, `opSortRows` (view model + ordering) | ~965, ~992 | **PERTAHANKAN** — extend via wrapper, JANGAN ubah signature |
| `renderMonthRow`, `renderOpRow` | 2218, ~2556 | **PERTAHANKAN** — extend, jangan rewrite |
| Group mode status/category (`groupMode`, `catFilter`) | line 541, 542 | **PERTAHANKAN** |
| Month View search (`mvSearch`) | line 543 | **PERTAHANKAN** |
| Quarter strip + scroll-sync (`qStrip`, `onQScroll`, `regQScroll`) | line 582, 575 | **PERTAHANKAN** + reuse pola untuk multi-month scroll |
| `QUARTERS` + addQuarter + persist | line 496, 814 | **PERTAHANKAN** |

---

## D. OPENPROJECT INTEGRATION — ⚠️ DIPERTAHANKAN, TITIK BAHAYA

| Fitur | Lokasi | Status |
|---|---|---|
| OP cache (`opCache`, `refreshOpCache`) | line 604, 608 | **PERTAHANKAN** |
| Overlay edit lokal (`opEdits`, `setOpEdit`) + IDB `roadmap_op_edits_v1` | line ~760 | **PERTAHANKAN** — ⚠️ auto-schedule TIDAK menulis ke sini kecuali user klik Apply eksplisit |
| **Bulk push ke OP** (`doBulkPush`, `opBulkPush`) | line 1206, 1216 | **PERTAHANKAN** — ⚠️ auto-schedule tak boleh auto-trigger push |
| QLinkPopup (link version→quarter) + `roadmap_q_link_v1` | line 389 | **PERTAHANKAN** |
| OP assign (PIC/QA/Accountable) (`opAssign`, `assignMap`) | line 1403, 1393 | **PERTAHANKAN** |
| OP relations (`relAll`, `opRels`, `relDraft`) + `roadmap_rels_v1` | line 643, 1329 | **PERTAHANKAN** |
| Related focus (`relFocus`, `relBadge`, `relFocusBanner`) | line 685, 696, 1650 | **PERTAHANKAN** |

---

## E. MODAL & INTAKE — DIPERTAHANKAN

| Fitur | Lokasi | Status |
|---|---|---|
| Add Milestone modal (`AddMilestoneModal`) + `roadmap_ms_docs_v1` | line 193 | **PERTAHANKAN** |
| Category manager (`CatManagerModal`, `msVocab`) + `roadmap_cfg_v1` | line 273 | **PERTAHANKAN** |
| Breakdown → feature/subtask (`bdTarget`, `bdClick`, `bdFeatures`) | line 525, 1406 | **PERTAHANKAN** |
| OP detail panel (`OpDetailPanel`) | line 1955 | **PERTAHANKAN** — EstimatePanel hidup di dalamnya |
| Add modal single/multi/import (`addModal`) | line 540 | **PERTAHANKAN** |

---

## Ringkasan keputusan

- **DIGANTI TOTAL: TIDAK ADA.** Tak ada fitur existing yang dibuang.
- **DI-EXTEND (additive, mode lama tetap):** hanya timeline/grid Month View (B) — tambah mode multi-month + layer auto-schedule, W1–W4 & drag manual tetap.
- **BARU (nol tabrakan):** overlay `roadmap_autoschedule_v1`, anchor per-version `roadmap_version_anchor_v1`, wiring `PlannerEngine`, toggle grid + toggle feature flag.
- **DIPERTAHANKAN PENUH:** estimate (single+bulk+select), semua OP integration, modal, view structure, relations.

Precedence bar render (non-destruktif): **manual `opEdits.startDate/dueDate` > hasil auto-schedule (`roadmap_autoschedule_v1`) > kosong.**
