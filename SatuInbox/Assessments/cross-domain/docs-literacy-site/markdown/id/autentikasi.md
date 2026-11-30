# Autentikasi & Kata Sandi

> Pengaturan · ok · `autentikasi`

Bagian ini menjelaskan masuk ke aplikasi, memverifikasi email, dan memulihkan akses ketika kata sandi terlupa atau perlu diganti.

Audiens: Semua peran · Acuan: 3 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Autentikasi

Rangkaian langkah untuk membuktikan bahwa Anda pemilik akun: masuk, verifikasi email, dan pemulihan bila kata sandi terlupa. Semuanya harus berjalan sebelum fitur lain bisa dipakai.

## Masuk
1. Buka alamat aplikasi SatuInbox.
1. Masukkan identitas akun (email atau nama pengguna) dan kata sandi.
1. Klik **Masuk**. Bila organisasi Anda punya lebih dari satu workspace, pilih workspace yang dituju.

> **Kenapa login bisa lambat beberapa detik** — Setelah masuk, aplikasi menyiapkan data workspace lebih dulu (sidebar, daftar percakapan, notifikasi). Proses ini sengaja ditampilkan sebagai halaman pemuatan, bukan layar kosong, agar Anda tahu sistem sedang bekerja.

## Verifikasi email

Setelah mendaftar, akun perlu diverifikasi lewat tautan yang dikirim ke email Anda. Tautan verifikasi punya masa berlaku terbatas; bila sudah kedaluwarsa, minta tautan baru dari halaman verifikasi.

Selama email belum diverifikasi, sebagian fitur belum bisa dipakai — termasuk mengundang anggota dan menghubungkan channel. Verifikasi lebih dulu supaya pekerjaan tidak tertahan di tengah.

## Lupa kata sandi
1. Di halaman masuk, klik **Lupa kata sandi**.
1. Masukkan email akun Anda.
1. Buka email yang masuk dan klik tautan reset.
1. Tentukan kata sandi baru, lalu masuk kembali.

> **Bila email tidak masuk** — Periksa folder spam terlebih dahulu. Untuk alasan keamanan, sistem tidak memberi tahu apakah sebuah email terdaftar atau tidak — jadi tidak adanya pesan bukan berarti akun Anda tidak ada.

Kalau tautan reset sudah kedaluwarsa sebelum dipakai, ulangi langkah dari awal: tautan lama tidak bisa diaktifkan kembali. Satu tautan hanya berlaku sekali.

## Mengganti kata sandi

Kata sandi bisa diganti dari pengaturan akun selama Anda masih bisa masuk. Kata sandi lama tetap berlaku sampai penggantian berhasil disimpan — jadi kalau penyimpanan gagal, Anda tidak terkunci di luar.

Setelah kata sandi diganti, sesi di perangkat lain akan berakhir pada permintaan berikutnya. Siapkan kata sandi baru sebelum mengganti dari perangkat yang bukan milik Anda.

## Undangan anggota baru

| Keadaan undangan | Yang bisa dilakukan |
| --- | --- |
| Menunggu diterima | Kirim ulang atau cabut undangan |
| Sudah diterima | Anggota masuk daftar dan bisa diubah perannya |
| Kedaluwarsa | Kirim undangan baru |

Undangan yang dicabut membuat tautan di email lama tidak berlaku lagi. Anggota yang menerima undangan setelah dicabut akan melihat pesan bahwa undangan tidak valid.

## Sesi dan keamanan
- Sesi bisa berakhir sendiri setelah masa berlaku habis; bila itu terjadi, masuk kembali.
- Bila akun Anda dinonaktifkan Admin, akses berhenti pada permintaan berikutnya.
- Jangan bagikan tautan reset atau tautan undangan — keduanya berfungsi sebagai kunci masuk.
- Mengganti peran atau mengeluarkan anggota dari organisasi juga mengakhiri sesi terkait.

## Yang belum tersedia

> **Segera** — Masuk dengan penyedia identitas tunggal (SSO) dan verifikasi dua langkah (2FA) belum tersedia. Untuk saat ini, keamanan akun bergantung pada kekuatan kata sandi dan pengelolaan undangan.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Auth/new-auth-flow/`

## Halaman terkait
- [Peran & Hak Akses](peran-akses.md)
- [Organisasi & API Key](organisasi.md)
- [Notifikasi](notifikasi.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Password minimal 8 karakter | Kata sandi baru kurang dari 8 karakter |
| Username atau Email wajib diisi | Kolom identitas dikosongkan saat masuk |
| Akses ditolak. | Kata sandi salah atau akun dinonaktifkan |
| Nama pengguna sudah terdaftar | Username yang didaftarkan sudah dipakai |
