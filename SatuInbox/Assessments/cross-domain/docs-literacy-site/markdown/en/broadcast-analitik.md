# Analytics & Export

> Broadcast · ok · `broadcast-analitik`

The broadcast statistics page answers one question quickly: how many messages succeeded, how many failed, how many have not run yet, and how many numbers turned out to be invalid.

Audience: Supervisors · Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What Broadcast Analytics is

A summary of delivery results: how many messages succeeded, how many failed, how many are still pending, and how many numbers turned out to be invalid. It is used to spot delivery problems early.

## The six main figures

| Card | Contents |
| --- | --- |
| Total broadcasts | Every recipient message within the selected scope and date range |
| Broadcasts sent successfully | Messages with sent status |
| Scheduled broadcasts | Messages still waiting for their send time |
| Total pending | Messages still waiting or currently sending |
| Broadcasts failed to send | Messages failed or cancelled |
| Invalid numbers | Messages whose destination is not a valid number |

The counting unit is **per recipient message**: one recipient receiving one message = one unit. Every card adds up to exactly the Total broadcasts for the same filter, so the numbers can be reconciled.

## Filters

| Filter | Default |
| --- | --- |
| Date range | Last 30 days |
| Team | All |
| Agent | All (several can be selected, up to 50) |
| Channel | All |
| Account | All accounts |

Changing one filter immediately reloads every card. Filter choices persist for the session, so you do not have to reselect them when you come back to the page.

## Attribution

| Dimension | Attached to |
| --- | --- |
| Team | The Team Inbox at the time the broadcast was created |
| Agent | The user who created the broadcast |
| Channel | The channel used to send |
| Account | The sender account used |

Broadcasts created through the Open API are counted in the **All** scope, but do not appear when you pick a specific agent — because there is no human creator behind them.

## Which timestamp is used

The "**processed at**" value differs by final status:

| Final status | Processed at |
| --- | --- |
| Sent | When the message was marked sent |
| Failed | When the message was marked failed |
| Invalid number | When the message was marked invalid |
| Scheduled | The scheduled time |
| Pending | When the message entered the waiting state |

## Export

### Per recipient and per campaign

Broadcast data can be downloaded at two levels of detail:

| Level | Output shape |
| --- | --- |
| Per recipient | One row per recipient, complete with its status |
| Per campaign | One summary row per campaign |

Both can be filtered by channel, status, and creator. The export result includes the campaign creator's name, and the option to exclude junk messages is still respected.

### Advanced offline reports

For more detailed needs, the Statistics page offers three tabs: **Export** (standard templates), **Advance Export** (pick your own columns and filters for Tickets/Conversations/Broadcast), and **SAP Report** (a premium preset). The **Select all** button in the column picker ticks every column at once.

## Access rights

This page is for Owner, Admin, and Supervisor only. Agents get *Access denied*. A Supervisor who selects a team outside their scope also gets *Access denied* with no data.

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Something went wrong while fetching the data. Reload the page and try again | The broadcast data request failed |
| No data is currently available. Try adjusting your filters or refresh the page. | There are no broadcasts in the selected range |
| You do not have access to this statistics data. | The role has no access to this statistics data |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Analytics/PRD Analytics - broadcast.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Create a Broadcast](broadcast-kirim.md)
- [Broadcast Types](broadcast-ringkasan.md)
- [Analytics by Role](analitik-role.md)
- [WhatsApp Templates](template.md)
