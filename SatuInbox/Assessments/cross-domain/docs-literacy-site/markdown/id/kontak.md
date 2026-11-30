# Kontak

> Kontak & Sales · ok · `kontak`

Kontak adalah kumpulan pelanggan Anda — satu kontak per pelanggan, bukan satu per channel. Kontak dipakai bersama oleh Inbox, Ticket, dan Sales, dan menjadi dasar penargetan Broadcast.

Audiens: Admin · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Kontak

Kumpulan pelanggan Anda — satu kontak per pelanggan, bukan satu per channel. Kontak dipakai bersama oleh Inbox, Ticket, dan Sales, dan menjadi dasar penargetan Broadcast.

## Identitas kontak
- Hanya ada **satu kontak global per pelanggan**.
- Nomor telepon yang sudah dinormalisasi menjadi kunci identitas.
- Deteksi duplikat memakai nomor ternormalisasi tersebut — bukan kecocokan teks mentah.
- Satu kontak bisa punya beberapa identitas channel (WhatsApp, Instagram, Email) sekaligus.

## Siapa yang bisa membuka halaman Kontak
**

| Peran | Akses |
| --- | --- |
| Admin | Seluruh kontak organisasi |
| Supervisor | Hanya kontak dalam cakupan Team Inbox-nya |
| Agen | Tidak punya akses ke halaman Kontak; muncul Akses ditolak |

Bila supervisor membuka kontak di luar cakupannya lewat tautan langsung, hasilnya juga *Akses ditolak* dengan tombol kembali.

## Daftar kontak

Terverifikasi di dev-app: halaman **Kontak** punya tombol **Sync Kontak** dan **Tambah kontak baru**, tiga filter di atas tabel (**Semua tipe penjualan**, **Semua kanal**, **Pilih tag**), dan tabel dengan **enam kolom**.

| Kolom | Isi |
| --- | --- |
| Nama | Nama kontak |
| Tipe Penjualan | Mis. Prospek Baru |
| Kantor | Nama kantor; "—" bila kosong |
| Kontak Utama | Nomor telepon, email, atau ID grup WhatsApp |
| Dibuat | Tanggal kontak dibuat |
| Tag | Tombol Tambah tag bila belum ada tag |

Daftar dipaginasi **25 per halaman** dengan penghitung di bawah tabel (mis. "showing 25 of 17537") dan navigasi nomor halaman. Setelah sync, muncul notifikasi hasil seperti "50 kontak baru di Team Inbox Anda, 6336 dilewati".

| Fungsi | Detail |
| --- | --- |
| Pencarian | Nama, kantor, dan nilai kontak utama |
| Filter tag | Bisa lebih dari satu; hanya kontak yang cocok dengan semua tag terpilih yang tampil |
| Filter channel asal | Menyaring kontak berdasarkan channel yang dimiliki |
| Reset filter | Mengembalikan ke keadaan sebelum filter |
| Urutan | Berdasarkan kolom yang dipilih |

Filter yang dipakai tetap bertahan selama sesi, termasuk saat halaman dimuat ulang. Bila pencarian tidak menghasilkan apa pun, muncul *Belum Ada Kontak*.

## Panel detail kontak

Detail kontak tampil sebagai panel di samping daftar dan berisi data kontak, tag, serta riwayat percakapan. Perubahan disimpan per field dan langsung berlaku.

## Tag sebagai segmen

Tag pada level kontak dipakai untuk segmentasi: ia yang membuat penargetan Broadcast bisa dilakukan per kelompok, tanpa membuat daftar manual berulang. Tag bisa diatur dari daftar kontak maupun dari panel kontak yang tertanam di Detail Percakapan dan Detail Ticket.

## Panel kontak di dalam percakapan dan ticket

Agar tidak perlu berpindah halaman, panel kontak juga tersedia langsung di Detail Percakapan dan Detail Ticket. Dari sana Anda bisa:
- Melihat data kontak yang sedang tertaut.
- Menautkan percakapan/ticket ke kontak yang sudah ada.
- Membuat kontak baru dengan data minimal bila pelanggannya belum ada.
- Mengubah field kontak tanpa keluar dari pekerjaan.

## Dari kontak ke Broadcast

Tombol **Kirim pesan** membuka halaman pembuatan Broadcast di tab baru dengan target kontak tersebut dan channel yang dipilih sudah terisi. Tombol ini hanya muncul untuk peran yang punya hak Broadcast.

## Batas yang perlu diketahui
- Impor massal dan ekspor kontak belum tersedia.
- Penggabungan kontak (merge) belum tersedia — duplikat dicegah saat pembuatan, bukan digabung belakangan.
- Kontak grup (banyak partisipan) bukan model kelas satu; diperlakukan sebagai kasus terbatas.

## Pesan yang mungkin muncul

| Pesan | Kapan |
| --- | --- |
| Akses ditolak | Peran tanpa hak, atau kontak di luar cakupan |
| Belum Ada Kontak | Pencarian tidak menemukan hasil |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Contact/PRD Contact.md`
- `PRD/Contact/PRD Contact - context and visibility.md`
- `Memory/global-memory.md`

## Halaman terkait
- [Leads & Pipeline](leads.md)
- [Daftar Chat & Navigasi](chat-list.md)
- [Detail Percakapan](detail-percakapan.md)
- [Membuat Broadcast](broadcast-kirim.md)
- [Peran & Hak Akses](peran-akses.md)
