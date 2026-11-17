# Milestone Card → Expand-Inline Task List (Present Mode) Implementation Plan

> **For Hermes:** Implement task-by-task. Validate each JS edit with `@babel/standalone` (node --check fails on JSX/template literals is irrelevant here; this module is vanilla ES5-ish). Hard-refresh browser + re-export to verify.

**Goal:** On the Present-mode "Milestone / Kategori" slide, make each milestone card expandable inline to reveal its related tasks (subject + colored status pill + assignee). Must also work in the static Export HTML file.

**Architecture:** Use native `<details>`/`<summary>` so expand/collapse is pure CSS — zero JS, so it works identically in the live present deck AND the exported static file. Thread each milestone's task list from `statBlock()` → `slideMs()`. No new event wiring, no modal.

**Tech Stack:** Vanilla DOM string-templating in `Test/modules/ui-tracker-v2-presentation.js`; CSS in the module's `css()` function (shared by live deck + export via `css().replace(...)`).

---

## Current context / assumptions

- `Test/modules/ui-tracker-v2-presentation.js` builds slides as HTML strings.
- `statBlock(list)` (line ~79–107) aggregates per-category counts into `ms` (milestones) but **discards** the underlying task array `L = byCat[c]` after computing numbers (lines 91–100).
- `slideMs(ms)` (line ~165) renders one `.tp-msc` card per milestone — currently numbers only, no tasks.
- `slideMs` is used in 3 places: all-view (line ~268), per-user (line ~279), and indirectly in export (`exportHtml` renders `sl.html`, line ~498).
- `exportHtml` (line ~489) stacks each slide's `sl.html` verbatim into static `<section class="ex-slide">`. Since `<details>` is pure HTML/CSS, the expand works in export with no extra code.
- Status→color map already exists in the React module (`STATUS_COLORS`, ui-tracker-v2.js:335) but NOT in presentation.js. Presentation.js has `statusOf(wp)` + a weight map; needs a color map added.
- `css()` returns the stylesheet string; export reuses it via `css().replace(/#tp-root/g, ".ex-root")...`. New `.tp-task*` styles added to `css()` automatically flow to export.
- Task fields available on each `wp`: `subject`, `statusId` (→ `statusOf(wp)` gives name), `assigneeName`.

## Proposed approach

1. In `statBlock`, attach a compact `tasks` array to each milestone object.
2. Add a `STATUS_COLORS` map + `statusPill(name)` helper in presentation.js (mirror the React module).
3. Rewrite `slideMs` to wrap each card in `<details class="tp-msc">` with a `<summary>` (current card header/metrics) and a task list body.
4. Add `.tp-task*` + `<details>` styles to `css()`.
5. Verify live + export.

---

## Files likely to change

- Modify: `Test/modules/ui-tracker-v2-presentation.js`
  - `statBlock` milestone mapper (~line 91–100): add `tasks`
  - new helpers `STATUS_COLORS` + `statusPill` (near line ~74)
  - `slideMs` (~line 165): rewrite to `<details>`
  - `css()` function: add `.tp-task*` rules (find the `.tp-msc` block)
- No change needed in `exportHtml` (inherits via `sl.html` + shared css).
- No change in `ui-tracker-v2.js` or `tracker-presentation.html`.

---

## Step-by-step plan

### Task 1: Thread task list into each milestone object

**File:** `Test/modules/ui-tracker-v2-presentation.js`, `statBlock`, milestone mapper (~line 99).

**Change:** In the `ms = cats.map(function (c) {...})` block, the array `L = byCat[c]` is already in scope. Add a `tasks` field to the returned object:

```js
return {
  slug: c, name: snap.catName[c] || c, tier: snap.catTier[c] || "primary",
  total: L.length, done: d, prog: pr, hold: ho,
  pct: active ? Math.round(wsum / active) : 0,
  tasks: L.map(function (wp) {
    return { subject: wp.subject || "(untitled)", status: statusOf(wp), assignee: wp.assigneeName || "Unassigned" };
  })
};
```

**Verify:** `node chk_babel.js` parses OK (or `node --check` — this file is plain JS, should pass). No runtime yet.

---

### Task 2: Add status color map + pill helper

**File:** presentation.js, right after `statusWeight` (~line 75).

**Code:**

```js
// Status → CSS var color (mirror ui-tracker-v2.js STATUS_COLORS). Used by milestone task pills.
var STATUS_COLORS = {
  "New": "--t3", "In specification": "--pur", "Specified": "--pur", "Confirmed": "--pur",
  "In progress": "--info", "Developed": "--cyan", "Waiting Merge Request": "--cyan",
  "In testing": "--info", "Tested": "--grn", "Test failed": "--red",
  "Closed": "--grn", "On Hold": "--org", "Rejected": "--red"
};
function statusPill(name) {
  var c = STATUS_COLORS[name] || "--t3";
  return '<span class="tp-pill" style="color:' + cvar(c) + ';background:color-mix(in srgb,' + cvar(c) + ' 22%,transparent)">' + esc(name) + '</span>';
}
```

(`cvar` and `esc` already exist in the module.)

**Verify:** parse OK.

---

### Task 3: Rewrite `slideMs` to use `<details>` with task body

**File:** presentation.js, `slideMs` (~line 165). Replace the whole function:

```js
function slideMs(ms) {
  return '<div class="tp-msg">' + ms.map(function (m) {
    var head = '<summary class="tp-msc-sum">'
      + '<span class="tp-tier ' + m.tier + '">' + (m.tier === "primary" ? "PRIMARY" : "SUPPORTING") + '</span>'
      + '<div class="tp-msn">' + esc(m.name) + ' <span class="tp-caret">▸</span></div>'
      + '<div class="tp-prog"><div class="tp-pb"><i style="width:' + m.pct + '%"></i></div><b>' + m.pct + '%</b></div>'
      + '<div class="tp-msm"><span><b>' + m.total + '</b> task</span><span><b>' + m.done + '</b> selesai</span><span><b>' + m.prog + '</b> jalan</span><span><b>' + m.hold + '</b> hold/reject</span></div>'
      + '</summary>';
    var rows = (m.tasks || []).map(function (t) {
      return '<div class="tp-task"><div class="tp-task-subj">' + esc(t.subject) + '</div>'
        + '<div class="tp-task-meta">' + statusPill(t.status) + '<span class="tp-task-asg">' + esc(t.assignee) + '</span></div></div>';
    }).join("");
    var body = '<div class="tp-tasklist">' + (rows || '<div class="tp-muted" style="padding:6px 2px">Tidak ada task.</div>') + '</div>';
    return '<details class="tp-msc">' + head + body + '</details>';
  }).join("") + '</div>';
}
```

Note: keep the `tp-msc` class on `<details>` so existing grid styling applies; move inner layout to `<summary>`.

**Verify:** parse OK.

---

### Task 4: Add CSS for details/summary + task rows

**File:** presentation.js, inside `css()`. Find the `.tp-msc{...}` rule and the `.tp-msn/.tp-msm` rules; append these after them (append to the same returned string):

```css
details.tp-msc{cursor:pointer}
details.tp-msc>summary{list-style:none;display:flex;flex-direction:column;gap:6px}
details.tp-msc>summary::-webkit-details-marker{display:none}
.tp-caret{display:inline-block;font-size:.8em;color:var(--t3);transition:transform .15s}
details.tp-msc[open] .tp-caret{transform:rotate(90deg)}
.tp-tasklist{margin-top:10px;padding-top:8px;border-top:1px solid var(--bd);display:flex;flex-direction:column;gap:6px;max-height:clamp(180px,22vw,420px);overflow:auto}
.tp-task{display:flex;align-items:center;justify-content:space-between;gap:10px;font-size:clamp(10.5px,.64vw,17px)}
.tp-task-subj{color:var(--t1);min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.tp-task-meta{display:flex;align-items:center;gap:8px;flex:none}
.tp-task-asg{color:var(--t3);white-space:nowrap}
.tp-pill{display:inline-block;padding:2px 8px;border-radius:10px;font-size:.92em;font-weight:600;white-space:nowrap}
```

For export: in export the task list should default **open** (static doc, no interaction expected during print/scroll). Add to the export-only CSS in `exportHtml` (the `exCss` concatenation, ~line 514):

```js
+ 'details.tp-msc{cursor:default}.ex-root details.tp-msc[open] .tp-caret,.ex-root .tp-caret{display:none}'
+ '.ex-root .tp-tasklist{max-height:none;overflow:visible}'
```

And force-open in export markup: in `exportHtml`, after building `slidesHtml`, the simplest is to post-process — replace `<details class="tp-msc">` with `<details class="tp-msc" open>` for the milestone slide only. Add right before `var baseCss`:

```js
slidesHtml = slidesHtml.replace(/<details class="tp-msc">/g, '<details class="tp-msc" open>');
```

**Verify:** parse OK.

---

### Task 5: Live verification

**Steps:**
1. Restart server (user's "restart" pattern): kill PID on 3001 via PowerShell `Stop-Process`, `node server.js &`.
2. Open `http://localhost:3001`, hard-refresh (Ctrl+Shift+R).
3. Dashboard > Tracker > ▶ Present → go to "Milestone / Kategori" slide.
4. Click a card → it expands inline showing tasks (subject + status pill + assignee). Click again → collapses.
5. Click ⬇ Export HTML → open the generated file from `export report/` → milestone cards show tasks expanded (static).

**Expected:** expand/collapse works live; export file shows all milestone tasks inline (open). Per-user milestone slide also works (same `slideMs`).

---

## Tests / validation

- Syntax: `node "C:/Users/.../chk_babel.js"` (or `node --check` on the presentation module — plain JS).
- Manual: live expand + export open, both views (all + per-user).
- Regression: donut "last progress", other slides, operator mode, version/period filters unaffected (slideMs output shape change only; no data-flow change beyond added `tasks` field).

## Risks, tradeoffs, open questions

- **Card grid height:** `.tp-msg` is a 3-col grid with `align-content:start`. An open `<details>` grows its own cell; siblings stay. `max-height` + scroll on `.tp-tasklist` caps runaway height. Acceptable.
- **Export size:** embedding every task inflates the HTML (62 tasks ≈ small). Fine.
- **`<summary>` default marker / focus outline:** removed via `list-style:none` + `::-webkit-details-marker`. Add `:focus{outline:none}` if needed.
- **Nested click targets:** `.tp-prog`/`.tp-msm` inside `<summary>` still toggle (native). Desired.
- **Open question:** in export, default open for ALL milestones vs collapsed? Plan assumes open (static readability). If user prefers collapsed-but-clickable in export, drop the force-open replace + the `cursor:default` override (details still works in a browser-opened file, just not when printed to PDF).
