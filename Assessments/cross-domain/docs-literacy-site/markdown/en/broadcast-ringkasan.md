# Broadcast Types

> Broadcast · ok · `broadcast-ringkasan`

A broadcast sends one message to many customers at once. SatuInbox supports two delivery routes with different rules: **WhatsApp Web** (an ordinary number, more permissive but at risk of being blocked) and **WhatsApp API** (the official route, template-bound).

Audience: Admins · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What a Broadcast is

Sending one message to many customers at once. Unlike replying to a chat, a broadcast has strict delivery rules because the platform may treat it as spam.

## Three tabs in the Broadcast menu

Verified against dev-app: the Broadcast menu holds three tabs — **Messages**, **Drafts**, and **Templates**. The **Drafts** tab stores broadcasts that have not been sent yet.

| Column in the Drafts tab | Contents |
| --- | --- |
| Name | The broadcast name; may be empty, in which case the row appears untitled |
| Recipient | The recipient list/number |
| Channel | The sending channel, e.g. Whatsapp Web |
| Created on | When the draft was created, with its time zone (WIB) |
| Updated on | When the draft last changed — used to tell apart drafts sharing a name |
| Action | A button to continue or delete the draft |

## Two routes, two characters

| Aspect | WhatsApp Web | WhatsApp API |
| --- | --- | --- |
| Message body | Free text, variations allowed | Must use a template approved by Meta |
| Time limits | Not bound by the 24-hour window | An opening message may only go through a template |
| Risk | The number can be blocked if the sending pattern looks unnatural | Follows Meta policy, not the phone session |
| Delivery controls | Number rotation, random delays, quota by number age | Quota follows the WhatsApp Business account tier |
| When to use it | Routine communication with customers who already know your number | Official campaigns, notifications, a first message to a new number |

Both can be used in one broadcast: the composer lets you pick one or both, and each selected channel has its own sender account picker.

## Whether a broadcast enters the Inbox

There is an **inbox mode** option that controls how much of a broadcast shows up in the Inbox:

| Mode | Meaning |
| --- | --- |
| ALL | Every broadcast message appears in the Inbox (default) |
| REPLY_ONLY | Broadcasts are hidden; only customer replies enter the Inbox |

If a customer already has a running conversation, the broadcast message is **merged** into that thread rather than creating a new one. This prevents duplicate conversations for the same customer.

## Anti-block safeguards on the WhatsApp Web route

| Safeguard | How it works |
| --- | --- |
| Tiered quota | The daily send limit follows number age: a new number gets a smaller allowance, a mature number a larger one |
| Per-message delay | Mimics human patterns: a typing indicator plus a random delay between messages |
| Delay between batches | Pauses briefly after a number of messages before continuing |
| Number rotation | Sending moves to another account after a set number of messages or period of time |
| Fallback | If a session drops, sending moves to a backup slot or number |

> **Quota limits** — When the daily quota is exhausted, sending is rejected. The limit follows the number tier, not a single fixed number for every account.

## Message variation

For WhatsApp Web, the body can be varied so it does not look uniform — for example picking one of several greeting alternatives or inserting customer data. Variation lowers the risk of being treated as robotic. On WhatsApp API, variation follows the template content Meta has already reviewed.

## Statuses you can monitor

| Level | Statuses |
| --- | --- |
| Per campaign | Running, finished, cancelled, failed |
| Per recipient | Queued, pending, sent, failed, invalid number, cancelled |

Recipient status moves in one direction — no status can return to an earlier stage. Progress and the estimated completion time update while the process runs.

## Access rights

Creating a broadcast is an Admin and Supervisor action. Agents cannot create broadcasts, but they still receive customer replies that arrive because of one.

## What is not available yet

> **Soon** — Additional recipient import modes (bulk file import), advanced anti-spam, and manual per-campaign quota settings are not available yet.

## Delivery cost

WhatsApp API cost is set by Meta outside SatuInbox. This documentation does not quote figures; see [Subscription & Pricing](langganan.md).

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Broadcast/PRD Broadcast.md`
- `PRD/Broadcast/PRD Broadcast - Create.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Create a Broadcast](broadcast-kirim.md)
- [WhatsApp Templates](template.md)
- [Analytics & Export](broadcast-analitik.md)
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
