# Changelog

> More · ok · `changelog`

A summary of changes users feel directly, from the newest release to the oldest. These notes contain only features and fixes, not internal technical detail.

Based on: 7 source files · Last documented version: v2.8.4 · Not verified against dev-app · Written 25 Nov 2026
## v2.8.4
- **New Account & Subscription flow** — email-based owner sign-up (verify first, then complete the profile), team member invites, a Basic/Pro/Business package catalogue plus Custom, payment through a widget, and activity-period rules (when it lapses only the owner can log in).
- **Richer notifications** — notification recipients and channels were broadened.
- **Export: Basic vs Advanced buttons** — export is now split into Basic (the old export) and Advanced (choose your own columns & filters).
- **Custom attributes become their own export column** — no longer merged into a single column.
- **MUV statistics include WhatsApp groups** — group senders now count as unique clients too.
- **A "number removed from group" status** — clearly flagged, and group sends no longer fail silently.
- **Group chat in the mobile app.**
- **A SuperAdmin page for managing companies** — list, search, and onboarding approval.
- Fixes: navigation after "reply privately", advanced broadcast export no longer empty for Supervisors, the mention list no longer empty, Complete Profile fields no longer disappear after email verification.

## v2.8.3
- **Advanced offline report export** — three tabs: Export (standard templates), Advance Export (pick your own columns and filters), and SAP Report (a premium preset).
- **Broadcast export per recipient and per campaign** — two levels of detail, complete with channel, status, and creator filters.
- **Unique clients per channel (MUV)** — counts the unique clients arriving on each channel, per month. The term used in the app is **MUV**, not "unique customers".
- **Search chats inside a conversation** — find chat content inside the room by keyword.
- **Jump to unread messages** — opening a chat goes straight to the first unread message.
- **Jump to messages that mention you** — navigate straight to the bubble where the mention sits.
- **Clicking a "reply privately" reply goes to the source group** — opens the original message in the group.
- Fixes: a WhatsApp API broadcast set to "send now" no longer turns into a scheduled one; WhatsApp group message fixes; the group banner can be dismissed; subscription payments no longer fail; the creator name column is filled in broadcast exports; per-method payment validation.

## v2.8.2.5 (hotfix)
- WhatsApp messages edited outside SatuInbox now show the change.
- Messages to WhatsApp groups are actually delivered, not merely marked with a double check.
- Contact names display correctly after history sync.
- The "sent" status is no longer marked too early.
- Messages are not lost when a decryption failure occurs.

## v2.8.2
- **Mention participants in WhatsApp groups** — find participants by name/number, mention several at once.
- **Interactive statistics dashboard** — statistic cards can be clicked to see detail.
- **A "created at" column in the broadcast template list.**
- **Inbound message webhook for partner integrations** — inbound messages can be forwarded automatically for verification.
- Fixes: agent metric recording when closing a conversation; SLA TTC uses the handling agent working hours; conversations with many agents are no longer held as active; ticket KPI cards in analytics display again; WhatsApp API account status handling; notification service stability; Instagram refresh token queue; group conversation detection.

## v2.8.1
- **Response Lead Time (RLT) metric in Statistics** — the time from an agent being assigned to the first reply.
- **An SLA concept for RLT** — "within SLA / beyond SLA" cards like FRT and TTC.
- **Broadcast templates with media** — the header can hold an image, video, or document.
- **A statistics dashboard for agents.**
- Fixes: the team filter on the Responsiveness page searches across all teams; a supervisor only sees their own teams.

## v2.8.0
- **Related conversations** — related conversations are grouped automatically.
- **Ticket merge suggestions** — similar tickets are suggested and can be merged.
- **More even round robin** — conversation distribution uses batch rules.
- **Reconnect an Instagram channel** without setting it up again.
- **Auto-assign to a team** when a channel is added to a Team Inbox.
- **WhatsApp number validation via API** for partner integrations.
- **Global search tolerates typos better**, plus performance and stability fixes.
- Fixes: relation labels save correctly; a 50-character limit on label names; templates from Meta Business Manager sync automatically; message previews in the conversation list truncate cleanly.

## v2.7.0
- **Global search** — find conversations and tickets from a single field.
- **New WhatsApp message types** — contact cards, polls, and events.
- **Reply from a message bubble in a ticket.**
- **Open API for Team Inbox.**
- **Copy-paste in the widget chat field.**
- **Text variation (spintext) configuration from settings.**
- Performance improvements: a loading page after login, a light sidebar with accordions collapsed, batch round robin, event-based SLA.
- Fixes: invoice export/filter, broadcast with a zero balance, notification hours using local time, the visit badge, HEIC/HEIF upload, shift changes affecting members, linking a ticket to a conversation.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Release notes/v2.7.0-user.md`
- `Release notes/v2.8.0-user.md`
- `Release notes/v2.8.1-user.md`
- `Release notes/v2.8.2-user.md`
- `Release notes/v2.8.2.5-user.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Coming Soon](coming-soon.md)
- [Introduction](pengenalan.md)
- [Analytics & Export](broadcast-analitik.md)
- [Analytics by Role](analitik-role.md)
