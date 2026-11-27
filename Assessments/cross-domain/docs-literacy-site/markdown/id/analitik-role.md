# Analitik per Peran

> SLA, CSAT & Analitik · ok · `analitik-role`

Analitik disusun per pertanyaan yang ingin dijawab: seberapa cepat kita merespons, berapa beban kerja tiap orang, dan channel mana yang menghasilkan pelanggan unik terbanyak. Karena itu tampilannya berbeda menurut peran.

Audiens: Admin · Supervisor · Acuan: 6 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Analitik

Sekumpulan halaman yang menjawab pertanyaan berbeda: seberapa cepat kita merespons, berapa beban kerja tiap orang, channel mana yang paling produktif, dan seberapa puas pelanggan.

## Halaman yang tersedia

Terverifikasi di dev-app: menu **Analytics** punya **tujuh tab** dengan label Indonesia berikut, dalam urutan ini.

| Tab di aplikasi | Pertanyaan yang dijawab |
| --- | --- |
| Percakapan | Berapa volume percakapan, berapa yang ditutup, berapa yang belum ditugaskan |
| Tiket | Volume dan status ticket dalam rentang tanggal terpilih |
| Ketanggapan | Seberapa cepat kita merespons dan seberapa patuh pada SLA |
| Performa Anggota | Siapa sedang online, berapa lama login, dan bagaimana pemanfaatan waktunya |
| Siaran | Bagaimana hasil pengiriman broadcast |
| Pengunjung unik per bulan | Berapa pelanggan unik yang masuk per channel setiap bulan |
| Laporan Offline | Laporan yang disiapkan terpisah dari data real-time |

> **Dua hal yang berbeda dari dugaan** — Pertama, label tab memakai bahasa Indonesia, bukan istilah Inggris seperti "Responsiveness" atau "Member Performance". Kedua, **tidak ada tab CSAT** di menu Analytics — hasil survei CSAT dibaca di tempat lain.

## Halaman Percakapan

Kartu KPI (terverifikasi di dev-app, 12 kartu): Total percakapan, Percakapan yang ditutup, Percakapan yang terbuka, Percakapan Belum Ditugaskan, Percakapan yang sudah dibalas, Total balasan terkirim, Total tangkapan layar, Percakapan ditutup dengan tangkapan layar, Percakapan spam, Percakapan junk, Percakapan grup, dan Percakapan non-grup.

Filter halaman: **All Team**, **All Agents**, dan rentang tanggal. Sebuah stempel *Last update* beserta zona waktu (WIB) tampil di atas kartu.

Grafik: volume percakapan harian, sebaran per channel, volume balasan harian, dan pemakaian tag per kategori.

> **Aturan khusus "belum ter-assign"** — Metrik "Total chat belum ter-assign" **disembunyikan** bila filter Agen atau Tim tidak lagi "Semua" — angka percakapan tanpa penugasan tidak bermakna ketika disaring per agen.

## Halaman Responsiveness

| Tab | Isi |
| --- | --- |
| Semua | Gabungan, tanpa menghitung ganda kasus yang punya ticket |
| Percakapan | Hanya kasus percakapan |
| Tiket | Hanya kasus ticket |
- KPI: rata-rata waktu balasan, rata-rata waktu respons pertama, rata-rata waktu sampai selesai.
- Kepatuhan: FRT dalam/melewati SLA, ART dalam/melewati SLA, Time To Close dalam/melewati SLA, dan Closed Rate — masing-masing dalam jumlah dan persen.
- CSAT Baik vs Buruk tampil pada filter yang sama.
- Grafik membandingkan periode terpilih dengan 29 hari sebelumnya.

Kasus yang belum ditutup dalam periode terpilih tidak dihitung dalam penyebut Time To Close, supaya kasus yang masih berjalan tidak dianggap gagal.

## Halaman Member Performance

| Kolom | Arti |
| --- | --- |
| Status | Online, Away, Offline, atau Tidak diketahui |
| Aktif terakhir | "Aktif sekarang" atau waktu relatif seperti "5 menit lalu" |
| Total waktu login | Akumulasi waktu login dalam rentang tanggal |
| Jumlah login | Berapa kali masuk dalam rentang tanggal |
| Durasi AUX | Rincian waktu per alasan AUX — tanpa kategori tetap, mengikuti alasan yang Anda buat |
| Avg CSAT | Rata-rata CSAT per agen; "N/A" bila belum ada respons |

Status dan Aktif terakhir diperbarui otomatis tanpa memuat ulang halaman. Bila data kehadiran tidak tersedia, kolom menampilkan "Tidak diketahui" atau tanda "—", bukan angka menebak.

Waktu AUX yang melintasi batas rentang tanggal dipotong pada batas tersebut, sehingga total per alasan tidak pernah melebihi Total waktu login. Koreksi alasan AUX untuk periode lampau dicatat dalam jejak audit.

## Pelanggan Unik Bulanan

Menghitung jumlah **pelanggan unik** yang masuk per channel dalam satu bulan kalender, tanpa menampilkan data pribadi. Identitas dihitung dari kontak yang sudah dinormalisasi, sehingga satu orang yang menghubungi lewat dua channel dihitung sekali per channel.
**

| Aspek | Ketentuan |
| --- | --- |
| Label yang dipakai | Pelanggan Unik Bulanan / Unique Inbound Clients |
| Label yang tidak dipakai | "MUV", "Monthly Visitors", "Monthly Active Users" — ketiganya milik metrik lain (Visitor Analytics) |
| Channel yang dihitung | WhatsApp Web, WhatsApp API, Widget, Instagram, Messenger, Email |
| Periode | Bulan kalender berjalan |
| Akses | Admin, Super Admin, dan Supervisor dengan izin statistik |

> **Kenapa namanya bukan MUV** — Dua metrik berbeda tidak boleh memakai satu singkatan. "Monthly Visitors" dipakai untuk angka kunjungan website dari Google Analytics, sementara angka di sini menghitung pelanggan unik yang benar-benar menghubungi Anda per channel.

## Laporan offline dan ekspor lanjutan

| Tab | Isi |
| --- | --- |
| Export | Template laporan standar |
| Advance Export | Pilih sendiri kolom dan filter untuk Tiket, Percakapan, atau Broadcast |
| SAP Report | Preset premium untuk kebutuhan SAP |

## Hak akses
**

| Peran | Akses |
| --- | --- |
| Agen | Tidak berakses halaman analitik — Akses ditolak |
| Supervisor | Cakupan tim yang dia supervisi saja |
| Admin / Owner | Seluruh organisasi |

## Pesan yang mungkin muncul
**

| Pesan | Kapan muncul |
| --- | --- |
| Saat ini tidak ada data yang tersedia. Coba sesuaikan filter Anda atau segarkan halaman. | Filter menghasilkan nol baris |
| Terjadi kesalahan ketika mengambil data. Silakan muat ulang halaman dan coba lagi | Permintaan data analitik gagal |
| You do not have access to this statistics data. | Peran tidak punya akses ke data statistik ini |

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `PRD/Analytics/PRD Analytics - Conversation.md`
- `PRD/Analytics/PRD Analytics - member performance.md`
- `PRD/Analytics/PRD Analytics - member responsive.md`
- `PRD/Analytics/PRD Analytics - offline report download.md`
- `PRD/Analytics/Unique Inbound Clients (MUV)/PRD Analytics - Unique Inbound Clients per Channel - v1.3.md`
- `Feature List/satuinbox-feature-list.md`

## Halaman terkait
- [Analitik & Ekspor](broadcast-analitik.md)
- [CSAT](csat.md)
- [SLA Percakapan](sla-percakapan.md)
- [Peran & Hak Akses](peran-akses.md)
- [SLA Ticket](ticket-sla.md)
