# CHANGELOG — new-auth-flow TRD set v0.18

- Date (Asia/Jakarta): 2026-11-09
- Task: t_796935a9 (close OQ-P1-2 logout scope and OQ-P7-2 email-change frequency; docs only)
- Basis: PM rulings dated 2026-11-09, recorded as given. Points the rulings did not state are marked **DERIVED** in §4 and are awaiting PM confirmation.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). The PRD suite is PRE-BRIEF. No implementation card may be cut from this TRD. Docs only. No change to `backend/`, `frontend/` or `prd/`.

## 1. PM rulings applied

| # | Item | Ruling (as given) | Where it now reads |
|---|---|---|---|
| 1 | OQ-P1-2 logout scope | Plain logout ends **this device's session only** by default. An explicit "log out everywhere" action is added. | P1 phase: header v0.7, §3.1 state edge, §4.3 logout bullet, §7 row, revision history v0.7. Consolidated: §6.1.2 logout-scope paragraph, §6.1 state diagram edge, §11.1 OQ-P1-2 row, §11.3 OQ-R3 scope, Appendix B item 15. Foundation: revision line, v0.18. |
| 2 | OQ-P7-2 email-change frequency | **1 email change per 24 hours, per account** (anti-abuse). Configurable, following the `payment.dunning.*` pattern. Not hardcoded. | P7 phase: header v0.6, §3.2 frequency bullet, §4 OQ row, §5.1 item 2. Consolidated: §6.10.2 frequency paragraph, §11.1 OQ-P7-2 row. Config key: `auth.emailChange.minIntervalHours` (= 24). |
| 3 | OQ-15 PRD status (fed by PRD sync E-1) | Status fix only. TRD side is already CLOSED (v0.13). Record in this changelog, not in `prd/` (§6). | §6 PRD follow-ups below. |

Versions: consolidated TRD v0.17 → v0.18. Foundation v0.17 → v0.18. P1 v0.6 → v0.7. P7 v0.5 → v0.6. `phases/README.md` index and change log updated. Other phase files unchanged.

## 2. Behaviour change and as-built facts (verified against source)

- As-built plain logout deletes **all** of the user's sessions: `backend/apps/auth-service/src/app/app.controller.ts:175-177` calls `sessionService.deleteAllSessionsByUserId(userId)`, then emits `USER_LOGGED_OUT` at `:178`.
- The gateway logout route is `backend/apps/api-gateway/src/app/auth/auth.controller.ts:343-353` (`@Post('logout')` at `:343`, method at `:348`) and passes only `userId`. Its `LogoutRequest` is `backend/proto/auth.proto:135-137` (`string userId = 1;`).
- The gateway JWT `validate()` returns `{onboardingStatus, role, user}` at `backend/apps/api-gateway/src/strategies/jwt.strategy.ts:85-90` and does not return `sessionId`, even though the access token carries it (`jwt.strategy.ts:65` reads `payload.sessionId`). A this-device logout must therefore read `sessionId` from the token explicitly. This is a required design change, recorded in the consolidated §6.1.2 and P1 §4.3.
- The frontend logout calls `POST /auth/logout` with no body (`frontend/apps/omnichannel/hooks/auth/useManageAuthAPIRequest.ts:18-19`). Only that hook was read. The backend contract needs no frontend body change, provided the gateway reads `sessionId` from the token. Other frontend logout code was not fully audited (see §8 E-2).

## 3. Security impact of "this device only" (P1-N6)

This is a session-scope change in an auth control. It is **not** a neutral UX change.

- A user who logs out on a shared or lost device no longer ends sessions on other devices. Those sessions stay valid until their own expiry or until an explicit logout-all or remote terminate.
- Before v0.18, one logout ended every session. After v0.18, the only self-service way to end all sessions is `LogoutAllSessions` (P1-N6). It must ship in the **same P1 release** as the logout change. Shipping the logout change without it leaves users with no way to end other sessions. This is recorded as a sequencing constraint in consolidated §6.1.2 and §11.3 RI-6.
- Remote terminate (`TerminateSession`) is also P1-N6, in the same release. The "how do I end another device's session" path depends on it.
- The change does not reduce existing controls. Forced logouts that use `deleteAllSessionsByUserId` directly (role change `app.controller.ts:599`, deactivation `:639`, expiry `:707`, `:745`, password reset `:1042`) do not go through `logout()`, so they are unaffected by this ruling. See §8 E-2.
- **Security findings: none closed, none reopened.** F-01..F-20 stay discharged per `review-reconciliation-F01-F20-v0.10.md`. Residuals R-1..R-5 remain implementation-time items.

## 4. DERIVED items (not stated by the rulings; PM to confirm)

| ID | Point | Derived value in v0.18 | Why it needs confirmation |
|---|---|---|---|
| D-1 | OQ-P7-2: what counts toward the limit, and window type | Counts a **request** (not a completed change). Rolling 24 h window per `userId`. | The ruling says "1 per 24 hours per account" and does not say whether a pending or abandoned request counts, or whether the window is rolling or fixed. The choice matters for abuse resistance and for user retries after a failed confirm. |
| D-2 | OQ-P1-2: which session a plain logout ends | The `sessionId` from the access token of the calling request. | Follows from "this device" and the existing token shape. Not separately ruled. |
| D-3 | Config key name `auth.emailChange.minIntervalHours` | Proposed name, chosen by the analyst. The ruling asked for a configurable value following the `payment.dunning.*` pattern; it did not name a key. | Naming is an engineering proposal. Also, `payment.dunning.*` is **not** present in backend code (`grep` over `backend/apps`, `backend/libs`, `backend/.env.example` returns no hits). The pattern is the TRD's own convention (`payment.dunning.graceDays`, `payment.pendingTtlHours`, OQ-21, F-19), not an existing code key. Engineering must confirm the key name and where it is defined. |

Both are marked DERIVED in the consolidated §11.1 and P7 §3.2 rows.

## 5. Release comms (OQ-R3, still OPEN)

- The logout change alters what users see on logout (they stay signed in elsewhere). It needs a release note. It is routed to **OQ-R3**, which stays **OPEN** (PM / product owns send date and copy). This card does not set the note's content or date.
- The note must state that logout no longer ends sessions on other devices, and that "log out everywhere" is the way to end them.
- Release sequencing: logout-scope change and `LogoutAllSessions` ship together in the P1 release, which is separate from the subscription-gating release (RI-6).

## 6. PRD follow-ups (`prd/` out of scope for TRD cards)

This card did not edit `prd/`. Recorded for a PRD card:

- **OQ-15 status fix.** The PRD sync (`prd/new-auth-flow/CHANGELOG-sync-2026-11-09.md` §5, E-1) reports that PRD Appendix A row A-3 still reads "2 member incl. owner? — ASSUMED". The TRD closed OQ-15 in v0.13, and the default already matches the ruling. Status change only, not a content conflict.
  - `PRD-subscription-redesign.md` Appendix A, row A-3, should move ASSUMED → RESOLVED (PM 2026-11-09, OQ-15: owner not counted; Basic = owner + 2).
  - `prd/new-auth-flow/subscribtion-new/00-index-subscription.md` §5 row A-3 (`:93`) should move ASSUMED → RESOLVED on the same basis.
- **Logout and email-change requirements.** The PRD should record OQ-P1-2 (this-device logout default, logout-all explicit) and OQ-P7-2 (1 per 24 h) so the PRD matches the TRD. Not done here.

## 7. Verification (consistency sweep, §3 of the task)

Grep over `trd/new-auth-flow/` for `OQ-P1-2`, `OQ-P7-2`, `logout`, and "delete all" after the edits:

- `OQ-P1-2` appears in the P1 phase §4.3, §7 and header, and the consolidated §6.1.2, §11.1 and Appendix B. **Every occurrence is CLOSED.** None still lists it as OPEN.
- `OQ-P7-2` appears in the P7 phase §3.2, §4, §5.1 and header, and the consolidated §6.10.2 and §11.1. **Every occurrence is CLOSED.**
- P1 phase §7 row and consolidated §11.1 row for OQ-P1-2 agree: this device only, logout-all explicit, CLOSED.
- P7 phase §4 row and consolidated §11.1 row for OQ-P7-2 agree: 1 per 24 h, config-driven, CLOSED.
- "delete all" as intended default: **none remains.** The only remaining "delete all" text is the historical description of the as-built behaviour (P1 phase §1 and consolidated §6.1.2 cite `app.controller.ts:175-177`), which is labelled as replaced, not as intended.
- Logout references in the P5 forced-logout path (`trd-P5-subscription-gating.md:46,102`, `deleteAllSessionsByUserId` plus `SUBSCRIPTION_EXPIRED`) are **not** logout-button behaviour. They are forced logouts and are unchanged.

Agreement checks:

- Consolidated §11.1 OQ-P1-2 row and P1 phase §7 row both say "this device only; logout-all explicit; CLOSED 2026-11-09". Agree.
- Consolidated §11.1 OQ-P7-2 row and P7 phase §4 row both say "1 per 24 h per account; config-driven; CLOSED 2026-11-09". Agree.

## 8. Escalated, not resolved

Competing readings are recorded here and are **not decided** by this card.

**E-1. `USER_LOGGED_OUT` consumer vs. this-device logout (presence).**
- Source: `backend/apps/auth-service/src/app/app.controller.ts:178` emits `USER_LOGGED_OUT` (`userId` only) on every logout call. Consumer: `backend/apps/people-service/src/app/controllers/member.controller.ts:350-357` → `member.service.ts:2099-2113`, which sets the member's status to `AgentStatusEnum.LOGOUT` (presence) and resets `acceptChatOutsideWorkHours`.
- Reading A: a this-device logout is still a logout of this user's agent presence, so the emit stays as is. Risk: a user still signed in on a second device appears offline and loses chat-outside-hours setting.
- Reading B: presence should follow the last live session, so the emit should fire only when no session remains. This needs `ListSessions` or a session count in auth-service, which is a new dependency.
- Neither reading is decided. Owner: PM (behaviour) and backend engineering (mechanism). P1 §4.3 notes this as open. It is not in the OQ table yet.

**E-2. Forced-logout paths that might assume logout = all sessions.**
- Checked: the forced-logout call sites (`app.controller.ts:599`, `:639`, `:707`, `:745`, `:1042`) call `deleteAllSessionsByUserId` directly and do not call `logout()`. They are unaffected by the logout change, so **no conflict found in auth-service**.
- Not checked: frontend code that assumes a logout clears all tabs or devices (for example, a cross-tab logout broadcast). The frontend was only spot-checked (`useManageAuthAPIRequest.ts`, `useActionAuth.service.ts`). If such code exists, it would need the same release review as E-1. Recorded as an open verification item.

## 9. Still OPEN after v0.18 (not changed here)

- OQ-P1-4, OQ-P1-5, OQ-P1-6, OQ-P1-7, OQ-P1-8: engineering items, untouched.
- OQ-R2, OQ-R3 (release comms, extended scope), OQ-R4.
- OQ-S4-2, OQ-S5-1, OQ-S5-3, OQ-S2-2.
- Vendor blockers F-1 (Lincah OAuth), F-2 and F-4 (APIBayar).
- GOV-1 (PRE-BRIEF bypass; Brief → Gate A → Freeze required before any build).
- D-1 and D-2 (§4), pending PM confirmation.
- E-1 and E-2 (§8), escalated.

## 10. Not touched

- No ruling closed in v0.10–v0.17 was reopened.
- No security finding was closed. F-01..F-20 are discharged per `review-reconciliation-F01-F20-v0.10.md`. R-1..R-5 are implementation-time.
- `[UNVERIFIED (not re-checked)]` markers are not stripped.
- Draft / NOT frozen status is unchanged. GOV-1 applies.
- `backend/`, `frontend/` and `prd/` are not edited.
