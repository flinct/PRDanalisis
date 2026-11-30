# Ticket Detail

> Tickets · ok · `ticket-detail`

Ticket Detail puts the conversation in the middle and all ticket context in the right sidebar, so an agent can reply to the customer and change status without leaving the page.

Audience: Agents · Supervisors · Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What Ticket Detail is

One screen that places the conversation in the middle and all ticket context in the right sidebar, so an agent can reply and change status without leaving the page.

## The detail opens as a dialog

> **Verified against dev-app** — Ticket Detail opens as a **dialog/modal over the list page**, not a separate page — the URL stays at `/ticketing`. The dialog header carries the ticket title, a **Snooze** button, and **Close**, while the composer has an **Internal note** tab with a **Send** button.

## Page layout

| Area | Contents |
| --- | --- |
| Header | Ticket title, ID badge, one indicator badge, status dropdown, the main action button on the right |
| Meta row (right-aligned) | Channel label, submission date, and last activity time (relative) |
| Description | Read-only text; a pencil appears on hover; double-click to edit |
| Conversation | Messages oldest at the top, newest at the bottom |
| Composer | Pinned to the bottom of the conversation column, with two tabs and Attach/Send buttons |
| Sidebar | Assignee → SLA → Ticket attributes → Client data → Linked conversation → Activity log |

## A single indicator badge

| Condition | Badge |
| --- | --- |
| A customer reply is needed and the ticket is not closed | Needs reply |
| No reply needed, an assignee exists, not closed | Being handled |
| The ticket is closed | No badge |

## Composer: two tabs that never mix

| Tab | What sending does |
| --- | --- |
| Reply to customer | The message goes out through the customer channel |
| Internal note | The message is stored as an internal note with an Internal badge and different styling |

Each tab keeps its own draft per ticket per session, so switching tabs does not erase what you typed. When the ticket is closed, sending is disabled and a note appears: **Ticket closed. Reopen to reply.**

In an internal note, mentions (`@`) are only available on this tab — at most 20 unique mentions per note. A message born from the room shows an origin marker: **From ticket #…**.

## Creating a ticket from here

The creation form on the Ticket page uses the same field order as creating from a chat bubble: **Ticket Type → Assignment → Tag → Title → Priority → Description → Additional Fields**. There is no conversation preview, because no bubble was selected.
**

| Chat selection rule | Applies |
| --- | --- |
| Number of bubbles | Exactly one. More than one is blocked with Select only one message to create a ticket |
| Bubble already linked | Cannot be used for another ticket |
| Ticket type | Required before submit; it determines which additional fields appear |
| Team Inbox & assignee | Both optional and not mutually locking; assignees are filtered to the members of the chosen Team Inbox |
| Tag limit | Maximum 20 tags per ticket |
| Required fields | Title, Priority, Description |

## Sidebar: section by section

### Assignee

Team Inbox is an editable dropdown; assignees are a multi-select. When empty it shows **Unassigned**. Every change is recorded in the activity log.

### SLA

The section can be collapsed. When collapsed, it shows compact chips for the **FRT** and **Resolve** time remaining. If the deadline has passed, the number is negative and visually emphasized. For finished tickets the countdown is hidden.

### Ticket attributes

The ticket type appears as read-only text, followed by custom fields for that type: text, choice, date, and attachment. Locked fields appear as plain text; editable fields appear with input controls and their changes go into the activity log.

### Client data

Only Name, Email, Phone, and client tags. Contact fields unavailable for that channel are hidden rather than left blank.

### Linked conversation

This section appears only when a conversation is linked: conversation name, last message excerpt, and relative time. If the linked conversation is deleted, the section shows an unavailable state.

### Activity log

Shows at most five recent activities, with a **View all** button when there are more. Recorded types: assignment changes, status changes, close/reopen, priority changes, adding or removing tags, custom field changes, and description changes. When there is nothing yet, **No activity yet.** appears.

## Closing and reopening

The **Close** button marks the ticket closed and disables the composer; **Reopen** brings it back. Both are recorded in the activity log.

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Failed to load data. Try again later. | The ticket data failed to load entirely |
| Failed to load conversation detail. Try again. | The conversation bubble history could not be fetched |
| Conversation not found. | The linked bubble points to a conversation that is no longer accessible |
| Reopen this ticket? | An action was sent on a ticket that is already finished |
| Access denied | A role not allowed to change this ticket |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/ticketv2/PRD Ticket - Ticket Detail.md`
- `PRD/ticketv2/PRD Ticket - Ticket Room.md`
- `PRD/ticketv2/PRD Ticket - Create Ticket Consistency Patch.md`

## Related pages
- [Ticket List](ticket-list.md)
- [Ticket SLA](ticket-sla.md)
- [Ticket Workflow Settings](ticket-workflow-setting.md)
- [Conversation Detail](detail-percakapan.md)
- [Chat Room](chat-room.md)
