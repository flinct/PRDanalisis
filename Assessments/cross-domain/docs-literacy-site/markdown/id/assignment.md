# Penugasan & Aksi Massal

> Inbox & Percakapan · ok · `assignment`

Penugasan menentukan siapa yang bertanggung jawab atas sebuah percakapan. SatuInbox menggabungkan tiga jalur: penugasan manual, pengambilan dari antrian oleh agen (*pull queue*), dan penggantian otomatis ketika agen menutup percakapan.

Audiens: Agen · Supervisor · Admin · Acuan: 5 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Penugasan

Mekanisme yang menentukan siapa bertanggung jawab atas sebuah percakapan. Tanpa penugasan yang rapi, percakapan menumpuk di antrian dan pelanggan menunggu tanpa pemilik.

## Status penugasan

| Status | Arti | Siapa yang melihat |
| --- | --- | --- |
| Unassigned | Percakapan menunggu di antrian, belum ada agen | Supervisor dan Admin di tab Belum Ditugaskan |
| Assigned | Sudah diambil lewat antrian atau ditugaskan manual | Agen pemilik dan atasannya |
| Closed | Sudah ditutup; agen melihat miliknya sendiri, supervisor melihat semua | Sesuai cakupan |

Status penugasan dihitung dari daftar participant percakapan: participant kosong berarti Unassigned. Satu percakapan bisa punya lebih dari satu assignee.

## Mengambil percakapan dari antrian (Get Conversation)
1. Buka **Kotak Pesan Anda**.
1. Di samping tombol **Get Conversation** ada kolom jumlah yang bisa diubah — bawaannya terisi seluruh jumlah antrian.
1. Klik **Get Conversation**. Percakapan diambil berurutan sesuai urutan masuk (FIFO), bukan dipilih-pilih.
1. Percakapan langsung berstatus Assigned dan muncul di Kotak Pesan Anda.

| Aturan | Nilai |
| --- | --- |
| Urutan pengambilan | FIFO — paling lama menunggu diambil lebih dulu |
| Jumlah per pengambilan | Bawaan = seluruh antrian; minimum 1; bisa diperkecil |
| Batas percakapan aktif per agen | Bisa diaktifkan Supervisor/Admin, minimum 1 |
| Pengembalian ke antrian karena tidak aktif | Opsional per organisasi, 5–120 menit |

> **Kalau antrian kosong** — Muncul pesan *No unassigned conversations available* dan tidak ada percakapan yang diambil. Kalau batas percakapan aktif tercapai, muncul *You have reached your maximum conversation limit*.

## Setelan penugasan di Pengaturan

Terverifikasi di dev-app: halaman **Pengaturan → Kotak Masuk → Penugasan** punya dua bagian.

| Bagian | Isi dan perilaku |
| --- | --- |
| Penugasan round-robin | Menugaskan percakapan baru otomatis berdasarkan batas beban kerja tiap anggota. Batas diatur di halaman Anggota Tim. Ada tautan Lihat Anggota Tim dan satu sakelar |
| Alasan pergi | Daftar alasan yang bisa dipilih anggota saat menyetel status menjadi "pergi" — pada akun ini: aku pergi, Makan Siang, Toilet, Meeting, Coaching. Ada tombol Tambah alasan |

> **Sakelar round-robin mematikan Tarik Percakapan** — Bila round-robin diaktifkan, tombol **Tarik Percakapan** dinonaktifkan — semua percakapan baru otomatis ditugaskan ke anggota yang tersedia sesuai batas beban kerjanya. Ini disebutkan langsung di halaman pengaturan.

## Penggantian otomatis

Selain pengambilan manual, sistem ikut mengisi antrian secara otomatis: saat agen login dan menerima chat, saat agen menutup percakapan (slot diganti percakapan berikutnya), dan lewat penjadwalan berkala yang mengambil percakapan paling lama menunggu lebih dulu. Artinya agen tidak perlu menunggu chat baru datang sendiri.

## Penugasan manual
- **Tugaskan ke agen lain** — Supervisor/Admin memilih agen atau tim dari tab Belum Ditugaskan.
- **Assign to Me** — jalur alternatif untuk agen yang tidak melihat tab Belum Ditugaskan karena hak akses.
- **Pindah antar Team Inbox** — percakapan yang dipindah ke Team Inbox lain kembali menjadi Unassigned di inbox tujuan, dan penugasan lama dilepas.

## Aksi massal

Pilih beberapa percakapan lewat kotak centang di Daftar Chat, lalu jalankan aksi berikut sekaligus:

| Aksi | Efek |
| --- | --- |
| Assign / unassign | Menetapkan atau melepas agen |
| Tutup / buka ulang | Mengubah status open ↔ closed |
| Tandai baca / belum dibaca | Mengubah status baca |
| Bintang | Menandai prioritas |
| Pin | Menyematkan ke atas daftar |
| Spam / junk | Menyembunyikan dari tampilan normal |

Bila ada satu aksi yang gagal di tengah proses massal, aksi lain tetap dijalankan dan kegagalan dilaporkan terpisah.

## Hal yang perlu diperhatikan
- Pengambilan FIFO mencegah *cherry-picking* — agen tidak memilih percakapan yang paling mudah.
- Perubahan penugasan langsung tercermin di Daftar Chat lewat event realtime, bukan menunggu muat ulang.
- Percakapan yang sudah ditutup bersifat tetap; membukanya kembali adalah aksi **reopen**, bukan penugasan ulang.

## Contoh antrian dan tombol ambil

`text

**Belum Ditugaskan (7)** menunggu rata-rata **4 mnt**
Antrian tertua `WhatsApp `  12 menit **Get Conversation** [ 5 ]
Setelah diambil → status **Assigned** dan muncul di Kotak Pesan Anda
`

Angka di dalam kurung adalah jumlah yang akan diambil. Bawaannya seluruh antrian; perkecil bila Anda ingin menangani lebih sedikit sekaligus.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Get New Conversation (Agent Pull Queue).md`
- `Memory/global-memory.md`

## Halaman terkait
- [Daftar Chat & Navigasi](chat-list.md)
- [Team Inbox](team-inbox.md)
- [Detail Percakapan](detail-percakapan.md)
- [Filter & Pencarian](filter-cari.md)
- [Tim & Jam Kerja](tim-shift.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| No unassigned conversations available | Antrian kosong saat klik Get Conversation |
| You have reached your maximum conversation limit | Batas percakapan aktif agen tercapai |
| Failed to update max conversation. Please try again. | Gangguan API/socket saat mengambil percakapan |
| Nilai jumlah kembali ke bawaan | Jumlah pengambilan yang diisi tidak valid |
| Akses ditolak | Agen mencoba menugaskan ke agen lain |
