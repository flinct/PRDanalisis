# Chat List & Navigation

> Inbox & Conversations · ok · `chat-list`

The Chat List shows every conversation you can access, according to your role and channel scope.

Role: all · Based on: PRD/Conversationv2/…Chat List.md · Written 25 Nov 2026 · Not verified against dev-app
## What the Chat List is

The first screen you see after signing in. Every conversation you can access appears here as a card, ordered by the rule you choose. This page explains its navigation structure, not what any individual conversation contains.

## Controls above the chat list

Verified against dev-app: four fixed controls sit above the list — the **status filter** (e.g. "45 Open"), the **read filter** ("All"), the **sort** ("Newest"), and a **Search** button. Two more buttons open panels: **Layout and Visibility** and **Advanced Filter**.

| Control | Visible choices |
| --- | --- |
| Status filter | Open, and the other conversation statuses |
| Read filter | All, Unread, Read |
| Sort | Newest, and the other available orders |
| Search | Opens the search field inside the list |
| Layout and Visibility | Controls which columns/elements appear on each card |
| Advanced Filter | Opens extra filters beyond the three main controls |

## Navigation

| Menu | Contents | Visible to |
| --- | --- | --- |
| Your Inbox | Conversations you are currently handling | All roles |
| Unassigned | Conversations with no agent | Supervisors, Admins |
| All | Every conversation in your scope | Supervisors, Admins |
| Trash | Conversations that have been deleted | All roles |
| Starred | Conversations you starred | All roles |
| Spam / Junk | Conversations flagged as spam or junk | All roles |

## What the card indicators mean

`text

Green dot: customer online / new message already read
Yellow dot: waiting for a reply (SLA near its limit)
Grey: no new activity
`WhatsApp ` Label showing the channel the conversation came from
`

## Ordering and search

Sort by most recent activity, oldest first, unread first, SLA urgency, or name. Search only looks inside the currently active filter scope.

> **Soon** — Room reminders and snooze are not available yet. Neither appears in the chat list until it ships.

## Example navigation and chat cards

`text

`Your Inbox (3) Unassigned (7) Closed Starred `
**Budi Santoso**` — WhatsApp `  "Sure, I will wait" 2 min
**Siti Rahma**` — Livechat `  "Is it still in stock?" 11 min
**Toko Maju Jaya**` — Instagram `  "Thank you" 1 hour
`

A green dot means the customer is active or the new message has been read; yellow means a reply is pending and the SLA is close to its limit; grey means there is no new activity.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Chat List.md`

## Related pages
- [Introduction](pengenalan.md)
- [Filter & Search](filter-cari.md)
- [Chat Room](chat-room.md)
- [Conversation Detail](detail-percakapan.md)
- [Assignment & Bulk Actions](assignment.md)
