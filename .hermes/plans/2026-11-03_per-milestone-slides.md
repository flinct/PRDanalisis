# Per-Page Per-Milestone Slides (Present Mode) — Implementation Plan

> **For Hermes:** Implement task-by-task. Validate each edit with `@babel/standalone` transform (node --check is irrelevant for this vanilla-string module). Restart server (kill ALL node → checkpoint WAL → start) before manual browser check.

**Goal:** In Present mode, after the milestone **summary grid** slide, insert one dynamic slide **per milestone** (only milestones that actually appear in the current filter), each showing that milestone's full task breakdown. Navigate between them with the existing arrow/next controls.

**Chosen option:** Option 2 (per-page). The grid summary slide is **kept**; per-milestone slides follow it. This replaces the click→overlay interaction entirely.

**Architecture:** Milestones become first-class deck slides built in `build()`. Because export (`exportHtml`) and viewer (broadcast of rendered slide HTML) both render from `slides[]`, they inherit per-milestone pages for FREE — no overlay, no registry, no per-surface JS. Delete the overlay machinery added earlier (click handler, ESC intercept, `<template>` embed, `.tp-msdetail` element + CSS, viewer handlers).

**Tech Stack:** Vanilla DOM string-templating in `Test/modules/ui-tracker-v2-presentation.js`.

---

## Current context

- `build()` (line ~325) pushes slides into `s[]`; `slideMs(DATA.overall.milestones)` (line 332 all-view, 343 per-user) renders the 7-card grid.
- Each milestone object `m` has: `{slug, name, tier, total, done, prog, hold, pct, tasks:[{subject,status,assignee}]}` (tasks added in a prior task).
- `msDetailHtml(m)` already renders exactly the per-milestone detail body (header: tier+name+pct+✕, sub-metrics, task list). Reuse it as the slide body (drop the ✕ close button — slides don't close).
- Deck render (`renderDeck`), export (`exportHtml`), viewer (`viewerScript` broadcast) all iterate `slides[]` → new slides propagate automatically.
- Overlay machinery to REMOVE: `openMsDetail*`/`closeMsDetail*`/`msDetailOpen`, `<template class="tp-msc-detailtpl">` in `slideMs`, `.tp-msdetail` element in `shellHtml` + viewer doc, overlay CSS, click+ESC wiring in `wire()`, viewer click+ESC handlers.

---

## Files likely to change

- Modify: `Test/modules/ui-tracker-v2-presentation.js`
  - `build()` (~325, ~343): after each `slideMs(...)`, loop milestones → push per-milestone slides
  - `msDetailHtml(m)` (~199): add a param to omit the ✕ button for slide use (or make a `slideMilestone(m)` wrapper)
  - `slideMs` (~181): drop the embedded `<template>` (no longer needed)
  - Remove overlay fns, CSS, wiring, viewer handlers, `.tp-msdetail` elements

No change to `exportHtml` slide loop, `renderDeck`, server, or `ui-tracker-v2.js`.

---

## Step-by-step plan

### Task 1: Add a milestone slide body renderer

**File:** presentation.js. Repurpose `msDetailHtml` into a slide body (no close button).

```js
// Per-milestone slide body: header (tier + name + pct) + sub-metrics + full task list.
function slideMilestone(m) {
  var rows = (m.tasks || []).map(function (t) {
    return '<div class="tp-task"><div class="tp-task-subj">' + esc(t.subject) + '</div>'
      + '<div class="tp-task-meta">' + statusPill(t.status) + '<span class="tp-task-asg">' + esc(t.assignee) + '</span></div></div>';
  }).join("");
  return '<div class="tp-msslide">'
    + '<div class="tp-msslide-head"><span class="tp-tier ' + m.tier + '">' + (m.tier === "primary" ? "PRIMARY" : "SUPPORTING") + '</span>'
    + '<div class="tp-msd-prog"><div class="tp-pb"><i style="width:' + m.pct + '%"></i></div><b>' + m.pct + '%</b></div></div>'
    + '<div class="tp-msd-sub"><span><b>' + m.total + '</b> task</span><span><b>' + m.done + '</b> selesai</span><span><b>' + m.prog + '</b> jalan</span><span><b>' + m.hold + '</b> hold/reject</span></div>'
    + '<div class="tp-msd-list">' + (rows || '<div class="tp-muted" style="padding:10px 2px">Tidak ada task.</div>') + '</div></div>';
}
```

Note: the milestone NAME goes in the slide header title (`sl.n`), so the body omits it to avoid duplication — OR keep it in body and use a generic slide title. Decide: use slide title = milestone name (see Task 2).

**Verify:** Babel OK.

---

### Task 2: Insert per-milestone slides in build() (all-view)

**File:** presentation.js, `build()` after line 332.

```js
s.push({ t: "Keseluruhan", n: "Milestone / Kategori", html: slideMs(DATA.overall.milestones) });
(DATA.overall.milestones || []).forEach(function (m) {
  s.push({ t: "Milestone", n: m.name, html: slideMilestone(m) });
});
```

This yields: grid slide, then one slide per milestone titled by its name. Dynamic — only milestones present in `DATA.overall.milestones` (already filtered by version/period) appear.

**Verify:** Babel OK.

---

### Task 3: Insert per-milestone slides in build() (per-user)

**File:** presentation.js, `build()` after line 343.

```js
s.push({ t: u, n: "Milestone yang dipegang", html: slideMs(d.milestones) });
(d.milestones || []).forEach(function (m) {
  s.push({ t: u, n: m.name, html: slideMilestone(m) });
});
```

**Verify:** Babel OK.

---

### Task 4: Simplify slideMs (drop overlay template)

**File:** presentation.js, `slideMs` (~181). Revert the card to a plain `<details>` (export still expands inline) OR a plain clickable card. Since per-milestone pages now carry the detail, the grid card only needs summary + inline expand for export. Remove the `<template class="tp-msc-detailtpl">` line and `data-ms` hook.

```js
return '<details class="tp-msc">' + head + body + '</details>';
```

**Verify:** Babel OK.

---

### Task 5: Remove overlay machinery

**File:** presentation.js. Delete:
- `openMsDetailFrom`, `closeMsDetailIn`, `openMsDetail`, `closeMsDetail`, `msDetailOpen`
- `msDetailHtml` (replaced by `slideMilestone`)
- `closeMsDetail()` call in `build()`
- `.tp-msdetail` element in `shellHtml()` and in viewer doc (`openViewerWindow`)
- overlay CSS block (`.tp-msdetail`, `.tp-msd-*`, `body.tp-viewer .tp-msdetail`)
- click + ESC wiring in `wire()` (the `root.addEventListener("click"...)` milestone block + the `Escape && msDetailOpen()` line)
- viewer click + ESC handlers in `viewerScript()`

**Verify:** Babel OK; grep confirms no dangling `tp-msdetail` / `msDetail` references.

---

### Task 6: Add milestone slide CSS

**File:** presentation.js `css()`. Add styles for `.tp-msslide*` reusing existing `.tp-msd-sub`, `.tp-msd-list`, `.tp-task*`, `.tp-pb`:

```css
.tp-msslide{display:flex;flex-direction:column;height:100%;min-height:0}
.tp-msslide-head{display:flex;align-items:center;gap:16px;margin-bottom:6px}
.tp-msslide .tp-msd-prog{min-width:clamp(140px,14vw,260px);margin-left:auto}
```

Keep `.tp-msd-sub` and `.tp-msd-list` (still referenced). Remove only the overlay-specific `.tp-msdetail`/`.tp-msd-head`/`.tp-msd-close` positioning rules.

**Verify:** Babel OK.

---

### Task 7: Verify

1. Restart server (kill ALL node → `PRAGMA wal_checkpoint(TRUNCATE)` → start).
2. Hard-refresh browser; Dashboard > Tracker > ▶ Present.
3. Navigate: Progress → Statistic → **Milestone grid** → **one slide per milestone** (named) → Cost. Arrow/next moves between them.
4. Per-user mode: same, per user.
5. Export HTML: open file from `export report/` → grid slide + per-milestone slides stacked statically.
6. Operator → Buka Viewer → viewer deck shows per-milestone slides (broadcast).
7. Dots counter reflects the larger slide count.

---

## Tests / validation

- Babel transform both modules.
- Isolated harness: `build()` produces N milestone slides after the grid; `slideMilestone(m)` has name/pct/tasks; no `tp-msdetail` refs remain.
- Manual: deck nav, export, viewer.

## Risks, tradeoffs, open questions

- **Slide count grows** (7 milestones → +7 slides). Dots row (`max-width:30vw`) already wraps. Acceptable; auto-advance timing (9s each) applies.
- **Grid card redundancy:** grid still has inline `<details>` expand for export. If redundant with per-milestone pages, could make grid cards non-expandable. Keeping expand is harmless. **Open question:** keep grid card inline-expand or make it summary-only?
- **Empty-task milestone:** renders "Tidak ada task." — fine.
- **Title duplication:** slide header shows milestone name (`sl.n`); body omits it (Task 1 note). Confirm no double title.
- **Viewer/export inherit automatically** — the big win of this option vs overlay: no per-surface interaction code.

## Why per-page over overlay (recorded decision)

Overlay needed bespoke click/ESC/registry/template wiring replicated across operator + viewer, and kept fighting container bounds. Per-page makes milestones ordinary slides: export + viewer + arrow-nav + dots all work with zero extra surface-specific code.
