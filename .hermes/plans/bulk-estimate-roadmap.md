# Plan — Bulk Estimate Roadmap WP (QA Browser)

Status: PLAN (belum eksekusi)
Tanggal: 2026-10-21
File tersentuh: `Test/modules/ui-roadmap.js` (FE), `server.js` (sudah siap — lock+hard-kill ada)

## Tujuan
Estimate banyak WP sekaligus (bukan satu-satu klik detail panel). Reuse endpoint
`POST /api/dashboard/estimate` yang sudah ada + pola `opBulkPush` (sequential + progress).

## Keputusan user (2026-10-21)
1. **Scope** = WP pada view yang tampil (Month View / quarter aktif) **+ override select manual**
   (checkbox) di tiap section now / next / backlog. Bukan 1552 WP sekaligus.
2. **Eksekusi** = sequential di FE: loop satu-satu, progress bar, tombol Stop. Reuse pola `pushAllOpToOP`.
3. **Skip** WP yang sudah punya hasil (`devHours`/`qaHours` terisi, termasuk override). Hanya yang kosong.
4. **Concurrency = 1** (non-negotiable). Server lock (429) sudah enforce; FE jaga tetap sequential.

## Konstanta realita (ukur ulang sebelum eksekusi)
- Total WP ~1552 (header roadmap). Estimate ~1-4 menit/WP (grep BE+FE + optional research).
- Lock server: request ke-2 saat ada in-flight → 429. Hard-kill 300s. Wall-clock 240s run-budget.
- Pohon roadmap ~94K DOM node → state bulk HARUS panel-local-friendly (lihat §Risiko).

## Arsitektur

### Sumber kebenaran "belum diestimasi"
- Estimate hasil tersimpan di IDB `roadmap_op_estimate_v1` (map keyed wp.id), di-persist oleh EstimatePanel.
- Helper baru (module scope, pakai `window.loadRoadmapIDB`):
  - `isEstimated(estMap, wpId)` → true jika `e.devHours!=null || e.qaHours!=null ||
    e.override?.devHours!=null || e.override?.qaHours!=null`.
- Enumerate target = `scopeRows.filter(w => !isEstimated(estMap, w.id))` ∩ selection (jika ada).

### Selection (checkbox per section)
- State baru di RoadmapPage: `const [estSelect, setEstSelect] = useState(new Set())` (Set of wp.id).
  - CATATAN PERF: state select memicu re-render RoadmapPage (94K node). Mitigasi: lihat §Risiko R1.
- Checkbox di tiap row OP (now/next/backlog). Header section: "Select all belum-diestimasi di section ini".
- Jika selection kosong → default scope = SEMUA row tampil yang belum diestimasi.

### Runner bulk (reuse pola opBulkPush)
```
const [estBulk, setEstBulk] = useState(null);
  // null | { total, done, ok, fail, skipped, running, stop, current, errors:[{id,msg}] }
const estBulkStopRef = useRef(false);

async function runBulkEstimate(scopeRows) {
  const estMap = (await window.loadRoadmapIDB("roadmap_op_estimate_v1")) || {};
  let targets = scopeRows.filter(w => !isEstimated(estMap, w.id));
  if (estSelect.size) targets = targets.filter(w => estSelect.has(String(w.id)));
  if (!targets.length) { /* tampilkan "tidak ada yang perlu diestimasi" */ return; }
  estBulkStopRef.current = false;
  setEstBulk({ total: targets.length, done:0, ok:0, fail:0, skipped:0, running:true, errors:[] });
  for (const wp of targets) {
    if (estBulkStopRef.current) break;             // STOP: hormati sebelum request berikut
    setEstBulk(p => ({ ...p, current: wp.id }));
    const ctx = buildCtx(wp);                        // subject/desc/area/category/typeName (sama EstimatePanel)
    try {
      const d = await postEstimate(wp.id, ctx);      // AbortController 310s per WP
      if (d.ok && d.estimate) {
        await persistEstimate(wp.id, d.estimate);    // read-modify-write IDB (sama EstimatePanel.persist)
        setEstBulk(p => ({ ...p, ok:p.ok+1, done:p.done+1 }));
      } else throw new Error(d.error || "output tak valid");
    } catch (e) {
      // 429 = jangan dihitung fail permanen; retry sekali setelah jeda (lock mungkin dari klik manual)
      setEstBulk(p => ({ ...p, fail:p.fail+1, done:p.done+1, errors:[...p.errors,{id:wp.id,msg:e.message}] }));
    }
  }
  setEstBulk(p => ({ ...p, running:false, current:null }));
}
```
- `postEstimate` & `persistEstimate` = ekstrak dari EstimatePanel ke module-scope helper agar
  dipakai bersama (hindari duplikasi logika). EstimatePanel tetap render per-wp dari IDB.
- Setelah bulk selesai: EstimatePanel yang sedang terbuka perlu re-sync dari IDB (lihat §Risiko R2).

### UI
- Tombol "⚡ Bulk Estimate (N belum)" di sub-nav Roadmap, dekat "+ Q" / save indicator.
  - N = jumlah belum-diestimasi dalam scope (recompute saat view/selection berubah, pakai useMemo).
- Panel progress inline (bukan floating): `done/total`, ok/fail/skip, WP current, tombol **Stop**.
  - Stop → set `estBulkStopRef.current=true`; loop berhenti sebelum request berikutnya
    (request yang sedang jalan dibiarkan selesai / AbortController opsional).
- Checkbox per row + "select all belum-diestimasi" per section.

## Risiko & mitigasi

### R1 — re-render 94K node saat progress update (PENYEBAB CRASH SEBELUMNYA)
- `setEstBulk` tiap WP selesai → re-render RoadmapPage (94K node) tiap ~2.5 menit. Frekuensi RENDAH
  (bukan per-keystroke), jadi ACCEPTABLE — tapi `current`/progress yang update tiap detik TIDAK boleh
  di RoadmapPage state.
- Mitigasi: progress panel = **komponen terisolasi** (`BulkEstimateProgress`) dengan state sendiri,
  di-drive via ref/callback, SAMA pola EstimatePanel. RoadmapPage hanya tahu running/not-running (1 bit).
- Checkbox selection: kalau `estSelect` Set di RoadmapPage bikin lag saat toggle (94K node), pindah ke
  context/ref + komponen checkbox lokal. Ukur dulu; kalau <16ms/toggle, biarkan di parent.

### R2 — EstimatePanel stale setelah bulk
- EstimatePanel load IDB sekali saat mount. Kalau panel WP-X terbuka saat bulk meng-estimate WP-X,
  panel tak auto-update. Mitigasi: bulk broadcast event (`window.dispatchEvent('rm-estimate-updated',{id})`);
  EstimatePanel dengarkan → reload IDB untuk wp.id-nya. Low-cost, hanya panel terbuka yang re-render.

### R3 — lock bentrok dengan klik manual
- User klik Estimate manual saat bulk jalan → 429 di salah satu. Mitigasi: saat bulk running, disable
  tombol Estimate manual (atau queue). Tampilkan "bulk sedang jalan".

### R4 — wall-clock lama
- 30 WP × 2.5 min = ~75 menit. Tampilkan ETA kasar. Stop harus selalu responsif.
- Jangan auto-run semua 1552 dari sini (by design scope = view). Kalau user mau full, arahkan ke
  server-side job (fase lanjut, TIDAK di plan ini).

### R5 — kegagalan beruntun (hermes/upstream down)
- Kalau 3 WP berturut gagal non-429 → auto-pause + tampilkan warning (upstream mungkin down),
  jangan buang 30 request sia-sia. (lih. memory: upstream auth flaky).

## Langkah implementasi (urutan)
1. Ekstrak `buildEstimateCtx(wp,v,msDocs)`, `postEstimate(id,ctx)`, `persistEstimate(id,est)`,
   `isEstimated(estMap,id)` ke module scope. Refactor EstimatePanel memakainya (no behavior change).
2. Tambah event `rm-estimate-updated` broadcast di persistEstimate; EstimatePanel listen → reload.
3. Komponen `BulkEstimateProgress` (state lokal, Stop button).
4. `runBulkEstimate(scopeRows)` + `estBulkStopRef`. Guard 429-retry-once + R5 auto-pause.
5. Checkbox selection per row + "select all belum-diestimasi" per section (ukur perf R1).
6. Tombol "Bulk Estimate (N belum)" di sub-nav + wiring progress panel.
7. Disable tombol Estimate manual saat bulk running (R3).
8. Verifikasi: JSX parse, server lock masih 429, browser test — bulk 2-3 WP, cek tab responsif
   (CDP round-trip <50ms) selama loop, Stop bekerja, skip yang sudah ada.

## Yang TIDAK dilakukan (out of scope plan ini)
- Full 1552-WP background job server-side (butuh antrean persisten + polling — fase terpisah).
- Push estimate → OP estimatedTime (fitur terpisah yang sudah ditawarkan).
- Paralelisme >1 (ditolak user).
