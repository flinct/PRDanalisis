# Daftar Lengkap Pesan Error / Warning / Success — Halaman Conversation (Tabel Detail)

| Field | Value |
|---|---|
| Author | Dany Christian (Product Manager) |
| Tanggal | 2026-11-18 |
| Status | Referensi (non-decision-bearing). Menggantikan penomoran ringkas di `conversation-messages-error-warning-success.md` (dokumen itu tetap ada untuk daftar temuan F1-F13) |
| FE | `omnichannel-satuinbox-fe` @ `c1d0dcc1` (`prod-2.8.3.1-3`) |
| BE | `omnichannel-satuinbox-be` @ `842acd6f` (`prod-2.8.3.1-15`) |
| Batas | Dibaca dari kode + i18n, **bukan** uji UI hidup. Repo lokal bisa lebih lama dari build dev |

## 0. Cara membaca

- **Warna toast**: `success` hijau · `warning` kuning · `error` merah. Judul bawaan `Success` / `Warning` / `Error`.
- **BE mentah** = FE menampilkan `error.message` dari backend apa adanya (bahasa Inggris, tidak diterjemahkan). Bila ada teks cadangan i18n, ditulis di kolom EN/ID sebagai "cadangan".
- **hardcode** = teks ditulis langsung di kode, tidak lewat i18n (tidak ada versi Indonesia).
- `{x}` = variabel yang diisi saat runtime. `[ ... ]` = bagian yang hanya muncul bila id diberikan (BE memakai `id ? ' with id ' + id : ''`).
- Kolom **Sumber** = file:baris di `apps/omnichannel/` (FE) atau `apps/conversation-service/src/app/constants/` (BE).

## 1. Hitungan (hasil ekstraksi mesin, 52 panggilan `showToast`)

| Jenis | Jumlah panggilan | Keterangan |
|---|---|---|
| Success | 11 | tetap hijau |
| Warning | 5 | tetap kuning |
| Error | 29 | tetap merah |
| Jenis ditentukan saat runtime (`TOAST.*` / variabel) | 7 | semuanya berjenis **success** setelah dilacak (5) atau berjenis campur (2): lihat tabel A |
| **Total panggilan** | **52** | |

Setelah semua toast dinamis dilacak ke sumbernya, jumlah **kejadian pesan** per jenis (satu panggilan bisa memunculkan beberapa pesan, mis. bulk action punya 11 varian):

| Jenis | Kejadian pesan di tabel A-D |
|---|---|
| Success | 40 (termasuk 11 varian bulk, 4 `TOAST.*`, pin/unpin) |
| Warning | 11 |
| Error | 41 |
| Non-toast (inline / banner / dialog / tombol) | 16 (tabel E) |

---

## A. SUCCESS (hijau)

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| A01 | Salin ID conversation | _(tanpa judul)_ | ID copied | ID disalin | `chat-detail/ConversationChatDetailHeader.tsx:18` |
| A02 | Assign conversation berhasil | Success | Conversation assigned successfully. | _hardcode_ | `hooks/conversation/useConversationAction.ts:49,449` |
| A03 | Close conversation berhasil | Success | Conversation status close updated. | _hardcode_ | `useConversationAction.ts:54,130` |
| A04 | Reopen conversation berhasil | Success | Conversation status reopen updated. | _hardcode_ | `useConversationAction.ts:57,296` |
| A05 | Update conversation (2 pemicu) | Success | Conversation updated. | _hardcode_ | `useConversationAction.ts:61,351,377` |
| A06 | Pindah ke Junk (satu conversation) | Success | Successfully moved conversation to junk | Berhasil memindahkan percakapan ke sampah | `useConversationAction.ts:529` (key `quickAction.toast.junk.success`) |
| A07 | Keluarkan dari Junk | Success | Successfully restored conversation from junk | Berhasil memulihkan percakapan dari sampah | `useConversationAction.ts:485` |
| A08 | Ganti akun WA channel | _(tanpa judul)_ | Account channel changed successfully. | Akun channel berhasil diubah | `chat-room/AdjustAccountModal.tsx:169` |
| A09 | Upload file di Session Details | Success | Success upload file | File berhasil diunggah | `chat-detail/custom-attribute/fields/FileCreationField.tsx:32` |
| A10 | Add to ticket | Success | {count} message(s) added to ticket successfully | {count} pesan berhasil ditambahkan ke tiket | `chat-room/modal/AddToTicketModal.tsx:218` |
| A11 | Screenshot tersimpan | Screenshot success / Screenshot berhasil | Screenshot saved successfully | Screenshot berhasil disimpan | `hooks/conversation/screenshot/use-submit-conversation-screenshot.ts:56` |
| A12 | Pin pesan | Message Pinned / Pesan Disematkan | Message has been pinned successfully | Pesan berhasil disematkan | `chat-room/ConversationChatroomBuble.tsx:166` |
| A13 | Unpin pesan | Message Unpinned / Pesan Tidak Disematkan | Message has been unpinned | Pesan berhasil dilepas dari sematan | `ConversationChatroomBuble.tsx:167` |
| A14 | Retry kirim ulang pesan | Message Retry Initiated / Pengiriman Ulang Dimulai | The message is being resent | Pesan sedang dikirim ulang | `ConversationChatroomBuble.tsx:315` |
| A15 | Hapus 1 pesan | Message Deleted / Pesan Dihapus | Message has been deleted successfully. | Pesan berhasil dihapus. | `hooks/conversation/use-conversation-room-action.ts:35` |
| A16 | Hapus banyak pesan | Messages Deleted / Pesan Dihapus | Messages have been deleted successfully. | Pesan berhasil dihapus. | `hooks/conversation/use-delete-messages.ts:72` |
| A17 | Edit pesan berhasil | Edit Success / Pesan Diedit | Message has been edited successfully | Pesan berhasil diedit. | key ada di i18n `message.toast.edit.success`; pemanggilnya tidak terlihat di jalur yang dibaca (hanya jalur error di `use-conversation-room-action.ts:69`) |

### A-bulk. Success aksi massal (`conversation.bulkAction.toast`, judul `Success`)

| ID | Pemicu | Isi — EN | Sumber |
|---|---|---|---|
| A18 | Bulk: tandai dibaca | Successfully marked {count} conversations as read | `chat-lists/ConversationChatListBulkAction.tsx:147` |
| A19 | Bulk: tandai belum dibaca | Successfully marked {count} conversations as unread | `:147` |
| A20 | Bulk: beri bintang | Successfully starred {count} conversations | `:179` |
| A21 | Bulk: lepas bintang | Successfully unstarred {count} conversations | `:179` |
| A22 | Bulk: pin | Successfully pinned {count} conversations | `:209` |
| A23 | Bulk: lepas pin | Successfully unpinned {count} conversations | `:209` |
| A24 | Bulk: tandai spam | Successfully marked {count} conversations as spam | `:235` |
| A25 | Bulk: batal spam | Successfully unmarked {count} conversations as spam | `:235` |
| A26 | Bulk: junk | Successfully marked {count} conversations as junk | `:627` |
| A27 | Bulk: batal junk | Successfully unmarked {count} conversations as junk | `:271` |
| A28 | Bulk: close | Successfully closed {count} conversations | `:455` (`close.success`) |
| A29 | Bulk: reopen | Successfully reopened {count} conversations | `:437` |
| A30 | Bulk: assign (semua berhasil) | Successfully assigned {count} conversations | `:493` |
| A31 | Bulk: assign sebagian dilewati | Assigned {count} conversations, {skipped} skipped | `:487` |

_(Versi ID semua varian bulk tersedia di `conversation/id.json` → `bulkAction.toast`; contoh terverifikasi: junk "Berhasil menandai {count} percakapan sebagai sampah", batal junk "Berhasil membatalkan tanda sampah dari {count} percakapan".)_

### A-lain. Success dari BE (bisa diteruskan ke UI)

| ID | Pesan BE | Sumber BE |
|---|---|---|
| A32 | Successfully pinned message | `success.constant.ts` `CONVERSATION_MESSAGE_SUCCESS_MESSAGE.PIN` |
| A33 | Successfully **umpinned** message _(typo "umpinned")_ | `…UNPIN` |
| A34 | Account channel changed successfully | `CHANGE_ACCOUNT_CHANNEL_SUCCESS` |
| A35-A40 | Successfully assigned / closed / marked as junk / pinned / marked as read / reopened / marked as spam / starred {count} conversations | `BULK_ACTION_SUCCESS_MESSAGE.*` |

---

## B. WARNING (kuning)

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| B01 | Assign member: sebagian member dilewati (batas maksimum) | Some members could not be assigned / Beberapa member tidak dapat ditugaskan | Successfully assigned {updatedCount} member(s). {skippedCount} member(s) were skipped because they have reached the maximum conversation limit | Berhasil menugaskan {updatedCount} anggota. {skippedCount} anggota dilewati karena sudah mencapai batas maksimum percakapan | `chat-detail/ConversationChatDetails.tsx:124` |
| B02 | Bulk reopen: tidak ada yang berubah (sudah ada conversation aktif) | Warning | Conversation already exists | Percakapan sudah ada | `ConversationChatListBulkAction.tsx:429` |
| B03 | Aksi conversation bentrok (konflik 409: reopen, junk, assign, dll) | Warning | Conversation already exists _(atau pesan konflik FE/BE)_ | Percakapan sudah ada | `useConversationAction.ts:112` (`isDuplicate`); teks via `getConflictMessage` |
| B04 | Event: akun WA dikeluarkan dari grup | Removed from a group / Dikeluarkan dari grup | Your WhatsApp account was removed from a group. Messages in that group will no longer be delivered. | Akun WhatsApp Anda dikeluarkan dari sebuah grup. Pesan di grup tersebut tidak akan terkirim lagi. | `hooks/conversation/socket/use-channel-removed-from-group-event.ts:39` |
| B05 | Hapus banyak pesan: hasil campuran | Delete Failed / Gagal Menghapus | = BE; cadangan: Failed to delete messages. | Gagal menghapus pesan. | `hooks/conversation/use-delete-messages.ts:63` |
| B06 | Muat riwayat grup: cooldown | Message history / Riwayat pesan | Please wait. You can try again at {time} | Mohon tunggu. Coba lagi pukul {time} | `hooks/conversation/use-history-sync.ts:96` |
| B07 | Muat riwayat grup: sudah habis | Message history | No older messages available from WhatsApp | Tidak ada pesan lama lagi dari WhatsApp | `use-history-sync.ts:99-100` (`exhausted`) |
| B08 | Muat riwayat grup: tidak ada titik awal | Message history | No message to start from in this conversation yet | Belum ada pesan sebagai titik awal di percakapan ini | `use-history-sync.ts` (`noAnchor`) |
| B09 | Muat riwayat grup: akun tidak terhubung | Message history | WhatsApp account is not connected | Akun WhatsApp tidak terhubung | `use-history-sync.ts` (`notConnected`) |

---

## C. ERROR (merah)

### C1. Aksi conversation

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C01 | Assign member: SEMUA dilewati | Members could not be assigned / Member tidak dapat ditugaskan | {skippedCount} member(s) were skipped because they have reached the maximum conversation limit | {skippedCount} anggota dilewati karena sudah mencapai batas maksimum percakapan | `ConversationChatDetails.tsx:116` |
| C02 | Aksi detail gagal (umum: assign team/member, dll) | Error | BE mentah; cadangan: An unexpected error occurred. | — | `ConversationChatDetails.tsx:36-44` |
| C03 | Aksi conversation gagal (close/reopen/assign/junk, bukan konflik) | Error | BE mentah | — | `useConversationAction.ts:112` |
| C04 | Pindah ke Junk ditolak (favorit/spam) | Error | Messages that have been marked as favorites or spam cannot be moved to the junk folder. | Pesan yang sudah ditandai sebagai favorit atau spam tidak dapat dipindahkan ke folder sampah | `useConversationAction.ts:499` |
| C05 | Ganti akun WA channel gagal | _(tanpa judul)_ | BE mentah (cadangan i18n: Account channel failed to change) | Akun channel gagal diubah | `AdjustAccountModal.tsx:166` |
| C06 | Salin ID gagal | _(tanpa judul)_ | Failed to copy ID | Gagal menyalin ID | `ConversationChatDetailHeader.tsx:24` |
| C07 | Tag: tambah/hapus gagal | Error | BE mentah | — | `hooks/conversation/use-conversation-tag-actions.ts:118,164,191` |
| C08 | Tag: tag sudah dipilih | Error | Tag has picked | Penanda ini sudah dipilih | `use-conversation-tag-actions.ts:113` |

### C2. Pesan

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C09 | Pin/unpin gagal | Failed / Gagal | BE mentah; cadangan: Failed to update pin status | Gagal memperbarui status pin | `ConversationChatroomBuble.tsx:166-171` |
| C10 | Retry kirim ulang gagal | Retry Failed / Gagal Mengirim Ulang | BE mentah; cadangan: Failed to retry sending message | Gagal mengirim ulang pesan | `ConversationChatroomBuble.tsx:306` |
| C11 | Unduh dokumen gagal | Download Failed | BE mentah; cadangan: Failed to download document | _hardcode_ | `ConversationChatroomBuble.tsx:232` |
| C12 | Edit pesan gagal | _(judul=pesan BE, deskripsi=Edit Failed — tertukar, lihat F2)_ | Edit Failed / BE mentah; cadangan: Failed to edit message. | Gagal Mengedit / Gagal mengedit pesan. | `use-conversation-room-action.ts:69` |
| C13 | Hapus 1 pesan gagal | Delete Failed / Gagal Menghapus | BE mentah; cadangan: Failed to delete message. | Gagal menghapus pesan. | `use-conversation-room-action.ts:28` |
| C14 | Hapus banyak pesan gagal | Delete Failed / Gagal Menghapus | BE mentah; cadangan: Failed to delete messages. | Gagal menghapus pesan. | `use-delete-messages.ts:51` |
| C15 | Pesan kutipan tak tersedia (reply ke pesan di grup lain) | Message unavailable / Pesan tidak tersedia | The quoted message or its group is no longer available. | Pesan yang dikutip atau grupnya tidak lagi tersedia. | `hooks/conversation/message-handler/use-jump-to-quoted-message.ts:17,91,117` |
| C16 | Kirim pesan gagal | Message Failed / Pesan Gagal | Failed to send message. Click the warning icon to retry. | Gagal mengirim pesan. Klik ikon peringatan untuk mencoba lagi. | key `message.toast.send.error`; **tidak ditemukan dipanggil** di kode lokal (F3) |
| C17 | Muat riwayat grup gagal | Message history / Riwayat pesan | BE mentah; cadangan: Could not request messages | Gagal meminta pesan | `use-history-sync.ts:92` |

### C3. Catatan (Notes)

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C18 | Buat catatan gagal | Failed to create note / Gagal membuat catatan | BE mentah | — | `chat-detail/note/NoteLists.tsx:69` |
| C19 | Pin catatan gagal | Failed to pin note / Gagal menyematkan catatan | BE mentah | — | `chat-detail/note/NoteListItem.tsx:44` |
| C20 | Hapus catatan gagal | Failed to delete note / Gagal menghapus catatan | BE mentah | — | `NoteListItem.tsx:83` |

### C4. Session Details (field kustom & koleksi)

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C21 | Tambah field gagal | Error | BE mentah; cadangan: Failed to add field | Gagal menambahkan field | `custom-attribute/AddNewFieldState.tsx:123` |
| C22 | Tambah koleksi gagal | Error | BE mentah; cadangan: Failed to add collection | Gagal menambahkan koleksi | `custom-attribute/hooks/useCollections.ts:58` |
| C23 | Hapus koleksi gagal | Error | BE mentah; cadangan: Failed to delete collection | Gagal menghapus koleksi | `useCollections.ts:79` |
| C24 | Aksi koleksi lain gagal | Error | BE mentah (tanpa cadangan) | — | `useCollections.ts:102` |
| C25 | Simpan field gagal | Error | Failed to save {label} | Gagal menyimpan {label} | `custom-attribute/hooks/useDebounceUpdateField.ts:61` |
| C26 | Upload file: tipe tidak valid | Error | Invalid file type. Only images are allowed | Tipe file tidak valid. Hanya gambar yang diizinkan | `custom-attribute/fields/FileInputField.tsx:43` |
| C27 | Upload file gagal (2 pemicu) | Error | BE mentah; cadangan: Failed upload file | Gagal mengunggah file | `FileInputField.tsx:68`, `FileCreationField.tsx:41` |
| C28 | Buka file gagal | Error | Failed to open file | Gagal membuka file | `FileInputField.tsx:95` |

### C5. Upload media (composer)

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C29 | Jumlah file melebihi batas | Failed upload media / Gagal mengunggah media | Maximum number of files exceeded (25) | Jumlah file yang diunggah melebihi batas maksimum | `helpers/media.ts:80`; `stores/conversation/conversation-input.ts:53` |
| C30 | Ukuran file melebihi batas (jalur input/picker) | Failed upload media | File size exceeds the maximum limit (**10**MB) | Ukuran file melebihi batas maksimum | `helpers/media.ts:105` |
| C31 | Ukuran file melebihi batas (jalur `addRawFiles`) | Failed upload media | File size exceeds the maximum limit (**20**MB) | Ukuran file melebihi batas maksimum | `stores/conversation/conversation-input.ts:64` — **beda angka dari C30 (F12)** |
| C32 | File duplikat | Failed upload media | Cannot upload duplicate media ({nama file}) | Tidak dapat mengunggah media yang sama ({nama file}) | `helpers/media.ts:54` |
| C33 | Validasi file umum: ekstensi tidak valid | Error | The file extension {name} is invalid. Please upload a file in an accepted format. | Ekstensi file {name} tidak valid. Silakan unggah file dengan format yang diperbolehkan | `helpers/file-validation.ts:89` (tidak terlihat dipanggil dari area conversation) |
| C34 | Validasi file umum: file rusak | Error | File {name} cannot be read or is corrupted | File {name} tidak bisa dibaca | `file-validation.ts:108` |
| C35 | Validasi file umum: terlalu besar | Error | `File {name} exceeds {maxSizeMB}MB _(ada backtick nyasar, F13)_ | File {name} melebihi {maxSizeMB}MB | `file-validation.ts:98` |

### C6. Ticket & Screenshot dari conversation

| ID | Pemicu | Judul | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| C36 | Add to ticket gagal | Error | BE mentah; cadangan: Failed to add messages to ticket | Gagal menambahkan pesan ke tiket | `chat-room/modal/AddToTicketModal.tsx:209` |
| C37 | Create ticket: data draf belum lengkap | _(tanpa judul)_ | There is incomplete ticket data | Ada data tiket yang belum lengkap | `chat-room/modal/ticket-draft/CreateTicketDraftsContent.tsx:248` |
| C38 | Screenshot: kirim gagal | Send screenshot failed / Gagal mengirim screenshot | BE mentah | — | `chat-room/modal/ScreenshotResultModalFooter.tsx:35` |
| C39 | Screenshot: gagal dibuat | Screenshot failed / Screenshot gagal | pesan error | — | `hooks/conversation/screenshot/use-submit-conversation-screenshot.ts:43` |

---

## D. Pesan BE yang bisa tampil mentah di toast error (tanpa terjemahan)

Sumber: `apps/conversation-service/src/app/constants/error.constant.ts`, `note-errors.constant.ts`, `screenshot-errors.constants.ts`.

### D1. Conversation (`CONVERSATION_ERROR_MESSAGE`)

| ID | Kode | Pesan |
|---|---|---|
| D01 | `CONVERSATION_ALREADY_EXISTS` | Conversation already exists |
| D02 | `CONVERSATION_NOT_FOUND` | Conversation[ with id {id}] not found |
| D03 | `MEMBERS_SLOT_EXCEEDED` | The following members have reached their maximum conversation limit: {nama, nama} |
| D04 | `MEMBERS_NOT_FOUND` | Members not found or invalid member IDs provided |
| D05 | `TEAM_NOT_FOUND` | Team with ID {id} not found |
| D06 | `TAG_NOT_FOUND` | Tag with ID {id} not found |
| D07 | `FAILED_ASSIGN_CONVERSATION` | Failed to assign conversation with ID: {id} |
| D08 | `FAILED_UNASSIGN_CONVERSATION` | Failed to unassign conversation with ID: {id} |
| D09 | `FAILED_UPDATE_CONVERSATION` | Failed updating conversation[ with id {id}] |
| D10 | `FAILED_DELETE_CONVERSATION` | Failed deleting conversation[ with id {id}] |
| D11 | `FAILED_ADD_TAG_CONVERSATION` | Failed to add tag to conversation with ID: {id} |
| D12 | `FAILED_REMOVE_TAG_CONVERSATION` | Failed to remove tag to conversation with ID: {id} |
| D13 | `FAILED_REMOVE_RELATION_LABEL` | Failed to remove relation label from conversation with ID: {id} |
| D14 | `FAILED_UNLINK_RELATION_LABEL` | Failed to bulk unlink relation label from conversations |
| D15 | `ACCOUNT_CHANNEL_ID_REQUIRED` | accountChannelId is required |
| D16 | `ACCOUNT_CHANNEL_ACTIVE_NOT_FOUND` | No active account channel found for this conversation |
| D17 | `ACCOUNT_CHANNEL_INACTIVE` | Account channel {id} is {status} and cannot receive messages |
| D18 | `ACCOUNT_CHANNEL_SUSPENDED` | Account channel {id} is suspended and cannot be used |
| D19 | `ACCOUNT_CHANNEL_NOT_IN_TEAM` | Account channel {id} is no longer part of the conversation's team and cannot be used to send messages |
| D20 | `NO_ELIGIBLE_ACCOUNT_CHANNEL` | No eligible account channel available in the conversation's team for sending the message |
| D21 | `CHANNEL_NOT_FOUND` | (lihat `error.constant.ts:31`, memuat id channel akun) |
| D22 | `EXPORT_LIMIT_EXCEEDED` | Export limit exceeded. Maximum {limit} conversations allowed. |
| D23 | `MISSING_REQUIRED_FIELDS` | Missing required fields |
| D24 | `FAILED_CREATE_CONVERSATION` | Failed to create conversation |
| D25 | `FAILED_GET_ONE` / `FAILED_GET_ALL` | Failed retrieving conversation[ with id {id}] / Failed retrieving all conversations |

### D2. Pesan (`MESSAGES_ERROR_MESSAGE`)

| ID | Kode | Pesan |
|---|---|---|
| D26 | `MESSAGING_WINDOW_EXPIRED` | Cannot send message: the 24-hour messaging window has expired. You can reply once the customer sends a new message. |
| D27 | `RE_ENGAGEMENT_WINDOW_EXPIRED` | Cannot send message: the 24-hour customer service window has expired. Please use a template message to re-engage with the customer. |
| D28 | `SELF_REMOVED_FROM_GROUP` | Cannot send message: the connected account was removed from this group. Ask the group admin to add it back to send messages. |
| D29 | `ACCOUNT_CHANNEL_DISCONNECTED` | Message failed. Account channel disconnected. Please reconnect the account channel before retrying. |
| D30 | `EDIT_WINDOW_EXPIRED` | Message edit window has expired (5 minutes) |
| D31 | `DELETE_WINDOW_EXPIRED` | Message delete window has expired (5 minutes) |
| D32 | `INVALID_CHANNEL_FOR_EDIT` | This channel does not support message editing |
| D33 | `INVALID_CHANNEL_FOR_DELETE` | This channel does not support message deletion |
| D34 | `ONLY_OUTBOUND_EDITABLE` | Only outbound messages can be edited |
| D35 | `ONLY_OUTBOUND_DELETABLE` | Only outbound messages can be deleted |
| D36 | `UNAUTHORIZED_EDIT` | You can only edit your own messages |
| D37 | `UNAUTHORIZED_DELETE` | You can only delete your own messages |
| D38 | `MESSAGE_ALREADY_DELETED` | Message has already been deleted |
| D39 | `MESSAGE_NOT_FAILED` | Message is not in FAILED status, cannot retry |
| D40 | `FAILED_EDIT_MESSAGE` / `FAILED_DELETE_MESSAGE` | Failed to edit/delete message[ with id {id}] |

### D3. Catatan & Screenshot

| ID | Kode | Pesan |
|---|---|---|
| D41 | `FAILED_CREATE_NOTE` | Failed to create note |
| D42 | `FAILED_PIN_NOTE` | Failed pin note[ with id {id}] |
| D43 | `FAILED_DELETE_NOTE` | Failed deleting note[ with id {id}] |
| D44 | `NOTE_NOT_FOUND` | Note with id {id} not found |
| D45 | `FAILED_CREATE_SCREENSHOT` | Failed to create screenshot |
| D46 | `API_KEY_NOT_FOUND` | No API key found |

---

## E. Pesan non-toast (inline, banner, dialog, tombol)

| ID | Bentuk | Lokasi / pemicu | Isi — EN | Isi — ID | Sumber |
|---|---|---|---|---|---|
| E01 | Error inline | Modal Junk: alasan belum dipilih | Please select a reason | Silakan pilih alasan | `chat-lists/modals/JunkReasonModal.tsx:109` |
| E02 | Error inline | Draf ticket: nama draf kosong | {label} is required | _hardcode_ | `chat-room/modal/ticket-draft/TicketDraftForm.tsx:56` |
| E03 | Error inline | Riwayat conversation: gagal muat detail | Failed to load conversation detail. Try again. | Gagal memuat detail percakapan. Coba lagi. | `chat-detail/content/ConversationHistoryDetail.tsx:83` |
| E04 | Error inline | Riwayat conversation: tanpa akses | You do not have access to this conversation. | Anda tidak memiliki akses ke percakapan ini. | `conversation.details.conversationHistory.errorForbidden` |
| E05 | Error inline | Riwayat conversation: tidak ada | Conversation not found. | Percakapan tidak ditemukan. | `…errorNotFound` |
| E06 | Error inline | Daftar anggota grup (mention) gagal dimuat | Failed to load group members · [Try again] | Gagal memuat anggota grup · [Coba lagi] | `chat-room/input/ChatRoomMentionSection.tsx:132` |
| E07 | Warning inline | Mention @all di grup besar | {count} members will be notified | {count} anggota akan dinotifikasi | `ChatRoomMentionSection.tsx:104` |
| E08 | Banner | Conversation tidak aktif (jendela 24 jam, WA API) | Conversation Inactive — This conversation is inactive because the customer has not responded within 24 hours. To continue the conversation, please re-engage the customer. [Send Message Template] | Percakapan Tidak Aktif — … [Kirim Template Pesan] | `chat-room/chat-room-content/ExpiredConversationWindow.tsx` |
| E09 | Banner | Sama, channel tanpa template | … You can continue the conversation once the customer sends a new message. | … setelah pelanggan mengirim pesan baru. | idem (`description-general`) |
| E10 | Banner | Grup tanpa nomor terhubung | No Connected Number — You can't send messages because none of the WhatsApp numbers from this group are connected to SatuInbox. [WA Web Account] | Tidak Ada Nomor yang Terhubung — … [Akun Web WA] | `conversation.no-session` |
| E11 | Banner + modal | Akun WA Web terputus | Need to adjust WA Web Number — You can't send messages because you need to adjust number on Satuinbox. [Adjust Account] | Perlu Menyesuaikan Nomor WA Web — … [Sesuaikan Akun] | `conversation.adjust-account.*` |
| E12 | Banner | Channel terputus | Channel Disconnected — You can't send messages because the channel is disconnected. Please adjust in settings. [Go to Settings] | Channel Terputus — … [Ke Pengaturan] | `adjust-account.redirect*` |
| E13 | Dialog konfirmasi | Close conversation yang masih punya ticket terbuka | Close Conversation? — This conversation has {count} open ticket(s) still in progress: … [Close Anyway] [Cancel] | Tutup Percakapan? … [Tetap tutup] [Batal] | `chat-room/ConversationChatRoomHeader.tsx:422` |
| E14 | Status tombol | Pull conversation: batas penuh | You have reached your maximum conversation limit | Anda telah mencapai batas maksimum percakapan | `chat-lists/PullButton.tsx:150` |
| E15 | Tooltip | Pull conversation | You have {current} of {max} maximum conversations assigned | Anda memiliki {current} dari {max} percakapan maksimum yang ditugaskan | `PullButton.tsx:110` |
| E16 | Banner progres | Muat riwayat grup (berjalan / selesai / gagal) | Requesting messages from WhatsApp… · Loading messages… page {pages}/{maxPages} · {received} messages · Saving… {persisted}/{received} · All older messages loaded · No older messages available · {received} missed messages loaded. This group is up to date · No missed messages. This group is up to date · {received} messages loaded. More may exist · **Phone did not respond. Make sure it is online** · [Retry] [Dismiss] | Meminta pesan dari WhatsApp… · Memuat pesan… · … · Ponsel tidak merespons. Pastikan ponsel online · [Coba lagi] [Tutup] | `conversation.conversation-room.history-sync.banner.*` |

---

## F. Pemetaan 52 panggilan `showToast` → ID tabel (agar bisa diaudit)

| # | File:baris | Jenis | ID |
|---|---|---|---|
| 1 | ConversationChatDetailHeader.tsx:18 | success | A01 |
| 2 | ConversationChatDetailHeader.tsx:24 | error | C06 |
| 3 | ConversationChatDetails.tsx:44 | error | C02 |
| 4 | ConversationChatDetails.tsx:116 | error | C01 |
| 5 | ConversationChatDetails.tsx:124 | warning | B01 |
| 6 | AddNewFieldState.tsx:123 | error | C21 |
| 7 | FileCreationField.tsx:32 | success | A09 |
| 8 | FileCreationField.tsx:41 | error | C27 |
| 9 | FileInputField.tsx:43 | error | C26 |
| 10 | FileInputField.tsx:68 | error | C27 |
| 11 | FileInputField.tsx:95 | error | C28 |
| 12 | useCollections.ts:58 | error | C22 |
| 13 | useCollections.ts:79 | error | C23 |
| 14 | useCollections.ts:102 | error | C24 |
| 15 | useDebounceUpdateField.ts:61 | error | C25 |
| 16 | NoteListItem.tsx:44 | error | C19 |
| 17 | NoteListItem.tsx:83 | error | C20 |
| 18 | NoteLists.tsx:69 | error | C18 |
| 19 | ConversationChatListBulkAction.tsx:82 | success | A18-A31 (semua varian bulk lewat `showSuccessToast`) |
| 20 | ConversationChatListBulkAction.tsx:429 | warning | B02 |
| 21 | AdjustAccountModal.tsx:166 | error | C05 |
| 22 | AdjustAccountModal.tsx:169 | success | A08 |
| 23 | ConversationChatroomBuble.tsx:171 | dinamis | A12, A13 (success) / C09 (error) |
| 24 | ConversationChatroomBuble.tsx:232 | error | C11 |
| 25 | ConversationChatroomBuble.tsx:306 | error | C10 |
| 26 | ConversationChatroomBuble.tsx:315 | success | A14 |
| 27 | AddToTicketModal.tsx:209 | error | C36 |
| 28 | AddToTicketModal.tsx:218 | success | A10 |
| 29 | ScreenshotResultModalFooter.tsx:35 | error | C38 |
| 30 | CreateTicketDraftsContent.tsx:248 | error | C37 |
| 31 | use-jump-to-quoted-message.ts:17 | error | C15 |
| 32 | use-submit-conversation-screenshot.ts:43 | error | C39 |
| 33 | use-submit-conversation-screenshot.ts:56 | success | A11 |
| 34 | use-channel-removed-from-group-event.ts:39 | warning | B04 |
| 35 | use-conversation-room-action.ts:19 | dinamis | A15 (success) / C13 (error) |
| 36 | use-conversation-room-action.ts:69 | error | C12 |
| 37 | use-conversation-tag-actions.ts:191 | error | C07, C08 |
| 38 | use-delete-messages.ts:51 | error | C14 |
| 39 | use-delete-messages.ts:63 | warning | B05 |
| 40 | use-delete-messages.ts:72 | success | A16 |
| 41 | use-history-sync.ts:83 | dinamis | B06-B09 (warning) / C17 (error) |
| 42 | useConversationAction.ts:112 | warning/error | B03 (konflik) / C03 (lainnya) |
| 43 | useConversationAction.ts:130 | success | A03 |
| 44 | useConversationAction.ts:296 | dinamis (`TOAST.SUCCESS_REOPEN`) | A04 |
| 45 | useConversationAction.ts:351 | dinamis (`TOAST.SUCCESS_UPDATED`) | A05 |
| 46 | useConversationAction.ts:377 | dinamis (`TOAST.SUCCESS_UPDATED`) | A05 |
| 47 | useConversationAction.ts:449 | dinamis (`TOAST.SUCCESS_ASSIGN`) | A02 |
| 48 | useConversationAction.ts:485 | success | A07 |
| 49 | useConversationAction.ts:499 | error | C04 |
| 50 | useConversationAction.ts:529 | success | A06 |
| 51 | conversation-input.ts:53 | error | C29 |
| 52 | conversation-input.ts:64 | error | C31 |

(C30, C32 dari `helpers/media.ts` adalah panggilan `showToast` di luar 4 folder yang dipindai; ditemukan lewat pelacakan pemanggil `handleIsMediaFileSizeLimit`.)

---

## G. Temuan dari pembacaan

| # | Temuan | Dampak | Bukti |
|---|---|---|---|
| F2 | Toast edit pesan gagal: `description` dan `title` tertukar (pesan BE jadi judul, "Edit Failed" jadi deskripsi) | Tampilan terbalik | C12 / `use-conversation-room-action.ts:69` |
| F3 | `message.toast.send.error` tidak dipanggil di kode lokal | Kemungkinan kegagalan kirim hanya ditandai ikon, atau dipakai di build lain | C16 |
| F4 | Toast sukses assign/close/reopen/update hardcode bahasa Inggris | Pengguna ID melihat EN | A02-A05 |
| F5 | "Download Failed" dan "{label} is required" hardcode EN | Sama | C11, E02 |
| F7 | 6 key `groupMention` ada di i18n tapi tidak dirujuk di kode lokal (`accessDenied`, `networkUnstable`, `partialDropped`, `rateLimit`, `sendFailed`, `sessionInvalid`) | Mungkin belum terpasang | grep nol |
| F9 | ±17 toast error menampilkan pesan BE mentah yang teknis | Tidak ramah dan hanya EN | bagian D |
| F10 | Typo BE "umpinned" | Terbaca pengguna | A33 |
| F12 | Batas ukuran file media berbeda: 10MB (input/picker) vs 20MB (`addRawFiles`) dengan pesan sama | Batas berubah tergantung jalur | C30 vs C31 |
| F13 | i18n EN `file.warning` diawali backtick nyasar | Teks tampil dengan tanda ` | C35 |
| — | **Dicabut**: dugaan "key `conversation.junk.junk.success` tidak ada" salah, `executeJunkMutation` memakai `quickActionTranslation` | — | A06 |

## H. Batas cakupan

Tidak termasuk: area Ticket, Broadcast, Contact, Settings; validasi bawaan browser. Interceptor axios global hanya mengurus refresh token dan tidak memunculkan toast (`hooks/useAxiosPrivateApi.ts`). Pesan BE bagian D adalah pesan yang **mungkin** sampai ke layar lewat `error.message`; tidak semuanya pernah muncul untuk setiap aksi.
