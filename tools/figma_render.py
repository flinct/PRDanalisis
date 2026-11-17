#!/usr/bin/env python
"""Render multiple Figma nodes to PNG in ONE /images call. Read-only.

Usage: python tools/figma_render.py <FILE_KEY> <OUT_DIR> <scale> <node_id> [node_id ...]
"""
import os, sys, json, time, urllib.request, urllib.error, urllib.parse

API = "https://api.figma.com/v1"


def token():
    for p in (".figma.env", os.path.join(os.path.dirname(__file__), "..", ".figma.env")):
        if os.path.isfile(p):
            for line in open(p, encoding="utf-8"):
                if line.strip().startswith("FIGMA_TOKEN="):
                    return line.strip().split("=", 1)[1].strip()
    sys.exit("no FIGMA_TOKEN")


def fetch(url, tok, timeout=180, retries=4):
    for a in range(retries):
        try:
            r = urllib.request.Request(url, headers={"X-Figma-Token": tok})
            with urllib.request.urlopen(r, timeout=timeout) as resp:
                return json.load(resp)
        except urllib.error.HTTPError as e:
            if e.code == 429 and a < retries - 1:
                w = 20 * (a + 1)
                print(f"  429, wait {w}s", flush=True)
                time.sleep(w)
                continue
            print(f"  HTTP {e.code}: {e.read().decode()[:200]}", flush=True)
            return None
        except Exception as e:
            if a < retries - 1:
                time.sleep(10 * (a + 1))
                continue
            print(f"  fail: {e}", flush=True)
            return None


def main():
    key, out, scale = sys.argv[1], sys.argv[2], sys.argv[3]
    ids = [n.replace("-", ":") for n in sys.argv[4:]]
    tok = token()
    os.makedirs(out, exist_ok=True)
    q = urllib.parse.quote(",".join(ids))
    d = fetch(f"{API}/images/{key}?ids={q}&format=png&scale={scale}", tok)
    if not d:
        sys.exit("render request failed")
    if d.get("err"):
        sys.exit(f"err: {d['err']}")
    for nid, url in (d.get("images") or {}).items():
        if not url:
            print(f"{nid}: no url", flush=True)
            continue
        safe = nid.replace(":", "-")
        path = os.path.join(out, f"{safe}.png")
        for a in range(3):
            try:
                with urllib.request.urlopen(url, timeout=120) as r, open(path, "wb") as fh:
                    fh.write(r.read())
                print(f"saved {path} ({os.path.getsize(path)} bytes)", flush=True)
                break
            except Exception as e:
                if a == 2:
                    print(f"{nid}: download fail {e}", flush=True)
                time.sleep(5)


if __name__ == "__main__":
    main()
