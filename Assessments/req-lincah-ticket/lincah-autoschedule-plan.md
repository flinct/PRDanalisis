# Planning — Auto-Schedule Lincah 2.8.4 (OpenProject parent 4625)

> Status: PLAN (belum eksekusi). Owner: Dany Christian. Engine target: PlannerEngine (QA Browser).
> Dibuat 2026-10-22. Asumsi default ditandai **[ASUMSI]** — ganti kalau salah.

---

## 1. Koreksi model (penting — premis awal terbalik)

**Auto-schedule MENGHITUNG end point, bukan menerimanya.**
Yang kamu sebut "set end point biar auto-schedule nentuin pengerjaan" itu terbalik. Scheduler butuh 3 input, dan END DATE bukan salah satunya:

| Input | Status sekarang | Keterangan |
|---|---|---|
| **Anchor** (mulai paling awal) | ✅ ada (bisa per-version) | Titik nol penjadwalan |
| **Estimate** (dev-h + qa-h/task) | ❌ `estimatedTime: null` di semua 13 child | Ada di teks deskripsi, belum di field OP |
| **Assignee + kapasitas lane** | ❌ `assignee: null` semua | Serial per orang, 8h/hari |

**Output** = tiap task dapat start/due; **end point proyek = task terakhir di lane terpanjang** (keluar sendiri).

**Kenapa sekarang "ga punya batasan":** bukan karena end-date kosong — tapi karena **estimate + assignee kosong**, jadi scheduler tak punya durasi & lane. Semua child cuma inherit range parent mentah (2036-05-21 → 2036-12-17 = 211 hari placeholder). Isi estimate + assignee → batasan muncul otomatis dari kapasitas.

---

## 2. Dua "auto-schedule" berbeda (pilih engine)

| | OP native (`scheduleManually:false`) | PlannerEngine (QA Browser) |
|---|---|---|
| Propagasi tanggal lewat relasi follows/precedes | ✅ | ✅ |
| **Assignee memengaruhi tanggal (capacity lane)** | ❌ TIDAK | ✅ YA (serial per orang, dev→QA sequential) |
| Anchor + estimate → start/due per task | sebagian (butuh durasi+relasi) | ✅ penuh |
| Hasil end point keluar dari kapasitas | ❌ | ✅ |
| Lokasi | OpenProject langsung | dashboard lokal, lalu push ke OP |

Model yang kamu mau ("set assignee → auto-schedule sesuai assignee+estimate, end point keluar sendiri") = **hanya PlannerEngine**. OP native tak peduli assignee untuk tanggal.

**[ASUMSI] Engine = PlannerEngine**, hasil akhir di-push ke OP. (Belum dikonfirmasi — clarify timeout.)

---

## 3. Dataset estimate (dari deskripsi WP, code-verified effort)

13 child aktif (5A closed, tak dihitung). Workday = 8h.

| WP | Code | Dev-day | QA-day | Prio | Depends | Lane |
|---|---|--:|--:|---|---|---|
| 4862 | 11A Bug read-only (casing) | 5 | 3 | P0 | — | BE+FE |
| 4863 | 12A Entity Discovery | 7 | 3 | P0 | 13A | BE |
| 4864 | 13A Contact metadata multiple+search (FONDASI) | 6 | 3 | P0 | — | BE+FE |
| 4865 | 14A WA Group ext-ref→contact | 2.5 | 2 | P0 | 13A | FE+BE |
| 4866 | 15A Email Broadcast | 7 | 3 | P0 | — | BE+FE |
| 4440 | 1A Ticket Grouping | 3 | 2 | P1 | custom-attr (ada) | FE |
| 4441 | 2A Link Chat (fallback) | 2 | 1 | P1 | 12A | BE |
| 4442 | 3A Bulk Field Update | 5.5 | 3 | P0 | 11A | BE |
| 4443 | 4A Broadcast Attachment | 2.5 | 2 | P0 | — | BE |
| 4445 | 6A WA Group Broadcast | 6 | 3 | P0 | 4A | BE |
| 4446 | 7A Broadcast expose/search/deeplink | 2.5 | 2 | P0 | — | BE |
| 4455 | 8A Webhook+Incoming+Reliability | 4.5 | 3 | P0 | custom-attr (ada) | BE |
| 4458 | 9A Team Inbox (QA verify-only) | 0 | 1 | P2 | — | QA |

> **⚠️ KOREKSI 2026-10-26 (lihat `dependency-map-13-wp.md`):** premis lama "11A = Custom Properties FONDASI, precedes semua" **DIBATALKAN**. 11A (4862) kini = bug-fix read-only kecil (Opsi B, casing), hanya memblokir 3A. **Fondasi sebenarnya = 13A** → unblock 12A + 14A. 5A (4444) = **Rejected** (merge ke 7A), tak dihitung.

**Total: dev 55 hari (440h), QA 31 hari (248h).**

---

## 4. Estimasi end point per kapasitas (aproksimasi sizing)

| Kapasitas | Dev wall | Critical path | ≈ Kalender |
|---|--:|--:|--:|
| **1 dev + 1 QA** [ASUMSI default] | 55d | ~58 workday | **~80 hari (~11.4 minggu / ~2.7 bulan)** |
| 2 dev + 1 QA | 28d | ~31 workday | ~43 hari (~6.1 minggu) |
| 2 dev + 2 QA | 28d | ~31 workday | ~43 hari (~6.1 minggu) |

> Angka ini aproksimasi untuk sizing. PlannerEngine hitung presisi (dev→QA sequential per task, lane earliest-free, skip weekend + off-day). Dengan 1 lane, 11A (fondasi) harus kelar dulu → semua P0 dependen antri di belakangnya → inilah kenapa 1-lane ~2.7 bulan.

**Rekomendasi:** 11A fondasi di lane paling depan; pertimbangkan 2 dev biar 5 P0 greenfield (12A/13A/15A/3A/6A) tak antri serial 2.7 bulan.

---

## 5. Prasyarat teknis sebelum auto-schedule jalan

Scheduler (OP native maupun PlannerEngine) butuh data ini DULU:

### 5.1 Isi `estimatedTime` tiap child (WAJIB)
Sekarang `null`. Konversi dev-day → hours (×8). PlannerEngine precedence: `devEffortHours` (manual) → OP `estimatedTime` → AI estimate → preset. **Isi `estimatedTime` = dev-hours** (atau pakai field roadmap `devHours`/`qaHours` kalau mau pisah dev vs QA — OP `estimatedTime` cuma 1 angka, jadi QA-hours perlu field terpisah).
- Catatan: OP `estimatedTime` tunggal tak bisa pisah dev vs QA. Kalau butuh dev→QA sequential presisi, isi lewat roadmap overlay (`devEffortHours`/`qaHours`), bukan OP `estimatedTime`.

### 5.2 Buat relasi dependency formal (WAJIB untuk urutan)
Sekarang 0 relasi. Buat `follows`/`precedes`:
- 13A **precedes** → 12A, 14A
- 12A **precedes** → 2A
- 11A **precedes** → 3A
- 4A **precedes** → 6A
- 7A, 9A, 15A, 8A, 1A = independen (no cross-WP dep)

### 5.3 Set assignee tiap child (untuk capacity lane)
- `list_users` → 403 (tak authorized), TAPI assignee bisa di-set via WP update pakai user ID yang diketahui: **dany=14, agung=11**. Butuh daftar dev/QA sebenarnya.
- **[ASUMSI]** 1 BE dev lane + 1 QA lane. Assignee nyata belum ditentukan.

### 5.4 Set anchor (mulai)
- Anchor proyek = hari kerja pertama window 2.8.4. Belum di-set (date masih placeholder 2036).

---

## 6. Urutan eksekusi (kalau disetujui)

1. **Review estimate** (opsional) — konfirmasi angka dev/QA per task benar.
2. **Isi estimate** ke tiap child (`estimatedTime` atau roadmap `devHours`/`qaHours`).
3. **Buat relasi dependency** (§5.2) via `create_relation` (type=follows/precedes).
4. **Set assignee** per child (butuh daftar dev/QA).
5. **Set anchor** proyek + `scheduleManually` sesuai engine pilihan.
6. **Jalankan scheduler** (PlannerEngine di QA Browser) → review hasil tanggal + end point.
7. **Push hasil ke OP** (eksplisit, non-auto) — set start/due tiap child.
8. **Verifikasi** gantt + end point parent 4625 masuk akal.

---

## 7. Keputusan yang masih OPEN (clarify timeout — butuh jawaban)

- **OQ-1 Engine:** PlannerEngine vs OP native vs dua-duanya? (model assignee-capacity hanya di PlannerEngine)
- **OQ-2 Kapasitas:** 1 dev+1 QA (~2.7 bln) / 2 dev+1 QA (~6 mgg) / tentukan nanti?
- **OQ-3 Estimate source:** angka deskripsi (dev-day+QA-day) / hour-based granular / review ulang?
- **OQ-4 Assignee:** siapa dev & QA nyata untuk 2.8.4? (perlu ID OP; dany=14, agung=11 diketahui)
- **OQ-5 Anchor:** tanggal mulai 2.8.4?

---

## 8. Zero-break guard (konsisten preferensi user)

- Push tanggal ke OP = aksi eksplisit terpisah, TIDAK auto-trigger dari scheduling.
- Hasil auto = preview dulu; manual date (kalau ada) menang atas auto.
- Estimate/assignee additive — tak hapus data WP existing.
- Parent 4625 date = agregat min-max child (jangan set manual, biar derived).
