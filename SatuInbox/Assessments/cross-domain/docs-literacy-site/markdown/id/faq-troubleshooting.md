# FAQ & Troubleshooting

> Lainnya · dev · `faq-troubleshooting`

Kumpulan masalah yang paling sering dilaporkan beserta penyebab dan jalan keluarnya, ditambah pertanyaan umum tentang cara kerja produk.

Audiens: Semua peran · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Pesan tidak terkirim

| Gejala | Penyebab | Yang dilakukan |
| --- | --- | --- |
| Ikon merah dengan opsi coba lagi | Pengiriman gagal di sisi channel | Sistem mencoba ulang otomatis tiga kali; setelah itu coba manual. Periksa status channel |
| Muncul permintaan login ulang | Sesi WhatsApp Web terputus | Pindai QR lagi dari pengaturan channel |
| Pesan gagal di luar jendela waktu | Balasan melewati 24 jam sejak pesan terakhir pelanggan (WhatsApp API / Messenger) | Gunakan template yang disetujui |
| Kolom pesan nonaktif di grup | Grup khusus admin dan akun Anda bukan admin | Minta admin grup mengirim, atau ubah pengaturan grup |

## QR tidak bisa dipindai

| Gejala | Penyebab | Yang dilakukan |
| --- | --- | --- |
| Kode kedaluwarsa | Kode diperbarui tiap 30 detik | Pindai kode yang sedang tampil; sistem membuat kode baru otomatis |
| Tautan publik ditolak | Tautan sekali pakai dengan masa berlaku terbatas | Minta tautan baru |
| Nomor sudah terdaftar | Nomor sama sudah ada di organisasi | Gunakan akun yang sudah ada, atau hapus yang lama lebih dulu |

## Template ditolak Meta

| Penyebab umum | Perbaikan |
| --- | --- |
| Isi terlalu promosional untuk kategori Utility | Pilih kategori yang sesuai, atau tulis ulang isi agar sesuai kategori |
| Variabel tidak wajar di awal/akhir pesan | Letakkan variabel di tengah kalimat |
| Nama template tidak sesuai aturan | Gunakan huruf kecil, angka, dan garis bawah; 3–60 karakter |
| Variabel dipakai berulang | Satu nama variabel hanya sekali di seluruh template |

## SLA terlihat aneh

| Gejala | Penjelasan |
| --- | --- |
| FRT tidak sama dengan Wait Time + RLT | Ada titik waktu yang tidak tercatat sempurna; laporkan dengan ID percakapan |
| SLA tidak berhenti saat menunggu pelanggan | Hanya TTC yang dijeda; FRT tetap berjalan |
| SLA ticket berhenti | Ticket sedang berstatus Waiting on Customer |
| TTC grup WhatsApp kosong | Grup tidak punya siklus tutup normal, jadi TTC memang tidak tersedia |

## Notifikasi tidak masuk

| Kemungkinan | Yang dilakukan |
| --- | --- |
| Hanya memeriksa kelompok Primary | Sebagian besar notifikasi percakapan dan ticket ada di kelompok Updates |
| Pengaturan penerima di tingkat perusahaan mematikan jenis notifikasi itu | Minta Admin memeriksa pengaturan notifikasi organisasi |
| Ringkasan email dibatasi per jam | Tunggu ringkasan berikutnya; ringkasan baru tidak dibuat bila yang lama belum dibaca |

## Pencarian tidak menemukan data
- Hasil pencarian dibatasi cakupan Anda — data di luar cakupan memang tidak muncul, dan sistem tidak memberi petunjuk keberadaannya.
- Pencarian global hanya mencocokkan secara persis setelah normalisasi, bukan pencarian mirip atau sebagian kata.
- Pencarian di dalam room hanya mencari percakapan yang sedang terbuka.

## Hak akses ditolak padahal butuh

| Halaman | Siapa yang berhak |
| --- | --- |
| Kontak | Admin dan Supervisor (sesuai cakupan tim) |
| Analitik | Admin, Owner, dan Supervisor |
| Pengaturan SLA | Melihat: Supervisor; mengubah: Admin |
| Membuat channel | Admin |
| Membuat broadcast | Admin dan Supervisor |

Bila Anda merasa berhak, hubungi Admin organisasi — perubahan peran hanya bisa dilakukan oleh Admin.

## Pertanyaan umum

### Apakah pelanggan yang sama dari dua channel dihitung dua kontak?

Tidak. Kontak bersifat global per pelanggan dengan nomor ternormalisasi sebagai kunci, jadi satu pelanggan tetap satu kontak meskipun menghubungi lewat beberapa channel.

### Apakah catatan internal terlihat pelanggan?

Tidak. Catatan internal hanya tampil untuk tim, ditandai khusus, dan tidak dihitung sebagai balasan untuk metrik FRT.

### Apakah menghapus channel menghapus riwayat percakapan?

Tidak. Percakapan lama tetap bisa dibaca; yang berhenti adalah penerimaan dan pengiriman pesan pada channel tersebut.

### Kenapa angka pelanggan unik berbeda dengan kunjungan website?

Keduanya metrik berbeda: kunjungan website menghitung sesi/pengunjung situs, sedangkan pelanggan unik bulanan menghitung pelanggan yang benar-benar menghubungi Anda per channel. Jangan membandingkan keduanya sebagai angka yang sama.

### Bisakah mengembalikan ticket dari status selesai?

Bisa — ticket tertutup dapat dibuka kembali, dan siklus SLA-nya dimulai dari awal. Berbeda dengan pipeline penjualan, yang perpindahan mundurnya dikunci pada versi ini.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Memory/global-memory.md`
- `Release notes/v2.7.0-user.md`
- `Release notes/v2.8.3-user.md`

## Halaman terkait
- [Pengenalan SatuInbox](pengenalan.md)
- [Daftar Chat & Navigasi](chat-list.md)
- [Detail Ticket](ticket-detail.md)
- [SLA Percakapan](sla-percakapan.md)
- [Notifikasi](notifikasi.md)
