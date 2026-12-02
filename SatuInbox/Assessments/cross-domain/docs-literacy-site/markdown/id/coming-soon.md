# Segera Hadir

> Lainnya · ok · `coming-soon`

Fitur berikut sudah dirancang tetapi belum tersedia di SatuInbox. Halaman ini sengaja tidak mencantumkan tanggal rilis, karena tanggal yang bergeser lebih merugikan daripada tidak ada tanggal sama sekali.

Audiens: Semua peran · Acuan: 1 berkas sumber · Ditinjau 25 Nov 2026 · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Daftar fitur yang belum tersedia

| Fitur | Manfaat singkat | Area |
| --- | --- | --- |
| Peran Collaborator | Mengikutsertakan anggota lain dalam percakapan tanpa memindahkan penugasan | Percakapan |
| Snooze Percakapan | Menunda **percakapan** sampai waktu tertentu. Snooze **ticket** sudah tersedia; yang belum hanya untuk percakapan | Percakapan |
| Percakapan Terkait (pengelompokan penuh) | Panel Percakapan Terkait sudah ada di detail percakapan (menampilkan relasi berlabel), tetapi pengelompokan/merge percakapan seperti pada ticket belum ada | Percakapan |
| Pengingat Chat (Room Reminder) | Mengingatkan agen untuk menindaklanjuti percakapan | Percakapan |
| Hold / Resume dari Header | Menahan percakapan sementara dari header room | Percakapan |
| Related Tickets & Merge | Menautkan dan menggabungkan ticket yang membahas masalah sama | Ticket |
| Mention di Grup WhatsApp | Menandai peserta grup WhatsApp langsung dari SatuInbox | Channel |
| Balasan Otomatis (Auto-reply) | Membalas otomatis berdasarkan template dan ketersediaan | Percakapan |
| Mode Impor WhatsApp | Memilih cakupan riwayat saat menghubungkan nomor | Channel |
| Anti-spam WhatsApp | Pengaman tambahan untuk pengiriman massal | Broadcast |

## Bukti dari kode dan aplikasi

Tidak semua baris di atas punya bobot yang sama. Yang bisa saya buktikan:
 —

| Fitur | Bukti | Kesimpulan |
| --- | --- | --- |
| Snooze Percakapan | Tidak ada komponen atau rute snooze untuk percakapan di kode aplikasi | Belum ada |
| Peran Collaborator | Tidak ada istilah "collaborator" di komponen mana pun | Belum ada |
| Pengingat Chat | Tidak ada komponen room reminder | Belum ada |
| Percakapan Terkait | Ada — panel RelationLabelSection dipasang di detail percakapan dengan domain="conversation", dan label relatedConversations tersedia | Sebagian sudah ada: relasi berlabel tampil, pengelompokan penuh belum |

> **Kenapa ini penting** — Kalau Anda hanya butuh melihat relasi berlabel antar percakapan, fitur itu **sudah bisa dipakai hari ini**. Yang belum adalah menggabungkan atau mengelompokkan beberapa percakapan menjadi satu kesatuan seperti pada ticket.

## Bagaimana fitur ini ditandai

Di navigasi dokumentasi, halaman yang membahas fitur ini diberi tanda **Segera**. Di dalam halaman itu tidak ada langkah penggunaan — hanya penjelasan singkat tentang apa yang sedang disiapkan.

| Tanda | Arti |
| --- | --- |
| Segera | Fitur belum ada di produk; halaman hanya menjelaskan rencananya |
| Draf | Fitur sudah ada; halaman sudah ditulis tetapi belum dicek ulang ke dev-app |
| Tanpa lencana | Halaman sudah ditulis dan sudah diverifikasi |

## Kapan tanda dilepas

Tanda dilepas ketika fitur benar-benar tersedia, bukan ketika pekerjaan pengembangan dimulai. Saat itu terjadi, langkah pemakaian ditambahkan ke halaman tersebut bersamaan dengan masuknya fitur ke [Catatan Rilis](changelog.md).

Karena itu, kalau Anda tidak menemukan tombol yang dijelaskan di dokumentasi, periksa dulu tanda di halaman itu — kemungkinan fiturnya memang belum dirilis.

## Yang bisa Anda lakukan sekarang
- Lihat [Catatan Rilis](changelog.md) untuk fitur yang baru tersedia.
- Gunakan halaman fitur terkait untuk alternatif yang sudah ada — misalnya tag dan pencarian global sebagai pengganti sementara pengelompokan otomatis.
- Sampaikan kebutuhan Anda ke tim kami — urutan rilis mempertimbangkan permintaan pelanggan.

> **Kenapa tanpa tanggal** — Tanggal rilis bergeser karena banyak hal di luar kendali tim produk. Menuliskan tanggal di dokumentasi publik membuat ekspektasi pelanggan terbentuk dari perkiraan, bukan dari janji. Karena itu dokumentasi hanya menyatakan status, dan kabar rilis disampaikan lewat Catatan Rilis saat fitur benar-benar keluar.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Memory/comprehensive-undeveloped-features-analysis.md`

## Halaman terkait
- [Catatan Rilis](changelog.md)
- [Daftar Chat & Navigasi](chat-list.md)
- [Ticket vs Percakapan](ticket-ringkasan.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
