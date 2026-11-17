# QA Pre-Implementation Review: WhatsApp Group Visibility (Fase 1)

> **Artifact Type:** QA Pre-Implementation Review
> **Source Change Intake Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6)
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` (v0.2, Requirement-Ready)
> **Source Assessment Report:** `Assessments/conversation/wa-group-feature-gap/wa-group-features-BE-map.md`, `wa-group-features-FE-map.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-visibility-qa-pre-implementation-review.md`
> **Companion Artifacts:** `Test/whatsapp-web/wa-group-visibility-qa-test-spec.md`, `Test/whatsapp-web/wa-group-visibility-automation-mapping.md`
> **Version:** `v1.0`
> **Tanggal Review:** 2026-11-12
> **Status:** Ready for Reviewer

---

## 1. Review Objective

**Review Scope:**
- PRD clarity and testability (PRD v0.2, FR-001..012)
- regression/test impact pada group messaging path existing
- coverage completeness (membership event, announcement guard, avatar)
- automation candidate readiness

**Out of Scope:**
- post-implementation execution result
- final regression pass/fail
- defect conclusion dari implementasi (belum coding)

---

## 2. Requirement Package Input

| Item | Path / Reference | Status | Notes |
|------|------------------|--------|-------|
| Change Intake Brief | `.../wa-group-feature-gap-change-intake-brief.md` v1.6 | Available | Phase 0 lengkap, OQ-03/04 resolved |
| PRD | `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` v0.2 | Available | Requirement-Ready, N1-N4 resolved |
| Assessment Report | `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` | Available | Code-verified BE+FE |
| Related Memory | `Memory/global-memory.md` | Available | WA Group Mention tercatat partial |
| Related Existing Tests | Tidak ada test spec existing untuk WA group visibility | Missing | Baru — feature belum pernah diuji (belum pernah dibangun) |
| Impact Inputs | PRD §13 Dependencies & Risks, brief §5 Impact Flags | Available | |

---

## 3. QA Readiness Snapshot

| Area | Status | Notes |
|------|--------|-------|
| Requirement clarity | Ready | FR-001..012 unambiguous, MUST/SHOULD jelas |
| Acceptance criteria completeness | Ready | Gherkin US-001..005 testable |
| Negative/edge coverage basis | Ready | EH-001..004, EC-001..005 di PRD |
| Regression scope definition | Ready | PRD §12 Protected contract + brief §4.3 |
| Automation candidate identification | Partial | Membership event (FE+socket) butuh verifikasi precondition seed; announcement guard feasible E2E |

---

## 4. PRD Review Findings

| Finding ID | Area | Finding | Severity | Required Action |
|------------|------|---------|----------|-----------------|
| QAF-01 | FR-004 (icon change) | Ditandai P3-assumption di PRD v0.2 — WA tidak punya sinyal icon-change eksplisit selain `groups.update`+photo fetch | Medium | Test case icon change ditandai conditional; jangan block release bila tak terverifikasi |
| QAF-02 | FR-008 (self-admin detection) | Bergantung match `accountChannel.phoneNumber` vs `memberContactInfo.isAdmin` — perlu test data akun bisnis yang BENAR terdaftar sebagai member admin di grup uji | Medium | Siapkan fixture: grup WA uji dengan akun bisnis sebagai admin DAN sebagai non-admin (2 skenario) |
| QAF-03 | EH-003 (fail-open) | Fail-open saat deteksi admin gagal — perlu test eksplisit data `accountChannel`/`memberContactInfo` tidak lengkap agar tidak false-block agent | High | TC wajib untuk fail-open path (lihat TC-WA-GRPVIS-011) |
| QAF-04 | NFR-001 (perf incremental) | Klaim "tidak boleh full re-fetch" butuh bukti terukur (jumlah `getGroupMetadata` call), bukan sekadar observasi UI | Medium | Butuh log/metric assertion di test performance, bukan UI-only |

### 4.1 Ambiguity / Missing Behavior
- PRD tidak eksplisit menyatakan apakah indikator announcement tampil untuk akun ADMIN juga (read-only info) atau hanya non-admin. FR-009 hanya trigger untuk non-admin — perlu konfirmasi apakah admin melihat info "grup ini announcement-only" tanpa guard. **Direkomendasikan:** tampilkan info ke semua (admin & non-admin), guard composer hanya untuk non-admin. Catat sebagai assumption test.

### 4.2 Contradiction / Conflict
- Tidak ditemukan kontradiksi antar FR.

### 4.3 Testability Concerns
- FR-002/FR-005 (MessageUtility contract BE→FE) butuh payload `metaData` yang konsisten — tanpa staging environment yang bisa memicu event WA group asli (add/remove/promote/demote), test bergantung pada **simulasi/fixture event**, bukan WA real. Flag sebagai automation risk (lihat §9).

---

## 5. Requirement Coverage Matrix

| Req ID | Requirement Summary | Assessment Finding / Risk | Planned Test Coverage | Coverage Status |
|--------|---------------------|---------------------------|------------------------|-----------------|
| FR-001 | BE baca `action` dari `group-participants.update` | Overlap dgn brief 2.4 (perf) | TC-WA-GRPVIS-001, TC-WA-GRPVIS-002 | Covered |
| FR-002 | BE emit MessageUtility membership | Kontrak metaData baru | TC-WA-GRPVIS-001..004 | Covered |
| FR-003 | Update incremental (no full re-fetch) | NFR perf zero-tolerance | TC-WA-GRPVIS-012 (perf) | Covered |
| FR-004 | Subject/icon change event (P3 assumption) | Icon unresolved signal | TC-WA-GRPVIS-005 (conditional) | Partial — conditional pass |
| FR-005 | FE render via `MessageUtilitySeparator` + translationKey | Infra existing, i18n key baru | TC-WA-GRPVIS-001..005 | Covered |
| FR-006 | System line bukan bubble | UI assertion | TC-WA-GRPVIS-001 | Covered |
| FR-007 | BE baca `announce` flag | Flag absent-handling (EH-004) | TC-WA-GRPVIS-006, TC-WA-GRPVIS-010 | Covered |
| FR-008 | FE self-admin detection | Fixture butuh akun admin & non-admin | TC-WA-GRPVIS-006, TC-WA-GRPVIS-007 | Covered |
| FR-009 | Indikator non-admin | UI assertion | TC-WA-GRPVIS-006 | Covered |
| FR-010 | Disable+tooltip composer | UX dikunci Gate A | TC-WA-GRPVIS-006, TC-WA-GRPVIS-008 | Covered |
| FR-011 | Composer normal (admin / non-announce) | Negative/regression | TC-WA-GRPVIS-007, TC-WA-GRPVIS-009 | Covered |
| FR-012 | Avatar initial member card | Low risk UI | TC-WA-GRPVIS-013 | Covered |
| EH-001..004 | Error handling fallback | Fail-open, fallback i18n/content | TC-WA-GRPVIS-011, TC-WA-GRPVIS-014 | Covered |
| EC-001..005 | Edge cases (burst, admin+announce, dst) | Perf/state edge | TC-WA-GRPVIS-012, TC-WA-GRPVIS-009, TC-WA-GRPVIS-015 | Covered |

---

## 6. Regression & Impact Analysis

| Impact Area | Existing Behavior at Risk | Risk Level | Required Regression Scope | Notes |
|-------------|---------------------------|------------|---------------------------|-------|
| Group messaging (inbound/outbound text/media/reply/edit/delete/@mention) | Harus tetap jalan tanpa regresi | HIGH | Full regression suite group messaging | PRD §12 protected contract |
| `CONVERSATION_UPDATE_MEMBER_CONTACT` event | Shape tidak boleh berubah | HIGH | Verifikasi payload tak berubah setelah FR-001/003 | Dependency BE |
| Member list / `ConversationGrupMemberContent` | Admin split + count existing tidak boleh rusak saat avatar ditambah | MEDIUM | Regression member list render | FR-012 additive only |
| Terminologi `participants`/`MEMBERS_ADDED` (agen) | Tidak boleh tertukar dengan WA member | MEDIUM | Code review check — bukan test case otomatis | PRD §12, F-INC-1 |
| Composer (non-group conversation) | Guard FR-010 hanya untuk grup announcement-only, tidak boleh leak ke direct/ticket | HIGH | Regression composer direct chat & ticket | Risk: scope guard salah target |

### 6.1 Required Cross-Feature Validation
- Direct (non-group) conversation composer harus tetap normal — regresi wajib.
- Ticket conversation (jika ada ticket+group) — pastikan guard tidak salah terapkan.

### 6.2 Contract / Integration Validation Needs
- BE→conversation-service MessageUtility payload (metaData) harus divalidasi skema sebelum FE consume.
- `groups.update`/`group-participants.update` listener existing tidak boleh di-duplicate-handle (lihat QAF-N3 PRD).

---

## 7. Test Strategy

| Test Type | Scope | Priority | Environment | Notes |
|-----------|-------|----------|-------------|-------|
| Smoke | Membership event render, announcement guard non-admin | P0 | Staging | Wajib lolos sebelum canary |
| Functional | Semua FR-001..012 | P0/P1 | Staging | Core Fase 1 |
| Regression | Group & direct messaging path existing, member list | P0 | Staging | Protected behavior |
| Integration | BE event emit → conversation-service → FE render | P0/P1 | Staging | Butuh fixture event WA group (sulit trigger real) |
| Performance | `getGroupMetadata` call count per event | P1 | Staging | NFR-001 verifikasi terukur, bukan UI-only |
| UAT | Agent menerima notifikasi perubahan grup + guard non-admin | P1 | UAT/Staging | Validasi wording Bahasa Indonesia |

---

## 8. Test Case Outline / Candidate Suites

| Suite ID | Suite Name | Purpose | Planned Test Case IDs | Execution Trigger |
|----------|------------|---------|------------------------|-------------------|
| TS-001 | Membership Event Rendering | Validasi add/remove/promote/demote/subject muncul sebagai system line | TC-WA-GRPVIS-001..005 | Every BE/FE change terkait event |
| TS-002 | Announcement-Mode Guard | Validasi indikator + disable composer non-admin, normal utk admin | TC-WA-GRPVIS-006..010 | Every FE change terkait composer/guard |
| TS-003 | Fail-Open & Error Handling | Validasi fallback aman saat data tak lengkap | TC-WA-GRPVIS-011 | Every release |
| TS-004 | Performance / Perf-Positive | Validasi incremental update, bukan full re-fetch | TC-WA-GRPVIS-012 | Every backend change pada handler grup |
| TS-005 | Avatar & Regression | Validasi avatar initial + regresi member list/messaging | TC-WA-GRPVIS-013..015 | Every release |

### 8.1 Priority Guidance
- **P0:** FR-007..011 (announcement guard — cegah kirim gagal silent), protected regression
- **P1:** FR-001..006 (membership event), perf
- **P2:** FR-012 (avatar), edge minor

---

## 9. Automation Candidate Mapping

| Req / TC Candidate | Proposed Automation File | Test Class / Suite | Test Method / Flow | Framework | Automation Status | Notes |
|--------------------|--------------------------|---------------------|---------------------|-----------|---------------------|-------|
| FR-009..011 / TC-WA-GRPVIS-006 | `playwright/tests/e2e/conversation/wa-group-announce-guard.spec.js` | Conversation E2E | Open grup announcement-only sbg non-admin → verifikasi indikator+disable | Playwright | Ready | Precondition via fixture akun non-admin |
| FR-011 / TC-WA-GRPVIS-007 | `playwright/tests/e2e/conversation/wa-group-announce-guard.spec.js` | Conversation E2E | Open grup sbg admin → composer normal | Playwright | Ready | |
| FR-005..006 / TC-WA-GRPVIS-001 | `playwright/tests/e2e/conversation/wa-group-membership-event.spec.js` | Conversation E2E | Verifikasi system line render dari seeded MessageUtility | Playwright | Conditional | Butuh API/fixture seed event, bukan trigger WA real |
| FR-001..003 / TC-WA-GRPVIS-012 | N/A | Backend/perf harness | Assert jumlah `getGroupMetadata` call per event | API/backend | Manual Only | Butuh instrumentasi metric, di luar Playwright UI |
| FR-012 / TC-WA-GRPVIS-013 | `playwright/tests/e2e/conversation/wa-group-member-list.spec.js` | Conversation E2E | Verifikasi avatar initial tampil di member card | Playwright | Ready | |
| EH-003 / TC-WA-GRPVIS-011 | N/A | Backend/unit | Simulasi data `accountChannel`/`memberContactInfo` tidak lengkap → fail-open | Unit/API | Manual Only | Sulit reproduce via UI E2E |

### 9.1 Automation Readiness Checklist

Mark candidate `Ready` only when:
- [x] precondition dapat dibuat via API / fixture / seed / stable setup — **kecuali TC-WA-GRPVIS-001..005** (butuh seed event WA group, lihat §9 Conditional)
- [x] data deterministic
- [x] expected result dapat di-assert otomatis
- [x] test independent dan bisa dijalankan dalam urutan apa pun
- [x] cleanup bisa diotomasi
- [x] environment stabil untuk repeat execution
- [x] tidak butuh OTP / CAPTCHA / human approval / manual wait

---

## 10. Blockers & Open Questions

| ID | Item | Impact | Blocking? | Owner |
|----|------|--------|-----------|-------|
| B-01 | Fixture seed untuk event membership WA group (add/remove/promote/demote) belum tersedia — perlu backend endpoint/fixture untuk simulasi tanpa trigger WA real | Automation TS-001 jadi Conditional, bukan Ready | No (test manual tetap bisa) | QA/Eng |
| B-02 | Akun bisnis uji yang statusnya admin DAN non-admin di grup berbeda — perlu 2 grup WA fixture | Blocking untuk TC-WA-GRPVIS-006/007 | Yes | QA (setup sebelum eksekusi) |
| B-03 | Instrumentasi metric `getGroupMetadata` call count belum ada — perlu log/metric endpoint untuk verifikasi NFR-001 | TC-WA-GRPVIS-012 tidak bisa diukur otomatis | No (manual count via log masih bisa) | Eng |

---

## 11. QA Recommendation to Reviewer

| Item | Value |
|------|-------|
| QA Package Status | READY_WITH_GAPS |
| Freeze Readiness | Ready (gaps non-blocking untuk Gate B, blocking untuk eksekusi — lihat B-02) |
| Must-Fix Before Gate B | Tidak ada — B-01/B-03 adalah automation/infra gap, bukan requirement gap. B-02 harus diselesaikan sebelum EKSEKUSI test, bukan sebelum Gate B |
| Safe Next Step | Reviewer approval Gate B |

### Summary Note
> PRD v0.2 requirement-ready, testable, FR traceable ke AC. Coverage matrix lengkap untuk semua FR/EH/EC. Dua gap: (1) fixture WA group test (admin+non-admin, event seed) belum tersedia — bukan blocker requirement, tapi harus disiapkan sebelum eksekusi; (2) instrumentasi metric perf (NFR-001) belum ada, verifikasi perf sementara manual via log. Regression scope jelas (protected contract, terminologi, composer non-group). Rekomendasi: **lanjut Gate B**, catat B-01/B-02/B-03 sebagai pre-execution checklist.
