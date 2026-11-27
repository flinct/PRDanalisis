# Organization & API Key

> Settings · ok · `organisasi`

Organization settings is where the company identity, people's access, and integration credentials are managed. Most of what is on this page can only be changed by an Admin.

Audience: Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What Organization Settings are

The place where the company identity, people's access, and integration credentials are managed. Most of this page can only be changed by an Admin, because the impact is organization-wide.

## Organization profile

| Field | Notes |
| --- | --- |
| Company name | Shown in the app and on documents |
| Logo | The workspace visual identity |
| Language | The interface language for members |
| Company details | Basic information used on official documents |

## Members, roles, and privacy policy
- Manage members: invite, resend an invitation, revoke an invitation, edit, and remove.
- Set each member's role (see [Roles & Access](peran-akses.md)).
- Set the email/phone masking policy per role, and flag sensitive fields.

## Availability and working hours

| Setting | Effect |
| --- | --- |
| Working hours | The basis for metrics that follow working hours, such as RLT and TTC |
| Default shift | The default working-hours pattern for new members |
| Per-member shift | An adjustment for specific members |
| AUX reason (away reason) | The list of reasons an agent can pick when unavailable |

## Tags

A tag has two states: **active** and **archived**. An archived tag no longer appears for new use, but stays attached to historical data so old reports do not change.

## API keys

API keys are used to access the Open API. Keys are managed in the **General** section of the Organization Settings page (the "API Key" block), not as a separate menu item. How to use them is covered in [Open API & API Keys](open-api.md).

> **Treat it like a password** — A key is shown only when it is created. After that it cannot be viewed again — store it somewhere safe. If it leaks, revoke it and create a new one.

## Shipping credentials

For delivery follow-up, an organization can store logistics vendor credentials. Each credential has a vendor name, an environment (e.g. sandbox or production), and a status. Active credentials are used by the shipment tracking feature on tickets.

## Media and transcripts

| Feature | Purpose |
| --- | --- |
| Shared media | Tokenized links to share conversation files without opening the app |
| Media token | Can be created and revoked; a revoked link stops working immediately |
| Public transcript | A read-only page containing the conversation transcript, accessed via a token |
| Continue-chat token | A link so the customer can continue the same widget session |

Tokenized links exist to be shared, so do not create them for conversations holding sensitive data. A token can be revoked at any time.

## Changing your password

Password changes are made from account settings. See [Authentication & Password](autentikasi.md).

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Roles & Access](peran-akses.md)
- [Team & Working Hours](tim-shift.md)
- [Open API & API Key](open-api.md)
- [Authentication & Password](autentikasi.md)
- [Notifications](notifikasi.md)
