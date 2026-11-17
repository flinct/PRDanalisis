# Automation Mapping — WhatsApp Group Visibility (Fase 1)

> **Artifact Type:** Automation Mapping
> **Source Change Intake Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6)
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` (v0.2)
> **Source QA Review / Test Spec:** `Test/whatsapp-web/wa-group-visibility-qa-pre-implementation-review.md`, `wa-group-visibility-qa-test-spec.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-visibility-automation-mapping.md`
> **Automation Repo / Target:** `sixV2Automation` (Playwright) — `playwright/tests/e2e/conversation/`
> **Version:** `v1.0`
> **Status:** Draft (Gate B)

---

## 1. Recommendation

- **UI/E2E (Playwright) cocok:** announcement-mode guard (TC-006..010) + avatar initial (TC-013) — deterministic, precondition via grup fixture + login akun, assert UI langsung.
- **Conditional E2E:** membership event rendering (TC-001..005) — butuh seed event MessageUtility via API/fixture (bukan trigger WA group real). Ready setelah B-01 (seed endpoint) tersedia.
- **Manual/harness only:** perf incremental (TC-012, butuh metric instrumentation), fail-open & fallback (TC-011/014, butuh unit/API harness, sulit via UI).
- **Batasan terpenting:** tidak boleh trigger WA group event real di CI — semua event membership di-seed. Fixture butuh 3 grup (announce+non-admin, announce+admin, normal).

---

## 2. Proposed Automation Split

| Proposed File / Suite | Main Scope | Suggested Page Objects / Helpers | Framework | Notes |
|-----------------------|-----------|----------------------------------|-----------|-------|
| `playwright/tests/e2e/conversation/wa-group-announce-guard.spec.js` | Announcement guard (indikator, disable, tooltip, admin normal, absent flag, toggle) | ConversationRoomPage, ComposerComponent | Playwright | Ready — precondition fixture grup |
| `playwright/tests/e2e/conversation/wa-group-membership-event.spec.js` | Membership system line (add/remove/promote/demote/subject) | ConversationRoomPage, TimelineComponent, (seed helper) | Playwright | Conditional — butuh B-01 seed |
| `playwright/tests/e2e/conversation/wa-group-member-list.spec.js` | Avatar initial + member list regression | GroupMemberContentPage | Playwright | Ready |
| Backend/API harness (bukan Playwright) | Perf call-count, fail-open, fallback | — | API/unit | Manual/harness |

---

## 3. Candidate Matrix

| TC-ID / Req ID | Scenario | Candidate | Proposed Target | Suite | Framework | Status | Notes |
|----------------|----------|-----------|-----------------|-------|-----------|--------|-------|
| TC-WA-GRPVIS-006 / FR-007..010 | Non-admin guard disable+tooltip | Yes | `wa-group-announce-guard.spec.js` | TS-002 | Playwright | Ready | |
| TC-WA-GRPVIS-007 / FR-011 | Admin composer normal | Yes | `wa-group-announce-guard.spec.js` | TS-002 | Playwright | Ready | |
| TC-WA-GRPVIS-008 / FR-010 | Tooltip copy i18n | Yes | `wa-group-announce-guard.spec.js` | TS-002 | Playwright | Ready | |
| TC-WA-GRPVIS-009 / FR-011 | Grup non-announce normal (no false-positive) | Yes | `wa-group-announce-guard.spec.js` | TS-002 | Playwright | Ready | |
| TC-WA-GRPVIS-010 / EH-004 | announce absent → normal | Yes | `wa-group-announce-guard.spec.js` | TS-002 | Playwright | Ready | |
| TC-WA-GRPVIS-015 / EC-005 | announce toggle saat room terbuka | Conditional | `wa-group-announce-guard.spec.js` | TS-005 | Playwright | Pending | butuh socket/toggle fixture |
| TC-WA-GRPVIS-001 / FR-001,002,005,006 | Member add/remove system line | Conditional | `wa-group-membership-event.spec.js` | TS-001 | Playwright | Pending | B-01 seed |
| TC-WA-GRPVIS-002 / FR-001,002,005 | Promote/demote + badge sync | Conditional | `wa-group-membership-event.spec.js` | TS-001 | Playwright | Pending | B-01 seed |
| TC-WA-GRPVIS-003 / EC-003 | Promote→demote cepat | Conditional | `wa-group-membership-event.spec.js` | TS-001 | Playwright | Pending | B-01 seed |
| TC-WA-GRPVIS-004 / EC-004 | Akun bisnis di-remove | Conditional | `wa-group-membership-event.spec.js` | TS-001 | Playwright | Pending | B-01 seed |
| TC-WA-GRPVIS-005 / FR-004 | Subject/icon change | Conditional | `wa-group-membership-event.spec.js` | TS-001 | Playwright | Pending | icon P3 — skip-safe |
| TC-WA-GRPVIS-013 / FR-012 | Avatar initial | Yes | `wa-group-member-list.spec.js` | TS-005 | Playwright | Ready | |
| TC-WA-GRPVIS-011 / EH-003 | Fail-open self-admin | No | backend/unit | TS-003 | Unit/API | Manual Only | sulit via E2E |
| TC-WA-GRPVIS-012 / NFR-001 | Perf call-count | No | perf harness | TS-004 | API/backend | Manual Only | butuh metric B-03 |
| TC-WA-GRPVIS-014 / EH-001,002 | Fallback unknown action/i18n | No | backend/unit | TS-003 | Unit/API | Manual Only | |

---

## 4. Automation Readiness Evaluation

Ready (semua terpenuhi): TC-006, 007, 008, 009, 010, 013.
- [x] precondition via fixture grup + login akun
- [x] data deterministic (grup fixture tetap)
- [x] expected result assertable (UI state disabled/tooltip/text)
- [x] independent & any-order
- [x] cleanup otomatis (logout/reset room)
- [x] env stabil
- [x] no OTP/CAPTCHA/human wait

### 4.1 Blocking Reasons for Non-Ready Cases

| TC-ID / Req ID | Blocking Reason | Needed to Unblock | Owner |
|----------------|-----------------|-------------------|-------|
| TC-001..005 / FR-001..006 | Butuh seed event MessageUtility membership (tak boleh trigger WA real di CI) | B-01: seed endpoint/fixture | Eng |
| TC-015 / EC-005 | Butuh toggle announce real-time | socket/toggle fixture | Eng |
| TC-012 / NFR-001 | Tak ada metric call-count | B-03: instrumentasi getGroupMetadata | Eng |
| TC-011, 014 / EH-003,001,002 | Sulit reproduce via UI E2E | unit/API harness | QA/Eng |

---

## 5. Summary

- **Ready now:** TC-006, 007, 008, 009, 010, 013 (6 — announcement guard penuh + avatar).
- **Conditional / near-ready:** TC-001..005, 015 (7 — membership event + toggle, menunggu B-01/socket).
- **Manual only / harness only:** TC-011, 012, 014 (3 — fail-open, perf, fallback).
- **Not suitable for current automation repo:** tidak ada — semua tertrace (manual-only tetap dalam coverage).

---

## 6. Alignment Notes

- Mapping align dengan PRD v0.2, QA pre-review, test spec v1.0.
- Manual-only TC (011/012/014) tetap ditrace di test spec — tidak hilang dari coverage.
- Drift: TC-001..005 scope PRD (membership event) butuh dukungan infra seed yang belum ada — bukan drift scope, tapi drift kesiapan harness. Catat di B-01.

### 6.1 Requirement ↔ Automation Traceability

| Req ID | Requirement Summary | Test Case ID | Automation Target | Status |
|--------|---------------------|--------------|-------------------|--------|
| FR-007..010 | Announcement guard non-admin | TC-006 | `wa-group-announce-guard.spec.js` | Ready |
| FR-011 | Composer normal | TC-007, 009 | `wa-group-announce-guard.spec.js` | Ready |
| EH-004 | announce absent | TC-010 | `wa-group-announce-guard.spec.js` | Ready |
| FR-001..006 | Membership event | TC-001..005 | `wa-group-membership-event.spec.js` | Pending (B-01) |
| FR-012 | Avatar initial | TC-013 | `wa-group-member-list.spec.js` | Ready |
| NFR-001 | Perf incremental | TC-012 | perf harness | Manual Only |
| EH-003 | Fail-open | TC-011 | unit/API | Manual Only |

---

## 7. Sync Notes

| Layer | Source | Target | Sync Action | Notes |
|-------|--------|--------|-------------|-------|
| PRD | PRD v0.2 | — | baseline | |
| Test Case / Spec | `wa-group-visibility-qa-test-spec.md` | TSV suite (nanti) | generate TSV saat suite final | mengikuti `formats/satuinbox-manual-tsv.md` |
| Automation Repo | mapping ini | `sixV2Automation` playwright | buat spec saat coding Fase 1 | |

---

## 8. Open Questions / Dependencies

| ID | Item | Why It Matters | Blocking? |
|----|------|----------------|-----------|
| AM-01 | Seed endpoint event membership (B-01) | Unblock automation TS-001 | No (manual tetap jalan) |
| AM-02 | Metric getGroupMetadata call-count (B-03) | Unblock perf auto NFR-001 | No |
| AM-03 | Page object `GroupMemberContentPage` + composer guard — perlu dicek apakah sudah ada di sixV2Automation | Reuse vs buat baru | No |

---

## 9. Approval / Handoff

| Item | Value |
|------|-------|
| Ready for Reviewer? | Yes |
| Ready for Coder? | Yes (untuk FR yang Ready; TS-001 menunggu B-01) |
| Needs fixture / env prep? | Yes — B-02 grup fixture admin+non-admin (sebelum eksekusi) |
| Next Recommended Step | Reviewer approval Gate B |
