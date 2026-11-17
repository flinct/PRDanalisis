#!/usr/bin/env python3
# Batch-patch OP work package descriptions from wp_updates.json.
# Reads API key from server.js fallback at runtime (NOT hardcoded here).
import json, re, base64, urllib.request, urllib.error, sys, time, os

BASE = "https://project.ordo.co.id"
REPO = r"C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
UPD = r"C:/Users/MyBook SAGA 12/.hermes/cache/scratch/wp_updates.json"
LOGDIR = os.path.join(REPO, "Test", "logs")
os.makedirs(LOGDIR, exist_ok=True)

srv = open(os.path.join(REPO, "server.js"), encoding="utf-8").read()
m = re.search(r'OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["\'`]([^"\'`]+)["\'`]', srv)
KEY = os.environ.get("OPENPROJECT_API_KEY") or (m.group(1) if m else None)
if not KEY:
    sys.exit("API key not found")
AUTH = "Basic " + base64.b64encode(f"apikey:{KEY}".encode()).decode()
HDR = {"Authorization": AUTH, "User-Agent": "prd-sync/1.0", "Content-Type": "application/json"}

def req(method, path, body=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(BASE + path, data=data, headers=HDR, method=method)
    try:
        with urllib.request.urlopen(r, timeout=30) as resp:
            return resp.status, json.loads(resp.read().decode())
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode() or "{}")

upd = json.load(open(UPD, encoding="utf-8"))
# skip the two already done via MCP
done = {"4440", "4441"}
results = []
for wp, info in upd.items():
    if wp in done:
        results.append((wp, "skip-already-done"))
        continue
    # fresh GET for lockVersion + verify old head still present
    st, cur = req("GET", f"/api/v3/work_packages/{wp}")
    if st != 200:
        results.append((wp, f"GET-fail-{st}"))
        continue
    lock = cur.get("lockVersion")
    live_desc = (cur.get("description") or {}).get("raw") or ""
    head = info["old_head"]
    if head and head not in live_desc:
        results.append((wp, "SKIP-old-head-missing (desc changed since fetch)"))
        continue
    if "\U0001f504 Perubahan 2026-11-04" in live_desc:
        results.append((wp, "skip-already-appended"))
        continue
    body = {"lockVersion": lock, "description": {"raw": info["description"]}}
    st2, resp2 = req("PATCH", f"/api/v3/work_packages/{wp}", body)
    if st2 in (200, 201):
        results.append((wp, f"OK lock{lock}->{resp2.get('lockVersion')}"))
    else:
        emb = resp2.get("_embedded", {}).get("errors")
        msg = resp2.get("message", "")
        results.append((wp, f"FAIL-{st2}: {msg[:120]} {emb if emb else ''}"))
    time.sleep(0.3)

log = os.path.join(LOGDIR, "sync_lincah_wp_desc_2026-11-04.log")
with open(log, "w", encoding="utf-8") as f:
    for wp, r in results:
        line = f"{wp}\t{r}"
        print(line)
        f.write(line + "\n")
print("LOG:", log)
