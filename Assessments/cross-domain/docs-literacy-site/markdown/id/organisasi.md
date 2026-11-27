# Organisasi & API Key

> Pengaturan · ok · `organisasi`

Pengaturan organisasi adalah tempat identitas perusahaan, akses orang, dan kredensial integrasi dikelola. Sebagian besar isi halaman ini hanya bisa diubah Admin.

Audiens: Admin · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Pengaturan Organisasi

Tempat identitas perusahaan, akses orang, dan kredensial integrasi dikelola. Sebagian besar isi halaman ini hanya bisa diubah Admin karena dampaknya menyeluruh.

## Profil organisasi

| Field | Keterangan |
| --- | --- |
| Nama perusahaan | Tampil di aplikasi dan pada dokumen |
| Logo | Identitas visual workspace |
| Bahasa | Bahasa antarmuka untuk anggota |
| Data perusahaan | Informasi dasar yang dipakai pada dokumen resmi |

## Anggota, peran, dan kebijakan privasi
- Kelola member: undang, kirim ulang undangan, cabut undangan, ubah, dan hapus.
- Atur peran tiap member (lihat [Peran & Hak Akses](peran-akses.md)).
- Atur kebijakan masking email/telepon per peran, serta penandaan field sensitif.

## Ketersediaan dan jam kerja

| Pengaturan | Efek |
| --- | --- |
| Jam kerja (working hour) | Dasar perhitungan metrik yang mengikuti jam kerja, seperti RLT dan TTC |
| Shift default | Pola jam kerja bawaan untuk anggota baru |
| Shift per member | Penyesuaian untuk anggota tertentu |
| Alasan AUX (away reason) | Daftar alasan yang bisa dipilih agen saat tidak tersedia |

## Tag

Tag punya dua keadaan: **aktif** dan **arsip**. Tag yang diarsipkan tidak lagi muncul untuk pemakaian baru, tetapi tetap menempel pada data historis sehingga laporan lama tidak berubah.

## API key

API key dipakai untuk mengakses Open API. Kunci dikelola di bagian **Umum** pada halaman Pengaturan Organisasi (bagian "Kunci API"), bukan sebagai menu tersendiri. Cara memakainya ada di [Open API & API Key](open-api.md).

> **Perlakukan seperti kata sandi** — Kunci hanya ditampilkan saat dibuat. Setelah itu tidak bisa dilihat lagi — simpan di tempat aman. Bila bocor, cabut dan buat kunci baru.

## Kredensial pengiriman (shipping)

Untuk kebutuhan tindak lanjut pengiriman, organisasi bisa menyimpan kredensial vendor logistik. Tiap kredensial punya nama vendor, environment (mis. sandbox atau produksi), dan status. Kredensial yang aktif dipakai oleh fitur pelacakan pengiriman pada ticket.

## Media dan transkrip

| Fitur | Kegunaan |
| --- | --- |
| Media bersama | Tautan bertoken untuk membagikan berkas percakapan tanpa membuka aplikasi |
| Token media | Bisa dibuat dan dicabut; tautan yang dicabut langsung tidak berlaku |
| Transkrip publik | Halaman baca-saja berisi transkrip percakapan, diakses lewat token |
| Token lanjut-chat | Tautan agar pelanggan bisa melanjutkan sesi widget yang sama |

Tautan bertoken dibuat untuk dibagikan, jadi jangan membuatnya untuk percakapan yang memuat data sensitif. Token bisa dicabut kapan saja.

## Ganti kata sandi

Perubahan kata sandi dilakukan dari pengaturan akun. Lihat [Autentikasi & Kata Sandi](autentikasi.md).

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Peran & Hak Akses](peran-akses.md)
- [Tim & Jam Kerja](tim-shift.md)
- [Open API & API Key](open-api.md)
- [Autentikasi & Kata Sandi](autentikasi.md)
- [Notifikasi](notifikasi.md)
