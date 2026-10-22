# Journey 4-Fase (PM→Dev→QA→Release) — Analisa & Review

**Tanggal:** 2026-10-22
**File target:** `Test/modules/ui-roadmap.js` + `Test/modules/ui-planner.js`
**Status:** ANALISA (belum eksekusi)

---

## Request user (verbatim)
Journey: request masuk → PM analisa → analisa selesai → dev mulai → dev selesai → QA mulai → QA selesai → release.
Setiap fitur/task perlu sub-task masing-masing agar punya **timeline sendiri**:
- Parent task
  - PM
  - Dev
  - QA
  - Release

---

## Temuan (dari kode + data 1552 WP)

### A. Model SEKARANG
- **Estimate** = 2 fase: `devHours` + `qaHours`. TIDAK ada PM, tidak ada Release.
- **Scheduler** (`PlannerEngine.computeSchedule`): per task → 1 bar dev + 1 bar QA, **dev→QA sekuensial** (QA mulai setelah dev selesai). Hasil: `{devStart, devEnd, qaStart, qaEnd}`.
- **Lane/role**: hanya `dev` + `qa`. 1 task = 1 baris = 1 bar gabungan (biru dev + hijau QA).
- **Render**: 1 WP = 1 row, bar di kolom timeline.

### B. Struktur parent-child OP
- **SUDAH ADA** 71 WP punya `parentId`, TAPI untuk **feature breakdown** (parent "Satuinbox x Lincah" → child "10A Integration", "9A Update Team Inbox"…).
- **0 child** bernama PM/Dev/QA/Release. Struktur fase yang diminta BELUM ADA.
- Type OP: Feature(189), Task(606), Bug(635), Milestone(16), User story(99), Epic(7).
- **Konflik:** kalau fase (PM/Dev/QA/Release) dibuat sebagai child WP, akan tabrakan dengan hierarki feature-breakdown yang sudah dipakai.

### C. Gap vs request
- Request = 4 fase berurutan, tiap fase **timeline sendiri** (bar terpisah).
- Sekarang cuma 2 fase (dev, qa) dan render-nya 1 bar gabungan per task.

---

## KEPUTUSAN USER (2026-10-22, setelah clarify + cek OP)
- **Pendekatan 2** dipilih (child WP asli di OP), TAPI **create WP di-handle user manual dari OP** — roadmap TIDAK menulis OP.
- Struktur: **Parent = type Feature (= fase PM/analisa)**, **child = type Task (Dev/QA/Release)**, **Bug = type Bug** (bisa child Feature atau standalone).
- Parent yang SUDAH punya child feature-breakdown → **skip, jangan disentuh**.
- Untuk prod-2.8.3 existing → **TIDAK dieksekusi**; user rapihkan parent-child manual di OP.
- **Tugas roadmap sekarang (read-only):** BACA struktur parent→child dari OP, render parent row + sub-bar fase per child, scheduler urut PM→Dev→QA→Release.
- Fase PM = punya pmHours (AI estimate). Release = fase berdurasi (releaseHours).

## TEMUAN OP NATIVE (cek WP #4625 via MCP)
- OP punya parent-child **native**: `_links.children[]`, `_links.parent`, `addChild`, `changeParent`. Roadmap sudah serap → `parentId`/`parentName`.
- OP auto-hitung `derivedStartDate`/`derivedDueDate` parent dari agregat children.
- Ada `projectPhase`/`projectPhaseDefinition` (fitur OP phase) — saat ini NULL, belum dipakai.
- **PENTING:** parent-child OP = hierarki saja, **TIDAK menyimpan peran fase**. Child cuma "anak", tak ada label Dev/QA/Release. Type child semua Task.
- Type OP tersedia: Feature(4), Task(1), Bug(7), Milestone(2), User story(6), Epic(5). **Tak ada type Dev/QA/Release native.**

## GAP KONVENSI (butuh keputusan final)
Karena OP parent-child tak menyimpan peran fase & child semua type Task:
**Bagaimana roadmap bedakan child = Dev vs QA vs Release?** Opsi penanda:
- (a) dari **status** child: dev-ish (In progress/Developed/Waiting Merge Request) → Dev; qa-ish (In testing/Tested/Test failed) → QA; Closed/Confirmed → Release. Tapi status BERUBAH seiring waktu → fase tak stabil.
- (b) dari **nama** child (subject diawali Dev/QA/Release) → eksplisit, stabil, tapi user harus namai konsisten saat create.
- (c) dari **urutan** child (startDate/createdAt) → child ke-1 Dev, ke-2 QA, ke-3 Release → fragile.
- **Rekomendasi: (b) nama** untuk WP baru (user sudah bilang "untuk yg baru bisa di-adjust namanya"), dengan (a) status sebagai fallback untuk yang belum dinamai.

---

## DUA PENDEKATAN (keputusan arsitektur — beda besar) [HISTORIS]

### PENDEKATAN 1 — Fase sebagai "virtual sub-bar" (TANPA bikin WP baru di OP)
- 1 WP tetap 1 parent row. Di bawahnya render **4 sub-bar fase** (PM/Dev/QA/Release) di timeline, masing-masing punya start/end sendiri.
- Scheduler diperluas: dari {dev,qa} → {pm, dev, qa, release}, 4 fase sekuensial. Tambah `pmHours` + `releaseHours` (atau release = milestone 0-durasi).
- Estimate diperluas: `pmHours`, `devHours`, `qaHours`, (release biasanya fixed/0).
- **Data OP TIDAK berubah** — fase hidup di overlay lokal (IDB), seperti devHours/qaHours sekarang.
- **Pro:** non-destruktif ke OP, reversible, tak tabrakan feature-breakdown, effort sedang.
- **Con:** fase tak jadi WP OP asli (tak bisa assign orang per-fase di OP; tapi bisa di overlay lokal).

### PENDEKATAN 2 — Fase sebagai WP child asli di OP (bikin 4 sub-WP per parent) ← DIPILIH (create manual)
- Tiap parent → create child WP di OP (Dev/QA/Release), masing-masing startDate/dueDate/assignee sendiri. Parent = PM.
- **Pro:** fase jadi first-class OP (assign orang, track di OP, native Gantt OP).
- **Con:** (1) menulis masif ke OP → **dimitigasi: user create manual, roadmap read-only**. (2) tabrakan feature-breakdown existing → **dimitigasi: skip parent yg sudah punya child**. (3) butuh konvensi penanda fase (gap di atas).


---

## Rekomendasi
**Pendekatan 1** (virtual sub-bar fase). Alasan:
- Konsisten dengan arsitektur existing (estimate & schedule sudah overlay lokal, bukan tulis OP).
- Non-destruktif, reversible, zero-risk ke data OP + feature-breakdown.
- Render: parent row → expand → 4 sub-bar fase di timeline (PM biru muda, Dev biru, QA hijau, Release ungu/diamond).

### Scope Pendekatan 1 (kalau disetujui)
1. **Estimate** tambah `pmHours` (+ release biasanya 0/milestone). → extend form estimate + `/api/dashboard/estimate` context + fallback preset.
2. **Scheduler** `computeSchedule`: 4 fase sekuensial `pmStart→pmEnd→devStart→…→releaseEnd`. Role baru: `pm` (+ release = titik, bukan lane). Hasil `{pmStart,pmEnd,devStart,devEnd,qaStart,qaEnd,releaseAt}`.
3. **Planner**: tambah role `pm` (dan definisi release — milestone otomatis setelah QA).
4. **Render** Month View + All View: parent bar + 4 sub-bar fase (atau expand-to-show-phases).
5. **Precedence manual tetap**: user bisa override tanggal per-fase.

### Pertanyaan terbuka (perlu keputusan)
- **Release** = milestone 0-durasi (titik) atau fase berdurasi (butuh releaseHours)?
- **PM** butuh estimate jam sendiri (pmHours via AI estimate) atau fixed preset?
- Fase ditampilkan **selalu** (4 sub-row per task) atau **on-expand** (hemat ruang)?
- Role PM di Planner: 1 orang PM default atau multi?

---

## Rollback
git checkpoint sebelum eksekusi + backup file. Pendekatan 1 additive (fase = overlay baru, tak ubah devHours/qaHours existing). Pendekatan 2 TIDAK direkomendasi (tulis OP masif).
