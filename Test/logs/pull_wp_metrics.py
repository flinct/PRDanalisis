#!/usr/bin/env python3
# Pull Impact/Effort/Testing from OP desc META block for all 15 Lincah WPs.
import json, re, base64, urllib.request, urllib.error, os
BASE="https://project.ordo.co.id"; REPO=r"C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
srv=open(os.path.join(REPO,"server.js"),encoding="utf-8").read()
KEY=os.environ.get("OPENPROJECT_API_KEY") or re.search(r'OPENPROJECT_API_KEY\s*=\s*[\s\S]*?\|\|\s*["\'`]([^"\'`]+)["\'`]',srv).group(1)
HDR={"Authorization":"Basic "+base64.b64encode(f"apikey:{KEY}".encode()).decode(),"User-Agent":"prd-sync/1.0"}
def get(wp):
    r=urllib.request.Request(BASE+f"/api/v3/work_packages/{wp}",headers=HDR)
    with urllib.request.urlopen(r,timeout=30) as resp: return json.loads(resp.read().decode())
wps={"4440":"1A","4441":"2A","4442":"3A","4443":"4A","4445":"6A","4446":"7A","4455":"8A","4458":"9A","4862":"11A","4863":"12A","4864":"13A","4865":"14A","4866":"15A","5256":"16A","5257":"17A"}
out={}
for wp,code in wps.items():
    d=get(wp); raw=(d.get("description") or {}).get("raw") or ""
    m=re.search(r'Impact/Effort/Testing:\s*([HML-])\s*/\s*([HML-])\s*/\s*([HML-])',raw)
    subj=d.get("subject","")
    if m:
        out[wp]={"code":code,"impact":m.group(1),"effort":m.group(2),"testing":m.group(3),"subject":subj}
    else:
        out[wp]={"code":code,"impact":None,"subject":subj}
    print(f"{wp} {code:4} {out[wp].get('impact')}/{out[wp].get('effort')}/{out[wp].get('testing')}")
json.dump(out,open("C:/Users/MyBook SAGA 12/.hermes/cache/scratch/wp_metrics.json","w",encoding="utf-8"),ensure_ascii=False)
print("saved wp_metrics.json")
