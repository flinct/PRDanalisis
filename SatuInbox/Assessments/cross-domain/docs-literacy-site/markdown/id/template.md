# Template WhatsApp

> Broadcast · ok · `template`

Template adalah pesan yang disiapkan dan dipakai ulang. Untuk WhatsApp Web, template bisa langsung dipakai setelah disimpan; untuk WhatsApp API, template harus melalui peninjauan Meta lebih dulu.

Audiens: Admin · Supervisor · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Daftar template di aplikasi

Terverifikasi di dev-app: tab **Template** di menu Broadcast menampilkan tabel dengan kolom **Nama template**, **Channel**, **Bahasa**, **Pesan**, **Status**, **Dibuat pada**, dan **Terakhir diubah** — dengan filter **All channels**, **All categories**, **All languages**, **All status**, tombol **Buat template**, dan aksi **Edit** per baris.

| Kolom | Isi |
| --- | --- |
| Nama template | Nama unik template, mis. promo_template |
| Channel | Bisa lebih dari satu — mis. "Whatsapp Web, Whatsapp API" |
| Bahasa | Bahasa template, mis. English atau Indonesian |
| Pesan | Cuplikan isi pesan beserta variabelnya, mis. Hello {{name}} |
| Status | Active atau status lain sesuai peninjauan Meta |
| Dibuat pada | Tanggal template dibuat |
| Terakhir diubah | Tanggal perubahan terakhir |

## Apa itu Template WhatsApp

Pesan yang disiapkan sekali dan dipakai berulang. Untuk WhatsApp API, template wajib karena isi pesan harus disetujui Meta sebelum bisa dikirim ke pelanggan.

## Membuat template
1. Buka **Broadcast → Templates**, lalu **Buat template baru**.
1. Pilih channel: **WhatsApp Web**, **WhatsApp API**, atau keduanya. Minimal satu wajib dipilih.
1. Isi nama template (huruf kecil, angka, dan garis bawah; tanpa spasi).
1. Bila memilih WhatsApp API, pilih kategori: Marketing, Utility, atau Authentication.
1. Tulis isi: untuk Web cukup badan pesan; untuk API ada header (opsional), badan (wajib), dan footer (opsional).
1. Tambahkan variabel dengan format `{{nama_variabel}}`.
1. Isi contoh nilai untuk tiap variabel yang terdeteksi.
1. Simpan (Web) atau ajukan peninjauan (API).

## Batas isi template

Batas berikut berasal dari aturan Meta dan dipakai apa adanya oleh aplikasi, jadi pesan yang lolos di sini juga lolos di sisi Meta.

| Bagian | Batas | Catatan |
| --- | --- | --- |
| Badan pesan | 1–1024 karakter | Tempat variabel paling banyak dipakai |
| Header teks | Maks 60 karakter | Hanya satu variabel yang diizinkan di header |
| Footer | Maks 60 karakter | Tidak boleh memuat variabel |
| Tombol | Maks 10 total | Maks 2 tombol URL, 1 tombol nomor telepon |

> **Kenapa batas ini penting** — Template yang melewati batas akan ditolak saat diajukan, bukan saat dikirim. Mengetahui batasnya lebih awal menghemat satu putaran peninjauan Meta.

## Aturan nama

| Aturan | Nilai |
| --- | --- |
| Karakter yang diizinkan | Huruf kecil, angka, dan garis bawah — tanpa spasi |
| Panjang | 3–60 karakter |
| Keunikan | Harus unik dalam satu organisasi |

## Aturan variabel

| Aturan | Detail |
| --- | --- |
| Format | {{nama_variabel}} |
| Nama variabel | Huruf kecil, angka, dan garis bawah; 1–40 karakter |
| Keunikan | Satu nama variabel hanya boleh muncul sekali di seluruh template (Web: badan; API: header + badan + footer) |
| Huruf besar/kecil | Dinormalkan ke huruf kecil; {{Nama}} dan {{nama}} dianggap sama |
| Spasi tak terlihat | Dipangkas dan dirapatkan sebelum divalidasi |
| Contoh nilai | Satu input per variabel unik, semuanya wajib diisi sebelum simpan/ajukan |
| Tanpa variabel | Panel contoh nilai disembunyikan; simpan tetap bisa dilakukan |

> **Kenapa variabel tidak boleh berulang** — Pengulangan membuat satu nama variabel bisa berisi dua nilai berbeda. Daripada membingungkan penerima, sistem menolak template seperti itu dan menyebutkan variabel mana yang berulang beserta lokasinya.

## Kategori (khusus WhatsApp API)

| Kategori | Dipakai untuk |
| --- | --- |
| Marketing | Promosi, penawaran, pengumuman produk |
| Utility | Informasi transaksi, status pesanan, pengingat |
| Authentication | Kode verifikasi dan sejenisnya |

## Status template

| Status | Arti | Bisa dipakai? |
| --- | --- | --- |
| Active | Tersimpan dan siap dipakai (template Web) | Ya |
| Submitted | Sudah diajukan, menunggu tinjauan Meta | Belum |
| Approved | Disetujui Meta | Ya |
| Rejected | Ditolak Meta | Tidak |

## Memakai template di broadcast

Template dipilih di komposer broadcast. Bila template memuat variabel, grid contoh nilai muncul dan wajib diisi sebelum siaran bisa dikirim. Pratinjau menampilkan hasil gabungan isi template dengan contoh nilai.

## Pesan yang mungkin muncul

| Pesan | Kapan |
| --- | --- |
| Nama template hanya boleh berisi huruf kecil, angka, dan garis bawah | Nama template tidak sesuai aturan |
| Pilih minimal satu channel. | Belum ada channel dipilih |
| Template name is required | Channel API dipilih tanpa kategori |
| Template name must be at least 3 characters | Variabel berulang |
| Sertakan contoh semua variabel dalam pesan Anda untuk membantu Meta meninjau template Anda. | Ada contoh nilai kosong |
| Gagal membuat template. Silakan coba lagi. | Penyimpanan di server gagal |

## Kesalahan yang paling sering terjadi

| Pesan | Kapan muncul |
| --- | --- |
| Template name must be at least 3 characters | Nama variabel berulang di header/badan/footer |
| Sertakan contoh semua variabel dalam pesan Anda untuk membantu Meta meninjau template Anda. | Ada contoh nilai yang dikosongkan |
| Nama template hanya boleh berisi huruf kecil, angka, dan garis bawah | Nama template tidak sesuai pola |
| Template name is required | Channel API dipilih tanpa kategori |
| Template ditolak Meta | Isi tidak sesuai kategori yang dipilih |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Broadcast/PRD Broadcast - create template.md`
- `PRD/Broadcast/PRD Broadcast - template list.md`
- `PRD/Broadcast/prd-whatsapp-api-template-builder.md`

## Halaman terkait
- [Membuat Broadcast](broadcast-kirim.md)
- [Jenis Broadcast](broadcast-ringkasan.md)
- [WhatsApp API](wa-api.md)
- [Analitik & Ekspor](broadcast-analitik.md)
