# PRD — 6A: WhatsApp Group Broadcast + Attachment Types

| Field | Value |
|---|---|
| **WP** | 4445 (6A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-7a, OQ-7b); OQ-7e RESOLVED (shared 4A §4.1)** |
| **Mode** | Full PRD (new channel greenfield + attachment) |
| **Iteration** | 1 (Core First Mile) |
| **AC Covered** | AC-07, AC-08, AC-12 (partial), AC-13 |
| **Gap IDs** | G7-1, G7-2, G7-3, G7-7 (s7-broadcast-open-api-breakdown) |
| **Depends** | 4A (4443 — infra attachment) |
| **Source** | PRD Lincah V2 §7.2 (line 381-423), §7.5 (486-502), AC-07/08/13; Assessment `section-breakdown/s7-broadcast-open-api-breakdown.md` §2/§5 |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Email dipisah ke 15A. Depends 4A (infra attachment). |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim, FR→AC, current-state file:line, Open Questions (anti-ban + 1-group-1-recipient). Status → Draft (OQ belum lock). |

## 2. Overview
Kirim broadcast langsung ke WhatsApp Group (grup 3PL batch AWB / grup seller VIP). Broadcast existing hanya WA 1:1. Channel baru + attachment types lengkap.

## 3. Current State (code-verified v2.7.0 / branch `master`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Channel enum | 🔴 WA 1:1 only | `BroadcastPlatformEnum` = `whatsapp_web`, `whatsapp_api` (`libs/common/.../enums/index.ts:712`). `GroupEnum.WHATSAPP_WEB_GROUP` ada **tapi tak dipakai broadcast** |
| Audience validator | 🔴 HARDCODE nomor WA | `OpenApiBroadcastDto` `AudienceValidator` → `WhatsAppNumberValidator`: `value.every(item => whatsAppValidator.validate(item))` (`broadcast/dto/post-open-api-broadcast.dto.ts`). Mem-block audience non-nomor-WA — blocker nyata, wajib conditional per channel |
| Delivery path | 🔴 WA-only | `broadcast.processor`, `spin-text.processor`, `broadcast-retry.processor` semua WA. grep group broadcast delivery = **0 hits** |
| Attachment | 🔴 TIDAK ADA | broadcast schema/DTO tak punya field `attachment` (`broadcast-service/.../broadcast.schema.ts`) — disediakan 4A |
| Custom Properties | ✅ ADA | `properties[]` di DTO → `metaData` (`broadcast.open.controller.ts:111`) |
| Per-recipient status | ✅ internal | `messageStatus: MessageStatusEnum` per-recipient; `BroadcastStatusEnum`(13)/`BroadcastRetryStatusEnum` internal (expose Open API = 7A) |
| Conversation history (group) | 🔴 wiring | outbound group broadcast → conversation history grup belum ter-wire (channel group baru) |

## 4. Scope
### A. WA Group Broadcast (§7.2, line 395-407)
1. `WHATSAPP_GROUP` value baru di `BroadcastPlatformEnum`.
2. Recipient = Group ID dari channel integration.
3. Single + multiple group recipient.
4. Message + attachment sesuai kemampuan provider.
5. Title/Reference + Custom Properties (reuse `properties` existing).
6. Tercatat Broadcast + Conversation History grup.
7. Status per Group Recipient; gagal 1 grup tak gagalkan grup lain; retry grup gagal.
8. **1 grup = 1 recipient target** (bukan per anggota).

### B. Attachment Types (§7.5, line 486-502)
XLS/XLSX, PDF, Image, DOC/DOCX, file umum, file/report link. Attachment bareng text atau sebagai konten utama. Dukung scheduled report (Lincah generate → Create Broadcast API → SatuInbox kirim).

### Out of Scope
- Email broadcast (= 15A).

## 5. Functional Requirements
**FR-001 — Channel WHATSAPP_GROUP (P0 · AC-07, AC-08).** Tambah `WHATSAPP_GROUP` ke `BroadcastPlatformEnum`; create broadcast ke Group ID → terkirim ke grup (3PL & seller VIP).
**FR-002 — Validator conditional per channel (P0).** Group pakai validator Group-ID (+ resolver group exist/reachable); **WA 1:1 WAJIB tetap pakai `WhatsAppNumberValidator` existing** (jangan longgarkan).
**FR-003 — 1 group = 1 recipient + status per group (P0 · AC-12).** Counting 1 grup = 1 target (bukan fan-out per-member); gagal 1 grup tak gagalkan grup lain (partial-failure isolation); retry grup gagal; group invalid → failure reason jelas.
**FR-004 — Attachment types (P0 · AC-13).** XLS/XLSX, PDF, Image, DOC/DOCX, file umum, link (reuse infra 4A). Attachment bareng text atau sebagai konten utama.
**FR-005 — History grup (P0).** Outbound tercatat Broadcast History + Conversation History grup; Custom Properties (`properties[]`) tersimpan + terbaca.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 2)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-07 | WA Group Broadcast ke group 3PL (NEW) | FR-001 | 🔴 greenfield |
| AC-08 | WA Group Broadcast ke private group seller VIP (NEW) | FR-001 | 🔴 greenfield |
| AC-12 | Multi-recipient, sebagian invalid → lain tetap diproses + failure reason | FR-003 | 🔴/🟡 group partial-fail baru |
| AC-13 | Hourly/daily report XLSX/PDF/image attachment | FR-004 | 🔴 attachment belum (dep 4A) |

## 6. Regression Safety
Broadcast WA 1:1 existing 0 perubahan. `WHATSAPP_GROUP` = enum baru (additive). `AudienceValidator` conditional — jalur WA 1:1 tetap validator nomor existing.

## 7. Dependencies & Risks
- **Depends 4A (4443)** — reuse infra attachment handling.
- **Koordinasi anti-ban guard** (`Assessments/whatsapp-web/wa-outbound-anti-ban-guard`) sebelum GO — group broadcast outbound berinteraksi dengan quota/anti-ban. 1 group = 1 recipient mengurangi volume vs fan-out.
- R-001: WA Group anti-ban (kontrol volume), semantik delivery grup beda dari 1:1.

## 8. Open Questions / Pre-Dev Locks (dari s7 §12 — WAJIB lock sebelum dev)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-7a | Group ID source (dari channel integration mana)? validasi group exist/reachable sebelum kirim? | BE + PM | ☐ Open |
| OQ-7b | Delivery: 1 group = 1 recipient confirmed? interaksi anti-ban quota (berapa group/menit)? | Architecture + PM | ☐ Open |
| OQ-7e | Attachment: via media-service reference (media id) atau URL? per-channel capability (WA caption+doc)? | BE | ✅ **RESOLVED (shared 4A §4.1)** → `mediaId` media-service SELALU. WA Group = **1 attachment + caption menyatu**, tipe enum WA + provider limit + anti-ban volume (OQ-7b). Lihat 4A §4.1. |
| OQ-7f | Status per-group response shape (beda dari WA-number/email)? | BE + Lincah | ☐ Open (shared 7A) |

## 9. Effort
5-7d dev + 3d QA.
