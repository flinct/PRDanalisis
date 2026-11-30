# Channels Overview

> Channels · dev · `channel-ringkasan`

A Channel is a kind of message route; an Account Channel is a concrete account inside it. One organization can have several channels at once, and each account can sit in a different Team Inbox.

Audience: Admins · Supervisors · Based on: 4 source files · Not verified against dev-app · Written 25 Nov 2026
## What a Channel and an Account Channel are

A Channel is a kind of message route; an Account Channel is a real account inside it. Understanding the difference is what keeps you from adding an account to the wrong team.

## Three layers you need to tell apart

| Layer | Example | What it does |
| --- | --- | --- |
| Platform / channel | WhatsApp Web, WhatsApp API, Instagram, Messenger, Email, Livechat Widget | The kinds of message route the product supports |
| Account Channel | One WhatsApp number, one Facebook Page, one mailbox | The real account that receives messages |
| Team Inbox | "Sales Team", "Product A Support" | Who is accountable for that account |

One channel can hold many account channels; one account channel belongs to one Team Inbox.

## Available channels
[](wa-web.md)[](wa-api.md)[](livechat-widget.md)[](email-ig-messenger.md)[](email-ig-messenger.md)[](email-ig-messenger.md)[](email-ig-messenger.md)

| Channel | How to connect | Page |
| --- | --- | --- |
| WhatsApp Web | Scan a QR code or Pairing Code from the phone | WhatsApp Web (QR) |
| WhatsApp API | Meta OAuth / embedded signup | WhatsApp API |
| Livechat Widget | Install the script on your website | Livechat Widget |
| Email | IMAP/SMTP | Email, Instagram, Messenger |
| Instagram | OAuth + DM/comment webhook | Email, Instagram, Messenger |
| Facebook Messenger | Page OAuth | Email, Instagram, Messenger |
| Telegram | Add-on | Email, Instagram, Messenger |

## Operations available for an account channel
- Add, rename, and remove accounts.
- Reconnect and disconnect without deleting conversation history.
- Mark one account as the **main account** — used when a feature has to pick an account automatically.
- **Restore** a disconnected account so the old credentials are reused without rescanning, when they are still valid.
- Group accounts into account groups for shared management.
- Bulk operations across several accounts at once.

## Channel cost

Some channels are paid add-ons billed per account per month, following your organization's subscription. This documentation does not quote figures — see [Subscription & Pricing](langganan.md).

> **Note on channel add-ons** — Adding a paid channel usually goes through a billing confirmation before activation. If the confirmation is cancelled, the channel is not activated and no charge is created.

## What to check before adding a channel
- You have Admin rights (adding a channel is not an agent action).
- The account credentials are available — admin access to the Facebook Page, a mailbox with IMAP enabled, or the phone holding the WhatsApp number.
- A placement plan: which Team Inbox this account channel goes into.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Add ons/PRD Add ons.md`
- `PRD/Add ons/Whatsapp official/PRD Whatsapp official.md`

## Related pages
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
- [Livechat Widget](livechat-widget.md)
- [Email, Instagram, Messenger](email-ig-messenger.md)
- [Team Inbox](team-inbox.md)
