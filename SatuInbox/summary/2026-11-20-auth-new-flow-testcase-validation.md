# 2026-11-20 — Validasi Test Case Auth New-Flow (6 tab sheet) → Assessment

## Ringkasan
Validasi 270 case (230 terisi, 40 placeholder kosong) di 6 tab "Redesign-*" sheet *SatuInbox Test Case Scenario V2* terhadap PRD `PRD/Auth/new-auth-flow` (P1–P9 + S1–S6), test-plan lokal, dan aturan field as-built FE v2.8.4. Output = Assessment Report decision-bearing. Sheet/PRD/repo TIDAK diubah (instruksi user: "jangan buat perubahan apapun").

## Keputusan user (PM Dany, 2026-11-20)
- **D-VAL-1..3 — rule BARU:** username 5–50 huruf kecil/angka · nama lengkap maks 200 (huruf+spasi, wajib) · phone maks 16 digit + kode negara. PRD/FE yang stale, bukan test case-nya.
- **D-VAL-4 — rule LAMA:** organization name KYB = min 3 / max 50 (bukan min 8) → KYB-001/003 salah.
- **D-VAL-5 — entry Custom dual:** flow register (D4) atau halaman Subscription (upgrade). PRD P6-N1 perlu patch; jalur upgrade belum punya test case.

## Artefak
- `Assessments/auth/new-auth-flow-testcase-validation/new-auth-flow-testcase-validation-qa-assessment.md` (baru, v1.0 — verdict `PROCEED_WITH_CAUTION`, record formal)
- `Assessments/auth/new-auth-flow-testcase-validation/assessment-testcase-manual-ringkas.md` (baru — versi human-readable: patokan nilai, 15 koreksi case, aturan dedup 3 lapis (judul kembar / duplikat isi / overlap AUTH.tsv), gap prioritas, urutan kerja)
- `summary/2026-11-20-auth-new-flow-testcase-validation.md` (file ini)

## Temuan
- **15 defect case** (§5.1 assessment): HIGH — SUBS-002 (12 bln = 11, harus 10), LOGIN-026 (sesi 1 hari, harus 7 — meluluskan bug), REG-012 (enumeration "email sudah terdaftar"); sisanya med/low (INV-019 password≠konfirmasi, KYB-023/030 kontradiksi, SUBS-005/008 desain superseded, SUBS-031 route webhook tak ada di BE lokal, dll).
- **Coverage gap:** P7 (ganti email + throttle — total), S1 (MUV/free-channel/peringatan bayar), S3 (grace 14 hari), P6-N9 (P0 bug), P4-N13..15, P1-N2/N3/N5/N7..10.
- **Hygiene:** 40 baris kosong, counter header tak konsisten (STAGGING), Source ID LOGIN-030..044 bergeser +1, judul Scenario duplikat (8× "Register - Field Email"), typo di ~20 case.
- **Lokal:** TSV new-flow belum ada; `02-traceability-matrix.md` stale (Rp300 vs Rp200, tanpa req v0.3/v0.4); skema ID sheet↔PRD↔plan tanpa mapping.

## Belum selesai
- Approval user untuk koreksi 15 defect case + hygiene di sheet.
- Sinkron rule-value ke PRD/FE — **wajib lewat Change Intake Brief → Gate A dulu** (item CI-VAL-1..5 di assessment §3), jangan patch langsung.
- Tambah case gap (prioritas: P6-N9, P7, S1 money, P4-N15).
- Regenerasi `test-plan/02-traceability-matrix.md` + kolom mapping ID.
- Probe read-only dev: route webhook APIBayar (OQ-VAL-4).
- OQ-VAL-1..7 (min nama, phone wajib, password 8-16 vs 8-128, email handling login, KYB real-time vs refresh, spasi email).
