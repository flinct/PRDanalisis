#!/usr/bin/env python3
# Generate block-per-case TSV from the 4-section markdown scenario files.
# Byte layout mirrors Test/conversation/Conversation.tsv exactly.
import re, os

BASE = r"C:\Users\MyBook SAGA 12\Desktop\PRDanalisis\Test\conversation\scenario-catalog\4section-flow"
OUT  = os.path.join(BASE, "Conversation-4Section.tsv")

SECTIONS = [
    ("01-conversation-nav.md",    "NAV",  "dev-v2.satuinbox.com/conversation"),
    ("02-conversation-list.md",   "LIST", "dev-v2.satuinbox.com/conversation"),
    ("03-conversation-room.md",   "ROOM", "dev-v2.satuinbox.com/conversation"),
    ("04-conversation-detail.md", "DET",  "dev-v2.satuinbox.com/conversation"),
]

CREATED_BY = "Dany Christian"
CREATE_AT  = "23/10/2025"

cases = []  # dict: id, scenario, precond, desc, steps[list], expected[list], ttype, flag

row_re = re.compile(r"^\|\s*((?:NAV|LIST|ROOM|DET)-\d+)\s*\|(.+)$")

def split_cells(line):
    # strip leading/trailing pipe then split
    parts = [c.strip() for c in line.strip().strip("|").split("|")]
    return parts

for fname, prefix, url in SECTIONS:
    path = os.path.join(BASE, fname)
    with open(path, encoding="utf-8") as f:
        for line in f:
            m = row_re.match(line)
            if not m:
                continue
            cells = split_cells(line)
            # Two table shapes:
            #  A-F: ID|Flag|Prio|Tipe|Pre-condition|Steps|Expected Result
            #  G  : ID|Flag|Prio|Tipe|Scenario|Expected (saat ini)
            cid = cells[0]
            flag = cells[1] if len(cells) > 1 else ""
            prio = cells[2] if len(cells) > 2 else ""
            tipe = cells[3] if len(cells) > 3 else ""
            if len(cells) >= 7:
                precond = cells[4]
                steps_raw = cells[5]
                expected_raw = cells[6]
                scenario = f"{cid} - {tipe}"
            elif len(cells) == 6:
                # G table: Scenario + Expected(current)
                precond = ""
                steps_raw = cells[4]       # scenario text as the single step context
                expected_raw = cells[5]
                scenario = f"{cid} - {tipe} [{flag}]"
            else:
                continue
            # steps: split on numbered "1. 2." pattern
            steps = re.split(r"\s*\d+\.\s*", steps_raw)
            steps = [s.strip() for s in steps if s.strip()]
            if not steps:
                steps = [steps_raw.strip()]
            # expected: single checkpoint (keep as one line)
            expected = [expected_raw.strip()] if expected_raw.strip() else [""]
            ttype = "NEGATIVE" if re.search(r"negative|invalid|gagal|not-impl|mismatch|stub|expected-gap", (tipe+flag).lower()) else "POSITIVE"
            cases.append(dict(id=f"SIX-{prefix}-{cid.split('-')[1]}", scenario=scenario,
                              precond=precond, desc=f"Verify {tipe.lower()} - {flag}",
                              steps=steps, expected=expected, ttype=ttype, flag=flag,
                              url=url))

def esc(s):
    return s.replace("\t", " ").replace("\n", " ").strip()

def build_block(c):
    L = []
    # header rows (mirror existing byte positions)
    L.append(f"Test ID\t{c['id']}\t\t\t\t\t\t\tNo Status\t\t")
    L.append(f"Create at\t\t\t{CREATE_AT}\t\tcreated by\t{CREATED_BY}\tTester\t\t\t")
    L.append(f"Scenario\t\t\t{esc(c['scenario'])}\t\tPre-Condition\t{esc(c['precond'])}\tDATE\t\t\t")
    L.append(f"Url\t\t\t{c['url']}\t\tDescription\t{esc(c['desc'])}\tENV\tDEV\tStaging\tProd")
    # steps + the matrix-header on step row 3, expected starting row 4
    steps = c['steps']
    expected = c['expected']
    # total rows = max(len(steps), 2 + len(expected)) to fit matrix header on row index 3
    nstep = len(steps)
    # Build step lines 1..nstep ; expected lines placed from row 4 onward
    # Row1 = "Steps" + step1 + test type
    # Row2 = step2 + "Status Response/Expected/Actual/Status" header? existing puts header on last-but-one
    # We mirror existing: header matrix on the row == (number of steps) when steps>=2, expected after.
    lines = []
    total = max(nstep, 1)
    # emit step rows
    for i, s in enumerate(steps, start=1):
        if i == 1:
            lines.append(f"Steps\t\t{i}\t{esc(s)}\t\ttest type\t{c['ttype']}\t\t\t\t")
        else:
            lines.append(f"\t\t{i}\t{esc(s)}\t\t\t\t\t\t\t")
    # matrix header row (gets its own numbered row after steps)
    hdr_num = nstep + 1
    lines.append(f"\t\t{hdr_num}\t\t\tStatus Response\tExpected Result\tActual Result\tStatus\t\tStatus")
    # expected rows
    for j, e in enumerate(expected, start=1):
        enum = hdr_num + j
        lines.append(f"\t\t{enum}\t\t\t\t{esc(e)}\t\t\t\t")
    L.extend(lines)
    return "\n".join(L)

blocks = [build_block(c) for c in cases]
total = len(cases)

summary = []
summary.append(f"total cases =\t\t\t{total}\t\t\t\t\t\t\t")
summary.append("DEV\t\t\t\tSTAGGING\t\t\tPROD\t\t\t")
summary.append("Passed\t\t\t0\tPassed\t\t0\tPassed\t0\t\t")
summary.append("Failed\t\t\t0\tFailed\t\t0\tFailed\t0\t\t")
summary.append("Need to test\t\t\t0\tNeed to test\t\t0\tNeed to test\t0\t\t")
summary.append("On test\t\t\t0\tOn test\t\t0\tOn test\t0\t\t")
summary.append(f"No Status\t\t\t{total}\tNo Status\t\t{total}\tNo Status\t{total}\t\t")
summary.append("")

body = "\n\n\n\n".join(blocks)
content = "\n".join(summary) + "\n" + body + "\n"

with open(OUT, "w", encoding="utf-8", newline="\n") as f:
    f.write(content)

print(f"Wrote {total} cases to {OUT}")
# sanity
import collections
pref = collections.Counter(c['id'].rsplit('-',1)[0] for c in cases)
print("per-prefix:", dict(pref))
print("test ID lines:", content.count("Test ID\t"))
