# §2 Contact Management & Entity-Based History — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§2** (P0): §2.1 Contact Open API & External References, §2.2 Multi-Channel Identity, §2.3 WA Group Custom Attributes, §2.4 Entity-Based Ticket/Conversation Discovery.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` + FE `omnichannel-satuinbox-fe` branch `data-cy` (2026-10-14).
> **Verdict §2:** **DUA KOREKSI MATERIAL vs assessment v2.0.** §2.3 BUKAN greenfield — `sessionDetails` Custom Attribute Collection sudah **full-stack shipped** (BE CRUD + FE UI). §2.1 contact punya `metaData` (Mixed) + `referenceId` tapi **search by external refs & indexed custom-prop = gap**. §2.4 Entity Discovery = **gap nyata** (ticket tak punya `contactId`, filter tak ada external/contact key).

---

## 0. Koreksi terhadap Assessment v2.0

| Sub | v2.0 bilang | Temuan re-audit (benar) |
|---|---|---|
| §2.3 WA Group Custom Attributes | "🔴 new P0, multi-field group mapping = 0 di repo" | **SALAH.** `sessionDetails` (`CustomAttributeCollection`) sudah **shipped full-stack**: BE CRUD `POST/PATCH/DELETE /:id/session-detail/collections(/fields)` + field-history + `value` indexed + `readOnly` flag; FE UI `chat-detail/custom-attribute/` (CollectionItem/Field/Header). Contoh schema: `name: "LCH12345345 · JNE"`. Gap = **expose Open API + semantics external-ref + verify group**, bukan bangun baru |
| §2.1 Contact search | "🔴 new" | Tetap gap, tapi fondasi lebih kaya: `metaData: Record<string,any>` ada (tempat external refs), `referenceId` indexed. Gap = **dedicated external fields + searchable index + search filter** |

---

## 1. §2.1 — Contact Open API & External References

### Current State (verified)
- **Schema `client-contact`:** `referenceId` (platform id, e.g. `62851...@s.whatsapp.net`; unique per `channelId+referenceId`), `name`, `phone`, `phoneLast4` (indexed), `email`, `avatar`, **`metaData: Record<string,any>` (Mixed, free-form)**, `isGroup`, `tags[]`. Index: `{channelId,referenceId}` unique, `{companyId,organizationId,phone}`, `{companyId,organizationId,referenceId}`.
- **Open API:** `client-contact.open.controller.ts` `POST` → `upsertClientContact` ✅ (upsert by `referenceId+channelId`, no duplicate untuk identity sama). `getByReferenceId` ✅.
- **Search:** `buildSearchFilter` = `$or` regex pada **email/name/phone/phoneLast4 SAJA**.

### Gap vs PDF §2.1
| Req PDF | Status | Verdict |
|---|---|---|
| Upsert via Open API | ✅ `upsertClientContact` | ✅ reuse |
| Search by phone/email | ✅ | ✅ |
| **Search by `external_client_id`/`external_store_id`** | tidak ada; `metaData` tak indexed/searchable | 🔴 **new** |
| Custom Properties lookup key **indexed & searchable** | `metaData` Mixed, no index | 🔴 **new** (field dedicated + index) |
| Upsert no-duplicate | ✅ (`channelId+referenceId` unique) | ✅ |
| Lincah backfill + update mapping existing | upsert ada; backfill bulk async belum | 🟡 extension |
| Perubahan external ref tak hapus history | referenceId stabil; mapping terpisah dari history | ✅ (verify) |
| Audit log mapping change | audit-service ada | 🟡 verify coverage |

**Catatan K6 (§1):** PDF minta `external_namespace`, `external_client_id`, `external_store_id`, `external_partner_id`, `customer_segment`. `metaData` bisa menampung, TAPI untuk jadi **lookup key** (PDF §2.1.3) harus dipromosikan ke field terstruktur + index (Mixed tak bisa di-index efisien untuk search multi-key).

> **⚠️ UPDATE 2026-10-26 (code-verified v2.7.0) — metaData contact: STORAGE+API ada, UI & INDEX belum.**
> - **Storage + API persist = ADA:** `client-contact.schema.ts:55` `metaData?: Record<string,any>` (Mixed); proto `people.proto:182` `google.protobuf.Struct metaData`; service `client-contact.service.ts` `upsertContact`/`createManualContact` persist `...updateData` (termasuk metaData); DTO `create-client-contact.dto.ts:74` `metaData?`. Open API `POST` upsert + internal `POST` terima metaData. Penulis saat ini: contact-sync-runner + caller API.
> - **UI contact page = TIDAK ADA** (dikonfirmasi user + code): `ContactDetailForm.tsx` + `useContactDetailForm.ts` field = phone/email/referenceId/name/jobTitle/officeName/businessType/address/officePhone/tags. **Nol field metaData/custom/external** — agent tak bisa lihat maupun isi metaData dari contact page. Data metaData "tembus pandang" di UI.
> - **Index/search = TIDAK ADA:** metaData Mixed tak terindex; `buildSearchFilter` contact cuma name/phone/email/phoneLast4.
>
> **Keputusan PM 2026-10-26:** 13A scope final = **render metaData read-only di contact detail** (agent bisa lihat external ref; Lincah tetap source-of-truth isi via API, tak perlu insert UI) **+ search/index external ref (Opsi 2: promote field terindex)**. Search/index ini yang membuat 12A bisa dikerjakan (lookup contactId sebagai entry point). Insert/edit metaData via UI = TIDAK dikerjakan (Lincah via API).

---

## 2. §2.2 — Multi-Channel Contact Identity

### Current State
- Satu contact per `channelId+referenceId` (unique) → satu contact = satu channel identity. Beberapa identity (WA + Email) = **beberapa dokumen contact**, tidak auto-merge. ✅ sesuai PDF ("tidak otomatis digabung").
- **Contact merge = 0 hits** (`mergeContact`/`merge.*contact` tidak ada).

### Gap vs PDF §2.2
| Req PDF | Status | Verdict |
|---|---|---|
| 1 contact banyak channel identity | model per-channel; "banyak PIC terkait 1 external client" = relasi via external ref | ✅/🟡 (butuh external-ref grouping dari §2.1) |
| Contact sama reference tak auto-merge | tidak ada auto-merge | ✅ |
| Entity-based history tanpa Contact Merge | tergantung §2.4 (discovery by external entity) | 🔴 (via §2.4) |
| **Verified Contact Merge = P1** | greenfield (0 di repo) | 🟡 P1 (bukan blocker MVP, sesuai PDF) |

**Kesimpulan §2.2:** model "no-auto-merge, banyak PIC 1 entity" selaras. Yang membuat "entity-based history tanpa merge" bekerja bukan merge-nya, tapi **§2.4 discovery by external entity** — jadi §2.2 bergantung §2.4, bukan fitur mandiri. Merge verified = P1 (sesuai PDF, bukan dependency MVP).

---

## 3. §2.3 — WhatsApp Group Custom Attributes  ⚠️ KOREKSI: mostly SHIPPED

### Current State (verified full-stack)
- **BE schema:** `conversation.sessionDetails: CustomAttributeCollection[]`. `CustomAttributeCollection` = `{ name (unique per conv, contoh "LCH12345345 · JNE"), externalId, fields[] }`. `CustomAttributeField` = `{ label, type (SessionDetailFieldTypeEnum), value (INDEXED for search), options[], readOnly, fileUrl }`.
- **BE API (gateway, internal):** `POST/PATCH/DELETE /:id/session-detail/collections`, `.../fields`, `GET /session-detail/field-history`. CRUD penuh + audit history.
- **FE UI:** `chat-detail/custom-attribute/` — `CollectionItem`, `CollectionFieldList`, `CollectionHeader`, `AddNewFieldState`, field inputs (Date/File/Select/...). **Shipped.**
- **Group:** tidak ada guard non-group; `GET conversation/group` (`isGroup=true`) ada → collection berlaku untuk group conversation.

### Gap vs PDF §2.3 (jauh lebih kecil dari estimasi v2.0)
| Req PDF | Status | Verdict |
|---|---|---|
| Group punya editable custom attributes | `sessionDetails` collection CRUD ✅ (BE+FE) | ✅ **reuse** |
| Isi/update `external_client_id`/`store_id`/`partner_id`/`namespace` | field generic ada; **semantics standar external-ref belum dibakukan** | 🟡 config/convention |
| Input manual / search existing external ref | manual add field ✅; "search existing external reference" picker belum | 🟡 extension |
| Mapping oleh internal support (bukan auto-guess) | manual CRUD ✅ (authorized agent) | ✅ |
| VIP seller pakai client/store ref; 3PL pakai partner ref | collection name/fields fleksibel | ✅ (convention) |
| Mapping tak hapus history | collection terpisah dari message | ✅ |
| Disimpan di group/channel context (bukan Contact personal) | `sessionDetails` di conversation doc (group context) ✅ | ⚠️ **DIREVISI 2026-10-26 — lihat blok bawah** |

> **⚠️ KEPUTUSAN ARSITEKTUR 2026-10-26 (PM) — 14A external-ref pindah dari sessionDetails ke CONTACT (reusable).**
>
> **Argumen reusability (PM):** `sessionDetails` terkunci di 1 conversation/grup — tak reusable. Contact **reusable**: identitas seller/partner yang sama muncul di banyak grup/conversation. External-ref (`external_client_id`/`store_id`/`partner_id`/`namespace`) melekat pada **identitas** (contact), bukan pada wadah grup. Simpan di sessionDetails = duplikat tiap grup, rawan drift. Simpan di contact = satu sumber, muncul otomatis di mana pun contact itu ada.
>
> **Konsekuensi:**
> - PRD §2.3 poin 4 ("disimpan di konteks group, BUKAN Contact personal") **DIREVISI**: external-ref seller/partner disimpan di **contact metaData (13A)**, bukan sessionDetails. 14A poin 3+4 (VIP→client/store ref; 3PL→partner ref) tetap, tapi target simpan = contact.
> - **14A = edit external-ref contact DARI konteks grup** (chat-detail panel), tersimpan ke `client-contact.metaData` (13A), reusable. Bukan bangun custom attr di grup.
> - **13A jadi fondasi 14A** (dependency nyata). 13A juga = render read-only + search + index (lihat §2.1 update).
> - **13A metaData diubah SINGLE→MULTIPLE.** Saat ini `client-contact.metaData = Record<string,any>` (object tunggal, proto `Struct`, DTO `@IsObject`) — hanya 1 set external-ref per contact. Keputusan PM: ubah jadi **array/sub-doc** supaya 1 contact bisa punya >1 set external-ref (mis. seller multi-store). Ini perubahan schema + proto (`Struct`→`repeated`/message) + DTO + migration.
> - `sessionDetails` tetap dipakai untuk atribut yang benar-benar milik grup (bukan identitas reusable), kalau ada.
> - History: perubahan external-ref = history di **contact** (collection reusable), bukan field-history embedded per-conversation → lebih hemat dari sisi document growth.

| Perubahan ke audit log | `field-history` ✅ | ✅ |
| **Expose via Open API** (agar Lincah/entity discovery baca) | session-detail **TIDAK ada di `conversation.open.controller`** | 🔴 **new** (Open API exposure) |

**Revisi effort §2.3:** dari "🔴 greenfield 5-6d" → **🟡 ~2-3d** (bakukan semantics external-ref + "search existing ref" picker + **expose read path via Open API**). Fondasi CRUD+UI+index+audit sudah ada.

---

## 4. §2.4 — Entity-Based Ticket & Conversation Discovery  🔴 gap nyata

### Current State (verified)
- Ticket GET list filter (`ticket.open.controller` + `GetTicketDto`): `relationLabelKey`, `search`, `status`, `page`. **Tidak ada `contactId`/`external_client_id`/`external_store_id` filter.**
- **Ticket schema TIDAK punya `contactId`** (grep 0). Ticket link ke conversation via `conversationId?` (optional). Ticket standalone (tanpa conversation) tak punya jalur ke contact.
- Conversation punya `referenceId` + `ContactInfo[]` (contact & member contact). Discovery contact↔conversation ada; contact↔ticket **harus lewat conversationId** (dan ticket bisa tanpa conversation).

### Gap vs PDF §2.4
| Req PDF | Status | Verdict |
|---|---|---|
| Ticket findable by `contact_id`/`external_client_id`/`external_store_id` | filter tak ada; ticket tak punya contactId | 🔴 **new P0** |
| Standalone ticket (tanpa conversation) tetap ditemukan | ticket standalone ada, tapi tak terhubung ke entity | 🔴 (butuh external-ref di ticket) |
| Closed conversation tak pengaruhi discovery | discovery harus by entity, bukan by active conv | 🔴 (desain entity key) |
| 1 entity banyak ticket & conversation | perlu entity key bersama (external_client_id) di ticket + conversation | 🔴 |
| Search + status filter + custom-prop filter + sort + pagination | pagination/status/search ✅; custom-prop/external filter belum | 🟡/🔴 |
| Discovery ikut workspace + RBAC + mapped entity context | RBAC existing ✅; mapped-entity resolution belum | 🟡 |
| Tanpa manual link Ticket–Conversation | butuh entity-key join, bukan explicit link | 🔴 |

**Akar §2.4:** butuh **entity key bersama** (`external_client_id`/`external_store_id`) yang ter-stamp di **ticket** (via Custom Properties §4.2A / §1 G1-2) **dan** conversation (`sessionDetails.externalId` §2.3), lalu query discovery agregat by entity key + index. Ini **greenfield** dan jadi schedule driver §2.

> **⚠️ UPDATE 2026-10-26 (code-verified v2.7.0) — koreksi: ticket SUDAH punya contactId embedded.**
> Klaim lama "ticket TIDAK punya contactId (grep 0)" SUDAH USANG. `ticket.schema.ts` `ConversationInfo.contactInfo: TicketContactInfo` punya **`contactId` (ObjectId)** + `referenceId` (indexed) + `email` (indexed) + `name` + `phone`. Jadi **entry point entity ADA** di ticket (embedded dari conversation).
> - Yang masih gap: `GetTicketDto` **tak punya filter** `contactId`/external — filter yang ada: conversationId, ticketTypeId, status, stage, participants, dates, priority, tags, team, customFields, searchField, channel, relationLabelKey, view. Tambah clause filter by `contactInfo.contactId` / external ref = kerja 12A.
> - **Logika dependency (PM 2026-10-26):** 13A provide search contact by external ref → agent/Lincah dapat `contactId` → 12A filter ticket by `contactInfo.contactId` + external. **12A BISA dikerjakan setelah 13A.** 12A tetap valid, bukan di-drop; depends 13A (bukan 11A — 11A kini bug read-only ticket).

---

## 5. Gap Summary §2

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G2-1 | Contact external fields (`external_client_id`/`store_id`/`partner_id`/`namespace`) terstruktur + index | 🔴 P0 | new | §1 K6 identifier model |
| G2-2 | Contact search filter by external refs | 🔴 P0 | new | G2-1 |
| G2-3 | Contact backfill bulk async (Lincah mass update) | 🟡 P1 | extension | G2-1 |
| G2-4 | Audit log coverage untuk mapping change | 🟡 | verify | — |
| G2-5 | §2.3 group custom attr — **bakukan semantics external-ref + "search existing ref" picker** | 🟡 P0 | config/ext | sessionDetails (ada) |
| G2-6 | §2.3 **expose session-detail read via Open API** | 🔴 P0 | new | — |
| G2-7 | §2.4 entity key bersama (external_client/store) di **ticket** (Custom Properties) | 🔴 P0 | new | §1 G1-2, §4.2A |
| G2-8 | §2.4 discovery query/endpoint by entity key + index + RBAC | 🔴 P0 | new | G2-7, G2-1 |
| G2-9 | §2.2 Contact Merge verified | 🟡 P1 | new | — |

**Reuse-ready (koreksi):** Contact upsert (§2.1), no-auto-merge model (§2.2), **group custom attr CRUD+UI+audit (§2.3 inti)**, ticket list pagination/status/search (§2.4 sebagian).

---

## 6. Dependency Map §2

1. **Satu identifier model** (`external_client_id`/`store_id`/`partner_id`/`namespace`) harus dilahirkan di §1 (K6) → dipakai: contact (G2-1), ticket Custom Properties (G2-7/§4.2A), conversation group (`sessionDetails.externalId`, ada). Jangan 3 field berbeda.
2. **§2.4 discovery** = puncak dependency: butuh entity key ter-stamp di contact + ticket + conversation, lalu agregasi. Tanpa G2-1 + G2-7, §2.4 tak bisa jalan.
3. **§2.2 entity-based-history-tanpa-merge** = konsumen §2.4, bukan fitur mandiri.
4. **§3 (Detail UI)** = konsumen §2.4 (menampilkan related tickets/conversations by entity).

Urutan build logis: **identifier model (§1) → contact external fields + search (§2.1) + ticket external stamp (§4.2A) → entity discovery (§2.4) → detail UI (§3)**. §2.3 group attr jalan paralel (fondasi sudah ada).

---

## 7. Open Questions §2

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-2a | "Entity" discovery = resolve by `external_client_id`? `external_store_id`? keduanya? hierarki client>store? | PM + Architecture |
| OQ-2b | External fields di contact: promote dari `metaData` ke field terstruktur, atau sub-doc `externalRefs{}` indexed? | BE |
| OQ-2c | §2.3 — reuse `sessionDetails` collection apa adanya, atau collection khusus bernama konvensi (mis. `__lincah_entity`) dengan field standar? | PM + BE |
| OQ-2d | §2.4 — ticket dapat entity key via Custom Properties (§4.2A) vs field `contactId` baru vs keduanya? | Architecture |
| OQ-2e | Discovery query perf: agregasi lintas ticket+conversation by entity key — index strategy, pagination cursor (zero-tolerance perf) | BE + DevOps |
| OQ-2f | Expose §2.3 session-detail via Open API: read-only untuk Lincah atau juga write? (PDF: mapping oleh internal support, bukan Lincah auto) | PM |

---

## 8. Verdict & Next

**§2 = PROCEED, dengan revisi effort turun di §2.3 (fondasi shipped) tapi §2.4 tetap greenfield P0 berat.** 

- **§2.1:** upsert reuse; external fields + searchable index = new P0.
- **§2.2:** model selaras; merge P1 (sesuai PDF).
- **§2.3:** **inti sudah shipped** (sessionDetails CRUD+UI+index+audit) — hanya perlu semantics external-ref + Open API exposure (~2-3d, bukan 5-6d).
- **§2.4:** greenfield P0, schedule driver — butuh entity key bersama + discovery query. Gating pada identifier model (§1).

**Next:** lock OQ-2a..2f (terutama identifier model OQ-2b/2d — bersama §1 OQ-1a) → lanjut breakdown §3 (Detail UI, konsumen §2.4) atau §4 (Custom Properties, pasangan §2.4).

---

## 9. Files Referenced

| File | Checked |
|---|---|
| `apps/people-service/src/app/schemas/client-contact.schema.ts` | `referenceId`/`metaData`/`phone`/`email`/`isGroup` + indexes; no external_* fields |
| `apps/people-service/src/app/services/client-contact.service.ts:170` | `buildSearchFilter` = email/name/phone/phoneLast4 only; `upsertContact`, `getByReferenceId` |
| `apps/api-gateway/src/app/client-contact/client-contact.open.controller.ts` | `POST` upsert open API |
| `apps/conversation-service/src/app/schemas/conversation.schema.ts:289-342,526` | `CustomAttributeCollection`/`CustomAttributeField` (indexed value, readOnly), `sessionDetails[]`, `isGroup` |
| `apps/api-gateway/src/app/conversation/conversation.controller.ts:2288-2489` | session-detail collections+fields CRUD + field-history (internal gateway) |
| `apps/api-gateway/src/app/conversation/conversation.open.controller.ts` | session-detail NOT exposed in Open API |
| FE `apps/omnichannel/.../chat-detail/custom-attribute/*` | Collection/Field UI shipped |
| `apps/api-gateway/src/app/ticket/ticket.open.controller.ts` | GET list filter = relationLabelKey/search/status/page; no contactId/external |
| `apps/ticket-service/src/app/schemas/ticket.schema.ts` | no `contactId` field; link via `conversationId?` |
