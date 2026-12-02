# Assessment Report: Team Inbox (Kotak Masuk Team) — Re-Audit

> **Assessment Type:** Type 3 — Interconnection Analysis (existing-surface UX/perf/behavior audit)
> **Owner:** Analyst
> **Source PRD / Source Input:** `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Team Inbox Navigation.md` (v2.1), `PRD/Conversationv2/PRD Ticket - Team Inbox Member Drawer and Online Status HUD.md` (v1.0), `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Ownership Decoupling (Team Inbox x Channel Numbers).md`
> **Source Change Intake Brief:** `not-applicable` (audit of existing behavior, no new behavior request; recommendations that mutate behavior are routed to Phase 0 before implementation)
> **Assessment Artifact Path:** `Assessments/conversation/team-inbox-audit/team-inbox-audit-qa-assessment.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`, `Rules/profiles/satuinbox.yml`
> **Reference Context:** `Memory/global-memory.md`, `Memory/CLAUDE-fe.md`, `Assessments/audit/audit-master-register.md` (v1.2 — canonical)
> **Tanggal Analisa:** 2026-09-04
> **Status:** Reviewed

---

## 0. Ringkasan Perubahan Analisa

- Initial version. Audit ulang surface **Team Inbox** (sidebar navigation + Member Drawer/Online HUD) atas 3 temuan user (empty-state onboarding, tidak ada pagination/search di volume kecil >10, performa kurang baik) + perluasan "cari lagi dari segala aspek".
- Menemukan **14 finding** (TI-01…TI-14): 3 dari user + 10 tambahan lintas dimensi (RBAC leak, auto-unassign lifecycle, SLA inheritance, counter recompute cost, drag-unassign data loss, a11y, mention fan-out, threshold mismatch) + 1 dari reviewer pass (TI-14 concurrent-supervisor race).
- Status kode: laporan ini **PRD/memory-grounded**. Repo FE/BE tidak ada di worktree analisa ini, jadi klaim kode ditandai `inference` / `needs-validation` sesuai konvensi `audit-master-register`. Verifikasi kode = required action sebelum ticket.
- Merge: finding di-append ke `audit-master-register.md` (canonical) dengan prefix ID `TI-`. Tidak ada duplikasi — register v1.2 belum punya baris team-inbox.

---

## 1. Overview

**Feature / Issue:** Team Inbox ("Kotak Masuk Team") — surface kolaborasi tim di Omnichannel Inbox: sidebar navigation (list team inbox + counter + tag + SLA), Member Drawer + Online Status HUD, drag & drop reassignment, per-inbox SLA & RBAC.

**Objective:** Menilai kualitas surface Team Inbox yang sudah terimplementasi terhadap PRD v2.1 + Member Drawer v1.0, menemukan gap UX/performa/behavior, dan memberi keputusan + remediation yang bisa langsung jadi backlog.

**Business Context:** Team Inbox = core value enterprise (per `Assessments/strategy/...synthesis-2026.md`: "Operation Engine → Team Inbox, Round Robin, Ticket, SLA — ini yang dibayar mahal enterprise"). Surface ini dipakai lintas tim (Digital Care + Sales di flagship SAP). Gap onboarding & performa langsung memukul first-run experience dan skala enterprise.

**Change Class / Routing Decision from Brief:** Tidak ada brief (audit). Rekomendasi yang menambah behavior (search di sidebar, onboarding empty-state, pagination conversation-list) = **ADDITIVE_CHANGE / BEHAVIOR_CHANGE** → wajib Phase 0 change intake sebelum implementasi (non-bypassable). Audit ini hanya sampai keputusan, bukan implementasi.

**Protected Existing Behavior from Brief:** RBAC scope (Supervisor lihat semua, Member lihat assigned only), auto-unassign on drag/removal, per-inbox SLA inheritance, real-time counter sync — tidak boleh regresi.

**Scope In:**
- Team Inbox sidebar navigation & counters
- Member Drawer + Online Status HUD
- Empty/loading/error states
- Search/filter/pagination behavior di kedua surface
- Performa (load, counter recompute, real-time sync, socket)
- RBAC & lifecycle side effects (auto-unassign)

**Scope Out:**
- Round Robin / auto-routing (PRD terpisah, belum ada PRD sendiri — `global-memory` §Dependencies)
- SLA engine internal math (governed oleh SLA Engine Contract)
- Settings-page Team Inbox CRUD di luar Inbox context

---

## 2. Decision Summary

### 2.1 Final Decision

**Decision Enum:** `PROCEED_WITH_CAUTION`

**Decision Class:** `CONDITIONAL_GO`

**Decision Statement:**
> Surface Team Inbox layak dipertahankan dan diperbaiki incremental, TAPI 3 finding (TI-01 empty-state onboarding, TI-02 no search/pagination di volume kecil, TI-06 RBAC picker leak) harus masuk backlog dekat, dan 4 finding perf/lifecycle (TI-03, TI-04, TI-07, TI-09) wajib verifikasi kode dulu sebelum dijadikan ticket confirmed. Tidak ada blocker rilis, tapi ada 1 potensi data/privacy leak (TI-06) yang naik prioritas.

### 2.2 Required Actions Before Development

- [ ] Phase 0 change-intake brief untuk paket "Team Inbox UX/perf improvement" (onboarding empty-state, sidebar search, conversation-list pagination) — non-bypassable.
- [ ] Verifikasi kode FE/BE untuk TI-03/TI-06/TI-07/TI-09/TI-13 (naikkan dari `inference`/`needs-validation` ke `confirmed` atau tutup). *(TI-04/TI-05/TI-11/TI-12 sudah confirmed via reuse ID register — tidak perlu re-verify, tinggal eksekusi.)*
- [ ] Konfirmasi PM: threshold volume nyata (user pain di >10, PRD baru virtual-scroll di >1000/>200 — mismatch).

### 2.3 Key Blocking Reasons / Conditions

- TI-06 (RBAC picker cross-team member exposure) berpotensi privacy leak → **prioritas naik**, verifikasi kode dulu, jangan tunggu paket UX.
- Semua rekomendasi behavior-adding tertahan Phase 0 (governance strict SatuInbox).

### 2.4 Complexity and Risk Snapshot

- **Complexity Level:** Medium
- **Risk Level:** Medium (1 item privacy High)
- **Primary Impact Areas:** UI/UX, Performance, RBAC, SLA, API

---

## 3. Requirement Summary

### 3.1 Business Rules

| BR ID | Business Rule | Source |
|------|---------------|--------|
| BR-01 | Supervisor lihat semua chat di inbox; Member lihat assigned only | Team Inbox Nav US-2, US-3; global-memory §RBAC |
| BR-02 | Counter per-inbox: Unread / Ongoing / Resolved, real-time sync | Team Inbox Nav US-3, FR Navigation & Counters |
| BR-03 | Drag & drop reassignment: unassign old + reset new, <2s sync | Team Inbox Nav US-4, §12 Limitations |
| BR-04 | High volume >1000 inbox → auto load more virtual scrolling | Team Inbox Nav FR Navigation & Counters |
| BR-05 | Large team >200 member → incremental loading + server-side search | Member Drawer EC-003 |
| BR-06 | Empty states hanya untuk: no-access, no-member, no-supervisor, no-results | Team Inbox Nav US-3; Member Drawer §9 Empty States |
| BR-07 | Remove member → auto-unassign konversasi assignee = null + audit log | Member Drawer FR-036, FR-037 |
| BR-08 | Add-member picker tidak boleh expose member team lain kecuali user authorized tenant-wide search | Member Drawer FR-040 |
| BR-09 | Per-inbox SLA (days/hours/minutes) inherit dari global bila kosong | Team Inbox Nav US-6, 5.1 |
| BR-10 | Sidebar load <1s (50 inbox); Drawer render <1s (200 member) | Team Inbox Nav NFR; Member Drawer NFR |

### 3.2 Acceptance Criteria

- Setiap finding punya acceptance test di §7 register-merge (kolom Acceptance Test).
- Onboarding empty-state: user baru tanpa team inbox melihat CTA "buat/gabung team inbox", bukan blank/`Tidak ada akses`.
- Sidebar & conversation-list punya search + pagination yang aktif di volume kecil (>10), bukan hanya >1000.

### 3.3 Assumptions

- (A1) Surface team-inbox terimplementasi mengikuti route `team/[convoSection]` + store `team-inbox/` (dari `CLAUDE-fe.md`). **Assumption**, belum verifikasi kode di worktree ini.
- (A2) Counter Unread/Ongoing/Resolved dihitung per-inbox via query terpisah → potensi N+1. **Inference** dari pola FE.
- (A3) Real-time sync pakai socket singleton yang kena PERF-01/PERF-03 (register). **Inference**.

### 3.4 Clarifications Needed

- Threshold volume: kenapa user pain di >10 padahal PRD virtual-scroll baru di >1000? Ada pagination/search sama sekali di conversation-list dalam team inbox? (OQ-01)
- Apakah "empty state" yang dikeluhkan = zero-inbox (org baru) atau zero-conversation (inbox kosong)? (OQ-02)

---

## 4. Current State vs Proposed State

### 4.1 Current State (As-Is)

- Empty state hanya negatif/akses (`Tidak ada akses`, `Belum ada anggota`) — **tidak ada onboarding first-run** untuk org/user baru tanpa team inbox (PRD tidak mendefinisikan; user konfirmasi absen).
- Conversation-list dalam team inbox: **scroll saja**, tanpa search/pagination di volume kecil. PRD baru mensyaratkan virtual-scroll di >1000 inbox — bukan conversation di dalam inbox, dan bukan di >10 (mismatch threshold).
- Performa: counter per-inbox recompute + real-time sync, kena isu socket reconnect/refetch (register PERF-01/03/04). Load test tidak ada (PERF-04).

### 4.2 Proposed State (To-Be)

- First-run onboarding empty-state dengan CTA actionable (buat/gabung team inbox, sesuai design-guidance profile: "empty states that invite action").
- Search + pagination/virtual-scroll pada sidebar inbox list DAN conversation-list, aktif di threshold rendah (config, default aktif >10 atau >20).
- Counter recompute di-batch/aggregate server-side (satu query multi-inbox), refetchOnReconnect aktif, load test masuk CI (tutup PERF-04).

### 4.3 State Transition / Data Flow Notes

- Auto-unassign on member removal (FR-036) menyentuh conversation assignment lifecycle (`participants`). Cross-domain: harus update Chat List via socket/event (global-memory §Room "mutations affecting list state").
- Per-inbox SLA inherit → SLA Engine Contract. Perubahan threshold/inheritance = shared SLA impact (non-bypassable impact analysis).

---

## 5. Impact Analysis

| Dimension | What Changes | What Is Affected | Impact Level | Mitigation / Notes |
|----------|---------------|------------------|--------------|--------------------|
| Module | Sidebar nav, Member Drawer, conversation-list | Omnichannel Inbox FE `team/`, store `team-inbox/` | MEDIUM | Isolated ke surface team-inbox |
| Database | Counter aggregation query | conversation collection (per-team filter) | MEDIUM | Index `(team, status, isRead)`; hindari N+1 |
| API | Search/pagination endpoint sidebar + conv-list; batched counter | conversation-service, team-inbox endpoints | MEDIUM | Server-side search wajib (RBAC scope) |
| UI/UX | Empty-state onboarding, search, pagination | first-run + high-volume UX | HIGH | Keluhan utama user; design-guidance profile |
| Security / RBAC | Picker member scope (TI-06); search scope | cross-team member/conversation exposure | HIGH | Server-side filter per FR-040; results ≤ visibility scope (global-memory §Chat List) |
| Performance | Counter recompute, socket sync, load | scale enterprise (multi-tim, >50 inbox) | HIGH | Batch counter, refetchOnReconnect, load test |
| Integration | Socket/event untuk counter + auto-unassign | Chat List sync, audit log | MEDIUM | Idempotent, retry (Member Drawer NFR) |
| Reporting / Analytics | Event `member_drawer_open`, add/remove success | product analytics belum ada instrumentasi | LOW | Tambah event tracking (PRD §13) |
| Financial / Operational | Onboarding gap → adopsi enterprise lambat | funnel enterprise | MEDIUM | Empty-state onboarding = quick win retensi |

---

## 6. Dependency Analysis

### 6.1 Dependency Matrix

| Feature / Module | Depends On | Dependency Type | Direction | Notes |
|------------------|------------|-----------------|-----------|-------|
| Team Inbox counter | Conversation status (open/closed), isRead, team field | data | Team Inbox → Conversation | Recompute cost |
| Auto-unassign (remove member) | participants (assignee), audit-service | lifecycle | Team Inbox → Conversation, Audit | FR-036/037 |
| Per-inbox SLA | SLA Engine Contract, global SLA settings | contract | Team Inbox → SLA | Inheritance |
| Member Drawer presence | Presence/heartbeat service, socket | real-time | Team Inbox → Presence | Fallback `Online -` |
| Sidebar search | RBAC scope resolver | authz | Team Inbox → RBAC | Results ≤ scope |
| Drag reassignment | Socket/event, Chat List | sync | Team Inbox → Chat List | <2s, offline queue |

### 6.2 Shared Resources / Event Mapping

- `team_inbox.member_removed` + `team_inbox.auto_unassign` (audit events, PRD §16) → harus konsisten dgn conversation assignment change event yang update Chat List.
- Counter sync share socket singleton dengan Chat List (register PERF-03) — reconnect config satu tempat.

---

## 7. Risk Analysis

### 7.1 Risk Matrix

| Risk ID | Scenario | Likelihood | Severity | Level | Mitigation |
|---------|----------|------------|----------|-------|------------|
| R-01 | Add-member picker bocorkan member/identitas team lain (FR-040 tidak enforced server-side) | Medium | High | High | Server-side scope filter, test per team inbox |
| R-02 | Counter recompute N+1 → sidebar load >1s di >50 inbox (langgar NFR) | Medium | High | High | Batch aggregate query + index |
| R-03 | Auto-unassign gagal parsial saat remove member → conversation nyangkut assignee invalid | Low | High | Medium | Transactional / compensating retry + audit (FR-037, EH-008) |
| R-04 | Counter stale setelah socket reconnect (PERF-01) → angka salah, agent salah prioritas | High | Medium | Medium | `refetchOnReconnect: true` (register C1) |
| R-05 | Drag reassignment selalu unassign (§12) → chat kehilangan owner tak sengaja saat pindah inbox | Medium | Medium | Medium | Konfirmasi/opsi "pindah + pertahankan assignee" |
| R-06 | User baru bingung (blank/`Tidak ada akses`), abandon → adopsi enterprise turun | High | Medium | Medium | Onboarding empty-state CTA |
| R-07 | Mention `@TeamInboxName` fan-out notif ke ratusan member → notif storm | Low | Medium | Low | Rate-limit / aggregate notif |

### 7.2 Worst-Case Scenarios

- Cross-team member data leak via picker (R-01) di tenant multi-tim → privacy incident (UU ITE, PRD §Security).
- Enterprise onboarding tenant dengan 50+ inbox: sidebar lambat (R-02) + counter salah (R-04) = surface terasa "broken" di skala yang justru core value enterprise.

---

## 8. Test Strategy

### 8.1 Functional Scope
- Empty-state onboarding (zero-inbox, zero-conversation), search sidebar & conv-list, pagination >10.
- Add/remove member + auto-unassign, per-inbox SLA inherit, drag reassignment.

### 8.2 Regression Scope
- Assignment flow, reopen flow, multi-handler sync (global-memory §Regression Sensitive).
- Chat List counter sync setelah team-inbox mutation.

### 8.3 Integration Scope
- Socket counter sync + reconnect, audit event emisi, SLA inheritance ke SLA engine.

### 8.4 UAT / Business Validation
- Supervisor buka drawer, add/remove member, lihat counter benar di >50 inbox.
- User baru first-run: onboarding jelas, ≤3 klik buat team inbox (OKR PRD).

### 8.5 Automation Candidates
- Playwright: empty-state render, search filter, RBAC picker scope (negatif: member team lain tidak muncul). Bridge: `integrations/satuinbox-playwright-bridge.md`.

---

## 9. Production Safety

- **Rollback Strategy:** Per-surface, incremental; empty-state & search additive (low rollback risk). Counter batching = behind flag.
- **Feature Toggle Requirement:** Ya untuk counter aggregation & search threshold (config-driven).
- **Backward Compatibility Notes:** Additive UX tidak break existing; auto-unassign & SLA harus preserve behavior.
- **Staged Rollout Recommendation:** Empty-state + search dulu (UX quick win), lalu perf batching (butuh load test).
- **Monitoring / Alerting Needs:** Sidebar load time, counter query latency, picker scope-violation alert, presence availability rate (PRD §13).
- **Logging / Audit Gaps:** Pastikan `member_added/removed/auto_unassign` events benar-benar ter-emit (tie ke register SEC-04 internal audit gap).

---

## 10. Open Questions

| OQ ID | Question | Why It Matters | Blocking? |
|------|----------|----------------|-----------|
| OQ-01 | Ada search/pagination di conversation-list dalam team inbox saat ini? Threshold berapa? | Menentukan scope TI-02 (baru vs fix threshold) | No |
| OQ-02 | "Empty state" yang dikeluh = zero-inbox (org baru) atau zero-conversation? | Menentukan desain onboarding TI-01 | No |
| OQ-03 | FR-040 (picker scope) enforced server-side? | Menentukan severity TI-06 (High jika bocor) | Yes (verifikasi kode) |
| OQ-04 | Counter dihitung per-inbox terpisah (N+1) atau sudah aggregate? | Menentukan TI-03 severity | Yes (verifikasi kode) |

---

## 11. Recommendation

### 11.1 Recommendation Rationale

- 3 keluhan user valid dan sebagian **spec gap** (PRD tidak mendefinisikan onboarding first-run; threshold virtual-scroll PRD jauh di atas titik sakit user). Bukan sekadar bug — perlu PRD patch + Phase 0.
- Perluasan menemukan 1 risiko privacy (TI-06) yang lebih mendesak dari keluhan UX awal — harus diverifikasi kode lebih dulu.
- Semua perf finding nyambung ke temuan register yang sudah ada (PERF-01/03/04) — tidak buat duplikat, reuse ID + tambah konteks team-inbox.

### 11.2 Operational Recommendation

| Item | Value |
|------|-------|
| Final Decision Enum | `PROCEED_WITH_CAUTION` |
| Owner for Follow-up | PM (Dany Christian) untuk Phase 0 & threshold; Naftal untuk verifikasi kode TI-03/04/06/07/09 |
| Required Revisions | PRD Team Inbox Nav: tambah onboarding empty-state + threshold search/pagination realistis |
| Suggested Delivery Strategy | Phase split: (1) UX quick win (empty-state, search) → (2) perf batching + load test → (3) RBAC picker hardening (naik prioritas jika TI-06 confirmed) |
| Earliest Safe Next Step | Verifikasi kode TI-06 + Phase 0 brief paket UX |

---

## 12. Traceability Matrix

| Req ID | Requirement | Finding | Impact Area | Test Case | Status |
|--------|-------------|---------|-------------|-----------|--------|
| US-3 / FR-Nav | Empty view saat no membership | TI-01 (no first-run onboarding) | UI/UX | TC-TEAMINBOX-001 | Pending |
| FR-Nav >1000 | Virtual scroll high volume | TI-02 (no search/pagination <threshold) | UI/UX, API | TC-TEAMINBOX-002 | Pending |
| NFR Perf | Sidebar <1s / Drawer <1s | TI-03 (counter recompute), TI-04 (stale reconnect) | Performance | TC-TEAMINBOX-003 | Pending |
| FR-040 | Picker tidak expose team lain | TI-06 (RBAC picker leak) | Security | TC-TEAMINBOX-006 | Pending |
| FR-036/037 | Auto-unassign on remove | TI-07 (lifecycle side effect) | Lifecycle | TC-TEAMINBOX-007 | Pending |
| US-6 5.1 | Per-inbox SLA inherit | TI-08 (SLA inheritance conflict) | SLA | TC-TEAMINBOX-008 | Pending |
| §12 | Reassignment selalu unassign | TI-09 (drag data loss) | UX/Data | TC-TEAMINBOX-009 | Pending |
| US-8 | Mention @TeamInbox notif | TI-10 (fan-out cost) | Perf/Notif | TC-TEAMINBOX-010 | Pending |
| UX-05/06 | Alt text, keyboard nav | TI-11 (a11y) | A11y | TC-TEAMINBOX-011 | Pending |
| EC-006 | Concurrent membership update | TI-14 (multi-supervisor counter/list race) | Concurrency | TC-TEAMINBOX-014 | Pending |

Finding detail lengkap (TI-01…TI-14) + severity + evidence + remediation = di `Assessments/audit/audit-master-register.md` (canonical, section "TEAM INBOX RE-AUDIT (TI-)").

---

## 13. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-09-04 | Initial re-audit Team Inbox (14 finding; TI-14 concurrent-supervisor race dari reviewer pass), decision PROCEED_WITH_CAUTION, merge ke audit-master-register | Analyst |
