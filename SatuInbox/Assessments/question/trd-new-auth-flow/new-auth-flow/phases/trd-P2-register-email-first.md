# TECHNICAL REQUIREMENT DOCUMENT (TRD) — PHASE P2 REGISTER EMAIL-FIRST AND NON-CUSTOM SELF-SERVE

**Artifact type**: TRD phase file (P2: owner register email-first, non-custom self-serve, email normalization migration, anti-enumeration)
**Feature**: New Auth Flow — Re-engineering Registration & Subscription (P1–P8 auth suite + S1–S6 subscription redesign)
**Phase**: P2 of 7 (PRD `P2 dari 7`). Depends on phase 00 foundation (`trd/new-auth-flow/phases/trd-00-foundation.md`) for shared decisions.
**Version**: v0.4
**Status**: Draft. NOT frozen. PRD suite is PRE-BRIEF (GOV-1, see §Open questions). Do not start implementation cards from this document until Brief → Gate A → Freeze is complete.
**Source section line range**: consolidated TRD `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.1, 1259 lines). Extracted: §6.2 (L380–469), §7.2 (L854–861), X-D10 (L291, cross-cutting table in §5), plus the §7.1 `auth` index rows (L839–852) and the P2 rows of §10/§11/§12 that the P2 sections depend on.
**Parent PRD (phase)**: [`prd/new-auth-flow/P2-new-register-email-first.md`](../../../prd/new-auth-flow/P2-new-register-email-first.md) (v0.1, Draft, 2026-10-29)
**Parent PRD (index)**: [`prd/new-auth-flow/00-index-dependency-map.md`](../../../prd/new-auth-flow/00-index-dependency-map.md) (v0.1, 2026-10-29)
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-05

> This phase TRD is codebase-grounded. "Current state" claims cite `path:line` and carry a status: **✔** verified by reading source in this pass, **◐** partially verified, **P** taken from the source TRD or PRD and not re-checked, **✖** not verified (treat as assumption). Paths are relative to repo root `C:\Workspaces\Orderfaz\AI\satuinbox`; `backend/` and `frontend/` are separate git repos.

**Revision (v0.4, 2026-11-09):** final PM batch CLOSED (docs only, human rulings 2026-11-09): OQ-13 (`businessCategory` = the PRD's 18 values + `OTHER`), OQ-20 (the gateway orchestrates `complete-registration`), OQ-12/OQ-16 (mass re-login accepted; P1 ships in its own release, consolidated §11.3 RI-6). No security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | Metadata and cross-links to 00-MASTER v0.1. No PRD content delta for P2 (PRD v0.1, 2026-10-29). F-5 (D-P2-1 vs P5-N7) still OPEN, unchanged. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |

---

## 0. Scope of this phase

In scope (P2 items from the PRD and source §6.2):

| Item | Summary | Source |
|---|---|---|
| P2-N1 (B1, P0) | `POST /auth/complete-registration`: set credentials and company after email verification | §6.2.2, §6.2.5 |
| P2-N2 (P1) | Split `RegisterDto` to email only (breaking) | §6.2.2 |
| P2-N3 (P1) | Anti-enumeration: generic response for all email-accepting public endpoints (X-D10) | §6.2.2, X-D10 |
| P2-N4 (P1) | Rate limit register and resend | §6.2.2 |
| P2-N5 (P1) | Email normalization (DTO, schema, query) and 4-step data migration | §6.2.4, §7.2 |
| P2-N6 (P1) | Token bound to pending identity | §6.2.3 |
| P2-N7 (P1) | Pending identity has no access surface; TTL auto-expire | §6.2.3 |
| P2-N8 (P2) | `businessCategory` enum (18 + OTHER) and `businessCategoryOther` | §6.2.3 |
| P2-N9 (HIGH) | Non-custom self-serve: skip `WAITING_APPROVAL` (D-P2-1) | §6.2.1, §6.2.5 |
| P2-N10 (MED) | CAPTCHA hook (wire now, enable on abuse) | §6.2.2 |
| P2-N11 (P1) | No auto-login from verification link | §6.2.1 |

Out of scope for this phase: member register flow (P3), subscribe and payment (P4), subscription gating (P5, referenced only as the next gate), custom KYB approval (P6), Lincah (P8, blocked), recovery and email change (P7).

---

## 1. Current state (verified this pass)

| Claim | Evidence | Status |
|---|---|---|
| `RegisterDto` is still the 5-field DTO (fullName, email, username, phone, password) | `apps/api-gateway/src/app/auth/dtos/register.dto.ts:23` [UNVERIFIED (not re-checked)] (class), `:31` fullName, `:48` phone | ✔ (PRD cites `register.dto.ts:25-55` [UNVERIFIED (not re-checked)]; class starts at :23, drift noted) |
| No email transform on `RegisterDto` (no trim or lowercase) | `register.dto.ts` has no `@Transform` / `toLowerCase` | ✔ |
| 48h verification token constant | `apps/auth-service/src/app/constants/base.constant.ts:7 [UNVERIFIED (not re-checked)],10` (`expiryHours = 48`, `EMAIL_TOKEN_EXPIRY_MINUTES`) | ✔ |
| Reset-password token is 30 min (must not change) | `base.constant.ts:9` [UNVERIFIED (not re-checked)] | ✔ |
| `register()` creates user and auth only, no company | `apps/auth-service/src/app/app.service.ts:153` [UNVERIFIED (not re-checked)] (PRD cite) | P (entry point confirmed; body not re-read this pass) |
| Verify clears TTL (`expiry = undefined`) | `apps/auth-service/src/app/app.service.ts:172 [UNVERIFIED (not re-checked)],177` | ✔ |
| Member token-based set-credential exists and is the pattern to adapt | `apps/auth-service/src/app/app.service.ts:187` [UNVERIFIED (not re-checked)] (`validateMemberOnboarding`). Source and PRD cite :184; the actual line is **187** (drift) | ✔ |
| Auth `expiry` TTL index (partial, `expireAfterSeconds: 0`) | `apps/auth-service/src/app/schemas/auth.schema.ts:138` [UNVERIFIED (not re-checked)] (field), `:144-149` (index) | ✔ |
| Owner onboarding set to `WAITING_APPROVAL` in both auth and session | `apps/auth-service/src/app/schemas/auth.schema.ts:103-107` [UNVERIFIED (not re-checked)], `apps/auth-service/src/app/schemas/session.schema.ts:96-100` [UNVERIFIED (not re-checked)], `apps/auth-service/src/app/app.controller.ts:504-510` [UNVERIFIED (not re-checked)] | ✔ |
| Manual admin approve endpoint | `apps/company-service/src/app/controllers/company.controller.ts` (`@Post(':id/approve')`, approve handler, throttled 5/min). PRD cites `api-gateway company.controller.ts:126` [UNVERIFIED (not re-checked)]; the gateway handler is the proxy and the company-service controller holds the approve route | ◐ |
| Inactive auth rejected at login | `apps/auth-service/src/app/strategies/local.strategy.ts:227` [UNVERIFIED (not re-checked)] (`!auth.isActive`) | ✔ |
| `!emailVerified` login rejection | Source §6.2.3 says the path "is already there". Not verified in this pass | ✖ (assumption) |
| `businessCategory` does not exist in BE | grep `businessCategory` over `apps/` and `libs/` (*.ts): 0 hits | ✔ |
| `complete-registration` / `StartEmailRegistration` do not exist | grep over `proto/` and `apps/` (*.proto, *.ts): 0 hits. `proto/auth.proto:12-33` [UNVERIFIED (not re-checked)] has `Register`, `ValidateEmailToken`, `ValidateMemberOnboarding`, `SendEmailRegister` only | ✔ |
| `RegisterCompany` RPC exists | `proto/company.proto:8` [UNVERIFIED (not re-checked)] | ✔ |
| Business licence fields optional (NIB, NPWP, NIK) | `apps/company-service/src/app/dto/register-company.dto.ts` and `apps/api-gateway/src/app/company/dto/register-company.dto.ts` (`@IsOptional`, PRD cites :15-42, source :13-60) | ◐ |

Status of `auth.proto` contract for P2: the owner email-first RPCs are **new**. Member flow must not change (P3).

---

## 2. Flow and states

### 2.1 Registration state machine (source §6.2.1, kept)

```mermaid
stateDiagram-v2
    [*] --> Requested: POST register email, always generic response
    Requested --> PendingVerified: link clicked, token bound to pending identity
    Requested --> Expired: TTL 48h elapsed
    PendingVerified --> CredentialsSet: POST complete-registration username, password, company, businessCategory
    CredentialsSet --> Approved: non-custom, D-P2-1 skip approval
    CredentialsSet --> WaitingApproval: custom, KYB path
    WaitingApproval --> Approved: admin approve
    WaitingApproval --> Rejected: admin reject
    Rejected --> WaitingApproval: resubmit KYB
    Expired --> [*]
    Approved --> [*]
```

### 2.2 Onboarding status transitions (PRD §3, code-verified states)

`OnboardingStatusEnum` (`libs/common/.../enums/index.ts:533-535` [UNVERIFIED (not re-checked)], ✔ per PRD) values: `ONBOARDING` (default, `auth.schema:103`, `session.schema:96`) → `WAITING_APPROVAL` (company created, `app.controller.ts:504-510` [UNVERIFIED (not re-checked)]) → `APPROVED` (manual admin) / `REJECTED`.

P2 change for non-custom only: `WAITING_APPROVAL` is skipped; `APPROVED` is written directly after set-credential. Both `auth` and `session` must be written consistently, because both feed the JWT and then `proxy.ts`. Custom continues through manual admin (P6).

---

## 3. API contracts (gateway HTTP, source §6.2.2)

| Method and path | Auth | Request | Response | Errors |
|---|---|---|---|---|
| `POST /auth/register` (**breaking**: email only) | Public, throttled, captcha hook | `{ email }` | `202` generic `{ message }` (X-D10) | `400` invalid email; `429` |
| `POST /auth/send-email-verification` | Public, **new** throttle 1/60s, 5/h per email | `{ email }` | `202` generic | `429` |
| `GET /auth/validate-email?token=` | Public | token | `{ valid, expiresAt }` (no auto-login, P2-N11) | `410` expired, `404` unknown |
| `POST /auth/complete-registration` | Public with single-use token | `{ token, username, password, companyName, businessCategory, businessCategoryOther? }` | `201 { userId, companyId, onboardingStatus }` | `400` weak password; `409 EXISTING_USER`; `410` token expired; `422 BUSINESS_CATEGORY_OTHER_REQUIRED` |

Proto (proposed, source §6.2.2; not yet in repo, verified absent):

```proto
// proto/auth.proto
rpc StartEmailRegistration(StartEmailRegistrationRequest) returns (common.Success);
rpc CompleteRegistration(CompleteRegistrationRequest) returns (CompleteRegistrationResponse);
```

Implementation note: any new gRPC method is proto-first. Edit `proto/auth.proto`, add the new messages, run `npm run generate-proto-types`, then implement (`.claude/rules/backend-architecture.md:64`). `ValidateEmailToken` already exists at `proto/auth.proto:18` [UNVERIFIED (not re-checked)] and may be reused or extended; the source does not decide this. Mark it as an implementer decision inside the BE-4 card, or raise it as a question.

Orchestration (F-7, open, OQ-20): `complete-registration` needs auth-service (user and credentials) and company-service (`RegisterCompany`, `proto/company.proto:8` [UNVERIFIED (not re-checked)]). **CLOSED (human ruling 2026-11-09, OQ-20): the gateway orchestrates the two gRPC calls, idempotent by `pendingIdentityId`.** (Alternative — auth-service calls company-service directly — rejected.)

---

## 4. Sequence: email-first to active (non-custom, source §6.2.5)

```mermaid
sequenceDiagram
    participant U as Owner browser
    participant GW as api-gateway
    participant AS as auth-service
    participant CS as company-service
    participant PS as people-service
    participant PY as payment-service
    U->>GW: POST register with email
    GW->>AS: StartEmailRegistration
    AS->>AS: upsert pending identity, token hash, TTL 48h
    AS-->>GW: success always
    GW-->>U: 202 generic
    U->>GW: GET validate-email with token
    GW->>AS: ValidateEmailToken
    AS-->>GW: valid, pendingIdentityId
    U->>GW: POST complete-registration
    GW->>AS: CompleteRegistration credentials
    AS->>AS: create user and auth, emailVerified, status pending
    GW->>CS: RegisterCompany ownerUserId, businessCategory
    CS->>CS: create company, owner, org
    CS-->>PS: COMPANY_REGISTERED
    CS-->>AS: COMPANY_REGISTERED
    alt non-custom
        AS->>AS: set onboarding APPROVED on auth and session
    else custom
        AS->>AS: set WAITING_APPROVAL
    end
    GW-->>U: 201, redirect to /subscription (P5-N7 gate)
```

Note: `PY` (payment-service) is a participant in the source diagram but has no interaction in the flow. Treat it as a placeholder, not a requirement of this phase.

Compensation (source §6.2.5): if `RegisterCompany` fails after credentials are created, the pending identity is marked `FAILED`. The user may retry `complete-registration` with the same token until TTL. The operation is idempotent on `pendingIdentityId`.

---

## 5. Data

### 5.1 Field additions

| Collection and field | Type | Notes | Source |
|---|---|---|---|
| `auth.registrationSource` | `'EMAIL' \| 'LINCAH'` (new) | P8 uses `LINCAH`. Index `{ registrationSource: 1 }` (§7.1) | §6.2.3 |
| `company.businessCategory` | enum: 18 values + `OTHER` | **CLOSED (OQ-13, human ruling 2026-11-09): the PRD's 18 values + `OTHER`.** PRD list: Agriculture, BioTech, Construction, Education, Energy, F&B, Healthcare, Hospitality, Insurance, Logistics, Manufacturing, Media, Real Estate, Retail, SaaS, Technology, Telecommunications, Transportation (18) | §6.2.3, PRD §4.1 |
| `company.businessCategoryOther` | string, conditional | Required when `businessCategory = OTHER` (422 otherwise) | §6.2.3 |

Pending TTL: the existing `auth.expiry` (`auth.schema.ts:138` [UNVERIFIED (not re-checked)], index `:144-149`) is reused as the pending-identity TTL (source R2-4). Pending identity must have no login surface. `local.strategy.ts:227` [UNVERIFIED (not re-checked)] already rejects `!isActive`. The source says `!emailVerified` is also rejected; **not verified** (✖).

Verification token: single use, 48h (`base.constant.ts:10` [UNVERIFIED (not re-checked)]), bound to `{ pendingIdentityId, email }` (P2-N6). Store `hash(token)`, never plaintext.

Legal fields: business licence and identification fields remain optional (`register-company.dto.ts`), so D-P2-1 does not drop required legal data (PRD §2.3).

### 5.2 Email normalization (X7 forward fix, source §6.2.4)

- DTO: `@Transform(({ value }) => value?.trim().toLowerCase())` on `RegisterDto.email` and on `RegisterMemberDto.email`. The member DTO is **P3 scope**; P2 owns the change only for the owner DTO, and the member DTO change must be coordinated with P3.
- Schema: normalize `auth.email` in `auth.repository.ts` writes and in `findByEmail`.
- Unique index: case-insensitive via collation `{ locale: 'en', strength: 2 }` on the email unique index. **Applied only after §7.2 step 4.**

---

## 6. Protected behavior

| ID | Behavior | Evidence | Regression |
|---|---|---|---|
| R2-1 | bcrypt 12 | `security.constants.ts:25` [UNVERIFIED (not re-checked)] (PRD) | Register and login tests |
| R2-2 | StrongPasswordValidator (lower, upper, digit, special; 8–128) | `strong-password.validation.ts` (PRD) | `complete-registration` weak password 400 |
| R2-3 | Verification token 48h (not 30m, which is reset) | `base.constant.ts:7-10` [UNVERIFIED (not re-checked)] ✔ | Token TTL test |
| R2-4 | Pending TTL cleanup via `expiry` and TTL index | `auth.schema.ts:144-149` [UNVERIFIED (not re-checked)] ✔ | Pending auto-delete test |
| R2-5 | Approval gate stays for custom and KYB; not removed by X1 | `app.controller.ts:504-582` [UNVERIFIED (not re-checked)] (PRD) | Custom register → `WAITING_APPROVAL` |

---

## 7. Migration: email normalization (source §7.2, P2-N5, **must run in order**)

1. Deploy normalization forward fix (§5.2).
2. Audit script (read-only): group `toLower(trim(email))`. Buckets with count > 1 are collisions.
3. Resolve collisions **manually**. No auto-merge. Check owner ceiling (P3) and company binding first.
4. Normalize existing rows, then create the case-insensitive unique index.

Prerequisite: dry-run and backup. This touches identity and carries the highest identity risk. Existing sessions and logins are affected: a one-time re-login is expected (OQ-12, OQ-P2-4).

---

## 8. Security and anti-enumeration (X-D10)

**X-D10 (source §5, cross-cutting decision, proposed for engineering lead sign-off):** all email-accepting public endpoints return the same response shape and timing bucket, regardless of whether the email exists (P2-N3). The existing-account signal is delivered **by email**, not in the HTTP response.

Applies to: `POST /auth/register`, `POST /auth/send-email-verification`, and any resend path. Timing parity must be tested (test plan T response parity, source §10 row P2-N3).

Rate limits (P2-N4): register and resend limited to 5–10 per minute per IP (PRD). Resend additionally 1 per 60s and maximum 5 per hour per email (source §6.2.2). Captcha hook (P2-N10) is wired on register and resend and enabled on abuse signal.

No auto-login from the verification link (P2-N11). Click leads to the D3 form, not to a session.

---

## 9. Frontend (phase-relevant, source §6.11 scope)

- Register screen: email only. Generic success state after submit.
- Verify landing: validate token (`GET /auth/validate-email`), then route to D3 form. No session created.
- D3 form: username, password, company name, business category (+ `businessCategoryOther` when OTHER). Submit → `POST /auth/complete-registration`.
- After success: redirect to `/subscription` (non-custom) or to the waiting-approval state (custom, P6).
- Frontend rules (`.claude/rules/frontend-*.md`): server state via TanStack React Query (no raw `useEffect` fetch); UI copy through `@satuinbox/i18n` with `en` and `id` (default `id`), no hardcoded strings; shared types in `@satuinbox/types`.
- Mobile: RegisterDto split is breaking and mobile register is affected (PRD §6.3).

---

## 10. Testing (phase-relevant, source §9.2 and §9.9)

| Area | Test |
|---|---|
| Register pipeline (test plan batch 4) | Email-only body accepted; fullName and phone rejected or ignored per contract |
| Anti-enumeration | Existing vs non-existing email: identical status, body shape, and timing bucket |
| Rate limit | Burst register and resend blocked; resend 1/60s and 5/h |
| Normalization | `User@X.com` and `user@x.com` resolve to one account |
| Token binding | Flow A token invalid in flow B |
| Pending TTL | Pending identity has no login and is auto-deleted after TTL |
| Non-custom | `complete-registration` → `APPROVED` on auth and session; no `WAITING_APPROVAL` |
| Custom | `complete-registration` → `WAITING_APPROVAL` |
| Migration | Dry-run on a copy: collision report produced; no unique index before step 4 |
| Regression | Member register unchanged (P3); onboarding gate for members |

---

## 11. Acceptance traceability (PRD §8 to this phase)

| PRD acceptance | How verified | TRD section |
|---|---|---|
| 1. Register email only; no fullName, phone, password | Contract test on `POST /auth/register` | §3 |
| 2. Existing vs non-existing email → identical response; registered address gets an email | Parity test; email content check | §3, §8 |
| 3. Click link → D3 form, not auto-login | E2E: validate-email response has no session | §3, §9 |
| 4. D3 submit → active account, company, business category stored | Integration test across auth and company services | §4, §5 |
| 5. Non-custom not in `WAITING_APPROVAL`; custom is | State test on auth and session | §2.2, §4 |
| 6. `User@X.com` == `user@x.com` | Normalization test; migration dry-run | §5.2, §7 |
| 7. Unverified pending auto-deleted after TTL | TTL test | §5.1 |
| 8. Token flow A invalid in flow B | Binding test | §5.1 |
| 9. Resend 1/60s and 5/h per email | Throttle test | §8 |

---

## 12. Open questions for this phase

These are product or policy items and remain OPEN. Their IDs are kept from the source and the PRD.

| ID | Question | Default in PRD or source | Why it matters for P2 |
|---|---|---|---|
| **OQ-13** | ~~`businessCategory`: final 18 values plus Other~~ **CLOSED (human ruling 2026-11-09): the PRD's 18 values plus `OTHER`** (list in §3 / §6.2.3) | PRD list | Schema enum and FE select |
| **OQ-20 (F-7)** | ~~Orchestrator of `complete-registration`: gateway or auth-service~~ **CLOSED (human ruling 2026-11-09): the GATEWAY orchestrates** | Gateway | Service boundary and idempotency design |
| **OQ-5 / CF-2 / F-5** | **DECIDED 2026-11-05 (D2, human): gate first.** D-P2-1 (P2-N9) ships only after P5-N7 has landed. Feature-flagged behind P5-N7. | Gate replaces approval | Closed (ship order) |
| **OQ-22a** | ~~S3 FR-302 +14 offset trigger undefined~~ **CLOSED (PM FINAL, 2026-11-06), amended 2026-11-06 (PM LOCKED):** `suspended` at +14 from due date is final; `terminated` removed; grace +14 (not +7). | S3 dunning config | Closed |
| **OQ-12 / OQ-16** | ~~Accept one-time mass re-login at release (email normalization and refresh hashing)~~ **CLOSED (human ruling 2026-11-09): YES; P1 ships in its own release, separate from gating (consolidated §11.3 RI-6)** | Yes | Release comms |
| **OQ-P2-2** | `fullName` and `phone`: dropped entirely, or asked later in settings? | Dropped from register; can be added to profile later | RegisterDto contract (PRD P2-N2) |
| **OQ-P2-3** | Custom (`isCustom`) shown on the register page, or only via P6 upgrade? | Only via P6 upgrade | Register page content and routes |
| **OQ-P2-4** | Mass re-login during email normalization migration? | Yes, once (release note) | Migration release plan |
| **GOV-1** | All auth PRDs are PRE-BRIEF; Brief → Gate A → Freeze not done (`00-index-dependency-map.md:10-18`) | Must complete before implementation | Blocks all P2 implementation cards |
| **F-7 / X1 (P2-N9)** | D-P2-1 is a behavior change touching `OnboardingStatusEnum` → session → JWT → `proxy.ts` (PRD §6.3) | Orchestrator review | Needs review before freeze |

Resolved, kept for traceability: **OQ-P2-1 (X1 / D-P2-1)** — non-custom skips approval and KYC legal (PM Dany, 2026-10-29, PRD §2.3).

Assumptions (not verified in this pass):

- `!emailVerified` login rejection path (source §6.2.3, ✖).
- `register()` body at `app.service.ts:153` [UNVERIFIED (not re-checked)] (only entry point confirmed).
- Member DTO `RegisterMemberDto.email` location (P3 owns it).

---

## 13. Handoff

### 13.1 Backend (BE-4 register, plus cross-phase items)

1. **Proto first.** Add `StartEmailRegistration` and `CompleteRegistration` to `proto/auth.proto` (current RPCs at `proto/auth.proto:12-33` [UNVERIFIED (not re-checked)]). Run `npm run generate-proto-types` before implementing. Reuse or extend `ValidateEmailToken` (`proto/auth.proto:18` [UNVERIFIED (not re-checked)]); the implementer must record the decision.
2. **Gateway.** Split `RegisterDto` (`apps/api-gateway/src/app/auth/dtos/register.dto.ts`) to `{ email }`. Add `POST /auth/send-email-verification`, `GET /auth/validate-email`, `POST /auth/complete-registration`. Throttle and captcha hook per §8.
3. **Orchestration.** Gateway calls `StartEmailRegistration` / `CompleteRegistration` on auth-service and `RegisterCompany` on company-service (`proto/company.proto:8` [UNVERIFIED (not re-checked)]). Idempotent by `pendingIdentityId`. Decided: OQ-20 CLOSED 2026-11-09 (gateway orchestrates).
4. **auth-service.** Pending identity with hashed token bound to `{ pendingIdentityId, email }`, TTL 48h reusing `auth.expiry`. `CompleteRegistration` creates user and auth with `emailVerified` and sets onboarding to `APPROVED` for non-custom or `WAITING_APPROVAL` for custom. Write both `auth` and `session` (`auth.schema.ts:103-107` [UNVERIFIED (not re-checked)], `session.schema.ts:96-100` [UNVERIFIED (not re-checked)]).
5. **company-service.** Add `businessCategory` (enum, OQ-13) and `businessCategoryOther` to the company schema and to `RegisterCompany`. Return `422 BUSINESS_CATEGORY_OTHER_REQUIRED` when OTHER has no text.
6. **Email normalization.** DTO transform, repository normalization, migration per §7 (dry-run, backup, manual collision resolution, then unique index with collation `strength: 2`). Coordinate `RegisterMemberDto` with P3.
7. **Feature flag and ship order (D2, DECIDED 2026-11-05).** D-P2-1 (non-custom APPROVED path, P2-N9) ships behind the P5 gate flag. Ship order: P5-N7 must land first, then P2-N9 is enabled. Source: source §11.1 "D-P2-1 release must be feature-flagged behind BE-5 P5-N7"; human decision D2 (task t_b624a0ec comment, 2026-11-05).
8. **Hotspot flag.** `auth.schema.ts` and `session.schema.ts` onboarding writes are shared with P1, P3, and P5. Flag before adding changes: `hotspot: backend/apps/auth-service/src/app/schemas/*.ts — onboarding status shared by P2, P5, P6`.
9. **Rules.** `.claude/rules/backend-architecture.md`, `backend-coding-patterns.md`, `backend-conventions.md`: multi-tenant queries scope to `companyId` (+ `organizationId`); no hardcoded values (constants and ConfigService); `npx nx build` after changes.

### 13.2 Frontend (FE-3 register screens)

1. Register: email-only form, generic success state (no existence leak).
2. Verify landing: `GET /auth/validate-email`, then D3 form. No auto-login.
3. D3 form: username, password, company name, business category (+ other text when OTHER). Submit to `POST /auth/complete-registration`. Use the enum from OQ-13 via `@satuinbox/types`.
4. After success: non-custom → `/subscription` (P5 gate); custom → waiting-approval screen (P6).
5. Rules: TanStack React Query for server state (no raw `useEffect` fetch); copy through `@satuinbox/i18n` (`en`, `id`); no hardcoded strings.
6. Note: `proxy.ts:406-415` [UNVERIFIED (not re-checked)] onboarding gate passes for non-custom once status is `APPROVED`. Subscription gate (P5) replaces it.

### 13.3 Shared decisions to stamp into both cards

- Endpoint names and bodies from §3 (`POST /auth/register` `{ email }`; `POST /auth/complete-registration` body).
- Enum values for `businessCategory`: the PRD's 18 values + `OTHER` (OQ-13 CLOSED 2026-11-09). Define once in `@satuinbox/types` / the BE enum; do not hardcode the list inline.
- `OnboardingStatusEnum` outcomes: non-custom → `APPROVED`; custom → `WAITING_APPROVAL`.
- Error codes: `EXISTING_USER` (409), `BUSINESS_CATEGORY_OTHER_REQUIRED` (422), token expired (410).
- Generic response shape for X-D10 (`202 { message }`).

---

## Appendix: Changes from the source TRD

- Drift corrected: `validateMemberOnboarding` at `app.service.ts:187` [UNVERIFIED (not re-checked)] (source and PRD: :184).
- Drift corrected: `RegisterDto` class at `register.dto.ts:23` [UNVERIFIED (not re-checked)], PRD cites `:25-55`.
- Added: explicit "verified absent" evidence for `complete-registration` and `businessCategory`.
- No decisions added. OQ, GOV-1, F-7, and X-D10 references are kept from the source.
