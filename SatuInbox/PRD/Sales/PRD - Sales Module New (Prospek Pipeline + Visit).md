# **PRODUCT REQUIREMENT DOCUMENT**

**Feature**: Sales Module — Prospek Pipeline, Visit Management & Pipeline Configuration (replacement for existing Leads module)
**Product Manager**: Dany Christian
**Engineering Lead**: Naftal Yunior
**Design Lead**: TBD

> **Nature of this PRD:** replacement of the existing SatuInbox Leads module (card-grid, flat status) with a configurable sales pipeline. **Scope is contained to the Sales module only** — the Sales page and Settings → Sales. Everything else (Auth, app shell, SideNav, role/permission model, Contact, SLA engine, Analytics, Broadcast, Conversation, Ticket, WhatsApp) is **consumed as-is from SatuInbox and is NOT modified by this PRD**. Source of truth: prototype `prototypes/satuinbox-prototype/sales-clone-standalone.html` + UAT `uat/uat-prototype-sales.md` (28 scenarios, validated 2026-09-29; revision v1.1 2026-11-24 — UAT-13 expected dikoreksi sesuai prototype). Change Intake: `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md`.

## **1. Revision History**

> **Versioning policy:** every material change raises the version and appends a row here. Before overwriting the latest file on a material direction change, copy the current file to `PRD/Sales/versions/PRD - Sales Module v<old>.md`, then summarize what changed in this table and in §12. Minor edits (typo, clarification, non-behavioral) bump the patch digit (v1.0 → v1.1) without archiving; material behavior/scope changes bump the minor/major and archive.

| Version | Date | Author | Changes |
| ----- | ----- | ----- | ----- |
| v1.0 | 2026-11-11 | Analyst (draft, pending PM sign-off) | Initial PRD. Defines Sales module replacing legacy Leads: configurable stage pipeline, Board/Table, KPI + Conversion Funnel, transition guard (forward / terminal-reason / backward-approval), Visit management (schedule → check-in → review → approve/reject), lead aging/overdue, priority queue, PIC Unknown pool, Settings → Sales (stage/segment/metric config). Scope locked to Sales module; Auth/shell/role/contact/SLA = consume-only. Requirement IDs BD-1..BD-6 lifted from prototype. Archived at `PRD/Sales/versions/PRD - Sales Module v1.0.md`. |
| v1.1 | 2026-11-11 | Analyst | Resolved all 4 open questions to recommended option A (PM-decided). OQ-01: backward-from-terminal = v1 guard+request, approval flow v1.1 (Spv/Admin act directly as approver). OQ-02: legacy migration = by-position remap, unmatched→first stage, behind feature flag. OQ-03: `overdueDays` = global, configurable in Settings → Sales. OQ-04: visibility = assignee/team scope (existing role model), no new "Sales Area" entity. §11 moved from Open to Decided; FR-13/FR-22 clarified accordingly. Archived at `PRD/Sales/versions/PRD - Sales Module v1.1.md`. |
| v1.2 | 2026-11-11 | Analyst | Assessment-driven detail (OI-01/03/04 resolved). §10 migration: replaced by-position with **explicit legacy-status → stage value mapping** (confirmed prod data exists), synthetic terminal reason, `legacyStatus` backup, mandatory dry-run gate. NFR-02 strengthened: lead-SLA is a **separate local "Aging" model**, not an SLA-engine extension; UI avoids "SLA" wording. Added §6.2.1 test-coverage note for FR-27/FR-29 (new TCs TC-SALES-027a..c, 029a..d). OQ-02 decision updated to explicit mapping. |
| v1.3 | 2026-11-24 | Analyst (PM-decided) | PRD↔UAT divergences resolved **sesuai prototype**. DIV-01 (FR-11 vs UAT-13): far forward jump **diizinkan** — FR-11 clarified (forward map = semua stage non-terminal berikutnya); UAT-13 expected dikoreksi (UAT revision v1.1). DIV-02 (FR-13+OQ-01 vs UAT-15): terminal **lock penuh di v1** — FR-13 & OQ-01 amended: tidak ada request→approval di v1 (sesuai prototype yang hanya menampilkan opsi locked); request+approval flow pindah seluruhnya ke v1.1. UAT-15 berdiri tanpa perubahan. v1.2 archived at `PRD/Sales/versions/PRD - Sales Module v1.2.md`. |

## **2. Overview**

| Item | Description |
| ----- | ----- |
| Purpose | Give sales a real pipeline workspace inside SatuInbox: move leads through configurable stages, track field visits with approval, surface stuck/overdue leads, and let each business configure its own stages/segments/metrics — replacing the flat card-grid Leads module. |
| Scope | **Sales module only**: the Sales (Prospek) page + Settings → Sales (Pipeline Leads). Visit management lives inside the Sales module (not a top-level nav item). |
| Key Capabilities | Configurable stage pipeline (Board + Table); KPI summary + Conversion Funnel; lead detail with inline-edit + transition guard; Create Lead; Visit schedule/check-in/approval; aging/overdue + priority queue; PIC Unknown pool; pipeline/segment/metric configuration. |
| Outcome | Legacy Leads module retired; sales work (pipeline, visits, config) happens in one Sales module without touching any other SatuInbox module. |
| Consumes (not modified) | Auth/session + role, app shell/SideNav mount, Contact link/create, toast/modal primitives. |

### **Scope Definition**

| In Scope (Sales module) | Out of Scope (consume SatuInbox as-is) |
| ----- | ----- |
| Sales page: Board (kanban per stage) + Table view | Auth (login/register/forgot/onboarding) — unchanged |
| KPI summary cards + Conversion Funnel + filters + sort | App shell, SideNav, global search, notification center — reuse, only mount Sales entry |
| Lead detail: inline-edit, pipeline tracker, activity timeline, comments | Role & Permission model — no new roles; map to existing Agent/Supervisor/Admin |
| Transition guard (forward / terminal reason / backward approval — backward = v1.1) | Contact model/service — consume for link/create; not redesigned |
| Create Lead (validation, contact autocomplete) | SLA engine (Conversation × Ticket) — untouched; lead-SLA is local to Sales |
| Visit management (schedule, check-in, review, approve/reject bulk+single) | Analytics / Export, Broadcast, Ticket, Conversation, WhatsApp — unchanged |
| Settings → Sales: stage CRUD/reorder/terminal, segment CRUD, preset, metric config | Billing/Subscription, Company & People — unchanged |
| Lead aging/overdue (local `overdueDays`), priority queue, PIC Unknown pool | Any cross-module behavior change |

## **3. Problem Statement**

| ID | Problem | Impact |
| ----- | ----- | ----- |
| PS-001 | Legacy Leads module is a flat card-grid with a single status field — no multi-stage pipeline. | Sales cannot see or manage a deal funnel; no stage-level visibility. |
| PS-002 | No visit/field-activity tracking or approval. | Field visits happen off-system; no supervisor review of outcomes. |
| PS-003 | No detection of stuck/overdue/no-plan leads. | Leads rot silently; no prioritization of who to contact next. |
| PS-004 | Pipeline stages/segments/metrics are hard-coded. | Different business lines cannot model their own sales process. |
| PS-005 | No guarded lifecycle for Won/Lost. | Terminal outcomes recorded without reason; reporting loses "why". |

## **4. Objectives and Key Results**

| Objective | Key Result |
| ----- | ----- |
| O1 — Replace legacy Leads with a configurable pipeline | Board + Table render from `leadStages` config; legacy card-grid removed behind a feature flag. |
| O2 — Make field visits trackable + reviewable | 100% of visits pass through schedule → check-in → review → approve/reject; reject requires reason. |
| O3 — Surface at-risk leads | KPI exposes Follow-up / No-Plan / Overdue / PIC-Unknown counts; priority queue orders them. |
| O4 — Let each business configure its process | Admin can add/reorder/remove stages, segments, and toggle value/count/quantity metrics; changes apply without data loss (position remap). |
| O5 — Contain blast radius | Zero behavior change outside the Sales module; integration points are read/consume only (auth/session+role, contact link, shell mount). |

## **5. User Roles & Permissions (consumed, not defined here)**

> Roles are the **existing** SatuInbox roles. This PRD only maps Sales actions onto them; it does not create or alter roles.

| Sales Action | Agent | Supervisor | Admin |
| ----- | ----- | ----- | ----- |
| View Sales page, Board/Table, open lead detail | ✅ (own/team scope) | ✅ | ✅ |
| Create lead, inline-edit, forward transition, schedule visit, comment | ✅ | ✅ | ✅ |
| Check-in own visit | ✅ | ✅ | ✅ |
| Approve/Reject visit | ❌ | ✅ | ✅ |
| Delete lead | ❌ | ✅ | ✅ |
| Throw lead to PIC Unknown pool | ❌ | ✅ | ✅ |
| Claim lead from PIC Unknown pool | ✅ | ✅ | ✅ |
| Backward transition (from terminal / to earlier stage) | ❌ (request — v1.1) | ✅ (approve — v1.1) | ✅ (v1.1) |
| Edit Settings → Sales (stages/segments/metrics) | ❌ | ❌ | ✅ |

> Visibility follows existing "Sales Area Context" (`Memory/global-memory.md`): a sales user sees leads in their assignee/team scope; Supervisor/Admin see wider per existing rules. (Decided OQ-04 — assignee/team scope, no new Sales Area entity.)

## **6. Functional Requirements**

### 6.1 Sales Page — Views & Summary

| ID | Requirement | Acceptance (maps to UAT) |
| ----- | ----- | ----- |
| FR-01 | Default landing of Sales module = Pipeline (Prospek), not blank/conversation. | UAT-1 |
| FR-02 | Two views: **Board** (kanban column per stage, from `leadStages` order) and **Table** (row list). Same data both views. | UAT-3 |
| FR-03 | Live keyword filter (company/contact). | UAT-4 |
| FR-04 | KPI summary cards: Total Leads, Pipeline Value (click → per-stage breakdown bar), Volume/quantity (if metric on), Butuh Follow-up, Tanpa Plan, Overdue, PIC Unknown, + one card per terminal stage (Won/Lost). Clicking a stage/KPI card filters; click again resets. | UAT-5, UAT-8 |
| FR-05 | Sort by created date, toggle asc/desc (default desc). | UAT-6 |
| FR-06 | Follow-up filter shows only leads whose `nextActionAt` is due within the follow-up window. | UAT-7 |

### 6.2 Conversion Funnel (BD-4)

| ID | Requirement |
| ----- | ----- |
| FR-07 | Collapsible funnel: per non-terminal stage show count (+ value and/or quantity per active metrics); show stage→stage conversion %; highlight the bottleneck (largest drop-off). Snapshot/approx — labeled as such. |

### 6.3 Lead Detail

| ID | Requirement | Acceptance |
| ----- | ----- | ----- |
| FR-08 | Open lead detail from a card/row: summary grid, pipeline stepper, contact section, description, activity timeline, visit badge. | UAT-10 |
| FR-09 | Inline-edit fields (value, assignee, next action, next date, contact, etc.) with blur/change save + toast + persist. | UAT-11 |
| FR-10 | Add comment and schedule activity; both appear in the timeline. Scheduling an activity sets `nextAction`/`nextActionAt` (drives Follow-up metric). | UAT-12 |

### 6.4 Transition Guard

| ID | Requirement | Acceptance |
| ----- | ----- | ----- |
| FR-11 | Forward move allowed only to later non-terminal stages; **far jumps are allowed** — the forward map offers every later non-terminal stage (skip-ahead OK, no skipping backward). | UAT-13 |
| FR-12 | Terminal transition (Won/Lost) requires a reason before confirm; without reason, blocked. Records `wonReason`/`wonAt` or `lostReason`/`lostAt`. | UAT-14 |
| FR-13 | Terminal stages are locked from returning to an active stage — **v1 ships the guard only (full lock, no request path)**: backward options are shown disabled/locked, matching the prototype. Decided (OQ-01, amended 2026-11-24): the request → Supervisor/Admin approval flow ships entirely in v1.1 (with audit trail). | UAT-15 |
| FR-14 | Board drag-and-drop to a non-terminal stage transitions immediately (toast + persist); drag to terminal opens the reason guard. | UAT-9 |

### 6.5 Create Lead

| ID | Requirement | Acceptance |
| ----- | ----- | ----- |
| FR-15 | Create Lead form; optional A/B/C UI variants (detail / compact / simple) — same field IDs, same validation; entered values preserved across variant switch. | UAT-16, UAT-17 |
| FR-16 | Validation: Judul Lead ≥ 3 chars; email format valid; value clamped ≥ 0. Labels are general ("Judul Lead", "Nama PIC"), not company-specific. | UAT-18, UAT-19, UAT-20, UAT-22 |
| FR-17 | New lead cannot be created directly in a terminal stage (Won/Lost require reason via detail). Default = first non-terminal stage. | UAT-17 |
| FR-18 | Contact autocomplete (name/phone/email) autofills from existing Contact and links `contactId`; a new contact can be saved to the Contact list. **Consumes Contact service — does not alter Contact model.** | UAT-21 |

### 6.6 Visit Management (inside Sales module)

| ID | Requirement | Acceptance |
| ----- | ----- | ----- |
| FR-19 | Visit is **not** a top-level nav item; accessed only from within the Sales module (pill/counter on the Sales page + from lead detail). | UAT-2, UAT-25 |
| FR-20 | Visit lifecycle: `on_plan` → (check-in) `waiting_review` → `approved` / `rejected`. Schedule from lead detail. | UAT-25 |
| FR-21 | Review queue: single Approve/Reject and **bulk** Approve/Reject; Reject requires a reason. Waiting-review count badges on the Sales page. | UAT-26 |

### 6.7 Lead Lifecycle Intelligence (BD-1, BD-2, BD-3)

| ID | Requirement |
| ----- | ----- |
| FR-22 | **Aging/Overdue (BD-2):** a non-terminal lead is overdue if `nextActionAt` is past OR it has been stuck in a stage longer than `leadSla.overdueDays` (default 7). Escalating visual severity. **Local to Sales — not registered in the SLA engine.** |
| FR-23 | **No-plan (BD-3):** non-terminal lead with empty `nextAction` is flagged; soft-nudge toast after create/transition. |
| FR-24 | **Priority queue (BD-1):** in Follow-up/No-Plan/Overdue filters, order leads by a transparent, tunable composite score (default weights value 40 / overdue 30 / stage-stuck 20 / hot-segment 10). Weights are documented and adjustable. |
| FR-25 | **PIC Unknown pool (BD-2):** Supervisor/Admin can throw a lead to a shared "PIC Unknown" pool; any sales user can claim it (stage-entry timestamp resets on claim). |

### 6.8 Settings → Sales (Pipeline Configuration)

| ID | Requirement | Acceptance |
| ----- | ----- | ----- |
| FR-26 | Stage CRUD: add/edit/remove, drag-reorder, set icon/color, flag `isTerminal`. Board renders in this order. | UAT-27 |
| FR-27 | Segment CRUD (lead classification labels, not stages). | — |
| FR-28 | Presets (e.g. Default / Client A / Simple) replace all stages+segments; existing lead data preserved. | UAT-27 |
| FR-29 | **Metric config (BD-5):** toggle + relabel Value (Rp) / Count / Quantity(+unit); KPI, board, funnel, table reflect active metrics. | — |
| FR-30 | **Save remap:** on save, `lead.status` is remapped **by stage position** (old#i → new#i; overflow clamps to last); statuses with no match → first stage ("Unknown"). Leads never orphan. | UAT-27 |
| FR-31 | **Quantity seeding (BD-6):** when quantity metric is enabled and leads lack a quantity, deterministic dummy quantity is generated (price-per-unit per segment + id-hash variance) — prototype behavior; in production replace with real quantity capture. |

### 6.9 Added Test Coverage (FR-27, FR-29 — no UAT scenario)

FR-27 and FR-29 had no UAT scenario. New test cases close the traceability gap (format `TC-SALES-NNN`; full suite in QA artifact):

| TC | Covers | Expected |
| ----- | ----- | ----- |
| TC-SALES-027a | FR-27 add segment | New segment appears in lead segment dropdown + Settings list. |
| TC-SALES-027b | FR-27 delete in-use segment | Warning/confirm; leads with that segment become "no segment"; no error, no orphan. |
| TC-SALES-027c | FR-27 segment ≠ stage | Deleting a segment does not alter any lead's stage/pipeline. |
| TC-SALES-029a | FR-29 toggle Value | Value off → KPI/board/funnel/table drop the value column; on → restored. |
| TC-SALES-029b | FR-29 enable Quantity + unitLabel | Unit label propagates; leads without quantity get dummy (BD-6) — **expected flagged as dummy, not real data**. |
| TC-SALES-029c | FR-29 relabel metric | KPI label changes; aggregation logic unchanged. |
| TC-SALES-029d | FR-29 all metrics off | Board still renders (no figures), no crash. |

## **7. Data Model (Sales-owned entities)**

> New entities owned by the Sales module. Contact is **referenced** (`contactId`), not owned.

| Entity | Key Fields |
| ----- | ----- |
| `lead` | id, company, contact, phone, email, `contactId`(→Contact), value, quantity, source, segment, status(→stage.key), assignee(→user), teamId, tags[], nextAction, nextActionAt, description, createdAt, stageEnteredAt, wonReason/wonAt, lostReason/lostAt |
| `leadActivity` | id, leadId, type(status/comment/visit/activity/created), actor(→user/'system'), text, detail, at |
| `visit` | id, leadId, assignee(→user), status(on_plan/waiting_review/approved/rejected), outcome, plannedAt, checkedInAt, closedAt, location, note, approval{by,at,rejected?,note} |
| `settings.leadStages[]` | key, label, color, icon, isTerminal? |
| `settings.leadSegments[]` | string |
| `settings.leadMetrics` | value{enabled,label,currency}, count{enabled,label}, quantity{enabled,label,unitLabel} |
| `settings.leadSla` | overdueDays |

## **8. Integration Points (consume-only)**

| Integration | Direction | Rule |
| ----- | ----- | ----- |
| Auth / session + role | Read | Sales mounts after SatuInbox auth; uses existing `currentUser` + role. No auth change. |
| App shell / SideNav | Mount | Register the Sales menu entry + Settings → Sales sub-nav; no shell redesign. |
| Contact service | Read/Create | Link existing contacts; create new contact via Contact service rules. No Contact model change. |
| UI primitives (toast/modal) | Reuse | Use existing components. |

## **9. Non-Functional Requirements**

| ID | Requirement |
| ----- | ----- |
| NFR-01 | **Zero performance impact on existing services** (hard requirement). Board/funnel/priority computed client-side; lead/visit queries must not touch or load the Conversation/Ticket/SLA hot paths. |
| NFR-02 | **Lead-SLA is a separate local "Aging" model — NOT an SLA-engine extension.** Lead overdue = `nextActionAt` past OR stage-stuck > `leadSla.overdueDays`; computed inside the Sales module (FE/BE), MUST NOT be registered in or routed through the Conversation×Ticket SLA engine (`sla-service`). This keeps lead aging out of the Hold/Snooze/SLA 3-way pause conflict (`Memory/global-memory.md` open-risk). UI uses "Aging"/"Overdue" wording, not "SLA", to avoid confusion with the Conversation/Ticket SLA engine. |
| NFR-03 | Settings changes apply without orphaning lead data (position remap, FR-30). |
| NFR-04 | Feature flag + rollback: legacy Leads module can be toggled back during rollout. |

## **10. Migration & Rollout**

> Confirmed: production legacy-lead data exists (OI-01). Migration uses an **explicit legacy-status → stage value mapping**, not position-based, so known statuses land deterministically and terminal leads satisfy the reason guard (FR-12).

### 10.1 Legacy status → stage mapping

| Legacy status (and common variants) | → New stage | Notes |
| ----- | ----- | ----- |
| `new` / `baru` / null / empty | `new` | first stage |
| `contacted` / `followup` | `contacted` | |
| `qualified` | `qualified` | |
| `proposal` / `quotation` | `proposal` | |
| `negotiation` / `nego` | `negotiation` | |
| `won` / `closed-won` / `deal` | `won` (terminal) | set `wonReason='Migrasi data lama'`, `wonAt=createdAt` |
| `lost` / `closed-lost` / `batal` | `lost` (terminal) | set `lostReason='Migrasi data lama'`, `lostAt=createdAt` |
| **unknown / unmapped** | `new` | fallback first stage + `migrationFlag:'unmapped'` for audit |

> The variant lists above are illustrative. **Before cutover, BE must supply the DISTINCT set of actual lead-status values in production** so this dictionary is locked, not guessed.

### 10.2 Migration rules (mandatory)

| Rule | Detail |
| ----- | ----- |
| Backfill derived fields | `stageEnteredAt = createdAt`; `quantity = 0`. |
| Terminal reason synthesis | Migrated Won/Lost get synthetic reason `'Migrasi data lama'` so the terminal-reason guard (FR-12) is never violated. |
| Legacy backup | Store original value in `legacyStatus` for ≥1 release to allow rollback. |
| Dry-run gate | Run migration on a prod snapshot first; produce distribution report + `unmapped` count; PM/BE review before cutover. |
| Idempotent | Re-running migration must not double-apply (guard on `legacyStatus` presence). |

### 10.3 Rollout

| Item | Plan |
| ----- | ----- |
| Feature flag | Ship behind `sales_module_v2`; legacy Leads module remains togglable until sign-off. Rollback restores `legacyStatus`. |
| Phasing | **P1:** Sales page (Board/Table/KPI/funnel/detail/create/transition-guard), Visit lifecycle, Settings → Sales. **P1.1+:** backward-transition approval flow + audit (OQ-01), real quantity capture (replace BD-6 dummy, FR-31). |

## **11. Decisions (resolved 2026-11-11; OQ-01 amended 2026-11-24)**

> All four open questions resolved to the recommended option (A). PM-decided.

| ID | Question | Decision | Rationale |
| ----- | ----- | ----- | ----- |
| OQ-01 | Backward-from-terminal approval | **v1: guard only — full lock, no request path** (amended 2026-11-24, sesuai prototype: backward options tampil terkunci, tidak ada mekanisme request). Request → Supervisor/Admin approval + full approval flow dengan audit trail = **v1.1 (satu paket)**. | Prototype tidak punya request flow; lock penuh = perilaku yang sudah ter-UAT (UAT-15). Menjaga v1 kecil tanpa cross-module notification/audit change. |
| OQ-02 | Legacy lead migration | **Explicit legacy-status → stage value mapping** (confirmed prod data exists), terminal leads get synthetic reason `'Migrasi data lama'`, unmapped → first stage with audit flag, `legacyStatus` backup, mandatory dry-run on prod snapshot before cutover. Behind `sales_module_v2` flag with rollback. See §10. BE must supply distinct prod status values to lock the dictionary. | Deterministic for known statuses; satisfies terminal-reason guard; leads never orphan. |
| OQ-03 | `overdueDays` scope | **Global, configurable** in Settings → Sales. Per-pipeline/segment thresholds deferred to v2 if requested. Stays local to Sales (NFR-02). | One tunable value is enough for v1; avoids config bloat. |
| OQ-04 | Lead visibility scope | **Assignee/team scope** using the existing role model — Agent sees own/team leads, Supervisor/Admin wider per existing rules. **No new "Sales Area" entity.** "Sales Area Context" is interpreted as the existing team scope. | Zero new entity; consume role model as-is (scope containment). |

## **12. Change Summary (per version)**

- **v1.0 (2026-11-11):** Initial PRD. Establishes Sales module as replacement for legacy Leads with strict scope containment. No prior version.
- **v1.1 (2026-11-11):** All 4 open questions resolved to recommended option A (PM-decided). v1.0 archived at `PRD/Sales/versions/PRD - Sales Module v1.0.md`.
- **v1.2 (2026-11-11):** Assessment Report findings applied (OI-01, OI-03, OI-04 resolved). §10 migration rewritten with explicit legacy-status→stage mapping (prod data confirmed), synthetic terminal reason, `legacyStatus` backup, dry-run gate. NFR-02 strengthened — lead-SLA explicitly a separate local "Aging" model, not an SLA-engine extension; UI avoids "SLA" wording. New §6.9 adds TC-SALES-027a..c / 029a..d to close FR-27/FR-29 traceability gap. OQ-02 decision updated to match. v1.1 archived at `PRD/Sales/versions/PRD - Sales Module v1.1.md`.
- **v1.3 (2026-11-24):** Dua divergensi PRD↔UAT di-resolve sesuai prototype (PM-decided). DIV-01 (FR-11 vs UAT-13): far forward jump diizinkan — FR-11 diklarifikasi, expected UAT-13 dikoreksi (UAT revision v1.1). DIV-02 (FR-13+OQ-01 vs UAT-15): terminal lock penuh di v1 tanpa request path — FR-13 & OQ-01 di-amend; request→approval + audit flow pindah seluruhnya ke v1.1. UAT-15 tidak berubah. v1.2 archived at `PRD/Sales/versions/PRD - Sales Module v1.2.md`.

## **13. References**

- Change Intake Brief: `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md`
- Prototype (source of truth): `prototypes/satuinbox-prototype/sales-clone-standalone.html`
- UAT (28 scenarios): `prototypes/satuinbox-prototype/uat/uat-prototype-sales.md`
- Legacy module reference: `prototypes/satuinbox-prototype/README.md` (`#/leads` = card-grid)
- Visibility rule: `Memory/global-memory.md` ("Sales only sees Sales Area Context")
