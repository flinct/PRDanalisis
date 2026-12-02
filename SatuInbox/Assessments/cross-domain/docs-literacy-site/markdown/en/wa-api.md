# WhatsApp API

> Channels · ok · `wa-api`

WhatsApp API is Meta's official route (WhatsApp Business Platform). The number connects through Meta OAuth, not a QR scan. That changes things from the very first step: your business verification status decides how many numbers you may connect, and every outbound message is subject to the template rules.

Audience: Admins · Based on: 3 source files · Written 25 Nov 2026 · Not verified against dev-app
## What WhatsApp API is

Meta's official route for sending and receiving WhatsApp messages through a verified business number. Unlike WhatsApp Web, which uses a phone, the API runs on a server and is bound by template rules and the reply window.

## How it differs from WhatsApp Web

| Aspect | WhatsApp Web | WhatsApp API |
| --- | --- | --- |
| How it connects | Scan a QR code / Pairing Code | Meta OAuth (embedded signup) |
| Business verification | Not applicable | Matters — unverified businesses have a number limit |
| Free-form sending | Yes, while the session is active | Bound by the 24-hour window; outside it you must use an approved template |
| Blocking risk | Present, especially for bulk sending | Follows Meta policy, not the phone session |
| Recovery | Scan the QR code again | Reconnect through OAuth |

Because the 24-hour window applies, teams used to replying freely on WhatsApp Web are often surprised by the API: a message outside the window cannot be sent as plain text. Plan your opening message as a template from the start.

## Connecting a new number
1. Open the **Accounts** tab on the WhatsApp API page, then click **New account**.
1. The system shows a **precheck** with your business verification status and the attempt limit in effect.
1. Click **Connect WhatsApp business number** — you are sent to Meta OAuth. On return, the number appears in the list with status **Connected**.
1. Repeat for other numbers if needed. One number may only connect once; a number cannot be used by two organizations without special permission.

| Verification status | What applies |
| --- | --- |
| Verified | Can connect numbers without an attempt limit |
| Not verified | Must accept the attempt-limit notice; up to 2 connected numbers |
| Restricted | Connecting is blocked; the row (if any) is marked Restricted with a help link |

> **If OAuth is cancelled** — No row is created and no charge is made. You can repeat the process at any time with no side effects.

## Viewing and managing accounts

Verified against dev-app: this page has two tabs — **Accounts** and **General** — plus a **New account** button. Four stat cards sit above the table: **Total accounts**, **Connected accounts**, **Disconnected accounts**, **Total outbound**.

> **An open label bug** — When I checked, the three table column headers rendered as raw translation keys — `settings.whatsappApi.table.displayName`, `settings.whatsappApi.table.connectionStatus`, `settings.whatsappApi.table.phoneNumber` — instead of readable text. The data itself is correct (name, status, number). If you see the same thing, it is a translation bug in the app, not a setup mistake on your side.

| Column | Contents |
| --- | --- |
| Display Name | The number display name |
| Phone Number | The number in E.164 format |
| Connection status | Connected / Not connected / Restricted |

Above the table there are summary cards: total accounts, connected accounts, not-connected accounts, and total outbound messages. Search and status filters operate over that data.

| Row status | Available actions |
| --- | --- |
| Connected | Edit WhatsApp Profile · Disconnect · Remove |
| Not connected | Connect · Remove |
| Restricted | Learn more · Remove |

## Editing the WhatsApp profile

The profile can be edited straight from SatuInbox: profile photo, name, category, "About", description, email, address, and website. The limits follow Meta's rules — exceeding a limit makes the save fail rather than silently truncating.

| Field | Limit |
| --- | --- |
| Profile photo | JPG/PNG, maximum 2 MB, square at least 192 px |
| Name | 1–100 characters |
| Category | Chosen from the available list |
| About | Maximum 139 characters |
| Description | Maximum 512 characters (with a counter) |
| Email | A valid email format |
| Address | Maximum 256 characters |
| Website | A valid URL |

## Message templates

Templates are managed on the provider page (Meta). The **General** tab has a **Create and manage message templates** shortcut that opens that page in a new tab. Creating and editing templates inside SatuInbox is not part of this release — see [WhatsApp Templates](template.md) for how to use them in a broadcast.

## Customer identification settings

The **General** tab offers a choice: **recognize users by phone number** or **always create a new lead**. The choice is saved as soon as it is picked.

The first keeps one customer as one contact even when they write from several numbers. The second helps when one number is used in turn by different people and you would rather treat each conversation as a new entity.

## Disconnecting and removing

| Action | Effect |
| --- | --- |
| Disconnect | The session is revoked, status becomes Not connected, conversation history stays |
| Remove | The number is removed from the platform, tokens/credentials are cleared, the row disappears from the list — conversation history remains viewable |

> **Before removing** — Make sure no scheduled broadcast still uses that number. A broadcast already scheduled is not cancelled automatically when its number is removed.

> **Note on page status** — The WhatsApp API settings page is still being refined on the product side; parts of it may differ from what you actually see. This documentation page has not been verified against dev-app.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Add ons/Whatsapp official/PRD Whatsapp official.md`
- `PRD/Broadcast/prd-whatsapp-api-template-builder.md`
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Channels Overview](channel-ringkasan.md)
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp Templates](template.md)
- [Broadcast Types](broadcast-ringkasan.md)
- [Subscription & Pricing](langganan.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| Access denied. | A role without permission to connect WhatsApp API numbers |
| Invalid phone number format | The number is not in E.164 format |
| WhatsApp number already connected | The number is already registered on the platform |
| Business verification required | The organization has not completed Meta business verification |
