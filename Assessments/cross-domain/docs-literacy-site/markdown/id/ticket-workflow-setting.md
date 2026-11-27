# Pengaturan Workflow Ticket

> Ticket · ok · `ticket-workflow-setting`

Workflow ticket menentukan bentuk pekerjaan tim Anda: tipe ticket apa saja yang ada, stage apa yang dilalui tiap tipe, field tambahan apa yang wajib diisi, dan berapa tenggat SLA-nya.

Audiens: Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Pengaturan Workflow Ticket

Konfigurasi yang memberi bentuk pada pekerjaan tim: tipe ticket apa yang ada, stage apa yang dilalui, field tambahan apa yang wajib, dan berapa tenggat SLA-nya.

## Empat hal yang diatur

| Pengaturan | Efek ke pemakaian harian |
| --- | --- |
| Tipe ticket | Menjadi tab di Daftar Ticket, menentukan field tambahan, dan menentukan SLA |
| Stage | Menjadi alur kerja di dalam satu tipe ticket, punya durasi SLA sendiri |
| Custom field | Muncul di form pembuatan ticket dan di sidebar Detail Ticket |
| SLA reminder | Pengingat sebelum tenggat untuk tiap metrik dan tiap stage |

## Tampilan nyata di Pengaturan

Terverifikasi di dev-app: halaman **Pengaturan → Kotak Masuk → Tickets** berjudul **Tipe tiket**, dengan dua tab — **Tipe tiket** dan **Diarsipkan** — dan tombol **Tambah tipe tiket**. Tabelnya hanya punya dua kolom: **Nama tipe tiket** dan **Atribut Kostum** (custom field).

Tidak ada kolom "stage", "SLA", atau "warna" di daftar ini. Stage dan SLA diatur di tempat lain (halaman **SLA**), bukan di baris tipe ticket.

> **Yang perlu diketahui** — Jumlah tipe ticket bisa banyak — pada akun yang saya periksa ada **38 tipe** dengan paginasi 25 per halaman dan tombol **Other** untuk field tambahan yang tersisa.

## Tipe ticket

Tipe ticket memisahkan alur kerja yang berbeda — misalnya "Keluhan", "Permintaan Informasi", dan "Tindak Lanjut Pengiriman". Tipe menentukan:
- Field tambahan apa yang harus diisi saat ticket dibuat.
- Daftar stage yang bisa dilalui.
- Durasi FRT, TTC, dan durasi per stage.

Bila hanya ada satu tipe, tab di Daftar Ticket tidak ditampilkan — tidak ada gunanya memilih di antara satu pilihan. Tipe yang sedang tidak aktif tidak bisa dipakai membuat ticket.

## Stage

Stage adalah langkah penyelesaian di dalam ticket. Stage punya urutan, ikon, warna, status terminal, dan opsional durasi SLA sendiri.

| Properti stage | Keterangan |
| --- | --- |
| Nama & urutan | Menentukan tampilan dan alur |
| Ikon & warna | Pembeda visual di daftar dan detail |
| Terminal | Menandai stage akhir; ticket di stage terminal tidak melanjutkan SLA |
| Durasi SLA | Opsional; bila kosong, pengingat stage juga tidak bisa diisi |

## Custom field

| Tipe field | Dipakai untuk |
| --- | --- |
| Teks | Nomor pesanan, catatan bebas, identitas bisnis (mis. AWB) |
| Daftar pilihan | Kategori keluhan, kanal penjualan |
| Tanggal | Tenggat janji, tanggal kunjungan |
| Gambar / galeri / berkas | Bukti foto, dokumen pendukung |

Tiap field bisa ditandai **wajib**, **bisa diedit**, atau **baca-saja** (mis. field yang ditarik dari API eksternal). Field juga bisa ditandai sebagai **data sensitif**, dan bila ditandai nilainya mengikuti kebijakan masking per peran di dashboard, ekspor, dan Open API.

> **Mengubah tipe ticket pada form** — Bila tipe ticket diubah setelah field tambahan sudah terisi, sistem meminta konfirmasi sebelum menghapus nilai yang tidak lagi cocok dengan tipe baru.

## SLA dan pengingat

Di tiap tipe ticket ada bagian **Metrik SLA** berisi Waktu Respon Pertama dan Waktu Penyelesaian, masing-masing dengan satuan menit/jam/hari dan satu pengingat opsional. Ada juga satu saklar global untuk menjeda SLA selama menunggu balasan pelanggan.

Aturan yang dijaga sistem saat menyimpan:
- Durasi berupa bilangan bulat 1–999 dan dinormalkan ke menit untuk perhitungan.
- Durasi pengingat harus lebih kecil dari durasi SLA metrik yang sama.
- Reminder stage tidak bisa diisi bila durasi SLA stage kosong.
- Pengaturan yang sudah tersimpan hanya berlaku untuk siklus SLA berikutnya.

## Siapa yang boleh mengubah

| Peran | Akses |
| --- | --- |
| Admin | Membuat dan mengubah semua pengaturan workflow |
| Supervisor | Melihat saja |
| Agen | Tidak punya akses ke halaman ini |

Setiap perubahan pengaturan dicatat dalam audit log berisi nilai lama, nilai baru, pelaku, waktu, zona waktu ruang kerja, dan channel yang terdampak.

## Pesan yang mungkin muncul
**

| Pesan | Kapan |
| --- | --- |
| Pengingat harus lebih kecil dari durasi SLA | Nilai pengingat melewati batas |
| Akses ditolak | Peran tanpa hak mencoba menyimpan |
| Pilih jenis tiket terlebih dahulu untuk menentukan atribut yang akan Anda isi. | Form pembuatan ticket dibuka tanpa memilih tipe |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/SLA conversation n ticket/PRD Ticket - SLA ticket.md`
- `PRD/ticketv2/PRD Ticket - Ticket Detail.md`

## Halaman terkait
- [SLA Ticket](ticket-sla.md)
- [Daftar Ticket](ticket-list.md)
- [Detail Ticket](ticket-detail.md)
- [Peran & Hak Akses](peran-akses.md)
- [Organisasi & API Key](organisasi.md)
