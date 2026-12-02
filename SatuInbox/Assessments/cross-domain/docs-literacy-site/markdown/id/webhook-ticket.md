# Webhook: Status Ticket

> Developer · ok · `webhook-ticket`

Webhook memberi tahu sistem Anda saat terjadi sesuatu di SatuInbox. Halaman ini membahas webhook untuk perubahan status ticket dan pesan masuk.

Audiens: Developer · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Webhook

Cara SatuInbox memberi tahu sistem Anda bahwa sesuatu terjadi — tanpa Anda harus menanyakan berulang kali. Halaman ini membahas event pesan masuk dan perubahan status ticket.

## Tiga kartu di halaman Webhook

Terverifikasi di dev-app: halaman **Pengaturan → Developer → Webhook** berisi **tiga kartu terpisah**, bukan satu. Tiap kartu punya kolom **URL Endpoint**, tombol **Uji webhook**, dan **Status aktif**.

| Kartu | Kegunaan | Setelan khusus |
| --- | --- | --- |
| Webhook Ticket | Notifikasi saat status ticket berubah | URL Endpoint, Uji webhook, Status aktif |
| Webhook Transkrip Livechat | Transkrip dikirim saat percakapan livechat berakhir | URL Endpoint, Uji webhook, Status aktif |
| Webhook Pesan | Pesan masuk & keluar dikirim ke endpoint Anda secara real-time | URL Endpoint, Uji webhook, plus dua sakelar: Kirim pesan masuk dan Kirim pesan keluar |

> **Arah pengiriman diatur per kartu** — Kartu **Webhook Pesan** punya dua sakelar arah (**Kirim pesan masuk**, **Kirim pesan keluar**). Kartu Ticket dan Transkrip tidak punya sakelar arah — keduanya hanya punya satu status aktif.

## Menyiapkan endpoint
1. Siapkan URL HTTPS di server Anda yang bisa menerima permintaan POST.
1. Pastikan endpoint membalas **2xx** dengan cepat — balasan di luar 2xx dianggap gagal.
1. Daftarkan URL tersebut sebagai target webhook, lalu aktifkan.
1. Kirim **test event** untuk memastikan tanda tangan dan payload terbaca benar.

## Apa yang dikirim

Permintaan berupa POST dengan badan JSON. Untuk event pesan masuk, badan memuat data berikut:

| Field | Isi |
| --- | --- |
| event | Nama event, mis. message.inbound |
| phone | Nomor pengirim dalam format internasional |
| content | Isi pesan |
| timestamp | Waktu kejadian (ISO 8601, UTC) |
| messageId | Penanda unik dan stabil per pesan |
| accountChannelId | Akun channel penerima — dipakai untuk menyaring di sisi Anda |
| companyId | Organisasi yang menerima pesan |

## Memverifikasi tanda tangan

Setiap permintaan membawa dua header:

| Header | Isi |
| --- | --- |
| X-Satuinbox-Signature | sha256= diikuti HMAC-SHA256 atas badan permintaan mentah dengan signing secret |
| X-Satuinbox-Timestamp | Waktu pengiriman |
1. Ambil badan permintaan **mentah** (sebelum di-parse), lalu hitung HMAC-SHA256 dengan signing secret Anda.
1. Bandingkan hasilnya dengan nilai pada header signature.
1. Pastikan selisih waktu dengan header timestamp masih dalam batas toleransi (300 detik) untuk mencegah pengiriman ulang berbahaya.
1. Bila salah satu gagal, tolak permintaan dan jangan memproses isinya.

> **Kunci verifikasi** — Hitung tanda tangan atas badan mentah, bukan hasil parsing ulang JSON. Parsing yang mengubah urutan kunci atau spasi akan membuat tanda tangan selalu tidak cocok.

## Menerima event yang sama dua kali

Pengiriman ulang memakai `messageId` yang sama, jadi jadikan nilai itu sebagai kunci idempotensi. Bila sistem Anda menerima pesan yang sama dua kali, cukup respons sukses — jangan proses dua kali.

## Retry dan kegagalan

| Kondisi | Perilaku SatuInbox |
| --- | --- |
| Balasan 2xx | Ditandai terkirim |
| Timeout (di atas 10 detik) | Dicoba ulang dengan jeda yang makin panjang |
| Balasan non-2xx | Dicoba ulang — termasuk 4xx, karena bisa jadi gangguan sesaat |
| Semua percobaan habis | Ditandai gagal dan dicatat di delivery log, tanpa memengaruhi percakapan |

Kegagalan webhook **tidak** menghentikan pemrosesan pesan di SatuInbox — pesan tetap masuk Inbox normal.

**Terverifikasi di kode backend:** jumlah percobaan berbeda menurut jenis webhook, karena keduanya memakai konfigurasi terpisah.

| Jenis webhook | Percobaan | Timeout per percobaan | Jeda antar percobaan |
| --- | --- | --- | --- |
| Webhook pesan masuk | 5 kali | 10 detik | 1 detik → 5 detik → 30 detik → 2 menit |
| Webhook transkrip livechat | 3 kali | 5 detik | 5 detik, berlipat naik tiap percobaan |

> **Kalau Anda mengira semuanya lima kali** — Angka lima hanya berlaku untuk webhook pesan masuk. Webhook transkrip berhenti lebih cepat — tiga percobaan — sehingga endpoint transkrip perlu merespons lebih sigap.

## Mematikan webhook

Webhook bisa dinonaktifkan tanpa menghapus konfigurasi, dan diaktifkan lagi saat siap. Bila URL target diganti saat proses retry berjalan, percobaan berikutnya memakai URL terbaru.

## Yang belum tersedia

> **Segera** — Webhook multi-event (penugasan, penutupan, dan siklus ticket lain sebagai event tersendiri) belum tersedia. Saat ini engine fokus pada satu jenis event pesan masuk.

## Kegagalan yang paling sering terjadi

| Pesan | Kapan muncul |
| --- | --- |
| Endpoint menerima 4xx/5xx | SatuInbox mencoba ulang dengan jeda makin panjang |
| Event yang sama diterima dua kali | Retry memakai messageId yang sama — dedup di sisi Anda |
| Tanda tangan tidak cocok | HMAC dihitung atas JSON hasil parsing, bukan badan mentah |
| Selisih waktu > 300 detik | Permintaan ditolak sebagai kemungkinan replay |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Platform/PRD Platform - Inbound Message Outbound Webhook.md`

## Halaman terkait
- [Ringkasan Developer](overview.md)
- [Open API & API Key](open-api.md)
- [Webhook: Transkrip Livechat](webhook-transkrip.md)
- [Detail Ticket](ticket-detail.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Endpoint menerima 4xx/5xx | SatuInbox mencoba ulang dengan jeda makin panjang |
| Event diterima dua kali | Retry memakai messageId yang sama — dedup di sisi Anda |
| Tanda tangan tidak cocok | HMAC dihitung atas JSON hasil parsing, bukan badan mentah |
| Selisih waktu > 300 detik | Permintaan ditolak sebagai kemungkinan replay |
