# Quick Start

> Mulai · dev · `quick-start`

Dalam sekitar 10 menit Anda akan menghubungkan channel pertama dan menerima chat dari pelanggan.

Peran: Admin · Waktu: ±10 menit · Prasyarat: akun terverifikasi · Acuan: Feature List §1, §11 · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Sebelum mulai
- Akun SatuInbox sudah dibuat dan email sudah diverifikasi.
- Anda punya akses admin untuk organisasi.
- Untuk WhatsApp Web: ponsel yang punya WhatsApp aktif untuk memindai QR.

## Langkah
1. **Daftar dan verifikasi email.** Buka halaman daftar], lalu klik tautan verifikasi di email Anda.
1. **Lengkapi onboarding organisasi.** Isi nama perusahaan dan data dasar. Dokumen (NIB/NPWP) hanya diperlukan jika diminta.
1. **Hubungkan channel.** Buka *Pengaturan → Channel → Tambah*, pilih WhatsApp Web, lalu pindai QR dari ponsel.
1. **Pasang Livechat Widget (opsional).** Salin script dari *Pengaturan → Widget* dan tempelkan ke website Anda.
1. **Terima chat pertama.** Kirim pesan dari ponsel pelanggan. Percakapan muncul di Daftar Chat.

## Setelah chat pertama masuk

`text

**Budi Santoso**` — WhatsApp Web ` 2 menit lalu
**Siti Rahma**` — Livechat ` belum ditugaskan
**Toko Maju Jaya**` — Instagram ` ditutup
`

Klik percakapan untuk membalas. Gunakan [Daftar Chat & Navigasi](chat-list.md) untuk memahami status dan filter.

> **Catatan** — Untuk WhatsApp API (resmi Meta), proses onboarding berbeda dan dibahas di halaman Channel. Jendela 24 jam berlaku: di luar jendela itu, Anda hanya bisa mengirim template yang disetujui.

## Kalau ada langkah yang gagal

| Masalah | Penyebab paling sering | Yang dilakukan |
| --- | --- | --- |
| QR tidak terbaca | Kode sudah berganti (diperbarui tiap 30 detik) | Pindai kode yang sedang tampil di layar |
| Email verifikasi tidak masuk | Salah alamat atau masuk folder spam | Periksa spam, lalu minta kirim ulang |
| Chat tidak muncul di Inbox | Nomor belum masuk Team Inbox mana pun | Tambahkan akun channel ke Team Inbox, lalu kirim ulang pesan uji |
| Widget tidak tampil di website | Script diblokir kebijakan keamanan website (CSP) | Lihat panduan instalasi pada pengaturan Widget |

## Setelah semuanya jalan

### Kalau tim Anda lebih dari satu orang

Buat Team Inbox per fungsi, lalu masukkan akun channel ke tim yang tepat. Percakapan yang masuk akan otomatis menjadi tanggung jawab tim tersebut, bukan menumpuk di antrian bersama.

### Kalau Anda ingin mengukur kinerja

Aktifkan SLA per channel lebih dulu. Tanpa SLA, laporan respons hanya menampilkan rata-rata tanpa ambang, sehingga sulit menilai apakah tim sudah cukup cepat.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Pengenalan SatuInbox](pengenalan.md)
- [Konsep & Istilah](konsep-istilah.md)
- [Ringkasan Channel](channel-ringkasan.md)
- [Team Inbox](team-inbox.md)
- [SLA Percakapan](sla-percakapan.md)
