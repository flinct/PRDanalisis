# PRD — 17A: Custom Properties API Write Path (Lincah API-managed, read-only)

| Field | Value |
|---|---|
| **WP** | 5257 (child Epic 4625) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 (schedule driver — identifier model, prerequisite 16A/8A/12A) |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — OQ semua RESOLVED; sisa hard-gate teknis `explain()` index sebelum dev** |
| **Mode** | Full PRD (DTO + write path + enforcement + index) |
| **Iteration** | 1 (Core First Mile — hidden prerequisite, s9 G9-1) |
| **AC Covered** | AC-01 (Custom Properties part), AC-06, AC-22/AC-23 (enabler), AC-41 (enabler) |
| **Gap IDs** | G4-1, G4-2, G4-4 (s4-auto-create-custom-properties-breakdown §2.3) + index |
| **Depends** | 11A (4862 — fix flag `isReadonly`, sudah benar) |
| **Source** | PRD Lincah V2 §4.2A (Custom Properties vs Custom Attributes); Assessment `section-breakdown/s4-auto-create-custom-properties-breakdown.md` §2 |
| **GDocs** | https://drive.google.com/drive/folders/1phVuD8gcAGWKhnYt1BtHo_j-8dkvcrhm?usp=drive_link |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-11-04 | Dany Christian | PRD baru menutup coverage gap §4.2A **write path** yang belum berPRD. OQ-4a RESOLVED → Opsi B (reuse `customAttributes` + `isReadonly`). 11A fix flag display/save; 17A tambah write path Open API + enforcement API-level + payload webhook + index. |
| v1.1 | 2026-11-04 | Dany Christian | OQ-4b/4d/4e RESOLVED (code-verified di BE v2.8.3). OQ-4b → typed sub-doc + reserved namespace `ref.*` (general, vendor-agnostic) + `isIndexed` flag + min-1-`ref.*` wajib Open API create (REJECT 422, scope Open API only). OQ-4d → endpoint sub-resource terpisah `PATCH :id/custom-properties`. OQ-4e → Opsi A (Open-API-vs-UI; hook scope opsional untuk nanti). Sinkron OQ-1b/16A + OQ-2e/12A. Sisa = hard-gate `explain()` index. |

---

## 2. Overview

PDF §4.2A minta **Custom Properties**: external identifiers & workflow state (identifier reserved `ref.namespace`, `ref.client_id`, `ref.tracking_no`, `ref.external_id`, `ref.store_id`, `ref.partner_id` + workflow-state free-form `issue_type`, `workflow_stage`, `action_required_by`, `action_due_at`, `ref.batch_id`) yang **di-set via Open API oleh integrator (Lincah/tenant), read-only di UI agent**. Keputusan PM (Opsi B): reuse `customAttributes` existing + flag `isReadonly` (bukan array `properties` terpisah). **11A** memperbaiki flag (casing bug) untuk enforcement single-edit UI. **17A** menutup sisanya: **jalur write Open API** agar integrator bisa set/update values, **enforcement API-level** (Open-API-vs-UI), **payload webhook** cakup Custom Properties, dan **index** untuk dedup (16A) + discovery (12A). Identifier discovery pakai **reserved namespace `ref.*`** (general, vendor-agnostic — lihat §5.1).

## 3. Problem Statement

- Create/update Open API DTO **tak punya jalur** untuk integrator set Custom Properties values (`ref.external_id`, `workflow_stage`, dll). `create-ticket-open-api.dto.ts` = `CustomAttributeValueDto` + ticketTypeId/title; `update-ticket.dto.ts` = status/teamId/memberIds/priority. Tak ada write path value read-only.
- Enforcement read-only baru ada di UI single-edit (11A) & akan ada di bulk (3A) — **belum ada guard API-level** untuk membedakan jalur Open API vs UI.
- Webhook payload bawa `customAttributes` editable tapi **belum bedakan/kirim Custom Properties read-only** (8A butuh ini).
- Custom Properties identifier key (`ref.tracking_no`, `ref.client_id`) **belum ter-index** → dedup per-unit (16A) & entity discovery (12A) tak bisa index-backed.

## 4. Current State (code-verified v2.7.0 / branch `master`)

| Aspek §4.2A | Status | Bukti (file:line) |
|---|---|---|
| `customAttributes` model (editable §4.2B) | ✅ ADA | `ticket.schema.ts:408-434` `CustomAttributeTicket` = `{type, order, title, value, attachment, attachments[], option[], required, isReadonly}` |
| Flag `isReadonly` | 🟡 fix di 11A | schema + webhook `buildCustomFields` (`webhook.service.ts:690-710`) map `isReadonly`; casing bug diperbaiki 11A |
| BE guard enforcement | ✅ ADA (single) | `validateReadonlyConstraints()` (`ticket.service.ts:3809`) throw `CUSTOM_ATTR_READONLY`; `:3837` double guard |
| Write path Open API (Lincah set values) | 🔴 TIDAK ADA | create/update DTO tak punya field set Custom Properties values (`create-ticket-open-api.dto.ts`, `update-ticket.dto.ts`) |
| Enforcement API-level (Open-API-vs-UI) | 🔴 TIDAK ADA | guard existing untuk UI/service, belum membedakan jalur Open API (write diizinkan) vs UI (ditolak) |
| Webhook payload Custom Properties | 🟡 parsial | `buildCustomFields` bawa customAttributes; pemisahan/penandaan Custom Properties read-only belum (= 8A FR-001) |
| Index Custom Properties key | 🔴 TIDAK ADA | `customAttributes` value tak ter-index untuk lookup by key (`ref.tracking_no`/`ref.client_id`) |

## 5. Scope

### In Scope
1. **Write path Open API** — integrator (Lincah/tenant) set/update Custom Properties values via create (`POST /open-api/ticket`) + update (`PATCH /open-api/ticket/:id`). **Pengisian bebas** (free-form property, value bebas), tapi key discovery pakai **reserved namespace `ref.*`** (general, vendor-agnostic — bukan key spesifik Lincah). Reserved keys (OQ-4b RESOLVED):
   - `ref.external_id` — primary external case/record ID (general; pengganti `external_case_id`) → dedup uniqueness (16A)
   - `ref.tracking_no` — nomor pelacakan / shipment unit (general; pengganti `awb`) → dedup per-unit (16A)
   - `ref.client_id` — ID klien/seller eksternal → discovery (12A), grouping (1A)
   - `ref.store_id` — ID store/sub-entity → discovery (12A), grouping (1A)
   - `ref.partner_id` — ID partner/3PL → discovery (12A), grouping (1A)
   - `ref.namespace` — namespace tenant eksternal (disambiguasi multi-integrator) → scope semua di atas

   Workflow-state (`issue_type`, `workflow_stage`, `action_required_by`, `action_due_at`) = free-form Custom Properties (BUKAN `ref.*`, tidak diindeks kecuali dibutuhkan). (`ref.batch_id` = domain broadcast, lihat 4A/7A.)
2. **Enforcement API-level** — write CP read-only diizinkan via Open API; caller UI/internal tak boleh (reject `CUSTOM_ATTR_READONLY`, konsisten 11A). Enforcement = Open-API-vs-UI (OQ-4e Opsi A).
3. **Payload webhook** — `TICKET_CREATED`/`TICKET_UPDATED` cakup Custom Properties read-only values (feed 8A).
4. **Index** `customAttributes` reserved `ref.*` key+value untuk lookup identifier discovery (feed 16A dedup + 12A discovery). Partial index ke `isIndexed:true` only.
5. **Activity/audit** — Custom Properties change by Lincah API tercatat di ticket activity (trace).

### Out of Scope
- Fix flag casing (= 11A, sudah ada).
- Array `properties` terpisah (Opsi A — DROP).
- Bulk enforcement (= 3A guard; 17A sediakan guard-nya, 3A pakai di bulk).
- Dedup/discovery logic (= 16A / 12A; 17A sediakan index + storage).

### 5.1 Keputusan Arsitektur — OQ-4a RESOLVED (Opsi B) + OQ-4b RESOLVED (sub-doc, reserved `ref.*`)

Custom Properties = **`customAttributes` dengan `isReadonly=true`**, bukan array/sub-doc baru. Keputusan PM 2026-10-26 (s4 §2.4). Ownership dijaga guard read-only (11A fix + 17A API-level), bukan field terpisah.

**OQ-4b RESOLVED — typed sub-doc, penamaan ketat & general (keputusan PM 2026-11-04):**
- **Storage = tetap `customAttributes` array existing** (bukan flat `Record` root). Alasan: reuse guard `validateReadonlyConstraints`, webhook `buildCustomFields`, FE render, dan fix 11A tanpa bongkar fondasi.
- **Penamaan general, vendor-agnostic**: reserved namespace **`ref.*`** (bukan `lincah_*`). SatuInbox tidak tahu-menahu soal Lincah — ini mekanisme external integration reference yang dipakai integrator/tenant mana pun. Regex reserved: `^ref\.[a-z_]+$`.
- **Pengisian bebas**: property non-`ref.*` = free-form tenant (value bebas), tidak diindeks, tidak masuk discovery.
- **Field baru `isIndexed: boolean`** di `CustomAttributeTicket` — menandai property masuk index discovery. `isIndexed:true` HANYA boleh untuk `title` match `^ref\.[a-z_]+$` (reject di DTO kalau tidak). Reserved `ref.*` → otomatis `isReadonly:true` + `isIndexed:true`; `value` wajib **scalar string non-empty** (syarat index multikey bersih). (Catatan: flag **`isDedupKey`** untuk dedup Ticket Policy = owned 16A, additive di `CustomAttribute` def yang sama; 17A sediakan struktur field + index, 16A pakai untuk dedup. Field `isDedupKey` otomatis `isIndexed:true`.)
- **Identifier wajib untuk discovery (keputusan PM)**: **`POST /open-api/ticket` WAJIB membawa minimal satu `ref.*` non-empty** — kalau tidak, REJECT **422** (zero orphan ticket tanpa jalur discovery, hindari backfill anti-pattern). **Scope REJECT = hanya jalur Open API integrator**, BUKAN create ticket internal/UI agent (ticket agent murni tetap boleh tanpa `ref.*`; ditemukan via `contactInfo.contactId` existing di 12A). Property mana jadi identifier = keputusan integrator; SatuInbox hanya enforce "ada minimal satu `ref.*`".
- **Index strategy** (lock bareng OQ-1b/16A + OQ-2e/12A):
  ```
  { companyId:1, "customAttributes.title":1, "customAttributes.value":1 }
    partialFilterExpression: { "customAttributes.isIndexed": true }
  // query dedup/discovery WAJIB $elemMatch:
  { companyId, customAttributes: { $elemMatch: { title:"ref.tracking_no", value:"JNE123" } } }
  ```
  **Hard gate sebelum dev**: spike `explain()` pastikan `$elemMatch` di atas = `IXSCAN` (bukan `COLLSCAN`) + bound tight. Fallback bila `value` jadi in-memory filter (multikey bound berkurang): index `{companyId:1,"customAttributes.value":1}` partial + title filter in-memory (value lebih selektif dari title).

> **Mapping key lama → reserved `ref.*`:** `awb→ref.tracking_no`, `external_case_id→ref.external_id`, `external_client_id→ref.client_id`, `external_store_id→ref.store_id`, `external_partner_id→ref.partner_id`, `external_namespace→ref.namespace`.

**OQ-4d RESOLVED — update path = endpoint sub-resource terpisah (keputusan PM 2026-11-04):**
- Update Custom Properties values via **`PATCH /open-api/ticket/:id/custom-properties`** — endpoint terpisah, **ikut pola sub-resource existing** (`PATCH :id/stage`, `:id/status`, `:id/team`, `:id/members` sudah ada di `ticket.open.controller.ts`). BUKAN masuk ke `UpdateTicketDto`/`PATCH :id` umum.
- Alasan: (1) konsisten pola PATCH per-concern existing; (2) guard read-only + caller-check (OQ-4e) terpasang **hanya** di endpoint ini, tak ganggu `updateTicket` umum; (3) `UpdateTicketDto` tetap ramping/backward-compatible; (4) audit CP terfokus satu pintu (FR-005).
- Defense-in-depth: `PATCH :id` umum (status/team/members) **tetap reject** bila body memuat CP read-only (guard service-level), jalur resmi update CP = endpoint terpisah.
- Code-verified: `PATCH :id` existing (`ticket.open.controller.ts:317`) hanya status/teamId/memberIds/priority — tidak menerima `customAttributes` values; create (`@Post():180,204`) sudah map customAttributes, update belum → gap = endpoint CP ini.

**OQ-4e RESOLVED — caller identity = Open-API-vs-UI (Opsi A), hook scope untuk nanti (keputusan PM 2026-11-04):**
- Code-verified: semua Open API di belakang `@ApiKeyAuth()` dgn **controller terpisah** (`ticket.open.controller.ts`) vs internal/UI controller. API key → `validateApiToken` gRPC → resolve `User` (id/company/org) ke `request.user`. **`User` proto tidak punya field role/scope/type** (`people.proto:334`) → tak bisa bedakan "Lincah" vs "integrator lain" dari data existing.
- **Keputusan:** enforcement cukup di level **"Open API vs UI"** — write CP read-only boleh via Open API (semua API-key caller setara), ditolak via UI (guard existing). Untuk rilis single-integrator (Lincah), "caller Lincah" praktis = "pemegang API key company yang hit Open API". **0 perubahan auth-service.**
- **Future-proof:** desain endpoint CP (OQ-4d) + guard dengan **hook scope-check opsional** (default allow-all). Saat butuh multi-integrator / API key publik → aktifkan scope (Opsi B: `scopes:[ticket.cp.write]` di API key + `validateApiToken` return scope) tanpa refactor. **Tech-debt follow-up, bukan blocker rilis.**
- **Risiko diterima (eksplisit):** selama Opsi A, siapa pun pemegang API key company itu bisa write CP read-only via Open API. Aman **asalkan API key = kredensial terkontrol (tak dibagikan publik)**. Jika API key pernah di-expose ke pihak yang tak boleh write CP → naikkan ke Opsi B (lihat §9 R-003).

## 6. Functional Requirements

**FR-001 — Write path Open API Custom Properties (P0 · AC-01).** create/update Open API terima Custom Properties values dari integrator; reserved `ref.*` tersimpan sebagai `customAttributes` dengan `isReadonly=true`+`isIndexed=true`; free-form property tersimpan apa adanya. `POST /open-api/ticket` **WAJIB minimal satu `ref.*` non-empty** (REJECT 422 kalau tidak — scope Open API saja, bukan create UI/internal).
**AC-FR-001a** — Given integrator `POST /open-api/ticket` dengan `ref.external_id`/`ref.tracking_no`/`workflow_stage`, When valid, Then `ref.*` tersimpan read-only+indexed, `workflow_stage` tersimpan free-form.
**AC-FR-001b** — Given integrator `PATCH /open-api/ticket/:id/custom-properties` update `workflow_stage`, When valid (caller integrator), Then ter-update + webhook `TICKET_UPDATED`.
**AC-FR-001c** — Given `POST /open-api/ticket` tanpa satupun `ref.*`, When submit, Then REJECT 422 (ticket tak dibuat — tak punya jalur discovery).
**AC-FR-001d** — Given free-form property pakai `isIndexed:true` atau `title` match `^ref\.` tapi value non-scalar/kosong, When submit, Then REJECT (validasi DTO).
**AC-FR-001e** — Given agent create ticket via UI/internal tanpa `ref.*`, When submit, Then berhasil (REJECT hanya untuk Open API integrator).

**FR-002 — Enforcement API-level (P0 · AC-06, AC-41 enabler).** Write CP read-only (`ref.*` + CP read-only) **boleh via Open API** (`*.open.controller`, `@ApiKeyAuth`), **ditolak via UI/internal** (guard `CUSTOM_ATTR_READONLY` existing). Enforcement = **Open-API-vs-UI** (OQ-4e Opsi A), bukan bedakan Lincah-vs-integrator-lain (lihat §5.1 OQ-4e).
**AC-FR-002a** — Given caller UI/internal coba ubah CP read-only (`workflow_stage`/`ref.*`), When write, Then ditolak `CUSTOM_ATTR_READONLY`.
**AC-FR-002b** — Given agent coba ubah via UI (single + bulk), When write, Then ditolak (guard 11A single / 3A bulk, reuse guard ini).
**AC-FR-002c** — Given caller via Open API (`@ApiKeyAuth`), When write CP read-only, Then diizinkan (integrator = source of truth; semua API-key caller setara pada rilis ini).

**FR-003 — Payload webhook Custom Properties (P0 · AC-22, AC-23 enabler).** `TICKET_CREATED`/`TICKET_UPDATED` cakup Custom Properties read-only values.
**AC-FR-003a** — Given ticket punya Custom Properties, When create/update, Then webhook payload memuat values (konsumsi 8A).

**FR-004 — Index Custom Properties reserved key (P0).** Index `customAttributes` title+value (partial `isIndexed:true`) untuk lookup `ref.*` identifier (feed 16A dedup + 12A discovery). Query via `$elemMatch`.
**AC-FR-004a** — Given query `$elemMatch{title:"ref.tracking_no",value:<...>}`, When dijalankan, Then `explain()` index-backed `IXSCAN` (bukan collection scan).

**FR-005 — Activity/audit Custom Properties change (P0 · AC-06 trace).** Perubahan Custom Properties by integrator API tercatat di ticket activity.
**AC-FR-005a** — Given integrator update `action_required_by`, When tersimpan, Then ticket activity mencatat before/after + actor=Open API caller.

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 1 + enabler Step 4/7)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-01 | Auto Create Ticket (Custom Properties part) | FR-001 | 🔴 write path greenfield |
| AC-06 | Agent edit Custom Properties via UI → read-only, hanya via API | FR-002 (+ 11A) | 🔴 enforcement (11A single + 17A API-level) |
| AC-22 | TICKET_CREATED cakup Custom Properties | FR-003 (enabler 8A) | 🟡 feed 8A |
| AC-23 | TICKET_UPDATED cakup Custom Properties | FR-003 (enabler 8A) | 🟡 feed 8A |
| AC-41 | Bulk ubah read-only Custom Properties ditolak | FR-002 (enabler 3A) | 🔴 guard dipakai 3A |

## 7. Non-Functional (zero-perf)

- Index Custom Properties key+value = sparse/partial (hanya ticket dengan Custom Properties), tak bebani ticket tanpa. Wajib index-backed untuk dedup/discovery.
- Write path Lincah tak tambah query hot path untuk create existing (agent flow tak berubah).

## 8. Regression Safety

- `customAttributes` editable (§4.2B) tetap bisa diedit agent → 0 perubahan.
- Write path = param tambahan di DTO (additive); caller existing tak kirim Custom Properties → tak terpengaruh.
- Index additive (sparse). Webhook payload ADD-ONLY (konsumen existing tak break).
- Enforcement API-level = tambahan guard; tak longgarkan guard existing.

## 9. Dependencies & Risks

- **Depends 11A (4862)** — flag `isReadonly` harus benar (casing fix) agar enforcement single-edit konsisten.
- **Prasyarat / memblokir:** 16A (dedup pakai `ref.tracking_no`/`ref.external_id` + index), 8A (webhook payload Custom Properties), 12A (discovery pakai `ref.*` key index), 3A (guard read-only bulk).
- **Catatan AWB dua-tempat (2026-11-06):** `ref.tracking_no` di ticket `customAttributes` (17A) = **source-of-truth per-shipment** untuk dedup 16A + discovery 12A. 13A menambah `ref.tracking_no` di contact `metaData.refs[]` sebagai **katalog AWB milik seller** (feed chip AWB 18A) — peran berbeda, tidak menggantikan ticket. Konsistensi/sinkronisasi dua-tempat = OQ-04 brief `relation-panel-detail-views-change-intake-brief.md`.
- R-001: mencampur ownership (integrator API vs agent) di satu `customAttributes` array → rawan bug guard; test caller-matrix (Open API vs agent UI vs bulk).
- R-002: index value Mixed → pastikan key terstruktur + index efisien (verify `explain()`).
- R-003: **OQ-4e Opsi A risiko diterima** — semua pemegang API key company bisa write CP read-only via Open API. Mitigasi: API key = kredensial terkontrol (tak dibagi publik); hook scope opsional siap aktif (Opsi B) bila muncul multi-integrator / API key publik. Monitor sebagai tech-debt.

## 10. Open Questions / Pre-Dev Locks (dari s4 §6)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-4a | Custom Properties = array terpisah (A) vs reuse customAttributes (B) | Architecture | ✅ **RESOLVED → Opsi B** (reuse) |
| OQ-4c | Read-only enforcement: reject vs silently-ignore | PM + BE | ✅ **RESOLVED → reject** (`CUSTOM_ATTR_READONLY`) |
| OQ-4b | Custom Properties schema: flat `Record` vs typed sub-doc (mana yang indexed untuk discovery)? | BE | ✅ **RESOLVED → typed sub-doc (array `customAttributes` existing)** + reserved namespace `ref.*` (general, vendor-agnostic) + field `isIndexed` + min-1-`ref.*` wajib di Open API create (REJECT 422). Keputusan PM 2026-11-04. Lihat §5.1. Index `$elemMatch` partial — hard gate `explain()` sebelum dev (lock bareng OQ-1b/OQ-2e). |
| OQ-4d | Custom Properties/Attributes update via Open API: masuk `UpdateTicketDto` atau endpoint terpisah? | BE | ✅ **RESOLVED → endpoint sub-resource terpisah** `PATCH /open-api/ticket/:id/custom-properties` (ikut pola `:id/stage`/`:id/status` existing). Keputusan PM 2026-11-04. Lihat §5.1. |
| OQ-4e | Caller identity: bagaimana bedakan "caller Lincah" vs non-Lincah di Open API (API key scope / role)? | Architecture + BE | ✅ **RESOLVED → Opsi A** (enforcement Open-API-vs-UI; semua API-key caller setara) + hook scope opsional untuk Opsi B nanti (tech-debt). 0 ubah auth-service. Risiko diterima: API key = kredensial terkontrol. Keputusan PM 2026-11-04. Lihat §5.1 + §9 R-003. |

## 11. Effort

4-5d dev + 3d QA (write path DTO + enforcement API-level + webhook payload + index + audit + caller-matrix regression). Fondasi identifier model — kerjakan awal Iteration 1.
