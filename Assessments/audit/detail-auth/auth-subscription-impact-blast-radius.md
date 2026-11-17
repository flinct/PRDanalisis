# Impact / Blast-Radius Analysis — Auth + Subscription Redesign (7 Phase + X1-X7)

> **Logical name:** Impact & Blast-Radius Analysis | **File role:** decision-bearing (companion to phase-review)
> **Type:** Impact analysis per `Rules/core/analysis-and-risk.md` (7 dimensions) over `auth-subscription-new-flow-phase-review.md` §1-§17
> **Owner:** Analyst | **Eng Lead:** Naftal Yunior
> **Evidence base:** BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1` (tag `prod-2.7.0`); FE `omnichannel-satuinbox-fe` branch `data-cy` — both code-grep verified this document
> **Gate rule:** HIGH-ripple items = must be in brief explicit + protected-behavior section. ISOLATED = normal backlog.
> **Tanggal:** 2026-10-29 | **Status:** Draft — Reviewer Gate A input

---

## 0. Method

`analysis-and-risk.md` evaluates by applicability. For each phase/work-item I score 7 dimensions:

1. **SERVICE/module** touched (BE/FE)
2. **SHARED BEHAVIOR** — modifies something reused by other flows
3. **DATA/SCHEMA + MIGRATION**
4. **API / webhook / socket / queue / cron**
5. **RBAC / permission / visibility**
6. **REGRESSION SCOPE** — existing features that can break
7. **CROSS-PHASE COUPLING**

Verdict = **HIGH-RIPPLE** if any of {shared behavior, RBAC core, money/queue, existing-data migration, all-routes middleware} is touched; else **ISOLATED**.

### Verified shared surfaces (evidence base for verdicts)

| Surface | Evidence (file:line) | Reach |
|---|---|---|
| `proxy.ts` `firstRedirect[]` chain | `apps/omnichannel/proxy.ts:458-486` — 11 handlers incl. `handleOnboardingRedirect` duplicated at `:471` **and** `:484` | EVERY non-`/api` route (matcher `:495` `/((?!api\|trpc\|_next\|_vercel\|.*\..*).*)`) |
| `handleOnboardingRedirect` | `proxy.ts:394-417` — `!onboardingStatus \|\| === APPROVED` → redirect `/onboarding` | all protected routes |
| JWT per-request validation | `apps/api-gateway/src/strategies/jwt.strategy.ts:57-87` — validates `payload.type==='access'`, session cache, injects `onboardingStatus`+`role` from session | every authenticated request |
| Session shape carries onboarding | `auth-service/.../session.schema.ts:96-100`; `auth.schema.ts:103-107`; `create-session.dto.ts:49-50`; `update-session.dto.ts:21-22`; `session.service.ts:249-251` | JWT claim source |
| `OnboardingStatusEnum` (4-state) | `libs/common/.../enums/index.ts:531`; FE `packages/types/src/company.ts:25` | BE+FE, session, proxy, onboarding pages |
| `deactivateAuthByUserId` | def `app.service.ts:360-365` (`{isActive:false}`); 3 call-sites `app.controller.ts:635` (MEMBER_DELETED), `:704` (SUBSCRIPTION_EXPIRED), `:742` (deactivateUser); 4 caller paths (+admin `auth.controller.ts:588`, +self `:629`) | login gate `validateAccountStatus` rejects `!isActive` |
| `ApiKeyGuard` | `apps/api-gateway/src/guards/api-key.guard.ts:80-108` — only `validateApiToken`, cache by `API_KEY:<key>` | **11** open-controllers (`rg -c @ApiKeyAuth` → 11 files + guard) |
| Widget license-key path | `auth.open.controller.ts:53` `@Public() GET api-key?licenseKey=` → `app.service.ts:462 getApiKeyByLicenseKey` | unauthenticated |
| RBAC | `auth-service/.../role.schema.ts:37` `permission: string[]` | 135 permissions (canvas) |
| owner-ceiling | grep `ceiling\|ownerPermission\|subset` in auth-service + people-service = **0 hits** (only unrelated comment `contact-sync.utils.ts:137`) | 0% implemented |
| Subscription gating FE | `handleSubscriptionRedirect` = **NONE** anywhere FE (grep). Note: `proxy.ts:101-102` ADA referensi subscription (route `subscriptions-settings` + permission `MANAGE_SUBSCRIPTION`) — tapi itu permission-gate biasa, BUKAN subscription-status gating. Gating handler tetap nol. | not built |
| Grace/expiry BE | `subscription.constant.ts:70` `SUBSCRIPTION_GRACE_PERIOD_DAYS=10`; `subscription-expiry.processor.ts:95-109` bounce-then-expire | mature |

---

## 1. Impact Matrix — per Phase

### P1 — Login (existing user)

| Dim | Assessment | Evidence |
|---|---|---|
| Service | auth-service (local/jwt/refresh strategies, session.service), api-gateway `auth.controller.ts` | — |
| Shared behavior | **Surface HIGH** (jwt.strategy per-request) but P1 **does not change shape** — delta = hardening L-1..7 | `jwt.strategy.ts:57-87` |
| Data/schema | session.schema (L-4 refresh plaintext). No migration. | `session.schema.ts:45` |
| API/queue | `/login`,`/refresh-token`,`/logout`,`/deactivate`,`change-password` | `auth.controller.ts:103,228,343,612,364` |
| RBAC | none | — |
| Regression | **force-logout by-design (expired/admin) must NOT break** (L-6); L-1 no reuse-detection | `refresh.strategy.ts:94-95` (only `isActive`, no token compare) |
| Cross-phase | L-8/X3 self-deactivate shares `deactivateAuthByUserId` → **couples P1↔P5**; X4 session list → additive | — |

**Verdict: ISOLATED (P1 body) + 1 HIGH-ripple sub-item: X3.** L-1..7 additive/local; only X3 (self-deactivate) shares the account-disable function with P5.

### P2 — New Register (owner, email-first)

| Dim | Assessment | Evidence |
|---|---|---|
| Service | auth-service (register/validate-email + NEW set-credential), company-service, api-gateway | — |
| Shared behavior | **HIGH** — X1 reworks `OnboardingStatusEnum` flow which feeds session→JWT→proxy | `session.schema.ts:96-100`; `proxy.ts:406-407` |
| Data/schema | **HIGH migration** — X7 email normalization touches **existing identities** + unique index; new `jenis usaha` field | review §3.6 |
| API | **breaking**: `RegisterDto` 5-field→email-only (`register.dto.ts:23-55`); **B1 = no** `set-password`/`complete-onboarding` (routes `auth.controller.ts:103-612` have none) | verified |
| RBAC | none | — |
| Regression | FE register components (`RegisterForm.tsx` etc.); existing 1-step clients break | — |
| Cross-phase | **X1 couples P2↔P5** (gating falls to subscription, not approval); **B1 couples P2↔P7** (token flow reuse); X5 captcha; X7 | — |

**Verdict: HIGH-RIPPLE.** Approval-state rework + breaking register DTO + existing-data migration.

### P3 — Register Member (invited)

| Dim | Assessment | Evidence |
|---|---|---|
| Service | people-service (member.service invite/role), auth-service (`validate-member`) | `auth.controller.ts:187` |
| Shared behavior | owner-ceiling = **new write-path guard**, RBAC core; token model shared with P2/P7 | 0 hits ceiling |
| Data/schema | no migration (fields exist: `InviteMemberDto` `email:string[]`,`role`,`shiftId`) | verified |
| API | `POST /member/invite` (`member.controller.ts:194`), `validate-member`, resend — all exist | — |
| RBAC | **HIGH** — enforce role ⊆ owner before create (`InviteMemberDto` role, `role.schema.ts:37`); SUPER_ADMIN bypass (PR-4) | — |
| Regression | invite/activate/deactivate member; `updateRoleMember` | — |
| Cross-phase | M-3 member tenant subscription → P5; owner-ceiling also → API-key path (X2/P6) | — |

**Verdict: HIGH-RIPPLE** (RBAC core) — but schema-isolated (no migration).

### P4 — Subscribe

| Dim | Assessment | Evidence |
|---|---|---|
| Service | payment-service (subscription/payment/wallet/gateway), api-gateway `payment-webhook.controller.ts` | — |
| Shared behavior | **money path** — topup webhook double-credit (AUTH-12); proration/upgrade/downgrade/renewal = protected | review §14.2 |
| Data/schema | paymentLog accumulation (S-4); pending state. No identity migration. | — |
| API/queue | webhook Paid/Expired/Cancelled; `requestPaymentBill`; processors `subscription-expiry`, `downgrade-transition` | `subscription-expiry.processor.ts:95` |
| RBAC | none | — |
| Regression | upgrade/downgrade/renewal/quota-rollover **must not break** | `subscription.service.ts:687-729` |
| Cross-phase | P4→P5 (subscription state feeds gating); **X6** naming/harga = sequencing blocker | — |

**Verdict: HIGH-RIPPLE** (money + queue processors) — isolated from auth-shape, high within payments.

### P5 — Subscription Lifecycle Gating

| Dim | Assessment | Evidence |
|---|---|---|
| Service | FE `proxy.ts` (all routes), auth-service (`handleSubscriptionExpired:704`, login gate), people-service (`deactivateOrganizationMembers`), api-gateway `ApiKeyGuard` | — |
| Shared behavior | **HIGHEST** — JWT/session shape; `firstRedirect[]` all routes; login gate `!isActive`; `deactivateAuthByUserId`; `ApiKeyGuard` 11 controllers | see §0 |
| Data/schema | session/JWT claim addition; **semantic change to `isActive`** (`app.service.ts:360-365`) | — |
| API/queue | `EventTypeEnum.SUBSCRIPTION_EXPIRED` RabbitMQ (people→auth `app.controller.ts:696-716`); expiry processor | — |
| RBAC | API-key path must honor owner-ceiling (X2/P6) | — |
| Regression | **MEMBER_DELETED / admin-deactivate / self-deactivate MUST keep blocking login** (X3); every route goes through proxy | `app.controller.ts:635,742` |
| Cross-phase | **P5↔P1** (X3), **P5↔P2** (X1), **P5↔P4** (state), **P5↔P6** (X2 ceiling) | — |

**Verdict: HIGH-RIPPLE (highest).** G5-e (skip `deactivateAuthByUserId` for expired) is the single most dangerous change. `handleSubscriptionExpired` at `:704` must be **patched locally**, never the shared function — 3 other paths depend on the block-login semantics.

### P6 — Custom Mode (KYB upgrade)

| Dim | Assessment | Evidence |
|---|---|---|
| Service | company-service, payment-service (isCustom), auth-service (RBAC), api-gateway system/superadmin | — |
| Shared behavior | **HIGH** — RBAC `Role.permission[]` (reuse, don't rework); onboarding 4-state reuse; upgrade engine reuse; API-key path (X2) | `role.schema.ts:37` |
| Data/schema | new per-company `kybUnlocked` flag, feature-flag, custom package↔company binding. No existing-data migration. | review §16.7 |
| API | superadmin assign package; KYB unlock; `getPackages` filter `isCustom:false` must stay | `package-pricing.repository.ts:40,53` |
| RBAC | **HIGH** — ceiling + SUPER_ADMIN bypass (PR-4); C-sa hybrid = RBAC reuse + thin feature-flag | — |
| Regression | custom hidden from self-serve; approval flow (kept for custom) | — |
| Cross-phase | X1 (keep approval for custom), X2 (API-key ceiling), C6-f REJECTED = standalone P0 | — |

**Verdict: HIGH-RIPPLE** (new subsystems + RBAC) — additive, no existing-data migration.

### P7 — Account Recovery & Email Change

| Dim | Assessment | Evidence |
|---|---|---|
| Service | auth-service (reset-password, send-email-verification, NEW confirm-email) | `auth.controller.ts:416,447,483` |
| Shared behavior | token model shared with P2 (verif); anti-takeover binding | — |
| Data/schema | email change touches **identity** (collides with X7 normalization) | review §8.2 |
| API | reset/resend (throttle E-2); new confirm-email endpoint | — |
| RBAC | none | — |
| Regression | reset flow; resend throttle (E-2 1/60s + 5/hr) | — |
| Cross-phase | P2 (token flow reuse); **X7 collision** (email identity) | — |

**Verdict: ISOLATED** — additive token flow; satu identity coupling ke X7 (email migration). Confirm-email-change baru tapi tak sentuh shared surface (bukan JWT/proxy/RBAC). (Catatan: label "ISOLATED→MEDIUM" di draft awal dikonsolidasikan ke ISOLATED — taxonomy binary HIGH/ISOLATED.)

---

## 2. Impact Matrix — per Work-item X1-X7

### X1 — D9 approval-removal (non-custom self-serve) — HIGH-RIPPLE

| Dim | Assessment |
|---|---|
| Service | auth-service (`handleEventApprovedCompany`/`Reject` `app.controller.ts:504-582`), FE onboarding |
| Shared behavior | **HIGH** — `OnboardingStatusEnum` written to auth.schema (`:103-107`) **and** session.schema (`:96-100`) → JWT `onboardingStatus` → `proxy.ts:406` → FE `useLoginForm.ts:38` + `ManageOnboardingPage.tsx:19,40` |
| Data/schema | state-machine rework; must be **conditional**, not removal (custom still needs it) |
| API/queue | `COMPANY_APPROVE`/`COMPANY_REJECTED` RabbitMQ events |
| RBAC | none |
| Regression | KYB/custom approval (P6); `proxy` onboarding redirect for legacy accounts |
| Cross-phase | **couples P2↔P5↔P6**; reverses AUTH-07 |
| **Verdict** | **HIGH-RIPPLE** — cannot be implied in P2 happy-path; must be explicit brief behavior-change |

### X2 — API-key / widget gating + owner-ceiling — HIGH-RIPPLE (security leak)

| Dim | Assessment |
|---|---|
| Service | api-gateway `ApiKeyGuard`, **11** open-controllers, `auth.open.controller.ts` |
| Shared behavior | **HIGH** — guard is the only auth for 11 open endpoints; license-key path unauthenticated (`:53`) |
| Data/schema | none |
| API | all `@ApiKeyAuth()` endpoints; `GET /auth/api-key?licenseKey=` |
| RBAC | API-key permission must ⊆ owner (P6) |
| Regression | widget/API send-message/broadcast/ticket must keep working for ACTIVE tenants |
| Cross-phase | **P5 + P6** |
| **Verdict** | **HIGH-RIPPLE** — confirmed 0 subscription/expired/quota check in `api-key.guard.ts`; `getApiKeyByLicenseKey` (`app.service.ts:462`) resolves token with no subscription check. Expired tenant still sends via 11 endpoints. |

### X3 — deactivateAuthByUserId 4-path split — HIGH-RIPPLE

| Dim | Assessment |
|---|---|
| Service | auth-service `app.service.ts:360`, `app.controller.ts:635/704/742`, gateway `auth.controller.ts:588/629` |
| Shared behavior | **HIGH** — shared function, 4 caller paths, feeds login gate `!isActive` |
| Data/schema | none |
| API/queue | MEMBER_DELETED / SUBSCRIPTION_EXPIRED / USER_DEACTIVATED events |
| RBAC | admin-deactivate uses `MemberSettingPermission.UPDATE` (`:588`) |
| Regression | **MEMBER_DELETED, admin-deactivate, self-deactivate must keep blocking login** |
| Cross-phase | **P1 + P5** |
| **Verdict** | **HIGH-RIPPLE** — verified 3 call-sites / 4 paths (doc's "2 jalur" undercounted). Fix must be scoped to `:704` only. |

### X4 — Session-management — ISOLATED

| Dim | Assessment |
|---|---|
| Service | FE session UI; auth-service session list/terminate (missing) |
| Shared behavior | LOW — fields exist (`deviceId:75`,`deviceInfo:81`,`location:87`,`lastActivity:106`); `deleteAllSessionsByUserId:303`,`deleteActiveSessionByUserId:274` exist; no list/remote-terminate |
| Data/schema | none |
| API | new list/terminate endpoints |
| RBAC | self-scope only |
| Regression | force-logout (expired/admin) is by-design delete-all — **don't break** |
| Cross-phase | additive to P1 |
| **Verdict** | **ISOLATED** |

### X5 — CAPTCHA / anti-bot — ISOLATED

| Dim | Assessment |
|---|---|
| Service | FE register/invite; BE middleware hook |
| Shared behavior | LOW — grep captcha = **0 hits**; additive pre-validation hook |
| Data/schema | none |
| API | register / invite / lockout |
| RBAC | none |
| Regression | happy-path friction (risk-based, off day-1) |
| Cross-phase | P1 (lockout-DoS) + P2 + P3 |
| **Verdict** | **ISOLATED** (additive touch, risk-based rollout) |

### X6 — Naming + harga paket lock — ISOLATED

| Dim | Assessment |
|---|---|
| Service | doc/canvas only |
| Shared behavior | none (sequencing) |
| Data/schema | package data finalization (no migration) |
| API | none |
| RBAC | none |
| Regression | P4 D4/D5 canvas only |
| Cross-phase | prasyarat P4 |
| **Verdict** | **ISOLATED** (sequencing blocker, not code-ripple) |

### X7 — Email-normalization migration — HIGH-RIPPLE

| Dim | Assessment |
|---|---|
| Service | auth-service (DTO/schema/query), DB |
| Shared behavior | **HIGH** — email = identity key across register/login/reset/invite |
| Data/schema | **HIGHEST migration** — touches EXISTING data: audit collisions, manual resolve, case-insensitive unique index (4 ordered steps) |
| API | register/login/reset/invite queries |
| RBAC | none |
| Regression | existing accounts risk merge/collision |
| Cross-phase | P2 (register) + P7 (email change) |
| **Verdict** | **HIGH-RIPPLE** — only item touching existing identity data; needs dry-run + backup + separate track |

---

## 3. Summary Matrix

| Item | SHARED-BEHAVIOR | DATA-MIGRATION | API/QUEUE | RBAC | Verdict |
|---|---|---|---|---|---|
| P1 Login | LOW (surface only) | none | medium | none | **ISOLATED** (+X3 HIGH) |
| P2 New Register | **HIGH** (X1) | **HIGH** (X7) | **breaking** | none | **HIGH** |
| P3 Register Member | LOW | none | exists | **HIGH** | **HIGH** |
| P4 Subscribe | LOW (auth) / **HIGH** (money) | low | **HIGH** (queue) | none | **HIGH** |
| P5 Gating | **HIGHEST** | medium | **HIGH** | medium | **HIGH** |
| P6 Custom Mode | **HIGH** | low | medium | **HIGH** | **HIGH** |
| P7 Recovery | LOW | medium (identity) | medium | none | **ISOLATED** |
| X1 approval-removal | **HIGH** | medium | medium | none | **HIGH** |
| X2 API-key gating | **HIGH** | none | **HIGH** | medium | **HIGH** |
| X3 4-path split | **HIGH** | none | medium | medium | **HIGH** |
| X4 session-mgmt | LOW | none | low | low | **ISOLATED** |
| X5 CAPTCHA | LOW | none | low | none | **ISOLATED** |
| X6 naming lock | none | none | none | none | **ISOLATED** |
| X7 email migration | **HIGH** | **HIGHEST** | medium | none | **HIGH** |

**Count: 5 phase HIGH-ripple (P2,P3,P4,P5,P6), 2 isolated (P1,P7); 4 work-item HIGH (X1,X2,X3,X7), 3 isolated (X4,X5,X6).**

---

## 4. Top Ripple Risks (ranking)

1. **X3 + P5 G5-e — `deactivateAuthByUserId` (`app.service.ts:360`).** Global change → MEMBER_DELETED/admin/self-deactivate leak login. Must patch only `app.controller.ts:704`.
2. **X2 — API-key/widget (`api-key.guard.ts` + 11 open-controllers).** Zero subscription check → expired tenant bypasses FE route-lock via API. P5 without X2 = security hole.
3. **X1 — `OnboardingStatusEnum` (`session.schema:96`, `proxy.ts:406`).** Shared by session→JWT→all-routes + FE login redirect. Must be conditional (custom keeps approval), not removal.
4. **P5 JWT/claim shape — `jwt.strategy.ts:57-87`.** Every authenticated request; zero-perf constraint (claim, not per-request fetch).
5. **X7 — email normalization.** Only existing-data migration; dry-run + collision audit mandatory.
6. **owner-ceiling (P3/P6) — 0% implemented.** New write-path guards on RBAC core (`role.schema.ts:37`) incl. API-key path.

## 5. Protected Behavior (must appear in every brief that touches the item)

- `deactivateAuthByUserId` semantics for MEMBER_DELETED (`:635`), admin-deactivate (`:742`), self-deactivate (`:629`) — block login.
- Grace=ACTIVE then EXPIRED (`subscription.constant.ts:70`, `subscription-expiry.processor.ts:95-109`).
- Upgrade/downgrade/renewal/proration/quota-rollover engine (P4).
- Approval gate for custom/KYB (`app.controller.ts:504-582`) — survive X1.
- `getPackages` `isCustom:false` filter (`package-pricing.repository.ts:40,53`).
- Force-logout delete-all by-design (X4 must not weaken).

---

## 6. Missed Coupling Surfaces (reviewer gate, code-verified 2026-10-29)

> Ditambahkan setelah reviewer pass (mimo-2.6-pro). 3 permukaan coupling yang matrix §1-§2 lewatkan — semua MATERIAL, memperluas scope X2/P5/X4/P4. Verified code-level.

### 6.1 WebSocket auth layer — MEMPERLUAS X2 + melemahkan P5/X4 (HIGH)

**`WsAuthGuard` (`api-gateway/src/guards/ws-auth.guard.ts`) adalah permukaan auth KETIGA** (selain JWT REST + ApiKeyGuard REST) yang TIDAK tercantum di matrix:
- **API_KEY path** (`:100-114`): socket connect via `validateApiToken` — **sama dgn ApiKeyGuard, 0 subscription check**. → **X2 ripple di bawah-scope:** bukan cuma 11 REST open-controller; **WS conversation/ticket gateway juga bocor** untuk tenant EXPIRED. Gating subscription harus di `ws-auth.guard.ts` juga.
- **BEARER path** (`:104,119` `validateBearer`): JWT + cached USER, **TIDAK cek `isActive`/session-invalidation**, dan **tidak ada socket-disconnect saat force-logout** di auth-service. → **P5 gating & X4 remote-terminate TIDAK efektif untuk live socket**: user yang expired/di-force-logout **tetap tersambung** di WS sampai socket putus sendiri.

**Konsekuensi brief:**
- **X2 scope** +: subscription check di `WsAuthGuard` API_KEY path.
- **P5 scope** +: mekanisme **socket-disconnect-on-invalidation** (saat SUBSCRIPTION_EXPIRED/force-logout → tutup socket aktif). Tanpa ini, route-lock FE + ApiKeyGuard REST tetap bocor via WS yang sudah connect.
- **X4 scope** +: remote-terminate harus tutup socket, bukan cuma hapus session record.

### 6.2 notification-service reminder/comeback pipeline — coupling P4 + P5 (MED)

Pipeline reminder tak tercantum: `SUBSCRIPTION_REMINDER_SCHEDULE/SEND/CANCEL` + `SUBSCRIPTION_COMEBACK_SCHEDULE/SEND` (`reminder-execution.processor.ts:243,263-266`, keyed ke `gracePeriodEndDate`), di-emit dari payment-service (`auto-renewal.processor.ts:300`, `payment.service.ts:729`) + in-app `NotificationTypeEnum.SUBSCRIPTION_EXPIRED`.

**Konsekuensi:**
- **P4** (renewal) → harus `cancelReminders` saat renew (sudah ada? verifikasi) — queue coupling.
- **P5** (G5-e ubah semantik "expired") → reminder/comeback yang di-schedule ke user **harus konsisten** dgn behavior gating baru (user di-remind "expired" padahal G-3 bilang masih bisa login → copy harus align).
- Basis banner H-10 (G-2) sebenarnya **sudah ada di pipeline ini** — reuse, bukan bangun baru.

### 6.3 Mobile app consumer — regression scope P2 (MED)

`PATCH /auth/deactivate` didokumentasi `auth.controller.ts:604` "for **mobile** … no user id in path". Matrix regression row hanya sebut FE components. **Mobile client juga consumer:**
- **P2** breaking `RegisterDto` split + endpoint set-credential baru → **mobile register flow ikut berubah** (bukan cuma web).
- **X3** self-deactivate (`:629`) = jalur mobile.
- Brief P2/P1 harus cantumkan **mobile** di regression scope + koordinasi rilis mobile app (versi API).

### 6.4 Ringkas tambahan scope

| Miss | Fold ke | Severity | Bukti |
|---|---|---|---|
| WS API_KEY tanpa sub-check | X2 (+WS) | HIGH | `ws-auth.guard.ts:100-114` |
| WS BEARER tanpa isActive + no disconnect-on-logout | P5 + X4 | HIGH | `ws-auth.guard.ts:104,119` |
| notification reminder/comeback pipeline | P4 + P5 | MED | `reminder-execution.processor.ts:243,263` |
| mobile consumer (register + self-deactivate) | P2 + P1 | MED | `auth.controller.ts:604` |

> **Revisi verdict:** klasifikasi HIGH/ISOLATED matrix §3 tetap valid, TAPI **X2 & P5 ripple lebih luas** dari yang tercatat (menyentuh WS layer). Socket-disconnect-on-invalidation (6.1) = **gap keamanan baru** yang setara X2 — tanpa itu, seluruh strategi gating P5 bocor via live socket. Masuk brief P5 sebagai in-scope wajib.
