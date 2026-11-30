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

## E. Answer summary (fill in and return)

- A1 freeze gate: ______
- B1 reminder source: ______
- B2 email change counting: ______
- B3 remap timing: ______
- B4 OQ-S5-1 owner: ______
- B5 lead-days ruling exists: ______
- B6 APIBayar question owner: ______
- B7 release dates timing: ______
- C1–C6: confirm (yes / change to: ______)
