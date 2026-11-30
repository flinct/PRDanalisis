# Dependency Map — 13 WP Aktif (parent 4625, Lincah 2.8.4)

> Dibuat 2026-10-26. Owner: Dany Christian. Code-verified v2.7.0.
> Mengoreksi `lincah-autoschedule-plan.md` §3/§5.2 (premis "11A = Custom Properties fondasi" sudah stale).

---

## 1. Koreksi penting vs plan lama

**"11A" di plan lama = WP 4862, yang kini SUDAH DIKONVERSI jadi bug-fix read-only** (casing `isReadonly` FE/BE). Konsekuensi:

- 4862 **BUKAN lagi fondasi pemblokir** untuk 12A/13A/14A/15A. Custom Attributes **sudah ada & dipakai** di prod — yang rusak hanya flag read-only. Fitur lain tak butuh read-only berfungsi untuk dibangun.
- **Hanya 3A (4442)** yang benar-benar butuh 4862 selesai (AC-41: bulk update WAJIB menghormati guard read-only — kalau read-only belum jalan, bulk bisa menimpa field terkunci).
- Fondasi asli sekarang = **13A (4864)** → memblokir 12A & 14A (butuh contact metaData multiple + search).
- 12A (4863) depends 13A (bukan 11A). 14A (4865) depends 13A. 2A (4441) depends 12A. 6A (4445) depends 4A (4443).

---

## 2. Tabel dependency terkoreksi

| WP | Code | Dev-d | QA-d | Prio | Depends (cross-WP) | Lane |
|---|---|--:|--:|---|---|---|
| 4862 | 11A — Bug read-only | 5 | 3 | P0 | — | BE+FE |
| 4443 | 4A — Broadcast Attachment | 2.5 | 2 | P0 | — | BE |
| 4446 | 7A — Broadcast expose/search/deeplink | 2.5 | 2 | P0 | — | BE |
| 4458 | 9A — Team Inbox (QA verify-only) | 0 | 1 | P2 | — | QA |
| 4864 | 13A — Contact metadata multiple + search | 6 | 3 | P0 | — | BE+FE |
| 4866 | 15A — Email Broadcast channel | 7 | 3 | P0 | — | BE+FE |
| 4455 | 8A — Webhook + Incoming + Reliability | 4.5 | 3 | P0 | custom-attr (ADA) | BE |
| 4440 | 1A — Ticket Grouping | 3 | 2 | P1 | custom-attr (ADA) | FE |
| 4442 | 3A — Bulk Field Update | 5.5 | 3 | P0 | **4862** (read-only guard) | BE |
| 4445 | 6A — WA Group Broadcast | 6 | 3 | P0 | **4443 (4A)** | BE |
| 4863 | 12A — Entity Discovery | 7 | 3 | P0 | **4864 (13A)** | BE |
| 4865 | 14A — WA Group edit ext-ref | 2.5 | 2 | P0 | **4864 (13A)** | FE+BE |
| 4441 | 2A — Link Chat (fallback) | 2 | 1 | P1 | **4863 (12A)** | BE |

Total dev **53.5d**, QA **31d**, 13 WP.

> Catatan effort revisi session ini: 7A turun 5.5→2.5d (scope shrink: expose-only, retry/cancel drop). 13A naik 4.5→6d (metaData single→multiple + migration + render + index + search + expose).

---

## 3. Graf dependency

```mermaid
graph LR
  subgraph W0[Wave 0 — bisa mulai SEKARANG, 0 dependency antar-WP]
    W4862[4862 11A bug read-only]
    W4443[4443 4A Broadcast Attach]
    W4446[4446 7A Broadcast expose]
    W4458[4458 9A Team Inbox QA]
    W4864[4864 13A Contact meta multiple+search]
    W4866[4866 15A Email Broadcast]
    W4455[4455 8A Webhook+Incoming]
    W4440[4440 1A Ticket Grouping P1]
  end
  W4443 --> W4445[4445 6A WA Group Broadcast]
  W4864 --> W4863[4863 12A Entity Discovery]
  W4864 --> W4865[4865 14A WA Group edit ext-ref]
  W4862 --> W4442[4442 3A Bulk Field Update]
  W4863 --> W4441[4441 2A Link Chat fallback]
```

---

## 4. Wave eksekusi (yang bisa paralel)

### Wave 0 — START SEKARANG (8 WP, tak nunggu siapa pun)
`4862 (11A)`, `4443 (4A)`, `4446 (7A)`, `4458 (9A)`, `4864 (13A)`, `4866 (15A)`, `4455 (8A)`, `4440 (1A)`

- **4864 (13A)** = paling kritis untuk dijalankan DULU di antara Wave-0, karena 2 WP downstream (12A, 14A) nunggu dia. Taruh di depan lane BE.
- **4862 (11A bug)** = kecil & memblokir 3A; kerjakan lebih awal supaya 3A tak tersendat.
- **4458 (9A)** = QA-only, 0 dev. Bisa dituntaskan QA kapan saja, tak makan lane dev.

### Wave 1 — setelah prasyarat Wave-0 kelar
| WP | Mulai setelah |
|---|---|
| `4863 (12A)` | 13A (4864) selesai |
| `4865 (14A)` | 13A (4864) selesai |
| `4442 (3A)` | 11A bug (4862) selesai |
| `4445 (6A)` | 4A (4443) selesai |

### Wave 2 — ekor
| WP | Mulai setelah |
|---|---|
| `4441 (2A)` | 12A (4863) selesai — P1, fallback, boleh paling akhir |

---

## 5. Jawaban langsung

**Mana yang bisa dikerjakan pertama (bulk-able, paralel):**
8 WP Wave-0 bisa start berbarengan kalau kapasitas ada. Prioritas dalam Wave-0:
1. **4864 (13A)** — unblock 12A + 14A (dua WP), paling leverage.
2. **4862 (11A bug)** — unblock 3A, effort kecil.
3. **4443 (4A)** — unblock 6A.
4. Sisanya (7A, 15A, 8A, 1A, 9A) independen — urut bebas sesuai lane.

**Mana yang harus nunggu:**
- `12A`, `14A` → nunggu **13A**
- `3A` → nunggu **11A bug (4862)**
- `6A` → nunggu **4A**
- `2A` → nunggu **12A** (jadi: 13A → 12A → 2A = rantai terpanjang 3 tingkat)

**Critical path (rantai terpanjang):** `13A (6d) → 12A (7d) → 2A (2d)` = 15 dev-day + QA. Ini penentu end-point kalau 1 lane BE. Rekomendasi: 13A didahulukan mutlak; pertimbangkan 2 dev BE supaya greenfield P0 (15A, 8A, 6A, 3A) tak antri di belakang rantai 13A.

---

## 6. Rekomendasi set relasi OpenProject (precedes)

Supaya scheduler/gantt benar (sekarang 0 relasi):
- `4864 (13A)` **precedes** → `4863 (12A)`, `4865 (14A)`
- `4863 (12A)` **precedes** → `4441 (2A)`
- `4862 (11A)` **precedes** → `4442 (3A)`
- `4443 (4A)` **precedes** → `4445 (6A)`
- `4446 (7A)`, `4458 (9A)`, `4866 (15A)`, `4455 (8A)`, `4440 (1A)` = tanpa precedes (independen)

Hanya **5 relasi** yang perlu dibuat (bukan 7 seperti plan lama yang pakai premis 11A-fondasi).
