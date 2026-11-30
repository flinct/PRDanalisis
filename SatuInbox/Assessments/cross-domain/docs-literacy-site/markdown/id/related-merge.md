# Related Tickets & Merge

> Ticket · soon · `related-merge`

Fitur ini akan membantu menemukan ticket yang membahas masalah sama, lalu menggabungkannya agar tim tidak bekerja dua kali.

Audiens: Supervisor · Admin · Acuan: 2 berkas sumber · Ditinjau 25 Nov 2026 · Ditulis 25 Nov 2026 · Fitur belum tersedia
> **Segera** — Fitur ini sedang dalam pengembangan dan belum tersedia di SatuInbox. Kami tidak mencantumkan tanggal rilis di halaman ini.

## Rencana perilakunya
- Sistem menyarankan ticket lain yang kemungkinan membahas masalah yang sama, lengkap dengan alasan kecocokannya.
- Ticket yang digabung menyatukan riwayat percakapan, catatan internal, dan lampirannya.
- Tiket hasil gabungan tetap menyimpan jejak asal-usul, sehingga audit tidak hilang.

Karena sarannya berbasis atribut bersama (mis. nomor pesanan atau AWB), kualitas saran bergantung pada seberapa konsisten tim mengisi field tambahan. Tim yang field-nya kosong akan mendapat saran lebih sedikit — bukan karena fiturnya rusak.

## Yang bisa dipakai sekarang
- **Satu balon chat hanya bisa tertaut ke satu ticket.** Pembatasan ini menghindari tautan ganda sampai fitur pengelompokan tersedia.
- Gunakan tag dan [pencarian global](filter-cari.md) untuk menemukan ticket serupa secara manual.
- Untuk percakapan yang masih berjalan, lihat [Detail Percakapan](detail-percakapan.md) dan bagian tiket tertaut.

## Yang perlu disiapkan kalau ingin siap saat rilis

| Persiapan | Alasan |
| --- | --- |
| Isi field tambahan yang konsisten | Saran penggabungan memakai atribut bersama; field kosong = tidak ada dasar pencocokan |
| Disiplin menutup ticket yang selesai | Ticket yang tertinggal terbuka membuat antrean saran menumpuk |
| Sepakati siapa yang boleh menggabung | Penggabungan mengubah riwayat, jadi sebaiknya terbatas pada Supervisor/Admin |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/ticketv2/PRD Ticket - Related Tickets and Ticket Merge Suggestion.md`
- `Memory/comprehensive-undeveloped-features-analysis.md`

## Halaman terkait
- [Ticket vs Percakapan](ticket-ringkasan.md)
- [Detail Ticket](ticket-detail.md)
- [Daftar Ticket](ticket-list.md)
- [Segera Hadir](coming-soon.md)
