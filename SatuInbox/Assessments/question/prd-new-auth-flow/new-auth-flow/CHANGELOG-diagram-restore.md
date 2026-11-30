# CHANGELOG — diagram restore: 00-auth-flow-master-diagram (html / png / svg)

- Task: t_54c71b25 (docs only; no code; backend/, frontend/, trd/ untouched)
- Date: 2026-11-09
- Author: analist-coder
- Source of truth: the single ```mermaid block in `00-auth-flow-master-diagram.md` (collapsible "Sumber Mermaid" section). Extracted verbatim (72 lines). Diagram content NOT altered.

## Files restored

| File | Size | Notes |
|---|---|---|
| `00-auth-flow-master-diagram.svg` | 132,802 B | mermaid-cli output, dark theme, bg `#0f1115` |
| `00-auth-flow-master-diagram.png` | 202,561 B | 1568 x 3680 px RGB, `-s 2` scale |
| `00-auth-flow-master-diagram.html` | 139,442 B | self-contained: SVG inlined, pan (drag), zoom (wheel + buttons), fit/100%, legend (21 rows from the .md Legenda table), blocker list (4 items from the .md "Konflik / blocker OPEN" section). No external refs. |

## Commands and output

Toolchain:

```
node -v            -> v26.7.0
npx --version      -> 11.19.0
mmdc               -> not on PATH initially (expected)
```

Install mermaid-cli into a scratch folder (not the repo):

```
cd <scratch>/mmd && npm install @mermaid-js/mermaid-cli
-> changed packages, EXIT=0
   npm warn install-scripts puppeteer@25.16.0 (postinstall: node install.mjs)
   (Chrome download skipped; system Chrome used instead)
node_modules/.bin/mmdc  -> present
```

Extract the mermaid block (python script file `extract.py`):

```
blocks 1
lines 72
```

Render:

```
mmdc -p pptr.json -i 00-auth-flow-master-diagram.mmd -o out.svg -t dark -b "#0f1115"
-> Generating single mermaid chart   (pptr.json: executablePath = system Chrome, --no-sandbox)
mmdc ... -o out.png ... -s 2
-> Generating single mermaid chart
```

Verification:

```
grep -c -i "syntax error" 00-auth-flow-master-diagram.svg   -> 0
file out.png  -> PNG image data, 1568 x 3680, 8-bit/color RGB, non-interlaced
PNG signature check + IHDR dims -> valid PNG
HTML build (build_html.py) -> legend rows 21, blockers 4, html bytes 139442
grep -c -i "syntax error" *.html   -> 0
grep -c '<svg id="my-svg"' *.html  -> 1 (SVG inline)
grep -c 'src="...svg|png"' *.html  -> 0 (no external refs)
headless Chrome --dump-dom on the HTML:
  <svg id="my-svg"> present (1); fit transform applied: scale(0.111155); "syntax error" count 0;
  node classes 91; "D1 Register" text found (2)
headless Chrome --screenshot of the HTML -> 115,235 B PNG (non-empty)
```

Note: `$TMPDIR` in this shell resolves to `/tmp`, so the scratch build lives in the profile scratch dir instead: `C:\Users\sawamur4\AppData\Local\hermes\profiles\analist-coder\cache\scratch\mmd\`. Build scripts and the extracted `.mmd` are there, not in the repo.

I cannot view images in this run, so the PNG/HTML-screenshot checks above are structural (valid header, size, DOM content), not a visual inspection. A human should open the HTML once to confirm the layout reads well.

## Consistency check vs. PRD and TRD

Requested checks, against the diagram source text:

| Item | Found in diagram? | Result |
|---|---|---|
| Route `/subscription` (old) | No. Uses `/settings/subscriptions/*` in nodes FORCE and in the legend (P5-N1, OQ-6). | Matches PRD (`00-MASTER-auth-subscription.md` OQ-6 RESOLVED; `00-index-dependency-map.md` line 165). Consistent. |
| Per-channel MUV | No MUV node in the diagram at all. | Nothing to escalate. Note PRD says MUV dedup is per PLATFORM (`platformId`, PM 2026-11-09) — diagram does not depict MUV, so no conflict. |
| Status `terminated` | No. | Matches PRD (`terminated` removed; `suspended` is final). |

Only the three checks named in the task were required. The result is: **no items to escalate** under "Escalated, not resolved".

Diagram-level observations (NOT escalated as conflicts; reported for the human, content not changed):

1. The gating node (GATE, P5) lists `never subscribe`, `AKTIF >10h`, `AKTIF <10h`, `expired owner`, `expired member`. The PRD (`00-MASTER-auth-subscription.md`) says `suspended` is the final subscription state after the +14 day grace. The diagram has no explicit `suspended` branch; `expired` is not mapped to `suspended` in the diagram. Possible gap, to confirm against P5. Not changed.
2. The `.md` header still says `Status: Draft (PRE-BRIEF)` and dates the diagram 2026-11-06; the changelog line in the header was updated 2026-11-09. Left as-is.
3. The diagram cites `P5-N1/N2/N12`, `P5-N3/D-P5-1`, `P5-N5/D-P5-1`; these IDs were not re-verified against the current P5 text in this run.

## Escalated, not resolved

None. The three named items (old `/subscription`, per-channel MUV, status `terminated`) do not appear in the diagram. Observation 1 above is a possible content gap, not a stale-item finding, so it is listed here for the human to decide rather than as a conflict.

## Not done

- Diagram content was not edited or redrawn.
- `trd/` not touched.
- `00-auth-flow-master-diagram.md` not edited (its existing link to the .html/.png/.svg now resolves).
