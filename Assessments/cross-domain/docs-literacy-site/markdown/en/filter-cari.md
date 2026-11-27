# Filter & Search

> Inbox & Conversations · ok · `filter-cari`

There are two different searches: the **filter in the Chat List**, which narrows the conversation list you are looking at, and the **global search**, which searches conversations and tickets together by business identifiers such as an AWB number or Order ID.

Audience: Agents · Supervisors · Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What Filter & Search is

Two separate tools: a filter narrows the list currently on screen, while global search looks across all conversations and tickets by business identifier. Both live here so you can pick the right one.

## Filtering in the Chat List

| Filter dimension | Available values |
| --- | --- |
| Status | Open, closed, starred, spam, junk |
| Channel | WhatsApp Web, WhatsApp API, Instagram, Facebook Messenger, Email, Livechat Widget, groups |
| Tag | Tags currently applied to the conversation |
| Assignee | A specific agent, or unassigned |
| Team Inbox | A specific Team Inbox |
| Date | The activity date range |
| Read state | Read / unread |

Filters combine freely, and active filters appear as chips you can remove one at a time or reset all at once.

## Sorting

| Order | Used for |
| --- | --- |
| Most recent activity | Default — see what moved last |
| Oldest first | Clear a queue that has piled up |
| Unread first | Sweep messages nobody has touched |
| SLA urgency | Prioritize what is closest to breaching |
| Alphabetical | Find a customer by name |

## Search scope follows your access rights

Results can **never** exceed the scope currently in effect. If you only see part of the conversations, that is your scope being partial — not the data being absent. Search also gives no hint that data exists outside your scope.

## Global search: conversations + tickets

Global search opens from the **Search** item in the sidebar and appears as a popup over the page you are on, so your working context is not lost. The **Ctrl+K** / **Cmd+K** shortcut opens the same popup with the input already focused.

### How it works
1. Type the business identifier you want — an AWB number, Order ID, or Tracking Number that your workspace has approved as a search key.
1. The system matches **exactly**, after normalizing case and separators (hyphens, spaces, underscores).
1. Results are grouped by domain: **Conversations** and **Tickets**.
1. Click a result to open the conversation Room or Ticket detail; the popup closes on its own.

### Why a result appears

Every suggestion shows **Matched by** (which field matched) and **Matched value** (the value that matched). When one record matches through several fields, only the highest-priority field is shown — so the reason stays unambiguous.

`text

**Matched by:** awb **Matched value:** AWB-1234
`Conversations (2) Tickets (1) `
`

### What the result order means
- An exact match on a high-priority business key always ranks above weaker matches.
- When match strength is equal, the most recently updated record appears first within its domain.
- Results that only match secondary criteria sit below results that match the primary attributes.

### States you may see

| Condition | What appears |
| --- | --- |
| Search running | Searching... |
| No results | No related data found. |
| One domain fails, the other succeeds | The successful results still show; the failed domain offers Try again |
| Both domains fail | Failed to load search results. Try again. |
| One domain times out | Some results could not be loaded. |

The keyword and the last results are kept for the session, so the popup can be closed and reopened without losing context. A full search page is also available so results can be shared by link.

## Limits worth knowing
- This search phase only matches exactly — no fuzzy matching and no partial-word search.
- Global search never changes data: it does not tag, link conversations, or merge records.
- Searching inside a single room has its own scope (that conversation only) — see [Chat Room](chat-room.md).

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/global search/PRD - Global Search (Conversation + Ticket).md`
- `Memory/global-memory.md`

## Related pages
- [Chat List & Navigation](chat-list.md)
- [Chat Room](chat-room.md)
- [Conversation Detail](detail-percakapan.md)
- [Ticket List](ticket-list.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| Conversation not found. | The keyword matches neither a conversation nor a ticket |
| Searching... never finishes | The request has not completed; check your connection |
| Failed to load data. Try again later. | Both domains (conversations and tickets) failed to load |
| Failed to load — try again | One domain timed out |
| Results missing even though the data exists | The data sits outside your access scope |
