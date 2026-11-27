# Daftar Chat & Navigasi

> Inbox & Percakapan · ok · `chat-list`

Daftar Chat menampilkan semua percakapan yang dapat Anda akses, sesuai peran dan cakupan channel.

Peran: semua · Acuan: PRD/Conversationv2/…Chat List.md · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Daftar Chat

Halaman pertama yang Anda lihat setelah masuk. Semua percakapan yang dapat Anda akses muncul di sini sebagai kartu, terurut menurut aturan yang Anda pilih. Bagian ini menjelaskan struktur navigasinya, bukan isi percakapannya.

## Kontrol di atas daftar chat

Terverifikasi di dev-app: di atas daftar ada empat kontrol tetap — **filter status** (mis. "45 Terbuka"), **filter baca** ("Semua"), **urutan** ("Terbaru"), serta tombol **Cari**. Dua tombol lain membuka panel: **Tata Letak dan Visibilitas** dan **Filter Lanjutan**.

| Kontrol | Pilihan yang terlihat |
| --- | --- |
| Filter status | Terbuka, dan status percakapan lain |
| Filter baca | Semua, Belum dibaca, Sudah dibaca |
| Urutan | Terbaru, dan urutan lain yang tersedia |
| Cari | Membuka kolom pencarian di dalam daftar |
| Tata Letak dan Visibilitas | Mengatur kolom/elemen yang tampil pada tiap kartu |
| Filter Lanjutan | Membuka filter tambahan di luar tiga kontrol utama |

## Navigasi

| Menu | Isi | Terlihat untuk |
| --- | --- | --- |
| Kotak Pesan Anda | Percakapan yang sedang Anda tangani | Semua peran |
| Belum Ditugaskan | Percakapan tanpa agen | Supervisor, Admin |
| Semua | Semua percakapan dalam cakupan Anda | Supervisor, Admin |
| Folder Sampah | Percakapan yang sudah dihapus | Semua peran |
| Berbintang | Percakapan yang Anda beri bintang | Semua peran |
| Spam / Junk | Percakapan yang ditandai spam atau junk | Semua peran |

## Arti indikator di kartu chat

`text

Titik hijau: pelanggan online / pesan baru terbaca
Titik kuning: menunggu balasan (SLA mendekati batas)
Abu-abu: tidak ada aktivitas baru
`WhatsApp ` Label channel asal percakapan
`

## Urutan dan pencarian

Urutkan berdasarkan aktivitas terbaru, tertua, belum dibaca lebih dulu, urgensi SLA, atau nama. Pencarian hanya mencari dalam cakupan filter yang sedang aktif.

> **Segera** — Pengingat chat (room reminder) dan snooze belum tersedia. Keduanya tidak tampil di daftar chat sampai dirilis.

## Contoh navigasi dan kartu chat

`text

`Kotak Pesan Anda (3) Belum Ditugaskan (7) Ditutup Berbintang `
**Budi Santoso**` — WhatsApp `  "Baik kak, saya tunggu" 2 mnt
**Siti Rahma**` — Livechat `  "Apakah stok masih ada?" 11 mnt
**Toko Maju Jaya**` — Instagram `  "Terima kasih" 1 jam
`

Titik hijau berarti pelanggan aktif atau pesan baru sudah terbaca; kuning berarti menunggu balasan dan SLA-nya mendekati batas; abu-abu berarti tidak ada aktivitas baru.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Chat List.md`

## Halaman terkait
- [Pengenalan SatuInbox](pengenalan.md)
- [Filter & Pencarian](filter-cari.md)
- [Chat Room](chat-room.md)
- [Detail Percakapan](detail-percakapan.md)
- [Penugasan & Aksi Massal](assignment.md)
