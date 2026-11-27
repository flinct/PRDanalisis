# Plan: Member Max Percakapan — Blokir Assign Saat Penuh

> SUPERSEDED oleh v2 (`2026-11-18_agent-max-conversation-v2-color-and-edit-modal.md`) — counter diganti warna + modal Ubah Maksimum.
> Status: PLAN ONLY (belum ada perubahan kode). Target file:
> `prototypes/new prototype satuinbox/inbox-room-misdelivery-clone.html`

## Goal
Tiap member punya batas maksimal percakapan aktif. Jika sudah mencapai batas, member itu
**tidak bisa di-assign ke percakapan baru**, dan user langsung tahu alasannya di titik pemilihan
(bukan baru gagal setelah klik Assign).

## Rule (sesuai request)
- `load(member)` = jumlah percakapan yang sedang di-assign ke member (sebagai assignee).
- `penuh(member)` = `load >= max`.
- Member penuh **tidak bisa dipilih** sebagai assignee untuk percakapan yang belum memuat dia.
- Pengecualian wajib: member yang **sudah** assignee di percakapan ini tetap tampil normal
  (tidak diblokir, boleh di-uncheck). Kalau di-uncheck lalu load turun < max, boleh dipilih lagi.

## Titik assign yang ada sekarang (hasil baca kode)
| # | Titik | Lokasi | Perilaku sekarang |
|---|---|---|---|
| A | Menu baris → "Assign to team inbox" → select `#asAgent` | `fillAssign()` ~L2011, `asDo` ~L2024 | `<select>` semua `AGENTS`, tanpa validasi |
| B | Panel Assigned to → "+ Add assignee" → flyout `#aflyout` mode `assignee` | `renderAflyout()` ~L2210, handler `#aflList` ~L2247 | toggle checkbox bebas |
| C | Panel → "+ Add collaborator" → flyout mode `collaborator` | sama dengan B | toggle bebas |
| D | Modal Create Ticket → Assignee | blok `TK_*` | assign ke **tiket**, bukan percakapan |

Rekomendasi cakupan: **A + B** wajib. C dan D di luar scope kecuali dikonfirmasi (lihat Open Questions).

## Desain UX (rekomendasi)
Prinsip: cegah di awal + jelaskan alasan + tetap validasi saat submit.

1. **Di list pilihan: tampilkan kapasitas, disable yang penuh.**
   - Flyout (B): tiap baris agent dapat meta kecil kanan `12/20`. Yang penuh: baris abu-abu
     (opacity ~.55, cursor `not-allowed`), avatar tetap, badge merah-muda **"Penuh 20/20"**
     menggantikan checkbox.
   - Select (A): `<option disabled>` dengan teks `Michael Robinson — Penuh (20/20)`;
     option normal `Ava Lee — 12/20`.
2. **Klik baris penuh → feedback inline, bukan diam.**
   - Flyout: strip pesan di bawah list (`#aflNote`, merah lembut):
     "**Michael Robinson** sudah mencapai batas maksimal percakapan (20/20). Pilih member lain
     atau tunggu ada percakapan yang selesai." Hilang saat klik/ketik lain (atau 4 dtk).
   - Select (A): hint di bawah select (`#asNote`) dengan teks yang sama.
3. **Guard kedua saat submit** (meniru validasi BE, anti race): `asDo` dan handler flyout
   cek ulang `penuh()`; kalau penuh → batal + toast error "Gagal assign: <nama> sudah penuh",
   render ulang list.
4. **Counter live**: assign menambah load, remove menurunkan load, sehingga demo konsisten
   (assign sampai penuh → baris berubah jadi "Penuh" tanpa reload).
5. **Panel Assigned to (read-only info)**: opsional tampil `12/20` kecil di chip assignee.
   Default: tidak (YAGNI), kecuali diminta.

## Perubahan data
- `AGENTS` (L1506): tambah `max` per member (batas berbeda per member supaya realistis).
- Konstanta `AGENT_LOAD` dummy (load awal, **sudah termasuk** percakapan yang memang
  mereka pegang di data dummy):
  - `ag-mr` Michael Robinson → 20/20 (penuh) — dan merupakan assignee default c12
    (menguji pengecualian "sudah assignee").
  - `ag-td` Thomas Dawson → 8/8 (penuh, max berbeda) — assignee default c12 juga.
  - `ag-sk` Sarah Kim → 15/15 (penuh) — **bukan** assignee di mana pun; ini yang dipakai
    demo di c16 (unassigned) karena tidak ada pengecualian.
  - sisanya longgar (mis. JD 14/20, AL 12/20, JH 9/20, JDe 3/20, MC 6/10).
  - Catatan: ini dummy by design, sama seperti inkonsistensi data lain di prototype.
- State: `S.loadDelta = {}` (per agent: +/− akibat assign/remove di sesi ini).
- Helper (satu sumber kebenaran, DRY):
  ```js
  function agLoad(id){ return AGENT_LOAD[id] + (S.loadDelta[id]||0); }
  function agMax(id){ return agById(id).max; }
  function agFull(id, convAsg){            // convAsg = ASG percakapan aktif
    if (convAsg.assignees.indexOf(id) >= 0) return false;   // pengecualian
    return agLoad(id) >= agMax(id);
  }
  function bumpLoad(id, d){ S.loadDelta[id] = (S.loadDelta[id]||0) + d; }
  ```

## Langkah implementasi (urut)
1. Tambah `max` ke `AGENTS` + `AGENT_LOAD` + `S.loadDelta` + helper `agLoad/agMax/agFull/bumpLoad`
   (dekat L1506–1517).
2. CSS: `.af-ag.full` (opacity, cursor not-allowed, hover tanpa bg), `.af-cap` (meta `12/20`),
   `.af-full-badge` (pill "Penuh 20/20"), `.af-note` (strip pesan), `.as-note` (hint select).
3. Markup: tambah `<div class="af-note" id="aflNote">` di bawah `#aflList` (L~1139);
   tambah `<div class="as-note" id="asNote">` di bawah `#asAgent` (blok `#subAssign` L1048).
4. `renderAflyout()` (mode `assignee`): per agent hitung `agFull`; tambah kelas `full`,
   cap `load/max`, badge Penuh, sembunyikan `af-ck` untuk yang penuh. Mode `collaborator`
   tidak berubah (default rule).
5. Handler `#aflList` (mode `assignee`): kalau `!on && agFull` → tampilkan `#aflNote`,
   `return` (tidak toggle). Kalau toggle sukses: `bumpLoad(id, +1)` saat tambah,
   `bumpLoad(id, -1)` saat lepas, lalu re-render.
6. Handler remove (`data-rmasg`, ~L2234): `bumpLoad(id, -1)`.
7. `fillAssign()` (A): opsi agent dengan teks `Nama — load/max`; yang penuh `disabled`
   + suffix "Penuh". `asAgent change` tetap pakai `disabled` bawaan browser
   (tidak bisa dipilih); `#asNote` diisi jika pilihan terakhir ditolak (opsional via
   handler klik pada select).
8. `asDo` (A): guard `agFull` sebelum commit; gagal → toast error + `fillAssign()`.
   Sukses → `bumpLoad(aid, +1)` (dan `-1` untuk agent lama bila `r.agents` sebelumnya ada).
9. Sinkronisasi per-percakapan: pastikan `agFull` selalu memakai `ASG` percakapan aktif
   (c16 unassigned vs c12 default) agar pengecualian benar.
10. Verifikasi (lihat bawah), bersihkan probe.

## Verifikasi (CDP headless + vision, sesuai alur biasa)
Assertion yang harus lolos:
- c16 (unassigned) → "+ Add assignee": Sarah Kim, Michael Robinson, Thomas Dawson tampil
  **Penuh**, checkbox hilang, kelas `full`; Ava Lee normal dengan `12/20`.
- Klik Sarah Kim → tidak masuk daftar assignee, `#aflNote` muncul dengan nama + `15/15`.
- Pilih Ava Lee → masuk, load AL naik 12→13.
- c12 (default): Michael Robinson & Thomas Dawson **tidak** ditandai penuh (sudah assignee);
  uncheck MR → load 20→19; check lagi → diterima (20/20).
- Setelah uncheck MR di c12 lalu buka c16: MR boleh dipilih (19/20) — counter lintas
  percakapan konsisten.
- Menu baris → Assign to team inbox (A): option penuh `disabled` dengan teks "Penuh";
  `asDo` tidak aktif untuk pilihan penuh; guard submit menolak jika dipaksa via JS.
- Collaborator flyout tetap bebas (kecuali diputuskan lain).
- Screenshot: flyout dengan baris Penuh + note; select dengan option Penuh.

## Risiko / trade-off
- **Select native**: option disabled tampil abu-abu tapi tidak bisa menampilkan badge
  berwarna. Alternatif: ganti ke dropdown custom (reuse `.af-ag`) agar konsisten dengan flyout
  — lebih konsisten, tapi perubahan lebih besar. Rekomendasi: tetap select dulu.
- **Definisi load** di data dummy tidak dihitung dari `ROWS` (itu hanya 16 baris) — memakai
  angka statis + delta supaya demo terkontrol. Dokumentasikan agar tidak dikira bug.
- Tidak ada penyimpanan: reload = counter reset (sesuai prototype lain).

## Open Questions (perlu keputusan sebelum eksekusi)
1. **Collaborator** ikut dihitung/diblokir max? Rekomendasi: **tidak** (max hanya untuk assignee utama).
2. **Create Ticket → Assignee** (D) ikut aturan ini? Rekomendasi: **tidak** (rule bicara percakapan).
3. Hitung load hanya percakapan **Terbuka**? Rekomendasi: ya — percakapan Tertutup tidak membebani.
4. Ada **override admin** (boleh paksa assign walau penuh)? Rekomendasi: tidak untuk prototype.
5. Penuh = `>=` max (assign ke-21 ditolak jika max 20)? Rekomendasi: ya.
6. Mau tampil **kapasitas `x/y` untuk semua member** (rekomendasi) atau hanya label "Penuh"?
