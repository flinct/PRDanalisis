# 2026-11-26 — ERP Analysis Pack (panduan fase + rencana + template)

## Objective
User meminta pembelajaran mendalam per fase implementasi ERP dari POV analis, disusul planning, plus template pendukung. Bukan task SatuInbox — materi referensi generik.

## Classification & rules
- Task-router: knowledge maintenance + requirements-writing (generic reference). Tidak menyentuh kontrol non-bypassable SatuInbox (bukan perubahan PRD/fitur).
- Artifact-governance: ringkasan ini dibuat sesuai kontrak session summary.

## Decisions
- Materi diletakkan di folder baru `ERP/` (bukan `Assessments/` — bukan assessment decision-bearing SatuInbox).
- Scope planning = proyek mid-size, 1 produk ERP, timeline 6–9 bulan; fase enterprise dicatat sebagai asumsi yang dilabeli.
- 9 template dipisah per deliverable (T1–T9) agar bisa disalin per fase, bukan digabung satu file.

## Changed artifacts
- `ERP/README.md` (baru) — index + cara pakai
- `ERP/01-panduan-fase-erp.md` (baru) — deep-dive 10 fase (F0–F9): tujuan, durasi, input, aktivitas analis, output, gate, pitfall + prinsip lintas fase
- `ERP/02-rencana-kerja-analis.md` (baru) — timeline (mermaid gantt), RACI, jadwal deliverable + gate A–D, alokasi effort, ritme tata kelola, risk register
- `ERP/templates/T1..T9` (baru) — requirement log, AS-IS/TO-BE, fit-gap, data migration, integration spec, role/SoD matrix, UAT scenario+log, cutover+go/no-go, CR log
- `ERP/examples/contoh-terisi-order-to-cash.md` (baru, sesi lanjutan) — contoh terisi end-to-end T1–T9 untuk Order-to-Cash (dummy PT Sinar Niaga) + traceability matrix; README diupdate untuk menunjuk contoh ini

## Material evidence
- Rules/core/task-router.md + artifact-governance.md dibaca sebelum kerja (39+20 baris).
- Konten disusun dari praktik standar implementasi ERP (fit-gap, SoD, mock migration 3 siklus, gate-based sign-off); tidak ada data perusahaan nyata yang dikutip.

## Open items
- ~~Belum ada contoh terisi (filled example)~~ → SELESAI: `ERP/examples/contoh-terisi-order-to-cash.md` (user memilih opsi contoh, "ya lanjut").
- Template memakai format Markdown; kalau perlu format Excel/Sheets untuk dipakai tim, tinggal konversi.

## Next action
- Tunggu arahan user: penyesuaian ke produk ERP tertentu (SAP/Odoo/NetSuite), konversi ke format lain, atau proses berikutnya (Procure-to-Pay) dengan pola yang sama.
