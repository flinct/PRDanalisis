# Redesign halaman "Pilih channel" → "Benefit & add-on" — Implementation Plan

> **Status:** EXECUTED 2026-11-19. Keputusan user untuk OQ-1..OQ-6 ada di `summary/2026-11-19-prototype-auth-flow-baru.md` (OQ-4/5 berubah: nama paket Basic/Pro/Business; Basic WA API di-hold; kuota gratis opsional). Author/PM: Dany Christian.
> **Target file:** `prototypes/new prototype satuinbox/auth-flow-new-register-subscribe.html` (satu file, vanilla JS).
> **Referensi visual:** 2 gambar dari user (2026-11-19 11:05): (A) kondisi collapsed, (B) kondisi add-on terbuka.

**Goal:** Ganti halaman `addon` (layar 7) supaya sama dengan gambar baru: kartu paket berisi **pemilih "channel aktif Anda"** (bonus gratis paket), lalu **3 add-on yang bisa dibuka-tutup** (member / channel / akun channel), dengan ringkasan biaya yang sudah memuat **PPN**.

**Arsitektur singkat:** semua perubahan di blok `renderAddon()` + `calc()` + state `S` + CSS halaman add-on. Layar lain, gating, flow Custom, dan login tidak diubah. Model data diganti dari "daftar channel yang ditambah" menjadi **tiga lapis channel**: *bawaan paket* → *pilihan gratis (kuota)* → *add-on berbayar*.

---

## 1. Apa yang berubah (gambar baru vs halaman sekarang)

| # | Elemen | Sekarang | Gambar baru |
|---|---|---|---|
| 1 | Judul & breadcrumb | "Pilih channel" | **"Benefit & add-on"** (breadcrumb `Langganan / Benefit & add-on`) |
| 2 | Tombol di kartu paket | "Upgrade paket" | **"Ganti paket"** |
| 3 | Pilih channel | Card terpisah, berbayar Rp300rb per channel, semua channel non-bawaan bisa dicentang | **Di dalam kartu biru paket**: kartu putih "Pilih channel aktif Anda" + helper "Pilih 2 channel tambahan untuk melengkapi bonus gratis paket Anda." + penghitung hijau **"2/2 dipilih"**. Gratis, jumlah dibatasi kuota |
| 4 | Baris channel di kartu paket | Tag "Termasuk paket" | WA Web = `Otomatis aktif` (tercentang, terkunci) · WA API = `Benefit Paket Connect` (tercentang, terkunci) · pilihan bebas = checkbox biru · kuota penuh → sisanya **abu-abu & nonaktif** |
| 5 | 3 add-on | Selalu terbuka | **Collapsed** dengan tombol biru `+`; terbuka menampilkan isi |
| 6 | Add-on member | stepper = jumlah **tambahan** | stepper = **jumlah member total** (mulai dari kuota paket, mis. 3) + badge `Tidak ada perubahan` + `Subtotal Rp0` |
| 7 | Add-on channel | = card "Pilih channel" lama | daftar 6 channel: bawaan & pilihan gratis **terkunci** (tick abu + tag), hanya yang belum aktif bisa dibeli (Rp300rb) |
| 8 | Add-on akun channel | stepper tambahan per channel aktif | stepper = **jumlah akun total** per channel aktif + badge `Tidak ada perubahan` / `Upgrade +N` + harga per baris |
| 9 | Ringkasan | tanpa PPN | + baris **`PPN 11%`** di atas Total; baris Member/Channel/Akun tampil (boleh `Rp0`) |

Yang **tidak** ada di gambar tapi **tetap dipertahankan** (permintaan sebelumnya): pilihan durasi 1/6/12 bulan (diskon 1 & 2 bulan), voucher `SATU10`, label "Connect Plan (1 month)".

---

## 2. Aturan baru (derivasi dari gambar, dicocokkan ke PRD)

### 2.1 Tiga lapis channel

```mermaid
flowchart LR
    A["Bawaan paket<br/>(otomatis, terkunci)"] --> C["Channel AKTIF"]
    B["Pilihan gratis<br/>(kuota N, user pilih)"] --> C
    D["Add-on channel<br/>(Rp300rb/channel, berbayar)"] --> C
    C --> E["Add-on akun channel<br/>(akun ke-2 dst, Rp25rb/akun)"]
```

| Paket | Bawaan otomatis | Kuota pilihan gratis (N) | Cara dapat N |
|---|---|---|---|
| Flow | WA Web | **1** (Widget / IG / FB / Email) | maks 2 channel − 1 bawaan |
| Connect | WA Web + **WA API** | **2** (Widget / IG / FB / Email) — sesuai gambar `2/2` | maks 4 channel − 2 bawaan |
| Command | semua 6 channel | **0** → kartu tampil "Semua channel sudah termasuk" | — |

Konsisten dengan angka PRD yang sudah ada di kartu paket ("Connect: +2 channel aktif, total maks 4"; "Flow: maks 2 channel").

### 2.2 Aturan interaksi
1. Pilihan gratis boleh dicentang/dilepas sampai kuota penuh; setelah penuh, sisa baris pilihan **nonaktif** (seperti Widget & Email di gambar A).
2. **Tombol "Lanjut ke pembayaran" nonaktif sampai kuota penuh** (`N/N dipilih`), dengan pesan "Pilih 1 channel lagi" (AC-16 S1: wajib pilih channel awal sebelum lanjut).
3. **Add-on channel terkunci sampai kuota gratis penuh** — supaya user tidak membayar Rp300rb untuk channel yang sebenarnya masih bisa gratis. Di baris ditampilkan hint "Lengkapi pilihan channel gratis dulu".
4. Channel yang dipilih gratis muncul di daftar add-on channel sebagai **terkunci** (tag "Benefit pilihan"); kalau pilihan gratis dilepas, channel itu otomatis jadi bisa dibeli. Channel yang dibeli add-on tampil di kartu paket sebagai **tercentang, terkunci, tag "Add-on"**.
5. **Member:** stepper = total; minimum = kuota paket (Flow 2 / Connect 3 / Command 5), maksimum = kuota + 100 (S1 §11.1). Biaya = `(total − kuota) × harga/member`.
6. **Akun channel:** stepper = total akun per channel aktif; minimum = akun bawaan (WA Web: Flow 1 / Connect 3 / Command 3; lainnya 1), maksimum = batas jenis (WA Web 10 · WA API 10 · Widget 20 · IG/FB/Email 10). Biaya = `(total − bawaan) × Rp25rb`. Badge: `Tidak ada perubahan` bila sama, `Upgrade +N` (hijau) bila N akun tambahan.
7. **Tutup add-on (tombol `+` → `−`)** = reset bagian itu ke default dan baris ringkasannya hilang (lihat OQ-3).
8. Ganti paket (`Ganti paket` → pilih paket lain) = semua pilihan & add-on di-reset (perilaku `pick()` sekarang).

### 2.3 Hitungan biaya (urutan mengikuti S6 FR-609 & OQ-S6-5)

```
harga paket (× bulan) − diskon durasi
+ member extra × harga/member × bulan
+ channel berbayar × 300.000 × bulan
+ akun extra × 25.000 × bulan
= subtotal
− voucher (% dari subtotal)
= DPP (dasar PPN)
+ PPN = round(DPP × PPN_RATE)       ← PPN_RATE = konstanta tunggal (0,11)
= TOTAL
```

**Contoh uji (angka gambar B, dihitung benar):** Connect 1 bln + 0 member extra + Widget add-on (300.000) + WA API 3 akun (+2 = 50.000) + Instagram 2 akun (+1 = 25.000)
→ 699.000 + 0 + 300.000 + 75.000 = **1.074.000** → PPN 11% = **118.140** → **Total 1.192.140**.
(Angka di gambar — `PPN Rp150.000`, `Total Rp973.000` — tidak cocok dengan rumus apa pun; saya anggap placeholder dan **tidak ditiru**. Badge `Upgrade +2` pada Instagram yang hanya +1 akun juga saya anggap salah ketik → pakai jumlah tambahan sebenarnya.)

---

## 3. Keputusan yang saya ambil sendiri (low-stakes) & Open Questions

### Sudah diputuskan (ikut gambar / paling aman)
- Nama tag Inggris di gambar B (`Default benefit`, `Connect plan benefit`, `Selected benefit`) → saya **Indonesiakan** supaya konsisten dengan kartu paket: `Otomatis aktif`, `Benefit Paket Connect`, `Benefit pilihan`.
- Baris ringkasan menampilkan sub-keterangan kecil (`3 × Rp25.000`) seperti sekarang — tidak ada di gambar, tapi membantu verifikasi hitungan.
- Tombol `Lanjut ke pembayaran`, voucher `Cek kode`, `Satuinbox support` tetap.

### Perlu keputusan Anda (masing-masing ada default; "pakai default semua" cukup)

| ID | Pertanyaan (bahasa sederhana) | Contoh | Default yang saya pakai |
|---|---|---|---|
| **OQ-1** | **PPN 11% ditampilkan, padahal keputusan PM 18 Nov = tarif diset 0%.** Mana yang dipakai di prototype? | Subtotal 1.074.000 → 11%: total 1.192.140 · 0%: total 1.074.000 (baris PPN `Rp0`/disembunyikan) | **11% (mengikuti gambar)**, tarif disimpan di satu konstanta `PPN_RATE` sehingga ganti ke 0% cukup 1 baris. Saya catat di summary sebagai deviasi dari keputusan 18 Nov |
| **OQ-2** | **Judul halaman:** gambar memakai "Benefit & add-on". Permintaan sebelumnya: "ganti teks jadi pilih channel". Sekarang kata "Pilih channel" pindah ke judul kartu paket (`Pilih channel aktif Anda`). | Breadcrumb `Langganan / Benefit & add-on` | **Ikut gambar** (judul "Benefit & add-on", "Pilih channel aktif Anda" di kartu paket). Nama langkah di bar atas → `7 Benefit & add-on` |
| **OQ-3** | **Menutup add-on** (tombol `−`): nilai yang sudah diisi dihapus atau disimpan? | Member sudah diisi 5, lalu ditutup | **Dihapus** (kembali default, baris ringkasan hilang) — supaya tidak ada biaya "tersembunyi" yang tetap terhitung |
| **OQ-4** | **Jumlah pilihan gratis per paket** berbeda-beda (Flow 1, Connect 2, Command 0), sedangkan PRD S1 §11.2 menulis "WA Web + 1 channel untuk semua tier". Gambar B jelas `2/2` untuk Connect. | Connect: WA Web + WA API + 2 pilihan = 4 channel | **Ikut gambar & angka kartu paket** (Flow 1 / Connect 2 / Command 0). Dicatat sebagai deviasi PRD S1 §11.2 (A4 "menggeser value prop tier — PM confirm") |
| **OQ-5** | **Paket Flow & WhatsApp API:** boleh dibeli lewat Add-on channel (Rp300rb)? S1 §2 bilang Basic ❌ WA API, tapi FR-113 mencantumkan WA API di daftar add-on channel Basic & Pro. | Flow beli WA API Rp300rb/bln | **Boleh dibeli** (mengikuti FR-113), tidak boleh jadi pilihan gratis |
| **OQ-6** | **Kuota pilihan gratis wajib penuh sebelum bayar?** | Connect baru pilih 1 dari 2 | **Wajib penuh** (AC-16), tombol bayar nonaktif + pesan |

---

## 4. Rincian perubahan kode

**File:** `prototypes/new prototype satuinbox/auth-flow-new-register-subscribe.html` (nomor baris = kondisi sekarang)

| Area | Baris | Perubahan |
|---|---|---|
| State `newS()` | ~601 | ganti `members`, `sel`, `acct` → `memTotal`, `free[]`, `paid[]`, `acct{}`, `open{member,channel,acct}` |
| `PLANS` | 603–607 | tambah `members` (kuota), `auto[]` (bawaan), `picks` (N), `acctBase{}` (akun bawaan); `inc`/`freePremium` dihapus |
| Konstanta | 608–610 | tambah `PPN_RATE=0.11`, `MEM_EXTRA_MAX=100`; `FREE_ELIG` jadi `PICKABLE=['widget','instagram','facebook','email']` |
| `pick()` | 1144 | reset state baru saat ganti paket; set `memTotal=quota` |
| `activeChannels/sanitize/freeChannel` | 1176–1182 | diganti satu fungsi `channelState(id)` → `auto|free|paid|pickable|disabled`; `sanitize()` membersihkan akun channel yang tak aktif lagi |
| `calc()` | 1183–1195 | rumus §2.3 (+ `ppn`, `dpp`, `picksLeft`) |
| `renderAddon()` | 1197–1257 | tulis ulang: header baru; kartu paket + selector; 3 kartu collapsible; ringkasan + PPN; tombol bayar disabled bila `picksLeft>0` |
| `openPay()` / `renderOk()` | ~1260 | nominal = `total` termasuk PPN (otomatis lewat `calc()`) |
| `STEPS` | 600 | label `7 Pilih channel` → `7 Benefit & add-on` |
| CSS | 228–290 | tambah `.pick*` (kartu putih dalam hero), `.acc` (kartu collapsible + tombol `+`/`−`), `.bdg` (badge `Tidak ada perubahan` / `Upgrade +N` / benefit), `.ppn`; ubah `.ch` agar mendukung 4 state |
| Prep bypass | `prepBypass()` | isi default valid (picks terpenuhi) supaya "Bypass" tidak membuka halaman dalam keadaan tombol bayar mati |

Tidak ada perubahan pada: gating (`canEnter`), login/register, flow Custom, halaman paket, modal QRIS (hanya nominalnya).

---

## 5. Langkah eksekusi (urut, masing-masing kecil)

1. **Backup** file → `.hermes/cache/scratch/_backup3.html` (rollback satu perintah).
2. **State & data** (`newS`, `PLANS`, konstanta, `STEPS`) → `node --check` JS.
3. **Logika murni** `channelState`, `sanitize`, `calc` — **uji dulu di Node** (vm shim) dengan 8 kasus: Flow/Connect/Command × (kosong, picks penuh, + add-on) termasuk contoh 1.192.140; belum menyentuh UI.
4. **UI**: `renderAddon()` + CSS; pasang handler (toggle `+/−`, centang pilihan gratis, stepper member/akun, beli channel).
5. **Gating tombol bayar** + pesan "Pilih N channel lagi"; hint pada add-on channel yang terkunci.
6. **Sinkron** `prepBypass`, `pick()`, `resetAll()` dengan state baru.
7. **Regresi:** update skrip uji (`_gate_test.py`, `_custom_test2.py`) — setelah `pick` mereka langsung `btnCheckout`; sekarang perlu langkah "lengkapi pilihan gratis" dulu. Jalankan: target **70 + 97 skenario tetap lolos**.
8. **Uji baru** (±25 skenario, lihat §6) + screenshot 1440×~1300 untuk 4 kondisi (A collapsed, B terbuka, Flow, Command) dan `vision_analyze` per layar.
9. Bersihkan probe; tambah bagian "Update — Benefit & add-on" ke `summary/2026-11-19-prototype-auth-flow-baru.md` (termasuk deviasi OQ-1/OQ-4/OQ-5).

**Estimasi:** ±3 jam kerja (1 jam logika+uji Node, 1 jam UI+CSS, 1 jam regresi + visual).

---

## 6. Skenario uji baru (ringkas)

- **Kuota & kunci:** Connect → 0/2; pilih 2 → "2/2 dipilih" + Widget/Email nonaktif; lepas 1 → 1/2 & baris aktif lagi; Flow → 0/1; Command → semua terkunci + tanpa penghitung.
- **Tombol bayar:** nonaktif di 0/2 & 1/2 (pesan "Pilih N channel lagi"), aktif di 2/2; Command langsung aktif.
- **Add-on channel:** terkunci saat kuota belum penuh; setelah penuh: pilihan gratis tampil terkunci "Benefit pilihan", Widget bisa dibeli → +300.000, muncul di kartu paket sebagai "Add-on"; lepas pilihan gratis → channel itu jadi bisa dibeli.
- **Member:** awal = kuota (Connect 3, `Tidak ada perubahan`, Rp0); +1 → 4 = Rp149.000; tidak bisa < kuota; tidak bisa > kuota+100.
- **Akun channel:** WA Web Connect awal 3 (Rp0); WA API 3 → `Upgrade +2` Rp50.000; Instagram 2 → `Upgrade +1` Rp25.000; tidak bisa < bawaan / > batas jenis; channel tak aktif tidak punya baris; melepas channel membersihkan akun channel-nya.
- **Hitungan:** contoh 1.074.000 / PPN 118.140 / 1.192.140; durasi 6 & 12 bulan (diskon hanya harga paket, add-on × bulan); voucher `SATU10` sebelum PPN; `PPN_RATE=0` → baris PPN `Rp0` & total = subtotal.
- **Reset:** ganti paket → semua kembali default; tutup add-on → nilai hilang + baris ringkasan hilang.
- **Regresi:** gating, login, Custom, QRIS (nominal = total + PPN), halaman sukses.

---

## 7. Risiko

| Risiko | Mitigasi |
|---|---|
| Gambar B tidak konsisten (PPN 150.000, total 973.000, `Upgrade +2` di IG) → salah tiru | Hitung dari rumus; catat ketidakcocokan di summary |
| Deviasi PRD (OQ-1 PPN 0%, OQ-4 kuota per tier, OQ-5 WA API) | Semua dicatat eksplisit sebagai "perlu PM", konstanta tunggal agar mudah dibalik |
| Perubahan model state → regresi di gating/Custom | Langkah 3 uji logika murni di Node dulu; langkah 7 regresi penuh 167 skenario |
| Skrip uji ada di folder scratch (dibersihkan otomatis 24 jam) | Perbarui & jalankan di sesi yang sama; tidak ditaruh di repo |
| Kartu paket (hero) jadi tinggi → sticky ringkasan terpotong di layar kecil | Uji 1440×800 & lebar <1100px (grid 1 kolom sudah ada) |

---

## 8. Di luar cakupan
Entry in-app "tambah add-on saat paket sudah aktif" (FR-118, berlaku periode berikutnya); state Pending/Gagal pembayaran; invoice PDF; halaman perbandingan paket.
