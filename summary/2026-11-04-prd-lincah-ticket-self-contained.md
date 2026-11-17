# Summary — PRD Lincah Ticket dilengkapi self-contained

**Date:** 2026-11-04
**Owner:** Dany Christian (PM)
**Task type:** PRD writing / normalization (requirements)
**Rules applied:** `core/task-router.md`, `core/requirements.md`, `profiles/satuinbox.yml`

## Problem
PRD di `PRD/req-lincah-ticket/` strukturnya rapi tapi **tipis** — detail krusial (AC verbatim, current-state file:line, Open Questions, FR→AC mapping) ngumpet di `Assessments/req-lincah-ticket/` + `section-breakdown/s1..s10`. Dev/QA tak bisa implementasi dari PRD saja. Semua "Ready for review" meski banyak Open Question belum lock.

## Yang dikerjakan
Patch 13 PRD agar **self-contained untuk implementasi**:
1. Header diperkaya: Iteration, AC Covered, Gap IDs, Source → section-breakdown.
2. Current State diubah jadi tabel **code-verified file:line** (dari breakdown).
3. **FR → AC mapping** inline tiap FR.
4. Section **Acceptance Criteria — verbatim PRD Lincah V2 §10** per WP (52 AC diekstrak dari s10).
5. Section **Open Questions / Pre-Dev Locks** (status ☐ Open) dari OQ tiap breakdown.
6. **Status realignment:** PRD dengan OQ terbuka → `Draft — pending lock`; bug-fix (11A) + verify-only (9A) + expose-only (7A) tetap `Ready`.
7. Buat `PRD/req-lincah-ticket/README.md` = index + **AC Coverage Map 52 AC** + **Coverage Gap** (AC/section P0 tanpa PRD).

## Temuan penting (Coverage Gap)
AC P0 Iteration-1 **schedule driver** TANPA PRD file:
- **§1/§4.1 Ticket Policy** (dedup per-AWB + `external_case_id` + idempotency single-create + Custom Properties write path) — AC-01..04, G1-1..G1-4 + G4-1/3/4. Prerequisite 8A webhook & 12A discovery. **Wajib buat PRD baru sebelum freeze Iter 1.**
- §3 Detail Views UI (AC-34..38) — data di 12A, UI tanpa PRD.
- §4.3/§5.3, §6.2, §2.3 Open API exposure, §2.2 merge, seller-facing projection — verify/unowned.

## File tersentuh
- Patched: `1A,2A,3A,4A,6A,7A,8A,9A,11A,12A,13A,14A,15A` (13 PRD) di `PRD/req-lincah-ticket/`.
- Baru: `PRD/req-lincah-ticket/README.md`.
- Assessment TIDAK diubah (tetap sumber analisa).

## Next (keputusan PM)
1. Putuskan WP/PRD baru untuk Ticket Policy (§1/§4.1) + Custom Properties API (§4.2A write).
2. Lock Open Questions per cluster → ubah status PRD Draft → Ready → Requirement Package Freeze per iterasi.
3. §3 detail views: PRD FE terpisah atau perluas 12A.

## UPDATE 2026-11-04 (lanjutan) — 2 PRD baru + sync OP

- **2 PRD baru dibuat** (coverage gap ditutup):
  - `16A-auto-create-ticket-policy.md` → **WP 5256** (child Epic 4625). OQ-1a RESOLVED → reuse Custom Properties.
  - `17A-custom-properties-api.md` → **WP 5257** (child Epic 4625). OQ-4a=Opsi B, OQ-4c=reject.
- **13 WP existing desc di-update** (append section "🔄 Perubahan 2026-11-04" + gdocs folder link + AC/FR→AC/OQ/status per PRD). Append programmatik (old content + ROADMAP-META block intact), verified. Log: `Test/logs/sync_lincah_wp_desc_2026-11-04.log`. Script: `Test/logs/sync_lincah_wp_desc.py` (baca key dari server.js fallback, bukan hardcode).
- **GDocs folder** `https://drive.google.com/drive/folders/1phVuD8gcAGWKhnYt1BtHo_j-8dkvcrhm` di-input ke desc semua WP + header 2 PRD baru.
- README diupdate: 16A/17A masuk tabel + AC-01..05 coverage dari UNOWNED → berPRD.

### Next
- 2 WP baru (5256/5257) belum di-assign/estimate/schedule di OP — PM assign + masukkan roadmap.
- OQ tersisa (16A: OQ-1b..1e; 17A: OQ-4b/4d/4e) lock sebelum dev.

## UPDATE 2026-11-04 (lanjutan 2) — Epic desc + gdocs per-WP

- **Desc Epic 4625 (parent) di-update:** scope 13→15 WP (16A/17A masuk), kolom Iter, **section Prioritas & Urutan Pengerjaan (Wave 0-3, dependency-aware)**, dependency direvisi (17A jadi hub), 10 relasi OP perlu dibuat, gdocs **folder** link (parent = folder, sesuai aturan). lockVersion 19→20.
- **gdocs per-WP spesifik:** folder sudah berisi Google Doc per PRD. 15 child WP desc diganti dari folder link → **file-doc link spesifik** (`docs.google.com/document/d/<id>`). Parent tetap folder. Mapping: `scratch/wp_gdoc.json`. Script: `Test/logs/sync_lincah_wp_gdoc.py`, log: `sync_lincah_wp_gdoc_2026-11-04.log` (15/15 OK, verified WP4862).

### Next (belum dikerjakan)
- Relasi OP (10 precedes/follows) belum dibuat — baru di desc.
- 5256/5257 assign/estimate/schedule.

## UPDATE 2026-11-04 (lanjutan 3) — relasi OP + audit metric roadmap

- **10 relasi `precedes` dibuat** via OP REST (MCP create_relation 404, pakai REST). id 464-473. Log: `Test/logs/sync_lincah_relations_2026-11-04.log`. Chain: 11A→17A→{16A,8A,3A,12A}, 13A→{12A,14A}, 12A→2A, 4A→6A, 11A→3A. Urutan OP ter-set.
- **Audit metric vs roadmap:**
  - Metric sumber = OP desc META block (keputusan PM). Pull 15 WP: `Test/logs/pull_wp_metrics.py` → `scratch/wp_metrics.json`.
  - **Akar "13A gaada metric": OP desc 13A TAK punya ROADMAP-META block** (mulai langsung `## Buat apa`) → metric tak ke-push ke roadmap. **FIXED**: prepend `Impact/Effort/Testing: M / H / H` (keputusan PM), body utuh, lock 13→14, verified.
  - 16A/17A sudah `H/H/H` (di-set saat create). WP lama 1A-9A/11A/12A/14A/15A punya `M/M/H` di OP.
  - Seed on-disk `.roadmap-seed.json` STALE (hanya 8 WP, I/E/T kosong) — user konfirм semua WP sudah sync di roadmap UI; seed lag di belakang IndexedDB (pitfall known). Server mati, tak bisa baca live IDB.
- **Sync roadmap:** metric sekarang ada di OP desc semua 15 WP. Roadmap akan tampil metric setelah **refresh OP cache di QA Browser** (server.js nyalakan dulu → roadmap view → ↻ Refresh). Metric grup A (seed kosong `''`) juga akan ke-overwrite dari OP META saat refresh.

### Next
- Nyalakan server.js + QA Browser → refresh OP cache → konfirmasi metric 13A/16A/17A tampil di roadmap.
- 5256/5257 assign/estimate/schedule.

## UPDATE 2026-11-04 (lanjutan 4) — Traceability WP → PRD V2 (PDF)

- **PDF `PRD Lincah V2.pdf` diekstrak** (750 baris, §1-§10 + 52 AC). Dibangun mapping tiap WP → poin PRD V2 spesifik (section + PDF line + requirement).
- **README guideline:** section baru **"Traceability WP → PRD Lincah V2 (PDF)"** (15 WP, kolom PRD V2 Section / PDF line / Menunjang).
- **Desc Epic 4625:** section Traceability (tabel 15 WP) di-append. lock 23→24.
- **Tiap child WP (15):** baris `**Menunjang PRD V2:** §X (PDF line …) — <requirement>` di-append. Log: `Test/logs/sync_lincah_prdref_2026-11-04.log`. Verified 13A (§2.1, line 31-56).
- Mapping: `scratch/wp_prd_map.json` / `.md`. Script: `Test/logs/sync_lincah_prdref.py`.

