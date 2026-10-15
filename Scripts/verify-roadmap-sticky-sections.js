// verify-roadmap-sticky-sections.js — probe: QA Browser → Roadmap
// Verifies (headless):
//   1. table grouped into sections by status (now / next / backlog / done)
//   2. section headers are position:sticky with top = measured toolbar block height
//   3. push-out: a pinned section header stays until the NEXT section reaches the top
//
// Uses the app's own documented dev login (printed on the login screen itself).
// Run: node Scripts/verify-roadmap-sticky-sections.js
const { chromium } = require("playwright");

const BASE = process.env.QA_BROWSER_URL || "http://localhost:3001/testcase-browser.html";

const results = [];
const check = (name, ok, detail) => {
  results.push({ name, ok, detail });
  console.log((ok ? "PASS " : "FAIL ") + name + (detail ? "  — " + detail : ""));
};

(async () => {
  const browser = await chromium.launch({ headless: true });
  const page = await browser.newPage({ viewport: { width: 1600, height: 900 } });
  await page.goto(BASE, { waitUntil: "domcontentloaded" });
  // in-browser Babel compile takes a few seconds on this large app
  await page.waitForTimeout(5000);

  // ── login gate (only if shown) ──
  const gate = await page.getByText("Sign in untuk akses dashboard").count();
  if (gate > 0) {
    await page.locator("#username").waitFor({ timeout: 10000 });
    await page.locator("#username").fill("admin");
    await page.locator("#password").fill("***REDACTED***");
    await page.getByRole("button", { name: /sign in/i }).click();
    // app shell (sidenav + __setDashSub) mounts after sign-in
    await page.waitForFunction(() => typeof window.__setDashSub === "function", { timeout: 15000 }).catch(() => {});
    await page.waitForTimeout(2000);
  }
  const signedIn = (await page.getByText("Sign in untuk akses dashboard").count()) === 0
    && (await page.evaluate(() => typeof window.__setDashSub === "function"));
  check("login", signedIn);
  if (!signedIn) {
    await browser.close();
    process.exit(1);
  }

  // ── go to Roadmap ──
  await page.evaluate(() => window.__setDashSub && window.__setDashSub("roadmap"));
  await page.waitForTimeout(4000);

  const secCount = await page.locator("[data-sec]").count();
  check("sections rendered", secCount > 0, secCount + " section headers");
  const labels = await page.$$eval("[data-sec]", els => els.map(e => e.getAttribute("data-sec")));
  check("sections grouped by status", labels.some(l => ["now", "next", "backlog", "done"].includes(l)), "sections: " + labels.join(", "));
  if (secCount === 0) {
    await browser.close();
    process.exit(1);
  }

  // ── sticky styles: position sticky, top == measured toolbar block height ──
  const style = await page.evaluate(() => {
    const secs = Array.from(document.querySelectorAll("[data-sec]"));
    // toolbar block = sticky z-20 element sitting above the rows area
    let hdr = secs[0].parentElement.parentElement.previousElementSibling;
    while (hdr && !(getComputedStyle(hdr).position === "sticky" && getComputedStyle(hdr).zIndex === "20")) hdr = hdr.previousElementSibling;
    const probe = secs.map(s => {
      const c = getComputedStyle(s);
      return { pos: c.position, top: parseFloat(c.top), bg: c.backgroundColor };
    });
    return { probe, hdrH: hdr ? hdr.offsetHeight : -1 };
  });
  check("all headers position:sticky", style.probe.every(p => p.pos === "sticky"));
  check("all headers opaque bg", style.probe.every(p => p.bg !== "rgba(0, 0, 0, 0)"));
  check("top == measured toolbar height", style.probe.every(p => Math.abs(p.top - style.hdrH) < 1),
    "top=" + style.probe.map(p => p.top).join("/") + " toolbarH=" + style.hdrH);

  // ── push-out behavior ──
  const beh = await page.evaluate(() => {
    const secs = Array.from(document.querySelectorAll("[data-sec]"));
    if (secs.length < 2) return null;
    const scroller = (() => { let n = secs[0]; while (n && !(n.scrollHeight > n.clientHeight + 5 && /auto|scroll/.test(getComputedStyle(n).overflowY))) n = n.parentElement; return n; })();
    let hdr = secs[0].parentElement.parentElement.previousElementSibling;
    while (hdr && !(getComputedStyle(hdr).position === "sticky" && getComputedStyle(hdr).zIndex === "20")) hdr = hdr.previousElementSibling;
    const y = parseFloat(getComputedStyle(secs[0]).top);
    const scRect = scroller.getBoundingClientRect();
    // pinned reference = toolbar block bottom within the scrollport (its sticky bottom edge)
    const at = () => ({
      secs: secs.map(s => Math.round(s.getBoundingClientRect().top - scRect.top)),
      pin: hdr ? Math.round(hdr.getBoundingClientRect().bottom - scRect.top) : y,
    });
    const scrollTo = (el, delta) => {
      const r = el.getBoundingClientRect();
      scroller.scrollTop += (r.top - scRect.top) - y + delta;
    };
    const out = { sections: secs.map(s => s.getAttribute("data-sec")), pinnedY: y };
    scrollTo(secs[0].parentElement, 120);
    out.midFirst = at();
    scrollTo(secs[1].parentElement, 120);
    out.secondPinned = at();
    scrollTo(secs[secs.length - 1].parentElement, 200);
    out.lastPinned = at();
    return out;
  });
  if (beh) {
    const okPin = (state, pinnedIdx) => {
      const others = state.secs.filter((_, i) => i !== pinnedIdx);
      return Math.abs(state.secs[pinnedIdx] - state.pin) < 2 && others.every(t => t < state.pin - 5 || t > state.pin + 50);
    };
    check("mid-1st section: header 1 pinned, 2nd not stuck",
      Math.abs(beh.midFirst.secs[0] - beh.midFirst.pin) < 2 && beh.midFirst.secs[1] > beh.midFirst.pin + 50,
      JSON.stringify(beh.midFirst) + " pinY=" + beh.pinnedY);
    check("2nd section: 2nd pinned, 1st pushed out",
      Math.abs(beh.secondPinned.secs[1] - beh.secondPinned.pin) < 2 && beh.secondPinned.secs[0] < beh.secondPinned.pin - 5,
      JSON.stringify(beh.secondPinned) + " pinY=" + beh.pinnedY);
    const last = beh.lastPinned.secs.length - 1;
    check("last section: last pinned, earlier pushed out",
      Math.abs(beh.lastPinned.secs[last] - beh.lastPinned.pin) < 2 && beh.lastPinned.secs.slice(0, last).every(t => t < beh.lastPinned.pin - 5),
      JSON.stringify(beh.lastPinned) + " pinY=" + beh.pinnedY);
  } else {
    check("push-out behavior", false, "need >= 2 sections");
  }

  const pass = results.filter(r => r.ok).length;
  console.log(`\n${pass}/${results.length} checks passed`);
  await browser.close();
  process.exit(pass === results.length ? 0 : 1);
})().catch((e) => { console.error("PROBE ERROR:", e); process.exit(2); });
