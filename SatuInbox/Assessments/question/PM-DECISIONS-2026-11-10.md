# PM decisions needed: new-auth-flow + subscription release (as of 2026-11-10)

Prepared by orchestrator-coder for PM Dany Christian. Answer each row. Rows marked SYNC are already answered by PM and only need the documents updated. Rows marked DECIDE need a new answer.

Current state: PRD subscribtion-new v0.11 and TRD v0.21 are both Draft, NOT frozen, PRE-BRIEF (GOV-1). Nothing here authorises implementation.

## A. Freeze gate (most important)

| # | Decision | Options | Recommended | Your answer |
|---|---|---|---|---|
| A1 | Keep the GOV-1 bypass (PRE-BRIEF), or start Brief → Gate A → Freeze now for the PRD and TRD set? | (a) Start Brief → Gate A → Freeze now (b) Keep bypass; freeze later, before any implementation card (c) Other | (a) before any implementation card | |

## B. Decisions still open

| # | Item | Question | Options | Recommended | Your answer |
|---|---|---|---|---|---|
| B1 | Reminder timing conflict | PRD S3 uses reminders H-3/H-0 (labelled ASSUMED, A-8). P5 banner uses H-10. Which schedule is the source of truth? | (a) H-3/H-0 (S3) (b) H-10 (P5) (c) Keep both by purpose: dunning reminders H-3/H-0, banner H-10 | (c) if both are intended, otherwise (a) | |
| B2 | Email change counting point | "1 change per 24 h" is set. Does a rejected or failed attempt count? Is the window rolling 24 h or calendar day? | (a) Successful change only, rolling 24 h (b) Every request, rolling 24 h (c) Calendar day, successful only | (a) | |
| B3 | Legacy-package remap (OQ-17) scope | The rule is locked. The package table is blocked until the legacy-package list is pulled from runtime (OQ-S5-1). Is the table needed before freeze, or only before the migration release? | (a) Before freeze (b) Before migration release only | (b) | |
| B4 | Who pulls the legacy-package list (OQ-S5-1)? | It needs production read access. | (a) Engineering with prod read access (b) Ops (c) Other | (a) | |
| B5 | Lead-days ruling | RC-1 draft says `release_notice_lead_days` was "fixed by PM ruling 2026-11-09". No changelog records it. Did that ruling happen? | (a) Yes; record it now with the value (b) No; set at schedule time (c) Not sure; check | (b) | |
| B6 | APIBayar vendor question (G-3) | Send the vendor question: do you publish fixed webhook source IPs? Who sends it? | (a) PM sends (b) Eng sends (c) Not needed; close G-3 as N/A | (a) | |
| B7 | Release dates (before send only) | P1 release date, subscription-gating release date, RC-1 send date, support contact. Needed before customer send, not before freeze. | (a) Set now (b) Set at schedule time | (b) | |

## C. Already answered by PM on 2026-11-10 (SYNC only; confirm the wording)

| # | Item | PM answer | Where recorded now | Needs |
|---|---|---|---|---|
| C1 | OQ-R2 expired behaviour | (a) D-P5-1 alone. `expired` is not moved to `suspended`. | pm-decision-packet A1 only | Sync to PRD v0.12 and TRD v0.22 |
| C2 | G-1 timingSafeEqual | Release blocker (a) | packet B1 only | Sync |
| C3 | G-2 rotation ownership | Shared (Ops + Backend) | packet B2.a only | Sync |
| C4 | G-2 cutover method | Two-secret window (a); needs a backend guard card after GOV-1 | packet B2.b only | Sync |
| C5 | G-3 IP allowlist | Pending vendor reply; not a release blocker either way | packet B3 only | Sync |
| C6 | OQ-17 remap table | Blocked; do not invent the table | packet C1 only | Sync |
| C7 | RC-1 notice content | Approved; not sendable until §B7 is set | rc1-release-notice-final-pm.md §6 | None |

## D. Deferred by user (SYNC only)

| # | Item | Decision | Where recorded |
|---|---|---|---|
| D1 | OQ-R4 tenant sizing | Deferred to a pre-release engineering task with production read access (user, 2026-11-10) | TRD v0.21 §11.3 |

## E. Answer summary (PM answered 2026-11-10 — all per recommendation)

- A1 freeze gate: **(a)** Start Brief → Gate A → Freeze now, before any implementation card. GOV-1 still applies (freeze ≠ authorisation to code).
- B1 reminder source: **(a)** H-3/H-0 (S3/dunning) is the single source of truth. The P5 pre-expiry banner H-10 (P5-N6) is **dropped**. All reminders fire H-3 and H-0 relative to the invoice due date. CONSEQUENCE (behavior removal, flagged): the pre-expiry warning window is gone — an ACTIVE tenant no longer gets a 10-days-before-endDate banner; P5-N6, R5-4 and design-spec D6 banner are removed/retired. H-10 (relative to endDate) and H-3/H-0 (relative to due date) are not the same window; dropping H-10 removes the early-warning path.
- B2 email change counting: **(a)-variant** — successful change only, rolling 24 h. Clarification (PM): failed attempts caused by the user/email side (duplicate email, bad format, unconfirmed link, token expired by neglect) **count**; failures caused by the system (email service down, internal timeout, 5xx, bug) **do NOT count**. Config `auth.emailChange.minIntervalHours` = 24; BE must classify failure (user-caused vs system-caused) before decrementing the counter.
- B3 remap timing: **(b)** Before the migration release only. Policy is LOCKED; PRD/TRD can freeze without the table filled.
- B4 OQ-S5-1 owner: **(a)** Engineering with production read access. Code-tracing task, not a PM decision.
- B5 lead-days ruling exists: **(b)** No standing ruling; `release_notice_lead_days` is set at schedule time (consistent with B7 / OQ-R3). Strike the "fixed by PM ruling 2026-11-09" claim in the RC-1 draft.
- B6 APIBayar question owner: **(a)** PM sends the vendor question (G-3). Not a release blocker either way.
- B7 release dates timing: **(b)** Set at schedule time. Indicative target 21 Nov 2026; final send date / lead days / support contact set only when QA has passed all features. Dummy contact (089123123123) is for internal placeholder only — MUST NOT appear in any customer-facing release doc.
- C1–C6: **confirm (yes)** — C1 OQ-R2 = D-P5-1 alone, `expired` not moved to `suspended`; C2 G-1 release blocker; C3 G-2 ownership shared Ops+Backend; C4 G-2 cutover two-secret window; C5 G-3 pending vendor reply (not a blocker); C6 OQ-17 table blocked (do not invent). C7 RC-1 content approved, not sendable until B7 set.

### E.1 Items left genuinely OPEN after this answer (not blockers for freeze)

- **OQ-P8-1 (Lincah OAuth, = F-1):** HELD / BACKLOG. Blocks P8 only. P8 excluded from the first freeze scope; revived when the Lincah team delivers the endpoint contract (authorize/token/userinfo + `email_verified` scope).
- **OQ-R3 (release comms config values):** OPEN by design — set at schedule time / post-QA (see B7). Copy RC-1 already APPROVED.
- **OQ-R4 (tenant sizing):** DEFERRED to pre-release engineering checklist (prod read access). Not a PRD/TRD finalization blocker; MUST be answered before the subscription-gating release ships.
- **OQ-S5-1 (legacy-package list pull):** engineering code-tracing (B4 owner). Input #1 to the OQ-17 remap table.
- **OQ-S5-3 (debt vs abandoned-draft marker in `billing_cycles`):** TRD-only implementation detail, engineering.

### E.2 SYNC actions (documents to update to carry these answers)

1. PRD-subscription-redesign → v0.12; TRD → v0.22: carry C1 (OQ-R2 CLOSED), RI-1 `expired` clause struck.
2. TRD §11.4 / PRD §21.7: record A1, B1(a — drop H-10), B2(a-variant), B3(b), B4(a), B5(b), B6(a), B7(b) as answered.
3. RC-1 draft: strike the "fixed by PM ruling 2026-11-09" lead-days claim (B5).
4. First freeze scope: exclude P8 (OQ-P8-1 held).
5. B1 drop H-10: remove/retire P5-N6 (banner pre-expiry H-10), R5-4 reminder schedule, design-spec D6 banner + P5 §12.5 flow. TRD §6.5.4 / P5 slice: H-3/H-0 (due-date-relative) is the only reminder schedule. Flag as a behavior removal (no early pre-expiry warning).
