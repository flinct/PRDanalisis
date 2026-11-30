# Conversation E2E — Scenario Design Doc (reconciled, pre-automation)

> **Author:** Dany Christian · **Created:** 2026-10-21 · **Lane:** TEST CASE (scenario-first)
> **Goal:** daftar *seluruh possible scenario* Conversation yang final — hasil reconcile 3 sumber — + mapping ke spec automation existing + gap riil. Approve dokumen ini sebelum tulis/aktivasi kode.
> **Reconcile 3 sumber:**
> 1. **Scenario catalog existing** — `scenario-catalog/conversation-scenario-catalog.md` (707 SC-ID, 30 family, 31 PRD)
> 2. **FE live-deployed** — `https://dev-v2.satuinbox.com` scraped 2026-10-21 (`cekerayam01`) → ground truth apa yang benar-benar render
> 3. **PRD `Conversationv2/`** — hanya yang masih relevan (banyak sudah usang/undeveloped → di-exclude di §4)
> **Automation target:** `sixV2Automation/playwright/tests/e2e/conversation/`

---

## 0. TL;DR — state nyata per Oktober 2026

| Metric | Count | Catatan |
|---|---|---|
| Possible scenario (catalog) | **707** | 30 family dari 31 PRD |
| — DEVELOPED (in-scope automasi) | **~450** | app nyata; sumber scenario final |
| — PARTIAL (sebagian built) | **~50** | Assignees/Collaborators, Custom Attributes |
| — UNDEVELOPED (FE+BE 0%) | **~120** | **EXCLUDE** — PRD usang/belum dibangun (§4) |
| — ADJACENT/UNKNOWN | **~87** | Shopee, Shared-Attr, Reply-via-Email V1 — verifikasi dev-status dulu |
| **Automation existing (real `test()`)** | **1006** | yang benar-benar jalan saat ini |
| **`test.fixme` tersisa** | **42** | 19 list-overview + 23 room |

**Headline:** Peta Agustus (`conversation-e2e-scenario-coverage-map.md`) **sudah usang** — ia menyebut 85 real / 674 fixme. Realita Oktober: **1006 real / 42 fixme**. Hampir seluruh stub sudah teraktivasi. "Seluruh possible scenario" bukan lagi masalah *missing scenario* — scenario sudah tertulis. Gap riil tinggal: **(a) 42 fixme** (mayoritas un-automatable by design), **(b) area thin** yang perlu diperdalam, **(c) scenario yang relevansinya perlu re-verifikasi vs FE live**.

---

## 1. FE LIVE — ground truth (scrape 2026-10-21)

Login `cekerayam01` @ dev-v2, buka Your Inbox → buka room → toggle detail.

| Area | Yang benar-benar render | Implikasi scenario |
|---|---|---|
| **Sidebar Conversation nav** | 6 item: `inbox-nav-your-inbox` (28), `-unassigned` (45), `-all` (535), `-spam` (0), `-starred` (0), `-junk`/Folder Sampah (11) | ✅ 6 nav = scope final. **Tidak ada Team-Inbox / Channel nav terpisah di sidebar** → SC-TEAMNAV & channel-nav scenario **perlu re-verifikasi** (fitur pindah / belum ada di akun ini) |
| **Chat-list controls** | `chatList-filter-status / -read / -sort / -visibility / -advance` + `-searchButton` + `-navPanelControlButton` | ✅ 5 filter + search = cocok catalog SC-CHATLIST |
| **Chat-list item** | `chat-list-N` + `-avatar/-checkbox/-channel-icon/-name/-timestamp/-quick-action/-latest-message/-unread-count/-ticket-badge/-account-channel-number/-tag-container/-tag-M` | ✅ semua item subpart live |
| **Room** | `Chat-Room-Header`, `-Contact-Avatar`, `-Contact-Name`, `chatRoom-closeConversationButton` | ✅ live |
| **Room input** | `Input-Area-Container`, `Message-Text-Input`, `Macro-Button`, `Attach-File-Button`, `Emoji-Button`, `Send-Button` | ✅ 6 hook input live (sudah dipakai spec) |
| **Detail panel** | `Chat-Detail-*` TIDAK ter-trigger via 5 header-button pada akun admin ini | ⚠️ page-object `convo-detail-panel` (178 real) tetap jalan → panel accessible lewat jalur lain; bukan blocker, tapi catat quirk akun |

> **Konsekuensi untuk daftar final:** scenario di-root hanya pada 6 nav + 5 filter + room/detail/input yang live. Family yang mengandalkan surface tak-terlihat (Team Inbox sidebar, Channel nav) diturunkan ke **"verifikasi relevansi"** — tidak dibuang, tapi tidak boleh diautomasi sebelum dikonfirmasi masih ada.

---

## 2. SCENARIO FINAL per SURFACE × coverage automation (Oktober)

Legend status automasi: ✅ tercover kuat · 🟡 thin/perlu perdalam · 🔴 gap · ⛔ exclude (undeveloped)

### Surface 1 — LIST (chat list, overview, filters, sort, bulk, empty-state)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-INBOX (global inbox overview) | 30 | ✅ | `inbox.spec.js` 5 + `chat-list` 8 + `empty-state` 10 | ✅ core; 🟡 masking/retention/takeover thin |
| SC-CHATLIST (list, 5 filter, sort, bulk) | 30 | ✅ 5 filter live | `convo-list-features.spec.js` 118 | ✅ kuat |
| SC-INBOXNAV (part: list render, counters) | 24 | ✅ | `convo-list-overview.spec.js` 12 (+19 fixme) | 🟡 — 19 fixme = avatar-initials & lifeness (§3) |
| **Surface total** | — | — | **155 real / 19 fixme** | |

### Surface 2 — NAV (sidebar inbox nav)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-INBOXNAV (6 nav, switch, counter, persist) | 24 | ✅ 6 nav | `convo-nav.spec.js` 74 | ✅ kuat |
| SC-TEAMNAV (team inbox sidebar CRUD/roles/SLA) | 28 | ⚠️ tak terlihat di sidebar | sebagian di `convo-nav` + `convo-supplement` | 🔴 **verifikasi relevansi** — surface tak render di akun ini |
| **Surface total** | — | — | **74 real / 0 fixme** | |

### Surface 3 — ROOM (header, bubbles, input, send, attach, macro, status)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-ROOM (header/identity/bubbles/status/attach/send) | 32 (5 UNDEV) | ✅ input+header live | `convo-room.spec.js` 261 | ✅ kuat |
| SC-MACRO (Template Pesan composer) | 16 | ✅ `Macro-Button` | di `convo-room` + `convo-adjacent` | ✅ |
| Reminder (ROOM sub-feature) | — | ⛔ undeveloped | 23 fixme `[UNDEVELOPED]` | ⛔ exclude, biarkan fixme |
| Bubble media/inbound-reply | subset | needs real WA device | fixme di room | 🔴 un-automatable tanpa device/simulator |
| **Surface total** | — | — | **266 real / 23 fixme** | |

### Surface 4 — DETAIL (panel accordions, attrs, notes, SLA labels, history)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-DETAIL (16 accordion: assignee/SLA/id/client/tags/events/notes/media/files) | 25 | ✅ | `convo-detail-panel.spec.js` 174 | ✅ kuat |
| SC-ATTRS (custom attributes SINGLE) | 22 (PARTIAL) | ✅ single; collections undev | subset di detail-panel | 🟡 thin vs 9 PRD scenario; collections ⛔ |
| SC-COLLAB (assignees dev / collaborator undev) | 28 (PARTIAL) | ✅ assignee; collab undev | subset | 🟡 assignee only; collaborator ⛔ |
| History | — | ✅ | `conversation-history.spec.js` 4 | ✅ |
| **Surface total** | — | — | **178 real / 0 fixme** | |

### Surface 5 — SLA / METRICS (FRT / RLT / TTC / Wait-Time)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-METRICS (42) + SC-RLT (11) compute/boundary | 53 | ✅ Chat-Detail-Sla-* | `sla-metrics.spec.js` 11 (incl. 714–721 Wait/RLT) | 🟡 **thin** — 11 vs 53 catalog; value/boundary/reassign-non-reset thin |
| SC-SLA (settings per-channel) | 24 | settings surface | parsial di adjacent | 🟡 |
| **Surface total** | — | — | **11 real / 0 fixme** | |
> ⚠️ **Gated:** SLA policy belum di-lock (FRT start inbound-vs-assignment, Agent- vs Customer-Centric TTC, reopen behavior). Value-assertion scenario tak boleh ditulis sebelum policy dikunci PM. Scenario *render/non-negative/coexist* aman; scenario *nilai eksak* tidak.

### Surface 6 — OWNERSHIP / CROSS (decoupling, sessions, group, pull, HUD, public-id)
| Scenario family | Catalog | FE live | Automasi existing | Status |
|---|---|---|---|---|
| SC-OWNERSHIP (sticky-bind, move, reopen, escalation, sender) | 24 | ✅ | `convo-ownership.spec.js` 7 (730–736) | 🟡 7 vs 24 — core tercover, varian thin |
| SC-SESSIONS (group/multi-number/send-as) | 30 | ✅ | `convo-supplement.spec.js` subset | 🟡 |
| SC-PULL (agent pull queue FIFO) | 14 | dev-status? | `convo-supplement` subset | 🟡 verifikasi FIFO live |
| SC-MEMBERHUD (presence/drawer) | 24 | ⚠️ team-dependent | `convo-supplement` subset | 🟡 thin + team-surface gated |
| SC-PUBLICID (conv ID prefix/search/export) | 14 | ✅ | `convo-adjacent` | ✅ |
| **Surface total** | — | — | **131 real + 7 real / 0 fixme** | |

### Surface 7 — ADJACENT (search, transcript, analytics, openapi, ticketing, macro)
| Scenario family | Catalog | Dev-status | Automasi existing | Status |
|---|---|---|---|---|
| SC-GSEARCH (global search Ctrl+K) | 20 | DEVELOPED | `convo-adjacent.spec.js` 124 (shared) | ✅ |
| SC-TRANSCRIPT (email transcript reply) | 24 | DEVELOPED | `convo-adjacent` | 🟡 |
| SC-ANALYTICS (KPI cards/charts) | 18 | DEVELOPED | `convo-analytics.spec.js` 38 | ✅ |
| SC-OPENAPI (REST endpoints) | 20 | DEVELOPED | `convo-adjacent` subset | 🟡 |
| Ticketing V2 from chat | 22 | DEVELOPED | `convo-ticketing.spec.js` 22 | ✅ |
| **Surface total** | — | — | **184 real / 0 fixme** | |

**GRAND TOTAL automation existing: 1006 real · 42 fixme.**

---

## 3. GAP RIIL (ranked) — apa yang sebenarnya perlu dikerjakan

### Gap Class A — thin coverage, perdalam (scenario DEVELOPED tapi automasi dangkal)
| # | Area | Existing | Catalog | Aksi | Gate |
|---|---|---|---|---|---|
| A1 | **SLA/Metrics compute** | 11 | 53 (METRICS+RLT) | Tambah value-boundary, reassign-non-reset, missing-T2, internal-only, live-tick | ⚠️ **lock SLA policy dulu** |
| A2 | **Ownership varian** | 7 | 24 | Perdalam: bulk-remap-no-move edge, SLA-stop pada move, reopen-modal both-paths | — |
| A3 | **Custom Attributes SINGLE** | thin | 22 (partial) | admin-only create, dropdown-requires-option, dup-label, ui_editable=false lock | — |
| A4 | **Member Drawer HUD** | thin | 24 | presence-label matrix, last-supervisor-removal guard, removed-assignee→unassigned | ⚠️ team-surface gated |

### Gap Class B — 42 fixme tersisa (mayoritas BUKAN "tinggal aktifkan")
| Blok | Count | Sifat | Aksi |
|---|---|---|---|
| Room reminder `[UNDEVELOPED]` (SIX-Convo-032–054) | 23 | fitur belum dibangun | ⛔ biarkan fixme |
| Avatar-initials (SIX-Convo-006–013) | ~8 | butuh seeding kontak/nama nyata | 🔴 fixme sampai ada fixture/WA device |
| Lifeness online/offline (SIX-Convo-014–018) | ~5 | butuh real WA device | 🔴 fixme |
| mark-read-move / star-pin-spam (003–005) | 3 | **bisa diaktifkan** (hook live) | 🟢 aktivasi — kandidat kerja nyata |
| customer-name-priority (020–021), screenshot-custom-area (024) | 3 | butuh seeding/SAP add-on | 🔴 fixme |

→ Dari 42 fixme, hanya **~3** (003–005) layak aktivasi; sisanya un-automatable by design (device/fixture/undeveloped).

### Gap Class C — relevansi perlu re-verifikasi vs FE live (jangan automasi dulu)
| Area | Alasan | Aksi sebelum automasi |
|---|---|---|
| SC-TEAMNAV (28) | Team Inbox sidebar tak render di akun admin scrape | Konfirmasi: fitur pindah / butuh role supervisor / dihapus |
| Channel-nav sections | Tak ada nav channel terpisah di sidebar | Konfirmasi lokasi baru (mungkin di filter visibility) |
| SC-PULL (14) FIFO | dev-status pull-queue belum dipastikan | Konfirmasi FE/BE |
| SC-SHAREATTR (18), SC-SHOPEE (25) | UNKNOWN dev-status | Verifikasi vs FE/BE repo |

---

## 3.5 CODE-AUDIT temuan (2026-10-21) — "existing code udah bisa dipakai semua belum?"

Parse/`--list`: **1111 test, 21 file, 0 error** → semua load. Tapi *runnable ≠ robust*. Temuan nyata:

| # | Masalah | Bukti | Dampak | Fix |
|---|---|---|---|---|
| CA1 | **Channel & Team nav collapsed by default** — hook `channel-nav-*`/`team-nav-*` TIDAK di DOM sampai section di-expand | scrape: `before 0 → after 9` setelah klik header `Saluran` + `Kotak Masuk Tim` | `channelByKey(...).toBeVisible()` bisa timeout / lolos-palsu; `gotoChannel`/`gotoTeam` navigasi via URL saja, **tak expand section** | Tambah `expandChannelSection()`/`expandTeamSection()` di `InboxPage`, panggil sebelum assert |
| CA2 | **Page object kurang 2 channel** | FE live render `channel-nav-instagram_comment` + `channel-nav-whatsapp_web_group`; `inbox.page.js` cuma 7 channel | scenario channel incomplete | Tambah 2 channel ke `CHANNELS` + `channelByKey` |
| CA3 | **Channel tests ber-tag `MERGE-PENDING`** (asumsi usang) | SIX-Convo-516–524 semua `// ponytail: MERGE-PENDING` | hook sudah LIVE sejak Agustus — tag menyesatkan | Hapus tag, perkuat assertion setelah expand |
| CA4 | **Team nav hooks tak render** walau header ada | expand `Kotak Masuk Tim` → 0 `team-nav-*` | SC-TEAMNAV tak terverifikasi | Butuh akun supervisor / team inbox ter-seed; verifikasi dulu |

→ Kesimpulan: **mayoritas spec bisa dipakai, TAPI blok channel/team nav perlu diperbaiki** (expand-handling + 2 channel + de-tag merge-pending) sebelum dianggap robust. Hasil run nyata pass/fail menyusul (regression run berjalan).

---

## 4. EXCLUDE — scenario dari PRD usang / undeveloped (FE+BE 0%)

Tidak masuk daftar automasi final. Catatan konsisten dengan `Memory/comprehensive-undeveloped-features-analysis.md`.

| Family | N | Keterangan |
|---|---|---|
| SC-AUTOREPLY | 36 | Availability auto-reply — undeveloped |
| SC-RELATED | 24 | Related conversations grouping — undeveloped |
| SC-MULTITKT | 24 | Multi-ticket drafts from bubble — undeveloped |
| SC-SNOOZE | 18 | Snooze conversation — undeveloped |
| SC-WAMENTION | 18 | WA group mention — undeveloped |
| Room Reminder (ROOM sub) | 23 (fixme) | undeveloped — sudah ditag `[UNDEVELOPED]` |
| Collaborator role (dari SC-COLLAB) | subset | undeveloped (assignee tetap in-scope) |
| Collections (dari SC-ATTRS) | subset | undeveloped (single attrs tetap in-scope) |
| SC-EMAILREPLY V1 | 24 | near-duplicate SC-TRANSCRIPT V2 — de-dup, pakai V2 |

**Total di-exclude ≈ 120 undeveloped + 24 duplicate = ~144 scenario.**

---

## 5. Daftar scenario final (ringkas) — scope automasi

- **In-scope (automate / sudah terautomasi):** ~450 DEVELOPED + ~50 PARTIAL(bagian dev) = **~500 scenario** across 7 surface, saat ini **1006 real test** sudah mengeksekusinya (beberapa scenario → banyak test case granular).
- **Verifikasi-dulu (Class C):** ~85 (TEAMNAV, PULL, SHAREATTR, SHOPEE, channel-nav).
- **Exclude (Class exclude):** ~144 (undeveloped + duplicate).

---

## 6. Rekomendasi urutan eksekusi (setelah doc di-approve)

1. **Class B kecil** — aktifkan 3 fixme layak (SIX-Convo-003/004/005). Cepat, hook live. *(tanpa gate)*
2. **Class A2 + A3** — perdalam Ownership varian + Custom Attributes SINGLE. *(tanpa gate)*
3. **Class C verifikasi** — scrape ulang dengan akun supervisor untuk TEAMNAV/HUD; konfirmasi PULL/SHOPEE/SHAREATTR dev-status. Baru putuskan automasi.
4. **Class A1 + A4** — SLA/Metrics compute + Member HUD. **Tunggu lock SLA policy + team-surface confirm.**
5. Biarkan reminder/avatar/lifeness fixme (un-automatable).
6. Update `sixV2Automation/AGENTS.md` setiap batch.

---

## 7. Perlu konfirmasi sebelum lanjut

1. **SLA policy lock** — tanpa ini A1 value-assertion tak bisa ditulis. Status di PM?
2. **Team Inbox / Channel nav** — masih ada? pindah ke mana? (akun admin scrape tak menampilkan)
3. **Akun supervisor** untuk scrape TEAMNAV/MEMBERHUD — pakai `E2E_DEV_SUPERVISOR_USER`?
4. **Prioritas**: perdalam Class A (thin, berisiko) dulu, atau bersihkan Class B/C dulu?

> **Status peta lama:** `conversation-e2e-scenario-coverage-map.md` (Agustus, 85/674) **superseded** oleh doc ini (Oktober, 1006/42).
