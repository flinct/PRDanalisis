# SLA Percakapan

> SLA, CSAT & Analitik · ok · `sla-percakapan`

SLA percakapan menetapkan berapa lama pelanggan boleh menunggu. Nilainya diatur per channel, karena channel yang sinkron (livechat) dan yang asinkron (email) wajar punya tenggat berbeda.

Audiens: Admin · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu SLA Percakapan

Janji waktu kepada pelanggan: berapa lama mereka boleh menunggu balasan pertama dan sampai kapan percakapan diselesaikan. Nilainya diatur per channel.

## Empat titik waktu

| Kode | Peristiwa |
| --- | --- |
| T1 | Pesan pertama pelanggan masuk |
| T2 | Percakapan pertama kali ditugaskan ke agen |
| T3 | Balasan pertama agen yang terlihat pelanggan |
| T4 | Percakapan ditutup |

## Empat metrik

Terverifikasi di dev-app: halaman SLA memakai label Indonesia, bukan singkatan Inggris. Keduanya menunjuk metrik yang sama — kolom tengah memetakannya.

| Label di aplikasi | Disebut juga | Rumus | Jam kerja |
| --- | --- | --- | --- |
| Waktu Respon Pertama | FRT | T1 → T3 | Waktu kalender |
| Waktu Tunggu Lead | RLT | T2 → T3 | Mengikuti jam kerja |
| Waktu Penyelesaian | TTC | T1 → T4 | Mengikuti jam kerja |
| Wait Time | Wait Time | T1 → T2 | Waktu kalender, tidak pernah berhenti |

> **Menerjemahkan istilah** — Kalau rekan tim Anda berbicara soal "FRT", yang dimaksud di aplikasi adalah **Waktu Respon Pertama**. Untuk RLT gunakan **Waktu Tunggu Lead**, dan untuk TTC gunakan **Waktu Penyelesaian**. Gunakan label aplikasi saat berkomunikasi dengan pengguna, dan singkatan saat menulis dokumentasi teknis.

> **Aturan wajib** — `FRT = Wait Time + RLT`. Bila tiga angka ini tidak konsisten, masalahnya ada pada pencatatan titik waktu, bukan pada rumusnya.

## Metrik mana yang dijeda

| Metrik | Jeda saat menunggu pelanggan | Jeda saat agen AUX |
| --- | --- | --- |
| FRT | Tidak pernah | Hanya bila kebijakan AUX diaktifkan |
| TTC | Ya | Hanya bila kebijakan AUX diaktifkan |
| RLT | Menunggu kebijakan final | Menunggu kebijakan final |
| Wait Time | Tidak pernah | Tidak pernah |

Catatan penting: **catatan internal tidak dihitung** sebagai balasan agen untuk FRT. Hanya pesan yang terlihat pelanggan yang menghentikan hitungan.

## Kapan siklus SLA dimulai

Siklus SLA percakapan dimulai saat percakapan **pertama kali ditugaskan ke agen**. Sebelum itu percakapan berada di antrian, dan yang berjalan adalah Wait Time, bukan FRT.

## Pengaturan per channel

Terverifikasi di dev-app: ada **tujuh kartu channel** — Widget, WhatsApp API, WhatsApp Web, Instagram, Messenger, **Telegram**, dan Email — masing-masing dengan tiga baris durasi (**Waktu respon pertama**, **Waktu respon lead**, **Waktu penyelesaian**) plus **Pengingat**, ditambah satu bagian **Kebijakan** bersama.

| Kartu channel | Isi |
| --- | --- |
| Widget | Tiga durasi + pengingat per metrik |
| WhatsApp API | Tiga durasi + pengingat per metrik |
| WhatsApp Web | Tiga durasi + pengingat per metrik |
| Instagram | Tiga durasi + pengingat per metrik |
| Messenger | Tiga durasi + pengingat per metrik |
| Telegram | Tiga durasi + pengingat per metrik (ada di halaman SLA) |
| Email | Tiga durasi + pengingat per metrik |

### Bagian Kebijakan (berlaku semua channel)

| Setelan | Arti |
| --- | --- |
| Jeda SLA TTC saat 'menunggu pelanggan' | Bila aktif, hitungan Waktu Penyelesaian berhenti selama status menunggu pelanggan |
| Hitung SLA saat agen dalam mode AUX | Bila aktif, SLA tetap berjalan meski agen sedang AUX/Away |

Tiap channel punya satu kartu sendiri, ditambah satu bagian **Kebijakan** bersama yang berlaku untuk semua channel. Pengaturan yang disimpan hanya berlaku untuk siklus SLA berikutnya — siklus yang sedang berjalan tetap memakai nilai lamanya.

## Pengingat dan breach
- Satu pengingat per metrik per channel, dalam satuan menit/jam/hari.
- Durasi pengingat harus lebih kecil dari durasi SLA metrik tersebut.
- Pengingat tidak dikirim selama metrik dijeda; setelah jeda selesai sistem mengevaluasi ulang.
- Breach tetap terjadi meskipun pengingatnya tidak diaktifkan.
- Penerima: supervisor pada cakupan tim saat itu, dan assignee saat itu. Bila percakapan belum ditugaskan, hanya supervisor yang diberi tahu.
 ])}

## Warna dan tampilan

Hitungan SLA diwarnai menurut sisa waktu: hijau di atas 50%, kuning di antara 50% dan 10%, merah di 10% ke bawah atau sudah lewat batas. Angka negatif berarti sudah melewati tenggat.

## Ringkasan di dasbor

Supervisor melihat dua kartu: **SLA Hampir Terlewat** dan **SLA Terlewat**, sesuai cakupannya. Daftar "hampir terlewat" diurutkan dari sisa waktu paling sedikit; daftar "terlewat" diurutkan dari keterlambatan paling lama.

## Siapa yang boleh mengubah

| Peran | Akses |
| --- | --- |
| Admin | Mengubah dan menyimpan |
| Supervisor | Melihat saja |
| Agen | Tidak berakses ke pengaturan |

## Catatan dari aplikasi

> **Terverifikasi di dev-app** — Halaman SLA di aplikasi menyatakan bahwa SLA percakapan bersifat umum dan **belum terintegrasi dengan alur kerja** — semua percakapan baru mengikuti aturan default ini. Artinya SAAT INI pengaturan SLA berlaku sebagai satu set aturan global, bukan per Team Inbox.

## Batas halaman ini

> **Belum final** — Perilaku SLA saat percakapan di-*hold* atau di-*snooze* (keduanya belum ada untuk percakapan), serta perilaku SLA setelah percakapan dibuka kembali, masih menunggu keputusan produk. Halaman ini sengaja tidak menjabarkannya agar tidak menyesatkan.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
   - `Memory/global-memory.md`
   - `PRD/SLA conversation n ticket/PRD Conversation SLA.md`
   - `PRD/SLA conversation n ticket/PRD Conversation RLT.md`

## Halaman terkait
   - [SLA Ticket](ticket-sla.md)
   - [Analitik per Peran](analitik-role.md)
   - [Daftar Chat & Navigasi](chat-list.md)
   - [Pengaturan Workflow Ticket](ticket-workflow-setting.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Duration is required | Durasi SLA percakapan dikosongkan |
| Duration must be between 1 and 999 | Durasi di luar rentang yang diterima |
| Reminder must be smaller than the SLA duration | Pengingat tidak lebih kecil dari durasi SLA |
| Value must be at least 1 | Angka yang diisi nol atau negatif |
