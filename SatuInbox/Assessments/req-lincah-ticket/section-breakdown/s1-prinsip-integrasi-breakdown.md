# §1 Prinsip Integrasi — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§1 Prinsip Integrasi** saja (responsibility split + 6 Ketentuan + Ticket Policy).
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §1:** Prinsip arsitektur **SOUND & mostly reuse-ready**, TAPI **Ticket Policy (dedup per-AWB + `external_case_id`) belum didukung** — `external_case_id` tidak ada di schema/DTO, dedup existing berbasis `conversationId` dan skip saat conversation kosong. **Gap P0 untuk §4 downstream.**

---

## 1. Apa isi §1 (3 blok)

§1 bukan fitur UI — ini **kontrak arsitektur** yang mengikat seluruh PRD. 3 blok:

1. **Responsibility Matrix** — siapa pegang apa (Lincah vs SatuInbox).
2. **6 Ketentuan** — aturan integrasi (automation di Lincah, Auto Create Ticket, conversation independen, identifier via Custom Properties, dst).
3. **Ticket Policy** — 1 AWB = 1 active ticket, historical boleh banyak, dedup via `external_case_id`+idempotency, Ticket ID stabil.

---

## 2. Blok A — Responsibility Matrix

| Domain | Owner (PDF) | Current State SatuInbox | Verdict |
|---|---|---|---|
| Shipment monitoring, issue detection, automation engine, decision rules, workflow state, financial/claim, seller dashboard, seller-facing ticket | **Lincah** | di luar SatuInbox | ✅ OK — SatuInbox tak perlu tahu |
| Ticket management | SatuInbox | ✅ ticket-service penuh | ✅ |
| Contact | SatuInbox | ✅ people-service (`client-contact`) | ✅ |
| Conversation | SatuInbox | ✅ conversation-service | ✅ |
| Broadcast | SatuInbox | ✅ broadcast-service (parsial channel — lihat §7) | ✅/🟡 |
| Team Inbox | SatuInbox | ✅ team | ✅ |
| Communication history | SatuInbox | ✅ message store | ✅ |
| Custom Properties | SatuInbox | ⚠️ ada `customAttributes` (editable); **Custom Properties read-only API-managed belum** | 🟡 (detail §4.2A) |
| Ticket assignment, bulk ops, webhook | SatuInbox | ✅ ada (bulk field-update belum — §6.1) | ✅/🟡 |

**Kesimpulan A:** pembagian domain **cocok dengan arsitektur SatuInbox existing**. Tidak ada domain yang diminta dipindah/di-hardcode logistics. Satu-satunya catatan: "Custom Properties" sebagai mekanisme penyimpanan identifier (butir ke-6 Ketentuan) belum punya bentuk read-only API-managed — itu dibahas detail di §4.2A, bukan blocker §1.

---

## 3. Blok B — 6 Ketentuan (verifikasi satu-satu)

| # | Ketentuan PDF | Current State | Verdict |
|---|---|---|---|
| K1 | Automation workflow & decision rules **dijalankan Lincah** | SatuInbox tak punya automation engine logistics; hanya SLA/assignment generic | ✅ — jangan tambah decision-rule Lincah di SatuInbox |
| K2 | Lincah **Auto Create Ticket** via Open API saat issue butuh follow-up | `ticket.open.controller.ts` `POST /` + `createTicket()` ✅. Ticket bisa `status=OPEN` tanpa aktivitas agent ✅ | ✅ reuse |
| K3 | SatuInbox = wadah ticket + komunikasi seller/internal/3PL | ticket + conversation + message room + team inbox ✅ | ✅ |
| K4 | **Conversation independen dari ticket lifecycle** | ticket `conversationId?` **optional** (schema:772, DTO:19); ticket bisa dibuat tanpa conversation | ✅ — fondasi kuat |
| K5 | Lincah kontrol operational resolution (shipment/financial/claim) | di luar SatuInbox | ✅ |
| K6 | Identifier Lincah disimpan via **Custom Properties / external references, tanpa hardcode entity logistics** | ⚠️ belum ada Custom Properties read-only; `external_case_id`/`awb` **tidak ada di ticket schema/DTO** saat ini | 🔴 **gap** (prasyarat Ticket Policy & §4) |

**Kesimpulan B:** 5 dari 6 ketentuan **sudah selaras** dengan arsitektur existing. **K6 adalah akar gap §1** — tanpa tempat menyimpan `external_case_id`/`awb` sebagai identifier ter-manage, Ticket Policy (Blok C) tidak bisa ditegakkan.

---

## 4. Blok C — Ticket Policy (inti gap §1)

PDF Ticket Policy:
1. Default 1 AWB = max 1 active ticket (bersamaan).
2. 1 AWB boleh banyak historical ticket (waktu berbeda).
3. Issue baru saat ticket AWB aktif → Lincah evaluasi reuse ticket existing.
4. Ticket aktif tambahan per-AWB = pengecualian eksplisit.
5. Create pakai `external_case_id` + uniqueness validation + idempotency (cegah duplicate).
6. Ticket ID stabil saat assignment / workflow state / Team Inbox berubah.

### Verifikasi code-by-code

| Policy | Current State (verified) | Verdict |
|---|---|---|
| **P1/P2/P3/P4 — dedup 1 AWB = 1 active** | `createTicket()` panggil `ensureNoActiveTicket(conversationId)` (ticket.service:682, 3291). Query = `{conversationId, status: OPEN}`. **Dedup berbasis `conversationId`, BUKAN AWB.** Hanya jalan jika `conversationId` ada → jalur Lincah entity-based (tanpa conversation) **tidak ter-dedup sama sekali** | 🔴 **gap material** |
| **P5 — `external_case_id` uniqueness** | `external_case_id` **tidak ada** di `ticket.schema.ts` maupun `CreateTicketOpenApiDto`/`BaseCreateTicketDto`. Idempotency key hanya ada di `bulk-job.schema` (bulk reply/job), **bukan single ticket create** | 🔴 **gap material** |
| **P5 — idempotency single create** | single `POST /open-api/ticket` tak punya idempotency guard (retry/concurrent dari Lincah bisa buat duplicate) | 🔴 **gap** |
| **P6 — Ticket ID stabil** | `ticketNumber` unique per `companyId+organizationId` (schema:825). Update team/status/members lewat `PATCH` tak meng-regenerate id/ticketNumber | ✅ **OK** |

### Ilustrasi masalah dedup (text, bukan ASCII art)

1. Lincah deteksi issue AWB `JNE123` → `POST /open-api/ticket` (tanpa conversationId, entity-based).
2. `ensureNoActiveTicket` di-skip (conversationId null) → ticket dibuat.
3. Retry/concurrent request AWB `JNE123` yang sama → **ticket kedua dibuat** (tidak ada `external_case_id` uniqueness, tidak ada idempotency single-create).
4. Hasil: **2 active ticket untuk 1 AWB** — melanggar Policy P1.

**Akar:** dedup existing dirancang untuk alur UI/conversation (1 conversation = 1 open ticket), bukan alur integrasi entity-based per-AWB.

---

## 5. Gap Summary §1

| ID | Gap | Severity | Prasyarat untuk |
|---|---|---|---|
| G1-1 | `external_case_id` field (+ index uniqueness per company) di ticket schema | 🔴 P0 | Policy P5, §4.1 |
| G1-2 | `awb` / external references sebagai Custom Properties read-only | 🔴 P0 | K6, §4.2A, dedup per-AWB |
| G1-3 | Dedup/active-ticket check **per-AWB** (bukan per-conversationId) + jalur entity-based (tanpa conversation) | 🔴 P0 | Policy P1-P4 |
| G1-4 | Idempotency key pada single `POST /open-api/ticket` (bukan hanya bulk-job) | 🔴 P0 | Policy P5 (retry/concurrent) |
| G1-5 | "Exception additional active ticket" = flag/param eksplisit yang di-set Lincah (bypass dedup sadar) | 🟡 P1 | Policy P4 |

**Reuse-ready (no work):** K1–K5, P6 (ticket id stabil), Auto Create via Open API, conversation-ticket decoupling.

---

## 6. Dependency ke section lain

- **§4 (Auto Create Ticket & Custom Properties)** = implementasi langsung dari §1 Ticket Policy. G1-1..G1-4 **harus lock di §4**, tapi keputusan arsitekturnya milik §1 (kontrak).
- **§2.4 (Entity-Based Discovery)** butuh `external_case_id`/`awb`/`contact_id` sebagai kunci — sama dengan G1-1/G1-2. Satu desain identifier melayani keduanya.
- **§5 (Webhook)** `TICKET_UPDATED` harus bawa `external_case_id` + Custom Properties penuh agar Lincah bisa korelasi — tergantung G1-1/G1-2 ada dulu.

**Prinsip desain (rekomendasi):** satu **"external reference / Custom Properties" model** (read-only, API-managed, indexed) yang dipakai lintas §1/§2.4/§4/§5 — jangan bikin field ad-hoc per section.

---

## 7. Open Questions §1 (lock sebelum PRD §4)

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-1a | `external_case_id` = field dedicated di ticket schema, atau key di dalam Custom Properties read-only? (menentukan index strategy) | BE + Architecture |
| OQ-1b | Dedup per-AWB: AWB disimpan di mana (Custom Properties key `awb`)? Query dedup `{companyId, properties.awb, status:OPEN}` — perf & index | BE |
| OQ-1c | "Exception additional active ticket" — bagaimana Lincah menandai (param `allowDuplicate`/`forceCreate`)? Audit trail? | PM + BE |
| OQ-1d | Idempotency single-create: key dari Lincah (`external_case_id`) atau header `Idempotency-Key`? Window berapa lama? | BE + Lincah |
| OQ-1e | Dedup existing berbasis conversationId tetap jalan untuk alur UI — bagaimana koeksistensi dengan dedup per-AWB (dua jalur)? | Architecture |

---

## 8. Verdict & Next

**§1 Prinsip = ACCEPT dengan 1 kondisi arsitektur:** responsibility split & 5 ketentuan + ticket-id-stability sudah selaras repo. **Ticket Policy (dedup per-AWB + `external_case_id` + idempotency single-create) adalah greenfield P0** — bukan reuse. Harus di-lock sebagai kontrak identifier bersama (§1/§2.4/§4/§5) sebelum PRD §4 ditulis.

**Next:** jawab OQ-1a..1e → bawa ke breakdown §4 (Auto Create Ticket) sebagai implementasi konkret.

---

## 9. Files Referenced

| File | Checked |
|---|---|
| `apps/ticket-service/src/app/services/ticket.service.ts:678,682,3291` | `createTicket` + `ensureNoActiveTicket(conversationId)` dedup logic |
| `apps/ticket-service/src/app/schemas/ticket.schema.ts:772,825` | `conversationId?` optional, `ticketNumber` unique index; no `external_case_id`/`awb` |
| `apps/api-gateway/src/app/ticket/dtos/create-ticket-open-api.dto.ts` | `CustomAttributeValueDto` + ticketTypeId/title; no external refs |
| `apps/api-gateway/src/app/ticket/dtos/base-create-ticket.dto.ts` | conversationId/messageIds/teamId/memberIds/primaryMessage; no external_case_id |
| `apps/ticket-service/src/app/schemas/bulk-job.schema.ts` | idempotency key — scoped ke bulk-job, bukan single create |
