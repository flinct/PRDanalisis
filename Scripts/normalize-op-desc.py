#!/usr/bin/env python3
"""
normalize-op-desc.py — Rapikan deskripsi OpenProject WP yang "menyamping".

MASALAH
  Sebagian WP (mis. milestone/feature dari Brief Lincah) punya description markdown
  dengan baris key-value yang dipisah SINGLE newline:

      **Area:** Ticket
      **Priority:** P1
      **Source:** Brief Lincah §9A
      <deskripsi panjang>

  CommonMark (dipakai OP) MENGGABUNG baris ber-single-newline jadi satu paragraf yang
  word-wrap -> tampak "menyamping". Supaya tiap baris jadi paragraf sendiri, butuh
  BLANK LINE (\n\n) antar baris.

KENAPA "context-aware" (TIDAK normalisasi buta)
  Menyisipkan blank line antar SEMUA baris merusak konstruksi markdown yang justru
  mengandalkan single-newline:
    - list (- a / - b berdempet) -> jadi loose list / pecah
    - tabel (|...|) -> pecah, render rusak
    - fenced code, blockquote -> rusak
  Normalizer ini MELEWATI baris yang bagian dari: list, ordered-list, blockquote,
  tabel, fenced code, heading, horizontal rule, raw HTML (op-uc-table OP), dan baris
  yang sudah pakai hard-break 2-spasi. Hanya dua baris "paragraf biasa" berturut yang
  disisipi blank line. Block ROADMAP-META dipertahankan utuh.

PEMAKAIAN
  Set kredensial (JANGAN hardcode):
      export OPENPROJECT_BASE_URL=https://project.ordo.co.id
      export OPENPROJECT_API_KEY=<apikey>

  Dry-run (default) — scan + tampilkan diff, TIDAK menulis ke OP:
      python scripts/normalize-op-desc.py 4458 4459
      python scripts/normalize-op-desc.py --scan-overlay   # scan semua WP dari roadmap seed

  Apply — tulis perubahan ke OP (hanya WP yang BERUBAH):
      python scripts/normalize-op-desc.py 4458 4459 --apply

CATATAN
  - Hanya WP yang desc-nya benar-benar berubah yang di-PATCH (idempoten: jalan 2x aman).
  - lockVersion di-fetch tepat sebelum PATCH (optimistic lock OP).
  - Backup opsional: --backup-dir DIR menyimpan desc lama tiap WP sebelum PATCH.
"""
import argparse
import base64
import json
import os
import re
import sys
import urllib.request
import urllib.error

MARK_A = "<!-- ROADMAP-META:START -->"
MARK_B = "<!-- ROADMAP-META:END -->"
META_BLOCK_RE = re.compile(re.escape(MARK_A) + r"[\s\S]*?" + re.escape(MARK_B))


def is_special(line: str) -> bool:
    """True jika baris adalah bagian konstruksi markdown yang TIDAK boleh dipisah blank line."""
    s = line.strip()
    if not s:
        return True
    if s.startswith(("- ", "* ", "+ ")):          # bullet list
        return True
    if re.match(r"\d+[.)]\s", s):                  # ordered list
        return True
    if s.startswith(">") or s.startswith("|"):     # blockquote / tabel
        return True
    if s.startswith("```") or s.startswith("~~~"): # fenced code
        return True
    if re.match(r"#{1,6}\s", s):                   # heading
        return True
    if re.match(r"^(-{3,}|\*{3,}|_{3,})$", s):     # horizontal rule / setext
        return True
    if "<" in s and ">" in s:                       # raw HTML (OP op-uc-table / figure)
        return True
    if line.endswith("  "):                         # hard-break 2-spasi: sudah benar
        return True
    return False


def normalize_desc(raw: str) -> str:
    """Sisipkan blank line antar baris paragraf-biasa berturut. Pertahankan block META & markdown struktural."""
    raw = raw or ""
    m = META_BLOCK_RE.search(raw)
    block = m.group(0) if m else ""
    body = META_BLOCK_RE.sub("", raw).strip("\n")
    lines = body.split("\n")
    out = []
    in_fence = False
    for i, l in enumerate(lines):
        s = l.strip()
        if s.startswith("```") or s.startswith("~~~"):
            in_fence = not in_fence
        out.append(l)
        if in_fence:
            continue
        nxt = lines[i + 1] if i + 1 < len(lines) else ""
        if s and nxt.strip() and not is_special(l) and not is_special(nxt):
            out.append("")
    nbody = re.sub(r"\n{3,}", "\n\n", "\n".join(out)).strip("\n")
    return (block + "\n\n" + nbody) if block else nbody


def op_request(base_url: str, api_key: str, api_path: str, method="GET", body=None):
    url = base_url.rstrip("/") + api_path
    data = json.dumps(body).encode("utf-8") if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    token = base64.b64encode(f"apikey:{api_key}".encode()).decode()
    req.add_header("Authorization", "Basic " + token)
    req.add_header("Accept", "application/json")
    req.add_header("User-Agent", "normalize-op-desc/1.0")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=30) as r:
            return r.status, json.loads(r.read().decode("utf-8"))
    except urllib.error.HTTPError as e:
        return e.code, json.loads(e.read().decode("utf-8"))


def resolve_ids(args, repo_root):
    if args.scan_overlay:
        seed = os.path.join(repo_root, "Assessments", "audit", "00-Timeline", ".roadmap-seed.json")
        if not os.path.isfile(seed):
            sys.exit(f"seed tidak ditemukan: {seed}")
        d = json.load(open(seed, encoding="utf-8"))
        return list((d.get("roadmap_op_edits_v1") or {}).keys())
    return args.ids


def main():
    ap = argparse.ArgumentParser(description="Normalize OpenProject WP descriptions yang menyamping (context-aware).")
    ap.add_argument("ids", nargs="*", help="WP id (satu atau lebih)")
    ap.add_argument("--scan-overlay", action="store_true", help="Ambil daftar WP id dari roadmap seed overlay")
    ap.add_argument("--apply", action="store_true", help="Tulis ke OP (default: dry-run)")
    ap.add_argument("--backup-dir", help="Simpan desc lama tiap WP sebelum PATCH")
    args = ap.parse_args()

    base_url = os.environ.get("OPENPROJECT_BASE_URL")
    api_key = os.environ.get("OPENPROJECT_API_KEY")
    if not base_url or not api_key:
        sys.exit("Set OPENPROJECT_BASE_URL dan OPENPROJECT_API_KEY di environment.")

    repo_root = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
    ids = resolve_ids(args, repo_root)
    if not ids:
        sys.exit("Tidak ada WP id. Beri id, atau pakai --scan-overlay.")
    if args.backup_dir:
        os.makedirs(args.backup_dir, exist_ok=True)

    changed, unchanged, failed = [], [], []
    for wid in ids:
        st, wp = op_request(base_url, api_key, f"/api/v3/work_packages/{wid}")
        if st != 200:
            failed.append((wid, f"GET {st}"))
            continue
        raw = (wp.get("description") or {}).get("raw") or ""
        clean = normalize_desc(raw)
        if clean.strip() == raw.strip():
            unchanged.append(wid)
            continue
        added = clean.count("\n\n") - raw.count("\n\n")
        changed.append((wid, added))
        if not args.apply:
            print(f"[DRY] WP {wid}: +{added} blank line(s) — akan dirapikan")
            continue
        if args.backup_dir:
            with open(os.path.join(args.backup_dir, f"{wid}.before.md"), "w", encoding="utf-8") as f:
                f.write(raw)
        payload = {"lockVersion": wp.get("lockVersion"), "description": {"raw": clean}}
        pst, pres = op_request(base_url, api_key, f"/api/v3/work_packages/{wid}", "PATCH", payload)
        if pst == 200:
            print(f"[OK ] WP {wid}: dirapikan (+{added} blank) -> lockVersion {pres.get('lockVersion')}")
        else:
            msg = pres.get("message", str(pst))
            failed.append((wid, f"PATCH {pst}: {msg}"))
            print(f"[ERR] WP {wid}: PATCH {pst} — {msg}")

    print("\n── RINGKASAN ──")
    print(f"changed : {len(changed)}  {[c[0] for c in changed]}")
    print(f"unchanged (sudah benar / struktur markdown aman): {len(unchanged)}  {unchanged}")
    if failed:
        print(f"failed  : {len(failed)}  {failed}")
    if changed and not args.apply:
        print("\nDry-run. Jalankan ulang dengan --apply untuk menulis ke OP.")


if __name__ == "__main__":
    main()
