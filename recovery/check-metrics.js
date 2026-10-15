// Cek apakah metric (Impact/Effort/Testing) masih tersimpan di blok ROADMAP-META description OP.
const https = require("https"), fs = require("fs"), path = require("path");
const srv = fs.readFileSync(path.join(__dirname, "..", "server.js"), "utf8");
const BASE = (srv.match(/OPENPROJECT_BASE_URL\s*=\s*[\s\S]*?["'`](https?:\/\/[^"'`]+)["'`]/) || [])[1] || "https://project.ordo.co.id";
const KEY = (srv.match(/OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["'`]([^"'`]+)["'`]/) || [])[1] || process.env.OPENPROJECT_API_KEY;
function op(p) { return new Promise((res, rej) => { const u = new URL(p, BASE); https.request(u, { headers: { Authorization: "Basic " + Buffer.from(`apikey:${KEY}`).toString("base64"), Accept: "application/json" } }, (r) => { let b = ""; r.setEncoding("utf8"); r.on("data", (c) => b += c); r.on("end", () => { try { res(JSON.parse(b || "{}")); } catch (e) { rej(e); } }); }).on("error", rej).end(); }); }
(async () => {
  const plan = JSON.parse(fs.readFileSync(path.join(__dirname, "full-plan.json"), "utf8"));
  const recovered = {};
  let withMeta = 0, iet = 0;
  for (const p of plan) {
    const w = await op("/api/v3/work_packages/" + p.id);
    const d = (w.description && w.description.raw) || "";
    if (/ROADMAP-META:START/.test(d)) {
      withMeta++;
      const mi = d.match(/Impact\/Effort\/Testing:\s*(.+)/);
      const dep = d.match(/Dependency:\s*(.+)/);
      if (mi) {
        iet++;
        const parts = mi[1].trim().split("/").map((x) => x.trim());
        const map = { H: "H", M: "M", L: "L", "-": "" };
        recovered[p.id] = { impact: map[parts[0]] ?? "", effort: map[parts[1]] ?? "", testing: map[parts[2]] ?? "", dependency: dep ? dep[1].trim() : "" };
        console.log("#" + p.id, "I/E/T =", mi[1].trim().slice(0, 30));
      }
    }
  }
  fs.writeFileSync(path.join(__dirname, "recovered-metrics.json"), JSON.stringify(recovered, null, 2));
  console.log("\nWP dgn blok META:", withMeta, " | punya Impact/Effort/Testing:", iet, " | total terdampak:", plan.length);
  console.log("Disimpan: recovery/recovered-metrics.json");
})().catch((e) => { console.error("ERR", e.message); process.exit(1); });
