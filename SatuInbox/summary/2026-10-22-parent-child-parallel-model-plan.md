# Model Parent+Child Paralel — Plan Detail (Roadmap render + schedule)

**Tanggal:** 2026-10-22
**File target:** `Test/modules/ui-roadmap.js` (+ mungkin `ui-planner.js`)
**Status:** ✅ Opsi C (label) + Scheduler Model B + Hybrid interaction SELESAI. Commit `f5eb74b`, `0b102e1`, `d5d5658`. Read-only dari OP.
**Checkpoint:** git `d928615` + backup `ui-roadmap.js.bak-20261022d`.

## ✅ EKSEKUSI Opsi C (2026-10-22) — commit `f5eb74b`
- Reuse `opTree` existing ({rows,byId,childrenOf,roots}). Tambah helper `opChildCount`, `opParentOf`, `opRelLabel`.
- Task cell (Month View + All View) jadi 2-baris: subject + sub-label.
  - Child: `↳ #<parentId> <parentSubject>` (abu-abu, ellipsis, title tooltip).
  - Parent (punya child): `⊞ N sub-task`.
- Grouping TIDAK diubah (flat), count section = parent+child otomatis.
- **Verifikasi (dashboard asli):** All View — badge "⊞ 4/10/3 sub-task", child "↳ #3305/#3727/#4528...". Month View 2.8.3 — 3 parent badge, 15 child label (match OP). Kategori + Status→Kategori mode — label persist, no error. Vision-confirmed: label rapi, tak overflow, NOW 29 (naik dari 18 = child ikut terhitung). Non-breaking.
- **Belum:** scheduler child-aware (jadwalkan leaf, parent opsional skip) — fase lanjut kalau perlu.

---

## Konteks & keputusan
- Request awal: journey PM→Dev→QA→Release per task (Model B, fase kaku).
- **Temuan cek OP 2.8.3 (id 89) + 2.8.4 (id 97):** child = **paket kerja / sub-fitur paralel**, BUKAN fase. Assignee beda per child, jalan paralel. Contoh: parent "Research strategy" → child {Conversation Breakdown→Aprizal, FDF→Aprizal, UI/UX Audit→Sabrina, realign→Dany}.
- **Keputusan user:** Model B ribet & tak cocok. Pilih **Model parent+child paralel**: parent bar agregat, child sub-bar paralel, tiap child assignee+timeline sendiri, scheduler isi yg kosong.

## Data OP (fakta, 1557 WP)
- 2.8.3: 51 WP, 36 root, 15 child, 3 parent punya child. Child type: Task 8, Feature 7. 10/15 child punya tanggal.
- 2.8.4: 20 WP, 6 root, 14 child, 2 parent punya child. Child type: Feature 12, Task 2. 8/14 child punya tanggal.
- Parent type campuran: Epic/Task/Feature. Child type campuran: Feature/Task. **Bug** = type Bug (bisa child / standalone).
- OP native: `_links.children[]`, `parentId`/`parentName` (sudah di cache), `derivedStartDate`/`derivedDueDate` (agregat child).

---

## Model render (target)

### Hirarki tampilan
```
▸ PARENT (fitur besar)      [bar agregat: derivedStart→derivedDue, atau min/max child]
   ├─ child A (paket kerja) [sub-bar: tanggal sendiri, assignee A]  ← paralel
   ├─ child B               [sub-bar: tanggal sendiri, assignee B]  ← paralel
   └─ child C               [sub-bar]
```
- Parent row = collapsible (klik expand → tampil child sub-rows). Default collapsed (hemat ruang, 1557 WP).
- Parent bar = **read-only agregat** (span = min(child start) .. max(child due), atau pakai `derivedStartDate/dueDate` OP kalau ada).
- Child sub-bar = **paralel** (tiap child baris sendiri di bawah parent, bar di timeline posisi tanggalnya). Child bisa overlap waktu (beda orang).
- Assignee tampil per child (avatar), bukan digabung parent.

### Precedence tanggal child (per child)
`manual (opEdits startDate/dueDate) > auto (rmAutoResult) > OP asli (wp.startDate/dueDate) > kosong`
- Konsisten dengan single-WP sekarang. Parent agregat dihitung dari child hasil precedence.

### Scheduler (child yg kosong)
- Scheduler jadwalkan **child** (bukan parent) yang belum punya tanggal, pakai estimate per child (devHours/qaHours dari estimate roadmap), skip no-estimate.
- Parent TIDAK dijadwalkan langsung — tanggalnya turunan dari child.
- Child paralel: scheduler tetap serial per-resource (lane dev/qa), tapi antar-child beda assignee → bisa paralel kalau lane cukup. (Model lane existing sudah dukung ini via people di Planner.)

---

## Fase implementasi

### Fase 1 — Data: bangun pohon parent→child
- Dari `opCache.rows` + `parentId`. Bangun map `childrenByParent[parentId] = [wp...]`.
- Tandai row: `isParent` (punya child di set tampil), `isChild` (punya parentId yg ada di set).
- Scope: Month View (per version) + All View.

### Fase 2 — Render nested (Month View dulu)
- renderMonthRow: kalau `isParent` → row parent + tombol expand. Saat expand → render child sub-rows (indent).
- Parent bar = agregat (read-only, warna beda / lebih tipis). Child bar = drag-able seperti sekarang (precedence manual>auto>OP).
- Child row: indent + assignee avatar + sub-bar di timeline real-date (reuse komponen bar existing).

### Fase 3 — Parent agregat + derived
- Hitung parent span dari child (min start, max due) ATAU pakai `derivedStartDate/dueDate` OP.
- Parent bar read-only (drag di parent = no-op, atau geser semua child? → default no-op, aman).

### Fase 4 — Scheduler child-aware
- rmComputeSchedule: jadwalkan child (leaf) yg kosong, bukan parent. Parent di-skip dari penjadwalan.
- Estimate per child (devHours/qaHours). Standalone WP (tanpa child & bukan child) tetap dijadwalkan seperti sekarang.

### Fase 5 — All View
- Terapkan nesting + agregat yg sama. Gabung dengan version-ordering plan (2026-10-22-all-view-version-ordering-plan.md) kalau dieksekusi bareng.

### Fase 6 — Verifikasi (browser roadmap-proto)
- [ ] Parent expand → child sub-rows muncul, indent benar
- [ ] Child sub-bar di posisi tanggal benar, paralel (overlap OK)
- [ ] Parent bar = agregat child (span benar)
- [ ] Precedence manual>auto>OP per child
- [ ] Scheduler isi child kosong, skip no-estimate, parent tak dijadwalkan
- [ ] Assignee per child tampil
- [ ] Regresi: single-WP (tanpa child) tetap jalan; bulk estimate; push OP tak ketarik auto; drag child commit opEdits
- [ ] Push OP: child push kirim tanggal child-nya sendiri (bukan parent agregat)

---

## INTERAKSI DENGAN GROUP MODE (Status | Kategori | Status→Kategori) — KRITIS

Roadmap punya 3 group mode (`groupMode`): `status` (default), `category`, `status-category` (nested 2 level). Semua grouping function (`groupOpByStatus/groupOpByCategory/groupOpStatusThenCategory`) **mem-flatten semua WP ke bucket — TIDAK sadar parent-child**. Render loop: `crows.map(wp => renderMonthRow(wp))` flat.

### Masalah kalau nesting parent-child ditambah naif:
1. **Parent & child nyasar ke grup beda.** Parent status "In progress"→NOW, child status "New"→NEXT. Child terlepas dari parent → nesting hancur.
2. **Group Kategori:** parent & child bisa beda kategori (kategori dari keyword subject) → child pindah kategori lain, lepas dari parent.
3. **Status→Kategori:** sudah 2 level grup. + parent→child = **4 level** (status→kat→parent→child) → terlalu dalam, berantakan.
4. **Count/done%/KPI** per grup dihitung dari flat rows → kalau parent+child dobel-hitung atau child tersembunyi, angka salah.

### Opsi resolusi (perlu keputusan)
**Opsi A — Child selalu mengikuti parent (grup by PARENT):**
- Grouping beroperasi pada **parent/root saja**. Child TIDAK masuk grouping langsung — selalu di-render nested di bawah parent-nya, apa pun group mode.
- Status/kategori grup = status/kategori **parent**. Child muncul di bawah parent walau status/kategori-nya beda.
- Pro: nesting utuh di semua mode. Con: child yang "beda status" tak kelihatan di section status-nya sendiri (tapi ini konsisten — child milik parent).

**Opsi B — Flat saat grouping non-default:**
- Nesting parent-child HANYA aktif di group mode `status` (atau saat "no group"). Di mode `category`/`status-category` → tampil flat (seperti sekarang), nesting non-aktif.
- Pro: simpel, tak ubah mode kategori. Con: inkonsisten (nesting hilang saat ganti mode).

**Opsi C — Child ikut grup sendiri + tautan visual ke parent:**
- Child tetap masuk grup sesuai status/kategori-nya (flat), tapi diberi indikator "↳ bagian dari #parent". Tak nested fisik.
- Pro: tiap WP di section yg benar menurut status-nya. Con: tak ada sub-bar nested; parent agregat sulit.

### ✅ KEPUTUSAN USER (2026-10-22): **Opsi C** + count = **parent + child**
- **Opsi C dipilih:** child ikut grup status/kategori-nya **sendiri** (flat, bukan nested fisik), diberi label **"↳ #parentId <parentSubject>"** sebagai tautan visual ke parent.
- **Count section = parent + child** (semua WP dihitung; NOW 18 = total WP status now termasuk child yg status now).
- **Konsekuensi desain (penting):**
  - Grouping function TIDAK diubah — tetap flat per WP (parent & child dua-duanya masuk bucket sesuai status/kategori masing-masing). Minim perubahan, non-breaking.
  - Tiap WP tampil di section yg benar menurut STATUS-nya sendiri (parent di section-nya, child di section-nya — bisa beda section).
  - Child dapat **badge/label tautan** "↳ bagian dari #<parentId>" di barisnya (mis. di kolom Task, kecil, abu-abu). Klik → scroll/expand ke parent (opsional, fase lanjut).
  - Parent yg punya child dapat indikator "N sub-task" + (opsional) ikon expand untuk highlight child-nya.
  - **Timeline:** karena TAK nested fisik, tiap WP (parent & child) punya bar sendiri di barisnya (precedence manual>auto>OP). Parent bar = tanggal parent sendiri (BUKAN agregat), child bar = tanggal child sendiri. → lebih sederhana, konsisten dgn single-WP sekarang.
  - **Parent agregat bar DIBATALKAN** (karena flat, tiap WP bar sendiri). Kalau mau lihat rentang total fitur → lihat parent + semua child-nya tersebar di section masing-masing (tautan label menghubungkan).
- **Dampak revisi ke rencana:** Model jadi JAUH lebih ringan — tak perlu bangun pohon nested render, tak perlu parent agregat, tak perlu ubah grouping. Cukup:
  1. Map `childrenByParent` + `parentById` (untuk label tautan).
  2. Tambah label "↳ #parent" di child row + "N sub-task" di parent row.
  3. Scheduler: jadwalkan tiap leaf WP (yg tak punya child) seperti biasa; parent yg punya child → opsional skip dari penjadwalan (tanggal parent = manual/OP, bukan auto) ATAU tetap dijadwalkan sendiri. → putuskan saat eksekusi.
  4. Count section sudah parent+child by default (grouping flat existing) — TAK perlu ubah. ✓

---

## Pertanyaan terbuka (saat eksekusi)
1. Parent bar: pakai `derivedStartDate/dueDate` OP (native agregat) atau hitung sendiri min/max child? (OP derived bisa aneh — WP #4625 derived 2036, data test). → Rekomendasi: hitung sendiri dari child yg in-window, abaikan OP derived yg ngawur.
2. Drag parent bar: no-op (aman) atau geser semua child proporsional? → default no-op.
3. Child yg juga punya cucu (nested >2 level): dukung rekursif atau cukup 2 level? → data sekarang 2 level; mulai 2 level, rekursif nanti kalau perlu.
4. Standalone WP (bukan parent, bukan child) → render seperti sekarang (flat). Pastikan tak berubah.

---

## Risiko & mitigasi
- **opRowView dipakai luas (termasuk push OP):** child tanggal dari precedence — pastikan push kirim tanggal yg benar per WP, TIDAK ketarik parent agregat atau auto. WAJIB test push.
- **Performa 1557 WP + nesting:** default collapsed, render child hanya saat expand. Hindari node ledakan.
- **OP derived ngawur (2036):** jangan percaya `derivedStartDate` buta; clamp window seperti scheduler.
- **Non-breaking:** single-WP flat view harus identik. Nesting additive, gated oleh "punya child".

## Rollback
git checkpoint + backup file sebelum eksekusi. Semua additive; opRowView/scheduler change = titik risiko → test push OP + single-WP regresi sebelum commit.
