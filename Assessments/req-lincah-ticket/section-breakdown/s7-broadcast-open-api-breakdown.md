# §7 Broadcast Open API Integration — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§7** (P0) — §7.1 Existing vs New, §7.2 WA Group Broadcast, §7.3 Email Broadcast, §7.4 Channel Mapping, §7.5 Attachments & Scheduled Reports, §7.6 Custom Properties & History, §7.7 Status/History/Retry, §7.8 Deep Link, §7.9 Search.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §7:** **Blok terberat PRD.** Broadcast = **WhatsApp-only** (platform + audience validator + delivery path). **WA Group Broadcast (§7.2) + Email Broadcast (§7.3) + Attachment (§7.5) = 3 greenfield P0.** Status/Retry/Deep-link (§7.7/7.8) = internal infra ADA tapi **belum di-expose Open API** (hanya 3 endpoint: create/list/team-inboxes). Custom Properties (§7.6) ✅.

---

## 0. Peta cepat §7

| Sub | Prioritas | Verdict | Effort |
|---|---|---|---|
| §7.1 Existing Broadcast Open API | existing | ✅ reuse (create/list) | — |
| §7.2 WA Group Broadcast | **NEW P0** | 🔴 greenfield | 5-7d |
| §7.3 Email Broadcast | **NEW P0** | 🔴 greenfield | 6-8d |
| §7.4 Channel Mapping | P0 | ✅ prinsip (Lincah tentukan) | — |
| §7.5 Attachment + Scheduled Reports | P0 | 🔴 attachment greenfield; schedule = sisi Lincah | 3-4d |
| §7.6 Custom Properties & History | P0 | ✅ `properties[]` ada | ~1d verify |
| §7.7 Status/History/Retry API | P0 | 🟡 internal ada, expose Open API | 4-5d |
| §7.8 Deep Link (GET /:id detail) | P0 | 🟡 add endpoint | 1-2d |
| §7.9 Broadcast Search | P1 | 🟡 | P1 |

---

## 1. Current-State Broadcast (verified)

### Open API surface — hanya 3 endpoint
`broadcast.open.controller.ts`: `POST /` (create), `GET /team-inboxes`, `GET /list`. **Tidak ada** `GET /:id`, `GET /:id/status`, `POST /:id/retry`, cancel.

### Channel = WhatsApp-only
- `OpenApiBroadcastDto.channel: BroadcastPlatformEnum` = **hanya `whatsapp_web` + `whatsapp_api`**.
- `audience[]` divalidasi `AudienceValidator` → `WhatsAppNumberValidator` (**wajib nomor WA**).
- Broadcast schema default `PlatformEnum.WHATSAPP_WEB`; `recipients` string.
- Delivery path broadcast-service: `broadcast.processor`, `spin-text.processor`, `broadcast-retry.processor` — **semua WA**. Grep email/group broadcast delivery = **0**.

### Internal status/retry infra — ada tapi tak ter-expose
- `BroadcastStatusEnum` (13 nilai: RAW→SENT→DELIVERED→FAILED→RETRY→CANCELED), `BroadcastRetryStatusEnum` (NONE/PENDING/REPLIED/EXHAUSTED).
- Per-recipient `messageStatus: MessageStatusEnum`.
- `broadcast-retry.processor.ts` + `retry-check.dto` + aggregation summary by status.
- `properties[]` (Custom Properties) di DTO ✅.
- **Semua internal — Open API hanya expose list, bukan detail/status/retry.**

---

## 2. §7.2 — WhatsApp Group Broadcast  🔴 greenfield P0

### Gap vs PDF §7.2
| Req PDF | Status | Verdict |
|---|---|---|
| Create Broadcast API terima WA Group sebagai channel target | `BroadcastPlatformEnum` tanpa group; `GroupEnum.WHATSAPP_WEB_GROUP` ada tapi tak dipakai broadcast | 🔴 **new** (enum + routing) |
| Recipient = Group ID | `AudienceValidator` = nomor WA, bukan group id | 🔴 **new** (group-id validator + recipient model) |
| Single / multiple group recipients | audience[] model ada, tapi validasi nomor | 🟡 (adapt validator) |
| Message + attachment sesuai provider | message ✅; attachment 🔴 (§7.5) | 🔴 |
| Broadcast Title/Reference + Custom Properties | `name` + `properties[]` ✅ | ✅ |
| Tercatat Broadcast History | broadcast doc ✅; group recipient perlu handling | 🟡 |
| Outbound tercatat Conversation History group | **group broadcast→conversation history** = butuh wiring (channel group) | 🔴 |
| Status per Group Recipient | per-recipient messageStatus ada; per-group semantics beda | 🟡 |
| Gagal 1 group tak gagalkan group lain | partial-failure model (adapt) | 🟡 |
| Retry failed group recipient | retry processor ada (adapt group) | 🟡 |
| Group invalid → failure reason jelas | error handling (adapt) | 🟡 |
| **1 group = 1 recipient target** (bukan per-member) | counting model baru | 🔴 **new** |

**§7.2 inti:** (1) tambah `WHATSAPP_GROUP` ke BroadcastPlatformEnum, (2) recipient = Group ID (validator + resolver), (3) delivery semantics **1 group = 1 recipient** (bukan fan-out per member) + per-group status + partial-failure isolation, (4) outbound→conversation history group. **Risk tinggi: interaksi anti-ban (lihat `Assessments/whatsapp-web/wa-outbound-anti-ban-guard`).**

---

## 3. §7.3 — Email Broadcast  🔴 greenfield P0 (naik dari P2)

### Gap vs PDF §7.3
| Req PDF | Status | Verdict |
|---|---|---|
| Create Broadcast API dukung Email channel | `BroadcastPlatformEnum` tanpa email; broadcast delivery WA-only | 🔴 **new** (channel path baru) |
| Single/multiple email recipients | `AudienceValidator` = WA number → butuh email validator | 🔴 **new** |
| Subject, Body (plain/HTML), Attachment | broadcast = message text; no subject/HTML/attachment | 🔴 **new** (model email) |
| Sender email account/Team Inbox configured | `email` channel ada di PlatformEnum + `apps/email` service; wiring broadcast→email service | 🔴 **new** |
| Broadcast Title/Reference + Custom Properties | `name` + `properties[]` ✅ | ✅ |
| File attachment + report links | 🔴 (§7.5) | 🔴 |
| Tercatat Broadcast + Conversation History | broadcast doc ✅; email conversation history wiring | 🟡 |
| Delivery processing status per email recipient | per-recipient status model (adapt email) | 🟡 |
| Email invalid → failure reason | error handling | 🟡 |
| Retry failed email recipients | retry processor (adapt email) | 🟡 |
| Cegah resend ke sukses (retry failed-only) | retry model (adapt) | 🟡 |
| Ikut provider limits + email config | email service config | 🟡 |

**§7.3 inti:** channel email adalah **jalur delivery baru** di broadcast domain. `apps/email` service ADA (conversation email), tapi broadcast→email **belum ada wiring**. Butuh: enum email, email-recipient validator, model subject/HTML-body/attachment, sender account resolution, broadcast→email-service delivery, per-recipient status, retry. **Effort tertinggi §7.** Status "Sent" = provider accepted, bukan read (PDF catatan).

---

## 4. §7.4 — Channel Mapping  ✅ prinsip

PDF: Lincah tentukan channel + recipient; SatuInbox terima request, kirim, catat. Mapping audience:
- Seller reguler → Email · VIP/Potential → WA Group · VVIP → Personal WA · 3PL → WA Group/Email/Lark.

**Verdict:** prinsip ✅ (SatuInbox tak tentukan channel). Implementasi = tergantung §7.2/7.3 channel tersedia. Lark/3rd-party = §9 Iterasi 3 (P1). Personal WA Broadcast = existing ✅.

---

## 5. §7.5 — Attachment & Scheduled Reports  🔴 attachment greenfield

| Req PDF | Status | Verdict |
|---|---|---|
| Attachment: XLS/XLSX, PDF, Image, DOC/DOCX, files, links | broadcast schema/DTO **tak punya attachment** | 🔴 **new** (DTO + media handling per channel) |
| Scheduled Reports (Lincah atur jadwal + generate) | **sisi Lincah** (PDF eksplisit) | ✅ out-of-scope SatuInbox |
| Lincah panggil Broadcast Open API; SatuInbox kirim + status + history | create API ✅; attachment + status exposure (§7.7) | 🔴/🟡 |

**§7.5 inti:** attachment field di broadcast DTO + media handling (upload/reference via media-service) + per-channel capability (WA caption+doc vs email attachment). Scheduling = Lincah, bukan SatuInbox. **Attachment = dependency bersama §7.2/§7.3** (keduanya butuh attachment).

---

## 6. §7.6 — Custom Properties & History  ✅ reuse

| Req PDF | Status | Verdict |
|---|---|---|
| Custom Properties JSON tersimpan di Broadcast Detail/History | `properties[]` di DTO + broadcast doc ✅ | ✅ |
| Metadata dibaca kembali via API | GET list bawa properties; GET /:id detail belum (§7.8) | 🟡 (dep §7.8) |
| Agent lihat identifier dari Chat Inbox | FE surface (§3/§5.3) | 🟡 FE |
| Single-case: awb + external_case_id; bulk: batch_reference + report | `properties[]` fleksibel ✅ | ✅ |
| Metadata dibedakan meski ke Group/Conversation sama | per-broadcast properties ✅ | ✅ |
| Broadcast tak auto-create Ticket / ubah state | broadcast ≠ ticket ✅ (§5.3) | ✅ |

**§7.6 verdict:** ✅ reuse. `properties[]` sudah ada. Gap kecil = baca via GET /:id (dep §7.8) + FE surface.

---

## 7. §7.7 — Status/History/Retry API  🟡 expose internal

### Current State
Internal ada: `BroadcastStatusEnum` (13), `BroadcastRetryStatusEnum`, per-recipient `messageStatus`, `broadcast-retry.processor`, aggregation summary by status. **Tapi Open API hanya `GET /list`** — tak ada status detail/retry endpoint.

### Gap vs PDF §7.7
| Req PDF | Status | Verdict |
|---|---|---|
| Broadcast Status API (overall + per-recipient + reason + ts) | internal data ada; `GET /:id/status` endpoint belum | 🟡 expose |
| Broadcast History (channel/recipient/attachment/ref/props/status/retry) | GET list parsial; detail belum | 🟡 expose |
| Retry All Eligible / Failed Only | retry processor ada; Open API retry endpoint belum | 🟡 expose |
| Original + retry attempts terhubung | retry model ada | ✅ (verify) |
| Sukses tak dikirim ulang | retry-failed-only logic (adapt) | 🟡 |

**§7.7 verdict:** **bukan rebuild — expose infra internal via Open API** (3 endpoint baru: `GET /:id/status`, `POST /:id/retry`, mungkin `GET /:id`). Data model per-recipient + retry sudah ada.

---

## 8. §7.8 — Broadcast Deep Link  🟡 add endpoint

| Req PDF | Status | Verdict |
|---|---|---|
| Lincah → broadcast reference → specific Broadcast Detail (bukan list) | `GET /:id` broadcast detail **belum** (hanya list) | 🟡 **new** (add GET /:id detail) |

**§7.8 verdict:** add `GET /open-api/broadcast/:id` (detail lengkap: channel/attachment/recipient status/retry attempts). Melayani juga §7.6 (baca metadata) + §7.7 (detail). Satu endpoint, multi guna.

---

## 9. §7.9 — Broadcast Search  🟡 P1

| Req PDF | Status | Verdict |
|---|---|---|
| Search by broadcast_id + batch/reference | GET list filter ada (status); search by id/reference belum eksplisit | 🟡 P1 |

**§7.9 verdict:** P1. GET /:id (deep link) menutup by-id; search by batch/reference (indexed properties) = P1 enhancement.

---

## 10. Gap Summary §7

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G7-1 | `WHATSAPP_GROUP` di BroadcastPlatformEnum + group-id recipient model + validator | 🔴 P0 | new | — |
| G7-2 | WA Group delivery semantics (1 group=1 recipient, per-group status, partial-fail) | 🔴 P0 | new | G7-1 |
| G7-3 | WA Group broadcast → conversation history group | 🔴 P0 | new | G7-1 |
| G7-4 | Email channel di broadcast (enum + email validator + sender resolution) | 🔴 P0 | new | apps/email |
| G7-5 | Email broadcast model: subject + HTML/plain body + per-recipient status | 🔴 P0 | new | G7-4 |
| G7-6 | Broadcast → email-service delivery wiring + retry | 🔴 P0 | new | G7-4 |
| G7-7 | Attachment field di broadcast DTO + media handling per channel | 🔴 P0 | new | media-service |
| G7-8 | Expose Open API: `GET /:id` (detail/deeplink §7.8), `GET /:id/status` (§7.7), `POST /:id/retry` (§7.7) | 🟡 P0 | expose internal | — |
| G7-9 | Email broadcast → conversation history | 🟡 P0 | new | G7-4 |
| G7-10 | Broadcast search by batch/reference (indexed properties) | 🟡 P1 | new | §7.6 |

**Reuse-ready:** `POST /broadcast` create, `GET /list`, `GET /team-inboxes`, `properties[]` (Custom Properties §7.6), per-recipient `messageStatus`, `BroadcastStatusEnum`/`BroadcastRetryStatusEnum` internal, `broadcast-retry.processor`, aggregation summary, Personal WA broadcast, anti-ban infra (koordinasi).

---

## 11. Catatan arsitektur §7

1. **Dua channel greenfield (G7-1..G7-6) = schedule driver Iterasi 1 terbesar.** WA Group + Email = ~11-15 dev-day gabungan. Jangan dijadwalkan sebagai "enum tweak".
2. **Attachment (G7-7) = dependency bersama** WA Group + Email (keduanya butuh). Bangun sekali, pakai dua channel.
3. **Status/Retry/Deep-link (G7-8) = expose, bukan rebuild.** Data per-recipient + retry sudah ada internal. Cepat relatif ke channel baru.
4. **WA Group broadcast ↔ anti-ban (RK-2).** Group broadcast outbound berinteraksi dengan outbound anti-ban guard (`Assessments/whatsapp-web/wa-outbound-anti-ban-guard`). 1 group = 1 recipient mengurangi volume vs fan-out per-member. Koordinasi sebelum GO.
5. **Email "Sent" ≠ "Read"** (PDF catatan). Status email = provider-accepted. Jangan janjikan read receipt.
6. **Scheduling = Lincah, bukan SatuInbox** (§7.5). SatuInbox hanya terima API call + kirim + catat.

---

## 12. Open Questions §7

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-7a | WA Group: Group ID source (dari channel integration mana)? validasi group exist/reachable? | BE + PM |
| OQ-7b | WA Group delivery: 1 group=1 recipient confirmed? interaksi anti-ban quota? | Architecture + PM |
| OQ-7c | Email provider: pakai `apps/email` existing (SMTP/provider apa)? HTML template? attachment size limit? | BE + DevOps |
| OQ-7d | Email sender: per Team Inbox account? domain/DKIM config? | DevOps |
| OQ-7e | Attachment: via media-service reference (media id) atau URL? per-channel capability matrix (WA doc vs email attach)? | BE |
| OQ-7f | Status/Retry Open API: shape response per-recipient (group vs email vs WA number berbeda)? | BE + Lincah |
| OQ-7g | Retry failed-only: idempotency agar sukses tak dikirim ulang — reuse BroadcastRetryStatus? | BE |

---

## 13. Files Referenced

| File | Checked |
|---|---|
| `apps/api-gateway/src/app/broadcast/broadcast.open.controller.ts:90,136,173` | Open API = POST / + GET team-inboxes + GET list ONLY (no /:id, /status, /retry) |
| `apps/api-gateway/src/app/broadcast/dto/post-open-api-broadcast.dto.ts` | `channel: BroadcastPlatformEnum`, `AudienceValidator`=WhatsAppNumberValidator, `properties[]`, no attachment |
| `apps/broadcast-service/src/app/schemas/broadcast.schema.ts` | default PlatformEnum.WHATSAPP_WEB, recipients string, messageStatus per-recipient, no attachment field |
| `apps/broadcast-service/src/app/processors/{broadcast,spin-text,broadcast-retry}.processor.ts` | WA-only delivery + retry processor |
| `libs/common/.../enums/index.ts:712` | BroadcastPlatformEnum = whatsapp_web/api only; GroupEnum.WHATSAPP_WEB_GROUP (unused by broadcast); PlatformEnum.EMAIL exists |
| grep email/group broadcast delivery in broadcast-service | 0 hits — greenfield |
