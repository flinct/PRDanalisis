# PRD — 15A: Email Broadcast Channel (NEW)

| Field | Value |
|---|---|
| **WP** | 4866 (15A) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending lock (OQ-7c, OQ-7d, provider spike)** |
| **Mode** | Full PRD (channel baru greenfield + provider spike) |
| **Iteration** | 1 (Core First Mile) |
| **AC Covered** | AC-09, AC-10 (partial) |
| **Gap IDs** | G7-4, G7-5, G7-6, G7-9 (s7-broadcast-open-api-breakdown) |
| **Source** | PRD Lincah V2 §7.3 (line 425-470), §7.1 (line 369), §7.4, AC-09 & AC-10; Assessment `section-breakdown/s7-broadcast-open-api-breakdown.md` §3 |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Channel baru dari nol. Koreksi dependency: TIDAK depends 11A (broadcast `properties` sendiri), hanya infra attachment. |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 2, current-state file:line, Open Questions (provider/sender/DKIM). Status → Draft (provider spike belum). |

---

## 2. Overview

Kirim broadcast via **Email** untuk seller reguler/non-VIP (dan 3PL alternatif). Email **belum ada** sebagai channel broadcast di SatuInbox — hanya WhatsApp. Ini **channel baru dari nol**, effort terberat Wave-0.

## 3. Problem Statement

- `BroadcastPlatformEnum` tak punya `EMAIL`. `AudienceValidator` hanya validasi nomor WA.
- Tak ada sender email account path, tak ada delivery/status per email recipient, tak ada bounce handling.

### 3b. Current State (code-verified v2.7.0 / branch `master`)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Channel enum | 🔴 tanpa EMAIL | `BroadcastPlatformEnum` = `whatsapp_web`/`whatsapp_api` only (`libs/common/.../enums/index.ts:712`). `PlatformEnum.EMAIL` ADA (conversation channel) tapi broadcast email tak ada |
| Audience validator | 🔴 WA number only | `AudienceValidator` → `WhatsAppNumberValidator` (`broadcast/dto/post-open-api-broadcast.dto.ts`). Butuh email validator |
| Email service | ✅ ADA (conversation) | `apps/email` service ada untuk conversation email — **broadcast→email belum ter-wire** |
| Delivery path | 🔴 WA-only | `broadcast.processor` / `broadcast-retry.processor` WA. grep email broadcast delivery = **0 hits** (greenfield) |
| Subject/HTML body | 🔴 TIDAK ADA | broadcast = `message` text saja; no subject/HTML/attachment di schema |
| Custom Properties | ✅ ADA | `properties[]` → `metaData` (`broadcast.open.controller.ts:111`) |
| Per-recipient status | ✅ internal (adapt email) | `messageStatus` per-recipient + `BroadcastStatusEnum` internal — perlu adaptasi ke email |

## 4. Scope

### In Scope (PRD line 440-451)
1. Create Broadcast API dukung channel Email.
2. Single + multiple email recipient.
3. Subject, Body (plain text/HTML), Attachment.
4. Sender email account / Team Inbox terkonfigurasi.
5. Broadcast Title/Reference + Custom Properties (`properties`→`metaData`, reuse).
6. File attachment + report link (reuse infra 4A).
7. Email tercatat di Broadcast History + Conversation History.
8. Status delivery per email recipient; email tak valid → failure reason.
9. Retry email gagal; recipient sukses tak dikirim ulang.
10. Ikut provider limitation + sending config.

### Out of Scope
- Perubahan broadcast WhatsApp existing.
- Inbound email parsing (di luar scope broadcast).

## 5. Functional Requirements

### FR-001 — Channel EMAIL (P0)
`BroadcastPlatformEnum` + `EMAIL`; create broadcast dukung channel email.
**AC-FR-001a** — Given create broadcast channel `EMAIL`, When valid, Then broadcast email terbuat & terkirim.

### FR-002 — Recipient & konten email (P0)
Single/multiple recipient; Subject + Body (plain/HTML) + Attachment.
**AC-FR-002a** — Given multiple recipient valid, When kirim, Then tiap recipient menerima email.
**AC-FR-002b** — Given body HTML, When kirim, Then email ter-render HTML.

### FR-003 — Validator email per channel (P0)
`AudienceValidator` conditional per channel — WA pakai validator nomor existing, Email pakai validator email baru.
**AC-FR-003a** — Given email tak valid, When submit, Then ditolak dengan failure reason per recipient.

### FR-004 — Delivery status & retry (P0)
Status per email recipient; retry gagal; recipient sukses tak dikirim ulang.
**AC-FR-004a** — Given sebagian email bounce, When retry, Then hanya yang gagal dikirim ulang.

### FR-005 — History & properties (P0)
Email tercatat di Broadcast + Conversation History; `properties`→`metaData` reuse.
**AC-FR-005a** — Given broadcast email terkirim, When cek history, Then tercatat dengan reference + properties.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 2)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-09 | Email Broadcast seller reguler (NEW) | FR-001..005 | 🔴 greenfield |
| AC-10 | Email ke 3PL / Personal WA untuk VVIP | FR-001..004 | 🔴/🟢 (Personal WA ✅ existing; email 🔴) |

> Catatan §7 breakdown: status "Sent" email = provider-accepted, **bukan read**. Jangan janjikan read receipt.

## 6. Non-Functional & Provider Spike

- **Spike provider dulu** (DKIM/SPF/anti-spam, konfigurasi provider, bounce handling) sebelum implementasi penuh.
- Ikut rate/sending limit provider.

## 7. Regression Safety

- Broadcast WhatsApp existing **TIDAK disentuh**. `EMAIL` = value baru di enum.
- `AudienceValidator` dibuat conditional (strategy per channel) — jalur WA tetap validator nomor existing.

## 8. Dependencies & Risks

- **Butuh:** infra attachment (shared 4A & 6A).
- **TIDAK depends 11A** — DIKOREKSI. Broadcast `properties`→`metaData` sudah ada & terpisah dari Custom Properties TICKET (11A). 15A tak butuh read-only ticket.

| ID | Risk | Mitigasi |
|---|---|---|
| R-001 | Deliverability (DKIM/SPF/spam) | Spike provider; domain auth setup |
| R-002 | Bounce handling belum ada | Masukkan ke scope provider spike |
| R-003 | Enum `EMAIL` tak sinkron FE↔BE | Sync `PlatformEnum` kedua repo |

## 8b. Open Questions / Pre-Dev Locks (dari s7 §12 — WAJIB lock sebelum dev)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-7c | Email provider: pakai `apps/email` existing (SMTP/provider apa)? HTML template engine? attachment size limit? | BE + DevOps | ☐ Open |
| OQ-7d | Email sender: per Team Inbox account? domain/DKIM/SPF config siapa setup? | DevOps | ☐ Open |
| OQ-7e | Attachment: media-service reference (media id) vs URL? (shared 4A/6A) | BE | ✅ **RESOLVED (shared 4A §4.1)** → `mediaId` media-service SELALU. Email = **`attachment[]` array** (multi-lampiran MIME) + subject/HTML body (caption diabaikan), tipe lebih luas (XLSX/PDF/zip) + size email provider. Lihat 4A §4.1. |
| OQ-15a | Bounce handling: masuk scope provider spike atau fase terpisah? | PM + BE | ☐ Open |

## 9. Effort

6-8d dev + 3d QA (+ spike provider). Effort terberat Wave-0.
