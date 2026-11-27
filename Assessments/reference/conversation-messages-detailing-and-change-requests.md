# Detail Penyebab, Lokasi Muncul, dan Perubahan yang Diminta — Pesan Halaman Conversation

| Field | Value |
|---|---|
| Author | Dany Christian (Product Manager) |
| Tanggal | 2026-11-18 |
| Status | Referensi + kebutuhan perubahan (belum diimplementasi, tidak ada kode yang diubah) |
| Melengkapi | `conversation-messages-full-table.md` (ID C01-C39 mengacu ke dokumen itu) |
| FE | `omnichannel-satuinbox-fe` @ `c1d0dcc1` (`prod-2.8.3.1-3`) |
| BE | `omnichannel-satuinbox-be` @ `842acd6f` (`prod-2.8.3.1-15`) |
| Batas | Dibaca dari kode, belum diuji di UI hidup. Teks "usulan" adalah usulan copy saya, bukan teks yang sudah ada |

Label bukti: **[terbaca]** = saya baca langsung di kode. **[inferensi]** = kesimpulan dari kode, belum dibuktikan jalan. **[belum dicek]** = belum saya telusuri.

---

## 1. "Conversation already exists" (B02 / B03): single dan bulk

**Kapan BE menolak.** `reopenConversation` memanggil `checkExistOpenConversation` lalu `ensureNoActiveConversation` (`conversation.service.ts`, nama fungsi). Fungsi itu mencari conversation `OPEN` dengan kontak yang sama dan salah satu account channel yang sama. Kalau ada, BE melempar `GrpcConflictException` dengan pesan `Conversation already exists`. **[terbaca]**

| | Single reopen | Bulk reopen |
|---|---|---|
| Pemicu di UI | Header chat room (`ConversationChatRoomHeader.tsx:533`) dan quick action di daftar (`QuickAction.tsx:148`) | Menu aksi massal (`ConversationChatListBulkAction.tsx:421`) |
| Perilaku sekarang | HTTP 409 diubah FE menjadi **toast warning** (`useConversationAction.ts:80,112`). Lalu `if (!result) return` (baris 302): **conversation yang sudah terbuka tidak dibuka** | BE membungkus tiap id dengan `try/catch` kosong (`bulkReopenConversation`), jadi conversation yang konflik hilang diam-diam. FE hanya memberi warning kalau `modifiedCount == 0` (baris 421-430). Kalau sebagian berhasil, FE menampilkan toast sukses dengan jumlah, **tanpa menyebut yang dilewati** |
| Kendala untuk "buka yang sudah ada" | BE mengisi id resource konflik dengan id conversation **yang ditutup** (`conversation.id`), bukan id conversation aktif. Jadi FE tidak tahu id conversation yang harus dibuka | BE tidak mengembalikan daftar id yang konflik |

**Kebutuhan (dari kamu):** warning tetap ada, dan sistem harus membuka conversation yang sudah terbuka.

**Usulan:**
- Single: BE mengembalikan `existingConversationId` pada respons 409 (perubahan BE). FE menampilkan warning lalu `setActiveConversation(existing)`, memakai pola yang sama dengan jalur sukses di `useConversationAction.ts:304-317`. Tanpa perubahan BE, fallback FE adalah mencari di cache daftar dengan kontak yang sama, tapi tidak sepasti id dari BE. **[inferensi]**
- Teks warning (usulan): "Percakapan dengan {nama kontak} sudah terbuka. Membuka percakapan tersebut." / "A conversation with {name} is already open. Opening it."
- Bulk: BE mengembalikan `skipped[]` berisi `{id, existingConversationId}`. FE menampilkan "{n} dibuka ulang, {m} dilewati karena sudah terbuka" dengan tautan **Buka** per item. Saya tidak menyarankan membuka banyak conversation sekaligus.

---

## 2. Hapus pesan massal gagal (B05 / C14): sorot pesan yang gagal

**Alur sekarang [terbaca]:**
1. FE menyaring pesan terpilih dulu: hanya pesan keluar milik sendiri, dalam 5 menit, dan conversation tidak `close` (`use-delete-messages.ts:29-37`, `isMessageEditable` di `helpers/message-utils.ts:113`). **Pesan yang tidak lolos filter dibuang diam-diam, tanpa pemberitahuan.**
2. BE `batchDeleteMessage` (`message.service.ts:1689`) menghapus satu per satu dan mencatat hasil per pesan `{messageId, success, error}`. Daftar itu **hanya di-log, tidak dikembalikan**. Yang dikembalikan hanya `{success: false, message: 'Some messages failed to delete.'}`.
3. FE menampilkan warning dengan teks itu (`use-delete-messages.ts:60-70`), lalu **selalu** `clearSelectedMessages()` dan menutup dialog. Pesan yang gagal tidak bisa ditandai karena FE tidak tahu pesan yang mana.

**Penyebab per pesan yang mungkin gagal di BE (`validateMessageAction`, `message.service.ts` sekitar 1960-2075) [terbaca]:**

| Penyebab | Pesan BE |
|---|---|
| Lewat 5 menit | Message delete window has expired (5 minutes) |
| Bukan pesan keluar | Only outbound messages can be deleted |
| Bukan pesan sendiri | You can only delete your own messages |
| Channel tidak mendukung (hanya Widget dan WhatsApp Web yang boleh) | This channel does not support message deletion |
| Sudah terhapus | Message has already been deleted |
| Gagal menghapus di WhatsApp atau gagal simpan | Failed to delete message with id {id} |

**Kebutuhan (dari kamu):** sorot pesan yang gagal dihapus.

**Usulan:**
- BE: kembalikan `results[]` per pesan (`{messageId, success, code}`), sekarang hanya ada di log. Ini perubahan kontrak respons.
- FE: jangan kosongkan seleksi untuk pesan gagal. Beri tanda merah di bubble gagal (garis merah + ikon + alasan singkat di bawah bubble) dan pertahankan mode pilih supaya agent bisa menghapus ulang atau membatalkan.
- Toast ringkas (usulan): "{n} pesan dihapus, {m} gagal. Pesan yang gagal ditandai merah."
- Pesan yang disaring FE (tidak memenuhi syarat) sebaiknya ikut ditandai dengan alasan, bukan dibuang.

---

## 3. C02: toast error umum di panel detail (`showErrorToast`)

Fungsi `showErrorToast` (`ConversationChatDetails.tsx:35`) dipakai di **3 tempat** **[terbaca]**:

| Lokasi | Aksi di UI | Komponen modal |
|---|---|---|
| `ConversationChatDetails.tsx:96` | Assign **team** ke conversation | `AssignTeamSingleModal` |
| `:167` | Assign **member** (bisa banyak) | `AssignMemberMultipleModal` |
| `:217` | **Unassign** member | `UnAssignMemberModal` |

Isi toast = `err.response.data.message` dari BE. Teks cadangan "An unexpected error occurred." hanya muncul kalau errornya bukan AxiosError atau Error biasa. Pesan BE kandidat dari konstanta `error.constant.ts`: Team with ID {id} not found; Members not found or invalid member IDs provided; The following members have reached their maximum conversation limit: …; Failed to assign/unassign conversation with ID: {id}. **[belum dicek]** satu per satu di fungsi assign. Daftar ini kandidat dari konstanta, bukan hasil pelacakan jalur.

Catatan: kasus batas maksimum member tidak lewat toast ini. Kasus itu ditangani toast khusus (B01 / C01) lewat `skippedAssignees`.

---

## 4. C03: toast error aksi conversation (`runMutation`)

`runMutation` (`useConversationAction.ts:98-125`) membungkus semua aksi conversation tunggal. Kalau gagal, ia menampilkan `error.response.data.message` apa adanya. Kalau status 409, jadi warning (lihat bagian 1).

| Aksi | Hook | Muncul di mana (UI) | Sumber |
|---|---|---|---|
| Close | `useHandleCloseConversation` | Header chat room; quick action daftar | `ConversationChatRoomHeader.tsx:532`, `QuickAction.tsx:275` |
| Reopen | `useHandleReopenConversation` | Header chat room; quick action daftar | `ConversationChatRoomHeader.tsx:533`, `QuickAction.tsx` |
| Tandai dibaca / belum | `useHandleMarkReadConversation` | Quick action daftar; popover mention navigator | `QuickAction.tsx`, `MentionNavigatorPopover.tsx:180` |
| Spam / batal spam | `useHandleSpamConversation` | Quick action daftar | `QuickAction.tsx` |
| Bintang / lepas bintang | `useHandleStarConversation` | Quick action daftar | `QuickAction.tsx` |
| Pin / lepas pin (conversation) | `useHandlePinConversation` | Quick action daftar | `QuickAction.tsx` |
| Pull conversation | `useHandlePullConversation` | Tombol Pull di daftar | `PullButton.tsx:159` |
| Assign dari daftar | `useHandleAssignConversation` | Modal assign dari quick action | `QuickAction.tsx` |
| Junk / batal junk | `useHandleJunkConversation` | Quick action, modal alasan Junk | `QuickAction.tsx` |

**Aksi massal tidak memakai jalur ini [terbaca sebagian].** Aksi massal memakai mutasi `useBulk*`. Untuk `useBulkCloseConversation`, `onError` hanya `console.error` (`services/conversation/conversation.service.ts:378`), jadi **gagal massal tidak memunculkan toast error apa pun**. Mutasi bulk lain belum saya baca satu per satu **[belum dicek]**.

Pesan BE yang bisa muncul di toast ini: lihat bagian D di `conversation-messages-full-table.md` (D01-D25).

---

## 5. C04: Pindah ke Junk ditolak karena favorit atau spam

**Fakta [terbaca]:**
- Penolakan hanya ada di FE (`validateJunkAction`, `useConversationAction.ts:559`: `if (chat.isFavorite || chat.isSpam)`) dan memunculkan toast **error** `error-toast`.
- BE `markJunkedConversation` **tidak memeriksa** favorit atau spam. Ia langsung memproses.
- Aksi massal Junk (`ConversationChatListBulkAction.tsx:263-281`) **tidak punya pemeriksaan ini** sama sekali. Jadi single menolak, bulk meloloskan: perilakunya tidak konsisten.

**Kebutuhan (dari kamu):** seharusnya **warning**. Pindah ke Junk tetap jalan, dan flag favorit dan spam dicabut.

**Usulan:**
- Hapus penolakan di `validateJunkAction`. Lanjut ke modal alasan Junk.
- Saat konfirmasi: cabut `isFavorite` dan `isSpam`, lalu tampilkan **warning** (usulan): "Percakapan dipindahkan ke Junk. Tanda favorit dan spam dilepas." / "Conversation moved to Junk. Favorite and spam flags were removed."
- **Risiko yang perlu diperhatikan [inferensi]:** BE punya penghitung terpisah untuk favorit dan spam (`applyStarredCounter`, `applySpamCounter`). Kalau flag dicabut tanpa menurunkan penghitung, angka filter di sidebar bisa melenceng. Pencabutan sebaiknya dilakukan di BE dalam satu transaksi dengan Junk, bukan dua panggilan FE terpisah. Apakah `markJunkedConversation` di repository sudah membersihkan flag belum saya cek **[belum dicek]**.
- Berlaku untuk single dan bulk dengan perilaku yang sama.
- Teks `junk.error-toast` ("Messages that have been marked as favorites or spam cannot be moved…") jadi tidak terpakai.

---

## 6. C05: ganti akun WA channel gagal

Toast hanya berisi **judul** = pesan BE (tanpa deskripsi, `AdjustAccountModal.tsx:166`). Penyebab dari BE `changeAccountChannel` (`conversation.service.ts:7703`) **[terbaca]**:

| # | Penyebab | Pesan BE | Seberapa mungkin muncul |
|---|---|---|---|
| 1 | Conversation tidak ditemukan | pesan NotFound `Conversation` + id | Jarang |
| 2 | Conversation sudah **close** | Cannot change account channel on a closed conversation | Mungkin: conversation ditutup agent lain saat modal terbuka |
| 3 | Channel tujuan tidak ditemukan | NotFound `AccountChannel` + id | Jarang |
| 4 | Channel tujuan **tidak aktif** | Account channel {id} is {status} and cannot receive messages | Mungkin: channel putus antara daftar dimuat dan tombol Simpan ditekan |
| 5 | Platform beda | Account channel platform ({X}) does not match conversation platform ({Y}) | Jarang: modal sudah menyaring `WHATSAPP_WEB` dan status aktif |
| 6 | Sudah ada conversation **OPEN** dengan kontak yang sama di channel tujuan | Conversation already exists (HTTP 409) | **Kemungkinan paling nyata [inferensi]**: ini satu-satunya yang tidak disaring modal |

**Catatan UX:** kasus 6 tampil sebagai toast **error** "Conversation already exists" tanpa penjelasan. Penyebab yang benar: kontak ini sudah punya percakapan terbuka lewat nomor tujuan.

**Usulan teks (ID):**
- #2: "Tidak bisa mengganti akun: percakapan sudah ditutup."
- #4: "Akun {nomor} tidak aktif. Pilih akun lain."
- #6: "Kontak ini sudah punya percakapan terbuka lewat {nomor}. Buka percakapan itu atau pilih akun lain." (dengan tautan buka)
- Gunakan judul dan deskripsi, bukan hanya judul.

---

## 7. C07: tag tambah atau hapus gagal (kenapa pesan mentah)

**Penyebab "mentah" [terbaca]:**
- FE meneruskan `e.message` apa adanya (`use-conversation-tag-actions.ts:118,191`), tidak ada lapisan pemetaan.
- Untuk kegagalan, BE membungkus dengan template internal yang memuat **id Mongo**: `Failed to add tag to conversation with ID: {id}`, `Failed to remove tag to conversation with ID: {id}` (`conversation.service.ts` sekitar 6292, 6365). Id ini tidak berguna bagi agent.
- `TAG_NOT_FOUND`: "Tag with ID {id} not found" (tag sudah dihapus dari master).
- Teks duplikat "Tag has picked" (i18n `duplicate-error`) tata bahasanya janggal.

**Usulan (readable, tanpa perubahan BE):** petakan di FE berdasarkan status HTTP dan pola pesan.

| Kondisi | Teks usulan ID |
|---|---|
| 404 / tag tidak ditemukan | "Tag \"{nama}\" sudah tidak tersedia. Muat ulang daftar tag." |
| Duplikat (cek FE) | "Tag \"{nama}\" sudah dipilih." |
| 409 | "Tag sedang diubah di tempat lain. Coba lagi." |
| Lainnya | "Gagal menambahkan tag \"{nama}\". Coba lagi." (hapus: "Gagal menghapus tag …") |

Sertakan **nama tag** (FE punya `selected.name`). Jangan tampilkan id. Rollback hitungan filter pada hapus sudah ada, jadi tetap dipertahankan.

---

## 8. C10: kirim ulang pesan (retry) gagal

BE `retryMessage` (`message.service.ts:267`) memeriksa **berurutan** **[terbaca]**:

| # | Pemeriksaan | Pesan BE | Kode |
|---|---|---|---|
| 1 | Pesan tidak ada | NotFound `Message` | DATA_NOT_FOUND |
| 2 | Status pesan bukan FAILED (`:316`) | Message is not in FAILED status, cannot retry | MESSAGE_NOT_FAILED |
| 3 | Conversation tidak ada | NotFound `Conversation` | DATA_NOT_FOUND |
| 4 | Tidak ada account channel aktif (`:350` sekitar) | No active account channel found for this conversation | ACCOUNT_CHANNEL_ACTIVE_NOT_FOUND |
| 5 | **Status koneksi channel bukan active** (`:372`) | Message failed. Account channel disconnected. Please reconnect the account channel before retrying. | ACCOUNT_CHANNEL_DISCONNECTED |
| 6 | Jendela 24 jam habis (`:1149`) | Cannot send message: the 24-hour customer service window has expired. Please use a template message… (atau varian messaging window) | RE_ENGAGEMENT_WINDOW_EXPIRED |
| 7 | Akun dikeluarkan dari grup (`:401`) | Cannot send message: the connected account was removed from this group… | SELF_REMOVED_FROM_GROUP |

Catatan: untuk #7 BE juga mengirim event `WHATSAPP_SELF_REJOIN_CHECK` agar WhatsApp memeriksa ulang keanggotaan. Pesan yang gagal **tidak menyimpan alasan kegagalan**: skema pesan hanya punya `failedAt` dan status `FAILED`. Jadi bubble tidak bisa menjelaskan kenapa gagal kirim di awal.

**Kebutuhan (dari kamu):** kalau account channel disconnected, status account channel harus diperbarui, dan message input bar juga.

**Temuan yang menentukan solusinya [terbaca]:**
- Pemeriksaan #5 memakai **snapshot** `conversation.accountChannel[].connectionStatus`. Snapshot itu diperbarui lewat event `ACCOUNT_CHANNEL_UPDATED` dari channel-service ke `updateAccountChannelInfo` (`conversation.repository.ts:2317`). Jadi bila retry ditolak karena #5, **BE sudah tahu channel putus, sedangkan data FE yang basi**.
- Handler error retry FE (`ConversationChatroomBuble.tsx:306`) hanya menampilkan toast. Ia **tidak me-refetch** detail conversation, sehingga input bar tidak berubah.
- `updateConversationAccountChannel` (`conversation.service.ts:3374`) hanya menulis ke database, **tanpa emit socket ke FE** (di fungsi ini; emit di tempat lain belum dicek **[belum dicek]**). Jadi FE tidak diberi tahu secara langsung saat status channel berubah.
- Input bar memutuskan lewat `isAllChannelsInactive` (`Input.tsx`, `connectionStatus !== 'active'`) dan banner `DisconnectedAccountBanner`. Tapi `ChatRoomInputBase.tsx:247` memakai `=== 'inactive'` saja, jadi dua tempat memakai **aturan berbeda** (status `suspended` dst. diperlakukan beda).
- `ServiceError.code` di FE berisi **status HTTP** (`throw-service-error.ts`), bukan kode bisnis seperti `ACCOUNT_CHANNEL_DISCONNECTED`. Jadi FE hanya bisa mengenali kasus ini lewat pencocokan teks pesan, yang rapuh.

**Usulan:**
1. Saat error #5 (atau #4): FE memanggil `invalidateQueries` untuk `FETCH_CONVERSATIONS_DETAIL` dan daftar conversation. Dengan data baru, `Input.tsx` otomatis berganti ke `DisconnectedAccountBanner`. Tidak perlu perubahan BE untuk jalur ini.
2. BE menyertakan **kode bisnis** di body error agar FE tidak mencocokkan teks.
3. Untuk kasus lain (snapshot masih "active" padahal koneksi sebenarnya putus; pesan gagal di antrean outbound lewat `outbound-message.processor.ts:494,831`): butuh channel-service memperbarui status dan emit socket ke FE. Perlu diputuskan tim BE.
4. Samakan aturan input bar: pakai satu fungsi untuk "channel tidak aktif" di `Input.tsx` dan `ChatRoomInputBase.tsx`.
5. Teks per penyebab (usulan ID): #5 "Akun WhatsApp terputus. Hubungkan ulang akun, lalu coba lagi." #6 "Lebih dari 24 jam sejak pelanggan membalas. Kirim template pesan." #7 "Akun Anda dikeluarkan dari grup ini."

---

## 9. C11: unduh dokumen gagal

**Fakta [terbaca]:**
- Toast = `error.message ?? 'Failed to download document'` dengan judul `Download Failed` (hardcode EN) (`ConversationChatroomBuble.tsx:232`).
- `error.message` berasal dari `handleThrowServiceError`: pesan BE, atau teks generik `UNEXPECTED_ERROR` bila tidak ada.
- **Setelah toast error, FE tetap memanggil `triggerDownload(attachment.url, …)`** sebagai cadangan. Jadi pengguna bisa melihat "Download Failed" padahal unduhan dicoba lagi lewat URL langsung.
- Timeout request FE 60 detik (`hooks/useAxiosPrivateApi.ts:135`).

**Alasan gagal yang bisa dibedakan tanpa perubahan BE [inferensi dari status HTTP]:**

| Kondisi | Teks usulan ID |
|---|---|
| 404 | "File tidak ditemukan atau sudah dihapus." |
| 403 / 401 | "Anda tidak punya akses ke file ini." |
| 413 atau pesan memuat "size" | "File terlalu besar untuk diunduh." |
| Timeout / jaringan | "Koneksi lambat atau terputus. Coba lagi." |
| Lainnya | "Gagal mengunduh {nama file}. Coba lagi." |

**[belum dicek]:** kode pemeriksaan ukuran di jalur BE unduh media. Saya hanya menemukan batas ukuran di jalur **unggah** (`media.controller.ts:187`, `addMaxSizeValidator`). Jadi alasan "too large" untuk unduh belum terbukti ada. Tampilkan hanya bila BE benar-benar mengirimnya.

Catatan terkait ukuran **unggah** (F12): `MAX_FILE_SIZE` di konfigurasi memakai env dengan default 10485760 byte (10MB) (`libs/common/.../app.config.ts:20`), sedangkan konstanta `MAX_FILE_SIZE_MB = 20` (`base.constant.ts:152`). Kemungkinan inilah asal beda 10MB dan 20MB di FE. **[inferensi]** karena objek konfigurasi yang dipakai gateway belum saya pastikan.

---

## 10. C12, C13, C14: edit dan hapus pesan gagal (tambahkan alasan)

Alasan gagal berasal dari validasi BE yang sama (`validateMessageAction`) **[terbaca]**:

| Penyebab | Pesan BE (edit / hapus) | Teks usulan ID |
|---|---|---|
| Lewat 5 menit | Message edit/delete window has expired (5 minutes) | "Pesan hanya bisa diedit/dihapus dalam 5 menit setelah dikirim." |
| Bukan pesan keluar | Only outbound messages can be edited/deleted | "Hanya pesan yang Anda kirim yang bisa diedit/dihapus." |
| Pesan agent lain | You can only edit/delete your own messages | "Anda hanya bisa mengedit/menghapus pesan Anda sendiri." |
| Channel tidak mendukung (hanya Widget dan WhatsApp Web) | This channel does not support message editing/deletion | "Channel ini belum mendukung edit/hapus pesan." |
| Sudah dihapus | Message has already been deleted | "Pesan sudah dihapus." |
| Gagal di WhatsApp atau gagal simpan | Failed to edit/delete message with id {id} | "Gagal menghubungi WhatsApp. Coba lagi." |

**Rekomendasi:**
- FE memetakan pesan BE ke teks usulan lewat pencocokan awalan. Lebih baik BE mengirim kode bisnis (lihat bagian 8 poin 2).
- C12 (edit): perbaiki juga judul dan deskripsi yang **tertukar** (F2). Sekarang sudah terkonfirmasi di kode: `description: t('edit.error.title')`, `title: e.message ?? t('edit.error.description')` (`use-conversation-room-action.ts:69-72`).
- C14 (hapus massal): lihat bagian 2.
- Karena FE sudah memeriksa 5 menit dan status close sebelum tombol aktif (`isMessageEditable`), penyebab "lewat 5 menit" paling mungkin muncul bila pengguna membiarkan pesan terpilih terlalu lama. **[inferensi]**

---

## 11. C36, C38, C39: perjelas penyebab gagal

### C36: Add to ticket gagal

BE `addMessages` (`ticket.service.ts` sekitar 4334-4385) **[terbaca]**:

| Penyebab | Pesan BE | Teks usulan ID |
|---|---|---|
| Ticket tidak ditemukan | pesan TICKET_NOT_FOUND | "Ticket tidak ditemukan atau sudah dihapus." |
| Ticket **tidak OPEN** | Only active tickets can have bubbles appended | "Pesan hanya bisa ditambahkan ke ticket yang masih aktif." |
| Tidak ada pesan dipilih | At least one message ID is required | "Pilih minimal satu pesan." |
| **Melebihi 50 bubble** | Bubble limit reached. Max 50 customer bubbles per ticket | "Ticket ini sudah mencapai batas 50 pesan pelanggan. Pilih lebih sedikit atau buat ticket baru." |

Catatan penting **[inferensi]**: setelah validasi, BE hanya mengirim event `TICKET_MESSAGES_REQUESTED` secara asinkron lalu langsung menjawab sukses. Jadi toast sukses di FE bisa muncul walau penyinkronan pesan ke ticket gagal belakangan. Kegagalan di tahap itu tidak sampai ke pengguna.

### C38: Kirim screenshot ke webhook gagal

Pesan BE dari `SCREENSHOT_ERROR_MESSAGE` (`screenshot-errors.constants.ts`, dipakai di `screenshot.service.ts`) **[terbaca]**:

| Penyebab | Pesan BE | Teks usulan ID |
|---|---|---|
| URL webhook belum diatur | Webhook URL not found, create URL in settings page. | "URL webhook belum diatur. Atur di Pengaturan Screenshot." |
| API key tidak ada | No API key found | "API key perusahaan belum dibuat." |
| Variabel utama kosong di setting | Main variable should not be empty, try update your setting | "Variabel utama belum diatur di Pengaturan Screenshot." |
| Variabel tampil kosong di setting | Visible variables should be defined, try update your setting | "Variabel yang ditampilkan belum diatur." |
| Metadata screenshot kosong | Screenshot metadata should not be empty | "Data kontak untuk screenshot kosong." |
| Metadata tidak memuat variabel utama | Metadata should contain main variable '{key}' | "Data kontak tidak memiliki field '{key}'." |
| Nilai variabel utama kosong | Metadata '{key}' should not be empty | "Field '{key}' pada kontak masih kosong." |
| **Webhook tujuan membalas bukan 200** (setelah beberapa kali coba ulang) | HTTP {status}: {isi respons} | "Server tujuan menolak (HTTP {status})." |
| Lainnya | Failed send screenshot webhook / Unknown error | "Gagal mengirim ke webhook. Coba lagi." |

Penyebab-penyebab ini sebenarnya **bisa ditindaklanjuti oleh admin** (isi pengaturan), tapi teksnya bahasa Inggris dan tidak bilang siapa yang harus berbuat apa. Pengiriman memakai retry internal (`RETRY_COUNT`, `DELAY_RETRY_TIME`), jadi pengguna bisa menunggu lama sebelum error muncul. **[belum dicek]** nilai persisnya.

### C39: Screenshot gagal dibuat

**[terbaca]:**
- Toast = `error.message`, atau **`JSON.stringify(error)`** bila bukan Error (`onSubmitError`, `use-submit-conversation-screenshot.ts`). Bisa menampilkan JSON mentah.
- Bila gambar ke storage gagal diunggah, `handlePostMediaToServer` hanya `console.error` lalu mengembalikan `undefined`. Pemanggil lalu menampilkan teks `screenshot.credential-error` (**penyebab sebenarnya tersembunyi**: unggahan gagal, misalnya file terlalu besar atau jaringan, tampil sebagai masalah kredensial). Teks key itu belum saya baca ulang **[belum dicek]**.
- Di jalur pengambilan gambar, `handleShowErrorToast({ error: error as string })` meneruskan objek Error sebagai deskripsi toast. Apakah toast merendernya dengan benar belum saya uji **[belum dicek]**.

**Penyebab yang perlu dibedakan:** (a) gagal merender gambar (ambil viewport atau gabung metadata); (b) gagal unggah ke storage; (c) conversation atau media tidak ada; (d) validasi BE saat menyimpan (`Failed to create screenshot`, plus validasi variabel pada bagian C38).

**Usulan:** tangkap tiap tahap dengan kode alasan sendiri: "Gagal mengambil gambar", "Gagal mengunggah gambar ({alasan})", "Gagal menyimpan screenshot ({alasan BE})". Hapus pemakaian `credential-error` untuk kegagalan unggah.

---

## 12. Rangkuman perubahan yang dibutuhkan

| Item | Perubahan | FE | BE |
|---|---|---|---|
| B02/B03 | Reopen konflik: buka conversation yang sudah terbuka | Ya | Ya: kembalikan `existingConversationId` (single), `skipped[]` (bulk) |
| B05/C14 | Sorot pesan yang gagal dihapus | Ya | Ya: kembalikan `results[]` per pesan |
| C02, C03 | Detail lokasi | Hanya dokumen | Tidak |
| C03 (bulk) | Aksi massal gagal tidak ada toast | Ya (cek semua mutasi bulk) | Tidak |
| C04 | Junk: ubah jadi warning, cabut flag | Ya | Disarankan: cabut flag dan penghitung di BE dalam satu transaksi |
| C05 | Teks penyebab | Ya | Opsional |
| C07 | Pesan tag readable | Ya | Tidak |
| C10 | Refetch detail conversation + samakan aturan input bar | Ya | Opsional: kode bisnis di body error. Perlu keputusan untuk status channel realtime |
| C11 | Teks alasan unduh, tinjau fallback `triggerDownload` | Ya | Tidak |
| C12-C14 | Teks alasan dari validasi BE; perbaiki judul tertukar (F2) | Ya | Opsional: kode bisnis |
| C36 | Teks penyebab | Ya | Tidak (kegagalan asinkron butuh keputusan terpisah) |
| C38, C39 | Teks penyebab; pisahkan tahap gagal | Ya | Tidak |

**Keputusan yang masih perlu kamu putuskan:**
1. Bulk reopen: cukup warning dengan tautan Buka per item (rekomendasi saya), atau langsung membuka salah satu?
2. Hapus massal: pesan yang disaring FE (di luar 5 menit dan sebagainya) ikut ditandai dengan alasan, atau tetap dibuang diam-diam seperti sekarang? Rekomendasi saya: ditandai.
3. Junk dengan flag favorit atau spam: pencabutan flag dikerjakan di BE (transaksi tunggal, penghitung ikut turun), atau FE dua panggilan? Rekomendasi saya: BE.
4. Kode bisnis di body error BE: mau ditambahkan agar FE tidak mencocokkan teks pesan?
