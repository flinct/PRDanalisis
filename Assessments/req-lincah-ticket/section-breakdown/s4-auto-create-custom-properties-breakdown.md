# §4 Auto Create Ticket & Custom Properties — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§4** (P0) — §4.1 Ticket Creation & Update, §4.2 Custom Properties vs Custom Attributes, §4.3 Field Ownership & 3PL Feedback Flow.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §4:** **§4.1 create/update + §4.3 feedback flow = reuse-ready.** **§4.2 Custom Properties vs Custom Attributes = gap arsitektural inti** — repo punya SATU model `customAttributes` (Ticket-Type, editable) dengan flag `isReadonly` **kosmetik (0 enforcement)**; PDF minta DUA model terpisah: Custom Properties (Lincah API, read-only hard-enforced) + Custom Attributes (agent editable). Ini **implementasi konkret identifier model §1 + entity-stamp §2.4**.

---

## 0. Posisi §4: tempat §1 + §2.4 jadi konkret

§4 adalah **titik eksekusi** dari dua gap arsitektural sebelumnya:
- §1 G1-1/G1-2 (`external_case_id`, `awb`, external refs) → **Custom Properties** di §4.2A.
- §2.4 G2-7 (entity key di ticket) → **Custom Properties** di §4.2A.

Satu desain "Custom Properties read-only, API-managed, indexed" melayani §1 (dedup per-AWB), §2.4 (entity discovery), §4 (field ownership), §5 (webhook korelasi). **Jangan bikin field terpisah per section.**

---

## 1. §4.1 — Ticket Creation & Update

### Current State (verified)
- `createTicket()` (ticket.service:678) via `POST /open-api/ticket` ✅. Status default `OPEN` (912/926) — **ticket bisa ongoing tanpa aktivitas agent** ✅ (PDF §4.1.5).
- Update via `PATCH /open-api/ticket/:id` (`UpdateTicketDto`: status, teamId, memberIds, priority, title, dst) + `PATCH /:id/status`, `/:id/team`, `/:id/members`, `/:id/stage` ✅.
- Ticket ID stabil saat update (PATCH tak regenerate `ticketNumber`) ✅ (PDF §4.1.7, = §1 P6).

### Gap vs PDF §4.1
| # | Req PDF | Status | Verdict |
|---|---|---|---|
| 1 | Auto Create via existing Open API | ✅ | ✅ reuse |
| 2 | Kirim `external_case_id`, AWB ref, issue type, Custom Properties | **field2 ini tidak ada di create DTO** (hanya `customAttributes` editable + ticketTypeId/title) | 🔴 **new** (= §1 G1-1/G1-2) |
| 3 | Sebelum create, cek active ticket AWB → reuse/exception | dedup `ensureNoActiveTicket(conversationId)` BUKAN per-AWB; skip jika no conversation | 🔴 **new** (= §1 G1-3) |
| 4 | Idempotency key cegah retry/concurrent dup | hanya di bulk-job, **bukan single create** | 🔴 **new** (= §1 G1-4) |
| 5 | Ticket `ongoing` tanpa aktivitas agent | status OPEN default ✅ | ✅ |
| 6 | Status/CustomProps/TeamInbox/assignee updatable via API | status/team/assignee ✅; **Custom Properties update path belum** | ✅/🔴 |
| 7 | Ticket ID tetap selama issue sama ditangani | `ticketNumber` stabil ✅ | ✅ |
| 8 | SatuInbox tak jalankan decision rules Lincah | tak ada automation logistics ✅ | ✅ |

**§4.1 verdict:** mekanik create/update **reuse-ready**, tapi **payload identifier (external_case_id/awb/CustomProperties) + dedup per-AWB + idempotency single-create = greenfield** — semuanya turunan §1. Tidak ada pekerjaan §4.1 baru di luar identifier model.

---

## 2. §4.2 — Custom Properties vs Custom Attributes  🔴 gap arsitektural inti

### 2.1 Apa yang PDF minta (dua model TERPISAH)

| Aspek | Custom Properties (§4.2A) | Custom Attributes (§4.2B) |
|---|---|---|
| Fungsi | external identifiers, integration metadata, workflow state | info tambahan per Ticket Type |
| Pengaturan | via Open API (Lincah) | via Ticket Type config |
| UI Access | **read-only** | editable by authorized agent |
| Update source | Open API only | agent via UI |
| Field | external_namespace, external_client_id, awb, external_case_id, issue_type, workflow_stage, action_required_by, action_due_at, batch_reference, ... | Dropdown/Text/Date/Image/Gallery/File |
| Webhook | `TICKET_UPDATED` | ticket update event |

### 2.2 Current State (verified)
- Repo punya **SATU** array: `ticket.customAttributes: CustomAttributeTicket[]` = `{ type (TicketTypeFieldEnum), order, title, value, attachment, attachments[], option[], required, isReadonly }`.
- Ini = **Custom Attributes PDF §4.2B** (Ticket-Type, editable). ✅ ada.
- `isReadonly: boolean` ada di schema **DAN** di webhook payload (`buildCustomFields` map-kan `isReadonly`). TAPI: grep enforcement di services = **0** — **tidak ada guard yang menolak update field `isReadonly=true`**. Flag = **kosmetik/display only**.
- **Custom Properties PDF §4.2A (read-only, API-managed, external identifiers) = TIDAK ADA** sebagai model terpisah.

### 2.3 Gap per requirement §4.2

**§4.2A Custom Properties — Read-Only API Only:**
| # | Req | Status | Verdict |
|---|---|---|---|
| 1 | Custom Properties dikirim/update via Ticket Open API | create/update DTO tak punya `properties` field | 🔴 **new** |
| 2 | Ditampilkan **read-only** di Ticket Detail | `isReadonly` flag ada tapi tak di-enforce | 🔴 **new** (hard enforcement) |
| 3 | Agent/3PL **tak bisa** ubah via UI **termasuk bulk** | tak ada guard; bulk update field belum ada (§6.1) | 🔴 **new** (guard UI + bulk) |
| 4 | Perubahan Custom Properties → `TICKET_UPDATED` webhook | webhook bawa customAttributes; properties terpisah belum | 🟡 (extend payload) |
| 5 | Lincah = source of truth workflow state | konvensi; enforce via read-only | 🔴 |

**§4.2B Custom Attributes — Editable via Ticket Type:**
| # | Req | Status | Verdict |
|---|---|---|---|
| 1 | Ikut konfigurasi Ticket Type | `customAttributes` + Ticket Type ✅ | ✅ reuse |
| 2 | Field type Dropdown/Text/Date/Image/Gallery/File | `TicketTypeFieldEnum` + attachment/attachments/option ✅ | ✅ |
| 3 | Authorized agent isi/update via UI | ✅ | ✅ |
| 4 | Bulk update Custom Attributes | bulk field-update belum (§6.1) | 🔴 (= §6.1) |
| 5 | Perubahan ke activity/audit history | ticket activity ada (verify custom-attr coverage) | 🟡 |
| 6 | Perubahan tersedia di ticket update webhook | `buildCustomFields` ✅ | ✅ |

### 2.4 Keputusan desain kritis (§4.2)

Dua opsi untuk Custom Properties read-only:

- **Opsi A — array terpisah `ticket.properties` (read-only, API-managed).** Bersih secara semantik (PDF literal), tapi tambah field + webhook + discovery index di lokasi baru.
- **Opsi B — reuse `customAttributes` + enforce `isReadonly`.** Lebih sedikit schema, tapi mencampur dua ownership (Lincah API vs agent) di satu array → rawan bug guard, dan `isReadonly` saat ini kosmetik.

**Rekomendasi:** **Opsi A** — array `properties: Record<string,any>` (atau sub-doc indexed) read-only API-managed, terpisah dari `customAttributes` editable. Alasan: (1) PDF memisahkan ownership tegas, (2) Custom Properties = lookup key entity discovery (§2.4) butuh index terstruktur, (3) menghindari guard-bug mencampur dua sumber update. Ini juga tempat `external_case_id`/`awb` dari §1. **Lock di OQ-4a.**

---

## 3. §4.3 — Field Ownership & 3PL Feedback Flow

### Current State (verified)
- **3PL reply via Ticket Message Room:** `POST /open-api/ticket/:id/message` (`sendTicketMessage`) ✅ + `POST bulk/message` (bulk reply) ✅.
- **MESSAGE_CREATED webhook** on reply ✅ (§5).
- Ownership matrix PDF:
  - Custom Properties → Lincah API (read-only UI) — 🔴 butuh §4.2A.
  - Custom Attributes → agent UI — ✅ ada.
  - 3PL Reply & Attachments → message room/bulk reply — ✅ ada.
  - Ticket Status & Assignment → Lincah API atau agent — ✅ ada.
  - Operational Workflow State → Lincah engine — ✅ (di luar SatuInbox).

### 3PL Feedback Flow (PDF §4.3)
`3PL Reply/Bulk Reply → SatuInbox Message History → Webhook → Lincah Engine → Determine Next Action → Update Custom Properties via Open API → Ticket Updated`

| Step | Status | Verdict |
|---|---|---|
| 3PL reply disimpan sebagai message history | `sendTicketMessage` + `MESSAGE_CREATED` ✅ | ✅ reuse |
| SatuInbox kirim event perubahan | webhook ✅ | ✅ |
| Lincah update workflow_stage/action_required_by via Open API | butuh Custom Properties update path (§4.2A) | 🔴 |
| "Tidak perlu field khusus Feedback Status/Notes/Attachment" | reply via message room, bukan field khusus ✅ (sesuai PDF) | ✅ |
| SatuInbox tak jalankan automation rules Lincah | ✅ | ✅ |

**§4.3 verdict:** feedback flow **reuse-ready** kecuali langkah "Lincah update Custom Properties" yang tergantung §4.2A.

---

## 4. Gap Summary §4

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G4-1 | `properties` (Custom Properties read-only, API-managed) di ticket create/update DTO + schema | 🔴 P0 | new | §1 G1-1/G1-2, §2.4 G2-7 |
| G4-2 | Hard enforcement read-only: tolak update Custom Properties via UI + bulk (bukan flag kosmetik) | 🔴 P0 | new | G4-1, §6.1 guard |
| G4-3 | Dedup per-AWB + idempotency single-create | 🔴 P0 | new | = §1 G1-3/G1-4 |
| G4-4 | `TICKET_UPDATED` payload cakup Custom Properties (terpisah dari customAttributes) | 🟡 P0 | extend | G4-1, §5 |
| G4-5 | Custom Attributes change → activity/audit history (verify coverage) | 🟡 | verify | — |

**Reuse-ready:** create/update ticket (§4.1 mekanik), status OPEN default, ticket-id stability, Custom Attributes editable (§4.2B), 3PL reply via message room + bulk reply (§4.3), webhook bawa customAttributes.

---

## 5. Keputusan arsitektural yang §4 harus kunci (gate seluruh integrasi)

§4 adalah tempat semua identifier/entity decision mengkristal. **Harus lock sebelum PRD §4:**

1. **Custom Properties = array/sub-doc terpisah** (Opsi A) vs reuse customAttributes (Opsi B). → OQ-4a. Rekomendasi: A.
2. **`external_case_id`/`awb` = key di Custom Properties** (bukan field ad-hoc). → sinkron §1 OQ-1a, §2.4 OQ-2d.
3. **Read-only enforcement** di 3 titik: UI edit, bulk update (§6.1), API non-Lincah. → G4-2.
4. **Entity key (external_client_id/store_id) di Custom Properties → index** untuk discovery §2.4. → sinkron OQ-2e.

---

## 6. Open Questions §4

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-4a | Custom Properties = array `properties` terpisah (Opsi A) atau reuse `customAttributes`+enforce `isReadonly` (Opsi B)? | Architecture + BE |
| OQ-4b | Custom Properties schema: flat `Record<string,any>` vs typed sub-doc (mana yang indexed untuk discovery)? | BE |
| OQ-4c | Read-only enforcement: reject (error) vs silently-ignore saat UI/bulk coba ubah Custom Properties? | PM + BE |
| OQ-4d | Custom Attributes update via Open API: masuk `UpdateTicketDto` atau endpoint ticket-type-specific terpisah? | BE |
| OQ-4e | Audit: Custom Properties change by Lincah API tercatat di ticket activity? (untuk trace) | PM |

---

## 7. Files Referenced

| File | Checked |
|---|---|
| `apps/ticket-service/src/app/services/ticket.service.ts:678,912,926` | `createTicket`, status OPEN default |
| `apps/ticket-service/src/app/schemas/ticket.schema.ts:408-434,747` | `CustomAttributeTicket` (type/title/value/isReadonly), `customAttributes[]` |
| `apps/ticket-service/src/app/services/webhook.service.ts:690-710` | `buildCustomFields` → webhook bawa customAttributes + isReadonly |
| `apps/api-gateway/src/app/ticket/dtos/update-ticket.dto.ts` | status/teamId/memberIds/priority; no `properties`/customAttributes |
| `apps/api-gateway/src/app/ticket/dtos/create-ticket-open-api.dto.ts` | `CustomAttributeValueDto`; no external_case_id/awb/properties |
| `apps/api-gateway/src/app/ticket/ticket.open.controller.ts:580,595` | `POST /:id/message` sendTicketMessage (3PL reply) + bulk/message |
| grep `isReadonly` in `ticket-service/services` | 0 enforcement — flag kosmetik |
