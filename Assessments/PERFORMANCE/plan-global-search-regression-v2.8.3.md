# Performance Test Plan — Global Search Regression (v2.8.3)

> **Tipe:** Regression Performance Test (FE + BE concurrent)
> **Baseline:** `Assessments/PERFORMANCE/executive-summary-global-search-separate.md` (2026-07-24, Spike, **FAIL** — Conversation P95 52.2s @100VU, Ticket P95 4.2s)
> **Target:** v2.8.3 (BE tag `prod-2.8.3.1`, FE branch `v2.8.3`)
> **Feature:** Global Search Suggestion (Conversation + Ticket), separate endpoints, dipanggil FE **berbarengan**
> **Owner:** Analyst (Dany Christian, PM) · Eng Lead: Naftal Yunior
> **Status:** Draft — menunggu approval sebelum eksekusi

---

## 1. Tujuan

Konfirmasi apakah optimasi BE sejak baseline Juli 2026 benar-benar memperbaiki P95 global search, **saat kedua endpoint ditembak berbarengan** meniru perilaku FE nyata. Lulus = P95 gabungan (max dari 2 endpoint per iterasi) < 1.5s (NFR §11 PRD).

Pertanyaan yang harus dijawab:
1. Apakah Conversation Search tidak lagi bottleneck (baseline: 52s → target <1.5s)?
2. Apakah Ticket Search sudah di bawah threshold (baseline: 4.2s)?
3. Di concurrency berapa degradasi mulai (jika ada)?
4. Dampak FE nyata: berapa waktu sampai kedua panel hasil tampil (karena FE await dua query parallel)?

---

## 2. Apa yang Berubah sejak Baseline (grounding ke kode v2.8.3)

| Area | Baseline (Jul 2026) | v2.8.3 (sekarang) | Dampak perf yang diuji |
|---|---|---|---|
| Search engine | Mongo scan/regex (diduga full-table) | **MongoDB Atlas Search** pipeline (`conversation-search-atlas.pipeline.ts`, `ticket-search-atlas.pipeline.ts`) | Harus hilangkan linear degradation conversation |
| Date window | tidak ada | **Default 3 bulan**, widening progresif 3→6→12→allTime (`WINDOW_STEPS` di `use-global-search.ts`; `DEFAULT_WINDOW_MONTHS=3`) | Query lebih kecil by default; `allTime` = worst case |
| Message window | — | `DEFAULT_MESSAGE_WINDOW=500` | Batas scan pesan per convo |
| Candidate cache | — | Redis cache-aside `getCachedObjectIdList`, **default OFF** (`app.globalSearchCandidateCacheEnabled`) | Test cold (off) & warm (on) terpisah |
| Endpoint | `/api/search/tickets`, `/api/search/conversations` | **sama** + unified `/api/search` (deprecated, backward-compat) | Test fokus ke 2 separate endpoint |
| FE call pattern | — | **2 `useQueryWithSession` parallel**, `enabled` serempak saat `q.length>=2` | Beban nyata = 2 request concurrent per user |

**Sumber kode:**
- BE routes: `apps/api-gateway/src/app/search/search.controller.ts` → `@Get('conversations')`, `@Get('tickets')`, `@Get()` deprecated
- BE params (`DomainSearchDto`): `q` (min 2 char, `MIN_QUERY_LEN=2`, ada `MAX_QUERY_LEN`), `limit` 1–50 (default `DEFAULT_LIMIT`), `offset` ≥0, `monthsBack`, `allTime`
- FE API wrapper: `hooks/search/use-manage-search-api-request.ts`
- FE query orchestration: `hooks/search/use-global-search.ts`

---

## 3. Scope

**In scope:**
- BE load test k6 — 2 endpoint ditembak **berbarengan per iterasi** (bukan serial per endpoint seperti baseline)
- FE measurement — waktu nyata hingga kedua panel hasil render (TanStack Query dua-query parallel)
- Cold vs warm (cache off vs on) jika flag bisa di-toggle di staging
- Default window (3 bulan) vs worst case (`allTime`)

**Out of scope:**
- Relation-label / bulk-action endpoints (`search-relation-label.controller.ts`) — fitur Phase 2, bukan target perf saat ini
- Chat-room in-conversation search (`ChatRoomSearch`) — beda fitur
- Unified `/api/search` (deprecated) — hanya smoke 1 run untuk konfirmasi masih hidup

---

## 4. Lingkungan & Prasyarat

| Item | Nilai | Catatan |
|---|---|---|
| Env | staging dev-v2 (`https://dev-v2-api.satuinbox.com`) | ✅ **sudah deploy v2.8.3** (konfirmasi user) |
| Tool BE | Grafana k6 | |
| Auth | **Direct `POST /api/auth/login` `{identifier,password}` → `body.data.accessToken`** → Bearer token | Lebih sederhana dari baseline (baseline pakai NextAuth 3-step; API gateway terima login langsung — terbukti di template `conversation-5ep.js`) |
| Skrip k6 | **Tulis baru** `k6/global-search/global-search-concurrent.js` dari template `sixV2Automation/k6/conversation-5ep.js` | ⚠️ Skrip baseline global-search TIDAK ada di repo lokal maupun git history — tulis ulang varian concurrent |
| FE measure | browser automation **session terpisah** (named session) — jangan ganggu Chrome user | sesuai preferensi user |
| Akun test | ✅ `E2E_DEV_ADMIN/SUPERVISOR/AGENT_{USER,PASSWORD}` ada di `sixV2Automation/.env` | RBAC pengaruhi scope hasil — pilih role yang representatif |
| Data | tenant dev-v2 harus punya convo+ticket dgn keyword match (AWB/order/dll) dalam window 3 bulan & lintas >3 bulan | pre-check sebelum run; kalau kosong hasil tidak valid |

**Blocker tersisa:**
- [x] ~~Lokasi skrip k6 baseline~~ → tidak ada, tulis baru dari template `conversation-5ep.js`.
- [x] ~~Konfirmasi dev-v2 v2.8.3~~ → ✅ sudah deploy.
- [ ] Bisa toggle `app.globalSearchCandidateCacheEnabled` di staging? (untuk skenario warm S3) — kalau tidak bisa, skip S3, catat limitation.
- [ ] Pre-check data keyword di dev-v2 (jumlah hasil per keyword cukup).

---

## 5. Metodologi — Concurrent (kunci perbedaan dari baseline)

Baseline menembak tiap endpoint terpisah. v2.8.3 harus meniru FE: **per VU iteration, fire `/search/conversations` + `/search/tickets` via `Promise.all` (http.batch di k6), ukur masing-masing + waktu gabungan (max keduanya = waktu user lihat hasil lengkap).**

### 5.1 Beban (samakan struktur baseline biar comparable)

| Stage | Durasi | Target VU |
|---|---:|---:|
| Warm up | 1m | 5 |
| Ramp/spike | 1m | VU_MAX |
| Sustain | 3m | VU_MAX |
| Ramp down | 1m | 0 |

VU_MAX sweep: **25, 50, 75, 100** (baseline pakai 25–100; ambil 4 titik untuk kurva degradasi).

### 5.2 Keyword

Keyword tidak sembarangan — Atlas Search pipeline v2.8.3 punya **3 kelas jalur query berbeda** (grounded ke `conversation-search-atlas.pipeline.ts` + `ticket-search-atlas.pipeline.ts`, `minimumShouldMatch:1`). Keyword harus di-tag per kelas agar regression kelihatan per jalur, bukan cuma rata-rata.

**Field yang dicocokkan keyword:**

| Domain | Field | Match | Kelas |
|---|---|---|---|
| Conversation | `conversationNumber`, `contactInfo.phone`, `accountChannel.phoneNumber`, `sessionDetails.externalId` | nGram substring 2–15 | **identifier** |
| Conversation | `contactInfo.displayName` (fuzzy), `contactInfo.alias`, `sessionDetails.name`, `sessionDetails.fields.*`, `metaData.*` | text/wildcard | **text** |
| Conversation | message `content` | phrase (index terpisah → join `in(_id)`) | **message-body** |
| Ticket | `ticketNumber`, `customAttributes.value` | nGram substring 2–15 | **identifier** |
| Ticket | `title`, `description`, `tags.name` | text | **text** |
| Ticket | reply `content` | phrase (index terpisah → join `in(_id)`) | **message-body** |

**Hasil pre-check data (2026-11-09, company Chicken KFC `692e677de6f74788e2e68719`, akun admin `cekerayam01`) — ter-ground ke API dev-v2 real:**

Temuan kunci: **ticket di dev kebanyakan >3 bulan**, jadi window default 3 bulan memotong hampir semua ticket. Contoh lonjakan saat window dibuka (`allTime`): `order` tick 0→1267, `customer` 0→1373, `barang` 4→992, `tracking` 0→288. Conversation kaya di 3 bulan; ticket baru kaya di `allTime`. (raw: `sixV2Automation/k6/global-search/precheck-result.json`)

**Keyword final yang LOLOS (per skenario, memakai `meta.total`):**

| Skenario | Keyword (verified) | Catatan |
|---|---|---|
| **S1 default 3mo** | `tes, test, AWB, order, refund, customer, support, SAP, CV-, barang` (10) | conv≥10 semua. **Ticket count rendah/0 untuk sebagian keyword = realita data dev (ticket lama ter-window), diterima** — FE tetap hit 2 endpoint barengan |
| **S2 allTime** | `tes, test, order, refund, customer, barang` (6) | **both domain ≥10** → uji beban penuh dua jalur, termasuk bekas bottleneck ticket message-body |

**Klasifikasi per kelas jalur (tag di k6 `tags:{kw_class}`):**
- **identifier**: AWB, CV-, SAP, 12345 (nGram substring)
- **text**: customer, support, barang, order, refund (nama/judul/deskripsi/tag)
- **message-body**: tes, test (kata umum di isi pesan; `test` punya volume besar = worst case, tick 12022 @3mo → 52181 @allTime)

> Catatan: target "setiap keyword ≥10 di KEDUA domain" **tidak tercapai dengan window default** untuk Chicken KFC (hanya `test` yang lolos both@3mo). Dengan keputusan tetap pakai Chicken KFC: S1 menerima ticket tipis sebagai kondisi data nyata; beban ticket berat divalidasi di S2 allTime (6 keyword both≥10).

### 5.3 Matriks skenario

| # | Window | Keyword | Cache | Tujuan |
|---|---|---|---|---|
| S1 | default 3 bulan | 10 kw conv-heavy | OFF (default prod) | apple-to-apple vs baseline; kondisi produksi default (ticket ter-window) |
| S2 | `allTime` | 6 kw both≥10 | OFF | **worst case — dua domain beban penuh**, termasuk bekas bottleneck |
| ~~S3~~ | ~~default~~ | — | ~~ON (warm)~~ | **SKIP — flag cache tidak bisa di-toggle di staging (konfirmasi user). Catat sebagai limitation.** |
| S4 | unified `/api/search` | `test` | — | 1 run smoke, konfirmasi backward-compat (deprecated) masih hidup |

### 5.4 FE measurement (real browser)
- Login 1 user, buka Global Search modal (`Ctrl+K`), ketik keyword.
- Ukur via DevTools/Performance: start ketik → kedua panel (`Percakapan`, `Tiket`) selesai render.
- Catat waktu tiap request network + apakah ada refetch beruntun (progressive widening `WINDOW_STEPS` bisa memicu request tambahan).
- Band concurrency ringan: 1, 3, 5 tab/user paralel (FE pressure, bukan ganti k6).

---

## 6. Metrik & Kriteria Lulus

| Metrik | Threshold (NFR §11) | Sumber |
|---|---|---|
| Conversation Search P95 | < 1,500 ms | k6 per-endpoint |
| Ticket Search P95 | < 1,500 ms | k6 per-endpoint |
| **Combined P95 (max 2 endpoint/iterasi)** | < 1,500 ms | k6 custom trend — **metrik utama (beban FE nyata)** |
| HTTP failure rate | < 1% | k6 |
| Login success | > 98% | k6 |
| FE time-to-both-panels | < 1,500 ms p95 | browser |

**Verdict:**
- PASS = S1 (default, cold) combined P95 < 1.5s di semua VU level.
- Comparative pass = perbaikan besar vs baseline walau belum <1.5s (catat delta).
- FAIL = masih > 1.5s di S1 → RCA lanjutan (Atlas index? gateway fan-out? connection pool).

---

## 7. Deliverable

1. `Assessments/PERFORMANCE/executive-summary-global-search-regression-v2.8.3.md` — format sama dgn executive summary baseline + **tabel komparasi baseline vs v2.8.3 per VU level**, diagram tren (sesuai preferensi user: sertakan visual).
2. Skrip k6 concurrent (disimpan di repo automation, bukan /tmp) + raw JSON hasil.
3. Catatan FE measurement (screenshot network/perf, session terpisah).
4. Rekomendasi engineering bila ada residual bottleneck.

---

## 8. Risiko

| Risiko | Mitigasi |
|---|---|
| Zero impact pada service lain (user: zero tolerance) | Jalankan di staging dev-v2, bukan prod; jadwalkan di jam sepi; monitor Grafana service lain selama run |
| Data staging tak cukup untuk keyword match | Pre-check jumlah hasil per keyword sebelum run; seed bila perlu |
| Flag cache tak bisa di-toggle | Skip S3, catat sebagai limitation |
| Skrip baseline hilang | Tulis ulang varian concurrent; dokumentasikan agar comparable |
| dev-v2 bukan v2.8.3 | Verifikasi versi sebelum eksekusi; tanpa ini hasil tidak valid |

---

## 9. Urutan Eksekusi

1. Resolve 3 blocker (§4) — lokasi skrip, versi env, flag cache.
2. Pre-check data keyword di dev-v2.
3. Tulis/adaptasi skrip k6 concurrent (http.batch 2 endpoint + custom combined trend).
4. Smoke 1 VU — validasi response schema (envelope `data.results` + `meta.hasMore/total/windowMonths`) & auth.
5. Run S1 sweep (25/50/75/100) → S2 → S3 → S4 smoke.
6. FE measurement real browser (session terpisah).
7. Compile executive summary + komparasi + diagram.
8. Reviewer gate → finalize.
```

> Catatan governance: artefak keputusan → `Assessments/`. Summary session dibuat di `summary/`. Approval diperlukan sebelum eksekusi (Phase 0 / governance SatuInbox).
