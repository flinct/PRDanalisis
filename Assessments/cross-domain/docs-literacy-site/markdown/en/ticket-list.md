# Ticket List

> Tickets · ok · `ticket-list`

The Ticket list is built for fast scanning: consistent columns, a tab per ticket type, and actions you can run straight from a row without opening the detail.

Audience: Agents · Supervisors · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Ticket list is

The main working page for scanning and following up on tickets: consistent columns, a tab per type, and actions you can run straight from a row without opening the detail.

## Built-in columns (in order)

Verified against dev-app: the table has **22 columns**. Five of them were not in the earlier version — **Tag**, **Level**, **First Wait Time**, **Customer Email**, and **Customer Phone**.

| # | Column | Contents |
| --- | --- | --- |
| 1 | Ticket ID | The ticket number; this column cannot be hidden and stays pinned to the left when scrolling |
| 2 | Title | A summary of the problem |
| 3 | Client | Two lines: name and contact |
| 4 | Channel | Icon + short text (WA, IG, Email, and others) |
| 5 | Priority | The ticket priority level |
| 6 | Agent | Assignees; more than one allowed, empty means unassigned |
| 7 | Duration | Ticket age: now − creation time; for finished tickets it uses the completion time |
| 8 | SLA | Time remaining until the deadline; negative means overdue; "—" when finished |
| 9 | Status | The current ticket status |
| 10 | Team Inbox | One Team Inbox per ticket |
| 11 | Tag | Tag chips; can be added or removed from the cell |
| 12 | Last reply | The last reply text plus its date; "—" when there is none |
| 13 | Sentiment | The customer tone; "—" when empty |
| 14 | Level | The ticket escalation level |
| 15 | First Response Time | Timestamp of the agent first reply |
| 16 | First Wait Time | Timestamp of the first waiting period |
| 17 | Last Reply | Timestamp of the last reply |
| 18 | Created Date | When the ticket was created |
| 19 | Closed Date | When the ticket was closed; "—" if not yet |
| 20 | Updated Date | When the ticket last changed |
| 21 | Customer Email | The customer email; "—" when absent |
| 22 | Customer Phone | The customer phone; "—" when absent |

The **Tag** column appears third, with an **Add Tag** button on every row. The toolbar also provides **View: All Tickets**, **Filter**, **Sort**, **Display settings**, **Bulk reply**, and **Export**.

## A tab per ticket type
- The **All** tab always exists, plus one tab per ticket type — but tabs appear only when there is more than one ticket type.
- View settings (which columns are visible and their order) are stored **per tab**.
- Custom field columns can only be switched on in the tab of the relevant ticket type; they are not available on the **All** tab.
- The Ticket ID column cannot be switched off.

## KPI strip

Above the table there are summary cards that double as quick filters: All tickets, New tickets, Needs response, In progress, Overdue SLA, Resolved, and Snoozed. Click a card to filter; click the same card again to return to All tickets.

The **Needs response** marker also appears under the Ticket ID on rows that need it, and disappears once it no longer applies.

## Filters and search

| Filter | Notes |
| --- | --- |
| Creation date range | From–to |
| Channel | WhatsApp, Instagram, Email, and other channels |
| Priority | The priority level |
| Agent | A specific assignee |
| Tag | One or several tags |
| Team Inbox | A specific Team Inbox |
| Status | The ticket status |
| Custom field | Only on a ticket-type tab; the input follows the field type |

Search has a scope picker inside the search box. On the **All** tab the available scopes are only Ticket ID, Title, Client, and Description; on a ticket-type tab, custom fields appear as well. Several words separated by commas are treated as part of one query.

If results outside the active filter still exist, a notice banner appears so you do not conclude the ticket is gone.

## Per-row actions
- Click a row to open the detail; the **•••** menu does not open the detail.
- From the **•••** menu: change status, add a tag, remove a tag, close the ticket.
- Closing a ticket requires confirmation first.
- The Agent column can be edited inline (0 to N agents); clearing every agent leaves the ticket unassigned.
- The Team Inbox column can be edited inline, but only saves one value.

## Bulk actions

Check several tickets to reveal an action bar below: change status, add a tag, remove a tag, close, bulk reply, and cancel.

### Bulk reply from a file
1. Select the target tickets, then click **Bulk reply**. The modal shows the number of selected tickets.
1. Click **Download template**. The template has only two columns: **identifier** and **reply**.
1. Choose the identifier type: ticket number or a specific custom field.
1. Fill in the reply, then upload the file.
1. Choose visibility: **send to customer** or **internal note**.

**

| File condition | What happens |
| --- | --- |
| Columns do not match | Rejected — File format does not match |
| Identifier does not match any selected ticket | That row is rejected and reported separately |
| Ambiguous identifier (matches several tickets) | Rejected, with a list of the problematic identifiers |
| Duplicate identifier inside the file | Rejected, with a list of the duplicates |

## Sorting and pinned columns

The default order is **Created**. Other options: SLA deadline, longest duration, last activity, and highest priority first. When the table is scrolled sideways, the checkbox column and Ticket ID stay on the left, and the **•••** column stays on the right.

## View scope per role

| Role | Available scope |
| --- | --- |
| Agent | Their own tickets and their team queue; can pull tickets from the queue |
| Supervisor | Every ticket in the teams they supervise, including the unassigned queue |
| Admin | All organization tickets |

The queue is ordered with already-overdue tickets first, then the oldest. The KPI cards follow the currently active scope.

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Try again | An action needing fresh data was pressed while the previous request had not finished |
| No data is currently available. Try adjusting your filters or refresh the page. | Filters are active but no row matches |
| Invalid ID format | The value in the search field is not a valid ticket ID |

## Example table rows

`text

`Ticket ID Title Client Channel SLA Status `
**#0412**` — Needs response `  "Package not received" Budi S. WA **-12 min** In Progress
**#0411** "Change delivery address" Siti R. IG 1 h 20 min Waiting
**#0409** "Refund received" Toko Jaya Email — Resolved
`

The SLA column shows time remaining; a negative number means the deadline has passed. An "—" appears for finished tickets, because their deadline is no longer relevant.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/ticketv2/PRD Ticket - Ticket List Page (Tabs, View Settings, Filters, Search, Bulk Actions, Bulk Reply).md`
- `Memory/global-memory.md`

## Related pages
- [Tickets vs Conversations](ticket-ringkasan.md)
- [Ticket Detail](ticket-detail.md)
- [Ticket SLA](ticket-sla.md)
- [Ticket Workflow Settings](ticket-workflow-setting.md)
- [Filter & Search](filter-cari.md)
