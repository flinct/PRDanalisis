# CSAT

> SLA, CSAT & Analitik · ok · `csat`

CSAT mengukur kepuasan pelanggan lewat survei singkat yang dikirim di channel yang sama, tepat setelah ticket selesai atau percakapan ditutup.

Audiens: Admin · Supervisor · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu CSAT

Survei singkat setelah masalah selesai untuk mengukur kepuasan pelanggan. Hasilnya dipakai untuk menemukan pola keluhan, bukan untuk menilai satu agen berdasarkan satu jawaban.

## Kapan survei dikirim

| Pemicu | Syarat |
| --- | --- |
| Ticket menjadi Resolved | CSAT untuk Ticket aktif |
| Percakapan menjadi Closed | CSAT untuk Percakapan aktif |

Keduanya juga harus aktif untuk channel yang bersangkutan. Bila salah satu tidak aktif, survei tidak dikirim.

## Isi survei

Terverifikasi di dev-app: pratinjau survei menampilkan lima tombol berskala kata — **Terrible**, **Bad**, **Okay**, **Good**, **Great** — plus field **Feedback (Opsional)**.
- Penilaian lima tingkat; di aplikasi tampil sebagai skala kata, di data tersimpan sebagai nilai 1 sampai 5.
- Alasan opsional berupa teks bebas, berlabel **Feedback (Opsional)**.
- Satu kiriman per entitas — kiriman kedua untuk ticket/percakapan yang sama ditolak dan pelanggan diberi tahu bahwa penilaiannya sudah diterima.
- Nilai di luar 1–5 ditolak dan pelanggan diminta mengirim ulang nilai yang benar.
- Alasan yang dikirim sebelum penilaian tidak disimpan; sistem meminta penilaian lebih dulu.

## Mengatur survei

Terverifikasi di dev-app: pengaturan dibagi tiga tab — **Umum**, **Tiket**, dan **Percakapan** — dengan tombol **Simpan Perubahan** dan pratinjau langsung di sisi kanan.

| Pengaturan | Efek |
| --- | --- |
| Aktif per entitas | Tab Tiket dan Percakapan memisahkan pengaturan per entitas |
| Aktif per channel | Survei hanya dikirim pada channel yang diaktifkan |
| Teks survei per channel | Bisa disesuaikan; mendukung variabel dari data entitas |
| Teks kosong | Sistem memakai teks bawaan |

Channel yang dicakup: Livechat, WhatsApp API, WhatsApp Web, Instagram DM, Facebook Messenger, dan Email.

## Tindak lanjut untuk skor rendah

Bila opsi ini diaktifkan, penilaian pada atau di bawah ambang tertentu otomatis membuat **ticket tindak lanjut** yang tertaut ke entitas asal. Bila opsi dimatikan, tidak ada ticket yang dibuat — skor rendah tetap tercatat untuk analisis.

## Melihat hasilnya

| Elemen | Isi |
| --- | --- |
| Kartu KPI | Rata-rata CSAT; Baik vs Buruk (dalam % dan jumlah); Tingkat respons CSAT |
| Tren | Grafik CSAT per periode |
| Distribusi | Sebaran jumlah per nilai 1–5 |
| Tab breakdown | Per channel, per Team Inbox, per agen |
| Tabel respons | Waktu kirim, klien, channel, entitas, penangan terakhir, nilai, dan komentar — bisa dicari dan diekspor CSV |

Atribusi "penangan terakhir" memakai assignee pada saat kejadian, sehingga hasil tidak berpindah bila penugasan berubah belakangan.

## Yang belum tersedia

> **Segera** — Survei lebih dari dua pertanyaan, analisis sentimen otomatis, dan laporan terjadwal ke email belum tersedia.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md`
- `PRD/CSAT/PRD Setting - Auto Follow-up Ticket for Low CSAT.md`

## Halaman terkait
- [Analitik per Peran](analitik-role.md)
- [SLA Percakapan](sla-percakapan.md)
- [Livechat Widget](livechat-widget.md)
- [Detail Ticket](ticket-detail.md)
