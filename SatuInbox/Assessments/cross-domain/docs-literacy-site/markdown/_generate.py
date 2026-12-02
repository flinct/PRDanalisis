"""Regenerate the Markdown edition from the single-file HTML docs site.

The HTML is the single source of truth. This script reads SECTIONS / PAGES /
TITLE / CHIP out of the page's own <script> block (evaluated with node, so the
data is exactly what the site renders), then converts each page body to
Markdown for every language that has one.

Usage (from the repository root):
    python "Assessments/cross-domain/docs-literacy-site/markdown/_generate.py"

Requires node on PATH (used only to evaluate the page's data literals).
"""
import json
import os
import re
import subprocess
import sys
from html.parser import HTMLParser

HERE = os.path.dirname(os.path.abspath(__file__))
REPO = os.path.abspath(os.path.join(HERE, "..", "..", "..", ".."))

# The script may live either at <repo>/Assessments/... or under a nested
# project folder such as <repo>/SatuInbox/Assessments/... . Probe both
# layouts instead of assuming a fixed depth, so moving the folder does not
# silently break regeneration.
_CANDIDATES = [
    os.path.join(REPO, "prototypes", "new prototype satuinbox",
                 "2026-11-17-docs-site-satuinbox.html"),
    os.path.abspath(os.path.join(REPO, "..", "prototypes", "new prototype satuinbox",
                                 "2026-11-17-docs-site-satuinbox.html")),
]
HTML = next((c for c in _CANDIDATES if os.path.exists(c)), _CANDIDATES[0])
OUT = HERE

if not os.path.exists(HTML):
    sys.exit("HTML source not found: %s" % HTML)

# ------------------------------------------------------------------ extract
EXTRACT_JS = r"""
const fs=require('fs');
const src=fs.readFileSync(process.argv[2],'utf8');
const m=src.match(/<script>([\s\S]*?)<\/script>/g);
let code=m[m.length-1].replace(/^<script>/,'').replace(/<\/script>$/,'');
const cut=code.indexOf('/* ---------- Router');
if(cut>0) code=code.slice(0,cut);
code += "\nmodule.exports={SECTIONS,PAGES,TITLE,CHIP};";
fs.writeFileSync(process.argv[3],code);
"""
READ_JS = ("const d=require('./_data.js');console.log(JSON.stringify({"
           "sections:d.SECTIONS.map(s=>({id:s.id,title:s.title,items:s.items.map(i=>({slug:i.slug,title:i.title,status:i.status}))})),"
           "pages:Object.fromEntries(Object.entries(d.PAGES).map(([k,v])=>[k,{status:v.status,section:v.section,html:v.html,en:v.en||null}])),"
           "chip:d.CHIP}))")

tmp_extract = os.path.join(HERE, "_extract.js")
tmp_data = os.path.join(HERE, "_data.js")
open(tmp_extract, "w", encoding="utf-8").write(EXTRACT_JS)
r = subprocess.run(["node", tmp_extract, HTML, tmp_data], capture_output=True, text=True)
if r.returncode != 0:
    sys.exit("extract failed: %s" % r.stderr[:600])
r = subprocess.run(["node", "-e", READ_JS], capture_output=True, text=True, cwd=HERE)
if r.returncode != 0:
    sys.exit("read failed: %s" % r.stderr[:600])
data = json.loads(r.stdout)
os.remove(tmp_extract)
os.remove(tmp_data)

PAGES, SECTIONS, CHIP = data["pages"], data["sections"], data["chip"]

TITLE = {}
for s in SECTIONS:
    for i in s["items"]:
        TITLE[i["slug"]] = {"id": i["title"]["id"], "en": i["title"]["en"], "section": s["id"]}

TXT = {
    "id": {"errHead": "Pesan yang mungkin muncul", "errCols": ["Pesan", "Kapan muncul"],
           "related": "Halaman terkait", "acuan": "Acuan"},
    "en": {"errHead": "Possible messages", "errCols": ["Message", "When it appears"],
           "related": "Related pages", "acuan": "Based on"},
}


def resolve(body, lang):
    t = TXT[lang]
    body = body.replace("@@CHIP_DATE@@", CHIP["date"][lang])
    body = body.replace("@@CHIP_VERIFIED@@", CHIP["verified"][lang])
    body = body.replace("@@CHIP_ACUAN@@", t["acuan"])
    body = body.replace("@@REL_HEAD@@", t["related"])
    body = body.replace("@@ERR_HEAD@@", t["errHead"])
    body = body.replace("@@ERR_COL1@@", t["errCols"][0])
    body = body.replace("@@ERR_COL2@@", t["errCols"][1])
    return re.sub(r"@@T:([a-z0-9\-]+)@@",
                  lambda m: TITLE.get(m.group(1), {}).get(lang) or m.group(1), body)


class MD(HTMLParser):
    """HTML -> Markdown for exactly the tags the docs site emits."""

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.out, self.stack, self.ol = [], [], []
        self.in_table, self.rows, self.row, self.cell = False, [], [], None
        self.pre = False
        self.bold_open = False
        self.bold_just_closed = False
        self.meta_stack = 0

    def emit(self, s):
        self.out.append(s)

    def flush(self):
        text = "".join(self.out)
        text = re.sub(r"[ \t]+\n", "\n", text)
        text = re.sub(r"\n{3,}", "\n\n", text)
        return text.strip() + "\n"

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        cls = a.get("class", "")
        # Flag "bold baru ditutup" hanya berlaku untuk potongan teks tepat
        # setelah </b>. Tag block membuka konteks baru, jadi reset di sini —
        # tanpa ini em-dash bocor ke item list berikutnya ("** — Copy-paste**").
        if tag in ("li", "p", "div", "ul", "ol", "h1", "h2", "h3", "h4", "td", "th"):
            self.bold_just_closed = False
        elif self.bold_just_closed and tag in ("em", "i", "code", "a"):
            # Isi callout dibuka oleh tag inline, bukan teks: sisipkan pemisah
            # SEKARANG, sebelum "*"/"`" pembuka, agar hasilnya "**Label** — *Isi*"
            # bukan "**Label*** — Isi*".
            self.emit(" — ")
            self.bold_just_closed = False
        self.stack.append((tag, cls))
        if tag in ("h1", "h2", "h3", "h4"):
            self.emit("\n\n" + "#" * int(tag[1]) + " ")
        elif tag == "p":
            self.emit("\n\n")
        elif tag in ("strong", "b"):
            self.emit("**")
            self.bold_open = True
        elif tag in ("em", "i"):
            self.emit("*")
        elif tag == "code":
            self.emit("`")
        elif tag == "pre":
            self.emit("\n\n```\n"); self.pre = True
        elif tag in ("ul", "ol"):
            nested = bool(self.ol)
            self.ol.append(tag == "ol")
            self.emit("\n" if nested else "\n\n")
        elif tag == "li":
            n = len(self.ol)
            self.emit(("\n" if n == 1 else "") + "   " * (n - 1) + ("1." if self.ol and self.ol[-1] else "-") + " ")
        elif tag == "table":
            self.in_table, self.rows = True, []
        elif tag == "tr":
            self.row = []
        elif tag in ("td", "th"):
            self.cell = ""
        elif tag == "div" and "row" in cls:
            self.emit("\n")
        elif tag in ("div", "section") and ("mock" in cls or "callout" in cls or "meta" in cls):
            self.emit("\n\n")
            if "mock" in cls:
                self.emit("```text\n")
            elif "callout" in cls:
                self.emit("> ")
            elif "meta" in cls:
                self.meta_stack += 1
        elif tag == "span" and "chip" in cls:
            self.emit("`")
        elif tag == "a":
            href = a.get("href", "")
            m = re.match(r"^#/([a-z0-9\-]+)/([a-z0-9\-]+)$", href)
            if m:
                self.stack[-1] = (tag, "link:" + m.group(2))
                self.emit("[")
            elif href and not href.startswith("#"):
                self.stack[-1] = (tag, "link:" + href)
                self.emit("[")
        elif tag == "br":
            self.emit("  \n")

    def handle_endtag(self, tag):
        cls = ""
        while self.stack:
            t, cls = self.stack.pop()
            if t == tag:
                break
        if tag in ("h1", "h2", "h3", "h4", "p", "li"):
            self.emit("\n")
        elif tag in ("strong", "b"):
            self.emit("**")
            self.bold_open = False
            self.bold_just_closed = True
        elif tag in ("em", "i"):
            self.emit("*")
        elif tag == "code":
            self.emit("`")
        elif tag == "pre":
            self.emit("\n```\n"); self.pre = False
        elif tag in ("ul", "ol"):
            if self.ol:
                self.ol.pop()
            self.emit("\n")
        elif tag in ("td", "th"):
            self.row.append((self.cell or "").strip().replace("\n", " "))
            self.cell = None
        elif tag == "tr":
            self.rows.append(self.row); self.row = []
        elif tag == "table":
            self.in_table = False
            self.render_table()
        elif tag == "span" and "chip" in cls:
            prev = "".join(self.out[-2:]) if self.out else ""
            if not prev.endswith((" ", "`", "\n")):
                self.emit(" ")
            self.emit("` ")
        elif tag == "span":
            self.emit(" · " if self.meta_stack else "")
        elif tag in ("div", "section") and ("mock" in cls or "callout" in cls or "meta" in cls):
            if "mock" in cls:
                self.emit("\n```\n")
            elif "meta" in cls:
                self.meta_stack = max(0, self.meta_stack - 1)
            self.emit("\n")
        elif tag == "a":
            if cls.startswith("link:"):
                target = cls.split(":", 1)[1]
                self.emit("](%s)" % (target if target.startswith("http") else target + ".md"))
            else:
                self.emit("]")

    def render_table(self):
        if not self.rows:
            return
        head, body = (self.rows[0], self.rows[1:]) if any(self.rows[0]) else (None, self.rows)
        width = max(len(r) for r in self.rows)

        def line(cells):
            cells = (cells + [""] * width)[:width]
            return "| " + " | ".join(c.replace("|", "\\|") for c in cells) + " |"

        self.emit("\n\n")
        self.emit(line(head or [""] * width) + "\n")
        self.emit("|" + "|".join([" --- "] * width) + "|\n")
        for r in body:
            self.emit(line(r) + "\n")
        self.emit("\n")

    def handle_data(self, d):
        if self.in_table and self.cell is not None:
            self.cell += d
            return
        if self.pre:
            self.emit(d)
            return
        text = re.sub(r"\s+", " ", d)
        if not text.strip():
            if self.out and not self.out[-1].endswith((" ", "\n", "**", "`")):
                self.emit(" ")
            return
        # Label callout ditulis "<b>Label</b>Isi" tanpa spasi. Markdown butuh
        # pemisah, jadi sisipkan em-dash TEPAT setelah bold ditutup — tapi HANYA
        # bila teks sumbernya benar-benar menempel. "<b>X</b> — isi" sudah
        # berpemisah sendiri; menambah em-dash di situ menghasilkan
        # "** — isi**" dan labelnya hilang.
        if self.bold_just_closed:
            if text[0].isalnum():
                self.emit(" — ")
            elif text[0] in "—–-":
                pass  # sudah ada pemisah dari sumber
        self.bold_just_closed = False
        self.emit(text)


def cleanup(txt):
    # "**Label**Isi" -> "**Label** — Isi". Label = frasa yang benar-benar ditulis
    # sebagai label (huruf besar di awal, tanpa kata kerja), bukan sekadar teks bold
    # di tengah kalimat ("tanpa **hold**"), karena callout memakai "<b>Label</b>Isi"
    # sehingga bold di depan kalimat hampir selalu berarti label.
    # (dash untuk "<b>Label</b>Isi" kini disisipkan di handle_data saat bold
    # ditutup, jadi regex berbasis-baris ini tidak dipakai lagi)
    # txt = re.sub(...)
    # pemisah chip meta yang menempel
    txt = re.sub(r"([a-z\)])(Based on:|Audience:|Role:|Time:|Peran:|Audiens:|Acuan:)", r"\1 · \2", txt)
    txt = re.sub(r"(source files?|berkas sumber)(Not verified|Belum diverifikasi|Written|Ditulis)", r"\1 · \2", txt)
    txt = re.sub(r"(dev-app|dev-app\.)(Written|Ditulis)", r"\1 · \2", txt)
    # bold kosong sungguhan: "**" diikuti spasi/baris lalu "**" (TIDAK boleh menyentuh
    # nomor bertopeng seperti +628****6789, jadi asterisk di dalamnya dilindungi dulu)
    mask = {}
    def protect(m):
        key = "\x00M%d\x00" % len(mask)
        mask[key] = m.group(0)
        return key
    txt = re.sub(r"\+\d+\*{2,}\d*", protect, txt)
    txt = re.sub(r"\*\*[ \t]*\*\*", "", txt)
    txt = re.sub(r"`[ \t]*`", "", txt)
    for k, v in mask.items():
        txt = txt.replace(k, v)
    # item list tidak boleh dipisah baris kosong
    txt = re.sub(r"\n\n(\s*(?:- |\d+\. ))", r"\n\1", txt)
    txt = re.sub(r"\s*·\s*$", "", txt, flags=re.M)
    txt = re.sub(r"·\s*·", "·", txt)
    txt = re.sub(r"[ \t]+\n", "\n", txt)
    return re.sub(r"\n{3,}", "\n\n", txt)


def convert(body, lang):
    p = MD()
    p.feed(resolve(body, lang))
    return cleanup(p.flush())


# ------------------------------------------------------------------- write
report = []
for lang in ("id", "en"):
    d = os.path.join(OUT, lang)
    os.makedirs(d, exist_ok=True)
    written = 0
    for sec in SECTIONS:
        for item in sec["items"]:
            slug = item["slug"]
            pg = PAGES.get(slug)
            if not pg:
                report.append((lang, slug, "STUB"))
                continue
            body = pg["html"] if lang == "id" else pg.get("en")
            if not body:
                report.append((lang, slug, "NO_EN"))
                continue
            md = convert(body, lang)
            if "@@" in md or "${H." in md:
                report.append((lang, slug, "UNRESOLVED"))
            header = "# %s\n\n> %s · %s · `%s`\n\n" % (
                item["title"][lang], sec["title"][lang], item["status"], slug)
            open(os.path.join(d, slug + ".md"), "w", encoding="utf-8", newline="\n").write(header + md)
            written += 1
    print("%s: %d files" % (lang, written))

# links from en/ to pages that have no translation -> point at id/
en_dir = os.path.join(OUT, "en")
en_have = {f[:-3] for f in os.listdir(en_dir) if f.endswith(".md") and f != "README.md"}
redirected = 0
for f in os.listdir(en_dir):
    if not f.endswith(".md"):
        continue
    path = os.path.join(en_dir, f)
    t = open(path, encoding="utf-8").read()

    def rep(m):
        global redirected
        if m.group(1) in en_have:
            return m.group(0)
        redirected += 1
        return "](../id/%s.md)" % m.group(1)

    t2 = re.sub(r"\]\(([a-z0-9\-]+)\.md\)", rep, t)
    if t2 != t:
        open(path, "w", encoding="utf-8", newline="\n").write(t2)
print("en links redirected to id/:", redirected)

# ------------------------------------------------------------------- READMEs
ST = {"id": {"dev": "Draf", "soon": "Segera"}, "en": {"dev": "Draft", "soon": "Soon"}}
total = sum(len(s["items"]) for s in SECTIONS)
for lang in ("id", "en"):
    lines = ["# %s" % ("Dokumentasi SatuInbox — versi Markdown" if lang == "id"
                       else "SatuInbox Documentation — Markdown edition"), "",
             "Dihasilkan otomatis dari `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html`. "
             "Jangan sunting berkas ini manual — sunting HTML-nya, lalu jalankan ulang `_generate.py`."
             if lang == "id" else
             "Generated from `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html`. "
             "Do not edit these files by hand — edit the HTML, then rerun `_generate.py`.", ""]
    lines += (["**%d halaman** · %d sudah diterjemahkan ke EN" % (total, len(en_have))]
              if lang == "id" else
              ["**%d pages** with an English translation, out of %d total" % (len(en_have), total)])
    lines += ["", "---", ""]
    for s in SECTIONS:
        lines += ["## %s" % s["title"][lang], "",
                  "| %s | %s |" % ("Halaman" if lang == "id" else "Page",
                                   "Status" if lang == "id" else "Status"),
                  "| --- | --- |"]
        for it in s["items"]:
            slug = it["slug"]
            if lang == "en" and slug not in en_have:
                continue
            lines.append("| [%s](%s.md) | %s |" % (
                it["title"][lang], slug, ST[lang].get(it["status"], it["status"])))
        lines.append("")
    open(os.path.join(OUT, lang, "README.md"), "w", encoding="utf-8", newline="\n").write("\n".join(lines))

open(os.path.join(OUT, "README.md"), "w", encoding="utf-8", newline="\n").write("\n".join([
    "# SatuInbox Documentation — Markdown export", "",
    "Two language folders generated from the same single-file HTML prototype.", "",
    "| Folder | Language | Files |", "| --- | --- | --- |",
    "| [`id/`](id/README.md) | Bahasa Indonesia (source language) | %d |" % total,
    "| [`en/`](en/README.md) | English (in progress) | %d |" % len(en_have), "",
    "Pages not yet translated have no `en/` file; links from `en/` point into `../id/` "
    "for those, so nothing is a dead end.", "",
    "**Status legend:** `dev` = Draft (content written, not verified against dev-app) · "
    "`soon` = feature not yet available.", "",
    "## Regenerate", "", "```",
    'python "Assessments/cross-domain/docs-literacy-site/markdown/_generate.py"', "```", "",
    "Requires `node` on PATH — it is used only to evaluate the HTML page's data literals.",
]))

if report:
    print("\nskipped:")
    for row in report:
        print("  ", row)
print("\ndone:", OUT)