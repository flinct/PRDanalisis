#!/usr/bin/env python3
# Replace folder gdocs link with per-WP specific file link in each child WP description.
# Parent Epic 4625 keeps the folder link (NOT touched here).
import json, re, base64, urllib.request, urllib.error, os, time

BASE = "https://project.ordo.co.id"
REPO = r"C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
MAP = r"C:/Users/MyBook SAGA 12/.hermes/cache/scratch/wp_gdoc.json"
FOLDER = "https://drive.google.com/drive/folders/1phVuD8gcAGWKhnYt1BtHo_j-8dkvcrhm?usp=drive_link"
LOGDIR = os.path.join(REPO, "Test", "logs")
os.makedirs(LOGDIR, exist_ok=True)

srv = open(os.path.join(REPO, "server.js"), encoding="utf-8").read()
KEY = os.environ.get("OPENPROJECT_API_KEY") or re.search(
    r'OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["\'`]([^"\'`]+)["\'`]', srv).group(1)
HDR = {"Authorization": "Basic " + base64.b64encode(f"apikey:{KEY}".encode()).decode(),
       "User-Agent": "prd-sync/1.0", "Content-Type": "application/json"}

def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, headers=HDR, method=method)
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")

m = json.load(open(MAP, encoding="utf-8"))
results = []
for wp, info in m.items():
    gdoc = info["gdoc"]
    st, cur = req("GET", f"/api/v3/work_packages/{wp}")
    if st != 200:
        results.append((wp, f"GET-fail-{st}")); continue
    lock = cur.get("lockVersion")
    desc = (cur.get("description") or {}).get("raw") or ""
    before = desc
    # 1) line "**GDocs folder:** <folder>" -> "**GDocs (PRD):** <file>"
    desc = desc.replace(f"**GDocs folder:** {FOLDER}", f"**GDocs (PRD):** {gdoc}")
    # 2) any leftover bare folder URL on a GDocs line -> file url (safety for variants)
    desc = re.sub(r'(\*\*GDocs[^\n:]*:\*\*\s*)' + re.escape(FOLDER), r'\1' + gdoc, desc)
    if desc == before:
        # folder link not found in this shape; report so we can inspect
        has_folder = FOLDER.split("?")[0] in before
        results.append((wp, f"NO-REPLACE (folder-present={has_folder})")); continue
    st2, resp2 = req("PATCH", f"/api/v3/work_packages/{wp}",
                     {"lockVersion": lock, "description": {"raw": desc}})
    if st2 in (200, 201):
        results.append((wp, f"OK -> {gdoc.split('/d/')[1][:20]}..."))
    else:
        results.append((wp, f"FAIL-{st2}: {resp2.get('message','')[:120]}"))
    time.sleep(0.3)

log = os.path.join(LOGDIR, "sync_lincah_wp_gdoc_2026-11-04.log")
with open(log, "w", encoding="utf-8") as f:
    for wp, r in results:
        print(f"{wp}\t{r}"); f.write(f"{wp}\t{r}\n")
print("LOG:", log)
