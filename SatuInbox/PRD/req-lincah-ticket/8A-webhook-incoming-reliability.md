# PRD — 8A: Webhook Enhancement + Incoming Conversation Webhook + Reliability

| Field | Value |
|---|---|
| **WP** | 4455 (8A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-5a..5f)** |
| **Mode** | Full PRD (payload + new event + reliability) |
| **Iteration** | 1 (Core First Mile) |
| **AC Covered** | AC-22, AC-23, AC-24, AC-25, AC-26, AC-27, AC-28 |
| **Gap IDs** | G5-1, G5-2, G5-3, G5-4, G5-5, G5-6, G5-8 (s5-webhook-breakdown) |
| **Source** | PRD Lincah V2 §5.1/§5.2/§5.4, AC-22..AC-28; Assessment `section-breakdown/s5-webhook-breakdown.md` |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Koreksi dependency: butuh custom-attribute EXISTING masuk payload (bukan 11A read-only). |
| v1.1 | 2026-11-04 | Dany Christian | PRD self-contained: AC verbatim di-embed, FR→AC mapping, current-state file:line, Open Questions diangkat dari s5. Status → Draft (OQ belum lock). Dependency §4.2A untuk Custom Properties payload ditegaskan. |
| v1.2 | 2026-11-04 | Dany Christian | OQ-5e RESOLVED → loop guard via field `source` (`open_api`/`ui`/`system`, ADD-ONLY), bukan Lincah-dedup-event_id. Code-verified: payload wrapper tak punya `source`; `generateWebhookEventId` random tiap event (stabil hanya dalam retry) → tak bisa deteksi echo. FR-005 + AC. |
| v1.3 | 2026-11-04 | Dany Christian | OQ-5c RESOLVED → retry 8/24h: `BACKOFF_MS=[30s,2m,10m,30m,2h,6h,15h]` + `RETRY_COUNT=8`, per-event, **async queue** (migrasi dari synchronous loop; reuse `inbound-message.processor`+`INBOUND_WEBHOOK_CONFIG`). FR-004 + AC + R-003. Effort naik 6-8d (migrasi arsitektur delivery). Code-verified pola backoff existing. |

## 2. Overview
Lincah = automation engine. Harus diberi tahu setiap perubahan ticket DAN setiap kali seller/3PL membalas chat, untuk memutuskan next action. 8A = lengkapi payload webhook existing + webhook pesan masuk baru + hardening reliability.

## 3. Current State (code-verified v2.7.0 / branch `master` 2026-10-14)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| 4 ticket events | ✅ ADA | `ticket-service/.../webhook.service.ts:76-248` — `TICKET_CREATED`, `TICKET_UPDATED`, `TICKET_DELETED`, `MESSAGE_CREATED`; wrapper `wrapWebhookRequest` + `eventId` (`generateWebhookEventId`) + `occurredAt` |
| TICKET_CREATED payload | ✅ base + custom fields | `buildBaseTicketData` (id/stage/team/assigneeId/status snapshot) + `buildCustomFields` (`webhook.service.ts:690-710`, map `customAttributes`: title/value/type/isReadonly/attachment) |
| TICKET_UPDATED diff | 🟡 PARSIAL | `buildUpdateContextData` = hanya `prevStageId`/`prevStageName`/`prevStatus`/`statusReason` (`ticket.service.ts:1413-1416`). **Tak ada diff assignment/team/priority/tags/Custom Properties.** Current snapshot status/assignee/team ✅ |
| Custom Properties di payload | ❌ TIDAK ADA | model Custom Properties read-only belum ada (dep §4.2A / 11A). Payload hanya bawa `customAttributes` editable |
| Incoming `MESSAGE_INBOUND` | ✅ infra ADA | `conversation-service/.../inbound-webhook.service.ts:127` emit; signature SHA256 `generateWebhookSignatureSha256`, retry loop, delivery logs (`finalizeDelivered`/`finalizeFailed`), SSRF guard `isSafeWebhookUrl` |
| Incoming payload shape | ❌ KURANG FIELD | `buildPayload` (`inbound-webhook.service.ts:366-380`) = `{accountChannel{id,phoneNumber}, companyId, content, event, externalMessageId, internalMessageId, phone, timestamp}`. **Tidak ada `conversation_id`, sender identity (name/jid/group-participant), attachment references, channel type, broadcast/external metadata.** |
| Retry policy | 🔴 MISMATCH | `webhook.constant.ts:8-14` `RETRY_COUNT=3`, `DELAY_RETRY_MS=5000` (**fixed, bukan exponential**), **synchronous in-loop** (`sendWebhookWithRetry` for-loop). Window ~15s total vs PDF 8 attempt / 24 jam. **Pola target sudah ada**: `INBOUND_WEBHOOK_CONFIG.BACKOFF_MS=[1s,5s,30s,2m]` (`webhook.constant.ts:102`) + `inbound-message.processor` async re-queue+backoff+dead-letter → reuse & extend ke 8/24h async per-event |
| event_id stabil | ✅ ADA | `generateWebhookEventId` stabil per event (retry pakai id sama) |
| Delivery logs | ✅ ADA | `ticket_webhook_logs` (status/error/responseTime); inbound finalizeDelivered/Failed. **`RETRY_EXHAUSTED` status belum ada** — pakai `FAILED` |
| Reconciliation GET | ✅ ADA | `GET /open-api/ticket/:id` (`ticket.open.controller.ts`) |
| Loop guard | 🔴 field `source` belum ada | SatuInbox emit `TICKET_UPDATED` untuk SEMUA update termasuk dari Open API — payload wrapper `{data,eventId,eventType,occurredAt}` (`webhook.service.ts:613`) **tak punya `source`**. event_id = random tiap event (`generateWebhookEventId`, `webhook.utils.ts:68`) → stabil hanya dalam retry (payload dibuat sekali), **tak bisa deteksi echo** → butuh `source` (FR-005) |

**Dua jalur message webhook BERBEDA (PDF eksplisit, jangan digabung):** `MESSAGE_CREATED` (ticket room, §5.1) vs `MESSAGE_INBOUND` (chat inbox incl WA Group + Email, §5.2). Ticket webhook TIDAK mencakup incoming chat — keduanya wajib.

## 4. Scope
### A. Ticket webhook payload (§5.1, line 230-240)
TICKET_CREATED/UPDATED/MESSAGE_CREATED memuat: external references + SELURUH Custom Properties + Custom Attributes + visibility + attachment metadata. (Tanpa event type baru per property.)

### B. Incoming Conversation Webhook — CRITICAL (§5.2, line 242-258)
Event saat seller/3PL membalas via Chat Inbox (termasuk WA Group + Email). Payload minimum: `event_id`, `message_id`, `conversation_id`, channel, sender identity, content + attachment reference, timestamp, external/broadcast metadata.

### C. Reliability (§5.4, line 287-296)
`event_id` unik & konsisten saat retry; exponential backoff; delivery logs; baseline 8 attempt/24 jam; **loop guard via field `source`** (update dari Open API → `source:"open_api"` → Lincah skip, deterministik); GET Ticket API untuk reconciliation.

## 5. Functional Requirements

**FR-001 — Ticket payload lengkap (P0 · AC-22, AC-23).** TICKET_CREATED/UPDATED memuat external references + SELURUH Custom Properties (dep §4.2A/11A) + Custom Attributes + visibility + attachment metadata, dalam current snapshot. Tanpa event type baru per property.
**FR-002 — MESSAGE_CREATED lengkap (P0 · AC-24).** Reply 3PL/agent → MESSAGE_CREATED memuat ticket id, message id, actor, direction, visibility (internal note vs customer-facing), content, attachment metadata.
**FR-003 — Incoming conversation webhook (P0 · AC-25).** Seller/3PL balas via Chat Inbox (incl WA Group + Email) → `MESSAGE_INBOUND` payload minimum: `event_id`, `message_id`, `conversation_id`, channel type, sender identity (name/jid/group-participant), content + attachment references, timestamp, external/broadcast metadata.
**FR-004 — event_id idempotent + exponential backoff async (P0 · AC-26).** Retry pakai event_id sama; backoff **array eksplisit** `BACKOFF_MS=[30s,2m,10m,30m,2h,6h,15h]` + `RETRY_COUNT=8` (1 initial + 7 retry, total ~23h42m < 24h); **per-event** (tiap eventId schedule sendiri, no head-of-line blocking); **async queue** (BullMQ re-queue+backoff+dead-letter, migrasi dari synchronous loop existing). Reuse pola `inbound-message.processor` + `INBOUND_WEBHOOK_CONFIG.BACKOFF_MS`. Backoff = config (tunable).
**AC-FR-004a** — Given webhook gagal (5xx/timeout), When retry, Then pakai event_id sama + backoff sesuai array (30s→2m→...→15h), total ≤24 jam, 8 attempt.
**AC-FR-004b** — Given event A stuck retry, When event B dikirim, Then B tak tertahan A (per-event schedule, async).
**AC-FR-004c** — Given 8 attempt habis, When exhausted, Then status `RETRY_EXHAUSTED` + masuk dead-letter (recon via GET, FR-006).
**FR-005 — Loop guard via field `source` (P0 · AC-27).** Payload `TICKET_CREATED`/`TICKET_UPDATED` bawa field **`source`** (`open_api` | `ui` | `system`) — ADD-ONLY. Update dari Open API caller (`@ApiKeyAuth`) → `source: "open_api"`. Lincah skip automation trigger saat `source == "open_api"` (echo update sendiri) → loop guard **deterministik**. event_id tetap untuk retry-dedup (beda tujuan). Caller identity sudah di `request.user` (OQ-4e) → propagate ke webhook builder.
**AC-FR-005a** — Given Lincah update ticket via Open API, When SatuInbox emit TICKET_UPDATED balik, Then payload `source: "open_api"` → Lincah skip (tak loop).
**AC-FR-005b** — Given agent update via UI, When emit TICKET_UPDATED, Then `source: "ui"` → Lincah proses (perubahan nyata).
**AC-FR-005c** — Given retry webhook (gagal kirim), When dikirim ulang, Then `eventId` sama (retry-dedup, beda dari loop guard).
**FR-006 — Delivery log + RETRY_EXHAUSTED + reconciliation (P0 · AC-28).** Tiap delivery tercatat; status `RETRY_EXHAUSTED` saat retries habis; `GET /open-api/ticket/:id` untuk recon.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 4)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-22 | Create → TICKET_CREATED (id, status, external refs, Custom Properties) | FR-001 | 🟡 event ✅; external refs/Custom Properties dep §4.2A |
| AC-23 | Status/team/assignment/CustomProps/CustomAttr berubah → TICKET_UPDATED snapshot | FR-001 | 🟡 snapshot ✅; Custom Properties dep §4.2A |
| AC-24 | 3PL/agent reply → MESSAGE_CREATED (id, actor, visibility, content, attachment) | FR-002 | 🟢 verify visibility/direction |
| AC-25 | Seller reply via Email/personal WA/WA Group → Incoming Conversation Event (conv id, channel, sender, content) | FR-003 | 🔴 payload kurang conv_id/sender/attachment |
| AC-26 | Webhook timeout/5xx/duplicate/out-of-order → retry, event id konsisten, Lincah dedup | FR-004 | 🔴 retry 3x-fixed-sync → migrasi 8/24h backoff async per-event; event_id ✅ |
| AC-27 | Lincah update via API → terima TICKET_UPDATED balik, tak loop | FR-005 | 🔴 field `source` belum ada; loop guard = `source:"open_api"` → Lincah skip (deterministik) |
| AC-28 | Webhook gagal exhausted → delivery logs + reconciliation via GET | FR-006 | 🟢/🟡 logs+GET ✅; RETRY_EXHAUSTED status belum |

## 6. Non-Functional (zero-perf)
Incoming pipeline TIDAK boleh tambah query di hot path — isi field dari data yang sudah ada di dto; enrich berat lewat async.

## 7. Regression Safety
Tambah field = ADD-ONLY, jangan ubah/hapus field existing (consumer webhook tak boleh break). Versioning payload. Field `source` (FR-005) = ADD-ONLY di payload wrapper — konsumen existing abaikan field baru, tak break.

## 8. Dependencies & Risks
- **Butuh custom-attribute EXISTING** masuk payload (DIKOREKSI: bukan "11A" — custom attribute sudah dipakai prod; tak perlu read-only fix 11A untuk masuk payload).
- **Depends §4.2A / 11A (4862)** untuk payload **Custom Properties read-only** (FR-001 AC-22/23): tak bisa kirim Custom Properties di webhook sebelum modelnya ada. Urutan: 11A → 8A payload extend.
- **Depends §7 (broadcast props)** untuk korelasi broadcast→reply di incoming payload (FR-003 external/broadcast metadata, G5-4).
- R-001: consumer existing break jika field diubah → ADD-ONLY + versioning.
- R-002: perf hot path incoming → async enrich.
- R-003: **migrasi ticket webhook synchronous loop → async queue (BullMQ)** = perubahan arsitektur delivery (bukan cuma ganti angka). Reuse pola `inbound-message.processor` (re-queue+backoff+dead-letter). Test: retry schedule per-event, dead-letter saat exhausted, tak block worker. Effort naik vs v1.0.

## 9. Open Questions / Pre-Dev Locks (dari s5 §7 — WAJIB lock sebelum dev)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-5a | Incoming payload field final: `conversation_id`, `sender{name,jid,isGroupParticipant}`, `attachments[]`, `channel`, `broadcastRef`, `externalRef`? | PM + BE + Lincah | ☐ Open |
| OQ-5b | §5.2 cover WA Group inbound + Email inbound? verify `MESSAGE_INBOUND` fired untuk kedua channel | BE | ☐ Open |
| OQ-5c | Retry policy final: 8/24h + exponential backoff curve (interval)? per-event atau global? | BE + DevOps | ✅ **RESOLVED → array `BACKOFF_MS=[30s,2m,10m,30m,2h,6h,15h]` + `RETRY_COUNT=8`** (~23h42m<24h), **per-event**, **async queue** (BullMQ, migrasi dari synchronous loop; reuse `inbound-message.processor` + `INBOUND_WEBHOOK_CONFIG`). Backoff = config tunable. Keputusan PM 2026-11-04. Lihat FR-004. |
| OQ-5d | TICKET_UPDATED: cukup current snapshot + Custom Properties, atau butuh `changedFields[]` diff? | PM + Lincah | ☐ Open |
| OQ-5e | Loop guard: tanggung jawab Lincah (dedup event_id), atau SatuInbox tambah `source: lincah_api` flag di payload? | Architecture | ✅ **RESOLVED → SatuInbox tambah field `source`** (`open_api`/`ui`/`system`, ADD-ONLY). Loop guard deterministik: Lincah skip saat `source=="open_api"`. event_id random tiap event → tak bisa deteksi echo (cuma retry-dedup). Caller identity sudah di `request.user` (OQ-4e). Keputusan PM 2026-11-04. Lihat FR-005. |
| OQ-5f | MESSAGE_CREATED visibility/direction — sudah bedakan internal note vs customer-facing? (3PL reply) | BE | ☐ Open |

## 10. Effort
6-8d dev + 4d QA (naik dari 4-5d: migrasi retry synchronous→async BullMQ queue + backoff per-event + dead-letter + RETRY_EXHAUSTED + payload source/CustomProps/incoming-fields).
