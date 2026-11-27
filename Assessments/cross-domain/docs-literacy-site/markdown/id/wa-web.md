# WhatsApp Web (QR)

> Channel · ok · `wa-web`

WhatsApp Web menghubungkan nomor WhatsApp biasa (bukan API resmi Meta) ke SatuInbox lewat pemindaian QR atau Pairing Code. Pesan yang masuk ke nomor itu muncul di Inbox seperti channel lain.

Audiens: Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu WhatsApp Web di SatuInbox

Cara menghubungkan nomor WhatsApp biasa ke Inbox tanpa melalui WhatsApp Business API. Cocok untuk tim yang sudah punya nomor aktif dan ingin langsung menerima chat di SatuInbox.

## Sebelum mulai
- Akses Admin pada organisasi.
- Ponsel yang memegang nomor WhatsApp tersebut dan aplikasi WhatsApp aktif.
- Nomor dalam format E.164 (mis. `+628123456789`).
- Team Inbox tujuan sudah dibuat.

## Menambahkan akun WhatsApp Web

Terverifikasi di dev-app: dialog **Tambah akun** hanya meminta **Nama Akun** dan **Phone Number** (dengan awalan +62 tetap).
1. Buka **Pengaturan → Saluran → WhatsApp Web**, lalu klik **Tambah akun**.
1. Isi **Nama Akun**. Nama harus unik (tidak peka huruf besar/kecil), hanya huruf, angka, spasi, tanda hubung, dan garis bawah, panjang 1–50 karakter.
1. Isi **Phone Number**; awalan +62 sudah disediakan, jadi cukup angka setelahnya.
1. Klik **Tambah akun** untuk menyimpan, atau **Batal** untuk membatalkan.
1. Setelah akun muncul di tabel, klik **Hubungkan** pada baris itu untuk memindai QR dan menyelesaikan koneksi.

> **Yang belum ada di dialog** — Pengaturan **Auto Move**, nomor cadangan, pemilihan slot Main/Backup, dan penambahan massal belum ada di dialog Tambah akun pada versi yang saya cek. Alur saat ini satu akun per dialog, lalu Hubungkan per baris.

## Yang tampil di daftar akun

Terverifikasi di dev-app: di atas tabel ada empat kartu angka — **Total accounts**, **Connected accounts**, **Disconnected accounts**, dan **Total outbound**. Ada dua tab kecil (**Account Groups**, **Reserved Account**), filter **All Team** dan rentang tanggal, serta dua aksi per baris: **Hubungkan** dan **Pindahkan ke akun grup**.

Kolom terakhir menampilkan pemakaian outbound dalam bentuk "terpakai / batas", mis. `0 / 1000`.

| Kolom / Kartu | Isi |
| --- | --- |
| Total accounts | Jumlah semua akun WhatsApp Web di organisasi |
| Connected accounts | Akun yang sesinya sedang aktif |
| Disconnected accounts | Akun yang sesinya terputus dan perlu dihubungkan ulang |
| Total outbound | Jumlah pesan keluar dari seluruh akun |
| Phone Number | Nomor akun dalam bentuk bertopeng (mis. +628****8028) |
| Nama Akun | Nama yang Anda isi saat menambah akun |
| Status koneksi | connected atau disconnected |
| Kuota outbound | Pemakaian per akun, tampil sebagai 0 / 1000 |
| Aksi | Hubungkan untuk menyambung ulang, Pindahkan ke akun grup untuk menggabungkan akun |

## Multi-device dan cadangan

| Konsep | Isi |
| --- | --- |
| Slot per nomor | Sampai dua slot (Device 1 dan Device 2) per nomor |
| Auto-switch sesi | Bila satu slot logout atau timeout, sistem pindah ke slot lain yang masih aktif |
| Nomor cadangan | Bila semua slot gagal atau nomor diblokir, sistem bisa memakai nomor cadangan yang tidak ditandai auto-move |
| Status slot | Aktif, Terputus, atau Belum diatur |
| Penyimpanan credential | Tersimpan terenkripsi dan dipakai lagi saat halaman dimuat ulang — tanpa pindai ulang bila masih valid |

## Tautan publik untuk pemindaian jarak jauh

Bila ponsel yang memegang nomor tidak berada di dekat komputer, Admin/Supervisor bisa membuat **tautan publik sementara**. Tautan ini hanya bisa dipakai sekali, berlaku 10 menit secara bawaan, dan setelah kedaluwarsa atau sudah dipakai akan menampilkan keadaan jelas beserta tombol untuk meminta tautan baru.

## Grup WhatsApp

Grup diperlakukan sebagai percakapan tersendiri dengan penanda grup. Yang sudah berjalan: pesan masuk/keluar, mention, balas, ubah, dan hapus pesan.

### Yang tampil di percakapan grup
- Perubahan keanggotaan tampil sebagai **baris sistem** di tengah timeline, bukan balon chat: "X ditambahkan oleh Y", "X keluar", "X dijadikan admin", "X bukan lagi admin".
- Perubahan nama grup dan ikon grup juga tampil sebagai baris sistem.
- Daftar anggota menampilkan avatar inisial, dengan penanda admin bila berlaku.
- Daftar anggota diperbarui secara bertahap mengikuti perubahan, bukan memuat ulang seluruh data grup.

### Grup khusus admin (announcement-only)

Sebagian grup hanya mengizinkan admin mengirim. Kalau akun bisnis Anda bukan admin di grup seperti itu, kolom pesan dinonaktifkan dan muncul keterangan **Hanya admin yang bisa kirim** — supaya agen tidak mengirim pesan yang sebenarnya akan gagal tanpa penjelasan.

Bila data keanggotaan tidak lengkap, sistem memilih perilaku aman: kolom pesan tetap aktif, sehingga agen tidak terhalang karena data yang tidak lengkap.

## Yang belum tersedia

> **Segera** — Mention anggota grup WhatsApp (navigasi khusus mention di grup), mode impor riwayat saat menghubungkan akun, dan pengelolaan grup (menambah/mengeluarkan anggota dari SatuInbox) belum tersedia.

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Nama pengguna sudah terdaftar | Nama akun channel sudah dipakai |
| Akses ditolak | Peran tanpa hak mengubah akun channel |
| Tipe file tidak valid. Hanya gambar yang diizinkan | Berkas yang diunggah bukan gambar |
| Gagal memindahkan akun ke grup lain | Akun gagal dipindah antar grup rotasi |

## Contoh status akun dan slot

`text

**Sales Jakarta** +62 812-0000-1234 `Main: Aktif Backup: Terputus `
**Sales Bandung** +62 813-0000-5678 `Main: Terputus Backup: Aktif `
**Gudang** +62 811-0000-9012 `Belum diatur `
`

Bila satu slot terputus, pengiriman dan penerimaan pindah ke slot lain yang masih aktif tanpa Anda perlu memindai ulang.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Whatsapp web v2/PRD Satuinbox V2 (1).md`
- `PRD/Whatsapp web v2/PRD Satuinbox V2 (2).md`
- `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Ringkasan Channel](channel-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Team Inbox](team-inbox.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
