# Livechat Widget

> Channels · ok · `livechat-widget`

The Livechat Widget is a chat window installed on your website, connected to the same Inbox as every other channel. All of its appearance, form, topic, and install settings live in one place.

Audience: Admins · Based on: 2 source files · Not verified against dev-app · Written 25 Nov 2026
## What the Livechat Widget is

A chat window installed on your website and connected to the same Inbox as the other channels. Website visitors can ask directly without moving to WhatsApp.

## Tabs on the Widget page

Verified against dev-app: the four tabs below, with the save button labelled **Save & Activate**.

| Tab | Contents |
| --- | --- |
| Appearance | Panels: Welcome Message, Greeting Message, Introduction Message, Away Mode Message, Theme & Widget Branding, Other Preferences, Email Transcript — plus a live widget preview on the right |
| Widget Form | A Default Form (Name/Email/Phone) and Custom Forms, with an Add New Field button of type Text or Number |
| Widget Account | A widget account table with the columns Display name, Topic, Sub topic, Status; a New account button and an Edit action per row |
| Installation | The code snippet and a copy button |

## Enabling and displaying the widget
1. Open **Settings → Widget**.
1. On the **Appearance** tab, set the widget messages and theme. When you are done, press **Save & Activate** — that button is what activates the widget. Until it is saved and activated, the widget does not show on the website.
1. Fill in the **Greeting message** and **Introduction message**. The preview on the right updates as you type.
1. Configure **Widget Theme & Branding**: launcher shape (Default or With title), launcher type (Icon or Image), theme color, and header logo.
1. Enable preferences if needed: incoming message sound and **Whitelabel widget** (removes the Satuinbox branding).
1. Click **Save & Activate**.

| Field | Limit |
| --- | --- |
| Greeting message | 0–200 characters |
| Introduction message | 0–300 characters |
| Launcher title | 0–30 characters (required when the launcher shape is "With title") |
| Launcher image | PNG, JPG, JPEG, WEBP; maximum 5 MB; at least 64×64 px |
| Theme color | HEX #RRGGBB, from a palette or a custom picker |
| Header logo | PNG, JPG, JPEG, WEBP, GIF; maximum 2 MB |

The launcher image is never stretched — its aspect ratio is preserved. If the image is rectangular, it is centered with padding. An image without transparency is shown as it is.

## Pre-chat form

The form collects context before a conversation starts. The built-in Name, Email, and Phone fields can be marked required or optional. Additional fields can be created with the type **Text** or **Number**.
- Maximum 10 fields.
- Each field label is 1–30 characters.
- A conversation cannot start until the required fields are filled in and valid.
- The submitted values are stored as conversation context in the Conversation Detail panel.
- A deleted field no longer appears for new visitors; older conversations keep their historical values.

## Widget account, topics, and sub-topics

One widget account represents one embed on a website. The topics and sub-topics you set attach to the conversation as tags — that is what the routing rules in the Inbox use to send the conversation to the right Team Inbox.

`text

**Widget Support System**` — HUB Bandung Tag: Sales `
**Widget Landing Promo**` — HUB Jakarta `
`

Every conversation born from the widget is automatically tagged **Live Chat**, plus the topic/sub-topic of the widget account used. If the topic list changes, older conversations keep their historical tags.

## Installation
1. Open the **Installation** tab.
1. Click **Copy code** — the snippet carries your widget account identity.
1. Paste it into the `<head>` section of the website.
1. Reload the website page and confirm the launcher appears with no console errors.

If the widget does not appear, the Installation tab shows a **Not installed** status with short guidance. The most common cause is the website security policy (CSP) blocking the script.

## Controlling the widget from the website (for developers)

The widget exposes a public JavaScript API that lets your website manage the visitor session and widget visibility — including showing or hiding the launcher, opening or closing the chat, filling in visitor session data, and clearing the session. A call made before the widget is ready is queued and run once it is ready.

## Possible messages
**

| Message | When it appears |
| --- | --- |
| Topic is required! | The widget account is saved without a topic |
| Sub-topic is required! | A sub-topic is cleared while a topic is already selected |
| Display name is required! | The widget account display name is empty |
| Invalid file type. Only images are allowed | The launcher or logo file is not PNG, JPG, JPEG, WEBP, or GIF |
| File extension {name} is invalid. Please upload a file with an allowed format | The file extension is outside the allowed list |
| Failed to activate account | Widget account activation failed on the server |
| Failed to create widget account | Widget account creation failed |

## Sources for this page

This page was compiled from the following files in the repository, not from general knowledge. Open them directly if you need more detail.
- `PRD/Widget/PRD Widget.md`
- `Feature List/satuinbox-feature-list.md`

## Related pages
- [Channels Overview](channel-ringkasan.md)
- [Team Inbox](team-inbox.md)
- [CSAT](csat.md)
- [Webhook: Livechat Transcript](webhook-transkrip.md)
