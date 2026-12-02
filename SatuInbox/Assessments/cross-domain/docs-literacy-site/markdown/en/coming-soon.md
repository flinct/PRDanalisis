# Coming Soon

> More · ok · `coming-soon`

The following features are designed but not yet available in SatuInbox. This page deliberately does not list release dates, because a date that slips does more harm than no date at all.

Audience: all roles · Based on: 1 source file · Reviewed 25 Nov 2026 · Written 25 Nov 2026 · Not verified against dev-app
## Features not yet available

| Feature | Short benefit | Area |
| --- | --- | --- |
| Collaborator role | Involve other members in a conversation without moving the assignment | Conversations |
| Conversation Snooze | Postpone a **conversation** until a set time. **Ticket** snooze is already available; only conversations are missing | Conversations |
| Related Conversations (full grouping) | The Related Conversations panel already exists in the conversation detail (it shows labelled relations), but grouping/merging conversations the way tickets do is not available yet | Conversations |
| Chat Reminder (Room Reminder) | Remind an agent to follow up on a conversation | Conversations |
| Hold / Resume from the Header | Temporarily hold a conversation from the room header | Conversations |
| Related Tickets & Merge | Link and merge tickets discussing the same problem | Tickets |
| Mention in WhatsApp Groups | Tag WhatsApp group participants straight from SatuInbox | Channels |
| Auto-reply | Reply automatically based on templates and availability | Conversations |
| WhatsApp Import Modes | Choose the history scope when connecting a number | Channels |
| WhatsApp Anti-spam | Extra safeguards for bulk sending | Broadcast |

## Evidence from the code and the app

Not every row above carries the same weight. What I could prove:
 —

| Feature | Evidence | Conclusion |
| --- | --- | --- |
| Conversation Snooze | No snooze component or route for conversations in the application code | Not available |
| Collaborator role | The term "collaborator" appears in no component | Not available |
| Chat Reminder | No room reminder component | Not available |
| Related Conversations | Exists — the RelationLabelSection panel is mounted in the conversation detail with domain="conversation", and a relatedConversations label is available | Partly available: labelled relations show, full grouping is not |

> **Why this matters** — If all you need is to see labelled relations between conversations, that works **today**. What is missing is merging or grouping several conversations into one unit the way tickets do.

## How these features are marked

In the documentation navigation, pages covering these features carry a **Soon** badge. Inside such a page there are no usage steps — only a short explanation of what is being prepared.

| Badge | Meaning |
| --- | --- |
| Soon | The feature does not exist in the product yet; the page only explains the plan |
| Draft | The feature exists; the page is written but has not been re-checked against dev-app |
| No badge | The page is written and has been verified |

## When the badge is removed

The badge is removed when the feature is genuinely available, not when development work starts. When that happens, usage steps are added to that page at the same time the feature enters the [Release Notes](changelog.md).

So if you cannot find a button the documentation describes, check the badge on that page first — the feature may simply not have shipped yet.

## What you can do now
- See the [Release Notes](changelog.md) for features that just became available.
- Use the related feature pages for existing alternatives — for example tags and global search as a temporary stand-in for automatic grouping.
- Tell our team what you need — release order takes customer requests into account.

> **Why no dates** — Release dates slip for many reasons outside the product team control. Writing dates into public documentation makes customer expectations form from estimates rather than promises. So the documentation only states status, and release news is delivered through the Release Notes once a feature actually ships.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Memory/comprehensive-undeveloped-features-analysis.md`

## Related pages
- [Changelog](changelog.md)
- [Chat List & Navigation](chat-list.md)
- [Tickets vs Conversations](ticket-ringkasan.md)
- [Broadcast Types](broadcast-ringkasan.md)
