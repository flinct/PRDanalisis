# Catatan Rilis

> Lainnya · ok · `changelog`

Ringkasan perubahan yang terasa langsung oleh pengguna, dari rilis terbaru ke terlama. Catatan ini hanya memuat fitur dan perbaikan, bukan detail teknis internal.

Acuan: 7 berkas sumber · Versi terakhir didokumentasikan: v2.8.4 · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## v2.8.4
- **Alur baru Akun & Langganan** — pendaftaran pemilik akun berbasis email (verifikasi dulu, baru lengkapi profil), undang anggota tim, katalog paket Basic/Pro/Business plus Custom, pembayaran lewat widget, dan aturan masa aktif (saat habis hanya pemilik yang bisa login).
- **Notifikasi lebih lengkap** — penerima dan channel notifikasi diperluas.
- **Export: tombol Basic vs Advanced** — tombol export dipisah menjadi Basic (export lama) dan Advanced (pilih kolom & filter sendiri).
- **Custom attribute jadi kolom sendiri di export** — tidak lagi digabung menjadi satu kolom.
- **Statistik MUV mencakup grup WhatsApp** — pengirim dari grup ikut dihitung sebagai client unik.
- **Status "nomor dikeluarkan dari grup"** — ditandai jelas, dan pengiriman ke grup tidak lagi gagal diam-diam.
- **Group chat di aplikasi Mobile.**
- **Halaman SuperAdmin untuk kelola company** — daftar, cari, dan persetujuan onboarding.
- Perbaikan: navigasi setelah "reply privately", advance export broadcast untuk Supervisor tidak lagi kosong, daftar mention tidak lagi kosong, field Lengkapi Profil tidak hilang setelah verifikasi email.

## v2.8.3
- **Export laporan offline tingkat lanjut** — tiga tab: Export (template standar), Advance Export (pilih kolom dan filter sendiri), dan SAP Report (preset premium).
- **Export broadcast per penerima dan per kampanye** — dua tingkat rincian, lengkap dengan filter channel, status, dan pembuat.
- **Jumlah client unik per channel (MUV)** — menghitung jumlah client unik yang masuk tiap channel, per bulan. Istilah di aplikasi: **MUV**, bukan "pelanggan unik".
- **Cari chat di dalam percakapan** — mencari isi chat di dalam room berdasarkan kata kunci.
- **Loncat ke pesan belum terbaca** — membuka chat langsung menuju pesan belum-terbaca pertama.
- **Loncat ke pesan yang men-tag Anda** — navigasi langsung ke balon chat tempat mention berada.
- **Klik balasan "reply privately" menuju grup asal** — membuka pesan aslinya di grup.
- Perbaikan: broadcast WhatsApp API yang di-set "kirim sekarang" tidak lagi berubah menjadi terjadwal; perbaikan pesan grup WhatsApp; banner grup bisa ditutup; pembayaran langganan tidak lagi gagal; kolom nama pembuat terisi di export broadcast; validasi pembayaran per metode.

## v2.8.2.5 (hotfix)
- Pesan WhatsApp yang diedit di luar SatuInbox ikut berubah tampilannya.
- Pesan ke grup WhatsApp benar-benar terkirim, tidak lagi hanya berstatus centang dua.
- Nama kontak tampil benar setelah sinkronisasi riwayat.
- Status "terkirim" tidak lagi ditandai terlalu cepat.
- Pesan tidak hilang saat terjadi kegagalan dekripsi.

## v2.8.2
- **Mention peserta di grup WhatsApp** — cari peserta lewat nama/nomor, mention beberapa sekaligus.
- **Dashboard statistik interaktif** — kartu statistik bisa diklik untuk melihat detail.
- **Kolom "dibuat pada" di daftar template broadcast.**
- **Webhook pesan masuk untuk integrasi partner** — pesan masuk bisa diteruskan otomatis untuk verifikasi.
- Perbaikan: pencatatan metrik agen saat menutup percakapan; SLA TTC memakai jam kerja agen penangan; percakapan dengan banyak agen tidak lagi tertahan sebagai aktif; kartu KPI ticket di analitik kembali tampil; penanganan status akun WhatsApp API; stabilitas layanan notifikasi; antrean refresh token Instagram; deteksi percakapan grup.

## v2.8.1
- **Metrik Response Lead Time (RLT) di Statistik** — waktu dari agen ditugaskan sampai balasan pertama.
- **Konsep SLA untuk RLT** — kartu "dalam SLA / melewati SLA" seperti FRT dan TTC.
- **Template broadcast dengan media** — header bisa berisi gambar, video, atau dokumen.
- **Dashboard statistik untuk agen.**
- Perbaikan: filter tim di halaman Responsiveness mencari ke seluruh tim; supervisor hanya melihat tim miliknya.

## v2.8.0
- **Percakapan terkait** — percakapan berhubungan dikelompokkan otomatis.
- **Saran penggabungan ticket** — tiket mirip disarankan dan bisa digabung.
- **Round robin lebih merata** — pembagian percakapan memakai aturan batch.
- **Reconnect channel Instagram** tanpa perlu setup ulang.
- **Auto-assign ke tim** saat channel ditambahkan ke Team Inbox.
- **Validasi nomor WhatsApp via API** untuk integrasi partner.
- **Pencarian global lebih toleran typo**, plus perbaikan performa dan stabilitasnya.
- Perbaikan: label relasi tersimpan benar; pembatasan 50 karakter nama label; template dari Meta Business Manager tersinkron otomatis; pratinjau pesan di daftar percakapan terpotong rapi.

## v2.7.0
- **Pencarian global** — mencari percakapan dan ticket dari satu kolom.
- **Tipe pesan WhatsApp baru** — kartu kontak, polling, dan event.
- **Balas dari balon pesan di ticket.**
- **Open API untuk Team Inbox.**
- **Copy-paste di kolom chat widget.**
- **Konfigurasi variasi teks (spintext) dari pengaturan.**
- Peningkatan performa: halaman loading setelah login, sidebar ringan dengan accordion tertutup, round robin batch, SLA berbasis event.
- Perbaikan: export/filter invoice, broadcast dengan saldo nol, jam notifikasi memakai waktu lokal, badge visit, unggah HEIC/HEIF, perubahan shift berpengaruh ke anggota, tautan ticket ke percakapan.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Release notes/v2.7.0-user.md`
- `Release notes/v2.8.0-user.md`
- `Release notes/v2.8.1-user.md`
- `Release notes/v2.8.2-user.md`
- `Release notes/v2.8.2.5-user.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Segera Hadir](coming-soon.md)
- [Pengenalan SatuInbox](pengenalan.md)
- [Analitik & Ekspor](broadcast-analitik.md)
- [Analitik per Peran](analitik-role.md)
