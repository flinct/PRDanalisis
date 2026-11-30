# PRD — 16A: Auto-Create Ticket Policy (Data-driven Dedup `isDedupKey` + Idempotency)

| Field | Value |
|---|---|
| **WP** | 5256 (child Epic 4625) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 (schedule driver — prerequisite 8A webhook + 12A discovery) |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — OQ-1a/1b/1d/1e RESOLVED; sisa OQ-1c (forceCreate audit shape) + hard-gate `explain()`** |
| **Mode** | Full PRD (schema + dedup logic + idempotency) |
| **Iteration** | 1 (Core First Mile — hidden prerequisite, s9 G9-1) |
| **AC Covered** | AC-01, AC-02, AC-03, AC-04, AC-05 |
| **Gap IDs** | G1-1, G1-3, G1-4, G1-5 (s1-prinsip-integrasi-breakdown §5) |
| **Depends** | 17A (Custom Properties API — `ref.tracking_no`/`ref.external_id` sebagai key) |
| **Source** | PRD Lincah V2 §1 (Prinsip Integrasi, Ticket Policy) + §4.1; Assessment `section-breakdown/s1-prinsip-integrasi-breakdown.md`, `s4-auto-create-custom-properties-breakdown.md` §1 |
| **GDocs** | https://drive.google.com/drive/folders/1phVuD8gcAGWKhnYt1BtHo_j-8dkvcrhm?usp=drive_link |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-11-04 | Dany Christian | PRD baru menutup coverage gap §1/§4.1 (Ticket Policy) yang belum berPRD. OQ-1a RESOLVED → reuse Custom Properties (`ref.external_id`/`ref.tracking_no` = key di `customAttributes` read-only, bukan field dedicated). Depends 17A. |
| v1.1 | 2026-11-04 | Dany Christian | Penamaan identifier → reserved `ref.*` (general, vendor-agnostic, sinkron 17A OQ-4b): `awb→ref.tracking_no`, `external_case_id→ref.external_id`. OQ-1b RESOLVED (lock bareng OQ-4b). |
| v1.2 | 2026-11-04 | Dany Christian | OQ-1d RESOLVED → idempotency key = header `Idempotency-Key` client-supplied (bukan derive `ref.external_id`); replay identik return-sama, beda-payload 409 (payloadHash); tanpa TTL, unique per-company. Reuse pola `conversation-event`+`bulk-job` (code-verified BE v2.8.3). Tiga lapis dedup dipisah eksplisit. |
| v1.3 | 2026-11-04 | Dany Christian | **Dedup jadi DATA-DRIVEN (OQ-1e RESOLVED)**: hardcode `ref.tracking_no` DIBUANG → dedup by field Custom Property yang ditandai flag **`isDedupKey`** di Ticket Type definition (general, bukan AWB-specific). Satu flag `isDedupKey` = dedup-trigger + uniqueness (gabung FR-001+FR-002). Maks 1 field isDedupKey per Ticket Type. **Ticket Type tanpa isDedupKey → dedup OFF** (menyelesaikan notule "1 AWB 1 ticket dibuang" via config, bukan buang kode). Code-verified: pola flag per-field (`required`/`isReadonly`) sudah ada di `CustomAttribute` (`ticket-type.schema.ts:62-88`) + `CustomAttributeTicket` (`ticket.schema.ts:408-434`). |

---

## 2. Overview

Integrator (Lincah) membuat ticket via Open API saat deteksi issue. SatuInbox harus menegakkan **Ticket Policy** PDF §1 secara **data-driven**: tiap Ticket Type boleh menandai **satu** Custom Property sebagai **dedup-key** (flag `isDedupKey`) → field itu jadi identifier "1 value = 1 active ticket" (dedup + uniqueness). Plus idempotency cegah duplicate retry/concurrent, ticket ID stabil. Dedup existing dirancang untuk alur UI (1 conversation = 1 open ticket) — **tidak mencakup alur integrasi entity-based (tanpa conversation)**. Ini gap P0 Iteration-1, prasyarat webhook (8A) & discovery (12A).

**Tidak hardcode ke AWB:** dedup berlaku ke field mana pun yang di-tandai `isDedupKey` (bisa `ref.tracking_no`, `ref.external_id`, atau field custom tenant). Ticket Type **tanpa** field `isDedupKey` → dedup OFF (1 entity boleh banyak ticket).

## 3. Problem Statement

- Dedup existing `ensureNoActiveTicket(conversationId)` hanya jalan bila ada `conversationId`. Jalur integrator (entity-based, tanpa conversation) → **di-skip → tak ter-dedup**.
- **Tak ada mekanisme menandai field sebagai dedup-key** → tak ada dedup/uniqueness berbasis Custom Property.
- Idempotency key hanya di `bulk-job`, bukan single `POST /open-api/ticket` → retry/concurrent buat duplicate.
- Akibat (bila Ticket Type butuh "1 unit 1 ticket"): **2 active ticket untuk value dedup-key sama** (langgar Policy P1).

## 4. Current State (code-verified v2.7.0 / branch `master`)

| Policy PDF | Status | Bukti (file:line) |
|---|---|---|
| P1-P4 dedup 1 value = 1 active (data-driven) | 🔴 gap material | `createTicket()` panggil `ensureNoActiveTicket(conversationId)` (`ticket.service.ts:682,3291`). Query `{conversationId, status:OPEN}` — **by conversationId, BUKAN by field dedup-key**; di-skip bila conversationId null (jalur integrator) |
| Flag `isDedupKey` di Custom Property def | 🔴 TIDAK ADA | `CustomAttribute` (`ticket-type.schema.ts:62-88`) punya `required`/`isReadonly`, **belum ada `isDedupKey`**. Pola flag per-field sudah ada (additive) |
| Dedup/uniqueness by dedup-key value | 🔴 TIDAK ADA | tak ada query dedup by `customAttributes` value untuk field yang ditandai dedup-key |
| P5 idempotency single-create | 🔴 gap | idempotency key hanya `bulk-job.schema.ts` (bulk), bukan single `POST /open-api/ticket` |
| P6 ticket ID stabil | ✅ OK (reuse) | `ticketNumber` unique per `companyId+organizationId` (`ticket.schema.ts:825`); PATCH team/status/members tak regenerate |
| Auto Create via Open API | ✅ OK (reuse) | `POST /open-api/ticket` + `createTicket()` (`ticket.service.ts:678`); status default OPEN (`:912,926`) |
| Ticket tanpa conversation | ✅ OK (reuse) | `conversationId?` optional (`ticket.schema.ts:772`) |

## 5. Scope

### In Scope
1. **Flag `isDedupKey`** (boolean) di Custom Property definition (`CustomAttribute`, Ticket Type) — menandai satu field sebagai dedup-key. Validasi: **maksimal 1 `isDedupKey:true` per Ticket Type** (reject field kedua).
2. **Dedup + uniqueness data-driven**: sebelum create, resolve field `isDedupKey` dari Ticket Type → cek active ticket dengan value dedup-key sama (`$elemMatch` customAttributes). Ada → reuse; tak ada → buat. Ticket Type tanpa dedup-key → skip dedup.
3. **Idempotency key** (header `Idempotency-Key`, client-supplied) pada single `POST /open-api/ticket` (retry/concurrent-safe, 409 on key-reuse-beda-payload).
4. **Exception flag** `allowDuplicate`/`forceCreate` untuk additional active ticket bypass dedup-key (Policy P4) + audit.
5. Koeksistensi dua jalur dedup: conversationId (alur UI murni) tetap jalan + dedup-key (jalur punya field isDedupKey).

### Out of Scope
- Model Custom Properties write path (= 17A — value disimpan di `customAttributes`).
- Automation decision rules Lincah (di luar SatuInbox, §1 K1).
- Ticket lifecycle (status OPEN default sudah ada).

### 5.1 Keputusan Arsitektur — dedup DATA-DRIVEN via `isDedupKey` (OQ-1e RESOLVED)

**Dedup TIDAK hardcode ke `ref.tracking_no`/AWB.** Tiap Ticket Type boleh menandai **satu** Custom Property sebagai dedup-key via flag `isDedupKey`. Satu flag = dedup-trigger **+** uniqueness (keputusan PM: digabung, 1 field 1 aturan).

```
CustomAttribute (ticket-type.schema.ts) = {
  type, order, title, value, ...,
  required, isReadonly,
  isIndexed,        // (17A OQ-4b)
  isDedupKey        // BARU — field ini = dedup-key (1 value = 1 active ticket)
}
```

- **Set di Ticket Type definition** (per-type, saat create/edit Ticket Type) — konsisten pola `required`/`isReadonly` existing. Tenant yang kontrol, BUKAN per-request Open API.
- **Maksimal 1 `isDedupKey:true` per Ticket Type** (reject field kedua → `DEDUP_KEY_ALREADY_SET`). Query dedup deterministik.
- **Field dedup-key otomatis `isIndexed:true`** (butuh index untuk dedup query).

**Runtime dedup (saat create via Open API):**
1. Resolve Ticket Type → cari field `isDedupKey:true`.
2. Tak ada → **skip dedup** (1 entity boleh banyak ticket). ← "1 AWB 1 ticket dibuang" = cukup tak set flag.
3. Ada field `F` → query:
   ```
   { companyId, status:OPEN,
     customAttributes: { $elemMatch: { title:<F>, value:<payload[F]> } } }
   ```
   ada → reuse (kecuali `forceCreate`); tak ada → buat. **Wajib index-backed** (partial `isIndexed:true`, sinkron 17A §5.1 + hard-gate `explain()`).

**Mana menang (OQ-1e):** dedup **mutual-exclusive by gate** —
- Jalur UI murni (ada conversationId, TicketType tanpa dedup-key terisi) → `ensureNoActiveTicket(conversationId)` existing **tak berubah**.
- Jalur punya dedup-key value → dedup-key yang berlaku, dedup conversationId di-SKIP. Satu conversation BOLEH punya banyak ticket beda dedup-value (multi-issue realistis). conversationId tetap disimpan sebagai link konteks.
- Gate = **"payload punya value untuk field dedup-key Ticket Type"**, bukan "ada conversationId". Dua dedup tak pernah jalan bersamaan → tak ada konflik runtime.

## 6. Functional Requirements

**FR-001 — Flag `isDedupKey` + validasi max-1 (P0 · AC-02, AC-03).** Custom Property definition (`CustomAttribute`) terima flag `isDedupKey`. Validasi Ticket Type: maksimal 1 field `isDedupKey:true` (reject field kedua).
**AC-FR-001a** — Given Ticket Type set field `tracking` sebagai `isDedupKey:true`, When save, Then tersimpan + field itu otomatis `isIndexed:true`.
**AC-FR-001b** — Given Ticket Type sudah punya 1 field `isDedupKey:true`, When set field kedua `isDedupKey:true`, Then REJECT (`DEDUP_KEY_ALREADY_SET`).

**FR-002 — Dedup + uniqueness data-driven by dedup-key (P0 · AC-02, AC-03).** Saat create via Open API, resolve field `isDedupKey` dari Ticket Type → bila ada value, cek active ticket dengan value sama (`$elemMatch`). Ada → reuse (kecuali `forceCreate`); tak ada → buat. Satu flag = dedup-trigger + uniqueness (1 value = 1 active ticket).
**AC-FR-002a** — Given Ticket Type dedup-key=`tracking`, value `JNE123` punya active ticket, When create value `JNE123` tanpa `forceCreate`, Then ticket existing di-reuse (tak buat baru).
**AC-FR-002b** — Given value dedup-key belum ada active ticket, When create, Then ticket baru dibuat.
**AC-FR-002c** — Given Ticket Type TANPA field `isDedupKey`, When create (berkali-kali, value sama), Then tiap create buat ticket baru (dedup OFF — notule "1 AWB 1 ticket dibuang" via config).

**FR-003 — Idempotency single-create via header `Idempotency-Key` (P0 · AC-02).** `POST /open-api/ticket` idempotent — key **client-supplied** di header `Idempotency-Key` (UUID per request dari integrator), OPTIONAL (backward-compatible). Mekanisme: atomic `findOneAndUpdate({companyId, idempotencyKey}, {$setOnInsert}, {upsert:true})` (reuse pola `conversation-event`), race-safe. Simpan `payloadHash` (reuse pola `bulk-job`). **Replay (OQ-1d RESOLVED):** key sama + payload identik → kembalikan ticket sama (200); key sama + payload beda → **409 CONFLICT** (deteksi key misuse, cegah silent-loss). **Tanpa TTL**, unique **per-company** `{companyId, idempotencyKey}` (ikut pola bulk-job tanpa TTL, scope per-tenant).
**AC-FR-003a** — Given 2 request create concurrent dengan `Idempotency-Key` sama + payload identik, When diproses, Then hanya 1 ticket dibuat, request kedua kembalikan ticket sama (200).
**AC-FR-003b** — Given `Idempotency-Key=abc-123` sudah dipakai untuk payload X, When request baru pakai key sama tapi payload Y (beda), Then **409 CONFLICT** (ticket tak dibuat diam-diam, integrator tahu key salah-pakai).
**AC-FR-003c** — Given request create tanpa header `Idempotency-Key`, When submit, Then diproses normal (optional, backward-compatible).

> **Tiga lapis dedup — tujuan & window BERBEDA, tak saling tumpang (penting):**
> 1. **Idempotency** (`Idempotency-Key` header) = dedup **request** (retry/concurrent). Client-supplied, permanen per-company.
> 2. **Dedup-key** (field `isDedupKey`, FR-002) = dedup **business/entity** (1 value = 1 active ticket, selama ticket active). Data-driven, opsional per Ticket Type.
> 3. **conversationId** (existing) = dedup **UI** (1 conversation = 1 open ticket), hanya jalur UI murni.
> Field `isDedupKey` **TIDAK** dipakai sebagai idempotency key — menghindari konflik dengan FR-004 `forceCreate` (sengaja buat ticket ke-2 untuk value sama).

**FR-004 — Exception additional ticket (P1 · Policy P4).** Flag `allowDuplicate`/`forceCreate` → bypass dedup-key secara sadar + audit trail.
**AC-FR-004a** — Given value dedup-key punya active ticket, When integrator create dengan `forceCreate=true`, Then ticket kedua dibuat + audit mencatat exception.

**FR-005 — Ticket ongoing tanpa conversation (P0 · AC-05).** Verify: ticket via API tanpa conversation, lifecycle independen.
**AC-FR-005a** — Given create tanpa `conversationId`, When diproses, Then ticket OPEN, independen dari conversation (reuse existing).

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 1)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-01 | Auto Create Ticket via Open API (id, external case ref, issue type, Custom Properties) | FR-001 + 17A | 🔴 Custom Properties = 17A; create ✅ |
| AC-02 | Idempotency + uniqueness cegah duplicate | FR-002, FR-003 | 🔴 greenfield |
| AC-03 | AWB active → reuse; exception eksplisit | FR-001, FR-004 | 🔴 dedup per-AWB belum |
| AC-04 | AWB resolved → ticket baru + external case ref baru; historical tetap | FR-001 + lifecycle | 🟡 lifecycle ✅; external case ref via 17A |
| AC-05 | Ticket via API tanpa conversation, lifecycle independen | FR-005 | 🟢 `conversationId?` optional ✅ (verify) |

## 7. Non-Functional (zero-perf)

Dedup query by dedup-key value = **wajib index-backed** (customAttributes title+value partial `isIndexed:true`, dikerjakan 17A). Dilarang collection scan. Idempotency check pakai cache/unique-index, bukan full scan. Dedup conversationId path (UI murni) tak berubah → 0 query tambahan di hot-path create existing.

## 8. Regression Safety

- Dedup by dedup-key = clause **tambahan** (jalur punya field isDedupKey terisi); dedup conversationId existing (alur UI murni) TIDAK diubah.
- Flag `isDedupKey` additive di `CustomAttribute` schema (pola `required`/`isReadonly` existing) — Ticket Type lama tanpa flag → dedup OFF, behavior sekarang.
- Idempotency key = header baru, optional (backward-compatible untuk caller existing).

## 9. Dependencies & Risks

- **Depends 17A** (Custom Properties API) — value dedup-key disimpan + di-index (`isIndexed`) di sana.
- **Memblokir / prasyarat:** 8A webhook payload (external refs), 12A entity discovery (entity key).
- R-001: dua jalur dedup (conversationId vs dedup-key) — pastikan gate mutual-exclusive benar → test concurrent + mixed path (conversationId + dedup-key value bersamaan).
- R-002: index customAttributes value untuk dedup besar → verify `explain()` index-backed (koordinasi 17A).
- R-003: field dedup-key di-ubah/di-hapus dari Ticket Type setelah ada ticket → ticket lama pakai nilai lama. Dokumentasikan: ubah dedup-key = forward-only (tak retroaktif).

## 10. Open Questions / Pre-Dev Locks (dari s1 §7)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-1a | `external_case_id` = field dedicated vs key di Custom Properties | Architecture | ✅ **RESOLVED → reuse Custom Properties** (keputusan PM 2026-11-04) |
| OQ-1b | Value dedup-key disimpan di customAttributes (field `isDedupKey`). Query dedup `$elemMatch{title:<dedup-key field>,value}` + partial index `isIndexed:true` — index strategy & perf | BE | ✅ **RESOLVED (lock bareng OQ-4b/17A)** — customAttributes sub-doc + partial index + hard gate `explain()` sebelum dev. Lihat 17A §5.1 + §5.1 WP ini. |
| OQ-1c | Exception additional ticket: param `allowDuplicate`/`forceCreate`? audit trail shape? | PM + BE | ☐ Open |
| OQ-1d | Idempotency: key dari integrator (`ref.external_id`) atau header `Idempotency-Key`? window? | BE + Lincah | ✅ **RESOLVED → header `Idempotency-Key`** (client-supplied, BUKAN derive dari `ref.external_id`). Replay payload-identik → return sama (200); payload-beda → 409 (payloadHash). Tanpa TTL, unique per-company. Reuse pola `conversation-event` upsert + `bulk-job` payloadHash. Keputusan PM 2026-11-04. Lihat FR-003. |
| OQ-1e | Koeksistensi dedup conversationId (UI) vs dedup-key (integrator) — urutan cek, mana menang? | Architecture | ✅ **RESOLVED → data-driven `isDedupKey`** (bukan hardcode AWB). Dedup by field Custom Property yang ditandai `isDedupKey` (maks 1/Ticket Type, set di Ticket Type definition). Gate mutual-exclusive: jalur punya dedup-key value → dedup-key menang + conversationId skip; jalur UI murni → conversationId existing. Ticket Type tanpa dedup-key → dedup OFF (notule "1 AWB 1 ticket dibuang" via config). 1 flag = dedup+uniqueness. Keputusan PM 2026-11-04. Lihat §5.1. |

## 11. Effort

4-5d dev + 3d QA (flag `isDedupKey` + validasi max-1 + dedup/uniqueness data-driven logic + idempotency + exception flag + regression dua jalur dedup). Bergantung 17A (Custom Properties storage + index) selesai dulu.
