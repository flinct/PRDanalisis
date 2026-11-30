# Review Ulang — Regression Safety, v2.8.3 Planning & 10 OP Task Relevance (Lincah)

> **Parent:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0) + `section-breakdown/s1-s10`
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Fokus review (user):** (1) impact ke existing feature — jangan break; (2) existing harus tetap jalan as-is, kalau harus berubah → kenapa + impact; (3) planning ke **v2.8.3** fokus **WA Group, Notification, Advance Export**; (4) validasi 10 OP task Lincah (1A-10A).
> **Data source:** OpenProject prod-2.8.3 (version id 89, 85 WP, MCP-verified 2026-10-14) + 10 breakdown code-verified.

---

## 0. Ringkasan eksekutif

1. **10 OP task Lincah = 1A-10A** (berbasis assessment **v1.0**, semua status `New`). **PDF Lincah V2 (yang di-breakdown §1-§10) lebih besar & beda struktur** — 5 dari 10 OP task **under-scoped vs V2**, 2 sudah kadaluarsa (done/reuse), 3 masih relevan apa adanya. Detail §3.
2. **Regression risk ke existing = RENDAH untuk mayoritas, TINGGI untuk 3 titik** (dedup ticket, webhook payload, broadcast enum). Yang harus berubah dari existing: `ensureNoActiveTicket` (dedup), `BroadcastPlatformEnum`, webhook payload shape. Semua **additive-safe jika dirancang benar**. Detail §2.
3. **v2.8.3 realistis:** fokus user (WA Group, Notification, Advance Export) **sebagian sudah jalan/selesai** di 2.8.1-2.8.2 — v2.8.3 = **lanjutan + Lincah foundation**, bukan dari nol. Detail §4.

---

## 1. Fokus #1+#2 — Regression Safety: Impact ke Existing Feature

Prinsip user: **existing harus tetap jalan as-is. Kalau harus berubah → justifikasi + impact.**

### 1.1 Peta: existing feature yang DISENTUH tiap gap

| Existing feature | Disentuh oleh | Harus berubah? | Impact jika berubah | Mitigasi (zero-break) |
|---|---|---|---|---|
| **Ticket create (`createTicket`)** | §1 dedup per-AWB, §4 Custom Properties | **YA** — `ensureNoActiveTicket(conversationId)` perlu jalur dedup-by-AWB tambahan | Dedup existing (1 conv=1 open ticket) untuk alur UI **tak boleh berubah**. Kalau logic di-overwrite → ticket UI bisa ter-block salah | **Additive:** tambah dedup-by-external_case_id sebagai **cabang terpisah** (hanya aktif saat request bawa external_case_id). Alur UI (conversationId) tetap persis. Guard: `if externalCaseId → dedup AWB; else → existing conversationId path` |
| **Ticket schema** | §1/§4 `external_case_id` + `properties` | **YA** — tambah field | Tambah field optional = **non-breaking** (existing doc tanpa field tetap valid) | Field `required:false`. Tidak sentuh field existing (status/customAttributes/relationLabels) |
| **`customAttributes` (editable)** | §4.2 Custom Properties read-only | **TIDAK** — Custom Properties = array BARU `properties`, terpisah | Kalau reuse `customAttributes`+enforce isReadonly (Opsi B) → **risk**: agent existing yang edit customAttributes bisa ke-block kalau guard salah | **Pilih Opsi A** (array `properties` terpisah). `customAttributes` existing **0 perubahan behavior** → agent tetap edit as-is |
| **Ticket webhook payload** | §5.1 Custom Properties + §5.2 incoming fields | **YA** — extend payload | Consumer webhook existing (kalau ada) bisa break kalau field dihapus/diubah tipe | **Add-only:** tambah field baru (`properties`, `conversation_id`, `sender`), **jangan ubah/hapus** field existing. Versioning payload |
| **Broadcast (`BroadcastPlatformEnum`)** | §7.2 WA Group, §7.3 Email | **YA** — tambah enum value | Broadcast WA existing (whatsapp_web/api) **tak boleh berubah** behavior. Enum tambah value = non-breaking | Tambah `WHATSAPP_GROUP`/`EMAIL` sebagai value baru. Routing: `switch(channel)` — existing WA path tak tersentuh. `AudienceValidator` → **conditional per channel** (WA number untuk WA, group-id untuk group, email untuk email) |
| **`AudienceValidator`** | §7.2/7.3 | **YA** — jadi conditional | Kalau validator diganti global → broadcast WA existing bisa reject nomor valid | **Strategy pattern:** validator per channel. WA channel → WhatsAppNumberValidator (as-is). Baru hanya untuk channel baru |
| **Broadcast status/retry internal** | §7.7 expose Open API | **TIDAK** — hanya tambah endpoint baca | Expose GET endpoint = read-only, **0 impact** ke delivery/retry existing | Endpoint baru `GET /:id/status`, `POST /:id/retry` — reuse data existing, tak ubah processor |
| **Contact (`client-contact`)** | §2.1 external search | **YA** — tambah field + index | Search existing (name/phone/email) **tak boleh berubah**. Tambah external fields + index = additive | `$or` filter tambah clause (external refs), existing clause tetap. Index baru, tak drop existing |
| **`sessionDetails` (group custom attr)** | §2.3 semantics + Open API | **TIDAK** (CRUD existing) — hanya tambah Open API exposure + konvensi field | CRUD + FE UI existing **0 perubahan** | Tambah Open API read endpoint. Konvensi field external-ref = data convention, bukan schema change |
| **Ticket list/discovery** | §2.4 entity discovery | **YA** — tambah filter + (mungkin) field | Filter existing (relationLabelKey/search/status) **tak boleh berubah**. Tambah contactId/external filter = additive | Filter baru optional. Ticket `contactId`/entity-key field optional. Existing query tak tersentuh |
| **Bulk ops (snooze/tags/resolve/reply)** | §6.1 bulk field-update | **TIDAK** — bulk-update = operasi BARU | Existing bulk ops diskret **0 perubahan** | Endpoint `POST /bulk-update` baru. Reuse bulk-job infra (shared, read-only reuse) |
| **Team Inbox change** | §8 | **TIDAK** — `PATCH /:id/team` as-is | 0 perubahan | Reuse |
| **Incoming message pipeline (`MESSAGE_INBOUND`)** | §5.2 payload | **YA** — extend payload | Pipeline existing (inbound realtime) **tak boleh ter-block/degradasi** (zero-tolerance perf) | Payload builder tambah field dari data yang **sudah tersedia** di dto (conversation_id, sender) — tak tambah query. Kalau butuh enrich → async, jangan di hot path |

### 1.2 Kesimpulan regression

- **TIDAK break (additive murni):** §2.3 group attr, §6.1 bulk update, §7.7/7.8 expose, §8 team inbox, §2.4 filter. Semua = tambah endpoint/field/value baru, 0 ubah behavior existing.
- **HARUS berubah tapi additive-safe (3 titik kritis):**
  1. **Ticket dedup** (`ensureNoActiveTicket`) → tambah cabang dedup-by-AWB, **jaga cabang conversationId existing utuh**.
  2. **Broadcast channel** (`BroadcastPlatformEnum` + `AudienceValidator`) → tambah value + validator conditional per channel, **WA path utuh**.
  3. **Webhook payload** → add-only field, **jangan ubah/hapus existing**, versioning.
- **Aturan keras zero-break:** (a) semua field baru `optional/required:false`, (b) enum tambah value jangan ubah existing, (c) validator/logic baru di **cabang terpisah** (conditional), bukan overwrite, (d) webhook add-only + versioned, (e) incoming pipeline tak tambah query di hot path (zero-tolerance perf).

### 1.3 Regression test scope wajib (pre-deploy tiap gap)
Ticket create via UI (dedup conv masih jalan), broadcast WA web/api (kirim normal), webhook consumer existing (payload lama tetap ada), contact search existing (name/phone/email), customAttributes edit by agent, inbound realtime semua channel (perf tak degradasi), bulk ops existing.

---

## 2. Fokus #4 — Review Ulang 10 OP Task Lincah (1A-10A) vs PDF V2

**Temuan kunci:** 10 OP task (WP 4440-4459) = turunan assessment **v1.0** (1A-10A). PDF **Lincah V2** (yang di-breakdown §1-§10) **merestruktur + memperbesar scope**. Tiap OP task divalidasi: masih relevan apa adanya? under-scoped? kadaluarsa?

| OP WP | Task (v1.0) | Map ke V2 | Relevansi | Verdict |
|---|---|---|---|---|
| 4440 | 1A Ticket Grouping by Custom Attribute | §6.3 (P1) | ⚠️ **Under-scoped** — V2 minta grouping by Custom Properties (client/store/partner/awb/workflow), bukan cuma relation-label. Masih P1 | **REVISE scope** (by Custom Prop, dep §4.2A) |
| 4441 | 2A Link Chat to Ticket via Open API | §3/§2.4-adjacent | ⚠️ **Partially obsolete** — V2 §2.4 minta **entity-based discovery tanpa manual link** ("tidak mengharuskan API manual link"). Explicit link = P1 fallback saja | **DEMOTE** ke P1 (V2 pakai entity discovery, bukan manual link) |
| 4442 | 3A Bulk Ticket Update | §6.1 (P0) | ✅ **Relevan + naik** — V2 §6.1 P0 + tambah "Select All Matching Filter". v1.0 batasi same-type | **KEEP + EXPAND** (Select All Matching Filter, P0) |
| 4443 | 4A Broadcast Create via Open API + Attachment | §7.1+§7.5 | ⚠️ **Partially done** — broadcast create ✅ existing; attachment = gap (§7.5). Scope sempit | **REVISE** → fokus attachment saja (create sudah ada) |
| 4444 | 5A Create Broadcast via Deep Link | §7.8 | ✅ **Relevan** — V2 §7.8 P0 (GET /:id detail deep link). v1.0 bilang "covered by 4A" (salah) | **KEEP** (GET /:id endpoint, P0) |
| 4445 | 6A Broadcast Channel Expansion + Attachment | §7.2+§7.3 | 🔴 **UNDER-SCOPED BERAT** — v1.0 anggap "enum + flow" (2d dev). V2 = **WA Group + Email = 2 greenfield P0** (~11-15d). Email di v1.0 = P2 deferred, V2 = P0 | **SPLIT jadi 2 task** (WA Group P0 + Email P0), effort naik 5-7× |
| 4446 | 7A Broadcast Status/History/Retry | §7.7 | ✅ **Relevan** — expose internal (GET /:id/status, POST /:id/retry). Akurat | **KEEP** (P0) |
| 4455 | 8A Ticket Webhook Enhancement + Two-Way Sync | §5.1+§5.4 | ⚠️ **Under-scoped** — V2 tambah §5.2 incoming conversation webhook (conversation_id/sender/attachment) + retry 8/24h | **EXPAND** (+incoming payload §5.2) |
| 4458 | 9A Update Team Inbox via Open API | §8 | ✅ **Done/reuse** — `PATCH /:id/team` sudah ada. v1.0 "no work needed" | **CLOSE / verify-only** (sudah ada) |
| 4459 | 10A Integration Identifiers Documentation | §1 | ⚠️ **Obsolete framing** — v1.0 "docs only (seller_id/awb = custom attr)". V2 §1/§4.2A = `external_case_id`/awb jadi **Custom Properties read-only field nyata** (bukan docs) | **REPLACE** → implementasi Custom Properties model, bukan dokumentasi |

### 2.1 Yang HILANG dari 10 OP task (ada di V2, tak ada OP task)
V2 menambah scope yang **belum ada task OP-nya sama sekali:**
- **§2.1 Contact search by external refs** (P0) — tak ada task.
- **§2.3 WA Group Custom Attributes** (P0) — tak ada task (walau fondasi `sessionDetails` ada).
- **§2.4 Entity-Based Discovery** (P0) — tak ada task (padahal bottleneck utama).
- **§4.2A Custom Properties read-only model** (P0) — 4459 cuma "docs", bukan implementasi.
- **§5.2 Incoming Conversation Webhook** (P0) — terselip di 8A, kurang eksplisit.

### 2.2 Ringkasan verdict 10 task
> **⚠️ UPDATE 2026-10-26 — verdict di bawah ini SEBAGIAN SUPERSEDED. Lihat `dependency-map-13-wp.md` + `s4-*` untuk status final:**
> - **5A (4444) → REJECTED** (merge ke 7A), bukan KEEP. Deep-link diserap `GET /:id` 7A, 0 endpoint baru.
> - **Custom Properties read-only (§4.2A) → Opsi B** (reuse `customAttributes.isReadonly` + fix bug casing), BUKAN Opsi A (array `properties` terpisah). WP 4862 = bug-fix kecil, bukan "Custom Properties model baru / fondasi".
> - **Fondasi = 13A** (contact metadata multiple + search), bukan Custom Properties. 11A hanya memblokir 3A.
> - 7A (4446) scope menyusut jadi expose-only (retry/cancel drop).

- ✅ **KEEP apa adanya (2, 5A dicoret):** 4442 (3A Bulk, +expand), 4446 (7A — kini expose-only). ~~4444 (5A Deep Link)~~ → **Rejected**.
- ⚠️ **REVISE/EXPAND (4):** 4440 (grouping by Custom Prop), 4443 (attachment-only), 4455 (8A +incoming webhook), 4445 (**split WA Group + Email, effort naik besar**).
- 🔽 **DEMOTE/CLOSE (3):** 4441 (2A → P1, V2 pakai entity discovery), 4458 (9A → close, sudah ada), 4459 (10A → replace jadi Custom Properties impl).
- ➕ **TAMBAH 4 task baru (P0, tak ada di OP):** Contact external search (§2.1), Group Custom Attr Open API (§2.3), Entity Discovery (§2.4), ~~Custom Properties read-only model (§4.2A)~~ → **DIKOREKSI: bukan model baru, hanya bug-fix read-only existing (Opsi B)**.

---

## 3. Fokus #3 — Planning v2.8.3 (WA Group, Notification, Advance Export)

### 3.1 Status existing fokus area (OP prod-2.8.3, verified)

| Fokus | WP existing | Status | Catatan |
|---|---|---|---|
| **WA Group** | WA Group Mention (2.8.2) | ✅ **complete** | mention + @All sudah ship 2.8.2 |
| | Conversation group type (2.8.2) | ✅ complete | group conversation infra ada |
| | 4557 Conversation-whatsapp group | Bug/Confirmed | issue aktif grup |
| | 4128 group chat message issue | — | bug grup |
| **Notification** | 2697 Notification Service Improvement | 🔄 **In progress** | lanjutan 2.8.1 |
| **Advance Export** | 2909 Advanced Offline Export (Epic) | ⏸️ On hold | |
| | 3189-3192 Phase A-D advance export | ⏸️ **On hold** | row-level + column registry + broadcast export + SAP preset |
| **Lincah** | 4440-4459 (1A-10A) | 🆕 **New** (semua) | belum mulai |

### 3.2 Insight planning

1. **WA Group & Advance Export BUKAN dari nol** — WA Group Mention + group type **sudah selesai** 2.8.2; Advance Export sudah ter-breakdown Phase A-D (on hold, tinggal resume). Notification in-progress. **v2.8.3 = lanjutan, bukan greenfield.**
2. **Lincah V2 beririsan dengan 3 fokus:**
   - **WA Group** ↔ Lincah §7.2 WA Group Broadcast + §2.3 Group Custom Attributes (pakai group infra yang sudah ada).
   - **Advance Export** ↔ Lincah §7.3 Email Broadcast report + §6 bulk. Phase C (broadcast export) langsung relevan.
   - **Notification** ↔ Lincah §5 webhook (incoming message → Lincah). Notification service improvement bisa cover §5.2.
3. **Kesempatan konsolidasi:** jangan treat Lincah terpisah dari 3 fokus. WA Group Broadcast (Lincah §7.2) = **extend** group infra 2.8.2. Advance Export Phase C = **overlap** Lincah broadcast export.

### 3.3 Rekomendasi v2.8.3 scope (realistis, 2 dev + 1 QA)

Prioritas dengan prinsip **regression-safe + fokus user + Lincah foundation:**

**v2.8.3 (fokus utama user):**
1. **Notification Service Improvement** (2697, lanjut in-progress) — selesaikan.
2. **Advance Export resume** (3189-3192 Phase A-D keluar on-hold) — tapi besar; realistis Phase A-B dulu.
3. **WA Group polish** (4557/4128 bug fix) + **WA Group Broadcast foundation** (Lincah §7.2) kalau kapasitas sisa.

**Lincah foundation (sisipkan ke v2.8.3 jika kapasitas, atau v2.8.4):**
- **Custom Properties read-only model (§4.2A)** = fondasi SEMUA Lincah. **Harus duluan.** Ini pengganti task 4459 (bukan docs).
- WA Group Broadcast (§7.2) = overlap WA Group fokus.
- Incoming webhook §5.2 = overlap Notification fokus.

**Realistis:** v2.8.3 TIDAK muat semua Lincah V2. Fokus user (notification + export + WA group polish) + **1-2 Lincah foundation** (Custom Properties + WA Group Broadcast). Sisa Lincah (entity discovery, email broadcast, bulk update) → v2.8.4+.

### 3.4 Timeline realistis
- Lincah V2 penuh = ~7-10 release cycle (§9 breakdown). **Tidak feasible di v2.8.3 tunggal.**
- v2.8.3 = ambil **irisan fokus user × Lincah foundation** yang regression-safe:
  - Notification (in-progress) + Advance Export Phase A-B + WA Group bug fix + Custom Properties model (§4.2A) + WA Group Broadcast (§7.2, overlap).
- Email Broadcast (§7.3, greenfield terberat) + Entity Discovery (§2.4, bottleneck) = v2.8.4 (butuh spike + tak overlap fokus 2.8.3).

---

## 4. Open Questions (untuk PM/Eng Lead)

| OQ | Pertanyaan |
|---|---|
| OQ-R1 | v2.8.3: Lincah foundation masuk (Custom Properties §4.2A + WA Group Broadcast §7.2) atau v2.8.3 murni fokus user (notification+export+WA polish), Lincah geser v2.8.4? |
| OQ-R2 | 10 OP task 1A-10A: re-scope ke struktur V2 (tutup 4458, replace 4459, split 4445, +4 task baru) atau pertahankan + patch deskripsi? |
| OQ-R3 | Advance Export: resume full Phase A-D atau A-B dulu di 2.8.3? (Phase C broadcast export overlap Lincah §7.3) |
| OQ-R4 | Dedup ticket per-AWB: konfirmasi additive branch (jaga conversationId path) acceptable, bukan refactor dedup existing? |
| OQ-R5 | Email Broadcast P0 (keputusan sebelumnya) — tetap P0 tapi geser v2.8.4 (greenfield terberat, tak overlap fokus 2.8.3)? |

---

## 5. Aksi yang disarankan (jika disetujui)

1. **Update 10 OP task** per verdict §2.2 (close 4458, replace 4459, split 4445, expand 4442/4455, revise 4440/4443, demote 4441; +4 task baru P0).
2. **v2.8.3 scope lock** per §3.3 (notification + export A-B + WA group bug + Custom Properties foundation).
3. **Regression guard checklist** (§1.3) masuk setiap PRD/task Lincah sebagai acceptance.
4. Custom Properties read-only model (§4.2A) = **task pertama** Lincah (fondasi + pengganti 4459).

---

## 6. Files Referenced

| Source | Checked |
|---|---|
| OpenProject prod-2.8.3 (version 89, MCP) | 85 WP; 10 Lincah task 4440-4459 (all New); export 3189-3192 (on hold); notification 2697 (in progress); WA group 4557 (bug) |
| `section-breakdown/s1-s10` | gap per section, code-verified BE master |
| BE `createTicket`/`ensureNoActiveTicket`, `BroadcastPlatformEnum`, `AudienceValidator`, webhook builders, `sessionDetails`, `client-contact buildSearchFilter` | regression impact map §1.1 |
