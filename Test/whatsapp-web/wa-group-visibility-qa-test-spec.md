# QA Test Specification — WhatsApp Group Visibility (Fase 1)

> **Artifact Type:** QA Test Specification (coverage / testcase strategy)
> **Source PRD:** `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` (v0.2)
> **Source QA Pre-Review:** `Test/whatsapp-web/wa-group-visibility-qa-pre-implementation-review.md`
> **Artifact Path:** `Test/whatsapp-web/wa-group-visibility-qa-test-spec.md`
> **Companion Artifact:** `Test/whatsapp-web/wa-group-visibility-automation-mapping.md`
> **Version:** `v1.0`
> **Status:** Ready for Reviewer (Gate B)

---

## 1. Overview

| Item | Description |
|------|-------------|
| Feature | WhatsApp Group Visibility (Fase 1) |
| Source PRD | `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` v0.2 |
| Scope | Membership system event rendering (add/remove/promote/demote/subject), announcement-mode guard (indikator + disable composer non-admin), avatar initial member card, perf incremental |
| Non-Scope | Group management write (Fase 3), reaction/groups.upsert (Fase 2), poll vote, ephemeral indicator, group photo asli |

---

## 2. Requirement Coverage Matrix

| Req ID | Requirement Summary | Test Case IDs | Coverage Status |
|--------|---------------------|---------------|-----------------|
| FR-001, FR-002, FR-003 | BE baca `action` + emit MessageUtility incremental | TC-WA-GRPVIS-001, 002, 012 | Covered |
| FR-004 | Subject change event (icon P3 assumption) | TC-WA-GRPVIS-005 | Partial (conditional) |
| FR-005, FR-006 | FE render system line via separator | TC-WA-GRPVIS-001..005 | Covered |
| FR-007, FR-008, FR-009, FR-010 | Announcement guard (BE announce + FE detect + indikator + disable) | TC-WA-GRPVIS-006, 008, 010 | Covered |
| FR-011 | Composer normal (admin / non-announce) | TC-WA-GRPVIS-007, 009 | Covered |
| FR-012 | Avatar initial member card | TC-WA-GRPVIS-013 | Covered |
| EH-001 | Action tak dikenal → fallback re-snapshot | TC-WA-GRPVIS-014 | Covered |
| EH-002 | translationKey absent → fallback content | TC-WA-GRPVIS-014 | Covered |
| EH-003 | Self-admin detect gagal → fail-open | TC-WA-GRPVIS-011 | Covered |
| EH-004 | announce absent → non-announcement | TC-WA-GRPVIS-010 | Covered |
| EC-001 | Burst event grup besar | TC-WA-GRPVIS-012 | Covered |
| EC-002 | Admin + announcement-only → composer normal | TC-WA-GRPVIS-009 | Covered |
| EC-003 | Promote lalu demote cepat | TC-WA-GRPVIS-003 | Covered |
| EC-004 | Akun bisnis sendiri di-remove | TC-WA-GRPVIS-004 | Covered |
| EC-005 | announce berubah saat room terbuka | TC-WA-GRPVIS-015 | Covered |

---

## 3. Test Strategy

| Test Type | Scope | Priority | Environment |
|-----------|-------|----------|-------------|
| Smoke | Membership event render + announce guard non-admin | P0 | Staging |
| Functional | FR-001..012 | P0/P1 | Staging |
| Regression | Group+direct messaging, member list, composer non-group | P0 | Staging |
| Integration | BE emit → conversation-service → FE render | P0/P1 | Staging |
| Performance | getGroupMetadata call count per event | P1 | Staging |

---

## 4. Test Data & Environment

| Data / Environment | Value | Setup | Owner |
|--------------------|-------|-------|-------|
| Grup announcement-only (akun non-admin) | `grp_announce_nonadmin` | Grup WA announce=true, akun bisnis sebagai member biasa | QA/Eng |
| Grup announcement-only (akun admin) | `grp_announce_admin` | Grup WA announce=true, akun bisnis sebagai admin | QA/Eng |
| Grup normal (non-announce) | `grp_normal` | Grup WA announce=false | QA |
| Membership event seed | fixture/API | Endpoint simulasi add/remove/promote/demote MessageUtility (B-01) | Eng |
| Akun bisnis admin | `acc_admin_01` | Account channel terdaftar admin di grup | QA |
| Akun bisnis non-admin | `acc_member_01` | Account channel member biasa | QA |
| Metric log access | getGroupMetadata call counter | Instrumentasi/log (B-03) | Eng |

---

## 5. Test Suites

| Suite ID | Suite Name | Test Case IDs | Execution Trigger |
|----------|------------|---------------|-------------------|
| TS-001 | Membership Event Rendering | TC-WA-GRPVIS-001..005 | BE/FE change event |
| TS-002 | Announcement-Mode Guard | TC-WA-GRPVIS-006..010 | FE composer/guard change |
| TS-003 | Fail-Open & Error Handling | TC-WA-GRPVIS-011, 014 | Every release |
| TS-004 | Performance | TC-WA-GRPVIS-012 | Backend handler grup change |
| TS-005 | Avatar & Regression | TC-WA-GRPVIS-013, 015 + regression | Every release |

---

## 6. Detailed Test Cases

### TC-WA-GRPVIS-001
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-001 |
| Feature | Member Added/Removed System Line |
| Source Req ID | FR-001, FR-002, FR-005, FR-006 |
| Level | Integration / E2E |
| Type | Positive |
| Priority | P1 |
| Precondition | Grup WA uji aktif; fixture/API bisa seed event member add/remove |
| Steps | 1. Seed event `member_added` (X oleh Y). 2. Buka room grup. 3. Amati timeline. 4. Seed `member_removed`. 5. Amati timeline. |
| Expected Result | System line tampil "X ditambahkan oleh Y" / "X keluar", centered (bukan bubble), timestamp benar. |
| Automation Status | Conditional (butuh seed B-01) |
| Automation ID | `playwright/tests/e2e/conversation/wa-group-membership-event.spec.js` |

### TC-WA-GRPVIS-002
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-002 |
| Feature | Promote/Demote System Line + Badge Sync |
| Source Req ID | FR-001, FR-002, FR-005; US-002 |
| Level | Integration / E2E |
| Type | Positive |
| Priority | P1 |
| Precondition | Grup uji; fixture seed promote/demote |
| Steps | 1. Seed `member_promoted` (X). 2. Buka room + member content. 3. Amati system line + badge admin X. 4. Seed `member_demoted`. 5. Amati. |
| Expected Result | System line "X dijadikan admin"/"X bukan lagi admin"; badge admin di `ConversationGrupMemberContent` ikut ter-update sesuai snapshot `isAdmin`. |
| Automation Status | Conditional |
| Automation ID | `wa-group-membership-event.spec.js` |

### TC-WA-GRPVIS-003
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-003 |
| Feature | Promote lalu Demote Cepat (urutan event) |
| Source Req ID | EC-003 |
| Level | Integration |
| Type | Edge |
| Priority | P2 |
| Precondition | Fixture bisa kirim 2 event berurutan cepat |
| Steps | 1. Seed `promote X` lalu `demote X` dalam <2s. 2. Amati timeline + snapshot akhir. |
| Expected Result | Dua system line berurutan sesuai urutan; snapshot `isAdmin` akhir = false (demoted). |
| Automation Status | Conditional |
| Automation ID | `wa-group-membership-event.spec.js` |

### TC-WA-GRPVIS-004
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-004 |
| Feature | Akun Bisnis Sendiri Di-remove dari Grup |
| Source Req ID | EC-004 |
| Level | Integration / E2E |
| Type | Edge |
| Priority | P2 |
| Precondition | Fixture remove akun bisnis dari grup |
| Steps | 1. Seed `member_removed` dengan target = akun bisnis. 2. Amati timeline. |
| Expected Result | System line tetap render; behavior conversation setelahnya mengikuti existing (di luar scope — tidak crash). |
| Automation Status | Conditional |
| Automation ID | `wa-group-membership-event.spec.js` |

### TC-WA-GRPVIS-005
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-005 |
| Feature | Subject/Icon Change Event (conditional) |
| Source Req ID | FR-004 (P3 assumption), US-003 |
| Level | Integration / E2E |
| Type | Positive / Conditional |
| Priority | P3 |
| Precondition | `groups.update` dengan subject berubah dapat disimulasi |
| Steps | 1. Seed subject change. 2. Amati system line. 3. (Conditional) Jika WA kirim sinyal icon, seed icon change. |
| Expected Result | System line "Nama grup diubah menjadi {X}". Icon change: PASS bila sinyal tersedia, SKIP (bukan FAIL) bila WA tak menyediakan. |
| Automation Status | Conditional |
| Automation ID | `wa-group-membership-event.spec.js` |

### TC-WA-GRPVIS-006
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-006 |
| Feature | Announcement Guard — Non-Admin Disable |
| Source Req ID | FR-007, FR-008, FR-009, FR-010; US-004 |
| Level | E2E |
| Type | Positive (P0 path) |
| Priority | P0 |
| Precondition | `grp_announce_nonadmin`, login akun `acc_member_01` (non-admin) |
| Steps | 1. Buka room grup announcement-only sebagai non-admin. 2. Amati header/composer. 3. Hover area composer. 4. Coba ketik/kirim. |
| Expected Result | Indikator "Hanya admin yang bisa mengirim pesan di grup ini" tampil; composer (input+tombol) disabled; tooltip "Hanya admin yang bisa kirim"; kirim tidak mungkin. |
| Automation Status | Ready |
| Automation ID | `playwright/tests/e2e/conversation/wa-group-announce-guard.spec.js` |

### TC-WA-GRPVIS-007
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-007 |
| Feature | Announcement Guard — Admin Normal |
| Source Req ID | FR-011; US-004 AC3 |
| Level | E2E |
| Type | Positive / Regression |
| Priority | P0 |
| Precondition | `grp_announce_admin`, login akun `acc_admin_01` (admin) |
| Steps | 1. Buka room grup announcement-only sebagai admin. 2. Amati composer. 3. Kirim pesan. |
| Expected Result | Composer normal (tidak disabled); pesan terkirim. Indikator info boleh tampil (admin tetap tahu grup announcement-only) tapi tanpa guard. |
| Automation Status | Ready |
| Automation ID | `wa-group-announce-guard.spec.js` |

### TC-WA-GRPVIS-008
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-008 |
| Feature | Tooltip Copy & i18n |
| Source Req ID | FR-010, NFR-004 |
| Level | UI |
| Type | Localization |
| Priority | P1 |
| Precondition | TC-006 state (non-admin, announce) |
| Steps | 1. Hover composer disabled. 2. Verifikasi teks tooltip + indikator. |
| Expected Result | Teks Bahasa Indonesia benar, tidak ada raw i18n key/blank. |
| Automation Status | Ready |
| Automation ID | `wa-group-announce-guard.spec.js` |

### TC-WA-GRPVIS-009
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-009 |
| Feature | Grup Non-Announcement — Composer Normal |
| Source Req ID | FR-011; EC-002 |
| Level | E2E |
| Type | Negative / Regression |
| Priority | P0 |
| Precondition | `grp_normal` (announce=false), akun non-admin |
| Steps | 1. Buka room grup normal sebagai non-admin. 2. Kirim pesan. |
| Expected Result | Composer normal, tidak ada indikator/guard; pesan terkirim. Memastikan guard tidak false-positive. |
| Automation Status | Ready |
| Automation ID | `wa-group-announce-guard.spec.js` |

### TC-WA-GRPVIS-010
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-010 |
| Feature | announce Flag Absent → Non-Announcement |
| Source Req ID | FR-007, EH-004 |
| Level | Integration / E2E |
| Type | Negative |
| Priority | P1 |
| Precondition | Grup tanpa flag `announce` dari WA |
| Steps | 1. Buka grup yang `announce` tidak tersedia. 2. Amati composer sebagai non-admin. |
| Expected Result | Treat sebagai non-announcement; composer normal. |
| Automation Status | Ready |
| Automation ID | `wa-group-announce-guard.spec.js` |

### TC-WA-GRPVIS-011
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-011 |
| Feature | Fail-Open saat Self-Admin Detection Gagal |
| Source Req ID | EH-003; QAF-03 |
| Level | Unit / API |
| Type | Negative / Resilience |
| Priority | P0 |
| Precondition | Data `accountChannel`/`memberContactInfo` sengaja dibuat tidak lengkap |
| Steps | 1. Simulasi `memberContactInfo` kosong atau `accountChannel.phoneNumber` tak match. 2. Buka grup announcement-only. |
| Expected Result | Fail-open: composer normal (tidak false-block agent). Tidak crash. |
| Automation Status | Manual Only (sulit via E2E) |
| Automation ID | N/A — unit/API harness |

### TC-WA-GRPVIS-012
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-012 |
| Feature | Perf — Incremental Update (No Full Re-fetch) |
| Source Req ID | FR-003, NFR-001, EC-001 |
| Level | Performance / Integration |
| Type | Non-Functional |
| Priority | P1 |
| Precondition | Metric `getGroupMetadata` call count tersedia (B-03); grup besar + burst event |
| Steps | 1. Catat baseline call count. 2. Kirim burst N event membership. 3. Catat call count sesudah. |
| Expected Result | Jumlah `getGroupMetadata` call per event ≤ baseline (idealnya turun — incremental, bukan full re-fetch per event). |
| Automation Status | Manual Only (butuh metric instrumentation) |
| Automation ID | N/A — backend perf harness |

### TC-WA-GRPVIS-013
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-013 |
| Feature | Avatar Initial di Member Card |
| Source Req ID | FR-012; US-005 |
| Level | UI / E2E |
| Type | Positive |
| Priority | P2 |
| Precondition | Grup dengan member list |
| Steps | 1. Buka member content grup. 2. Amati tiap card. |
| Expected Result | Avatar initial (2 huruf uppercase dari displayName) tampil; fallback "?" bila kosong. Tidak memuat foto grup. |
| Automation Status | Ready |
| Automation ID | `playwright/tests/e2e/conversation/wa-group-member-list.spec.js` |

### TC-WA-GRPVIS-014
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-014 |
| Feature | Fallback — Unknown Action & Missing i18n |
| Source Req ID | EH-001, EH-002 |
| Level | Integration / Unit |
| Type | Negative |
| Priority | P2 |
| Precondition | Fixture bisa kirim action tak dikenal + translationKey tak ada |
| Steps | 1. Seed event `action` tak dikenal → amati BE (re-snapshot, no crash, log). 2. Seed MessageUtility dengan translationKey tak ada → amati FE. |
| Expected Result | BE fallback re-snapshot + log, tidak crash. FE fallback ke `content` string mentah, tidak blank. |
| Automation Status | Manual Only |
| Automation ID | N/A — unit/API harness |

### TC-WA-GRPVIS-015
| Field | Value |
|-------|-------|
| TC-ID | TC-WA-GRPVIS-015 |
| Feature | announce Berubah saat Room Terbuka |
| Source Req ID | EC-005 |
| Level | E2E |
| Type | Edge |
| Priority | P2 |
| Precondition | Room grup terbuka; announce bisa di-toggle (fixture/socket) |
| Steps | 1. Buka grup non-announce sbg non-admin (composer normal). 2. Toggle announce=true. 3. Amati composer. 4. (Jika tanpa socket) refresh room. |
| Expected Result | Indikator+guard ter-apply (real-time jika socket tersedia; minimal setelah refresh). |
| Automation Status | Conditional |
| Automation ID | `wa-group-announce-guard.spec.js` |

---

## 7. Regression Coverage

| Impact Area | Existing Behavior | Test Case IDs | Risk Level |
|-------------|-------------------|---------------|------------|
| Group messaging path | Inbound/outbound/reply/edit/delete/@mention tetap jalan | Full regression suite group | HIGH |
| Composer non-group (direct/ticket) | Guard tidak leak ke non-group | TC-WA-GRPVIS-009 + regression direct composer | HIGH |
| Member list existing | Admin split + count tidak rusak saat avatar ditambah | TC-WA-GRPVIS-013 + member list regression | MEDIUM |
| `CONVERSATION_UPDATE_MEMBER_CONTACT` | Shape event tak berubah | Integration contract check | HIGH |

---

## 8. Open Items (pre-execution)
- B-01: fixture seed event membership (blocking automation TS-001, bukan requirement).
- B-02: grup WA fixture admin + non-admin (blocking eksekusi TS-002).
- B-03: metric instrumentation getGroupMetadata (blocking perf auto, manual masih bisa).
