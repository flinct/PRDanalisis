# Tickets vs Conversations

> Tickets · ok · `ticket-ringkasan`

A conversation is a dialogue; a ticket is work. A conversation can finish in a single reply, while a problem that needs follow-up — a stock check, a refund, a reshipment — is better recorded as a ticket with an owner, a deadline, and an audit trail.

Audience: Agents · Supervisors · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What a Ticket is

A unit of work for a problem that does not finish in one reply. A ticket has an owner, a deadline, and an audit trail — three things an ordinary conversation does not have.

## The core differences

| Aspect | Conversation | Ticket |
| --- | --- | --- |
| What is tracked | The dialogue with the customer | Resolving one problem |
| Status | open / closed | open / close, plus a snooze state |
| Owner | Conversation participants | Assignee (more than one allowed) + one Team Inbox |
| SLA | FRT and TTC per channel | FRT, TTC, and per-stage SLA |
| Audit trail | Conversation events | An activity log for every field and status change |
| Can stand alone | Always exists | Can be created without a conversation (from the Ticket page) |

## Two SLAs running at the same time

When a conversation becomes a ticket, both have their own SLA and neither overrides the other: the **conversation SLA** measures how fast you reply to the customer, while the **ticket SLA** measures how fast the problem is resolved. Reports separate the two so response performance is not hidden by long resolution times.

> **The difference in pause rules** — The ticket SLA stops counting while the status is *Waiting on Customer*. The conversation SLA only pauses TTC, never FRT.

## When to create a ticket
- The problem needs steps that do not finish in one reply (team coordination, documents, a refund).
- The customer needs follow-up with a deadline that can be audited.
- The same issue keeps recurring and needs grouping.
- You need a long internal record the customer should not see.

## Three ways to create a ticket

| Path | Context it carries | Note |
| --- | --- | --- |
| From a single chat bubble | The selected bubble + the source conversation | Only one bubble per ticket; a bubble already linked cannot be used again |
| From the conversation list | The conversation as a reference | Does not carry any specific bubble text |
| From the Ticket page | Form contents only | No conversation preview |

All three use the same form, with the same field order and the same validation rules.

## What happens after a ticket is created
- The ticket appears in the Ticket list and can be opened from the Conversation Detail panel.
- The source conversation shows a marker that it is linked to a ticket.
- Subsequent messages in that thread are marked as part of the ticket.
- The ticket timeline records the creation along with its source and field contents.
- The chosen assignees are notified; if the ticket only has a Team Inbox and no assignee, that team's members are notified.

## Ticket status flow

| Status | Who holds the ball | SLA |
| --- | --- | --- |
| Submitted / In Progress | The agent | Running |
| Waiting on Customer | The customer | Paused |
| Resolved / Closed | The agent | Stopped |
| Reopened | The agent | A new SLA cycle starts |

**Snooze is not a status.** A snoozed ticket keeps its previous status; snooze only postpones when it reappears, until the set time.

> **Ticket snooze is available** — Snooze here applies to **tickets**, not conversations. The options are ready-made durations (15 minutes, 30 minutes, 1 hour, 2 hours, 1 day) or a specific time, along with a reason. The ticket reappears on its own when the time is up.

## What is not available yet

> **Soon** — Related Conversations and ticket merging are not available yet. For now one chat bubble can only link to one ticket, with no automatic grouping.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Conversationv2/PRD Ticket - Ticketing V2.md`
- `Memory/global-memory.md`

## Related pages
- [Ticket List](ticket-list.md)
- [Ticket Detail](ticket-detail.md)
- [Ticket SLA](ticket-sla.md)
- [Ticket Workflow Settings](ticket-workflow-setting.md)
- [Chat Room](chat-room.md)
