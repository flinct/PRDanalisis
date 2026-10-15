// === PASTE DI DEVTOOLS CONSOLE halaman QA Browser (tab Roadmap terbuka) ===
// Pulihkan metric impact/effort/testing dari blok ROADMAP-META (description OP) ke overlay IDB.
// Non-destruktif: hanya mengisi field yang KOSONG. Setelah selesai, reload halaman.
(async () => {
  const DB = "tcbrowser", STORE = "handles";
  const idb = (mode, fn) => new Promise((resolve, reject) => {
    const req = indexedDB.open(DB);
    req.onsuccess = () => {
      const db = req.result;
      const tx = db.transaction(STORE, mode);
      const st = tx.objectStore(STORE);
      const r = fn(st);
      tx.oncomplete = () => resolve(r && r.result !== undefined ? r.result : undefined);
      tx.onerror = () => reject(tx.error);
    };
    req.onerror = () => reject(req.error);
  });
  const get = (k) => idb("readonly", (st) => st.get(k));
  const put = (k, v) => idb("readwrite", (st) => st.put(v, k));

  const cache = await get("op_cache_v1");
  const rows = (cache && cache.rows) || [];
  if (!rows.length) { console.warn("op_cache_v1 kosong — buka tab Roadmap dulu lalu ulangi."); return; }
  const edits = (await get("roadmap_op_edits_v1")) || {};
  const LV = { H: "H", M: "M", L: "L", "-": "", "": "" };
  let n = 0;
  for (const wp of rows) {
    const d = String(wp.description || "");
    if (!/ROADMAP-META:START/.test(d)) continue;
    const mi = d.match(/Impact\/Effort\/Testing:\s*(.+)/);
    const dep = d.match(/Dependency:\s*(.+)/);
    const cur = edits[wp.id] || {};
    const add = {};
    if (mi) {
      const [i, e, t] = mi[1].trim().split("/").map((x) => (x || "").trim());
      if (!cur.impact && LV[i]) add.impact = LV[i];
      if (!cur.effort && LV[e]) add.effort = LV[e];
      if (!cur.testing && LV[t]) add.testing = LV[t];
    }
    if (dep && !cur.dependency && dep[1].trim()) add.dependency = dep[1].trim();
    if (Object.keys(add).length) { edits[wp.id] = { ...cur, ...add }; n++; console.log("restore #" + wp.id, add); }
  }
  await put("roadmap_op_edits_v1", edits);
  console.log(`\nSelesai: ${n} WP metric dipulihkan ke overlay. Reload halaman (F5) untuk lihat.`);
})();
