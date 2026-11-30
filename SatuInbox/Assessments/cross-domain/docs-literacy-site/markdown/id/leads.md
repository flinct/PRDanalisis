# Leads & Pipeline

> Kontak & Sales · ok · `leads`

Modul Sales mengelola prospek dalam pipeline bertahap: pindahkan lead dari satu stage ke stage berikutnya, catat aktivitas dan kunjungan, dan pantau mana yang mulai tertinggal.

Audiens: Agen · Supervisor · Admin · Acuan: 1 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Sales Pipeline

Ruang kerja penjualan: prospek dipindahkan dari satu stage ke stage berikutnya, aktivitas dan kunjungan dicatat, dan lead yang mulai tertinggal ditandai agar tidak terlupakan.

## Dua tampilan, satu data

Terverifikasi di dev-app: halaman **Prospek** menampilkan **satu tabel** dengan delapan tab stage berurutan dan delapan kolom. Di atas tabel ada dua filter (**Pilih Kotak Masuk Tim**, **Pilih tag**) dan tombol **Tambah prospek**.

### Tab stage (berurutan)

**Semua** · **New** · **Contacted** · **Qualified** · **Proposal** · **Negotiation** · **Won** · **Lost** — delapan tab, dengan "Semua" sebagai tampilan awal.

### Kolom tabel

| Kolom | Isi |
| --- | --- |
| Lead | Nama lead |
| Contact | Kontak tertaut; "No contact" bila belum ada |
| Office | Kantor lead; "—" bila kosong |
| Team Inbox | Kotak masuk tim pemilik lead |
| Pipeline | Stage lead saat ini |
| Assignees | Avatar/ nama penanggung jawab; kosong dengan tautan Tetapkan Anggota bila belum ada |
| Amount | Nilai lead (mis. Rp 600.000); kosong bila belum diisi |
| Tags | Chip tag atau tombol Tambah Tag |

> **Tampilan Board belum ditemukan** — Halaman ini memakai tabel, bukan board Kanban. Kalau Anda mencari tampilan kolom-per-stage, verifikasi dulu ke tim produk — yang ada di aplikasi saat ini adalah tabel dengan tab stage.

Halaman Sales terbuka langsung pada tampilan Pipeline, bukan halaman kosong. Kedua tampilan memakai data yang sama.

## Ringkasan KPI

Kartu ringkas di atas menampilkan: Total Lead, Nilai Pipeline, Volume (bila metrik diaktifkan), Butuh Follow-up, Tanpa Plan, Overdue, PIC Unknown, dan satu kartu per stage terminal (Won/Lost). Mengklik kartu menyaring daftar; mengklik kartu yang sama lagi mengembalikan ke semua lead.

**Nilai Pipeline** hanya menjumlahkan lead yang belum terminal — jadi Won dan Lost tidak ikut, karena pipeline berarti potensi yang masih berjalan.

## Conversion Funnel

Funnel bisa dilipat dan menampilkan per stage non-terminal: jumlah lead, nilai/volume sesuai metrik aktif, persentase konversi antar stage, dan penanda bottleneck pada penurunan terbesar. Angka funnel bersifat potret sesaat dan diberi keterangan sebagai perkiraan.

## Detail lead

Membuka lead menampilkan ringkasan, penunjuk posisi stage, bagian kontak, deskripsi, linimasa aktivitas, dan lencana kunjungan. Field seperti nilai, assignee, next action, dan tanggal bisa diubah langsung — perubahan tersimpan saat fokus berpindah dan muncul pemberitahuan.

## Aturan perpindahan stage

| Perpindahan | Aturan |
| --- | --- |
| Maju | Hanya ke stage non-terminal yang lebih jauh. Lompat jauh diperbolehkan, mundur tidak |
| Ke terminal (Won/Lost) | Wajib menuliskan alasan sebelum dikonfirmasi; tanpa alasan diblokir |
| Dari terminal kembali | Diblokir pada versi ini — pilihan mundur ditampilkan terkunci |
| Seret-lepas di Board | Ke stage non-terminal langsung berpindah; ke stage terminal membuka permintaan alasan |

## Membuat lead
- Judul Lead minimal 3 karakter; format email harus valid; nilai tidak boleh negatif.
- Lead baru tidak bisa lahir langsung di stage terminal.
- Field kontak memakai pelengkapan otomatis dari daftar Kontak (nama, telepon, atau email) dan menautkan kontak tersebut; nama baru bisa disimpan sebagai kontak baru.

## Sinyal lead berisiko

| Sinyal | Arti |
| --- | --- |
| Butuh Follow-up | Aktivitas berikutnya jatuh tempo dalam jendela follow-up |
| Tanpa Plan | Lead belum punya rencana tindak lanjut sama sekali |
| Overdue | Aktivitas berikutnya sudah lewat, atau lead terlalu lama diam di stage yang sama |
| PIC Unknown | Lead dibuang ke kumpulan bersama untuk diambil siapa pun yang siap |

Pada filter berisiko, urutan lead memakai skor gabungan yang bisa disetel (bobot nilai, overdue, lama di stage, dan segmen panas). Bobotnya terbuka dan dapat diubah, bukan angka ajaib.

## Hak aksi per peran

| Aksi | Agen | Supervisor | Admin |
| --- | --- | --- | --- |
| Melihat & membuat lead, mengubah field, pindah stage maju | Ya | Ya | Ya |
| Approve/reject kunjungan | Tidak | Ya | Ya |
| Hapus lead | Tidak | Ya | Ya |
| Buang lead ke PIC Unknown | Tidak | Ya | Ya |
| Ambil lead dari PIC Unknown | Ya | Ya | Ya |
| Ubah pengaturan pipeline | Tidak | Tidak | Ya |

## Pengaturan pipeline

Admin bisa menambah, mengubah urutan, dan menghapus stage; mengelola segmen; memilih preset (Default, Client A, Simple); serta mengatur metrik mana yang ditampilkan. Saat pengaturan disimpan, status lead dipetakan ulang **berdasarkan posisi stage** sehingga tidak ada lead yang kehilangan tempat.

## Yang belum tersedia

> **Segera** — Alur pengajuan persetujuan untuk kembali dari stage terminal (request → approval supervisor) belum tersedia; pada versi ini perpindahan mundur dari terminal hanya terkunci.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Sales/PRD - Sales Module New (Prospek Pipeline + Visit).md`

## Halaman terkait
- [Kontak](kontak.md)
- [Kunjungan (Visit)](visit.md)
- [Peran & Hak Akses](peran-akses.md)
- [Membuat Broadcast](broadcast-kirim.md)
