# Plan Fixing — Global Search Performance (v2.8.3 → target NFR P95 < 1.5s)

> **Assessment Report (fixing plan)** · Berbasis investigasi akar ter-verifikasi di kode BE
> **Sumber temuan:** `Assessments/PERFORMANCE/executive-summary-global-search-regression-v2.8.3.md`
> **OP Work Package:** #5329 (prod-2.8.4)
> **Repo BE:** `BE satuinbox/omnichannel-satuinbox-be` (branch v2.8.3)
> **Status:** Draft — untuk review Eng Lead (Naftal Yunior) sebelum eksekusi

---

## 1. Ringkasan Masalah (dari regression test)

| Skenario | Yang jebol | Breaking point |
|---|---|---|
| S1 (default 3-bulan) | Conversation Search | ~75VU — timeout 60s + 4.9% error |
| S2 (allTime, worst case) | Ticket Search | 25VU (21% error) → 100VU (**89% error**) |

Pola: **idle cepat (~1.4s @1VU) tapi collapse di konkurensi**, throughput mentok ~3–5 req/s apapun VU → **saturasi**, bukan query lambat. Endpoint yang jebol = yang result-set-nya besar saat itu (conversation kaya di default; ticket meledak di allTime).

---

## 2. Akar Masalah — TER-VERIFIKASI di kode (file:line)

### RC-1 — Connection pool Mongo kecil & asimetris (PRIMARY)
- `libs/common/src/lib/config/configurations/database.config.ts:8-9` → default `maxPoolSize=10`, `minPoolSize=2`.
- `.env.example:99` → **conversation pool = 20**; `.env.example:103` → **ticket pool = 10**.
- **Cocok persis dengan hasil test:** ticket (pool 10) jebol lebih awal @25VU di S2; conversation (pool 20) bertahan sampai ~75VU di S1. Pool = plafon konkurensi query app→Mongo. Begitu semua koneksi terpakai, request mengantri → latency meledak → timeout 60s.
- Resolver per-service: `libs/common/src/lib/database/database.module.ts:114-122` (`derivePoolSizeEnvKey` → `MONGODB_<SVC>_MAX_POOL_SIZE`). **Jadi pool bisa dinaikkan per service via env, tanpa ubah kode.**

### RC-2 — Conversation search = 3 query Mongo SEKUENSIAL per request (menahan koneksi lama)
`apps/conversation-service/src/app/repositories/conversation-search.repository.ts`:
- Stage 1 `findScopedCandidateIds` (L269)
- Stage 2 `findConversationIdsByMessageBodyAtlas` — query **collection `messages` terpisah** (L275, L560)
- Stage 3 main `$search` + `$addFields` + RBAC `$match` + `$lookup` + relevance + `$sort` + `$facet` (L281-305, L372-388)
- **1 request search = ~3 round-trip + facet (count+items 2 jalur)** → tiap request menahan koneksi pool jauh lebih lama dari 1 query. Memperberat RC-1. Ticket pipeline lebih ramping (tak ada message-body sekuensial seberat conversation) tapi tetap kena RC-1 saat result-set besar.

### RC-3 — Candidate cache MATI secara default (optimasi ada tapi tak aktif)
- `libs/common/src/lib/utils/global-search-cache.utils.ts:42` → `globalSearchCandidateCacheEnabled` default **false**.
- `libs/common/src/lib/config/configurations/app.config.ts:76` → flag ada, Redis cache-aside sudah diimplementasi untuk candidate + messageMatch ids.
- **Cache yang dimaksud untuk mengurangi re-scan per pagination TIDAK pernah aktif di test** (S3 di-skip). Potensi perbaikan belum dipakai.

### RC-4 — HPA pakai CPU/memory, tapi bottleneck IO-bound → pod TIDAK auto-scale saat saturasi
- `devops/k8s/11.conversation-service.yaml:122-134` → HPA trigger CPU 70% / mem 75%. Replicas 3→max 12.
- `devops/k8s/14.ticket-service.yaml:121-122` → replicas 3→**max 5**.
- Saat search saturasi, pod **menunggu Mongo** (IO-wait), **CPU tidak naik** → HPA tak trigger scale-up → kapasitas stuck di 3 pod walau antrian menumpuk. Ticket cap maxReplicas=5 lebih rendah dari conversation (12).

### RC-5 — `$facet` count exact tiap request (biaya tetap)
- `runPaginatedPipeline` (L372-388) → `$facet` menghitung **total exact** (`$count`) di samping items tiap request. Pada result-set besar (allTime ticket ribuan), count exact = scan penuh tiap kali.

---

## ⚠️ RC-0 — KEMUNGKINAN BESAR Atlas Search TIDAK AKTIF saat test (BLOCKER metodologi — PRIORITAS CEK #1)

**Temuan paling menentukan — dapat membalik seluruh interpretasi.**
- `app.config.ts:48` → `GLOBAL_SEARCH_ATLAS_ENABLED = process.env[...] === 'true'`; **`.env.example:17` → `GLOBAL_SEARCH_ATLAS_ENABLED=false` (default OFF).**
- Flag meng-gate KEDUA service: `conversation-search.repository.ts:167-168` & `ticket-search.repository.ts:151-152` → `isAtlasSearchEnabled()` default **false**.
- Jika false → `searchGlobal()` **jatuh ke `searchGlobalRegex()`** (`conversation` L164, L310; `ticket` L148, L294), BUKAN `searchGlobalAtlas()`. Artinya **semua run S1/S2/semua VU mungkin mengukur jalur `$regex` scan lama, bukan Atlas Search.**

**Bukti tidak langsung yang mendukung hipotesis ini:**
- Breakdown per-kwClass @50VU: Conversation `text`/`identifier` P95 **16–17.7s** (sangat lambat, konsisten dengan regex scan), message-body justru paling ringan — kebalikan dari ekspektasi "Atlas memperbaiki message-body".
- Ticket message-body P95 **6.6s @S1 (data tipis!)** — hanya masuk akal kalau reply-body di-scan `$regex`, bukan Atlas phrase index.
- "Hanya −16% vs baseline" wajar kalau Atlas tak aktif: kita mengukur jalur regex yang sama dengan baseline.

**Tidak bisa dikonfirmasi dari luar:** flag di-set via env di luar repo (tidak ada di `devops/`), response `meta` tidak membocorkan path. **HARUS tanya engineering: apakah `GLOBAL_SEARCH_ATLAS_ENABLED=true` di dev-v2 saat test.**

**Konsekuensi:**
- Jika flag OFF → seluruh regression test **invalid untuk menilai Atlas Search** — perlu RE-RUN dengan flag ON. Verdict "optimasi tak menyelesaikan masalah" belum tentu benar; mungkin optimasi belum pernah diuji.
- Jika flag ON → RC-1..RC-5 + QC-* berlaku, Atlas Search memang belum scale.

**Aksi #1 sebelum fixing apapun:** konfirmasi flag di dev-v2. Kalau OFF, set `GLOBAL_SEARCH_ATLAS_ENABLED=true` → re-run S1+S2 → baru interpretasi akar yang lain valid.

---

## 2b. Akar QUERY-level — TER-VERIFIKASI (melengkapi, bukan cuma pool/scaling)

Investigasi query/pipeline menemukan beban per-request yang besar **terlepas dari pool** — ini yang bikin tiap request mahal & menahan koneksi lama (memperparah RC-1/RC-2):

### QC-1 — Candidate stage fetch hingga 5.000 dokumen per request
- `conversation-search.repository.ts:123` → `MAX_CANDIDATE_CONVERSATIONS = 5000`; `:623` fetch candidate (`find().sort({updatedAt}).limit(5000)`).
- `ticket-search.repository.ts:58` → `MAX_CANDIDATE_TICKETS = 5000`; `:621` pola sama.
- Tiap search = tarik sampai **5000 `_id`** sebagai scope sebelum pipeline utama. Di tenant besar = scan luas tiap request. Angka 5000 belum di-tune per beban.

### QC-2 — `$lookup` messages dijalankan SEBELUM skip/limit (lookup untuk semua match, bukan 20 yang ditampilkan)
- Urutan pipeline: `...search → rbac $match → buildLookupStages ($lookup messages + $unwind + $project) → relevance → $sort → $facet [skip+limit]` (`conversation-search.repository.ts:281-305` + `:639` lookup, `:372-388` facet).
- `$lookup` ke collection `messages` (L639-663) terjadi pada **SELURUH hasil match**, baru dipotong 20 di `$facet`. Boros: untuk 500 match, 500 lookup padahal hanya 20 ditampilkan. **Pindahkan lookup ke DALAM `$facet.items` setelah skip+limit** → lookup hanya 20 baris. Ticket pakai `runPaginatedPipeline` yang sama (`:345`) → cek pola serupa.

### QC-3 — Message-body scan cap sampai 10.000 dokumen
- `conversation-search.repository.ts:125-127` → `MESSAGE_SCAN_MULTIPLIER=20`, `MESSAGE_SCAN_CAP=10_000`; `messageScanCap()` = `min(window×20, 10000)`. Default window 500 → cap **10.000**.
- Jalur message-body (`findConversationIdsByMessageBodyAtlas`, L583) chunk candidateIds + `Promise.all` Atlas query per chunk → bisa banyak sub-query paralel pada candidate besar. Cap 10k tinggi untuk fitur "suggestion".

### QC-4 — Masih ada `$regex` scan di jalur fallback reply-body ticket
- `ticket-search.repository.ts:841` → `find({ ticketId, content: { $regex: regex }, isDeleted })` — regex **unindexed** di collection messages ticket (jalur fallback non-Atlas).
- `conversation-search.repository.ts:557` → `findConversationIdsByMessageBody` (regex path) juga masih ada sebagai fallback. Pastikan jalur Atlas yang dipakai di prod, bukan regex fallback (cek guard pemilihan path).

---

## 2c. Data pendukung — breakdown P95 per kelas keyword @50VU (run 2026-11-13, `--out json`)

| Metric | identifier | text | message |
|---|---|---|---|
| **S1 Conversation P95** | 16,363 ms | **17,693 ms** ⚠️ | 12,555 ms |
| **S1 Ticket P95** | 206 ms | 203 ms | **6,623 ms** ⚠️ |
| **S2 Conversation P95** | — | 11,096 ms | 6,971 ms |
| **S2 Ticket P95** | — | 57,636 ms | **60,001 ms** (cap) |

**Koreksi hipotesis:**
- Conversation terberat = **`text` (fuzzy/multi-field), BUKAN message-body** (message justru paling ringan). Hipotesis awal "message-body biang" **salah untuk conversation**.
- Ticket: identifier/text **sangat sehat** (median ~120ms, P95 ~200ms) — hanya **message-body** (6.6s @S1 data tipis) & **result-set besar** (S2 allTime) yang jebol.
- Pola Conversation text/identifier 16–17s + Ticket message-body 6.6s @data-tipis = **konsisten dengan `$regex` scan**, bukan Atlas → mendukung RC-0 (flag Atlas kemungkinan OFF).

## 2d. Status validitas tiap akar (valid tanpa syarat vs bergantung flag Atlas)

| Akar | Berlaku kapan | Catatan |
|---|---|---|
| **RC-0** flag Atlas OFF | — | BLOCKER interpretasi; cek pertama |
| **QC-2** lookup-before-limit | **SELALU** (Atlas & regex) | `runPaginatedPipeline` dipakai kedua path → **quick win valid tanpa syarat** |
| **QC-1** candidate 5000 | **SELALU** | `findScopedCandidateIds` dipakai kedua path |
| **RC-5/QC** facet count exact | **SELALU** | facet di `runPaginatedPipeline` bersama |
| **RC-1** pool kecil | **SELALU** | plafon konkurensi app→Mongo apapun path |
| **RC-2** 3 query sekuensial | **SELALU** | candidate→messageMatch→main di kedua path |
| **RC-3** cache OFF | **SELALU** | cache-aside kedua path |
| **RC-4** HPA CPU-only | **SELALU** | IO-bound tak trigger scale |
| **QC-4** `$regex` scan | **Jika Atlas OFF = JALUR UTAMA** (kritis); jika ON = fallback saja | tingkat bahaya tergantung flag |

**Kesimpulan:** semua akar QUERY (QC-1, QC-2, RC-5) + pool/scaling (RC-1..RC-4) **valid tanpa syarat** — perbaiki apapun hasil cek flag. Hanya QC-4 yang tingkat-bahayanya bergantung flag Atlas.

---

## 3. Action Items (prioritas, ter-verifikasi)

### P0 — Immediate (config, low-risk, cepat)

| # | Fix | Lokasi | Catatan | Est |
|---|---|---|---|---|
| A1 | **Naikkan pool ticket + conversation** di env prod/staging | env: `MONGODB_TICKET_MAX_POOL_SIZE` (10→50), `MONGODB_CONVERSATION_MAX_POOL_SIZE` (20→50) | Tak ubah kode (resolver sudah ada, RC-1). Validasi Atlas `connections` limit per node cukup (pool×replica ≤ cluster max). | 0.5h + test |
| A2 | **Aktifkan candidate cache** | env: `GLOBAL_SEARCH_CANDIDATE_CACHE_ENABLED=true` + TTL | RC-3. Butuh Redis sehat. Uji S3 (warm) yang tadi di-skip. | 0.5h + test |
| A3 | **Turunkan request timeout search** di gateway (mis. 10–15s) + fail-fast | `apps/api-gateway/src/app/search/search.controller.ts` | RC: user nunggu 60s lebih buruk dari error cepat. Jangan gantung koneksi. | 2h |

> **A1+A2+A3 = kandidat perbaikan tercepat tanpa ubah pipeline.** Re-run regression setelah ini sebelum lanjut P1.

### P1 — Short term (scaling + HPA, perlu DevOps)

| # | Fix | Lokasi | Catatan | Est |
|---|---|---|---|---|
| B1 | **Tambah HPA metric berbasis beban request** (RPS / inflight / p95) bukan hanya CPU/mem | `devops/k8s/11.*.yaml:122`, `14.*.yaml` | RC-4: CPU-only HPA buta terhadap IO-wait. Pakai custom/external metric (Prometheus adapter). | 1–2d |
| B2 | **Naikkan ticket maxReplicas** 5→12 samakan conversation | `devops/k8s/14.ticket-service.yaml:122` | RC-4: ticket cap terlalu rendah, padahal S2 ticket yang jebol. | 0.5h |
| B3 | **Verifikasi kapasitas Atlas Search tier** (shared vs dedicated, node count) | Atlas console (bukan repo) | RC: `$search` dieksekusi di Atlas node, bisa jadi plafon sebenarnya di luar pool app. Ukur sebelum naikkan pool berlebihan. | 0.5d |

### P2 — Medium term (pipeline optimization, perlu BE dev + test ketat)

| # | Fix | Lokasi | Catatan | Est |
|---|---|---|---|---|
| **C0** | **Pindah `$lookup` messages ke DALAM `$facet.items` (setelah skip+limit)** — lookup hanya 20 baris, bukan semua match | conversation-search.repository.ts:372-388 (facet) + :639 (lookup); cek ticket runPaginatedPipeline:345 | **QC-2 — QUICK WIN, low-risk** (hanya urutan stage, hasil identik). Untuk 500 match: 500→20 lookup. Prioritas tinggi, bisa barengan P0. | 0.5–1d |
| C1 | **Hindari `$count` exact tiap request** — pakai estimasi / `hasMore` via limit+1 | conversation-search.repository.ts:372-388; pipeline ticket | RC-5: count exact mahal di result-set besar. `hasMore` cukup untuk UX suggestion. | 1–2d |
| C2 | **Bounding ticket allTime + turunkan candidate/scan cap** — cap hasil + require window minimal / paginate ketat; tune `MAX_CANDIDATE_*` (5000) & `MESSAGE_SCAN_CAP` (10000) | ticket-search pipeline + FE widening; conversation-search.repository.ts:123-127 | **QC-1/QC-3** + RC: allTime ribuan match = scan mahal. FE widening (3→6→12→allTime) jangan bebas. Cap 5000/10000 belum di-tune. | 2–3d (BE+FE) |
| C3 | **Review message-body sequential stage** conversation — paralelkan / gabung bila aman | conversation-search.repository.ts:269-279 | RC-2: 3 round-trip sekuensial menahan koneksi. Hati-hati korektness relevance. | 2–3d |
| C4 | **Pisahkan search ke pool/koneksi Mongo tersendiri** agar tak kontensi trafik chat-list | database.module per-service | RC-1/RC-2: search berat tak boleh menguras pool yang sama dengan chat-list. | 2d |
| C5 | **Pastikan jalur Atlas dipakai di prod, bukan `$regex` fallback** | ticket-search.repository.ts:841; conversation-search.repository.ts:557 | **QC-4**: regex path unindexed = collection scan. Verifikasi guard pemilihan path + hapus/gate fallback bila Atlas stabil. | 0.5d |

---

## 4. Urutan Eksekusi yang Disarankan

**Langkah 0 (WAJIB PERTAMA) — cek flag Atlas.** Konfirmasi `GLOBAL_SEARCH_ATLAS_ENABLED` di dev-v2 (RC-0). Kalau OFF → set `true`, re-run S1+S2 → ini saja bisa mengubah hasil drastis (jalur pindah dari `$regex` scan ke Atlas index). Tanpa langkah ini, interpretasi akar lain belum pasti.

**Paralel, tanpa nunggu flag (valid tanpa syarat):**
1. **C0 (QC-2) — pindah `$lookup` ke dalam `$facet.items`.** Quick win, low-risk, berlaku di Atlas & regex. Kerjakan segera.
2. **P0 config (A1 pool, A2 cache, A3 timeout).**

**Setelah langkah 0 + C0 + P0 → re-run regression (S1+S2, `--out json`), ukur delta.**
3. Jika masih FAIL → **B3 (ukur Atlas tier)** untuk tahu plafon di app (pool) atau Atlas node.
4. **P1 (HPA + B2 ticket replica).**
5. **P2 sisanya (C1 count, C2 cap, C3 sequential, C4 pool terpisah, C5 hapus regex fallback)** — hanya bila belum cukup; pipeline change berisiko, butuh test korektness.

**Prinsip:** RC-0 (flag) + C0/A1/A2 (quick, valid tanpa syarat) dulu. **Jangan langsung ke P2 pipeline change.** Buktikan hipotesis akar termurah dulu.

---

## 5. Cara Validasi (tiap fix)

- Re-run `k6/global-search/global-search-concurrent.js` (S1 25/50/75/100, S2 25/50/75/100, S3 warm) — bandingkan P95 per VU vs tabel baseline di executive summary.
- **Tambah `--out json`** kali ini untuk breakdown per kelas keyword (identifier/text/message-body) — konfirmasi jalur mana yang paling membaik.
- Monitor selama run: Atlas `connections`/`opcounters`, pod CPU vs latency (buktikan IO-wait), Redis hit-rate (A2).
- **Gate lulus:** combined P95 < 1.5s di S1 semua VU + S2 tidak ada error massal.

---

## 6. Catatan & Risiko

- **Zero-tolerance perf impact service lain (preferensi user):** naikkan pool bertahap; pool×replica tak boleh lewati Atlas connection limit (bisa malah lumpuhkan service lain). Validasi B3 dulu untuk pool besar.
- Semua akar di atas **ter-verifikasi di kode v2.8.3**; angka pool/replica/HPA dari file nyata. Kapasitas Atlas tier (B3) satu-satunya yang **belum** bisa diverifikasi dari repo (perlu akses Atlas console).
- Breakdown per-kwClass belum ada (summary saja) — re-run dengan `--out json` saat validasi.

---

## 7. Metadata

| Field | Value |
|---|---|
| Owner | Analyst (Dany Christian, PM) · Eng Lead: Naftal Yunior |
| Verified against | BE repo v2.8.3, file:line tercantum |
| Generated | 2026-11-11 |
| Related | executive-summary-global-search-regression-v2.8.3.md, WP #5329 |
