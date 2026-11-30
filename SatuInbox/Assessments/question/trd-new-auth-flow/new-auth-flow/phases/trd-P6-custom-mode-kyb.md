# TRD — P6 Custom Mode and KYB

| Field | Value |
|---|---|
| Artifact type | TRD phase extract (Technical Requirement Document, phase slice) |
| Phase | P6 — Custom mode and KYB (PRD phase 6 of 7 in auth suite; consumes subscription model S2) |
| Version | v0.4 |
| Status | Draft — NOT frozen. PRD suite is PRE-BRIEF (GOV-1). Do not start implementation cards from this file until Brief → Gate A → Freeze is complete. |
| Source TRD | [`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) v0.1, section §6.6 (lines 686–720), with §6.7.2 and §6.7.3 referenced for the custom snapshot model |
| Parent PRD | [`prd/new-auth-flow/P6-custom-mode-kyb.md`](../../../prd/new-auth-flow/P6-custom-mode-kyb.md) (v0.1 Draft, 2026-10-29) |
| Canonical custom-package model | `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md` §7 / S2 (FR-201..207) |
| Engineering Lead | Naftal Yunior (per PRD) |
| Date (Asia/Jakarta) | 2026-11-05 |

> Codebase-grounded. Verification marks: ✔ verified against source in this pass; ◐ partially verified; P taken from the PRD or source TRD and not re-checked; ✖ not verified (treat as assumption). When code and this document disagree, the code wins.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.4 | 2026-11-09 | Sales wording removed from the provisioning RBAC note (OQ-S2-1 CLOSED 2026-11-09: SUPER_ADMIN only); base tier always a real tier (OQ-S2-3). Docs only. |
| v0.3 | 2026-11-06 | Batch-2 PM answers synced (docs only). OQ-P6-2 CLOSED: manual KYB until a need is proven; semi-automatic trigger still undefined. OQ-P6-4 CLOSED: Superadmin/system UI, manual input. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | Metadata and cross-link to 00-MASTER v0.1. P6 PRD v0.1 unchanged. §4 FE handoff links design-spec-subscription-inapp v1.3 Custom Provisioning (`b7uvTJ`). Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |

---

## 0. Scope of this phase

P6 is the upgrade flow from a subscribed tier package to a Custom package for one company. The flow runs: Contact CS gate → CS/SuperAdmin unlocks KYB → KYB form → human approval → SuperAdmin provisions a custom package that replaces the tier, plus a thin per-company feature flag and RBAC custom roles.

Locked decisions (PRD §2.3, source §11):

| ID | Decision | Consequence in this TRD |
|---|---|---|
| D-P6-1 (C-6) | Custom REPLACES the tier package | Upgrade engine reused; tier package → CANCELLED |
| D-P6-2 (R10) | Manual admin toggle for KYB (temporary) | `company.kybUnlocked` flag; no auto-approve |
| D-P6-3 (C-sa) | Hybrid: RBAC granular reuse + thin feature flag per company | `company.featureFlags` only for non-RBAC switches |

Out of scope (PRD §10): a granular per-feature flag subsystem, a new custom role editor, auto-approval of KYB, self-serve KYB without CS.

Source traceability: source §1 row "Custom mode / KYB | P6-N1..N9, R6-1..R6-8, D-P6-1..3 | §6.6 (+ §6.7 S2) | Batch 5".

---

## 1. Requirements in this phase

| ID | Requirement | Priority | Acceptance (PRD §8) | Design section |
|---|---|---|---|---|
| P6-N1 (C6-c) | "Custom mode" entry on the subscription page, ACTIVE subscription only | P2 | Button appears only when subscribed (AC-1) | §3.1 |
| P6-N2 (C6-d) | Contact CS gate; KYB locked until CS unlocks | P2 | KYB not reachable before unlock (AC-2) | §3.1 |
| P6-N3 (C6-b / R10) | `company.kybUnlocked` flag plus SuperAdmin/CS toggle (manual) | P2 | CS toggle opens KYB for that company (AC-2) | §3.2 |
| P6-N4 (C6-a / C-6) | SuperAdmin assigns a custom package to a company, REPLACING the tier | P2 | Custom replaces tier; other companies cannot access it (AC-4) | §3.4 |
| P6-N5 (C6-g) | Custom package bound to exactly one company (`ownerCompanyId`) | P2 | Other companies cannot see or access it (AC-5) | §3.3 |
| P6-N6 (C-sa) | Thin per-company feature flag for custom and non-RBAC features | P2 | Flag per company works for non-RBAC features (AC-6) | §3.2 |
| P6-N7 (C-sa) | RBAC granular reused for custom permissions (no new build) | — (reuse) | Permissions set via existing role editor, subject to owner ceiling (AC-7) | §3.5 |
| P6-N8 (C6-h / X2) | API-key path honors owner ceiling and custom flag | P2 | API-key of custom company honors ceiling and flag (AC-7) | §3.5 (source §6.5.1) |
| P6-N9 (C6-f) | REJECTED and APPROVED branches on onboarding screen (AUTH-02, P0 bug) | P0 bug-fix | REJECTED shows reason and re-submit; APPROVED redirects (AC-8) | §3.6 |

P6-N9 is a standalone bug fix (PRD §6.3). It can ship before the rest of P6.

---

## 2. Current state (verified)

| # | Capability | Status | Evidence |
|---|---|---|---|
| R6-1 | `company.owner` (OwnerInfo embedded) | ✔ REUSE | `backend/apps/company-service/src/app/schemas/company.schema.ts:149-152` [UNVERIFIED (not re-checked)] |
| R6-2 | `PackagePricing.isCustom` flag exists; `companyId` binding does NOT | ✔ GAP | `backend/apps/payment-service/src/app/schemas/package-pricing.schema.ts:72-73` [UNVERIFIED (not re-checked)]; no `ownerCompanyId`/`companyId` on the schema |
| R6-3 | Custom hidden from self-serve catalog (`isCustom: false`) | ✔ REUSE | `backend/apps/payment-service/src/app/repositories/package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)], 53` |
| R6-4 | Onboarding status enum (ONBOARDING, WAITING_APPROVAL, APPROVED, REJECTED) and KYB fields (NIB, NPWP, NIK, URLs) | ✔ REUSE | `backend/libs/common/src/lib/enums/index.ts:531-536` [UNVERIFIED (not re-checked)]; `company.schema.ts:117-147` [UNVERIFIED (not re-checked)] |
| R6-5 | Approval events `COMPANY_APPROVE` / `COMPANY_REJECTED` | ✔ REUSE | `backend/libs/common/src/lib/enums/index.ts:240` [UNVERIFIED (not re-checked)]; `backend/apps/company-service/src/app/services/company.service.ts:445` [UNVERIFIED (not re-checked)] |
| R6-6 | Only superadmin surface is `system/template-pricing` (WhatsApp Meta template rate card). No endpoint creates or assigns a subscription package | ✔ GAP → P6-N4 is net-new | PRD §2.1 R6-6 (P) |
| R6-7 | RBAC engine `updatePermissions` exists in service and repo, but the auth-service gRPC handler is wired and the gateway role controller exposes only `@Get` | ✔ PARTIAL | `backend/apps/auth-service/src/app/services/role.service.ts:223` [UNVERIFIED (not re-checked)]; `backend/apps/auth-service/src/app/controller/role.controller.ts` (`updateRolePermissions`); `backend/apps/api-gateway/src/app/role/role.controller.ts:39` [UNVERIFIED (not re-checked)] (only `@Get()`). Internal use in `backend/apps/api-gateway/src/app/privacy/privacy-policy.controller.ts:123` [UNVERIFIED (not re-checked)]. No REST expose for editing. |
| R6-8 | Upgrade engine (cancel old, carry-over, proration) | ✔ REUSE | `backend/apps/payment-service/src/app/services/subscription.service.ts:703-732` [UNVERIFIED (not re-checked)] (`handleIsPaidActivation`, carry-over and `cancelPreviousSubscription` at `:346`) |
| — | `kybUnlocked` field | ✔ 0 hits in backend and frontend | grep `kybUnlocked` returned no matches |
| — | `featureFlags` field | ✔ 0 hits | grep `featureFlags` returned no matches |
| — | `customPackageId` on company, `ProvisionCustomPackage` RPC, `CUSTOM_ALREADY_EXISTS` | ✔ 0 hits | grep over `backend/apps`, `backend/proto` returned no matches |
| — | Frontend onboarding branches | ✔ GAP (blank page) | `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx:19` [UNVERIFIED (not re-checked)] (ONBOARDING) and `:40` (WAITING_APPROVAL) only; function ends at `:43` with no return for REJECTED or APPROVED |

Conclusion: P6 is mostly net-new in fields and endpoints. Reused: onboarding and approval, `isCustom`, owner/KYB data, upgrade engine. Net-new: 3 fields (`kybUnlocked`, `featureFlags`, custom `ownerCompanyId`), 1 superadmin endpoint family, 1 role-editor expose, 1 bug fix.

---

## 3. Target design

### 3.1 Flow and entry gate (P6-N1, P6-N2)

Entry on `/subscription` for ACTIVE subscriptions only. The KYB route is not reachable until `company.kybUnlocked = true`. The CS contact step is manual. There is no self-serve unlock.

```mermaid
flowchart TD
    A["User subscribed to tier package (ACTIVE)"] --> B["Subscription page: 'Custom mode' entry (P6-N1)"]
    B --> C["Contact CS (P6-N2), manual"]
    C --> D["CS / SuperAdmin toggles company.kybUnlocked (P6-N3)"]
    D --> E["KYB form opens: NIB / NPWP / NIK, jenis usaha"]
    E --> F["Submit: onboarding status WAITING_APPROVAL"]
    F --> G{"Human approval"}
    G -->|Reject| H["REJECTED screen (P6-N9): reason + re-submit"]
    G -->|Approve| I["SuperAdmin assigns custom package for company (P6-N4)"]
    I --> J["Tier package CANCELLED; custom package REPLACES it"]
    J --> K["Per-company feature flags (P6-N6) + custom RBAC role (P6-N7)"]
```

Source for this flow: source §6.6.1; the PRD §3 flowchart is equivalent.

Gate enforcement (backend and frontend): the KYB submit endpoint must check `kybUnlocked` server-side, not only hide the UI. The frontend gate is the route-level proxy (source §6.11, `frontend/apps/omnichannel/proxy.ts`).

### 3.2 Data (P6-N3, P6-N6)

- `company.kybUnlocked: boolean`, default `false`, indexed. Only SuperAdmin or CS may write (source §8.2 RBAC matrix, row "Toggle `kybUnlocked`": SuperAdmin/CS only, source line 923). Source index line 850: `company { kybUnlocked: 1 }` for the CS queue.
- `company.featureFlags: Record<string, boolean>`, non-RBAC switches only (D-P6-3). Open shape question OQ-P6-3 (see §5).
- Both fields are new (✔ 0 hits, §2).

Multi-tenancy: all reads and writes on these fields are scoped to `companyId` (and `organizationId` where applicable) per `.claude/rules/backend-architecture.md:13`. A toggle is addressed by target company id, which is an explicit SuperAdmin or CS action, not a tenant-scoped user query.

### 3.3 Custom package binding (P6-N5)

Custom package = snapshot of a `PackagePricing` row, bound to one company. Full schema is in source §6.7.2 and §6.7.3 (the subscription S2 model). Summary:

- `ownerCompanyId: ObjectId, index, default null`. Null for catalog packages.
- Partial unique index `{ ownerCompanyId: 1 }` with `partialFilterExpression: { isCustom: true }` (EH-006, one custom snapshot per company).
- Catalog and self-serve query: `{ isCustom: false }` AND `{ $or: [{ ownerCompanyId: null }, { ownerCompanyId: <companyId> }] }` (FR-205, AC-3 in S2). Existing filter at `package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)], 53` already hides custom packages from self-serve.
- Snapshot: a custom record copies the base tier's `rulePrice[]` at provisioning time. Later catalog changes do not affect it.

Risk (PRD §6.3): a wrong company binding leaks a custom package across tenants. Ownership filter must be in the repository layer, not only the controller.

### 3.4 Provisioning (P6-N4, D-P6-1 replace)

Provisioning is net-new. The source sequence (§6.6.4) is the proposed shape:

```mermaid
sequenceDiagram
    participant SA as SuperAdmin UI
    participant GW as api-gateway
    participant PY as payment-service
    participant CS as company-service
    SA->>GW: POST system subscriptions custom, companyId, base snapshot, features
    GW->>PY: ProvisionCustomPackage, role SUPER_ADMIN
    PY->>PY: upsert custom package scoped to companyId, uniqueness per company
    PY->>PY: upgrade engine: cancel current tier, carry-over quota
    PY->>CS: set company customPackageId
    PY-->>GW: success
```

Notes for implementers:

- The gateway route, the `ProvisionCustomPackage` RPC, and the `customPackageId` company field do not exist yet (✔ 0 hits, §2). They are proposals. Any RPC change is proto-first: edit `proto/payment.proto` (and `proto/company.proto` if `customPackageId` is exchanged over gRPC), then run `npm run generate-proto-types`.
- Cross-service write is not a DB read. payment-service sets `customPackageId` on company-service through gRPC, not through a direct DB write to company's collection (`.claude/rules/backend-architecture.md`).
- Replace semantics reuse the upgrade engine at `subscription.service.ts:703-732` [UNVERIFIED (not re-checked)]. The tier subscription becomes CANCELLED with carry-over, not deleted.
- Error `CUSTOM_ALREADY_EXISTS` → update the existing custom snapshot instead of creating a duplicate (EH-006).
- RBAC for this endpoint: `RoleTypeEnum.SUPER_ADMIN` only (source §6.7.4, matches `payment.controller.ts:518-520` [UNVERIFIED (not re-checked)]). No Sales role exists or is introduced (OQ-S2-1 CLOSED 2026-11-09: SUPER_ADMIN only).
- Cutover and tier state during KYB: tier remains ACTIVE until custom is approved (PRD OQ-P6-1 default). See §5.

### 3.5 RBAC and owner ceiling (P6-N7, P6-N8)

- Custom role permissions reuse `Role.permission[]` and the `updatePermissions` engine (`role.service.ts:223` [UNVERIFIED (not re-checked)]). No new permission model.
- Gap: the gateway does not expose a REST endpoint for `updatePermissions` (only `@Get()` at `api-gateway/src/app/role/role.controller.ts:39` [UNVERIFIED (not re-checked)]). Expose one, routed through the existing gRPC handler `updateRolePermissions` (`auth-service/.../role.controller.ts`). Ceiling check applies (P3-N1, P3-N2).
- Owner ceiling applies to custom roles. SuperAdmin bypass (P3-N4) remains.
- API-key path (P6-N8) must enforce the same ceiling and the same `featureFlags` check. Design detail is in source §6.5.1 (the API-key guard).

### 3.6 REJECTED and APPROVED screen (P6-N9, P0 bug-fix)

File: `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx`. Current branches: ONBOARDING (`:19`), WAITING_APPROVAL (`:40`). Missing branches:

- REJECTED: show `company.rejectionReason` and a re-submit CTA. Note: `rejectionReason` has 0 hits in backend (grep returned no matches in `backend/apps` or `backend/libs`). The reason field must be added to the company schema and to the reject path in company-service (`company.service.ts` near `:445`) before the UI can display it. This is a backend dependency for the P0 fix.
- APPROVED: redirect to `/subscription` for a non-custom company, or to `/` for an active custom company.
- Frontend rules: all user-facing strings via next-intl keys (`en` and `id`). No hardcoded strings. No `useEffect` fetch; use React Query (`frontend-conventions.md`, `frontend-architecture.md`).
- Test: UI E2E (Playwright candidate per test plan §7).

Because the REJECTED reason is missing, FE-1 is not fully independent of BE work. Source Appendix B (line 1242) states "FE-1 is independent (bug fix)"; this pass finds a backend dependency for the REJECTED branch that the source does not mention. Flag this to the orchestrator (see §4 Handoff).

---

## 4. Handoff

> **v0.2 (2026-11-05):** the SuperAdmin Custom Provisioning screen is canvas `b7uvTJ` in `subscribtion-new/design-spec-subscription-inapp.md` v1.3 (§5, `:108`; canvas table `:54`). It is an internal admin screen, not the customer KYB flow. Backend items below are unchanged.

### Backend (payment-service, company-service, auth-service, api-gateway)

1. company-service: add `company.kybUnlocked` (boolean, default false, indexed) and `company.featureFlags` (map string to boolean). Add `company.rejectionReason` if absent, and set it on the reject path (`company.service.ts:445` [UNVERIFIED (not re-checked)] area). Only SuperAdmin or CS may write `kybUnlocked`.
2. company-service: CS/SuperAdmin endpoint to toggle `kybUnlocked` per company. Ownership and role check on the server.
3. company-service: KYB submit path must reject with an error when `kybUnlocked` is false. Reuse `register-company.dto` validation (NIB 13 digits, NIK 16, NPWP 15 optional).
4. payment-service: `package_pricing.ownerCompanyId` plus partial unique index (§3.3). Catalog queries add the owner filter at `package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)], 53`.
5. payment-service: `ProvisionCustomPackage` gRPC (proto-first, `proto/payment.proto`, then `npm run generate-proto-types`). SuperAdmin only. Reuses the upgrade engine at `subscription.service.ts:703-732` [UNVERIFIED (not re-checked)]. Returns `CUSTOM_ALREADY_EXISTS` path as update.
6. api-gateway: SuperAdmin REST route for custom provisioning (`system/subscriptions/custom`). Requires gateway-side SUPER_ADMIN guard.
7. auth-service and api-gateway: expose `updateRolePermissions` through a gateway REST endpoint with the owner ceiling check (P3). Gateway currently exposes `@Get()` only (`role.controller.ts:39` [UNVERIFIED (not re-checked)]).
8. API-key guard: honor owner ceiling and `featureFlags` (P6-N8, source §6.5.1).
9. Every query is scoped to `companyId` (and `organizationId`). Do not write cross-service DB reads.
10. Tests: unit test for the resolver and isolation (P6-N5, AC-5); integration test for replace (P6-N4) and feature flag (P6-N6); no cross-company leak test.

### Frontend (apps/omnichannel)

1. `ManageOnboardingPage.tsx`: add REJECTED branch (reason and re-submit CTA) and APPROVED branch (redirect). Blocked on `rejectionReason` being exposed in the session or onboarding payload (backend item 1). Shipping order can be: APPROVED redirect first, REJECTED after the reason field is available.
2. Subscription page: "Custom mode" entry visible only when subscription is ACTIVE (P6-N1). Read status from the session subscription claim (source §6.11, `authOption.ts`); React Query only.
3. KYB route: gated by `kybUnlocked`; show a Contact CS state while locked (P6-N2). Form uses React Hook Form and Zod with i18n error keys.
4. No hardcoded user-facing strings. Add keys to `en` and `id`.
5. Super-admin UI for custom provisioning and feature flags: out of scope for the auth UI track unless PM confirms it lives in the system console (OQ-P6-4).

### Shared decisions (stamp into both backend and frontend cards)

- Field names: `company.kybUnlocked`, `company.featureFlags`, `package_pricing.ownerCompanyId`, `company.customPackageId`, `company.rejectionReason`.
- Enum values unchanged: `OnboardingStatusEnum` ONBOARDING, WAITING_APPROVAL, APPROVED, REJECTED (`backend/libs/common/src/lib/enums/index.ts:531-536` [UNVERIFIED (not re-checked)]).
- Error codes: `CUSTOM_ALREADY_EXISTS` (EH-006), `FEATURE_NOT_ENABLED` (EH-003, from §6.7.3).
- Permission constant: `SettingPermission.MANAGE_SUBSCRIPTION` for the Custom mode entry (PRD §5).

### Dependencies

- P6 depends on P4 (subscribe, tier must exist) and P5 (gating, subscription ACTIVE as prerequisite). Both are not yet built (PRD §6.1).
- P6-N9 (REJECTED/APPROVED fix) is a standalone bug fix and can ship first (PRD §6.3). Source §6.6.3 and Appendix B list it as P0.
- P6 subscription S2 model (`ownerCompanyId`, snapshot, resolver) is defined in source §6.7. Build it as part of the same card set (source BE-6).
- Source roadmap: P6 is Batch 5 "After P4 and P5 are live" (source §4 row 5).

---

## 5. Open questions for this phase

These are product or policy items. They are listed here, not decided. Technical proposals carry their default.

| ID | Question | Default in PRD or proposal | Source ref |
|---|---|---|---|
| GOV-1 (High, process) | All auth and subscription PRDs are PRE-BRIEF. Brief, Gate A, and Freeze were bypassed (decision 2026-10-29, `prd/new-auth-flow/00-index-dependency-map.md:10-18`). Only P0 bug fixes may proceed. Everything in P6 design must wait for Freeze. | Freeze TRD with PRD reconcile | Source §11, GOV-1 |
| OQ-P6-1 | Tier package status during KYB (waiting for CS and approval) | Tier package stays ACTIVE until custom is approved | PRD §9 R9; source §11 lists it as "B2C active during KYB" (the source label uses the old B2C term that the PRD removed; the question is the same) |
| OQ-P6-2 | When does the temporary manual KYB approval (R10) evolve to semi-automatic? | **CLOSED (PM 2026-11-06):** manual until a need is proven. Semi-automatic trigger still undefined | PRD §9 |
| OQ-P6-3 | Shape of `featureFlags`: map of string to boolean, or array? | Map string to boolean | PRD §9; source §6.6.2 |
| OQ-P6-4 | Where are custom package price and quota (negotiated by CS) entered? | **CLOSED (PM 2026-11-06):** Superadmin or system UI, manual input | PRD §9 |
| OQ-P6-5 | If custom is rejected, does the tier package keep running? | Yes, tier stays active; rejection does not cut service | PRD §9 |
| OQ-P6-6 (new, from this pass) | Is a custom package applied via a REST route under `system/subscriptions/custom` acceptable, or should it go under an existing payment route? | Proposed: `system/subscriptions/custom` (source §6.6.4 names `system subscriptions custom`) | This document §3.4 |
| OQ-P6-7 (new, from this pass) | `rejectionReason` is not in the company schema today. Confirm the field is in scope for the P0 REJECTED fix (PM) and who owns the reject-reason input (CS or SuperAdmin) | Add the field; SuperAdmin reject form with reason | This document §3.6 |

Linked source ids kept: OQ-P6-1 is also listed in source §11 summary; GOV-1 applies to this whole phase.

---

## 6. Diagrams

- Flow: §3.1 (mermaid flowchart, matches PRD §3 and source §6.6.1).
- Provisioning sequence: §3.4 (mermaid sequence, source §6.6.4).
- Use case and activity diagrams for the wider auth suite are in `diagram/` (source §11 uses UC15 "Approve or reject KYB, toggle kybUnlocked"). Not duplicated here.

---

## 7. Verification and acceptance

Maps PRD §8 to test types. Full suite is source §9 and §10.

| PRD AC | Test | Level |
|---|---|---|
| AC-1 Entry only for ACTIVE | Subscription page renders entry only when status ACTIVE | UI E2E |
| AC-2 KYB locked until unlock | Route guard test; API rejects KYB submit when `kybUnlocked` false | Integration + E2E |
| AC-3 No auto-approve | Submitted KYB stays WAITING_APPROVAL with no timer or consumer that approves | Integration |
| AC-4 Approve replaces tier | Provision then check tier CANCELLED and custom ACTIVE | Integration |
| AC-5 Company isolation | Other company cannot list or fetch custom package (catalog and direct id) | Integration (isolation test) |
| AC-6 Feature flag | Set flag; non-RBAC feature responds accordingly | Integration |
| AC-7 Owner ceiling for custom roles and API key | Permission above ceiling rejected for role update and API key | Integration (P3 tests) |
| AC-8 REJECTED and APPROVED screen | UI E2E, not blank; REJECTED shows reason and re-submit | UI E2E (P0) |

Source §10 traceability rows P6-N1..N9 remain "Designed" until implementation and test.

---

## 8. Assumptions and gaps (not verified)

- ✖ `payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] (SUPER_ADMIN pattern cited in source §6.7.4) was not re-read in this pass.
- ✖ Lines for the enforcement of tier cancellation in `handleIsPaidActivation` beyond `:703-732` were not re-read.
- ◐ `company.schema.ts` KYB line numbers were checked for `owner` (149-152) and KYB fields (117-147); full schema not re-read.
- ✖ Proto messages in `proto/payment.proto` and `proto/company.proto` for custom provisioning: searched, none present; no proposed message shape was drafted in this phase.
- ✖ Frontend `proxy.ts` gate and `authOption.ts` session claim: referenced from source, not re-read here.
