# Ticket SLA

> Tickets · ok · `ticket-sla`

The ticket SLA measures two things: how quickly a ticket gets its first response, and how quickly it is resolved. Both are computed per ticket type, so different types may have different deadlines.

Audience: Admins · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Ticket SLA is

Two deadlines that measure ticket service quality: how quickly a first response is given, and how quickly the problem is resolved. Both are computed per ticket type.

## The two main metrics

| Metric | Starts counting | Stops |
| --- | --- | --- |
| FRT — First Response Time | When the ticket is created (or the agent's first response) | When the agent's first reply is delivered to the customer |
| TTC — Time to Close | When the ticket is created, while its status is not finished | When the ticket becomes resolved/closed |

Beyond that, each stage has its own SLA computed cumulatively per stage, excluding any paused interval.

## When the clock runs

| Ticket status | Who holds the ball | Clock |
| --- | --- | --- |
| Submitted / In Progress | The agent | Running |
| Waiting on Customer | The customer | Paused |
| Resolved / Closed | The agent | Stopped |
| Reopened | The agent | A new cycle starts |

> **A simple rule** — The SLA only runs while the **agent** holds the ball. Once the ball is with the customer, every clock (FRT, TTC, and stage) stops.

Ticket status stands on its own apart from the SLA cycle — the SLA runs on stages that are not finished even when the ticket status does not change.

## Reopening means a new cycle

When a closed ticket is reopened, the SLA starts a new counting cycle rather than resuming the remaining time of the old one. Each cycle carries its own marker so reports do not mix old and new cycles.

## The settings that apply

Durations are configured per ticket type on the workflow settings page: **First Response Time**, **Time to Close**, plus a duration per stage. One reminder is allowed per metric and per stage.
**

| Reminder rule | Value |
| --- | --- |
| Number of reminders | One per metric (FRT, TTC) and one per stage |
| Duration unit | Minutes, hours, days |
| Value limit | Integer 1–999 |
| Condition | The reminder duration must be smaller than the SLA duration — otherwise the save is blocked with The reminder must be smaller than the SLA duration |

## Pause policy while waiting for the customer

There is one global switch: **Pause SLA while waiting for the customer's reply**. When on, FRT, TTC, and every stage SLA stop while the ticket sits in Waiting on Customer status, then resume with the same remaining time once the status changes.

## Settings changes do not apply retroactively

SLA values, reminders, and the pause policy are frozen when a cycle begins. Changing the settings only affects new cycles; a cycle already running keeps its old values. This is deliberate so a deadline already promised does not shift mid-flight.

## Who receives reminders and breach notices

| Recipient | Condition |
| --- | --- |
| Supervisor | Has access to that ticket when the reminder or breach occurs |
| Assignee | Currently holding the ticket at that moment — if the ticket is unassigned, no notification goes to an assignee |

Reminder and breach notifications go straight to the ticket detail. A breach still happens even when reminders are not enabled.

## Dashboard summary

A Supervisor sees two figures: **SLA Nearing Breach** and **SLA Breached**, within their scope. Click either to open an already-filtered list ordered by urgency.

## Possible messages
**

| Message | When it appears |
| --- | --- |
| The reminder must be smaller than the SLA duration | The reminder value equals or exceeds the SLA duration |
| Duration is required | The SLA duration was left empty |
| Duration must be between 1 and 999 | The duration is outside the accepted range |
| Value must be at least 1 | The number entered is zero or negative |
| Access denied | A role other than Admin tried to change the SLA (permissionDenied) |

> **Scope of this page** — This page only sets out the metrics and rules already decided. How a *snoozed* ticket behaves against the SLA is not described here because it is still awaiting a product decision.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/SLA conversation n ticket/PRD Ticket - SLA ticket.md`
- `PRD/Conversationv2/PRD - SLA Engine Contract (Conversation x Ticket).md`
- `Memory/global-memory.md`

## Related pages
- [Ticket Detail](ticket-detail.md)
- [Ticket Workflow Settings](ticket-workflow-setting.md)
- [Ticket List](ticket-list.md)
- [Conversation SLA](sla-percakapan.md)
- [Analytics by Role](analitik-role.md)
