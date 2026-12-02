# Email, Instagram, Messenger

> Channels · ok · `email-ig-messenger`

Besides WhatsApp and Livechat, SatuInbox receives messages from Email (IMAP/SMTP), Instagram DM, and Facebook Messenger. All of them land in the same Inbox.

Audience: Admins · Based on: 4 source files · Not verified against dev-app · Written 25 Nov 2026
## What Email, Instagram, and Messenger are

Three non-WhatsApp channels that land in the same Inbox. Each has its own connection method and sending limits, so they are covered separately on this page.

## Where these channels are configured

Verified against dev-app: WhatsApp API and WhatsApp Web each have their own page, but **Email, Instagram, Messenger, and Widget are all configured from one page**: **Settings → Channels → Channel add-ons**. Opening a separate address such as `/settings/channels/instagram` or `/settings/channels/email` returns **404**.

| Channel | Visible action |
| --- | --- |
| WhatsApp API | A Connect button in its own section |
| WhatsApp Web | A Connect Account button |
| Email | Connect Account; an existing account can be Activate Mailbox or Disconnect |
| Instagram | A Connect Account button |
| Facebook Messenger | A Connect Account button |
| Widget | A Connect Account button |

> **When a channel shows "No Data"** — That means no account is connected for that channel yet, not that the channel is unavailable. The **Connect Account** button is still there in that section.

## Email (IMAP/SMTP)

Email connects with IMAP credentials to receive and SMTP to send. The connection is tested before it is saved.

| What to prepare | Notes |
| --- | --- |
| Email address | The mailbox to be used |
| IMAP server | Host and port from your email provider |
| SMTP server | Host and port for sending |
| Credentials | Often an "app password" rather than the ordinary account password |

> **Email replies** — An inbound email creates a conversation or merges into an existing one according to the customer-recognition rule you chose in the channel settings. Threading follows the email headers, so a reply with the same subject stays in the right thread.

## Facebook Messenger

Messenger is a channel add-on: one Facebook Page becomes one channel account, billed per page per month (see [Subscription & Pricing](langganan.md)).

### Requirements
- You own a Facebook Page (Facebook Business Page).
- You are an admin on that page.
- Admin access in SatuInbox.

### Connection flow
1. Open the channel marketplace and pick **Facebook Messenger**.
1. Sign in with the Facebook account and pick one page.
1. The system checks page permissions and connectivity. If permissions are short, connecting is blocked and the system names which permission is missing.
1. Review the billing: the prorated cost for the current period and the recurring monthly cost are shown before activation.
1. Confirm the billing, then activate. The page appears as an active channel account and is recorded on the next invoice.

Setup progress is saved as a draft for 24 hours, so you can close the wizard and continue later. Cancelling at the billing step means no activation and no charge.

### 24-hour reply window

A reply can only be sent within **24 hours** of the customer's last message. Outside that window, sending is blocked with an explanation and next steps. For pages with extra permissions, a limited manual reply extension is available (up to 7 days).

### Status and recovery
- Connection status, the last successful message time, and an error-rate indicator appear in the channel detail.
- If the connection drops, the system retries automatically several times within 10 minutes, then stops and asks for a manual reconnect.
- An Admin gets an in-app notification if the channel has been disconnected for more than 5 minutes.
- A channel can be disabled without losing history: inbound messages stop and sending is blocked, but older conversations stay readable.

## Instagram

Instagram connects through OAuth and receives **DMs** and **comments** that land in the Inbox. Each Instagram account becomes its own channel account and is billed under the per-account add-on scheme.

The permissions requested cover messages and comments on that account; if permissions are incomplete, connecting is blocked with a message naming what is missing.

## Telegram (add-on)

> **Status** — Telegram is a paid add-on. In release 2.8.3 this channel is not shown on the checkout page. If you do not see it as an option, that is not a misconfiguration — contact your subscription admin about availability.

## TikTok

> **Soon** — The TikTok integration is still in research and is not yet a channel you can connect.

**Verified:** the word "tiktok" appears nowhere in the application UI code, and TikTok is not listed on the **Channel add-ons** page. There is no trace of it yet — it is not merely hidden.

## Possible messages

| Message | When it appears |
| --- | --- |
| Access denied | A role without permission to connect channels |
| Channel not found | The channel account targeted does not exist |
| You cannot send messages because the channel is disconnected. Please adjust it in settings. | The channel disconnected while the agent was trying to send |
| This conversation is not active because the customer did not respond within 24 hours. | A reply outside the 24-hour window |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Add ons/Facebook messager/PRD Facebook messager.md`
- `Feature List/satuinbox-feature-list.md`
- `PRD/Add ons/PRD Add ons.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Channels Overview](channel-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Livechat Widget](livechat-widget.md)
- [Subscription & Pricing](langganan.md)
- [Broadcast Types](broadcast-ringkasan.md)
