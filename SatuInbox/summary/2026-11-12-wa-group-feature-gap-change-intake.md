# Summary — WA Group Feature Gap: Change Intake Brief (Phase 0)

**Tanggal:** 2026-11-12
**Tipe tugas:** Change Intake (Phase 0) dari 2 Assessment Report existing

## Konteks
User minta bahas `Assessments/conversation/wa-group-feature-gap/` (BE-map + FE-map code-verified) → pilih scope "semua, roadmap fase 1/2/3" + output "Change Intake Brief".

## Temuan kunci (dari 2 report)
- WA group = conversation biasa; messaging solid, management/visibility hampir kosong.
- BE: BUILT 10 / PARTIAL 6 / ABSENT 34 — zero group-write RPC.
- FE: BUILT 10 / PARTIAL 9 / ABSENT 14 — `memberContactInfo` ada tapi hanya dipakai mention picker.
- Dua risiko tanda: terminologi `participants`=agen (bukan WA member); `groups.upsert`+`messages.reaction` tak di-subscribe.

## Output
- `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` v1.0, Status Scoped.
- COMPOSITE_CHANGE, SPLIT 3 fase (v1.1 setelah OQ-03/04):
  - Fase 1 Visibility (member drawer, system-event render, read-only settings indicator, group photo, **+ admin-guard non-admin**) — Medium, ROUTE_NEW_PRD, can proceed.
  - Fase 2 Messaging gaps (subscribe reaction, poll vote update, groups.upsert, granular promote/demote) — Low, PATCH existing PRD.
  - Fase 3 Group Management — **DEFERRED**: OQ-03 management hanya di WA mobile (demand L0/L1), OQ-04 ~70% akun non-admin. Admin-guard dipindah ke Fase 1.

## Keputusan OQ
- OQ-03: management hanya di WA mobile app → L0/L1, bukan blocker.
- OQ-04: 70% non-admin : 30% admin → ROI Fase 3 lemah.
- Fase 3 defer; jangan PRD tanpa demand L3+.

## Next step
PM scope-lock Fase 1+2 → draft PRD v0 Fase 1 (Group Visibility + admin-guard).

## PRD v0 Fase 1 dibuat (2026-11-12)
- `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` v0.1 (Gate A draft).
- Scope: membership system event (BE emit MessageUtility + FE separator), announcement-mode guard (P0), avatar initial.
- FR-001..012, US-001..005, EH/EC lengkap, perf zero-tolerance (incremental, NFR-001).
- Gate A artifact set kini lengkap: brief v1.6 + 2 Assessment Report + PRD v0.1.
- Open: OQ-02 (drawer refresh), OQ-05 (rename terminologi), OQ-A (UX composer guard).

## Fase 1 Gate A+B passed (2026-11-12)
- Gate A APPROVE_WITH_NOTES (N1-N4 resolved) → PRD v0.2 Requirement-Ready.
- Gate B APPROVED_WITH_CAUTION → Requirement Package Freeze.
- Paket: brief v1.6 + PRD v0.2 + QA pre-review + test spec (15 TC) + automation mapping. Pre-exec: B-01/02/03.

## Fase 2 Gate A+B passed (2026-11-12)
- PRD `PRD WA Web - Group Messaging Gap Closure (Fase 2).md` v0.2 (Patch_Addendum).
- Scope develop: 2.1 reaction render FE + 2.3 groups.upsert BE. Poll/subscribe-reaction/2.4 out.
- Paket Gate B: QA pre-review + test spec (8 TC) + automation mapping. Pre-exec: B-F2-01/02/03.
- Temuan: reaction sudah diproses BE (`metaData.whatsapp.reaction`), gap hanya FE render.

## Fase 3 PRD skeleton dibuat (2026-11-12)
- `PRD/Whatsapp web v2/PRD WA Web - Group Management (Fase 3) [DEFERRED SKELETON].md` v0.0-draft.
- DEFERRED, non-Gate, arsip referensi. FR skeleton kelompok A-F + re-entry gate (demand L3+ → Phase 0 ulang).
- Tidak boleh implementasi tanpa demand validation.

## Update v1.3 (re-verify repo FE+BE)
- Member list/count/admin-split sudah BUILT (`ConversationGrupMemberContent.tsx`) — report FE-map usang.
- System-event FE infra sudah ada (`MessageUtilitySeparator` handle action/userName/translationKey) → 1.5b tinggal i18n+mapping, tanpa tipe message baru.
- Drop group photo + ephemeral; 1.6+1.7 merge jadi announcement-mode guard (announce="only admins can send").
- Est Fase 1 turun ~41-67 → ~22-37 jam. Detail di brief §4.4.
