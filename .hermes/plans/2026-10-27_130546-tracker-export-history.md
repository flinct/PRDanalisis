# Tracker Export History + Statistics Implementation Plan

> **For Hermes:** Implement task-by-task. Target file utama: `Test/modules/ui-tracker-v2.js` + wiring tab di `Test/testcase-browser.html`. File JSX (inline Babel) — verifikasi parse pakai esbuild `.jsx`, bukan `node --check`.

**Goal:** Saat user menekan **Export HTML** di Tracker v2, snapshot export tersebut dipersist sebagai *history entry* (shared, server-side). Sub-tab baru **History** menampilkan daftar riwayat export + **line chart trend overall completion %** antar waktu, dan setiap entry bisa **di-re-open** jadi presentation (full WP snapshot tersimpan).

**Architecture:**
- Storage = **server seed file** `Assessments/audit/00-Timeline/.tracker-export-history.json` lewat endpoint generik `GET/PUT /api/files/content?path=…` (pola sama `.roadmap-seed.json`). Tidak perlu endpoint server baru.
- Tiap entry = **metrik ringkas** (untuk chart & tabel, selalu dimuat) + **full WP snapshot** (untuk re-open presentation, boleh lazy — lihat Risiko). Satu file JSON array of entries, append-only (dengan cap retensi).
- Trigger **hanya Export HTML** (`launch(false, true)` di `ui-tracker-v2.js:412`). Present & Operator TIDAK menulis history.

**Tech Stack:** React (inline Babel, `React.createElement` via JSX), localStorage (cache) + `/api/files/content` (source of truth), SVG inline (line chart, pola sama ring/hbar yang sudah ada — no chart lib).

---

## Tampilan (desain UI) — ringkas

Sub-tab baru di deret Tracker: `overview · roadmap · planner · tracker · cost · **history**` (`testcase-browser.html:8944`).

Halaman **History** (urut atas→bawah):
1. **Header strip**: judul "Export History" · filter version (reuse dropdown versi? tidak — history lintas versi; tampilkan chip versi per entry) · tombol **↻ Refresh** (re-pull seed) · **🗑 Clear all** (konfirmasi).
2. **Trend card** (hero): line chart `overall completion %` (sumbu-X = timestamp export, sumbu-Y = 0–100%). Satu garis = overall%. Hover titik → tooltip (tanggal, versi, total task, %). Jika >1 versi di history, tawarkan toggle "All / per version" (garis per versi) — opsional tahap 2.
3. **Tabel riwayat**: kolom `Tanggal | Versi | Periode | Total task | Overall % | Closed | Aksi`. Aksi: **▶ Re-open** (buka presentation dari snapshot), **⬇ Unduh ulang HTML** (opsional), **🗑 Hapus** (satu entry).
4. Empty state: "Belum ada export. Tekan ⬇ Export HTML di tab Tracker untuk mulai mencatat history."

Visual pakai token `DV2.*` (CARD/BORDER/CYAN/T1/T2/T3) + helper `dv2Card`/`dv2SecTitle` yang sudah ada → konsisten dengan tracker.

## Data (model) — bentuk entry

File: `Assessments/audit/00-Timeline/.tracker-export-history.json`
```jsonc
{
  "version": 1,
  "entries": [
    {
      "id": "exp_1730000000000",        // `exp_<ts>`
      "ts": 1730000000000,               // Date.now() saat export
      "exportedBy": "Dany Christian",    // dari localStorage updatedBy bila ada, else "—"
      "versionLabel": "v2.8.3, v2.8.4",  // snap.version
      "versions": [{"id":"123","name":"v2.8.3"}],
      "period": "week14",                // snap.initialPeriod
      "verView": "all",                  // snap.initialVer

      // ── METRIK RINGKAS (selalu dimuat; feed chart + tabel) ──
      "metrics": {
        "total": 42,
        "overallPct": 63,                // sama rumus owSum/owActive (weighted, stalled excluded)
        "closed": 11,
        "statusCounts": { "New": 3, "In progress": 20, "Closed": 11, "On Hold": 2 },
        "prioCounts": { "P0":1,"P1":5,"P2":30,"P3":6 },
        "difficulty": { "Easy":10,"Medium":20,"Hard":8,"Unknown":4 },
        "time": { "spentH": 120.5, "estH": 200, "remainingH": 79.5 },
        "milestones": [ { "slug":"ops", "name":"Ops, QA & BAU", "n":12, "pct":55, "done":4 } ]
      },

      // ── FULL SNAPSHOT (untuk re-open presentation) ──
      "snap": { /* objek snap IDENTIK yang hari ini ditulis ke tp_snap_<ts> (ui-tracker-v2.js:390-402) */ }
    }
  ]
}
```
- **Retensi**: cap `entries` ke N terakhir (default 50) untuk jaga ukuran file. Lama dibuang dari depan. (Alasan: full `snap.wps` besar.)
- `metrics` dihitung SEKALI saat export dari `filtered`/`exportRows` yang sudah ada di scope `TrackerPage`, bukan re-derive dari snap saat render → tabel/chart ringan.

---

## Prasyarat / asumsi
- Endpoint `PUT /api/files/content?path=…` sudah ada (`server.js:853`), menulis file via `safePath` (localhost app login). History reuse ini — **tidak ada perubahan server**.
- `TrackerPresentation.open(snap)` di `tracker-presentation.html` sudah bisa menerima snap lengkap. Re-open = tulis ulang snap ke `tp_snap_<ts>` lalu buka `tracker-presentation.html?snap=<key>` (persis pola `launch`).
- Semua metrik yang dibutuhkan sudah dihitung di `TrackerPage` (`overallPct`, `statusGroups`, `prioGroups`, `diffGroups`, time tracking, milestone `agg`). Export handler cukup membungkusnya.

---

## Step-by-step plan

### Task 1: Helper modul — load/save history seed
**Objective:** Fungsi baca/tulis file history + localStorage cache, di module-scope `ui-tracker-v2.js` (atas, sebelum `TrackerPage`).

**Files:** Modify `Test/modules/ui-tracker-v2.js` (tambah setelah blok helper atas, mis. setelah `cmpVersion`, ~line 91).

**Isi:**
```js
const TEH_PATH = "Assessments/audit/00-Timeline/.tracker-export-history.json";
const TEH_CACHE = "tracker_export_history_v1"; // localStorage cache
const TEH_MAX = 50;
async function tehLoad() {
  // cache dulu (cepat), lalu server (source of truth) overwrite
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem(TEH_CACHE) || "null"); } catch {}
  try {
    const r = await fetch("/api/files/content?path=" + encodeURIComponent(TEH_PATH));
    if (r.ok) {
      const d = await r.json();
      const doc = d && d.content ? JSON.parse(d.content) : (d.entries ? d : null);
      if (doc && Array.isArray(doc.entries)) {
        try { localStorage.setItem(TEH_CACHE, JSON.stringify(doc)); } catch {}
        return doc;
      }
    }
  } catch {}
  return cached && Array.isArray(cached.entries) ? cached : { version: 1, entries: [] };
}
async function tehSave(doc) {
  const trimmed = { version: 1, entries: (doc.entries || []).slice(-TEH_MAX) };
  const body = JSON.stringify(trimmed);
  try { localStorage.setItem(TEH_CACHE, body); } catch {}
  try {
    await fetch("/api/files/content?path=" + encodeURIComponent(TEH_PATH), {
      method: "PUT", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: body }),
    });
  } catch {}
  return trimmed;
}
```
> **Cek dulu** format respons `GET /api/files/content`: baca `server.js` handler GET-nya (sekitar line 820-852) untuk tahu apakah balikannya `{content}` atau raw. Sesuaikan parsing `d.content` di `tehLoad`.

**Verifikasi:** `esbuild ui-tracker-v2.js.jsx` exit 0.

---

### Task 2: Builder metrik ringkas dari state TrackerPage
**Objective:** Fungsi `buildExportMetrics()` yang memakai nilai yang SUDAH dihitung di render (`total, overallPct, statusGroups, prioGroups, diffGroups`, time, milestone agg) → objek `metrics` sesuai model.

**Files:** Modify `Test/modules/ui-tracker-v2.js` di dalam `TrackerPage`, dekat `launch` (sebelum return, ~line 386).

**Isi (inti):**
```js
const buildExportMetrics = () => {
  const totalSpent = filtered.reduce((s, wp) => s + opHours(wp.spentTime), 0);
  const totalEst = filtered.reduce((s, wp) => s + opHours(wp.estimatedTime), 0);
  // milestone ringkas: reuse agg + byCat yang ada di blok milestone. Jika agg/byCat
  // ada di dalam IIFE milestone, angkat perhitungan ringkasnya ke sini atau hitung ulang kecil.
  const byCat = {};
  filtered.forEach(wp => { const c = wpCategory(wp); (byCat[c] = byCat[c] || []).push(wp); });
  const msSummary = Object.keys(byCat).map(slug => {
    const list = byCat[slug];
    let wsum = 0, act = 0, done = 0;
    list.forEach(wp => { const s = mapOpStatusId(wp.statusId || 0); if (STALLED(s)) return; wsum += statusWeight(s); act++; if (IS_DONE(s)) done++; });
    return { slug, name: RM_CAT_NAME[slug] || slug, n: list.length, pct: act ? Math.round(wsum/act) : 0, done };
  });
  return {
    total, overallPct, closed: closedCount,
    statusCounts: { ...statusGroups }, prioCounts: { ...prioGroups }, difficulty: { ...diffGroups },
    time: { spentH: +totalSpent.toFixed(2), estH: +totalEst.toFixed(2), remainingH: +Math.max(0, totalEst-totalSpent).toFixed(2) },
    milestones: msSummary,
  };
};
```

**Verifikasi:** esbuild exit 0; nilai `overallPct` identik dgn yang tampil di hero ring.

---

### Task 3: Hook Export HTML → tulis history
**Objective:** Saat Export HTML ditekan, selain buka tab presentation, catat entry ke history.

**Files:** Modify `Test/modules/ui-tracker-v2.js` — fungsi `launch` (~390-407) dan handler tombol Export HTML (~412).

**Rencana:**
- Ubah `launch(asOperator, autoExport)`: setelah `snap` dibentuk dan `localStorage.setItem(key, ...)`, **jika `autoExport === true`** panggil `recordExport(snap)` (async, tidak memblok buka tab).
- `recordExport(snap)`:
```js
const recordExport = async (snap) => {
  try {
    const doc = await tehLoad();
    const entry = {
      id: "exp_" + Date.now(), ts: Date.now(),
      exportedBy: (() => { try { return localStorage.getItem("qa_tracker_rows_updated_by") || "—"; } catch { return "—"; } })(),
      versionLabel: snap.version, versions: snap.versions || [],
      period: snap.initialPeriod, verView: snap.initialVer,
      metrics: buildExportMetrics(),
      snap, // full snapshot utk re-open
    };
    doc.entries.push(entry);
    await tehSave(doc);
    window.dispatchEvent(new CustomEvent("tracker-export-history-updated"));
  } catch {}
};
```
- Tombol Export HTML tetap `onClick={() => launch(false, true)}` — tidak berubah; pencatatan masuk lewat guard `autoExport`.

**Verifikasi:** esbuild exit 0. Manual: tekan Export HTML → file `.tracker-export-history.json` bertambah 1 entry (cek via `read_file`).

---

### Task 4: Komponen HistoryPage (tabel + empty state)
**Objective:** Komponen baru `HistoryPage()` di `ui-tracker-v2.js` (module-scope, BUKAN di dalam TrackerPage — hindari remount; pelajaran dari ui-roadmap jitter).

**Files:** Modify `Test/modules/ui-tracker-v2.js` (tambah fungsi `HistoryPage` sebelum `return { TrackerPage }`), dan export: `return { TrackerPage, HistoryPage };`.

**Isi inti:**
- `const [doc,setDoc]=React.useState({entries:[]}); const [loading,setLoading]=React.useState(true);`
- `useEffect`: `tehLoad().then(d=>{setDoc(d);setLoading(false);})`; subscribe event `tracker-export-history-updated` → reload.
- Render: header (Refresh, Clear all), **Trend card (Task 5)**, lalu tabel entries (urut `ts` desc). Tiap baris: tanggal (`new Date(ts).toLocaleString()`), versi, periode, total, overallPct (pill), closed, aksi (Re-open/Hapus).
- `reopen(entry)`: `const k="tp_snap_"+Date.now(); localStorage.setItem(k, JSON.stringify(entry.snap)); window.open("./tracker-presentation.html?snap="+encodeURIComponent(k),"_blank");`
- `removeOne(id)`: filter entries, `tehSave`, `setDoc`.
- `clearAll()`: konfirmasi → `tehSave({entries:[]})`.

**Verifikasi:** esbuild exit 0.

---

### Task 5: Trend line chart (SVG) overall completion %
**Objective:** Line chart inline-SVG di dalam HistoryPage: X=export ke-i (atau ts), Y=0–100.

**Files:** Modify `Test/modules/ui-tracker-v2.js` (helper `trendChart(entries)` dalam HistoryPage atau module-scope).

**Rencana (no lib):**
- Ambil titik `entries.map(e=>({x:e.ts, y:e.metrics.overallPct}))` urut `ts` asc.
- `viewBox="0 0 W H"`, map x linear ke [padL, W-padR], y: `H-padB - (y/100)*(H-padT-padB)`.
- Gambar: grid Y (0/25/50/75/100), `<polyline points=…>` warna `DV2.CYAN`, titik `<circle>` + `<title>` (tooltip native: `${tgl} · ${versi} · ${total} task · ${y}%`).
- Jika 0–1 entry: tampilkan teks "Butuh ≥2 export untuk trend." (1 titik tetap digambar).
- Toggle "per version" = tahap 2 (opsional): group entries by `versions[0].id`, satu polyline per versi + legend.

**Verifikasi:** esbuild exit 0; buka 2+ entry → garis naik/turun sesuai %.

---

### Task 6: Daftarkan sub-tab "History" di dashboard
**Objective:** Tambah tab History ke navigasi Tracker + routing render.

**Files:** Modify `Test/testcase-browser.html`:
- `~line 8849/6849`: `const { TrackerPage, HistoryPage } = window.TrackerV2Module;`
- `~line 8944`: tambah `["history","History"]` ke array sub-tab Tracker.
- `~line 8967`: `if (dashV2Sub === "history") return <HistoryPage />;`
- (Jika ada daftar valid `dashV2Sub` di komentar line 7012, tambahkan `'history'`.)

> **Patch-safety** (skill `refresh-state-and-inline-babel-patch-safety`): file inline Babel besar; patch kecil & unik, lalu verifikasi deklarasi di sekitar tidak hilang.

**Verifikasi:** Ekstrak blok `<script type="text/babel">` (match baris EXACT, bukan substring) → esbuild `.jsx` exit 0. `node --check server.js` (tak berubah, tetap jalankan kalau server disentuh).

---

### Task 7: Verifikasi end-to-end (browser, session terpisah)
**Objective:** Bukti nyata fitur jalan.

**Langkah:**
1. Pastikan server up (`http://localhost:3001`). Browser **session bernama terpisah** (jangan ganggu Chrome user).
2. Login (handoff ke user — creds di `Setup/users.yaml`, jangan dibuka).
3. Tracker → pilih versi → **Export HTML**.
4. `read_file Assessments/audit/00-Timeline/.tracker-export-history.json` → ada 1 entry, `metrics.overallPct` cocok ring.
5. Export HTML kedua (ubah filter) → 2 entry.
6. Buka tab **History** → tabel 2 baris + line chart 2 titik. **Re-open** salah satu → presentation terbuka dengan data benar.
7. Hapus 1 entry → file & tabel berkurang.

---

## Files likely to change
- `Test/modules/ui-tracker-v2.js` — helper seed, buildExportMetrics, recordExport, hook launch, HistoryPage + trendChart, export HistoryPage. (utama)
- `Test/testcase-browser.html` — destructure HistoryPage, tambah sub-tab + routing.
- **Baru (runtime)**: `Assessments/audit/00-Timeline/.tracker-export-history.json` (dibuat saat export pertama; tidak perlu commit — data).
- **Tidak berubah**: `server.js` (reuse `/api/files/content`), `tracker-presentation.html` (reuse `open(snap)`).

## Tests / validation
- Parse: `node_modules/.bin/esbuild <file>.jsx --outfile=… --loader:.jsx=jsx` exit 0 untuk ui-tracker-v2.js dan untuk blok inline Babel testcase-browser.html.
- Logic (opsional, pola skill qlink): slice helper `tehLoad/tehSave/buildExportMetrics`, transform via `@babel/core`, `new Function(...)`, assert cap retensi (push 60 → tersisa 50), assert metrics shape.
- E2E: Task 7.

## Risiko, tradeoff, open questions
- **Ukuran file** `.tracker-export-history.json`: full `snap.wps` × 50 entry bisa besar (ratusan WP × field). Mitigasi: cap `TEH_MAX=50` + simpan hanya field snap yang memang dipakai presentation (sudah di-pick di `snap.wps`, `ui-tracker-v2.js:396`). **Open:** mau turunkan cap (mis. 30) atau pisah file per-entry? Rekomendasi: mulai 50, satu file; pisah file hanya kalau >2–3MB.
- **localStorage `tp_snap_*` menumpuk**: saat ini presentation menghapusnya one-shot (`tracker-presentation.html:33`). Re-open dari history pakai key baru → tetap ke-remove oleh presentation. Aman.
- **Dupe export**: tekan Export HTML 2× cepat → 2 entry mirip. Opsional: dedupe bila `ts` < 2 detik dari entry terakhir dengan `versionLabel` sama. **Open:** perlu dedupe? Rekomendasi: belum (YAGNI), tambah bila mengganggu.
- **Multi-user race** (shared file, 2 orang export bareng): PUT terakhir menang → entry orang lain bisa hilang. Mitigasi ringan: `tehLoad()` tepat sebelum push (sudah di `recordExport`). Full fix (merge by id) = tahap 2 bila jadi masalah nyata.
- **GET respons shape** `/api/files/content`: WAJIB dicek di Task 1 (apakah `{content:"..."}`). Semua parsing bergantung ini.
- **Format GET bila file belum ada**: endpoint mungkin balas 400/404. `tehLoad` sudah fallback ke `{entries:[]}` → aman untuk export pertama.
- **Open (produk):** "overall completion %" pakai rumus weighted (stalled excluded) yang sekarang. Konsisten dgn ring. Jika nanti mau definisi lain (mis. % Closed murni), ubah hanya di `buildExportMetrics`.
