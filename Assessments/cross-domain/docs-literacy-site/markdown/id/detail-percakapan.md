# Detail Percakapan

> Inbox & Percakapan · ok · `detail-percakapan`

Panel Detail Percakapan adalah tempat semua konteks non-chat berkumpul: siapa pelanggannya, siapa yang menangani, apa tag-nya, atribut bisnis apa yang menempel, dan apa saja yang terjadi sepanjang percakapan.

Audiens: Agen · Supervisor · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Detail Percakapan

Panel di samping kanan Chat Room yang memuat konteks non-chat: siapa pelanggannya, siapa yang menangani, tag dan atribut apa yang menempel, serta apa saja yang terjadi sepanjang percakapan.

## Urutan bagian panel

Terverifikasi di dev-app, judul panelnya **Detail Percakapan** dengan lima bagian berurutan: **Penugasan Percakapan**, **SLA**, **Atribut Percakapan**, **Detail Session**, lalu **Log Percakapan** — ditutup tombol **Close**. Data klien ada di dalam Detail Session, bukan bagian tersendiri.

| Bagian | Isi |
| --- | --- |
| Penugasan Percakapan | Team Inbox dan daftar penerima tugas; ada tombol Tambah Lagi untuk menambah assignee |
| SLA | Empat metrik sekaligus: FRT, TTC, RLT, dan Wait Time — TTC menampilkan "dijeda" saat penghitung berhenti |
| Atribut Percakapan | ID Percakapan, Sumber Saluran, Akun Terhubung (mis. "Whatsapp Web"), dan Dibuat Pada |
| Detail Session | Koleksi data klien: Nama, Nomor Telepon (bertopeng), Histori Percakapan, dan tautan Lihat semua |
| Log Percakapan | Penanda Klien dan Relasi (mis. AWB) — tampil di bagian bawah panel |
| Data pelanggan | Nama, telepon (dengan masking), email, lokasi, OS, dan browser |
| Tag | Tag aktif pada percakapan |
| Tiket tertaut | Ticket yang dibuat dari atau ditautkan ke percakapan ini |
| Media & berkas | Gambar, audio, video, dan dokumen yang pernah dikirim |
| Pesan tersemat | Daftar pesan yang di-pin; klik untuk menuju pesan asal |
| Catatan internal | Catatan tim untuk percakapan ini |
| Riwayat & event | Semua percakapan sebelumnya dengan pelanggan yang sama, plus jejak kejadian |

## Penugasan

Bagian penugasan punya dua keadaan yang ditampilkan berbeda:

| Keadaan | Yang tampil |
| --- | --- |
| Belum ditugaskan | Label Unassigned dan tombol untuk menetapkan agen |
| Sudah ditugaskan | Chip avatar + nama setiap assignee; agen bisa ditambah atau dilepas |

**Team Inbox wajib diisi dan hanya satu.** Assignee boleh lebih dari satu. Perubahan langsung tampil tanpa memuat ulang panel.

## SLA di panel detail
- **First Response Due** — hitungan mundur tampil selama percakapan masih belum ditugaskan.
- **Time to Close Due** — hitungan sampai batas penyelesaian.
- Bila sudah lewat, muncul lencana merah **SLA terlewati**.
- **RLT** dan **Wait Time** ditampilkan sebagai metrik terukur tanpa ambang/breach di fase ini.

Nilai SLA dihitung langsung di sisi layanan, bukan disimpan sebagai satu angka di percakapan — jadi selalu mencerminkan keadaan saat ini.

## Atribut dan field tambahan

Selain atribut bawaan, percakapan bisa punya **field tambahan** (custom attributes) yang diisi Admin atau ditarik dari API eksternal. Field tambahan bisa ditandai sebagai data sensitif, dan bila ditandai, nilainya mengikuti kebijakan masking per peran.

Field dari API eksternal bersifat **baca saja** di panel; field yang bisa diedit manusia ditandai dapat diedit.

## Riwayat dan event

Event tercatat berurutan secara kronologis: penugasan, perubahan SLA, perubahan status, perubahan tag, dan perubahan tim. Riwayat percakapan menampilkan **semua** percakapan sebelumnya dengan pelanggan yang sama — bukan hanya sesi ini — sehingga agen mendapat konteks penuh.

> **Catatan untuk percakapan grup** — Riwayat pada percakapan grup masih terbatas dan belum selengkap percakapan 1:1. Ini keterbatasan yang sudah diketahui, bukan gangguan.

## Pengingat

> **Segera** — Pengingat percakapan (reminder) dan snooze belum tersedia. Bagian ini baru akan muncul setelah fitur dirilis.

## Pesan yang mungkin muncul
**

| Pesan | Kapan |
| --- | --- |
| Gagal memuat detail percakapan. Coba lagi. | Dua orang mengedit field yang sama |
| Percakapan tidak ditemukan. | Menautkan percakapan yang sudah tertaut |
| Terjadi kesalahan ketika mengambil data. Silakan muat ulang halaman dan coba lagi | Jumlah tag atau pesan tersemat melewati batas |
| Akses ditolak | Mengedit field yang bukan hak peran Anda |
| Tidak ada riwayat | Riwayat room tidak tersedia untuk percakapan ini |

## Contoh panel detail

`text

**Penugasan** Tim Penjualan `Ayu Bima `
**First Response Due** 4 mnt tersisa **Time to Close Due** 3 j 12 mnt
**Kanal** WhatsApp Web · +62 812-0000-1234 **Mulai** 25 Nov 2026 09.15
**Tag**` — VIP Retur `
**Tiket tertaut** #TCK-2026-0412 — Menunggu konfirmasi gudang
`

Bagian penugasan dan SLA selalu di atas karena keduanya paling sering dipakai saat memutuskan siapa menangani dan seberapa mendesak.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Detail.md`
- `Memory/global-memory.md`

## Halaman terkait
- [Daftar Chat & Navigasi](chat-list.md)
- [Chat Room](chat-room.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Peran & Hak Akses](peran-akses.md)
- [Detail Ticket](ticket-detail.md)
