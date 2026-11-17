# Conversation — Section 3: Conversation Room — Scenario & Flow

> **Author:** Dany Christian · **Created:** 2026-10-23 · **Code-verified** terhadap FE `omnichannel-satuinbox-fe`
> **Scope:** section ke-3 (ruang percakapan). Komponen: `chat-room/*` (header, message/bubble, input, state screens, modals).
> **Legend:** `[IMPL]` · `[MISMATCH]` beda dari PRD · `[NOT-IMPL]` gap · `[STUB]` UI ada handler kosong.

---

## Flow — Conversation Room

```
Klik card di List → Room terbuka (join socket room)
      │
Header: [toggle detail] · identitas+channel icon · [Screenshot](non-group) · [Ticket](non-group) · [Close/Reopen]
      ▼
Message area (reverse chronological, scroll, infinite load)
   bubble: agent vs client (align/warna beda) · private note style · reply-to inline · pin badge · status indicator
   hover bubble → menu: Reply · Pin/Unpin · Delete(+confirm) · Edit · Retry(failed)
   klik reply-ref → scroll ke pesan asal
      ▼
State screens (kondisional):
   EmptyState · ExpiredConversationWindow(CTA kirim template/broadcast) · InvalidState ·
   RemovedFromConversation banner · NoSession · DisconnectedAccount banner
      ▼
Input area: textarea auto-expand · Emoji picker · Media/attachment(≤100MB) · paste · drag&drop ·
   Macro/Quick Reply (trigger) · Mention @(group/internal) · Send(Enter)
```

---

## A. Open room & header

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-01 | IMPL | P0 | Positive/Socket | Ada conversation di list | 1. Klik card | Room terbuka; join socket room; message ter-load |
| ROOM-02 | IMPL | P0 | Positive | Room terbuka | 1. Lihat header | Tampil identitas kontak (per channel rule) + channel icon + avatar fallback |
| ROOM-03 | IMPL | P1 | State | — | 1. Klik ikon toggle detail | Panel Conversation Detail (section 4) toggle buka/tutup (`toggleDetails`) |
| ROOM-04 | IMPL | P0 | Positive | Chat non-group, status open | 1. Klik "Close" | Status → closed; tombol jadi "Reopen" |
| ROOM-05 | IMPL | P0 | Positive | Chat closed | 1. Klik "Reopen" | Status → open |
| ROOM-06 | IMPL | P1 | Positive | Screenshot add-on aktif, non-group | 1. Lihat header | Ikon Screenshot (IconCameraPlus) tampil |
| ROOM-07 | IMPL | P1 | Positive | Non-group | 1. Klik ikon Ticket | Buka Create Ticket from Conversation modal |
| ROOM-08 | IMPL | P1 | Negative | Group conversation | 1. Lihat header | Ikon Screenshot & Ticket **tidak tampil** (getActionIcons skip untuk group) |

## B. Message bubble & indikator

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-09 | IMPL | P0 | Positive | Ada pesan agent & client | 1. Lihat bubble | Agent vs client visual beda (alignment/warna) |
| ROOM-10 | IMPL | P0 | Positive | Ada private note | 1. Lihat note | Note ditata berbeda (agent-only style) |
| ROOM-11 | IMPL | P0 | Positive | Pesan punya reply-to | 1. Lihat bubble | Referenced message tampil inline di atas |
| ROOM-12 | IMPL | P1 | Positive | Pesan reply | 1. Klik reply-reference | Scroll + highlight ke pesan asal (`useScrollToReplyMessage`) |
| ROOM-13 | IMPL | P1 | State | Pesan di-pin | 1. Lihat bubble | Badge IconPinFilled tampil |
| ROOM-14 | IMPL | P0 | Positive/Socket | Pesan terkirim | 1. Perhatikan status | Status indicator (pending spinner → sent/delivered/read per MessageStatusEnum) |
| ROOM-15 | IMPL | P0 | Negative | Pesan gagal kirim | 1. Lihat bubble failed; 2. Klik Retry | `handleRetryMessage`; toast sukses/gagal |
| ROOM-16 | IMPL | P0 | Loading | Load message lama | 1. Scroll ke atas | Spinner; message lama ter-load (reverse chronological) |

## C. Bubble actions (hover menu)

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-17 | IMPL | P0 | Positive | Hover bubble | 1. Klik Reply | Composer masuk mode reply ke pesan tsb |
| ROOM-18 | IMPL | P1 | Positive | Hover bubble | 1. Klik Pin/Unpin | Toggle pin; toast sukses/gagal |
| ROOM-19 | IMPL | P1 | Positive | Pesan milik sendiri/role bisa | 1. Klik Delete; 2. Konfirmasi di DeleteConfirmationDialog | Pesan terhapus setelah confirm |
| ROOM-20 | IMPL | P1 | State | Delete dialog terbuka | 1. Batal | Dialog tutup, pesan tetap |
| ROOM-21 | IMPL | P2 | Positive | Pesan bisa di-edit | 1. Klik Edit | Mode edit aktif (useEditMessageActions) |

## D. Input / composer

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-22 | IMPL | P0 | Positive | Room open, channel aktif | 1. Ketik teks; 2. Enter | Pesan terkirim; muncul di thread |
| ROOM-23 | IMPL | P1 | Boundary | Textarea | 1. Ketik banyak baris | Auto-expand (sampai batas), tidak submit tiap newline |
| ROOM-24 | IMPL | P1 | Positive | — | 1. Klik Emoji picker; 2. Pilih emoji | Emoji insert di posisi kursor |
| ROOM-25 | IMPL | P0 | Positive | — | 1. Klik attach / media picker; 2. Pilih file ≤100MB | Preview media tampil sebelum kirim (MediaListPreview) |
| ROOM-26 | IMPL | P1 | Boundary/Negative | — | 1. Upload file > 100MB | Ditolak; toast limit size (`handleIsMediaFileSizeLimit`) |
| ROOM-27 | IMPL | P2 | Negative | — | 1. Upload melebihi jumlah max media | Ditolak; toast max upload (`handleIsShowMediaMaxUpload`) |
| ROOM-28 | IMPL | P2 | Negative | — | 1. Upload file duplikat | DuplicateMessageModal / toast duplikat (`handleShowDuplicatedMediaFile`) |
| ROOM-29 | IMPL | P1 | Positive | — | 1. Ctrl+V teks/gambar dari clipboard | Paste handler: teks insert, gambar jadi attachment (`usePasteHandler`) |
| ROOM-30 | IMPL | P1 | Positive | — | 1. Drag & drop file ke textarea | File masuk preview upload (lewat guard size/max/duplicate) |
| ROOM-31 | IMPL | P1 | Positive | Ada macro/quick reply | 1. Ketik trigger macro; 2. Pilih template | Template teks insert (`useMacroAutocomplete`); ada link Settings macro (IconSettings) |
| ROOM-32 | IMPL | P1 | Positive | Group / internal note | 1. Ketik "@"; 2. Pilih participant | Mention autocomplete (`useMentionAutocomplete`); mention tersimpan |
| ROOM-33 | IMPL | P1 | Positive | Group, keyword cocok | 1. Ketik "@all" | Opsi **@All** muncul (shouldShowMentionAll) → mention semua participant |
| ROOM-34 | IMPL | P1 | State | Upload sedang berjalan / textarea kosong | 1. Coba kirim | Send disabled |
| ROOM-35 | IMPL | P0 | Positive | Channel = Email | 1. Lihat composer | Composer email khusus (registry): subject/threading, recipients (to/cc), sender (`EmailMessageInput`) |
| ROOM-36 | IMPL | P0 | Negative | Group / groupComment | 1. Lihat composer | Input reply di-disable untuk group/groupComment (tidak bisa balas) |
| ROOM-37 | IMPL | P0 | State/Negative | Semua account-channel platform inactive/suspended | 1. Lihat area input | DisconnectedAccountBanner alih-alih composer (`isAllChannelsInactive`) |

## E. State screens & banner

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-38 | IMPL | P1 | Empty | Belum pilih conversation | 1. Buka conversation tanpa pilih card | EmptyState / ConversationChatRoomEmpty tampil |
| ROOM-39 | IMPL | P0 | State | WA session window expired (>24h, platform WHATSAPP_API) | 1. Buka chat expired | ExpiredConversationWindow dengan **CTA kirim template** (showSendTemplate) → ke broadcast create |
| ROOM-40 | IMPL | P1 | State | Expired window, channel non-WHATSAPP_API | 1. Buka chat expired | ExpiredConversationWindow versi general (tanpa CTA template) |
| ROOM-41 | IMPL | P1 | State | Conversation invalid | 1. Buka chat invalid | InvalidState tampil |
| ROOM-42 | IMPL | P0 | State | Agent di-remove dari conversation | 1. Lihat room | RemovedFromConversation banner ("unassigned.notification"); aksi header di-disable (`isRemovedFromConversation`) |
| ROOM-43 | IMPL | P0 | State | Tidak ada account-channel session | 1. Buka room | NoSession screen + CTA (external link) |
| ROOM-44 | IMPL | P1 | Loading | Message pertama kali load | 1. Buka room | ConversationChatRoomLoading (header+input+body skeleton) |
| ROOM-45 | IMPL | P2 | State | Multi account-channel | 1. Buka AccountChannelSelector | Pilih identitas pengirim (send-as); StatusBadge per channel |

## F. Media gallery, screenshot, ticket (adjacent in room)

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| ROOM-46 | IMPL | P1 | Positive | Ada attachment gambar | 1. Klik media di bubble | MediaGallery viewer terbuka (navigasi antar gambar) |
| ROOM-47 | IMPL | P1 | Positive | Non-group | 1. Buka Create Ticket modal; 2. Isi; 3. Submit | Ticket dibuat, ter-link ke conversation |
| ROOM-48 | IMPL | P1 | Positive | Draft multi-ticket | 1. Buka CreateTicketDrafts / AddToTicket modal | Draft/add-to-ticket flow jalan |
| ROOM-49 | IMPL | P1 | Positive | Screenshot add-on | 1. Pilih pesan utk screenshot; 2. Preview; 3. Kirim | ScreenshotSelection → preview modal → ScreenshotResult terkirim |
| ROOM-61 | IMPL | P2 | Positive | Pesan lintas beberapa hari | 1. Scroll thread | Date separator / MessageUtilitySeparator muncul per grup tanggal (group-items-by-date) |
| ROOM-62 | IMPL | P1 | Positive | Pesan hanya bisa di-edit kondisi tertentu | 1. Hover bubble lama vs baru | Opsi Edit hanya muncul bila `isMessageEditable` true |
| ROOM-63 | IMPL | P2 | Positive | Channel Email | 1. Lihat bubble email | EmailBubble (header from/to, body, footer) + checkbox select email |

## G. PRD-only / belum diimplementasi di room (expected-gap)

| ID | Flag | Prio | Tipe | Scenario | Expected (saat ini) |
|---|---|---|---|---|---|
| ROOM-50 | NOT-IMPL | P1 | Expected-gap | Hold/Resume dari header (PRD P1) | Tidak ada tombol Hold/Resume di header; Hold feature undeveloped |
| ROOM-51 | NOT-IMPL | P0 | Expected-gap | Set Reminder dari header + modal one-time/recurring + log di room (PRD P0) | Tidak ada tombol Reminder di header; reminder stub |
| ROOM-52 | NOT-IMPL | P2 | Expected-gap | Ubah alias dari More(⋮) menu header | Tidak ada More(⋮) menu alias di header |
| ROOM-53 | NOT-IMPL | P1 | Expected-gap | Online/offline presence customer di header (PRD P0) | Presence indicator customer belum terlihat di header |
| ROOM-54 | NOT-IMPL | P2 | Expected-gap | Copy / Copy Link to Message / multi-select bulk copy (PRD P0) | Bubble menu = reply/pin/delete/edit/retry; copy-link & bulk-copy belum ada |
| ROOM-55 | NOT-IMPL | P2 | Expected-gap | Star priority di header + tagging per bubble (PRD P2) | Tidak ada star header / tag per bubble |
| ROOM-56 | NOT-IMPL | P1 | Expected-gap | Thread search dalam room (keyword highlight, next/prev, date filter) (PRD P1) | Search dalam room belum ada (search ada di List) |
| ROOM-57 | NOT-IMPL | P2 | Expected-gap | Rich cards Live Chat (image+title+desc+≤3 button, carousel) (PRD P2) | Rich card render belum ada |
| ROOM-58 | NOT-IMPL | P2 | Expected-gap | Bot auto-reply / welcome message otomatis (PRD P1) | Automation belum di FE room |
| ROOM-59 | MISMATCH | P0 | Expected-gap | SLA countdown color-coded di header, pause on Hold (PRD) | SLA header belum color-threshold + Hold pause (3-way conflict open) |
| ROOM-60 | MISMATCH | P2 | Expected-gap | Max char per message 2000 (PRD) | Batas char per message perlu diverifikasi di composer (belum terkonfirmasi di FE) |

---

**Room total: 63 scenario** — 52 testable sekarang (A–F), 11 flagged gap/mismatch (G).
