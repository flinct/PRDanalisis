# Performance Test Executive Summary — Global Search Regression

> **Assessment Report** · Regression Performance Test (FE+BE concurrent)
> **Baseline dibandingkan:** `Assessments/PERFORMANCE/executive-summary-global-search-separate.md` (2026-07-24, k6 Spike, **FAIL**)
> **OP Work Package:** #5329 (prod-2.8.4)
> **Plan:** `Assessments/PERFORMANCE/plan-global-search-regression-v2.8.3.md`

---

## Test Information

| Field | Value |
|---|---|
| Feature | Global Search — Separate Ticket + Conversation endpoints (FE hits both concurrently) |
| Module | Global Search Suggestion (Phase 1) |
| Build under test | **v2.8.3** (BE tag `prod-2.8.3.1`, FE branch `v2.8.3`) |
| Environment | dev-v2 staging (`https://dev-v2-api.satuinbox.com`) |
| Company / tenant | Chicken KFC (`692e677de6f74788e2e68719`) |
| Tool | Grafana k6 v1.2.2 |
| Auth | Direct `POST /api/auth/login` `{identifier,password}` → `body.accessToken` (Bearer) |
| Method | Per-iteration `http.batch` fires `/api/search/conversations` + `/api/search/tickets` **concurrently** (mirrors FE's two parallel queries); combined = max of the two |
| Test profile | warmup 60s@5VU → ramp 60s → sustain 180s@VU_MAX → rampdown 60s (per VU level) |
| Date | 2026-11-10 / 11 |
| Script | `sixV2Automation/k6/global-search/global-search-concurrent.js` |
| Raw results | `sixV2Automation/k6/global-search/results/` |

**Request timeout cap = 60s** (k6 default). A P95/max of exactly `60,001 ms` means requests were **cut off at the timeout**, i.e. true latency is ≥60s — the system did not respond in time.

---

## Scenarios

| # | Window | Keyword set (precheck-verified ≥10) | Tujuan |
|---|---|---|---|
| **S1** | default 3 bulan | `tes, test, AWB, order, refund, customer, support, SAP, CV-, barang` (10) | Kondisi produksi default — apple-to-apple vs baseline |
| **S2** | `allTime` | `tes, test, order, refund, customer, barang` (6, both-domain ≥10) | Worst case — tanpa pemotongan window |
| ~~S3~~ | — | — | SKIP (flag Redis cache tak bisa di-toggle di staging) |
| S4 | unified `/api/search` | — | (belum dijalankan — smoke backward-compat opsional) |

---

## Executive Summary

**Verdict: ❌ FAIL untuk kedua skenario.** Optimasi BE v2.8.3 (MongoDB Atlas Search + date window + candidate cache) **memperbaiki biaya per-query saat idle** (≈1.4s @1VU) **tetapi TIDAK menyelesaikan saturasi di bawah konkurensi**. P95 masih jauh di atas NFR 1.5s di semua level beban, dan sistem mulai **timeout + error** jauh sebelum beban puncak.

**Temuan paling penting — bottleneck bersifat kondisional terhadap VOLUME DATA, bukan endpoint tertentu:**
- **S1 (default window):** data ticket tipis (ter-window >3 bulan), data conversation kaya → **Conversation Search jadi bottleneck**, jebol (timeout + 4.9% error) di **~75VU**.
- **S2 (allTime):** data ticket meledak jadi ribuan (order 0→1267, customer 0→1373) → **Ticket Search jadi bottleneck**, **sudah jebol di 25VU** (21% error), parah di 100VU (**89% request ticket GAGAL**).

Endpoint mana yang jebol **tergantung mana yang punya result set lebih besar saat itu**. Akar sama: **Atlas Search pipeline tidak scale di konkurensi saat result set besar** — kemungkinan concurrency/throughput cap (connection pool Mongo/Atlas, kapasitas Atlas Search node, atau gRPC pool).

---

## Overall Health

| Component | S1 (default) | S2 (allTime) |
|---|:---:|:---:|
| Authentication | 🟢 Healthy (100%) | 🟢 Healthy (100%) |
| Conversation Search | 🔴 Critical (bottleneck, jebol ~75VU) | 🟡 Relatif sehat (P95 3–6s) |
| Ticket Search | 🟡 Degraded (ekor tinggi, median rendah) | 🔴 Critical (60s cap, error s/d 89%) |
| Database / Atlas Search | 🔴 Concurrency saturation | 🔴 Concurrency saturation |
| API Gateway | 🟡 Throughput-capped (~3–5 req/s) | 🟡 Throughput-capped (~1–3 req/s) |

---

## PRD Validation (NFR §11: P95 < 1,500 ms)

| Requirement | Target | S1 @100VU | S2 @100VU | Status |
|---|---:|---:|---:|:---:|
| Conversation Search P95 | < 1,500 ms | 43,855 ms | 3,452 ms | ❌ FAIL |
| Ticket Search P95 | < 1,500 ms | 3,084 ms | 60,001 ms | ❌ FAIL |
| Combined P95 (user-perceived) | < 1,500 ms | 43,855 ms | 60,001 ms | ❌ FAIL |
| HTTP failure rate | < 1% | 0.00% | 35.34% | ❌ FAIL (S2) |
| Login success | > 98% | 100% | 100% | ✅ PASS |

---

## S1 — Default Window (3 bulan): Degradation Curve

| VU | Conv median | **Conv P95** | Tick median | Tick P95 | **Combined P95** | req/s | **HTTP fail** | app errors |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 8,012 ms | 13,223 ms | 202 ms | 8,937 ms | 13,223 ms | 3.89 | 0% | 0 |
| 50 | 16,127 ms | 26,379 ms | 189 ms | 7,275 ms | 26,379 ms | 4.32 | 0% | 0 |
| 75 | 26,432 ms | **60,001 ms** ⚠️ | 170 ms | 5,199 ms | **60,001 ms** | 3.50 | **4.92%** | **62** |
| 100 | 27,540 ms | 43,855 ms | 136 ms | 3,084 ms | 43,855 ms | 5.31 | 0% | 0 |

**Pembacaan S1:**
- Conversation median naik **hampir linear** dengan VU (8s→16s→26s) → antrian/saturasi, bukan biaya query tetap.
- **Breaking point ~75VU**: Conversation timeout di 60s cap, **62 request gagal (4.9%)**.
- 100VU "terlihat lebih baik" (44s) dari 75VU (60s) = **artefak timeout** — request terlampau lambat ter-drop di 60s, bukan benar-benar lebih cepat.
- **Ticket sehat di S1**: median stabil ~150–200ms; P95 justru turun saat VU naik. Ekornya terseret kontensi resource bersama saat Conversation memuncak.

---

## S2 — allTime Window (worst case): Ticket Collapse

| VU | Conv median | Conv P95 | Tick median | **Tick P95** | **Combined P95** | req/s | **HTTP fail** | **Ticket error** |
|---:|---:|---:|---:|---:|---:|---:|---:|---:|
| 25 | 2,344 ms | 5,914 ms | 15,473 ms | **60,001 ms** ⚠️ | 60,001 ms | 1.22 | 9.30% | **21%** (41/199) |
| 100 | 1,386 ms | 3,452 ms | 60,000 ms | **60,001 ms** ⚠️ | 60,001 ms | 2.72 | **35.34%** | **89%** (346/391) |

**Pembacaan S2 (peran TERTUKAR vs S1):**
- **Ticket Search jebol total**: P95 = 60s cap di semua level. Error ticket **21% @25VU → 89% @100VU**. Saat window dibuka, ticket data meledak jadi ribuan → Atlas Search ticket saturasi + timeout massal.
- **Conversation justru sehat di S2** (P95 3–6s) — karena keyword set S2 berbeda & beban sistem didominasi Ticket yang saturasi duluan.
- **S2 lebih parah dari S1** → allTime = worst case terkonfirmasi. allTime bisa di-trigger user via FE widening (3→6→12→allTime).

---

## Trend Diagram — Conversation vs Ticket P95 per VU

```
P95 (ms, log-ish) — ⚠ 60000 = timeout cap (true latency ≥60s)

 60000 ┤        S1-conv●           S2-tick●━━━━━━━━━━━━━━━━●  (ticket collapse, allTime)
       │           ╱ ╲            (25VU)              (100VU)
 44000 ┤          ╱   ●  S1-conv@100 (timeout-dropped)
       │         ╱
 26000 ┤   S1-conv●
       │       ╱
 13000 ┤ S1-conv●
       │  S1-tick●━━●━━●━━●  (S1 ticket: 8.9→7.3→5.2→3.1, sehat, turun)
  5900 ┤              S2-conv●╌╌╌╌╌╌╌╌╌╌╌╌╌●  (S2 conv: 5.9→3.5, sehat)
  1500 ┤·······NFR·threshold·(P95<1.5s)··········· (hanya tercapai ≈1VU)
       └──────┬──────┬──────┬──────┬───────────
            25VU   50VU   75VU   100VU

S1 (default): Conversation = garis naik → timeout @75VU   |  Ticket = turun (sehat)
S2 (allTime): Ticket = flat di 60s cap (collapse)         |  Conversation = rendah (sehat)
```

**Baseline Jul'26 (pembanding):** Conv P95 25VU=12,007ms / 100VU=52,218ms · Tick P95 25VU=3,469ms / 100VU=4,199ms.

---

## v2.8.3 vs Baseline — Comparison

| Metrik | Baseline @100VU | v2.8.3 @100VU (S1) | Delta |
|---|---:|---:|---:|
| Conversation P95 | 52,218 ms | 43,855 ms | **−16%** (membaik, tetap FAIL) |
| Ticket P95 | 4,199 ms | 3,084 ms (S1) / 60,001 ms (S2) | tergantung volume data |
| Conversation P95 @25VU | 12,007 ms | 13,223 ms | **+10%** (sedikit lebih buruk) |

**Kesimpulan komparasi:** Atlas Search menggeser kurva sedikit (−16% di beban tinggi conversation) tetapi **tidak mengubah sifat saturasi**. Di beban rendah (25VU) bahkan ≈ sama / sedikit lebih buruk. Optimasi menyentuh biaya query, bukan skalabilitas konkurensi.

---

## Bottleneck Analysis

| Komponen | Status | Bukti |
|---|:---:|---|
| Authentication | 🟢 Stable | 100% success di semua run |
| Atlas Search — Conversation | 🔴 | Saturasi saat conversation data besar (S1): median linear naik, timeout @75VU |
| Atlas Search — Ticket | 🔴 | Saturasi saat ticket data besar (S2 allTime): 60s cap, error s/d 89% |
| Throughput cap | 🔴 | Mentok ~3–5 req/s (S1) / ~1–3 req/s (S2) apapun VU → **hard concurrency limit** |
| Query cost per-request | 🟢 | ≈1.4s @1VU — Atlas Search cepat saat idle; masalahnya murni konkurensi |

**Hipotesis akar (perlu konfirmasi engineering):**
- Connection pool Mongo/Atlas terbatas → request antri saat result set besar.
- Kapasitas Atlas Search node (shared tier?) jenuh di konkurensi.
- Pipeline Conversation berat: `$search` (identity + metadata wildcard + message-body index terpisah + join `in(_id)`) **+ post-`$search` RBAC `$match`** app-side per request.
- Pipeline Ticket meledak saat result set allTime besar (ribuan match) → scan/aggregate mahal.

---

## Risk Assessment

| Severity | 🔴 HIGH |
|---|---|

- **Production dengan data lengkap (bukan ter-window) → KEDUA endpoint berisiko.** Di dev window default menyembunyikan beban ticket; prod tidak.
- **allTime search = jalur paling berbahaya** — user dapat trigger via FE widening (3→6→12→allTime); Ticket akan timeout massal.
- Search tidak dapat dipakai di jam sibuk (latency 13–60s, error s/d 89%).
- SLA breach: P95 10–40x di atas threshold 1.5s.

---

## Engineering Recommendation

### Priority 1 — Immediate
- **Investigasi concurrency/connection pool** conversation-service & ticket-service ke Mongo/Atlas (throughput mentok ~3–5 req/s = indikator kuat pool/queue cap).
- **Review kapasitas Atlas Search tier** — apakah shared/under-provisioned untuk beban konkuren.
- **Audit pipeline Ticket di allTime** — result set ribuan match perlu bounding/pagination yang lebih ketat sebelum aggregate.

### Priority 2 — Short Term
- Aktifkan & uji **Redis candidate cache** (`app.globalSearchCandidateCacheEnabled`) di env yang bisa toggle — belum teruji (S3 di-skip).
- Batasi/validasi **widening ke allTime** di FE (rate-limit atau konfirmasi user) agar tak gampang memicu worst case.
- Tambah **circuit breaker + timeout lebih rendah** per endpoint search agar gagal cepat, bukan menggantung 60s.

### Priority 3 — Medium Term
- Pisahkan search ke pool/service sendiri agar tak kontensi dengan trafik lain.
- Slow-query monitoring + alert khusus search.
- Re-test regresi penuh setelah tiap perubahan.

---

## Limitations / Metodologi

- **Breakdown per kelas keyword (identifier/text/message-body) tidak tersimpan** di summary `handleSummary` — perlu `--out json` timeseries untuk memisahkan jalur message-body vs lainnya. Hipotesis message-body sebagai biang belum dikonfirmasi granular.
- **S3 (warm cache) di-skip** — flag tak bisa di-toggle di staging.
- **S4 (unified endpoint) & S2 50/75VU belum dijalankan** — S1 sudah 4 titik penuh; S2 2 titik sudah cukup menunjukkan collapse ticket.
- **75VU anomali 60s cap** vs 100VU 44s (S1) adalah artefak timeout, bukan 100VU lebih cepat.
- Angka `60,001 ms` = request ter-timeout; latency sebenarnya ≥60s.

---

## Recommended Next Test (setelah optimasi)
- Re-run S1+S2 sebagai regresi dengan `--out json` → breakdown per kwClass.
- S2 di 50/75VU → kurva collapse ticket lebih rinci.
- Spike test (burst→recover) → uji perilaku recovery pasca-lonjakan.
- Soak test 1h → memory leak / degradasi berkelanjutan.

---

## Final Verdict

| Status | ❌ FAIL (kedua skenario) |
|---|---|

**Primary finding:** Optimasi Atlas Search v2.8.3 memperbaiki biaya per-query saat idle (≈1.4s @1VU) tetapi **tidak menyelesaikan saturasi konkurensi**. Bottleneck bergeser dari full-scan (baseline) ke **concurrency/throughput cap**, dan berpindah antara Conversation (S1, conversation-heavy, jebol ~75VU) dan Ticket (S2 allTime, ticket-heavy, jebol 25VU / 89% error @100VU) tergantung volume result set. **Belum layak untuk trafik produksi** pada implementasi saat ini.

---

## Report Metadata

| Field | Value |
|---|---|
| Report Version | 1.0 |
| k6 Script | `k6/global-search/global-search-concurrent.js` |
| Runs analyzed | S1: 25/50/75/100VU · S2: 25/100VU |
| Generated | 2026-11-11 |
| Owner | Analyst (Dany Christian, PM) · Eng Lead: Naftal Yunior |
