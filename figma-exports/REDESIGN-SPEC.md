# Figma RD → Conversation Prototype Redesign Spec

Source: Figma `[V2] Satuinbox Web Specs` (fileKey `RAAuLaQKUufWMWWEm0kMb9`)
RD pages: Conversation list RD `13834:287845`, detail RD `13834:287844`, room RD `13834:252031`.
Reference frames exported as PDF by user: `1442` (list, empty-state), `1445` (list, Ryan Brown selected, empty-state).
Target file: `prototypes/satuinbox-prototype/pages/conversation.html`

Decisions (user 2026-11-11):
- Language: **FULL English** incl. tabs (Open/Closed) + chips (All/Read/Unread) — more English than Figma itself.
- Theme scope: **conversation.html ONLY**. Override accent to blue #2563EB locally in `.conv-layout`.
  Do NOT touch global theme.css (stays indigo #4f46e5 + dark rail) — other pages unchanged.
- Icon rail: rail already exists globally in `index.html` (`.sidenav-rail`). Do NOT add a second rail
  inside conversation.html. (Optional: add `99+` badge to global rail logo — confirm separately.)
- Room + right detail panel: pending user export of RD frames with thread OPEN.

Mapping (EN) applied to conversation.html sidenav/list:
  Pesan Langsung→Direct Message, Kotak Masuk Saya→Your Inbox, Belum Ditugaskan→Unassigned,
  Semua→All, Berbintang→Starred, Grup→Group Chat, Channel→Channels, Kotak Tim→Team inbox, Lainnya→Others,
  Spam→Spam, Sampah→Junk folder. Search placeholder→"Search in Inbox".
  Tabs: Terbuka→Open, Tertutup→Closed. Chips: Semua→All, Sudah dibaca→Read, Belum dibaca→Unread.
  Sort: Terbaru→Newest, Terlama→Oldest. Empty state→"No selected conversation" / "You don't select any conversations at the moment."

NOTE: Figma REST API (and MCP, which uses same REST) is rate-limited for ~4.5 days
(seat Viewer/Collaborator low API quota). Use UI-exported PDF/PNG, not API, until reset.

---

## 1. Far-left icon rail (~56px, white, border-right #E5E7EB)
Top: blue inbox/folder logo #2563EB, red badge `99+` (#EF4444, white text) bottom-right overlap.
Icons (gray #6B7280, active #111827), top group: search, inbox/tray, broadcast/megaphone, analytics/bar-chart, pipeline/board, chat-thread.
Bottom-anchored: bell (notifications), gear (settings), avatar circle.

## 2. Folder sidenav (~230-240px)
Header: `Inbox` bold ~20px #101828 + collapse icon (square w/ arrow) right.
Groups (chevron ▾ right, counts right-aligned gray #6B7280, labels #344054):

- **Direct Message** ▾
  - Your Inbox — 2 (active/selected, pale highlight #F2F4F7)
  - Unassigned — 43
  - All — 212
  - Starred — 23 (star icon)
- **Group Chat** ▾
  - WA Web Group — 0 (WhatsApp green #25D366)
  - WhatsApp Web — 0
- **Channels** ▾
  - Widget — 0 (blue)
  - WhatsApp API — 0 (green)
  - WhatsApp Web — 0 (green)
  - Instagram — 0 (IG glyph)
  - IG Comments — 0
  - Email — 0 (red envelope #EF4444)
- **Team inbox** (+ add, ▾)
  - Tech Support 0, Billing 0, Refunds 0, Integrations 0, Offer 0, Danger 0 (red)
- **Others** ▾
  - Spam — 514
  - Junk folder — 72

## 3. Conversation list column (~340px)
- Search: rounded, magnifier left, placeholder `Search in Inbox`, border #E5E7EB.
- Tabs (pill): `Terbuka` + blue badge `300` (active white bg, blue border/text #2563EB) ·
  `Tertutup` + gray badge `99` · sort/filter icon button (⇄) · blue `+` circle button.
  (Tabs kept in ID "Terbuka/Tertutup" in Figma — confirm w/ user if English needed.)
- Chip row (rounded-full, border #E5E7EB, ~12px):
  `Semua` (active = blue solid #2563EB white text) · `Sudah dibaca` · `Belum dibaca` badge `56` · `Grup A` · `+`
- **Row**: leading **rounded-square** avatar w/ initials (pastel bg) + small channel badge bottom-right.
  - line1: channel glyph + name (semibold #101828) + ★ (amber #F59E0B) … timestamp (#6B7280 ~11px) + unread pill (blue #2563EB white)
  - line2: one-line truncated preview #6B7280 + trailing glyphs (clock / @ mention / attachment)
  - line3 (optional): green masked phone `Andi - 0812****6789` OR tags `VIP User` `Trusted` `Loyal` `+99` (gray pills)
  - badges seen: `TICKET` red+dot, SLA pill `hrs 2m`/`No Response` amber #F59E0B w/ clock
  - row height ~64-80px; hover/selected bg #F1F5F9
- Bottom of main pane empty-state: stacked-panel illustration + `No selected conversation` (#101828 ~18-20px semibold) + `You don't select any conversations at the moment.` (#6B7280 ~14px)

## 4. Palette
white surfaces; border `#E5E7EB`/`#EAECF0`; text primary `#111827`/`#101828`; secondary `#6B7280`/`#667085`;
accent blue `#2563EB`/`#2F6FED`; red `#EF4444`/`#F04438`; green `#25D366`; amber `#F59E0B`; hover/selected `#F1F5F9`/`#F2F4F7`.

## 5. Pending (user to export, thread OPEN)
- Conversation room: header (name/phone/channel/assignee/actions), message bubbles (in/out styling), system events, voice note, attachments, composer (placeholder/toolbar/send/Reply-Note tabs).
- Right detail panel: section headers + fields.
