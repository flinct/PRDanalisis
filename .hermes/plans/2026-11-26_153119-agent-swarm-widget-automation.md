# Agent Swarm Widget Automation — Implementation Plan

> **SUPERSEDED by `2026-11-26_153119-agent-swarm-widget-automation-v2.md`** (keputusan user 2026-11-26: traffic simulation, 10×50, tanpa assignment, akun dynamic).

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

**Goal:** Automation baru di `sixV2Automation` yang membentuk "agent swarm" — N agent login paralel, masing-masing pegang M chat widget guest secara concurrent, untuk memverifikasi perilaku concurrency produk (assignment, delivery, socket, isolasi antar chat) melalui jalur produk nyata (widget guest chat).

**Architecture:** Playwright multi-context dalam satu spec: layer guest (N×M browser context, masing-masing membuat chat via widget harness `widgettest-two.vercel.app/index2.html` dan tetap hidup untuk kirim/balas pesan) + layer agent (N browser context, login via `AuthPage`). Assignment chat → agent lewat mode yang dikonfigurasi (default: auto-pull round-robin via login burst). Reuse `LiveChatPage.generateNewWidgetChat` yang di-refactor untuk menerima context sendiri dan mengembalikan handle sesi guest.

**Tech Stack:** Playwright (multi-context, bukan multi-worker), page objects yang sudah ada (`live-chat.page.js`, `auth.page.js`, `inbox.page.js`), helper generators existing.

---

## Konteks & Asumsi (hasil cek repo, 2026-11-26)

- Chat guest dibuat via `LiveChatPage.generateNewWidgetChat()` (`playwright/support/pages/live-chat.page.js:42`) yang mengunjungi harness `https://widgettest-two.vercel.app/index2.html` (salinan lokal: `widgetHtml/index.html`), drive launcher `#satuinbox-livechat-widget-launcher` + iframe `/livechat/`, lalu submit form topic+email+pesan. **Sekarang return hanya metadata** (`{envName, licenseSelector, topic, email, phone, message}`) — tidak ada handle context/frame untuk guest balas pesan lagi. Perlu refactor.
- Harness memuat widget via `window.satuinboxWidgetConfig.licenseKey` per tenant (dev = `chicken tester dev v2`), **bukan** embed `widget.urfavcrm.com` + `data-key` — jadi tidak perlu snippet embed dari doc Lincah.
- Account map: `playwright/support/config/test-data.js` → `getAccountByLoginType(loginType, env)`. Agent bawaan cuma `leherayam01`; tapi subscriber file storm-reproducer berisi banyak agent (mis. `danyagent01-04`). Ada juga `LiveChatPage.createChildUser(role)` untuk provision member baru via admin.
- Round-robin auto-pull terpicu oleh **login burst agent** (logout→login→acceptChat), close replacement, atau cron 15-menit (FIFO) — trigger ini yang dipakai default plan ini (sesuai ekspektasi QA user: trigger bisnis wajib di-automate lewat alur produk nyata, bukan di-label "manual").
- Semua kerja di repo `C:\Users\MyBook SAGA 12\Desktop\sixV2Automation`, target env default `dev`.

## Pilihan pendekatan (perbandingan)

| Aspek | A. Full browser swarm (semua UI) | B. API/socket swarm (storm-reproducer style) | C. Hybrid (REKOMENDASI) |
|---|---|---|---|
| Chat creation | via widget UI | via RMQ flood Pool C (bukan widget) | via widget UI (sesuai permintaan "melalui widget") |
| Guest balas pesan | widget UI per chat | API | widget UI per chat |
| Agent handle chat | UI inbox per chat | API/socket | UI inbox (assert produk nyata) |
| Skala realistis | berat di RAM (N×M + N context) | sangat besar | sedang (mis. 3×3 = 12 context) |
| Bukti perilaku produk | kuat | lemah (bypass UI) | kuat di jalur yang di-assert |
| Eksternal dep | harness vercel | tunnel RMQ | harness vercel |

**Verdict:** Opsi C — karena requirement-nya "melalui widget" dan yang diuji perilaku agent swarm di produk nyata, tapi skala dibatasi via knob config supaya Playwright tetap stabil.

## Arsitektur (diagram)

```mermaid
flowchart TB
  subgraph GuestLayer ["Layer Guest - N x M browser context"]
    G1["Guest chat 1<br/>widget harness + iframe /livechat/"]
    G2["Guest chat 2"]
    GN["Guest chat N x M"]
  end

  subgraph AgentLayer ["Layer Agent - N browser context"]
    A1["Agent 1<br/>login + inbox UI"]
    A2["Agent 2"]
    AN["Agent N"]
  end

  subgraph Orchestrator ["Spec orchestrator (agent-swarm.spec.js)"]
    C1["createChats()"]
    C2["triggerAssignment()"]
    C3["runChatFlows()"]
    C4["collectReport()"]
  end

  C1 --> G1 & G2 & GN
  C2 -->|"mode: auto-pull login burst / manual assign"| AgentLayer
  G1 & G2 & GN -->|"chat masuk queue"| AgentLayer
  C3 -->|"agent reply -> guest lihat; guest reply -> agent lihat"| GuestLayer
  C4 --> R[(swarm-report.json)]
```

## Konfigurasi (env knobs)

| Knob | Default | Arti |
|---|---|---|
| `SWARM_AGENTS` | `2` | jumlah agent paralel |
| `SWARM_CHATS_PER_AGENT` | `2` | jumlah chat widget per agent |
| `SWARM_ASSIGN_MODE` | `autpull` | `autpull` (login burst round-robin) / `manual` (admin bulk assign) |
| `SWARM_TOPIC` | `complain` | topic widget yang dipilih di form |
| `SWARM_AGENT_ACCOUNTS` | auto | CSV loginType; kosong = provision via `createChildUser` |

---

## Task list

### Task 1: Refactor `generateNewWidgetChat` → guest session handle

**Objective:** Guest chat creation mengembalikan handle yang bisa dipakai lagi untuk kirim/balas pesan.

**Files:**
- Modify: `playwright/support/pages/live-chat.page.js:42-124`
- Test: `playwright/tests/e2e/swarm/live-chat-session.spec.js` (smoke 1 chat)

**Steps:**
1. Ubah signature: `generateNewWidgetChat(options)` terima `options.context` (opsional, default `this.page`); return `{..., page, frameLocator, guestName, sendGuestReply(text)}` — `guestName` = `guest-<random>` konsisten (widget menampilkan identitas guest; capture dari frame bila ada).
2. Tambah `async sendGuestReply(text)`: fokus frame `/message/`, fill placeholder, klik send, assert text muncul di body frame.
3. Smoke test: buat 1 chat, kirim 1 reply dari guest, assert lolos. Run: `npx playwright test playwright/tests/e2e/swarm/live-chat-session.spec.js --project=chromium`
4. Commit.

### Task 2: Agent login layer + account provisioning

**Objective:** N agent bisa login paralel, masing-masing context terpisah.

**Files:**
- Modify: `playwright/support/config/test-data.js` (tambah agent slots jika perlu)
- Create: `playwright/support/helpers/swarm-accounts.js`
- Test: `playwright/tests/e2e/swarm/swarm-accounts.spec.js`

**Steps:**
1. `swarm-accounts.js`: resolve N akun agent dari `SWARM_AGENT_ACCOUNTS` CSV via `getAccountByLoginType`; jika kosong/kurang, provision via `LiveChatPage.createChildUser('agent')` dari context admin, simpan kredensialnya.
2. Test: resolve 2 akun, login masing-masing di context berbeda, assert halaman inbox terlihat dan `currentUserId` berbeda (guard: N loginType yang share 1 credential pair = 1 user — jebakan yang sudah terdokumentasi di skill load-simulation).
3. Run + commit.

### Task 3: Chat creation swarm (N×M) + registrasi ke pool

**Objective:** Buat N×M chat widget guest secara concurrent, kumpulkan handle per chat.

**Files:**
- Create: `playwright/support/helpers/swarm-chat-pool.js`
- Test: `playwright/tests/e2e/swarm/chat-pool.spec.js`

**Steps:**
1. `createChatPool({n, m, ...})`: loop N×M, tiap chat bikin context guest baru → `generateNewWidgetChat({context, topic: SWARM_TOPIC + '-' + i})` (topic unik per chat memudahkan tracing) → simpan `{id, guest: handle, agentSlot: null}` ke pool. Jalankan dengan concurrency limit kecil (mis. 3 sekaligus) supaya harness vercel tidak choke.
2. Test kecil (2 chat): assert 2 chat terbuat, email unik, pesan pertama terkirim.
3. Run + commit.

### Task 4: Assignment trigger (auto-pull vs manual)

**Objective:** Chat dari pool tersebar ke agent sesuai mode.

**Files:**
- Create: `playwright/support/helpers/swarm-assign.js`
- Test: `playwright/tests/e2e/swarm/assign.spec.js`

**Steps:**
1. Mode `autpull`: trigger login burst — tiap agent context logout→login berurutan (pola yang terbukti memicu round-robin FIFO), lalu poll `/api/conversation?status=open&assign=true` per agent sampai jumlah chat per agent = M (timeout guard 60s).
2. Mode `manual`: context admin bulk assign via `PATCH /api/conversation/bulk/assign` (endpoint ada di `01_url_page.js:204`) membagi rata.
3. Assert distribusi: tiap agent tepat M chat, `assignSource` terbaca (`system` untuk autpull / `manual`), tidak ada chat ganda/nyasar.
4. Run + commit.

### Task 5: Concurrent chat flow per agent (multiple chat per agent)

**Objective:** Tiap agent menangani M chat concurrently: reply ↔ guest balas, tanpa cross-talk.

**Files:**
- Create: `playwright/tests/e2e/swarm/agent-swarm.spec.js` (spec utama/orchestrator)
- Create: `playwright/support/helpers/swarm-report.js`

**Steps:**
1. Orchestrator spec: `createChatPool` → `assignChats` → untuk tiap agent, buka M chat di tab/context paralel (dalam 1 context per agent, M tab), kirim reply unik `[swarm-<runId***REDACTED***<chatId>]`.
2. Guest balas dari masing-masing handle; assert agent melihat reply guest muncul di chat yang benar.
3. Assert isolasi: pesan `[swarm-...-<chatId>]` TIDAK muncul di chat lain (cek tiap room).
4. `swarm-report.js`: catat timeline per chat (created → assigned → first agent reply → guest reply) + latency, tulis `playwright/test-results/swarm-report-<timestamp>.json`.
5. Run smoke: `SWARM_AGENTS=2 SWARM_CHATS_PER_AGENT=2 npx playwright test playwright/tests/e2e/swarm/agent-swarm.spec.js --project=chromium --workers=1`
6. Commit.

### Task 6: Scale validation + dokumentasi

**Objective:** Buktikan stabil di skala target, dokumentasikan cara pakai.

**Steps:**
1. Run skala penuh sesuai jawaban user (mis. 3×3), 2× berturut untuk cek flake rate.
2. Tambah section "Agent Swarm" di `AGENTS.md` repo (cara run, knob, contoh report).
3. Commit.

## Tests / validation

- Per-task smoke test (TDD) di folder `playwright/tests/e2e/swarm/`.
- Verifikasi akhir: run skala target harus hijau 2× berturut; report JSON menunjukkan distribusi M chat/agent dan isolasi terbukti.
- Helper pure (pool, report) dites via mocha colocated (`scripts/**/test/*.spec.js` convention) bila tanpa browser.

## Estimasi (jam kerja agent)

| Task | Estimasi |
|---|---|
| 1. Refactor guest session | 1–2 jam |
| 2. Agent layer + provisioning | 1–2 jam |
| 3. Chat pool N×M | 1–2 jam |
| 4. Assignment trigger | 2–3 jam |
| 5. Orchestrator + isolasi assert + report | 2–3 jam |
| 6. Scale validation + docs | 1 jam |
| **Total** | **8–13 jam** |

## Risks & tradeoffs

- **Harness vercel = dependensi eksternal.** `widgettest-two.vercel.app` di luar repo; kalau down/flaky, swarm gagal bukan karena produk. Mitigasi: fallback ke salinan lokal `widgetHtml/index.html` via `file://` atau static server lokal (perlu cek apakah widget jalan dari origin itu — allowed origins harness).
- **Round-robin tidak menjamin distribusi rata** kalau ada chat sisa dari run sebelumnya (FIFO drain backlog dulu). Mitigasi: baseline hitung chat open sebelum run, atau pakai tenant/kosongkan queue.
- **RAM browser:** N×M+2 context; di atas ~15 context mulai berat. Skala besar butuh mode B (API) — di luar scope plan ini.
- **Satu credential dipakai 2 loginType** = 1 user 2 label (jebakan terdokumentasi). Task 2 sudah guard.

## Open questions (menunggu keputusan user)

1. **Tujuan utama:** functional correctness (assert perilaku, skala kecil) atau traffic simulation (latensi/throughput, skala besar)? Default plan ini: functional.
2. **Skala target:** berapa agent × berapa chat per agent? Default: 3×3.
3. **Mode assignment:** `autpull` (round-robin login burst, paling sesuai jalur produk nyata) atau `manual`? Default: `autpull`.
4. **Agent accounts:** pakai existing (`leherayam01` + subscriber-file agents) atau provision dynamic via `createChildUser`? Default: existing dulu, provision kalau kurang.
