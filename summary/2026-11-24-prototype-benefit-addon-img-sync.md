# 2026-11-24 — Sync prototype Benefit & add-on ke mock checkout (2 gambar)

**Tipe:** Prototype / UI Mockup update (read-check sebelumnya = mapping requirement, lihat sesi sebelumnya)
**File:** `prototypes/new prototype satuinbox/auth-flow-new-register-subscribe.html`
**Sumber:** 2 screenshot mock checkout "Benefit & add-on" (state 0/2 dipilih + state 2/2 dipilih dengan add-on terisi)

## Perubahan yang diterapkan

1. **Picker bonus**: judul "Pilih channel aktif Anda" → **"Pilih channel bonus Anda"**; helper = "Pilih hingga N channel sekarang, atau lewati dan klaim kapan saja di pengaturan akun."; counter `n/N dipilih` tetap.
2. **Gate add-on channel (BARU, sesuai mock — belum ada di PRD)**: toggle "+" Add-on channel **terkunci (disabled)** + note "Pilih semua channel bonus Anda terlebih dahulu sebelum menambahkan add-on channel." sampai semua kuota bonus terpakai. `sanitize()` me-reset pilihan beli + menutup kartu bila kuota bonus belum penuh.
3. **Tag "Bonus terpilih"** (green) untuk channel hasil pilihan bonus di daftar Add-on channel (menggantikan "Benefit pilihan").
4. **Rangkuman Biaya**: label "Paket Pro (1 bulan)"; baris **Member / Channel / Akun channel selalu tampil** (Rp0 + sub "Tidak ada perubahan"); baris **PPN 11%**; baris **Diskon (merah)** = voucher % setelah PPN (urutan sesuai mock img-1: Paket → add-on → PPN → Diskon → Total).
5. **PPN**: `CFG.ppnRate` 0 → **0.11** (sesuai mock). ⚠ PRD S1/S6 (FR-605) masih bilang PPN = config global **0%** → baris PPN tidak tampil. Mock vs PRD belum selaras — perlu keputusan PM.
6. **Voucher UX (BARU, gap yang ditemukan sebelumnya)**: sukses = box hijau **"Voucher valid — Kode voucher dapat digunakan dan anda akan memperoleh potongan harga sebesar 10%"**; gagal/empty = box merah.
7. **Warning klik "Lanjut ke pembayaran"**: copy baru — "Channel bonus … **tidak dapat diubah secara manual** setelah disimpan. Hubungi **Satuinbox support** untuk melakukan perubahan." (mock: ubah via Support, bukan self-service). Tombol → "Lanjutkan" (tetap).

## Catatan angka (mock tidak konsisten → prototype pakai math live)

Mock menampilkan Total Rp973.000 dengan PPN Rp150.000 dan Diskon −Rp49.342 yang **tidak nyambung** dengan line items-nya (699k+300k+75k ≠ 973k; 11%×699k ≠ 150k). Prototype menghitung live & konsisten: subtotal − voucher → PPN 11% → total (contoh state img-2: sub 1.074.000, diskon 107.400, PPN 106.326, total 1.072.926).

## Deviasi vs PRD (diputuskan lewat mock, perlu dicatat ke PRD bila final)

| Item | Mock (dipakai di prototype) | PRD saat ini |
|---|---|---|
| PPN | 11% tampil | config global 0%, baris tidak tampil (S1 §11.2, S6 FR-605) |
| Gate add-on channel | wajib pilih semua bonus dulu | tidak ada aturan urutan (S1 §11.1 hanya "yang masuk kuota gratis tidak bisa dibeli lagi") |
| Ubah pilihan bonus | via Support | terkunci permanen, server-side (FR-117) |
| Voucher UI | field + Cek kode + state valid/invalid | hanya "− voucher" di formula (S1 §11.2) |

## Verifikasi

- `node --check` sintaks JS: OK.
- Headless Chrome CDP (2 state, screenshot → vision check): state 0/2 (gate terkunci + note tampil) ✓, state 2/2 (badge "Bonus terpilih", subtotal Rp300.000/Rp75.000, box "Voucher valid", warning Support, tombol "Lanjutkan") ✓, math live konsisten ✓. Probe dibersihkan.

## Revisi lanjutan (mock img-3, 2026-11-24 siang) — "section yang belum dibuat"

Diff detail mock img-3 vs render menemukan **notice permanen di bawah tombol bayar belum dibuat**. Diterapkan:

1. **Notice permanen** (krem + segitiga oranye, tepat DI BAWAH "Lanjut ke pembayaran"): "Pilihan channel bonus tidak dapat diubah secara mandiri setelah disimpan. Hubungi tim Support jika ingin melakukan perubahan." Tampil otomatis saat ≥1 channel bonus terpilih (mock img-1 0/2: tanpa notice).
2. **Alur konfirmasi 2-klik ("Lanjutkan") DIHAPUS** — mock img-2/3: tombol tetap "Lanjut ke pembayaran" dengan notice persisten (deviasi dari PRD FR-119; tombol langsung buka widget bayar).
3. Parity kecil: label "Subtotal / bulan" → **"Subtotal"** (3 kartu add-on); baris "Durasi 1 bulan" di hero hanya tampil bila durasi > 1 bulan (mock 1-bulan tanpa baris ini).
4. Copy notice pakai "tim Support" (bukan "Satuinbox support") sesuai verbatim mock.

**Verifikasi revisi:** JS OK; CDP state 2/2 → notice BELOW button ✓ copy persis ✓ subtotals "Subtotal Rp0 / Rp300.000 / Rp75.000" ✓; state 0/2 → notice absen ✓ channel terkunci ✓; side-by-side vs mock (vision diff): voucher block ✓, notice ✓, sisa delta hanya subtext "3 × Rp25.000" di baris Akun channel (mock tanpa subtext) + angka mock yang tetap tidak konsisten. Probe dibersihkan.

⚠ Patch tool sempat fuzzy-match salah di 3 edit label subtotal (baris `cb+=` sempat rusak) — sudah diperbaiki dan diverifikasi via render ulang; kalau edit serupa di masa depan, cek diff sebelum lanjut.

## Revisi lanjutan (mock "Langganan dan Billing", 2026-11-24 siang) — screen s-sub

Mock baru = halaman **Settings › Subscriptions › Billing** (in-app pasca-subscribe, PRD `design-spec-subscription-inapp.md` §12) → screen `s-sub` prototype di-rebuild total:

1. **Layout 3 kolom**: app icon rail (badge 50+/9+) + sidebar Settings (Organization / Inbox / Channels / Subscriptions › **Billing** aktif / Developer — item = stub toast) + konten "Langganan dan Billing" + tombol Satuinbox support.
2. **Row A**: kartu paket biru ("Paket aktif saat ini", nama+harga, progress bar "N hari tersisa" (dinamis dari state), toggle "Perpanjang otomatis" (default OFF sesuai mock), "↑ Upgrade paket" → halaman pilih paket) · **Saldo token** (132.000.000 token / kuota bulanan 400.000 / estimasi >12 bulan / "+ Top up token" → toast) · **Fitur tambahan** (Riwayat-invoice → toast; Add-on → toast FR-118 belum ada; Kelola langganan → halaman Perpanjang).
3. **Row B "Kapasitas & Penggunaan Kuota"**: Member 2/3 seat · Channel terhubung N/M slot (dinamis dari state) · WhatsApp Web 2/3 akun · Total broadcast 1.240 pesan — tiap kartu "+" → toast add-on.
4. **Row C**: **Channel Terhubung** (accordion per channel — expand/collapse interaktif; akun +62 812-3456-7890 ×2 untuk WA Web (demo), tombol hapus/edit/**Disconnect**, "Tambah akun" → modal QR connect existing) · **Pemakaian Broadcast** (WA Web 29 pesan/Rp2.900, WA API 9 pesan/Rp900, @Rp100/pesan + info "biaya dipotong otomatis dari saldo token" + link skema tarif).
5. **Section PRD yang TIDAK tercakup mock tetap dipertahankan di bawah**: connCard pasca-bayar, kartu "Channel aktif" (pilih sisa bonus, AC-27), section Custom mode (P6), catatan Custom.

**Verifikasi**: `node --check` OK; CDP render state mock (Pro, 14 hari, 3/4 slot): stats "2 / 3 seat · 3 / 4 slot · 2 / 3 akun · 1.240 pesan" ✓, accordion ✓, side-by-side semua blok PRESENT; bug ditemukan & diperbaiki: tombol "Top up token" ke-render full-width (kelas `.btn` width:100%) → sudah compact bottom-right. Probe dibersihkan.

**Konflik mock vs PRD (perlu keputusan PM):**
| Item | Mock | PRD saat ini |
|---|---|---|
| Nama paket | "Connect" (nama LAMA, sudah deprecated) | LOCKED **Pro** Rp 699.000 (prototype pakai "Pro") |
| Token | kuota bulanan 400.000 token + broadcast dipotong dari saldo token | wallet top-up 1:1 (A-9); kuota **MUV** 500/bln (Pro), bukan token; broadcast Rp 100/pesan = entity terpisah |
| Broadcast WA API | Rp100/pesan | "tanpa upscale fee (harga Meta)" |
| Perpanjang otomatis | toggle on/off | auto-renewal ada di regresi S3/S4, aturan toggle belum dispesifikasi |
| Add-on in-app | tombol "+" (member/channel/akun) | FR-118 Add-on Management — belum dibangun di prototype (toast) |

Catatan mock: sidebar menampilkan "SLAs" 2× (glitch) — prototype tampilkan 1×; row channel "Widget" di mock vs "Live Chat Widget" di checkout mock (prototype pakai "Live Chat Widget").

## Revisi alur channel (2026-11-24 sore) — 3 section → 1 + notice submit 2 kasus

Keputusan user (5 poin): (1) pilih bonus di step 7 → Langganan langsung aktif sesuai pilihan; (2) tidak pilih → Langganan masih ada opsi pilih; (3) submit setelah pilih → notice "tidak bisa diubah nantinya"; (4) submit tanpa pilih → notice "belum dipilih, bisa pilih nanti di Langganan"; (5) Langganan: section channel jadi picker dulu → setelah Save jadi saran create/connect akun. **Complaint: 3 section channel di Langganan harusnya 1.**

Diterapkan:

1. **Step 7 (Benefit & add-on)**: alur konfirmasi 2-klik (FR-119 kasus 1 & 2) — klik "Lanjut ke pembayaran" → notice sesuai kasus di atas tombol + tombol jadi **"Lanjutkan"** (klik ke-2 = bayar); ubah pilihan membatalkan notice. Notice permanen mock (di bawah tombol, kasus terpilih) tetap ada.
2. **Langganan: SATU section "Channel Terhubung"** (menggantikan connCard "Hubungkan akun channel" + chanCard "Channel aktif" + accordion — ketiganya dihapus/di-merge; dead code dibersihkan):
   - **Mode PICK** (`chan.left > 0`): picker channel bonus (baris terkunci Otomatis aktif/Benefit Paket/Add-on + checkbox sisa kuota) + warning "tidak bisa diubah setelah disimpan" + **"Simpan pilihan (n/left)"**.
   - **Mode CONNECT** (setelah Save / sudah terpilih dari checkout): accordion channel + badge (Otomatis aktif / Benefit Paket Pro / **Benefit pilihan** / Add-on) + baris akun (Disconnect/hapus/edit) + saran **"Hubungkan akun"** untuk channel tanpa akun (auto-expand) + "Tambah akun" → modal QR connect.
   - Simpan pilihan → toast "Channel gratis tersimpan dan tidak dapat diubah" → section berubah ke mode CONNECT (bullet 5).

**Verifikasi** (CDP, 6 skenario): A submit-setelah-pilih → notice kasus 1 + "Lanjutkan" + modal bayar ✓ · B submit-tanpa-pilih → notice kasus 2 ✓ · C ubah pilihan = notice batal ✓ · D left=2 → hanya 1 section "Channel Terhubung" mode picker ✓ · E pilih 2 + Save → state `{free:[widget,instagram],left:0}` + mode connect dengan saran "Hubungkan akun" ✓ · F pilih di checkout (left=0) → langsung mode connect, tag "Benefit pilihan" ✓. Sisa di halaman hanya 1 kartu channel (stat "Channel terhubung" di Kapasitas = widget, bukan section). Probe dibersihkan.

**Scope (konfirmasi user):** merge 3→1 section KHUSUS halaman Langganan — step 7 (Benefit & add-on) tetap dengan blok terpisah: "Pilih channel bonus Anda" + Add-on member / channel / akun channel + "Rangkuman Biaya".

## Koreksi model WA API (2026-11-24 sore) — bukan auto-benefit Pro

Keputusan user: **WhatsApp Business API BUKAN otomatis "Benefit Paket Pro"** — tapi **tersedia mulai paket Pro sebagai pilihan bonus channel yang bebas dipilih user** (dan tetap bisa dibeli add-on bila tidak dipilih gratis). Basic tetap on hold ("Tidak/ Belum tersedia untuk Basic"); Business tetap semua auto.

Diterapkan di prototype:
1. `PLANS.pro.auto` = `['wa_web']` saja (WA API keluar dari auto-benefit).
2. `PICKABLE` += `wa_api` + helper `bonusPickable(id,plan)` (WA API diblokir untuk Basic, kecuali flag `basicWapiAddon`).
3. Picker step 7 & picker Langganan: WA API = checkbox biasa (bisa dipilih sebagai bonus). Tag "Benefit Paket Pro" hilang (0 kemunculan); Business auto rows pakai "Benefit Paket Business".
4. Add-on channel step 7: WA API tidak terpilih → bisa dibeli Rp 300k; terpilih → "Bonus terpilih".

**Verifikasi** (CDP 5 state): Pro pickbox = WA Web lock "Otomatis aktif" + 5 checkbox (WA API termasuk), tag "Benefit Paket Pro" = 0 ✓ · pilih WA API+Widget → keduanya "Bonus terpilih", activeIds `[wa_web,wa_api,widget]`, counter 2/2 ✓ · Basic → WA API DIS "Tidak tersedia di Basic" ✓ · Business → semua lock "Benefit Paket Business" ✓ · Langganan picker → WA API bisa dipilih ✓.

⚠ **PRD belum selaras (perlu update bila final):** `S1-package-catalog.md` FR-116 masih "Pro: WA API otomatis aktif (benefit)" dan `design-spec-subscription-design-spec.md` §5.3 baris Pro masih "+2 channel premium gratis pilihan" dengan WA API sebagai benefit — keduanya harus direvisi jadi "WA API tersedia mulai Pro sebagai pilihan bonus channel / add-on (bukan auto-aktif)". Mock checkout (tag "Benefit Paket Pro" di baris WA API) juga sudah tidak berlaku.

## Rangkuman Biaya: baris Rp0 disembunyikan + PPN default 0 (2026-11-24 malam)

Keputusan user: (1) baris ringkasan bernilai Rp0 **tidak ditampilkan**; (2) **PPN = config aktif/tidak, default 0** → baris PPN tidak tampil (sesuai S1 FR-605 — konflik mock-vs-PRD sebelumnya RESOLVED ke arah PRD).

- Member / Channel / Akun channel hanya tampil bila nilainya > 0 (dengan sub jumlah × harga).
- `CFG.ppnRate` default `0`; bila config diaktifkan (mis. 0.11) baris "PPN n%" muncul otomatis (juga berlaku di halaman Perpanjang).
- **Verifikasi** (CDP): tanpa add-on → ringkasan hanya "Paket Pro (1 bulan)" + Total ✓ · dengan add-on → baris Channel/Akun channel muncul, Member (0) tetap hilang ✓ · `ppnRate=0.11` → baris "PPN 11%" muncul ✓.

## Kartu "pilih paket" disinkronkan ke mock (2026-11-24 malam)

Teks kartu harga (Ringkasan) kini verbatim mock `dashboard_20261124_192812`:
- **Basic**: + bullet "2 team member" (baru); urutan premium "(Widget / Instagram DM / Email / Facebook Messenger)"; "Akses penuh modul Omnichannel / Ticketing & Sales / Statistic & Export data" (sebelumnya "Full access"/"Free access"); "Broadcast via WhatsApp Web — Rp100 per broadcast"; fn "*Add-on per member mulai Rp99.000/bulan".
- **Pro**: "+1 team member gratis (total 3)"; heading "Semua yang ada di Basic, plus:"; fn "*Add-on per member mulai Rp149.000/bulan".
- **Business**: "+2 team member gratis (total 5)"; "Akses penuh ke semua channel Satuinbox (Widget, Instagram DM, Facebook Messenger, WhatsApp API)" (Email dihapus dari list, sesuai mock); "Akses penuh Open API dan webhook"; "Fitur premium, screenshot (kirim ke app internal)"; tagline "...bisnis yang lebih kompleks"; heading "Semua yang ada di Pro, plus:"; fn "*Add-on per member mulai Rp199.000/bulan".
- **Bullet MUV dihapus dari kartu** (mock tidak memuatnya).

**Adaptasi sadar vs mock (perlu konfirmasi user):**
| Item | Mock | Prototype | Alasan |
|---|---|---|---|
| Heading Pro/Business | "Semua yang ada di Flow / Connect, plus:" | "…di Basic / Pro, plus:" | Flow/Connect = nama lama deprecated (naming lock) |
| Bullet broadcast Pro | "Broadcast via WhatsApp Web tanpa upscale fee (harga meta)" | "…WhatsApp **API**…" | "harga meta" = pricing WA API; "Web" diduga typo (kontradiksi dgn bullet Basic Rp100/broadcast) |
| Jumlah kartu | 3 (tanpa Enterprise) | 4 (+ Enterprise "Hubungi Sales") | PRD FR-101/AC-1: katalog = Basic/Pro/Business **+ Custom**; jalur Custom tetap butuh entry |
| Bullet MUV (P4-N12) | tidak ada | dihapus | samakan mock — ⚠ P4-N12 mewajibkan disclosure MUV di D4/D5; bila harus tampil, tinggal tambah lagi |

**Verifikasi** (CDP dump kartu): semua bullet/heading/fn/tagline Basic/Pro/Business = identik mock ✓.

## Kuota bonus Pro 2→4 + add-on channel disabled utk Business (2026-11-24 malam)

1. **Pro: kuota channel bonus = 4** (sebelumnya 2, keputusan user) — `PLANS.pro.picks:4`; counter "n/4 dipilih", helper "Pilih hingga 4 channel", gate add-on channel, dan kuota picker Langganan ikut otomatis. Verifikasi: klik 1→4 = 1/4…4/4, klik ke-5 ditolak, gate terbuka di 4/4 ✓. **⚠ Kuota slot belum selaras:** WA Web (auto) + 4 picks = 5 channel aktif vs "total maks 4" (bullet harga, FR-102, stat "N/4 slot") — menunggu keputusan user: kuota jadi 5 / WA Web tak dihitung / picks 3.
2. **Business: Add-on channel DISABLED** (AC-22) — tombol "+" greyed terkunci + note "Semua channel sudah termasuk di paket Business — add-on channel dinonaktifkan." (sebelumnya tombol disembunyikan). Verifikasi: Business=DISABLED+note ✓ · Pro 0 picks=gate note ✓ · Pro 4/4=enabled ✓.

## Sinkron aturan ke halaman Langganan + halaman Add-on in-app dibangun (2026-11-24 malam)

**Sinkron ke Langganan:** kuota bonus derive dari plan (Pro=4 — "Simpan pilihan (0/4)", tidak lagi pegang state lama 2) · WA API pickable ✓ · Business: "+ Tambah channel" & stat "+" channel disabled + note; entry "Add-on" → pesan/arah ke halaman Add-on. Bug saat build: `isBiz` ter-declare setelah kartu stat (hoisting) → dipindah ke awal `renderSub`.

**Halaman Add-on in-app (FR-118) — DIBANGUN** (screen `addon2`, mock "halaman add on" 2026-11-24):
- Shell Settings (rail + sidebar Billing) · breadcrumb "Langganan dan Billing / Add-on" · banner paket + "Upgrade paket".
- 3 kartu: **Add-on member** (stepper, "Tidak ada perubahan"/"Tambahan +N", Subtotal) · **Add-on channel** (rows ber-tag Otomatis aktif/Benefit/ bonus terpilih/Add-on + checkbox beli Rp300k; Business = disabled + note) · **Add-on akun channel** (stepper per channel termasuk channel yang sedang dibeli, "Upgrade +N", harga baris).
- **Ringkasan Biaya**: voucher + box "Voucher valid" · line items (Rp0 tersembunyi sesuai aturan) · **Subtotal add-on** · box **"Prorata (estimasi)"** = Prorata (sisa/hari-bulan) × subtotal + Diskon voucher (merah) + PPN (bila config aktif) + **Total** · "Lanjut ke pembayaran" → QRIS → sukses "Add-on berhasil ditambahkan… (prorata)" → "Kembali ke Add-on"; perubahan diterapkan ke state (chan.buy/acct/addonM).
- Entry: Langganan › Fitur tambahan "Add-on" + tombol "+" stat (member/channel/akun). Gating: butuh paket aktif.
- **Prorata** = keputusan PM 2026-11-18 (bukan "efektif periode berikutnya" ala FR-118 lama).

**Verifikasi**: sintaks OK · CDP state mirip mock (Pro, sisa 14 hr, +2 member, beli IG+FB, upgrade akun, voucher 10%): subtotal **Rp973.000 = persis mock** (298k+600k+75k) ✓ · Prorata (14/30) live ✓ · diskon 10% dari prorata ✓ · PPN hidden (config 0) ✓ · bayar → sukses → state ter-update (`chan.buy=[ig,fb]`, `addonM`) → kembali ✓. Side-by-side semua blok PRESENT.

**Adaptasi vs mock (sudah sesuai aturanmu, dicatat):** pill WA API "Benefit Paket Pro" di mock TIDAK dipakai (aturan: WA API bukan auto benefit — row tampil sesuai state) · baris "PPN 11%" di mock tidak tampil (config default 0) · angka prorata/diskon/total pakai math live (angka mock tidak konsisten) · banner "Connect" → nama plan dinamis ("Pro").

## Halaman SuperAdmin: daftar user terdaftar + aksi Kelola (2026-11-24 malam)

Permintaan user: (1) ada list user yang sudah daftar; (2) aksi di list → buka halaman yang ada sekarang (Custom Provisioning).

- **Landing SuperAdmin = daftar user** (`renderSAList`): semua user di `ACCS` (seed + user baru hasil register) — nama, email, role, paket, badge status langganan (Aktif/Berakhir/Belum langganan), badge status Custom + tombol **"Kelola"** per baris.
- Klik **Kelola** → `renderSADetail(TU)` = halaman Custom Provisioning yang lama, kini untuk **user terpilih** (bukan selalu user login): info company/owner/paket/status dari TU; aksi KYB unlock/approve/reject/provision/reset mengubah state TU; "‹ Kembali ke daftar user" kembali ke list (bila dibuka dari sisi owner tanpa pilih → tetap "‹ Kembali ke sisi owner").
- `draftOf(c,u)` diparameterisasi (snapshot paket dasar dari plan TU).

**Verifikasi** (CDP): list 12/12 user ✓ · Kelola user `kyb` → halaman "Custom Provisioning" dengan company "PT Owner KYB" / `kyb@toko.id` (bukan user login) ✓ · aksi Buka/Tutup KYB mengubah state user terpilih ✓ · "Kembali ke daftar user" → list lagi ✓.

**Search by nama/email** (permintaan lanjutan): input "Cari user" di atas daftar — filter live (case-insensitive) atas nama + email + id, counter "N user (dari 12)", empty state "Tidak ada user yang cocok", query tersimpan saat bolak-balik ke detail. Verifikasi: 'verifikasi'→1 ✓ · 'custom'→1 ✓ · email penuh→1 ✓ · no-match→empty ✓ · Kelola dari hasil filter tetap jalan ✓. Catatan: nama user seed di file = "Owner Custom"/"Owner KYB"/dst (bukan nama toko).

## Model billing baru dieksekusi ke prototype (2026-11-25, plan v2 "lanjut")

**Aturan terpasang:** prorate awal langganan (hari REAL bulan berjalan, `dim()` 28–31) · tagih tiap tgl 1 · **force bundle sisa ≤ 5 hari** (`CFG.bundleMinDays`) = prorate + 1 bulan penuh, aktif s/d akhir bulan depan · paket 6 bln = prorate + 4×H (bayar 5) · 12 bln = prorate + 9×H (bayar 10), keduanya TANPA force bundle · add-on recurring × bulan layanan (sm) · min transaksi APIBayar `CFG.gwMin=10.000` → add-on < 10rb **defer ke tagihan tgl 1** (CTA "Masuk tagihan [tgl 1]" nonaktif + note) · perpanjang (aktif/grace) = **menumpuk di endDate**, bayar 5/10 penuh tanpa prorate, grace free (OQ-17) · **EXPIRED → prorate kalender** (bulan berjalan + durasi−1, ganti "hari ini + durasi") · grace 14h (config) + **D7 lock** full-screen + route-lock (hanya renew/plans/sub + logout) · Rangkuman baru: baris "Prorata bulan berjalan (n/hari)" + "Langsung 1 bulan ke depan" / "N bulan berikutnya" + "Berlaku s/d … · Tagihan berikutnya …" + warnote force bundle · sukses page: Berlaku sampai + Tagihan berikutnya · `CFG.demoDate` untuk simulasi tanggal.

**Verifikasi** (CDP, semua ✓): T24 sisa 7 = 163.100 tanpa bundle · T27 sisa 4 = bundle 792.200 s/d 31 Des, next 1 Jan · T27 m6 = 2.889.200 (prorate + 4×) s/d 30 Apr 2027 · T27 m12 = 6.384.200 s/d 31 Okt 2027 · tgl 1 = full bulan · Feb 27 (sisa 2/28) = 49.929 + bundle · renew stack m6 = 3.495.000 (5×H, s/d endDate+6bln) · renew EXPIRED = prorate+bundle ✓ · D7 lock muncul, CTA renew/plans membuka route billing, navigasi lain → lock muncul lagi (fix bug: overlay awalnya menutupi halaman Perpanjang) · add-on 3.333 < 10rb → "Masuk tagihan 1 Desember 2026" · D6b banner grace ✓ · ok page: Berlaku sampai + Tagihan berikutnya ✓. Catatan: seed demo daysLeft tetap ±30 hari (bukan month-end) — akun hasil pembayaran baru yang month-end aligned.

**Follow-up PRD (belum diubah):** S1 FR-115/117 · S6 · P4-N11/N15 · FR-310 baris EXPIRED ("hari ini + durasi" → prorate kalender) · design-spec §6 · FR-118 add-on prorate numerator (daysLeft → sisa bulan berjalan).

**Simulasi tanggal prorate** (permintaan lanjutan): baris "Simulasi tanggal (prorate)" (style kayak #simd, inline gelap) di **checkout step 7 · halaman Add-on · halaman Perpanjang** — tombol "Hari ini" + tgl 1/5/10/15/20/24/26–31 (otomatis ≤ hari bulan berjalan) → set `CFG.demoDate` → prorate/bundle/until/nextBill live berubah di semua halaman + note "sisa n/hari (x%)". Verifikasi: tgl 27 → bundle 792.200 ✓ · tgl 1 → full 699.000 ✓ · reset ✓ · renew EXPIRED tgl 28 (sisa 3) → bundle ✓ · renew stack tetap tanpa prorate ✓. Fix 2 bug saat build: (1) `t` tak terdefinisi di summary renderRenew (exception JS silent — CDP hanya menangkap protocol error, exception halaman tidak; cek DOM output wajib), (2) bug hanya di script test (quoting selector).

**Add-on checkout kena prorate** (permintaan lanjutan "itungan membernya juga harus kena prorate"): baris **Member/Channel/Akun channel** di Rangkuman checkout = `round(bulanan × sisa/hariBulan) + (sm−1) × bulanan` (prorate bulan berjalan + bulan penuh berikutnya) — bukan full × sm lagi. Berlaku juga untuk **add-on di Perpanjang mode EXPIRED** (prorate + sisa bulan); mode menumpuk tetap penuh (bulan penuh, tanpa partial). Label small: "2 × Rp149.000 · prorate 4/30" / "· prorate + 5 bln penuh". Halaman Add-on in-app memang sudah prorate semua ✓. Verifikasi: T24 sisa 7 → member 69.533 (2×149k×7/30) · acct 5.833 ✓ · T27 bundle → member 337.733 (39.733+298k) ✓ · T27 m6 → 1.529.733 ✓ · renew exp addonM 149k → 34.767 ✓ · renew stack → 149.000 penuh ✓. Catatan: scope diperluas ke channel+akun channel & renew-exp (kelas bug yang sama) — kalau maksudmu member saja, bilang untuk dikembalikan.

**Tabel list SuperAdmin lengkap** (permintaan lanjutan): daftar user jadi **tabel** `satbl` — kolom **User** (nama + email·role) · **Paket** · **Status** (Aktif / Masa tenggang / Berakhir / Belum langganan — badge warna) · **Mulai** · **Berakhir** (periode subs) · **Status KYB** (Belum diajukan / Menunggu review / Disetujui / Ditolak / Custom aktif + tooltip akses KYB) · aksi **Kelola**. Periode: `subStart/subEnd` dari riwayat bayar (btnPaid/payRenew mencatat otomatis), fallback derive (end−1 bulan) untuk seed. User login mode demo (bypass) ikut tampil di list (di-unshift, karena objeknya di luar ACCS). Verifikasi: 7 header ✓ · 12+bypass rows ✓ · grace → "Masa tenggang" + tanggal ✓ · no-plan → "—" ✓ · search & Kelola tetap jalan ✓ · setelah bayar bundle tgl 27 → row "27 November 2026 – 31 Desember 2026" ✓.
