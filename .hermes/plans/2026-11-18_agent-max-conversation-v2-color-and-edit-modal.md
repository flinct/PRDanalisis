# Plan v2: Max Percakapan Member — Warna (bukan counter) + Ubah Maksimum

> SUPERSEDED oleh v3 (`2026-11-18_agent-max-conversation-v3-bulk-role-warna.md`).
> Status: PLAN ONLY (belum ada perubahan kode).
> Target file: `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`

## Perubahan dari v1
| v1 | v2 (sesuai arahan user) |
|---|---|
| Counter `12/20` di tiap baris | **Tanpa counter di list.** Status lewat warna latar |
| Badge "Penuh 20/20" | Latar kuning/amber, tanpa teks tambahan |
| Info kapasitas selalu tampil | Info sisa kapasitas **hanya saat hover** (tooltip) |
| `<select>` native tetap dipakai (trade-off) | **Select diganti dropdown custom** (wajib: option native tidak bisa warna per-baris + tooltip hover) |
| — | **Fitur baru:** popup "Ubah Maksimum Percakapan" dari halaman conversation |

## Bagian 1 — Status warna + tooltip hover

### Definisi status (satu fungsi, satu sumber kebenaran)
```
sisa      = max - load
state     = sisa <= 0            -> 'full'
          = sisa <= WARN_LIMIT   -> 'warn'   (hampir penuh)
          = else                 -> 'ok'
WARN_LIMIT(max) = min(5, ceil(max * 0.25))
```
- Contoh: max 20 → ambang 5 (sisa ≤5 kuning, persis contoh user). max 8 → ambang 2. max 3 → ambang 1.
- Kenapa rumus, bukan "5" tetap: modal contoh punya batas **3**; dengan ambang 5 tetap, member
  itu selalu kuning dari kosong. Rumus ini menjaga kuning = "mendekati batas" apa pun max-nya.
- `WARN_LIMIT` jadi satu konstanta/fungsi agar mudah diubah.

### Tampilan
| State | Latar baris | Teks | Bisa dipilih | Tooltip hover |
|---|---|---|---|---|
| ok | normal | normal | ya | "Sisa 8 percakapan yang bisa ditangani" |
| warn | kuning `#FEF3C7` (hover `#FDE68A`), teks nama `#B54708` | normal | ya | "Sisa 5 percakapan yang bisa ditangani" |
| full | kuning lebih tua + redup, `cursor:not-allowed`, avatar grayscale ringan | abu | **tidak** | "Sudah mencapai batas maksimum (20 percakapan). Tidak bisa di-assign lagi" |
| sudah assignee di percakapan ini (apa pun state) | warna state tetap tampil | normal | **ya** (boleh di-uncheck) | tambah baris "Sudah di-assign di percakapan ini" |

- Tooltip **custom** (`#agTip`, position fixed, anchor ke baris), bukan atribut `title` native
  (native delay ~1 dtk dan tidak bisa diberi gaya). Muncul saat `mouseenter` + `focus`
  (keyboard), hilang saat `mouseleave`/`blur`/scroll/klik.
- Angka hanya ada di tooltip (sesuai arahan "hover menunjukkan sisa").
- Aksesibilitas: warna saja tidak cukup untuk buta warna → baris `full` juga dapat ikon
  kecil (gembok/stop) di posisi checkbox; `warn` cukup warna + tooltip. Plus `aria-disabled`
  pada `full`.

### Titik penerapan (komponen baris bersama — DRY)
Ekstrak `agentRowHTML(a, ctx)` yang menghasilkan baris + kelas state, dipakai oleh:
- **B.** Flyout "Add assignee" (`renderAflyout`, mode `assignee`) — wajib.
- **A.** Menu baris → "Assign to team inbox" → pilih agent. `<select id="asAgent">` diganti
  trigger + list custom yang memakai `agentRowHTML` yang sama. `asCheck`/`asDo` menyesuaikan.
- **C.** Collaborator flyout: tetap tanpa rule (lihat Open Questions).
- Panel Assigned to (chip assignee): tidak diubah.

### Guard (bukan hanya UI)
- Klik baris `full` yang belum assignee → tidak toggle, tooltip tetap, + strip `#aflNote`
  singkat: "<Nama> sudah mencapai batas maksimum percakapan." (menjaga feedback di perangkat
  tanpa hover).
- Guard ulang di commit (`asDo` dan toggle flyout): `agState()==='full'` → batal + toast error
  + re-render. Meniru validasi BE.
- Load: assign `+1`, lepas `-1` (`bumpLoad`) agar warna berubah **live** saat demo.

### Data
- `AGENTS[i].max` (editable, lihat Bagian 2) + `AGENT_LOAD` dummy + `S.loadDelta`.
- Dummy yang menunjukkan **semua** state:
  | Member | max | load | sisa | state |
  |---|---|---|---|---|
  | Michael Robinson | 20 | 20 | 0 | full (assignee default c12 → uji pengecualian) |
  | Thomas Dawson | 8 | 8 | 0 | full (assignee default c12) |
  | Sarah Kim | 15 | 15 | 0 | full (bukan assignee di mana pun → dipakai demo di c16) |
  | Jessica Dean | 20 | 16 | 4 | warn |
  | Michael Carter | 10 | 8 | 2 | warn (ambang 3) |
  | John Doe (You) | 20 | 14 | 6 | ok (tepat di atas ambang 5) |
  | Ava Lee | 20 | 12 | 8 | ok |
  | Jessica Harper | 20 | 9 | 11 | ok |

## Bagian 2 — Popup "Ubah Maksimum Percakapan"

### Spesifikasi visual (dari gambar)
- Modal putih, radius ~14px, shadow lembut, lebar ~470px, padding ~24px; backdrop gelap (reuse `.ov`).
- Header: judul **"Ubah Maksimum Percakapan"** bold ~20px kiri, ✕ abu kanan atas.
- Dua kolom + panah `→` di tengah (sejajar vertikal dengan input):
  - **Batas Saat Ini** — label bold kecil; input **read-only**, latar abu muda `#F3F4F6`, nilai
    angka (contoh 3), border lebih tegas (`#374151`), tinggi ~38px.
  - **Batas Baru** — label bold kecil; input angka kosong, placeholder
    "Masukkan batas baru", border tipis `#D1D5DB`, tinggi sama.
- Footer rata kanan: **Batal** (outline) + **Simpan Perubahan** (**disabled** abu
  `#E5E7EB`/teks `#9CA3AF` saat belum ada input valid; aktif = warna aksen `#2563EB`).
- Tidak ada helper text di kondisi awal (sesuai gambar). Pesan error/peringatan hanya muncul
  saat ada input yang perlu dikomentari.
- Gap: screenshot tidak menampilkan **nama member** yang diubah. Untuk kejelasan, tambah
  baris kecil avatar+nama di bawah judul (satu-satunya deviasi dari gambar; bisa dibuang jika
  user ingin 100% identik).

### Titik masuk (halaman conversation)
Rekomendasi: **ikon pensil muncul saat hover di baris member**, di dua tempat:
1. Flyout Add assignee (konteks paling natural: user melihat member kuning/penuh lalu ingin menaikkan).
2. Baris assignee di panel Assigned to.
Klik pensil → `stopPropagation` (tidak men-toggle assign) → buka modal untuk member itu.
Alternatif (bukan rekomendasi, lebih jauh dari kebutuhan): tombol di drawer Conversation
Detail atau halaman Settings terpisah.

### Perilaku
- Buka: isi **Batas Saat Ini** = `agMax(id)`, kosongkan Batas Baru, fokus ke input, Simpan disabled.
- Validasi live pada Batas Baru: integer, `>= 1`, `<= 999`, `!= batas saat ini`. Tidak valid → Simpan
  tetap disabled; pesan inline hanya untuk kasus bermakna ("Harus bilangan bulat ≥ 1",
  "Sama dengan batas saat ini").
- **Kasus batas baru < percakapan aktif member** (mis. load 14, batas baru 10): tidak diblokir;
  tampil peringatan kuning inline: "Member punya 14 percakapan aktif. Percakapan yang sudah ada
  tidak dipindahkan, tetapi member langsung berstatus penuh dan tidak bisa menerima percakapan baru."
  (rekomendasi; alternatif: blokir hard).
- Simpan: `AGENTS[i].max = nilai`; toast "Maksimum percakapan <Nama> diubah dari 3 menjadi 10";
  tutup modal; re-render flyout/panel → warna **langsung berubah** (penuh → kuning/normal).
- Tutup: Batal, ✕, Esc, klik overlay. Enter di input = Simpan jika valid.
- Saat modal terbuka, flyout/panel yang jadi asal ditutup (lewat `closePops`) lalu **panel
  Assigned to dibuka kembali** setelah Simpan/Batal agar user kembali ke konteks assign.
- Fokus awal ke Batas Baru; `role="dialog"` + `aria-label`.

## Langkah implementasi (urut, kecil)
1. Data + helper: `max` di `AGENTS`, `AGENT_LOAD`, `S.loadDelta`, `agLoad/agMax/agRemaining/agWarnLimit/agState/bumpLoad`.
2. CSS: `.af-ag.warn/.full`, tooltip `.ag-tip`, ikon pensil `.af-edit` (hover-only), modal `.mx-md`
   (+ `.mx-arrow`, `.mx-ro`, `.mx-warn`, tombol disabled).
3. Markup: `#agTip`, `#mxOv` (modal), `#aflNote`.
4. `agentRowHTML` + tooltip handler (delegasi `mouseover/mouseout/focusin/focusout` pada `#aflList` dan list dropdown A).
5. Refactor `renderAflyout` (assignee) pakai `agentRowHTML` + guard klik `full` + `bumpLoad`.
6. Ganti `<select id="asAgent">` → dropdown custom (pakai `agentRowHTML`); update `fillAssign`, `asCheck`, `asDo` + guard + `bumpLoad`.
7. Handler remove assignee (`data-rmasg`) → `bumpLoad(-1)`.
8. Modal Ubah Maksimum: open/validate/save/close + tombol pensil di flyout & panel.
9. Verifikasi CDP + vision; bersihkan probe.

## Verifikasi
- c16 (unassigned) → Add assignee: Sarah Kim `full` (tidak bisa dipilih), JDe & MC `warn` (kuning),
  JD & AL `ok`. Tanpa elemen counter di baris (assert tidak ada teks `x/y`).
- Hover Jessica Dean → tooltip "Sisa 4 percakapan…"; hover Sarah Kim → tooltip penuh; mouseleave menutup.
- Klik Sarah Kim → tidak masuk assignee, `#aflNote` muncul. Klik Jessica Dean → masuk; load 16→17,
  tooltip berubah "Sisa 3"; assign sampai penuh → baris berubah `full` tanpa reload.
- c12: MR & TD (full tetapi sudah assignee) tetap bisa di-uncheck; uncheck MR → sisa 1 → warna `warn`.
- A (menu baris): dropdown custom menampilkan state yang sama; pilihan `full` tidak bisa dipilih;
  guard submit menolak jika dipaksa via JS.
- Modal: pensil buka modal dengan "Batas Saat Ini" benar & read-only; Simpan disabled saat kosong /
  sama / ≤0 / non-angka; isi valid → aktif. Simpan Sarah Kim 15→20 → baris `full`→`warn`
  (sisa 5) langsung, toast benar. Batas baru < load → peringatan kuning muncul, tetap bisa simpan.
- Tutup via Batal/✕/Esc/overlay; panel Assigned to kembali terbuka.
- Screenshot: flyout (ok/warn/full + tooltip), modal kondisi awal (disabled) dan kondisi terisi.

## Risiko / trade-off
- **Warna saja** bisa terlewat (buta warna, layar sentuh tanpa hover) → mitigasi: ikon pada `full`,
  note saat klik, tooltip juga muncul saat fokus keyboard.
- Dropdown A diganti custom → perubahan lebih besar dari v1, tapi menghilangkan inkonsistensi
  visual antara dua titik assign.
- Dummy load tetap statis + delta (bukan hitung dari `ROWS`); reload = reset.
- Tooltip custom memerlukan penanganan posisi (flip di tepi viewport) dan penutupan saat scroll.

## Open Questions
1. **Warna `full` vs `warn`**: user menyebut "full atau hampir full → kuning". Rekomendasi:
   keduanya kuning, `full` lebih pekat + redup + tidak bisa dipilih (dua tingkat, satu keluarga warna).
   Setuju, atau `full` dibuat warna lain (merah/abu)?
2. **Ambang "hampir penuh"**: pakai `min(5, ceil(max×25%))` (rekomendasi) atau tepat 5 untuk semua?
3. **Lokasi tombol ubah max**: ikon pensil di flyout + panel (rekomendasi), atau tempat lain?
4. **Batas baru < percakapan aktif**: izinkan dengan peringatan (rekomendasi) atau blokir?
5. **Siapa boleh mengubah**: semua agent / hanya admin-supervisor? (prototype: tanpa pembatasan, kecuali diminta.)
6. **Nama member di modal**: tambahkan baris avatar+nama (rekomendasi) atau identik persis dengan gambar?
7. Collaborator & Create Ticket tetap di luar rule (sama seperti v1)?
