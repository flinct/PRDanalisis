# Analytics by Role

> SLA, CSAT & Analytics · ok · `analitik-role`

Analytics is organised around the question you want answered: how fast do we respond, how much work does each person carry, and which channel brings the most unique customers. That is why the views differ by role.

Audience: Admins · Supervisors · Based on: 6 source files · Not verified against dev-app · Written 25 Nov 2026
## What Analytics is

A set of pages that answer different questions: how fast we respond, how much work each person carries, which channel is most productive, and how satisfied customers are.

## Available pages

Verified against dev-app: the **Analytics** menu has **seven tabs** with Indonesian labels, in this order.

| Tab in the app | The question it answers |
| --- | --- |
| Percakapan (Conversations) | How much conversation volume, how many closed, how many unassigned |
| Tiket (Tickets) | Ticket volume and status within the selected date range |
| Ketanggapan (Responsiveness) | How fast we respond and how well we keep to SLA |
| Performa Anggota (Member Performance) | Who is online, how long they were logged in, and how their time is used |
| Siaran (Broadcasts) | How broadcast delivery turned out |
| Pengunjung unik per bulan (Monthly unique visitors) | How many unique customers arrive per channel each month |
| Laporan Offline (Offline reports) | Reports prepared separately from real-time data |

> **Two things that differ from expectation** — First, the tab labels are Indonesian, not English terms like "Responsiveness" or "Member Performance". Second, there is **no CSAT tab** in the Analytics menu — CSAT survey results are read elsewhere.

## The Conversations page

KPI cards (verified against dev-app, 12 cards): Total conversations, Closed conversations, Open conversations, Unassigned conversations, Conversations already replied, Total replies sent, Total screenshots, Conversations closed with a screenshot, Spam conversations, Junk conversations, Group conversations, and Non-group conversations.

Page filters: **All Team**, **All Agents**, and a date range. A *Last update* stamp with its time zone (WIB) sits above the cards.

Charts: daily conversation volume, distribution per channel, daily reply volume, and tag usage per category.

> **A special rule for "unassigned"** — The "Total unassigned chats" metric is **hidden** when the Agent or Team filter is no longer "All" — an unassigned conversation count is meaningless when filtered per agent.

## The Responsiveness page

| Tab | Contents |
| --- | --- |
| All | Combined, without double-counting cases that have a ticket |
| Conversations | Conversation cases only |
| Tickets | Ticket cases only |
- KPIs: average reply time, average first response time, average time to close.
- Compliance: FRT within/beyond SLA, ART within/beyond SLA, Time To Close within/beyond SLA, and Closed Rate — each as a count and a percentage.
- CSAT Good vs Bad appears on the same filter.
- Charts compare the selected period with the preceding 29 days.

Cases not yet closed in the selected period are excluded from the Time To Close denominator, so cases still in flight are not counted as failures.

## The Member Performance page

| Column | Meaning |
| --- | --- |
| Status | Online, Away, Offline, or Unknown |
| Last active | "Active now" or a relative time such as "5 minutes ago" |
| Total login time | Accumulated login time within the date range |
| Login count | How many times they signed in within the date range |
| AUX duration | The time breakdown per AUX reason — with no fixed categories, following the reasons you created |
| Avg CSAT | Average CSAT per agent; "N/A" when there are no responses yet |

Status and Last active update automatically without a page reload. When presence data is unavailable, the column shows "Unknown" or "—", never a guessed number.

AUX time that crosses the date range boundary is clipped at that boundary, so the total per reason never exceeds Total login time. Corrections to AUX reasons for a past period are recorded in the audit trail.

## Monthly Unique Customers

Counts the number of **unique customers** arriving per channel in one calendar month, without exposing personal data. Identity is derived from normalized contacts, so one person contacting you through two channels is counted once per channel.
**

| Aspect | Provision |
| --- | --- |
| Label used | Monthly Unique Customers / Unique Inbound Clients |
| Labels not used | "MUV", "Monthly Visitors", "Monthly Active Users" — all three belong to a different metric (Visitor Analytics) |
| Channels counted | WhatsApp Web, WhatsApp API, Widget, Instagram, Messenger, Email |
| Period | The current calendar month |
| Access | Admin, Super Admin, and Supervisors with statistics permission |

> **Why it is not called MUV** — Two different metrics must not share one abbreviation. "Monthly Visitors" is used for website visit figures from Google Analytics, while the number here counts unique customers who actually contacted you per channel.

## Offline reports and advanced export

| Tab | Contents |
| --- | --- |
| Export | Standard report templates |
| Advance Export | Pick your own columns and filters for Tickets, Conversations, or Broadcast |
| SAP Report | A premium preset for SAP needs |

## Access rights
**

| Role | Access |
| --- | --- |
| Agent | No access to analytics pages — Access denied |
| Supervisor | Only the team scope they supervise |
| Admin / Owner | The whole organization |

## Possible messages
**

| Message | When it appears |
| --- | --- |
| No data is currently available. Try adjusting your filters or refresh the page. | The filters produce zero rows |
| Something went wrong while fetching the data. Reload the page and try again | The analytics data request failed |
| You do not have access to this statistics data. | The role has no access to this statistics data |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Analytics/PRD Analytics - Conversation.md`
- `PRD/Analytics/PRD Analytics - member performance.md`
- `PRD/Analytics/PRD Analytics - member responsive.md`
- `PRD/Analytics/PRD Analytics - offline report download.md`
- `PRD/Analytics/Unique Inbound Clients (MUV)/PRD Analytics - Unique Inbound Clients per Channel - v1.3.md`
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Analytics & Export](broadcast-analitik.md)
- [CSAT](csat.md)
- [Conversation SLA](sla-percakapan.md)
- [Roles & Access](peran-akses.md)
- [Ticket SLA](ticket-sla.md)
