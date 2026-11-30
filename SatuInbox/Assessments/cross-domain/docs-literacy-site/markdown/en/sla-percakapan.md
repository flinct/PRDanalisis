# Conversation SLA

> SLA, CSAT & Analytics · ok · `sla-percakapan`

The conversation SLA defines how long a customer may wait. The values are set per channel, because synchronous channels (livechat) and asynchronous ones (email) reasonably need different deadlines.

Audience: Admins · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Conversation SLA is

A time promise to the customer: how long they may wait for the first reply and by when the conversation is resolved. The values are set per channel.

## Four timestamps

| Code | Event |
| --- | --- |
| T1 | The customer's first message arrives |
| T2 | The conversation is first assigned to an agent |
| T3 | The agent's first reply the customer can see |
| T4 | The conversation is closed |

## Four metrics

Verified against dev-app: the SLA page uses Indonesian labels, not the English abbreviations. Both point to the same metric — the middle column maps them.

| Label in the app | Also called | Formula | Working hours |
| --- | --- | --- | --- |
| Waktu Respon Pertama | FRT | T1 → T3 | Calendar time |
| Waktu Tunggu Lead | RLT | T2 → T3 | Follows working hours |
| Waktu Penyelesaian | TTC | T1 → T4 | Follows working hours |
| Wait Time | Wait Time | T1 → T2 | Calendar time, never pauses |

> **Translating the terms** — If a teammate talks about **FRT**, the app calls it **Waktu Respon Pertama**. For RLT use **Waktu Tunggu Lead**, and for TTC use **Waktu Penyelesaian**. Use the app labels when talking to users, and the abbreviations when writing technical documentation.

> **A rule that must always hold** — `FRT = Wait Time + RLT`. If those three numbers disagree, the problem is in how the timestamps were recorded, not in the formula.

## Which metrics pause

| Metric | Pauses while waiting for the customer | Pauses while the agent is AUX |
| --- | --- | --- |
| FRT | Never | Only when the AUX policy is enabled |
| TTC | Yes | Only when the AUX policy is enabled |
| RLT | Awaiting the final policy | Awaiting the final policy |
| Wait Time | Never | Never |

Important: **internal notes do not count** as an agent reply for FRT. Only a message the customer can see stops the clock.

## When the SLA cycle starts

The conversation SLA cycle starts when the conversation is **first assigned to an agent**. Before that the conversation sits in the queue, and what runs is Wait Time, not FRT.

## Per-channel settings

Verified against dev-app: there are **seven channel cards** — Widget, WhatsApp API, WhatsApp Web, Instagram, Messenger, **Telegram**, and Email — each with three duration rows (**First response time**, **Lead response time**, **Completion time**) plus **Reminder**, and one shared **Policy** section.

| Channel card | Contents |
| --- | --- |
| Widget | Three durations + a reminder per metric |
| WhatsApp API | Three durations + a reminder per metric |
| WhatsApp Web | Three durations + a reminder per metric |
| Instagram | Three durations + a reminder per metric |
| Messenger | Three durations + a reminder per metric |
| Telegram | Three durations + a reminder per metric (present on the SLA page) |
| Email | Three durations + a reminder per metric |

### The Policy section (applies to every channel)

| Setting | Meaning |
| --- | --- |
| Pause TTC SLA while 'waiting for customer' | When on, the Completion Time clock stops while the status is waiting on the customer |
| Count SLA while the agent is in AUX mode | When on, the SLA keeps running even while the agent is AUX/Away |

Each channel has its own card, plus one shared **Policy** section that applies to all channels. Saved settings only apply to the next SLA cycle — a cycle already running keeps its old values.

## Reminders and breach
- One reminder per metric per channel, in minutes/hours/days.
- The reminder duration must be smaller than that metric's SLA duration.
- No reminder is sent while the metric is paused; after the pause the system re-evaluates.
- A breach still happens even when reminders are not enabled.
- Recipients: the supervisor in that team scope at the time, and the assignee at that time. If the conversation is unassigned, only the supervisor is notified.

## Colors and display

The SLA counter is colored by time remaining: green above 50%, yellow between 50% and 10%, red at 10% or below or past the deadline. A negative number means the deadline has passed.

## Dashboard summary

A Supervisor sees two cards: **SLA Nearing Breach** and **SLA Breached**, within their scope. The "nearing breach" list is ordered by least time remaining; the "breached" list by longest delay.

## Who may change it

| Role | Access |
| --- | --- |
| Admin | Change and save |
| Supervisor | View only |
| Agent | No access to settings |

## A note from the app

> **Verified against dev-app** — The SLA page in the app states that the conversation SLA is general and **not yet integrated with the workflow** — every new conversation follows this default rule. In other words, the SLA settings currently act as one global rule set, not per Team Inbox.

## Scope of this page

> **Not final yet** — How the SLA behaves while a conversation is *on hold* or *snoozed* (neither exists for conversations yet), and how it behaves after a reopen, is still awaiting a product decision. This page deliberately does not describe it so as not to mislead.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Memory/global-memory.md`
- `PRD/SLA conversation n ticket/PRD Conversation SLA.md`
- `PRD/SLA conversation n ticket/PRD Conversation RLT.md`

## Related pages
- [Ticket SLA](ticket-sla.md)
- [Analytics by Role](analitik-role.md)
- [Chat List & Navigation](chat-list.md)
- [Ticket Workflow Settings](ticket-workflow-setting.md)

## Possible messages

| Message | When it appears |
| --- | --- |
| Duration is required | The conversation SLA duration was left empty |
| Duration must be between 1 and 999 | The duration is outside the accepted range |
| Reminder must be smaller than the SLA duration | The reminder is not smaller than the SLA duration |
| Value must be at least 1 | The number entered is zero or negative |
