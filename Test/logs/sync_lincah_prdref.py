#!/usr/bin/env python3
# Append a one-line "Menunjang PRD V2" ref to each child WP description.
import json, re, base64, urllib.request, urllib.error, os, time
BASE="https://project.ordo.co.id"; REPO=r"C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
LOGDIR=os.path.join(REPO,"Test","logs"); os.makedirs(LOGDIR,exist_ok=True)
srv=open(os.path.join(REPO,"server.js"),encoding="utf-8").read()
KEY=os.environ.get("OPENPROJECT_API_KEY") or re.search(r'OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["\'`]([^"\'`]+)["\'`]',srv).group(1)
HDR={"Authorization":"Basic "+base64.b64encode(f"apikey:{KEY}".encode()).decode(),"User-Agent":"prd-sync/1.0","Content-Type":"application/json"}
def req(method,path,body=None):
    data=json.dumps(body).encode() if body is not None else None
    r=urllib.request.Request(BASE+path,data=data,headers=HDR,method=method)
    try:
        with urllib.request.urlopen(r,timeout=30) as resp: return resp.status,json.loads(resp.read().decode())
    except urllib.error.HTTPError as e: return e.code,json.loads(e.read().decode() or "{}")

rows=json.load(open("C:/Users/MyBook SAGA 12/.hermes/cache/scratch/wp_prd_map.json",encoding="utf-8"))
results=[]
for wp,code,sec,ln,reqs in rows:
    st,d=req("GET",f"/api/v3/work_packages/{wp}")
    if st!=200: results.append((wp,f"GET-{st}")); continue
    raw=(d.get("description") or {}).get("raw") or ""; lock=d.get("lockVersion")
    if "**Menunjang PRD V2:**" in raw:
        results.append((wp,"skip-exists")); continue
    line=f"\n\n**Menunjang PRD V2:** {sec} (PDF line {ln}) — {reqs}"
    new=raw.rstrip()+line
    st2,d2=req("PATCH",f"/api/v3/work_packages/{wp}",{"lockVersion":lock,"description":{"raw":new}})
    results.append((wp,f"OK {code}" if st2 in(200,201) else f"FAIL-{st2}:{d2.get('message','')[:80]}"))
    time.sleep(0.3)
log=os.path.join(LOGDIR,"sync_lincah_prdref_2026-11-04.log")
with open(log,"w",encoding="utf-8") as f:
    for k,r in results: print(f"{k}\t{r}"); f.write(f"{k}\t{r}\n")
print("LOG:",log)
