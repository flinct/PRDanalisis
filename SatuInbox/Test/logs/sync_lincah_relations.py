#!/usr/bin/env python3
# Create precedes relations via OP REST (MCP create_relation returns 404).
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

# (from precedes to): from must be done before to
rels=[(4862,5257),(5257,5256),(5257,4455),(5257,4442),(5257,4863),
      (4864,4863),(4864,4865),(4863,4441),(4443,4445),(4862,4442)]
# existing relations to avoid dupes
def existing(wp):
    st,d=req("GET",f"/api/v3/work_packages/{wp}/relations")
    out=set()
    if st==200:
        for el in d.get("_embedded",{}).get("elements",[]):
            t=el.get("type"); to=el.get("_links",{}).get("to",{}).get("href","")
            fr=el.get("_links",{}).get("from",{}).get("href","")
            out.add((fr,to,t))
    return out

results=[]
for a,b in rels:
    ex=existing(a)
    pair=(f"/api/v3/work_packages/{a}",f"/api/v3/work_packages/{b}","precedes")
    if pair in ex:
        results.append((f"{a}->{b}","skip-exists")); continue
    body={"_links":{"to":{"href":f"/api/v3/work_packages/{b}"}},"type":"precedes"}
    st,d=req("POST",f"/api/v3/work_packages/{a}/relations",body)
    if st in (200,201):
        results.append((f"{a}->{b}",f"OK id{d.get('id')}"))
    else:
        emb=d.get("_embedded",{}).get("errors")
        results.append((f"{a}->{b}",f"FAIL-{st}: {d.get('message','')[:140]} {emb if emb else ''}"))
    time.sleep(0.4)

log=os.path.join(LOGDIR,"sync_lincah_relations_2026-11-04.log")
with open(log,"w",encoding="utf-8") as f:
    for k,r in results: print(f"{k}\t{r}"); f.write(f"{k}\t{r}\n")
print("LOG:",log)
