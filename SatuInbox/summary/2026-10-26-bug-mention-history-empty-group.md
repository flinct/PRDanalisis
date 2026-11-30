# 🐞 Bug Report — Mention History panel kosong meski list menampilkan mention icon (group chat)

> **Draft untuk OpenProject WP (type Bug, project SatuInbox).** Analisa hipotesa + code-grounded berdasarkan repo FE `omnichannel-satuinbox-fe` (branch `data-cy`). Section `description.raw` ada di bawah.

---

## OpenProject Field Mapping

| Field | Value |
|---|---|
| Project | SatuInbox (ID 7) |
| Type | Bug (ID 7) |
| Subject | `Conversation Group - Mention history button kosong meski list menampilkan mention icon` |
| Priority | **Normal (8)** |
| Status | New (1) |
| Version | dev (dev-v2) — temuan di DEV |
| Assignee | kosong (triase) |

---

## Description body (`description.raw`)

```markdown
# 🐞 Bug Report

## Summary

Pada list conversation, sebuah room group chat menampilkan **mention icon** (badge `@`), menandakan ada mention yang belum dibaca. Namun ketika room dibuka lalu menekan **tombol "Mention History"**, panel **kosong total** — tidak menampilkan satu pun mention yang ada di grup tersebut. Setelah pindah ke room group lain lalu kembali, mention icon pada room pertama **sudah hilang** — menandakan room tersebut sudah ter-mark-read, sehingga sinyal mention hilang sebelum sempat ditampilkan.

Akibatnya user tidak pernah bisa melihat daftar/history mention untuk grup: begitu room dibuka, sinyalnya dibersihkan, dan panel history tidak punya isi untuk ditampilkan.

## Environment

| Field | Value |
|---|---|
| Environment | DEV (dev-v2) |
| Module | Conversation — Group Chat |
| Feature | Mention (WhatsApp group mention) — Mention History |
| Platform | Web |
| Browser | Chrome |

## Steps to Reproduce

1. Buka Conversation, masuk ke section yang memuat group chat.
2. Pastikan ada room group dengan **mention icon** (`@`) di list — ada mention belum terbaca.
3. Buka room group tersebut.
4. Tekan tombol **"Mention History"**.
5. Perhatikan isi panel Mention History.
6. Pindah ke room group lain, lalu kembali ke room pertama.
7. Perhatikan mention icon pada room pertama di list.

## Actual Result

- Panel **Mention History kosong** — tidak menampilkan mention apa pun, padahal list menandai room punya mention.
- Setelah buka room lalu pindah/kembali, **mention icon hilang** dari list (room sudah ter-mark-read).
- Tidak ada cara bagi user untuk melihat mention yang tadinya ditandai.

## Expected Result

- Tombol **Mention History** menampilkan daftar pesan yang me-mention user/account pada room group tersebut.
- Membuka room **tidak boleh menghilangkan** mention sebelum history-nya bisa dilihat — minimal mention yang ada tetap dapat ditelusuri lewat panel history meski badge unread sudah ter-clear.
- Daftar mention konsisten antara indikator di list dan isi panel history.

## Impact

| Area | Description |
|---|---|
| User Impact | Agent tidak bisa menindaklanjuti mention di group chat. Badge menjanjikan ada mention, tapi panel history selalu kosong, dan sinyalnya hilang begitu room dibuka — mention efektif tidak bisa ditemukan kembali. |
| Business Impact | Mention di grup berpotensi terlewat → respons ke pelanggan/tim telat. Fitur mention group chat tampak rusak di DEV dan belum layak rilis. |
| Severity | **Normal** — fitur mention group tidak bisa dipakai (history kosong), ada di DEV sebelum rilis; bukan prod-down tapi memutus fungsi inti fitur. |

## Evidence

| Type | Link |
|---|---|
| Screenshot | <lampirkan: list dgn mention icon + panel history kosong> |
| Video / Jam.dev | <lampirkan alur buka room → history kosong → icon cleared> |

## Initial Observation

- Indikator mention di list berasal dari field `conversation.unreadMentionCount` (badge `@` dirender di `ConversationCard.tsx` saat `unreadMentionCount > 0`).
- Saat room dibuka, hook `use-conversation-room-detail.ts` memanggil `markReadConversation({ read: true })` dan secara optimistik men-set `unreadMentionCount: 0` di cache (`use-update-unread-count.ts`). Ini menjelaskan mention icon hilang setelah room dibuka.
- Tidak ditemukan komponen/endpoint "Mention History" di codebase FE (branch `data-cy`): satu-satunya UI mention adalah (1) badge count di list, (2) mention chip inline di bubble, (3) autocomplete saat compose. **Tidak ada query/service yang mengambil daftar pesan ber-mention untuk satu room.**
- Fitur group mention baru saja di-"revive" (commit `feat: revive WhatsApp group mention feature (#266, #2218)`), setelah sebelumnya sempat di-revert (`Revert "feat: #2218 Implement @all mention UI and message rendering"`). Fitur ini masih fresh/partial di DEV — konsisten dengan tombol yang ada tapi panel belum tersambung data.
- Kenaikan `unreadMentionCount` hanya terjadi bila `message.mentions[].phone` cocok dengan account-channel phone (`hasAccountChannelMention` di `use-update-latest-message.ts`) — scope "siapa yang dianggap ter-mention" perlu diverifikasi terhadap requirement.

## Possible Root Cause _(hipotesa — perlu verifikasi)_

Possible affected areas (FE):

- Panel Mention History **tidak punya data source** — tidak ada service/query yang mem-fetch pesan ber-`mentions`/`mentionAll` untuk room aktif. Panel kemungkinan dirender dari sumber yang selalu kosong (atau men-filter list pesan in-memory yang belum lengkap).
- **Urutan clear-signal vs tampilkan-history**: `markReadConversation` + reset `unreadMentionCount: 0` jalan saat room dibuka (`handleEnterNewConversation`), sehingga sinyal mention dihapus sebelum/terlepas dari panel history. Panel bergantung pada badge/flag yang sudah di-nol-kan.
- Mismatch sumber data: badge list berasal dari field agregat BE (`unreadMentionCount`), sedangkan panel history (bila ada) mungkin mencoba membaca dari array `message.mentions` di thread yang belum ter-load / belum ter-populate.

Hipotesa paling mungkin: **fitur Mention History belum tersambung ke backend/thread data** (sisa dari revert→revive), jadi tombolnya ada tapi panel tidak pernah menerima daftar mention; ditambah mark-read saat buka room menghapus indikator sehingga tidak ada jalan lain menemukan mention.

## Recommendation _(Optional)_

1. Verifikasi apakah ada endpoint BE untuk "list mention messages per conversation". Kalau belum ada → ini **gap requirement/implementasi**, bukan sekadar bug UI.
2. Sambungkan panel Mention History ke sumber data pesan ber-mention (query dedicated atau filter thread yang sudah ter-load), jangan bergantung pada `unreadMentionCount`.
3. Pisahkan "unread mention badge" (boleh ter-clear saat read) dari "mention history" (harus tetap bisa ditelusuri meski sudah dibaca).
4. Tambahkan empty-state yang benar: "kosong" hanya ditampilkan jika memang tidak ada mention — bukan karena data tidak pernah di-fetch.
5. Verifikasi scope mention (`hasAccountChannelMention`) sesuai requirement (mention ke agent/account vs @all vs anggota lain).

## Additional Notes

- **Branch temuan**: `data-cy` (DEV). Fitur group mention status revive — lihat commit `#266 / #2218`.
- **Komponen terkait (FE)**: `ConversationCard.tsx` (badge), `use-conversation-room-detail.ts` (mark-read on open), `use-update-unread-count.ts` (reset count), `use-update-latest-message.ts` (increment), `ConversationChatroomBuble.tsx` (mention chip render). Belum ditemukan komponen Mention History panel yang tersambung data.
- **Perlu konfirmasi PM**: apakah "Mention History" memang sudah masuk scope rilis ini (ada di Figma/PRD?) atau masih fitur dalam pengerjaan — menentukan apakah ini Bug atau Unfinished Feature.
```
