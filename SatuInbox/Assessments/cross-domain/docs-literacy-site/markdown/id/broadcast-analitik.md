# Analitik & Ekspor

> Broadcast · ok · `broadcast-analitik`

Halaman statistik siaran menjawab satu pertanyaan dengan cepat: berapa pesan yang berhasil, berapa yang gagal, berapa yang belum berjalan, dan berapa nomor yang ternyata tidak valid.

Audiens: Supervisor · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Analitik Siaran

Ringkasan hasil pengiriman: berapa pesan berhasil, berapa gagal, berapa masih menunggu, dan berapa nomor yang ternyata tidak valid. Dipakai untuk mendeteksi masalah pengiriman lebih awal.

## Enam angka utama

| Kartu | Isi |
| --- | --- |
| Total siaran | Seluruh pesan penerima dalam cakupan dan rentang tanggal terpilih |
| Siaran berhasil dikirim | Pesan yang berstatus terkirim |
| Siaran terjadwal | Pesan yang masih menunggu waktu kirim |
| Total tertunda | Pesan yang masih menunggu atau sedang dikirim |
| Siaran gagal dikirim | Pesan gagal atau dibatalkan |
| Nomor tidak valid | Pesan yang tujuannya bukan nomor valid |

Satuan hitungnya **per pesan penerima**: satu penerima menerima satu pesan = satu unit. Semua kartu dijumlahkan tepat sama dengan Total siaran pada filter yang sama, sehingga angkanya bisa dicocokkan.

## Filter

| Filter | Bawaan |
| --- | --- |
| Rentang tanggal | 30 hari terakhir |
| Tim | Semua |
| Agen | Semua (bisa memilih beberapa, maksimal 50) |
| Channel | Semua |
| Akun | Semua akun |

Perubahan satu filter langsung memuat ulang seluruh kartu. Pilihan filter bertahan selama sesi, jadi Anda tidak perlu memilih ulang saat kembali ke halaman.

## Atribusi

| Dimensi | Menempel ke |
| --- | --- |
| Tim | Team Inbox pada saat siaran dibuat |
| Agen | Pengguna yang membuat siaran |
| Channel | Channel yang dipakai untuk mengirim |
| Akun | Akun pengirim yang dipakai |

Siaran yang dibuat lewat Open API ikut dihitung pada cakupan **Semua**, tetapi tidak muncul bila Anda memilih agen tertentu — karena tidak ada pembuat manusia di baliknya.

## Tanggal mana yang dipakai

Nilai "**waktu proses**" berbeda menurut status akhirnya:

| Status akhir | Waktu proses |
| --- | --- |
| Terkirim | Saat pesan ditandai terkirim |
| Gagal | Saat pesan ditandai gagal |
| Nomor tidak valid | Saat pesan ditandai tidak valid |
| Terjadwal | Waktu yang dijadwalkan |
| Tertunda | Saat pesan masuk keadaan menunggu |

## Ekspor

### Per penerima dan per kampanye

Data siaran bisa diunduh pada dua tingkat rincian:

| Tingkat | Bentuk hasil |
| --- | --- |
| Per penerima | Satu baris per penerima, lengkap dengan statusnya |
| Per kampanye | Satu baris ringkasan per kampanye |

Keduanya bisa disaring berdasarkan channel, status, dan pembuat. Hasil ekspor mencantumkan nama pembuat kampanye, dan opsi pengecualian pesan junk tetap dihormati.

### Laporan offline lanjutan

Untuk kebutuhan yang lebih rinci, halaman Statistik menyediakan tiga tab: **Export** (template standar), **Advance Export** (pilih sendiri kolom dan filter untuk Tiket/Percakapan/Broadcast), dan **SAP Report** (preset premium). Tombol **Pilih semua** di pemilih kolom mencentang seluruh kolom sekaligus.

## Hak akses

Halaman ini hanya untuk Owner, Admin, dan Supervisor. Agen mendapat *Akses ditolak*. Supervisor yang memilih tim di luar cakupannya juga mendapat *Akses ditolak* tanpa data.

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Terjadi kesalahan ketika mengambil data. Silakan muat ulang halaman dan coba lagi | Permintaan data siaran gagal |
| Saat ini tidak ada data yang tersedia. Coba sesuaikan filter Anda atau segarkan halaman. | Tidak ada siaran pada rentang yang dipilih |
| You do not have access to this statistics data. | Peran tidak punya akses ke data statistik ini |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Analytics/PRD Analytics - broadcast.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Membuat Broadcast](broadcast-kirim.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
- [Analitik per Peran](analitik-role.md)
- [Template WhatsApp](template.md)
