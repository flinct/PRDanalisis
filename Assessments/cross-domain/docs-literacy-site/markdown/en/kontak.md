# Contacts

> Contacts & Sales · ok · `kontak`

Contacts are the collection of your customers — one contact per customer, not one per channel. Contacts are shared by the Inbox, Tickets, and Sales, and they are the basis for Broadcast targeting.

Audience: Admins · Supervisors · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## What Contacts are

The collection of your customers — one contact per customer, not one per channel. Contacts are shared by the Inbox, Tickets, and Sales, and they are the basis for Broadcast targeting.

## Contact identity
- There is only **one global contact per customer**.
- A normalized phone number is the identity key.
- Duplicate detection uses that normalized number — not a raw text match.
- One contact can hold several channel identities (WhatsApp, Instagram, Email) at once.

## Who can open the Contacts page
**

| Role | Access |
| --- | --- |
| Admin | All organization contacts |
| Supervisor | Only contacts within their Team Inbox scope |
| Agent | No access to the Contacts page; Access denied appears |

If a supervisor opens a contact outside their scope via a direct link, the result is also *Access denied* with a back button.

## The contact list

Verified against dev-app: the **Contacts** page has a **Sync Contacts** button and an **Add new contact** button, three filters above the table (**All sales types**, **All channels**, **Pick a tag**), and a table with **six columns**.

| Column | Contents |
| --- | --- |
| Name | The contact name |
| Sales Type | E.g. New Prospect |
| Office | The office name; "—" when empty |
| Primary Contact | A phone number, email, or WhatsApp group ID |
| Created | When the contact was created |
| Tag | An Add tag button when no tag exists yet |

The list is paginated **25 per page** with a counter under the table (e.g. "showing 25 of 17537") and numbered page navigation. After a sync, a notification reports the outcome, such as "50 new contacts in your Team Inbox, 6336 skipped".

| Function | Detail |
| --- | --- |
| Search | Name, office, and primary contact value |
| Tag filter | Can be more than one; only contacts matching all selected tags appear |
| Origin channel filter | Narrows contacts by the channels they have |
| Reset filters | Returns to the state before filtering |
| Sorting | By the selected column |

The active filters persist for the session, including across a page reload. When a search yields nothing, *No Contacts Yet* appears.

## Contact detail panel

Contact detail appears as a panel beside the list and holds the contact data, tags, and conversation history. Changes are saved per field and take effect immediately.

## Tags as segments

Contact-level tags are used for segmentation: they are what makes Broadcast targeting possible by group, without building a manual list again each time. Tags can be set from the contact list or from the contact panel embedded in Conversation Detail and Ticket Detail.

## The contact panel inside conversations and tickets

So you do not have to change pages, the contact panel is also available directly in Conversation Detail and Ticket Detail. From there you can:
- See the contact currently linked.
- Link the conversation/ticket to an existing contact.
- Create a new contact with minimal data when the customer does not exist yet.
- Edit contact fields without leaving your work.

## From a contact to a Broadcast

The **Send message** button opens the broadcast creation page in a new tab with that contact already targeted and the chosen channel filled in. It only appears for roles that have Broadcast rights.

## Limits worth knowing
- Bulk import and contact export are not available yet.
- Contact merging is not available yet — duplicates are prevented at creation rather than merged afterwards.
- Group contacts (many participants) are not a first-class model; they are treated as a limited case.

## Possible messages

| Message | When |
| --- | --- |
| Access denied | A role without permission, or a contact outside scope |
| No Contacts Yet | The search found no results |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Contact/PRD Contact.md`
- `PRD/Contact/PRD Contact - context and visibility.md`
- `Memory/global-memory.md`

## Related pages
- [Leads & Pipeline](leads.md)
- [Chat List & Navigation](chat-list.md)
- [Conversation Detail](detail-percakapan.md)
- [Create a Broadcast](broadcast-kirim.md)
- [Roles & Access](peran-akses.md)
