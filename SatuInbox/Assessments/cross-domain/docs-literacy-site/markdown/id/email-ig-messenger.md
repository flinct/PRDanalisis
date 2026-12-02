# Email, Instagram, Messenger

> Channel · ok · `email-ig-messenger`

Selain WhatsApp dan Livechat, SatuInbox menerima pesan dari Email (IMAP/SMTP), Instagram DM, dan Facebook Messenger. Semuanya masuk ke Inbox yang sama.

Audiens: Admin · Acuan: 4 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Email, Instagram, dan Messenger

Tiga channel non-WhatsApp yang masuk ke Inbox yang sama. Masing-masing punya cara menghubungkan dan batasan pengiriman sendiri, jadi dibahas terpisah di halaman ini.

## Di mana channel ini diatur

Terverifikasi di dev-app: WhatsApp API dan WhatsApp Web masing-masing punya halaman sendiri, tetapi **Email, Instagram, Messenger, dan Widget semuanya diatur dari satu halaman**: **Pengaturan → Saluran → Add-ons channel**. Membuka alamat terpisah seperti `/settings/channels/instagram` atau `/settings/channels/email` menghasilkan **404**.

| Channel | Aksi yang terlihat |
| --- | --- |
| WhatsApp API | Tombol Hubungkan pada bagiannya |
| WhatsApp Web | Tombol Hubungkan Akun |
| Email | Hubungkan Akun; akun yang ada bisa Aktifkan Mailbox atau Putuskan |
| Instagram | Tombol Hubungkan Akun |
| Facebook Messenger | Tombol Hubungkan Akun |
| Widget | Tombol Hubungkan Akun |

> **Kalau sebuah channel menampilkan "Tidak Ada Data"** — Itu berarti belum ada akun terhubung untuk channel tersebut, bukan berarti channel-nya tidak tersedia. Tombol **Hubungkan Akun** tetap ada di bagian itu.

## Email (IMAP/SMTP)

Email dihubungkan dengan kredensial IMAP untuk menerima dan SMTP untuk mengirim. Sebelum disimpan, koneksi diuji lebih dulu.

| Yang perlu disiapkan | Keterangan |
| --- | --- |
| Alamat email | Kotak email yang akan dipakai |
| Server IMAP | Host dan port dari penyedia email Anda |
| Server SMTP | Host dan port untuk pengiriman |
| Kredensial | Sering kali berupa "app password", bukan password akun biasa |

> **Balasan email** — Email masuk dibuatkan percakapan atau digabungkan ke percakapan berjalan menurut aturan pengenalan pelanggan yang Anda pilih pada pengaturan channel. Threading mengikuti header email, jadi balasan pelanggan dengan subjek yang sama tetap berada di utas yang benar.

## Facebook Messenger

Messenger adalah channel add-on: satu halaman Facebook menjadi satu akun channel, dan biayanya dihitung per halaman per bulan (lihat [Langganan & Harga](langganan.md)).

### Syarat
- Punya halaman Facebook (Facebook Business Page).
- Anda admin pada halaman tersebut.
- Akses Admin di SatuInbox.

### Alur menghubungkan
1. Buka marketplace channel dan pilih **Facebook Messenger**.
1. Masuk dengan akun Facebook dan pilih satu halaman.
1. Sistem memeriksa izin dan koneksi halaman. Bila izin kurang, penyambungan diblokir dan sistem menyebut izin mana yang belum lengkap.
1. Tinjau tagihan: biaya prorata periode berjalan dan biaya bulanan berulang ditampilkan sebelum aktivasi.
1. Konfirmasi tagihan, lalu aktivasi. Halaman muncul sebagai akun channel aktif dan tercatat pada tagihan berikutnya.

Kemajuan penyiapan disimpan sebagai draf selama 24 jam, jadi Anda bisa menutup wizard dan melanjutkan nanti. Membatalkan di langkah tagihan berarti tidak ada aktivasi dan tidak ada tagihan.

### Jendela balasan 24 jam

Balasan hanya bisa dikirim dalam **24 jam** sejak pesan terakhir pelanggan. Di luar jendela itu pengiriman diblokir dengan penjelasan dan langkah lanjutan. Untuk halaman yang punya izin tambahan, tersedia perpanjangan balasan manual terbatas (hingga 7 hari).

### Status dan pemulihan
- Status koneksi, waktu pesan sukses terakhir, dan indikator laju error ditampilkan di detail channel.
- Bila koneksi putus, sistem mencoba menyambung ulang otomatis beberapa kali dalam 10 menit, lalu berhenti dan meminta penyambungan manual.
- Admin mendapat notifikasi di aplikasi bila channel terputus lebih dari 5 menit.
- Channel bisa dinonaktifkan tanpa kehilangan riwayat: pesan masuk berhenti dan pengiriman diblokir, tetapi percakapan lama tetap bisa dibaca.

## Instagram

Instagram dihubungkan lewat OAuth dan menerima **DM** serta **komentar** yang masuk ke Inbox. Setiap akun Instagram menjadi satu akun channel sendiri dan biayanya mengikuti skema add-on per akun.

Izin yang diminta mencakup akses pesan dan komentar pada akun tersebut; kalau izin tidak lengkap, penyambungan diblokir dengan pesan yang menyebut kekurangannya.

## Telegram (add-on)

> **Status** — Telegram adalah add-on berbayar. Pada rilis 2.8.3 channel ini tidak ditampilkan di halaman checkout. Bila Anda tidak melihatnya sebagai pilihan, itu bukan kesalahan konfigurasi — hubungi admin langganan Anda untuk ketersediaannya.

## TikTok

> **Segera** — Integrasi TikTok masih dalam tahap riset dan belum menjadi channel yang bisa dihubungkan.

**Terverifikasi:** kata "tiktok" tidak muncul sama sekali di kode antarmuka aplikasi, dan TikTok tidak terdaftar di halaman **Add-ons channel**. Jadi belum ada jejaknya, bukan sekadar disembunyikan.

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Akses ditolak | Peran tanpa hak menghubungkan channel |
| Kanal tidak ditemukan | Akun channel yang dituju tidak ada |
| Anda tidak dapat mengirim pesan karena channel terputus. Silakan sesuaikan di pengaturan. | Channel terputus saat agen mencoba mengirim |
| Percakapan ini tidak aktif karena pelanggan tidak merespons dalam 24 jam. | Balasan di luar jendela 24 jam |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Add ons/Facebook messager/PRD Facebook messager.md`
- `Feature List/satuinbox-feature-list.md`
- `PRD/Add ons/PRD Add ons.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Ringkasan Channel](channel-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Livechat Widget](livechat-widget.md)
- [Langganan & Harga](langganan.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
