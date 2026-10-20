# Summary — 2026-10-16 — BD Feedback Sales: Prioritization/Aging/Guard/Conversion

## Task
Review + analisa 4 input stakeholder Tim BD atas prototype Sales terakhir. **List + planning dulu, belum implementasi.**

## 4 Input BD
1. **BD-1** Follow-up belum terurut dari lead paling kritikal (prioritas/value/keterlambatan/bottleneck) → butuh ranking.
2. **BD-2** Belum ada aging/overdue indikator; lead lewat batas → masuk **PIC Unknown**, bisa dilempar ke BD lain.
3. **BD-3** Next Action/Next Date kosong tanpa reminder/validasi → lead tanpa plan follow-up.
4. **BD-4** Belum ada conversion rate antar-stage → bottleneck per-stage tak terlihat.

## Temuan current state
- SUDAH ada: follow-up biner (`isFollowup <=3 hari`), Next Action field (tanpa validasi), pipeline value breakdown, Won/Lost KPI.
- GAP: tak ada `priority`, `stageEnteredAt`, pool PIC Unknown, priority score, conversion/funnel, reminder Next Action.
- Foundation bersama: `stageEnteredAt` dipakai BD-1 (bottleneck) + BD-2 (aging) → kerjakan dulu.

## Deliverable
- Assessment Report: `Assessments/audit/detail-sales/bd-feedback-prioritization-aging-assessment.md` (v1.0, ANALYSIS_ONLY)
  - Current vs gap, dependency, impact, risk, plan 5-fase, 5 Open Questions.

## Plan berfase (usulan, belum dieksekusi)
- Fase 0 foundation (`stageEnteredAt` + sentinel Unknown + SEED bump)
- Fase 1 BD-3 guard (termurah) → Fase 2 BD-1 priority → Fase 3 BD-2 aging+Unknown → Fase 4 BD-4 funnel

## Blocking — Open Questions ke BD/PM
1. PIC Unknown: auto-move vs manual lempar? (default: manual)
2. Ambang overdue masuk Unknown (hari, per-stage vs global)?
3. Next Action: hard-required vs soft-nudge? stage mana?
4. Funnel: approx snapshot vs histori transisi sejati?
5. Bobot priority score (value/overdue/bottleneck/segment)?

## BD-5 — Metric "volume" general (produk dijual multi-perusahaan)
Riset: "volume" di CRM = count ATAU value opportunity, BUKAN selalu unit produk. Pipeline metric 3 kategori (Volume/Conversion/Velocity).
Keputusan user: metric 3-sumbu general — Value(Rp) + Count(universal) + Quantity(opsional per-lead, label dikonfigurasi perusahaan: unit/seat/pcs). Config layer di Settings pipeline per-perusahaan (toggle + label tiap metric). Default: Value+Count ON, Quantity OFF.
Foundation baru: `fmtMetric(axis,leads)` parametrik + `DB.settings.leadMetrics`. Dipakai KPI/board/funnel → kerjakan sebelum BD-4 agar funnel langsung multi-sumbu.
Assessment di-bump v1.1 (§3.5 BD-5 + dependency/plan/OQ 6-7).

## Status
ANALYSIS_ONLY. Menunggu keputusan OQ (termasuk BD-5 qty-mentah vs per-unit) sebelum eksekusi. Tidak ada file prototype diubah iterasi ini.
