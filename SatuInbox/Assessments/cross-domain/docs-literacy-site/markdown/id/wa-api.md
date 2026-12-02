# WhatsApp API

> Channel · ok · `wa-api`

WhatsApp API adalah jalur resmi Meta (WhatsApp Business Platform). Nomor terhubung lewat OAuth Meta, bukan pemindaian QR. Konsekuensinya berbeda sejak langkah pertama: status verifikasi bisnis menentukan berapa nomor yang boleh terhubung, dan setiap pesan keluar tunduk pada aturan template.

Audiens: Admin · Acuan: 3 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu WhatsApp API

Jalur resmi Meta untuk mengirim dan menerima pesan WhatsApp lewat nomor bisnis terverifikasi. Berbeda dari WhatsApp Web yang memakai ponsel, API berjalan di server dan tunduk pada aturan template serta jendela waktu balasan.

## Bedanya dengan WhatsApp Web

| Aspek | WhatsApp Web | WhatsApp API |
| --- | --- | --- |
| Cara menghubungkan | Pindai QR / Pairing Code | OAuth Meta (embedded signup) |
| Status verifikasi bisnis | Tidak berlaku | Berpengaruh — bisnis belum terverifikasi punya batas jumlah nomor |
| Mengirim bebas | Ya, selama sesi aktif | Terikat jendela 24 jam; di luarnya harus memakai template disetujui |
| Risiko pemblokiran | Ada, terutama untuk pengiriman massal | Mengikuti kebijakan Meta, bukan sesi ponsel |
| Pemulihan | Pindai QR ulang | Sambungkan ulang lewat OAuth |

Karena jendela 24 jam berlaku, tim yang terbiasa membalas bebas di WhatsApp Web sering terkejut saat memakai API: pesan di luar jendela tidak bisa dikirim sebagai teks biasa. Rencanakan isi pesan pembuka sebagai template sejak awal.

## Menghubungkan nomor baru
1. Buka tab **Akun** pada halaman WhatsApp API, lalu klik **New account**.
1. Sistem menampilkan **precheck** berisi status verifikasi bisnis Anda dan batas percobaan yang berlaku.
1. Klik **Connect WhatsApp business number** — Anda diarahkan ke OAuth Meta. Setelah kembali, nomor muncul di daftar dengan status **Connected**.
1. Ulangi untuk nomor lain bila perlu. Satu nomor hanya boleh terhubung sekali; satu nomor tidak bisa dipakai dua organisasi tanpa izin khusus.

| Status verifikasi | Yang berlaku |
| --- | --- |
| Terverifikasi | Bisa menghubungkan nomor tanpa batas percobaan |
| Belum terverifikasi | Wajib menyetujui keterangan batas percobaan; maksimal 2 nomor terhubung |
| Restricted | Penyambungan diblokir; baris (bila ada) berstatus Restricted dengan tautan bantuan |

> **Kalau OAuth dibatalkan** — Tidak ada baris yang dibuat dan tidak ada tagihan. Proses bisa diulang kapan saja tanpa efek samping.

## Melihat dan mengelola akun

Terverifikasi di dev-app: halaman ini punya dua tab — **Akun** dan **Umum** — serta tombol **Akun baru**. Empat kartu angka di atas tabel: **Total akun**, **Akun terhubung**, **Akun terputus**, **Total outbound**.

> **Bug label yang masih terbuka** — Saat saya periksa, judul tiga kolom tabel tampil sebagai kunci terjemahan mentah — `settings.whatsappApi.table.displayName`, `settings.whatsappApi.table.connectionStatus`, `settings.whatsappApi.table.phoneNumber` — bukan teks Indonesia. Datanya sendiri benar (nama, status, nomor). Kalau Anda melihat hal yang sama, itu bug terjemahan di aplikasi, bukan kesalahan setup Anda.

| Kolom | Isi |
| --- | --- |
| Display Name | Nama tampilan nomor |
| Phone Number | Nomor dalam format E.164 |
| Connection status | Connected / Not connected / Restricted |

Di atas tabel ada kartu ringkas: total akun, akun terhubung, akun belum terhubung, dan total pesan keluar. Pencarian dan filter status bekerja di atas data ini.

| Status baris | Aksi yang tersedia |
| --- | --- |
| Connected | Edit WhatsApp Profile · Disconnect · Remove |
| Not connected | Connect · Remove |
| Restricted | Learn more · Remove |

## Mengedit profil WhatsApp

Profil bisa diubah langsung dari SatuInbox: foto profil, nama, kategori, "About", deskripsi, email, alamat, dan website. Batasannya mengikuti aturan Meta — melewati batas membuat penyimpanan ditolak, bukan terpotong otomatis.

| Field | Batasan |
| --- | --- |
| Foto profil | JPG/PNG, maksimal 2 MB, persegi minimal 192 px |
| Nama | 1–100 karakter |
| Kategori | Dipilih dari daftar yang tersedia |
| About | Maksimal 139 karakter |
| Deskripsi | Maksimal 512 karakter (dengan penghitung) |
| Email | Format email valid |
| Alamat | Maksimal 256 karakter |
| Website | URL valid |

## Template pesan

Template dikelola di halaman penyedia (Meta). Dari tab **General** ada pintasan **Create and manage message templates** yang membuka halaman tersebut di tab baru. Membuat dan menyunting template di dalam SatuInbox tidak termasuk di rilis ini — lihat [Template WhatsApp](template.md) untuk cara memakainya di broadcast.

## Pengaturan identifikasi pelanggan

Di tab **General** ada pilihan: **mengenali pengguna berdasarkan nomor telepon** atau **selalu membuat lead baru**. Pilihan ini tersimpan segera setelah dipilih.

Pilihan pertama menjaga satu pelanggan tetap satu kontak walau menghubungi dari beberapa nomor. Pilihan kedua berguna bila satu nomor dipakai bergantian oleh orang berbeda dan Anda lebih suka setiap percakapan dianggap entitas baru.

## Putuskan dan hapus

| Aksi | Efek |
| --- | --- |
| Disconnect | Sesi dicabut, status menjadi Not connected, riwayat percakapan tetap ada |
| Remove | Nomor dihapus dari platform, token/kredensial dibersihkan, baris hilang dari daftar — riwayat percakapan tetap bisa dilihat |

> **Sebelum menghapus** — Pastikan tidak ada broadcast terjadwal yang masih memakai nomor tersebut. Broadcast yang sudah terjadwal tidak otomatis dibatalkan saat nomornya dihapus.

> **Catatan status halaman** — Halaman pengaturan WhatsApp API masih dalam penyempurnaan di sisi produk; sebagian isi bisa berbeda dengan tampilan sebenarnya. Halaman dokumentasi ini belum diverifikasi ke dev-app.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Add ons/Whatsapp official/PRD Whatsapp official.md`
- `PRD/Broadcast/prd-whatsapp-api-template-builder.md`
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Ringkasan Channel](channel-ringkasan.md)
- [WhatsApp Web (QR)](wa-web.md)
- [Template WhatsApp](template.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
- [Langganan & Harga](langganan.md)

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Akses ditolak. | Peran tanpa hak menghubungkan nomor WhatsApp API |
| Format nomor telepon tidak valid | Nomor tidak dalam format E.164 |
| Nomor WhatsApp wajib diisi. | Field nomor dikosongkan saat menghubungkan |
