# Team Inbox

> Inbox & Percakapan · ok · `team-inbox`

Team Inbox mengelompokkan account channel dan member menjadi satu unit kerja dengan icon, warna, tag, dan cakupan SLA sendiri. Semua percakapan yang masuk ke channel di dalamnya menjadi tanggung jawab tim tersebut.

Audiens: Admin · Supervisor · Agen · Acuan: 3 berkas sumber · Belum diverifikasi dev-app · Ditulis 25 Nov 2026
## Apa itu Team Inbox

Unit kerja yang mengelompokkan akun channel dan anggota tim. Team Inbox-lah yang membuat percakapan dari nomor tertentu otomatis menjadi tanggung jawab tim yang tepat.

## Konsep

| Elemen | Arti |
| --- | --- |
| Team Inbox | Wadah kerja: nama, icon, warna, tag, dan SLA sendiri |
| Supervisor | Melihat semua percakapan dalam Team Inbox yang dia supervisi |
| Member | Hanya melihat percakapan yang ditugaskan kepadanya |
| Account channel | Akun-akun yang pesannya masuk ke Team Inbox ini |

## Daftar Team Inbox di Pengaturan

Terverifikasi di dev-app: halaman **Pengaturan → Kotak Masuk Tim** menampilkan tabel dengan kolom berikut, plus tombol **Tambah Kotak Masuk Tim** dan penanda **Diarsipkan**.

| Kolom | Isi |
| --- | --- |
| Kotak Masuk Tim | Nama tim beserta emoji/ikon bila ada |
| Diarsipkan | Menandai tim yang sudah diarsipkan |
| Tim | Jumlah anggota — mis. "3 anggota" |
| Total Anggota | Hitungan anggota aktif |
| Kanal | Kanal yang terhubung; "No Channels" bila belum ada |
| Akun | Akun kanal yang dipakai (mis. WhatsApp, Widget) |
| Aksi | Tindakan per baris |

## Membuat Team Inbox
1. Buka sidebar percakapan, klik **+ Team Inbox**.
1. Isi nama, tag (opsional), dan pengaturan SLA bila ingin berbeda dari bawaan.
1. Pilih minimal satu Supervisor, lalu tambahkan Member bila perlu.
1. Simpan — Team Inbox langsung muncul di sidebar.

| Field | Aturan |
| --- | --- |
| Nama | Maksimal 50 karakter, huruf/angka/spasi, tidak boleh duplikat |
| Tag | Diambil dari daftar tag global, maksimal 10, tanpa duplikat |
| SLA First Response | Gabungan hari/jam/menit, minimal 1 menit; kosong berarti mengikuti bawaan |
| SLA Resolution | Gabungan hari/jam/menit, minimal 1 menit; kosong berarti mengikuti bawaan |
| Supervisor | Dari pengguna aktif, minimal 1 |
| Member | Dari pengguna aktif, opsional |

## Cara agen memakai Team Inbox
- Percakapan tersaring sesuai keanggotaan tim — agen tidak melihat tim yang bukan miliknya.
- Tiap Team Inbox menampilkan penghitung: belum dibaca, sedang berjalan, dan selesai.
- Bila Anda bukan anggota tim mana pun, tampil keadaan kosong dengan pesan *Tidak ada akses*.
- Filter di dalam Team Inbox bisa memakai tag, SLA, atau member, dengan tombol reset filter.

## Memindahkan percakapan antar Team Inbox

Percakapan bisa dipindahkan ke Team Inbox lain lewat seret-lepas di sidebar atau lewat penugasan. Percakapan yang dipindah kembali menjadi Unassigned di tim tujuan dan penugasan lama dilepas, sehingga tidak ada percakapan yang terlihat "dimiliki dua tim".

## Mention tim di catatan internal

Di catatan internal, menulis **@NamaTeamInbox** memberi notifikasi realtime ke seluruh member tim tersebut. Nama tim yang tidak dikenal ditolak dengan pesan *Tim tidak ditemukan*.

## Melihat status anggota tim

Team Inbox menampilkan daftar member beserta status online/offline-nya, sehingga supervisor tahu siapa yang sedang aktif sebelum membagi percakapan.

## Perawatan

| Aksi | Efek |
| --- | --- |
| Duplikat | Menyalin SLA, tag, dan member — tanpa percakapan |
| Arsip | Menyembunyikan dari daftar aktif, data tetap disimpan |
| Hapus | Menghilangkan Team Inbox; bila masih ada percakapan aktif, sistem meminta konfirmasi lebih dulu |
| Urutkan ulang | Seret-lepas di sidebar; urutan disimpan per pengguna |

## Pesan yang mungkin muncul

| Pesan | Kapan muncul |
| --- | --- |
| Nama pengguna sudah terdaftar | Nama Team Inbox sudah dipakai tim lain |
| Setiap opsi maksimal 50 karakter | Nama atau nilai opsi melewati 50 karakter |
| Maksimal 250 karakter | Deskripsi tim melewati batas |
| Gagal memindahkan akun ke grup lain | Anggota atau akun gagal dipindah ke tim tujuan |

## Contoh Team Inbox di sidebar

`text

**Tim Penjualan**` — 12 belum dibaca `  8 berjalan 41 selesai
**Support Produk A**` — 3 belum dibaca `  2 berjalan
**Tim Retur** belum ada percakapan
`

Angka di setiap baris adalah penghitung: belum dibaca, sedang berjalan, dan selesai — sehingga Anda bisa menilai beban tim tanpa membuka satu per satu.

## Sumber data halaman ini

Isi halaman ini disusun dari berkas berikut di repositori (bukan dari ingatan umum). Periksa berkasnya langsung bila Anda butuh detail lebih dalam.
- `Feature List/satuinbox-feature-list.md`
- `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Team Inbox Navigation.md`
- `PRD/Conversationv2/PRD Ticket - Team Inbox Member Drawer and Online Status HUD.md`

## Halaman terkait
- [Daftar Chat & Navigasi](chat-list.md)
- [Penugasan & Aksi Massal](assignment.md)
- [Peran & Hak Akses](peran-akses.md)
- [Tim & Jam Kerja](tim-shift.md)
- [Ringkasan Channel](channel-ringkasan.md)
