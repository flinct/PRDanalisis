# Ticket Workflow Settings

> Tickets · ok · `ticket-workflow-setting`

Ticket workflow settings determine the shape of your team's work: which ticket types exist, which stages each type passes through, which additional fields are required, and how long its SLA deadlines are.

Audience: Admins · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What Ticket Workflow Settings are

The configuration that gives your team's work its shape: which ticket types exist, which stages they pass through, which additional fields are required, and how long the SLA deadlines are.

## Four things you configure

| Setting | Effect on daily use |
| --- | --- |
| Ticket type | Becomes a tab in the Ticket list, determines the additional fields, and determines the SLA |
| Stage | Becomes the workflow inside one ticket type, with its own SLA duration |
| Custom field | Appears in the ticket creation form and in the Ticket Detail sidebar |
| SLA reminder | A reminder before the deadline for each metric and each stage |

## What Settings actually shows

Verified against dev-app: **Settings → Inbox → Tickets** is titled **Ticket Types**, with two tabs — **Ticket Types** and **Archived** — and an **Add ticket type** button. The table has only two columns: **Ticket type name** and **Custom Attributes**.

There is no "stage", "SLA", or "colour" column in this list. Stages and SLA are configured elsewhere (the **SLA** page), not on a ticket-type row.

> **Worth knowing** — A workspace can hold many ticket types — the account I checked has **38**, paginated 25 per page, with an **Other** button revealing the remaining custom fields.

## Ticket types

A ticket type separates different workflows — for example "Complaint", "Information Request", and "Delivery Follow-up". The type determines:
- Which additional fields must be filled in when a ticket is created.
- The list of stages it can pass through.
- The FRT, TTC, and per-stage durations.

When there is only one type, no tabs appear in the Ticket list — there is no point choosing among one option. A type that is currently inactive cannot be used to create a ticket.

## Stages

A stage is a resolution step inside a ticket. A stage has an order, icon, color, terminal status, and optionally its own SLA duration.

| Stage property | Notes |
| --- | --- |
| Name & order | Determines the display and the flow |
| Icon & color | A visual differentiator in the list and detail |
| Terminal | Marks the final stage; a ticket at a terminal stage stops running its SLA |
| SLA duration | Optional; when empty, the stage reminder cannot be filled in either |

## Custom fields

| Field type | Used for |
| --- | --- |
| Text | Order numbers, free notes, business identifiers (e.g. AWB) |
| Choice list | Complaint category, sales channel |
| Date | Promised deadline, visit date |
| Image / gallery / file | Photo evidence, supporting documents |

Each field can be marked **required**, **editable**, or **read-only** (for example a field pulled from an external API). A field can also be flagged as **sensitive data**, and when it is, its value follows the per-role masking policy in the dashboard, exports, and the Open API.

> **Changing the ticket type on the form** — If the ticket type is changed after additional fields are filled in, the system asks for confirmation before clearing values that no longer match the new type.

## SLA and reminders

Each ticket type has an **SLA Metrics** section holding First Response Time and Time to Close, each with a minutes/hours/days unit and one optional reminder. There is also one global switch to pause the SLA while waiting for the customer's reply.

Rules the system enforces on save:
- The duration is an integer 1–999 and is normalized to minutes for computation.
- The reminder duration must be smaller than the SLA duration of the same metric.
- A stage reminder cannot be filled in when the stage SLA duration is empty.
- Settings already saved only apply to the next SLA cycle.

## Who may change it

| Role | Access |
| --- | --- |
| Admin | Create and change all workflow settings |
| Supervisor | View only |
| Agent | No access to this page |

Every settings change is recorded in an audit log with the old value, the new value, the actor, the time, the workspace time zone, and the affected channels.

## Possible messages
**

| Message | When |
| --- | --- |
| The reminder must be smaller than the SLA duration | The reminder value exceeds the limit |
| Access denied | A role without permission tries to save |
| Please select a ticket type first to determine the attributes you will fill in. | The ticket creation form is opened without choosing a type |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/SLA conversation n ticket/PRD Ticket - SLA ticket.md`
- `PRD/ticketv2/PRD Ticket - Ticket Detail.md`

## Related pages
- [Ticket SLA](ticket-sla.md)
- [Ticket List](ticket-list.md)
- [Ticket Detail](ticket-detail.md)
- [Roles & Access](peran-akses.md)
- [Organization & API Key](organisasi.md)
