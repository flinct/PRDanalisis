# Developer Overview

> Developer · dev · `overview`

The Developer section covers two ways to connect your own systems to SatuInbox: **Open API** to read and change data, and **Webhook** to be told when something happens.

Audience: Developers · Technical admins · Based on: 3 source files · Written 25 Nov 2026 · Not verified against dev-app
## What the Developer section is

Documentation for technical teams who want to connect their own systems to SatuInbox — reading data through the Open API, and receiving notifications through webhooks.

## Which one you need

| Need | Use |
| --- | --- |
| Fetch a list of conversations or tickets | Open API |
| Change a status or property from an outside system | Open API |
| Insert transaction history into a customer profile | Open API |
| React instantly when a customer message arrives | Webhook |
| Receive a livechat transcript when a conversation closes | Webhook |

The rule of thumb: if you need to **ask** for something, use the Open API; if you need to be **told**, use a webhook.

## Prerequisites
- Admin access to create an API key.
- The API key is stored safely and never written into publicly readable code.
- Your server address can accept inbound HTTPS requests (for webhooks).
- You know the base URL that applies to your organization — see the section below.

## Base URL

The API base URL follows your organization application address and can change together with a domain move. **Do not paste a hardcoded address** from other documentation — take the address in force from the Open API page in your organization, or keep it as configuration.

> **A safe pattern** — Keep the base URL as an environment variable, not a literal in code. When the domain moves, you change one value without touching the integration logic.

## Authentication

Every Open API request uses an **API key** created from organization settings. There is no login session and no cookie — so your system never has to store user credentials. One key should serve one integration, so it can be revoked without disturbing the others.

The key is sent in a request header. Never put it in the query string: URLs end up in server logs, proxies, and browser history.

## Three things to prepare before production
1. Create an API key and store it in a secret manager, not in the repository.
1. Prepare a webhook receiver endpoint that replies 2xx quickly, then validate its signature.
1. Prepare for failure handling: a retry from SatuInbox means your endpoint must tolerate receiving the same event twice.

## Limits and responsibilities

| Aspect | Provision |
| --- | --- |
| Authentication | API key; a different key for each environment |
| Rate limiting | Enforced per key; excess requests are rejected, not queued |
| Audit | Open API requests are recorded: method, path, status, duration, and correlation ID |
| Sensitive data | Fields flagged sensitive are returned masked for credentials without the right |
| Log retention | Logs have a limited retention period; download what you need for long-term audit |

## Pages in this section
[](open-api.md)[](webhook-ticket.md)[](webhook-transkrip.md)

| Page | Contents |
| --- | --- |
| Open API & API Keys | Create keys, call resources, read request logs |
| Webhook: Ticket Status | Receive ticket status changes and inbound messages |
| Webhook: Livechat Transcript | Receive a transcript when a widget conversation closes |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Platform/PRD Platform - Inbound Message Outbound Webhook.md`

## Related pages
- [Open API & API Key](open-api.md)
- [Webhook: Ticket Status](webhook-ticket.md)
- [Webhook: Livechat Transcript](webhook-transkrip.md)
- [Organization & API Key](organisasi.md)
- [Roles & Access](peran-akses.md)

## Possible messages
**

| Message | When it appears |
| --- | --- |
| The selected columns contain personal data (PII). PII columns will be masked according to your permission | A masked credential requests PII columns |
| Media credential not found | The integration key was not found or has been revoked |
| Access denied. | A role without permission to create an API key |
