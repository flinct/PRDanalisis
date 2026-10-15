// Recovery dry-run: cari WP project-7 yang priority-nya berubah HARI INI (via OP activities),
// tampilkan priority lama -> sekarang. READ-ONLY, tidak PATCH apa-apa.
// Usage: node recovery/op-priority-restore.js            (dry-run, list saja)
//        node recovery/op-priority-restore.js --apply     (PATCH balik ke priority lama)
const fs = require("fs");
const https = require("https");
const path = require("path");

// ambil konstanta dari server.js tanpa menampilkannya
const srv = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
const BASE = (srv.match(/OPENPROJECT_BASE_URL\s*=\s*[\s\S]*?["'`](https?:\/\/[^"'`]+)["'`]/) || [])[1] || "https://project.ordo.co.id";
const KEY = (srv.match(/OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["'`]([^"'`]+)["'`]/) || [])[1]
         || process.env.OPENPROJECT_API_KEY;
if (!KEY) { console.error("API key tak ditemukan"); process.exit(1); }

const PROJECT_ID = 7;
const APPLY = process.argv.includes("--apply");
const TODAY = new Date().toISOString().slice(0, 10); // YYYY-MM-DD lokal-UTC

function op(apiPath, opts = {}) {
  return new Promise((resolve, reject) => {
    const url = new URL(apiPath, BASE);
    const payload = opts.body === undefined ? null : Buffer.from(JSON.stringify(opts.body), "utf8");
    const r = https.request(url, {
      method: opts.method || "GET",
      headers: {
        ...(payload ? { "Content-Type": "application/json", "Content-Length": payload.length } : {}),
        Authorization: "Basic " + Buffer.from(`apikey:${KEY}`).toString("base64"),
        Accept: "application/json",
      },
    }, (res) => {
      let b = ""; res.setEncoding("utf8");
      res.on("data", (c) => (b += c));
      res.on("end", () => {
        if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`OP ${res.statusCode}: ${b.slice(0, 300)}`));
        try { resolve(JSON.parse(b || "{}")); } catch (e) { reject(e); }
      });
    });
    r.on("error", reject);
    if (payload) r.write(payload);
    r.end();
  });
}

const hrefId = (h) => { const m = String(h || "").match(/\/(\d+)$/); return m ? m[1] : null; };

(async () => {
  // 1. ambil WP project 7 yang UPDATED hari ini saja (jauh lebih cepat dari scan semua)
  const all = [];
  let page = 1, total = Infinity;
  const filt = JSON.stringify([
    { project: { operator: "=", values: [String(PROJECT_ID)] } },
    { updatedAt: { operator: "<>d", values: [TODAY + "T00:00:00Z", TODAY + "T23:59:59Z"] } },
  ]);
  while (all.length < total) {
    const filters = encodeURIComponent(filt);
    const d = await op(`/api/v3/work_packages?offset=${page}&pageSize=200&filters=${filters}`);
    total = d.total || 0;
    const els = (d._embedded && d._embedded.elements) || [];
    if (!els.length) break;
    all.push(...els);
    page++;
  }
  console.log(`WP project-${PROJECT_ID} yang diupdate ${TODAY}: ${all.length}`);

  // 2. untuk tiap WP, baca activities; cari journal perubahan priority HARI INI
  const changed = [];
  let scanned = 0;
  for (const wp of all) {
    scanned++;
    if (scanned % 100 === 0) console.error(`  scanned ${scanned}/${all.length}…`);
    let acts;
    try { acts = await op(`/api/v3/work_packages/${wp.id}/activities`); }
    catch (e) { continue; }
    const els = (acts._embedded && acts._embedded.elements) || [];
    for (const a of els) {
      const when = String(a.createdAt || "").slice(0, 10);
      if (when !== TODAY) continue;
      const det = a.details || [];
      // OP activity details for priority appear in _links.priority OR as text mentioning Priority.
      // The structured change is in a._embedded?... ; fallback: parse the "formattedValues"/"html".
      const txt = det.map((x) => (x.raw || x.html || "")).join(" ");
      if (/priorit/i.test(txt)) {
        changed.push({ id: wp.id, subject: wp.subject, when: a.createdAt, detail: txt.replace(/<[^>]+>/g, "").trim() });
        break;
      }
    }
  }

  console.log(`\nWP dengan perubahan priority HARI INI (${TODAY}): ${changed.length}`);
  changed.forEach((c) => console.log(`  #${c.id}  ${String(c.subject).slice(0, 50).padEnd(50)}  | ${c.detail.slice(0, 120)}`));

  // tulis hasil untuk langkah apply
  fs.writeFileSync(path.join(__dirname, "priority-changes.json"), JSON.stringify(changed, null, 2));
  console.log(`\nDisimpan: recovery/priority-changes.json`);
  console.log(APPLY ? "\n[--apply diminta — langkah PATCH perlu nilai priority LAMA per WP; lihat output detail di atas]" : "\nDry-run selesai. Tak ada yang diubah di OP.");
})().catch((e) => { console.error("FATAL:", e.message); process.exit(1); });
