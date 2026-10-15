// Analisa LENGKAP: untuk tiap WP project-7 yang diupdate HARI INI, ekstrak SEMUA perubahan push
// (priority, start/finish date, description) + nilai lama bila tersedia di journal.
// READ-ONLY. Output ke recovery/full-plan.json.
const fs = require("fs");
const https = require("https");
const path = require("path");

const srv = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
const BASE = (srv.match(/OPENPROJECT_BASE_URL\s*=\s*[\s\S]*?["'`](https?:\/\/[^"'`]+)["'`]/) || [])[1] || "https://project.ordo.co.id";
const KEY = (srv.match(/OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["'`]([^"'`]+)["'`]/) || [])[1] || process.env.OPENPROJECT_API_KEY;
if (!KEY) { console.error("no key"); process.exit(1); }
const TODAY = new Date().toISOString().slice(0, 10);

function op(apiPath) {
  return new Promise((resolve, reject) => {
    const url = new URL(apiPath, BASE);
    const r = https.request(url, { method: "GET", headers: {
      Authorization: "Basic " + Buffer.from(`apikey:${KEY}`).toString("base64"), Accept: "application/json",
    } }, (res) => {
      let b = ""; res.setEncoding("utf8");
      res.on("data", (c) => (b += c));
      res.on("end", () => { if (res.statusCode < 200 || res.statusCode >= 300) return reject(new Error(`OP ${res.statusCode}: ${b.slice(0,200)}`)); try { resolve(JSON.parse(b || "{}")); } catch (e) { reject(e); } });
    });
    r.on("error", reject); r.end();
  });
}

(async () => {
  // priority name->id
  const prios = await op(`/api/v3/priorities`);
  const prioByName = {}; ((prios._embedded && prios._embedded.elements) || []).forEach((p) => prioByName[String(p.name).toLowerCase()] = p.id);

  // WP updated today
  const filt = JSON.stringify([
    { project: { operator: "=", values: ["7"] } },
    { updatedAt: { operator: "<>d", values: [TODAY + "T00:00:00Z", TODAY + "T23:59:59Z"] } },
  ]);
  const all = []; let page = 1, total = Infinity;
  while (all.length < total) {
    const d = await op(`/api/v3/work_packages?offset=${page}&pageSize=200&filters=${encodeURIComponent(filt)}`);
    total = d.total || 0; const els = (d._embedded && d._embedded.elements) || [];
    if (!els.length) break; all.push(...els); page++;
  }

  const plan = [];
  for (const wp of all) {
    const acts = await op(`/api/v3/work_packages/${wp.id}/activities`);
    const els = (acts._embedded && acts._embedded.elements) || [];
    let prioFrom = null, prioChanged = false, dateChanged = false, descChanged = false, isNew = false, at = null;
    for (const a of els) {
      if (String(a.createdAt || "").slice(0, 10) !== TODAY) continue;
      at = at || a.createdAt;
      const txt = (a.details || []).map((x) => (x.raw || x.html || "")).join(" ").replace(/<[^>]+>/g, " ");
      const mp = txt.match(/Priority changed from\s+(.+?)\s+to\s+/i);
      if (mp) { prioChanged = true; prioFrom = prioFrom || mp[1].trim(); }
      if (/\b(Start|Finish|Due) date set to|\bDuration set to|\b(Start|Finish|Due) date changed/i.test(txt)) dateChanged = true;
      if (/Description (changed|set)/i.test(txt)) descChanged = true;
      if (/Subject set to|Project set to|Type set to/i.test(txt)) isNew = true;
    }
    if (isNew) continue; // WP baru, bukan korban
    if (!prioChanged && !dateChanged && !descChanged) continue; // tak terdampak push
    plan.push({
      id: wp.id, subject: wp.subject, at,
      prioChanged, priorityFrom: prioFrom, priorityFromId: prioFrom ? (prioByName[prioFrom.toLowerCase()] || null) : null,
      prioNow: wp._links && wp._links.priority && wp._links.priority.title,
      dateChanged, descChanged,
      startNow: wp.startDate, dueNow: wp.dueDate,
    });
  }
  fs.writeFileSync(path.join(__dirname, "full-plan.json"), JSON.stringify(plan, null, 2));
  const nP = plan.filter(p => p.prioChanged).length, nD = plan.filter(p => p.dateChanged).length, nDesc = plan.filter(p => p.descChanged).length;
  console.log(`WP terdampak push hari ini: ${plan.length}  (priority:${nP}  date:${nD}  desc:${nDesc})\n`);
  plan.forEach((p) => console.log(
    `  #${p.id}  ${String(p.subject).slice(0,42).padEnd(42)}` +
    (p.prioChanged ? ` PRIO ${p.prioNow}->${p.priorityFrom}` : "") +
    (p.dateChanged ? ` DATE(${p.startNow||"-"}..${p.dueNow||"-"})` : "") +
    (p.descChanged ? ` DESC` : "")
  ));
  console.log(`\nDisimpan: recovery/full-plan.json`);
})().catch((e) => { console.error("FATAL:", e.message); process.exit(1); });
