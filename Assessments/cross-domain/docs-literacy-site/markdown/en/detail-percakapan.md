# Conversation Detail

> Inbox & Conversations · ok · `detail-percakapan`

The Conversation Detail panel is where all non-chat context comes together: who the customer is, who is handling them, which tags apply, which business attributes are attached, and everything that has happened across the conversation.

Audience: Agents · Supervisors · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What Conversation Detail is

The panel to the right of the Chat Room that carries the non-chat context: who the customer is, who is handling them, which tags and attributes apply, and everything that has happened across the conversation.

## Panel section order

Verified against dev-app: the panel is titled **Conversation Detail** with five sections in order — **Conversation Assignment**, **SLA**, **Conversation Attributes**, **Session Detail**, then **Conversation Log** — closed by a **Close** button. Customer data sits inside Session Detail, not as its own section.

| Section | Contents |
| --- | --- |
| Conversation Assignment | Team Inbox and the assignee list; an Add More button adds another assignee |
| SLA | All four metrics at once: FRT, TTC, RLT, and Wait Time — TTC shows "paused" while the clock is stopped |
| Conversation Attributes | Conversation ID, Channel Source, Connected Account (e.g. "Whatsapp Web"), and Created At |
| Session Detail | The customer data collection: Name, Phone Number (masked), Conversation History, and a "See all" link |
| Conversation Log | Customer Tag and Relations (e.g. AWB) — shown at the bottom of the panel |
| Customer data | Name, phone (masked per role), email, location, OS, and browser |
| Tags | Tags currently applied to the conversation |
| Linked ticket | Tickets created from or linked to this conversation |
| Media & files | Images, audio, video, and documents sent in this conversation |
| Pinned messages | Pinned message list; click one to jump to the original |
| Internal notes | Team notes for this conversation |
| History & events | Every earlier conversation with the same customer, plus the event trail |

## Assignment

The assignment section renders two distinct states:

| State | What appears |
| --- | --- |
| Unassigned | An Unassigned label and a button to assign an agent |
| Assigned | An avatar chip + name for each assignee; agents can be added or removed |

**Team Inbox is required and there is exactly one.** Assignees can be more than one. Changes appear immediately without reloading the panel.

## SLA in the detail panel
- **First Response Due** — the countdown shows while the conversation is still unassigned.
- **Time to Close Due** — the countdown to the resolution deadline.
- Once passed, a red **SLA breached** badge appears.
- **RLT** and **Wait Time** are shown as measured metrics without a threshold or breach state in this phase.

SLA values are computed live on the service side rather than stored as a single number on the conversation, so they always reflect the current state.

## Attributes and additional fields

Beyond the built-in attributes, a conversation can carry **additional fields** (custom attributes) that an Admin fills in or that are pulled from an external API. An additional field can be flagged as sensitive, and when it is, its value follows the per-role masking policy.

Fields sourced from an external API are **read-only** in the panel; fields a person can edit are marked as editable.

## History and events

Events are recorded chronologically: assignment, SLA changes, status changes, tag changes, and team changes. The conversation history shows **all** earlier conversations with the same customer — not just this session — so the agent gets full context.

> **Note for group conversations** — History on group conversations is still limited and not as complete as 1:1 conversations. This is a known limitation, not an outage.

## Reminders

> **Soon** — Conversation reminders and snooze are not available yet. This section will appear once those features ship.

## Possible messages
**

| Message | When |
| --- | --- |
| Failed to load conversation detail. Try again. | Two people edited the same field |
| Conversation not found. | Linking a conversation that is already linked |
| Something went wrong while fetching the data. Reload the page and try again | The tag or pinned-message count exceeded its limit |
| Access denied | Editing a field your role is not allowed to change |
| No history | Room history is unavailable for this conversation |

## Example detail panel

`text

**Assignment** Sales Team `Ayu Bima `
**First Response Due** 4 min left **Time to Close Due** 3 h 12 min
**Channel** WhatsApp Web · +62 812-0000-1234 **Started** 25 Nov 2026 09.15
**Tags**` — VIP Return `
**Linked ticket** #TCK-2026-0412 — Waiting for warehouse confirmation
`

Assignment and SLA always sit at the top because those two decide who is handling the case and how urgent it is.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Detail.md`
- `Memory/global-memory.md`

## Related pages
- [Chat List & Navigation](chat-list.md)
- [Chat Room](chat-room.md)
- [Assignment & Bulk Actions](assignment.md)
- [Roles & Access](peran-akses.md)
- [Ticket Detail](ticket-detail.md)
