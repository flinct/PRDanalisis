# Perbandingan Platform Workload & Timeline Planning — Referensi untuk QA Browser Planner

> **Jenis dokumen:** reference (non-decision-bearing) — benchmark eksternal + rencana penerapan fitur ke QA Browser Planner.
> **Author:** Dany Christian (Product Manager) · disusun oleh Hermes Agent
> **Tanggal:** 2026-10-15
> **Scope:** membandingkan cara platform eksternal menghitung *workload vs kapasitas* dan *membagi timeline* (auto-scheduling/alokasi), lalu memetakan fitur mana yang layak diterapkan ke `Test/modules/ui-planner.js` (QA Browser → Planner → Capacity Analysis + Scheduler).

---

## 1. Ringkasan Eksekutif

- Kategori tools yang relevan ada **4 lapisan**: (1) *resource scheduling specialist* (Float, Runn, Resource Guru, Ganttic), (2) *PM tool dengan auto-scheduler* (Jira Advanced Roadmaps, MS Project, ClickUp/Asana/monday), (3) *AI calendar auto-scheduling* (Motion, Reclaim, Clockwise), (4) *enterprise scenario/PPM* (Epicflow, Saviom, Kantata) + *open-source solver* (Timefold/OptaPlanner).
- QA Browser Planner saat ini **sudah setara "micro-level staffing tool"** (Float/Resource Guru class) dalam hal model jam-orang + kapasitas per-orang + absen. Yang **belum ada**: horizon per-window (mingguan), deadline-aware scheduling, resource leveling, what-if scenario, planned-vs-actual.
- Mekanisme hitung kapasitas semua tools pada dasarnya sama: `kapasitas = hari-kerja efektif × jam/hari × faktor produktivitas`, dan `utilisasi = beban / kapasitas`. Perbedaan besar ada di **cara membagi timeline**: first-come-by-rank (Jira AR), leveling dengan delay/split (MS Project), drag-allocation blok jam (Float/Runn), backward-from-deadline (Motion), constraint-solver optimasi (Timefold).
- Rekomendasi penerapan: **jangan adopsi model sprint/velocity** (QA Browser bukan Scrum tool) — adopsi pola MS Project (leveling + priority) dan Motion (deadline backward) karena paling cocok dengan scheduler greedy yang sudah ada.

---

## 2. Baseline: Model QA Browser Planner Saat Ini

Sumber: `Test/modules/ui-planner.js` (engine baris 29–279, `capStats` baris 432–463).

```
WORKLOAD                          KAPASITAS
Σ devHoursOf(t)                   Σ workdaysForPerson(p, bulan)   ← weekend + absen di-skip
Σ qaHoursOf(t)                    × workHoursPerDay (8)
  (null = belum diestimasi,       × cap multiplier (0.8)
   TIDAK ikut dijumlah)           → jam-orang
        \                            /
         \                          /
          → util% = load/cap × 100, over = load − cap

TIMELINE (computeSchedule, baris 187–240):
greedy scheduler → urut status > prio > metric, dependency-aware,
1 task = 1 lane orang (dev → QA sequential), absen-aware,
hari = ceil(jam / workHoursPerDay), Apply → start/due ke overlay roadmap
```

Fitur yang sudah ada: unit jam-orang selaras OP `estimatedTime`, editable hours per task, cap multiplier, roster dev/qa + absen lokal, dependency handling (termasuk deteksi buntu/circular), filter tabel, Apply snapshot ke IDB.

---

## 3. Landscape Platform (4 Kategori)

### 3.1 Resource Scheduling Specialist ("micro level" — orang × minggu/bulan)

| Tool | Cara hitung kapasitas | Cara bagi timeline | Harga (publik, Okt 2026) | Rating |
|---|---|---|---|---|
| **Float** | jam per-orang vs availability (PTO/holiday mengurangi kapasitas otomatis) | drag-and-drop allocation blok jam/% per minggu, split allocation antar project | dari $7–7.50/scheduled user/bln (Pro $12) | G2 4.3 (2.100+), Capterra 4.5 |
| **Resource Guru** | availability bar per orang + resource (ruang/alat) | booking calendar; **menolak overbooking** (waiting list), clash detection | $5–12/person/bln | G2 4.6, Capterra 4.7 |
| **Runn** | jam tersedia vs planned; tiap jam punya rate & cost | alokasi % per orang per project/phase, **tentative projects + saved scenarios**, placeholder untuk hire yang belum ada | dari $7–10/resource seat/bln | Capterra 4.8 |
| **Ganttic** | utilization per resource (orang + alat) | resource-centric Gantt multi-minggu, scenario ("what-if") planning, skill-based allocation | free ≤10 resource; $25/bln/20 resource | — |
| **Teamwork / Toggl / Hub Planner** | workload planner jam vs available hours | timeline per assignee, tentative work | Teamwork $9.99+, Toggl $9–16 | — |

Pola bersama:
- Kapasitas = *availability* per orang (working hours − PTO/holiday) × window.
- Beban = alokasi jam yang di-*drag* ke timeline, bukan otomatis dari estimasi task (kecuali Teamwork yang menarik dari task estimate).
- Planned vs actual datang dari time tracking bawaan → feedback loop estimasi (Harvest Forecast bahkan menyesuaikan estimasi berdasarkan histori actual).

### 3.2 PM Tool dengan Auto-Scheduler

**Jira Advanced Roadmaps** (paling dekat dengan kebutuhan QA Browser):
- Kapasitas: Scrum = velocity (default 30 story points/sprint) atau weekly capacity × minggu; Kanban = weekly capacity (default 200 jam/minggu, iterasi 1 minggu).
- Auto-scheduler menghitung agregat dari: tanggal task, estimasi, kapasitas & velocity team, dependency, ranking. **Alokasi first-come-first-serve berdasar rank** (atas ke bawah), task level rendah (story) didahulukan daripada epic; asumsi **1 orang = 1 story** pada satu waktu (paralel = jumlah anggota team).
- Task tanpa estimasi tetap bisa dijadwalkan by date tapi **tidak mengonsumsi kapasitas** (sama persis dengan model QA Browser).
- Cyclical dependency **di-ignore**, sprint aktif **tidak pernah ditimpa** (mirip guard "stale preview" QA Browser saat ganti workHoursPerDay).
- Kelemahan: kapasitas melekat ke *team*, bukan individu; hasil auto-schedule ke "projected sprint" tidak tercerita akurat di kapacity bar.

**Microsoft Project (Resource Leveling)** — mesin paling matang untuk "pembagian timeline":
- Model: `Work = Duration × Units` (effort-driven). Kapasitas per resource = Max Units × calendar (kalender libur per-orang/regional).
- **Resource leveling** menyelesaikan over-allocation dengan **menunda atau memecah (split) task** — tidak mengganti orang. Deteksi over-allocation bisa per menit/jam/hari/minggu.
- Urutan leveling (tie-breaker): Priority 1000 (= jangan disentuh) > task manual > task yang sudah mulai > leveling order (ID / Standard: dependency+slack+tanggal+prioritas / Priority-first) > durasi > ID.
- Task prioritas 0–1000 (default 500); task dengan slack panjang & mulai belakangan didahulukan untuk digeser. "Level only within available slack" menjaga end-date project.
- Assignment contour: sebaran kerja per hari bisa front-loaded/back-loaded (berguna untuk siklus testing).

**Generals (ClickUp, Asana, monday, Smartsheet, Wrike):** workload *view* di atas task management — kapasitas per-orang vs assigned hours per hari/minggu/bulan. Asana Capacity Planning & monday AI schedule agent hanya di tier Enterprise. Cukup kalau task sudah hidup di situ; bukan mesin scheduling.

### 3.3 AI Calendar Auto-Scheduling (task-level placement)

- **Motion** ($19–34/bln): auto-schedule task ke slot kalender berdasar **deadline proximity + priority + estimasi durasi + dependency + working hours**. Backward-planning dari due date; flag *at-risk* jauh sebelum deadline; dynamic rescheduling otomatis saat ada meeting baru; team-level workload balancing (reassign ke yang <60% utilisasi, dengan approval). Task 3 jam hanya masuk slot ≥3 jam (anti-fragmentasi).
- **Reclaim.ai** ($8–12): habit/focus-time scheduling + buffer policy di atas Google/Outlook Calendar; task hanya rekomendasi saat focus time (bukan named block).
- **Clockwise**: optimasi rapat tim, proteksi focus time.

Relevansi ke QA Browser: pola *deadline-aware + at-risk flag + dynamic reschedule* adalah upgrade natural untuk `computeSchedule` yang saat ini murni greedy dari anchor (hari ini) tanpa mempertimbangkan due date.

### 3.4 Enterprise Scenario/PPM + Open-Source Solver

- **Epicflow**: prioritas task dihitung ulang real-time oleh ML lintas project, **What-If Analysis** (simulasi: tambah project, orang sakit, ubah scope → dampak ke bottleneck & milestone), **Project Staggering** (tunda mulai beberapa project agar yang bernilai tinggi tepat waktu), Historical/Future Load graph.
- **Saviom / Kantata / Planview**: demand forecasting (pipeline + aktif), scenario modeling, skill-based staffing, gap analysis — mahal & sales-assisted, hanya untuk 100+ orang.
- **Timefold Solver (penerus OptaPlanner, Apache-2.0, Java/Kotlin/Python)**: constraint solver untuk *Task Assignment*, *Employee Scheduling*, *Project Job Scheduling* — hard/soft constraint (deadline, skill, affinity, load balancing), output jadwal optimal. Rujukan implementasi kalau suatu saat greedy scheduler QA Browser ingin diganti optimizer (tidak direkomendasikan untuk ukuran 2 dev + 3 QA).

---

## 4. Mekanisme Perhitungan: Head-to-Head

| Aspek | QA Browser (saat ini) | Jira Adv. Roadmaps | MS Project | Float/Runn | Motion | Timefold |
|---|---|---|---|---|---|---|
| Unit | jam-orang | SP atau jam | Work (jam) = Durasi × Units | jam / % alokasi | menit/jam blok | variabel solver |
| Kapasitas | hari-kerja efektif × 8h × 0.8 | velocity / weekly capacity × iterasi | Max Units × kalender | availability − PTO | working hours − event | constraint |
| Kapasitas per | role (dev/qa), roster orang | team | individu (Max Units) | individu | individu | individu |
| Absen/PTO | ✅ (off per tanggal) | via capacity setup | ✅ kalender per resource | ✅ otomatis | ✅ | ✅ |
| Cara bagi timeline | greedy: status>prio>metric, 1 task 1 lane | first-come by rank per sprint | **leveling**: delay/split task, tie-breaker berlapis | manual drag blok | **backward dari deadline**, auto-reschedule | optimasi global (hard/soft score) |
| Dependency | ✅ + deteksi circular | ✅ (circular di-ignore) | ✅ (predecessor, slack) | ⚠️ lemah | ✅ | ✅ shadow variable |
| Deadline-aware | ❌ (mulai dari anchor hari ini) | ⚠️ via release date | ✅ (constraint, slack, critical path) | ⚠️ manual | ✅ inti produk | ✅ |
| Overload handling | tampilkan % + over (bar merah) | tumpuk ke sprint berikutnya | **delay/split otomatis** | tampilkan merah | flag at-risk + reschedule | tidak pernah over (solver) |
| What-if / scenario | ❌ (snapshot IDB saja) | ✅ Scenarios | ✅ baseline + leveling gantt | Runn: ✅ saved scenarios | ❌ | ✅ simulasi |
| Planned vs actual | ❌ | ⚠️ | ✅ (Actual Work) | ✅ time tracking bawaan | ⚠️ | n/a |
| Unestimated task | tidak masuk workload | tidak konsumsi kapasitas | bisa dijadwalkan by date | n/a | wajib durasi | `Allows Unassigned` |

Kesamaan desain yang sudah benar di QA Browser (konfirmasi dari benchmark):
1. Task tanpa estimasi tidak mengonsumsi kapasitas — persis Jira AR.
2. Absen mengurangi kapasitas efektif — standar Float/MS Project.
3. Preview schedule → review → Apply terpisah — persis pola Jira AR (*Preview results → Accept changes → Review changes*).

---

## 5. Gap Analysis (QA Browser vs Benchmark)

**Keunggulan QA Browser Planner:**
- Gratis, lokal, terintegrasi OP (estimasi otomatis dari `estimatedTime`), unit jam-orang yang jelas (bukan story point yang ambigu).
- Dual-role (dev → QA sequential) — jarang ada tools yang memodelkan handoff dev→QA secara native.
- Roster + absen + cap multiplier sederhana; cocok untuk tim kecil (2 dev + 3 QA).

**Gap yang layak ditutup (diurut prioritas):**

| # | Gap | Contoh di tools lain | Dampak |
|---|---|---|---|
| G1 | Horizon mismatch: workload = seluruh scope vs kapasitas = 1 bulan | Semua tools membandingkan window yang sama | % 718% bisa misleading |
| G2 | Scheduler tidak deadline-aware (tidak ada due date, slack, at-risk flag) | Motion, MS Project | Task penting bisa terlewat |
| G3 | Tidak ada leveling (delay/split) — hanya "report overload" | MS Project | Overload hanya dilaporkan, tidak diselesaikan |
| G4 | Tidak ada what-if/scenario | Runn, Epicflow, Jira AR | Tidak bisa jawab "kalau tambah 1 dev?" |
| G5 | Tidak ada planned-vs-actual loop | Float, Harvest Forecast | Estimasi tidak pernah dikalibrasi |
| G6 | Beban tidak dihitung per-window (mingguan) | Float weekly grid | Tidak terlihat *kapan* overload terjadi |

---

## 6. Rencana Penerapan ke QA Browser Planner

Prinsip: **pertahankan scheduler greedy + model jam-orang** (sudah pas untuk skala tim), adopsi pola MS Project (leveling) + Motion (deadline) + Runn (scenario). Semua perubahan di `Test/modules/ui-planner.js` + panel terkait; data tetap lokal (IDB overlay), tidak menambah beban backend.

```
Phase 1 (Quick Win)          Phase 2 (Scheduling)        Phase 3 (Decision Support)
─────────────────────        ─────────────────────       ─────────────────────────
G1 workload per window       G2 deadline-aware           G4 what-if scenario
G6 util bar per minggu       G3 leveling delay/split     G5 planned-vs-actual
                             + at-risk flag              + kalibrasi estimasi
```

### Phase 1 — Window alignment & weekly heatmap (quick win, ±12–16 jam)
1. `capStats`: tambah toggle horizon `seluruh scope` vs `bulan berjalan` vs `mingguan`; workload task dihitung proporsional jatuh ke window (pakai `sched.result[id].devStart..qaEnd` yang sudah ada).
2. Heatmap per minggu: `Σ jam per orang per minggu / kapasitas minggu itu` (pola grid Float).
3. Label panel: tampilkan keterangan horizon aktif supaya angka % tidak disalahartikan (perbaikan masalah "718%").

### Phase 2 — Deadline-aware scheduler + leveling (±20–30 jam)
1. `wpToTask`: baca `wp.dueDate` (OP sudah punya) → target date per task.
2. `computeSchedule`: ubah urutan jadi `slack = dueDate − estimasi sisa` ascending (pola MS Project "Standard" leveling: task slack panjang digeser duluan), tetap hormati dependency + prio sebagai tie-breaker.
3. **At-risk flag** (pola Motion): task yang hasil schedule melewati dueDate → badge merah + alasan ("melewati deadline N hari"), muncul di toolbar & tabel.
4. **Leveling opsional** (pola MS Project `Level All`): tombol "Level" yang menunda/memecah task over-allocation dalam batas slack — hasilnya preview, tidak auto-apply (konsisten dengan pola Compute → Apply yang sudah ada).
5. Guard: jangan pernah menimpa task yang sudah `applied` tanpa konfirmasi (konsisten dengan mitigasi insiden push massal yang sudah ada).

### Phase 3 — Scenario + planned-vs-actual (±20–24 jam)
1. **What-if** (pola Runn/Epicflow): simpan ≥2 snapshot parameter (people, cap, wh, absen) → bandingkan side-by-side: "2 dev × 3 qa" vs "+1 dev"; output delta util% + tanggal selesai. Dasar sudah ada: `roadmap_plan_snapshot_v1` di IDB.
2. **Planned-vs-actual**: tarik `spentTime` OP (jika ada) atau input manual jam aktual per task → bandingkan vs estimasi → rasio kalibrasi per tipe task untuk memperbaiki preset ke depan (pola Harvest Forecast).
3. (Opsional, jangka panjang) eksperimen solver — hanya jika jumlah task > 100 dan greedy mulai kalah; Timefold overkill untuk skala sekarang.

**Estimasi kasar total: 52–70 jam-orang** untuk semua phase (Phase 1 bisa jalan sendiri lebih dulu). Angka kasar, perlu breakdown per task sebelum masuk eksekusi.

---

## 7. Sumber

- Atlassian — Auto-scheduler & capacity di Advanced Roadmaps (support.atlassian.com / confluence.atlassian.com, "How does the auto-scheduler in my plan work?", "Capacity and velocity in Advanced Roadmaps") — dibaca via hasil pencarian Okt 2026.
- Microsoft Support — "Distribute project work evenly (level resource assignments)", "Resource Leveling dialog box"; MPUG — "Resource Leveling: Leveling Mechanics / Leveling Hierarchy".
- Perbandingan pasar: gettimen.com ("Best capacity planning software in 2026"), planyway.com, pmcompared.com, airsaas.io (2026 comparison by use case), productive.io, teamwork.com/blog, guideflow.com, abloomify.com (allocation-based vs work-data-grounded).
- Motion/Reclaim: usemotion.com/features, ucals.com (AI auto-schedule apps 2026), volticen.com (Motion vs Reclaim hands-on).
- Epicflow: epicflow.com/features/what-if (Project Staggering, What-If Analysis).
- Timefold: github.com/TimefoldAI/timefold-solver (Apache-2.0, task assigning / employee scheduling quickstarts).
- Harga & rating: publik per vendor (per-seat, bulanan, annual) — volatile, verifikasi ulang sebelum keputusan beli.

> Catatan: seluruh data harga/rating di atas adalah harga publik saat riset (Okt 2026). Produk QA Browser sendiri (kolom baseline) diverifikasi langsung dari source code `Test/modules/ui-planner.js`, bukan dari deskripsi.
