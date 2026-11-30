# QA Test Specification — WhatsApp Group Messaging Gap Closure (Fase 2)

> **Artifact Type:** QA Test Specification (coverage / testcase strategy)
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Messaging Gap Closure (Fase 2).md` (v0.2)
> **Source QA Pre-Review:** `Test/whatsapp-web/wa-group-messaging-f2-qa-pre-implementation-review.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-messaging-f2-qa-test-spec.md`
> **Companion Artifact:** `Test/whatsapp-web/wa-group-messaging-f2-automation-mapping.md`
> **Version:** `v1.0`
> **Status:** Ready for Reviewer (Gate B)

---

## 1. Overview

| Item | Description |
|------|-------------|
| Feature | WA Group Messaging Gap Closure (Fase 2) |
| Scope | Reaction rendering read-only (FE), subscribe groups.upsert register (BE) |
| Non-Scope | Outbound reaction, poll vote aggregation, subscribe messages.reaction BE, granular action (Fase 1) |

---

## 2. Requirement Coverage Matrix

| Req ID | Summary | Test Case IDs | Status |
|--------|---------|---------------|--------|
| FR-001, FR-002, FR-005 | Route + render reaction emoji read-only | TC-WA-GRPF2-001 | Covered |
| FR-003 | Anchor target (conditional) | TC-WA-GRPF2-002 | Partial |
| FR-004 | Reaction removed | TC-WA-GRPF2-003 | Covered |
| FR-006, FR-007 | Subscribe + register groups.upsert | TC-WA-GRPF2-005 | Covered |
| FR-008 | Idempotent no-duplicate | TC-WA-GRPF2-006 | Covered |
| EH-001 | Reaction metaData absent | TC-WA-GRPF2-004 | Covered |
| EH-002 | groups.upsert resolve fail | TC-WA-GRPF2-007 | Covered |
| EH-003 | targetMessageId tak ketemu | TC-WA-GRPF2-002 | Covered |
| EC-001..004 | Edge cases | TC-WA-GRPF2-002, 003, 006 | Covered |
| NFR-002 | Regresi fallback tipe lain + poll | TC-WA-GRPF2-008 | Covered |

---

## 3. Test Strategy

| Test Type | Scope | Priority | Environment |
|-----------|-------|----------|-------------|
| Smoke | Reaction render | P1 | Staging |
| Functional | FR-001..008 | P1/P2 | Staging |
| Regression | Fallback tipe lain, poll suppress, link preview | P0 | Staging |
| Integration | groups.upsert register idempotent | P2 | Staging harness |

---

## 4. Test Data & Environment

| Data / Environment | Value | Setup | Owner |
|--------------------|-------|-------|-------|
| Reaction inbound fixture | `reactionMessage` emoji + targetMessageId | seed via fixture/API | Eng |
| Reaction removed fixture | `reactionMessage` emoji null | seed | Eng |
| groups.upsert fixture | event grup baru | backend harness (B-F2-02) | Eng |
| Grup sudah ter-register | existing contact | untuk uji idempotent | QA |
| Pesan non-reaction tipe lain | interactive/commerce/unknown | untuk regresi fallback | QA |

---

## 5. Test Suites

| Suite ID | Suite Name | Test Case IDs | Trigger |
|----------|------------|---------------|---------|
| TS-001 | Reaction Rendering | TC-WA-GRPF2-001..004 | FE UtilityMessage change |
| TS-002 | Group Upsert Registration | TC-WA-GRPF2-005..007 | BE setHandlers change |
| TS-003 | Regression Fallback & Poll | TC-WA-GRPF2-008 | Every release |

---

## 6. Detailed Test Cases

### TC-WA-GRPF2-001
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-001 |
| Feature | Reaction Emoji Render Read-Only |
| Source Req ID | FR-001, FR-002, FR-005; US-001 |
| Level | E2E |
| Type | Positive |
| Priority | P1 |
| Precondition | Fixture seed `reactionMessage` (emoji 👍, targetMessageId ada) |
| Steps | 1. Seed reaction ke pesan di room. 2. Buka room. 3. Amati tampilan reaction. 4. Cari tombol react. |
| Expected Result | Reaksi tampil sebagai emoji 👍 (bukan "Pesan tidak didukung"); tidak ada tombol react (read-only). |
| Automation Status | Ready |
| Automation ID | `playwright/tests/e2e/conversation/wa-group-reaction.spec.js` |

### TC-WA-GRPF2-002
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-002 |
| Feature | Reaction Anchor / Target Not Found |
| Source Req ID | FR-003, EH-003, EC-001 |
| Level | E2E |
| Type | Positive / Edge |
| Priority | P2 |
| Precondition | Fixture reaction dengan targetMessageId (a) ada di timeline, (b) tidak ada/lama |
| Steps | 1. Seed reaction dengan target ada → amati anchor/entri. 2. Seed reaction dengan target tak ada → amati. |
| Expected Result | (a) reaksi tampil dekat/terkait target. (b) reaksi tetap tampil sebagai entri tanpa anchor, tidak crash. |
| Automation Status | Conditional |
| Automation ID | `wa-group-reaction.spec.js` |

### TC-WA-GRPF2-003
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-003 |
| Feature | Reaction Removed |
| Source Req ID | FR-004, EC-004 |
| Level | E2E |
| Type | Edge |
| Priority | P2 |
| Precondition | Fixture reaction emoji null (removed) atau re-add setelah remove |
| Steps | 1. Seed reaction emoji. 2. Seed reaction removed (emoji null). 3. Amati tampilan. 4. (opsional) re-add. |
| Expected Result | Tampilan reaksi hilang/ter-update saat removed; bukan "unsupported". Re-add → tampil lagi. |
| Automation Status | Conditional |
| Automation ID | `wa-group-reaction.spec.js` |

### TC-WA-GRPF2-004
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-004 |
| Feature | Reaction metaData Absent Fallback |
| Source Req ID | EH-001 |
| Level | Unit / E2E |
| Type | Negative |
| Priority | P2 |
| Precondition | Fixture `rawType=reactionMessage` tapi `reaction` metaData kosong |
| Steps | 1. Seed reaction tanpa metaData reaction. 2. Buka room. |
| Expected Result | Fallback netral (tidak crash, tidak render "unsupported" yang menyesatkan). |
| Automation Status | Manual Only |
| Automation ID | N/A — unit harness |

### TC-WA-GRPF2-005
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-005 |
| Feature | groups.upsert Register Grup Baru |
| Source Req ID | FR-006, FR-007; US-002 |
| Level | Integration |
| Type | Positive |
| Priority | P2 |
| Precondition | Backend harness bisa emit `groups.upsert` untuk grup baru |
| Steps | 1. Emit `groups.upsert` grup baru. 2. Cek contact + initial member sync. 3. Verifikasi grup ter-register tanpa pesan masuk. |
| Expected Result | Grup ter-register (contact dibuat + member sync) segera, tanpa menunggu pesan pertama. |
| Automation Status | Manual Only |
| Automation ID | N/A — backend harness |

### TC-WA-GRPF2-006
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-006 |
| Feature | groups.upsert Idempotent (No Duplicate) |
| Source Req ID | FR-008, EC-003 |
| Level | Integration |
| Type | Edge / Regression |
| Priority | P2 |
| Precondition | Grup sudah ter-register sebelumnya |
| Steps | 1. Emit `groups.upsert` untuk grup yang sudah ada. 2. Cek jumlah contact. |
| Expected Result | Tidak ada contact duplikat; data existing tidak rusak. |
| Automation Status | Manual Only |
| Automation ID | N/A — backend harness |

### TC-WA-GRPF2-007
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-007 |
| Feature | groups.upsert Resolve Gagal |
| Source Req ID | EH-002 |
| Level | Integration |
| Type | Negative / Resilience |
| Priority | P2 |
| Precondition | Harness bisa buat grup gagal resolve metadata |
| Steps | 1. Emit `groups.upsert` grup yang gagal resolve. 2. Amati listener lain. |
| Expected Result | Log + skip tanpa crash; listener lain tetap jalan. |
| Automation Status | Manual Only |
| Automation ID | N/A — backend harness |

### TC-WA-GRPF2-008
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPF2-008 |
| Feature | Regresi Fallback Tipe Lain & Poll |
| Source Req ID | NFR-002; PRD §12 protected |
| Level | E2E / Regression |
| Type | Regression |
| Priority | P0 |
| Precondition | Fixture pesan interactive/commerce/unknown + poll creation + pollUpdate |
| Steps | 1. Seed pesan tipe lain (interactive/commerce/unknown). 2. Amati → tetap "Pesan tidak didukung". 3. Seed poll creation → render poll. 4. Seed pollUpdate → tetap disuppress. |
| Expected Result | Fallback tipe lain tetap berfungsi; poll render tetap; pollUpdate tetap suppress. Hanya reaction yang berubah (ter-render). |
| Automation Status | Ready |
| Automation ID | `playwright/tests/e2e/conversation/wa-utility-fallback-regression.spec.js` |

---

## 7. Regression Coverage

| Impact Area | Existing Behavior | Test Case IDs | Risk Level |
|-------------|-------------------|---------------|------------|
| UtilityMessage fallback tipe lain | interactive/commerce/unknown tetap "unsupported" | TC-WA-GRPF2-008 | HIGH |
| Poll render + pollUpdate suppress | Tetap sama | TC-WA-GRPF2-008 | MEDIUM |
| Contact registration non-group | groups.upsert tidak ganggu | TC-WA-GRPF2-006 | MEDIUM |

---

## 8. Open Items (pre-execution)
- B-F2-01: seed reaction fixture (automation TS-001).
- B-F2-02: harness groups.upsert (automation TS-002).
- B-F2-03: OQ-F2-1 anchor UX.
