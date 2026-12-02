// Probe: Roadmap select-all (opsi A) — selection = semua row, estimate = filter terpisah.
// Jalankan di root repo: node Scripts/_probe_roadmap_selectall.js
const { chromium } = require("playwright");
const BASE = process.env.PROBE_BASE || "http://127.0.0.1:3099";
const USER = process.env.PROBE_USER || "admin";
const PASS = process.env.PROBE_PASS || "probe123";

const out = [];
const log = (ok, name, detail) => { out.push({ ok, name, detail }); console.log(`${ok ? "PASS" : "FAIL"} · ${name}${detail ? " — " + detail : ""}`); };

(async () => {
  const browser = await chromium.launch({ headless: true });
  const ctx = await browser.newContext({ viewport: { width: 1680, height: 1000 } });
  const page = await ctx.newPage();
  const errors = [];
  page.on("pageerror", (e) => errors.push(String(e && e.message || e)));
  page.on("console", (m) => { if (m.type() === "error") errors.push("console: " + m.text()); });

  try {
    await page.goto(BASE + "/", { waitUntil: "domcontentloaded" });
    await page.waitForSelector("#username", { timeout: 20000 });
    await page.fill("#username", USER);
    await page.fill("#password", PASS);
    await page.click("button[type=submit], #login-btn, button:has-text('Sign In')");
    await page.waitForFunction(() => typeof window.__setDashSub === "function", null, { timeout: 30000 });
    log(true, "login + app boot");

    await page.evaluate(() => window.__setDashSub("roadmap"));
    await page.waitForTimeout(6000);

    // Mode: All View (default) — cari tombol Pilih semua di toolbar.
    const btnPilih = page.locator("button:has-text('Pilih semua')").first();
    const hasPilih = await btnPilih.count();
    log(hasPilih > 0, "tombol 'Pilih semua' ada di toolbar All View", `count=${hasPilih}`);

    // State awal
    const before = await page.evaluate(() => {
      const secs = [...document.querySelectorAll("[data-sec]")].map((el) => el.getAttribute("data-sec"));
      const rows = document.querySelectorAll("[data-rmwp]").length;
      const cbs = document.querySelectorAll(".rm-estcb").length;
      return { secs, rows, cbs };
    });
    log(before.rows > 0, "row roadmap ter-render", `rows=${before.rows} sections=[${before.secs.join(",")}] checkbox=${before.cbs}`);

    // Klik Pilih semua
    if (hasPilih > 0) await btnPilih.click();
    await page.waitForTimeout(1200);

    const afterAll = await page.evaluate(() => {
      const cbs = [...document.querySelectorAll(".rm-estcb")];
      const checked = cbs.filter((c) => c.checked).length;
      const sectCbs = [...document.querySelectorAll(".rm-seccb")];
      const sectOn = sectCbs.filter((c) => c.checked).length;
      const sectIndet = sectCbs.filter((c) => c.indeterminate).length;
      const btn = [...document.querySelectorAll("button")].find((b) => /dipilih|Pilih semua/.test(b.textContent || ""));
      const estBtn = [...document.querySelectorAll("button")].find((b) => /Bulk Estimate/.test(b.textContent || ""));
      const catSel = [...document.querySelectorAll("select")].find((s) => /Ubah kategori/.test(s.textContent || ""));
      return {
        totalCbs: cbs.length, checked, sectTotal: sectCbs.length, sectOn, sectIndet,
        btnText: btn ? btn.textContent.trim() : null,
        estText: estBtn ? estBtn.textContent.trim() : null,
        estTitle: estBtn ? estBtn.getAttribute("title") : null,
        catText: catSel ? catSel.options[0].textContent.trim() : null,
      };
    });
    log(afterAll.checked === afterAll.totalCbs && afterAll.totalCbs > 0,
      "Pilih semua → SEMUA checkbox row tercentang (bukan hanya yang belum diestimasi)",
      `checked=${afterAll.checked}/${afterAll.totalCbs}`);
    log(afterAll.sectOn === afterAll.sectTotal, "semua checkbox section ikut ON",
      `sectOn=${afterAll.sectOn}/${afterAll.sectTotal} indeterminate=${afterAll.sectIndet}`);
    log(/dipilih/.test(afterAll.btnText || ""), "label toolbar menghitung selection", afterAll.btnText);
    log(!!afterAll.estText && /perlu/.test(afterAll.estText), "label Bulk Estimate jujur (N perlu · M sudah ada)", afterAll.estText);
    log(!!afterAll.catText, "Bulk Kategori aktif untuk semua selected", afterAll.catText);
    if (afterAll.estTitle) console.log("   title:", afterAll.estTitle.replace(/\n/g, " | "));

    // Parsing: angka "perlu" harus <= checked (karena parent & sudah-estimasi di-skip)
    const mNeed = /(\d+) perlu/.exec(afterAll.estText || "");
    const mDone = /(\d+) sudah ada/.exec(afterAll.estText || "");
    const mParent = /(\d+) parent/.exec(afterAll.estText || "");
    const need = mNeed ? +mNeed[1] : null, done = mDone ? +mDone[1] : null, parent = mParent ? +mParent[1] : null;
    log(need != null, "parsing angka 'perlu' berhasil", `perlu=${need} sudah=${done} parent=${parent}`);
    if (need != null) {
      const sum = need + (done || 0) + (parent || 0);
      log(sum === afterAll.checked, "perlu + sudah ada + parent == jumlah tercentang (tidak ada yang hilang)",
        `${need}+${done || 0}+${parent || 0}=${sum} vs checked=${afterAll.checked}`);
    }

    // Ubah kategori → harus mengenai SEMUA selected (bukan hanya yang perlu estimasi)
    if (afterAll.catText) {
      const sel = page.locator("select:has(option:text-matches('Ubah kategori'))").first();
      const optVals = await sel.evaluate((s) => [...s.options].map((o) => ({ v: o.value, t: o.textContent.trim() })));
      const pick = optVals.find((o) => o.v);
      if (pick) {
        await sel.selectOption(pick.v);
        await page.waitForTimeout(1500);
        const afterCat = await page.evaluate(() => {
          const el = [...document.querySelectorAll("span")].find((s) => /task diubah/.test(s.textContent || ""));
          return el ? el.textContent.trim() : null;
        });
        log(!!afterCat, "Bulk Kategori mengonfirmasi jumlah task diubah", afterCat);
        const mCat = /(\d+) task/.exec(afterCat || "");
        log(mCat && +mCat[1] === afterAll.checked, "jumlah task diubah == jumlah tercentang (semua, tanpa filter estimasi)",
          `${mCat ? mCat[1] : "?"} vs ${afterAll.checked}`);
      }
    }

    // Uncheck lewat checkbox section → hanya section itu yang kosong
    const firstSec = await page.locator(".rm-seccb").first();
    if (await firstSec.count()) {
      await firstSec.click();
      await page.waitForTimeout(900);
      const afterUn = await page.evaluate(() => {
        const cbs = [...document.querySelectorAll(".rm-estcb")];
        return { total: cbs.length, checked: cbs.filter((c) => c.checked).length, indet: [...document.querySelectorAll(".rm-seccb")].filter((c) => c.indeterminate).length };
      });
      log(afterUn.checked < afterAll.checked, "uncheck section mengurangi pilihan (partial)", `checked ${afterAll.checked} → ${afterUn.checked}`);
      log(afterUn.indet > 0, "header section jadi indeterminate (state parsial terlihat)", `indet=${afterUn.indet}`);
    }

    // Kosongkan semua
    const clearBtn = page.locator("button:has-text('kosongkan')").first();
    if (await clearBtn.count()) {
      await clearBtn.click();
      await page.waitForTimeout(800);
      const afterClear = await page.evaluate(() => [...document.querySelectorAll(".rm-estcb")].filter((c) => c.checked).length);
      log(afterClear === 0, "tombol kosongkan membersihkan semua selection", `checked=${afterClear}`);
    }

    // Switch ke Month View → header kolom # select-all
    await page.evaluate(() => {
      const tabs = [...document.querySelectorAll("button")];
      const mv = tabs.find((b) => /month|bulan/i.test(b.textContent || ""));
      if (mv) mv.click();
    });
    await page.waitForTimeout(4000);
    const hdrCb = await page.evaluate(() => {
      const el = [...document.querySelectorAll("div")].find((d) => (d.textContent || "").trim() === "#" && d.querySelector("input[type=checkbox]"));
      if (!el) return null;
      const cb = el.querySelector("input[type=checkbox]");
      return { has: true, checked: cb.checked, title: el.getAttribute("title") };
    });
    log(!!hdrCb, "Month View: header kolom # punya checkbox select-all", hdrCb ? `title="${(hdrCb.title || "").slice(0, 90)}"` : "tidak ada");
    if (hdrCb) {
      await page.evaluate(() => {
        const el = [...document.querySelectorAll("div")].find((d) => (d.textContent || "").trim() === "#" && d.querySelector("input[type=checkbox]"));
        el.querySelector("input[type=checkbox]").click();
      });
      await page.waitForTimeout(1200);
      const mvAfter = await page.evaluate(() => {
        const cbs = [...document.querySelectorAll(".rm-estcb")];
        const estBtn = [...document.querySelectorAll("button")].find((b) => /Bulk Estimate/.test(b.textContent || ""));
        return { total: cbs.length, checked: cbs.filter((c) => c.checked).length, estText: estBtn ? estBtn.textContent.trim() : null };
      });
      log(mvAfter.total > 0 && mvAfter.checked === mvAfter.total, "Month View select-all mencentang semua row",
        `checked=${mvAfter.checked}/${mvAfter.total} est="${mvAfter.estText}"`);
    }

  } catch (e) {
    log(false, "EXCEPTION", String(e && e.message || e));
  } finally {
    const hardErrors = errors.filter((e) => !/favicon|net::ERR_|Failed to load resource/i.test(e));
    log(hardErrors.length === 0, "tidak ada JS error di console", hardErrors.slice(0, 4).join(" | ") || "clean");
    await browser.close();
    const failed = out.filter((o) => !o.ok).length;
    const fs = require("fs");
    fs.writeFileSync("Scripts/_probe_roadmap_selectall.result.json", JSON.stringify(out, null, 2));
    console.log(`\n=== ${out.length - failed}/${out.length} PASS, ${failed} FAIL ===`);
    process.exit(failed ? 1 : 0);
  }
})();
