# Ticket vs Percakapan

> Ticket · ok · `ticket-ringkasan`

Percakapan adalah dialog; ticket adalah pekerjaan. Sebuah percakapan bisa selesai dalam satu balasan, sementara masalah yang butuh tindak lanjut — cek stok, proses refund, kirim ulang barang — lebih tepat dicatat sebagai ticket yang punya pemilik, tenggat, dan jejak audit.

Audiens: Agen · Supervisor · Admin · Acuan: 2 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Ticket

Unit kerja untuk masalah yang tidak selesai dalam satu balasan. Ticket punya pemilik, tenggat, dan jejak audit — tiga hal yang tidak dimiliki percakapan biasa.

## Perbedaan inti

| Aspek | Percakapan | Ticket |
| --- | --- | --- |
| Yang dilacak | Dialog dengan pelanggan | Penyelesaian satu masalah |
| Status | open / closed | open / close, ditambah state snooze |
| Pemilik | Participant percakapan | Assignee (bisa lebih dari satu) + satu Team Inbox |
| SLA | FRT dan TTC per channel | FRT, TTC, dan SLA per stage |
| Jejak audit | Event percakapan | Activity log tiap perubahan field dan status |
| Bisa berdiri sendiri | Selalu ada | Bisa dibuat tanpa percakapan (dari halaman Ticket) |

## Dua SLA yang berjalan bersamaan

Saat sebuah percakapan dijadikan ticket, keduanya punya SLA sendiri dan tidak saling menimpa: **SLA percakapan** mengukur kecepatan membalas pelanggan, sedangkan **SLA ticket** mengukur kecepatan menyelesaikan masalah. Laporan memisahkan keduanya supaya kinerja respons tidak tertutup oleh lamanya penyelesaian.

> **Bedanya aturan pause** — SLA ticket berhenti menghitung selama statusnya *Waiting on Customer*. SLA percakapan hanya menjeda TTC, tidak menjeda FRT.

## Kapan membuat ticket
- Masalah butuh langkah yang tidak selesai dalam satu balasan (koordinasi tim, dokumen, refund).
- Pelanggan perlu ditindaklanjuti dengan tenggat yang bisa diaudit.
- Isu yang sama muncul berulang dan perlu dikelompokkan.
- Butuh catatan internal panjang yang tidak perlu dilihat pelanggan.

## Tiga cara membuat ticket

| Jalur | Konteks yang dibawa | Catatan |
| --- | --- | --- |
| Dari satu balon chat | Balon yang dipilih + percakapan asal | Hanya boleh satu balon per ticket; balon yang sudah tertaut tidak bisa dipakai lagi |
| Dari daftar percakapan | Percakapan sebagai acuan | Tidak membawa teks balon tertentu |
| Dari halaman Ticket | Isi form saja | Tanpa pratinjau percakapan |

Ketiganya memakai form yang sama, dengan urutan field dan aturan validasi yang sama.

## Yang terjadi setelah ticket dibuat
- Ticket muncul di daftar Ticket dan bisa dibuka dari panel Detail Percakapan.
- Percakapan asal menampilkan penanda bahwa ia terhubung ke ticket.
- Pesan berikutnya di utas itu ditandai sebagai bagian dari ticket.
- Timeline ticket mencatat pembuatan ticket beserta sumber dan isi field-nya.
- Assignee yang dipilih menerima notifikasi; bila ticket hanya diberi Team Inbox tanpa assignee, anggota tim tersebut yang diberi tahu.

## Alur status ticket

| Status | Siapa yang memegang bola | SLA |
| --- | --- | --- |
| Submitted / In Progress | Agen | Berjalan |
| Waiting on Customer | Pelanggan | Berhenti sementara |
| Resolved / Closed | Agen | Berhenti |
| Dibuka kembali | Agen | Siklus SLA baru dimulai |

**Snooze bukan status.** Ticket yang di-snooze tetap memegang status sebelumnya; snooze hanya menunda kemunculannya sampai waktu yang ditentukan.

> **Snooze ticket sudah tersedia** — Snooze di sini berlaku untuk **ticket**, bukan percakapan. Pilihannya berupa durasi siap pakai (15 menit, 30 menit, 1 jam, 2 jam, 1 hari) atau waktu tertentu, disertai alasan. Ticket kembali muncul sendiri saat waktunya habis.

## Yang belum tersedia

> **Segera** — Percakapan terkait (Related Conversations) dan penggabungan ticket (Merge) belum tersedia. Saat ini satu balon chat hanya bisa tertaut ke satu ticket, tanpa pengelompokan otomatis.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Conversationv2/PRD Ticket - Ticketing V2.md`
- `Memory/global-memory.md`

## Halaman terkait
- [Daftar Ticket](ticket-list.md)
- [Detail Ticket](ticket-detail.md)
- [SLA Ticket](ticket-sla.md)
- [Pengaturan Workflow Ticket](ticket-workflow-setting.md)
- [Chat Room](chat-room.md)
