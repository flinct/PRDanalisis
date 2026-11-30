# Filter & Pencarian

> Inbox & Percakapan · ok · `filter-cari`

Ada dua pencarian berbeda: **filter di Daftar Chat** yang mempersempit daftar percakapan, dan **pencarian global** yang mencari percakapan dan ticket sekaligus berdasarkan identitas bisnis seperti nomor AWB atau Order ID.

Audiens: Agen · Supervisor · Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Filter & Pencarian

Dua alat berbeda: filter mempersempit daftar yang sedang Anda lihat, sedangkan pencarian global mencari di seluruh percakapan dan ticket berdasarkan identitas bisnis. Keduanya dibahas di sini supaya Anda memakai yang tepat.

## Filter di Daftar Chat

| Dimensi filter | Nilai yang tersedia |
| --- | --- |
| Status | Terbuka, ditutup, berbintang, spam, junk |
| Channel | WhatsApp Web, WhatsApp API, Instagram, Facebook Messenger, Email, Livechat Widget, grup |
| Tag | Tag aktif pada percakapan |
| Assignee | Agen tertentu atau belum ditugaskan |
| Team Inbox | Team Inbox tertentu |
| Tanggal | Rentang tanggal aktivitas |
| Baca | Sudah dibaca / belum dibaca |

Semua filter bisa digabung, dan filter yang aktif ditampilkan sebagai chip yang bisa dilepas satu per satu atau direset sekaligus.

## Urutan (sorting)

| Urutan | Dipakai untuk |
| --- | --- |
| Aktivitas terbaru | Bawaan — melihat yang paling baru bergerak |
| Terlama | Menuntaskan antrian yang menumpuk |
| Belum dibaca lebih dulu | Menyisir pesan yang belum disentuh |
| Urgensi SLA | Mendahulukan yang hampir lewat batas |
| Alfabetis | Mencari pelanggan berdasarkan nama |

## Cakupan pencarian mengikuti hak akses

Hasil pencarian **tidak pernah** boleh melebihi cakupan yang sedang aktif. Kalau Anda hanya melihat sebagian percakapan, itu karena cakupan Anda memang sebagian — bukan karena datanya tidak ada. Pencarian juga tidak memberi petunjuk bahwa ada data di luar cakupan Anda.

## Pencarian global: percakapan + ticket

Pencarian global dibuka dari menu **Cari** di sidebar dan tampil sebagai popup di atas halaman yang sedang Anda buka, jadi konteks kerja tidak hilang. Pintasan papan ketik **Ctrl+K** / **Cmd+K** membuka popup yang sama dengan kolom input langsung aktif.

### Cara kerjanya
1. Ketik identitas bisnis yang ingin dicari — misalnya nomor AWB, Order ID, atau Tracking Number yang sudah disetujui sebagai kunci pencarian di ruang kerja Anda.
1. Sistem mencocokkan secara **persis** setelah normalisasi huruf besar/kecil dan pemisah (tanda hubung, spasi, garis bawah).
1. Hasil dikelompokkan per domain: **Percakapan** dan **Tiket**.
1. Klik hasil untuk membuka Room percakapan atau Detail ticket; popup otomatis menutup.

### Kenapa sebuah hasil muncul

Setiap saran menampilkan **Matched by** (field yang cocok) dan **Matched value** (nilai yang cocok). Kalau satu record cocok lewat beberapa field, hanya field dengan prioritas tertinggi yang ditampilkan — supaya alasannya tidak ambigu.

`text

**Matched by:** awb **Matched value:** AWB-1234
`Percakapan (2) Tiket (1) `
`

### Arti urutan hasil
- Kecocokan persis pada kunci bisnis berprioritas tinggi selalu di atas hasil yang lebih lemah.
- Kalau kekuatan kecocokan sama, record yang paling baru diperbarui tampil lebih dulu di domainnya.
- Hasil yang hanya cocok lewat kriteria sekunder berada di bawah hasil pencocokan atribut utama.

### State yang mungkin muncul

| Kondisi | Yang terlihat |
| --- | --- |
| Pencarian berjalan | Mencari... |
| Tidak ada hasil | Tidak ada data terkait ditemukan. |
| Satu domain gagal, domain lain berhasil | Hasil yang berhasil tetap tampil; domain yang gagal menampilkan tombol Coba lagi |
| Dua domain gagal | Gagal memuat hasil pencarian. Coba lagi. |
| Salah satu domain melewati batas waktu | Sebagian hasil tidak berhasil dimuat. |

Kata kunci dan hasil terakhir disimpan selama sesi, sehingga popup bisa dibuka-tutup tanpa kehilangan konteks. Tersedia juga halaman pencarian penuh agar hasil bisa dibagikan lewat tautan.

## Batasan yang perlu diketahui
- Fase pencarian saat ini hanya mencocokkan secara persis — bukan pencarian mirip (fuzzy) atau pencarian sebagian kata.
- Pencarian global tidak mengubah data: tidak membuat tag, tidak menautkan percakapan, tidak menggabungkan record.
- Pencarian di dalam satu room punya cakupannya sendiri (hanya percakapan itu) — lihat [Chat Room](chat-room.md).

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/global search/PRD - Global Search (Conversation + Ticket).md`
- `Memory/global-memory.md`

## Halaman terkait
- [Daftar Chat & Navigasi](chat-list.md)
- [Chat Room](chat-room.md)
- [Detail Percakapan](detail-percakapan.md)
- [Daftar Ticket](ticket-list.md)

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Percakapan tidak ditemukan. | Kata kunci tidak cocok di percakapan maupun ticket |
| Mencari... tidak berhenti | Permintaan belum selesai; cek koneksi |
| Gagal memuat data. Coba lagi nanti. | Kedua domain (percakapan & ticket) gagal dimuat |
| Gagal memuat — coba lagi | Salah satu domain melewati batas waktu |
| Hasil tidak muncul padahal data ada | Data berada di luar cakupan akses Anda |
