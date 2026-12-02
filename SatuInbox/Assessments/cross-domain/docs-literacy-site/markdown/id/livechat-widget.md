# Livechat Widget

> Channel · ok · `livechat-widget`

Livechat Widget adalah jendela chat yang dipasang di website Anda, terhubung ke Inbox yang sama dengan channel lain. Semua pengaturan penampilan, form, topik, dan kode instalasinya ada di satu tempat.

Audiens: Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Livechat Widget

Jendela chat yang dipasang di website Anda dan terhubung ke Inbox yang sama dengan channel lain. Pengunjung website bisa langsung bertanya tanpa berpindah ke WhatsApp.

## Tab di halaman Widget

Terverifikasi di dev-app: empat tab berikut, dengan tombol simpan berlabel **Simpan & Aktifkan**.

| Tab | Isi |
| --- | --- |
| Penampilan | Panel: Pesan Selamat Datang, Pesan Ucapan, Pesan Perkenalan, Pesan Away Mode, Tema & Merek Widget, Preferensi Lainnya, Transkrip Email — plus pratinjau widget di sisi kanan |
| Form Widget | Form Default (Nama/Email/Telepon) dan Form Kustom, dengan tombol Tambah Field Baru bertipe Text atau Number |
| Akun Widget | Tabel akun widget dengan kolom Nama tampilan, Topik, Sub topik, Status; ada tombol Akun baru dan aksi Edit per baris |
| Instalasi | Potongan kode dan tombol salin |

## Mengaktifkan dan menampilkan widget
1. Buka **Pengaturan → Widget**.
1. Di tab **Penampilan**, atur pesan dan tema widget. Setelah selesai, tekan **Simpan & Aktifkan** — tombol inilah yang mengaktifkan widget. Selama belum disimpan dan diaktifkan, widget tidak tampil di website.
1. Isi **Greeting message** dan **Introduction message**. Pratinjau di sisi kanan berubah langsung saat Anda mengetik.
1. Atur **Tema & Merek Widget**: bentuk launcher (Default atau With title), tipe launcher (Ikon atau Gambar), warna tema, dan logo tajuk.
1. Aktifkan preferensi bila perlu: suara pesan masuk dan **Whitelabel widget** (menghilangkan merek Satuinbox).
1. Klik **Simpan & Aktifkan**.

| Field | Batasan |
| --- | --- |
| Greeting message | 0–200 karakter |
| Introduction message | 0–300 karakter |
| Judul launcher | 0–30 karakter (wajib bila bentuk launcher "With title") |
| Gambar launcher | PNG, JPG, JPEG, WEBP; maksimal 5 MB; minimal 64×64 px |
| Warna tema | HEX #RRGGBB, dari palet atau pemilih warna kustom |
| Logo tajuk | PNG, JPG, JPEG, WEBP, GIF; maksimal 2 MB |

Gambar launcher tidak diregangkan — rasio aslinya dipertahankan. Kalau gambar berbentuk persegi panjang, gambar ditengahkan dengan padding. Gambar tanpa transparansi ditampilkan apa adanya.

## Form sebelum chat

Form mengumpulkan konteks sebelum percakapan dimulai. Field bawaan Nama, Email, dan Telepon bisa ditandai wajib atau opsional. Field tambahan bisa dibuat dengan tipe **Text** atau **Number**.
- Maksimal 10 field.
- Label tiap field 1–30 karakter.
- Percakapan tidak bisa dimulai sebelum field wajib terisi dan valid.
- Nilai yang dikirim tersimpan sebagai konteks percakapan di panel Detail Percakapan.
- Field yang dihapus tidak lagi muncul untuk pengunjung baru; percakapan lama tetap menyimpan nilai historisnya.

## Akun Widget, topik, dan sub topik

Satu akun widget mewakili satu pemasangan (embed) di website. Topik dan sub topik yang Anda set menempel ke percakapan sebagai tag — inilah yang dipakai aturan routing di Inbox untuk mengarahkan percakapan ke Team Inbox yang tepat.

`text

**Widget Support System**` — HUB Bandung Tag: Penjualan `
**Widget Landing Promo**` — HUB Jakarta `
`

Setiap percakapan yang lahir dari widget otomatis diberi tag **Live Chat**, ditambah topik/sub topik akun widget yang dipakai. Kalau daftar topik berubah, percakapan lama tetap memakai tag historisnya.

## Instalasi
1. Buka tab **Instalasi**.
1. Klik **Copy code** — potongan kode berisi identitas akun widget Anda.
1. Tempelkan di bagian `<head>` website.
1. Muat ulang halaman website dan pastikan launcher muncul tanpa error di konsol.

Bila widget tidak muncul, tab Instalasi menampilkan status **Not installed** beserta panduan singkat. Penyebab paling umum adalah kebijakan keamanan website (CSP) yang memblokir script.

## Mengendalikan widget dari website (untuk developer)

Widget menyediakan API JavaScript publik yang memungkinkan website Anda mengatur sesi pengunjung dan visibilitas widget — termasuk menampilkan atau menyembunyikan launcher, membuka/menutup chat, mengisi data sesi pengunjung, dan menghapus sesi. Panggilan yang dilakukan sebelum widget siap akan diantrikan dan dijalankan setelah widget siap.

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Topik wajib diisi! | Akun widget disimpan tanpa topik |
| Sub topik wajib diisi! | Sub topik dikosongkan padahal topik sudah dipilih |
| Nama tampilan wajib diisi! | Nama tampilan akun widget kosong |
| Tipe file tidak valid. Hanya gambar yang diizinkan | Berkas launcher atau logo bukan PNG, JPG, JPEG, WEBP, atau GIF |
| Ekstensi file {name} tidak valid. Silakan unggah file dengan format yang diperbolehkan | Ekstensi berkas di luar daftar yang diizinkan |
| Gagal mengaktifkan akun | Aktivasi akun widget gagal di sisi server |
| Gagal membuat akun widget | Pembuatan akun widget gagal |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Widget/PRD Widget.md`
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Ringkasan Channel](channel-ringkasan.md)
- [Team Inbox](team-inbox.md)
- [CSAT](csat.md)
- [Webhook: Transkrip Livechat](webhook-transkrip.md)
