# Automation Mapping — WhatsApp Group Messaging Gap Closure (Fase 2)

> **Artifact Type:** Automation Mapping
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Messaging Gap Closure (Fase 2).md` (v0.2)
> **Source QA Review / Test Spec:** `wa-group-messaging-f2-qa-pre-implementation-review.md`, `wa-group-messaging-f2-qa-test-spec.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-messaging-f2-automation-mapping.md`
> **Automation Repo / Target:** `sixV2Automation` — `playwright/tests/e2e/conversation/`
> **Version:** `v1.0`
> **Status:** Draft (Gate B)

---

## 1. Recommendation

- **UI/E2E (Playwright):** reaction render (TC-001..003) + regresi fallback (TC-008) — assert UI, precondition via seed reaction fixture.
- **Manual/harness only:** groups.upsert register + idempotent + resolve-fail (TC-005..007) — backend event, tak bisa via UI; reaction metaData absent (TC-004) — unit.
- **Batasan:** jangan trigger WA group event real di CI; reaction & groups.upsert di-seed/harness.

---

## 2. Proposed Automation Split

| Proposed File / Suite | Main Scope | Framework | Notes |
|-----------------------|-----------|-----------|-------|
| `playwright/tests/e2e/conversation/wa-group-reaction.spec.js` | Reaction render, removed, anchor | Playwright | Ready — seed reaction fixture |
| `playwright/tests/e2e/conversation/wa-utility-fallback-regression.spec.js` | Regresi fallback tipe lain + poll | Playwright | Ready |
| Backend/API harness | groups.upsert register/idempotent/resolve-fail, reaction metaData absent | API/unit | Manual/harness |

---

## 3. Candidate Matrix

| TC-ID / Req ID | Scenario | Candidate | Target | Framework | Status |
|----------------|----------|-----------|--------|-----------|--------|
| TC-WA-GRPF2-001 / FR-001,002,005 | Reaction emoji read-only | Yes | `wa-group-reaction.spec.js` | Playwright | Ready |
| TC-WA-GRPF2-002 / FR-003, EH-003 | Anchor / target not found | Conditional | `wa-group-reaction.spec.js` | Playwright | Pending (UX OQ-F2-1) |
| TC-WA-GRPF2-003 / FR-004 | Reaction removed | Conditional | `wa-group-reaction.spec.js` | Playwright | Pending (seed removed) |
| TC-WA-GRPF2-004 / EH-001 | metaData absent fallback | No | unit harness | Unit | Manual Only |
| TC-WA-GRPF2-005 / FR-006,007 | groups.upsert register | No | backend harness | API | Manual Only |
| TC-WA-GRPF2-006 / FR-008 | Idempotent no-duplicate | No | backend harness | API | Manual Only |
| TC-WA-GRPF2-007 / EH-002 | Resolve fail skip | No | backend harness | API | Manual Only |
| TC-WA-GRPF2-008 / NFR-002 | Regresi fallback + poll | Yes | `wa-utility-fallback-regression.spec.js` | Playwright | Ready |

---

## 4. Automation Readiness Evaluation

Ready: TC-001, 008.
- [x] precondition via seed/fixture
- [x] deterministic
- [x] assertable UI
- [x] independent, cleanup, env stabil
- [x] no OTP/CAPTCHA

### 4.1 Blocking Reasons for Non-Ready Cases

| TC-ID | Blocking Reason | Needed to Unblock | Owner |
|-------|-----------------|-------------------|-------|
| TC-002, 003 | Seed reaction removed + UX anchor belum final | B-F2-01 seed + OQ-F2-1 | Eng/PM |
| TC-004 | Unit-level fallback | unit harness | QA/Eng |
| TC-005..007 | groups.upsert backend event | B-F2-02 harness | Eng |

---

## 5. Summary

- **Ready now:** TC-001, 008 (2).
- **Conditional / near-ready:** TC-002, 003 (2 — seed/UX).
- **Manual only / harness only:** TC-004, 005, 006, 007 (4 — backend/unit).
- **Not suitable:** tidak ada (semua tertrace).

---

## 6. Alignment Notes

- Align PRD v0.2, QA pre-review, test spec v1.0.
- Manual-only groups.upsert TC tetap ditrace.
- Regresi fallback (TC-008) prioritas P0 — proteksi utama saat reaction di-route keluar.

### 6.1 Requirement ↔ Automation Traceability

| Req ID | Summary | TC | Target | Status |
|--------|---------|----|--------|--------|
| FR-001,002,005 | Reaction render | TC-001 | `wa-group-reaction.spec.js` | Ready |
| FR-004 | Reaction removed | TC-003 | `wa-group-reaction.spec.js` | Pending |
| FR-006..008 | groups.upsert | TC-005..007 | backend harness | Manual Only |
| NFR-002 | Regresi fallback | TC-008 | `wa-utility-fallback-regression.spec.js` | Ready |

---

## 7. Open Questions / Dependencies

| ID | Item | Why It Matters | Blocking? |
|----|------|----------------|-----------|
| AM-F2-01 | Seed reaction fixture (B-F2-01) | Unblock TS-001 | No |
| AM-F2-02 | Harness groups.upsert (B-F2-02) | Unblock TS-002 | No |
| AM-F2-03 | Reuse `wa-utility-fallback-regression.spec.js` jika sudah ada di sixV2Automation | Hindari duplikasi | No |

---

## 8. Approval / Handoff

| Item | Value |
|------|-------|
| Ready for Reviewer? | Yes |
| Ready for Coder? | Yes (reaction render + regresi; groups.upsert menunggu harness) |
| Needs fixture / env prep? | Yes — seed reaction + groups.upsert harness sebelum eksekusi |
| Next Recommended Step | Reviewer approval Gate B |
