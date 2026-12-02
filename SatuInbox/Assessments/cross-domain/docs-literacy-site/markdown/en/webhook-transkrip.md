# Webhook: Livechat Transcript

> Developer · ok · `webhook-transkrip`

When a Livechat conversation closes, SatuInbox can send its transcript as an email. There are two delivery options: through a webhook to your system, or directly by SatuInbox.

Audience: Developers · Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Transcript Webhook is

A Livechat conversation transcript can be sent to your system as a webhook, or sent directly by SatuInbox as an email. This page explains the difference and when to use which.

## Two independent paths, not three modes

> **Correction after reading the code** — There is no `webhook` / `email` / `both` mode switch in the application. What exists is **two separate switches**, and both can be on at the same time.

| Path | Where it is configured | How to turn it on | Default |
| --- | --- | --- | --- |
| Transcript webhook | Settings → Developer → Webhook, the Livechat Transcript Webhook card | Fill in the Endpoint URL, then flip the status switch | Off |
| Transcript email | Settings → Widget → Appearance tab, the Email Transcript section | The emailTranscriptEnabled switch | Off |

They do not lock each other: turning the webhook on does not turn email off, and vice versa. If one path fails, the other keeps running.

> **What you actually need to decide** — If you want customers to receive the transcript by email, turn the email path on in Widget Settings — **filling in a webhook URL alone sends no email at all**. This is the most common source of confusion.

## When it is sent

Triggered when a Livechat conversation closes. The transcript content is prepared first, then delivered over whichever path is on — webhook, email, or both.

## Payload contents

| Part | Contents |
| --- | --- |
| Email | Subject, HTML version, and plain-text version |
| Summary | Condensed conversation data (participants, time, and a content summary) |
| Transcript | The entire conversation in chronological order |
| Link | A link to the tokenized public transcript, when enabled |

The payload is built to be used directly: your system does not need to reassemble the email, just forward it. A conversation marker is included so deliveries for the same conversation can be recognized.

## Turning on transcript email

The email path requires an already-connected mailbox as the sender. If there is no active mailbox yet, connect one first in **Channel add-ons** — a transcript must not be sent from a generic sender address.

The sender and reply-to addresses use your organization mailbox address, not a SatuInbox address.

## When the customer has no email

If the customer email is unavailable, the email is not sent and the incident is recorded as "skipped" in the audit — not treated as an error that needs retrying.

## Failures and audit

| Incident | What is recorded |
| --- | --- |
| Email succeeded | Organization, mode, sender account, recipient, status |
| Email failed | Same as above, plus the failure reason |
| Both paths on | The webhook result and the email result are recorded separately |

## Public transcript

A transcript can also be reached by the customer through a tokenized read-only page. The token can be revoked at any time, and a revoked link stops working immediately. This is separate from email/webhook delivery.

## Security
- Transcript links are tokenized — anyone holding the link can open it, so do not forward it to parties that have no business seeing it.
- For webhook mode, verify the request signature as with any other webhook.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Transcript email/PRD Email Summary - SatuInbox send mode.md`
- `PRD/Transcript email/PRD Widget - email transcript.md`
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Developer Overview](overview.md)
- [Webhook: Ticket Status](webhook-ticket.md)
- [Livechat Widget](livechat-widget.md)
- [Organization & API Key](organisasi.md)
- [Open API & API Key](open-api.md)
