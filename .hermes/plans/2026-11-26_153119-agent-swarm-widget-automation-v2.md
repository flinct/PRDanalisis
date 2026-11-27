# Agent Swarm Widget Traffic Simulation — Implementation Plan (v2)

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.
>
> Keputusan user (2026-11-26): lihat tabel "Keputusan" di bawah — plan ini FINAL untuk 4 poin tersebut.

**Goal:** Traffic simulation "agent swarm" di `sixV2Automation`: 10 agent × 50 chat = **500 chat widget guest** menghasilkan traffic dua arah (guest → agent, agent → guest) dengan **monitor round-trip per chat** — setiap chat yang dikirim pesannya harus terpantau balasannya sampai, tanpa orkestrasi assignment.

**Architecture:** Chat guest digenerate di **protokol widget** (socket.io client + widget open-api flow: `createClientContact` → `submitTopic` → `socket.join.conversation` → `socket.inbound.message`), memperluas harness yang sudah ada `k6/widget-socket-load.js` menjadi mode "swarm" dengan tracking per-chat. 10 sesi agent (akun dynamic) membalas chat di scope mereka secara natural (platform yang mendistribusikan — tidak di-orkestrasi). Monitor per chat mencatat timeline `sent → delivered → reply-received` dan menghasilkan report JSON + HTML.

**Tech Stack:** Node + socket.io-client (re-use pola `k6/widget-socket-load.js` / `widget-socket-load-2.js`), helper auth existing (`storm-reproducer/lib/auth.js`), admin provisioning via API member creation (fallback `LiveChatPage.createChildUser`), report generator existing (`k6/report-generator.js`).

---

## Keputusan (dari user, 2026-11-26)

| # | Pertanyaan | Keputusan |
|---|---|---|
| 1 | Tujuan | **Traffic simulation** (volume + delivery/latensi, bukan assert fungsional UI) |
| 2 | Skala | **10 agent × 50 chat = 500 chat** |
| 3 | Assignment | **Tidak usah di-orkestrasi/di-test** — biarkan platform mendistribusikan; monitor balasan setiap chat yang dikirim |
| 4 | Akun | **Dynamic** (provision saat run); identitas guest chat bebas (guest mode OK) |

## Mengapa protokol, bukan browser (perbandingan)

| Aspek | A. 500 chat via browser (widget UI) | B. 500 chat via protokol widget (REKOMENDASI) | C. Hybrid (browser sample + protokol volume) |
|---|---|---|---|
| Muatan 500 chat × pesan berulang | Tidak feasible (500+ context Playwright) | Ringan (500 socket client — harness existing sudah uji 1200) | Sedang |
| Fidelity jalur produk | UI penuh | Protokol widget asli (open-api + socket event yang sama dipakai widget.js) | UI penuh di sampel |
| Monitor balasan per chat | Bisa, tapi fragile | Bisa — pola validasi `NEW_MESSAGE_EVENT` sudah ada di `k6/widget-socket-load.js` | Bisa |
| Setup akun agent | 10 login browser | 10 login API (lebih cepat) | Campur |

**Verdict:** Opsi B — karena tujuannya traffic simulation 500 chat; protokol widget tetap jalur produk nyata (event socket yang sama dipakai widget sungguhan), dan harness-nya sudah ada sehingga tinggal diperluas.

## Arsitektur (diagram)

```mermaid
flowchart TB
  subgraph GuestSwarm ["Guest swarm - 500 chat (protokol widget)"]
    G["Guest client per chat<br/>open-api: createClientContact + submitTopic<br/>socket: join + inbound.message"]
  end

  subgraph AgentSwarm ["Agent swarm - 10 sesi (akun dynamic)"]
    A["Agent session i<br/>login API + socket /conversations<br/>balas chat di scope (50/chat natural)"]
  end

  subgraph Monitor ["Monitor per-chat (inti deliverable)"]
    M1["tiap chat kirim pesan [swarm-runId-chatId]"]
    M2["catat: delivered? reply masuk? latency?"]
  end

  G -->|"socket.inbound.message"| BE[(conversation-service<br/>+ socket gateway)]
  BE -->|"notification.new.message"| A
  A -->|"agent reply (inbound balasan)"| BE
  BE -->|"reply ke room guest"| G
  M1 -.track.-> G
  M2 -.track.-> BE
  M2 --> R[(swarm-report.json + HTML<br/>per-chat timeline + p50/p95)]
```

## Konfigurasi (env knobs)

| Knob | Default | Arti |
|---|---|---|
| `SWARM_AGENT_COUNT` | `10` | jumlah sesi agent |
| `SWARM_CHATS_PER_AGENT` | `50` | jumlah chat per agent (total = 500) |
| `SWARM_MSG_PER_CHAT` | `5` | pesan guest per chat (repeating, staggered) |
| `SWARM_RAMP_STEP` | `25` | chat baru per batch saat ramp-up |
| `SWARM_RAMP_DELAY_MS` | `1000` | jeda antar batch |
| `SWARM_REPLY_MODE` | `natural` | `natural` = agent balas hanya chat yang muncul di scope-nya; `scripted` = balas per conversation ID via API (tanpa tergantung distribusi) |
| `SWARM_TOPIC_PREFIX` | `swarm` | prefix topic per chat (`swarm-<idx>`) |
| `BASE_URL` / `SIGNATURE_KEY` / `X_API_KEY` | — | sama seperti `k6/widget-socket-load.js` |

---

## Task list

### Task 1: Per-chat session model + monitor di atas harness widget-socket

**Objective:** Model satu chat = satu guest session (identitas dynamic + conversation identity) dengan tracker round-trip per chat.

**Files:**
- Create: `k6/swarm/agent-swarm.js` (entry, mode swarm — tiru env/konektor dari `k6/widget-socket-load.js`)
- Create: `k6/swarm/lib/chat-session.js` (satu chat lifecycle: prepare contact → submit topic → join → send → await events)
- Create: `k6/swarm/lib/chat-monitor.js` (tracker per chat: `sent[]`, `delivered`, `replyReceived`, timestamps → latency)
- Test: `k6/swarm/test/chat-session.spec.js` (mocha colocated, mock socket)

**Steps:**
1. Ekstrak pola dari `k6/widget-socket-load.js` (open-api flow + event names `socket.join.conversation`, `socket.inbound.message`, `notification.new.message`) ke `chat-session.js` tanpa mengubah file lama.
2. `chat-monitor.js`: `recordSent(chatId, msgId, ts)`, `recordDelivered`, `recordReply` → `getChatTimeline(chatId)`, `aggregate()` (delivery rate, reply rate, p50/p95).
3. Unit test monitor (pure logic) via mocha: `npm run test`.
4. Commit.

### Task 2: Agent provisioning dynamic (10 akun)

**Objective:** 10 akun agent siap pakai per run, tanpa hardcode.

**Files:**
- Create: `k6/swarm/lib/provision-agents.js`
- Test: `k6/swarm/test/provision-agents.spec.js`

**Steps:**
1. Via admin API (login `chickentester01`/`cekerayam01`): create 10 member role=agent dengan username/password `swarmagent-<runId***REDACTED***<i>` (endpoint member creation; fallback UI `LiveChatPage.createChildUser` bila API tidak tersedia). Return kredensial array.
2. Verify: tiap akun bisa login (`storm-reproducer/lib/auth.js` `authenticate()`) dan punya `currentUserId` berbeda (guard: jangan sampai 10 label berbagi 1 credential — jebakan terdokumentasi).
3. Mark data sebagai test artifact (`runId` di nama) untuk cleanup mudah.
4. Commit.

### Task 3: Guest swarm 500 chat + kirim pesan (ramp-up)

**Objective:** 500 chat guest hidup, tiap chat kirim `SWARM_MSG_PER_CHAT` pesan berlabel `[swarm-<runId***REDACTED***<chatId>]`.

**Files:**
- Modify: `k6/swarm/agent-swarm.js` (orchestrator: ramp-up loop)
- Test: `k6/swarm/test/swarm-ramp.spec.js` (dry-run kecil dengan mock/localhost)

**Steps:**
1. Ramp loop: batch `SWARM_RAMP_STEP` chat baru tiap `SWARM_RAMP_DELAY_MS`; tiap chat = `chat-session.prepare()` (contact + topic via open-api, guest identity dynamic `swarm-guest-<runId***REDACTED***<idx>`) → join room → kirim pesan pertama.
2. Pesan berikutnya per chat di-stagger (mis. tiap 3–5 dtk + jitter) supaya traffic realistis, bukan burst seragam.
3. **Isi pesan** = sample asli dari dump prod: acak dari `k6/swarm/fixtures/message-pool.json` (`guest_inbound`, 60 pesan; sudah tersedia — di-extract 2026-11-26 dari `satuinbox_conversation.messages`, tersanitasi: nomor→`<nomor>`, email→`<email>`, nama→`<nama>`). Prefiks tracking `[swarm-<runId***REDACTED***<chatId***REDACTED***<msgN>]` ditambahkan saat runtime.
4. Smoke test lokal: `SWARM_AGENT_COUNT=1 SWARM_CHATS_PER_AGENT=2 SWARM_MSG_PER_CHAT=2 BASE_URL=... node k6/swarm/agent-swarm.js` — expect 2 chat tercatat di monitor.
5. Commit.

### Task 4: Agent traffic + balasan (10 × 50)

**Objective:** 10 sesi agent membalas chat di scope mereka; guest monitor mencatat balasan masuk per chat.

**Files:**
- Modify: `k6/swarm/agent-swarm.js` (agent loop)
- Modify: `k6/swarm/lib/chat-monitor.js` (recordReply dari sisi guest)

**Steps:**
1. Tiap agent login + connect socket `/conversations` (pola `storm-reproducer.js`), tunggu chat masuk di scope (natural distribution dari platform).
2. `SWARM_REPLY_MODE=natural`: agent membalas chat yang muncul di inbox-nya sampai ~50 chat masing-masing (cap; kalau distribusi tidak rata, report menunjukkan skew — itu memang hasil pantauan yang diinginkan, bukan error). **Isi balasan** = acak dari `k6/swarm/fixtures/message-pool.json` (`agent_outbound`, 30 balasan asli dump prod) + prefiks tracking.
3. `SWARM_REPLY_MODE=scripted`: balas per conversation ID via API (untuk run yang tidak peduli distribusi).
4. Guest side: `chat-monitor.recordReply(chatId, ts)` saat event balasan diterima di room chat tersebut.
5. Smoke 2×2 lalu commit.

### Task 5: Report + verifikasi "setiap chat terpantau"

**Objective:** Deliverable utama — bukti balasan setiap chat terpantau, dalam report.

**Files:**
- Create: `k6/swarm/lib/swarm-report.js` (adaptasi `k6/report-generator.js`)
- Modify: `k6/swarm/agent-swarm.js` (final summary + exit code)

**Steps:**
1. Report per chat: `{chatId, agentSlot?, sent, delivered, replyReceived, firstReplyLatencyMs, timeline[]}` + aggregate: total 500, delivery rate, reply rate, latency p50/p95/max, distribusi chat per agent.
2. Verifikasi "pantau balasan setiap chat": exit code non-zero bila ada chat dengan `replyReceived=false` (dengan daftar chatId yang miss) — ini definisi "balasan setiap chat yg dikirim harus sampai".
3. Output: `reports/swarm-report-<runId>.json` + HTML (reuse generator).
4. Commit.

### Task 6: Run skala penuh 10×50 + dokumentasi

**Objective:** Run 500 chat terbukti stabil, cara pakai terdokumentasi.

**Steps:**
1. Full run: `SWARM_AGENT_COUNT=10 SWARM_CHATS_PER_AGENT=50 ... node k6/swarm/agent-swarm.js` — verifikasi report: 500 chat, semua reply terpantau (atau miss tercatat jujur).
2. Ulangi 2× untuk cek stabilitas; catat skew distribusi per agent sebagai hasil pengamatan.
3. Dokumentasi: section "Agent Swarm" di `AGENTS.md` repo + README `k6/swarm/`.
4. Commit.

## Tests / validation

- Unit: mocha colocated `k6/swarm/test/*.spec.js` (monitor logic, provisioning resolver, report aggregation) — `npm run test`.
- Smoke: 2 agent × 2 chat end-to-end ke dev sebelum skala penuh.
- Akhir: full run 10×50, report menunjukkan **500 chat terpantau, reply rate terukur per chat**, miss terdaftar eksplisit.

## Estimasi (jam kerja agent)

| Task | Estimasi |
|---|---|
| 1. Per-chat session + monitor | 2–3 jam |
| 2. Provisioning 10 agent dynamic | 1–2 jam |
| 3. Guest swarm 500 chat + ramp | 2–3 jam |
| 4. Agent traffic + balasan | 2–3 jam |
| 5. Report + verifikasi per chat | 1–2 jam |
| 6. Full run + dokumentasi | 1 jam |
| **Total** | **9–14 jam** |

## Risks & tradeoffs

- **Distribusi alami bisa tidak rata** (beberapa agent kebagian ≠50 chat). Sesuai keputusan ("pantau aja"), skew BUKAN error — dicatat di report. `SWARM_REPLY_MODE=scripted` tersedia kalau mau balasan merata tanpa peduli distribusi.
- **Reply bisa tidak muncul tanpa assignment** kalau platform butuh agent ter-assign untuk membalas. Kalau `natural` yield reply rate rendah, itu temuan nyata (bukan bug harness) — jalankan sekali dengan `scripted` sebagai pembanding untuk memisahkan "distribusi" dari "delivery".
- **Beban dev env:** 500 chat × 5 pesan = ~2500 inbound + ~500 reply dalam beberapa menit. Ramp default 25 chat/detik batch-wise menjaga tetap terkendali; jangan naikkan step tanpa perlu.
- **Widget open-api butuh `SIGNATURE_KEY`** (x-signature-key) valid untuk tenant target — sama seperti `k6/widget-socket-load.js`; kalau key tidak tersedia, run berhenti di prepare (fail-fast, jangan set `SOCKET_AUTH_MODE=none` diam-diam).
- **Data test:** semua identitas membawa `runId` (`swarm-guest-<runId***REDACTED****`, `swarmagent-<runId***REDACTED****`, topic `swarm-*`) untuk cleanup manual.
