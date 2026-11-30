# Concepts & Terms

> Get started · dev · `konsep-istilah`

Before touching any menu, get to know the four core objects in SatuInbox: **Channel**, **Conversation**, **Ticket**, and **Contact**. Nearly every other term is derived from these four.

Audience: Agents · Supervisors · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## Channel and Account Channel

A **Channel** is a supported message route: WhatsApp Web, WhatsApp API, Instagram, Facebook Messenger, Email, Livechat Widget, and WhatsApp groups. An **Account Channel** is one concrete account inside that channel — a specific WhatsApp number or a specific mailbox. So one channel can hold many account channels.

An account channel can be flagged as the **main account**: the default used when a feature has to pick one account automatically.

## Conversation, Room, and Message

| Term | Meaning |
| --- | --- |
| Conversation | One thread with one customer on one account channel. This is the object shown as a card in the Chat List. |
| Room | The screen where messages are read and sent for a conversation. Each conversation has exactly one room. |
| Message | A single chat bubble — text, media, or a special type (voice note, contact card). |
| Internal note | A message visible only to your team; it is never delivered to the customer. |
| Participant | An agent involved in the conversation. Participants are the source of Assigned status — no participant means the conversation is Unassigned. |

## Conversation status

A conversation has only two canonical statuses:

| Status | Meaning |
| --- | --- |
| open | The conversation is still running and can be replied to. |
| closed | The conversation is closed. A closed conversation is final by default and can be revived through reopen. |

> **Legacy terms** — The *Unassigned → Ongoing → Resolved* wording comes from an older version of the product and is no longer used. Use `open` / `closed` plus the assignment status (Assigned / Unassigned).

**Reopen** turns `closed` back into `open`. Reopen is not the same as **archive**: archiving hides a conversation from day-to-day views without changing what its status means.

## Ticket

A **Ticket** is a structured unit of work for a problem that needs follow-up beyond a single chat session. A ticket has a type, stage/pipeline, priority, custom attributes, and its own SLA — separate from the conversation SLA.

| Aspect | Conversation | Ticket |
| --- | --- | --- |
| Focus | Dialogue with the customer | Resolving the problem |
| Status | open / closed | open / close, plus a snooze state |
| SLA | FRT and TTC per channel | FRT, TTC, and per-stage SLA |
| Can be linked | Can be converted into a ticket | Can have linked conversations |

The full breakdown is on [Tickets vs Conversations](ticket-ringkasan.md).

## Contact

A **Contact** is one customer, and there is only **one global contact per customer** — not one per channel. A normalized phone number is the identity key, so the same person messaging from WhatsApp and Instagram resolves to a single contact. Duplicate detection uses that normalized number too.

## Team Inbox

A **Team Inbox** groups account channels and members into one unit of work, with an icon, a color, and routing rules. Agents see conversations through the Team Inboxes they belong to; supervisors see a wider scope.

## SLA terms

The conversation SLA is computed from four timestamps, labeled T1–T4:

| Code | Timestamp | Meaning |
| --- | --- | --- |
| T1 | The customer's first message arrives | Start of the clock |
| T2 | The conversation is first assigned to an agent | End of time spent in the queue |
| T3 | The agent's first reply the customer can see | Start of real response time |
| T4 | The conversation is closed | End of the cycle |

| Metric | Formula | Working hours |
| --- | --- | --- |
| Wait Time | T1 → T2 | Calendar time, never pauses |
| RLT (Response Lead Time) | T2 → T3 | Follows working hours |
| FRT (First Response Time) | T1 → T3 | Calendar time |
| TTC (Time to Close) | T1 → T4 | Follows working hours |

> **A rule that must always hold** — `FRT = Wait Time + RLT`. If the numbers disagree, one of the timestamps was recorded wrong — the formula is not the problem.

SLA threshold colors: green above 50% of the time remaining, yellow between 50% and 10%, red at 10% or below, or once the deadline has passed.

> **Not final yet** — How SLA behaves while a conversation is *on hold* or *snoozed*, and how it behaves after a reopen, is still awaiting a product decision. This documentation does not describe that behavior.

## Glossary ID ↔ EN

| Indonesian | English | Note |
| --- | --- | --- |
| Percakapan | Conversation | The chat thread object |
| Room | Room | The screen where you reply |
| Tiket | Ticket | Structured unit of work |
| Kontak | Contact | One global customer |
| Team Inbox | Team Inbox | Not translated |
| Account Channel | Account Channel | A concrete account inside a channel |
| Penugasan | Assignment | Conveyed through participants |
| Penutupan / buka ulang | Close / Reopen | closed → open |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Memory/global-memory.md`
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Introduction](pengenalan.md)
- [Quick Start](quick-start.md)
- [Roles & Access](peran-akses.md)
- [Chat List & Navigation](chat-list.md)
- [Tickets vs Conversations](ticket-ringkasan.md)
