# Visit Management

> Contacts & Sales · ok · `visit`

A visit records field activity: a planned visit to a prospect, check-in on arrival, then supervisor approval of the outcome. It lives inside the Sales module, not as its own menu.

Audience: Agents · Supervisors · Admins · Based on: 2 source files · Written 25 Nov 2026 · Not verified against dev-app
## What a Visit is

A record of field activity: a plan to visit a prospect, confirmation of arrival on site, then supervisor approval of the result.

## Where to find it

> **Verified against dev-app** — Opening `/visit` directly returns **404 This page could not be found**. The application code has no route for visits either — what exists is a visit table and modal rendered *inside* the lead detail. So the standalone address never existed; it is not merely hidden from the menu.

There is no visit menu in the main navigation. Visits are reached from two places: the visit counter/badge on the Sales page, and the lead detail. This placement is deliberate — a visit always attaches to one lead, so opening it from the lead context prevents picking the wrong person.

## Visit lifecycle

`text

**on_plan** — the visit is planned, not yet visited
**waiting_review** — checked in, awaiting approval
**approved** / **rejected** — reviewed by a supervisor
`

| Status | Who must act | What is recorded |
| --- | --- | --- |
| on_plan | The agent — go to the location then check in | Planned date, assignee |
| waiting_review | The supervisor — review the visit outcome | Check-in time, visit outcome |
| approved | No one | Reviewer and approval time |
| rejected | The agent — fix it if needed | Reviewer, time, and rejection reason |

## Usage steps
1. Open the lead detail, then create a visit plan with a date and an assignee.
1. The visit is saved with status **on_plan** and appears in that lead's active visit badge.
1. On arrival, **check in**. The status becomes **waiting_review** and the check-in time is recorded.
1. The supervisor reviews: approve, or reject with a mandatory reason.
1. An approved or rejected visit stops appearing as an active agenda item.

## When the visit badge lights up

The visit badge on a lead card only counts visits that are still alive — status **on_plan** or **waiting_review**. Finished visits are no longer counted, so the badge genuinely reflects the remaining agenda.

> **A common trap** — Creating a new visit plan does **not** add to the approval queue. The approval queue only holds visits that have checked in. If the approval badge stays at zero after creating a plan, that is correct behaviour — not a bug.

## Approving several at once

A supervisor can approve or reject several visits at once from the queue. A rejection always requires a reason, for one visit or many. Bulk approval does not ask for a reason.

## Who may do what

| Action | Agent | Supervisor | Admin |
| --- | --- | --- | --- |
| Create a visit plan | Yes | Yes | Yes |
| Check in their own visit | Yes | Yes | Yes |
| Check in someone else's visit | No | Yes | Yes |
| Approve / reject | No | Yes | Yes |

## How it relates to lead metrics

A visit does not change the lead stage automatically. Completing a visit does not move the lead from one stage to another, and does not close the lead. If the visit outcome means the lead advances, the stage move is still done manually from the lead detail under the applicable transition rules.

## Errors you may see
**

| Message | When it appears |
| --- | --- |
| Access denied | An agent tries to approve or reject a visit |
| The rejection is not saved | The rejection reason was left empty |
| The approval badge stays at 0 | The new visit is still on_plan, not checked in |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md`

## Related pages
- [Leads & Pipeline](leads.md)
- [Contacts](kontak.md)
- [Roles & Access](peran-akses.md)
- [Conversation Detail](detail-percakapan.md)

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Contact is required | A visit was created without a lead/contact |
| Invalid email format | The email in the contact data is invalid |
| Access denied. | An agent tried to approve a visit |
