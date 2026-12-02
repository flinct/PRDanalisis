# Open API & API Key

> Developer · ok · `open-api`

Open API memungkinkan sistem luar mencari, membaca, dan memperbarui data Inbox tanpa membuka aplikasi. Semua akses memakai API key yang dibuat dari pengaturan organisasi.

Audiens: Developer · Admin · Acuan: 5 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Open API

Antarmuka untuk sistem luar membaca dan mengubah data Inbox tanpa membuka aplikasi. Semua akses memakai API key, dan setiap permintaan tercatat untuk keperluan audit.

## Membuat API key
1. Buka **Pengaturan → Organisasi → API key**.
1. Buat kunci baru dan beri nama yang menjelaskan pemakainya (mis. "integrasi-gudang").
1. Salin kunci saat ditampilkan — setelah itu nilainya tidak bisa dilihat lagi.
1. Simpan di secret manager sistem Anda.

> **Jangan tempel kunci di tempat publik** — Kunci yang bocor bisa dipakai membaca data pelanggan. Bila itu terjadi, cabut kuncinya dan buat yang baru; kunci lama langsung berhenti berlaku.

## Kemampuan yang tersedia

| Area | Yang bisa dilakukan |
| --- | --- |
| Percakapan | Cari berdasarkan properti, baca detail, ubah properti dan status |
| Ticket | Cari, baca, ubah status dan properti, tautkan ticket eksternal |
| Pelanggan | Memperkaya profil dengan riwayat transaksi dari sistem luar |
| Broadcast | Membuat dan membaca daftar siaran |
| Team Inbox | Membaca struktur Team Inbox |

Pencarian bisa memakai filter, dan hasilnya dibatasi oleh cakupan kredensial yang dipakai. Perubahan properti dan status tercatat di audit log.

## Data sensitif di respons API

Field yang ditandai sensitif dikembalikan dalam bentuk tersamar untuk kredensial yang tidak berhak. Respons menyertakan penanda apakah sebuah field sensitif dan apakah nilainya disamarkan, sehingga integrasi Anda bisa menanganinya tanpa menebak.

| Yang dikembalikan | Arti |
| --- | --- |
| Penanda field sensitif | Field ini mengikuti kebijakan privasi organisasi |
| Penanda tersamar | Nilai asli tidak dikirim ke kredensial Anda |
| Nilai tampilan | Bentuk tersamar yang aman ditampilkan |
| Penanda ada nilai | Apakah nilai aslinya terisi, tanpa membocorkan isinya |

Filter berdasarkan nilai sensitif ditolak untuk kredensial tersamar — bukan dikembalikan sebagai hasil kosong.

## Log permintaan dan audit

Setiap permintaan Open API tercatat, sehingga masalah integrasi bisa ditelusuri tanpa menebak:

| Field | Isi |
| --- | --- |
| Method & path | Permintaan apa yang dipanggil |
| Status & durasi | Hasil dan lama proses |
| Body & respons | Isi permintaan dan jawaban (dengan penyamaran untuk data sensitif) |
| IP & user-agent | Asal permintaan |
| Identifier kunci | Kunci mana yang dipakai |
| Correlation ID | Penanda untuk mencocokkan dengan log di sisi Anda |

Log punya masa simpan terbatas (TTL) — data lama dibersihkan otomatis, jadi unduh yang Anda butuhkan untuk audit jangka panjang.

**Terverifikasi di kode backend:** koleksi log Open API memang memakai **TTL index** (`expireAfterSeconds`) sehingga baris lama dihapus otomatis oleh MongoDB. Header yang dibaca `x-api-key`, dan correlation ID diambil dari header `x-correlation-id`.

## Batasan laju dan kegagalan
- Permintaan melewati batas ditolak dengan kode kesalahan, bukan diantrikan diam-diam.
- Kesalahan validasi mengembalikan pesan yang menyebut field bermasalah.
- Untuk operasi massal, hasilnya dilaporkan per item sehingga sebagian bisa berhasil.

## Catatan penting

> **Batas publikasi** — Halaman ini menjelaskan kemampuan secara umum. Daftar endpoint lengkap dan batas akses publik masih menunggu keputusan tim teknis, sehingga dokumentasi ini sengaja tidak memuat daftar endpoint internal.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/OPEN API/PRD OPEN API - conversation n ticket.md`
- `PRD/OPEN API/PRD OPEN API - ticket.md`
- `PRD/OPEN API/PRD OPEN API - Broadcast System.md`
- `PRD/OPEN API/PRD OPEN API - Broadcast list.md`

## Halaman terkait
- [Ringkasan Developer](overview.md)
- [Webhook: Status Ticket](webhook-ticket.md)
- [Webhook: Transkrip Livechat](webhook-transkrip.md)
- [Organisasi & API Key](organisasi.md)
- [Peran & Hak Akses](peran-akses.md)

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Kolom yang dipilih mengandung data pribadi (PII). Kolom PII akan disamarkan sesuai permission Anda | Kredensial tersamar meminta kolom PII |
| Kredensial media tidak ditemukan | API key yang dipakai sudah tidak ada/dicabut |
| Endpoint API pihak ketiga tidak ditemukan. | Alamat tujuan sync/webhook tidak ditemukan |
