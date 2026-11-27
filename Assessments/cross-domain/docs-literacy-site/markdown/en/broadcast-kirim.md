# Create a Broadcast

> Broadcast · ok · `broadcast-kirim`

One composer is used both to create a new broadcast and to continue a saved draft. Every choice sits on one screen, with the action buttons staying visible as you scroll.

Audience: Admins · Supervisors · Based on: 4 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Broadcast Composer is

One screen used to compose a new broadcast or continue a draft. All the choices — channel, recipients, template, schedule — live here, with the action buttons kept visible.

## The broadcast list in the app

Verified against dev-app: the **Messages** tab shows a table with the columns **Broadcast name**, **Created on**, **Scheduled for**, **Recipient**, **Sender**, **Progress**, **Reason**, and **Channel** — plus a date filter, **All Team**, and status filters.

| Column | Contents |
| --- | --- |
| Broadcast name | The broadcast name; a masked number is appended when sent to a single number |
| Created on | When the broadcast was created, with its time zone (WIB) |
| Scheduled for | The planned send time |
| Recipient | The recipient number/list in masked form |
| Sender | The channel account used to send |
| Progress | The outcome status: Delivered, Invalid, and similar |
| Reason | The failure reason, when there is one |
| Channel | The sending channel |

## Steps to create a broadcast
1. Choose channels: tick **WhatsApp Web**, **WhatsApp API**, or both.
1. For each selected channel, pick a sender account from a searchable dropdown (name + number).
1. Add recipients: pick from the contact list with search. Selected recipients appear as removable chips, with a running count.
1. Choose a template if your channel requires one. If the template has variables, fill in sample values in the grid that appears.
1. Check the preview — it follows the message body and the variables you filled in.
1. Choose the time: **Send now** or **Schedule** with a date and time (following the workspace time zone).
1. Click **Send broadcast**. If you are not ready, click **Save draft**.

## Buttons that stay visible

The action bar is pinned to the top of the screen: **Save draft** (secondary) and **Send broadcast** (primary). The send button stays disabled until every delivery requirement is met, so there are no half-ready sends.

## What enables the send button

| Requirement | Applies |
| --- | --- |
| Channel selected | At least one |
| Sender account selected | Required for every ticked channel |
| Recipients | At least one |
| Template | Required when the channel demands it (WhatsApp API) |
| Sample variable values | Every variable must have a sample value |
| Schedule | The time must be now or in the future; a past time is rejected |

## Recipients
- Search inside the recipient picker makes it easy to find a contact among thousands.
- Duplicate numbers are removed automatically, so one customer does not receive the message twice.
- The count of selected recipients is always visible next to the picker.

## Templates and variables

If the chosen template contains variables, a **sample variable values** grid appears and must be filled in before sending. The preview shows the template merged with those sample values.

## Saving and resuming a draft

| Action | Result |
| --- | --- |
| Save draft | Stores the form exactly as it is — including the parts that are not complete yet |
| Open draft | Every saved choice is restored: channels, accounts, recipients, template, variables, and schedule |
| Incomplete fields | Flagged when the draft is opened; the send button stays disabled until they are fixed |
| Save again | Updates the same draft rather than creating a new one |
| After sending | The draft leaves the draft list and becomes a scheduled/running broadcast |

## Protection against losing work

If you navigate away, press back, or close the tab with unsaved changes, a confirmation appears with three options: **Save & exit**, **Exit without saving**, and **Cancel**. Closing the tab triggers the same warning.

## Approval (when enabled)

If your organization enables the approval flow, a ready broadcast is not sent immediately; it enters an approval queue where the creator submits and an approver approves or rejects with a reason. A rejected broadcast returns to the creator as a draft.

## Possible messages
**

| Message | When |
| --- | --- |
| Draft saved successfully. | The draft was saved |
| Please select at least one channel. | No channel is ticked yet |
| Include sample values for all variables in your message to help Meta review your template. | A variable has no sample value |
| Invalid phone number format | The chosen date/time is already in the past |
| This month's quota | The daily limit for the number is used up |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Broadcast/PRD Broadcast - Create.md`
- `PRD/Broadcast/PRD Broadcast - draft list.md`
- `PRD/Broadcast/PRD Broadcast - Message list.md`
- `PRD/Broadcast/PRD Broadcast - approval workflow.md`

## Related pages
- [Broadcast Types](broadcast-ringkasan.md)
- [WhatsApp Templates](template.md)
- [Analytics & Export](broadcast-analitik.md)
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
