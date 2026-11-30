# QA Pre-Implementation Review: WhatsApp Group Messaging Gap Closure (Fase 2)

> **Artifact Type:** QA Pre-Implementation Review
> **Source Change Intake Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6, §4.4 Fase 2)
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Messaging Gap Closure (Fase 2).md` (v0.2)
> **Source Assessment Report:** `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-messaging-f2-qa-pre-implementation-review.md`
> **Companion Artifacts:** `wa-group-messaging-f2-qa-test-spec.md`, `wa-group-messaging-f2-automation-mapping.md`
> **Version:** `v1.0`
> **Tanggal Review:** 2026-11-12
> **Status:** Ready for Reviewer

---

## 1. Review Objective

**Review Scope:** PRD clarity/testability, regression impact pada messaging render existing, coverage reaction + groups.upsert, automation readiness.
**Out of Scope:** post-implementation result, outbound reaction, poll aggregation.

---

## 2. Requirement Package Input

| Item | Path / Reference | Status | Notes |
|------|------------------|--------|-------|
| Change Intake Brief | `.../wa-group-feature-gap-change-intake-brief.md` v1.6 | Available | §4.4 Fase 2 scope dikunci |
| PRD | `PRD WA Web - Group Messaging Gap Closure (Fase 2).md` v0.2 | Available | Requirement-Ready |
| Assessment Report | `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` | Available | Code-verified |
| Related Existing Tests | `wa-outbound-anti-ban-qa-test-spec.md` (referensi pola) | Available | Pola TC/automation |
| Impact Inputs | PRD §13, brief §4.3 | Available | |

---

## 3. QA Readiness Snapshot

| Area | Status | Notes |
|------|--------|-------|
| Requirement clarity | Ready | FR-001..008 jelas |
| Acceptance criteria completeness | Ready | US-001/002 Gherkin |
| Negative/edge coverage basis | Ready | EH-001..003, EC-001..004 |
| Regression scope definition | Ready | Fallback tipe lain + poll suppress protected |
| Automation candidate identification | Partial | Reaction render Ready; groups.upsert butuh backend harness |

---

## 4. PRD Review Findings

| Finding ID | Area | Finding | Severity | Required Action |
|------------|------|---------|----------|-----------------|
| QAF-F2-01 | FR-003 anchor | Anchor reaction ke pesan target masih OQ-F2-1 (inline vs entri) | Low | Test case render feasibel keduanya; verifikasi UX implementasi |
| QAF-F2-02 | FR-006..008 groups.upsert | Sulit trigger via WA real di CI — butuh backend harness/seed event | Medium | Tandai manual/harness; idempotent (FR-008) wajib diuji |
| QAF-F2-03 | NFR-002 regresi fallback | Route reaction harus SEBELUM fallback tanpa memengaruhi tipe lain (interactive/commerce/unknown) | High | Regression test fallback tipe lain wajib |

### 4.1 Ambiguity / Missing Behavior
- Agregasi count per-emoji eksplisit out-of-scope (PRD §16) — pastikan test tidak menuntut count.

### 4.2 Contradiction / Conflict
- Tidak ada.

### 4.3 Testability Concerns
- `groups.upsert` + reaction removed butuh fixture/seed event WA — bergantung backend harness (sama kelas dengan Fase 1 B-01).

---

## 5. Requirement Coverage Matrix

| Req ID | Requirement Summary | Test Case IDs | Coverage Status |
|--------|---------------------|---------------|-----------------|
| FR-001, FR-002 | Route + render reaction emoji | TC-WA-GRPF2-001 | Covered |
| FR-003 | Anchor target (conditional) | TC-WA-GRPF2-002 | Partial |
| FR-004 | Reaction removed | TC-WA-GRPF2-003 | Covered |
| FR-005 | Read-only (no react action) | TC-WA-GRPF2-001 | Covered |
| FR-006, FR-007 | Subscribe + register groups.upsert | TC-WA-GRPF2-005 | Covered |
| FR-008 | Idempotent no-duplicate | TC-WA-GRPF2-006 | Covered |
| EH-001 | Reaction metaData absent fallback | TC-WA-GRPF2-004 | Covered |
| EH-002 | groups.upsert resolve fail | TC-WA-GRPF2-007 | Covered |
| EH-003 | targetMessageId tak ketemu | TC-WA-GRPF2-002 | Covered |
| EC-001..004 | Edge (old target, multi, dup, re-add) | TC-WA-GRPF2-002, 003, 006 | Covered |
| NFR-002 | Regresi fallback tipe lain + poll suppress | TC-WA-GRPF2-008 | Covered |

---

## 6. Regression & Impact Analysis

| Impact Area | Existing Behavior at Risk | Risk Level | Required Regression Scope |
|-------------|---------------------------|------------|---------------------------|
| `UtilityMessage` fallback (interactive/commerce/unknown) | Tidak boleh rusak saat reaction di-route keluar | HIGH | TC-WA-GRPF2-008 |
| Poll render + `pollUpdateMessage` suppress | Tetap sama | MEDIUM | Regression poll |
| Link preview render | Tetap sama | LOW | Regression link preview |
| Contact registration (non-group) | `groups.upsert` tidak boleh ganggu contact existing | MEDIUM | TC-WA-GRPF2-006 |

### 6.2 Contract / Integration Validation Needs
- Reaction metaData contract BE (existing) → FE consume — validasi `rawType`+`reaction` shape.

---

## 7. Test Strategy

| Test Type | Scope | Priority | Environment |
|-----------|-------|----------|-------------|
| Smoke | Reaction render emoji | P1 | Staging |
| Functional | FR-001..008 | P1/P2 | Staging |
| Regression | Fallback tipe lain, poll, link preview | P0 | Staging |
| Integration | groups.upsert register + idempotent | P2 | Staging (harness) |

---

## 8. Test Case Outline / Candidate Suites

| Suite ID | Suite Name | Planned Test Case IDs | Execution Trigger |
|----------|------------|------------------------|-------------------|
| TS-001 | Reaction Rendering | TC-WA-GRPF2-001..004 | FE UtilityMessage change |
| TS-002 | Group Upsert Registration | TC-WA-GRPF2-005..007 | BE setHandlers change |
| TS-003 | Regression Fallback & Poll | TC-WA-GRPF2-008 | Every release |

### 8.1 Priority Guidance
- **P0:** regresi fallback (TC-008) — jangan rusak tipe lain.
- **P1:** reaction render (TC-001..004).
- **P2:** groups.upsert (TC-005..007).

---

## 9. Automation Candidate Mapping (ringkas — detail di automation-mapping)

| Req / TC | Target | Framework | Status |
|----------|--------|-----------|--------|
| FR-001..005 / TC-001..004 | `playwright/.../wa-group-reaction.spec.js` | Playwright | Ready (seed reaction via fixture) / TC-004 conditional |
| FR-006..008 / TC-005..007 | backend/API harness | API | Manual Only (harness groups.upsert) |
| NFR-002 / TC-008 | `playwright/.../wa-utility-fallback-regression.spec.js` | Playwright | Ready |

### 9.1 Automation Readiness Checklist
- [x] precondition via fixture/seed reaction
- [x] deterministic
- [x] assertable UI
- [x] independent
- [x] cleanup
- [x] env stabil
- [x] no OTP/CAPTCHA

---

## 10. Blockers & Open Questions

| ID | Item | Impact | Blocking? | Owner |
|----|------|--------|-----------|-------|
| B-F2-01 | Seed reaction fixture (inbound reactionMessage) | Automation TS-001 | No (manual bisa) | QA/Eng |
| B-F2-02 | Harness trigger `groups.upsert` | Automation TS-002 | No (manual/log verif) | Eng |
| B-F2-03 | OQ-F2-1 anchor UX (inline vs entri) | FR-003 render detail | No | PM/FE |

---

## 11. QA Recommendation to Reviewer

| Item | Value |
|------|-------|
| QA Package Status | READY_FOR_REVIEW |
| Freeze Readiness | Ready |
| Must-Fix Before Gate B | Tidak ada (B-F2-* adalah harness/UX gap, bukan requirement) |
| Safe Next Step | Reviewer approval Gate B |

### Summary Note
> PRD Fase 2 v0.2 kecil, jelas, testable. Gap utama = reaction sudah diproses BE (hanya render FE) dan groups.upsert butuh harness. Risiko tertinggi = regresi fallback tipe lain saat reaction di-route keluar (TC-008 wajib). Rekomendasi lanjut Gate B.
