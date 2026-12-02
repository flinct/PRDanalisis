# Webhook: Ticket Status

> Developer · ok · `webhook-ticket`

A webhook tells your system when something happens in SatuInbox. This page covers the webhook for ticket status changes and inbound messages.

Audience: Developers · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What a Webhook is

The way SatuInbox tells your system that something happened — without you having to ask repeatedly. This page covers inbound message events and ticket status changes.

## The three cards on the Webhook page

Verified against dev-app: **Settings → Developer → Webhook** holds **three separate cards**, not one. Each card has a **URL Endpoint** field, a **Test webhook** button, and an **Active status**.

| Card | Purpose | Specific settings |
| --- | --- | --- |
| Ticket Webhook | A notification whenever a ticket status changes | URL Endpoint, Test webhook, Active status |
| Livechat Transcript Webhook | The transcript is sent when a livechat conversation ends | URL Endpoint, Test webhook, Active status |
| Message Webhook | Inbound and outbound messages pushed to your endpoint in real time | URL Endpoint, Test webhook, plus two switches: Send inbound messages and Send outbound messages |

> **Sending direction is configured per card** — Only the **Message Webhook** card has direction switches (**Send inbound messages**, **Send outbound messages**). The Ticket and Transcript cards have no direction switch — just one active status.

## Preparing an endpoint
1. Prepare an HTTPS URL on your server that can accept POST requests.
1. Make sure the endpoint replies **2xx** quickly — a reply outside 2xx counts as a failure.
1. Register that URL as a webhook target, then enable it.
1. Send a **test event** to confirm the signature and payload parse correctly.

## What is sent

A POST request with a JSON body. For an inbound message event, the body carries:

| Field | Contents |
| --- | --- |
| event | The event name, e.g. message.inbound |
| phone | The sender number in international format |
| content | The message content |
| timestamp | When it happened (ISO 8601, UTC) |
| messageId | A unique, stable marker per message |
| accountChannelId | The receiving channel account — use it to filter on your side |
| companyId | The organization receiving the message |

## Verifying the signature

Every request carries two headers:

| Header | Contents |
| --- | --- |
| X-Satuinbox-Signature | sha256= followed by an HMAC-SHA256 over the raw request body with the signing secret |
| X-Satuinbox-Timestamp | The send time |
1. Take the **raw** request body (before parsing), then compute HMAC-SHA256 with your signing secret.
1. Compare the result against the value in the signature header.
1. Check that the time difference against the timestamp header is still within tolerance (300 seconds) to prevent malicious replays.
1. If either check fails, reject the request and do not process its contents.

> **The verification key** — Compute the signature over the raw body, not a re-parsed JSON. Parsing that changes key order or spacing will make the signature mismatch every time.

## Receiving the same event twice

A retry reuses the same `messageId`, so make that value your idempotency key. If your system receives the same message twice, just reply with success — do not process it twice.

## Retry and failure

| Condition | SatuInbox behaviour |
| --- | --- |
| 2xx reply | Marked as delivered |
| Timeout (over 10 seconds) | Retried with increasing backoff |
| Non-2xx reply | Retried — including 4xx, since it may be a transient disturbance |
| All attempts exhausted | Marked failed and recorded in the delivery log, without affecting the conversation |

A webhook failure does **not** stop message processing in SatuInbox — the message still lands in the Inbox normally.

**Verified in the backend code:** the attempt count differs by webhook type, because the two use separate configuration.

| Webhook type | Attempts | Timeout per attempt | Delay between attempts |
| --- | --- | --- | --- |
| Inbound message webhook | 5 | 10 seconds | 1 s → 5 s → 30 s → 2 min |
| Livechat transcript webhook | 3 | 5 seconds | 5 s, growing with each attempt |

> **If you assumed everything was five attempts** — The number five applies only to the inbound message webhook. The transcript webhook gives up sooner — three attempts — so a transcript endpoint needs to respond more promptly.

## Disabling the webhook

A webhook can be disabled without deleting the configuration, and enabled again when ready. If the target URL is changed while retries are running, the next attempt uses the latest URL.

## What is not available yet

> **Soon** — Multi-event webhooks (assignment, closure, and other ticket lifecycle points as their own events) are not available yet. The engine currently focuses on one kind of event: the inbound message.

## The most common failures

| Message | When it appears |
| --- | --- |
| The endpoint receives 4xx/5xx | SatuInbox retries with increasing backoff |
| The same event is received twice | The retry uses the same messageId — dedupe on your side |
| The signature does not match | The HMAC was computed over parsed JSON, not the raw body |
| Time difference > 300 seconds | The request is rejected as a possible replay |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Platform/PRD Platform - Inbound Message Outbound Webhook.md`

## Related pages
- [Developer Overview](overview.md)
- [Open API & API Key](open-api.md)
- [Webhook: Livechat Transcript](webhook-transkrip.md)
- [Ticket Detail](ticket-detail.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| The endpoint receives 4xx/5xx | SatuInbox retries with increasing backoff |
| The event is received twice | The retry uses the same messageId — dedupe on your side |
| The signature does not match | The HMAC was computed over parsed JSON, not the raw body |
| Time difference > 300 seconds | The request is rejected as a possible replay |
