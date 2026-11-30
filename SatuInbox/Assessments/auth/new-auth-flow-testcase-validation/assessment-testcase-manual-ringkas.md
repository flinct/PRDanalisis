# Assessment Ringkas — Menyusun Test Case Manual Auth New-Flow: Selaras & Tanpa Duplikat

> **Untuk siapa:** tim QA yang menyusun suite manual di sheet *SatuInbox Test Case Scenario V2* (tab Redesign-Auth Register / Login / Invitation / Subscriptions / Custom / KYB).
> **Isi dokumen ini:** patokan nilai yang final, daftar case yang harus diperbaiki, aturan beres-beres duplikat, dan urutan kerja.
> **Versi formal** (template assessment lengkap, untuk record): `Assessments/auth/new-auth-flow-testcase-validation/new-auth-flow-testcase-validation-qa-assessment.md`
> **Tanggal:** 2026-11-20 · **Status:** keputusan PM sudah masuk (bawah §2) · Sheet & PRD **belum diubah** — semua perbaikan menunggu approval.

---

## 1. Gambaran singkat

Ada **270 slot case** di 6 tab (230 terisi, 40 masih kosong): Register 79 (59 terisi), Login 47 (44), Invitation 35 (32), Subscriptions 57 (53), Custom 14 (10), KYB 38 (32).

Secara umum kualitasnya **bagus** — langkah runut, ekspektasi spesifik, banyak kasus batas (boundary) yang jeli. Ada empat kelompok pekerjaan supaya suite ini jadi basis eksekusi yang bersih:

1. **Nilai yang salah atau basi** — angka yang masih versi lama sebelum revisi PRD 18–19 Nov (15 case, §3).
2. **Duplikat** — judul kembar yang bikin case terlihat dobel, plus 1 duplikat isi betulan dan tumpang tindih dengan suite lama `AUTH.tsv` (§4).
3. **Belum lengkap** — fitur yang belum punya case sama sekali (§5).
4. **Rapian** — baris kosong, penomoran, counter header, typo (§6 langkah 4).

---

## 2. Patokan nilai final — ini kunci "selaras"

Keputusan PM 2026-11-20. **Pakai tabel ini sebagai acuan menulis/mengoreksi case** — tidak perlu menunggu PRD di-patch dulu.

| Bagian | Aturan final | Berlaku di | Catatan |
|---|---|---|---|
| **Username** | **5–50 karakter, huruf kecil + angka**. Karakter lain (spasi, `!`, `_`, huruf besar) tidak tersimpan — dibuang saat diketik | Form lengkapi profil (D3), form gabung member, field login | *Rule baru.* PRD & FE masih 6–30 → mereka yang menyusul, bukan casenya |
| **Nama lengkap** | **Wajib**, huruf + spasi saja (angka/simbol dibuang), **maks 200 karakter** | D3 owner & form gabung member | *Rule baru.* Min: asumsi tetap 3 (konfirmasi ke PM) |
| **Nomor telepon** | **Digit saja, maks 16 digit**, dengan pemilih kode negara (+62, +60, …) | D3 owner | *Rule baru.* Wajib/opsional belum jelas — anggap opsional dulu (konfirmasi ke PM) |
| **Organization name (KYB)** | **Min 3 / maks 50 karakter** — aturan LAMA yang tetap berlaku | Form KYB | ⚠️ KYB-001 sekarang menulis "minimal 8" → **salah**, lihat §3.5 |
| **Nama usaha (register)** | 3–100 karakter, spasi awal/akhir di-trim | D3 perusahaan | Sudah benar di case (REG-039..041) |
| **Password** | 8–16, kombinasi huruf besar/kecil + angka + simbol, tanpa spasi | Semua form | Tidak berubah |
| **Link verifikasi email** | Berlaku **48 jam**, sekali pakai | Register | Jangan pakai angka 24 jam (REG-019) |
| **Masa sesi login** | **7 hari** (tetap 7 hari setelah refresh) | Login | Jangan pakai angka 1 hari (LOGIN-026 — itu bug yang diperbaiki) |
| **Span-time langganan** | 1 bln = bayar 1 · 6 bln = bayar 5 · **12 bln = bayar 10** | Subscriptions | Jangan pakai "12 bln = 11" (SUBS-002) |
| **Entry paket Custom** | Bisa dari **flow register** (kartu Custom di halaman pilih paket) **atau** dari **halaman Subscription** (upgrade saat sudah ada paket) | Custom | Kedua jalur harus punya case (§5) |

---

## 3. Case yang harus diperbaiki agar selaras (15)

### 3.1 Salah angka — dampaknya uang & keamanan (perbaiki DULU)

| Case | Sekarang | Ubah jadi |
|---|---|---|
| **SUBS-002** | 12 bulan = "harga 11 bulan" | 12 bulan = **bayar 10 bulan** (hemat 2 bulan). 6 bln = bayar 5 ✓ sudah benar |
| **LOGIN-026** | "Sesi berakhir setelah 1 hari" | Sesi **7 hari**; refresh tidak memperpendek sesi. Sesi habis → balik ke halaman login |

### 3.2 Ekspektasi melanggar aturan keamanan (jangan sampai "mengunci" perilaku salah)

| Case | Sekarang | Ubah jadi |
|---|---|---|
| **REG-012** | Email sudah terdaftar → muncul warning "email sudah terdaftar" | Respons **sama persis** dengan email yang belum terdaftar ("link dikirim bila email valid") — anti-enumeration. Bedakan lewat isi email, bukan layar |
| **LOGIN-032** | Email tak terdaftar di reset-password → error eksplisit | Samakan prinsipnya: respons generik. Plus: label tombol di design = "Kirim link reset" (bukan "Kirim link pemulihan") |

### 3.3 Salah data atau logika internalnya sendiri

| Case | Masalah | Perbaikan |
|---|---|---|
| **REG-015** | Data uji email *valid* `budi@gmail.com`, tapi diharapkan 400 "tidak valid" | Ganti data uji jadi email invalid, atau balik ekspektasinya |
| **INV-019** | Password `Budianto@2026` ≠ konfirmasi `Budi@2026`, tapi diharapkan "kedua field diterima" | Samakan nilainya (atau ubah expected jadi ditolak — tapi INV-018 sudah cover itu; kasus ini = versi sukses: isi sama) |
| **KYB-023 vs KYB-030** | Kondisi sama (legal approve saat owner di halaman tunggu), ekspektasi berlawanan: otomatis pindah vs harus refresh | Tentukan satu perilaku. Kalau keduanya mau disimpan, bedakan kondisinya (mis. sesi baru saja aktif vs idle lama) dan tulis di pre-condition |
| **KYB-027 / KYB-028** | Referensi salah: KYB-027 merujuk "TC-KYB-27" (dirinya sendiri) | KYB-027 → rujuk **TC-KYB-26**; KYB-028 → rujuk **TC-KYB-27** |

### 3.4 Masih memakai desain lama / endpoint yang tak dikenal

| Case | Masalah | Perbaikan |
|---|---|---|
| **SUBS-005** | Layar "Aktifkan Channel" (WA Web terkunci + pilih 1 channel tambahan) — layar ini sudah **diganti** halaman "Benefit & add-on" | Revisi ke alur baru: pilihan channel premium gratis **opsional** (Basic 1 / Pro 2 / Business semua otomatis), WA Web otomatis aktif |
| **SUBS-008** | Pro membeli add-on WA Business API Rp300k | Pro **sudah dapat WA API** sebagai benefit paket. Yang boleh dibeli = jenis yang belum aktif (mis. IG/FB/Widget/Email). Revisi ke halaman Benefit & add-on |
| **SUBS-031** | Endpoint `/api/v1/payments/apibayar/callback` | Route ini tidak ada di kode BE lokal (yang ada `payment-webhook/webhook-bills`). **Cek dulu di dev** sebelum mengubah — bisa jadi dev beda |

### 3.5 Nilai yang salah vs keputusan (organization = aturan lama)

| Case | Sekarang | Ubah jadi |
|---|---|---|
| **KYB-001** | "minimal 8 karakter" | **Minimal 3 karakter** (7 karakter = valid, jadi case ini uji nilai 2 karakter) |
| **KYB-003** | Boundary 8 & 50 diterima | Boundary **3** & 50 diterima |

### 3.6 Copy basi / catatan keliru (ringan, bereskan sekalian)

| Case | Masalah | Perbaikan |
|---|---|---|
| **REG-019** | "verifikasi hanya berlaku 24 jam" | **48 jam** |
| **LOGIN-024** | Catatan "batas 5 kali gagal dan jeda 15 menit, belum ada di dokumen" | Sudah ada: **5 gagal / 15 menit**. Isi angkanya di expected |
| **LOGIN-035** | Catatan "masa berlaku link belum disebutkan" | Sudah ada: reset token **30 menit** |
| **INV-001** | "Peran owner otomatis berubah menjadi Admin" | Tidak ada aturan ini. Owner tetap owner — hapus klausa itu, cukup cek owner bisa akses fitur |
| **REG-008 / LOGIN-010** | Spasi awal/akhir email diharapkan "tidak valid" | Normalisasi email = trim → seharusnya diterima. **Konfirmasi ke PM** dulu (di luar keputusan 20 Nov) sebelum mengubah |

---

## 4. Duplikat — tiga lapis, beda penanganan

### 4.1 Judul kembar (isi beda) → kasih judul unik

Ini sumber kesan "dobel" terbesar. **Isinya beda-beda** (beda input/aksi), tapi judulnya sama sehingga di layar test-management kelihatan seperti 9 baris duplikat. Aturan: **judul case = `<Grup> — <aksi spesifik>`**, unik per case.

| Judul kembar | Jumlah | Contoh penamaan baru |
|---|---|---|
| Register - Field Email | 8× (REG-006..012, 015) | "Register — Email: format valid" · "Register — Email: huruf besar dinormalkan" · "Register — Email: sudah terdaftar → respons generik" · "Register — Email: kosong (FE)" · "Register — Email: kosong (API)" |
| Link Verifikasi Email (Register) | 6× (REG-016..021) | "Verifikasi — link valid diklik sekali → ke D3" · "Verifikasi — link sama diklik kedua kali" · "Verifikasi — token diubah 1 karakter" · … |
| Tombol Kirim Ulang | 3× (REG-022..024) | "Kirim Ulang — diklik saat countdown jalan" · "Kirim Ulang — melewati batas" · "Error state — tombol Coba lagi" *(REG-024 sebenarnya bukan soal kirim ulang — judulnya keliru)* |
| Field username (lengkapi profil) | 6× (REG-025..030) | "Username — kurang dari 5 karakter" · "Username — karakter khusus dibuang" · "Username — sudah dipakai user lain" · … |
| Field password | 5× (REG-031..035) | "Password — 7 karakter ditolak" · "Password — sama dengan username" · … |
| Field Konfirmasi Password | 2× (REG-036..037) | "Konfirmasi — tidak cocok" · "Konfirmasi — cocok → ke halaman perusahaan" |
| Field Nama Usaha | 6× (REG-039..044) | ⚠️ REG-042/043/044 isinya soal **Jenis Usaha**, bukan nama usaha → pindah grup: "Jenis Usaha — buka dropdown + search" · "Jenis Usaha — filter pencarian" · "Jenis Usaha — opsi Other" |
| Add-On (Tambah Member) | 2× (SUBS-006..007) | "Add-on Member — tambah 0→2" · "Add-on Member — tombol minus di batas 0" |
| Field (Masukkan Kode Voucher) | 2× (SUBS-012..013) | "Voucher — kode valid" · "Voucher — kode invalid" |

> **Jangan di-rename semua sekaligus tanpa catatan** — ID case (`SIX-Register-006` dll) tetap apa adanya, cukup kolom Scenario-nya. ID adalah handle, jangan dinomori ulang.

### 4.2 Duplikat isi betulan → gabung

| Case | Temuan | Penanganan |
|---|---|---|
| **KYB-021 ↔ KYB-029** | Sama persis: logout dari halaman tunggu legal → login ulang → kembali ke halaman tunggu. KYB-029 cuma menambah asersi "tidak masuk dashboard" | **Gabung jadi satu case** dengan asersi lengkap (kembali ke halaman tunggu + tidak masuk dashboard). Buang salah satu |
| **REG-011 ↔ REG-013** | REG-013 langkah 1-nya mengulang REG-011 (email kosong di FE) | Bukan duplikat penuh — REG-013 nambah lapis API + "email tidak terkirim". Rapikan: REG-013 cukup fokus ke API, referensikan REG-011 untuk sisi FE |

### 4.3 Tumpang tindih dengan suite lama `Test/auth/AUTH.tsv` → putuskan pemiliknya

Suite lama (79 case, flow register 5-field) menguji hal yang sama dengan batas LAMA (username 6–30, nama 35, phone 9–12). Kalau dua-duanya jalan, tester buang waktu dan hasilnya saling bertentangan.

| Area | Suite lama (AUTH.tsv) | Suite baru (sheet) | Keputusan yang disarankan |
|---|---|---|---|
| Validasi field register (username/password/phone/nama) | SIX-Test-002..037 | REG-025..058 | **Suite baru pemiliknya.** Suite lama untuk area ini **pensiun saat cutover** (selama flow lama masih hidup via flag, jalankan yang lama saja untuk regresi flow lama) |
| Organization/NIB/NPWP/KTP/upload KYB | SIX-Test-043..065 | KYB-001..018 | **Suite baru (KYB) pemiliknya** — sama persis cakupannya |
| Validasi field login | SIX-Test-066..073 | LOGIN-001..023 | **Suite baru pemiliknya** |
| Access token longevity | SIX-Test-074..078 | LOGIN-026 (sebagian) | Pindahkan sisa kasusnya ke suite baru (lihat §5) |

**Yang ada di suite lama tapi HILANG di suite baru** (pindahkan, jangan hilang):

- Password mengandung **email** (SIX-Test-036) — yang "mengandung username" sudah ada (REG-032).
- **Ukuran file upload** (3MB lolos, >5MB ditolak) & **file korup** (SIX-Test-058..061) — KYB-016..018 baru soal format/ekstensi.
- Nama organisasi **sudah dipakai di DB** (SIX-Test-047) — konfirmasi dulu: apakah nama usaha wajib unik? Kalau ya, ini case baru di suite baru.

### 4.4 Hampir duplikat lintas tab yang WAJAR — jangan digabung

Beberapa case terlihat mirip tapi konteksnya beda (form berbeda/flow berbeda) — biarkan, tapi **samakan teks ekspektasinya** supaya konsisten:

- REG-007 (email huruf besar di register) vs LOGIN-009 (email huruf besar di login) — beda layar, aturan sama.
- REG-035 (password ada spasi, form profil) vs LOGIN-017 (password ada spasi, field login) — beda layar.
- REG-018 (token verifikasi diubah) vs LOGIN-035 (token reset diubah) — pola sama, beda fitur.

---

## 5. Gap — case yang belum ada (supaya "menyusun" berarti lengkap)

Prioritas untuk ditambahkan (detail lengkap ada di assessment formal §6):

| Prioritas | Yang belum ada | Kenapa penting |
|---|---|---|
| **1 (P0)** | Layar **REJECTED / APPROVED** KYB (P6-N9) | Bug P0: sekarang layarnya blank |
| **2** | **Ganti email** (verifikasi 2 arah) + **throttle kirim ulang verifikasi** (P7) | Tab Login sama sekali belum menyentuhnya |
| **3** | **MUV** (kuota 300/500/1000 + overage Rp200/visitor) & **peringatan sebelum bayar** (2 kasus) | Ini money path — salah hitung = salah tagih |
| **4** | **Perpanjang paket** 1/6/12 bulan (menumpuk masa aktif) | Uang + status akun |
| **5** | Banner **masa tenggang** 14 hari (batas +13 buka / +14 terkunci) | Boundary tanggal |
| **6** | Jalur **upgrade Custom dari halaman Subscription** (keputusan 20 Nov: entry dual) | Baru diputuskan, belum ada case |
| **7 | Sisa P1 (sesi bootstrap, self-deactivate, idle timeout, lockout-as-DoS) & P8 (tombol Lincah, cancel OAuth) | Kelengkapan regresi |

---

## 6. Urutan kerja yang disarankan

1. **Kunci patokan §2** — semua penulisan case baru/koreksi mengacu ke tabel itu.
2. **Perbaiki 15 case §3** — ubah expected/steps, jangan buang case (kecuali duplikat §4.2). Kerjakan yang §3.1 & §3.2 dulu (uang & keamanan).
3. **Bereskan duplikat §4** — rename judul kembar (§4.1), gabung KYB-021/029 (§4.2), putuskan kepemilikan vs AUTH.tsv (§4.3).
4. **Rapikan struktur** —
   - 40 baris kosong: isi (dari gap §5) atau hapus, jangan menggantung;
   - counter header per tab (`total cases`, Passed/Failed/No Status) disamakan dengan isi nyata; kolom **STAGGING** tidak relevan (lingkungan hanya dev + prod) — hapus atau biarkan kosong;
   - Source ID LOGIN-030..044 bergeser +1 (TC-LOG-30 hilang) — rapikan;
   - email uji `qa+regNN`/`qa+invNN` disamakan dengan nomor case;
   - bereskan typo (`filed`, `usrname`, `Chexbox`, `kalkuklasi`, `Paymend Failde`, `menjana`, `veridikasi`, dll).
5. **Tambah case gap §5** — nomor baru di **akhir tab** (jangan disisipkan di tengah, nanti ID ikut bergeser).
6. **Terakhir:** tambah kolom `Req` berisi ID requirement (`P2-N3`, `S1-FREE-1`, …) per case — ini yang membuat suite bisa dicek keselarasannya dengan PRD dalam hitungan menit, dan sinkronkan dengan `test-plan/02-traceability-matrix.md` yang saat ini masih angka lama (Rp300 → Rp200).

---

## 7. Catatan

- **Jangan mengubah kolom status/hasil** — semua case masih kosong/No Status, memang belum dieksekusi. Assessment ini murni review dokumen.
- **PRD masih pre-freeze** — kalau nanti angka bergerak, update **tabel §2 dulu**, baru koreksi case-nya. Satu sumber acuan, case menyusul.
- **Tiga hal yang perlu jawaban PM** (tidak memblokir pekerjaan di atas): (1) minimal nama lengkap (tetap 3?), (2) telepon di D3 wajib atau opsional, (3) KYB approve otomatis real-time atau perlu refresh (KYB-023 vs KYB-030).

---

## 8. Referensi

- Assessment formal (record lengkap + traceability): `Assessments/auth/new-auth-flow-testcase-validation/new-auth-flow-testcase-validation-qa-assessment.md`
- PRD: `PRD/Auth/new-auth-flow/` (P1–P9) + `subscribtion-new/` (S1–S6)
- Sheet: *SatuInbox Test Case Scenario V2*, tab Redesign-Auth Register (gid 2133821290) · Redesign-Auth Login (106739323) · Redesign-Invitation (396789173) · Redesign-Subscriptions (442108838) · Redesign-Custom (1757941258) · Redesign-KYB (353539947)
- Suite lama: `Test/auth/AUTH.tsv` · Test-plan lokal: `PRD/Auth/new-auth-flow/test-plan/`
