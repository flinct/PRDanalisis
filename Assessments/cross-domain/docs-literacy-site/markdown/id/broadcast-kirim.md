# Membuat Broadcast

> Broadcast · ok · `broadcast-kirim`

Satu komposer dipakai untuk membuat siaran baru maupun melanjutkan draf yang tersimpan. Semua pilihan ada di satu layar, dengan tombol aksi yang tetap terlihat saat Anda menggulir.

Audiens: Admin · Supervisor · Acuan: 4 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Komposer Broadcast

Satu layar yang dipakai untuk menyusun siaran baru maupun melanjutkan draf. Semua pilihan — channel, penerima, template, jadwal — ada di sini dengan tombol aksi yang tetap terlihat.

## Daftar siaran di aplikasi

Terverifikasi di dev-app: tab **Pesan** menampilkan tabel dengan kolom **Nama Broadcast**, **Dibuat pada**, **Dijadwalkan pada**, **Penerima**, **Pengirim**, **Progres**, **Alasan**, dan **Channel** — plus filter tanggal, **All Team**, dan semua status.

| Kolom | Isi |
| --- | --- |
| Nama Broadcast | Nama siaran; nomor bertopeng ditambahkan bila dikirim ke nomor tunggal |
| Dibuat pada | Waktu siaran dibuat, dengan zona waktu (WIB) |
| Dijadwalkan pada | Waktu kirim yang direncanakan |
| Penerima | Nomor/daftar penerima dalam bentuk bertopeng |
| Pengirim | Akun kanal yang dipakai mengirim |
| Progres | Status hasil: Delivered, Invalid, dan sejenisnya |
| Alasan | Alasan kegagalan bila ada |
| Channel | Kanal pengiriman |

## Langkah membuat siaran
1. Pilih channel: centang **WhatsApp Web**, **WhatsApp API**, atau keduanya.
1. Untuk tiap channel yang dipilih, pilih akun pengirim lewat dropdown yang bisa dicari (nama + nomor).
1. Tambahkan penerima: pilih dari daftar kontak dengan pencarian. Penerima terpilih tampil sebagai chip yang bisa dilepas, dan ada penghitung jumlahnya.
1. Pilih template bila channel Anda memerlukannya. Bila template punya variabel, isi contoh nilai variabel di grid yang muncul.
1. Periksa pratinjau — tampilannya mengikuti isi pesan dan variabel yang Anda isi.
1. Pilih waktu: **Segera** atau **Jadwalkan** dengan tanggal dan jam (mengikuti zona waktu ruang kerja).
1. Klik **Kirim siaran**. Bila belum yakin, klik **Simpan draf**.

## Tombol yang selalu terlihat

Bar aksi menempel di bagian atas layar: **Simpan draf** (sekunder) dan **Kirim siaran** (utama). Tombol kirim tetap nonaktif sampai seluruh syarat pengiriman terpenuhi, sehingga tidak ada pengiriman setengah siap.

## Syarat agar tombol kirim aktif

| Syarat | Berlaku |
| --- | --- |
| Channel dipilih | Minimal satu |
| Akun pengirim dipilih | Wajib untuk tiap channel yang dicentang |
| Penerima | Minimal satu |
| Template | Wajib bila channel-nya mengharuskan (WhatsApp API) |
| Contoh nilai variabel | Semua variabel wajib punya contoh nilai |
| Jadwal | Waktu harus sekarang atau di masa depan; waktu yang sudah lewat ditolak |

## Penerima
- Pencarian di dalam pemilih penerima memudahkan menemukan kontak di antara ribuan.
- Nomor duplikat otomatis dihapus, jadi satu pelanggan tidak menerima pesan dua kali.
- Jumlah penerima terpilih selalu terlihat di dekat pemilih.

## Template dan variabel

Bila template yang dipilih memuat variabel, muncul grid **contoh nilai variabel** yang wajib diisi sebelum bisa dikirim. Pratinjau menampilkan hasil gabungan template dengan contoh nilai tersebut.

## Menyimpan dan melanjutkan draf

| Aksi | Hasil |
| --- | --- |
| Simpan draf | Menyimpan seluruh isi form apa adanya — termasuk bagian yang belum lengkap |
| Buka draf | Semua pilihan yang pernah disimpan terisi kembali: channel, akun, penerima, template, variabel, dan jadwal |
| Field belum lengkap | Ditandai saat draf dibuka; tombol kirim tetap nonaktif sampai diperbaiki |
| Simpan ulang | Memperbarui draf yang sama, bukan membuat draf baru |
| Setelah terkirim | Draf keluar dari daftar draf dan berubah menjadi siaran terjadwal/berjalan |

## Perlindungan dari kehilangan pekerjaan

Bila Anda berpindah halaman, menekan kembali, atau menutup tab dengan perubahan yang belum disimpan, muncul konfirmasi dengan tiga pilihan: **Simpan & keluar**, **Keluar tanpa menyimpan**, dan **Batal**. Menutup tab memicu peringatan yang sama.

## Persetujuan (bila diaktifkan)

Bila organisasi Anda mengaktifkan alur persetujuan, siaran yang sudah siap tidak langsung terkirim, tetapi masuk antrean persetujuan: pembuat mengajukan, penyetuju menyetujui atau menolak dengan alasan. Siaran yang ditolak kembali ke pembuat sebagai draf.

## Pesan yang mungkin muncul
**

| Pesan | Kapan |
| --- | --- |
| Draft saved successfully. | Draf tersimpan |
| Pilih minimal satu channel. | Belum ada channel dicentang |
| Sertakan contoh semua variabel dalam pesan Anda untuk membantu Meta meninjau template Anda. | Ada variabel tanpa contoh nilai |
| Format nomor telepon tidak valid | Tanggal/jam yang dipilih sudah lewat |
| Kuota bulan ini | Batas harian nomor sudah terpakai |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Broadcast/PRD Broadcast - Create.md`
- `PRD/Broadcast/PRD Broadcast - draft list.md`
- `PRD/Broadcast/PRD Broadcast - Message list.md`
- `PRD/Broadcast/PRD Broadcast - approval workflow.md`

## Halaman terkait
- [Jenis Broadcast](broadcast-ringkasan.md)
- [Template WhatsApp](template.md)
- [Analitik & Ekspor](broadcast-analitik.md)
- [WhatsApp Web (QR)](wa-web.md)
- [WhatsApp API](wa-api.md)
