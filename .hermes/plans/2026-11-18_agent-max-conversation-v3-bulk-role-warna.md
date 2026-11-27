# Plan v3: Max Percakapan Member — Warna, Bulk Assign, Ubah Maksimum (admin/SPV)

> Status: IMPLEMENTED 2026-11-18 (keputusan akhir user: bulk memakai menu baris yang sudah built / img 1; opsi ubah max muncul saat member tidak cukup).
> Catatan: plan awal mengira menu bulk 7 item Indonesia — ternyata itu menu baris 9 item yang sudah ada; implementasi memakai satu `renderRowMenu` untuk single dan bulk.
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`

## Keputusan yang sudah final (dari jawaban user)
| # | Keputusan |
|---|---|
| 1 | Warna **full memakai warna lain** (bukan kuning). Kuning tetap untuk "hampir penuh" |
| 2 | **Bulk assign** harus ada (menu ⋮ di selection bar). Batas penuh dihitung dari **jumlah percakapan yang dipilih** |
| 5 | Ubah maksimum **hanya Admin dan SPV** |
| 6 | Modal Ubah Maksimum menampilkan **nama member saja** (tanpa avatar) |
| — | Ambang "hampir penuh" tetap `min(5, ceil(max × 25%))` (default v2, tidak dijawab user) |

Dua pertanyaan user (#3 pensil, #4 batas baru) dijawab di bagian 4 dan 5.

---

## 1. Model status (satu fungsi untuk semua titik assign)

Semua flow memakai satu input: **N = jumlah percakapan yang benar-benar menambah beban member itu.**

```
N(member)  = jumlah percakapan target yang member itu BELUM jadi assignee-nya
sisa       = max - load
```
Percakapan target yang sudah dipegang member itu **tidak dihitung** (assign ulang tidak menambah beban).

| State | Syarat | Warna baris | Bisa dipilih |
|---|---|---|---|
| **ok** | `sisa > ambang` | normal | ya |
| **warn** (hampir penuh) | `0 < sisa <= ambang` dan `sisa >= N` | kuning `#FEF3C7` | ya |
| **blocked** | `sisa < N` (termasuk `sisa = 0`) | merah lembut `#FEE4E2`, teks `#B42318`, ikon gembok | **tidak** |

- `blocked` mencakup dua kasus yang dibedakan lewat tooltip, bukan warna:
  - **Penuh** (`sisa = 0`): "Sudah mencapai batas maksimum (20). Tidak bisa di-assign lagi."
  - **Tidak cukup** (`0 < sisa < N`): "Sisa 3 percakapan, tidak cukup untuk 5 percakapan terpilih. Kurangi pilihan atau pilih member lain."
- Single assign: N = 1 (atau 0 jika sudah assignee percakapan itu → tidak pernah blocked).
- Warna `warn` memakai `sisa` saat ini (definisi user: sisa 5 → kuning). Tooltip bulk menambah proyeksi:
  "Sisa 5 percakapan. Setelah assign 3 → sisa 2."
- Semua batas warna lewat CSS variable (`--ag-warn-bg`, `--ag-block-bg`) supaya mudah diganti.
- Aksesibilitas: `blocked` punya ikon gembok + `aria-disabled`; tidak mengandalkan warna saja.
- Tooltip custom `#agTip` (bukan `title`): muncul saat hover dan fokus keyboard; hilang saat leave/blur/scroll/klik.
- Klik baris `blocked` → tidak toggle; strip `#aflNote` muncul (untuk layar sentuh tanpa hover).
- **Semua-atau-tidak** untuk bulk: member yang tidak cukup untuk seluruh pilihan tidak bisa dipilih (tidak ada assign sebagian). Alternatif sebagian ada di Open Questions.

## 2. Bulk assign (dari gambar)

### Yang ada sekarang
Selection bar (`#selbar`, L907): ✕ + "N dipilih" + tombol `Mark read`, `Star`, `Close`. Assign hanya lewat ellipsis per baris
(`RM_ITEMS` → `subAssign`), dan semuanya memakai satu id: `S._menuFor`.

### Yang dibangun
**Selection bar mengikuti gambar:**
- Kiri: checkbox kotak biru (pilih semua yang tampil; kosong saat sebagian terpilih seperti di gambar, tercentang saat semua).
- Teks "**N dipilih**".
- Kanan: tombol **⋮**. Hanya kontrol itu di samping teks (sesuai gambar).

**Menu ⋮** (turun ke bawah, rata kanan di bawah ⋮, menimpa baris di bawahnya). Urutan dan label persis gambar:
1. **Tugaskan ke** (ikon person-plus)
2. **Tandai sebagai belum dibaca** (label dinamis: jadi "Tandai sebagai dibaca" jika ada yang belum dibaca)
3. **Atur pengingat**
4. **Beri bintang pada percakapan**
5. **Sematkan percakapan**
6. **Tandai sebagai spam**
7. **Tandai sebagai folder sampah**

Tanpa separator (gambar tidak menunjukkan). Gambar hanya menunjukkan menu dalam keadaan terbuka, tanpa tampilan setelah "Tugaskan ke" diklik.
**Asumsi:** membuka flyout assign yang sama dengan single (`subAssign`) di samping menu, judul "Tugaskan N percakapan".

**Refactor inti (DRY):** ganti `S._menuFor` (satu id) menjadi `S._targets` (array id).
- Single (ellipsis): `S._targets = [id]`.
- Bulk (⋮): `S._targets = ids terpilih`.
- `fillAssign`, `asDo`, reminder, snooze, dan aksi menu membaca `S._targets`, sehingga tidak ada dua jalur kode.
- Label menu dan toast menyesuaikan jumlah ("5 percakapan di-assign ke Team Alpha · Ava Lee").

**Perhitungan N per member di bulk:**
```
N(member) = S._targets.filter(id => !asgFor(id).assignees.includes(member)).length
```
Dihitung ulang setiap kali dropdown agent dibuka dan setiap pilihan selection berubah.

**Commit bulk:** guard ulang `state === 'blocked'` untuk setiap agent terpilih → kalau gagal, batal total + toast
"Gagal assign: Sarah Kim sisa 3, tidak cukup untuk 5 percakapan". Sukses: `bumpLoad(agent, +netNew)`.
Perlu mengikuti semantik assign single yang sudah ada (`r.agents=[aid]`, tambah tim ke `r.f`).

## 3. Warna di titik assign (komponen bersama)
`agentRowHTML(agent, N)` dipakai oleh:
- **Flyout Add assignee** (panel Assigned to) — N = 1 jika belum assignee.
- **Dropdown agent di flyout Assign** (single dan bulk) — `<select id="asAgent">` diganti dropdown custom karena
  `<option>` native tidak bisa diwarnai per baris dan tidak bisa diberi tooltip. Mendukung "agent(s)" (multi).
- Collaborator dan Create Ticket tetap tanpa rule (belum ada keputusan lain).

## 4. Jawaban: "ini pensil untuk apa?"
Pensil adalah **pintu masuk ke popup "Ubah Maksimum Percakapan"** (gambar modal yang kamu kirim).
Kamu bilang max bisa diubah dari halaman conversation, jadi harus ada tombol yang membuka popup itu. Saya mengusulkan
ikon pensil kecil di baris member, tampil saat hover, **hanya untuk Admin/SPV**.

Setelah ada keputusan Admin/SPV saja, saya usul entry point yang lebih kontekstual:
- **Link "Ubah batas" di strip pesan** yang muncul saat Admin/SPV mengklik member `blocked`:
  "**Sarah Kim** sudah mencapai batas maksimum percakapan (15). **Ubah batas**".
  Ini muncul tepat saat kebutuhannya paling jelas (member penuh, user ingin tetap assign).
- Pensil hover tetap ada sebagai jalan pintas (opsional, bisa dibuang).
- **Agent biasa:** pensil dan link tidak muncul. Strip pesan menjadi: "…Hubungi Admin atau SPV untuk menaikkan batas."

## 5. Jawaban: "ini apa?" (batas baru lebih kecil dari beban)
Contoh: Michael Carter punya **8 percakapan aktif**, batas sekarang 10. Admin mengubah batas menjadi **5**.
Percakapan yang sudah dipegang (8) tidak bisa tiba-tiba hilang, jadi sistem harus memilih:
- **Opsi A (rekomendasi): izinkan + peringatan.** 8 percakapan tetap di member itu, tapi dia langsung berstatus **blocked**
  (8 dari 5) dan tidak bisa menerima percakapan baru sampai bebannya turun di bawah 5. Peringatan kuning di modal:
  "Member punya 8 percakapan aktif. Percakapan yang ada tidak dipindahkan, tetapi member langsung penuh dan tidak bisa menerima percakapan baru."
- **Opsi B: blokir.** Batas baru tidak boleh lebih kecil dari beban sekarang (8). Admin harus memindahkan percakapan dulu.
  Lebih kaku dan jarang dibutuhkan.
Plan memakai Opsi A kecuali kamu memilih B.

## 6. Modal "Ubah Maksimum Percakapan"
- Visual dari gambar: modal putih, radius ~14px, lebar ~470px; judul bold ~20px, ✕ kanan atas.
- Dua kolom + panah `→`: **Batas Saat Ini** (read-only, latar `#F3F4F6`, border tegas) dan **Batas Baru** (kosong, placeholder
  "Masukkan batas baru"). Footer rata kanan: **Batal** (outline) + **Simpan Perubahan** (disabled abu sampai valid, lalu biru `#2563EB`).
- **Nama member:** satu baris teks nama saja di bawah judul (misal "Michael Carter"), tanpa avatar.
- Validasi: bilangan bulat `1..999`, tidak sama dengan batas saat ini. Peringatan Opsi A muncul bila batas baru < beban.
- Simpan: update `max`, toast "Maksimum percakapan Michael Carter diubah dari 10 menjadi 20", tutup, flyout/panel kembali
  terbuka dan **warna baris langsung berubah** (penuh → ok/kuning).
- Tutup: Batal, ✕, Esc, klik overlay. Enter di input = Simpan jika valid.

## 7. Role (Admin / SPV / Agent) di prototype
- `S.role` = `'admin' | 'spv' | 'agent'`. Default **admin** supaya fitur terlihat.
- `canEditMax() = role in {admin, spv}`. Dicek di tiga tempat: render pensil, render link "Ubah batas", dan `openMaxModal()` (guard).
- Karena prototype tidak punya login, perlu **switch peran untuk demo**: menu kecil dari avatar `JD` di rail
  ("Peran (demo): Admin · SPV · Agent"). Murni alat demo, diberi label jelas.

## 8. Data
- `AGENTS[i].max` + `AGENT_LOAD` + `S.loadDelta` (sama seperti v2), tabel dummy:
  | Member | max | load | sisa | state (N=1) |
  |---|---|---|---|---|
  | Michael Robinson | 20 | 20 | 0 | blocked (assignee default c12 → pengecualian) |
  | Thomas Dawson | 8 | 8 | 0 | blocked (assignee default c12) |
  | Sarah Kim | 15 | 15 | 0 | blocked (bukan assignee di mana pun → demo di c16) |
  | Jessica Dean | 20 | 16 | 4 | warn |
  | Michael Carter | 10 | 8 | 2 | warn |
  | John Doe (You) | 20 | 14 | 6 | ok |
  | Ava Lee | 20 | 12 | 8 | ok |
  | Jessica Harper | 20 | 9 | 11 | ok |
- Demo bulk: pilih 3 baris → Jessica Dean (sisa 4) masih ok/warn, Michael Carter (sisa 2) menjadi **blocked** ("tidak cukup untuk 3").
  Pilih 5 baris → Jessica Dean (sisa 4) juga blocked. Pilih baris yang sudah dipegang Michael Carter → N turun, dia bisa terbuka lagi.

## 9. Langkah implementasi (urut)
1. Data + helper: `max`, `AGENT_LOAD`, `S.loadDelta`, `S.role`, `agLoad/agMax/agRemaining/agWarnLimit/agNetNew/agState(id, N)/bumpLoad/canEditMax`.
2. Refactor `S._menuFor` → `S._targets` (single dan bulk) tanpa mengubah perilaku single; cek semua pemakai (L1807, L1944–1973, `asDo`, snooze, remind, L2128).
3. Selection bar baru: checkbox select-all + count + ⋮; menu bulk 7 item; aksi bulk memakai `selectedRows()`.
4. CSS: `.af-ag.warn/.blocked`, tooltip `.ag-tip`, strip `.af-note`, pensil `.af-edit`, modal `.mx-md`, bar baru.
5. `agentRowHTML` + tooltip (delegasi hover/fokus) + guard klik `blocked`.
6. Ganti dropdown agent (flyout Assign) menjadi custom; hubungkan ke `S._targets` dan N.
7. Refactor flyout Add assignee memakai `agentRowHTML`; `bumpLoad` saat tambah/lepas.
8. Modal Ubah Maksimum + validasi + pensil/link "Ubah batas" (gated `canEditMax`) + switch peran demo.
9. Verifikasi CDP + vision; bersihkan probe.

## 10. Verifikasi
- **Bulk bar:** pilih 2 baris → bar menampilkan checkbox + "2 dipilih" + ⋮; menu 7 item urut dan label persis gambar; "Tugaskan ke" membuka flyout bertitle "Tugaskan 2 percakapan".
- **Hitung N:** dengan 3 baris dipilih, Michael Carter (sisa 2) berstatus blocked dengan tooltip "tidak cukup untuk 3"; dengan 2 baris terpilih ia kembali pilihable (warn). Memilih baris yang sudah memuat dia mengurangi N.
- **Penuh:** Sarah Kim selalu blocked (tooltip "Sudah mencapai batas maksimum"), warna **bukan kuning**; tidak ada elemen counter `x/y` di baris.
- **Commit:** bulk assign 3 baris ke Ava Lee → semua baris menampilkan Ava; load naik 12 → 15; toast menyebut "3 percakapan". Guard menolak bila dipaksa via JS pada agent blocked.
- **Single (ellipsis)** tetap berfungsi (regresi): satu baris, N = 1.
- **Role:** Admin/SPV melihat pensil dan link "Ubah batas"; switch ke Agent → keduanya hilang, strip menyebut hubungi Admin/SPV; `openMaxModal()` ditolak.
- **Modal:** "Batas Saat Ini" read-only benar; Simpan disabled saat kosong/sama/≤0/non-angka; Sarah Kim 15→20 → baris blocked→warn (sisa 5) seketika; batas < beban memunculkan peringatan dan tetap bisa disimpan; nama member tampil tanpa avatar.
- Screenshot: bar bulk + menu, flyout dengan state ok/warn/blocked + tooltip, modal awal (disabled) dan terisi.

## 11. Risiko / trade-off
- Refactor `_menuFor` → `_targets` menyentuh banyak handler; diverifikasi lewat regresi single assign/snooze/reminder.
- Warna tanpa counter bisa terlewat di layar sentuh → mitigasi ikon gembok, strip pesan saat klik, tooltip saat fokus keyboard.
- Gambar bulk tidak menunjukkan layar setelah "Tugaskan ke" diklik → memakai flyout yang sudah ada (asumsi); mudah diganti kalau desainnya modal.
- Beban dummy statis + delta; menutup/spam/junk percakapan belum mengurangi beban (di luar scope) — reload mereset.
- Switch peran demo adalah alat prototype, bukan fitur produk.

## 12. Open Questions (hanya yang masih menggantung)
1. **Setelah "Tugaskan ke" diklik di bulk, tampil apa?** Asumsi: flyout assign yang sama. Kirim gambar jika desainnya modal/panel lain.
2. **Tombol di bar lama** (`Mark read`, `Star`, `Close`): ikuti gambar (hanya ⋮; aksi lama pindah ke menu) atau pertahankan berdampingan dengan ⋮? Rekomendasi: ikuti gambar. Catatan: menu di gambar tidak punya "Close conversation".
3. **Bulk dengan member tidak cukup:** semua-atau-tidak (rekomendasi) atau izinkan assign **sebagian** ("5 dipilih, 3 bisa di-assign ke Michael Carter")?
4. **Entry point ubah batas:** link "Ubah batas" di strip pesan + pensil hover (rekomendasi), atau salah satu saja?
5. **Opsi A (izinkan + peringatan) atau B (blokir)** untuk batas baru < beban?
6. **Warna `blocked`:** merah lembut (rekomendasi) — atau warna lain (abu, oranye)?
7. **Switch peran demo** lewat avatar JD di rail OK?
