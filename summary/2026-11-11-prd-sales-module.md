# Session 2026-11-11 — PRD Sales Module (replacement)

## Request
Sales module (`sales-clone-standalone.html`) = pengganti modul Leads eksisting SatuInbox. Buat PRD + versioning. Scope dikunci: hanya modul Sales (page + Settings Sales); Auth/shell/role/contact/SLA = consume SatuInbox apa adanya.

## Done
- Phase 0 Change Intake Brief: `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md` (v1.0, class MIXED→BEHAVIOR_CHANGE+NEW_FEATURE, routing ROUTE_NEW_PRD, scope containment locked, L3 demand).
- PRD v1.0: `PRD/Sales/PRD - Sales Module (Prospek Pipeline + Visit).md` (house header, revision-history + versioning policy, FR-01..FR-31 mapped to UAT 28 skenario + BD-1..6, consume-only integration, NFR zero-perf + no-SLA-engine, migration/feature-flag, OQ-01..04).
- Folders: `Assessments/sales/sales-module-v2/versions/`, `PRD/Sales/versions/`.

## Key findings
- Tidak ada PRD Sales eksisting di `PRD/` → PRD baru (bukan patch).
- Legacy leads = card-grid flat (README prototype `#/leads`); sales-clone = pengganti, localStorage key sengaja diisolasi (`_saclone`).
- Scope containment: 3 titik integrasi consume-only (auth+role, contact link, shell mount).

## Open (butuh keputusan PM)
RESOLVED 2026-11-11 — semua OQ di-decide ke rekomendasi A:
- OQ-01 backward-approval: v1 guard+request, approval flow v1.1
- OQ-02 migrasi: by-position remap behind feature flag, BE validasi bila ada data prod
- OQ-03 overdueDays: global configurable (Settings Sales)
- OQ-04 visibility: assignee/team scope, tanpa entity Sales Area baru
PRD bumped v1.0→v1.1 (v1.0 diarsipkan ke `PRD/Sales/versions/`).

## GDrive links (untuk OP WP desc — JANGAN pakai path lokal di OP)
- PRD (GDrive): https://docs.google.com/document/d/1Aq9FL-2Lb2UfE-AOELdRylC6OtvIAfuYxYQ-o6zbhRw/edit?usp=drive_link
- Prototype (GDrive): BELUM di-upload — placeholder "(link GDrive menyusul)" di WP
- Aturan: OP WP desc pakai link GDrive, bukan path repo (skill openproject-work-packages).

## Next candidate
Assessment Report (decision-bearing) + Reviewer Gate A sebelum Requirement Package Freeze → implementasi.

## Governance progress (2026-11-11)
- Assessment Report DIBUAT: `Assessments/sales/sales-module-v2/sales-module-v2-qa-assessment.md` (v1.0). Decision: PROCEED_WITH_CAUTION.
- User pilih: governance-first (Assessment → Gate A/B/C → Freeze), lalu breakdown FULL ~11 task per PRD section (plan tercatat di Assessment §9).
- Gate A/B/C: pending review. Freeze diblok OI-01 (data prod migrasi), OI-03 (TC FR-27/FR-29), OI-04 (BE confirm lead-SLA isolation).
- Breakdown task JANGAN dibuat sampai Freeze lewat.

## PRD v1.2 applied (2026-11-11)
- OI resolved di PRD: OI-01 §10 (explicit legacy-status→stage mapping + synthetic terminal reason + legacyStatus backup + dry-run gate), OI-03 §6.9 (TC-SALES-027a..c/029a..d), OI-04 NFR-02 (lead-SLA = model "Aging" lokal, bukan ekstensi SLA engine; UI hindari kata "SLA").
- v1.1 diarsipkan ke `PRD/Sales/versions/`.
- Sisa hard blocker Freeze: OI-01 (BE kasih distinct status prod untuk kunci kamus) + OI-03 (generate full TSV TC suite). OI-04 design-locked, OI-02 soft.
- Catatan: FR-30 "by position" = untuk Settings preset change (runtime); §10 "explicit mapping" = untuk migrasi data lama. Beda konteks, tidak konflik.
