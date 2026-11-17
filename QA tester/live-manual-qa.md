# Live Manual QA via Browser — SatuInbox (dev-app)

> Use when the ask is "test it now" on a DEPLOYED build and you must drive the real UI to verify acceptance criteria (no Playwright spec exists yet, or the feature needs human observation of a real event like a WhatsApp group kick).
> Proven on WP #5234 (WA Group "nomor dikeluarkan dari grup" & hentikan outbound), 2026-11-13.

## 0. Non-negotiables (from user prefs)

- **Named browser session, always.** Run every `browser_exec` call with a dedicated `session="<slug>"` (e.g. `wa5234`). NEVER touch the user's own Chrome. Leave the session idle at the end — don't close their tabs.
- **Credentials:** dev test accounts live in `../sixV2Automation/.env` (same repo the Playwright suite uses). Read them in-code; never print the password. Vault `save_login` prompt is unavailable in this (headless) session — reading from `.env` is the accepted path for these shared QA accounts. State which account you used (`username:account()` first), e.g. `cekerayam01` (admin).
- **Evidence inside the repo**, not /tmp: copy screenshots to `Test/<domain>/evidence-<wp***REDACTED***<desc>.png`.

## 1. Environment — the gotcha that cost a whole pass

- **`dev-app.satuinbox.com` is the live DEV build.** There is also `dev-v2.satuinbox.com` (older/other data) — if the feature isn't there, try dev-app. The user will usually name the right host.
- **"Status: Developed" on the WP ≠ it's in your local repo checkout.** Local `BE satuinbox` / `FE satuinbox` were at tag `v2.8.3` with ZERO hits for the feature → false "not implemented." The feature was live on dev-app. **Verify the running build, not the local tag:** grep the served JS bundle (below) or just drive the UI.
- `.env` keys: `DEV_BASE_URL`, `E2E_DEV_ADMIN_USER`/`_PASSWORD` (also SUPERVISOR/AGENT). dev-app uses the SAME account creds as dev-v2.

## 2. Login flow (dev-app)

1. `new_tab(DEV host + "/id/login")`, `wait_for_load()`.
2. Fields: `#username`, `#password`, submit `button[type=submit]`. Use `fill_input`, not typing the password into chat.
3. After submit → redirects to `/id/sync` ("Menyiapkan workspace Anda", progress %). This page shows a `beforeunload` dialog — **do NOT navigate while it's up** (it blocks CDP navigate for ~5s and throws). Wait for the **"Buka workspace"** button, click it → lands on `/id/conversation/your-inbox`.
4. Session is flaky: the tab frequently drops to `about:blank` and the CDP session id expires mid-run. Recovery pattern:
   - `ensure_real_tab()` then `new_tab(url)` instead of `goto_url` (goto can time out behind the beforeunload dialog).
   - If `cdp(...)` returns `Session with given id not found` / `no close frame`, re-attach: `cdp("Target.getTargets")` → find the `dev-app.satuinbox.com` page target → `cdp("Target.attachToTarget", targetId=tid, flatten=True)["sessionId"]`, then drive with `cdp("Runtime.evaluate", session_id=sid, returnByValue=True)`.
   - Keep each `browser_exec` call self-contained (re-read creds, re-find elements) — Python vars don't persist across calls.

## 3. Finding WhatsApp groups

- There is **no separate "Group" nav**. WA groups are conversations. Filter by channel:
  - Click "Saluran" (channels) in the inbox → channel list shows **"Wa Web Group"** with a count (e.g. 52). Click it → URL `?channel=whatsapp_web_group`.
- UI uses **`data-cy`** attributes, NOT `data-testid`. Key selectors:
  - Chat list item: `[data-cy="chat-list-<N>"]`, name `[data-cy="chat-list-<N***REDACTED***name"]`, latest `[data-cy="chat-list-<N***REDACTED***latest-message"]`, timestamp `[data-cy="chat-list-<N***REDACTED***timestamp"]`.
  - List is **virtualized** — only ~10-13 rows render at once; scroll the list container to load more, or open by matching name in-code.
  - Open a room: `el.closest('[data-cy^="chat-list-"]').click()` → URL gains `&id=<conversationId>`.
  - Timeline system events: `[data-cy="Utility-Separator"]` (e.g. "<jid> keluar dari grup pada <date>", "<jid> bergabung ke grup ...").
  - Message bubble: `[data-cy^="Message-Bubble-<id>"]`.
  - Composer: a `textarea` (NOT contenteditable). When blocked, the textarea is **removed entirely** (count 0), not just disabled. Send button text `Kirim` (disabled until text is typed).

## 4. Verifying a feature from the served bundle (code-verify without local repo)

When you need to confirm a feature is actually deployed before/while driving the UI:
```js
// inside js(): list _next chunks, fetch each, grep for the symbol
const srcs = [...document.querySelectorAll('script[src]')].map(s=>s.src).filter(s=>s.includes('_next'));
for (const s of srcs) { const t = await (await fetch(s,{credentials:'include'})).text(); if (/RemovedFromGroup/i.test(t)) hits.push(s); }
```
This found the handler + i18n keys (`channelRemovedFromGroupTitle/Description`, `TOAST_TYPE.WARNING`, `invalidateQueries(FETCH_CONVERSATION_EVENTS)`) proving the feature was live. Inline copy strings often live in a separate messages file, so prefer reading the RENDERED text from the DOM for final copy.

## 5. Observing a real event (kick / re-add) — the human-in-the-loop part

Some AC can only be verified when a real WhatsApp event fires. You cannot fabricate it — ask the user to perform it, and watch.

- **Ask precisely:** which group + which session number. (One `clarify` with the rendered group list as choices.)
- **Install a MutationObserver** before the event to catch transient toasts:
  ```js
  const mo = new MutationObserver(muts => { /* push nodes matching /dikeluarkan|removed|gagal/ that sit in [data-sonner-toast],[role=alert] */ });
  mo.observe(document.body, {childList:true, subtree:true});
  ```
  (A toast fired by the socket event is missed if you install the observer AFTER the kick — install first.)
- **Poll** chat-list + room state every ~8s; diff against a baseline snapshot. Report changed rows only.
- After the event, assert at the **real destination**, not a success toast:
  - Kick → banner text present AND composer count == 0.
  - Re-add → banner gone AND composer present; then **actually send a message** and confirm the bubble appears in the timeline with the right author/time. (Per user pref: "Status 200 / success toast is not a passed test.")

## 6. WP #5234 — reference run (what PASS looked like)

- Group `puffgirl`, session `+62 851 3542 5714`.
- AC1 kick→tandai: `Utility-Separator` "6285135425714@s.whatsapp.net keluar dari grup pada 13 November 2026 pukul 08.18" + banner **"Akun WhatsApp Anda dikeluarkan dari grup ini. Pesan tidak dapat dikirim ke grup ini."** + button **"Cek ulang"**.
- AC2 block: composer textarea **removed** (count 0) = no silent-send possible.
- AC3 recovery: after re-add → banner gone, composer back; sent "QA test recovery WP5234 - outbound restored" → bubble in timeline 09.06. PASS.
- Side findings: banner **persists** across reload+re-login (server-side state); "Cek ulang" while still kicked does NOT false-recover; a group where ANOTHER member left keeps composer normal (no false-positive).
- Artifacts: `Test/whatsapp-web/wa-group-removed-outbound-block-{test-plan,qa-post-implementation-validation}.md` + `evidence-wp5234-*.png`.

## 7. Posting QA results to the WP

- `mcp__mcp_project__add_work_package_comment(workPackageId, comment)` — markdown body, bare string (no `{format,raw}` wrapper).
- **User prefers QA result in the DESCRIPTION, not as an activity comment.** To move it: fetch current `description.raw` via the raw MCP client, append under a `---` separator (keep the existing brief verbatim above), push via `update_work_package(id, description=<bare string>, lockVersion=<current>)`, verify `lockVersion` incremented by 1.
- MCP exposes **no delete/edit for an activity comment** — a mistaken comment must be removed by the user in the OP UI (activity → ⋯ → Delete); there's no OP REST API key stored for a programmatic delete.
- MCP has **no attachment tool** — screenshots can't be attached programmatically; reference the repo path, user attaches in UI if needed.
