# Quick Start

> Get started · dev · `quick-start`

In about 10 minutes you will have your first channel connected and a chat from a customer waiting in your Inbox.

Role: Admin · Time: ±10 minutes · Prerequisite: verified account · Based on: 1 source file · Written 25 Nov 2026 · Not verified against dev-app
## Before you start
- Your SatuInbox account exists and the email address is verified.
- You have admin access to the organization.
- For WhatsApp Web: a phone with an active WhatsApp account to scan the QR code.

## Steps
1. **Register and verify your email.** Open the registration page], then click the verification link in your inbox.
1. **Complete organization onboarding.** Fill in the company name and basic details. Documents (NIB/NPWP) are only required if asked for.
1. **Connect a channel.** Go to *Settings → Channels → Add*, choose WhatsApp Web, then scan the QR code with your phone.
1. **Install the Livechat Widget (optional).** Copy the script from *Settings → Widget* and paste it into your website.
1. **Receive your first chat.** Send a message from a customer's phone. The conversation appears in the Chat List.

## After the first chat arrives

`text

**Budi Santoso**` — WhatsApp Web ` 2 minutes ago
**Siti Rahma**` — Livechat ` unassigned
**Toko Maju Jaya**` — Instagram ` closed
`

Click a conversation to reply. Read [Chat List & Navigation](chat-list.md) to understand the statuses and filters.

> **Note** — WhatsApp API (Meta's official path) has a different onboarding flow, covered on the Channels pages. The 24-hour window applies: outside that window you can only send an approved template.

## If a step fails

| Problem | Most common cause | What to do |
| --- | --- | --- |
| QR code will not scan | The code has already rotated (refreshed every 30 seconds) | Scan the code currently on screen |
| Verification email never arrives | Wrong address, or it landed in spam | Check spam, then request a resend |
| Chat does not appear in the Inbox | The number is not in any Team Inbox yet | Add the account channel to a Team Inbox, then send another test message |
| Widget does not appear on the website | The script is blocked by the site security policy (CSP) | See the installation guide in Widget settings |

## Once everything works

### If your team has more than one person

Create a Team Inbox per function, then put the right account channels into the right team. Incoming conversations become that team's responsibility automatically instead of piling up in a shared queue.

### If you want to measure performance

Enable SLA per channel first. Without an SLA, response reports only show averages with no threshold, which makes it hard to judge whether the team is fast enough.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Introduction](pengenalan.md)
- [Concepts & Terms](konsep-istilah.md)
- [Channels Overview](channel-ringkasan.md)
- [Team Inbox](team-inbox.md)
- [Conversation SLA](sla-percakapan.md)
