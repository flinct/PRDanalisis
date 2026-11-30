# Peran & Hak Akses

> Mulai · ok · `peran-akses`

Hak akses di SatuInbox diatur per **peran** (role), dan sebagian per **area data**. Peran menentukan menu dan aksi apa yang tersedia; area menentukan baris data apa yang boleh Anda lihat.

Audiens: Admin · Supervisor · Acuan: 5 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Lima peran

Terverifikasi di dev-app: halaman **Pengaturan → Organisasi → Peran** (berjudul **Role Management**, dengan tab **Pengaturan Privasi**) menampilkan lima peran berikut beserta deskripsinya. Nama peran ditulis kapital di aplikasi.

| Peran di aplikasi | Deskripsi di aplikasi |
| --- | --- |
| SUPERVISOR SALES | Mengawasi operasi tim sales, mengelola lead dalam team inbox, menyetujui atau menolak visit, dan mengakses statistik sales |
| SALES | Mengelola lead sales yang ditugaskan, mencatat kunjungan klien, menambah komentar, dan memelihara pipeline sales |
| ADMIN | Mengelola anggota, mengonfigurasi pengaturan sistem, dan mengakses seluruh percakapan serta laporan |
| AGENT | Menangani percakapan yang ditugaskan, membalas pelanggan, dan memperbarui status tanpa akses pengaturan sistem |
| SUPERVISOR | Mengawasi operasi tim, membagi percakapan, dan memantau performa agen dengan akses pengaturan terbatas |

> **Yang perlu diperhatikan** — Aplikasi **tidak** menampilkan peran bernama "Owner" atau "Super Admin" di halaman ini. Yang ada adalah lima peran di atas — dua di antaranya khusus Area Sales (**SALES**, **SUPERVISOR SALES**).

> **Soal istilah Owner dan Super Admin** — Halaman ini menyebut **Owner** dan **Super Admin** di beberapa tabel berikutnya karena begitulah aturan ditulis di PRD dan kode. Di aplikasi, peran-peran itu tidak muncul sebagai pilihan di Role Management — padanannya adalah **ADMIN** (paling dekat dengan Owner) dan **SUPERVISOR**. Anggap keduanya sebagai istilah internal, bukan label yang akan Anda lihat di layar.

## Menu yang terlihat per peran

| Area | Agent | Supervisor | Admin |
| --- | --- | --- | --- |
| Kotak Pesan Anda | Ya | Ya | Ya |
| Belum Ditugaskan | Tidak (via Assign to Me) | Ya | Ya |
| Semua percakapan | Tidak | Ya (cakupan tim) | Ya |
| Tugaskan ke agen lain | Tidak | Ya | Ya |
| Aksi massal | Terbatas pada percakapannya | Ya | Ya |
| Buat/hapus channel | Tidak | Tidak | Ya |
| Kelola member & peran | Tidak | Tidak | Ya |
| Pengaturan SLA | Lihat saja | Lihat saja | Ya (ubah) |
| Analitik | Performa dirinya | Tim yang dia supervisi | Seluruh organisasi |

> **Catatan** — Matriks di atas merangkum aturan yang berlaku saat ini. Bila ada perbedaan dengan aplikasi, aplikasi adalah acuan — halaman ini belum diverifikasi ke dev-app.

## Tiga cakupan data
- **Milik sendiri (own)** — hanya percakapan, ticket, dan performa milik Anda.
- **Tim (team)** — seluruh data dalam Team Inbox yang Anda supervisi.
- **Organisasi (all)** — seluruh data organisasi; hanya untuk Admin/Super Admin.

Cakupan juga memengaruhi **pencarian dan filter**: hasil pencarian tidak pernah boleh melampaui cakupan yang sedang aktif. Kalau pencarian Anda hanya menemukan sebagian data, itu karena cakupannya memang sebagian — bukan karena datanya hilang.

## Area Sales dan Area Operasional

Organisasi dapat membagi data berdasarkan **area**. Pengguna Sales hanya melihat data dalam konteks area Sales; pengguna Operasional hanya melihat konteks area Operasional. Super Admin melewati pembatasan ini.

## Masking email dan telepon

Data pribadi pelanggan bisa disamarkan per peran. Tersedia dua tingkat akses: **Full** (nilai asli) dan **Masking** (nilai disamarkan).

| Jenis data | Bentuk saat disamarkan |
| --- | --- |
| Telepon | Kode negara tetap tampil, hanya 4 digit terakhir yang terlihat — contoh: +62   7890 |
| Email | Tiga huruf pertama nama, domain tertutup, akhiran domain tetap tampil — contoh: joh***@***.com |
| Nilai lain yang ditandai sensitif | Tiga karakter pertama + *** + dua karakter terakhir; kalau kurang dari 6 karakter menjadi karakter pertama + *** |
| Bukan teks (mis. angka atau tanggal) | Ditampilkan sebagai Tersembunyi |

Nilai default per peran: Owner, Admin, dan Supervisor **Full**; Agent **Masking**. Masking diberlakukan di sisi server, jadi nilai asli juga tidak muncul di dashboard, hasil ekspor, maupun respons Open API untuk peran yang dibatasi.

Karena nilai telepon disamarkan, peran Masking mencari nomor dengan **empat digit terakhir**. Input selain empat digit tidak dijalankan sebagai pencarian penuh dan sistem menampilkan panduan.

> **Yang tidak didukung** — Filter berdasarkan nilai sensitif secara penuh ditolak — untuk peran Masking, aksinya diblokir dengan pesan bahwa filter tidak didukung untuk data sensitif.

## Field dan kunci data sensitif

Admin/Owner dapat menandai **Ticket Custom Field** dan **Field Tambahan Percakapan** sebagai data sensitif, serta mendaftarkan **Kunci Data Sensitif** untuk properti kustom Open API (konteks Team Inbox dan Ticket). Setelah ditandai, nilai field tersebut mengikuti kebijakan peran di dashboard, ekspor, dan Open API.

## Yang tidak bisa diubah sendiri
- Peran Anda sendiri — hanya Admin/Owner yang bisa mengubah peran member.
- Kebijakan privasi dan penandaan field sensitif — hanya Owner dan Admin.
- Pengaturan SLA — hanya Admin yang boleh menyimpan; peran lain melihat saja.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Masking/PRD Setting - Phone and Email Masking.md`
- `PRD/Masking/PRD Setting - Data Masking.md`
- `Memory/global-memory.md`

## Halaman terkait
- [Konsep & Istilah](konsep-istilah.md)
- [Quick Start](quick-start.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Team Inbox](team-inbox.md)
- [Organisasi & API Key](organisasi.md)
