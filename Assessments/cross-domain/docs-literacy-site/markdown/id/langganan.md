# Langganan & Harga

> Pengaturan · ok · `langganan`

Langganan, tagihan, dan add-on dikelola di halaman Langganan di dalam aplikasi. Dokumentasi ini sengaja tidak menjabarkan angka harga — angka berubah, dan dokumentasi yang memuat angka akan cepat usang.

Audiens: Owner · Admin · Acuan: 2 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Langganan

Pengaturan paket, tagihan, dan add-on untuk organisasi Anda. Halaman ini menjelaskan cara kerjanya; angka harga selalu diambil dari halaman Langganan di aplikasi.

## Kenapa harga tidak ada di dokumentasi

Harga, paket, dan kuota adalah informasi komersial yang dikelola di satu tempat: halaman Langganan. Kalau angka yang sama ditulis di dua tempat, salah satunya pasti tertinggal saat harga berubah. Karena itu dokumentasi hanya menjelaskan **cara kerjanya**, dan tombol di bawah mengarahkan Anda ke halaman yang selalu terbaru.

Harga dan paket tidak dijabarkan di dokumentasi.
Lihat harga & paket]

## Yang ada di halaman Langganan

Terverifikasi di dev-app: menu **Langganan** punya dua sub-halaman — **Ringkasan** dan **Penagihan**. Halaman Ringkasan berjudul **Langganan dan Billing**.

### Ringkasan

| Blok | Isi di aplikasi |
| --- | --- |
| Kartu paket | Paket aktif saat ini, harga per bulan, sisa hari, tombol Perpanjang otomatis dan Upgrade paket |
| Saldo token | Jumlah token tersisa + tombol Top up token |
| Pintasan | Fitur tambahan, Invoice & tagihan (Lihat riwayat & unduh PDF), Add-on (Tambah member/channel), Kelola langganan (Atur/batalkan) |
| Kapasitas & Penggunaan | Kuota member, channel terhubung, slot WA Web, akun WA Web, total broadcast — masing-masing "terpakai/batas" |
| Channel Terhubung | Daftar channel dengan jumlah akun terhubung (WhatsApp API, WhatsApp Web, Widget, Messenger, Instagram, Email) |
| Pemakaian Broadcast | Tabel tarif per pesan dan jumlah pesan bulan ini per channel, dengan catatan bahwa biaya dipotong dari saldo token per pesan yang berhasil terkirim |

### Penagihan

| Elemen | Isi di aplikasi |
| --- | --- |
| Tab | Invoice & Tagihan dan Token |
| Kartu atas | Invoice berikutnya (status, periode, jatuh tempo, total), Invoice berjalan, Tagihan tertunda, Saldo token, Kuota bulanan + persentase penggunaan |
| Tabel riwayat | Kolom Kode Referensi, Periode, Tanggal Terbit, Jatuh Tempo, Status, Total Tagihan |
| Filter | Status (Semua dan status lain), rentang tanggal, dan tombol Ekspor |

> **Nama invoice** — Invoice memakai kode berawalan `INV-` diikuti angka panjang. Status yang terlihat di aplikasi antara lain **Menunggu Pembayaran**, **Gagal**, dan **Lunas**.

## Bagaimana perubahan paket dihitung

Saat paket berubah di tengah periode, biaya dihitung secara **prorata**: sisa periode paket lama dan sisa periode paket baru diperhitungkan, bukan ditagih penuh dua kali. Konfirmasi selalu ditampilkan sebelum perubahan diterapkan.

> **Naik vs turun paket** — Naik paket biasanya berlaku segera setelah pembayaran; turun paket berlaku pada periode berikutnya. Ini mencegah pemakaian fitur premium berlanjut setelah paketnya turun.

## Add-on channel

Beberapa channel dihitung sebagai add-on per akun per bulan. Menambah akun channel menambah baris tagihan; menghapusnya menghentikan tagihan berikutnya. Besaran biaya per channel tidak dijabarkan di sini — lihat halaman harga.

## Kuota dan kelebihannya

Sebagian paket membatasi pemakaian (mis. jumlah pelanggan unik per bulan). Bila pemakaian melewati batas, kelebihan dihitung menurut aturan paket Anda dan muncul sebagai baris tersendiri pada tagihan berikutnya. Pantau bagian Kuota agar tidak terkejut di akhir periode.

## Bila pembayaran gagal
- Invoice tetap bisa dibayar ulang dari daftar tagihan.
- Selama belum dibayar, paket bisa memasuki masa tenggang sebelum fitur dibatasi.
- Hubungi Admin organisasi Anda — hanya peran tertentu yang bisa mengubah metode pembayaran.

## Catatan tentang halaman ini

Dokumentasi ini tidak bisa menjawab pertanyaan seperti "berapa biaya untuk 5 nomor" secara pasti, karena jawabannya bergantung pada paket dan add-on yang aktif di organisasi Anda. Halaman Langganan menampilkan angka yang berlaku untuk akun Anda.

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Failed to process payment | Pembayaran tagihan gagal diproses |
| We could not open the payment. Please try again later. | Halaman pembayaran tidak bisa dibuka |
| Please enter a voucher code | Kode voucher dikosongkan padahal memilih voucher |
| Voucher tidak valid | Kode voucher tidak dikenali |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Organisasi & API Key](organisasi.md)
- [Ringkasan Channel](channel-ringkasan.md)
- [Analitik per Peran](analitik-role.md)
- [Peran & Hak Akses](peran-akses.md)
