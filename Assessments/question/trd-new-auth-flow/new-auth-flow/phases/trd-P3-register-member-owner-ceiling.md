# TRD PHASE SPLIT: P3 — Member Invite + Owner-Ceiling RBAC

| Field | Value |
|---|---|
| Artifact type | TRD phase extract (docs only, no code) |
| Phase | P3 — Member invite + owner-ceiling RBAC |
| Version | v0.4 |
| Status | Draft — NOT frozen. PRD suite is PRE-BRIEF (GOV-1). Do not start implementation cards from this file until Brief → Gate A → Freeze is complete. |
| Source TRD | [`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) (v0.1, read-only) |
| Source section lines | §6.3 = lines 471–520; §8.2 RBAC matrix (RBAC rows) = lines 915–927 |
| Parent PRD | [`prd/new-auth-flow/P3-register-member-owner-ceiling.md`](../../../prd/new-auth-flow/P3-register-member-owner-ceiling.md) (v0.1, Draft — PRE-BRIEF) |
| Governance | GOV-1 applies (see §Open questions). Nothing in this phase may be implemented before Brief → Gate A → Freeze. |

> Codebase-grounded. Citations were re-checked read-only against `backend/` on 2026-11-03. When code and this document disagree, the code wins.

**Revision (v0.4, 2026-11-09):** OQ-7 CLOSED (human ruling): SUPER_ADMIN bypasses the member ceiling (P3-N4 guard design, as written). The P3-N4 bypass is now unblocked at the DECISION level — implementation still waits on GOV-1 freeze. OQ-15 (owner does not count toward the member quota; Basic quota 2 = owner + 2 members) recorded as a shared decision. Docs only; no security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.1 | 2026-11-03 | Initial phase split |
| v0.2 | 2026-11-05 | Metadata and cross-link to 00-MASTER v0.1. No PRD content delta for P3 (PRD v0.1, 2026-10-29). Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.5 | 2026-11-09 | Sales column label removed from §6 RBAC matrix (OQ-S2-1 CLOSED: SUPER_ADMIN only). Docs only. |

---

## 1. Scope and traceability

| PRD FR | Requirement (short) | Section in this file | Source TRD ref | Phase / PR |
|---|---|---|---|---|
| P3-N1 | Owner-ceiling on invite (role ⊆ owner) | §3.1, §3.3 | §6.3.1–6.3.3 | PR-1 |
| P3-N2 | Owner-ceiling on update member role | §3.2 | §6.3.2 | PR-1 |
| P3-N3 | Reconcile on owner permission drop (async) | §3.4 | §6.3.2 | PR-3 |
| P3-N4 | SUPER_ADMIN bypass | §3.1 (note), §6 | OQ-7 | PR-4 |
| P3-N5 | FE role dropdown filtered to ⊆ owner | §4 | §6.11 (cross-ref) | PR-2 |
| P3-N6 | CAPTCHA hook on invite (risk-based) | §5 | X-D11, §8.1 | MED |
| P3-N7 | Member follows tenant subscription gating | §3.5 | §6.3.4, §6.5 | P5 dependency |
| P3-N8 | Member keeps required `fullName` (existing) | §2 | §6.2.3 | Existing |

PRD §2.2 items P3-N1..N8 and PRD §2.3 (ceiling definition) are fully covered above. No PRD FR is dropped.

---

## 2. Current-state (verified as-is)

| Claim | Evidence (verified 2026-11-03) | Status |
|---|---|---|
| Gateway exposes `POST /member/invite` | `backend/apps/api-gateway/src/app/member/member.controller.ts:194` [UNVERIFIED (not re-checked)] (decorator), `:209` `inviteMember` | ✔ |
| Gateway exposes `PATCH /member/:id/roles` → `updateRoles` | `backend/apps/api-gateway/src/app/member/member.controller.ts:247` [UNVERIFIED (not re-checked)] (decorator), `:261` `updateRoles`, which calls `memberService.updateRoleMember` | ✔ (resolves source "gateway line not re-read") |
| People-service controller `inviteMember` gRPC handler | `backend/apps/people-service/src/app/controllers/member.controller.ts:172` [UNVERIFIED (not re-checked)] | ✔ (source's `:172-176` is this file, not the gateway) |
| People-service `inviteMember` service method | `backend/apps/people-service/src/app/services/member.service.ts:491` [UNVERIFIED (not re-checked)] | ✔ |
| People-service `updateRoleMember` service method | `backend/apps/people-service/src/app/services/member.service.ts:879` [UNVERIFIED (not re-checked)] | ✔ |
| `UpdateRoleMember` RPC exists in proto | `proto/people.proto:112` [UNVERIFIED (not re-checked)] | ✔ |
| `GetOwnerCeiling` / `ReactivateOrganizationMembers` RPCs | Not present in `proto/people.proto` (grep = 0 hits) | Proposed only |
| No owner-ceiling logic anywhere | grep `OWNER_CEILING|ceiling|isSubset` in `backend/apps` and `backend/libs` `*.ts` = no RBAC hits | ✔ 0% implemented |
| `OwnerInfo` has `userId`, no `permission` | `backend/apps/company-service/src/app/schemas/company.schema.ts:21-53` [UNVERIFIED (not re-checked)], owner embedded at `:150-152` | ✔ extra lookup needed |
| `RoleInfo.permission[]` + `lastSyncedAt` denormalized | `backend/apps/people-service/src/app/schemas/member.schema.ts:117-147` [UNVERIFIED (not re-checked)], `permission` `:138`, `lastSyncedAt` `:144` | ✔ |
| `ROLE_CHANGED` session invalidation reason exists | `libs/common/src/lib/enums/index.ts:1580` [UNVERIFIED (not re-checked)]; used at `backend/apps/auth-service/src/app/app.controller.ts:607` [UNVERIFIED (not re-checked)] | ✔ |
| `CreateMemberAuthRecord` RPC exists | `proto/auth.proto:21` [UNVERIFIED (not re-checked)] | ✔ |
| Role `updatePermissions` in auth-service (not gateway-exposed) | `backend/apps/auth-service/src/app/services/role.service.ts:223` [UNVERIFIED (not re-checked)]; `createDefaultRole` `:160` (seed only) | ✔ (matches PRD §0) |
| Event `role.permission.changed` | Not present in code | Proposed (new event) |

Consequence: the only active write-paths that need a ceiling guard are **invite** and **update member role**. `updatePermissions` and create-role are out of P3 scope (PRD §2.3).

---

## 3. Target design

### 3.1 Ceiling rule and invite guard (P3-N1, P3-N4)

Rule (PRD §2.3): `permission(member) ⊆ permission(owner)` at **role level**.

- Owner identity = `company.owner.userId` (X-D8). **Never** identify the owner by role code: the owner's member row has role code ADMIN, not OWNER (CF-6).
- Owner permission = `Role.permission[]` of the role held by the owner's member row, fetched from auth-service over gRPC. `OwnerInfo` does not store permission, so this is one extra lookup, cacheable (§3.6).
- Guard location: **service level** in people-service (`member.service.ts:491` [UNVERIFIED (not re-checked)] `inviteMember`), not in the controller, per backend-architecture. The gateway controller (`member.controller.ts:209` [UNVERIFIED (not re-checked)]) only proxies.
- Check runs **before** pending member creation. Any role whose permission set is not a subset of the owner's is rejected for the whole request with `OWNER_CEILING_EXCEEDED` (HTTP 403). `ROLE_NOT_ASSIGNABLE` is used for the case where the target role is not selectable at all.
- SUPER_ADMIN (`RoleTypeEnum.SUPER_ADMIN`, `role.seed.ts`) bypasses the check (P3-N4). **OQ-7 CLOSED (human ruling 2026-11-09): SUPER_ADMIN bypasses the member ceiling** (as written). Implementation still waits on the GOV-1 freeze, not on OQ-7.

Invite sequence (source §6.3.3, kept):

```mermaid
sequenceDiagram
    participant A as Owner or Admin UI
    participant GW as api-gateway
    participant PS as people-service
    participant AS as auth-service
    A->>GW: POST member invite emails, role, shift
    GW->>PS: InviteMember
    PS->>PS: load company owner, owner role permission
    PS->>PS: check role.permission subset of owner permission
    alt exceeds ceiling
        PS-->>GW: 403 OWNER_CEILING_EXCEEDED
    else within ceiling
        PS->>PS: create pending member
        PS->>AS: CreateMemberAuthRecord, email link
        PS-->>GW: 201
    end
```

Note on the sequence: the step "load owner role permission" crosses services (people-service → auth-service over gRPC for the role; owner marker from the company record). It must not be a cross-DB read (backend-architecture: each service owns its DB). See Open question P3-Q2.

### 3.2 Ceiling on role update (P3-N2)

- Entry: gateway `PATCH /member/:id/roles` (`member.controller.ts:247` [UNVERIFIED (not re-checked)], handler `updateRoles` `:261`) → people-service `updateRoleMember` (`member.service.ts:879` [UNVERIFIED (not re-checked)]) → gRPC `UpdateRoleMember` (`proto/people.proto:112` [UNVERIFIED (not re-checked)]).
- Guard identical to §3.1, applied to the **target** role before the member's `role` is changed.
- Response on violation: `OWNER_CEILING_EXCEEDED` (403). Member is not modified.

### 3.3 Invite flow (PRD §3, kept)

```mermaid
flowchart TD
    A["Owner/Admin opens Undang Member (AOFeM)"] --> B["Enter email + role + shift"]
    B --> C{"P3-N1: role subset of owner?"}
    C -->|no| D["Reject: role exceeds owner"]
    C -->|yes| E["POST /member/invite creates pending member + email"]
    E --> F["Member receives email, clicks link"]
    F --> G["Gabung Organisasi (IhgKk): full name + username? + password"]
    G --> H["POST /auth/validate-member"]
    H --> I["Member active in tenant"]
    I --> J{"Tenant subscription ACTIVE?"}
    J -->|no| K["Force /subscription (P5)"]
    J -->|yes| L["Access app per role (<= owner)"]
```

### 3.4 Reconcile on owner permission drop (P3-N3, PR-3)

- Trigger: owner's role permission set shrinks. Consumer in people-service on new event `role.permission.changed` (not yet in code).
- Async, event-driven (OQ-P3-4 default: full async; PRD recommends it).
- For each member of the company whose role is now out-of-ceiling:
  1. Strip the out-of-ceiling permissions/role (exact mechanism: open, P3-Q3).
  2. Re-sync `member.RoleInfo.permission[]` and set `lastSyncedAt` (`member.schema.ts:138 [UNVERIFIED (not re-checked)],144`). Updating `Role` alone is not enough; the denormalized copy must also be updated (PRD §4).
  3. Emit `ROLE_CHANGED` so auth-service invalidates the member's session (`app.controller.ts:607` [UNVERIFIED (not re-checked)]).
- Owner **adding** permission does not propagate to members (PRD §2.3).
- Every query in the consumer is scoped by `companyId` (and `organizationId` where applicable).

### 3.5 Member gating (P3-N7)

- Member is blocked when the owner's tenant is not ACTIVE: member is forced to `/subscription`. Gating mechanics live in §6.5 of the source TRD (P5), not here.
- Owner (`company.owner.userId`, X-D8) is excluded from `deactivateOrganizationMembers` (`member.service.ts:1378-1420` [UNVERIFIED (not re-checked)]) and from `SUBSCRIPTION_EXPIRED` emission for that user (`:1405`). Source §6.5 cites these lines; not re-verified in this phase.
- **OQ-P3-5 / OQ-23 (DECIDED 2026-11-06, PM): NO.** A never-subscribed tenant may not invite members before paying; invite requires an ACTIVE subscription (invite consumes AGENT quota via `validateMemberOnboarding` → `updateQuota`).

### 3.6 Ceiling cache

- Redis key `OWNER_CEILING:{companyId}`, TTL 1h, invalidated on `ROLE_CHANGED` (source §6.3.2).
- Purpose: keep the invite and role-update guards off the DB hot path (NFR-001, zero runtime perf cost, PRD §2.3).
- Cache is an optimization only; on miss, the guard fetches from auth-service and must give the same result.

### 3.7 Proposed proto additions (proto-first)

```proto
// proto/people.proto  (PROPOSED — not yet in repo)
rpc GetOwnerCeiling(GetOwnerCeilingRequest) returns (OwnerCeilingResponse); // internal, for FE dropdown P3-N5
rpc ReactivateOrganizationMembers(ReactivateOrganizationMembersRequest) returns (common.Success); // P5-N5
```

Process: edit `proto/people.proto` → add path to `tsconfig.base.json` if new (not needed here, file exists) → `npm run generate-proto-types` → implement. Service `build` depends on `^generate-proto-types`, so a stale proto breaks the build (backend-architecture, "Proto workflow").

Error codes: `OWNER_CEILING_EXCEEDED` (403), `ROLE_NOT_ASSIGNABLE`.

---

## 4. Frontend (P3-N5)

- Role dropdown in the Undang Member form (AOFeM) is filtered to roles ⊆ owner, using `GetOwnerCeiling` via the gateway.
- Roles above the ceiling are shown **disabled** with badge "dibatasi owner" (PRD P3-N5).
- Data fetch: TanStack React Query only. No raw `useEffect` fetching (frontend-architecture). Query key from constants (`<DOMAIN>_QUERY_KEY.*`, never a hardcoded string; frontend-coding-patterns).
- All user-facing copy (including "dibatasi owner") through next-intl; hardcoded strings fail the build (frontend-architecture).
- FE filtering is UX only. The backend guard (§3.1, §3.2) is the authority.

---

## 5. Abuse control (P3-N6)

- CAPTCHA hook on `POST /member/invite`, risk-based. Pattern reference: P2-N10 / P1-N10 (source §8.1, X-D11).
- Hook present and disabled by default; enabled on abuse signal. Threshold and provider: open (P3-Q4).

---

## 6. RBAC matrix (source §8.2 RBAC rows, kept)

| Action | Owner | Admin | Agent | Finance | SuperAdmin | Source |
|---|---|---|---|---|---|---|
| Invite / role update | per `MemberSettingPermission` + ceiling | — | — | — | — | P3 §5 |
| Session list / terminate | self only | self only | self only | self only | self only | P1 §5 |

Notes:

- The "Invite / role update" row shows the **permission** gate (`MemberSettingPermission.CREATE` for invite, `UPDATE` for role change, PRD §5) **plus** the ceiling. For Owner, the ceiling is always satisfied for its own role; ceiling constrains what it can grant.
- Admin, Agent, Finance cells are "—" in the source. They inherit whatever `MemberSettingPermission` they hold, bounded by the ceiling. Not re-specified here.
- SUPER_ADMIN bypass of the ceiling is P3-N4 / OQ-7 (**CLOSED 2026-11-09: bypasses**).
- API-key path must honor the same ceiling (PRD §6.3; source §8.1 "API-key honors ceiling (P6-N8)"). Owned by P6 for the custom-package case; P3 requires the guard to be reusable by the API-key path.

Permission table for P3 (PRD §5):

| Action | Permission | Note |
|---|---|---|
| Invite | `MemberSettingPermission.CREATE` | OQ-P3-2: split invite vs assign_role? Default: no split |
| Update role | `MemberSettingPermission.UPDATE` | + ceiling guard |
| View members | `MemberSettingPermission.READ` | |
| Delete member | `MemberSettingPermission.DELETE` | |

---

## 7. Data and migration

- No new schema. No migration (PRD §7). `company.owner.userId` is already `required` (`company.schema.ts`), so the owner marker is consistent with no backfill.
- `RoleInfo.permission[]` and `lastSyncedAt` already exist (`member.schema.ts:138 [UNVERIFIED (not re-checked)],144`). P3 writes to them; it adds no fields.

---

## 8. Non-functional requirements

| Area | Requirement |
|---|---|
| Security | Ceiling enforced server-side in people-service (§3.1, §3.2). FE filter is not a control. Privilege escalation mitigated (source §8.1). |
| Performance | NFR-001: guards read Redis cache (§3.6); no per-request DB hit in gateway. |
| Multi-tenancy | Every query scoped to `companyId` (+ `organizationId`). No unscoped query in the reconcile consumer. |
| Service boundaries | Owner role lookup and reconcile go over gRPC/RabbitMQ. No cross-service DB read. |
| Observability | Log `OWNER_CEILING_EXCEEDED` rejections with companyId, actor userId, requested role id. Do not log permission arrays containing PII (none expected). |
| Abuse | CAPTCHA hook on invite (§5). |

---

## 9. Testing (mapped to test plan, batch 3)

| Case | Covers |
|---|---|
| Invite with role ⊆ owner → 201 | P3-N1 positive |
| Invite with role > owner → 403 `OWNER_CEILING_EXCEEDED` | P3-N1 |
| Update member role to > owner → 403, member unchanged | P3-N2 |
| Owner drops permission → out-of-ceiling member stripped, `RoleInfo.permission` + `lastSyncedAt` updated, `ROLE_CHANGED` emitted | P3-N3 |
| SUPER_ADMIN assigns any role | P3-N4 (OQ-7 CLOSED 2026-11-09: SUPER_ADMIN bypasses the ceiling) |
| FE dropdown hides/disables roles > owner | P3-N5 |
| Member of expired tenant forced to `/subscription` | P3-N7 (depends on P5; OQ-P3-5 decided) |
| API-key invite path honors ceiling | §6 note, P6-N8 |

---

## 10. Acceptance traceability (PRD §8 → verification)

| PRD AC | Verified by | Status |
|---|---|---|
| 1. Invite role ⊆ owner succeeds; role > owner rejected with clear message | §9 rows 1–2 | Designed |
| 2. Role update to > owner rejected | §9 row 3 | Designed |
| 3. Owner permission drop → member auto-stripped (async) + session invalidated | §9 row 4 | Designed |
| 4. SUPER_ADMIN bypass | §9 row 5 | **CLOSED (OQ-7, 2026-11-09): bypasses** |
| 5. Invite form has shift; join form has name + username + password | Existing form (R3-1, R3-3); FE check | Existing + FE check |
| 6. Expired tenant member forced to `/subscription` | §9 row 6 | **Decided (OQ-P3-5); depends on P5** |
| 7. Role dropdown shows valid roles only | §9 row 7 | Designed |

---

## Open questions for this phase

These stay OPEN. Do not decide them in code.

| ID | Question | Default in PRD / source | Blocks |
|---|---|---|---|
| **OQ-7** | ~~SUPER_ADMIN ceiling-bypass wording~~ **CLOSED (human ruling 2026-11-09): SUPER_ADMIN bypasses the member ceiling** | Bypass (P3-N4) | P3-N4 guard |
| **OQ-23 / OQ-P3-5** | May a never-subscribed tenant invite members before paying? | **DECIDED 2026-11-06 (PM): NO.** Invite needs ACTIVE subscription (consumes AGENT quota) | P3-N7 gate (depends on P5) |
| **OQ-P3-2 (PR-5)** | Split permission `invite` vs `assign_role`? | No split until needed | Permission model |
| **OQ-P3-3** | Default shift when tenant has no shift data? | Required; block invite and direct user to create a shift | Invite form |
| **OQ-P3-4** | Reconcile: full async, or hybrid (sync role strip + async session)? | Full async (assessment recommendation) | P3-N3 design |
| **OQ-P3-1** | Member `fullName` required vs owner email-first? | RESOLVED in PRD: member keeps required fullName (P3-N8) | — (closed) |
| **GOV-1 (High, process)** | All PRDs are PRE-BRIEF; bypassed `change_intake_brief`, Gate A, and freeze (`prd/new-auth-flow/00-index-dependency-map.md:10-18`). This phase must not be implemented before Brief → Gate A → Freeze. | Freeze the TRD with the PRD reconcile | **All P3 implementation** |

Additional questions raised by this phase's verification (new, for the engineering lead):

| ID | Question |
|---|---|
| **P3-Q1** | Gate location: the PRD cites the gateway controller (`member.controller.ts:194` [UNVERIFIED (not re-checked)]) as the guard site; source §6.3.2 says service level in people-service (`member.service.ts`). This phase follows the source (service level, with gateway as proxy). Confirm. |
| **P3-Q2** | Owner role lookup path: people-service needs the owner's role permission (auth-service) and owner marker (company-service data, mirrored in people-service?). Which service owns the cached copy, and is `OWNER_CEILING` cache owned by people-service or auth-service? |
| **P3-Q3** | Reconcile strip mechanism: remove out-of-ceiling permissions from the member's role, reassign the member to a lower role, or deactivate? PRD says "strip"; exact action is undefined. |
| **P3-Q4** | CAPTCHA provider and risk threshold for P3-N6 (reuse P2-N10 pattern?). |
| **P3-Q5** | `role.permission.changed` event: payload shape and publisher (auth-service `updatePermissions` is the only current writer, `role.service.ts:223` [UNVERIFIED (not re-checked)], but it is not gateway-exposed). Confirm producer for the seeded/owner role change path. |

---

## Handoff

### For backend-engineer cards

1. Add `OWNER_CEILING_EXCEEDED` (403) and `ROLE_NOT_ASSIGNABLE` error codes.
2. Implement a ceiling guard in people-service `member.service.ts` `inviteMember` (:491) and `updateRoleMember` (:879). Guard runs before any write. Same reusable helper for the API-key path later.
3. Owner permission lookup: owner marker `company.owner.userId`; never identify owner by role code (X-D8). Permission from auth-service Role via gRPC. Cache key `OWNER_CEILING:{companyId}`, TTL 1h.
4. Proto-first: add `GetOwnerCeiling` and wire the FE dropdown. Run `npm run generate-proto-types` before build.
5. Reconcile consumer for `role.permission.changed`: scope by `companyId`, update `RoleInfo.permission[]` and `lastSyncedAt` (`member.schema.ts:138 [UNVERIFIED (not re-checked)],144`), emit `ROLE_CHANGED`.
6. SUPER_ADMIN bypass (OQ-7 CLOSED 2026-11-09: bypasses the ceiling): design is fixed; still do not implement until the GOV-1 freeze lands.
7. Do not implement anything in this phase before GOV-1 gate (Brief → Gate A → Freeze).

### For frontend-engineer cards

1. Undang Member form (AOFeM): role dropdown from `GetOwnerCeiling`. Disable roles above ceiling; badge "dibatasi owner" (i18n key, no hardcoded copy).
2. TanStack React Query for the fetch; query key from constants. No `useEffect` fetch.
3. Shift field required; block submit if no shift exists (OQ-P3-3).
4. Gabung Organisasi form (IhgKk): full name, username optional, password (P3-N8).
5. FE filtering is UX only; handle backend 403 `OWNER_CEILING_EXCEEDED` with a user-facing message.

### Shared decisions (stamp into both cards)

- Owner identity: `company.owner.userId` (X-D8). Not role code.
- Ceiling basis: role-level, `permission(member) ⊆ permission(owner)`.
- Error code: `OWNER_CEILING_EXCEEDED` (403); `ROLE_NOT_ASSIGNABLE`.
- Proto name: `GetOwnerCeiling(GetOwnerCeilingRequest) returns (OwnerCeilingResponse)`.
- Cache key: `OWNER_CEILING:{companyId}`, TTL 1h, invalidated on `ROLE_CHANGED`.
- Event name: `role.permission.changed` (new; producer to confirm, P3-Q5).
