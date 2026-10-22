# All View — Adaptasi Auto-schedule + Visible Dates + Version Ordering (Plan)

**Tanggal:** 2026-10-22
**File target:** `Test/modules/ui-roadmap.js`
**Checkpoint:** git `60abafb` + backup `ui-roadmap.js.bak-20261022a`
**Status:** PLAN (belum eksekusi)

---

## Request user (verbatim)
1. All View bisa **adaptasi tanggal hasil auto-schedule**
2. **Semua yg sudah di-set visible** juga di All View
3. All View **urutkan task sesuai version**: ver aktif (2.8.3) paling atas di Now/Next, di bawahnya ver berikutnya yg masih open. Ver sebelumnya (sudah closed) di section Closed/Done.
4. (konfirmasi) Auto-schedule All View = rantai **estimate→schedule** yang SAMA, skip task tanpa estimate.

---

## Temuan analisa (dari kode + data backup 1552 WP)

### A. Struktur data
- WP punya `versionId` + `versionName` (OP native). Distribusi: 673 tanpa version, ~30 version (prod-2.0.0 … prod-2.10.0), 2.8.3 = 88 WP.
- `opRowView(wp)` baca `startDate/dueDate` dari **`opEdits` overlay → WP asli**. TIDAK merge `rmAutoResult`.
- `barQuarterEdit` (timeline All View, 4-quarter) pakai `v.startDate/dueDate` → otomatis ikut kalau opRowView di-upgrade.

### B. Status section (PENTING — mengoreksi asumsi user)
- `opBucketOf(wp)`: **opEdits.status override MENANG**, else `opStatusBucket(wp.statusName)` dari OP.
- **Realita data:** hanya **9 dari 374** task punya status override roadmap. **99.7% ikut OP status asli.**
- Mapping `OP_STATUS_BUCKET`:
  - `In progress/In testing/Developed/Waiting Merge Request/Tested/Test failed` → **now**
  - `New/Specified/In specification/Confirmed` → **next**
  - `On hold` → **backlog**
  - `Closed/Rejected` → **done**
- OP status distribusi: Closed=1115, New=249, In progress=46, Rejected=31, On hold=26, …

### C. Konsekuensi untuk Request #3
- **"Ver lama sudah closed di section Done" → SUDAH BENAR otomatis.** Task ver lama (2.0–2.7) mayoritas OP status `Closed` → bucket `done`. Tak perlu paksa.
- **Yang BELUM ada:** sort **by version DI DALAM tiap section**. Sekarang `opSortRows` = status→prio→metric, TANPA version.
- Jawaban Q1 user "now/next di-set dari roadmap" → **belum**; status datang dari OP. Kalau mau now/next benar-benar di-set dari roadmap, itu scope lain (bukan request ini) → **tidak diubah**, pakai status OP + override yang sudah ada.

---

## Keputusan (dari clarify)
- **Q1:** Section TETAP dari status (OP + override opEdits yang sudah ada). TIDAK hitung-ulang section dari version. (user: "now/next di-set dr roadmap harusnya, tp pastiin dulu" → dipastikan: mayoritas dari OP; biarkan apa adanya, jangan paksa.)
- **Q2:** Urutan antar-version = **nomor semantik** (2.8.3 < 2.9.0 < 2.10.0, parse angka). Version aktif = yang di-set di quarter link (mis. 2.8.3).
- **Q3:** Auto-schedule All View = **hitung sendiri**, rantai estimate→schedule SAMA, skip no-estimate.

---

## Rencana implementasi (additive, non-breaking)

### Fase 1 — opRowView adaptasi auto-schedule tanggal (Request #1 & #2)
- Upgrade `opRowView`: fallback tanggal `startDate/dueDate`:
  `opEdits (manual) > rmAutoResult[wpId] (auto, kalau rmAutoOn & !dropped) > wp asli`.
- Precedence identik Month View: manual menang, auto preview, keduanya kosong → tanggal OP asli.
- Efek: `barQuarterEdit` (bar 4-quarter All View) otomatis tampilkan auto-schedule date TANPA ubah barQuarterEdit.
- **Risiko:** opRowView dipakai LUAS (All + Month + push OP). Auto HANYA sebagai tampilan, JANGAN bocor ke push. → Cek: push OP baca dari opEdits langsung (bukan opRowView.startDate), ATAU tambah guard. **WAJIB verifikasi push tak ikut ketarik auto.**

### Fase 2 — Version aktif + ordering (Request #3)
- Tentukan **version aktif**: dari `qLink` quarter yang punya linked version (mvVerIds) → ambil versionName → parse nomor.
- Helper `rmVerRank(versionName)`: parse `prod-X.Y.Z` → tuple [X,Y,Z] untuk sort semantik. Non-version → paling akhir.
- Upgrade `opSortRows` (atau varian All-View-only `opSortRowsAllView`): tambah kunci version SETELAH status, SEBELUM prio:
  `status↑ → versionRank↑ (aktif dulu, lalu lebih baru) → prio↑ → metric↓`.
- Version aktif rank = 0 (paling atas), version > aktif urut naik, version < aktif (harusnya closed) tetap by rank tapi mayoritas sudah di section done.
- **Hanya untuk All View** (`groupOpByStatus(opSortRows(...))` di allGroups). Month View TIDAK diubah.

### Fase 3 — Auto-schedule All View (Request #4)
- Tambah toolbar auto-schedule di All View header (mirror Month View): checkbox Auto-schedule + anchor + ⚡ Schedule + Apply semua + Reset.
- Scope schedule All View: per version aktif (atau semua version?) → **perlu keputusan kecil**: All View lintas semua version. Schedule semua sekaligus? atau per version aktif saja?
  - Rekomendasi: **per version aktif** (konsisten anchor per-version). Schedule all = loop per version dengan anchor masing-masing. → konfirmasi saat eksekusi.
- Reuse `rmComputeSchedule` (sudah skip no-estimate via PlannerEngine line 208-213). Clamp window sama.

### Fase 4 — Verifikasi (browser session roadmap-proto)
- [ ] opRowView auto-date tampil di All View bar, manual tetap menang
- [ ] Push OP TIDAK ketarik auto (kritis — data safety)
- [ ] Sort: 2.8.3 di atas Now/Next, ver lebih baru di bawah, ver lama closed di Done
- [ ] Auto-schedule All View skip no-estimate, pakai jam estimate sama
- [ ] Regresi: Month View, bulk estimate, group modes, All View existing

---

## Rollback
git `60abafb` + backup `ui-roadmap.js.bak-20261022a`. Semua fase additive; opRowView change paling berisiko (dipakai luas) → test push OP wajib sebelum commit.
