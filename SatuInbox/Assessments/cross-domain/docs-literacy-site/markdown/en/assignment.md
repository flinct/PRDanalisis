# Assignment & Bulk Actions

> Inbox & Conversations · ok · `assignment`

Assignment decides who is accountable for a conversation. SatuInbox combines three paths: manual assignment, an agent pulling from the queue (*pull queue*), and automatic replacement when an agent closes a conversation.

Audience: Agents · Supervisors · Admins · Based on: 5 source files · Not verified against dev-app · Written 25 Nov 2026
## What Assignment is

The mechanism that decides who is accountable for a conversation. Without clean assignment, conversations pile up in a queue and customers wait with nobody owning them.

## Assignment status

| Status | Meaning | Who sees it |
| --- | --- | --- |
| Unassigned | The conversation waits in the queue with no agent | Supervisors and Admins, on the Unassigned tab |
| Assigned | Pulled from the queue or assigned manually | The owning agent and their supervisor |
| Closed | Closed; agents see their own, supervisors see all | Depending on scope |

Assignment status is derived from the conversation participant list: no participant means Unassigned. A conversation can have more than one assignee.

## Pulling a conversation from the queue (Get Conversation)
1. Open **Your Inbox**.
1. Next to the **Get Conversation** button there is an editable count field — it defaults to the whole queue.
1. Click **Get Conversation**. Conversations are pulled in arrival order (FIFO), not cherry-picked.
1. The conversations immediately become Assigned and appear in Your Inbox.

| Rule | Value |
| --- | --- |
| Pull order | FIFO — whatever has waited longest is pulled first |
| Count per pull | Defaults to the whole queue; minimum 1; can be reduced |
| Active conversation limit per agent | Can be enabled by a Supervisor/Admin; minimum 1 |
| Return to queue on inactivity | Optional per organization, 5–120 minutes |

> **When the queue is empty** — *No unassigned conversations available* appears and nothing is pulled. If the active conversation limit is reached, *You have reached your maximum conversation limit* appears.

## Assignment settings in Settings

Verified against dev-app: **Settings → Inbox → Assignment** has two sections.

| Section | Contents and behaviour |
| --- | --- |
| Round-robin assignment | Assigns new conversations automatically based on each member workload limit. The limit is configured on the Team Members page. There is a See Team Members link and a single switch |
| Away reasons | The list of reasons a member can pick when setting their status to "away" — on this account: aku pergi, Makan Siang, Toilet, Meeting, Coaching. There is an Add reason button |

> **The round-robin switch disables Pull Conversation** — When round-robin is on, the **Pull Conversation** button is disabled — every new conversation is assigned automatically to an available member according to their workload limit. The settings page states this directly.

## Automatic replacement

Besides manual pulling, the system also fills queues automatically: when an agent logs in and accepts a chat, when an agent closes a conversation (the slot is replaced by the next one), and through a periodic job that pulls the longest-waiting conversation first. Agents do not have to wait for a new chat to arrive on its own.

## Manual assignment
- **Assign to another agent** — a Supervisor/Admin picks an agent or team from the Unassigned tab.
- **Assign to Me** — the alternative path for agents who cannot see the Unassigned tab because of their permissions.
- **Move between Team Inboxes** — a conversation moved to another Team Inbox becomes Unassigned in the destination inbox, and the previous assignment is dropped.

## Bulk actions

Select several conversations with the checkboxes in the Chat List, then run these at once:

| Action | Effect |
| --- | --- |
| Assign / unassign | Sets or removes an agent |
| Close / reopen | Changes status open ↔ closed |
| Mark read / unread | Changes the read state |
| Star | Marks priority |
| Pin | Pins to the top of the list |
| Spam / junk | Hides it from normal views |

If one action fails in the middle of a bulk run, the remaining actions still execute and the failure is reported separately.

## Things to keep in mind
- FIFO pulling prevents *cherry-picking* — agents cannot pick the easiest conversation.
- Assignment changes show in the Chat List immediately through realtime events, with no reload.
- A closed conversation is final; opening it again is a **reopen**, not a reassignment.

## Example queue and pull button

`text

**Unassigned (7)** average wait **4 min**
Oldest in queue `WhatsApp `  12 minutes **Get Conversation** [ 5 ]
After pulling → status **Assigned** and it appears in Your Inbox
`

The number in brackets is how many will be pulled. It defaults to the whole queue; lower it if you want to handle fewer at a time.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Get New Conversation (Agent Pull Queue).md`
- `Memory/global-memory.md`

## Related pages
- [Chat List & Navigation](chat-list.md)
- [Team Inbox](team-inbox.md)
- [Conversation Detail](detail-percakapan.md)
- [Filter & Search](filter-cari.md)
- [Team & Working Hours](tim-shift.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| No unassigned conversations available | The queue was empty when Get Conversation was clicked |
| You have reached your maximum conversation limit | The agent hit their active conversation limit |
| Failed to update max conversation. Please try again. | API or socket error while pulling conversations |
| The count field snaps back to its default | The pull count entered is not valid |
| Access denied | An agent tried to assign to another agent |
