# Assessment Report — Competitor Release Scan (Qontak / Qiscus / Barantum)

> **Version:** 1.0
> **Date:** 2026-10-20
> **Analyst:** Dany Christian (PM/Analyst) · Engineering Lead: Naftal Yunior
> **Type:** Competitive intelligence / discovery scan (NOT a PRD — demand screen applied)
> **Lane:** Pre–Phase 0. Each item carries a change-class + demand level. No PRD drafted without confirmation.
> **Decision enum per item:** PROCEED / PROCEED_WITH_CAUTION / REVISE_PRD / SPLIT_FEATURE / HOLD_FEATURE

---

## 0. Executive summary

Tujuh rilis kompetitor (Sep–Okt 2026) dipetakan ke posisi SatuInbox. Pola besar: **kompetitor bergerak ke "sistem eksternal & AI mengoperasikan inbox"** (API-first + MCP), dan **ke friksi-rendah handoff/collaboration** (WA→Live Chat, @mention jadi follower, lock chat).

| # | Rilis | Vendor | Change class | Demand | SatuInbox sekarang | Decision |
|---|---|---|---|---|---|---|
| 1 | Email Campaign API (7 endpoint) | Qontak | ADDITIVE | L2 | Hanya Transcript email; no campaign API | HOLD_FEATURE |
| 2 | Helpdesk MCP Server (35 tools) | Qiscus | NEW_CAPABILITY | L2→L3 watch | Open API ada; no MCP/AI layer | PROCEED_WITH_CAUTION (spike) |
| 3 | Setting Lock Chat | Barantum | BEHAVIOR_CHANGE | L2 | No take-over gate; participants model ada | HOLD_FEATURE |
| 4 | Handoff WA → Live Chat | Qiscus | NEW_CAPABILITY | L1 | Tidak ada | HOLD_FEATURE |
| 5 | @mention ticket → follower+access+webhook | Qiscus | ADDITIVE | L3 | Ticket Room `@` ada (max 20), tapi **tanpa** follower/grant/webhook | PROCEED_WITH_CAUTION |
| 6 | Qiscus Shop MCP (order ops) | Qiscus | — | L0 | Out-of-domain (commerce) | HOLD_FEATURE (monitor) |
| 7 | Qiscus Shop + Doku 17 channel | Qiscus | — | L0 | Out-of-domain (payments) | HOLD_FEATURE (monitor) |

> Demand screen (`change-management.md`): mayoritas = L0–L2 ("competitor has it"). Hanya **#5** punya sinyal L3 karena SatuInbox sudah punya fondasi mention (gap sempit, nyata). **#2 (MCP)** adalah pergeseran kategori strategis → layak spike, bukan PRD langsung.

---

## 1. Qontak — Email Campaign API (7 endpoint)

**Sumber (verified):** qontak.com release note, 24 Sep 2026.
**Isi:** 7 endpoint via Mekari API Gateway — **bulk send**, **direct send** (alamat tak perlu jadi kontak), **test send** (tak potong kuota), **list campaigns**, **campaign detail**, **delivery logs**, **direct send status** (delivered/opened/bounced). Template & recipient list tetap dibuat di web app. Tarif **Rp21/email**, kuota default **4.000/hari**, **10.000/bulan**.

| Dimensi | Evidence | Inference |
|---|---|---|
| Behavior | Trigger email dari sistem eksternal tanpa buka dashboard | Event-driven transactional email (order paid, invoice due, win-back) |
| SatuInbox saat ini | `PRD/Transcript email/` + Open API conversation/ticket/broadcast | Punya email *transcript*, **tidak** punya email *campaign* channel |
| Gap | Channel email keluar + billing per-email + kuota + delivery status | Butuh produk email baru, bukan patch |

- **Change class:** ADDITIVE_CHANGE (jika email jadi channel baru) → sebenarnya **NEW_CAPABILITY**.
- **Demand:** L2 — belum ada bukti tenant SatuInbox minta email campaign. SatuInbox = WhatsApp-first.
- **Risk:** masuk ke lini produk email marketing (deliverability, bounce, spam reputation, billing engine) = berat, jauh dari core.
- **Decision: HOLD_FEATURE.** Catat sebagai open question roadmap. Jangan draft PRD tanpa demand L3+ dari sales/tenant.
- **Jika diputuskan maju — yang perlu disiapkan:** channel email (SMTP/ESP), template & recipient list manager, outbound queue + rate limit, billing per-email (zero-tolerance perf: isolasi dari conversation service), delivery/bounce webhook, kuota harian/bulanan per tenant.

---

## 2. Qiscus — Helpdesk MCP Server (35 tools)

**Sumber (verified):** documentation.qiscus.com/helpdesk/mcp-server.
**Isi:** MCP server per-workspace; AI client (ChatGPT/Claude/Claude Code) operasikan Helpdesk via natural language. **35 tools** dengan 4 grup izin: **Read-only**, **Internal write**, **Customer-facing write**, **Destructive**. Koneksi terikat login individual (bukan shared token) → ikut RBAC/division/visibility user. Semua aksi tercatat di Ticket Log + audit trail. Admin bisa set read-only mode + pilih role yang boleh connect. Auth via OAuth (consent screen).

| Dimensi | Evidence | Inference |
|---|---|---|
| Kategori | Bukan fitur, tapi **layer operasi baru** (AI mengemudikan inbox) | Pergeseran strategis, bukan sekadar feature parity |
| SatuInbox fondasi | Open API conversation/ticket/broadcast sudah ada | ~50% permukaan tool sudah ada sbg REST; MCP = pembungkus + auth per-user + permission tiers + audit |
| RBAC kritis | Qiscus ikat MCP ke login individual | SatuInbox RBAC (Agent/Supervisor/Admin/SuperAdmin) harus jadi batas MCP, bukan bypass |

- **Change class:** NEW_CAPABILITY. **Impact analysis wajib** (RBAC, api_contract, notification, audit) per profil governance.
- **Demand:** L2 sekarang, berpotensi **L3** cepat (tren industri MCP, dua kompetitor rilis dalam sebulan: Helpdesk + Shop).
- **Risk utama (zero-tolerance perf + keamanan):**
  - Destructive/customer-facing write via AI = blast radius besar → wajib permission tiers + konfirmasi + default read-only.
  - Audit trail wajib (siapa, AI client apa, tool, hasil).
  - MCP TIDAK boleh jadi jalur bypass RBAC — harus pakai identitas user, bukan service token.
- **Decision: PROCEED_WITH_CAUTION → mulai dengan SPIKE, bukan PRD penuh.**
- **Yang perlu disiapkan (jika maju):**
  1. Inventaris Open API existing → petakan ke kandidat tool (read vs write vs destructive).
  2. Desain permission-tier + per-workspace enable + per-role allow-connect.
  3. OAuth per-user (reuse auth existing; NextAuth/JWT BE sudah ada) + consent screen.
  4. Audit log tool-call (reuse Ticket Log / activity log existing).
  5. Default **read-only** rollout; write tiers opt-in admin.
  - **Non-bypassable:** jika lanjut ke behavior → Phase 0 brief + Gate A dulu; impact analysis shared (RBAC/api_contract/audit).

---

## 3. Barantum — Setting Lock Chat

**Sumber:** support.barantum.com (release page diblok proxy; ringkasan dari intake user 6 Okt).
**Isi:** Agen yang **tidak ditugaskan** pada room tidak bisa membalas sebelum **mengambil alih** percakapan + **memberi alasan**. Status percakapan dibedakan: **Milikmu / Tim Support / Terbuka / Terkunci**.

| Dimensi | Evidence | Inference |
|---|---|---|
| Behavior | Reply-gate untuk non-assignee + mandatory reason | Guardrail anti-tabrakan multi-agent |
| SatuInbox saat ini | `participants` = assignee; multi-handler sync regression-sensitive | Tidak ada reply-gate; siapa pun dalam scope bisa reply |
| Overlap | Mirip arah Collaborator role (belum developed) + "Assign to Me" | Sebagian bisa diturunkan dari primitif existing |

- **Change class:** BEHAVIOR_CHANGE pada assignment/reply flow — **regression-sensitive** (assignment + multi-handler sync ada di daftar sensitif global memory).
- **Demand:** L2.
- **Risk:** mengubah siapa-boleh-reply menyentuh assignment lifecycle + RBAC + socket sync → blast radius besar; interaksi dengan Collaborator role yang belum ada.
- **Decision: HOLD_FEATURE.** Masuk antrean bersama desain Collaborator role (jangan desain lock chat terpisah dari collaborator — risiko dua state machine tabrakan).
- **Jika maju — yang perlu disiapkan:** state percakapan eksplisit (owned/team/open/locked) dipetakan ke model `open`/`closed` + `participants` existing (jangan tambah status baru yang tabrakan), reply-gate di composer (FE) + enforcement BE, mandatory take-over reason (audit), socket update ke chat list. Impact analysis: assignment, state_machine, rbac, notification.

---

## 4. Qiscus — Handoff from WhatsApp to Live Chat (v4.3.0, 4 Okt 2026)

**Sumber (verified):** documentation.qiscus.com/omnichannel-chat/change-log — v4.3.0.
**Isi:** Agen/chatbot undang pelanggan pindah percakapan WA → halaman Live Chat di browser internal WA (tanpa install/login/form). Konteks pesan terakhir + assignment agen ikut pindah; kedua room tetap di inbox yang sama.

| Dimensi | Evidence | Inference |
|---|---|---|
| Behavior | Jembatan channel WA → Live Chat widget, carry context+assignment | Butuh channel Live Chat widget matang + session bridging |
| SatuInbox saat ini | Widget channel ada (topic classification confirmed); WA via Baileys | Tidak ada mekanisme handoff antar-channel |
| Prasyarat | Live Chat widget sbg channel target + identity continuity | Belum ada di PRD |

- **Change class:** NEW_CAPABILITY.
- **Demand:** L1 — niche; tidak ada bukti kebutuhan tenant.
- **Decision: HOLD_FEATURE (monitor).** Prasyarat (Live Chat widget matang + cross-channel session bridge) belum ada; ROI rendah vs kompleksitas.

---

## 5. Qiscus — @mention di Internal Note → follower + access-grant + webhook (Helpdesk v1.32.0, 8 Okt 2026)

**Sumber (verified):** documentation.qiscus.com/helpdesk/changelog — v1.32.0.
**Isi:** `@` di Internal Note memanggil rekan; rekan **otomatis jadi follower**, **dapat akses tiket** jika sebelumnya tidak punya (dicatat di Ticket Log), **1 notifikasi per note** (pop-up + bell + email default-on), picker dikelompokkan **On this ticket / Has access / No access yet**. Mention juga via **API + MCP**, data user diteruskan lewat **webhook**. Mention hanya di Internal Note; switch ke Reply → chip jadi plain text, no notify.

| Dimensi | Evidence | Inference |
|---|---|---|
| SatuInbox saat ini | Ticket Room v1.0: `@` mention di internal note **sudah ada**, max 20, mention-to-assign untuk non-participant | **Fondasi sudah ada** — gap sempit & nyata |
| Gap vs Qiscus | (a) auto-**follower**, (b) auto-**access grant** + Ticket Log entry, (c) picker **grouped by access**, (d) 1 notif/note dedup, (e) email notif default-on, (f) expose via **API + MCP + webhook** | Enhancement, bukan fitur baru |

- **Change class:** ADDITIVE_CHANGE pada Ticket Room mention yang sudah ada.
- **Demand:** **L3** — satu-satunya item dengan fondasi existing + gap jelas + sejalan arah kolaborasi tiket. Nilai nyata: non-participant di-mention dapat akses tanpa langkah manual terpisah.
- **Risk:** sentuh RBAC (access-grant via mention) + notification dedup. Perlu impact analysis rbac + notification.
- **Decision: PROCEED_WITH_CAUTION.** Kandidat terkuat untuk masuk Phase 0 brief lebih dulu.
- **Yang perlu disiapkan:** semantik follower (model follower di ticket schema?), access-grant rule + Ticket Log entry, picker grouped (On this ticket / Has access / No access), notif dedup 1/note, email notif default-on + opt-out, ekspos ke Open API ticket (+ webhook payload mentioned-user). **Non-bypassable:** Phase 0 change-intake brief + Gate A sebelum patch PRD Ticket Room.

---

## 6 & 7. Qiscus Shop — MCP Server (v1.21.0) & Doku 17 channel (v1.20.0)

**Sumber (verified):** documentation.qiscus.com/qiscus-shop/changelog.
**Isi:** (6) AI baca stok/pesanan, buat pesanan, update fulfillment, cancel; default read-only, write admin-controlled, aksi berisiko butuh konfirmasi, log aktivitas 90 hari. (7) Doku: 17 kanal pembayaran + expiry 15 mnt–30 hari.

- **Domain:** commerce / payments = **di luar domain SatuInbox** (Conversation/Ticket/WA/Broadcast/Contact/Auth/Analytics).
- **Demand:** L0.
- **Decision: HOLD_FEATURE (monitor only).**
- **Sinyal strategis:** #6 memperkuat tren MCP (#2) — Qiscus merilis MCP di **dua** produk dalam sebulan. Perkuat argumen memprioritaskan spike MCP SatuInbox (#2).

---

## 8. Rekomendasi prioritas (urut nilai/effort)

1. **#5 @mention follower+access+webhook** — gap sempit di atas fondasi existing, demand L3. **Kandidat Phase 0 brief pertama.**
2. **#2 MCP Server** — SPIKE dulu (inventaris Open API → peta tool + permission tiers + audit). Tren kuat (diperkuat #6). Bukan PRD penuh dulu.
3. **#3 Lock Chat** — gabungkan ke desain Collaborator role (jangan terpisah). HOLD sampai Collaborator diprioritaskan.
4. **#1 Email Campaign API, #4 Handoff, #6/#7 Shop** — HOLD/monitor; tidak ada demand L3.

---

## 9. Open questions (untuk PM/Eng sebelum lanjut)

- (#2/#5) Apakah SatuInbox mau mengadopsi arah **MCP/AI-operate-inbox**? Jika ya, #5 + #2 bisa satu tema "AI & external automation".
- (#3) Collaborator role kapan diprioritaskan? Lock Chat bergantung padanya.
- (#1) Ada permintaan tenant nyata untuk email campaign, atau tetap WhatsApp-first?
- Semua item di atas: **tidak ada PRD/Phase 0 brief dibuat** dalam scan ini (demand screen L0–L3). Lanjut hanya atas konfirmasi.

---

### Evidence log
- Qontak release note 24 Sep 2026 — verified (full text cached).
- Qiscus Helpdesk MCP Server doc — verified.
- Qiscus Omnichannel change-log v4.3.0 — verified.
- Qiscus Helpdesk changelog v1.32.0 — verified.
- Qiscus Shop changelog — verified (search snippet).
- Barantum v7 Sep 2026 — release page 403 (proxy block); relied on user intake summary 6 Okt. **needs-validation** jika jadi diprioritaskan.
