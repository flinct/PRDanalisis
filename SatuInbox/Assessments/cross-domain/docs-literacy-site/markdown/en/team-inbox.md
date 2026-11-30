# Team Inbox

> Inbox & Conversations · ok · `team-inbox`

A Team Inbox groups account channels and members into one unit of work with its own icon, color, tags, and SLA scope. Every conversation that arrives on a channel inside it becomes that team's responsibility.

Audience: Admins · Supervisors · Agents · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What a Team Inbox is

A unit of work that groups channel accounts and team members. The Team Inbox is what makes conversations from a particular number automatically become the right team's responsibility.

## Concepts

| Element | Meaning |
| --- | --- |
| Team Inbox | The working container: name, icon, color, tags, and its own SLA |
| Supervisor | Sees every conversation in the Team Inboxes they supervise |
| Member | Sees only the conversations assigned to them |
| Account channel | The accounts whose messages land in this Team Inbox |

## The Team Inbox list in Settings

Verified against dev-app: the **Settings → Team Inbox** page shows a table with the columns below, plus an **Add Team Inbox** button and an **Archived** marker.

| Column | Contents |
| --- | --- |
| Team Inbox | The team name, with its emoji/icon when set |
| Archived | Marks a team that has been archived |
| Team | Member count — e.g. "3 members" |
| Total Members | Active member count |
| Channel | Connected channels; "No Channels" when none |
| Account | The channel account in use (e.g. WhatsApp, Widget) |
| Action | Per-row actions |

## Creating a Team Inbox
1. Open the conversation sidebar and click **+ Team Inbox**.
1. Fill in the name, tags (optional), and SLA settings if you want them to differ from the default.
1. Pick at least one Supervisor, then add Members if needed.
1. Save — the Team Inbox appears in the sidebar immediately.

| Field | Rule |
| --- | --- |
| Name | Maximum 50 characters, letters/numbers/spaces, must be unique |
| Tag | Taken from the global tag list, maximum 10, no duplicates |
| SLA First Response | Combined days/hours/minutes, minimum 1 minute; empty means use the default |
| SLA Resolution | Combined days/hours/minutes, minimum 1 minute; empty means use the default |
| Supervisor | From active users, at least 1 |
| Member | From active users, optional |

## How agents use a Team Inbox
- Conversations are filtered by team membership — agents do not see teams they do not belong to.
- Each Team Inbox shows counters: unread, in progress, and resolved.
- If you are not a member of any team, an empty state appears with *No access*.
- Filters inside a Team Inbox can use tags, SLA, or member, with a reset-filter button.

## Moving conversations between Team Inboxes

A conversation can be moved to another Team Inbox by dragging it in the sidebar or through assignment. A moved conversation becomes Unassigned in the destination team and the previous assignment is dropped, so no conversation ever looks "owned by two teams".

## Mentioning a team in internal notes

In an internal note, typing **@TeamInboxName** sends a realtime notification to every member of that team. An unrecognized team name is rejected with *Team not found*.

## Checking member status

A Team Inbox lists its members with their online/offline status, so a supervisor knows who is active before splitting conversations.

## Maintenance

| Action | Effect |
| --- | --- |
| Duplicate | Copies SLA, tags, and members — without the conversations |
| Archive | Hides it from the active list; the data is kept |
| Delete | Removes the Team Inbox; if active conversations remain, the system asks for confirmation first |
| Reorder | Drag and drop in the sidebar; the order is saved per user |

## Possible messages

| Message | When it appears |
| --- | --- |
| Username already registered | The Team Inbox name is already used by another team |
| Each option must not exceed 50 characters | A name or option value exceeds 50 characters |
| Maximum 250 characters | The team description exceeds its limit |
| Failed to move account to another group | A member or account failed to move to the destination team |

## Example Team Inboxes in the sidebar

`text

**Sales Team**` — 12 unread `  8 in progress 41 resolved
**Product A Support**` — 3 unread `  2 in progress
**Returns Team** no conversations yet
`

The numbers on each row are counters: unread, in progress, and resolved — so you can judge a team's load without opening anything.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Team Inbox Navigation.md`
- `PRD/Conversationv2/PRD Ticket - Team Inbox Member Drawer and Online Status HUD.md`

## Related pages
- [Chat List & Navigation](chat-list.md)
- [Assignment & Bulk Actions](assignment.md)
- [Roles & Access](peran-akses.md)
- [Team & Working Hours](tim-shift.md)
- [Channels Overview](channel-ringkasan.md)
