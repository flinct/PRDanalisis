# Webhook: Transkrip Livechat

> Developer · ok · `webhook-transkrip`

Saat percakapan Livechat ditutup, SatuInbox bisa mengirim transkripnya sebagai email. Ada dua cara pengiriman: lewat webhook ke sistem Anda, atau langsung oleh SatuInbox.

Audiens: Developer · Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Webhook Transkrip

Transkrip percakapan Livechat bisa dikirim ke sistem Anda sebagai webhook, atau dikirim langsung oleh SatuInbox sebagai email. Halaman ini menjelaskan bedanya dan kapan memakai yang mana.

## Dua jalur yang berdiri sendiri, bukan tiga mode

> **Koreksi setelah pemeriksaan kode** — Tidak ada pilihan mode `webhook` / `email` / `both` di aplikasi. Yang ada adalah **dua sakelar terpisah**, dan keduanya bisa menyala bersamaan.

| Jalur | Di mana diatur | Cara menyalakan | Bawaan |
| --- | --- | --- | --- |
| Webhook transkrip | Pengaturan → Developer → Webhook, kartu Webhook Transkrip Livechat | Isi URL Endpoint, lalu aktifkan sakelar status | Nonaktif |
| Email transkrip | Pengaturan → Widget → tab Penampilan, bagian Email Transcript | Sakelar emailTranscriptEnabled | Nonaktif |

Keduanya tidak saling mengunci: menyalakan webhook tidak mematikan email, dan sebaliknya. Kalau satu jalur gagal, jalur lain tetap berjalan.

> **Yang perlu Anda putuskan** — Kalau Anda ingin pelanggan menerima email transkrip, nyalakan jalur email di Pengaturan Widget — **mengisi URL webhook saja tidak mengirim email apa pun**. Ini sumber kebingungan yang paling sering muncul.

## Kapan dikirim

Dipicu saat percakapan Livechat ditutup. Isi transkrip disiapkan lebih dulu, lalu dikirim lewat jalur mana pun yang sedang menyala — webhook, email, atau keduanya.

## Isi payload

| Bagian | Isi |
| --- | --- |
| Email | Subjek, versi HTML, dan versi teks biasa |
| Ringkasan | Data ringkas percakapan (peserta, waktu, dan ringkasan isi) |
| Transkrip | Seluruh isi percakapan dalam urutan waktu |
| Tautan | Tautan ke transkrip publik bertoken, bila diaktifkan |

Payload dibuat supaya bisa langsung dipakai: sistem Anda tidak perlu menyusun ulang email, cukup meneruskannya. Penanda percakapan disertakan agar pengiriman untuk percakapan yang sama bisa dikenali.

## Menyalakan email transkrip

Jalur email memerlukan kotak email yang sudah terhubung sebagai pengirim. Bila belum ada kotak email aktif, aktifkan dulu di **Add-ons channel** — transkrip tidak boleh terkirim dari alamat pengirim umum.

Alamat pengirim dan alamat balasan memakai alamat kotak email organisasi Anda, bukan alamat SatuInbox.

## Bila email pelanggan tidak ada

Bila email pelanggan tidak tersedia, email tidak dikirim dan kejadian itu dicatat sebagai "dilewati" di audit — bukan dianggap error yang perlu diulang.

## Kegagalan dan audit

| Kejadian | Yang dicatat |
| --- | --- |
| Email berhasil | Organisasi, mode, akun pengirim, penerima, status |
| Email gagal | Sama seperti di atas, ditambah alasan kegagalan |
| Kedua jalur menyala | Hasil webhook dan hasil email dicatat terpisah |

## Transkrip publik

Transkrip juga bisa diakses pelanggan lewat halaman baca-saja bertoken. Tokennya bisa dicabut kapan saja, dan tautan yang sudah dicabut langsung tidak berlaku. Ini terpisah dari pengiriman email/webhook.

## Keamanan
- Tautan transkrip bersifat bertoken — siapa pun yang punya tautannya bisa membukanya, jadi jangan diteruskan ke pihak yang tidak berkepentingan.
- Untuk mode webhook, verifikasi tanda tangan permintaan seperti pada webhook lainnya.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Transcript email/PRD Email Summary - SatuInbox send mode.md`
- `PRD/Transcript email/PRD Widget - email transcript.md`
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Ringkasan Developer](overview.md)
- [Webhook: Status Ticket](webhook-ticket.md)
- [Livechat Widget](livechat-widget.md)
- [Organisasi & API Key](organisasi.md)
- [Open API & API Key](open-api.md)
