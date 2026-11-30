# TRD PHASE SLICE: P7 — Account Recovery and Email Change

**Artifact type**: TRD phase slice (extracted from the consolidated TRD)
**Phase**: P7 of P1–P8 (auth suite)
**Version**: v0.6
**Status**: Draft — NOT frozen. PRD suite is PRE-BRIEF (GOV-1). Do not start implementation cards until Brief → Gate A → Freeze is complete.
**Source TRD**: [`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) (v0.1), §6.10 (lines 793–821) and the P7 rows of §9.7 (lines 971–973). Source not edited.
**Parent PRD**: [`prd/new-auth-flow/P7-account-recovery-email-change.md`](../../../prd/new-auth-flow/P7-account-recovery-email-change.md) (v0.1 PRE-BRIEF, 2026-10-29)
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-06
**Revision (v0.18 changes, 2026-11-09 — docs only):** P7 OQ-P7-2 CLOSED (PM ruling 2026-11-09): one email change per account per 24 hours, configurable as `auth.emailChange.minIntervalHours` (= 24), not hardcoded (§3.2, §4 table, §5.1). Counting point and window type are DERIVED, PM to confirm (CHANGELOG-v0.18 D-1). Docs only; GOV-1 still applies.

**Revision (v0.5, 2026-11-09):** OQ-11 (= OQ-P7-1) CLOSED (human ruling): on email change, invalidate the user's other sessions (plus notify) — consistent with OQ-P7-3/P7-4. OQ-12/OQ-16 CLOSED (mass re-login accepted; P1 ships in its own release, separate from gating — consolidated §11.3 RI-6). Docs only; no security finding closed.

**Revision (v0.4, 2026-11-09):** OQ-P7-4 CLOSED (human ruling): when the owner changes a member's email, two-way confirmation (old + new address) applies, same as changing own email. OQ-P7-5 CLOSED (human ruling): members cannot change their own email; email change stays owner-only. §3.2 scope rule, §4 OQ table and §5.3 shared decision updated. No security finding closed. Docs only.

**Revision (v0.3, 2026-11-06):** OQ-P7-3 CLOSED (PM): owner changes own email; owner can change a member's email. Replaced the earlier 'Yes, per user' wording. Member self-service email change not decided (OQ-P7-5). Scope rule added in §3.2, OQ table in §4, shared decision in §5.3. OQ-P7-4 (owner-to-member two-way confirm) still OPEN. No security finding closed.

> Codebase-grounded. Code citations were re-checked read-only in this pass. When code and this document disagree, the code wins and this file must be fixed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | Metadata and cross-link to 00-MASTER v0.1. No PRD content delta for P7 (PRD v0.1, 2026-10-29). Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.6 | 2026-11-09 | OQ-P7-2 CLOSED (PM ruling): 1 email change per account per 24 h, configurable `auth.emailChange.minIntervalHours` (§3.2, §4, §5.1). Docs only. |

---

## 0. Scope of this slice

- In scope: resend-verification throttle (P7-N3), confirm email change (P7-N1, P7-N2, P7-N4), and the as-built reset-password behavior (R7-1..R7-4), which must not regress.
- Out of scope: login (P1), register (P2), phone/OTP verification, self-service account deletion, SSO email linking (PRD §10).

---

## 1. Verified current state (as-built), P7 surface

| # | Behavior | Evidence | Status |
|---|---|---|---|
| R7-1 | Reset password: `send-link-reset-password` → `validate-reset-token` → `reset-password`. Old sessions invalidated with reason `PASSWORD_RESET`. | Gateway `backend/apps/api-gateway/src/app/auth/auth.controller.ts:416` [UNVERIFIED (not re-checked)] (send link), `:385` (validate), `:447` (reset). Auth `backend/apps/auth-service/src/app/app.controller.ts:1040-1052` [UNVERIFIED (not re-checked)] (deletes all sessions, sets reason `PASSWORD_RESET`). | ✔ verified |
| R7-2 | Resend verification `send-email-verification` (`@Public`, `@Post`) has **no `@Throttle` decorator**. | `auth.controller.ts:482-483` [UNVERIFIED (not re-checked)] (`@Public()`, `@Post('send-email-verification')`). No `@Throttle` in lines 470–520. | ✔ verified. **Corrects the source text, which cites a throttle at 483–486.** |
| R7-3 | Change password (logged-in) is behind `JwtAuthGuard`. | `auth.controller.ts:363-364` [UNVERIFIED (not re-checked)]. | ✔ verified |
| R7-4 | Reset-password TTL is 30 minutes. Do **not** change it to 48h. The 48h value is `EMAIL_TOKEN_EXPIRY_MINUTES`, used for register verification. | `backend/apps/auth-service/src/app/constants/base.constant.ts:9` [UNVERIFIED (not re-checked)] (`RESET_PASSWORD_EMAIL_TOKEN_EXPIRY_MINUTES = 30`), `:10` (`EMAIL_TOKEN_EXPIRY_MINUTES` = 48h). Used at `app.service.ts:877` [UNVERIFIED (not re-checked)] (reset) and `:597`, `:961` (register). | ✔ verified |
| R7-5 | Global default rate limit is 100 per 60 s. The inline comment `// 5 attempts per minute` on the gateway `@Throttle` lines is misleading. | `backend/libs/common/src/lib/constants/base.constant.ts:43-44` [UNVERIFIED (not re-checked)] (`DEFAULT_RATE_LIMIT_MAX = 100`, `DEFAULT_RATE_LIMIT_TTL = 60000`). Misleading comment at `auth.controller.ts:104` [UNVERIFIED (not re-checked)], `:139`, `:168`, `:229`, `:266`, `:288`, `:318`. | ✔ verified (RG-02 / R-12) |
| R7-6 | No email-change code path exists. `validateAndUpdateEmailToken` is the **register** verification, not an email change. | Grep for `email-change` / `changeEmail` in `backend/apps`, `backend/libs`, `backend/proto` returns 0 hits. `app.service.ts:172` [UNVERIFIED (not re-checked)] is `validateAndUpdateEmailToken` (register verification). | ✔ verified. Feature is **new**. |
| R7-7 | Global throttler wiring unverified. No `ThrottlerModule` or `APP_GUARD` wiring was found in `apps/api-gateway/src` (outside spec). The per-route `@Throttle` decorators may therefore be inert. | Grep for `ThrottlerModule` and `APP_GUARD` in `backend/apps` and `backend/libs` (excluding spec). | ◐ partially verified. **Assumption: throttler not enforced at runtime. Engineer must confirm before relying on any `@Throttle` (OQ-P7-A).** |

### 1.1 Reset-password flow (as-built, keep)

```mermaid
flowchart TD
    A["Lupa password"] --> B["POST /auth/send-link-reset-password"]
    B --> C["Email link (30 menit)"]
    C --> D["POST /auth/validate-reset-token"]
    D --> E{Token valid?}
    E -->|ya| F["Form password baru (StrongPassword)"]
    F --> G["POST /auth/reset-password"]
    G --> H["Sesi lama di-invalidate (PASSWORD_RESET)"]
    E -->|tidak| I["Error → kirim ulang"]
```

---

## 2. Requirements mapped to this phase

| ID | Requirement | Priority | Acceptance | Design |
|---|---|---|---|---|
| P7-N1 (E-1) | Confirm email change. Verify old email **and** new email (two-way, anti-takeover). Token single-use with expiry. | P2 | Changing email requires two-way confirmation, then the email changes. | §3.2 |
| P7-N2 (E-1) | Token bound to user id plus old/new email. A token for account A is invalid on account B. | P2 | Token from A rejected on B. | §3.2 |
| P7-N3 (E-2 / RG-02) | Resend verification throttle: 1 per 60 s and max 5 per hour per email. | P1 | Spam resend blocked. | §3.1 |
| P7-N4 (E-1) | Email change does not alter subscription or company binding. | P2 | Company and subscription remain intact. | §3.2 |
| R7-1..R7-4 | Reset-password behavior as-built (30 min TTL, single-use, sessions invalidated). | regression | No change. | §1 |

---

## 3. Design

### 3.1 Resend throttle (P7-N3, R-11, X-D11)

Target (source §6.10.1 and X-D11): `send-email-verification` throttled 1 per 60 s and 5 per hour per **normalized email**. Two layers:

1. Gateway: explicit `@Throttle` on the route. Rate key = normalized email, not IP. The default key generator is per IP, so a custom key is needed (OQ-P7-A).
2. Auth-service: Redis counter per normalized email (defense in depth), so the limit holds if the gateway layer is inactive (R7-7).

Current state: the route has **no** throttle at all (R7-2). This is a **P1 bug fix** (source §12.1).

### 3.2 Email change (P7-N1, P7-N2, P7-N4)

Sequence (proposed; RPC names are proposals, not existing contracts):

```mermaid
sequenceDiagram
    participant U as User
    participant GW as api-gateway
    participant AS as auth-service
    participant M as Mail
    U->>GW: POST change-email newEmail
    GW->>AS: RequestEmailChange, auth required
    AS->>AS: token bound to userId, oldEmail, newEmail, single use, TTL 30m
    AS->>M: confirm link to OLD email
    U->>GW: confirm old
    GW->>AS: ConfirmOldEmail
    AS->>M: confirm link to NEW email
    U->>GW: confirm new
    GW->>AS: ConfirmNewEmail
    AS->>AS: normalize, unique check, update email
    AS->>AS: invalidate other sessions (OQ-11 CLOSED yes), notify old email
```

Rules:

- **Scope (OQ-P7-3 CLOSED, PM 2026-11-06; OQ-P7-4 and OQ-P7-5 CLOSED, human ruling 2026-11-09):** the owner can change the owner's own email, and the owner can change a member's email. **When the owner changes a member's email (OQ-P7-4 CLOSED), two-way confirmation applies — confirm from BOTH the member's old address and the new address**, exactly as for the owner changing their own email. **Members cannot change their own email (OQ-P7-5 CLOSED):** email change is owner-only; there is no member self-service path.
- New email: `@IsEmail`, lowercase and trim normalized (P2-N5 / X7), checked for collision with other accounts. Use the case-insensitive collation (`CASE_INSENSITIVE_COLLATION`, `libs/common`) where applicable.
- Token: single use, TTL 30 minutes (matches the reset TTL; OQ-P7-B), bound to `userId` plus `{oldEmail, newEmail}`.
- Company binding and subscription are **not** touched (P7-N4, AC).

- **Frequency limit (OQ-P7-2 CLOSED, PM ruling 2026-11-09):** one email change per account per 24 hours (anti-abuse). Config `auth.emailChange.minIntervalHours` (= 24), read via ConfigService following the `payment.*` pattern; never hardcoded. Enforced in auth-service `RequestEmailChange`, keyed by `userId`. Counting point and window type are DERIVED, PM to confirm (CHANGELOG-v0.18 D-1). Only the auth identity email changes.
- On success: invalidate other sessions (OQ-11), notify the old email, emit `email.change.confirmed` (X-D3). Consumers idempotent (P1-N8).
- Endpoint shape: the PRD names `confirm-email-change`. The flow above is three steps. Final shape is OQ-P7-C.
- gRPC: auth-service is the gRPC server, and the gateway is HTTP-only. Any new RPC (`RequestEmailChange`, `ConfirmOldEmail`, `ConfirmNewEmail`) must be **proto-first** in `backend/proto/auth.proto`, followed by `npm run generate-proto-types` in `backend/`.
- No schema change: email already exists on auth and user (PRD §4). Token storage reuses the existing token service (`generateSecureToken`, PRD §6.1).

---

## 4. Open questions for this phase

Product and policy items stay OPEN. Engineering must not decide them.

| ID | Question | Default in PRD / source | Status |
|---|---|---|---|
| OQ-11 (= OQ-P7-1) | ~~Invalidate all other sessions on email change, or only notify?~~ **CLOSED (human ruling 2026-11-09): invalidate the user's other sessions, plus notify** (consistent with OQ-P7-3/P7-4) | Invalidate other sessions plus notify | **CLOSED** |
| OQ-P7-2 | ~~Frequency limit for email change~~ **CLOSED (PM ruling 2026-11-09): 1 email change per account per 24 h**, configurable as `auth.emailChange.minIntervalHours` (= 24), not hardcoded. Counting point and window type DERIVED, PM to confirm (CHANGELOG-v0.18 D-1) | Anti-abuse, 1 per 24 h per account | **CLOSED** |
| ~~OQ-P7-3~~ | Who may change email: owner, member, or both? | CLOSED (PM 2026-11-06): owner changes own email; owner can change a member's email | CLOSED |
| OQ-P7-4 | Owner changes a member's email: does the two-way confirmation (old + new email) still apply? | **CLOSED (human ruling 2026-11-09): YES** — confirm from BOTH the old and the new address, same as an owner changing their own email | CLOSED |
| OQ-P7-5 | Member self-service email change (member changes own email) | **CLOSED (human ruling 2026-11-09): NO** — members cannot change their own email; email change is owner-only (consistent with OQ-P7-3) | CLOSED |
| OQ-12 | ~~Accept one-time mass re-login at release (refresh hashing and email normalization)~~ **CLOSED (human ruling 2026-11-09): YES; P1 ships in its own release, separate from gating (consolidated §11.3 RI-6)** | Yes | **CLOSED** |
| OQ-16 | ~~Forced re-login accepted for refresh hashing~~ **CLOSED (human ruling 2026-11-09): YES** (P1 released separately, §11.3 RI-6) | Yes | **CLOSED** |
| GOV-1 | PRE-BRIEF bypass: all PRDs are PRE-BRIEF. Brief → Gate A → Freeze required before build. | — | OPEN (process, High) |

Engineering-side items (not product decisions):

| ID | Item | Owner |
|---|---|---|
| OQ-P7-A | Confirm whether `@nestjs/throttler` is registered at runtime (R7-7). If not, the P7-N3 fix must add real enforcement, not just decorators. Also confirm a per-email key generator is feasible. | backend engineer |
| OQ-P7-B | Email-change token TTL: PRD gives none. This TRD uses 30 min to match reset. Confirm. | Analyst / PM |
| OQ-P7-C | Final endpoint shape for email change (one endpoint or three steps). PRD names `confirm-email-change`. | Analyst / backend engineer |
| Dep | P7-N1 needs P2-N5 email normalization and its unique index (X7). Migration §7.2 must run first. | Sequencing |

---

## 5. Handoff

### 5.1 Backend (auth-service and api-gateway)

1. P7-N3 resend throttle: add explicit throttling on `send-email-verification` (`auth.controller.ts:482-483` [UNVERIFIED (not re-checked)]), keyed by normalized email, plus a Redis per-email counter in auth-service. Remove the misleading `// 5 attempts per minute` comments on touched routes. P1 bug fix; can ship independently (source §4 row 0c). Blocked only by OQ-P7-A.
2. P7-N1/N2/N4 email change: add proto messages and RPCs to `backend/proto/auth.proto` first, then run `npm run generate-proto-types`. Token bound to `userId` plus `{oldEmail, newEmail}`, single use, TTL per OQ-P7-B. Two-step confirm (old, then new). Final update applies P2-N5 normalization and a unique check. Invalidate other sessions per OQ-11. Emit `email.change.confirmed`. Frequency limit (OQ-P7-2): read `auth.emailChange.minIntervalHours` (= 24) via ConfigService and reject a second change for the same `userId` inside the window; no hardcoded 24 h.
3. Gateway: expose change-email routes (HTTP only, JWT-protected for self-service, PRD §5). Do not add a gRPC server to api-gateway.
4. Do not change `RESET_PASSWORD_EMAIL_TOKEN_EXPIRY_MINUTES` (R7-4). Do not change reset-password behavior.
5. Tests (source §9.7): P7-N1..N4 cases. Add P7-N3 throttle test (source §9.6, line 969).

### 5.2 Frontend (`frontend/`)

1. Email-change UI: confirm screens for mobile and desktop (canvas CONFIRM EMAIL CHANGE, PRD §2.2). All copy through `@satuinbox/i18n` (`en` and `id`); no hardcoded strings. Server state via TanStack React Query only; no raw `useEffect` fetching; query keys from constants.
2. Resend-verification UI: show the 60 s cooldown and the rate-limit error state (429).
3. Reset-password screens: no change (regression only).
4. Coordinate mobile and desktop release (PRD §6.3).

### 5.3 Shared decisions (stamp into both cards)

- Endpoint family: change-email route set (final shape pending OQ-P7-C).
- Event name: `email.change.confirmed` (X-D3).
- Throttle rule: 1 per 60 s and 5 per hour per normalized email (X-D11).
- Email normalization: lowercase plus trim (P2-N5).
- Token TTL: 30 minutes (pending OQ-P7-B).
- Email-change scope: owner changes own email and member email (OQ-P7-3 CLOSED). When the owner changes a member's email, two-way confirmation (old + new address) applies (OQ-P7-4 CLOSED). Members cannot change their own email — owner-only, no self-service path (OQ-P7-5 CLOSED).

---

## 6. Discrepancies found while extracting this slice

The source TRD was not edited. These are for the consolidated owner.

1. Source §6.10.1 says `@Throttle` exists on `send-email-verification` at `auth.controller.ts:483-486` [UNVERIFIED (not re-checked)]. **Code shows no throttle there** (R7-2). The PRD P7-N3 evidence agrees with the code.
2. Source §6.10.1 refers to a "Redis counter in auth-service", but no such code exists. Treat as new work.
3. File naming: `phases/README.md` plans `trd-07-recovery-email-change.md`. This file follows the card's path `trd-P7-account-recovery-email-change.md`, matching the existing P1–P3 `P`-prefix files. The README needs reconciling (Foundation FQ-00-5).
