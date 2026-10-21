# Assessment Report — BD Feedback: Prioritization, Aging, Follow-up Guard, Conversion Metrics

- **Domain:** Sales (Prospek / Lead Pipeline) — prototype
- **Author / Owner:** Dany Christian (Analyst)
- **Engineering Lead:** Naftal Yunior
- **Version:** 1.2
- **Date:** 2026-10-16
- **Status:** PARTIALLY_IMPLEMENTED (BD-1..5 sudah di induk) + ANALYSIS untuk BD-6 (Metric Mode Money/Volume/Both — belum code)
- **Source:** Input stakeholder Tim BD atas prototype Sales (4 butir) + metric "volume" (BD-5) + metric mode Money/Volume/Both (BD-6)
- **Scope:** `prototypes/satuinbox-prototype/pages/leads.html` + `shared/data.js` + `pages/settings-lead-pipeline.html` (dan clone `sales-clone/`)
- **Changelog:** v1.1 tambah §3.5 BD-5. v1.2 (2026-10-16) tambah §3.6 BD-6 Metric Display Mode (Money/Volume/Both) + status BD-1..5 implemented.

---

## 1. Ringkasan 4 Input BD

| # | Input BD | Inti kebutuhan | Risk yang disebut BD |
|---|----------|----------------|----------------------|
| BD-1 | Indikator follow-up ada, tapi belum terurut dari lead paling kritikal (prioritas, value, lama terlambat, bottleneck) | **Prioritization/ranking** follow-up queue | Tim BD masih memilah lead manual untuk menentukan prioritas kerja |
| BD-2 | Belum ada indikator **aging/overdue**; lead yang lewat batas waktu harus masuk ke **PIC Unknown** agar bisa dilempar ke BD lain | **Aging + auto-reassign** ke pool "Unknown" | Lead overdue menganggur di PIC yang tidak menindaklanjuti |
| BD-3 | Di detail lead, saat Next Action & Next Date kosong, belum ada reminder/validasi untuk memastikan terisi | **Follow-up guard** (validasi/pengingat plan) | Lead tersimpan di pipeline tanpa rencana follow-up |
| BD-4 | Belum ada metrik **conversion rate antar-stage** agar bottleneck tiap stage terlihat | **Funnel conversion metric** | Bottleneck per-stage tidak terlihat |

---

## 2. Current State (yang SUDAH ada di prototype)

Ditelusuri di `pages/leads.html` + `shared/data.js`:

- **Follow-up indikator (biner):** `isFollowup(l)` = `nextActionAt <= now + 3 hari` (`FOLLOWUP_DAYS=3`, leads.html:345-346). KPI card "Butuh Follow-up" + filter `__followup` (leads.html:366,388,395).
- **Next Action / Next Date field:** editable inline di lead detail (`nextAction`, `nextActionAt` — leads.html:510, 592). Tidak ada validasi wajib-isi.
- **Lead fields:** `status, value, assignee, tags, segment, nextAction, nextActionAt, createdAt, wonReason/lostReason, wonAt/lostAt` (data.js:248+). Pipeline value breakdown per stage sudah ada (`pvStages`, leads.html).
- **Won/Lost KPI card** per stage terminal sudah ada.
- **Board/Table/stage-filter** + create-form guard (title/email/value/status) sudah ada.

### Yang TIDAK ada (gap data/field)

- ❌ `priority` field pada lead (tidak ada sama sekali di seed).
- ❌ `stageEnteredAt` — timestamp kapan lead masuk stage saat ini (dibutuhkan untuk aging per-stage & bottleneck). Hanya ada `createdAt` global.
- ❌ Konsep **PIC Unknown / Unassigned pool** — `assignee` selalu terisi `u1..u5`; tidak ada nilai "unknown"/null-pool maupun aksi lempar.
- ❌ Skor komposit prioritas (gabungan value + overdue + bottleneck).
- ❌ Metrik **conversion rate antar-stage** (funnel). Tidak ada `conversion`/`funnel` sama sekali.
- ❌ Reminder/validasi saat Next Action kosong.

---

## 3. Gap Analysis & Rekomendasi per Input

### BD-1 — Prioritization / ranking follow-up queue

**Gap:** follow-up hanya biner + default sort by `createdAt`. Tak ada ranking kritikalitas.

**Rekomendasi — skor prioritas komposit (derivasi, tanpa field baru di sumber):**
Hitung `priorityScore(lead)` dari data yang SUDAH ada + 1 field turunan:
- **Value** — `value` (normalisasi, bobot tinggi).
- **Keterlambatan (overdue)** — `now - nextActionAt` kalau lewat; makin lama makin tinggi. (butuh hanya `nextActionAt`, sudah ada).
- **Bottleneck/aging stage** — `now - stageEnteredAt` (butuh field turunan baru `stageEnteredAt`, lihat BD-2).
- **Segment/tag** — VIP/Enterprise/Hot Lead naikkan bobot (sudah ada di `tags`/`segment`).

Queue follow-up di-sort **descending by score**; tampilkan badge alasan ("💰 value tinggi", "⏰ telat 5 hari", "🐢 stuck 12 hari di Contacted").

> **Lazy note:** score = fungsi murni dari field existing + 1 turunan. Tidak perlu tabel/engine baru. Default sort queue follow-up diganti dari `createdAt` → `priorityScore`.

### BD-2 — Aging / overdue + auto-reassign ke PIC Unknown

**Gap:** tak ada aging indikator, tak ada pool Unknown, tak ada aksi lempar.

**Rekomendasi (3-layer design, konsisten preferensi user — visibility / status / consumption):**
- **Visibility:** badge aging di card ("⏰ overdue 4 hari", warna eskalasi kuning→merah). Kolom/indikator "umur di stage" dari `stageEnteredAt`.
- **Status (date-only):** lead dianggap *overdue* bila `nextActionAt < now` ATAU `now - stageEnteredAt > SLA_stage`. Status murni dari tanggal, bukan override.
- **Consumption / aksi:** bila overdue melewati ambang (mis. > N hari), lead bisa **masuk pool "PIC Unknown"** (set `assignee='unknown'`), tampil di filter/kolom khusus "Unknown — bisa diambil", dan BD lain bisa **claim** (ambil → `assignee=self`). 

Butuh:
- Field turunan `stageEnteredAt` (set saat status berubah; backfill dari `createdAt` untuk seed lama).
- Nilai assignee sentinel `'unknown'` + entri agent semu "PIC Unknown".
- Aksi `claimLead(id)` + (opsional) auto-move ke Unknown saat overdue ekstrem.

> **Keputusan terbuka (OQ):** auto-move ke Unknown = otomatis saat lewat ambang, atau manual "lempar"? Default rekomendasi: **manual lempar + badge peringatan** dulu (aman), auto-move sebagai Phase lanjut.

### BD-3 — Follow-up guard (Next Action wajib)

**Gap:** Next Action/Next Date boleh kosong tanpa peringatan.

**Rekomendasi (non-blocking dulu):**
- **Indikator visual:** lead tanpa `nextAction` → badge "⚠️ Tanpa rencana follow-up" di card + detail (mirip pola "⚠️ Tanpa kontak" yang sudah ada).
- **Reminder saat simpan:** saat lead baru dibuat / status maju tanpa Next Action → toast/inline hint "Tambahkan rencana follow-up".
- **KPI card baru:** "Tanpa Follow-up Plan" (count lead non-terminal tanpa `nextAction`), clickable → filter.

> **OQ:** apakah Next Action jadi **hard-required** (blokir simpan) atau **soft-nudge** (peringatan)? Default rekomendasi: **soft-nudge** (konsisten "zero tolerance perf" tak relevan di sini; blocking bisa ganggu input cepat). Hard-required opsional per stage (mis. wajib mulai "Contacted").

### BD-4 — Conversion rate antar-stage (funnel)

**Gap:** tak ada metrik konversi stage→stage.

**Rekomendasi:**
- **Funnel sederhana (count-based):** untuk tiap transisi stage berurutan, `conversion = count(reached stage N+1) / count(reached stage N)`. Prototype tak punya histori transisi, jadi **Phase 1 = snapshot** berbasis distribusi lead saat ini per stage (approx funnel). Bottleneck = stage dengan drop-off terbesar.
- **Visual:** diagram funnel/bar horizontal per stage + % konversi antar-stage + highlight bottleneck (sesuai preferensi user: laporan sertakan diagram visual).
- **Phase 2 (akurat):** bila mau konversi historis sejati, butuh log transisi (`stageHistory[]` per lead). Prototype bisa mulai mencatat saat status diubah via `changeStatus`.

> **OQ:** funnel pakai approx snapshot (cepat, cukup untuk bottleneck relatif) atau histori transisi sejati (akurat, butuh stageHistory)? Default Phase 1: **snapshot**; Phase 2: histori.

---

### BD-5 — Metric "Volume" general (produk multi-perusahaan)

**Konteks:** Modul Leads akan **dijual sebagai fitur SatuInbox** (multi-tenant, bisnis tiap perusahaan berbeda). Maka definisi "volume" **tidak boleh di-hardcode** ke satu makna.

**Temuan riset (grounded):**
- Sales pipeline metric standar jatuh ke 3 kategori: **Volume, Conversion, Velocity**. "Volume" standar = **count atau value opportunity**, BUKAN selalu unit produk.
- "Pipeline volume refers to the total **value OR number** of opportunities" — maknanya relatif ke bisnis.
- Value (Rp) + Count (deal count) biasa **dipasangkan** sebagai dua sisi volume.
- "Sales volume = units sold" (akuntansi) valid, tapi hanya relevan untuk perusahaan yang jual **unit barang**; perusahaan jasa/langganan (seperti SatuInbox sendiri) tidak punya "unit".

**Keputusan (dikonfirmasi user):** model metric **3-sumbu general**:
1. **Value (Rp)** — sudah ada (`value`). Nilai nominal deal.
2. **Count** — **universal**, jumlah lead/deal (derivasi dari `DB.leads`, tanpa field baru). Selalu tersedia untuk semua perusahaan.
3. **Quantity** — **opsional per-lead**, field baru `quantity` (number), dengan **label dikonfigurasi perusahaan** (unit / seat / pcs / lisensi / dll). Perusahaan yang jual barang pakai ini; yang jual jasa boleh matikan.

**Config layer (dikonfirmasi user — Settings pipeline per-perusahaan):**
- Tiap metric (Value / Count / Quantity) bisa **di-toggle tampil** + **diberi label** lewat Settings pipeline.
- Settingan baru di `DB.settings` (mis. `leadMetrics: {value:{enabled,label,currency}, count:{enabled,label}, quantity:{enabled,label,unitLabel}}`).
- Default produk: Value ON (Rp) + Count ON; Quantity OFF (perusahaan aktifkan bila jual unit).

**Dampak ke metric existing:**
- KPI summary, board card, pipeline breakdown, dan **funnel (BD-4)** harus bisa tampil per sumbu metric terpilih (toggle Rp ↔ Count ↔ Quantity), bukan hardcode Rp.
- Funnel BD-4 ideal tampil **2 sumbu** (count + value/quantity) agar bottleneck terlihat baik dari jumlah maupun nilai.

**Dampak data model:**
- Field baru `quantity` (opsional) + `quantityLabel` global dari settings.
- `DB.settings.leadMetrics` config object → SEED_VERSION bump.
- Create/edit form: input Quantity muncul hanya bila `quantity.enabled`.

> **Lazy note:** Count = `array.length`, nol field baru. Quantity = 1 field opsional + 1 config object. Metric rendering diparametrik (`fmtMetric(axis, leads)`) supaya KPI/board/funnel pakai satu fungsi, tak duplikat per sumbu.

> **OQ BD-5:** (a) Quantity apakah perlu agregasi **value-per-unit** (Rp ÷ qty) juga, atau cukup qty mentah? (b) Weighted value (value × win-probability per stage) termasuk scope atau tidak?

---

### BD-6 — Metric Display Mode: Money / Volume / Both

**Permintaan:** metric saat ini berbasis money (Rp). Buat bisa dipilih mode tampilan: **Money**, **Volume**, atau **Both**.

**Status saat ini (hasil implementasi BD-5):**
- `DB.settings.leadMetrics` sudah punya 3 metric independen: `value` (Rp), `count`, `quantity` — masing-masing bisa `enabled` + label.
- `fmtMetric(axis, leads)` sudah ada (format agregat per sumbu).
- **TAPI** itu = *enable per-metric terpisah*, **bukan "mode tampilan terpadu"**. Dan banyak titik render **masih hardcode `fmtRupiah`**, belum lewat `fmtMetric`:
  - `renderBoardCard` amount (leads.html:569) → selalu Rp
  - `renderTable` amount (:590) → selalu Rp
  - pv-breakdown bar + legend (:512-513) → selalu Rp
  - terminal Won/Lost cards (:524) → selalu Rp

**Beda konsep (penting):**
| Konsep | Status | Makna |
|--------|--------|-------|
| **Enable per-metric** (BD-5) | ADA | metric mana yang *tersedia* |
| **Display Mode** (BD-6) | BELUM | dari yang tersedia, mana jadi **fokus utama** yang dipakai board/table/breakdown/funnel/terminal cards |

Jadi BD-6 = **satu switch mode global** yang menentukan sumbu utama tampilan, + **konsolidasi semua titik render ke `fmtMetric`** (hilangkan hardcode Rp).

**Opsi makna "Volume":** sesuai BD-5, Volume bisa = **Count** (jumlah lead, universal) ATAU **Quantity** (unit/seat, bila enabled). Perlu dilock: saat mode=Volume, tampilkan Count atau Quantity? Rekomendasi: **Quantity bila enabled, else Count** (fallback universal).

**Desain diusulkan:**
1. Field baru `DB.settings.leadMetrics.mode` = `'money' | 'volume' | 'both'` (default `'money'` — tak ubah perilaku existing).
2. Resolver `primaryAxis()` → `mode==='money'?'value' : mode==='volume'?(quantity.enabled?'quantity':'count') : null(both)`.
3. `metricCardHTML(leads)` / `cardAmountHTML(lead)` parametrik:
   - mode=money → Rp
   - mode=volume → count/qty
   - mode=both → dua baris (Rp + count/qty)
4. **Refactor semua titik hardcode** (`:569`, `:590`, `:512-513`, `:524`) → pakai resolver. Ini inti kerja — biar mode benar-benar mengubah seluruh tampilan, bukan cuma KPI summary.
5. **Switcher UI:** di toolbar leads (dekat view-toggle Board/Table) → segmented `💰 Money | 📦 Volume | ⚖️ Both`. Atau di Settings pipeline. Rekomendasi: **toolbar** (sering diganti, cepat) + default tersimpan di Settings.

**Dampak data model:** cuma +1 field `mode` (enum). SEED bump. Nol field lead baru.

**Dampak render:** semua surface metric lewat satu resolver → mode konsisten di board card, table, pv-breakdown, terminal cards, funnel (funnel sudah multi-sumbu, tinggal ikut mode untuk emphasis). **Ini membereskan inkonsistensi existing** (hardcode Rp) sekalian.

**Risk:**
| Risk | Mitigasi |
|------|----------|
| Mode=Volume tapi quantity semua 0 (belum diisi) → board terlihat kosong angka | Fallback ke Count bila quantity disabled; bila enabled tapi 0 → tampil "0 unit" jujur |
| Both bikin card padat di mobile | Mode Both dua baris ringkas; di `@media 768` boleh collapse ke primary saja |
| pv-breakdown (bar proporsional by value) tak masuk akal untuk count | Saat mode≠money, bar breakdown proporsional by axis aktif (count/qty), bukan Rp |

> **Lazy note:** inti BD-6 = 1 field enum + 1 resolver + refactor ~6 titik hardcode ke `fmtMetric`. Switcher = segmented kecil (pola sama view-toggle). Tak ada field lead baru.

> **OQ BD-6:** (a) Switcher di **toolbar** (cepat ganti) atau **Settings** (persist per-perusahaan) — atau dua-duanya (toolbar override, Settings default)? (b) Mode=Volume → **Count** atau **Quantity** (bila enabled)? (c) Mode default produk = **money** (aman) atau **both**?

---

## 4. Dependency Analysis

| Kebutuhan | Butuh field baru | Butuh aksi/UI baru | Depends on |
|-----------|------------------|--------------------|------------|
| BD-1 priority rank | — (turunan) | sort + badge alasan | BD-2 `stageEnteredAt` (untuk komponen bottleneck) |
| BD-2 aging + Unknown | `stageEnteredAt`, assignee `'unknown'` | badge aging, filter Unknown, `claimLead` | — |
| BD-3 follow-up guard | — | badge, KPI, nudge | — |
| BD-4 conversion | Phase 2: `stageHistory[]` | funnel chart | — (Phase 1 snapshot); **BD-5** (funnel per sumbu metric) |
| BD-5 metric general | `quantity` (opsional), `DB.settings.leadMetrics` | toggle metric Rp/Count/Qty, Settings metric, `fmtMetric(axis)` | — (foundation metric; dipakai KPI/board/funnel) |

**Shared foundation:** `stageEnteredAt` dipakai BD-1 (bottleneck) + BD-2 (aging). **BD-5 (`fmtMetric` parametrik + config)** menyentuh semua surface metric (KPI, board, breakdown, funnel) → sebaiknya dikerjakan sebelum/berbarengan BD-4 agar funnel langsung multi-sumbu. Dua foundation ini (`stageEnteredAt`, metric-config) dikerjakan lebih dulu.

---

## 5. Impact Analysis

- **Data model (`data.js`):** tambah `stageEnteredAt` (backfill `=createdAt`), sentinel agent "PIC Unknown". Perlu **SEED_VERSION bump** agar re-seed. Isolasi clone key tetap.
- **Render (`leads.html`):** sort queue follow-up diganti; badge baru di `renderBoardCard`; KPI card baru; funnel section baru; aksi claim. Semua additive — tak membongkar board/table existing.
- **Guard top-level `const`:** semua tambahan pakai `var` (aturan prototype: router re-append script → `const` = SyntaxError).
- **Clone + standalone:** tiap perubahan `leads.html`/`data.js` wajib sync ke `sales-clone/` + rebuild `build_standalone.py`.
- **Perf:** semua derivasi O(n) atas array lead in-memory; n kecil (±110). Nol dampak.

---

## 6. Risk Analysis

| Risk | Mitigasi |
|------|----------|
| Auto-move ke Unknown terlalu agresif → lead "hilang" dari PIC asal tanpa sadar | Default manual-lempar + badge; auto-move di-flag Phase lanjut + konfirmasi |
| Funnel snapshot disalahartikan sebagai konversi historis | Label eksplisit "approx (snapshot)" + OQ ke BD apakah butuh histori |
| Hard-required Next Action ganggu input cepat | Default soft-nudge; hard-required opsional per stage |
| `stageEnteredAt` backfill dari `createdAt` bikin aging seed lama tampak ekstrem | Terima untuk prototype (data dummy); jelaskan di catatan |
| Priority score bobot sembarang → ranking tak dipercaya BD | Bobot dibuat transparan + badge alasan; tunable, minta validasi BD |

---

## 7. Plan Berfase (usulan — belum dieksekusi)

### Fase 0 — Foundation data (prasyarat BD-1 & BD-2)
- Tambah `stageEnteredAt` ke lead (set di `changeStatus`, backfill `=createdAt`).
- Tambah sentinel assignee `'unknown'` + agent semu "PIC Unknown".
- SEED_VERSION bump.

### Fase 1 — BD-3 Follow-up guard (paling murah, nol field baru)
- Badge "⚠️ Tanpa rencana follow-up" + KPI card + soft-nudge saat simpan.

### Fase 2 — BD-1 Prioritization
- `priorityScore()` + sort queue follow-up descending + badge alasan.

### Fase 3 — BD-2 Aging + PIC Unknown
- Badge aging eskalasi + filter "Unknown — bisa diambil" + `claimLead` + (opsional) auto-move.

### Fase 4 — BD-5 Metric general + BD-4 Conversion funnel
- **BD-5 dulu:** field `quantity` opsional + `DB.settings.leadMetrics` + `fmtMetric(axis,leads)` parametrik + toggle metric (Rp/Count/Qty) di KPI/board/breakdown + Settings pipeline metric (enable/label).
- **Lalu BD-4:** snapshot funnel + bottleneck highlight (diagram) — tampil multi-sumbu (count + value/quantity) langsung memakai `fmtMetric`.
- (Opsional Phase lanjut) `stageHistory[]` untuk konversi historis.

> Urutan ini menaruh foundation dulu (`stageEnteredAt` + metric-config), lalu dari termurah (BD-3) ke terberat (BD-5+BD-4). Bisa diubah sesuai prioritas BD. BD-5 sengaja sebelum BD-4 agar funnel langsung multi-sumbu, tak perlu retrofit.

---

## 8. Open Questions untuk BD / PM (blocking sebagian scope)

1. **BD-2:** PIC Unknown — auto-move otomatis saat overdue, atau manual "lempar" oleh PIC/SPV? (default: manual dulu)
2. **BD-2:** ambang overdue untuk masuk Unknown — berapa hari? per-stage SLA atau global?
3. **BD-3:** Next Action — hard-required (blokir) atau soft-nudge (peringatan)? wajib mulai stage mana?
4. **BD-4:** funnel — approx snapshot cukup, atau butuh konversi historis sejati (butuh log transisi)?
5. **BD-1:** bobot priority score (value vs overdue vs bottleneck vs segment) — ada preferensi BD, atau pakai default lalu kalibrasi?
6. **BD-5:** Quantity — perlu agregasi value-per-unit (Rp ÷ qty) juga, atau cukup qty mentah?
7. **BD-5:** Weighted value (value × win-probability per stage) — termasuk scope metric atau tidak?

---

## 9. Kesimpulan

5 input BD valid dan saling terkait lewat dua foundation: `stageEnteredAt` (BD-1 bottleneck + BD-2 aging) dan metric-config `fmtMetric`/`leadMetrics` (BD-5 dipakai KPI/board/funnel BD-4). Karena modul Leads **dijual sebagai fitur produk general**, definisi "volume" dibuat **konfigurable per-perusahaan** (Value Rp + Count universal + Quantity opsional ber-label), bukan di-hardcode. Semua bisa dikerjakan additive di atas data/UI existing tanpa membongkar board/table/create-form. **Tidak ada implementasi pada iterasi ini** — menunggu keputusan OQ (BD-2 auto vs manual, BD-3 blocking vs nudge, BD-4 snapshot vs histori, BD-5 qty-mentah vs per-unit) sebelum eksekusi fase.
