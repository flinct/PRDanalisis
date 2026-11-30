# §5 Ticket & Conversation Webhook — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§5** (P0) — §5.1 Ticket Event Coverage, §5.2 Incoming Conversation Message Webhook, §5.3 Broadcast/Conversation/Ticket Relationship, §5.4 Webhook Reliability.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §5:** **Infra webhook dua-arah SOLID (events + signature + retry + delivery logs + event_id).** Gap = (a) `TICKET_UPDATED` payload **tidak field-level diff** (assignment/team/customProps/Custom-Properties change belum), (b) **incoming conversation payload kurang `conversation_id`/sender/channel/attachment/external-ref**, (c) **retry policy 3x fixed-5s ≠ PDF 8x/24h + exponential backoff**.

---

## 0. Posisi §5: kontrak keluar ke Lincah

§5 = **boundary contract** SatuInbox→Lincah. Lincah engine bergantung penuh pada payload webhook untuk korelasi + next-action. Dua konsumen kritis:
- §4.3 feedback flow: `MESSAGE_CREATED`/`MESSAGE_INBOUND` → Lincah validasi → update Custom Properties.
- §2.4/§4.2: `TICKET_UPDATED` harus bawa `external_case_id` + Custom Properties penuh agar Lincah bisa korelasi tiket ke case.

Artinya **§5 mewarisi dependency §4.2A** (Custom Properties harus ada dulu agar bisa masuk payload).

---

## 1. §5.1 — Ticket Event Coverage

### Current State (verified)
- 4 event di `webhook.service.ts`: `TICKET_CREATED`, `TICKET_UPDATED`, `TICKET_DELETED`, `MESSAGE_CREATED`. Wrapper `wrapWebhookRequest` + `eventId` (`generateWebhookEventId`) + `occurredAt`.
- `TICKET_CREATED` payload = `buildBaseTicketData` + `buildCustomFields`.
- `TICKET_UPDATED` payload = `buildBaseTicketData` + `buildUpdateContextData(updateContext)` + `buildCustomFields`.
- `buildBaseTicketData` = identifiers (id/stage/team) + metadata + `assigneeId` + `status` (**current snapshot** ✅).
- `buildUpdateContextData` = hanya `prevStageId`/`prevStageName`/`prevStatus`/`statusReason` (ticket.service:1413-1416). **Tidak ada diff assignment/team/priority/tags/customProps.**
- `buildCustomFields` = map `customAttributes` (title/value/type/isReadonly/attachment) ✅.

### Gap vs PDF §5.1
| Req PDF | Status | Verdict |
|---|---|---|
| `TICKET_CREATED` (id, external refs, status, team, full Custom Properties) | base + customAttributes ✅; **external refs/Custom Properties belum** (§4.2A) | 🟡 (dep §4.2A) |
| `TICKET_UPDATED` (current snapshot, status, assignment, full Custom Properties, updated ts) | current `status`/`assigneeId`/`team` snapshot ✅; **Custom Properties belum**; field-level change hanya status/stage | 🟡 (dep §4.2A) |
| `MESSAGE_CREATED` (ticket id, message id, actor, direction, visibility, content, attachments) | `sendMessageCreatedWebhook` + buildMessageData ✅ | ✅ (verify visibility/direction field) |
| TICKET_UPDATED cakup status/assignment/team/title/priority/tags/due date/Custom Properties | base snapshot cakup sebagian; **field-level change detail terbatas** (v1.0 §8A) | 🟡 payload extension |
| Event untuk UI/Open API/bulk | emit di update/create/bulk path ✅ | ✅ |
| Tidak perlu event baru per Custom Property | satu `TICKET_UPDATED` ✅ (prinsip benar) | ✅ |

**§5.1 verdict:** event coverage ✅; **payload harus di-extend untuk Custom Properties (§4.2A) + optional field-level change detail.** Prinsip "current snapshot" sudah ada — tinggal tambah Custom Properties ke snapshot. Field-level diff (apa yang berubah) = nice-to-have untuk Lincah dedup, bukan blocker (Lincah bisa diff sendiri dari snapshot).

---

## 2. §5.2 — Incoming Conversation Message Webhook  🔴 payload gap

### Current State (verified)
- `conversation-service/inbound-webhook.service.ts`: emit `MESSAGE_INBOUND`, signature SHA256 (`generateWebhookSignatureSha256`), retry loop, delivery logs (`finalizeDelivered`/`finalizeFailed`), SSRF guard (`isSafeWebhookUrl`).
- **`buildPayload` shape:** `{ accountChannel{id, phoneNumber}, companyId, content, event, externalMessageId, internalMessageId, phone, timestamp }`.

### Gap vs PDF §5.2 minimum payload
| PDF field | Current | Verdict |
|---|---|---|
| event_id | `internalMessageId` dipakai sbg dedup key; `eventId` eksplisit belum di inbound payload | 🟡 add event_id |
| message_id | `internalMessageId` ✅ | ✅ |
| **conversation_id** | **TIDAK ADA di payload** (hanya message id + phone) | 🔴 **new** |
| Channel | `accountChannel` ada; channel type (WA/email/group) belum eksplisit | 🟡 add channel |
| **Sender identity** | `phone` saja; sender name/jid/group-participant belum | 🔴 **new** (penting untuk group) |
| Content + attachment references | `content` ✅; **attachment references belum** | 🔴 **new** |
| Timestamp | ✅ | ✅ |
| External reference / broadcast metadata | belum | 🔴 **new** (korelasi broadcast→reply §5.3) |

**§5.2 verdict:** infra inbound-webhook **ada & solid** (signature/retry/logs/SSRF), tapi **payload kurang 4-5 field kritis** untuk use-case Lincah: `conversation_id` (korelasi), sender identity (siapa di group yang reply), attachment references (3PL kirim file), broadcast/external metadata (korelasi batch). PDF eksplisit warning: "Ticket MESSAGE_CREATED saja tidak boleh diasumsikan mencakup seluruh incoming channel messages" → **§5.2 ≠ §5.1, dua jalur berbeda** (ticket room vs chat inbox). Keduanya perlu, jangan digabung.

---

## 3. §5.3 — Broadcast/Conversation/Ticket Relationship

### Current State
- Broadcast, Conversation, Ticket = domain terpisah ✅ (broadcast-service, conversation, ticket-service).
- Broadcast `properties[]` (Custom Properties) ✅ (lihat §7).
- Outbound broadcast tercatat di Conversation History (verify per channel).

### Gap vs PDF §5.3
| Req PDF | Status | Verdict |
|---|---|---|
| Broadcast bawa Custom Properties (awb, external_case_id, partner, batch_reference) | broadcast `properties[]` ✅ | ✅ reuse |
| Outbound broadcast tercatat di Broadcast + Conversation History | broadcast history ✅; conversation history per channel (verify group/email) | 🟡 (dep §7.2/7.3 channel) |
| Agent lihat broadcast ref + Custom Properties dari Chat Inbox | perlu FE surface (§3) | 🟡 FE |
| 3PL feedback per-AWB via Ticket Room/Bulk Reply (bukan dari WA Group) | ticket room + bulk reply ✅ | ✅ |
| Ticket Room konteks via ticket_id | ✅ | ✅ |
| SatuInbox kirim Ticket Message Webhook saat feedback | `MESSAGE_CREATED` ✅ | ✅ |
| Broadcast tak auto-create Ticket / ubah state | broadcast ≠ ticket trigger ✅ | ✅ |

**§5.3 verdict:** relationship model **selaras**; broadcast Custom Properties ✅. Gap = conversation-history recording untuk channel baru (group/email, dep §7) + FE surface broadcast ref (§3). Prinsip "feedback per-AWB via Ticket Room bukan WA Group chat" sudah didukung (ticket room + bulk reply).

---

## 4. §5.4 — Webhook Reliability  🔴 retry policy mismatch

### Current State (verified)
- `webhook.constant.ts`: `RETRY_COUNT: 3`, `DELAY_RETRY_MS: 5000` (**fixed, bukan exponential**), `TIMEOUT_MS: 5000`, `HTTP_MODULE_TIMEOUT_MS: 10000`.
- Retry loop `for attempt < RETRY_COUNT` + `handleRetryAttempt` (delay + log `WebhookLogStatusEnum.RETRY`).
- `eventId` (`generateWebhookEventId`) stabil per event ✅.
- Delivery logs: `ticket_webhook_logs` (status/error/responseTime). Inbound: finalizeDelivered/Failed logs ✅.
- Comment line 94: "longer, exponentially-backed-off retry window than internal calls" — **ada niatan backoff list** tapi konstanta aktif = fixed 5s.

### Gap vs PDF §5.4
| Req PDF | Status | Verdict |
|---|---|---|
| event_id unik + tetap saat retry | `generateWebhookEventId` stabil ✅ | ✅ |
| Retry + **exponential backoff** + delivery logs | retry ✅ + logs ✅; **backoff = fixed 5s, bukan exponential** | 🟡 tune |
| **Max 8 attempts dalam 24 jam** (baseline PDF) | `RETRY_COUNT: 3`, window ~15s total | 🔴 **mismatch** (naikkan 8/24h) |
| Lincah dedup + stale-event handling | event_id disediakan ✅ (sisi Lincah) | ✅ |
| Webhook dari API Lincah tak picu automation loop | SatuInbox hanya kirim event; no loop logic | ✅ (verify: update by API tetap emit TICKET_UPDATED — Lincah harus dedup) |
| GET Ticket API untuk reconciliation | `GET /open-api/ticket/:id` ✅ | ✅ |
| Webhook failure tak batalkan ticket update | emit async setelah commit ✅ | ✅ (verify) |
| RETRY_EXHAUSTED status | pakai `FAILED` setelah retries (v1.0 §8A) | 🟡 add status |

**§5.4 verdict:** reliability infra **matang** (event_id, logs, retry, reconciliation GET, failure isolation). Gap = **retry policy terlalu pendek** (3x/15s vs 8x/24h) + **fixed delay bukan exponential** + `RETRY_EXHAUSTED` status. Semua **tuning config**, bukan rebuild.

---

## 5. Gap Summary §5

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G5-1 | `TICKET_CREATED/UPDATED` payload cakup Custom Properties | 🔴 P0 | extend | §4.2A G4-1 |
| G5-2 | Incoming conversation payload: tambah `conversation_id` | 🔴 P0 | new field | — |
| G5-3 | Incoming payload: sender identity (group participant) + attachment refs + channel type | 🔴 P0 | new fields | — |
| G5-4 | Incoming payload: external reference / broadcast metadata (korelasi batch) | 🔴 P0 | new | §7 (broadcast props) |
| G5-5 | Retry policy → 8 attempts/24h + exponential backoff | 🟡 P0 | tune config | — |
| G5-6 | `RETRY_EXHAUSTED` webhook log status (bukan FAILED) | 🟡 | add enum | — |
| G5-7 | Field-level change detail di TICKET_UPDATED (assignment/team/priority/tags diff) | 🟡 P1 | extend (nice-to-have; Lincah bisa diff snapshot) | — |
| G5-8 | Verify: update via Lincah API tetap emit TICKET_UPDATED → Lincah wajib dedup (loop guard) | 🟡 | verify/doc | — |

**Reuse-ready:** 4 ticket events + MESSAGE_CREATED, inbound-webhook infra (signature SHA256, retry loop, delivery logs, SSRF guard, event_id), current-snapshot payload, GET reconciliation, failure isolation, broadcast `properties[]`.

---

## 6. Catatan arsitektur §5

1. **Dua jalur message webhook berbeda (PDF eksplisit):** `MESSAGE_CREATED` (ticket room, §5.1) vs `MESSAGE_INBOUND` (chat inbox incl group/email, §5.2). Keduanya wajib; jangan asumsikan ticket webhook mencakup incoming chat. Verifikasi §5.2 cover WA Group + Email inbound.
2. **Loop guard (§5.4):** SatuInbox emit `TICKET_UPDATED` untuk SEMUA update termasuk yang datang dari Lincah API. Lincah **wajib dedup by event_id** agar update-nya sendiri tak memicu automation ulang. Ini tanggung jawab Lincah (PDF §5.4) — SatuInbox cukup sediakan event_id stabil (✅ ada). Dokumentasikan di kontrak.
3. **Payload Custom Properties (§5.1) = hard dependency §4.2A.** Tidak bisa kirim Custom Properties di webhook sebelum model-nya ada. Urutan: §4.2A → §5.1 payload extend.

---

## 7. Open Questions §5

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-5a | Incoming conversation payload: field final (conversation_id, sender{name,jid,isGroupParticipant}, attachments[], channel, broadcastRef, externalRef)? | PM + BE + Lincah |
| OQ-5b | §5.2 cover WA Group inbound + Email inbound? verify `MESSAGE_INBOUND` fired untuk kedua channel | BE |
| OQ-5c | Retry policy final: 8/24h + exponential backoff curve (interval)? per-event atau global? | BE + DevOps |
| OQ-5d | TICKET_UPDATED: cukup current snapshot + Custom Properties, atau butuh field-level `changedFields[]` diff? | PM + Lincah |
| OQ-5e | Loop guard: didokumentasikan sbg tanggung jawab Lincah (dedup event_id), atau SatuInbox tambah `source: lincah_api` flag di payload agar Lincah skip? | Architecture |
| OQ-5f | MESSAGE_CREATED visibility/direction field — sudah bedakan internal note vs customer-facing? (3PL reply visibility) | BE |

---

## 8. Files Referenced

| File | Checked |
|---|---|
| `apps/ticket-service/src/app/services/webhook.service.ts:76-248,529-568,597` | 4 events, buildTicketCreated/Updated, buildBaseTicketData, buildUpdateContextData, sendWebhookWithRetry |
| `apps/ticket-service/src/app/services/ticket.service.ts:1413-1416,1562` | updateContext = prevStage/prevStatus/statusReason only (no assignment/team diff) |
| `libs/common/src/lib/constants/webhook.constant.ts:8-14` | RETRY_COUNT=3, DELAY_RETRY_MS=5000 (fixed), TIMEOUT_MS=5000 |
| `apps/conversation-service/src/app/services/inbound-webhook.service.ts:127,366-380` | MESSAGE_INBOUND, buildPayload (no conversation_id/sender/attachment), signature, retry, SSRF guard |
| `libs/common/.../enums/index.ts:1483` | WebhookEventTypeEnum (no RETRY_EXHAUSTED; WebhookLogStatusEnum separate) |
| `apps/api-gateway/src/app/ticket/ticket.open.controller.ts` | GET /:id reconciliation ✅ |
