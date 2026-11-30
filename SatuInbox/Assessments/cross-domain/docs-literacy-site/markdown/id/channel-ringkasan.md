# Ringkasan Channel

> Channel · dev · `channel-ringkasan`

Channel adalah jenis jalur pesan; Account Channel adalah akun konkret di dalamnya. Satu organisasi bisa punya beberapa channel sekaligus, dan tiap akun bisa dimasukkan ke Team Inbox yang berbeda.

Audiens: Admin · Supervisor · Acuan: 4 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Channel & Account Channel

Channel adalah jenis jalur pesan; Account Channel adalah akun nyata di dalamnya. Memahami bedanya membuat Anda tidak salah menambahkan akun ke tim yang salah.

## Tiga lapis yang perlu dibedakan

| Lapis | Contoh | Fungsinya |
| --- | --- | --- |
| Platform / channel | WhatsApp Web, WhatsApp API, Instagram, Messenger, Email, Livechat Widget | Jenis jalur pesan yang didukung produk |
| Account Channel | Satu nomor WhatsApp, satu Page Facebook, satu kotak email | Akun nyata yang menerima pesan |
| Team Inbox | "Tim Penjualan", "Support Produk A" | Siapa yang bertanggung jawab atas akun tersebut |

Satu channel bisa punya banyak account channel; satu account channel masuk ke satu Team Inbox.

## Daftar channel yang tersedia
[](wa-web.md)[](wa-api.md)[](livechat-widget.md)[](email-ig-messenger.md)[](email-ig-messenger.md)[](email-ig-messenger.md)[](email-ig-messenger.md)

| Channel | Cara menghubungkan | Halaman |
| --- | --- | --- |
| WhatsApp Web | Pindai QR atau Pairing Code dari ponsel | WhatsApp Web (QR) |
| WhatsApp API | OAuth Meta / embedded signup | WhatsApp API |
| Livechat Widget | Pasang script di website | Livechat Widget |
| Email | IMAP/SMTP | Email, Instagram, Messenger |
| Instagram | OAuth + webhook DM/komentar | Email, Instagram, Messenger |
| Facebook Messenger | OAuth Page | Email, Instagram, Messenger |
| Telegram | Add-on | Email, Instagram, Messenger |

## Operasi yang tersedia untuk account channel
- Tambah, ubah nama, dan hapus akun.
- Sambungkan ulang (reconnect) dan putuskan (disconnect) tanpa menghapus riwayat percakapan.
- Tandai satu akun sebagai **main account** — dipakai ketika sebuah fitur perlu memilih akun secara otomatis.
- **Restore** akun yang sudah diputus agar credential lama dipakai kembali tanpa memindai ulang bila masih valid.
- Kelompokkan akun dalam grup akun untuk pengelolaan bersama.
- Operasi massal untuk beberapa akun sekaligus.

## Biaya channel

Sebagian channel merupakan add-on berbayar dengan skema per akun per bulan, dan biayanya mengikuti langganan organisasi Anda. Dokumentasi ini tidak menjabarkan angka — lihat halaman [Langganan & Harga](langganan.md).

> **Catatan tentang channel add-on** — Penambahan channel berbayar biasanya melewati konfirmasi tagihan sebelum aktif. Bila konfirmasi dibatalkan, channel tidak diaktifkan dan tidak ada tagihan yang dibuat.

## Yang perlu diperiksa sebelum menambah channel
- Anda punya hak akses Admin (menambah channel bukan aksi untuk agen).
- Kredensial akun tersedia — akses admin ke Page Facebook, kotak email dengan IMAP aktif, atau ponsel yang memegang nomor WhatsApp.
- Rencana penempatan: account channel ini masuk ke Team Inbox mana.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Add ons/PRD Add ons.md`
- `PRD/Add ons/Whatsapp official/PRD Whatsapp official.md`

## Halaman terkait
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
- [Livechat Widget](livechat-widget.md)
- [Email, Instagram, Messenger](email-ig-messenger.md)
- [Team Inbox](team-inbox.md)
