# Roadmap Bulk Estimate & Bulk Change Kategori — Implementation Plan

> **For Hermes:** single-file edit on `Test/modules/ui-roadmap.js` + CSS in `Test/testcase-browser.html`. Not a subagent fan-out; do it inline, verify in browser.

**Goal:** Perbaiki hilangnya checkbox setelah bulk estimate, tandai WP ter-estimasi dengan ✓ di kolom BD, tambah fitur Bulk Change Kategori, dan sembunyikan kedua tombol bulk sampai selection > 1.

**Architecture:** Fitur bulk estimate hanya hidup di **Month View** (render path `ui-roadmap.js:2772-2817`, toolbar `:3100`, section header checkbox `:3162-3168`). All View (`renderOpRow`, `:3240+`) TIDAK punya bulk machinery — di luar scope. Checkbox seleksi ada di kolom ID (`rm-idcell`, hover-reveal via CSS). Kategori bersifat LOCAL: `msDocs[wpId].category` di IDB key `roadmap_ms_docs_v1`, tidak pernah dikirim ke OP.

**Tech Stack:** React.createElement (inline Babel single-file), IndexedDB helper `window.saveRoadmapIDB`/`loadRoadmapIDB`, CSS hover-reveal.

**Confirmed decisions (dari user):**
1. WP ter-estimasi: checkbox default **TIDAK** tercentang; `estDoneIds` tetap di-skip auto-check di `toggleSectionSelect`, tapi checkbox harus tetap bisa muncul saat hover & dicentang manual.
2. Penanda estimasi = ✓ kecil di kolom BD di samping ⚡ breakdown (bukan pindah checkbox).
3. Bulk change kategori menulis ke kategori LOCAL (`msDocs`/IDB) untuk semua WP terpilih.
4. Threshold tombol muncul: selection **> 1** (minimal 2 item, strictly `estSelect.size > 1`).

---

## Context / Root Cause

Row renderer Month View (`:2776-2783`) bercabang:

```js
{(opBucketOf(wp) === "done" || estDoneIds.has(String(wp.id)))
  ? <div ...>{oOpen ? "▾" : "▸"} {wp.id}</div>            // ID polos, TANPA checkbox
  : (<div className="rm-idcell ...">
       <span className="rm-idtext">...{wp.id}</span>
       <input type="checkbox" className="rm-estcb" .../>   // checkbox hover-reveal
     </div>)}
```

Setelah bulk estimate selesai → `rm-estimate-updated` → `refreshEstDoneIds()` memasukkan id baru ke `estDoneIds` → row jatuh ke cabang pertama → **checkbox hilang permanen**. Itu bug yang dilaporkan.

Fix inti: estimated-but-not-done WP harus tetap render cabang `rm-idcell` (punya checkbox), tapi ditandai ✓ di BD. Hanya WP dengan status **done** yang benar-benar tanpa checkbox.

---

## Files likely to change

- Modify: `Test/modules/ui-roadmap.js`
  - `:1766-1811` — state + `toggleSectionSelect` + `estTargets` (auto-check skip estimated tetap dipertahankan)
  - `:2776-2792` — Month View row: cabang render ID cell + kolom BD (✓ marker)
  - `:3099-3102` — toolbar: BulkEstimateBar gating + tambah BulkCategoryBar
  - (opsional) `:2402-2454` — BulkEstimateBar bila perlu sedikit penyesuaian gating
- Modify: `Test/testcase-browser.html`
  - `:385-389` — CSS `.rm-idcell` (pastikan hover-reveal tetap jalan untuk estimated rows)
- Backup dulu: `cp Test/modules/ui-roadmap.js Test/modules/ui-roadmap.js.bak-20261103-bulk`

---

## Task 1: Checkbox tetap ada setelah estimasi (fix bug utama)

**Objective:** WP yang sudah diestimasi tapi belum `done` tetap pakai cabang `rm-idcell` (checkbox hover-reveal), bukan cabang ID-polos.

**Files:** Modify `Test/modules/ui-roadmap.js:2776-2783`

**Step 1:** Ubah kondisi cabang ID-polos agar hanya WP **done** yang tanpa checkbox. Ganti:

```js
{(opBucketOf(wp) === "done" || estDoneIds.has(String(wp.id)))
  ? <div style={txt(COLW.num, "#475569", 10, false)}>{oOpen ? "▾" : "▸"} {wp.id}</div>
  : (
```

menjadi:

```js
{(opBucketOf(wp) === "done")
  ? <div style={txt(COLW.num, "#475569", 10, false)}>{oOpen ? "▾" : "▸"} {wp.id}</div>
  : (
```

**Step 2:** Pastikan `className` cabang `rm-idcell` tak force-show checkbox untuk estimated. Kelas `rm-idcell-checked` hanya aktif kalau `estSelect.has(id)` — estimated yang belum dicentang → checkbox tetap `opacity:0` default dan muncul saat hover (sesuai keputusan 1). Tidak perlu ubah class logic; biarkan.

**Step 3 (verifikasi):** Buka Month View di browser, jalankan bulk estimate pada 1 section, tunggu selesai. Hover ke sel ID row yang baru diestimasi → checkbox harus muncul. Default tak tercentang.

---

## Task 2: ✓ marker di kolom BD untuk WP ter-estimasi

**Objective:** Tiap WP yang sudah punya estimasi menampilkan ✓ kecil di samping ⚡ breakdown di kolom BD.

**Files:** Modify `Test/modules/ui-roadmap.js:2790-2792` (Month View kolom BD)

**Step 1:** Kolom BD saat ini width 40, isi satu `<button>⚡`. Ubah jadi flex row dengan ✓ kondisional. Ganti:

```js
<div style={{width:40,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center'}}>
  <button type="button" onClick={(e) => { e.stopPropagation(); bdClick(wp.id, {...}); }} style={{background:'none',border:'none',cursor:'pointer',padding:0,color:'var(--accent-warning,#F59E0B)',fontSize:14}} title="Breakdown → Subtask">⚡</button>
</div>
```

menjadi:

```js
<div style={{width:40,flexShrink:0,display:'flex',alignItems:'center',justifyContent:'center',gap:3}}>
  {estDoneIds.has(String(wp.id)) && <span title="Sudah diestimasi" style={{color:'#22c55e',fontSize:11,fontWeight:700,lineHeight:1}}>✓</span>}
  <button type="button" onClick={(e) => { e.stopPropagation(); bdClick(wp.id, {id:wp.id,task:v.subject||wp.typeName,opId:wp.id,typeName:wp.typeName,assigneeName:wp.assigneeName,priorityName:wp.priorityName}); }} style={{background:'none',border:'none',cursor:'pointer',padding:0,color:'var(--accent-warning,#F59E0B)',fontSize:14}} title="Breakdown → Subtask">⚡</button>
</div>
```

**Catatan:** `estDoneIds` sudah di-refresh otomatis via listener `rm-estimate-updated` (`:1782-1787`), jadi ✓ muncul reaktif tanpa perubahan lain.

**Step 2 (verifikasi):** Setelah bulk estimate, kolom BD row ter-estimasi menampilkan `✓ ⚡`; row belum diestimasi menampilkan `⚡` saja.

---

## Task 3: Gating tombol Bulk Estimate (muncul hanya saat selection > 1)

**Objective:** Tombol `⚡ Bulk Estimate` default hidden; muncul saat `estSelect.size > 1`. Panel progress tetap tampil saat/ setelah run meski selection sudah kosong.

**Files:** Modify `Test/modules/ui-roadmap.js:2415-2452` (BulkEstimateBar render) atau gating di call-site `:3100`.

**Pilihan A (disarankan — gating di dalam BulkEstimateBar, menjaga panel progress tetap tampil):**

**Step 1:** Di `BulkEstimateBar` (`:2415`), bungkus tombol utama agar hanya render saat `selectCount > 1` ATAU ada proses (`p` terisi / running). Ubah blok return supaya:
- Tombol `⚡ Bulk Estimate` tampil hanya jika `selectCount > 1 || running || p`.
- Jika `selectCount <= 1 && !running && !p` → komponen tak menampilkan tombol (return container kosong / `null`).

Contoh guard di awal body setelah hitung `running`:

```js
const showBtn = selectCount > 1 || running || !!p;
```

lalu bungkus tombol utama:

```js
{showBtn && (
  <button type="button" disabled={running} onClick={() => { if (!running) onRun(); }} ...>
    {running ? "Estimasi jalan…" : `⚡ Bulk Estimate${selectCount ? ` (${selectCount} dipilih)` : ""}`}
  </button>
)}
```

Blok "Batal pilih" (`:2424`) sudah ber-guard `selectCount > 0 && !running && !p`; ubah ke `selectCount > 1 && !running && !p` agar konsisten dengan threshold.

**Step 2 (verifikasi):** 0–1 item tercentang → tombol Bulk Estimate hilang. Centang item ke-2 → tombol muncul. Saat run, panel progress tetap tampil walau uncheck semua.

---

## Task 4: Fitur Bulk Change Kategori

**Objective:** Tombol `🏷 Ubah Kategori` (default hidden, muncul saat `estSelect.size > 1`) membuka dropdown kategori; memilih kategori menulis `msDocs[wpId].category` untuk semua WP terpilih + persist ke IDB `roadmap_ms_docs_v1`.

**Files:** Modify `Test/modules/ui-roadmap.js` — tambah handler dekat `toggleEstSelect` (`:1771`), tambah komponen/inline bar dekat BulkEstimateBar (`:2402`), render di toolbar (`:3100`).

**Step 1 — handler bulk set kategori.** Cari cara `msDocs` diset + dipersist (grep `setMsDocs`, `roadmap_ms_docs_v1`). Tambah fungsi di RoadmapPage body (dekat `:1771`):

```js
const bulkSetCategory = (slug) => {
  const ids = Array.from(estSelect);
  if (!ids.length) return;
  setMsDocs((prev) => {
    const next = { ...prev };
    ids.forEach((id) => { next[id] = { ...(next[id] || {}), category: slug }; });
    try { window.saveRoadmapIDB(next, "roadmap_ms_docs_v1"); } catch (_) {}
    return next;
  });
};
```

> **CEK DULU:** nama setter state msDocs + key IDB sebenarnya (grep `setMsDocs` / `msDocs` / `roadmap_ms_docs_v1` di file). Samakan dengan pola persist yang ada (lihat `:1527-1528` saat create milestone). Kalau `msDocs` tak punya setter langsung, ikuti pola penyimpanan yang dipakai `onOpenCatMgr`/`CatManagerModal`.

**Step 2 — UI bar kategori.** Tambah komponen inline `BulkCategoryBar` (mirror pola `BulkEstimateBar`), menerima `selectCount`, `vocab` (`msVocab`), `onPick(slug)`, `onClearSelect`. Tampil hanya jika `selectCount > 1`. Isi: tombol/`<select>` daftar kategori dari `msVocab` (pakai `categoryColor(slug, msVocab)` untuk warna), plus feedback singkat "`✓ N task → <nama kategori>`".

Minimal `<select>` approach:

```js
const BulkCategoryBar = ({ selectCount, vocab, onPick }) => {
  const [done, setDone] = React.useState(null);
  if (selectCount <= 1) return null;
  return (
    <div style={{ display:"flex", alignItems:"center", gap:4, marginLeft:4 }}>
      <select defaultValue="" onChange={(e) => { if (e.target.value) { onPick(e.target.value); setDone({ slug: e.target.value, n: selectCount }); e.target.value=""; } }}
        style={{ background:"transparent", color:"#94a3b8", border:"1px solid #1e293b", borderRadius:6, padding:"5px 10px", fontSize:10, fontWeight:700, cursor:"pointer" }}>
        <option value="">🏷 Ubah kategori ({selectCount})…</option>
        {(vocab || RM_CATEGORY_DEFAULTS).map((c) => <option key={c.slug} value={c.slug}>{c.name}</option>)}
      </select>
      {done && <span style={{ fontSize:9, color:"#22c55e" }}>✓ {done.n} task diubah</span>}
    </div>
  );
};
```

**Step 3 — render di toolbar.** Di toolbar Month View (`:3100`, dalam container `marginLeft:"auto"` row), tambah setelah `<BulkEstimateBar .../>`:

```js
<BulkCategoryBar selectCount={estSelect.size} vocab={msVocab} onPick={(slug) => bulkSetCategory(slug)} />
```

**Step 4 (verifikasi):** Centang > 1 WP → `🏷 Ubah kategori` muncul. Pilih kategori → chip kategori / grouping (`groupMode === "category"`) merefleksikan perubahan untuk semua WP terpilih. Refresh halaman → kategori persist (IDB).

---

## Task 5: Konsistensi threshold & "Batal pilih"

**Objective:** Semua gating pakai `> 1` seragam.

**Step 1:** Audit semua referensi `selectCount > 0` / `estSelect.size` di toolbar (`:2424`, `:3100`) → pastikan threshold tombol = `> 1`. Checkbox per-row & section-select checkbox TIDAK di-gate (user tetap bisa centang satu-satu untuk mencapai > 1).

**Step 2 (verifikasi):** 1 item tercentang → tak ada tombol bulk apa pun. 2+ → kedua tombol muncul.

---

## Validation (manual, browser)

Dashboard dibuka lewat host QA Browser. Jalankan server lalu buka Roadmap → Month View:

1. Pilih version yang punya WP OP → Month View.
2. Hover sel ID → checkbox muncul; centang 1 → tak ada tombol bulk.
3. Centang item ke-2 → `⚡ Bulk Estimate (2 dipilih)` + `🏷 Ubah kategori (2)` muncul.
4. Klik Bulk Estimate → tunggu selesai → row ter-estimasi dapat ✓ di BD, checkbox TETAP bisa di-hover (bukan hilang). ← **fix bug utama**
5. Centang > 1 lagi → Ubah kategori → pilih kategori → semua berubah; refresh → persist.

**Smoke JS (opsional):** cek file tak ada syntax error —
`node --check Test/modules/ui-roadmap.js` (jika inline-Babel tidak kompatibel dengan `node --check` karena JSX, lewati; andalkan load di browser + console bersih).

---

## Risks / Open questions

- **PERF (kritis):** `msDocs` setState pada bulk kategori me-render ulang list (~94K node di kasus ekstrem). Bulk estimate sengaja NOL setState RoadmapPage karena alasan ini (`:1762-1764`). Bulk kategori satu kali setState saat commit (bukan per-WP) — acceptable, tapi **ukur**: kalau list besar menyebabkan freeze, pindahkan commit ke pola event/IDB-only + reconcile seperti estimate. Default: satu setState batch (bukan loop setState).
- **`estDoneIds` refresh:** ✓ marker (Task 2) bergantung `estDoneIds` yang di-refresh via `rm-estimate-updated`. Sudah ada listener; tak perlu tambahan.
- **Verifikasi nama setter `msDocs` + key IDB** sebelum tulis Task 4 (CEK DULU di Step 1). Jangan hardcode kalau pola repo beda.
- **Scope:** semua perubahan hanya Month View. All View tak punya bulk machinery — tidak diubah. Konfirmasi user kalau All View juga perlu (saat ini tidak diminta).
- Backup `.bak-20261103-bulk` sebelum edit; file 274KB single-file, patch hati-hati.
