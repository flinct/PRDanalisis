# Open API & API Key

> Developer · ok · `open-api`

The Open API lets outside systems search, read, and update Inbox data without opening the app. Every access uses an API key created from organization settings.

Audience: Developers · Admins · Based on: 5 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Open API is

An interface for outside systems to read and change Inbox data without opening the app. Every access uses an API key, and every request is recorded for audit purposes.

## Creating an API key
1. Open **Settings → Organization → API keys**.
1. Create a new key and give it a name that explains its user (e.g. "warehouse-integration").
1. Copy the key while it is displayed — afterwards its value cannot be viewed again.
1. Store it in your system secret manager.

> **Never paste a key somewhere public** — A leaked key can be used to read customer data. If that happens, revoke the key and create a new one; the old key stops working immediately.

## Available capabilities

| Area | What you can do |
| --- | --- |
| Conversations | Search by property, read detail, change properties and status |
| Tickets | Search, read, change status and properties, link an external ticket |
| Customers | Enrich a profile with transaction history from an outside system |
| Broadcast | Create and read the broadcast list |
| Team Inbox | Read the Team Inbox structure |

Search can use filters, and results are bounded by the scope of the credential used. Property and status changes are recorded in the audit log.

## Sensitive data in API responses

Fields flagged sensitive are returned masked for credentials without the right. The response carries markers for whether a field is sensitive and whether its value is masked, so your integration can handle it without guessing.

| What is returned | Meaning |
| --- | --- |
| Sensitive field marker | This field follows the organization privacy policy |
| Masked marker | The original value is not sent to your credential |
| Display value | A safe masked form to display |
| Has-value marker | Whether the original value is filled in, without leaking its contents |

Filtering by a sensitive value is rejected for masked credentials — not silently returned as an empty result.

## Request log and audit

Every Open API request is recorded, so integration problems can be traced without guessing:

| Field | Contents |
| --- | --- |
| Method & path | Which request was called |
| Status & duration | The result and how long it took |
| Body & response | The request and reply contents (with masking for sensitive data) |
| IP & user-agent | Where the request came from |
| Key identifier | Which key was used |
| Correlation ID | A marker to match against logs on your side |

Logs have a limited retention period (TTL) — older data is cleaned up automatically, so download what you need for long-term audit.

**Verified in the backend code:** the Open API log collection does use a **TTL index** (`expireAfterSeconds`), so old rows are deleted automatically by MongoDB. The header read is `x-api-key`, and the correlation ID comes from the `x-correlation-id` header.

## Rate limits and failures
- Requests over the limit are rejected with an error code, not quietly queued.
- Validation errors return a message naming the problematic field.
- For bulk operations, results are reported per item so some can succeed.

## Important note

> **Publication boundary** — This page describes capabilities in general terms. The full endpoint list and public access limits are still awaiting a decision from the technical team, so this documentation deliberately does not list internal endpoints.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/OPEN API/PRD OPEN API - conversation n ticket.md`
- `PRD/OPEN API/PRD OPEN API - ticket.md`
- `PRD/OPEN API/PRD OPEN API - Broadcast System.md`
- `PRD/OPEN API/PRD OPEN API - Broadcast list.md`

## Related pages
- [Developer Overview](overview.md)
- [Webhook: Ticket Status](webhook-ticket.md)
- [Webhook: Livechat Transcript](webhook-transkrip.md)
- [Organization & API Key](organisasi.md)
- [Roles & Access](peran-akses.md)

## Possible messages
**

| Message | When it appears |
| --- | --- |
| The selected columns contain personal data (PII). PII columns will be masked according to your permission | A masked credential requests PII columns |
| Media credential not found | The API key used no longer exists or was revoked |
| Third-party API endpoint not found. | The sync/webhook destination address was not found |
