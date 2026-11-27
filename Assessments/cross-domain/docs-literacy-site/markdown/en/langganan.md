# Subscription & Pricing

> Settings · ok · `langganan`

Subscription, billing, and add-ons are managed on the Subscription page inside the app. This documentation deliberately does not quote prices — figures change, and documentation that carries them goes stale quickly.

Audience: Owner · Admin · Based on: 2 source files · Written 25 Nov 2026 · Not verified against dev-app
## What Subscription is

The plan, billing, and add-on settings for your organization. This page explains how it works; prices are always taken from the Subscription page in the app.

## Why prices are not in the documentation

Prices, plans, and quotas are commercial information managed in one place: the Subscription page. If the same figures were written in two places, one of them would inevitably lag when prices change. So this documentation only explains **how it works**, and the button below points you to the page that is always current.

Prices and plans are not listed in the documentation.
See prices & plans]

## What the Subscription page contains

Verified against dev-app: the **Subscription** menu has two sub-pages — **Overview** and **Billing**. The Overview page is titled **Subscription and Billing**.

### Overview

| Block | What the app shows |
| --- | --- |
| Plan card | Current active plan, monthly price, days remaining, and buttons for Auto-renew and Upgrade plan |
| Token balance | The remaining token count with a Top up tokens button |
| Shortcuts | Extra features, Invoice & bills (see history & download PDF), Add-on (add member/channel), Manage subscription (set/cancel) |
| Capacity & Usage | Member quota, connected channels, WA Web slots, WA Web accounts, total broadcasts — each shown as "used/limit" |
| Connected Channels | Each channel with its number of connected accounts (WhatsApp API, WhatsApp Web, Widget, Messenger, Instagram, Email) |
| Broadcast Usage | A per-message rate table and this month message counts per channel, noting that cost is deducted from the token balance for each successfully delivered message |

### Billing

| Element | What the app shows |
| --- | --- |
| Tabs | Invoice & Bills and Tokens |
| Top cards | The next invoice (status, period, due date, total), Current invoice, Pending bills, Token balance, Monthly quota with a usage percentage |
| History table | Columns Reference Code, Period, Issue Date, Due Date, Status, Total Bill |
| Filters | Status (All and the other statuses), a date range, and an Export button |

> **Invoice codes** — Invoices use a code starting with `INV-` followed by a long number. Statuses visible in the app include **Pending Payment**, **Failed**, and **Paid**.

## How a plan change is calculated

When the plan changes mid-period, the cost is calculated **prorated**: the remaining period of the old plan and the remaining period of the new plan are taken into account, rather than billing in full twice. A confirmation is always shown before the change is applied.

> **Upgrade vs downgrade** — An upgrade usually takes effect right after payment; a downgrade takes effect in the next period. This prevents premium feature usage from continuing after the plan is lowered.

## Channel add-ons

Some channels are billed as add-ons per account per month. Adding a channel account adds a billing line; removing it stops the next charge. The cost per channel is not listed here — see the pricing page.

## Quota and overage

Some plans cap usage (e.g. the number of unique customers per month). If usage exceeds the limit, the overage is calculated per your plan rules and appears as a separate line on the next invoice. Watch the Quota section so you are not surprised at the end of the period.

## If a payment fails
- An invoice can still be paid again from the billing list.
- While unpaid, the plan may enter a grace period before features are limited.
- Contact your organization Admin — only certain roles can change the payment method.

## A note about this page

This documentation cannot answer questions like "how much does it cost for 5 numbers" with certainty, because the answer depends on the plan and add-ons active in your organization. The Subscription page shows the figures that apply to your account.

## Possible messages

| Message | When it appears |
| --- | --- |
| Failed to process payment | The invoice payment failed to process |
| We could not open the payment. Please try again later. | The payment page could not be opened |
| Please enter a voucher code | The voucher code was left empty while a voucher was selected |
| Invalid voucher | The voucher code is not recognized |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Organization & API Key](organisasi.md)
- [Channels Overview](channel-ringkasan.md)
- [Analytics by Role](analitik-role.md)
- [Roles & Access](peran-akses.md)
