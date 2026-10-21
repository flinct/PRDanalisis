# Implementation Plan — BD Feedback ke Prototype Induk (BD-1..5)

- **Target:** `prototypes/satuinbox-prototype/` (INDUK dulu; clone + standalone sync setelah per fase)
- **Author:** Dany Christian (Analyst) · **Eng Lead:** Naftal Yunior
- **Date:** 2026-10-16 · **Status:** PLAN (belum code)
- **Source:** `Assessments/audit/detail-sales/bd-feedback-prioritization-aging-assessment.md` v1.1
- **OQ resolution:** semua pakai **default rekomendasi** (keputusan user 2026-10-16):
  - BD-2 Unknown = **manual lempar** (bukan auto-move)
  - BD-2 ambang overdue = `nextActionAt < now` ATAU `now - stageEnteredAt > 7 hari` (global default)
  - BD-3 Next Action = **soft-nudge** (tak blokir simpan)
  - BD-4 funnel = **snapshot** (bukan histori transisi)
  - BD-5 quantity = **qty mentah** (tanpa value-per-unit); weighted value = **tidak** (out of scope)
  - BD-1 bobot priority = **default tunable** (lihat Fase 2)

---

## Prinsip (ponytail + aturan prototype)

- **`var` only** di page scripts (router re-append `<script>` → `const` top-level = SyntaxError). `const` hanya di `data.js` (load sekali).
- **Additive** — tak membongkar board/table/create-form/detail existing.
- **O(n) in-memory** atas `DB.leads` (±110). Nol dampak perf.
- **General/konfigurable** — tak hardcode makna metric/SLA; baca dari `DB.settings`.
- **Sync per fase:** tiap fase selesai di induk → `cp` file sales ke `sales-clone/` (kecuali data.js STORE_KEY) → `python build.py` (induk+clone) → `python sales-clone/build_standalone.py`.
- **Self-check** tiap fase: Node `.mjs` assert untuk logika non-trivial (score, overdue, funnel, metric).

---

## FASE 0 — Foundation data (prasyarat BD-1, BD-2, BD-5)

**File:** `shared/data.js`, `pages/leads.html`

1. **`stageEnteredAt` per lead** (BD-1 bottleneck + BD-2 aging):
   - Seed: tiap lead `stageEnteredAt = createdAt` (backfill). *Tak ada field mentah di 110 seed → set via migrasi di loadStore, ATAU tambah ke tiap objek seed.* **Pilih:** tambah derivasi di init (`DB.leads.forEach(l=>l.stageEnteredAt=l.stageEnteredAt||l.createdAt)`) agar tak sentuh 110 baris.
   - Set saat status berubah: `boardDrop` (leads.html:470) + transition (leads.html:673) → `dbUpdate('leads',id,{status:newStatus, stageEnteredAt:new Date().toISOString()})`.
2. **Sentinel PIC Unknown** (BD-2):
   - `DB.agents` tambah `{id:'unknown',name:'PIC Unknown',initials:'?',role:'pool'}`.
   - `assignee==='unknown'` = lead di pool, bisa di-claim.
3. **`DB.settings.leadMetrics`** (BD-5 config):
   ```js
   leadMetrics:{
     value:{enabled:true,label:'Pipeline Value',currency:'Rp'},
     count:{enabled:true,label:'Jumlah Lead'},
     quantity:{enabled:false,label:'Volume',unitLabel:'unit'}
   }
   ```
4. **`DB.settings.leadSla`** (BD-2 ambang, general):
   ```js
   leadSla:{ overdueDays:7 }  // ambang aging global; per-stage = future
   ```
5. **SEED_VERSION bump** → `2026-10-16-01` (induk `data.js`). Clone VER_KEY auto-reset.

**Self-check 0:** assert `stageEnteredAt` terisi semua lead; `leadMetrics`/`leadSla` ada.

---

## FASE 1 — BD-3 Follow-up Guard (soft-nudge)

**File:** `pages/leads.html`

1. **Helper:** `function needsPlan(l){return !getTerminal().includes(l.status) && !l.nextAction}` (var fn).
2. **Badge card** (`renderBoardCard`, dekat baris bc-contact): kalau `needsPlan(l)` → `<div class="bc-warn">⚠️ Tanpa rencana follow-up</div>` (reuse pola badge `no-contact`).
3. **KPI card baru** (`renderSummary` innerHTML): "Tanpa Follow-up Plan" = `leads.filter(needsPlan).length`, clickable → filter `__noplan`.
4. **Filter `__noplan`:** `matchLeadFilter` + `renderFilterBar` tambah cabang (mirror `__followup`).
5. **Soft-nudge saat simpan:** `saveCreateLead` (leads.html:891) + transition (:673) — kalau non-terminal & `!nextAction` → `showToast('💡 Tambahkan rencana follow-up untuk lead ini')` (tak blokir).

**Self-check 1:** assert `needsPlan` benar (terminal=false; ada nextAction=false; kosong+non-terminal=true).

---

## FASE 2 — BD-1 Prioritization (priority score + sort)

**File:** `pages/leads.html`

1. **`priorityScore(l)`** (var fn, bobot default tunable via konstanta `var PRI_W={value:..,overdue:..,bottleneck:..,segment:..}`):
   - value: `min(l.value/MAX_VALUE,1)` × w.value
   - overdue: `max(0, (now - nextActionAt)/day)` capped × w.overdue
   - bottleneck: `(now - stageEnteredAt)/day` capped × w.bottleneck
   - segment/tag: VIP/Enterprise/Hot Lead → +w.segment
2. **Sort queue follow-up** descending by score: di `renderBoard`/`renderTable` saat `leadFilter==='__followup'` (atau selalu untuk mode list), ganti sort `createdAt` → `priorityScore`.
3. **Badge alasan** di card: top alasan ("💰 value tinggi" / "⏰ telat 5h" / "🐢 stuck 12h") — fungsi `priorityReason(l)`.

**Self-check 2:** assert lead value tinggi + overdue > lead biasa; score deterministik; reason string sesuai komponen dominan.

---

## FASE 3 — BD-2 Aging + PIC Unknown (manual lempar)

**File:** `pages/leads.html`, `shared/data.js` (sentinel sudah di Fase 0)

1. **Helper:** `isOverdue(l)` = `(l.nextActionAt && new Date(l.nextActionAt)<now) || (now-new Date(l.stageEnteredAt))/day > DB.settings.leadSla.overdueDays`.
2. **Badge aging** di card: `⏰ overdue Nh` warna eskalasi (kuning <2× ambang, merah ≥). Umur stage dari `stageEnteredAt`.
3. **Aksi "Lempar ke Unknown"** (manual, di lead detail + card quick-action, role spv/admin): `throwToUnknown(id)` → `dbUpdate('leads',id,{assignee:'unknown'})` + activity log.
4. **Filter "Unknown — bisa diambil":** chip/KPI `assignee==='unknown'`.
5. **Aksi `claimLead(id)`:** `dbUpdate('leads',id,{assignee:currentUserId, stageEnteredAt:now})` + log. Tombol "Ambil lead" muncul saat `assignee==='unknown'`.

**Self-check 3:** assert `isOverdue` (nextActionAt lewat=true; stage>7h=true; fresh=false); claim mengubah assignee.

---

## FASE 4a — BD-5 Metric General (Value/Count/Quantity konfigurable)

**File:** `pages/leads.html`, `pages/settings-lead-pipeline.html`, `shared/data.js`

1. **Field `quantity`** opsional per-lead (default 0/undefined). Tambah ke `saveCreateLead` (leads.html:891) + inline-edit di lead detail. Input muncul **hanya bila** `leadMetrics.quantity.enabled`.
2. **`fmtMetric(axis, leads)`** parametrik (var fn): 
   - `axis='value'` → `fmtRupiah(sum value)`
   - `axis='count'` → `leads.length + ' lead'`
   - `axis='quantity'` → `sum(quantity) + ' ' + unitLabel`
3. **KPI summary + board card + pv-breakdown** pakai `fmtMetric` per axis aktif; tampilkan metric yang `enabled`. Value tetap default.
4. **Settings pipeline** (`settings-lead-pipeline.html`): section baru "Metrik Pipeline" — toggle enable + edit label tiap metric (value/count/quantity + unitLabel). Simpan via `saveAndApply` (:269) → `DB.settings.leadMetrics`.

**Self-check 4a:** assert `fmtMetric` tiap axis; quantity hidden saat disabled; settings persist.

---

## FASE 4b — BD-4 Conversion Funnel (snapshot)

**File:** `pages/leads.html`

1. **`funnelData()`** (var fn): per stage berurutan (non-terminal), `count` + `value`/`quantity` (pakai `fmtMetric`). Conversion stage→stage = `count[N+1]/count[N]` (snapshot approx).
2. **Section funnel** (collapsible, di bawah summary): bar horizontal per stage + % konversi antar-stage + highlight **bottleneck** (drop-off terbesar). Multi-sumbu: tampil count + value/quantity (pakai `fmtMetric`). Label eksplisit "approx (snapshot)".
3. **Diagram visual** (sesuai preferensi user: laporan sertakan diagram) — bar CSS murni, tanpa lib.

**Self-check 4b:** assert conversion ratio benar (count 10→4 = 40%); bottleneck = stage drop terbesar.

---

## Urutan eksekusi

```
Fase 0 (foundation) → Fase 1 (BD-3) → Fase 2 (BD-1) → Fase 3 (BD-2) → Fase 4a (BD-5 metric) → Fase 4b (BD-4 funnel)
```
Tiap fase: code induk → self-check → sync clone → build induk+clone → build_standalone → preview.

## Regresi yang dijaga (must-not-break)

- Board drag-drop + status transition (tambah `stageEnteredAt`, tak ubah flow).
- Create-form 3 varian (A/B/C) + stepper + status guard.
- Layout switcher (A/B/C/D) + mobile `@media 768` + role gating.
- Visit entry (pill/quick-action/badge) + hide-visit-nav.
- Isolasi localStorage clone (STORE_KEY `_saclone`).
- KPI existing (Total/Pipeline/Won/Lost) + pv-breakdown.

## Catatan

- Semua tambahan field (`stageEnteredAt`, `quantity`) + settings (`leadMetrics`, `leadSla`) + sentinel Unknown masuk **SEED_VERSION bump sekali** di Fase 0 (hindari multi-reset).
- `priorityScore` bobot di konstanta transparan → kalibrasi BD belakangan tanpa ubah struktur.
- Funnel snapshot diberi label jujur; histori transipsi sejati = future (butuh `stageHistory[]`).
