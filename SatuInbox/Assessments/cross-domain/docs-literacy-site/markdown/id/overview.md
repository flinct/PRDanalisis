# Ringkasan Developer

> Developer · ok · `overview`

Bagian Developer menjelaskan dua cara menyambungkan sistem Anda sendiri ke SatuInbox: **Open API** untuk membaca dan mengubah data, dan **Webhook** untuk menerima kabar saat sesuatu terjadi.

Audiens: Developer · Admin teknis · Acuan: 3 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Bagian Developer

Dokumentasi untuk tim teknis yang ingin menghubungkan sistem sendiri ke SatuInbox — membaca data lewat Open API, dan menerima kabar lewat webhook.

## Kapan butuh yang mana

| Kebutuhan | Pakai |
| --- | --- |
| Mengambil daftar percakapan atau ticket | Open API |
| Mengubah status atau properti dari sistem luar | Open API |
| Menyisipkan riwayat transaksi ke profil pelanggan | Open API |
| Mereaksi seketika saat pesan pelanggan masuk | Webhook |
| Menerima transkrip livechat saat percakapan ditutup | Webhook |

Aturan praktisnya: kalau Anda perlu **menanyakan** sesuatu, pakai Open API; kalau Anda perlu **dikabari**, pakai webhook.

## Prasyarat
- Akses Admin untuk membuat API key.
- Kunci API disimpan aman dan tidak ditulis di kode yang bisa dibaca publik.
- Alamat server Anda bisa menerima permintaan HTTPS masuk (untuk webhook).
- Anda tahu alamat dasar (base URL) yang berlaku untuk organisasi Anda — lihat bagian di bawah.

## Alamat dasar (base URL)

Alamat dasar API mengikuti alamat aplikasi organisasi Anda dan bisa berubah bersamaan dengan perpindahan domain. **Jangan menempelkan alamat yang di-hardcode** dari dokumentasi lain — ambil alamat yang berlaku dari halaman Open API di organisasi Anda, atau simpan sebagai konfigurasi.

> **Pola yang aman** — Simpan base URL sebagai environment variable, bukan literal di kode. Saat domain berpindah, cukup ubah satu nilai tanpa menyentuh logika integrasi.

## Otentikasi

Semua permintaan Open API memakai **API key** yang dibuat dari pengaturan organisasi. Tidak ada sesi login, tidak ada cookie — jadi sistem Anda tidak perlu menyimpan kredensial pengguna. Satu kunci sebaiknya dipakai satu integrasi, supaya bisa dicabut tanpa mengganggu yang lain.

Kunci dikirim di header permintaan. Jangan pernah menaruhnya di query string: URL ikut tercatat di log server, proxy, dan riwayat browser.

**Terverifikasi di kode backend:** nama header yang dibaca adalah `x-api-key` (guard `api-key.guard.ts`). Kunci dicari di cache lebih dulu, lalu divalidasi ke layanan autentikasi — jadi permintaan dengan kunci tidak dikenal ditolak sebelum menyentuh logika bisnis.

Untuk penelusuran antar sistem, backend membaca header `x-correlation-id` bila Anda mengirimkannya.

## Tiga hal yang perlu disiapkan sebelum produksi
1. Buat API key dan simpan di secret manager, bukan di repositori.
1. Siapkan endpoint penerima webhook yang membalas 2xx dengan cepat, lalu validasi tanda tangannya.
1. Siapkan penanganan kegagalan: retry dari pihak SatuInbox berarti endpoint Anda harus tahan menerima event yang sama dua kali.

## Batas dan tanggung jawab
 —

| Aspek | Ketentuan |
| --- | --- |
| Autentikasi | API key; kunci berbeda untuk lingkungan berbeda |
| Batasan laju | Diberlakukan per kunci; permintaan berlebih ditolak, bukan diantrikan |
| Audit | Permintaan Open API tercatat: method, path, status, durasi, dan correlation ID — terverifikasi di open-api-log.interceptor.ts |
| Data sensitif | Field yang ditandai sensitif dikembalikan dalam bentuk tersamar untuk kredensial berhak terbatas |
| Penyimpanan log | Log punya masa simpan terbatas; unduh yang dibutuhkan untuk audit jangka panjang |

## Halaman bagian ini
[](open-api.md)[](webhook-ticket.md)[](webhook-transkrip.md)

| Halaman | Isi |
| --- | --- |
| Open API & API Key | Membuat kunci, memanggil resource, membaca log permintaan |
| Webhook: Status Ticket | Menerima kabar perubahan status ticket dan pesan masuk |
| Webhook: Transkrip Livechat | Menerima transkrip saat percakapan widget ditutup |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Platform/PRD Platform - Inbound Message Outbound Webhook.md`

## Halaman terkait
- [Open API & API Key](open-api.md)
- [Webhook: Status Ticket](webhook-ticket.md)
- [Webhook: Transkrip Livechat](webhook-transkrip.md)
- [Organisasi & API Key](organisasi.md)
- [Peran & Hak Akses](peran-akses.md)

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Kolom yang dipilih mengandung data pribadi (PII). Kolom PII akan disamarkan sesuai permission Anda | Kredensial tersamar meminta kolom PII |
| Kredensial media tidak ditemukan | Kunci integrasi tidak ditemukan atau sudah dicabut |
| Akses ditolak. | Peran tanpa hak membuat API key |
