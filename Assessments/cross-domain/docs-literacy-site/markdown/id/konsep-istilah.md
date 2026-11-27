# Konsep & Istilah

> Mulai · dev · `konsep-istilah`

Sebelum menyentuh menu apa pun, kenali dulu empat objek inti SatuInbox: **Channel**, **Percakapan**, **Ticket**, dan **Kontak**. Hampir semua istilah lain adalah turunan dari keempatnya.

Audiens: Agen · Supervisor · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Channel dan Account Channel

**Channel** adalah jenis jalur pesan yang didukung: WhatsApp Web, WhatsApp API, Instagram, Facebook Messenger, Email, Livechat Widget, dan grup WhatsApp. **Account Channel** adalah satu akun konkret di dalam channel tersebut — misalnya satu nomor WhatsApp tertentu atau satu kotak email tertentu. Jadi satu channel bisa punya banyak account channel.

Account channel bisa ditandai sebagai **main account**, yaitu akun default yang dipakai ketika sebuah fitur perlu memilih salah satu akun secara otomatis.

## Percakapan, Room, dan Pesan

| Istilah | Arti |
| --- | --- |
| Percakapan (conversation) | Satu utas komunikasi dengan satu pelanggan pada satu account channel. Ini objek yang tampil sebagai kartu di Daftar Chat. |
| Room | Tampilan tempat pesan dibaca dan dikirim untuk satu percakapan. Satu percakapan punya satu room. |
| Pesan (message) | Satu balon chat, bisa teks, media, atau tipe khusus (voice note, kartu kontak). |
| Catatan internal | Pesan yang hanya terlihat oleh tim internal dan tidak dikirim ke pelanggan. |
| Participant | Agen yang terlibat dalam percakapan. Participant adalah sumber status Assigned — kalau participant kosong, percakapan berarti Unassigned. |

## Status percakapan

Percakapan hanya punya dua status kanonik:

| Status | Arti |
| --- | --- |
| open | Percakapan masih berjalan dan bisa dibalas. |
| closed | Percakapan sudah ditutup. Percakapan yang sudah ditutup bersifat tetap dan bisa dibuka lagi lewat reopen. |

> **Istilah lama** — Penyebutan *Unassigned → Ongoing → Resolved* berasal dari versi lama produk dan sudah tidak dipakai. Gunakan `open` / `closed` plus status penugasan (Assigned / Unassigned).

**Reopen** mengubah `closed` kembali menjadi `open`. Reopen berbeda dari **archive**: archive menyembunyikan percakapan dari tampilan harian tanpa mengubah arti statusnya.

## Ticket

**Ticket** adalah unit kerja terstruktur untuk masalah yang butuh tindak lanjut lebih panjang dari satu sesi chat. Ticket punya tipe, stage/pipeline, prioritas, custom attribute, dan SLA sendiri — terpisah dari SLA percakapan.

| Aspek | Percakapan | Ticket |
| --- | --- | --- |
| Fokus | Dialog dengan pelanggan | Penyelesaian masalah |
| Status | open / closed | open / close, plus state snooze |
| SLA | FRT & TTC per channel | FRT, TTC, dan SLA per stage |
| Bisa ditautkan | Bisa dikonversi menjadi ticket | Bisa punya linked conversation |

Detail perbedaannya ada di [Ticket vs Percakapan](ticket-ringkasan.md).

## Kontak

**Kontak** adalah satu pelanggan, dan hanya ada **satu kontak global per pelanggan** — bukan satu per channel. Nomor telepon yang sudah dinormalisasi menjadi kunci identitas, sehingga pelanggan yang sama dari WhatsApp dan Instagram tetap mengarah ke satu kontak. Deteksi duplikat juga memakai nomor ternormalisasi ini.

## Team Inbox

**Team Inbox** mengelompokkan account channel dan member ke dalam satu unit kerja dengan icon, warna, dan aturan routing. Agen melihat percakapan lewat Team Inbox yang menjadi cakupannya; supervisor melihat cakupan yang lebih luas.

## Istilah SLA

SLA percakapan dihitung dari empat titik waktu, disingkat T1–T4:

| Kode | Titik waktu | Arti |
| --- | --- | --- |
| T1 | Pesan pertama pelanggan masuk | Awal hitungan |
| T2 | Percakapan pertama kali ditugaskan ke agen | Akhir masa tunggu di antrian |
| T3 | Balasan pertama agen yang terlihat pelanggan | Awal respons nyata |
| T4 | Percakapan ditutup | Akhir siklus |

| Metrik | Rumus | Jam kerja |
| --- | --- | --- |
| Wait Time | T1 → T2 | Waktu kalender, tidak pernah berhenti |
| RLT (Response Lead Time) | T2 → T3 | Mengikuti jam kerja |
| FRT (First Response Time) | T1 → T3 | Waktu kalender |
| TTC (Time to Close) | T1 → T4 | Mengikuti jam kerja |

> **Aturan yang harus selalu benar** — `FRT = Wait Time + RLT`. Kalau angkanya tidak cocok, yang salah adalah pencatatan salah satu titik waktu, bukan rumusnya.

Warna ambang SLA: hijau di atas 50% sisa waktu, kuning di antara 50% dan 10%, merah di 10% ke bawah atau sudah lewat batas.

> **Area yang belum final** — Perilaku SLA saat percakapan di-*hold* atau di-*snooze* dan perilaku SLA setelah reopen masih menunggu keputusan produk. Halaman dokumentasi ini tidak menjabarkan perilaku tersebut.

## Daftar istilah ID ↔ EN

| Indonesia | English | Catatan |
| --- | --- | --- |
| Percakapan | Conversation | Objek utas chat |
| Room | Room | Tampilan tempat membalas |
| Tiket | Ticket | Unit kerja terstruktur |
| Kontak | Contact | Satu pelanggan global |
| Team Inbox | Team Inbox | Tidak diterjemahkan |
| Account Channel | Account Channel | Akun konkret dalam satu channel |
| Penugasan | Assignment | Status lewat participant |
| Penutupan / buka ulang | Close / Reopen | closed → open |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Memory/global-memory.md`
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Pengenalan SatuInbox](pengenalan.md)
- [Quick Start](quick-start.md)
- [Peran & Hak Akses](peran-akses.md)
- [Daftar Chat & Navigasi](chat-list.md)
- [Ticket vs Percakapan](ticket-ringkasan.md)
