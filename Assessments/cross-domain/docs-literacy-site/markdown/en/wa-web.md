# WhatsApp Web (QR)

> Channels · ok · `wa-web`

WhatsApp Web connects an ordinary WhatsApp number (not Meta's official API) to SatuInbox through a QR scan or Pairing Code. Messages arriving on that number appear in the Inbox like any other channel.

Audience: Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What WhatsApp Web is in SatuInbox

The way to connect an ordinary WhatsApp number to the Inbox without going through the WhatsApp Business API. A good fit for teams that already have an active number and want to receive chats in SatuInbox right away.

## Before you start
- Admin access on the organization.
- The phone holding that WhatsApp number, with WhatsApp active.
- The number in E.164 format (e.g. `+628****6789`).
- The destination Team Inbox already created.

## Adding a WhatsApp Web account

Verified against dev-app: the **Add account** dialog only asks for **Account Name** and **Phone Number** (with the +62 prefix already in place).
1. Open **Settings → Channels → WhatsApp Web**, then click **Add account**.
1. Fill in **Account Name**. It must be unique (case-insensitive), and may only contain letters, numbers, spaces, hyphens, and underscores, 1–50 characters.
1. Fill in **Phone Number**; the +62 prefix is already provided, so just enter the digits after it.
1. Click **Add account** to save, or **Cancel** to discard.
1. Once the account appears in the table, click **Connect** on that row to scan the QR code and finish connecting.

> **What the dialog does not have — Auto Move**, a backup number, Main/Backup slot selection, and bulk add are not present in the Add account dialog in the version I checked. The current flow is one account per dialog, then Connect per row.

## What the account list shows

Verified against dev-app: above the table sit four stat cards — **Total accounts**, **Connected accounts**, **Disconnected accounts**, and **Total outbound**. There are two small tabs (**Account Groups**, **Reserved Account**), an **All Team** and date-range filter, and two per-row actions: **Connect** and **Move to account group**.

The last column shows outbound usage as "used / limit", e.g. `0 / 1000`.

| Column / Card | Contents |
| --- | --- |
| Total accounts | Every WhatsApp Web account in the organization |
| Connected accounts | Accounts whose session is currently active |
| Disconnected accounts | Accounts whose session dropped and need reconnecting |
| Total outbound | Outbound message count across all accounts |
| Phone Number | The account number in masked form (e.g. +628****8028) |
| Account Name | The name you entered when adding the account |
| Connection status | connected or disconnected |
| Outbound quota | Per-account usage, shown as 0 / 1000 |
| Action | Connect to reconnect, Move to account group to group accounts together |

## Multi-device and backup

| Concept | Contents |
| --- | --- |
| Slots per number | Up to two slots (Device 1 and Device 2) per number |
| Session auto-switch | If one slot logs out or times out, the system moves to another slot that is still active |
| Backup number | If every slot fails or the number is blocked, the system can use a backup number not flagged auto-move |
| Slot status | Active, Disconnected, or Not configured |
| Credential storage | Stored encrypted and reused when the page reloads — no rescan when still valid |

## Public link for remote scanning

When the phone holding the number is not near the computer, an Admin/Supervisor can create a **temporary public link**. It works once, lasts 10 minutes by default, and once expired or already used it shows a clear state with a button to request a new link.

## WhatsApp groups

A group is treated as its own conversation with a group marker. What already works: inbound and outbound messages, mentions, replies, edit, and delete.

### What appears in a group conversation
- Membership changes render as a **system row** in the middle of the timeline, not a chat bubble: "X was added by Y", "X left", "X is now an admin", "X is no longer an admin".
- Group name and group icon changes also render as system rows.
- The member list shows initial avatars, with an admin marker where it applies.
- The member list updates incrementally as things change, rather than reloading all group data.

### Admin-only (announcement-only) groups

Some groups only let admins send. If your business account is not an admin in such a group, the message field is disabled and a note appears: **Only admins can send** — so an agent never sends a message that would silently fail.

When membership data is incomplete, the system chooses the safe behavior: the message field stays active, so an agent is not blocked by missing data.

## What is not available yet

> **Soon** — WhatsApp group member mentions (dedicated mention navigation in groups), history import modes when connecting an account, and group management (adding or removing members from SatuInbox) are not available yet.

## Possible messages

| Message | When it appears |
| --- | --- |
| Username already registered | The channel account name is already in use |
| Access denied | A role without permission to change channel accounts |
| Invalid file type. Only images are allowed | The uploaded file is not an image |
| Failed to move account to another group | The account failed to move between rotation groups |

## Example account and slot status

`text

**Sales Jakarta** +62 812-0000-1234 `Main: Active Backup: Disconnected `
**Sales Bandung** +62 813-0000-5678 `Main: Disconnected Backup: Active `
**Warehouse** +62 811-0000-9012 `Not configured `
`

If one slot disconnects, sending and receiving move to another active slot with no rescan needed.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Whatsapp web v2/PRD Satuinbox V2 (1).md`
- `PRD/Whatsapp web v2/PRD Satuinbox V2 (2).md`
- `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Channels Overview](channel-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Assignment & Bulk Actions](assignment.md)
- [Team Inbox](team-inbox.md)
- [Broadcast Types](broadcast-ringkasan.md)
