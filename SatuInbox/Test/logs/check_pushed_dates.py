#!/usr/bin/env python3
# Untuk 24 WP yang overlaynya dihapus bulk push: cek di OP apa startDate/dueDate + field lain
# benar TERSIMPAN. Bandingkan nilai yang DULU ada di overlay (HEAD) vs yang ADA di OP sekarang.
import json, base64, urllib.request, os
BASE=os.environ.get("OPENPROJECT_BASE_URL","https://project.ordo.co.id")
KEY=os.environ.get("OPENPROJECT_API_KEY","1917e7f65565dbf5024e31013af1843e2932fd4e4c9a95dac5955bea5a6c5ade")
AUTH=base64.b64encode(f"apikey:{KEY}".encode()).decode()
delta=json.load(open("Test/logs/_push_delta.json",encoding="utf-8"))
removed=delta["removed"]; old=delta["old"]

def get(wpid):
    req=urllib.request.Request(f"{BASE}/api/v3/work_packages/{wpid}",
        headers={"Authorization":"Basic "+AUTH,"User-Agent":"probe/1.0"})
    with urllib.request.urlopen(req,timeout=20) as r: return json.load(r)

rows=[]
for wpid in sorted(removed,key=int):
    o=old[wpid]
    want_s=o.get("startDate"); want_d=o.get("dueDate")
    try:
        wp=get(wpid)
    except Exception as e:
        rows.append({"id":wpid,"err":str(e),"want_s":want_s,"want_d":want_d}); continue
    op_s=wp.get("startDate"); op_d=wp.get("dueDate")
    typ=(wp.get("_links",{}).get("type",{}) or {}).get("title","")
    # milestone collapse: handler set start==due; roadmap wanted a span
    status="OK"
    if want_s or want_d:
        if not op_s and not op_d: status="LOST (OP kosong)"
        elif typ=="Milestone" and op_s==op_d: status=f"MILESTONE-collapsed ({op_s})"
        elif (op_s!=want_s) or (op_d!=want_d): status="DIFF"
    else:
        status="(no date in overlay)"
    rows.append({"id":wpid,"subj":wp.get("subject","")[:34],"type":typ[:9],
        "want":f"{want_s or '-'}→{want_d or '-'}","op":f"{op_s or '-'}→{op_d or '-'}",
        "status":status,"otherfields":sorted(set(o)-{'startDate','dueDate'})})
print(f"{'WP':>6} {'type':9} {'want(roadmap)':23} {'OP skrg':23} status | subj")
print("-"*130)
for r in rows:
    if "err" in r: print(f"{r['id']:>6} ERROR {r['err']}  want={r['want_s']}→{r['want_d']}"); continue
    of=('+'+','.join(r['otherfields'])) if r['otherfields'] else ''
    print(f"{r['id']:>6} {r['type']:9} {r['want']:23} {r['op']:23} {r['status']:20}{of} | {r['subj']}")
print()
lost=[r for r in rows if r.get('status','').startswith('LOST')]
coll=[r for r in rows if 'MILESTONE' in r.get('status','')]
diff=[r for r in rows if r.get('status')=='DIFF']
err=[r for r in rows if 'err' in r]
print(f"TOTAL pushed(overlay-removed): {len(rows)}")
print(f"  LOST timeline (OP kosong): {len(lost)} -> {[r['id'] for r in lost]}")
print(f"  Milestone collapsed start==due: {len(coll)} -> {[r['id'] for r in coll]}")
print(f"  DIFF: {len(diff)} -> {[r['id'] for r in diff]}")
print(f"  ERROR/404: {len(err)} -> {[r['id'] for r in err]}")
json.dump(rows,open("Test/logs/_push_opstate.json","w",encoding="utf-8"),ensure_ascii=False,indent=1)
