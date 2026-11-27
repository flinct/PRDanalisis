# Kunjungan (Visit)

> Kontak & Sales · ok · `visit`

Kunjungan mencatat aktivitas lapangan: rencana kunjungan ke prospek, konfirmasi kehadiran, lalu persetujuan supervisor. Bagian ini berada di dalam modul Sales, bukan menu tersendiri.

Audiens: Agen · Supervisor · Admin · Acuan: 2 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Kunjungan

Catatan aktivitas lapangan: rencana mengunjungi prospek, konfirmasi kehadiran di lokasi, lalu persetujuan supervisor atas hasilnya.

## Di mana menemukannya

> **Terverifikasi di dev-app** — Membuka `/visit` langsung menghasilkan halaman **404 This page could not be found**. Di kode aplikasi pun tidak ada rute untuk kunjungan — yang ada adalah tabel dan modal kunjungan yang dirender *di dalam* detail lead. Jadi alamat sendiri memang tidak pernah ada, bukan sekadar disembunyikan dari menu.

Tidak ada menu kunjungan di navigasi utama. Kunjungan diakses dari dua tempat: penghitung/lencana kunjungan di halaman Sales, dan dari detail lead. Penempatan ini disengaja — kunjungan selalu menempel pada satu lead, jadi membukanya dari konteks lead mencegah salah orang.

## Siklus hidup kunjungan

`text

**on_plan** — kunjungan direncanakan, belum dikunjungi
**waiting_review** — sudah check-in, menunggu persetujuan
**approved** / **rejected** — sudah ditinjau supervisor
`

| Status | Siapa yang harus bertindak | Yang dicatat |
| --- | --- | --- |
| on_plan | Agen — datang ke lokasi lalu check-in | Tanggal rencana, assignee |
| waiting_review | Supervisor — tinjau hasil kunjungan | Waktu check-in, hasil kunjungan |
| approved | Tidak ada | Peninjau dan waktu persetujuan |
| rejected | Agen — memperbaiki bila perlu | Peninjau, waktu, dan alasan penolakan |

## Langkah pemakaian
1. Buka detail lead, lalu buat rencana kunjungan dengan tanggal dan assignee.
1. Kunjungan tersimpan berstatus **on_plan** dan muncul di lencana kunjungan aktif lead tersebut.
1. Saat tiba di lokasi, lakukan **check-in**. Status berubah menjadi **waiting_review** dan waktu check-in dicatat.
1. Supervisor meninjau: setujui, atau tolak dengan alasan yang wajib diisi.
1. Kunjungan yang sudah disetujui atau ditolak berhenti muncul sebagai agenda aktif.

## Kapan lencana kunjungan menyala

Lencana kunjungan pada kartu lead hanya menghitung kunjungan yang masih hidup — berstatus **on_plan** atau **waiting_review**. Kunjungan yang sudah selesai tidak lagi dihitung, sehingga lencana benar-benar menggambarkan agenda yang tersisa.

> **Jebakan yang sering terjadi** — Membuat rencana kunjungan baru **tidak** menambah antrean persetujuan. Antrean persetujuan hanya berisi kunjungan yang sudah check-in. Kalau lencana persetujuan tetap nol setelah membuat rencana, itu perilaku yang benar — bukan bug.

## Menyetujui banyak sekaligus

Supervisor bisa menyetujui atau menolak beberapa kunjungan sekaligus dari antrean. Penolakan selalu membutuhkan alasan, baik untuk satu maupun banyak kunjungan. Persetujuan massal tidak meminta alasan.

## Siapa yang boleh apa

| Aksi | Agen | Supervisor | Admin |
| --- | --- | --- | --- |
| Membuat rencana kunjungan | Ya | Ya | Ya |
| Check-in kunjungan sendiri | Ya | Ya | Ya |
| Check-in kunjungan orang lain | Tidak | Ya | Ya |
| Approve / reject | Tidak | Ya | Ya |

## Hubungannya dengan metrik lead

Kunjungan tidak mengubah stage lead secara otomatis. Menyelesaikan kunjungan tidak memindahkan lead dari satu stage ke stage lain, dan tidak menutup lead. Kalau hasil kunjungan berarti lead maju, perpindahan stage tetap dilakukan manual dari detail lead sesuai aturan perpindahan yang berlaku.

## Kesalahan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Akses ditolak | Agen mencoba menyetujui atau menolak kunjungan |
| Penolakan tidak tersimpan | Alasan penolakan dikosongkan |
| Lencana persetujuan tetap 0 | Kunjungan baru masih on_plan, belum check-in |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md`

## Halaman terkait
- [Leads & Pipeline](leads.md)
- [Kontak](kontak.md)
- [Peran & Hak Akses](peran-akses.md)
- [Detail Percakapan](detail-percakapan.md)

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Contact is required | Kunjungan dibuat tanpa lead/kontak |
| Invalid email format | Email pada data kontak tidak sah |
| Akses ditolak. | Agen mencoba menyetujui kunjungan |
