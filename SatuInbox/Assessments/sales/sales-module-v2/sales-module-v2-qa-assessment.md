# Assessment Report — Sales Module (Prospek Pipeline + Visit)

> **Artifact Type:** Assessment Report (decision-bearing, permanent)
> **Owner:** Analyst (Dany Christian)
> **Artifact Path:** `Assessments/sales/sales-module-v2/sales-module-v2-qa-assessment.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Date:** 2026-11-11
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md`, `Rules/profiles/satuinbox.yml` (governance strict)
> **Source Scope:** `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md` (v1.0), PRD `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md` (v1.1)
> **OpenProject:** parent #3727, children #4432 (PRD+P0), #4457 (revamp UI), #2970 (BD alignment)

---

## 1. Summary & Decision

Replacement of the legacy Leads module (card-grid, flat status) with a configurable Sales pipeline + Visit management + pipeline configuration. Scope is contained to the Sales module; Auth/shell/role/Contact/SLA are consumed as-is. Prototype validated via UAT (28 scenarios, 2026-09-29). All 4 open questions resolved to recommended option A (PRD v1.1).

**Decision: `PROCEED_WITH_CAUTION`**

Rationale: functionally ready (prototype + UAT + PRD with resolved decisions), blast radius deliberately contained to 3 consume-only integration points. Caution flags: (1) legacy lead data migration needs production-presence confirmation + BE validation; (2) backward-transition approval ships as guard+request only in v1 (full flow v1.1); (3) quantity in v1 is prototype dummy (BD-6) — must be replaced with real capture before quantity metric is trusted in production.

---

## 2. Current State vs Proposed State

| Aspect | Current (legacy Leads) | Proposed (Sales Module v1.1) |
| ----- | ----- | ----- |
| View | Card grid, single flat status | Board (kanban per stage) + Table, from configurable `leadStages` |
| Pipeline | None (flat status field) | Multi-stage, configurable (stage CRUD/reorder/terminal) |
| Lead detail | Create/edit modal | Inline-edit, pipeline stepper, timeline, comments, quick actions |
| Lifecycle control | None | Transition guard: forward map / terminal reason / backward approval |
| Visit tracking | None | Full lifecycle: schedule → check-in → review → approve/reject (bulk+single) |
| At-risk detection | None | Aging/overdue, no-plan, priority queue, PIC Unknown pool (BD-1..3) |
| Metrics | None | Configurable value/count/quantity + conversion funnel (BD-4,5,6) |
| Configuration | Hard-coded | Settings → Sales: stages, segments, metrics, presets |
| Data entities | lead (flat) | lead (+stageEnteredAt, quantity, terminal reasons), leadActivity, visit, settings.lead* |

Net: additive capability + behavior replacement, all inside the Sales module. Nothing outside Sales changes behavior.

---

## 3. Impact Analysis (mandatory — governance strict)

Per `satuinbox.yml` impact_analysis.mandatory_for. Assessed each trigger:

| Trigger | Impacted? | Detail | Mitigation |
| ----- | ----- | ----- | ----- |
| shared_entity | **Yes (consume)** | Contact referenced via `contactId`; new contact creation uses Contact service. | Consume-only; no Contact model/schema change (FR-18). Follow existing contact-unification rules. |
| lifecycle | **Yes (new, Sales-local)** | New lead lifecycle + visit lifecycle. | Self-contained; does not alter Conversation/Ticket lifecycle. |
| state_machine | **Yes (new)** | Stage transition guard (forward/terminal/backward) + visit status machine. | Configurable stages; guard logic client+server; backward needs approval. |
| sla | **No (isolated)** | Lead aging uses local `leadSla.overdueDays`, NOT the Conversation×Ticket SLA engine. | NFR-02: must not register in SLA engine → avoids Hold/Snooze/SLA 3-way conflict (global-memory open-risk). |
| assignment | **Yes (consume)** | Lead assignee/team + PIC Unknown pool (throw/claim). | Maps to existing role model; no new role. |
| rbac | **Yes (consume)** | Delete/visit-approve/backward = Spv/Admin; claim = all sales. | No new role/permission; maps to existing Agent/Supervisor/Admin (PRD §5). |
| api_contract | **Yes (new, Sales-scoped)** | New lead/visit/settings endpoints. | New namespace; no change to existing endpoints. NFR-01 zero-perf on existing services. |
| event_contract | **No** | No new socket/queue events required for v1. | Lead/visit are request/response; no Conversation queue/socket touch. |
| report_export | **No** | Analytics/Export module untouched. | Out of scope; lead reporting (if any) is future. |
| notification | **Deferred** | Backward-approval notification deferred to v1.1. | v1 = guard+request only, no notification module change. |
| migration | **Yes** | Legacy flat lead status → new stage (by-position remap). | Behind `sales_module_v2` flag + rollback; BE validates if prod data exists (OQ-02). |
| deprecation | **Yes** | Legacy Leads module retired. | Togglable via feature flag until sign-off. |

**Blast radius: 3 consume-only integration points** — (1) auth/session+role, (2) Contact link/create, (3) shell mount. No mutation outside Sales.

---

## 4. Dependency Analysis

| Dependency | Type | Status | Risk |
| ----- | ----- | ----- | ----- |
| Auth / session + role model | Consume | Exists | Low — read-only |
| Contact service (link + create) | Consume | Exists | Medium — must honor contact-unification; new-contact path needs validation |
| App shell / SideNav mount | Integrate | Exists | Low — add menu entry only |
| Role/permission (Agent/Spv/Admin) | Consume | Exists | Low — mapping only, no new role |
| Legacy lead data | Migrate | Unknown (OQ-02) | **Medium-High** — production presence unconfirmed; mapping rule depends on it |
| SLA engine (Conversation×Ticket) | Avoid | Exists | Low if NFR-02 held; High if lead-SLA leaks into engine |
| #2970 BD Requirement Alignment | Upstream | In progress | Medium — BD alignment should close before freeze |

**Ordering:** BE data model + API (foundation) blocks all FE. Migration + feature flag gate the cutover. #2970 BD alignment is a soft upstream for requirement lock.

---

## 5. Risk Analysis

| ID | Risk | Likelihood | Impact | Mitigation |
| ----- | ----- | ----- | ----- | ----- |
| R-01 | Legacy lead data orphaned/mis-mapped on migration | Med | High | By-position remap + unmatched→first stage (FR-30); feature flag + rollback; BE dry-run on prod snapshot before cutover |
| R-02 | Lead-SLA accidentally registered in SLA engine → 3-way Hold/Snooze/SLA conflict | Low | High | NFR-02 explicit; code review gate; keep `leadSla` local to Sales namespace |
| R-03 | Perf regression on existing services from lead/visit queries | Low | High (hard req) | NFR-01; client-side board/funnel/priority; k6/perf check on new endpoints; no join into Conversation hot path |
| R-04 | Contact duplication from lead-created contacts | Med | Med | FR-18 consume Contact service rules; dedupe on save; link `contactId` |
| R-05 | Backward-approval guard bypassed (v1 guard-only, no audit) | Med | Med | v1 Spv/Admin-only action; document that audit trail is v1.1; gate terminal reversal in UI + server |
| R-06 | Quantity metric trusted while still BD-6 dummy | Med | Med | Label as prototype dummy; block quantity reporting until real capture (FR-31 note) |
| R-07 | Scope creep beyond Sales module (touching shell/role/contact) | Med | High | Change Intake scope lock; Out-of-Scope enforced at Gate B; consume-only contract |
| R-08 | PRD revised during Gate review → task breakdown churn | Med | Low | Breakdown deferred until after Freeze (this is the chosen order) |

---

## 6. Test Strategy (pre-implementation)

- **Basis:** UAT 28 scenarios (`uat/uat-prototype-sales.md`) already map to FR-01..FR-31. Traceability requirement (governance): every FR → test or documented non-testable reason.
- **Coverage focus:** transition guard (FR-11..14), visit lifecycle + bulk (FR-19..21), settings remap no-orphan (FR-30), migration (R-01), role gating (PRD §5).
- **Regression impact:** low outside Sales; verify 3 integration points (auth mount, contact link, role gating) don't break.
- **Non-functional:** perf check on new endpoints (NFR-01); confirm lead-SLA absent from SLA engine (NFR-02, R-02).
- **Format:** TC-SALES-NNN per `formats/satuinbox-manual-tsv.md`; automation candidates via Playwright bridge post-freeze.
- **Gaps / uncovered:** FR-27 (segment CRUD) + FR-29 (metric config) have no UAT scenario yet → add TCs before freeze.

---

## 7. Reviewer Gates (governance — to run before Freeze)

| Gate | Scope | Status |
| ----- | ----- | ----- |
| **Gate A** | PRD completeness + scope lock + Phase-0 brief alignment | **Pending** |
| **Gate B** | Impact/dependency/risk soundness + Out-of-Scope containment + NFR (perf, SLA isolation) | **Pending** |
| **Gate C** | Test strategy coverage + traceability (FR→test) + migration/rollback plan | **Pending** |
| **Requirement Package Freeze** | After A+B+C pass → lock PRD v1.1 → breakdown ~11 implementation tasks | **Pending** |

---

## 8. Open Items Before Freeze

| ID | Item | Owner | Blocking Freeze? | Status |
| ----- | ----- | ----- | ----- | ----- |
| OI-01 | Legacy-lead migration: explicit status→stage mapping (prod data confirmed to exist) | PM/BE | Yes | **Resolved in PRD v1.2 §10** — mapping + dry-run gate defined; BE still must supply DISTINCT prod status values to lock dictionary |
| OI-02 | Close #2970 BD Requirement Alignment | BD/PM | Soft | Open |
| OI-03 | Add TCs for FR-27, FR-29 (no UAT coverage) | QA | Yes (traceability) | **Resolved in PRD v1.2 §6.9** — TC-SALES-027a..c / 029a..d defined; full TSV suite to be generated |
| OI-04 | Lead-SLA isolation design (NFR-02 / R-02) | BE | Yes | **Resolved in PRD v1.2 NFR-02** — lead-SLA = separate local "Aging" model, not SLA-engine extension |

> Remaining hard blockers for Freeze: OI-01 (BE distinct prod status values) + OI-03 (generate full TSV TC suite). OI-04 design-locked. OI-02 soft.

---

## 9. Post-Freeze Breakdown Plan (deferred — do NOT create until Freeze passes)

Agreed granularity: **full, per PRD section**. ~11 tasks under #3727 (UI tasks may nest under #4457):

1. BE: Data model + API (lead / visit / settings) — §7, foundation, blocks FE
2. FE: Sales page — Board + Table + KPI + filter/sort — FR-01..06
3. FE: Conversion Funnel — FR-07
4. FE: Lead detail + inline-edit + timeline + comments — FR-08..10
5. FE: Transition guard (forward/terminal/backward) — FR-11..14 (P0)
6. FE: Create Lead + validation + contact autocomplete — FR-15..18
7. FE: Visit management (schedule/check-in/review/approve) — FR-19..21
8. FE: Lifecycle intelligence (aging/priority/no-plan/PIC Unknown) — FR-22..25
9. FE: Settings → Sales (stage/segment/metric config + remap) — FR-26..31
10. Migration + feature flag (`sales_module_v2`) + rollback — §10
11. QA: test suite (TC-SALES-NNN) from UAT 28 + FR traceability — §6

---

## 10. Change Log

| Date | Change | Author |
| ----- | ----- | ----- |
| 2026-11-11 | Initial Assessment Report. Decision PROCEED_WITH_CAUTION. Impact/dependency/risk analysis, test strategy, gate plan, deferred full breakdown (~11 tasks). | Analyst (Dany Christian) |
