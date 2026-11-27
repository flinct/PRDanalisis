# Jenis Broadcast

> Broadcast · ok · `broadcast-ringkasan`

Broadcast mengirim satu pesan ke banyak pelanggan sekaligus. SatuInbox mendukung dua jalur pengiriman dengan aturan yang berbeda: **WhatsApp Web** (nomor biasa, lebih longgar tetapi berisiko diblokir) dan **WhatsApp API** (jalur resmi, wajib memakai template).

Audiens: Admin · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Broadcast

Pengiriman satu pesan ke banyak pelanggan sekaligus. Berbeda dari membalas chat, broadcast punya aturan pengiriman yang ketat karena berisiko dianggap spam oleh platform.

## Tiga tab di menu Broadcast

Terverifikasi di dev-app: menu Broadcast berisi tiga tab — **Pesan**, **Draft**, dan **Template**. Tab **Draft** menyimpan siaran yang belum dikirim.

| Kolom di tab Draft | Isi |
| --- | --- |
| Nama | Nama siaran; boleh kosong sehingga baris tampil tanpa judul |
| Penerima | Daftar/nomor penerima |
| Channel | Kanal pengiriman, mis. Whatsapp Web |
| Dibuat pada | Waktu draf dibuat, dengan zona waktu (WIB) |
| Diperbarui pada | Waktu draf terakhir diubah — dipakai membedakan draf yang sama namanya |
| Aksi | Tombol untuk melanjutkan atau menghapus draf |

## Dua jalur, dua karakter

| Aspek | WhatsApp Web | WhatsApp API |
| --- | --- | --- |
| Isi pesan | Teks bebas, boleh ada variasi | Wajib memakai template yang disetujui Meta |
| Batas waktu | Tidak terikat jendela 24 jam | Pesan pembuka hanya boleh lewat template |
| Risiko | Nomor bisa diblokir bila pola kirim tidak wajar | Mengikuti kebijakan Meta, bukan sesi ponsel |
| Kontrol pengiriman | Rotasi nomor, jeda acak, kuota per umur nomor | Kuota mengikuti tier akun WhatsApp Business |
| Kapan dipakai | Komunikasi rutin ke pelanggan yang sudah mengenal nomor Anda | Kampanye resmi, notifikasi, pesan pertama ke nomor baru |

Keduanya bisa dipakai bersamaan dalam satu siaran: komposer memperbolehkan memilih salah satu atau keduanya, dan tiap channel yang dipilih punya pemilih akun pengirimnya sendiri.

## Broadcast masuk ke Inbox — atau tidak

Ada pilihan **mode inbox** untuk mengatur seberapa banyak siaran muncul di Inbox:

| Mode | Arti |
| --- | --- |
| ALL | Semua pesan siaran tampil di Inbox (bawaan) |
| REPLY_ONLY | Siaran disembunyikan; hanya balasan pelanggan yang masuk Inbox |

Bila pelanggan sudah punya percakapan berjalan, pesan siaran **digabung** ke utas itu, bukan membuat utas baru. Ini mencegah duplikasi percakapan untuk pelanggan yang sama.

## Pengaman anti-blokir di jalur WhatsApp Web

| Pengaman | Cara kerja |
| --- | --- |
| Kuota bertingkat | Batas kirim harian mengikuti umur nomor: nomor baru dapat jatah lebih kecil, nomor matang lebih besar |
| Jeda per pesan | Meniru pola manusia: indikator mengetik plus jeda acak antar pesan |
| Jeda antar batch | Berhenti sejenak setelah sejumlah pesan terkirim sebelum melanjutkan |
| Rotasi nomor | Pengiriman berpindah akun setelah jumlah pesan atau jangka waktu tertentu |
| Cadangan | Bila satu sesi putus, pengiriman pindah ke slot atau nomor cadangan |

> **Batas kuota** — Bila kuota harian habis, pengiriman ditolak. Angka batas mengikuti tier nomor, bukan satu angka tetap untuk semua akun.

## Variasi pesan

Untuk WhatsApp Web, isi pesan bisa dibuat bervariasi agar tidak terlihat seragam — misalnya memilih salah satu dari beberapa alternatif sapaan atau menyisipkan data pelanggan. Variasi mengurangi risiko pesan dianggap robotik. Pada WhatsApp API, variasi mengikuti isi template yang sudah dibaca Meta.

## Status yang bisa dipantau

| Tingkat | Status |
| --- | --- |
| Per kampanye | Sedang berjalan, selesai, dibatalkan, gagal |
| Per penerima | Dalam antrian, menunggu, terkirim, gagal, nomor tidak valid, dibatalkan |

Status penerima bergerak satu arah — tidak ada status yang bisa kembali ke tahap sebelumnya. Progres dan perkiraan waktu selesai diperbarui selama proses berjalan.

## Hak akses

Pembuatan broadcast adalah aksi untuk Admin dan Supervisor. Agen tidak bisa membuat broadcast, tetapi tetap menerima balasan pelanggan yang masuk akibat siaran tersebut.

## Yang belum tersedia

> **Segera** — Mode impor penerima tambahan (impor massal berkas), anti-spam lanjutan, dan pengaturan kuota manual per kampanye belum tersedia.

## Biaya pengiriman

Biaya WhatsApp API ditentukan oleh Meta di luar SatuInbox. Dokumentasi ini tidak menjabarkan angka biaya; lihat halaman [Langganan & Harga](langganan.md).

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Broadcast/PRD Broadcast.md`
- `PRD/Broadcast/PRD Broadcast - Create.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Membuat Broadcast](broadcast-kirim.md)
- [Template WhatsApp](template.md)
- [Analitik & Ekspor](broadcast-analitik.md)
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
