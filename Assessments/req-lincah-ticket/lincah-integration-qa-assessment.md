# Assessment Report — Lincah Integration Requirements for SatuInbox

> **Version:** 2.0
> **Previous Version:** 1.0 (2026-10-07) — arsip di `versions/lincah-integration-qa-assessment-v1.0-2026-10-07.md`
> **Date:** 2026-10-14
> **Analyst / PM:** Dany Christian
> **Engineering Lead:** Naftal Yunior
> **Source:** `PRD Lincah V2.pdf` (restruktur penuh: 9 section + 52 Acceptance Criteria + 3 iterasi). Supersedes PRD lama (10 req 1A–10A).
> **Codebase verified:** BE `omnichannel-satuinbox-be` branch `master` + FE `omnichannel-satuinbox-fe` branch `data-cy` (code-verified 2026-10-14)
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`
> **Decision:** **`PROCEED_WITH_CONDITIONS`** — mayoritas Iteration-1 reuse infra Open API/Webhook existing; **4 fitur greenfield P0** (WA Group Broadcast, Email Broadcast, Group Custom Attributes, Entity-Based Discovery) adalah schedule driver.

---

## 0. Ringkasan Perubahan v1.0 → v2.0

PDF `PRD Lincah V2` adalah **revisi besar** dari PRD lama (1A–10A). v2.0 assessment ini me-remap semua requirement ke struktur baru dan menambah scope yang sebelumnya tidak ada / under-scoped.

| Delta | v1.0 (1A–10A) | v2.0 (PDF V2) |
|---|---|---|
| **Email Broadcast** | **P2 deferred** | **P0 / Iteration 1** (keputusan PM 2026-10-14) — greenfield |
| **Contact search by external refs** | 10A = "docs only" (seller_id/awb = custom attr) | **§2.1 P0** — search by `external_client_id`/`external_store_id` **greenfield** (search existing hanya name/phone/email) |
| **WA Group Custom Attributes** | tidak ada | **§2.3 NEW P0** — group↔entity mapping, 0 di repo |
| **Entity-Based Ticket/Conversation Discovery** | tidak ada | **§2.4 NEW P0** — ticket/conv findable by contact/external entity, 0 di repo |
| **Custom Properties (read-only API-managed) vs Custom Attributes (editable)** | 3A campur "custom props" | **§4.2 dibedakan tegas** — repo punya `customAttributes` editable; **Custom Properties read-only belum ada** |
| **Incoming Conversation Message Webhook** | 8A fokus ticket webhook | **§5.2 critical** — reply seller/3PL via Chat Inbox (WA Group + Email) → reuse `MESSAGE_INBOUND` |
| **Bulk Ticket Update (field)** | 3A same-type-only | **§6.1 P0** — Select All Matching Filter + multi field type; masih belum ada |
| **Seller-Facing Ticket** | — | **§8** (Iteration 1) — sebagian besar sisi Lincah, SatuInbox sediakan GET + visibility guard |

> Temuan v1.0 yang **masih valid** (reuse-ready): Ticket Open API (create/update/bulk/team/members/stage), Webhook outbound 4 event + retry/HMAC/log, idempotency key, relation-label grouping (BE), bulk 3PL reply, team-inbox PATCH, `properties[]` di broadcast DTO. Lihat §9 referensi file.

---

## 1. Context & Prinsip Integrasi

Lincah = logistics Smart Support (shipment monitoring, automation engine, operational decision rules, financial/claim, seller dashboard). SatuInbox = ticket + communication layer (ticket management, Contact, Conversation, Broadcast, Team Inbox, Custom Properties, webhook).

**Pembagian tanggung jawab (PDF §1):**
- Automation workflow & operational decision rules = **Lincah** (tidak dijalankan di SatuInbox).
- Lincah **Auto Create Ticket** via SatuInbox Open API saat issue butuh follow-up.
- Conversation = communication layer, **independen dari ticket lifecycle**.
- Identifier domain Lincah disimpan via **Custom Properties / external references**, tanpa hardcode entity logistics di SatuInbox.

**Ticket Policy:** default 1 AWB = max 1 active ticket; historical tickets boleh banyak; dedup via `external_case_id` + idempotency; Ticket ID stabil saat assignment/team/workflow berubah.

---

## 2. Current-State Foundation (code-verified)

### 2.1 Open API — matang
`open-api.module.ts` mendaftarkan 12 open controller: `auth`, `account-channel`, `broadcast`, `bulk-reply`, `client-contact`, `conversation`, `media`, `team`, `ticket`, `ticket-type`, `whatsapp`, `widget`. Ada `open-api-log/` (audit API). **Infra Open API = reuse-ready.**

### 2.2 Ticket Open API — hampir lengkap
`ticket.open.controller.ts`: `GET /` list, `GET /:id`, `POST /` create, `POST /bulk`, `POST /bulk/message`, `PATCH /:id`, `PATCH /:id/status`, `PATCH /:id/team`, `PATCH /:id/members`, `PUT /:id/stage`, `POST /:id/message`. Idempotency key ada di `bulk-job.schema.ts` (`companyId + idempotencyKey` index).

### 2.3 Webhook outbound — lengkap
`WebhookEventTypeEnum`: `TICKET_CREATED`, `TICKET_UPDATED`, `TICKET_DELETED`, `MESSAGE_CREATED`, `MESSAGE_INBOUND`, `MESSAGE_OUTBOUND`, `LIVECHAT_TRANSCRIPT_READY`. `ticket-service/webhook.service.ts`: retry 3x/5s, `ticket_webhook_logs`, HMAC via API key. `conversation-service/inbound-webhook.service.ts` emit `MESSAGE_INBOUND` (fondasi §5.2).

### 2.4 Broadcast Open API — parsial
`OpenApiBroadcastDto`: `name`, `channel` (`BroadcastPlatformEnum`), `teamInboxId`, `sender`, `audience[]` (divalidasi `AudienceValidator` = nomor WA), `message`, `scheduleAt`, `properties[]` (Custom Properties ✅), `broadcastTemplateId`, `variableSamples[]`. **`BroadcastPlatformEnum` = hanya `whatsapp_web` + `whatsapp_api`.** Tidak ada `attachment`. Per-recipient status + retry (`BroadcastStatusEnum` 13 nilai + `BroadcastRetryStatusEnum`) ada internal tapi belum di-expose Open API.

### 2.5 Field model
- Ticket `customAttributes` (editable, per Ticket Type) ✅ + `relationLabels[]` ✅ (grouping, ter-index `relationLabels.labelKey`). **Custom Properties read-only API-managed field = belum ada.**
- Conversation punya `externalId` + `isGroup` ✅ (fondasi group mapping & entity, tapi bukan multi-field group custom attributes).
- Contact search (`client-contact.service.ts` `buildSearchFilter`) = name/phone/email. **Tidak by external_client_id/external_store_id.**
- `PlatformEnum` punya `EMAIL` (conversation channel) — tapi broadcast email ≠ ada.

---

## 3. Gap Analysis per Section (vs PDF V2)

Legend: ✅ reuse existing · 🟡 small extension · 🔴 greenfield/new.

### §2 Contact & Entity-Based History — P0

| Req | Finding | Verdict |
|---|---|---|
| §2.1 Contact Upsert Open API | `client-contact.open.controller.ts` `POST` upsert ✅ | ✅ reuse |
| §2.1 Search by phone/email/**external_client_id/external_store_id** | search existing hanya name/phone/email | 🔴 **new** — index + searchable custom props |
| §2.1 Audit log mapping change | audit-service ada | 🟡 verify coverage |
| §2.2 Multi-channel identity (no auto-merge) | contact per channel identity ada; merge optional P1 | ✅/🟡 |
| §2.3 **WA Group Custom Attributes** (client/store/partner mapping) | **KOREKSI (breakdown §2):** `sessionDetails` `CustomAttributeCollection` CRUD **sudah shipped** (BE `/:id/session-detail/collections(/fields)` + FE `custom-attribute/` UI + `value` indexed + `readOnly` + field-history). Gap = semantics external-ref + Open API exposure | 🟡 **~2-3d** (bukan greenfield; lihat `section-breakdown/s2-*`) |
| §2.4 **Entity-Based Ticket/Conversation Discovery** | ticket findable by conversation; **by contact_id/external entity = tidak ada** | 🔴 **new P0** |

### §3 Contact/Conversation/Ticket Detail UI — P0
| Req | Finding | Verdict |
|---|---|---|
| Active Tickets default + "All Related" vs "Linked to This Conversation" | related-ticket/relation-label infra ada (BE); UI pembedaan belum | 🟡 FE-heavy (depends §2.4) |
| Pagination + existing permission | pagination infra ada | ✅ |

### §4 Auto Create Ticket & Custom Properties — P0
| Req | Finding | Verdict |
|---|---|---|
| §4.1 Auto Create/Update via Open API + idempotency | create/update/bulk + idempotency key ✅ | ✅ reuse |
| §4.1 Default 1 AWB=1 active + exception | dedup by `external_case_id` butuh validasi uniqueness logic | 🟡 extension |
| §4.2A **Custom Properties read-only API-only** | **KOREKSI (breakdown §4):** `customAttributes` punya flag `isReadonly` (schema+webhook payload) TAPI **0 enforcement** (flag kosmetik). Custom Properties sbg model TERPISAH (read-only, API-managed, external refs) belum ada | 🔴 **new** (array `properties` terpisah + hard enforcement UI/bulk/API; lihat `section-breakdown/s4-*`) |
| §4.2B Custom Attributes editable via Ticket Type | `customAttributes` + Ticket Type config ✅ | ✅ reuse |
| §4.3 Field ownership & 3PL feedback flow | message room + webhook ada | ✅ |

### §5 Webhook — P0
| Req | Finding | Verdict |
|---|---|---|
| §5.1 TICKET_CREATED/UPDATED/MESSAGE_CREATED | ✅ ada | ✅ reuse |
| §5.1 TICKET_UPDATED cakup full Custom Properties + field-level change | payload existing tak punya field-level diff / custom-prop diff (v1.0 §8A) | 🟡 payload extension |
| §5.2 **Incoming Conversation Message Webhook** (seller/3PL reply WA Group + Email) | `MESSAGE_INBOUND` infra ada (signature/retry/logs/SSRF) TAPI **payload kurang `conversation_id`, sender identity, attachment refs, broadcast/external metadata** (breakdown §5) | ✅ infra + 🔴 payload fields |
| §5.4 Reliability (retry/backoff/dedup/logs, 8 attempts 24h) | retry 3x/5s existing (≠ 8/24h) | 🟡 tune retry policy + delivery logs |

### §6 Bulk Ticket Operations
| Req | Finding | Verdict |
|---|---|---|
| §6.1 **Bulk Ticket Update** field (Select All Matching Filter, multi field type) P0 | bulk create/message/tags/resolve/snooze ada; **bulk field update tidak ada** | 🔴 **new P0** |
| §6.1 read-only Custom Properties tak bisa di-bulk-edit | tergantung §4.2A | 🔴 (guard) |
| §6.2 Bulk 3PL Feedback (spreadsheet/bulk reply, row→ticket) P0 | `bulk-reply.open.controller.ts` + row validation ✅ | ✅ reuse |
| §6.3 Configurable Ticket Grouping P1 | `relationLabels` + index ✅ (BE); group-by UI belum | 🟡 FE-only (P1) |

### §7 Broadcast Open API — P0
| Req | Finding | Verdict |
|---|---|---|
| §7.1 Broadcast Open API (send/status/history/Custom Props) | `POST /open-api/broadcast` + `properties[]` ✅; per-recipient status/retry internal ada, exposure API belum | ✅/🟡 |
| §7.2 **WA Group Broadcast** NEW P0 | `BroadcastPlatformEnum` tanpa group; `GroupEnum.WHATSAPP_WEB_GROUP` ada tapi tak dipakai broadcast; audience = validator nomor WA | 🔴 **new P0** (enum + group recipient + delivery semantics + per-group status) |
| §7.3 **Email Broadcast** NEW P0 | `BroadcastPlatformEnum` tanpa email; conversation `EMAIL` channel ada tapi broadcast email greenfield | 🔴 **new P0** (keputusan PM 2026-10-14 naikkan dari P2) |
| §7.4 Channel mapping (Lincah yang tentukan) | SatuInbox terima request + kirim + catat | ✅ (prinsip) |
| §7.5 Attachment (xlsx/pdf/image/doc) | DTO broadcast tak punya `attachment` | 🔴 **new** (DTO + media handling) |
| §7.6 Custom Properties on broadcast | `properties[]` ✅ | ✅ reuse |
| §7.7 Status/History/Retry API (per-recipient, retry failed-only) | internal `BroadcastStatusEnum`(13)+`BroadcastRetryStatusEnum` ada; exposure Open API belum | 🟡 API exposure |
| §7.8 Broadcast Deep Link detail P0 | list API ada; `GET /open-api/broadcast/:id` belum | 🟡 add detail endpoint |
| §7.9 Broadcast Search P1 | — | 🟡 P1 |

### §8 Team Inbox Integration — P0
| Req | Finding | Verdict |
|---|---|---|
| Team Inbox change via Open API (`PATCH /:id/team`) | ✅ ada | ✅ reuse |
| Ticket ID stabil antar-team + webhook on change | ✅ + TICKET_UPDATED | ✅ |
| Conversation Team Inbox independen dari Ticket | conversation team vs ticket team terpisah | ✅ (verify) |
| Seller-Facing Ticket (public info, hide internal notes) | GET ticket ada; public-view visibility guard + summary = sisi Lincah | 🟡 visibility guard |

---

## 4. Revised Gap Summary + Effort

Effort = indikatif, kapasitas acuan 2 dev + 1 QA (per velocity SatuInbox). 🔴 = schedule driver.

| # | Fitur | Status | Effort (dev) | Iterasi (PDF) |
|---|---|---|---|---|
| §4.1 | Auto Create/Update Ticket + idempotency | ✅ reuse | ~1-2d (dedup logic) | 1 |
| §5.1/5.4 | Ticket Webhook full props + field diff + retry 8/24h | 🟡 payload+policy | 3-4d | 1 |
| §7.2 | **WA Group Broadcast** | 🔴 new | 5-7d | 1 |
| §7.3 | **Email Broadcast** | 🔴 new | 6-8d | 1 |
| §7.5 | Broadcast Attachment | 🔴 new | 3-4d | 1 |
| §7.7/7.8 | Broadcast Status/Retry/Deep Link Open API | 🟡 exposure | 4-5d | 1 |
| §5.2 | Incoming Conversation Webhook (verify group/email) | ✅/🟡 | 2-3d | 1 |
| §8 | Team Inbox API + seller-facing guard | ✅/🟡 | 2-3d | 1 |
| §2.1 | Contact search by external refs (indexed) | 🔴 new | 4-5d | 2 |
| §2.3 | WA Group Custom Attributes | 🔴 new | 5-6d | 2 |
| §2.4 | Entity-Based Ticket/Conversation Discovery | 🔴 new | 6-8d | 2 |
| §3 | Contact/Conv/Ticket Detail views | 🟡 FE (dep §2.4) | 5-7d | 2 |
| §4.2A | Custom Properties read-only field + guards | 🔴 new | 4-5d | 2 |
| §6.1 | Bulk Ticket Update (Select All Filter + field types) | 🔴 new | 6-8d | 2 |
| §6.2 | Bulk 3PL Feedback | ✅ reuse | ~1-2d | 2 |
| §6.3 | Configurable Grouping (FE group-by) | 🟡 FE | 3-4d | 3 (P1) |
| §2.2 | Contact Merge (verified) | 🟡 | P1 | 3 |

**Iterasi 1 (P0 core First Mile):** ~25-35 dev-day. Didominasi **3 greenfield broadcast** (§7.2/7.3/7.5) + webhook enhancement.
**Iterasi 2 (P0 contact/entity/bulk):** ~30-40 dev-day. Didominasi **4 greenfield entity/custom-property/bulk** (§2.1/2.3/2.4/4.2A/6.1).
**Iterasi 3 (P1):** supporting, ~8-12 dev-day.

---

## 5. Decision & Sprint Consideration

**Decision: `PROCEED_WITH_CONDITIONS`.**

1. **Iteration 1 bukan "reuse ringan".** Auto-create/webhook/team-inbox memang reuse, tapi **3 deliverable Iteration-1 adalah greenfield P0** (WA Group Broadcast, Email Broadcast, Broadcast Attachment). Ini schedule driver utama — jangan dijadwalkan sebagai "DTO tweak".
2. **Email Broadcast = channel baru di domain broadcast** (keputusan PM 2026-10-14 naikkan ke P0). `BroadcastPlatformEnum` + audience validator + delivery + per-recipient status semua perlu jalur email. Treat sebagai fitur, bukan flag.
3. **WA Group Broadcast** butuh delivery semantics berbeda (1 group = 1 recipient, bukan per-member) + per-group status + partial-failure isolation. Test dengan WA Group nyata lebih awal (risk tinggi).
4. **Zero-tolerance perf (standing constraint):** group/entity discovery query (§2.4) wajib indexed + paginated; backfill contact mapping (§2.1 Lincah backfill) async + tidak degradasi people-service.
5. **Iteration 2 = berat setara Iteration 1** (4 greenfield). Jangan asumsikan "contact/entity = CRUD ringan" — discovery lintas contact/conversation + custom-property read-only + bulk field update semua baru.
6. **Jaga non-bypassable:** Phase 0 brief wajib sebelum implementasi; reviewer gate + package freeze per iterasi.

**Realistis capacity (2 dev + 1 QA, ~2-minggu/cycle, versi sekuensial):** Iteration 1 ≈ 3-4 release cycle; Iteration 2 ≈ 3-4 cycle; Iteration 3 ≈ 1-2 cycle. Paralelisasi penuh tidak feasible — broadcast greenfield (§7) dan entity greenfield (§2) berbagi 0 kode tapi berbagi 2 dev yang sama. (Catatan: timeline akselerasi 6.5 minggu di v1.0 **tidak lagi valid** untuk scope V2 — basisnya 1 dev untuk 10 item lebih kecil dan email=P2; scope V2 lebih besar.)

---

## 6. Pre-Dev Locks (sebelum PRD/implementasi)

| OQ | Lock | Area |
|---|---|---|
| OQ-1 | Custom Properties read-only: field baru di ticket schema vs reuse `relationLabels`/metadata? Source-of-truth = Lincah API only | §4.2A |
| OQ-2 | Email Broadcast: provider/sender config, HTML vs plain, attachment limit, delivery ≠ read semantics | §7.3 |
| OQ-3 | WA Group Broadcast: Group ID source, 1-group-1-recipient counting, quota/anti-ban interaction (lihat WA anti-ban assessment) | §7.2 |
| OQ-4 | Entity discovery: definisi "entity" (contact_id vs external_client_id vs external_store_id), scope RBAC, index strategy | §2.4 |
| OQ-5 | Webhook retry policy: naikkan 3x/5s → 8/24h + backoff; backward-compat payload (add-only) | §5.4 |
| OQ-6 | Group Custom Attributes: storage di conversation group context, siapa authorized edit, audit | §2.3 |
| OQ-7 | Bulk Update: same-type vs cross-type (v1.0 batasi same-type), Select-All-Matching-Filter volume cap | §6.1 |

---

## 7. Risks

| ID | Risk | Likelihood | Impact | Mitigasi |
|---|---|---|---|---|
| RK-1 | Email + WA Group broadcast di-under-estimate sebagai "reuse" | High | High | Tandai greenfield P0 eksplisit (§4); test WA Group/email delivery awal |
| RK-2 | WA Group broadcast kena anti-ban / quota (lihat `Assessments/whatsapp-web/wa-outbound-anti-ban-guard`) | Medium | High | Koordinasi dengan outbound anti-ban guard; 1 group = 1 recipient |
| RK-3 | Entity discovery query degradasi people/ticket/conversation service (zero-tolerance perf) | Medium | High | Index + pagination; backfill async secondary-read |
| RK-4 | Custom Properties read-only bocor editable via UI/bulk | Medium | High | Guard tolak edit di UI + bulk; enforce API-only |
| RK-5 | Webhook payload backward-compat break untuk consumer existing | Low | High | Add-only field, versioning |
| RK-6 | Iteration 2 di-asumsikan ringan → timeline meleset | High | Medium | 4 greenfield P0; jadwalkan setara Iteration 1 |

---

## 8. Next Steps

1. Phase 0 Change Intake Brief (atau update brief Lincah existing) mencerminkan PDF V2 + keputusan Email P0.
2. Lock OQ-1..OQ-7 (§6) — gate PRD per iterasi.
3. Tulis PRD per cluster (broadcast greenfield §7; entity/contact §2; webhook §5; bulk §6) — jangan monolitik.
4. QA pre-impl: regression scope = broadcast pipeline (anti-ban interaction), ticket webhook consumer compat, people/ticket query perf, read-state/permission.
5. Koordinasi anti-ban guard untuk §7.2 sebelum WA Group broadcast GO.

---

## 9. Files Referenced (code-verified 2026-10-14)

| File | What was checked |
|---|---|
| `apps/api-gateway/src/app/open-api/open-api.module.ts` | 12 open controller registration |
| `apps/api-gateway/src/app/ticket/ticket.open.controller.ts` | Ticket Open API endpoints (GET/POST/PATCH/bulk/team/members/stage/message) |
| `apps/api-gateway/src/app/ticket/dtos/create-ticket-open-api.dto.ts` | `CustomAttributeValueDto` (editable), no read-only Custom Properties field |
| `apps/api-gateway/src/app/broadcast/dto/post-open-api-broadcast.dto.ts` | `OpenApiBroadcastDto` (channel enum, `properties[]`, `AudienceValidator`=WA number, no attachment) |
| `apps/api-gateway/src/app/client-contact/client-contact.open.controller.ts` | Contact upsert Open API |
| `apps/people-service/src/app/services/client-contact.service.ts` | `buildSearchFilter` = name/phone/email only |
| `apps/conversation-service/src/app/schemas/conversation.schema.ts` | `externalId`, `isGroup` (fondasi), no group custom attributes |
| `apps/ticket-service/src/app/schemas/ticket.schema.ts` | `customAttributes`, `relationLabels[]` + index; no read-only properties |
| `apps/ticket-service/src/app/schemas/bulk-job.schema.ts` | idempotency key index |
| `apps/ticket-service/src/app/services/webhook.service.ts` | 4-event webhook + retry 3x/5s + HMAC + logs (v1.0) |
| `apps/conversation-service/src/app/services/inbound-webhook.service.ts` | `MESSAGE_INBOUND` emit (§5.2 fondasi) |
| `libs/common/src/lib/enums/index.ts` | `WebhookEventTypeEnum`, `BroadcastPlatformEnum` (WA web/api only), `PlatformEnum` (EMAIL exists), `GroupEnum` |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-10-07 | v1.0 — 10 req (1A–10A) code-verified v2.8.0; decision proceed-with-conditions; email broadcast = P2 deferred; timeline akselerasi 6.5 minggu (1 dev). | Dany Christian |
| 2026-10-14 | **v2.0 — remap penuh ke PDF `PRD Lincah V2` (9 section, 52 AC, 3 iterasi).** Re-verify BE `master` + FE `data-cy`. Email Broadcast naik P0 (keputusan PM). Tambah 3 fitur P0 baru (Contact search by external-ref, WA Group Custom Attributes, Entity-Based Discovery) + Custom Properties read-only field + Bulk Ticket Update. Gap per-section + effort per-iterasi + 7 OQ + risk register. Decision tetap PROCEED_WITH_CONDITIONS; 4 greenfield P0/iterasi = schedule driver. v1.0 timeline 6.5-minggu dinyatakan tak-lagi-valid untuk scope V2. | Dany Christian (PM) |
