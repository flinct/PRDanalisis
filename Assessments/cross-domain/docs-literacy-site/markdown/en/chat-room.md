# Chat Room

> Inbox & Conversations · ok · `chat-room`

The Chat Room is where agents reply to customers. Everything that happens here — sending a message, sending media, pinning, writing an internal note — shows up in the Chat List immediately, with no reload.

Audience: Agents · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Chat Room is

The place where a single conversation is read and answered. Every action that changes a conversation — send, pin, close, assign — starts here, and the result is visible in the Chat List right away.

## What the room header contains

Verified against dev-app: the room header holds the contact avatar, the contact name, a **Close** button, and a **Search messages** button. The composer below uses the placeholder **"Type a Message"** with a **Send** button.

| Element | Contents |
| --- | --- |
| Customer identity | Avatar (or a channel icon when there is no photo), channel icon, and the name per the channel naming rule |
| Naming rule per channel | 1:1 WhatsApp uses the contact number/name; groups use the group name; Livechat uses the form name or "Guest" + ID |
| Presence indicator | A green dot when the channel supports online status (e.g. WhatsApp, Livechat) |
| SLA counter | Colored by time remaining: green >50%, yellow ≤50%, red ≤10% or past the deadline |
| Actions | Screenshot (when the add-on is active), Close, and the ⋮ menu (change alias, hold/resume, reminder) |

## Sending a message
1. Click the message field and type (maximum 2000 characters per message).
1. Press **Enter** to send, or **Ctrl+Enter** to add a new line.
1. To attach a file: paste from the clipboard (Ctrl+V) or drag a file onto the message field. A preview appears before upload.
1. For ready-made text, pick one from the **Quick Reply** dropdown — the template text lands in the field and you can edit it before sending.

> **Attachment limits** — Maximum 100 MB per file. Unsupported formats or oversized files are rejected with *File not supported or exceeds 100MB*.

## Outgoing message status

| Status | Display | Meaning |
| --- | --- | --- |
| Pending | Spinner | Being sent |
| Sent | One check ✓ | It has left the server |
| Delivered | ✓✓ grey | It reached the customer device |
| Read | ✓✓ blue | The customer opened it (when the channel supports it) |
| Failed | Red + retry icon | Delivery failed |

A failed message is retried automatically up to three times, five seconds apart. If the channel is inactive, the system asks you to log in again.

## Reply, pin, and message actions

| Action | How to use it |
| --- | --- |
| Reply (quote) | The reply shows a quote of the original above it; click the quote to jump to the original message |
| Pin | Pin an important message; pinned messages appear in their own section and can be clicked to reach the original |
| Copy | Copies the message body |
| Select several | Select multiple messages to copy them or create a ticket from the selection |

## Internal notes

An internal note is visible only to your team — it is styled differently so it cannot be mistaken for a reply to the customer. Internal notes **do not count** as an agent reply for the FRT metric.

## Quick Reply and Macro

Ready-made text can be inserted through the Quick Reply dropdown. Macros use the `/` trigger in the message field and are meant for automations and quick actions prepared by an Admin or Supervisor. The template currently in use can be edited by an Admin/Supervisor — the change applies to the next use.

## Searching inside a conversation

In-room search only looks at **the conversation currently open** — unlike global search. Matches are highlighted, with next/previous navigation, a result counter, and a date filter.

## Navigating to unread messages

When you open a conversation with unread messages, the room jumps straight to the first unread message with an "Unread messages" marker — not to the very bottom. If you were mentioned in a group conversation, you can jump directly to the bubble where the mention sits.

## Special messages from WhatsApp

Voice notes, contact cards, and other special bubbles render as their own message shape inside the chat bubble, following the inbound/outbound color. *Reply privately* from a group can be clicked to open the original message in the group.

## What is not available yet

> **Soon** — Room reminders, conversation snooze, and hold/resume from the room header are not available yet. None of them appear as an action in the room until they ship.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Room.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Chat List & Navigation](chat-list.md)
- [Assignment & Bulk Actions](assignment.md)
- [Conversation Detail](detail-percakapan.md)
- [Filter & Search](filter-cari.md)
- [WhatsApp Web (QR)](wa-web.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| Failed to upload file | The file could not be uploaded (network or permissions) |
| Failed to upload media | Media (image/video) failed to upload |
| Failed to upload image | The image on a conversation attribute failed to upload |
| Could not request messages | The request for older message history failed |
| No older messages available | History is exhausted; there are no older messages |
| Conversation already exists | Reopening a conversation that is in fact still active |
