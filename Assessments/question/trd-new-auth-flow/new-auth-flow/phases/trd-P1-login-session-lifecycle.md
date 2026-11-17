# TECHNICAL REQUIREMENT DOCUMENT (TRD), PHASE P1: LOGIN / SESSION LIFECYCLE

**Artifact type**: TRD phase extract (split from the consolidated TRD)
**Phase**: P1, Login / session lifecycle (PRD IDs P1-N1..N11, R1-1..R1-6)
**Version**: v0.5
**Status**: Draft, NOT frozen. Governance gate GOV-1 applies (see §6). Do not start implementation cards from this file until Brief → Gate A → Freeze is complete.
**Source section**: `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` lines 298-379 (§6.1), 863-868 (§7.3), 286-287 (X-D5, X-D6), plus cross-refs at 282 (X-D1), 285 (X-D4), 1098 (GOV-1), 1120-1122 (OQ-16, OQ-18)
**Source PRD**: [`prd/new-auth-flow/P1-login-session-lifecycle.md`](../../../prd/new-auth-flow/P1-login-session-lifecycle.md) (v0.1, 2026-10-29, PRE-BRIEF)
**Parent TRD**: [`trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md`](../trd-new-auth-flow-subscription-registration.md) (v0.1, consolidated; not edited by this extract)
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-05

> Codebase-grounded. Verification marks: **✔** read in source during this pass, **◐** partly verified, **✖** not verified (assumption). Paths are relative to the repo root. When code and this document disagree, the code wins.

**Revision (v0.7, 2026-11-09):** OQ-P1-2 CLOSED (PM ruling 2026-11-09): plain logout ends this device's session only; explicit logout-all (`LogoutAllSessions`, P1-N6) added. The as-built all-sessions delete is replaced for plain logout (§4.3). Release comms routed to OQ-R3 (stays OPEN). Escalated, not resolved: the `USER_LOGGED_OUT` consumer (CHANGELOG-v0.18 §8 E-1). Docs only; GOV-1 still applies. **Prev (v0.6, 2026-11-09):** OQ-P1-9 CLOSED (human ruling 2026-11-09): P1-N3 is a P0 bug fix, ahead of PRD §9 P2. GOV-1 still applies: P0 sets order only and does not authorise a build (consolidated §11.0). Docs only. **Prev (v0.5, 2026-11-09):** final PM batch CLOSED (docs only, human rulings 2026-11-09). Refresh lifetime is **24h** (OQ-1/OQ-2, `.env.example:38`): the session `expiresAt` target window, the [REV F-20] legacy-revoke/key-retirement window, and the P1-N3 test expectations are 24h, not 7d. The `CacheTTLEnum.ONE_WEEK`/`ONE_DAY` current-state and C-P1-1 unit-bug facts are code realities and unchanged. OQ-9 (shared socket consumer), OQ-11, OQ-12/OQ-16 (mass re-login accepted; P1 ships in its own release — consolidated §11.3 RI-6) and OQ-18 (30s grace window) CLOSED. No security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.1 | 2026-11-03 | Initial phase slice |
| v0.2 | 2026-11-05 | Metadata and cross-links to 00-MASTER v0.1 and master diagram. No PRD content delta for P1 (PRD v0.1, 2026-10-29). Shared decisions updated for Basic/Pro/Business naming. Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.6 | 2026-11-09 | OQ-P1-9 CLOSED (human ruling): P1-N3 is P0 (§1 row, §4.1 heading and priority bullet, §7 row, §10 item 5). PRD §9 P2 superseded. GOV-1 still applies. Docs only. |
| v0.7 | 2026-11-09 | OQ-P1-2 CLOSED (PM ruling): plain logout = this device only; `LogoutAllSessions` explicit (§4.3, §7 row, §3.1 state edges). Escalation E-1 recorded (CHANGELOG-v0.18). Docs only. |

---

## 0. Scope of this phase

Covers login, session, refresh, logout, deactivation and the socket teardown path for P1 only. Subscription gating (P5) is out of scope except where the socket consumer (X-D4) is shared.

Stated constraints:

- Shape of the JWT and session payload does not change. Only internal semantics change (PRD §4, §7).
- No new permission model. Session self-service needs no new RBAC (PRD §5).
- No change to login UI (identifier + password), no SSO, no 2FA (PRD §1.2, §10).

---

## 1. Verified current state (P1 scope)

| Claim | Status | Evidence |
|---|---|---|
| Session is stateful and revocable. Gateway checks `SESSION:{sessionId}` per request | ✔ | `apps/api-gateway/src/strategies/jwt.strategy.ts:65-72` [UNVERIFIED (not re-checked)] |
| Access TTL 15m; refresh TTL 24h in prod (`.env.example:38`), code fallback `'7d'` | ✔ | `apps/auth-service/src/app/services/jwt-token.service.ts:26-28 [UNVERIFIED (not re-checked)],46-48` (fallback `'7d'`), `backend/.env.example:38` (`JWT_REFRESH_EXPIRATION=24h`) |
| Lockout 5 attempts / 15 min | ✔ | `apps/auth-service/src/app/constants/base.constant.ts:12-14` [UNVERIFIED (not re-checked)] (`MINUTES_IN_LOGIN_LOCK = 15`, `LIMIT_LOGIN_ATTEMPTS = 5`) |
| Login gate: `lockUntil > now`, `!isActive`, `!emailVerified` | ✔ | `apps/auth-service/src/app/strategies/local.strategy.ts:222-234` [UNVERIFIED (not re-checked)] |
| Refresh validate checks only `session.isActive`. No token comparison (P1-N1 gap confirmed) | ✔ | `apps/auth-service/src/app/strategies/refresh.strategy.ts:91-97` [UNVERIFIED (not re-checked)] |
| Refresh rotation does not invalidate the old refresh token | ✔ | `app.controller.ts:195-220` [UNVERIFIED (not re-checked)]; `handleSessionUpdate` at `app.controller.ts:909-927` [UNVERIFIED (not re-checked)] |
| Refresh path sets `expiresAt = today + ONE_DAY`, comment says "One Week" (P1-N3 bug) | ✔ | `apps/auth-service/src/app/app.controller.ts:923` [UNVERIFIED (not re-checked)] |
| Login sets `expiresAt = Date.now() + CacheTTLEnum.ONE_WEEK` — **wrong unit**: `CacheTTLEnum` here is the seconds enum (imported at `app.controller.ts:3` from `@omnichannel-satuinbox-be/cache`; `ONE_WEEK = 604800`, `libs/cache/src/lib/enums/cache.enum.ts:32-33`), added to milliseconds, so login `expiresAt` is about now + 10 min. **[REV F-15] `:814` is the seconds-enum bug, not a correct line; fix per X-D1.** | ✔ | `apps/auth-service/src/app/app.controller.ts:814` (re-read in review t_7cf38a6b) |
| The `CacheTTLEnum` in `libs/common` is **milliseconds** (`ONE_WEEK = 604800000`) and is the correct source for `Date` arithmetic | ✔ | `libs/common/src/lib/enums/index.ts:1085-1086` [UNVERIFIED (not re-checked)] |
| `session.schema` `refreshToken` is plaintext `String` (P1-N4 gap) | ✔ | `apps/auth-service/src/app/schemas/session.schema.ts:41-45` [UNVERIFIED (not re-checked)] |
| Mongo TTL on `expiresAt`: `expireAfterSeconds: 2592000` | ✔ | `apps/auth-service/src/app/schemas/session.schema.ts:108-115` [UNVERIFIED (not re-checked)] |
| `DATE_NOW` module constant used in `findActiveOne` (stale after process start) | ✔ | `apps/auth-service/src/app/repositories/session.repository.ts:3 [UNVERIFIED (not re-checked)],27-30`; `libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)] (`DATE_NOW = new Date(Date.now())`) |
| Socket room `PREFIX_USER + userId` joined on connect | ✔ | `apps/api-gateway/src/websocket/services/auth.service.ts:172` [UNVERIFIED (not re-checked)] |
| Existing socket emit precedent (`server.to(userRoom)`) | ✔ | `apps/api-gateway/src/websocket/services/channel.service.ts:56 [UNVERIFIED (not re-checked)],89,123` |
| No socket-invalidation consumer exists (P1-N11 gap) | ✔ | No `disconnectSockets` in `apps/api-gateway/src/websocket/`. `deleteAllSessionsByUserId` has 6 call sites in `app.controller.ts` (176, 599, 639, 707, 745, 1042) |
| No `ListSessions` / `TerminateSession` / `LogoutAllSessions` RPC in proto | ✔ | `grep` over `backend/proto` returns none |
| No `REFRESH_REUSE` reason anywhere in code | ✔ | `grep` over `apps`, `libs` returns none |
| Refresh token shape: refresh JWT carries `sessionId`, verified with `refreshSecret` | ✔ | `jwt-token.service.ts:157-162 [UNVERIFIED (not re-checked)], 195-217` |

### 1.1 Corrections to the parent TRD (for the P1 slice)

| ID | Parent TRD says | Code shows | Action |
|---|---|---|---|
| **C-P1-1** (new) | §6.1.1 row "Keep Redis TTL as is. Already correct" (`session.service.ts:255` [UNVERIFIED (not re-checked)]) | `session.service.ts:250-256` [UNVERIFIED (not re-checked)] (`handleSetCacheSession`) calls `cacheService.set(key, value, CacheTTLEnum.ONE_WEEK)`. `set` expects **seconds** and forwards to Redis `EX` unchanged (`libs/cache/src/lib/services/redis-cache.service.ts:94-108` [UNVERIFIED (not re-checked)]). `ONE_WEEK` is ms (`604800000`), so the key TTL is about 19 years. The `CacheService` wrapper that multiplies by 1000 (`libs/cache/src/lib/services/cache.service.ts:79-88` [UNVERIFIED (not re-checked)]) is not the bound provider. `CACHE_STORE` resolves to `RedisCacheService` (`libs/cache/src/lib/cache.module.ts:97-101` [UNVERIFIED (not re-checked)]). | **Not "already correct".** Treat as a P0/P1 bug to fix in the same session batch. Fix: pass seconds (`CacheTTLEnum.ONE_WEEK / 1000`) or a seconds constant, and audit the other `CacheTTLEnum` callers in `session.service.ts` (lines 161, 201, 231, 255, 339). Runtime behavior with the real Redis not run. Confirm with `TTL SESSION:{sid}` in a dev Redis. |
| **C-P1-2** | §6.1.1 "Fix `expiresAt` unit (X-D1) at `:814`, `:923`" | **[REV F-15] Corrected (v0.3).** Both lines are wrong. `:814` (login) is `Date.now() + CacheTTLEnum.ONE_WEEK` and `:923` (refresh) is `today + CacheTTLEnum.ONE_DAY`, both using the **seconds** enum from `libs/cache` (`app.controller.ts:3`, `cache.enum.ts:32-33`) added to milliseconds. Login `expiresAt` is about now + 10 min and refresh about now + 86 s. The earlier text in this row ("`:814` is correct") was wrong. | **Fix both lines** (X-D1): use millisecond arithmetic (`libs/common` enum or an explicit `7 * 24 * 60 * 60 * 1000`), and fix the `// One Week` comment at `:923`. A fix at `:923` alone leaves login sessions with a 10-minute `expiresAt`. |
| **C-P1-3** | §6.1.1 "Hash refresh (X-D5) `session.schema.ts:45` [UNVERIFIED (not re-checked)]" | Line 45 is confirmed. | Keep. |
| **C-P1-4** | §6.1.1 "Reuse detection `refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)]" | Confirmed, but the file lives in `apps/auth-service/src/app/strategies/`, not api-gateway. The check is `!session.isActive` at lines 94-97. | Keep. Path clarified. |

---

## 2. Requirements in scope (PRD IDs mapped)

| PRD ID | Requirement (short) | Priority | TRD section |
|---|---|---|---|
| P1-N1 (L-1) | Refresh reuse detection: mismatch → revoke all user sessions | P1 | §4.2 (X-D6) |
| P1-N2 (L-2) | FE re-validates session on bootstrap via `GET /me` | P1 | §4.6 |
| P1-N3 (L-3) | Refresh does not shorten session (`ONE_DAY` → `ONE_WEEK`) | **P0** (OQ-P1-9 CLOSED 2026-11-09; supersedes PRD §9 P2) | §4.1 |
| P1-N4 (L-4) | Refresh token stored as hash | P2 | §4.2 (X-D5), §5 |
| P1-N5 (L-5) | `deactivateUser` sets reason `USER_DEACTIVATED` | P3 | §4.5 |
| P1-N6 (L-8/X4) | Session list, remote-terminate, logout-this-device vs logout-all | MED | §4.3 |
| P1-N7 (L-9/X3) | Self-deactivate blocks login (separate from subscription expiry) | HIGH | §4.5 |
| P1-N8 (L-10) | `USER_DEACTIVATED` consumer idempotent + reconcile on lost event | P3 | §4.5 |
| P1-N9 (L-7) | Idle and absolute timeout enforced server-side | P3 | §4.4 (OQ-P1-1 decided: idle 30 m / absolute 8 h) |
| P1-N10 (A-12) | Lockout DoS mitigation. Forgot-password stays usable while locked | MED | §4.7 |
| P1-N11 (gap WS) | Socket disconnect on session invalidation (shared with P5-N10) | HIGH | §4.3, X-D4 |
| R1-1..R1-6 | Protected as-built behavior (see §4.8) | — | §4.8 |

Every ID above must land in the Section 10 acceptance matrix of the parent TRD (P1-N1..N11 rows at parent lines 990-1000). Nothing here is dropped.

---

## 3. Lifecycle and sequences

### 3.1 Session state machine

Kept from the source (§6.1.4). Edge label "logout all, or force logout with reason" is a combined edge. PRD §3 splits it into two edges. Both are shown below.

```mermaid
stateDiagram-v2
    [*] --> Anonymous
    Anonymous --> Authenticated: login OK, isActive and emailVerified and not locked
    Anonymous --> Locked: 5 failed attempts, 15 min lock
    Locked --> Anonymous: lock elapsed
    Authenticated --> Refreshing: access token expired
    Refreshing --> Authenticated: refresh valid and hash matches
    Refreshing --> Anonymous: refresh invalid or session inactive
    Refreshing --> RevokedAll: hash mismatch on active session, reuse detected
    RevokedAll --> Anonymous: all sessions terminated, reason REFRESH_REUSE
    Authenticated --> Anonymous: logout this device
    Authenticated --> Anonymous: logout all (explicit)
    Authenticated --> Anonymous: force logout with reason
    Authenticated --> Deactivated: self deactivate, isActive false, login blocked
    Deactivated --> Authenticated: reactivated by user or admin
```

### 3.2 Refresh with reuse detection and socket teardown

Kept from the source (§6.1.5). Note the sequence assumes the grace window from X-D6 (OQ-18) is part of the match step. The diagram does not show it. See §4.2.

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant GW as api-gateway
    participant AS as auth-service
    participant R as Redis
    participant MQ as RabbitMQ
    participant WS as WS gateway consumer
    FE->>GW: POST refresh-token with refresh JWT
    GW->>AS: RefreshToken gRPC
    AS->>AS: verify JWT and load session
    alt hash matches active session
        AS->>AS: rotate pair, store new hash, expiresAt now plus 24h
        AS->>R: set SESSION with ONE_WEEK seconds
        AS-->>GW: new token pair
    else hash mismatch on active session
        AS->>AS: deactivate all user sessions reason REFRESH_REUSE
        AS->>R: delete SESSION keys, set SESSION_INVALIDATED
        AS->>MQ: emit session.terminated
        MQ->>WS: consume
        WS->>WS: disconnectSockets on user room
        AS-->>GW: 401 SESSION_EXPIRED
    end
```

Note on the diagram: "set SESSION with ONE_WEEK seconds" depends on fixing C-P1-1. Today the code writes a ~19-year TTL.

---

## 4. Detailed design

### 4.1 P1-N3: session expiry on login and refresh (P0 bug fix, OQ-P1-9 CLOSED)

- **Priority (OQ-P1-9 CLOSED 2026-11-09): P0.** Login sets `expiresAt` to about now + 10 min (604 800 read as ms) and refresh to about now + 86 s (86 400 read as ms), instead of 7d and 1d. Sessions are effectively broken today, so this is not a P2 cosmetic item. GOV-1 still applies: P0 sets order only and is not authorisation to start coding.
- **[REV F-15]** Fix **both** `backend/apps/auth-service/src/app/app.controller.ts:814` (login, `Date.now() + CacheTTLEnum.ONE_WEEK`) and `:923` (refresh, `today + CacheTTLEnum.ONE_DAY`, comment says "One Week"). Both add a seconds-enum value to milliseconds. Use millisecond arithmetic for both, with the refresh-lifetime window (**24h** in prod per OQ-1/OQ-2, `.env.example:38`), and correct the `// One Week` comment. Do not change only `:923`.
- Use `new Date()` per call, not the `DATE_NOW` module constant. Applies to `session.repository.ts:27-30` [UNVERIFIED (not re-checked)] (`findActiveOne`). Source X-D1 says the same.
- Test: unit test that `expiresAt` after **login** and after **refresh** each equal `now + <refresh lifetime (24h in prod)>` in milliseconds ([REV F-15]; regression for C-2 and C-3, parent test P1-N3).
- Severity: P0 (see Priority bullet above). The earlier "logged out roughly every 24h" wording (PRD §9 note) described R-3 before C-2 corrected it. Fix is small, impact high.

### 4.2 P1-N1 + P1-N4 + X-D5 + X-D6: refresh token hashing and reuse detection

Design (source X-D5, X-D6, refined):

- Store `session.refreshTokenHash = HMAC-SHA256(serverSecret, refreshToken)`. Use a keyed HMAC (not bare SHA-256). The secret is read via `ConfigService` (never hardcoded, never committed). Secret name is an open item (§7, OQ-P1-4).
- Field is indexed and unique among active sessions. It replaces `session.refreshToken` after migration (§5).
- `refresh.strategy.ts` `validate()`: after the JWT verify and session load (lines 91-94), compare `HMAC(incoming)` with `session.refreshTokenHash` **before** the `isActive` check (lines 95-97).
  - Match → continue.
  - Mismatch and session is active → reuse. Revoke all user sessions (`revokeAllUserSessions`, reason `REFRESH_REUSE`), write `SESSION_INVALIDATED:{userId}`, emit `session.terminated`, return 401 `SESSION_EXPIRED`.
  - Mismatch and session is inactive → 401 `SESSION_EXPIRED` (existing behavior).
- Grace window (OQ-18): multi-tab refresh can present the previous token. Keep the previous hash (`refreshTokenPrevHash`) with `prevHashExpiresAt = now + N s`. Match against prev within that window → accept and rotate, do not revoke. N = **30 s** (OQ-18 CLOSED, human ruling 2026-11-09). Do not ship the reuse revoke without this window, or multi-tab users get logged out (R-REUSE).
- Access-token behavior is unchanged. The JWT shape is unchanged (PRD §7).

Verified constraint: `handleSessionUpdate` (`app.controller.ts:917` [UNVERIFIED (not re-checked)]) calls `jwtTokenService.updateTokenPair`, and the refresh JWT returned to the client is the same signed value that must be hashed. The hash must be computed from the returned token string, not from the session id.

### 4.3 P1-N6 + P1-N11: session management and socket teardown

Proto (proposed; proto-first, then `npm run generate-proto-types`, per `.claude/rules/backend-architecture.md`):

```proto
// proto/auth.proto (additions)
rpc ListSessions(ListSessionsRequest) returns (ListSessionsResponse);
rpc TerminateSession(TerminateSessionRequest) returns (common.Success);
rpc LogoutAllSessions(LogoutAllSessionsRequest) returns (common.Success);
```

- `ListSessions` fields: `sessionId, deviceInfo, location, lastActivity, isCurrent`. Source says these exist on `session.schema`. ◐ Not field-verified. Confirm before implementation. (`session.schema.ts` shows `ipAddress, userAgent, deviceId, deviceInfo, location`, lines 53-106; field-level confirmation for `location` and `deviceInfo` is still open.)
- Gateway routes under `auth.controller.ts`. Self-service: scope to the calling `userId`, no new permission. Every query scoped to the caller (multi-tenancy rule).
- `TerminateSession` on another device: delete the session record and cache, then emit `session.terminated` with `sessionId` and `userId`.
- **Logout this device (P1-N6, OQ-P1-2 CLOSED 2026-11-09, PM):** plain `Logout` ends **this device's session only**. Scope the delete to the `sessionId` from the access token, not `deleteAllSessionsByUserId`. Changes: `LogoutRequest` (`backend/proto/auth.proto:135-137`) gains `string sessionId`; gateway `auth.controller.ts:348-353` reads `sessionId` from the token (`jwt.strategy.ts` `validate()` does not currently return it, `:85-90`). The as-built all-sessions delete at `apps/auth-service/src/app/app.controller.ts:175-177` is replaced. The `USER_LOGGED_OUT` emit (`app.controller.ts:178`) is unchanged in this file; its consumer behaviour is escalated (CHANGELOG-v0.18 §8 E-1). **Security impact (must ship with the change):** a user who logs out on a shared device no longer ends sessions on other devices. The explicit `LogoutAllSessions` is the only self-service way to do that. Release note required (routed to OQ-R3). See CHANGELOG-v0.18 §3.
- `LogoutAllSessions` ("log out everywhere") is the explicit all-sessions action (OQ-P1-2).
- Socket consumer (X-D4, shared with P5-N10): new file `apps/api-gateway/src/websocket/controllers/session-invalidation.controller.ts`, with `@MessagePattern` on `session.terminated`, `user.deactivated`, `subscription.expired`. Calls `server.in(SocketEventEnum.PREFIX_USER + userId).disconnectSockets(true)`. This follows the precedent in `channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)]. One implementation serves P1 and P5. **OQ-9 CLOSED (2026-11-09): one shared consumer, not split**; the owning service is named on the P1/P5 FR card (this TRD places the file in api-gateway). Do not build it twice.
- Gateway is HTTP-only (`backend-architecture.md`). The consumer is an RMQ listener, not a gRPC server, so it fits the rule. Confirm the controller is wired as a RabbitMQ microservice handler, not an HTTP route.

### 4.4 P1-N9: idle and absolute timeout

- OQ-P1-1 DECIDED 2026-11-06 (PM): idle 30 m, absolute 8 h. Numbers are fixed.
- Enforcement point: `session.service.ts` (`lastActivity` exists, `session.schema.ts:102-106` [UNVERIFIED (not re-checked)]) and `jwt.strategy.ts` (gateway). Design choice (server-side check on every request vs. cache sweep) is open.
- Implementation remains subject to GOV-1 (Brief → Gate A → Freeze).

### 4.5 P1-N5, P1-N7, P1-N8: deactivation semantics

- `deactivateUser` sets `reason = USER_DEACTIVATED` (P1-N5), propagated over RMQ (R1-6, `app.controller.ts:741` [UNVERIFIED (not re-checked)]). FE shows the reason toast (R1-5).
- Self-deactivate (`PATCH /auth/deactivate`, `auth.controller.ts`, mobile path noted in PRD §6.3) keeps `isActive=false`, which blocks login (P1-N7). It is a separate path from subscription-expired (P5). Both paths share `deactivateAuthByUserId`. P1-N7 and X3 must ship together with P5. Do not change P1 first.
- `USER_DEACTIVATED` consumer must be idempotent (P1-N8, X-D3) and detect a missing event by reconciling against the source of truth.

### 4.6 P1-N2: FE bootstrap re-validation

- On app load, call `GET /me` (existing endpoint) and gate the shell render on the result. On 401 → sign out. Requirement lives in the frontend card. Frontend-side data fetching must follow `.claude/rules/frontend-*.md` (no `useEffect` fetch). Detailed FE design is outside this extract. See §8 (FE handoff).

### 4.7 P1-N10: lockout DoS

- Lockout is at `local.strategy.ts:222-234` [UNVERIFIED (not re-checked)] and constants at `base.constant.ts:12-14` [UNVERIFIED (not re-checked)].
- Add CAPTCHA or backoff after N failures (the CAPTCHA hook pattern is P2-N10).
- Forgot-password must not be blocked by lockout. Test: locked account can still request reset.

### 4.8 Protected behavior (must not break)

R1-1 (stateful revocable session), R1-3 (5 attempts / 15 min), R1-4 (login gate), R1-5 (reason enum toast), R1-6 (`USER_DEACTIVATED` propagation). Regression tests come from the parent §9.1.

---

## 5. Data and migration

### 5.1 Schema

- `session.refreshToken` → `session.refreshTokenHash` (indexed, unique among active sessions). Optional `refreshTokenPrevHash` + `prevHashExpiresAt` for the grace window (OQ-18).
- `session.expiresAt` stored value stays `now + ttlMs`. Existing docs keep wrong values until the Mongo TTL cleans them (`session.schema.ts:108-115` [UNVERIFIED (not re-checked)]).
- Every `@Prop` keeps an explicit `type` (`backend-conventions.md`).

### 5.2 Refresh-token hashing migration (§7.3, P1-N4)

Source steps, kept as written:

1. Deploy dual-read: accept a plaintext match during the window, and write the hash.
2. Plaintext sessions expire naturally, or are force-logged-out at release (OQ-16 CLOSED 2026-11-09: forced re-login accepted; this is the separate P1 release, consolidated §11.3 RI-6).
3. Remove the plaintext field after the window.
4. **[REV F-20]** Store a key id with each hash (`session.refreshTokenKeyId`, new) so `serverSecret` can rotate without a mass logout. Legacy sessions have no hash, so reuse detection (X-D6) is **off** for them during the bounded window and they are force-revoked when the window ends (**24h**, the refresh lifetime per OQ-1/OQ-2, `.env.example:38`). Full rule in consolidated §7.3.
5. Document as a release impact (OQ-12, PRD §4).

Refinements from this pass:

- Dual-read is a security trade-off. While the plaintext field exists, a DB dump still yields usable tokens. The window should be as short as release allows. Open: window length (OQ-P1-5).
- Force-logout at release is the simpler and safer option (PRD default). Dual-read only earns its complexity if the release team refuses a mass re-login.
- Pre-req: DB backup before step 3.

### 5.3 Session TTL in Redis (C-P1-1)

No data migration. Redis keys expire on deploy only if the key TTL is fixed. Existing `SESSION:*` keys carry the wrong (~19-year) TTL until they are deleted or the session is logged out. Decide whether a one-time key sweep is part of the release (OQ-P1-6).

---

## 6. Governance

**GOV-1 (High, process)**: All 7 auth PRDs and 6 subscription sub-PRDs are PRE-BRIEF. The PM bypassed `change_intake_brief`, `reviewer_gates` (Gate A), and `requirement_package_freeze` (`prd/new-auth-flow/00-index-dependency-map.md:10-18`, decision 2026-10-29). P0 money fixes may proceed as bug fixes. Everything else in this file is design and **must not** be implemented before Brief → Gate A → Freeze. Risk: requirements change after freeze and this file goes stale. Mitigation: freeze the TRD version with the PRD reconcile.

P1 status under GOV-1: C-P1-1 (Redis TTL) and P1-N3 (`ONE_DAY`) are bug fixes on current behavior. They may be proposed as a bug-fix card, but the Gate A decision on the PM side still applies. Everything else (N1, N4, N6, N11, N2, N5, N7, N8, N9, N10) is design-only until freeze.

---

## 7. Open questions for this phase

| ID | Question | Why it matters | Default in PRD / TRD | Status |
|---|---|---|---|---|
| **GOV-1** | PRE-BRIEF bypass (see §6) | Blocks all non-bug-fix implementation | Freeze before build | OPEN |
| **OQ-P1-1** | Idle timeout (15m or 30m) and absolute timeout (4h or 8h) | Blocked P1-N9 (now unblocked) | idle 30m, absolute 8h | **CLOSED (v0.4, 2026-11-06, PM): idle 30m, absolute 8h LOCKED** |
| **OQ-P1-2** | ~~Default logout = this device only (change from as-built "delete all")?~~ **CLOSED (PM ruling 2026-11-09): plain logout ends THIS device's session only.** Explicit `LogoutAllSessions` ('log out everywhere') is added (P1-N6). Behaviour change: release note required, routed to OQ-R3. Security impact of session-scope change stated in CHANGELOG-v0.18 §3. Escalated, not resolved: `USER_LOGGED_OUT` consumer (CHANGELOG-v0.18 §8 E-1). | Changes behavior of logout and the security posture on shared or lost devices (P1-N6) | **This device only (CLOSED)** |
| **OQ-P1-3** | ~~Accept one-time mass re-login at release from refresh hashing~~ **CLOSED (human ruling 2026-11-09): YES; and P1 ships in its own release, separate from gating (consolidated §11.3 RI-6)** | Release comms | Yes (= OQ-16, OQ-12) | **CLOSED** |
| **OQ-16** | ~~Forced re-login acceptable for refresh hashing~~ **CLOSED (human ruling 2026-11-09): YES** (P1 released separately, §11.3 RI-6) | Release | Yes | **CLOSED** |
| **OQ-12** | ~~Accept one-time mass re-login at release (refresh hashing and email normalization)~~ **CLOSED (human ruling 2026-11-09): YES; P1 ships in its own release, separate from gating (consolidated §11.3 RI-6)** | Release comms | Yes | **CLOSED** |
| **OQ-18** | ~~Refresh reuse grace window for multi-tab (X-D6), e.g. 10-30 s~~ **CLOSED (human ruling 2026-11-09): 30 seconds** | False-positive revoke (R-REUSE) | 30s | **CLOSED** |
| **OQ-9** | ~~Single socket-disconnect owner for P1 and P5 (X-D4)~~ **CLOSED (human ruling 2026-11-09): ONE shared consumer for both P1 and P5** | Avoid double build | Shared, one consumer | **CLOSED** (decision: shared, not split; the owning service is named on the P1/P5 FR card) |
| **OQ-11** | ~~Invalidate other sessions on email change (P7)~~ **CLOSED (human ruling 2026-11-09): YES** | Security default | Yes | **CLOSED** |
| **OQ-P1-4** | Name and source of the HMAC server secret for refresh hashing (X-D5). Must come from env via `ConfigService`, never committed. | Config and deploy | Not specified | OPEN (new, engineering) |
| **OQ-P1-5** | Length of dual-read window in §5.2 (if used) | Security exposure window | Not specified | OPEN (new, engineering/product) |
| **OQ-P1-6** | One-time sweep of `SESSION:*` keys with the wrong TTL at release (C-P1-1)? | Release | Not specified | OPEN (new, engineering) |
| **OQ-P1-7** | `ListSessions` fields `location` and `deviceInfo` exist as described on `session.schema` (◐ not field-verified) | Proto contract | Assumed | ASSUMED, verify before impl |
| **OQ-P1-9** | Priority of P1-N3 (`expiresAt` unit bug): PRD §9 says P2; this TRD said "bug fix P0" | Release order; the bug is live in production (C-2, C-P1-1) | PRD §9 P2 | **CLOSED (human ruling 2026-11-09): P0 bug fix.** The TRD framing wins over PRD §9. Login `expiresAt` is about now + 10 min and refresh about now + 86 s, instead of 7d and 1d. **GOV-1 still applies:** P0 does not authorise a build. |
| **OQ-P1-8** | Whether P1-N2 `GET /me` on bootstrap is the right gate, given that the FE currently checks differently. Not code-verified. | FE design | PRD | ✖ NOT VERIFIED |

No product or policy decision was made in this file beyond the OQ-P1-2 ruling (2026-11-09). OQ-P1-1 was decided by PM on 2026-11-06 (idle 30m, absolute 8h).

---

## 8. Handoff

### 8.1 Shared decisions (stamp into backend and frontend cards)

1. Session source of truth: Redis `SESSION:{sid}`. JWT carries `sid`, `sub`, `companyId`, `organizationId`, `role`. JWT shape does not change in P1.
2. Events: `session.terminated` (new), `user.deactivated` (existing, idempotent consumer). Consumer for socket teardown is shared with P5 (X-D4, OQ-9).
3. Error codes: `SESSION_EXPIRED` (existing), `REFRESH_REUSE` (new reason; not an HTTP error code, only the session `reason`). Confirm exact enum names in `libs/common` before use.
4. Refresh token at rest is HMAC-SHA256 with a server secret (X-D5). The secret is env only.
5. Email normalization (lowercase, trimmed) is a cross-phase shared decision (parent Appendix B, item 1). Not P1-specific.

### 8.2 Backend cards (auth-service and api-gateway), all blocked on GOV-1 except the two bug fixes

- **BE-P1-a (bug fix, may proceed as bug fix)**: `app.controller.ts:814` (login) **and** `:923` (refresh), seconds-enum added to ms ([REV F-15]); the refresh-lifetime millisecond window at both (**24h** in prod, OQ-1/OQ-2). Unit test for `expiresAt` on login and on refresh.
- **BE-P1-b (bug fix, may proceed as bug fix)**: Redis SESSION TTL unit (C-P1-1). Pass seconds in `session.service.ts:255` [UNVERIFIED (not re-checked)]. Audit other `CacheTTLEnum` callers in `session.service.ts`. Verify with `TTL` on a dev Redis.
- **BE-P1-c (design)**: refresh hashing and reuse detection (§4.2, P1-N1, P1-N4). Includes migration §5.2 and grace window (OQ-18).
- **BE-P1-d (design)**: session list, terminate, logout-all (§4.3). Proto first, then `npm run generate-proto-types`.
- **BE-P1-e (design, shared with P5)**: socket invalidation consumer `session-invalidation.controller.ts` (§4.3). Must not be duplicated with P5-N10.
- **BE-P1-f (design)**: deactivation reason, idempotent consumer, self-deactivate (§4.5). Coordinate with P5 (X3).
- **BE-P1-g**: idle and absolute timeout (§4.4), numbers fixed (OQ-P1-1).
- **BE-P1-h (design)**: lockout DoS, forgot-password exemption (§4.7).

Each card must use `.claude/rules/backend-*.md`: controller → service → repository → schema layering, `companyId`-scoped queries, `onModuleInit()` for gRPC clients, typed `Grpc*Exception` with `internalCode`, and `@ApiProperty` / class-validator on DTOs.

### 8.3 Frontend cards (P1 slice)

- **FE-P1-a**: bootstrap `GET /me` gate (P1-N2, §4.6). No fetch in `useEffect`. Follow `.claude/rules/frontend-*.md`.
- **FE-P1-b**: session management UI (list, terminate, logout this device vs. logout-all) (P1-N6). Depends on BE-P1-d proto contract.
- **FE-P1-c**: handle socket invalidation (`session.terminated`), and the `REFRESH_REUSE` / `USER_DEACTIVATED` reason toasts (R1-5, P1-N5). Depends on BE-P1-e and BE-P1-f.
- **FE-P1-d**: lockout copy and forgot-password path while locked (P1-N10). All user-visible strings through i18n (no hardcoded copy).

### 8.4 Cross-dependencies (must be explicit)

- BE-P1-d → FE-P1-b (proto types).
- BE-P1-e ↔ P5-N10 (same consumer; one owner per OQ-9).
- BE-P1-f ↔ P5 (X3, shared `deactivateAuthByUserId`). Ship together.
- BE-P1-c → release comms (forced re-login, OQ-12/16 CLOSED). **P1 ships in its OWN release and must not be bundled with the P5 gating release** (consolidated §11.3 RI-6; keeps RI-4 true for the gating release).
- Mobile: `PATCH /auth/deactivate` is used by mobile. Mobile release must be coordinated (PRD §6.3).

---

## 9. Test scenarios (from parent §9.1 and §10, P1 rows)

| PRD ID | Scenario | Type |
|---|---|---|
| P1-N1 | Reuse of an old refresh token returns 401 and removes all user sessions | Integration |
| P1-N1 | Multi-tab refresh within grace window does not revoke (OQ-18) | Integration |
| P1-N2 | Deactivated or revoked user does not reach app shell (`GET /me` gate) | E2E |
| P1-N3 | `expiresAt` after login and after refresh = now + refresh lifetime (24h prod) in ms ([REV F-15]) | Unit |
| P1-N3 | Redis SESSION key TTL = refresh lifetime (24h prod) in seconds after login and refresh (C-P1-1) | Unit + dev Redis |
| P1-N4 | DB inspection: no plaintext refresh token | Manual / data test |
| P1-N5 | Reason toast on `USER_DEACTIVATED` | E2E |
| P1-N6 | List, terminate other device, logout-all, socket cut | Integration + E2E |
| P1-N7 | Self-deactivated user cannot log in | Integration |
| P1-N8 | Duplicate `USER_DEACTIVATED` is idempotent. Missing event is reconciled | Unit |
| P1-N9 | Idle (30 m) and absolute (8 h) boundary (OQ-P1-1 decided) | Unit |
| P1-N10 | Lockout after 5 attempts. Forgot-password works while locked | Integration |
| P1-N11 | Terminate, force logout, deactivate, expire → socket disconnected | Integration |
| R1-1..R1-6 | Regression of protected behavior | Existing + regression |

---

## 10. Source corrections recorded for the parent TRD (not applied to it)

The parent file was not edited. Recommended edits for the next revision of `trd-new-auth-flow-subscription-registration.md`:

1. §6.1.1 row "Keep Redis TTL as is. Already correct" (line 305): replace with C-P1-1 (see §1.1).
2. §6.1.1 row "Reuse detection `refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)]": clarify the file path (`apps/auth-service/src/app/strategies/`).
3. §6.1.1 "Remove DATE_NOW" path `repositories/session.repository.ts:27-30` [UNVERIFIED (not re-checked)]: confirmed. No change.
4. §6.1.4 state diagram edge "logout all, or force logout" is two edges in PRD §3. Split in the parent if the PM agrees.
5. §10 parent table row P1-N3 says "Designed (bug fix P0)". **CLOSED (human ruling 2026-11-09): P0.** OQ-P1-9 is now recorded in the parent §11.1, and the parent §10 row says P0. GOV-1 still applies.

---

## Appendix: evidence index (P1)

| Claim | File:line |
|---|---|
| Login expiresAt (seconds enum added to ms, bug, [REV F-15]) | `apps/auth-service/src/app/app.controller.ts:814` |
| Refresh expiresAt (ONE_DAY, bug) | `apps/auth-service/src/app/app.controller.ts:923` [UNVERIFIED (not re-checked)] |
| `handleSessionUpdate` | `apps/auth-service/src/app/app.controller.ts:909-927` [UNVERIFIED (not re-checked)] |
| Refresh RPC handler | `apps/auth-service/src/app/app.controller.ts:195-220` [UNVERIFIED (not re-checked)] |
| Session deleteAll call sites | `apps/auth-service/src/app/app.controller.ts:176 [UNVERIFIED (not re-checked)], 599, 639, 707, 745, 1042` |
| Refresh strategy validate | `apps/auth-service/src/app/strategies/refresh.strategy.ts:86-110` [UNVERIFIED (not re-checked)] (check at 94-97) |
| Session schema refreshToken | `apps/auth-service/src/app/schemas/session.schema.ts:41-45` [UNVERIFIED (not re-checked)] |
| Session schema expiresAt TTL | `apps/auth-service/src/app/schemas/session.schema.ts:108-115` [UNVERIFIED (not re-checked)] |
| Session cache write (C-P1-1) | `apps/auth-service/src/app/services/session.service.ts:250-256` [UNVERIFIED (not re-checked)] |
| Redis set (seconds, EX) | `libs/cache/src/lib/services/redis-cache.service.ts:94-108` [UNVERIFIED (not re-checked)] |
| CACHE_STORE binding | `libs/cache/src/lib/cache.module.ts:97-101` [UNVERIFIED (not re-checked)] |
| CacheTTLEnum (ms) | `libs/common/src/lib/enums/index.ts:1080-1087` [UNVERIFIED (not re-checked)] |
| Lockout constants | `apps/auth-service/src/app/constants/base.constant.ts:12-14` [UNVERIFIED (not re-checked)] |
| Login gate | `apps/auth-service/src/app/strategies/local.strategy.ts:222-234` [UNVERIFIED (not re-checked)] |
| Gateway session check | `apps/api-gateway/src/strategies/jwt.strategy.ts:65-72` [UNVERIFIED (not re-checked)] |
| Socket room join | `apps/api-gateway/src/websocket/services/auth.service.ts:172` [UNVERIFIED (not re-checked)] |
| Socket emit precedent | `apps/api-gateway/src/websocket/controllers/channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] |
| DATE_NOW usage | `apps/auth-service/src/app/repositories/session.repository.ts:3 [UNVERIFIED (not re-checked)], 27-30`; `libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)] |
| Refresh JWT sign and verify | `apps/auth-service/src/app/services/jwt-token.service.ts:157-217` [UNVERIFIED (not re-checked)] |
| SESSION_INVALIDATED key (gateway) | `apps/api-gateway/src/strategies/jwt.strategy.ts:97-107` [UNVERIFIED (not re-checked)] |
