# Design PRD — Auth & Subscription Flow (Register → Verifikasi → Profil → Paket → Bayar → Gating → Custom KYB → RBAC)

> **Artifact Type:** Design PRD (visual/UX spec, screen-by-screen) — **untuk tim Design** — referensi dari canvas pen
> **Owner:** Design (PM: Dany Christian) — Engineering Lead: Naftal Yunior
> **Source Input:** User (chat, 2026-10-29): "buat PRD khusus untuk tim design (design spec), 1 file, referensi dari pen, taruh di new-auth-flow."
> **Artifact Path:** `PRD/Auth/new-auth-flow/design-spec/auth-subscription-design-spec.md`
> **Version:** `v1.5` | **Previous:** v1.4 | **Tanggal:** 2026-11-19 | **Status:** Draft
> **Perubahan v1.1 (2026-11-04):** naming → Basic/Pro/Business (PM lock); D4 + **span-time picker** (1/6/12 bln) + **step Add-on offer** (setelah pilih paket, sebelum bayar) + **MUV disclosure**. Lihat §5.4.
> **Perubahan v1.3 (2026-11-19):** step "Aktifkan Channel" + "Add-on offer" digabung → satu halaman **Benefit & add-on** (§5.4/§5.5 SUPERSEDED); kuota channel gratis per tier (Basic 1 / Pro 2 / Business semua), opsional + terkunci + peringatan; MUV overage Rp 200.000/1000 MUV. **Canvas `I7PVC`/`pjtSY` belum diubah — perlu desain ulang.**
> **Perubahan v1.4 (2026-11-19):** + §7.1b banner **masa tenggang** (grace 14 hari), §7.2 D7 dikaitkan pasca-grace + CTA Perpanjang, A-8 direvisi, + layar Perpanjang paket (lihat in-app §14). **Canvas D6b/D7-revisi/Perpanjang belum didesain.**
> **Perubahan v1.5 (2026-11-25, PM):** banner H-10 (§7.1) + masa tenggang (§7.1b) dikunci **GLOBAL + non-dismissible** — tampil di semua halaman workspace (termasuk Langganan/Billing), tanpa tombol close.
> **Design source (authoritative):** canvas pen `C:/Users/MyBook SAGA 12/Documents/auth.pen` — 87 top-level frame, diekstrak via pencil MCP (teks per screen, bukan render).
> **Assessment base (requirement context, bukan design):** `register-flow-new-design.md`, `register-flow-security-deepdive.md`, `auth-flow-redesign-change-intake.md`, `auth-subscription-flow-deep-review-assessment.md`, `landing-pricing-to-register-preselect-flow.md`, `owner-ceiling-permission-rule-assessment.md`, `auth-subscription-new-flow-phase-review.md`.
> **PRD teks (terpisah, Lite v0.1 PRE-BRIEF):** `PRD/Auth/new-auth-flow/P1..P7` — dokumen ini **melengkapi** mereka dengan lapisan visual/UX, bukan menggantikan requirement.

---

## 0. Tujuan & cakupan dokumen

Dokumen ini adalah **design spec**: untuk tiap layar yang ada di canvas `auth.pen`, mendeskripsikan **komponen, field, state, copy, dan aksi** supaya dev FE + designer punya satu rujukan visual yang konsisten dengan flow yang sudah dianalisa.

**Bukan** PRD requirement (US/AC/FR → lihat `PRD/Auth/new-auth-flow/`), **bukan** prototype runnable (lihat `prototypes/auth-flow-prototype.html`), **bukan** keputusan bisnis baru (keputusan ada di assessment sumber + Appendix A).

**Yang dicakup (platform: Mobile `M·` + Web/Desktop `W·`):**
1. Login + Lupa Password
2. Register email-first (D1 Register → D2 Verifikasi → D3 Lengkapi Profil)
3. Pilih Paket (D4) + Detail Paket (5b) + Pricing cards spec
4. Pembayaran (D5) + hasil (Berhasil / Gagal / Pending)
5. Subscription lifecycle gating (D6 Banner H-10, D7 Lock)
6. Custom mode (D7b Contact CS gate → D8 KYB + SuperAdmin)
7. Landing Pricing (D0) → Preselect handoff (D4-preselect)
8. Undang Member → Gabung Organisasi (set credential)
9. RBAC Roles & Permissions (Owner / Admin / Agent, owner-ceiling)
10. Email templates (Verify owner/member, Confirm email change) + landing states (Loading / Failed / Error / Maintenance)
11. Form inline-error states

---

## 1. Design system (token & komponen dasar)

> Ekstrak dari `prototypes/auth-flow-prototype.html` (palette dari repo FE brand tokens) + canvas frame reusable `LmGod` (Button) & `M98RE` (Field).

### 1.1 Token warna

| Token | Hex | Pemakaian |
|---|---|---|
| `--pri` | `#155dfc` | Primary action, selected state, link |
| `--priD` | `#1447e6` | Primary hover |
| `--priBg` | `#eff6ff` | Focus ring, selected card bg |
| `--text` | `#1d293d` | Teks utama |
| `--muted` | `#62748e` | Teks sekunder |
| `--faint` | `#90a1b9` | Placeholder, disabled |
| `--bg` | `#f1f5f9` | Background stage |
| `--card` | `#fff` | Surface |
| `--border` | `#e2e8f0` | Border card |
| `--line` | `#cad5e2` | Border input |
| `--danger` / `--dangerBg` | `#e11d48` / `#fff1f2` | Error/lock |
| `--ok` / `--okBg` | `#16a34a` / `#f0fdf4` | Success |
| `--warn` / `--warnBg` | `#b45309` / `#fffbeb` | Banner H-10, pending |

Font: `Roboto, "Segoe UI", system-ui`.

### 1.2 Komponen dasar (reusable)

| Komponen | Spec | Node pen |
|---|---|---|
| **Button (primary)** | h48, radius10, fill `--pri`, teks putih 15/700; hover `--priD` | `LmGod` |
| **Button (ghost)** | fill `--card`, border `--line`, teks `--text`; hover `--bg` | `LmGod` varian |
| **Field** | label 13/700 + input h44 radius10 border `--line`; focus border `--pri` + ring `--priBg`; error teks 12 `--danger` di bawah input | `M98RE` |
| **Step indicator** | 3 bar h4, bar aktif fill `--pri`, sisanya `--border` | register D1-D3 |
| **Plan card** | border `--border` radius14 pad16; `.sel` → border `--pri` + ring; badge "Populer/Rekomendasi" pill `--pri`; crown 👑 untuk tier tertinggi | D4 / SPEC |
| **Status icon** | lingkaran 84px: ok `--okBg`/✓, fail `--dangerBg`/✕ atau 🔒, pending `--warnBg`/⏱ | hasil bayar |
| **Banner** | radius12 pad14 13px; warn (H-10) / danger (lock) | D6 |
| **Pill / badge** | 11/700 pad 3×9 radius999 bg `--priBg` teks `--pri` | tier/role |

### 1.3 Shell layout (2 mode)

- **Mobile (`M·`)**: single column, phone frame; brand panel disembunyikan; screen = frame itu sendiri.
- **Web (`W·`)**: 2 kolom — **brand panel kiri** (42%, gradient `--pri`→`--priD`, tagline "Satu inbox untuk semua percakapan pelanggan" + 3 bullet benefit) + **content card kanan** (max 420px). Footer `© 2026 SatuInbox`.

---

## 2. Flow map (urutan antar-layar)

```
                    ┌─ Landing Pricing (D0) ──klik paket──┐
                    │                                      ▼
   Login ◄──────► Register D1 (email) ──► D2 Verifikasi ──► D3 Lengkapi Profil
     │                                                          │
     │                                              ┌───────────┤ (preselect bila dari D0)
     ▼                                              ▼
  Lupa Password                            D4 Pilih Paket ──► D5 Pembayaran (widget APIBayar)
                                                    │                 │
                                                    │        ┌────────┼────────┐
                                                    │        ▼        ▼        ▼
                                                    │    Berhasil  Pending   Gagal
                                                    │        │                 │
                                      (user sudah subscribe) │                 └─► retry D5
                                                    ▼        ▼
                                        D7b Contact CS    Dashboard
                                        (gate Custom)        │
                                                    │        ├─ D6 Banner H-10 ─► Perpanjang → D5
                                                    ▼        └─ D7 Lock (expired) ─► Pilih paket → D5
                                        D8 KYB + approval
                                                    │
                                        SuperAdmin aktivasi → Custom package aktif

  Owner ──► Undang Member ──(email)──► M2 Gabung Organisasi (set credential) ──► Dashboard (role-scoped)
  Owner/Admin ──► Settings › RBAC Roles & Permissions (owner-ceiling enforcement)
```

---

## 3. Login & Lupa Password

### 3.1 `W·/M· Login` (`LQLXW` / `l2y2Hb`)

| Elemen | Isi |
|---|---|
| Heading | "Masuk ke SatuInbox" (M) / "Selamat datang kembali" (W) |
| Sub | "Kelola semua percakapan pelanggan di satu tempat" / "Masuk untuk lanjut mengelola inbox omnichannel tim kamu." |
| Field | Email (`nama@perusahaan.com`, hint "Gunakan email kerja kamu"), Password |
| Link | "Lupa password?" (kanan) |
| Primary | "Masuk" |
| Footer link | "Belum punya akun? **Daftar**" → D1 |

**State inline-error** (`EbISO` / `fwv6G`): banner atas "Email atau kata sandi salah. Coba lagi." + error per-field "Kata sandi salah." di bawah input.

### 3.2 `W·/M· Lupa Password` (`Z2juD` / `SNso3`)

Heading "Reset password" · sub "Masukkan email akun. Kami kirim link untuk atur ulang password." · 1 field Email · primary "Kirim link reset" · link "‹ Kembali ke Masuk".

---

## 4. Register email-first (D1 → D2 → D3)

> Prinsip (dari `register-flow-new-design.md`): **email-first / deferred-credential** — akun dibuat dari email, kredensial di-set setelah ownership email terbukti. Step indicator 3-bar.

### 4.1 `D1 · Register Email` (`IFmU0`)

| Elemen | Isi |
|---|---|
| Step | ● ○ ○ |
| Heading | "Daftar" / "Buat akun SatuInbox" |
| Sub | "Mulai dengan email kerja. Kami kirim link verifikasi." |
| Field | **Email kerja** (hanya 1 field — tidak ada fullName/phone/password di sini) |
| Primary | "Daftar" → kirim link verifikasi |
| Footer | "Sudah punya akun? **Masuk**" |

**State error** (`HuyjI`/`wBJzb`, `HS0jW`/`kMsYQ`): banner "Periksa kembali data Anda, ada isian yang belum valid." + inline "Gunakan email kerja yang valid (bukan email pribadi)." (contoh `dany@gmail` → invalid).

> **Design note (security, dari NT5 assessment):** respons submit harus **generik** ("Link verifikasi dikirim bila email valid") untuk cegah enumeration — jangan tampilkan "email sudah terdaftar" di form.

### 4.2 `D2 · Verifikasi Email` (`d1VY7`)

| Elemen | Isi |
|---|---|
| Step | ● ● ○ |
| Heading | "Cek email kamu" / "Verifikasi email kamu" |
| Sub | "Link verifikasi dikirim ke **nama@perusahaan.com**. Klik untuk lanjut isi profil." |
| Aksi | "Tidak menerima? **Kirim ulang**" (throttled — cooldown 60 dtk, maks 5/jam/email per assessment O3) |

> **Design note:** verif = **gate antar-step** (bukan auto-login). User klik link di email → landing verify (lihat §10.4 state) → lanjut D3. Canvas prototype mobile pakai OTP 6-digit; canvas pen pakai **magic-link** ("klik untuk lanjut"). **Magic-link = kanonik** (assessment NT2: jangan auto-login dari link; D3 tetap minta set credential). Lihat Appendix A-6.

### 4.3 `D3 · Lengkapi Profil` (`nW8Hx`)

| Elemen | Isi |
|---|---|
| Step | ● ● ● |
| Heading | "Lengkapi profil" / "Lengkapi profil bisnismu" |
| Sub | "**nama@perusahaan.com** sudah terverifikasi." |
| Field | **Nama perusahaan**, **Jenis usaha** (dropdown), + **set username & password** (lihat note G1) |
| Primary | "Lanjut" / "Simpan & lanjut" → D4 Pilih Paket |

**Dropdown Jenis Usaha** (`Yu3No` / `M9WmLh`): 18 kategori resmi + "Other (tulis jenis usaha lain)", ada search:
`Agriculture, BioTech, Construction, Education, Energy, Food & Beverage, Healthcare, Hospitality, Insurance, Logistics, Manufacturing, Media, Real Estate, Retail, Software as a Service, Technology, Telecommunications, Transportation, Other`.

**State error** (`PvuRj`/`UWwSd`): banner "Beberapa isian wajib belum lengkap." + inline per field ("Nama perusahaan wajib diisi.", "Pilih salah satu jenis usaha.", "Nomor telepon tidak valid.").

> **Design note G1 (gap, dari assessment §11.4):** canvas D3 pen hanya menampilkan **nama perusahaan + jenis usaha**. **Set username/password belum punya screen eksplisit** di canvas — form error variant (`PvuRj`) justru menampilkan "Nomor telepon". Lihat Appendix A-1: ASSUMED username+password+nama-lengkap di-set di D3 (satu form), phone opsional.

---

## 5. Pilih Paket & Detail Paket

### 5.1 `D4 · Pilih Paket` (`DKbNZ`)

Layout: 1 heading "Pilih paket SatuInbox" + sub "Akun kamu aktif setelah pembayaran berhasil." + **4 plan card** (3 self-serve + 1 Custom) + primary "Lanjut ke pembayaran".

| Card | Harga | Benefit ringkas | Badge |
|---|---|---|---|
| Tier-1 | Rp 199rb/bln | 2 member · channel dasar | — |
| Tier-2 | Rp 699rb/bln | +WA API · kolaborasi | **Populer / Rekomendasi** |
| Tier-3 | Rp 1.499rb/bln | semua channel · Open API | 👑 |
| **Custom** | Hubungi Sales | KYB · unlimited · fitur via SuperAdmin | — |

> ⚠️ **Naming LOCKED (PM 2026-10-29) = Basic / Pro / Business / Custom** (opsi M). Canvas D4 inti (`DKbNZ`) masih memakai nama LAMA → **perlu sinkron ke Basic/Pro/Business**. Design kanonik = struktur SPEC pricing (§5.3).

### 5.2 `5b · Detail Paket` (`E71t6` desktop / `h3xJif` mobile)

Klik "Lihat detail fitur / Lihat detail paket ›" → halaman detail: header paket (nama + harga + tagline) + **quota cards** (Channel / Agent / Broadcast per bln / **MUV per bln**) + **feature matrix** per grup (✓ / –):

- **Inbox & Percakapan:** Conversation inbox, Team inbox, Auto-assignment, Macros/quick reply, SLA policy, CSAT survey
- **Channel:** WhatsApp Web, WhatsApp Business API, Live chat widget
- **Broadcast:** Broadcast message, Template & draft
- **Ticket & Sales:** Ticketing, Contacts, Leads/sales pipeline
- **Analitik & Organisasi:** Statistik responsiveness, Roles & permission, Shift hours, Tags
- **Developer:** Webhook & API, Sync contact
- **Usage & Billing:** **MUV (Monthly Unique Visitor)** kuota per tier — Basic 300 / Pro 500 / Business 1000 · overage Rp 200/visitor (post-paid arrears)

> **MUV row (BARU 2026-11-05):** quota card + baris di feature matrix wajib tampilkan kuota MUV per tier + aturan overage. Canvas `E71t6` **belum** punya baris MUV → perlu tambah. Sumber: S1 FR-111/112.

Aksi: "Pilih paket ini" + "‹ Kembali".

### 5.3 Pricing cards spec (kanonik) — `WRIND` (Basic/Pro/Business)

> Frame `SPEC-M · Pricing Cards — Basic/Pro/Business` = spec pricing terbaru. Struktur benefit (bukan nama) adalah yang di-lock; nama masih OQ.

| Tier | Harga | Tagline | Benefit kunci | Add-on member |
|---|---|---|---|---|
| **Basic** | Rp 199.000/bln | "Keep every conversation moving" | 2 member · maks 2 channel (1 WA Web + **1 premium gratis, pilih opsional**) · **MUV 300/bln** · full Omnichannel · free Ticketing & Sales · full Statistic & Export · Broadcast WA Web Rp100/broadcast | Rp 99.000/member/bln |
| **Pro** (Rekomendasi) | Rp 699.000/bln | "Every channel, one connected team" | semua Basic + WA Business API · +1 member gratis (total 3) · +2 channel premium gratis pilihan (total 4) · +2 akun WA Web (total 3) · **MUV 500/bln** · Broadcast WA API tanpa upscale fee | Rp 149.000/member/bln |
| **Business** 👑 | Rp 1.499.000/bln | "One command center for every conversation" | semua Pro + full semua channel · +2 member gratis (total 5) · **MUV 1000/bln** · full OPEN API & webhook · premium screenshot | Rp 199.000/member/bln |
| **Custom** | Hubungi Sales | "Built around your business" | volume besar/non-standar · quota custom (termasuk **MUV custom**) · negosiasi harga & kontrak · provisioning manual via sales | — |

> **Kuota MUV (BARU 2026-11-05) di benefit kunci tiap tier.** Semua tier berbagi aturan overage **Rp 200/visitor** di atas kuota (post-paid arrears, S1 FR-111). MUV = metrik terpisah dari broadcast (Rp 100/pesan). Canvas `WRIND` **belum** cantumkan MUV di benefit card → perlu tambah.

---

### 5.4 Span-time picker + Add-on offer (BARU 2026-11-04)

**Span-time (di D4):** toggle durasi **1 / 6 / 12 bulan**. 6 bln = bayar 5; 12 bln = bayar 10 (diskon prabayar; revisi PM 2026-11-18). Harga card update + badge "hemat 1 bulan" untuk 6 bln, "hemat 2 bulan" untuk 12 bln. (S1 FR-115, P4-N11.)

**Step Add-on offer (setelah pilih paket, sebelum D5):** screen "Tambahkan Add-on?" dengan 3 grup:
- **Member** (99/149/199k per tier) — stepper.
- **Channel** (buka jenis saluran: IG/WA API/FB/Email/Widget) Rp 300k — **Basic & Pro saja**.
- **Akun channel** (tambah >1 akun dalam 1 channel) Rp 25k — **semua tier**.
CTA: "Lewati" / "Lanjut ke pembayaran dengan add-on". (P4-N10, S1 FR-107/113/114.)

**MUV disclosure (D4/D5):** tampilkan kuota MUV tier (Basic 300 / Pro 500 / Business 1000) + note overage Rp 200/visitor (post-paid arrears). Informasi saja, bukan charge saat subscribe. (P4-N12, S1 FR-111/112.)

> _(Catatan historis — SUPERSEDED 2026-11-19, lihat banner di §5.4)_ Canvas `auth.pen`: screen Aktifkan Channel (`I7PVC`), Add-on (`pjtSY`), span-time picker + MUV di Pilih Paket (`o7S14N`) = **SUDAH ADA (verified 2026-11-05)**. Detail node di §5.5. _(Catatan lama "belum ada" sudah tidak berlaku.)_

> ⚠️ **§5.4 "Step Add-on offer" + §5.5 SUPERSEDED (2026-11-19):** dua layar digabung menjadi satu halaman **Benefit & add-on** — lihat P4 §3.2 + S1 §11.2. Teks di bawah dipertahankan sebagai histori; **jangan dipakai untuk desain baru.** Elemen baru: kartu paket "Pilih channel aktif Anda" (n/N dipilih, opsional), 3 add-on collapsible (+/−) dengan notice "perubahan hilang jika ditutup", kotak peringatan amber di atas tombol bayar (2 kasus), tombol "Lanjutkan".

### 5.5 Aktifkan Channel + Add-on (BARU 2026-11-04, canvas desktop ada)

**Aktifkan Channel** (`SUB · Pilih Channel Awal (desktop)`, node `I7PVC`): WA Web aktif default (terkunci) + pilih **1 channel tambahan** (radio: IG/FB/Widget/WA API/Email; WA API gated Pro+). Channel awal tak bisa diganti (hanya add/remove add-on). CTA: "Lanjut ke Add-on" / "Lewati ke pembayaran".

**Add-on Management** (`pjtSY`): 3 kartu stepper — Member (max 100, harga context paket aktif), Channel (buka jenis Rp 300k/bln, daftar 5 jenis), Akun channel (Rp 25k/akun/bln, max per jenis: WA Web/WA API/Email/FB/IG 10, Widget 20). Semua recurring. Sumber: S1 §11 (FR-107/113/114/116/117).

## 6. Pembayaran & hasil

### 6.1 `D5 · Pembayaran` (`BWoss`)

Canvas menampilkan: **Metode pembayaran** (Virtual Account / QRIS / Kartu kredit) + **Ringkasan** (Paket / Periode / Total) + status "Menunggu konfirmasi gateway…".

> ⚠️ **Drift — keputusan widget APIBayar (Appendix A-3, assessment §8.0):** D5 **TIDAK** membangun daftar metode in-house. Pemilihan metode terjadi **di dalam widget APIBayar hosted**. Frame `JTFiJ`/`BWoss` harus **direvisi** jadi: ringkasan paket + CTA "Lanjut ke pembayaran" yang me-launch widget APIBayar. Daftar metode di canvas = referensi visual lama yang harus dihapus.

### 6.2 Hasil pembayaran (3 state)

| State | Node | Icon | Heading | Copy | Aksi |
|---|---|---|---|---|---|
| **Berhasil** | `yNoJp`/`bnRJo` | ✓ ok | "Pembayaran berhasil" | "Paket [X] kamu sudah aktif. Selamat datang di SatuInbox!" | "Masuk ke dashboard" · "Lihat invoice" |
| **Gagal** | `JhJyr`/`A3k1M` | ✕ fail | "Pembayaran gagal" | "Transaksi tidak dapat diproses. Dana tidak terpotong. Coba lagi atau ganti metode." | "Coba bayar lagi" · "Ganti metode pembayaran" |
| **Pending** | `Gaifv`/`lYYAQ` | ⏱ pend | "Menunggu pembayaran" | "Selesaikan transfer ke Virtual Account sebelum batas waktu. Status diperbarui otomatis." | VA card (nomor · jumlah · batas waktu 23:59) · "Saya sudah bayar" · "Batalkan" |

> **Design note (pending-state gap, assessment §8.3/§8.5):** tombol "Batalkan" belum punya handler BE (GAP-2); status pending murni menunggu webhook (tak ada inquiry aktif). "Batas waktu 23:59" milik APIBayar, bukan SatuInbox. Lihat Appendix A-4.

---

## 7. Subscription lifecycle gating

> **Ringkasan perilaku banner terpusat:** `banner-subscription-expiry.md` (perilaku tampil D6/D6b: global + non-dismissible, PM 2026-11-25) — dokumen ini tetap sumber kanonik desain visual.

### 7.1 `D6 · Banner Akan Habis (H-10)` (`jYwdr` / `N2kwlN`)

Konteks: **dalam app** (contoh di canvas: layar Conversation normal, fitur tetap jalan). Banner `--warn` di atas: "**Paket [Pro] berakhir 10 hari lagi** — Perpanjang sekarang agar semua fitur tetap aktif." + CTA "Perpanjang paket" → D5.

> **Aturan tampil (PM 2026-11-25, LOCKED):** banner **GLOBAL** — tampil di **semua halaman workspace, termasuk Langganan/Billing** (konsisten) — dan **non-dismissible** (tanpa tombol close, tidak bisa ditutup user). Persist selama trigger terpenuhi; hilang otomatis setelah bayar atau trigger lewat.

> Trigger: `endDate − 10 hari ≤ now ≤ endDate` (pre-expiry). Setelah `endDate` = **masa tenggang** (§7.1b), BUKAN banner ini. Fitur **tidak** terkunci. CTA "Perpanjang paket" → layar **Perpanjang** (P4-N15), bukan langsung D5.

### 7.1b `D6b · Banner Masa Tenggang` (BARU 2026-11-19 — canvas belum ada)

Konteks: **dalam app** (Conversation + Langganan), fitur tetap jalan. Banner varian **peringatan keras** (latar merah muda, ikon + tombol merah; struktur sama dengan D6): "**Paket [Pro] sudah berakhir — masa tenggang tersisa N hari**" + "Bayar sebelum [tanggal] agar akses fitur tidak terkunci." + CTA **"Perpanjang paket"** → layar Perpanjang.

> **Aturan tampil (PM 2026-11-25, LOCKED):** sama dengan D6 — **GLOBAL di semua halaman workspace (termasuk Langganan/Billing)** + **non-dismissible** (tanpa tombol close). Berlaku identik untuk kedua banner (H-10 & masa tenggang).

> Trigger: `endDate < now ≤ endDate + 14 hari` (grace = 14 hari, config). `endDate` + 14 hari berakhir → D7. Sumber: P5-N13, S3 FR-309.

### 7.2 `D7 · Subscription Habis (Lock)` (`UJb05` / `ZTPoO`)

Full-screen lock: heading "Paket kamu sudah berakhir" + copy "Semua fitur SatuInbox terkunci. Lanjutkan paket [Pro] atau pilih paket baru lalu bayar untuk membuka kembali akses penuh." + indikator "Conversation · Broadcast · Ticket — terkunci" + CTA "Pilih paket lain" → D4/D5.

> **Design note (assessment §15, P5):** expired = **route-locked** (hanya `/subscription` + logout yang boleh), login ulang **tetap bisa** (bukan force-logout). "Locked" = route-level, bukan per-tombol. Lihat Appendix A-5.
> **Revisi 2026-11-19 (P5-N14):** D7 = kondisi **setelah grace 14 hari habis**. Owner **login berhasil** lalu dipaksa ke halaman `/subscription` mode terkunci: banner "**Masa tenggang berakhir — paket kamu sudah berakhir.**" + CTA **"Perpanjang paket"** (→ layar Perpanjang, hitung dari hari ini) dan tombol **"Pilih paket lain"** (→ D4). Berlaku juga untuk sesi berjalan pada navigasi berikutnya.

---

## 8. Custom mode (Contact CS gate → KYB + SuperAdmin)

> Entry: user **sudah subscribe paket B2C aktif** memilih "Custom mode" dari halaman subscription (upgrade dari dalam, bukan pilihan saat register awal).

### 8.1 `D7b · Contact CS (gate sebelum KYB)` (`lrfMO` desktop / `ZPnV6` mobile)

| Elemen | Isi |
|---|---|
| Badge | "Langkah 1 dari 3 · Mode Custom" |
| Heading | "Butuh paket khusus? / Hubungi CS dulu" |
| Copy | "Paket Custom disusun bersama tim kami. Hubungi CS untuk konsultasi — halaman verifikasi (KYB) terbuka setelah CS mengaktifkan akses untuk akun kamu." |
| Aksi | "Hubungi CS via WhatsApp" + "Email: sales@satuinbox.com" |
| Locked indicator | "Verifikasi (KYB) terkunci — Halaman KYB akan otomatis terbuka setelah CS mengaktifkan akses Custom untuk akun ini." |
| Back | "‹ Kembali ke halaman subscription" |

### 8.2 `D8 · Custom KYB + SuperAdmin` (`h8kWqb` / `nFFwO`)

| Elemen | Isi |
|---|---|
| Badge | "Mode Custom" |
| Heading | "Verifikasi bisnis (KYB)" |
| Copy | "Lengkapi legalitas bisnis. Tim kami review sebelum fitur diaktifkan." |
| Field | Nama legal perusahaan, NIB/NPWP, **Unggah dokumen legalitas (akta, SIUP, NPWP)** |
| Primary | "Kirim untuk ditinjau" |
| Footer note | "Setelah disetujui, custom package spesifik diaktifkan untuk Anda lewat SuperAdmin." · Status "menunggu persetujuan (1–2 hari kerja)" |

> **Design note (gap G4):** canvas D8 hanya happy-path (submit → waiting). **Screen REJECTED belum ada** (assessment AUTH-02 P0: saat ini blank). Perlu state REJECTED. Lihat Appendix A-7.

---

## 9. Landing Pricing → Preselect handoff

### 9.1 `D0 · Landing Pricing` (`iym3H`)

Landing publik (`satuinbox.com`): heading "Pilih paket yang pas" + sub "Klik paket untuk langsung mulai daftar — pilihanmu kami bawa ke pendaftaran." + 4 plan card (klik → `/register?plan=…`). Topbar ada "Masuk".

### 9.2 `D4-preselect · Pilih Paket (preselect)` (`jRHKo`)

Setelah register+login dari landing: halaman Pilih Paket dengan paket yang dipilih di landing **sudah ter-highlight** (badge "TERPILIH") + note "Paket [Silver] dari halaman harga sudah kami pilihkan — ubah bila perlu." + CTA "Lanjut — Bayar [Silver]" + hint "Bisa ganti paket kapan saja sebelum bayar."

> **Design note (assessment landing-preselect):** mekanisme = **plan-intent handoff** (opsi C+A): param `?plan=&interval=` + pending intent di BE (bind ke pending identity), single-use consume setelah handoff. **Custom TIDAK bisa di-preselect** (arahkan ke Contact CS). Paket invalid → fallback netral + notice.

---

## 10. Member invite, RBAC, Email templates, States

### 10.1 Undang Member (`AOFeM`) → Gabung Organisasi (`IhgKk`)

**Undang Member** (owner/admin): "Kirim undangan lewat email. Member set username & password sendiri saat menerima undangan." + field Role (Admin/Agent/Supervisor) + Shift. Note: "Undangan berlaku 48 jam. **Role dibatasi oleh permission owner (owner-ceiling).**"

**M2 Gabung Organisasi** (member, dari link invite): "Kamu diundang ke organisasi SatuInbox. Lengkapi data untuk mengaktifkan akun." + "[email] terverifikasi (dari undangan)" + set credential. Note: "Nama lengkap wajib bila belum diisi owner saat undang. Username opsional."

### 10.2 RBAC Roles & Permissions (`W7PKw` Owner / `PmAKH` Admin / `z7bvFG` Agent)

Layout 2-pane: **ROLES list** (Owner / Admin / Agent / + Tambah custom role) + **Permission editor** (per-section toggle, search "Cari permission…", "Aktifkan semua" per grup, counter "X / 40 aktif").

| Role | Deskripsi | Aktif | Editable? |
|---|---|---|---|
| **Owner** | "Akses penuh organisasi + billing" | 32/40 (ceiling) | ❌ "Owner tidak dapat diedit — Owner selalu punya semua izin" |
| **Admin** | "Kelola tim, inbox, channel, laporan" | 30/40 | ✅ toggle |
| **Agent** | "Tangani percakapan & tiket (scope own)" | 11/40 | ✅ toggle |

Grup permission (section): Conversation (Inbox), Ticket, Broadcast, Contact, Channel, Inbox setting & automation, Organization & Developer.

**Section "Belum ada di produk — kandidat Change Intake (Phase 0)"** (toggle terkunci, badge "Belum ada di produk"): Collaborator role (watcher/cc), Snooze percakapan, Conversation hold state, Auto-reply, Anti-spam system, Room reminder, Global Search (cross-module), Open API + portal developer.

> **Design note (owner-ceiling, dari assessment):** footer tetap "UI toggle = courtesy. **Enforcement izin tetap server-side per tenant.**" Owner = ceiling: role lain tidak bisa di-toggle melebihi set owner (enforcement write-path). Owner marker di collection `company` (bukan `isOwner` per-member — premis itu salah di assessment).

### 10.3 Email templates

| Template | Node | Subjek/heading | Link | Expiry |
|---|---|---|---|---|
| **Verify Owner** | `GSazv`/`yo1wg` | "Halo [nama] 👋 … verifikasi email Anda" | `/verification?token=…` | (register) |
| **Verify Member** | `Uqti5`/`weA6X` | "Kamu telah diundang … Gabung Organisasi" | `/verification-member?token=…` | 48 jam |
| **Confirm Email Change** (BARU) | `A8DkWQ`/`DX45u` | "Konfirmasi Perubahan Email → [email baru]" | `/confirm-email-change?token=…` | **1 jam** |

Layout email: 600px safe-width, logo SatuInbox, CTA button, fallback link teks, footer "© SatuInbox — Omnichannel Customer Service" + disclaimer "Jika Anda tidak [mendaftar/meminta], abaikan email ini."

### 10.4 Landing states (setelah klik link)

| State | Node | Heading | Copy / error code | Aksi |
|---|---|---|---|---|
| **Loading** | `bk9OY`/`A1CI8P` | "Memverifikasi…" | "Mohon tunggu sebentar…" | — |
| **Failed** | `APXpX`/`f3V7g` | "Verifikasi Email Gagal" | "Tautan tidak valid/kedaluwarsa. Berlaku 24 jam & satu kali pakai." `TOKEN_EXPIRED` | "Kirim ulang email verifikasi" · "Kembali ke masuk" |
| **Error** | `yk6jE`/`vUQNQ` | "Terjadi Kesalahan" | "Kami tidak dapat memproses…" `ERR_500` | "Coba lagi" · "Kembali ke masuk" |
| **Maintenance** | `w9kRgr`/`xKY5j` | "Sedang Pemeliharaan" | "SatuInbox sedang dalam pemeliharaan terjadwal…" + "Perkiraan selesai: hari ini, 03.00 WIB" | "Muat ulang halaman" · "Cek status layanan" |

> ⚠️ **Konsistensi token expiry (Appendix A-6):** Failed state bilang link verif berlaku **24 jam**, tapi assessment O2 (code-verified) = **48 jam** untuk register. Luruskan copy → 48 jam. Confirm-email-change = 1 jam (benar).

---

## Appendix A — Open Questions (ASSUMED default, flag untuk koreksi PM)

> Per keputusan user (2026-10-29): pakai default engineering-pragmatic, flag tiap item. Semua di bawah = **ASSUMED**, bukan final — PM/Eng Lead bisa koreksi.

| # | Item (sumber) | ASSUMED default di spec ini | Status |
|---|---|---|---|
| **A-1** | Set username/password screen (gap G1) — di mana di-set? | Di **D3 Lengkapi Profil** (satu form: nama lengkap + username opsional + password + nama perusahaan + jenis usaha). Phone opsional. | ASSUMED |
| **A-2** | Naming paket final (4 opsi di canvas) | **Basic / Pro / Business / Custom** (frame `WRIND` = satu-satunya ber-label "SPEC"). Harga 199/699/1.499rb terkunci; nama belum. | ASSUMED — PM lock |
| **A-3** | D5 Pembayaran = widget APIBayar vs in-house method list | **Widget APIBayar hosted** (keputusan user §8.0). Frame canvas daftar metode = direvisi jadi launcher. | LOCKED by user, canvas belum sync |
| **A-4** | Tombol "Batalkan" pending — behavior | Set transaksi `Cancelled` via endpoint baru (belum ada handler, GAP-2). Sementara: tombol ada, BE menyusul. | ASSUMED |
| **A-5** | "Locked" (expired) = route vs feature-level | **Route-level** (hanya `/subscription` + logout). Login ulang tetap bisa. | ASSUMED (assessment default) |
| **A-6** | Token verif register expiry + verif via OTP vs magic-link | **Magic-link, 48 jam** (code-verified O2). OTP di prototype = varian, bukan kanonik. Copy Failed-state 24h → luruskan ke 48h. | ASSUMED |
| **A-7** | Screen REJECTED untuk KYB (gap G4, AUTH-02 P0) | Perlu state REJECTED baru (copy alasan + aksi hubungi CS). Belum ada di canvas. | GAP — perlu desain |
| **A-8** | Grace period setelah endDate — fitur buka atau lock? | **LOCKED (PM 2026-11-19): grace = 14 hari, fitur BUKA + banner masa tenggang (D6b); setelah grace habis = LOCK (D7), owner login lalu dipaksa pilih/perpanjang paket.** (Menggantikan ASSUMED "lock setelah endDate" & "10 hari") | LOCKED |
| **A-9** | Custom mode = replace paket B2C atau add-on? | B2C tetap aktif sampai custom package approved (assessment R9). | ASSUMED |

---

## Appendix B — Peta screen canvas → section spec

| Section | Node pen |
|---|---|
| §3 Login/Lupa | `LQLXW`,`l2y2Hb`,`Z2juD`,`SNso3`,`EbISO`,`fwv6G` |
| §4 Register D1-D3 | `IFmU0`,`d1VY7`,`nW8Hx`,`Yu3No`,`M9WmLh` + error `Huyj1`,`HS0jW`,`PvuRj` |
| §5 Paket/Detail | `DKbNZ`,`E71t6`,`h3xJif`,`WRIND`,`PCGtr`,`Idtg5`,`WGrRg`,`cn2Hx` + opsi `m56r2`,`JEMSw`,`j8oTiz` |
| §6 Pembayaran | `BWoss`,`yNoJp`,`JhJyr`,`Gaifv`,`bnRJo`,`A3k1M`,`lYYAQ` |
| §7 Gating | `jYwdr`,`N2kwlN`,`UJb05`,`ZTPoO` |
| §8 Custom KYB | `lrfMO`,`ZPnV6`,`h8kWqb`,`nFFwO` |
| §9 Landing/Preselect | `iym3H`,`jRHKo` |
| §10.1 Member | `AOFeM`,`IhgKk` |
| §10.2 RBAC | `W7PKw`,`PmAKH`,`z7bvFG`,`yBWiy` |
| §10.3 Email | `GSazv`,`yo1wg`,`Uqti5`,`weA6X`,`A8DkWQ`,`DX45u`,`u7iBU`,`lBAiH` |
| §10.4 States | `bk9OY`,`A1CI8P`,`APXpX`,`f3V7g`,`yk6jE`,`vUQNQ`,`w9kRgr`,`xKY5j` |

---

## Next Step (governance)
- **Canvas sync 2026-11-04 (DONE):** tier naming → Basic/Pro/Business di SPEC-M (`WRIND`/`PCGtr`) + D4 (`DKbNZ`).
- **Canvas BELUM dibangun (perlu desain):** span-time picker (D4), MUV disclosure card (§5.4), **baris MUV di feature matrix detail paket `E71t6` (§5.2) + benefit card `WRIND` (§5.3)** (BARU 2026-11-05). Tunggu desain eksplisit — tidak dibuat frame blank. _(Aktifkan Channel `I7PVC` + Add-on offer `pjtSY` = SUDAH dibangun, verified 2026-11-05.)_

- Design spec ini = lapisan visual; **requirement teks** tetap di `PRD/Auth/new-auth-flow/P1..P7` (Lite, PRE-BRIEF).
- Sinkron canvas yang masih drift: D4 naming (A-2), D5 widget APIBayar (A-3), screen REJECTED KYB (A-7), copy token 24h→48h (A-6).
- Lock Appendix A dengan PM (Dany) sebelum freeze.
- **Gate control reminder:** seluruh flow ini masih **PRE-BRIEF** — wajib Change Intake Brief → Reviewer Gate A → Requirement Package Freeze sebelum implementasi (non-bypassable `satuinbox.yml`).
