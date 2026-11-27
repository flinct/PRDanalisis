# Chat Room

> Inbox & Percakapan · ok · `chat-room`

Chat Room adalah tempat agen membalas pelanggan. Semua yang terjadi di sini — kirim pesan, kirim media, pin, catatan internal — akan langsung terlihat di Daftar Chat tanpa perlu memuat ulang.

Audiens: Agen · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Chat Room

Tempat satu percakapan dibaca dan dibalas. Semua aksi yang mengubah percakapan — kirim, pin, tutup, tugaskan — berawal dari sini, dan hasilnya langsung terlihat di Daftar Chat.

## Apa yang ada di header room

Terverifikasi di dev-app: header room berisi avatar kontak, nama kontak, tombol **Tutup**, dan tombol **Cari pesan**. Composer di bawah memakai placeholder **"Ketik Pesan"** dengan tombol **Kirim**.

| Elemen | Isi |
| --- | --- |
| Identitas pelanggan | Avatar (atau ikon channel bila tidak ada foto), ikon channel, dan nama sesuai aturan channel |
| Aturan nama per channel | WhatsApp 1:1 memakai nomor/nama kontak; grup memakai nama grup; Livechat memakai nama pengisi form atau "Guest" + ID |
| Indikator kehadiran | Titik hijau bila channel mendukung status online (mis. WhatsApp, Livechat) |
| Hitungan SLA | Berwarna sesuai sisa waktu: hijau >50%, kuning ≤50%, merah ≤10% atau lewat batas |
| Aksi | Screenshot (bila add-on aktif), Tutup, dan menu ⋮ (ubah alias, hold/resume, pengingat) |

## Mengirim pesan
1. Klik kolom pesan, ketik teks (maksimal 2000 karakter per pesan).
1. Tekan **Enter** untuk mengirim, atau **Ctrl+Enter** untuk menambah baris baru.
1. Untuk melampirkan berkas: tempel dari clipboard (Ctrl+V) atau seret berkas ke kolom pesan. Pratinjau muncul sebelum diunggah.
1. Untuk template siap pakai, pilih dari dropdown **Quick Reply** — teks template masuk ke kolom dan bisa Anda ubah sebelum kirim.

> **Batasan lampiran** — Ukuran maksimum 100 MB per berkas. Format yang tidak didukung atau ukuran berlebih ditolak dengan pesan *File tidak didukung atau melebihi 100MB*.

## Status pesan keluar

| Status | Tampilan | Arti |
| --- | --- | --- |
| Menunggu | Spinner | Sedang dikirim |
| Terkirim | Satu centang ✓ | Sudah keluar dari server |
| Diterima | ✓✓ abu-abu | Sampai ke perangkat pelanggan |
| Dibaca | ✓✓ biru | Dibuka pelanggan (bila channel mendukung) |
| Gagal | Merah + ikon coba lagi | Pengiriman gagal |

Pesan gagal dicoba ulang otomatis maksimal tiga kali dengan jeda lima detik. Kalau channel-nya sedang tidak aktif, sistem menampilkan permintaan login ulang.

## Balas, pin, dan aksi pesan

| Aksi | Cara pakai |
| --- | --- |
| Balas (quote) | Balasan menampilkan kutipan pesan asal di atasnya; klik kutipan untuk melompat ke pesan aslinya |
| Pin | Sematkan pesan penting; pesan tersemat muncul di bagian tersendiri dan bisa diklik untuk menuju pesan asal |
| Salin | Menyalin isi pesan |
| Pilih beberapa | Pilih beberapa pesan sekaligus untuk menyalin atau membuat ticket dari pilihan tersebut |

## Catatan internal

Catatan internal adalah pesan yang hanya terlihat oleh tim — warnanya dibedakan agar tidak tertukar dengan balasan ke pelanggan. Catatan internal **tidak dihitung** sebagai balasan agen untuk metrik FRT.

## Quick Reply dan Macro

Template siap pakai bisa dimasukkan lewat dropdown Quick Reply. Macro memakai pemicu `/` di kolom pesan dan diperuntukkan untuk otomasi/aksi cepat yang disiapkan Admin atau Supervisor. Template yang sedang dipakai bisa diubah oleh Admin/Supervisor — perubahannya berlaku untuk pemakaian berikutnya.

## Mencari di dalam percakapan

Pencarian di dalam room hanya mencari pada **percakapan yang sedang terbuka** — berbeda dari pencarian global. Hasil disorot, ada navigasi hasil berikutnya/sebelumnya, penghitung hasil, dan filter tanggal.

## Navigasi ke pesan yang belum dibaca

Saat membuka percakapan yang punya pesan belum dibaca, room langsung melompat ke pesan belum-terbaca pertama dengan penanda "Unread messages" — bukan ke pesan paling bawah. Bila Anda disebut (mention) di percakapan grup, tersedia navigasi langsung ke balon chat tempat mention itu berada.

## Pesan khusus dari WhatsApp

Voice note, kartu kontak, dan balon khusus lain tampil sebagai bentuk pesan tersendiri di dalam balon chat, mengikuti warna masuk/keluar. *Reply privately* dari grup bisa diklik untuk membuka pesan aslinya di grup.

## Yang belum tersedia

> **Segera** — Pengingat chat (room reminder), snooze percakapan, dan hold/resume dari header room belum tersedia. Ketiganya tidak muncul sebagai aksi di room sampai dirilis.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Room.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Daftar Chat & Navigasi](chat-list.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Detail Percakapan](detail-percakapan.md)
- [Filter & Pencarian](filter-cari.md)
- [WhatsApp Web (QR)](wa-web.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Gagal mengunggah file | Berkas gagal diunggah (jaringan atau izin) |
| Gagal mengunggah media | Media (gambar/video) gagal diunggah |
| Gagal mengunggah gambar | Gambar pada atribut percakapan gagal diunggah |
| Could not request messages | Permintaan riwayat pesan lama gagal |
| No older messages available | Riwayat sudah habis, tidak ada pesan lama lagi |
| Conversation already exists | Membuka ulang percakapan yang ternyata masih aktif |
