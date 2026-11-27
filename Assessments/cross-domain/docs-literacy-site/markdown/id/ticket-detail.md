# Detail Ticket

> Ticket · ok · `ticket-detail`

Detail Ticket menempatkan percakapan di tengah dan semua konteks ticket di sidebar kanan, sehingga agen bisa membalas pelanggan dan mengubah status tanpa berpindah halaman.

Audiens: Agen · Supervisor · Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Detail Ticket

Satu layar yang menempatkan percakapan di tengah dan seluruh konteks ticket di sidebar kanan, sehingga agen bisa membalas dan mengubah status tanpa berpindah halaman.

## Detail dibuka sebagai dialog

> **Terverifikasi di dev-app** — Detail Ticket terbuka sebagai **dialog/modal di atas halaman daftar**, bukan halaman terpisah — URL tetap di `/ticketing`. Header dialog memuat judul ticket, tombol **Snooze**, dan **Tutup**, sedangkan composer punya tab **Catatan internal** dengan tombol **Kirim**.

## Susunan halaman

| Area | Isi |
| --- | --- |
| Header | Judul ticket, lencana ID, satu lencana indikator, dropdown status, tombol aksi utama di kanan |
| Baris meta (rata kanan) | Label channel, tanggal pengajuan, dan waktu aktivitas terakhir (relatif) |
| Deskripsi | Teks baca-saja; pensil muncul saat kursor diarahkan; klik dua kali untuk mengedit |
| Percakapan | Pesan dari terlama di atas ke terbaru di bawah |
| Composer | Menempel di bawah kolom percakapan, dengan dua tab dan tombol Lampirkan/Kirim |
| Sidebar | Assignee → SLA → Atribut ticket → Data klien → Percakapan tertaut → Activity log |

## Satu lencana indikator

| Kondisi | Lencana |
| --- | --- |
| Butuh balasan pelanggan dan ticket belum ditutup | Butuh balasan |
| Tidak butuh balasan, sudah ada assignee, belum ditutup | Sedang ditangani |
| Ticket sudah ditutup | Tidak ada lencana |

## Composer: dua tab yang tidak tercampur

| Tab | Hasil kirim |
| --- | --- |
| Balas pelanggan | Pesan masuk ke alur channel pelanggan |
| Catatan internal | Pesan tersimpan sebagai catatan internal dengan lencana Internal dan gaya berbeda |

Draf tiap tab disimpan terpisah per ticket per sesi, jadi berpindah tab tidak menghapus tulisan Anda. Saat ticket ditutup, pengiriman dinonaktifkan dan muncul keterangan **Tiket ditutup. Buka kembali untuk membalas.**

Di catatan internal, mention (`@`) hanya tersedia di tab ini — maksimal 20 mention unik per catatan. Pesan yang lahir dari room menampilkan penanda asal **Dari tiket #…**.

## Membuat ticket dari sini

Form pembuatan di halaman Ticket memakai urutan field yang sama dengan pembuatan dari balon chat: **Tipe Ticket → Assignment → Tag → Judul → Prioritas → Deskripsi → Field Tambahan**. Tanpa pratinjau percakapan, karena tidak ada balon yang dipilih.
**

| Aturan pemilihan chat | Berlaku |
| --- | --- |
| Jumlah balon | Tepat satu. Lebih dari satu diblokir dengan pesan Pilih satu pesan saja untuk membuat tiket |
| Balon sudah tertaut | Tidak bisa dipakai lagi untuk ticket lain |
| Tipe ticket | Wajib sebelum submit; menentukan field tambahan yang tampil |
| Team Inbox & assignee | Keduanya opsional dan tidak saling mengunci; assignee difilter sesuai anggota Team Inbox yang dipilih |
| Batas tag | Maksimal 20 tag per ticket |
| Field wajib | Judul, Prioritas, Deskripsi |

## Sidebar: bagian satu per satu

### Assignee

Team Inbox berupa dropdown yang bisa diubah, assignee berupa pilihan berganda. Bila kosong, tampil **Belum ditugaskan**. Setiap perubahan tercatat di activity log.

### SLA

Bagian bisa dilipat. Saat tertutup, tampil chip ringkas untuk sisa waktu **FRT** dan **Resolve**. Bila lewat batas, angkanya negatif dan diberi penekanan visual. Untuk ticket yang sudah selesai, hitungan disembunyikan.

### Atribut ticket

Tipe ticket tampil sebagai teks baca-saja, diikuti custom field sesuai tipe tersebut: teks, pilihan, tanggal, dan lampiran. Field yang terkunci tampil sebagai teks biasa; field yang bisa diedit tampil dengan kontrol input dan perubahannya masuk activity log.

### Data klien

Hanya Nama, Email, Telepon, dan tag klien. Field kontak yang tidak tersedia untuk channel tersebut disembunyikan, bukan dibiarkan kosong.

### Percakapan tertaut

Bagian ini hanya tampil bila ada percakapan tertaut: nama percakapan, potongan pesan terakhir, dan waktu relatif. Bila percakapan tertaut dihapus, bagiannya menampilkan keadaan tidak tersedia.

### Activity log

Menampilkan maksimal lima aktivitas terbaru dengan tombol **Lihat semua** bila lebih. Jenis yang tercatat: perubahan penugasan, perubahan status, tutup/buka kembali, perubahan prioritas, tambah/hapus tag, perubahan custom field, dan perubahan deskripsi. Bila belum ada, muncul **Belum ada aktivitas.**

## Menutup dan membuka kembali

Tombol **Tutup** mengubah ticket menjadi tertutup dan menonaktifkan composer; **Buka kembali** mengembalikannya. Keduanya tercatat di activity log.

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Gagal memuat data. Coba lagi nanti. | Data ticket gagal dimuat seluruhnya |
| Gagal memuat detail percakapan. Coba lagi. | Riwayat balon percakapan tidak bisa diambil |
| Percakapan tidak ditemukan. | Balon tertaut menunjuk percakapan yang sudah tidak bisa diakses |
| Buka kembali tiket ini? | Aksi dikirim pada tiket yang sudah selesai |
| Akses ditolak | Peran tidak berhak mengubah tiket ini |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/ticketv2/PRD Ticket - Ticket Detail.md`
- `PRD/ticketv2/PRD Ticket - Ticket Room.md`
- `PRD/ticketv2/PRD Ticket - Create Ticket Consistency Patch.md`

## Halaman terkait
- [Daftar Ticket](ticket-list.md)
- [SLA Ticket](ticket-sla.md)
- [Pengaturan Workflow Ticket](ticket-workflow-setting.md)
- [Detail Percakapan](detail-percakapan.md)
- [Chat Room](chat-room.md)
