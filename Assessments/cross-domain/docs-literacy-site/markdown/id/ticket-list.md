# Daftar Ticket

> Ticket · ok · `ticket-list`

Daftar Ticket dibuat untuk memindai cepat: kolom yang konsisten, tab per tipe ticket, dan aksi yang bisa dijalankan langsung dari baris tanpa membuka detail.

Audiens: Agen · Supervisor · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Daftar Ticket

Halaman kerja utama untuk memindai dan menindaklanjuti ticket: kolom konsisten, tab per tipe, serta aksi yang bisa dijalankan langsung dari baris tanpa membuka detail.

## Kolom bawaan (berurutan)

Terverifikasi di dev-app: tabel punya **22 kolom**. Lima di antaranya belum disebut versi sebelumnya — **Penanda**, **Level**, **Waktu Tunggu Pertama**, **Email Pelanggan**, dan **Telepon Pelanggan**.

| # | Kolom | Isi |
| --- | --- | --- |
| 1 | ID Tiket | Nomor ticket; kolom ini tidak bisa disembunyikan dan menempel di kiri saat digeser |
| 2 | Judul | Ringkasan masalah |
| 3 | Klien | Dua baris: nama dan kontak |
| 4 | Kanal | Ikon + teks singkat (WA, IG, Email, dan lainnya) |
| 5 | Prioritas | Tingkat prioritas ticket |
| 6 | Agen | Assignee; bisa lebih dari satu, kosong berarti belum ditugaskan |
| 7 | Durasi | Umur ticket: sekarang − waktu dibuat; untuk ticket selesai memakai waktu selesai |
| 8 | SLA | Sisa waktu menuju tenggat; negatif berarti lewat batas; tanda "—" bila selesai |
| 9 | Status | Status ticket saat ini |
| 10 | Tim Inbox | Satu Team Inbox per ticket |
| 11 | Tag | Chip tag; bisa ditambah/dihapus dari sel |
| 12 | Balasan terakhir | Teks balasan terakhir + tanggalnya; "—" bila belum ada |
| 13 | Sentimen | Nada pesan pelanggan; tanda "—" bila kosong |
| 14 | Level | Tingkat eskalasi ticket |
| 15 | Waktu Balasan Pertama | Timestamp balasan pertama agen |
| 16 | Waktu Tunggu Pertama | Timestamp periode menunggu pertama |
| 17 | Balasan Terakhir | Timestamp balasan terakhir |
| 18 | Tanggal Dibuat | Tanggal ticket dibuat |
| 19 | Tanggal Ditutup | Tanggal ticket ditutup; "—" bila belum |
| 20 | Tanggal Diperbarui | Tanggal perubahan terakhir |
| 21 | Email Pelanggan | Email pelanggan; "—" bila tidak ada |
| 22 | Telepon Pelanggan | Nomor pelanggan; "—" bila tidak ada |

Kolom **Penanda** (tag) tampil di urutan ketiga, dengan tombol **Tambah Tag** di tiap baris. Selain itu toolbar menyediakan **View: Semua Tiket**, **Filter**, **Urutkan**, **Pengaturan tampilan**, **Balas massal**, dan **Ekspor**.

## Tab per tipe ticket
- Tab **Semua** selalu ada, ditambah satu tab per tipe ticket — tetapi tab hanya muncul bila tipe ticket lebih dari satu.
- Pengaturan tampilan (kolom mana yang terlihat dan urutannya) disimpan **per tab**.
- Kolom custom field hanya bisa dinyalakan pada tab tipe ticket yang bersangkutan; di tab **Semua** tidak tersedia.
- Kolom ID Tiket tidak bisa dimatikan.

## Strip KPI

Di atas tabel ada kartu ringkas yang sekaligus berfungsi sebagai filter cepat: Semua tiket, Tiket baru, Butuh respons, Dalam proses, Lewat SLA, Selesai, dan Snoozed. Klik satu kartu untuk menyaring; klik kartu yang sama sekali lagi untuk kembali ke Semua tiket.

Penanda **Butuh respons** juga muncul di bawah ID Tiket pada baris yang membutuhkannya, dan hilang saat tidak lagi berlaku.

## Filter dan pencarian

| Filter | Keterangan |
| --- | --- |
| Rentang tanggal dibuat | Dari–sampai |
| Kanal | WhatsApp, Instagram, Email, dan channel lain |
| Prioritas | Tingkat prioritas |
| Agen | Assignee tertentu |
| Tag | Satu atau beberapa tag |
| Tim Inbox | Team Inbox tertentu |
| Status | Status ticket |
| Custom field | Hanya pada tab tipe ticket; bentuk input mengikuti tipe field |

Pencarian punya pemilih cakupan di dalam kotak pencarian. Di tab **Semua**, cakupan yang tersedia hanya ID Tiket, Judul, Klien, dan Deskripsi; di tab tipe ticket, custom field ikut muncul. Beberapa kata dipisahkan koma dan diperlakukan sebagai bagian dari satu kueri.

Bila hasil di luar filter aktif tetap ada, muncul banner pemberitahuan agar Anda tidak menyimpulkan ticket-nya hilang.

## Aksi per baris
- Klik baris untuk membuka detail; menu **•••** tidak membuka detail.
- Dari menu **•••**: ubah status, tambah tag, hapus tag, tutup ticket.
- Menutup ticket butuh konfirmasi lebih dulu.
- Kolom Agen bisa diubah langsung (0 sampai N agen); mengosongkan semua agen membuat ticket belum ditugaskan.
- Kolom Tim Inbox bisa diubah langsung, tetapi hanya menyimpan satu nilai.
 ])}

## Aksi massal

Centang beberapa ticket untuk memunculkan bar aksi di bawah: ubah status, tambah tag, hapus tag, tutup, balas massal, dan batal.

### Balas massal lewat berkas
   1. Pilih ticket yang dituju, lalu klik **Balas massal**. Modal menampilkan jumlah ticket terpilih.
   1. Klik **Unduh template**. Template hanya berisi dua kolom: **identifier** dan **reply**.
   1. Pilih jenis identifier: nomor ticket atau custom field tertentu.
   1. Isi balasan, lalu unggah berkasnya.
   1. Tentukan visibilitas: **kirim ke pelanggan** atau **catatan internal**.

**

| Kondisi berkas | Yang terjadi |
| --- | --- |
| Kolom tidak sesuai | Ditolak — Format file tidak sesuai |
| Identifier tidak cocok dengan ticket terpilih | Baris itu ditolak dan dilaporkan terpisah |
| Identifier ambigu (cocok ke beberapa ticket) | Ditolak dengan daftar identifier yang bermasalah |
| Identifier duplikat di dalam berkas | Ditolak dengan daftar duplikat |

## Urutan dan kolom yang menempel

Urutan bawaan adalah **Dibuat**. Pilihan lain: tenggat SLA, durasi terlama, aktivitas terakhir, dan prioritas tinggi lebih dulu. Saat tabel digeser ke samping, kolom centang dan ID Tiket tetap di kiri, dan kolom **•••** tetap di kanan.

## Cakupan tampilan per peran

| Peran | Cakupan yang tersedia |
| --- | --- |
| Agen | Ticket miliknya dan antrian timnya; bisa mengambil ticket dari antrian |
| Supervisor | Seluruh ticket dalam tim yang dia supervisi, termasuk antrian belum ditugaskan |
| Admin | Seluruh ticket organisasi |

Antrian diurutkan dengan yang sudah lewat SLA lebih dulu, lalu yang paling lama. Kartu KPI mengikuti cakupan yang sedang aktif.

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Coba lagi | Aksi yang butuh data terbaru ditekan saat permintaan sebelumnya belum selesai |
| Saat ini tidak ada data yang tersedia. Coba sesuaikan filter Anda atau segarkan halaman. | Filter aktif tapi tidak ada baris yang cocok |
| Format ID tidak valid | Nilai pada kolom pencarian bukan ID tiket yang sah |

## Contoh baris tabel

`text

`ID Tiket Judul Klien Kanal SLA Status `
**#0412**` — Butuh respons `  "Paket belum diterima" Budi S. WA **-12 mnt** In Progress
**#0411** "Ubah alamat kirim" Siti R. IG 1 j 20 mnt Waiting
**#0409** "Refund sudah masuk" Toko Jaya Email — Resolved
`

Kolom SLA menampilkan sisa waktu; angka negatif berarti sudah lewat batas. Tanda "—" muncul untuk ticket yang sudah selesai, karena tenggatnya tidak lagi relevan.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
   - `PRD/ticketv2/PRD Ticket - Ticket List Page (Tabs, View Settings, Filters, Search, Bulk Actions, Bulk Reply).md`
   - `Memory/global-memory.md`

## Halaman terkait
   - [Ticket vs Percakapan](ticket-ringkasan.md)
   - [Detail Ticket](ticket-detail.md)
   - [SLA Ticket](ticket-sla.md)
   - [Pengaturan Workflow Ticket](ticket-workflow-setting.md)
   - [Filter & Pencarian](filter-cari.md)
