# CSAT

> SLA, CSAT & Analytics · ok · `csat`

CSAT measures customer satisfaction through a short survey sent on the same channel, right after a ticket is resolved or a conversation is closed.

Audience: Admins · Supervisors · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What CSAT is

A short survey after a problem is resolved, to measure customer satisfaction. The results are used to find complaint patterns, not to judge one agent on one answer.

## When the survey is sent

| Trigger | Condition |
| --- | --- |
| A ticket becomes Resolved | CSAT for Tickets is active |
| A conversation becomes Closed | CSAT for Conversations is active |

Both must also be active for the channel in question. If either is off, the survey is not sent.

## Survey contents

Verified against dev-app: the survey preview shows five word-scale buttons — **Terrible**, **Bad**, **Okay**, **Good**, **Great** — plus a **Feedback (Optional)** field.
- A five-level rating; the app shows it as a word scale, the data stores it as a value from 1 to 5.
- An optional free-text reason, labelled **Feedback (Optional)**.
- One submission per entity — a second submission for the same ticket/conversation is rejected and the customer is told their rating was already received.
- A value outside 1–5 is rejected and the customer is asked to resend a valid rating.
- A reason sent before a rating is not stored; the system asks for the rating first.

## Configuring the survey

Verified against dev-app: the settings are split into three tabs — **General**, **Tickets**, and **Conversations** — with a **Save Changes** button and a live preview on the right.

| Setting | Effect |
| --- | --- |
| Active per entity | The Tickets and Conversations tabs separate settings per entity |
| Active per channel | The survey is only sent on the enabled channels |
| Survey text per channel | Customizable; supports variables from the entity data |
| Empty text | The system uses the default text |

Channels covered: Livechat, WhatsApp API, WhatsApp Web, Instagram DM, Facebook Messenger, and Email.

## Follow-up for low scores

When this option is enabled, a rating at or below a set threshold automatically creates a **follow-up ticket** linked to the source entity. When the option is off, no ticket is created — low scores are still recorded for analysis.

## Viewing the results

| Element | Contents |
| --- | --- |
| KPI cards | Average CSAT; Good vs Bad (in % and count); CSAT response rate |
| Trend | A CSAT chart per period |
| Distribution | The spread of counts per rating 1–5 |
| Breakdown tabs | Per channel, per Team Inbox, per agent |
| Response table | Send time, client, channel, entity, last handler, rating, and comment — searchable and exportable to CSV |

The "last handler" attribution uses the assignee at the time of the event, so results do not shift when the assignment changes later.

## What is not available yet

> **Soon** — Surveys with more than two questions, automatic sentiment analysis, and scheduled email reports are not available yet.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md`
- `PRD/CSAT/PRD Setting - Auto Follow-up Ticket for Low CSAT.md`

## Related pages
- [Analytics by Role](analitik-role.md)
- [Conversation SLA](sla-percakapan.md)
- [Livechat Widget](livechat-widget.md)
- [Ticket Detail](ticket-detail.md)
