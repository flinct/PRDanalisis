# Effort Estimate: In-Chat Navigation (4 Fitur)

> **Artifact Type:** Effort Estimate (supporting, non-decision-bearing)
> **Artifact Path:** `Assessments/conversation/in-chat-navigation/in-chat-navigation-effort-estimate.md`
> **Version:** `v1.0`
> **Owner:** Analyst / PM — Dany Christian
> **Engineering Lead:** Naftal Yunior
> **Source:** `in-chat-navigation-assessment.md` v1.1 + `in-chat-navigation-change-intake-brief.md` v1.1 (foundation code-verified 2026-10-14)
> **Unit:** Jam engineering (align OpenProject). **Bukan** tabel complexity→durasi hardcoded — derive dari foundation status per fitur + reuse yang sudah ada.
> **Date:** 2026-10-19

---

## 0. Catatan Estimasi

- Unit **jam**, bukan story point / hari kalender. Konversi ke kalender tergantung jumlah dev & paralelisme (lihat §4).
- Basis: effort diturunkan dari **foundation status** yang sudah code-verified di assessment, bukan tebakan abstrak. Foundation makin lengkap → estimasi makin rendah.
- Range `optimistic – likely – pessimistic` (3-point). Angka "likely" yang dipakai untuk planning.
- **Semua estimasi conditional pada OQ-01 (group-room) resolved.** Kalau group-room belum stabil & scope dibatasi personal-chat dulu, kurangi ~15% effort grup-specific tapi tambah rework nanti saat grup di-enable.
- Belum termasuk: review gate, PRD writing, QA pre/post (lihat §5 non-eng).

---

## 1. Estimasi per Fitur (Engineering)

### Lane 1 — Sprint-ready

| # | Fitur | Foundation | Scope kerja | BE (jam) | FE (jam) | Likely total |
|---|---|---|---|---|---|---|
| #3 | Tag/mention trace | Data ADA (`mentions[]`, `unreadMentionCount`, render chip) | FE: panel/indicator list bubble ber-mention + filter nomor terhubung + jump via `handleScrollToElement`. BE: none (data siap) | 0 | 16–24–32 | **24 j** |
| #4 | Reply-private jump | `replyFromMessage` ADA; reply-click→scroll sudah shipped | BE kecil: deteksi/flag reply-private di ingest (`replyPrivately`, tergantung OQ-05). FE: bedakan render + jump ke chat asal + fallback no-op | 6–10–16 | 10–14–20 | **24 j** (BE 10 + FE 14) |

**Lane 1 subtotal (likely): ~48 jam eng.**

> #4 BE conditional OQ-05: jika ingest **sudah** cukup derive dari `contextInfo` tanpa field baru → BE turun ke ~2–4 j → Lane 1 ~40 j. Jika perlu field baru + migrasi flag → BE naik ke ~16 j.

### Lane 2 — Needs discovery (wajib spike dulu)

| # | Fitur | Foundation | Scope kerja | BE (jam) | FE (jam) | Likely total |
|---|---|---|---|---|---|---|
| — | **Spike Lane 2** | — | Validasi: (a) perf in-room scoped query + index reuse, (b) jump-to-context saat target belum ter-load (load-more cursor), (c) #2 read-state guard | 12–16–24 | 4–6–10 | **20 j** |
| #1 | Search in-conversation | Global-search stack ADA (Atlas + `searchGlobal` + window 500 + FE `global-search/`) | BE: extend `searchGlobal` scope `conversationId` + return `messageId` + cursor context window. FE: in-room search UI + reuse scroll infra + jump-to-context | 20–28–40 | 16–22–32 | **50 j** (BE 28 + FE 22) |
| #2 | Unread anchor | `unread` count ADA; first-unread pointer BELUM; scroll infra ADA | FE: derive first-unread + anchor viewport + divider "Pesan belum dibaca" + guard (display ≠ mark-read). BE: optional 1 field pointer | 4–8–14 | 14–20–28 | **28 j** (BE 8 + FE 20) |

**Lane 2 subtotal (likely): ~98 jam eng** (spike 20 + #1 50 + #2 28).

---

## 2. Rekap

| Lane | Isi | Likely (jam eng) | Range |
|---|---|---|---|
| **Lane 1** | #3 + #4 | **48** | 38 – 48 – 72 |
| **Lane 2** | spike + #1 + #2 | **98** | 68 – 98 – 150 |
| **Total** | semua 4 + spike | **146** | 106 – 146 – 222 |

Breakdown BE/FE total (likely): **BE ~54 j**, **FE ~92 j**.

---

## 3. Confidence

| Fitur | Confidence | Alasan |
|---|---|---|
| #3 | **Tinggi** | data + render chip sudah ada, pure FE, pola jump reusable |
| #4 | **Sedang** | FE jelas; BE tergantung OQ-05 (flag reply-private belum ada) |
| #1 | **Sedang-rendah** | bukan greenfield tapi perf/index/cursor belum tervalidasi → butuh spike |
| #2 | **Sedang** | FE jelas; risiko utama read-state guard correctness, bukan effort |

---

## 4. Konversi Kalender (contoh)

Asumsi 1 dev produktif ~6 jam efektif/hari.

| Skenario | Dev | Lane | Durasi kalender (likely) |
|---|---|---|---|
| Lane 1 saja, 1 FE + 1 BE paralel | 2 | #3+#4 | ~4–5 hari kerja |
| Lane 1 saja, 1 FE only (BE #4 minim) | 1 | #3+#4 | ~7–8 hari kerja |
| Lane 2, 1 FE + 1 BE paralel (setelah spike) | 2 | #1+#2 | ~2–2.5 minggu |
| Full (Lane 1 → Lane 2 sekuensial), 2 dev | 2 | semua | ~4 minggu + spike |

> Spike Lane 2 (~20 j) harus selesai & hasil di-review **sebelum** commit angka #1/#2 ke sprint. Setelah spike, estimasi #1/#2 bisa dikunci ulang.

---

## 5. Estimasi Testing (QA)

Basis regression scope (brief §5 / §10): **room render, scroll behavior, read-state/counter correctness, mention rendering, reply preview.** Unit jam QA.

### 5.1 QA Pre-Implementation (sebelum coding)

| Item | Scope | Lane 1 | Lane 2 |
|---|---|---|---|
| PRD review + test strategy | Baca PRD, identifikasi coverage | 3–4 j | 4–6 j |
| Regression impact mapping | Tentukan area existing yang kena | 2–3 j | 3–4 j |
| Test case design (manual TSV) | Positif + negatif + edge | 6–8 j | 8–12 j |
| Automation candidate mapping | Pilih kandidat Playwright | 2–3 j | 2–3 j |
| **Pre-impl subtotal (likely)** | | **~14 j** | **~20 j** |

### 5.2 QA Post-Implementation (setelah coding)

| Item | Scope | Lane 1 | Lane 2 |
|---|---|---|---|
| Functional test eksekusi | Test case baru per fitur | 6–8 j | 10–14 j |
| Regression run | Room render, scroll, read-state, counter, mention, reply | 6–8 j | 8–12 j |
| Automation implement/align | Playwright spec (sixV2Automation) | 6–10 j | 10–16 j |
| Coverage confirm + gap note | Uncovered gap/defect note | 2–3 j | 3–4 j |
| **Post-impl subtotal (likely)** | | **~22 j** | **~34 j** |

### 5.3 Rekap QA

| Lane | Pre-impl | Post-impl | Total QA |
|---|---|---|---|
| **Lane 1** (#3+#4) | 14 j | 22 j | **~36 j** |
| **Lane 2** (spike+#1+#2) | 20 j | 34 j | **~54 j** |
| **Total QA** | 34 j | 56 j | **~90 j** |

> Area regression tertinggi = **read-state/counter correctness (#2)** dan **scroll/jump behavior (semua)**. #2 wajib test khusus: menampilkan unread ≠ mark-as-read (protected behavior, zero-tolerance counter).

---

## 6. Estimasi Bug Fixing (Buffer)

Buffer rework dari defect yang ketemu saat QA. Standar industri **20–30% dari effort eng**; dipakai **25%** (likely), naik untuk fitur confidence rendah.

| Fitur | Eng (likely) | Buffer % | Bug-fix (jam) |
|---|---|---|---|
| #3 Tag trace | 24 | 15% (confidence tinggi) | 4 |
| #4 Reply-private jump | 24 | 25% (OQ-05 risk) | 6 |
| #1 Search in-conversation | 50 | 35% (perf/index risk) | 18 |
| #2 Unread anchor | 28 | 30% (read-state correctness) | 8 |
| Spike (tidak dihitung buffer) | 20 | — | 0 |

| Lane | Bug-fix buffer (likely) |
|---|---|
| **Lane 1** (#3+#4) | **~10 j** |
| **Lane 2** (#1+#2) | **~26 j** |
| **Total** | **~36 j** |

> #1 buffer tertinggi (35%): perf in-room query + jump-to-context cursor adalah area paling rawan regresi. #2 buffer tinggi (30%): correctness read-state susah di-nol-kan di percobaan pertama.

---

## 7. Rekap Total (Eng + QA + Bug-fix)

| Lane | Eng | QA | Bug-fix | **Total (likely)** |
|---|---|---|---|---|
| **Lane 1** (#3+#4) | 48 | 36 | 10 | **~94 j** |
| **Lane 2** (spike+#1+#2) | 98 | 54 | 26 | **~178 j** |
| **TOTAL** | **146** | **90** | **36** | **~272 j** |

Konversi kalender (2 dev eng + 1 QA paralel, 6 j/hari efektif):
- **Lane 1 saja:** ~1.5–2 minggu kerja end-to-end (dev+QA overlap)
- **Lane 2 (setelah spike):** ~4–5 minggu
- **Full:** ~6–7 minggu

---

## 8. Belum Termasuk (Non-Engineering / Overhead)

| Item | Estimasi kasar |
|---|---|
| PRD Lane 1 (#3+#4) | ~6–10 j analyst |
| PRD Lane 2 (#1+#2) | ~8–12 j analyst (setelah spike) |
| Reviewer Gate A/B/C | ~4–6 j |
| PM/coordination overhead | ~5–8 j |

---

## 9. Catatan Prasyarat (gating estimasi)

1. **OQ-01 (group-room) belum resolved** → semua angka grup-specific punya risiko rework. Blocking Lane 1 untuk konteks grup.
2. **OQ-05 (reply-private flag)** → swing #4 BE antara ~2 j dan ~16 j.
3. **OQ-03 (search semantics + index)** → spike-dependent; #1 bisa bergeser signifikan.
4. Angka ini **estimasi analis berdasar foundation code-verified**, bukan komitmen eng. Eng Lead + FE Lead harus validasi sebelum masuk OP sebagai estimate resmi.

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-10-19 | Initial effort estimate (jam eng). Derive dari foundation status assessment v1.1. Lane 1 ~48 j, Lane 2 ~98 j (incl spike). | Dany Christian (PM) |
