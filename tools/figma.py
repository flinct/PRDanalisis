#!/usr/bin/env python
"""Figma REST API read-only helper (no Dev Mode required).

Token loaded from .figma.env (FIGMA_TOKEN=...). Never prints the token.
curl on this host fails (Schannel HTTP 000) -> uses urllib only.

Usage:
  python tools/figma.py me
  python tools/figma.py meta  <FILE_KEY>
  python tools/figma.py pages <FILE_KEY>
  python tools/figma.py node  <FILE_KEY> <NODE_ID> [--depth N]   # node subtree JSON
  python tools/figma.py tree  <FILE_KEY> <NODE_ID> [--depth N]   # name/type outline
  python tools/figma.py image <FILE_KEY> <NODE_ID> [--fmt png|svg|pdf] [--scale 2] [--out DIR]
  python tools/figma.py styles  <FILE_KEY>   # published styles
  python tools/figma.py vars    <FILE_KEY>   # local variables (Enterprise only)

NODE_ID accepts dash form from URL (1347-193107) or colon form (1347:193107).
"""
import os, sys, json, argparse, time, urllib.request, urllib.error, urllib.parse

API = "https://api.figma.com/v1"
ENV_PATHS = [".figma.env", os.path.join(os.path.dirname(__file__), "..", ".figma.env")]


def load_token():
    env = os.environ.get("FIGMA_TOKEN")
    if env:
        return env.strip()
    for p in ENV_PATHS:
        if os.path.isfile(p):
            for line in open(p, encoding="utf-8"):
                line = line.strip()
                if line.startswith("FIGMA_TOKEN="):
                    return line.split("=", 1)[1].strip()
    sys.exit("FIGMA_TOKEN not found (set env or .figma.env)")


def req(path, token, timeout=120, retries=3):
    url = path if path.startswith("http") else API + path
    last = None
    for attempt in range(retries):
        r = urllib.request.Request(url, headers={"X-Figma-Token": token})
        try:
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            body = e.read().decode()[:400]
            if e.code == 429 and attempt < retries - 1:
                time.sleep(15 * (attempt + 1))
                last = f"HTTP {e.code}: {body}"
                continue
            sys.exit(f"HTTP {e.code}: {body}")
        except (urllib.error.URLError, TimeoutError) as e:
            last = str(e)
            if attempt < retries - 1:
                time.sleep(10 * (attempt + 1))
                continue
            sys.exit(f"request failed after {retries} tries: {last}")
    sys.exit(f"request failed: {last}")


def nid(s):
    return s.replace("-", ":")


def outline(node, depth=0, maxd=99, lines=None):
    if lines is None:
        lines = []
    if depth > maxd:
        return lines
    name = node.get("name", "?")
    typ = node.get("type", "?")
    nd = node.get("id", "")
    lines.append(f"{'  '*depth}- [{typ}] {name}  ({nd})")
    for c in node.get("children", []):
        outline(c, depth + 1, maxd, lines)
    return lines


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("cmd")
    ap.add_argument("args", nargs="*")
    ap.add_argument("--depth", type=int, default=2)
    ap.add_argument("--fmt", default="png")
    ap.add_argument("--scale", type=float, default=2)
    ap.add_argument("--out", default="figma-exports")
    a = ap.parse_args()
    tok = load_token()

    if a.cmd == "me":
        me = req("/me", tok)
        print(f"{me.get('handle')} <{me.get('email')}>  id={me.get('id')}")
        return

    key = a.args[0] if a.args else None
    if a.cmd == "meta":
        f = req(f"/files/{key}?depth=1", tok)
        print(f"name: {f.get('name')}")
        print(f"version: {f.get('version')}  lastModified: {f.get('lastModified')}")
        print(f"pages: {len(f['document'].get('children', []))}")
        return
    if a.cmd == "pages":
        f = req(f"/files/{key}?depth=1", tok)
        for c in f["document"].get("children", []):
            print(f"{c.get('id')}\t{c.get('name')}")
        return
    if a.cmd in ("node", "tree"):
        node_id = nid(a.args[1])
        d = req(f"/files/{key}/nodes?ids={urllib.parse.quote(node_id)}&depth={a.depth}", tok)
        doc = d["nodes"].get(node_id)
        if not doc:
            sys.exit(f"node {node_id} not found in file")
        node = doc["document"]
        if a.cmd == "node":
            print(json.dumps(node, ensure_ascii=False, indent=2))
        else:
            print("\n".join(outline(node, maxd=a.depth)))
        return
    if a.cmd == "image":
        node_id = nid(a.args[1])
        d = req(f"/images/{key}?ids={urllib.parse.quote(node_id)}&format={a.fmt}&scale={a.scale}", tok)
        if d.get("err"):
            sys.exit(f"image err: {d['err']}")
        url = d["images"].get(node_id)
        if not url:
            sys.exit("no image url returned")
        os.makedirs(a.out, exist_ok=True)
        safe = node_id.replace(":", "-")
        path = os.path.join(a.out, f"{safe}.{a.fmt}")
        with urllib.request.urlopen(url, timeout=60) as r, open(path, "wb") as fh:
            fh.write(r.read())
        print(f"saved: {path}")
        return
    if a.cmd == "styles":
        d = req(f"/files/{key}/styles", tok)
        for s in d.get("meta", {}).get("styles", []):
            print(f"{s.get('style_type'):10} {s.get('name')}  ({s.get('node_id')})")
        return
    if a.cmd == "vars":
        d = req(f"/files/{key}/variables/local", tok)
        print(json.dumps(d, ensure_ascii=False, indent=2))
        return
    sys.exit(f"unknown cmd: {a.cmd}")


if __name__ == "__main__":
    main()
