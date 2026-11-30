# Inventaris Pesan Error / Warning / Success — Halaman Conversation

| Field | Value |
|---|---|
| Author | Dany Christian (Product Manager) |
| Tanggal | 2026-11-18 |
| Status | Referensi (non-decision-bearing) — hasil pembacaan kode, bukan keputusan |
| Sumber FE | `omnichannel-satuinbox-fe` @ `c1d0dcc1` (`prod-2.8.3.1-3`) — `apps/omnichannel/{components/molecules/conversations,hooks/conversation,services/conversation,stores/conversation}` + `packages/i18n/src/translations/{conversation,message,ticket,media}/{en,id}.json` |
| Sumber BE | `omnichannel-satuinbox-be` @ `842acd6f` (`prod-2.8.3.1-15`) — `apps/conversation-service/src/app/constants/{error,success,warn,note-errors,screenshot-errors}.constant.ts` |
| Cakupan | Semua `showToast(...)` di area conversation (52 panggilan), pesan inline/banner/modal, dan pesan BE yang diteruskan ke toast |
| Batas | Repo lokal bisa lebih lama dari build dev (catatan memori). Teks di bawah = teks di repo, bukan hasil uji UI hidup |

## 0. Cara membaca

- **Jenis toast** (`TOAST_TYPE`): `success` (hijau), `warning` (kuning), `error` (merah), `default`. Judul bawaan `Success` / `Warning` / `Error` (`TOAST_TITLE`).
- **"= BE"** artinya FE menampilkan `error.message` apa adanya dari backend. Teksnya tidak ada di i18n dan **tidak diterjemahkan** (selalu bahasa Inggris dari BE).
- Teks EN dan ID diambil dari file i18n. Kolom ID kosong = tidak ada di i18n.
- Variabel `{x}` diisi saat runtime.

## 1. Ringkasan jumlah

| Jenis | Toast | Catatan |
|---|---|---|
| Success | 22 | hijau |
| Warning | 7 | kuning |
| Error | 31 | merah; 17 di antaranya menampilkan pesan BE mentah |
| Dinamis (jenis ditentukan runtime) | 3 | pin/unpin, history-sync, hapus pesan |

Selain toast: 1 banner error di input mention, 1 error inline di modal Junk, 1 error inline di draf ticket, 2 state gagal di Conversation History, dan 5 pesan penghalang di composer/banner.

---

## 2. SUCCESS

### 2.1 Aksi conversation
| # | Pemicu | EN | ID | Sumber |
|---|---|---|---|---|
| S1 | Assign conversation berhasil | **Success** — Conversation assigned successfully. | _(hardcode EN, tidak lewat i18n)_ | `useConversationAction.ts:49` |
| S2 | Close conversation berhasil | **Success** — Conversation status close updated. | _(hardcode EN)_ | `useConversationAction.ts:54,130` |
| S3 | Reopen berhasil | **Success** — Conversation status reopen updated. | _(hardcode EN)_ | `useConversationAction.ts:57,296` |
| S4 | Update conversation (2 tempat) | **Success** — Conversation updated. | _(hardcode EN)_ | `useConversationAction.ts:61,351,377` |
| S5 | Keluarkan dari Junk | Successfully restored conversation from junk | Berhasil memulihkan percakapan dari sampah | `useConversationAction.ts:485` |
| S6 | Pindah ke Junk | Successfully moved conversation to junk | Berhasil memindahkan percakapan ke sampah | `useConversationAction.ts:529` (key `conversation.quickAction.toast.junk.success`; `executeJunkMutation` dipanggil dengan `quickActionTranslation`, baris 622) |
| S7 | Ganti akun WA channel | Account channel changed successfully. | Akun channel berhasil diubah | `AdjustAccountModal.tsx:169` |
| S8 | Salin ID conversation | ID copied | ID disalin | `ConversationChatDetailHeader.tsx:18` |

### 2.2 Aksi massal (bulk) — `conversation.bulkAction.toast`
Judul `Success`, deskripsi dari BE/i18n dengan `{count}` = jumlah yang benar-benar berubah.
| Aksi | EN | ID |
|---|---|---|
| Tandai dibaca | Successfully marked {count} conversations as read | (id.json) |
| Tandai belum dibaca | Successfully marked {count} conversations as unread | |
| Bintang / lepas bintang | Successfully starred / unstarred {count} conversations | |
| Pin / lepas pin | Successfully pinned / unpinned {count} conversations | |
| Spam / batal spam | Successfully marked / unmarked {count} conversations as spam | |
| Junk | Successfully marked {count} conversations as junk | Berhasil menandai {count} percakapan sebagai sampah |
| Un-junk | Successfully unmarked {count} conversations as junk | Berhasil membatalkan tanda sampah dari {count} percakapan |
| Close | Successfully closed {count} conversations | |
| Reopen | Successfully reopened {count} conversations | |
| Assign | Successfully assigned {count} conversations | |
| Assign sebagian | Assigned {count} conversations, {skipped} skipped | |

### 2.3 Pesan
| # | Pemicu | Judul / isi EN | ID | Sumber |
|---|---|---|---|---|
| S9 | Pin pesan | **Message Pinned** — Message has been pinned successfully | Pesan Disematkan — Pesan berhasil disematkan | `ConversationChatroomBuble.tsx:166` |
| S10 | Unpin pesan | **Message Unpinned** — Message has been unpinned | Pesan Tidak Disematkan — Pesan berhasil dilepas dari sematan | idem |
| S11 | Retry kirim ulang | **Message Retry Initiated** — The message is being resent | Pengiriman Ulang Dimulai — Pesan sedang dikirim ulang | `:315` |
| S12 | Hapus 1 pesan | **Message Deleted** — Message has been deleted successfully. | Pesan Dihapus — Pesan berhasil dihapus. | `use-conversation-room-action.ts:35` |
| S13 | Hapus banyak pesan | **Messages Deleted** — Messages have been deleted successfully. | Pesan Dihapus — Pesan berhasil dihapus. | `use-delete-messages.ts:72` |
| S14 | Edit pesan | **Edit Success** — Message has been edited successfully | Pesan Diedit — Pesan berhasil diedit. | key ada di i18n; di kode conversation hanya terlihat jalur error (`use-conversation-room-action.ts:69`) |

### 2.4 Lainnya
| # | Pemicu | EN | ID | Sumber |
|---|---|---|---|---|
| S15 | Add to ticket | **Success** — {count} message(s) added to ticket successfully | {count} pesan berhasil ditambahkan ke tiket | `AddToTicketModal.tsx:218` |
| S16 | Screenshot tersimpan | **Screenshot success** — Screenshot saved successfully | Screenshot berhasil — Screenshot berhasil disimpan | `use-submit-conversation-screenshot.ts:56` |
| S17 | Upload file di Session Details | **Success** — Success upload file | File berhasil diunggah | `FileCreationField.tsx:32` |

---

## 3. WARNING

| # | Pemicu | Judul / isi EN | ID | Sumber |
|---|---|---|---|---|
| W1 | Assign member: sebagian dilewati karena batas maksimum percakapan | **Some members could not be assigned** — Successfully assigned {updatedCount} member(s). {skippedCount} member(s) were skipped because they have reached the maximum conversation limit | Beberapa member tidak dapat ditugaskan — Berhasil menugaskan {updatedCount} anggota. {skippedCount} anggota dilewati karena sudah mencapai batas maksimum percakapan | `ConversationChatDetails.tsx:124` |
| W2 | Reopen: sudah ada conversation aktif (bulk) | **Warning** — Conversation already exists | Percakapan sudah ada | `ConversationChatListBulkAction.tsx:429` |
| W3 | Aksi dengan konflik duplikat (409) | **Warning** — _(pesan konflik BE/FE, mis. "Conversation already exists")_ | — | `useConversationAction.ts:112` (`isDuplicate`) |
| W4 | Akun WA dikeluarkan dari grup (event socket) | **Removed from a group** — Your WhatsApp account was removed from a group. Messages in that group will no longer be delivered. | Dikeluarkan dari grup — Akun WhatsApp Anda dikeluarkan dari sebuah grup. Pesan di grup tersebut tidak akan terkirim lagi. | `use-channel-removed-from-group-event.ts:39` |
| W5 | Hapus banyak pesan: hasil sebagian gagal | **Delete Failed** — _(pesan BE, atau)_ Failed to delete messages. | Gagal Menghapus — Gagal menghapus pesan. | `use-delete-messages.ts:63` |
| W6 | Load riwayat pesan grup: cooldown | **Message history** — Please wait. You can try again at {time} | Riwayat pesan — Mohon tunggu. Coba lagi pukul {time} | `use-history-sync.ts:96` |
| W7 | Load riwayat: sudah habis / tidak ada titik awal / tidak terhubung | **Message history** — No older messages available from WhatsApp · No message to start from in this conversation yet · WhatsApp account is not connected | Tidak ada pesan lama lagi dari WhatsApp · Belum ada pesan sebagai titik awal di percakapan ini · Akun WhatsApp tidak terhubung | `use-history-sync.ts:99-100` |

---

## 4. ERROR

### 4.1 Aksi conversation
| # | Pemicu | Judul / isi EN | ID | Sumber |
|---|---|---|---|---|
| E1 | Assign member: SEMUA dilewati (batas maksimum) | **Members could not be assigned** — {skippedCount} member(s) were skipped because they have reached the maximum conversation limit | Member tidak dapat ditugaskan — {skippedCount} anggota dilewati karena sudah mencapai batas maksimum percakapan | `ConversationChatDetails.tsx:116` |
| E2 | Aksi assign/close/dll gagal (umum) | **Error** — = BE; fallback "An unexpected error occurred." | — | `ConversationChatDetails.tsx:36-44` |
| E3 | Pindah ke Junk ditolak (favorit/spam) | **Error** — Messages that have been marked as favorites or spam cannot be moved to the junk folder. | Pesan yang sudah ditandai sebagai favorit atau spam tidak dapat dipindahkan ke folder sampah | `useConversationAction.ts:499` |
| E4 | Ganti akun WA channel gagal | = BE; i18n cadangan: Account channel failed to change | Akun channel gagal diubah | `AdjustAccountModal.tsx:166` |
| E5 | Salin ID gagal | Failed to copy ID | Gagal menyalin ID | `ConversationChatDetailHeader.tsx:24` |
| E6 | Tag: tambah/hapus gagal | **Error** — = BE; duplikat: "Tag has picked" | Penanda ini sudah dipilih | `use-conversation-tag-actions.ts:113,118,164,191` |

### 4.2 Pesan
| # | Pemicu | Judul / isi EN | ID | Sumber |
|---|---|---|---|---|
| E7 | Pin/unpin gagal | **Failed** — = BE; cadangan "Failed to update pin status" | Gagal — Gagal memperbarui status pin | `ConversationChatroomBuble.tsx:166-171` |
| E8 | Retry kirim ulang gagal | **Retry Failed** — = BE; cadangan "Failed to retry sending message" | Gagal Mengirim Ulang — Gagal mengirim ulang pesan | `:306` |
| E9 | Unduh dokumen gagal | **Download Failed** — = BE; cadangan "Failed to download document" | _(hardcode EN)_ | `:232` |
| E10 | Edit pesan gagal | **Edit Failed** — = BE; cadangan "Failed to edit message." | Gagal Mengedit — Gagal mengedit pesan. | `use-conversation-room-action.ts:69` |
| E11 | Hapus 1 pesan gagal | **Delete Failed** — = BE; cadangan "Failed to delete message." | Gagal Menghapus — Gagal menghapus pesan. | `use-conversation-room-action.ts:28` |
| E12 | Hapus banyak pesan gagal | **Delete Failed** — = BE; cadangan "Failed to delete messages." | Gagal Menghapus — Gagal menghapus pesan. | `use-delete-messages.ts:51` |
| E13 | Pesan kutipan tak tersedia | **Message unavailable** — The quoted message or its group is no longer available. | Pesan tidak tersedia — Pesan yang dikutip atau grupnya tidak lagi tersedia. | `use-jump-to-quoted-message.ts:91,117` |
| E14 | Kirim pesan gagal (key tersedia) | **Message Failed** — Failed to send message. Click the warning icon to retry. | Pesan Gagal — Gagal mengirim pesan. Klik ikon peringatan untuk mencoba lagi. | `message.toast.send.error` — **tidak ditemukan dipanggil** di kode lokal (lihat §7) |
| E15 | Load riwayat gagal | **Message history** — = BE; cadangan "Could not request messages" | Gagal meminta pesan | `use-history-sync.ts:92` |

### 4.3 Catatan, Session Details, Upload, Ticket, Screenshot
| # | Pemicu | EN | ID | Sumber |
|---|---|---|---|---|
| E16 | Catatan: buat gagal | **Failed to create note** — = BE | Gagal membuat catatan | `NoteLists.tsx:69` |
| E17 | Catatan: pin gagal | **Failed to pin note** — = BE | Gagal menyematkan catatan | `NoteListItem.tsx:44` |
| E18 | Catatan: hapus gagal | **Failed to delete note** — = BE | Gagal menghapus catatan | `NoteListItem.tsx:83` |
| E19 | Session Details: tambah field gagal | **Error** — = BE; cadangan "Failed to add field" | Gagal menambahkan field | `AddNewFieldState.tsx:123` |
| E20 | Session Details: tambah koleksi gagal | **Error** — = BE; cadangan "Failed to add collection" | Gagal menambahkan koleksi | `useCollections.ts:58` |
| E21 | Session Details: hapus koleksi gagal | **Error** — = BE; cadangan "Failed to delete collection" | Gagal menghapus koleksi | `useCollections.ts:79` |
| E22 | Session Details: aksi koleksi lain gagal | **Error** — = BE (tanpa cadangan) | — | `useCollections.ts:102` |
| E23 | Session Details: simpan field gagal | **Error** — Failed to save {label} | Gagal menyimpan {label} | `useDebounceUpdateField.ts:61` |
| E24 | Upload file: tipe salah | **Error** — Invalid file type. Only images are allowed | Tipe file tidak valid. Hanya gambar yang diizinkan | `FileInputField.tsx:43` |
| E25 | Upload file: gagal | **Error** — = BE; cadangan "Failed upload file" | Gagal mengunggah file | `FileInputField.tsx:68`, `FileCreationField.tsx:41` |
| E26 | Buka file gagal | **Error** — Failed to open file | Gagal membuka file | `FileInputField.tsx:95` |
| E27 | Upload media: jumlah file melebihi batas | **Failed upload media** — Maximum number of files exceeded (25) | Gagal mengunggah media — Jumlah file yang diunggah melebihi batas maksimum | `helpers/media.ts:80` (dipakai `ChatRoomInputBase.tsx:544`, `ConversationChatRoom.tsx:64`, `ConversationMediaPicker.tsx:126`) dan `conversation-input.ts:53` |
| E28 | Upload media: ukuran melebihi batas | **Failed upload media** — File size exceeds the maximum limit (**10**MB) di jalur picker/input; (**20**MB) di jalur `addRawFiles` | Gagal mengunggah media — Ukuran file melebihi batas maksimum | `helpers/media.ts:105` (10MB) vs `conversation-input.ts:64` (20MB) — **dua batas berbeda**, lihat F12 |
| E28a | Upload media: file duplikat | **Failed upload media** — Cannot upload duplicate media ({nama file}) | Gagal mengunggah media — Tidak dapat mengunggah media yang sama ({nama file}) | `helpers/media.ts:54` |
| E28b | Upload (validasi file umum): ekstensi tidak valid / file rusak / terlalu besar | **Error** — The file extension {name} is invalid. Please upload a file in an accepted format. · File {name} cannot be read or is corrupted · File {name} exceeds {maxSizeMB}MB _(EN punya karakter backtick nyasar di awal)_ | Ekstensi file {name} tidak valid… · File {name} tidak bisa dibaca · File {name} melebihi {maxSizeMB}MB | `helpers/file-validation.ts:89-116` (jalur ini tidak terlihat dipanggil dari area conversation; dipakai komponen lain) |
| E29 | Add to ticket gagal | **Error** — = BE; cadangan "Failed to add messages to ticket" | Gagal menambahkan pesan ke tiket | `AddToTicketModal.tsx:209` |
| E30 | Create ticket: data draf belum lengkap | There is incomplete ticket data | Ada data tiket yang belum lengkap | `CreateTicketDraftsContent.tsx:248` |
| E31 | Screenshot: kirim gagal | **Send screenshot failed** — = BE | Gagal mengirim screenshot | `ScreenshotResultModalFooter.tsx:35` |
| E32 | Screenshot: gagal dibuat | **Screenshot failed** — = pesan error | Screenshot gagal | `use-submit-conversation-screenshot.ts:43` |

---

## 5. Pesan di luar toast (inline / banner / modal / composer)

| # | Tipe | Lokasi | EN | ID |
|---|---|---|---|---|
| I1 | Error inline | Modal Junk — alasan belum dipilih | Please select a reason | Silakan pilih alasan |
| I2 | Error inline | Draf ticket — nama draf kosong | `<label>` is required _(hardcode EN)_ | — |
| I3 | Error inline | Riwayat conversation — gagal muat detail | Failed to load conversation detail. Try again. | Gagal memuat detail percakapan. Coba lagi. |
| I4 | Error inline | Riwayat conversation — tanpa izin | You do not have access to this conversation. | Anda tidak memiliki akses ke percakapan ini. |
| I5 | Error inline | Riwayat conversation — tidak ada | Conversation not found. | Percakapan tidak ditemukan. |
| I6 | Error inline | Daftar anggota grup (mention) gagal | Failed to load group members + tombol Try again | Gagal memuat anggota grup · Coba lagi |
| I7 | Warning inline | Mention @all di grup besar | {count} members will be notified | {count} anggota akan dinotifikasi |
| I8 | Banner | Conversation tidak aktif (jendela 24 jam WA API) | **Conversation Inactive** — This conversation is inactive because the customer has not responded within 24 hours. To continue the conversation, please re-engage the customer. [Send Message Template] | Percakapan Tidak Aktif — … [Kirim Template Pesan] |
| I9 | Banner | Sama, untuk channel non-template | … You can continue the conversation once the customer sends a new message. | … setelah pelanggan mengirim pesan baru. |
| I10 | Banner | Grup tanpa nomor terhubung | **No Connected Number** — You can't send messages because none of the WhatsApp numbers from this group are connected to SatuInbox. [WA Web Account] | Tidak Ada Nomor yang Terhubung — … |
| I11 | Banner + modal | Akun WA Web terputus | **Need to adjust WA Web Number** — You can't send messages because you need to adjust number on Satuinbox. [Adjust Account] · modal "Adjust Account Number" | Perlu Menyesuaikan Nomor WA Web … |
| I12 | Banner | Channel terputus | **Channel Disconnected** — You can't send messages because the channel is disconnected. Please adjust in settings. [Go to Settings] | Channel Terputus … |
| I13 | Dialog konfirmasi | Tutup conversation yang masih punya ticket terbuka | **Close Conversation?** — This conversation has {count} open ticket(s) still in progress: … [Close Anyway] [Cancel] | Tutup Percakapan? … [Tetap tutup] [Batal] |
| I14 | Status tombol | Pull conversation: batas penuh | You have reached your maximum conversation limit | Anda telah mencapai batas maksimum percakapan |
| I15 | Tooltip | Pull conversation | You have {current} of {max} maximum conversations assigned | Anda memiliki {current} dari {max} percakapan maksimum yang ditugaskan |
| I16 | Banner riwayat grup | Berjalan / selesai / gagal | Requesting messages from WhatsApp… · Loading messages… page {pages}/{maxPages} · {received} messages · Saving… {persisted}/{received} · All older messages loaded · No older messages available · {received} missed messages loaded. This group is up to date · No missed messages. This group is up to date · {received} messages loaded. More may exist · **Phone did not respond. Make sure it is online** | (id.json tersedia, mis. "Ponsel tidak merespons. Pastikan ponsel online") |

---

## 6. Pesan BE yang bisa tampil mentah di toast (tidak diterjemahkan)

Karena banyak toast error memakai `error.message`, pesan berikut dari `conversation-service` bisa sampai ke layar pengguna **dalam bahasa Inggris**. Sumber: `error.constant.ts`.

**Aksi conversation**
| Kode | Pesan |
|---|---|
| `CONVERSATION_ALREADY_EXISTS` | Conversation already exists |
| `CONVERSATION_NOT_FOUND` | Conversation with id {id} not found |
| `MEMBERS_SLOT_EXCEEDED` | The following members have reached their maximum conversation limit: {nama, nama} |
| `MEMBERS_NOT_FOUND` | Members not found or invalid member IDs provided |
| `TEAM_NOT_FOUND` / `TAG_NOT_FOUND` | Team/Tag with ID {id} not found |
| `FAILED_ASSIGN_CONVERSATION` / `FAILED_UNASSIGN_CONVERSATION` | Failed to (un)assign conversation with ID: {id} |
| `FAILED_UPDATE_CONVERSATION` | Failed updating conversation with id {id} |
| `FAILED_ADD_TAG_CONVERSATION` / `FAILED_REMOVE_TAG_CONVERSATION` | Failed to add/remove tag to conversation with ID: {id} |
| `FAILED_UNLINK_RELATION_LABEL` | Failed to bulk unlink relation label from conversations |
| `ACCOUNT_CHANNEL_ID_REQUIRED` / `ACCOUNT_CHANNEL_ACTIVE_NOT_FOUND` | accountChannelId is required / No active account channel found for this conversation |
| `ACCOUNT_CHANNEL_INACTIVE` / `SUSPENDED` / `NOT_IN_TEAM` | Account channel {id} is {status} and cannot receive messages · … is suspended and cannot be used · … is no longer part of the conversation's team and cannot be used to send messages |
| `NO_ELIGIBLE_ACCOUNT_CHANNEL` | No eligible account channel available in the conversation's team for sending the message |
| `EXPORT_LIMIT_EXCEEDED` | Export limit exceeded. Maximum {limit} conversations allowed. |
| `MISSING_REQUIRED_FIELDS` | Missing required fields |

**Pesan (kirim / edit / hapus / retry)**
| Kode | Pesan |
|---|---|
| `MESSAGING_WINDOW_EXPIRED` | Cannot send message: the 24-hour messaging window has expired. You can reply once the customer sends a new message. |
| `RE_ENGAGEMENT_WINDOW_EXPIRED` | Cannot send message: the 24-hour customer service window has expired. Please use a template message to re-engage with the customer. |
| `SELF_REMOVED_FROM_GROUP` | Cannot send message: the connected account was removed from this group. Ask the group admin to add it back to send messages. |
| `ACCOUNT_CHANNEL_DISCONNECTED` | Message failed. Account channel disconnected. Please reconnect the account channel before retrying. |
| `EDIT_WINDOW_EXPIRED` / `DELETE_WINDOW_EXPIRED` | Message edit/delete window has expired (5 minutes) |
| `INVALID_CHANNEL_FOR_EDIT` / `FOR_DELETE` | This channel does not support message editing / deletion |
| `ONLY_OUTBOUND_EDITABLE` / `DELETABLE` | Only outbound messages can be edited / deleted |
| `UNAUTHORIZED_EDIT` / `DELETE` | You can only edit / delete your own messages |
| `MESSAGE_ALREADY_DELETED` | Message has already been deleted |
| `MESSAGE_NOT_FAILED` | Message is not in FAILED status, cannot retry |

**Catatan**: `FAILED_CREATE_NOTE` "Failed to create note", `FAILED_PIN_NOTE` "Failed pin note with id {id}", `NOTE_NOT_FOUND` "Note with id {id} not found". **Screenshot**: "Failed to create screenshot", "No API key found", dll.

**Pesan sukses BE** (dipakai bulk/pin): "Successfully pinned message", "Successfully umpinned message" _(typo "umpinned" di BE)_, `BULK_ACTION_SUCCESS_MESSAGE.*`, "Account channel changed successfully".

---

## 7. Temuan (hal yang janggal, perlu dicek)

| # | Temuan | Dampak | Bukti |
|---|---|---|---|
| F1 | ~~Key i18n Junk tidak ada~~ **DICABUT (salah baca).** Pemanggil `executeJunkMutation` mengoper `quickActionTranslation` (namespace `conversation.quickAction.toast`), jadi `junk.success` dan `junk.alreadyExist` terbaca benar | Tidak ada masalah | `useConversationAction.ts:593,622` |
| F2 | **Judul dan deskripsi tertukar** di toast edit gagal: `description: t('edit.error.title')`, `title: e.message ?? t('edit.error.description')` | Pesan error BE tampil di posisi judul, "Edit Failed" di posisi deskripsi | `use-conversation-room-action.ts:69` |
| F3 | `message.toast.send.error` ("Failed to send message. Click the warning icon to retry.") **tidak ditemukan dipanggil** di kode lokal | Kemungkinan kegagalan kirim hanya ditandai ikon di bubble, tanpa toast, atau dipakai di build lain | grep tanpa hasil |
| F4 | **Toast success/close/assign/reopen/update memakai teks EN hardcode** (`'Conversation assigned successfully.'` dst), tidak lewat i18n | Pengguna ber-bahasa Indonesia tetap melihat bahasa Inggris | `useConversationAction.ts:48-65,130` |
| F5 | `Download Failed` / `Failed to download document` hardcode EN | Sama | `ConversationChatroomBuble.tsx:232` |
| F6 | `{label} is required` (draf ticket) hardcode EN | Sama | `TicketDraftForm.tsx:56` |
| F7 | `groupMention`: key `accessDenied`, `networkUnstable`, `partialDropped`, `rateLimit`, `sendFailed`, `sessionInvalid` ada di i18n tapi **tidak dirujuk** di kode lokal | Kemungkinan kode belum terpasang di checkout ini atau dipakai lewat variabel dinamis | grep tanpa hasil |
| F8 | Judul toast pin/unpin **success** memakai pasangan title+description sendiri, sedangkan **error** judulnya `Failed` generik | Tidak konsisten dengan pola `Error` | `message.toast.pin.error.title` |
| F9 | Banyak toast error menampilkan pesan teknis BE apa adanya (mis. `Failed updating conversation with id 6710…`) | Tidak ramah pengguna dan hanya bahasa Inggris | §6 |
| F10 | Typo di BE: "Successfully **umpinned** message" | Terbaca pengguna bila diteruskan | `success.constant.ts` |
| F11 | Judul toast error asosiasi: sebagian memakai `TOAST_TITLE.ERROR` ("Error") generik, sebagian judul spesifik ("Delete Failed") | Konsistensi UX | §4 |
| F12 | **Batas ukuran file media tidak konsisten: 10MB vs 20MB.** Jalur `helpers/media.ts` (`handleIsMediaFileSizeLimit`, dipakai di input chat, chat room, media picker) menolak di atas **10MB**, sedangkan `conversation-input.ts` (`addRawFiles`) memeriksa **20MB**. Pesannya sama ("File size exceeds the maximum limit (…MB)") tetapi angkanya berbeda | Pengguna melihat batas yang berubah-ubah tergantung jalur unggah; file 15MB bisa ditolak di satu jalur dan lolos di jalur lain | `helpers/media.ts:105` vs `conversation-input.ts:64`, `constants/sizes.ts` |
| F13 | i18n `file.warning` (EN) diawali karakter backtick nyasar: `` `File {name} exceeds {maxSizeMB}MB `` | Teks toast tampil dengan tanda ` di depan | `packages/i18n/.../file/en.json` |

## 8. Metode (agar bisa diulang)

1. Ekstrak semua `showToast(` di 4 area (komponen conversation, hooks, services, stores) dengan skrip pencarian tanda kurung seimbang: 52 panggilan.
2. Resolusi teks: namespace `useTranslations` per file (termasuk konstanta `TRANSLATION_NAMESPACE`), lalu cari key di `packages/i18n/.../{en,id}.json`; 1 key tidak ketemu (F1).
3. Toast dinamis dilacak ke sumber variabelnya (`TOAST.*`, `showSuccessToast`, `showSkippedToast`).
4. Pesan inline/banner dicari dari key i18n bernada error/limit/warning, lalu dicek apakah dirujuk di kode.
5. Pesan BE dari konstanta `conversation-service`.

**Belum dicakup**: area Ticket, Broadcast, Contact, Settings (tidak diminta); pesan validasi bawaan browser. **Interceptor axios global** (`hooks/useAxiosPrivateApi.ts`) hanya menangani refresh token, tidak menampilkan toast sendiri; toast error 4xx/5xx datang dari handler `onError` di tiap aksi (§4).

**Verifikasi temuan**: F2 terbaca langsung dari kode panggilan toast (`description: t('edit.error.title'), title: e.message ?? t('edit.error.description')`), tetapi tampilan di layar belum diuji. F1 sempat salah baca dan sudah dicabut setelah dicek ulang (lihat §7). Temuan lain berasal dari pembacaan kode dan i18n, bukan uji UI hidup.
