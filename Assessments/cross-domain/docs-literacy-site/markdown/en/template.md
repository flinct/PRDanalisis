# WhatsApp Templates

> Broadcast · ok · `template`

A template is a message prepared once and reused. For WhatsApp Web a template can be used as soon as it is saved; for WhatsApp API a template must pass Meta review first.

Audience: Admins · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## The template list in the app

Verified against dev-app: the **Templates** tab under Broadcast shows a table with the columns **Template name**, **Channel**, **Language**, **Message**, **Status**, **Created on**, and **Last modified** — with **All channels**, **All categories**, **All languages**, **All status** filters, a **Create template** button, and an **Edit** action per row.

| Column | Contents |
| --- | --- |
| Template name | The unique template name, e.g. promo_template |
| Channel | Can be more than one — e.g. "Whatsapp Web, Whatsapp API" |
| Language | The template language, e.g. English or Indonesian |
| Message | A snippet of the message body with its variables, e.g. Hello {{name}} |
| Status | Active or another status per Meta review |
| Created on | When the template was created |
| Last modified | When it last changed |

## What a WhatsApp Template is

A message prepared once and used repeatedly. For WhatsApp API a template is mandatory, because the content must be approved by Meta before it can be sent to customers.

## Creating a template
1. Open **Broadcast → Templates**, then **Create new template**.
1. Choose channels: **WhatsApp Web**, **WhatsApp API**, or both. At least one is required.
1. Fill in the template name (lowercase letters, digits, and underscores; no spaces).
1. If you chose WhatsApp API, pick a category: Marketing, Utility, or Authentication.
1. Write the content: for Web only the body is needed; for API there is a header (optional), a body (required), and a footer (optional).
1. Add variables using the format `{{variable_name}}`.
1. Fill in a sample value for every detected variable.
1. Save (Web) or submit for review (API).

## Template content limits

These limits come from Meta's rules and are used as-is by the app, so a message that passes here also passes on Meta's side.

| Part | Limit | Note |
| --- | --- | --- |
| Message body | 1–1024 characters | Where variables are most often used |
| Text header | Max 60 characters | Only one variable is allowed in the header |
| Footer | Max 60 characters | May not contain variables |
| Buttons | Max 10 total | Max 2 URL buttons, 1 phone number button |

> **Why these limits matter** — A template that exceeds a limit is rejected when submitted, not when sent. Knowing the limits up front saves a round of Meta review.

## Name rules

| Rule | Value |
| --- | --- |
| Allowed characters | Lowercase letters, digits, and underscores — no spaces |
| Length | 3–60 characters |
| Uniqueness | Must be unique within an organization |

## Variable rules

| Rule | Detail |
| --- | --- |
| Format | {{variable_name}} |
| Variable name | Lowercase letters, digits, and underscores; 1–40 characters |
| Uniqueness | A variable name may appear only once across the whole template (Web: body; API: header + body + footer) |
| Case | Normalized to lowercase; {{Name}} and {{name}} count as the same |
| Invisible spaces | Trimmed and collapsed before validation |
| Sample values | One input per unique variable, all required before save/submit |
| No variables | The sample-value panel is hidden; saving still works |

> **Why variables cannot repeat** — A repeat lets one variable name hold two different values. Rather than confuse the recipient, the system rejects such a template and names which variable repeats and where.

## Categories (WhatsApp API only)

| Category | Used for |
| --- | --- |
| Marketing | Promotions, offers, product announcements |
| Utility | Transaction information, order status, reminders |
| Authentication | Verification codes and similar |

## Template status

| Status | Meaning | Usable? |
| --- | --- | --- |
| Active | Saved and ready to use (Web templates) | Yes |
| Submitted | Submitted, awaiting Meta review | Not yet |
| Approved | Approved by Meta | Yes |
| Rejected | Rejected by Meta | No |

## Using a template in a broadcast

A template is chosen in the broadcast composer. If it contains variables, the sample-value grid appears and must be filled in before the broadcast can be sent. The preview shows the template content merged with the sample values.

## Possible messages

| Message | When |
| --- | --- |
| Template name may only contain lowercase letters, digits, and underscores | The template name breaks the rule |
| Please select at least one channel. | No channel is selected |
| Template name is required | The API channel is selected without a category |
| Template name must be at least 3 characters | A variable repeats |
| Include sample values for all variables in your message to help Meta review your template. | A sample value is empty |
| Failed to create template. Please try again. | Saving on the server failed |

## The most common mistakes

| Message | When it appears |
| --- | --- |
| Template name must be at least 3 characters | A variable repeats in the header/body/footer |
| Include sample values for all variables in your message to help Meta review your template. | A sample value was left empty |
| Template name may only contain lowercase letters, digits, and underscores | The template name breaks the pattern |
| Template name is required | The API channel is selected without a category |
| Template rejected by Meta | The content does not fit the chosen category |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Broadcast/PRD Broadcast - create template.md`
- `PRD/Broadcast/PRD Broadcast - template list.md`
- `PRD/Broadcast/prd-whatsapp-api-template-builder.md`

## Related pages
- [Create a Broadcast](broadcast-kirim.md)
- [Broadcast Types](broadcast-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Analytics & Export](broadcast-analitik.md)
- [WhatsApp Web (QR)](wa-web.md)
