# SLA Ticket

> Ticket · ok · `ticket-sla`

SLA ticket mengukur dua hal: seberapa cepat ticket mendapat respons pertama, dan seberapa cepat ticket selesai. Keduanya dihitung per tipe ticket, sehingga tipe yang berbeda boleh punya tenggat berbeda.

Audiens: Admin · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu SLA Ticket

Dua tenggat yang mengukur kualitas layanan ticket: seberapa cepat respons pertama diberikan, dan seberapa cepat masalah selesai. Keduanya dihitung per tipe ticket.

## Dua metrik utama

| Metrik | Mulai dihitung | Berhenti |
| --- | --- | --- |
| FRT — Waktu Respon Pertama | Saat ticket dibuat (atau respons agen pertama) | Saat balasan agen pertama terkirim ke pelanggan |
| TTC — Waktu Penyelesaian | Saat ticket dibuat selama statusnya belum selesai | Saat ticket menjadi selesai/tertutup |

Selain itu tiap stage punya SLA sendiri yang dihitung menumpuk per stage, tidak termasuk selang saat dijeda.

## Kapan penghitung berjalan

| Status ticket | Pemegang bola | Penghitung |
| --- | --- | --- |
| Submitted / In Progress | Agen | Berjalan |
| Waiting on Customer | Pelanggan | Berhenti sementara |
| Resolved / Closed | Agen | Berhenti |
| Dibuka kembali | Agen | Siklus baru dimulai |

> **Aturan sederhana** — SLA hanya berjalan selama **agen** yang memegang bola. Begitu bola di pelanggan, semua penghitung (FRT, TTC, dan stage) berhenti.

Status ticket tetap berdiri sendiri dari siklus SLA — SLA berjalan pada stage yang belum selesai meskipun status ticket tidak berubah.

## Membuka kembali = siklus baru

Saat ticket yang tertutup dibuka kembali, SLA memulai siklus penghitungan yang baru, bukan melanjutkan sisa waktu siklus lama. Siklus diberi penanda tersendiri sehingga laporan tidak mencampur siklus lama dan baru.

## Pengaturan yang berlaku

Durations diatur per tipe ticket di halaman pengaturan workflow: **Waktu Respon Pertama**, **Waktu Penyelesaian**, plus durasi per stage. Satu pengingat diperbolehkan per metrik dan per stage.
**

| Aturan pengingat | Nilai |
| --- | --- |
| Jumlah pengingat | Satu per metrik (FRT, TTC) dan satu per stage |
| Satuan durasi | Menit, jam, hari |
| Batas nilai | Bilangan bulat 1–999 |
| Syarat | Durasi pengingat harus lebih kecil dari durasi SLA — bila tidak, penyimpanan diblokir dengan pesan Pengingat harus lebih kecil dari durasi SLA |

## Kebijakan jeda saat menunggu pelanggan

Ada satu saklar global: **Jeda SLA saat menunggu balasan pelanggan**. Bila aktif, FRT, TTC, dan seluruh SLA stage berhenti selama ticket berada di status Waiting on Customer, lalu melanjutkan dengan sisa waktu yang sama saat status berubah.

## Perubahan pengaturan tidak berlaku surut

Nilai SLA, pengingat, dan kebijakan jeda dibekukan saat siklus dimulai. Mengubah pengaturan hanya memengaruhi siklus baru; siklus yang sedang berjalan tetap memakai nilai lamanya. Ini disengaja agar tenggat yang sudah dijanjikan tidak berubah di tengah jalan.

## Siapa yang menerima pengingat dan peringatan

| Penerima | Syarat |
| --- | --- |
| Supervisor | Punya akses ke ticket tersebut pada saat pengingat/breach terjadi |
| Assignee | Sedang memegang ticket pada saat itu — bila ticket belum ditugaskan, tidak ada notifikasi ke assignee |

Notifikasi pengingat dan breach mengarah langsung ke detail ticket. Breach tetap terjadi walaupun pengingatnya tidak diaktifkan.

## Ringkasan di dasbor

Supervisor melihat dua angka: **SLA Hampir Terlewat** dan **SLA Terlewat**, sesuai cakupannya. Klik salah satu untuk membuka daftar yang sudah tersaring dan tersusun menurut urgensi.

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Pengingat harus lebih kecil dari durasi SLA | Nilai pengingat sama atau lebih besar dari durasi SLA |
| Duration is required | Durasi SLA dikosongkan |
| Duration must be between 1 and 999 | Durasi di luar rentang yang diterima |
| Value must be at least 1 | Angka yang diisi nol atau negatif |
| Akses ditolak | Peran selain Admin mencoba mengubah SLA (permissionDenied) |

> **Batas halaman ini** — Halaman ini hanya menjabarkan metrik dan aturan yang sudah ditetapkan. Perilaku ticket yang di-*snooze* terhadap SLA tidak dijelaskan di sini karena masih menunggu keputusan produk.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/SLA conversation n ticket/PRD Ticket - SLA ticket.md`
- `PRD/Conversationv2/PRD - SLA Engine Contract (Conversation x Ticket).md`
- `Memory/global-memory.md`

## Halaman terkait
- [Detail Ticket](ticket-detail.md)
- [Pengaturan Workflow Ticket](ticket-workflow-setting.md)
- [Daftar Ticket](ticket-list.md)
- [SLA Percakapan](sla-percakapan.md)
- [Analitik per Peran](analitik-role.md)
