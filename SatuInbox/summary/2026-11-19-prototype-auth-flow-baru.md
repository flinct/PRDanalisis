# 2026-11-19 — Prototype auth flow baru (daftar → bayar)

**Output:** `prototypes/new prototype satuinbox/auth-flow-new-register-subscribe.html` (single file, vanilla JS, tanpa dependency). Prototype lama `auth-flow-prototype.html` tidak diubah.
**Author/PM:** Dany Christian

## Urutan layar (sesuai urutan img dari user)
1. Daftar (email-first, + "Lanjutkan dengan Lincah") → 2. Verifikasi email (left panel slide "Kolaborasi Tim Tanpa Batas.") → 3. Gmail (email verifikasi) → 4. Lengkapi profil (progress 1/2, validasi) → 5. Pilih paket (Ringkasan/Komparasi) → 6. Pilih channel (ex-Add-on) → 7. Pembayaran berhasil (QRIS simulasi).

## Keputusan dari user (turn ini)
- Span-time **1 / 6 / 12 bulan** (menggantikan 1/3/6/Tahunan di img). **6 bln: diskon 1 bulan (bayar 5)**, **12 bln: diskon 2 bulan (bayar 10)** — selaras FR-115 revisi 2026-11-18.
- Teks "Add-on" di halaman add-on diganti **"Pilih channel"** (breadcrumb, judul halaman, judul card channel).

## Asumsi prototype (bukan keputusan PRD)
- Diskon span-time hanya atas harga paket; add-on ditagih per bulan × durasi tanpa diskon. **Perlu konfirmasi PM** (PRD S1:63 hanya menyebut diskon atas harga base).
- Nama paket pakai Flow/Connect/Command mengikuti img (PRD S1 LOCKED Basic/Pro/Business) — mismatch naming, perlu konfirmasi.
- Pricing Flow "1 channel premium gratis", Command semua channel termasuk (tanpa add-on channel), add-on member maks 100, add-on akun maks per jenis (WA Web 10, WA API 10, Widget 20, Email/FB/IG 10) — dari S1 §11.
- Voucher demo: `SATU10` = 10%. PPN 0% (keputusan PM 2026-11-18) → tidak ada baris PPN.

## Verifikasi (headless Chrome CDP)
Flow 7 layar jalan, 0 JS error. Total add-on = Rp1.672.000 (cocok dengan img). 6 bln Flow/Connect/Command = 995.000 / 3.495.000 / 7.495.000; 12 bln = 1.990.000 / 6.990.000 / 14.990.000.

## Update — layar Masuk (login)
- Ditambah layar **Masuk** (img login dari user): "Selamat datang kembali!", Username atau email + Password (tanpa ikon mata, sesuai img), Ingat saya, Lupa password?, Masuk, Lanjutkan dengan Lincah, "Belum punya akun? Daftar sekarang". Link "Masuk" di layar Daftar kini membuka layar ini.
- Perilaku (asumsi prototype): field wajib diisi; username/email case-insensitive + autotrim; salah kredensial → pesan generik "Username/email atau password salah." (tidak membocorkan akun ada/tidak); email belum diverifikasi → pesan + "Kirim ulang link verifikasi" → layar verifikasi; sudah berlangganan → stub dashboard; belum berlangganan → Pilih paket.
- Akun demo: `aktif/aktif1234` (berlangganan), `demo/demo1234` (belum), `belum@verifikasi.id/demo1234` (belum verifikasi). Akun hasil Daftar ikut tersimpan (in-memory); bayar sukses → akun jadi berlangganan.
- Tidak ada rate-limit/lockout, "Ingat saya" hanya checkbox visual, Lupa password di luar cakupan.

## Update — gating (register + subscription) selaras PRD `PRD/Auth/new-auth-flow`
Sumber aturan: P1 (login gates), P2 (register email-first), P4 (subscribe), P5 (gating), S1 §11, design-spec §10.4.

**Gating langkah (tidak bisa loncat lewat URL/devbar; layar terkunci diberi 🔒, switch "Bypass gating (demo)" untuk demo):**
`reg → verify (butuh email terkirim) → profile (butuh email terverifikasi) → biz (butuh profil) → plans (butuh akun jadi) → addon (butuh paket dipilih) → ok (butuh bayar) → dash (butuh paket ACTIVE)`. User yang sudah login tidak bisa membuka layar daftar/masuk.

**Perilaku PRD yang ditambahkan:**
- P2-N3 anti-enumeration: email terdaftar vs belum → UI & toast identik; beda hanya isi email (terdaftar → "akun sudah ada, silakan masuk").
- P2-N4 rate-limit: resend cooldown 60 dtk, maks 5 kirim/jam/email, register maks 5/menit.
- P2-N6/N11 token: terikat email, single-use, hanya link TERBARU valid (link lama ditolak), simulasi kedaluwarsa 48 jam → layar "Verifikasi Email Gagal" (TOKEN_EXPIRED); verifikasi TIDAK auto-login, lanjut ke form profil. Layar loading "Memverifikasi…".
- Password mengikuti StrongPassword PRD (8–128, besar+kecil+angka+simbol) + indikator syarat.
- P2-N8 layar baru "Lengkapi data bisnis": nama perusahaan + jenis usaha (18 kategori + Other → teks wajib). Submit = complete-registration: akun aktif + company, TANPA waiting_approval (D-P2-1) → langsung halaman paket dengan banner never-subscribed (P5-N7).
- P1-R1-3/R1-4 login: lockout 5x gagal/15 menit (password benar tetap ditolak saat locked), email belum verifikasi diblok.
- P5/D-P5-1: owner expired bisa login tapi route-locked ke paket (banner expired); member tenant expired login DIBLOK; banner H-10 + "Perpanjang paket" di dashboard; dashboard terkunci tanpa paket ACTIVE.

**Deviasi dari PRD yang disengaja (perlu keputusan PM):**
1. Username hanya `a-z0-9` (instruksi user) vs PRD P2 §4.2 `^[a-zA-Z0-9_.]+$`.
2. Nama lengkap + nomor WhatsApp di form profil (sesuai img user) vs OQ-P2-2 default "dibuang dari register".
3. Nama paket Flow/Connect/Command (img user) vs LOCKED Basic/Pro/Business.
4. Tidak ada layar "Aktifkan Channel" (P4-N10: WA Web terkunci + 1 channel wajib, AC-16) — img user langsung ke Pilih channel add-on.
5. Pembayaran = modal QRIS simulasi vs PRD widget APIBayar (D-P4-1); tanpa state Pending/Gagal (P4 §3.1).
6. Diskon span-time hanya atas harga paket; add-on tidak didiskon (S1:63 tidak eksplisit).
7. Belum dibuat: Lupa password (P7), KYB/Custom (P6), member invite (P3), reset lockout via timer, MUV disclosure (P4-N12).

Verifikasi: 70 skenario CDP lolos, 0 JS error (`_gate_test` — dihapus setelah run).

## Update — flow Paket Custom (P6 + S2)
Sumber: `P6-custom-mode-kyb.md`, `S2-custom-package.md`, `design-spec-subscription-inapp.md` §5, keputusan PM 2026-11-18 (KYB ditolak = tombol "Hubungi CS", ajukan ulang mandiri ditunda).

**Layar baru (di devbar: Langganan · C1 Hubungi CS · C2 KYB · C3 Status · SuperAdmin):**
- **Langganan** (in-app, owner): hero paket aktif + kartu "Custom mode" (3 langkah: Hubungi CS → KYB → Aktivasi) + badge status. Entry hanya untuk paket ACTIVE (P6-N1). Bila Custom aktif: hero Custom + isi paket (anggota, channel, flag ✓/✕) + info paket lama dibatalkan.
- **C1 Hubungi CS** (D7b): KYB terkunci, tombol WhatsApp/Email CS, "Cek status akses".
- **C2 KYB** (D8): nama legal, jenis usaha, NIB 13 / NPWP 15 / NIK 16 digit (opsional, hanya angka), upload dokumen (PDF/JPG/PNG, maks 5 MB, maks 5 file, tanpa duplikat) — submit butuh dokumen.
- **C3 Status**: Menunggu persetujuan (1–2 hari kerja) / Disetujui (paket disiapkan) / **Ditolak (alasan + Hubungi CS — tidak blank, P6-N9)**.
- **SuperAdmin** (simulasi sisi internal, ditandai INTERNAL): ① buka/tutup `kybUnlocked`, ② setujui/tolak KYB (alasan wajib, tanpa auto-approve), ③ provisioning snapshot (paket dasar, anggota, channel, harga negosiasi, flag Open API / Screenshot / WA API).

**Aturan PRD yang ditegakkan:** KYB terkunci sampai CS buka (P6-N2/N3, tak bisa diakses via URL/devbar) · paket tier TETAP aktif selama proses & saat ditolak (OQ-P6-1/5) · Custom REPLACE paket tier (D-P6-1) · provision ulang = update record yang sama, bukan duplikat (S2 EH-006) · snapshot dari paket dasar & independen antar company (S2 FR-201/204) · tidak ada "ajukan ulang mandiri" (keputusan PM 2026-11-18) · sudah submit/aktif → layar C1/C2 tertutup · kartu Custom di halaman paket tidak bisa dipilih tanpa paket aktif (OQ-P2-3/P4-OQ-5).

**Akun demo baru:** `kyb/kyb12345` (akses KYB dibuka) · `proses/proses123` (menunggu) · `tolak/tolak1234` (ditolak) · `custom/custom1234` (Custom aktif). `aktif` = belum mengajukan.

**Asumsi/deviasi (perlu PM):** nilai flag fitur Custom = Open API, Screenshot, WA API (S2 §9 "TBD"); batas validasi provisioning (1–500 anggota, 1–20 channel) dan upload (5 MB/5 file/PDF-JPG-PNG) bukan dari PRD; owner saat Custom aktif tidak punya tombol "Ganti paket" (hanya lewat CS); layar SuperAdmin disederhanakan dari canvas `b7uvTJ`; tidak ada notifikasi email ke owner saat approve/reject; checklist feature-flag riil (P6-N6/N8 API-key, RBAC custom role P6-N7) tidak disimulasikan.

Verifikasi: 97 skenario CDP (flow Custom + isolasi antar company + regresi) + 70 regresi gating = semua lolos, 0 JS error.

## Update — Halaman "Benefit & add-on" (ex "Pilih channel") + katalog Basic/Pro/Business/Enterprise
Rencana: `.hermes/plans/2026-11-19_110809-benefit-addon-page-redesign.md`. Referensi: 2 img halaman Benefit & add-on + img tabel paket (user 2026-11-19).

**Keputusan user:** PPN tidak dikenakan (config=0) · judul ikut img · tutup add-on = perubahan hilang + notice · nama paket **Basic / Pro / Business, Enterprise = Custom** (menggantikan Flow/Connect/Command di SELURUH prototype) · channel rule ikut img + PRD · **Basic tidak bisa beli WA API (di-hold; bisa dibuka lewat config `basicWapiAddon`)** · kuota channel gratis **opsional** dengan 2 kasus peringatan.

**Perilaku baru**
- Kartu paket (biru) memuat "Pilih channel aktif Anda": WA Web `Otomatis aktif`, WA API `Benefit Paket Pro` (terkunci); kuota pilihan gratis **Basic 1 / Pro 2 / Business 0**; penghitung `n/N dipilih`; label Opsional; kuota penuh → sisa baris nonaktif.
- 3 add-on collapsible (+/−): member (stepper = total, min = kuota paket, maks kuota+100), channel (Rp300rb; pilihan gratis terkunci `Benefit pilihan`), akun channel (stepper total; bawaan WA Web Basic 1 / Pro & Business 3; badge `Upgrade +N` = jumlah tambahan sebenarnya). Notice "Jika bagian ini ditutup, perubahan … hilang" + toast; menutup = reset bagian itu dan baris ringkasan hilang.
- Ringkasan: PPN dari `CFG.ppnRate` (=0 → baris PPN tidak tampil; diuji 0,11 → total = DPP + PPN). Urutan: harga − diskon durasi + add-on → voucher → PPN.
- **Kasus 1 (pilih channel gratis):** klik "Lanjut ke pembayaran" → kotak peringatan amber di atas tombol (channel yang dipilih sudah ditentukan & tidak bisa diubah); tombol jadi "Lanjutkan"; klik lagi → QRIS. **Kasus 2 (tidak pilih):** peringatan "channel gratis dapat dipilih nanti di halaman Langganan"; tombol "Lanjutkan". Mengubah pilihan membatalkan peringatan. Business tanpa peringatan.
- **Halaman Langganan:** kartu "Channel aktif" + badge sisa kuota; sisa kuota gratis bisa dipilih belakangan lalu **terkunci** setelah Simpan.
- Halaman paket & Komparasi memakai teks dari img tabel paket (MUV 300/500/1.000, kelebihan Rp 200.000/1000 MUV, "Semua benefit Basic/Pro, plus:").

**Deviasi/konflik untuk PM** (prototype ikut img/keputusan user, PRD berbeda):
1. **Kelebihan MUV:** img = Rp 200.000/1000 MUV (= Rp200/visitor); PRD S1 FR-111 = Rp 300/visitor (= Rp300.000/1000).
2. **Kuota channel gratis Pro = 2 (total maks 4)** sesuai img; PRD S1 §11.2/AC-16 menulis "WA Web + 1 channel" untuk semua tier dan mewajibkan memilih — di sini opsional (keputusan user).
3. WA API di Basic: S1 FR-113 mencantumkan sebagai add-on, S1 §2 menyatakan ❌ → di-hold sesuai keputusan user.
4. Peringatan "tidak bisa diubah" + pemilihan belakangan di Langganan = perilaku baru yang belum ada di PRD (P4-N10 / S1 §11 perlu patch).
5. PPN: img menampilkan 11%, keputusan PM 2026-11-18 = tarif config 0% → ikut keputusan.
6. Angka img (PPN 150.000 / total 973.000 / `Upgrade +2` pada IG) tidak konsisten secara hitungan → tidak ditiru.

Verifikasi: 92 skenario baru + 70 gating + 97 Custom = 259 skenario CDP lolos, 0 JS error.

## Update — Konfirmasi PM + patch PRD (Brief v1.2)
**Keputusan PM:** (1) MUV overage = **Rp 200.000 / 1000 MUV**; (2) kuota channel premium gratis **Basic 1 / Pro 2 / Business semua channel premium terbuka**; (3) **patch PRD**; (4) PPN = 0 (config).

**Prototype:** sudah sesuai poin 1, 2, dan 4 dari turn sebelumnya (tabel paket memuat "Rp 200.000 / 1000 MUV", kuota Basic 1 / Pro 2 / Business otomatis, `CFG.ppnRate=0`). Tidak ada perubahan kode di turn ini.

**PRD ter-patch (Phase 0 governed — brief dinaikkan, bukan dilewati):**
- Brief `subscription-muv-addon-spantime-change-intake-brief.md` **v1.1 → v1.2** (v1.1 diarsipkan di `Assessments/audit/subscription/versions/`); changelog + OQ-13/14/15.
- **S1 v0.4:** FR-116 (kuota gratis per tier), FR-117 (terkunci, server-side), FR-119 (peringatan sebelum bayar), AC-16 direvisi, AC-24..28, OQ-13/14/15, §11.2 ditulis ulang jadi halaman **Benefit & add-on**, A4 ditutup, tabel §2 + §5 data, **fix sisa "12 bln = bayar 11" → 10**.
- **P4 v0.3:** P4-N10 direvisi (1 halaman), + P4-N13/N14, diagram §3 + §3.2, AC 8/11/12.
- **Induk v0.3, S4 v0.3, S6 v0.3, design-spec auth v1.3 (§5.4/5.5 diberi banner SUPERSEDED), design-spec in-app v1.4 (+§12.2 kartu Channel aktif), index v0.3, MASTER, diagram master (md+html), test-plan v0.3 (+P4-N13/14, S1-FREE-1..3), traceability matrix v0.2** — MUV Rp 300 → Rp 200/visitor di seluruh dokumen.
- Backup pra-patch: `.hermes/cache/scratch/_prd_bak/`. Semua file tetap CRLF utuh.

**Belum di-patch / perlu keputusan:**
1. **OQ-13 (money):** "Rp 200.000/1000 MUV" diasumsikan **linear Rp 200/visitor**. Kalau penagihan per blok 1000 (dibulatkan ke atas), AC-8 berubah (520 vs kuota 500 → Rp 4.000 vs Rp 200.000).
2. **OQ-15:** kuota gratis yang tak pernah dipilih — hangus saat renewal atau tetap ada? (asumsi: tetap ada).
3. **Tidak disentuh:** canvas `auth.pen` (`I7PVC`/`pjtSY` kini superseded), TRD di `Assessments/question/trd-new-auth-flow/` (masih Rp 300/visitor + "WA Web + 1"), spec Playwright `auth-new/p4-*.spec.js` (judul `test.fixme` P4-N12 masih Rp300), `Assessments/audit/subscription/2026-11-04-*` (histori, sengaja tidak diubah).
4. Gate A / Requirement Package Freeze belum dijalankan — dokumen tetap **Draft PRE-FREEZE**.

## Update — Halaman pertama setelah login + banner "paket akan berakhir" + layar Perpanjang
**Pertanyaan PM:** dashboard pertama masuk ke Conversation atau Subscription?
**Jawaban (bukti kode + PRD):**
- **Paket ACTIVE (termasuk H-10 s.d. H-0 dan masa grace):** masuk **Conversation › Your inbox**. FE `apps/omnichannel/proxy.ts` `defaultHomePagePath` = `/{locale}/conversation/your-inbox`; role **Sales** → `/contacts` (`salesHomePagePath`). Banner H-10 hanya penanda, fitur tidak terkunci (P5-N6, design-spec §7.1 "dalam app, layar Conversation normal").
- **Tidak ACTIVE** (never-subscribed / expired): **`/subscription`** — semua route diblok kecuali `/subscription` + logout (P5-N1/N7, D-P5-1). Catatan: `proxy.ts` saat ini **belum** punya `handleSubscription` (P5-N1 masih net-new), jadi di FE as-built semua akun masuk Conversation.
- **Member saat tenant expired:** diblok login (D-P5-1).

**Prototype (`auth-flow-new-register-subscribe.html`):**
- Layar `dash` kini **shell Conversation** (rail + "Your inbox" + empty state), bukan kartu "Berhasil masuk"; label devbar "Dashboard" → "Conversation".
- **Banner H-10** meniru gambar PM (krem `#FBF3E2`, border atas/bawah putus-putus biru, ikon segitiga, judul + subteks bertumpuk, tombol cokelat `#A64B00`). Tampil bila ACTIVE dan sisa ≤10 hari (juga "berakhir hari ini"); tampil di Conversation dan Langganan. Panel simulasi sisa hari (30/11/10/7/3/1/0) di pojok kanan bawah.
- **Layar Perpanjang** (`renew`, CTA banner): paket sama, durasi 1/6/12 (bayar 1/5/10), add-on recurring ikut (tanpa diskon durasi), masa aktif baru = **ujung masa aktif + durasi** (sisa tidak hangus; expired → dari hari ini), PPN = config 0, QRIS → sukses "berhasil diperpanjang" + baris "Masa aktif sampai". Custom diblok (lewat CS), never-subscribed diblok.
- Tombol Langganan "Ganti / perpanjang paket" → "Perpanjang / ganti paket" (ke Perpanjang).

**Asumsi/perlu keputusan PM:** (1) perpanjang **stack** di ujung masa aktif (bukan reset) — PRD belum eksplisit (OQ-11 terkait); (2) perpanjang = durasi 1/6/12 dengan diskon yang sama seperti subscribe pertama (S1 FR-115 "berlaku subscribe + renewal"); (3) 1 bulan = 30 hari hanya untuk simulasi; (4) banner **grace** ("lewat jatuh tempo, bayar dalam N hari", OQ-P5-2) belum dibuat; (5) PRD belum punya layar "Perpanjang" — selama ini CTA banner D6 hanya menunjuk ke D5.
Verifikasi: 68 skenario baru; regresi 70 gating + 97 Custom + 92 Benefit (angka devbar 15→16 diperbarui di tes).

## Update — Grace 14 hari, lock pasca-grace, patch PRD (Brief v1.3)
**Pertanyaan PM:** "ketika masa tenggang habis user bisa login tapi forced ke pilih/perpanjang paket — udh kaya gitu?"
**Jawaban jujur:** untuk akun yang sudah expired (`kadaluarsa`) SUDAH. Untuk **masa tenggang yang habis dengan sendirinya BELUM** — dibuktikan dua probe: (1) akun `active` dengan lewat 20 hari login → masuk Conversation (salah); (2) sesi berjalan, grace lewat → tetap di Conversation (salah). Penyebab: status `expired` hanya di-set manual oleh panel simulasi, tidak diturunkan dari tanggal. **Diperbaiki:** `settle()` (grace habis → `expired`) dipanggil saat **login** dan **setiap navigasi** (`go`), jadi berlaku juga untuk sesi berjalan; simulator memakai jalur yang sama. Halaman paket terkunci kini ber-banner "Masa tenggang berakhir" + tombol **Perpanjang paket**; Conversation/Langganan terkunci; Perpanjang tetap terbuka.

**PRD ter-patch (Brief v1.2 → v1.3, v1.2 diarsipkan):** P5 v0.2 (P5-N13 banner masa tenggang, P5-N14 pasca-grace login + force, R5-1, OQ-P5-2 closed, AC 11-13) · S3 v0.2 (FR-309 grace 14 config, FR-310 perpanjang, AC-7..9, A-8 direvisi, A-11..13) · P4 v0.4 (P4-N15 + §3.3 flow Perpanjang) · induk v0.4 · design-spec auth v1.4 (D6b banner grace, D7 pasca-grace, A-8 locked) · in-app v1.5 (§7 timeline, §14 Perpanjang) · index v0.4 · test-plan v0.4 (+P5-N13/14, P4-N15, S3-GRACE-1/2). OQ baru: OQ-16 (perpanjang menumpuk), OQ-17 (hari grace gratis), OQ-18 (suspended vs EXPIRED).

**Konflik angka grace:** BE `SUBSCRIPTION_GRACE_PERIOD_DAYS=10` (`subscription.constant.ts:70,103`) + P5/design-spec = 10; S3 = "+7, suspend +14". Keputusan PM = **14**. Perlu ubah konstanta BE + jadwal expiry/reminder (belum dikerjakan; PRD menandai sebagai dampak BE).

**Tidak ter-patch:** `test-plan/02-traceability-matrix.md` — file ini kondisinya tidak cocok dengan patch saya sebelumnya: header berbunyi "GENERATED… edit via generator", baris P4-N13/N14 + S1-FREE yang saya tambah manual tidak ada, dan masih memuat "Rp300/visitor" (dugaan: file ditimpa proses lain; belum saya pastikan). Tidak diedit tangan; perlu regenerate dari catalog `01-test-case-and-automation-plan.md` (generator tidak ditemukan di repo). Juga belum: TRD, canvas `auth.pen`, spec Playwright, konstanta BE.
Verifikasi: 65 skenario grace; regresi 68 Perpanjang + 70 gating + 97 Custom + 92 Benefit lolos, 0 JS error.

## Update — Pemindahan lokasi prototype (permintaan PM)
Prototype auth flow baru **dipindah** ke `prototypes/new prototype satuinbox/auth-flow-new-register-subscribe.html` (sebelumnya `prototypes/`). Disalin dulu lalu diverifikasi identik (`cmp`) sebelum file lama dihapus; file belum ter-track git, jadi tidak ada riwayat yang terpengaruh. Isi file tidak berubah.
- Folder tujuan kini berisi **dua file** (`inbox-room-misdelivery-clone.html` tidak disentuh). Memori lama mencatat folder ini khusus satu prototype — kini sudah tidak berlaku.
- Path diperbarui di: summary ini, `.hermes/plans/2026-11-19_110809-benefit-addon-page-redesign.md`, dan `Memory/system/MEMORY.md` baris 35 (perubahan Memory, dilaporkan ke PM).
- Skrip uji di scratch diarahkan ke path baru; regresi dijalankan ulang dari lokasi baru.
- Prototype lama `prototypes/auth-flow-prototype.html` tidak diubah.

## Update — Grace 14 hari di BE, spec Playwright, canvas auth.pen, matriks, cacat visual
**BE (belum di-commit, 7 file, 18 baris, CRLF utuh):** `SUBSCRIPTION_GRACE_PERIOD_DAYS` 10→14 (`payment-service/.../subscription.constant.ts`); `REMINDER_DEFAULTS.GRACE_PERIOD_DAYS` dan `payment.service.ts` kini memakai konstanta itu (sebelumnya literal 10 lokal); jadwal reminder `DAYS_9_MS`→`DAYS_13_MS` (D+13), `RESTRICTED` `DAYS_10_MS`→`DAYS_14_MS` (D+14); nama enum `GRACE_DAY_9` dipertahankan karena nilainya tersimpan di DB; komentar enum/ses.service/processor diperbarui. Subjek email EN grace-day-3 "7 Days Until…" → "11 Days Until…" (D+3 dari grace 14 hari = sisa 11; tiap hari punya konstanta sendiri, jadi koreksi ini benar — klaim awal "template dipakai bersama" keliru).
Verifikasi: `tsc --noEmit` lolos (payment + notification); `reminder.service.spec` 14/14. payment-service 38/40 — `payment.service.spec` & `payment.controller.spec` GAGAL (DI `SubscriptionService`), **identik pada kode asli** (di-stash lalu dijalankan ulang) → bukan dari patch ini. Tidak ada tes BE yang mengunci angka grace → 14 hari belum teruji oleh tes apa pun. Dampak belum dicek: data reminder yang sudah terjadwal di queue (job lama D+9/D+10 tidak otomatis bergeser).

**Spec Playwright** (`sixV2Automation/.../auth-new/p4-*.spec.js`, `p5-*.spec.js`; LF): +P4-N13/14/15, S1-FREE-1/2/3, P5-N13/14, S3-GRACE-1/2; judul P4-N10, P4-N12, S1-MUV-1, S1-ADD-1, P5-N6, R5-1 diperbarui. Semua `test.fixme` (tidak ada hasil run dikarang). `node --check` OK, `playwright --list` mengenali 53 test.

**Canvas `Documents/auth.pen`** (tersimpan di disk, dicek 22:00): 35 teks diganti (Basic/Pro/Business, "Rp 200.000 / 1000 MUV", "bayar 10"); D7 → "Masa tenggang berakhir" + tombol "Perpanjang paket Pro"; frame baru D6b (banner grace merah; tanggal contoh "26 Nov 2026" adalah contoh rekaan), D4b-1 & D4b-2 (Benefit & add-on dengan dua peringatan); `I7PVC` dan `pjtSY` diberi catatan SUPERSEDED. 0 masalah layout pada frame yang disentuh; sisa "Rp 300 / visitor"=0, "Paket Connect"=0. Verifikasi visual via vision LEMAH (satu render kosong, satu analisis berhalusinasi teks) → PM perlu melihat D4b langsung.

**Matriks traceability `02-…matrix.md` v0.2→v0.3:** generator tidak ditemukan di repo; di-patch langsung di tabel (LF dipertahankan). +10 baris (P4-N13/14/15, S1-FREE-1/2/3, P5-N13/14, S3-GRACE-1/2), 6 baris direvisi, ringkasan kelas dihitung ulang dari tabel (total 137→147). Semua ID spec ada di matriks.

**Cacat visual prototype:** avatar rail tidak terpotong; panel simulasi tidak menimpa teks/tombol (`--dbh` dari tinggi devbar, rail/list/main scroll internal). 4 ukuran layar.
**Regresi akhir (prototype di lokasi baru):** grace 65, Perpanjang 68, gating 70, Custom 97, Benefit 92, visual 12 — semua lolos, 0 JS error.

## Update — Hubungkan akun channel setelah bayar (permintaan PM)
**Permintaan:** user baru, setelah bayar berhasil → diarahkan ke halaman Langganan untuk menghubungkan akun channel yang dipilih. Bila belum dihubungkan lalu login ulang → tetap Conversation, dengan opsi di Conversation yang langsung membuka Langganan.
**Temuan:** konsep "akun channel terhubung" belum ada di prototype maupun PRD (grep hubungkan/konek kosong) → ini perilaku BARU, PRD belum di-patch (menunggu keputusan PM).
**Prototype:** `CUR.conn` = daftar channel yang sudah terhubung; channel aktif = otomatis paket + pilihan gratis + add-on. (1) Layar sukses bayar: tombol utama "Hubungkan akun channel" → Langganan, tombol "Nanti saja — ke Conversation", catatan langkah berikutnya. (2) Langganan: kartu paling atas "Satu langkah lagi: hubungkan akun channel" (n/N terhubung, progress, per channel Hubungkan → modal; WA Web pakai QR). (3) Conversation: banner biru "Hubungkan akun channel Anda — n dari N channel terhubung" + tombol langsung ke Langganan, hilang saat semua terhubung; login ulang tidak memaksa ke Langganan. Tidak berlaku untuk Perpanjang, Custom, atau member. Akun demo baru: `belumkonek`/`belumkonek1`. Akun seed lama dianggap sudah terhubung.
**Bug ditemukan lewat regresi & diperbaiki:** akun expired yang bayar perpanjang sempat dianggap "belum terhubung" (seed hanya untuk status active) → seed kini mencakup expired.
**Tes:** `_conn_test.py` 50 skenario (alur baru, modal, login ulang, Basic/Pro/Business, banner ganda dengan H-7, Custom/member/grace, perpanjang tidak mereset koneksi). Tes gating diubah (setelah bayar kini ke Langganan, bukan dashboard). Regresi: conn 50, grace 65, Perpanjang 68, gating 71, Custom 97, Benefit 92, visual 12 — lolos, 0 JS error.
**Belum:** patch PRD (P4/P5/design-spec/test-plan/Playwright/canvas), dan asumsi di bawah belum dikonfirmasi PM.
