// Ekstrak nilai LAMA (sebelum perubahan hari ini) dari OP activities, untuk priority + start/finish date.
// READ-ONLY. Output rencana restore ke recovery/restore-plan.json.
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

const changed = JSON.parse(fs.readFileSync(path.join(__dirname, "priority-changes.json"), "utf8"));
const ids = changed.map((c) => c.id).filter((id) => id !== 4479); // skip WP baru

(async () => {
  // resolve priority name -> id (sekali)
  const prios = await op(`/api/v3/priorities`);
  const prioByName = {};
  ((prios._embedded && prios._embedded.elements) || []).forEach((p) => { prioByName[String(p.name).toLowerCase()] = p.id; });

  const plan = [];
  for (const id of ids) {
    const acts = await op(`/api/v3/work_packages/${id}/activities`);
    const els = (acts._embedded && acts._embedded.elements) || [];
    // kumpulkan semua detail hari ini, cari "Priority changed from X to Y", "Start date set to", "Finish date set to"
    let prioFrom = null, prioTo = null, hadDateSet = false, firstTodayAt = null;
    for (const a of els) {
      if (String(a.createdAt || "").slice(0, 10) !== TODAY) continue;
      if (!firstTodayAt) firstTodayAt = a.createdAt;
      const txt = (a.details || []).map((x) => (x.raw || x.html || "")).join(" ").replace(/<[^>]+>/g, " ");
      const mp = txt.match(/Priority changed from\s+(.+?)\s+to\s+([A-Za-z ]+?)(?:\s{2,}|\s*$|\s+[A-Z][a-z]+ (?:date|changed|set))/);
      if (mp) { prioFrom = prioFrom || mp[1].trim(); prioTo = mp[2].trim(); }
      if (/\b(Start|Finish|Due) date set to/i.test(txt) || /Duration set to/i.test(txt)) hadDateSet = true;
    }
    // Catatan: journal activities tidak selalu simpan tanggal LAMA bila sebelumnya kosong ("set to" = dari kosong).
    // Jadi default restore tanggal = CLEAR (kosongkan) bila sebelumnya memang kosong.
    plan.push({
      id,
      subject: changed.find((c) => c.id === id)?.subject,
      priorityFrom: prioFrom, priorityTo: prioTo,
      priorityFromId: prioFrom ? (prioByName[prioFrom.toLowerCase()] || null) : null,
      dateWasSetToday: hadDateSet,
      at: firstTodayAt,
    });
  }
  fs.writeFileSync(path.join(__dirname, "restore-plan.json"), JSON.stringify(plan, null, 2));
  console.log(`Rencana restore (${plan.length} WP):\n`);
  plan.forEach((p) => console.log(
    `  #${p.id}  prio: ${p.priorityTo || "?"} -> RESTORE ${p.priorityFrom || "?"}(id ${p.priorityFromId})` +
    (p.dateWasSetToday ? `  | date ter-set hari ini (akan DIKOSONGKAN bila dipilih)` : "")
  ));
  console.log(`\nDisimpan: recovery/restore-plan.json`);
})().catch((e) => { console.error("FATAL:", e.message); process.exit(1); });
