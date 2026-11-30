# Tim & Jam Kerja

> Pengaturan · ok · `tim-shift`

Jam kerja dan shift menentukan kapan sebuah organisasi dianggap "buka". Nilai ini bukan sekadar tampilan — ia memengaruhi perhitungan metrik yang mengikuti jam kerja.

Audiens: Admin · Supervisor · Acuan: 4 berkas sumber · Ditulis 25 Nov 2026 · Belum diverifikasi dev-app
## Apa itu Tim & Jam Kerja

Pengaturan kapan organisasi dianggap buka dan siapa yang bekerja kapan. Nilainya bukan sekadar tampilan — beberapa metrik SLA hanya menghitung waktu di dalam jam kerja.

## Tiga lapis pengaturan

| Lapis | Isi | Berlaku untuk |
| --- | --- | --- |
| Jam kerja (working hour) | Rentang hari dan jam operasional organisasi | Semua anggota tanpa shift khusus |
| Shift default | Pola jam kerja bawaan untuk anggota baru | Anggota baru sampai diberi shift lain |
| Shift per member | Penyesuaian untuk anggota tertentu | Hanya anggota yang ditetapkan |

Urutannya: pengaturan paling spesifik yang menang. Anggota dengan shift khusus memakai shift-nya sendiri; anggota tanpa shift memakai shift default; bila keduanya kosong, jam kerja organisasi yang dipakai.

## Dampak ke metrik

| Metrik | Mengikuti jam kerja? |
| --- | --- |
| Wait Time | Tidak — waktu kalender |
| FRT | Tidak — waktu kalender |
| RLT | Ya |
| TTC | Ya |

Artinya, mengubah jam kerja akan mengubah nilai RLT dan TTC pada siklus SLA berikutnya. Siklus yang sedang berjalan tetap memakai nilai yang dibekukan saat siklus dimulai.

## Contoh perhitungan

`text

**Jam kerja:** Senin–Jumat, 09.00–17.00
**Percakapan ditugaskan:** Jumat 16.30
**Balasan pertama agen:** Senin 09.30
**RLT = 30 menit (Jumat 16.30–17.00) + 30 menit (Senin 09.00–09.30) = 60 menit**
`

Tanpa jam kerja, jarak itu akan dihitung sebagai 65 jam. Perbedaan sebesar inilah yang membuat laporan respons bisa tampak buruk padahal tim merespons cepat di jam kerja.

## Status agen

| Status | Arti |
| --- | --- |
| Active | Agen tersedia dan bisa menerima percakapan |
| Away (AUX) | Agen tidak tersedia sementara, dengan alasan yang dipilih |
| Offline | Agen tidak masuk |

Alasan AUX dikelola Admin — daftarnya bebas, sesuai kebutuhan organisasi. Durasi tiap alasan AUX dihitung terpisah pada laporan Member Performance, sehingga waktu "istirahat" dan "rapat" bisa dibedakan tanpa memaksa kategori tetap.

## Menerima chat di luar jam kerja

Ada opsi per agen untuk tetap menerima percakapan di luar jam kerja. Bila opsi ini mati, agen hanya mendapat percakapan selama jam kerjanya berjalan. Nyalakan hanya untuk agen yang memang siap dihubungi di luar jadwal.

## Batas percakapan aktif

Batas jumlah percakapan aktif per agen bisa diaktifkan. Bila agen mencapai batas, percakapan baru tidak bisa diambil sampai salah satu percakapan lama ditutup. Angka batas minimum 1 dan diatur Supervisor/Admin.

## Mengubah jam kerja
1. Buka pengaturan organisasi, bagian jam kerja.
1. Atur hari dan rentang jam operasional.
1. Atur shift default, lalu tambahkan penyesuaian untuk anggota yang perlu pola berbeda.
1. Periksa daftar anggota tiap shift sebelum menyimpan.
1. Simpan. Perubahan berlaku untuk perhitungan berikutnya, bukan mengubah data historis.

> **Perubahan shift dan anggota** — Perubahan pengaturan shift berdampak ke anggota yang memakainya. Memindahkan anggota ke shift lain mengubah dasar perhitungan SLA mereka sejak perubahan disimpan.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/SLA conversation n ticket/PRD Conversation SLA.md`

## Halaman terkait
- [Organisasi & API Key](organisasi.md)
- [SLA Percakapan](sla-percakapan.md)
- [Team Inbox](team-inbox.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Peran & Hak Akses](peran-akses.md)

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Duration is required | Durasi shift dikosongkan |
| Value must be at least 1 | Angka shift nol atau negatif |
| Akses ditolak | Peran tanpa hak mengubah jam kerja (permissionDenied) |
