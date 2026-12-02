# FAQ & Troubleshooting

> More · ok · `faq-troubleshooting`

The most frequently reported problems with their causes and fixes, plus common questions about how the product works.

Audience: all roles · Based on: 3 source files · Not verified against dev-app · Written 25 Nov 2026
## Message not sent

| Symptom | Cause | What to do |
| --- | --- | --- |
| An error icon with a retry option | Delivery failed on the channel side | The message is marked failed and can be resent manually. Check the channel status first — resending into a channel that is still disconnected will only fail again |
| A re-login prompt appears | The WhatsApp Web session dropped | Scan the QR code again from channel settings |
| The message fails outside the time window | The reply is past the service window since the customer last message | Use an approved template |
| The message field is disabled in a group | The group is admin-only and your account is not an admin | Ask a group admin to send, or change the group settings |

## The QR code will not scan

| Symptom | Cause | What to do |
| --- | --- | --- |
| The code expires | Each QR code is valid for about one minute, and the code is regenerated at most three times | Scan the code currently on screen; if it has passed, restart the connection process |
| The public link is rejected | A single-use link with a limited lifetime | Request a new link |
| The number is already registered | The same number already exists in the organization | Use the existing account, or remove the old one first |

## Template rejected by Meta

| Common cause | Fix |
| --- | --- |
| Content is too promotional for the Utility category | Pick a matching category, or rewrite the content to fit the category |
| Variables in unnatural places at the start/end | Put variables in the middle of a sentence |
| The template name breaks the rules | Use lowercase letters, digits, and underscores; 3–60 characters |
| A variable is reused | One variable name only once across the whole template |

## The window for replying to customers

Verified in the code: Meta's service window is really **24 hours**, but SatuInbox uses **23 hours 45 minutes** as its boundary — a deliberate 15-minute buffer so a message you send does **not** reach Meta after the window has truly closed.

| Platform affected | Applies |
| --- | --- |
| WhatsApp API | Yes |
| Facebook Messenger | Yes |
| Instagram | Yes |
| WhatsApp Web | No — it uses the ordinary WhatsApp protocol, not the Meta service window |

> **Why you see a discrepancy** — A reply the app rejects while you believe you are still under 24 hours is usually because that 15-minute buffer is already spent. Do not wait until the last minute.

## The SLA looks wrong

| Symptom | Explanation |
| --- | --- |
| FRT does not equal Wait Time + RLT | A timestamp was not recorded perfectly; report it with the conversation ID |
| The SLA does not pause while waiting for the customer | Only TTC pauses; FRT keeps running |
| The ticket SLA stopped | The ticket is in Waiting on Customer status |
| WhatsApp group TTC is empty | Groups have no normal close cycle, so TTC is genuinely unavailable |

## Notifications do not arrive

| Possibility | What to do |
| --- | --- |
| Only the Primary group is being checked | Most conversation and ticket notifications sit in the Updates group |
| A company-level recipient setting turns that notification type off | Ask an Admin to check the organization notification settings |
| The email digest is capped per hour | Wait for the next digest; a new one is not created while the old one is unread |

## Search does not find the data
- Search results are bounded by your scope — data outside the scope genuinely does not appear, and the system gives no hint of its existence.
- Global search only matches exactly after normalization, not fuzzy or partial-word search.
- In-room search only looks at the conversation currently open.

## Access denied when you need it

| Page | Who is entitled |
| --- | --- |
| Contacts | Admins and Supervisors (per team scope) |
| Analytics | Admins, Owner, and Supervisors |
| SLA settings | View: Supervisors; change: Admins |
| Creating a channel | Admins |
| Creating a broadcast | Admins and Supervisors |

If you believe you are entitled, contact your organization Admin — only an Admin can change a role.

## Common questions

### Is the same customer from two channels counted as two contacts?

No. A contact is global per customer with a normalized number as the key, so one customer stays one contact even when writing through several channels.

### Are internal notes visible to the customer?

No. Internal notes are only shown to your team, styled distinctly, and do not count as a reply for the FRT metric.

### Does removing a channel delete conversation history?

No. Older conversations stay readable; what stops is receiving and sending messages on that channel.

### Why does the unique customer figure differ from website visits?

They are different metrics: website visits count site sessions/visitors, while monthly unique customers count customers who actually contacted you per channel. Do not compare the two as if they were the same number.

### Can a ticket be brought back from the done status?

Yes — a closed ticket can be reopened, and its SLA cycle starts over. This differs from the sales pipeline, where backward moves are locked in this version.

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `Memory/global-memory.md`
- `Release notes/v2.7.0-user.md`
- `Release notes/v2.8.3-user.md`

## Related pages
- [Introduction](pengenalan.md)
- [Chat List & Navigation](chat-list.md)
- [Ticket Detail](ticket-detail.md)
- [Conversation SLA](sla-percakapan.md)
- [Notifications](notifikasi.md)
