# Roles & Access

> Get started · ok · `peran-akses`

Access in SatuInbox is governed by **role**, and partly by **data area**. The role decides which menus and actions you get; the area decides which rows you are allowed to see.

Audience: Admins · Supervisors · Based on: 4 source files · Not verified against dev-app · Written 25 Nov 2026
## The five roles

Verified against dev-app: **Settings → Organization → Roles** (titled **Role Management**, with a **Privacy Settings** tab) shows the following five roles with their descriptions. The app writes role names in capitals.

| Role in the app | Description in the app |
| --- | --- |
| SUPERVISOR SALES | Oversees sales team operations, manages leads within team inboxes, approves or rejects visits, and accesses sales statistics |
| SALES | Manages assigned sales leads, records client visits, adds comments, and maintains the sales pipeline |
| ADMIN | Manages members, configures system settings, and accesses all conversations and reports |
| AGENT | Handles assigned conversations, replies to customers, and updates statuses without access to system settings |
| SUPERVISOR | Oversees team operations, assigns conversations, and monitors agent performance with limited settings access |

> **Worth noting** — The app does **not** show roles named "Owner" or "Super Admin" on this page. What exists is the five roles above — two of them specific to the Sales area (**SALES**, **SUPERVISOR SALES**).

> **About the Owner and Super Admin terms** — This page mentions **Owner** and **Super Admin** in the tables below because that is how the rules are written in the PRD and the code. In the app those roles do not appear as choices in Role Management — their closest counterparts are **ADMIN** (closest to Owner) and **SUPERVISOR**. Treat them as internal terms, not labels you will see on screen.

## Menus visible per role

| Area | Agent | Supervisor | Admin |
| --- | --- | --- | --- |
| Your Inbox | Yes | Yes | Yes |
| Unassigned | No (via Assign to Me) | Yes | Yes |
| All conversations | No | Yes (team scope) | Yes |
| Assign to another agent | No | Yes | Yes |
| Bulk actions | Limited to their own conversations | Yes | Yes |
| Create/delete channels | No | No | Yes |
| Manage members and roles | No | No | Yes |
| SLA settings | View only | View only | Yes (edit) |
| Analytics | Their own performance | The teams they supervise | Entire organization |

> **Note** — The matrix above summarizes the rules currently in effect. If it differs from the app, the app wins — this page has not been verified against dev-app.

## The three data scopes
- **Own** — only the conversations, tickets, and performance that belong to you.
- **Team** — all data inside the Team Inboxes you supervise.
- **All** — all organization data; Admin and Super Admin only.

Scope also governs **search and filters**: results can never exceed the scope that is currently active. If a search only finds part of the data, that is the scope working as designed — not data going missing.

## Sales area and Operations area

An organization can partition its data by **area**. Sales users only see data in the Sales area context; Operations users only see the Operations area context. Super Admin bypasses this restriction.

## Email and phone masking

Customer personal data can be masked per role. Two access levels exist: **Full** (the real value) and **Masking** (a masked value).

| Data type | Masked form |
| --- | --- |
| Phone | The country code stays visible and only the last 4 digits are shown — for example +62   7890 |
| Email | The first three letters of the name, a masked domain, and the domain suffix stays visible — for example joh***@***.com |
| Any other value flagged sensitive | First three characters + *** + last two characters; under 6 characters it becomes the first character + *** |
| Non-text (numbers, dates) | Rendered as Hidden |

Role defaults: Owner, Admin, and Supervisor get **Full**; Agent gets **Masking**. Masking is enforced server-side, so the real value also stays out of the dashboard, exports, and Open API responses for restricted roles.

Because the phone value is masked, a Masking role searches a number by its **last four digits**. Input other than four digits is not run as a full search and the system shows guidance instead.

> **Not supported** — Filtering by a sensitive value in full is rejected — for a Masking role the action is blocked with a message that the filter is not allowed for sensitive data.

## Sensitive fields and sensitive keys

Admin/Owner can flag **Ticket Custom Fields** and **Additional Conversation Fields** as sensitive, and register **Sensitive Data Keys** for Open API custom properties (Team Inbox and Ticket contexts). Once flagged, those values follow the role policy in the dashboard, exports, and the Open API.

## What you cannot change yourself
- Your own role — only an Admin/Owner can change a member's role.
- The privacy policy and sensitive-field flags — Owner and Admin only.
- SLA settings — only an Admin can save; every other role is view-only.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Masking/PRD Setting - Phone and Email Masking.md`
- `PRD/Masking/PRD Setting - Data Masking.md`
- `Memory/global-memory.md`

## Related pages
- [Concepts & Terms](konsep-istilah.md)
- [Quick Start](quick-start.md)
- [Assignment & Bulk Actions](assignment.md)
- [Team Inbox](team-inbox.md)
- [Organization & API Key](organisasi.md)
