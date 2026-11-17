#!/usr/bin/env python3
# Simulasi exact rebuild description pushOpToOP (ui-roadmap.js:1498-1519) untuk tiap overlay desc-affecting.
# Ambil desc LIVE OP, bangun payload.description seperti push, diff. Tujuan: lihat apa yang BERUBAH di OP.
import json, re, base64, urllib.request, os, sys

BASE = os.environ.get("OPENPROJECT_BASE_URL", "https://project.ordo.co.id")
KEY  = os.environ.get("OPENPROJECT_API_KEY", "1917e7f65565dbf5024e31013af1843e2932fd4e4c9a95dac5955bea5a6c5ade")
AUTH = base64.b64encode(f"apikey:{KEY}".encode()).decode()

SEED = "Assessments/audit/00-Timeline/.roadmap-seed.json"
seed = json.load(open(SEED, encoding="utf-8"))
ov = seed["roadmap_op_edits_v1"]
# roadmap_v1 rows punya wp? kita butuh parse meta fallback dari desc. opRowView fallback:
# impact/effort/testing = o.X != null ? o.X : parseRoadmapMeta(wp.description).X
DESC_FIELDS = {"impact","effort","testing","dependency","desc"}
cands = {k:v for k,v in ov.items() if DESC_FIELDS & set(v.keys())}

MARK_A = "<!-- ROADMAP-META:START -->"
MARK_B = "<!-- ROADMAP-META:END -->"

def parse_meta(desc):
    d = desc or ""
    r = {"impact":"","effort":"","testing":"","dependency":""}
    m = re.search(r"Impact/Effort/Testing:\s*([HMLhml-])\s*/\s*([HMLhml-])\s*/\s*([HMLhml-])", d)
    if m: r["impact"],r["effort"],r["testing"] = m.group(1).upper(),m.group(2).upper(),m.group(3).upper()
    m = re.search(r"^[ \t]*Dependency:[ \t]*(.*)$", d, re.M)
    if m: r["dependency"] = m.group(1).strip()
    return r

def rebuild(wp_desc, o, view):
    # replicate lines 1502-1519
    descEdited = o.get("desc") is not None
    metaLines = []
    if view["dependency"]: metaLines.append("Dependency: " + view["dependency"])
    if view["impact"] or view["effort"] or view["testing"]:
        metaLines.append("Impact/Effort/Testing: " + " / ".join([view["impact"] or "-", view["effort"] or "-", view["testing"] or "-"]))
    src = o["desc"] if descEdited else (wp_desc or "")
    base = src or ""
    base = re.sub(re.escape(MARK_A)+r"[\s\S]*?"+re.escape(MARK_B)+r"\n?", "", base)
    base = re.sub(r"^[ \t]*Impact/Effort/Testing:[ \t]*[HMLhml-][ \t]*/[ \t]*[HMLhml-][ \t]*/[ \t]*[HMLhml-][ \t]*[\r\n]*", "", base, flags=re.M)
    base = re.sub(r"^[ \t]*Dependency:[ \t]*.*[\r\n]*", "", base, flags=re.M)
    base = base.lstrip()
    if metaLines:
        return MARK_A + "\n" + "\n".join(metaLines) + "\n" + MARK_B + "\n\n" + base
    return base

def get_desc(wpid):
    req = urllib.request.Request(f"{BASE}/api/v3/work_packages/{wpid}",
        headers={"Authorization":"Basic "+AUTH,"User-Agent":"diff-probe/1.0"})
    with urllib.request.urlopen(req, timeout=20) as r:
        d = json.load(r)
    return d.get("subject",""), (d.get("description") or {}).get("raw","")

rows=[]
for wpid, o in cands.items():
    try:
        subj, live = get_desc(wpid)
    except Exception as e:
        rows.append({"id":wpid,"err":str(e)}); continue
    pm = parse_meta(live)
    view = {f: (o[f] if o.get(f) is not None else pm[f]) for f in ["impact","effort","testing","dependency"]}
    new = rebuild(live, o, view)
    changed = (new != live)
    # klasifikasi perubahan
    live_meta = parse_meta(live)
    kind=[]
    if not changed: kind.append("NO-CHANGE")
    else:
        if (live_meta["impact"],live_meta["effort"],live_meta["testing"]) != (view["impact"],view["effort"],view["testing"]):
            kind.append(f"metric {live_meta['impact'] or '-'}/{live_meta['effort'] or '-'}/{live_meta['testing'] or '-'} -> {view['impact'] or '-'}/{view['effort'] or '-'}/{view['testing'] or '-'}")
        if MARK_A not in live and MARK_A in new: kind.append("add-metablock")
        # cek apakah BODY (non-meta) berubah -> itu yang berbahaya
        def strip_all(s):
            s=re.sub(re.escape(MARK_A)+r"[\s\S]*?"+re.escape(MARK_B)+r"\n?","",s or "")
            s=re.sub(r"^[ \t]*Impact/Effort/Testing:.*$","",s,flags=re.M)
            s=re.sub(r"^[ \t]*Dependency:.*$","",s,flags=re.M)
            return re.sub(r"\s+","",s)
        if strip_all(live)!=strip_all(new): kind.append("!!BODY-CHANGED!!")
        # deteksi IEF duplikat di live (bug 3830)
        if len(re.findall(r"Impact/Effort/Testing:", live))>1: kind.append("live-has-dup-IEF")
    rows.append({"id":wpid,"subject":subj,"desc_overlay":("desc" in o),"change":"; ".join(kind) or "CHANGED(other)","changed":changed})

rows.sort(key=lambda r:(("!!BODY" not in r.get("change","")), int(r["id"])))
print(f"{'WP':>6} {'ovDesc':6} change  | subject")
print("-"*90)
for r in rows:
    if "err" in r: print(f"{r['id']:>6} ERROR {r['err']}"); continue
    flag = "D" if r["desc_overlay"] else "-"
    print(f"{r['id']:>6} {flag:^6} {r['change']:<45} | {r['subject'][:30]}")
print()
body = [r for r in rows if "!!BODY-CHANGED!!" in r.get("change","")]
nochg = [r for r in rows if r.get("change")=="NO-CHANGE"]
print(f"TOTAL kandidat desc-affecting: {len(rows)}")
print(f"  BODY desc berubah (BERBAHAYA): {len(body)} -> {[r['id'] for r in body]}")
print(f"  NO-CHANGE (push desc jadi no-op): {len(nochg)}")
print(f"  ada overlay 'desc' field: {sum(1 for r in rows if r.get('desc_overlay'))}")
