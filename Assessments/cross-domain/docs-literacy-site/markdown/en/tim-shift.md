# Team & Working Hours

> Settings · ok · `tim-shift`

Working hours and shifts decide when an organization counts as "open". These values are not just display — they affect the metrics that follow working hours.

Audience: Admins · Supervisors · Based on: 4 source files · Written 25 Nov 2026 · Not verified against dev-app
## What Team & Working Hours are

The settings for when the organization counts as open and who works when. The values are not just display — several SLA metrics only count time inside working hours.

## Three layers of settings

| Layer | Contents | Applies to |
| --- | --- | --- |
| Working hours | The organization operational days and hour ranges | Every member without a specific shift |
| Default shift | The default working pattern for new members | New members until given another shift |
| Per-member shift | An adjustment for specific members | Only the members it is set for |

The order: the most specific setting wins. A member with a specific shift uses their own shift; a member without one uses the default shift; if both are empty, the organization working hours apply.

## Impact on metrics

| Metric | Follows working hours? |
| --- | --- |
| Wait Time | No — calendar time |
| FRT | No — calendar time |
| RLT | Yes |
| TTC | Yes |

This means changing the working hours changes the RLT and TTC values of the next SLA cycle. A cycle already running keeps the values frozen when it began.

## Worked example

`text

**Working hours:** Monday–Friday, 09.00–17.00
**Conversation assigned:** Friday 16.30
**Agent's first reply:** Monday 09.30
**RLT = 30 minutes (Fri 16.30–17.00) + 30 minutes (Mon 09.00–09.30) = 60 minutes**
`

Without working hours that gap would be counted as 65 hours. That difference is exactly what can make a response report look bad even though the team replied fast during working hours.

## Agent status

| Status | Meaning |
| --- | --- |
| Active | The agent is available and can receive conversations |
| Away (AUX) | The agent is temporarily unavailable, with a chosen reason |
| Offline | The agent is not signed in |

AUX reasons are managed by an Admin — the list is open, per the organization's needs. The duration of each AUX reason is computed separately in the Member Performance report, so "break" and "meeting" time can be told apart without forcing fixed categories.

## Receiving chats outside working hours

There is a per-agent option to keep receiving conversations outside working hours. When it is off, the agent only gets conversations while their working hours are running. Turn it on only for agents who really are reachable off-schedule.

## Active conversation limit

A cap on the number of active conversations per agent can be enabled. When an agent hits the cap, new conversations cannot be pulled until one of the older ones is closed. The minimum is 1 and it is set by a Supervisor/Admin.

## Changing working hours
1. Open organization settings, working hours section.
1. Set the days and the operational hour ranges.
1. Set the default shift, then add adjustments for members who need a different pattern.
1. Review the member list for each shift before saving.
1. Save. Changes apply to the next computation, they do not alter historical data.

> **Shift and member changes** — A shift settings change affects the members using it. Moving a member to another shift changes the basis for their SLA computation from the moment the change is saved.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/SLA conversation n ticket/PRD Conversation SLA.md`

## Related pages
- [Organization & API Key](organisasi.md)
- [Conversation SLA](sla-percakapan.md)
- [Team Inbox](team-inbox.md)
- [Assignment & Bulk Actions](assignment.md)
- [Roles & Access](peran-akses.md)

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Duration is required | The shift duration was left empty |
| Value must be at least 1 | The shift value is zero or negative |
| Access denied | A role without permission to change working hours (permissionDenied) |
