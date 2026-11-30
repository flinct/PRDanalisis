# TECHNICAL REQUIREMENT DOCUMENT (TRD) — PHASE P8 REGISTER VIA LINCAH (SKELETON)

**Artifact type**: TRD phase file (skeleton, docs only)
**Feature**: New Auth Flow — Re-engineering Registration & Subscription (P1–P8 auth suite + S1–S6 subscription redesign)
**Phase**: P8 Register via Lincah account (OAuth, email-first reuse)
**Version**: v0.4
**Status**: **BACKLOG** (PM ruling 2026-11-09, no IdP contract). Draft, NOT frozen. Not in the active TRD set and not counted in the GOV-1 freeze set. Re-activation trigger: Lincah contract received (F-1). PRE-BRIEF (GOV-1). Do not start implementation cards.
**Source section line range**: consolidated TRD `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` (v0.1, 1259 lines). Extracted: §6.8 (L771–782), §9.8 Lincah rows (L975–977). Cross-references from §1 (L36), §10 (L1061), §11.1 OQ-4 (L1108), §12.2 F-1 (L1157), §12.3 CF-10 (L1150), Appendix B naming rule (L1227).
**Parent PRD**: [`prd/new-auth-flow/P8-register-via-lincah.md`](../../../prd/new-auth-flow/P8-register-via-lincah.md) (v0.1, 2026-10-30, PRD Lite, PRE-BRIEF)
**Sibling PRDs referenced**: P2 register email-first (`prd/new-auth-flow/P2-new-register-email-first.md`), P1 login (`prd/new-auth-flow/P1-login-session-lifecycle.md`), P5 gating (`prd/new-auth-flow/P5-subscription-gating.md`)
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Date (Asia/Jakarta)**: 2026-11-05

> Codebase-grounded skeleton. Status tags: **✔** verified by reading source in this pass, **P** taken from the PRD/source TRD and not re-verified, **✖** not verified (assumption). When code and this document disagree, **the code wins — fix this file.** Scope rule: this file holds placeholder design only. No endpoint, schema, or contract below is final.

**Revision (v0.4, 2026-11-09):** BACKLOG per PM ruling 2026-11-09 (F-1). Removed from the active TRD set and the GOV-1 freeze set. File and §6.8 placeholder kept, not deleted. Re-activation trigger: Lincah OAuth contract received. Docs only; no security finding closed.

**Revision (v0.3, 2026-11-09):** OQ-20 CLOSED (human ruling): the GATEWAY orchestrates `complete-registration`; the P8 Lincah flow submits to it through the gateway. P8 itself stays BLOCKED on F-1 (Lincah OAuth contract). Docs only; no security finding closed.

**Revision history**

| Version | Date (Asia/Jakarta) | Change |
|---|---|---|
| v0.1 | 2026-11-03 | Initial skeleton (BLOCKED on F-1) |
| v0.2 | 2026-11-05 | Naming line updated to Basic/Pro/Business/Custom. Status remains BLOCKED on F-1 (Lincah OAuth contract, 00-MASTER §5 `:165`). No P8 PRD content change (v0.1, 2026-10-30). Full list: `trd/new-auth-flow/CHANGELOG-v0.2.md` |
| v0.4 | 2026-11-09 | BACKLOG per PM ruling 2026-11-09 (F-1): removed from the active TRD set and the GOV-1 freeze set; re-activation trigger recorded. Docs only. |

---

## 0. Status and why it is blocked

**BACKLOG (PM ruling 2026-11-09, ASSUMPTION, owner PM).** P8 is out of the active TRD set. Re-activation trigger: Lincah OAuth contract received (F-1). The text below is the reason it is blocked.

P8 cannot move past skeleton until the external Lincah OAuth contract exists. Nothing in the repo implements a Lincah identity provider.

| Check | Result | Evidence |
|---|---|---|
| Lincah name in code | Only a **shipping-vendor** integration exists: `ticket-service` tracking adapter and shipping config | `backend/apps/ticket-service/src/app/adapters/lincah.adapter.ts` ✔ (the adapter imports `TrackingResponse` from `../interfaces/lincah.interface`; config interface `LincahConfig` at line 11); `backend/libs/common/src/lib/config/configurations/shipping.config.ts` P |
| Lincah OAuth / IdP code | None found in backend | Grep for `lincah` across `backend/**/*.ts` returned only shipping files (adapter, factory, tracking controller, shipping vendor and credential schemas, enums). ✔ |
| `email_verified` consumed anywhere | None. Only the SatuInbox-local `emailVerified` flag exists | Grep `email_verified\|emailVerified` in `apps` and `libs`: `auth-service/src/app/app.service.ts:175-176` [UNVERIFIED (not re-checked)] sets the local flag ✔ |
| `registrationSource` / `lincahSubject` fields | Not present | Grep returned no matches in `backend/**/*.ts` ✔ (PRD §4.1 marks both as ASSUMED new) |
| Password policy reused on D3 | Exists in api-gateway | `backend/apps/api-gateway/src/app/auth/validations/strong-password.validation.ts` ✔ |
| Local login (P1) that P8 must not change | `LocalStrategy` (identifier + password) | `backend/apps/auth-service/src/app/strategies/local.strategy.ts:41` [UNVERIFIED (not re-checked)] ✔ |
| BCRYPT rounds | 12 | `backend/libs/security/src/lib/constants/security.constants.ts:25` [UNVERIFIED (not re-checked)] ✔ |
| Pending TTL cleanup | `expiry` field with TTL index, partial filter on `expiry` | `backend/apps/auth-service/src/app/schemas/auth.schema.ts` (source cites `auth.schema.ts:134-149` [UNVERIFIED (not re-checked)]; P, line numbers not re-checked) |

**Blocking items (must be closed before this phase can leave skeleton):**

| ID | Item | Owner | Unblocks |
|---|---|---|---|
| **F-1** | Lincah OAuth contract: client id and secret, authorize URL, token URL, userinfo URL, scopes, and how `email_verified` is delivered. **BACKLOG (PM 2026-11-09, ASSUMPTION).** Re-activation trigger: Lincah contract received. | Product / Lincah partner team (owner PM) | Everything in §3 onward |
| **OQ-4 / CF-10** | Name of the new external IdP. "Lincah" collides with the shipping adapter names. Code identifiers must not use "Lincah" until this is decided | Analyst + Eng Lead | All code naming, module and route names |
| **OQ-P8-1** (= F-1) | Confirmation from Lincah that email plus `email_verified` are supplied | Lincah team | §4 trust model |
| **P2 dependency** | P8 reuses `POST /auth/complete-registration` (P2-N1), which does not exist yet | BE-4 (P2) | §5, must ship after it |
| **GOV-1** | All P8 requirements are PRE-BRIEF. Brief → Gate A → Freeze must be completed first | PM / reviewer gates | Any implementation card |

---

## 1. Scope (from PRD, unchanged)

Adds a third register path next to email-first (P2) and member invite (P3): from D1 the owner clicks "Daftar dengan Lincah", completes an OAuth round trip, receives a verified email, and lands on D3 (profile form). From D3 down the flow is identical to P2.

- **In scope (v0.1):** web only. OAuth authorize and callback. Pending identity created from the Lincah email. Dedup against existing accounts. Local password set at D3.
- **Out of scope:** SSO login through Lincah (login stays local, D-P8-1). Other social IdPs. Continuous profile sync. Member register via Lincah (P3). Mobile OAuth (OQ-P8-3, default not in v0.1).

Locked decisions (from PRD §2.3, user 2026-10-30):

| ID | Decision | TRD impact |
|---|---|---|
| **D-P8-1** | Lincah is register-only. Login after register is local (identifier + password). Lincah is used once to read the email | No Lincah call on login path. No stored Lincah session |
| **D-P8-2** | Lincah email with `email_verified=true` skips D2. `false` falls back to SatuInbox email verification (P8-N3) | Trust decision in §4 |
| **D-P8-3** | After D3, flow is identical to P2 (set credential, company, non-custom self-serve) | Reuse `CompleteRegistration`. No new money or RBAC path |

---

## 2. Requirement IDs (copied from PRD, status = BACKLOG, PM 2026-11-09)

| ID | Requirement (short) | Priority | TRD section | Status |
|---|---|---|---|---|
| P8-N1 | "Daftar dengan Lincah" button on D1 next to email form | P1 | §6.8 (UI, §7) | B |
| P8-N2 | OAuth integration: `GET /auth/lincah/authorize` and `GET /auth/lincah/callback` | P0 | §3 (proposed shape) | **B (F-1)** |
| P8-N3 | Trust-verified email: `email_verified=true` skips D2; `false` falls back to D2 | P0 | §4 | **B (F-1)** |
| P8-N4 | Reuse `complete-registration` (P2-N1) from D3 | P0 | §5 | B (P2-N1) |
| P8-N5 | Cross-path dedup: active account to login, pending to resume, none to create | P1 | §6 | B |
| P8-N6 | Local password mandatory at D3 | P1 | §5 | B |
| P8-N7 | OAuth security: state, PKCE S256, one-shot token, minimal scope | P1 | §3, §8 | B |
| P8-N8 | Email lowercase and trim before dedup and save (reuse P2-N5 / X7) | P1 | §6 | B (P2-N5) |
| P8-N9 | Cancel or error at Lincah returns to D1 with no dangling pending | P2 | §3 | B |
| P8-N10 | Non-custom self-serve: skip `waiting_approval`, go to `APPROVED`, then subscription | HIGH | §5 | B (P2-N9, D-P2-1, P5-N7) |
| R8-1 | BCRYPT rounds 12 kept | — | §8 | Protected (`security.constants.ts:25` [UNVERIFIED (not re-checked)] ✔) |
| R8-2 | StrongPasswordValidator on D3 | — | §5 | Protected (✔) |
| R8-3 | Pending TTL cleanup kept | — | §6 | Protected (P) |
| R8-4 | Approval gate for custom and KYB kept | — | §5 | Protected (P6) |
| R8-5 | Local login P1 unchanged | — | §5 | Protected (`local.strategy.ts:41` [UNVERIFIED (not re-checked)] ✔) |

---

## 3. OAuth flow (placeholder, not final)

Proposed shape from source §6.8. Every value is a placeholder until F-1 supplies the contract.

```mermaid
flowchart TD
    A["D1 Register: pick path"] --> A1["Button: Daftar dengan Lincah"]
    A --> A2["Email form (P2)"]
    A1 --> B["GET /auth/lincah/authorize<br/>state (single use, 10 min, bound to session)<br/>+ PKCE code_challenge S256"]
    B --> C["Redirect to Lincah, user approves"]
    C --> D["GET /auth/lincah/callback?code&state"]
    D --> E{"state valid?"}
    E -->|no, mismatch| Z["400, back to D1, state cleared"]
    E -->|yes| T["Exchange code for token<br/>(token endpoint, PKCE verifier)"]
    T --> U["Read email and email_verified<br/>Discard Lincah token (P8-N7)"]
    U --> V{"email_verified=true?"}
    V -->|false| F["Fallback: SatuInbox email verification (D2, P2)"]
    V -->|true| G["Dedup, see §6"]
    G --> J["D3 Profile form"]
    J --> K["POST /auth/complete-registration (P2-N1)"]
```

Placeholder routes (names subject to OQ-4):

| Route | Method | Purpose | Auth |
|---|---|---|---|
| `/auth/lincah/authorize` | GET | 302 to Lincah with `state`, `code_challenge`, `code_challenge_method=S256`, `redirect_uri`, scope | Public |
| `/auth/lincah/callback` | GET | Validate `state`, exchange `code`, read identity, discard token, then redirect to D3 or D2 | Public |

Route ownership (gateway proxy vs auth-service handler) is **CLOSED (OQ-20, human ruling 2026-11-09): the gateway orchestrates `complete-registration`.** (Previously an open gap, §12.) Rules: api-gateway is HTTP only and may be a gRPC client, never a server (`.claude/rules/backend-architecture.md:7`). Any gRPC call goes through a proto in `proto/<domain>.proto` followed by `npm run generate-proto-types`.

---

## 4. Trust model for the email (highest-risk point)

PRD §12.2 calls this the main risk. Skip D2 only when the signal is authentic, not when a raw query or callback parameter says so.

- **Contract question (F-1):** where does `email_verified` come from? Options to confirm with Lincah:
  - (a) Signed `id_token` (JWT) verified against Lincah JWKS. Preferred if available.
  - (b) Userinfo endpoint over back-channel TLS, authenticated with the access token from the token endpoint. Acceptable if (a) is absent.
  - (c) Raw callback query parameter. **Rejected.** It can be forged.
- If `email_verified` is missing or not boolean `true`, fall back to D2 (OQ-P8-2 default: always fall back).
- Scope requested: email and verification flag only (P8-N7).
- Lincah access token and any id token are not persisted (P8-N7, one-shot).

---

## 5. Post-OAuth pipeline (reuse P2)

- D3 payload: `token` (pending), `username` (regex `^[a-zA-Z0-9_.]+$`, uniqueness checked), `password` (StrongPasswordValidator, mandatory, P8-N6), company name, `businessCategory` (+ `businessCategoryOther` when Other, P2-N8).
- Submit to `POST /auth/complete-registration` (P2-N1, not built yet). Orchestrator is the **gateway** (OQ-20 CLOSED 2026-11-09).
- Non-custom path: no `waiting_approval`. Status `APPROVED`. Next step is the subscription page (P4) and gating (P5). Blocked by D-P2-1 and OQ-5 (F-5): the skip-approval release must sit behind the P5-N7 never-subscribed gate, otherwise the account can reach the app without paying.
- Custom mode (if chosen later): unchanged, goes to `waiting_approval` and P6 KYB (R8-4).
- Owner role assigned at company creation via existing `company-roles-created`. Owner ceiling per P3 applies.

---

## 6. Dedup and pending identity (P8-N5, P8-N8)

Order of checks (PRD §4.3):

1. Normalize email: lowercase and trim (P2-N5 / X7, shared decision 1 in source Appendix B).
2. Active account with that email exists: stop. Redirect to login (P1). Do not create an account.
3. Pending identity with that email exists: resume it and go to D3 (OQ-P8-5 default). Note that this resumes a pending created by the manual P2 path too.
4. None exists: create pending identity with `registrationSource=LINCAH`, email verified (`emailVerified` set only when §4 passes), then go to D3.

Data (PRD §4.1, ASSUMED new, not in code today):

| Field | Type | Notes | Open |
|---|---|---|---|
| `auth.registrationSource` | enum `{EMAIL, LINCAH}` | Analytics and dedup. Additive, no backfill needed | Confirm no equivalent field |
| `auth.lincahSubject` | string, optional, indexed if stored | Subject for cross-session dedup | OQ-P8-4: store or discard? |

No migration needed for existing rows if both fields are optional (PRD §7). Index on `lincahSubject` is conditional on OQ-P8-4.

---

## 7. Frontend (placeholder)

- D1: second button "Daftar dengan Lincah" next to the email form (P8-N1). Copy must go through i18n (no hardcoded UI copy, per frontend rules). Copy strings are not decided.
- Callback landing: the frontend does not fetch in `useEffect`. Use the rule-compliant data pattern from `.claude/rules/frontend-coding-patterns.md`. Route to D3 or D2 from the server response, not client-side guessing.
- Error and cancel: return to D1 with a clean state and a retry message (P8-N9).
- Route scoping: keep all frontend routes under the existing auth routes. Route names are subject to OQ-4.

---

## 8. Security (OAuth surface, separate review required)

PRD §6.3 and §12 call for a dedicated security review. The OAuth callback is a new external surface.

| Control | Requirement | Status |
|---|---|---|
| CSRF / state | Single use, bound to session, TTL 10 min, validated on callback. Mismatch returns 400 | Designed (placeholder) |
| PKCE | S256 code challenge and verifier | Designed (placeholder) |
| Open redirect | `redirect_uri` fixed server-side. No client-supplied return URL | Required (not in source, added here as a design requirement for review) |
| Token leakage | Lincah tokens discarded after the email read. Not logged, not persisted | Designed |
| Scope | Email plus verification flag only | Designed, depends on F-1 |
| Replay | Authorization code single use (enforced by Lincah). State single use (enforced by us) | Designed |
| Rate limit | Authorize and callback need throttling to prevent abuse | Not in source. Gap to decide |
| Secrets | Lincah client secret via env config, never committed. `.env` not read by agents | Required |

Repo rules apply: no `.env` committed, no secret in logs.

---

## 9. Observability and performance

- Metrics (proposed): authorize started, callback success, state mismatch, `email_verified=false` fallback count, dedup-to-login count, cancel and error count. Labels must not include raw email.
- Logs: never log the email or token. Log state id hash only.
- Performance: the callback makes one token call and at most one userinfo call. Timeout and retry policy for the Lincah calls are not decided (gap, see §12).

---

## 10. Testing (placeholder, from test-plan batch 8)

Source §9.8 says the Lincah batch cannot run until F-1 is resolved. Placeholder cases only. **No results have been executed.**

| Case | Expectation | Status |
|---|---|---|
| Authorize sets state and PKCE, 302 to Lincah | Redirect contains `state` and `code_challenge_method=S256` | Blocked (F-1) |
| Callback with mismatched state | 400, return to D1 | Blocked (F-1) |
| Callback with `email_verified=true` | Skip D2, pending created, D3 | Blocked (F-1) |
| Callback with `email_verified=false` | D2 email verification | Blocked (F-1) |
| Callback with missing `email_verified` | D2 email verification (OQ-P8-2 default) | Blocked (F-1) |
| Email already active | Redirect to login, no new account | Blocked (F-1, P2 dedup) |
| Email already pending | Resume pending at D3 | Blocked (F-1, P2) |
| Email case differs from existing account | No duplicate (normalization) | Blocked (F-1, P2-N5) |
| User cancels at Lincah | Return to D1, no pending | Blocked (F-1) |
| Token not persisted after callback | Storage check: no Lincah token row or log line | Blocked (F-1) |
| Non-custom after D3 | Status `APPROVED`, no `waiting_approval` | Blocked (P2, P5) |

---

## 11. Acceptance traceability (PRD §8 to this TRD)

| PRD acceptance | TRD section | Verified by | Status |
|---|---|---|---|
| 1. Button on D1 | §7 | Frontend test, placeholder | B |
| 2. Redirect with state and PKCE, state validated | §3, §8 | Integration test | B (F-1) |
| 3. `true` skips D2, `false` falls back | §4, §6 | Unit and integration | B (F-1) |
| 4. Existing active email goes to login | §6 | Integration | B |
| 5. D3 sets password, username, company; reuse P2-N1 | §5 | Integration | B (P2-N1) |
| 6. Login after register is local | §1 (D-P8-1), §5 | P1 regression | B |
| 7. Non-custom skips approval, to subscription | §5 | P5 gating test | B (P5-N7) |
| 8. Email normalized, no duplicate | §6 | Unit | B |
| 9. Cancel or error returns clean to D1 | §3, §7 | Integration | B |
| 10. Lincah token not persisted | §8 | Security test | B (F-1) |

---

## 12. Open questions for this phase

These are product or contract items. They stay open with their IDs. Technical defaults are marked as proposals.

| ID | Question | Default in PRD | Why it matters |
|---|---|---|---|
| **F-1** | Lincah OAuth contract (client, authorize, token, userinfo, `email_verified` delivery) | None. BACKLOG (PM 2026-11-09, ASSUMPTION) | P8 cannot be designed or built until the contract is received |
| **OQ-4** | Name of the external IdP, to avoid collision with shipping `lincah.adapter.ts` (CF-10) | Assumed separate | Code identifiers and routes |
| **OQ-P8-1** | Does Lincah provide authorize, token, userinfo, and `email_verified`? (= F-1) | BLOCKER | Same as F-1 |
| **OQ-P8-2** | If Lincah does not send `email_verified`, trust the email or always fall back to D2? | Always fall back (proposal, confirm) | Trust boundary, §4 |
| **OQ-P8-3** | Is Lincah register supported on mobile in v0.1? | No, web first | Scope |
| **OQ-P8-4** | Store `lincahSubject` for cross-session dedup, or discard? | Store subject, discard token | §6 data, index |
| **OQ-P8-5** | Email already has a pending identity from the manual path: resume or start new? | Resume pending | §6 step 3 |
| **OQ-P8-6** | Is the Lincah consent screen enough, or is an extra in-app consent needed? | Lincah consent is enough | §5 / UX |
| **OQ-20** | ~~Orchestrator of complete-registration (gateway or auth-service)~~ **CLOSED (human ruling 2026-11-09): the GATEWAY orchestrates** | Gateway | §3 and §5 routing |
| **OQ-5 / F-5** | Non-custom skip-approval ship order vs P5-N7 gate | DECIDED 2026-11-05 (D2): gate first | P8-N10 ships only after the P5-N7 gate exists |
| **GOV-1** | PRE-BRIEF bypass. Brief → Gate A → Freeze required | Not met | No implementation until done |

Gaps found while writing this skeleton (not in PRD or source TRD, need an owner):

- Route ownership: gateway proxy vs auth-service handler is not stated in PRD §7 (gap).
- Rate limit on authorize and callback (not in PRD).
- Lincah HTTP timeout and retry policy (not in PRD).
- Open redirect control: PRD does not mention `redirect_uri` handling explicitly (added as a requirement in §8 for review).
- Dedup at the same moment as a concurrent register (race between two callbacks for one email): not addressed in PRD. Needs a unique index on the normalized email, which already exists per P2 (confirm in P2 TRD).

---

## 13. Handoff

No backend or frontend card may start for P8 until F-1 and OQ-4 are closed and GOV-1 is cleared. The lists below are for later, when the phase is unblocked.

**Shared decisions to stamp into any backend and frontend card once unblocked:**

1. Email normalized to lowercase and trimmed everywhere (source Appendix B, item 1).
2. Owner identity is `company.owner.userId` only (Appendix B, item 3).
3. Error codes reused: `EXISTING_USER`, `TOKEN_EXPIRED`, `TOKEN_INVALID`, and a new code for OAuth state mismatch (name TBD, not proposed here).
4. Naming: runtime packages `Basic`, `Pro`, `Business`, `Custom` are locked. The external IdP name is OQ-4. Do not use "Lincah" in code identifiers until decided (Appendix B, item 6).
5. The `registrationSource` and `lincahSubject` field names are PRD ASSUMED names. Confirm before schema work.

**Backend (proposed, all blocked):**

- BE-P8-1: OAuth client module for the external IdP (authorize URL builder, state and PKCE store, token exchange, identity read). Gated on F-1, OQ-4, and the trust decision in §4. Naming per OQ-4.
- BE-P8-2: `GET /auth/lincah/authorize` and `GET /auth/lincah/callback` routes, with state store (single use, 10 min TTL). Needs proto change if auth-service handles the logic: `proto/auth.proto` and `npm run generate-proto-types`.
- BE-P8-3: Dedup and pending creation from Lincah identity (§6). Depends on BE-4 (P2 `StartEmailRegistration`, email normalization). Reuses `CompleteRegistration` (P2-N1).
- BE-P8-4: Security tests (state mismatch, replay, token not persisted), and rate limit on the new routes.

**Frontend (proposed, all blocked):**

- FE-P8-1: D1 second button "Daftar dengan Lincah" with i18n strings (P8-N1). Depends on BE-P8-2 route.
- FE-P8-2: Callback landing and routing to D3 or D2 based on server response. Depends on BE-P8-2 and BE-P8-3. No `useEffect` fetch.
- FE-P8-3: Error and cancel return to D1 with a clean state (P8-N9).

**Cross-dependencies (explicit on both sides):**

- FE-P8-2 depends on BE-P8-2 and on the D3 form from FE-3 (P2).
- BE-P8-3 depends on BE-4 (P2) for `CompleteRegistration` and email normalization.
- P8 release is gated on P2 (BE-4) and P5-N7 (F-5, decided D2 2026-11-05: P5-N7 first). No P8 release before both.

---

*End of P8 skeleton (TRD v0.4, Draft, status BACKLOG per PM 2026-11-09). No code, migration, config, or test was produced. All "Designed" and "Blocked" items are design intent, not implementation.*
