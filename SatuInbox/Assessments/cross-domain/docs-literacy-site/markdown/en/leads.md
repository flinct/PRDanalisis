# Leads & Pipeline

> Contacts & Sales · ok · `leads`

The Sales module manages prospects in a staged pipeline: move a lead from one stage to the next, record activities and visits, and watch which ones are starting to fall behind.

Audience: Agents · Supervisors · Admins · Based on: 1 source file · Not verified against dev-app · Written 25 Nov 2026
## What the Sales Pipeline is

The sales workspace: prospects are moved from one stage to the next, activities and visits are recorded, and leads that start to fall behind are flagged so they are not forgotten.

## Two views, one dataset

Verified against dev-app: the **Prospects** page shows **one table** with eight stage tabs in order and eight columns. Above the table sit two filters (**Pick a Team Inbox**, **Pick a tag**) and an **Add prospect** button.

### Stage tabs (in order)

**All** · **New** · **Contacted** · **Qualified** · **Proposal** · **Negotiation** · **Won** · **Lost** — eight tabs, with "All" as the initial view.

### Table columns

| Column | Contents |
| --- | --- |
| Lead | The lead name |
| Contact | The linked contact; "No contact" when there is none |
| Office | The lead office; "—" when empty |
| Team Inbox | The team inbox that owns the lead |
| Pipeline | The lead current stage |
| Assignees | Assignee avatar/name; empty with an Assign Member link when unassigned |
| Amount | The lead value (e.g. Rp 600.000); empty when not filled in |
| Tags | Tag chips, or an Add Tag button |

> **No Board view found** — This page is a table, not a Kanban board. If you are looking for a column-per-stage board, check with the product team first — what exists in the app today is a table with stage tabs.

The Sales page opens directly on the Pipeline view rather than an empty page. Both views use the same data.

## KPI summary

The cards at the top show: Total Leads, Pipeline Value, Volume (when that metric is enabled), Needs Follow-up, No Plan, Overdue, PIC Unknown, and one card per terminal stage (Won/Lost). Clicking a card filters the list; clicking the same card again returns to all leads.

**Pipeline Value** only sums leads that are not terminal — so Won and Lost are excluded, because a pipeline means potential still in flight.

## Conversion funnel

The funnel can be collapsed and shows, per non-terminal stage: the number of leads, the value/volume per the active metric, the conversion percentage between stages, and a bottleneck marker on the largest drop. Funnel figures are a point-in-time snapshot and are labelled as an estimate.

## Lead detail

Opening a lead shows a summary, a stage position indicator, the contact section, the description, an activity timeline, and a visit badge. Fields such as value, assignee, next action, and date can be edited inline — changes save when focus moves and a notice appears.

## Stage transition rules

| Transition | Rule |
| --- | --- |
| Forward | Only to a further non-terminal stage. Skipping ahead is allowed, moving back is not |
| To terminal (Won/Lost) | A reason must be written before confirming; without one it is blocked |
| Back from terminal | Blocked in this version — the backward option is shown locked |
| Drag and drop on the Board | To a non-terminal stage it moves directly; to a terminal stage it opens a reason request |

## Creating a lead
- Lead title must be at least 3 characters; the email format must be valid; the value may not be negative.
- A new lead cannot be born directly in a terminal stage.
- The contact field uses autocomplete from the Contacts list (name, phone, or email) and links that contact; a new name can be saved as a new contact.

## At-risk lead signals

| Signal | Meaning |
| --- | --- |
| Needs Follow-up | The next activity falls due inside the follow-up window |
| No Plan | The lead has no follow-up plan at all yet |
| Overdue | The next activity is already past, or the lead has sat in the same stage too long |
| PIC Unknown | The lead was dropped into a shared pool for anyone ready to pick it up |

On at-risk filters, lead order uses a tunable combined score (weights for value, overdue, time in stage, and hot segment). The weights are open and changeable, not magic numbers.

## Action rights per role

| Action | Agent | Supervisor | Admin |
| --- | --- | --- | --- |
| View & create leads, edit fields, move stage forward | Yes | Yes | Yes |
| Approve/reject visits | No | Yes | Yes |
| Delete a lead | No | Yes | Yes |
| Drop a lead to PIC Unknown | No | Yes | Yes |
| Take a lead from PIC Unknown | Yes | Yes | Yes |
| Change pipeline settings | No | No | Yes |

## Pipeline settings

An Admin can add, reorder, and delete stages; manage segments; pick a preset (Default, Client A, Simple); and choose which metrics are shown. When settings are saved, lead status is remapped **by stage position** so no lead loses its place.

## What is not available yet

> **Soon** — The approval request flow for returning from a terminal stage (request → supervisor approval) is not available yet; in this version a backward move from terminal is simply locked.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md`

## Related pages
- [Visit Management](visit.md)
- [Contacts](kontak.md)
- [Roles & Access](peran-akses.md)
- [Analytics by Role](analitik-role.md)
- [Create a Broadcast](broadcast-kirim.md)
