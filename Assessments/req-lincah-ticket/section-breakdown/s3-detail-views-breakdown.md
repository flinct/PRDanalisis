# §3 Contact Detail, Conversation Room & Ticket Detail — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§3** (P0, UI Enhancement) — 3 halaman + 9 requirements.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** FE `omnichannel-satuinbox-fe` branch `data-cy` + BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §3:** **Mostly FE-reuse — fondasi 3 halaman + collapse/Lihat-Semua + pagination SUDAH ADA.** Gap inti = (a) pembedaan eksplisit **"All Related Tickets" vs "Tickets Linked to This Conversation"**, dan (b) sumber "All Related" = **entity-based discovery (§2.4)** yang belum ada. **§3 GATING pada §2.4.**

---

## 0. Posisi §3 dalam dependency

§3 = **pure konsumen §2.4**. Semua "related/history lintas entity" yang diminta §3 butuh data dari entity discovery (§2.4). Yang murni FE-reuse hanya **"Linked to This Conversation"** (conversationId-scoped, sudah ada). "All Related" (lintas conversation/entity) **tidak bisa dibangun sebelum §2.4**.

```
§2.4 Entity Discovery (BE, greenfield)  ──feeds──>  §3 "All Related" views (FE)
§ existing conversationId-scope        ──feeds──>  §3 "Linked to This Conversation" (FE, ada)
```

---

## 1. Requirement §3 (9 butir) vs Current State

Legend: ✅ reuse · 🟡 FE extension · 🔴 blocked by §2.4.

| # | Req PDF §3 | Current State (verified) | Verdict |
|---|---|---|---|
| 1 | Conversation Room tampil **Active Tickets** sebagai default | `ConversationLinkedTicketsContent` fetch by `conversationId`, `totalCount`, collapse `MAX_SHOW_TICKET_NOT_EXPANDED` ✅; filter "active" (status open) belum eksplisit | 🟡 FE (tambah active-filter default) |
| 2 | Bedakan **All Related Tickets** vs **Tickets Linked to This Conversation** | hanya "linked to this conversation" (conversationId-scoped). "Related" = via relation-label/search (`relatedTickets` i18n di domain search), bukan satu surface pembeda | 🔴 **blocked §2.4** (All Related = entity discovery) |
| 3 | Sidebar compact; history lengkap via **Lihat Semua** | `isShowAll` prop + collapse limit + "lihat semua" ✅ (linked-tickets, relation-conversation) | ✅ reuse |
| 4 | Ticket Detail tampil conversation aktif dari **external entity relevan** | `RelationConversationList` (`useRelationConversations(relationLabelKey)`) — tapi via **relation label manual**, bukan external entity | 🔴 **blocked §2.4** |
| 5 | Agent pindah Ticket ↔ Conversation | `handleSelectConversation` + router push ✅ (ContactHistoryTab, RelationConversationList) | ✅ reuse |
| 6 | Satu conversation banyak ticket | linked-tickets list sudah many ✅ | ✅ |
| 7 | Closing conversation tak ubah ticket status | ticket lifecycle independen (§1 K4, `conversationId?` optional) ✅ | ✅ (verify UI) |
| 8 | WhatsApp Group: tampil active related tickets relevan; history via dialog/detail | group conversation ada; sidebar content sama; "related tickets relevan" untuk group = butuh entity map (§2.3/§2.4) | 🔴 **blocked §2.3+§2.4** |
| 9 | Semua daftar mendukung pagination + existing permission | Contact history `useGetFetchContactConversationHistory` paginated; RelationConversationList `loadMore`/`hasMoreItems` ✅; RBAC existing ✅ | ✅ reuse |

---

## 2. Current State per Halaman (verified)

### 2.1 Contact Detail
- **FE:** `contacts/detail/ContactDetailForm.tsx`, `ContactDetailSheet.tsx`, **`ContactHistoryTab.tsx`**.
- `ContactHistoryTab`: `useGetFetchContactConversationHistory(contactId)` → **paginated** (`data.pages.flatMap`), contextual-history mode (`area + teamInboxId`), `ReferenceHistoryItem` (by sourceType), click → `handleSelectConversation` + route ke inbox.
- **Status:** Conversation History by contact ✅ shipped. **Ticket History by contact** = belum eksplisit (butuh §2.4 ticket-by-contact; ticket tak punya `contactId`).
- PDF §3 default view Contact Detail = "Contact Information, Active Tickets, Active Conversations" + "Lihat Semua → Seluruh Ticket/Conversation History". **Conversation sisi ada; Ticket sisi blocked §2.4.**

### 2.2 Conversation Room (sidebar)
- **FE:** `ConversationLinkedTicketsContent` (isShowAll, conversationId-scoped, totalCount, collapse), `ConversationHistoryContent/Detail/SplitView`, `RelationLabelSection`.
- **Status:** "Tickets Linked to This Conversation" ✅. "All Related Tickets" (lintas conversation/entity) = belum, butuh §2.4.

### 2.3 Ticket Detail
- **FE:** `RelationConversationList` (`useRelationConversations(relationLabelKey)`, isShowAll, loadMore, hasMoreItems), `ConversationHistoryItem` reuse.
- **BE:** relation-label discovery (`bulkApplyRelationLabel`, `relationLabels[]`, label-scoped query) ✅ — tapi **relation = label manual**, bukan auto entity.
- **Status:** "Linked Conversations via relation label" ✅. "Active Related Conversations dari external entity" = butuh §2.4.

---

## 3. Gap Inti §3

### Gap-A: "All Related" vs "Linked to This Conversation" (butir 2)
Saat ini FE punya **satu** konsep: linked-to-this (conversationId-scoped) + relation-label (manual). PDF minta **dua konsep berdampingan**:
- **Linked to This Conversation** = ticket yang punya `conversationId` ini. ✅ ada.
- **All Related Tickets** = semua ticket untuk **external entity yang sama** (lintas conversation, termasuk standalone). 🔴 butuh §2.4 entity discovery.

**Konsekuensi:** tanpa §2.4, "All Related" hanya bisa di-approx via relation-label manual — **bukan** entity-based otomatis seperti diminta PDF ("tanpa manual linking").

### Gap-B: Sumber data "related" (butir 4, 8)
"Related" existing = `relationLabelKey` (manual label). PDF §3/§2.4 = **otomatis by external entity** (`external_client_id`/`store_id`). Dua sumber berbeda:
- Relation-label: agent/Lincah tempel label → query by label. (ada)
- Entity-based: stamp external ref di ticket/conversation → query by entity key. (§2.4, belum)

PDF butir 7 §2.4 eksplisit: "Tidak mengharuskan API manual link". Jadi §3 harus pakai **entity-based**, bukan relation-label manual.

### Gap-C: Ticket History by Contact (Contact Detail)
`ContactHistoryTab` punya conversation history by contact; **ticket history by contact belum** — karena ticket tak punya `contactId` (§2.4 G2-7). Blocked §2.4.

### Gap-D: Group handling (butir 8)
Group conversation render sidebar sama, tapi "active related tickets relevan untuk group" butuh group↔entity mapping (§2.3 `sessionDetails.externalId`) → lalu entity discovery (§2.4). Dua dependency.

---

## 4. Gap Summary §3

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G3-1 | UI pembedaan tab/section "All Related Tickets" vs "Linked to This Conversation" | 🔴 P0 | FE new | §2.4 (All Related data) |
| G3-2 | Data source "All Related" = entity discovery (bukan relation-label manual) | 🔴 P0 | BE §2.4 | G2-8 |
| G3-3 | Ticket History by contact di Contact Detail | 🔴 P0 | FE+BE | §2.4 ticket-by-contact (G2-7) |
| G3-4 | Active-ticket default filter di sidebar (status open) | 🟡 P0 | FE | — |
| G3-5 | Group: active related tickets relevan + history dialog | 🔴 P0 | FE | §2.3 + §2.4 |
| G3-6 | Closing conversation tak ubah ticket status — verify di UI | 🟡 | verify | §1 K4 (ada) |

**Reuse-ready:** collapse/Lihat-Semua (`isShowAll`), pagination (Contact history + RelationConversationList), Ticket↔Conversation navigation, "Linked to This Conversation" list, RBAC scoping.

---

## 5. Verdict & Sprint Note

**§3 = FE-heavy TAPI sebagian besar blocked §2.4.** Yang bisa jalan **tanpa §2.4**: active-ticket default filter (G3-4), verify close-conversation behavior (G3-6), polish collapse/pagination. **Yang inti PDF (All Related entity-based, ticket-by-contact, group related) = hard-blocked §2.4 + §2.3.**

**Implikasi sprint:** §3 **tidak boleh dijadwalkan sebelum §2.4 GO**. Kalau dipaksa paralel, FE hanya bisa pakai relation-label manual sebagai stub — yang justru **bertentangan** dengan PDF ("tanpa manual linking"). Jadwalkan §3 **setelah / overlap-akhir** §2.4.

**Effort indikatif §3 (setelah §2.4 ready):** ~5-7 FE-day (2 tab/section All-Related vs Linked + ticket-by-contact view + group handling + wiring entity discovery). Tanpa §2.4: hanya ~2d polish (G3-4/G3-6).

---

## 6. Open Questions §3

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-3a | "All Related" vs "Linked" — dua tab, dua section, atau toggle? Di ketiga halaman konsisten? | PM + UI |
| OQ-3b | "Related" definisi final = by `external_client_id`? termasuk standalone ticket tanpa conversation? (sinkron OQ-2a) | PM + Architecture |
| OQ-3c | Contact Detail "Active Tickets" — ticket-by-contact via entity key (§2.4) atau perlu field `contactId` di ticket? (sinkron OQ-2d) | Architecture |
| OQ-3d | Group §3.8: "active related tickets relevan" untuk group = resolve dari `sessionDetails.externalId` → entity discovery? | BE + PM |
| OQ-3e | Retensi "Lihat Semua" history: cap jumlah + cursor pagination (perf, bisa 100+ ticket per entity) | BE |

---

## 7. Files Referenced

| File | Checked |
|---|---|
| FE `contacts/detail/ContactHistoryTab.tsx` | `useGetFetchContactConversationHistory` paginated + contextual history + nav |
| FE `conversations/chat-detail/content/ConversationLinkedTicketsContent.tsx` | `isShowAll`, conversationId-scoped, `totalCount`, `MAX_SHOW_TICKET_NOT_EXPANDED` |
| FE `conversations/chat-detail/relation-label/RelationConversationList.tsx` | `useRelationConversations(relationLabelKey)`, isShowAll, loadMore/hasMoreItems |
| FE `conversations/chat-detail/content/ConversationHistoryContent.tsx` | ConversationHistoryItem/Skeleton reuse |
| FE `hooks/search/use-global-search.ts` | search tickets/conversations (related via search/label) |
| i18n `search/{en,id}.json:103` | `relatedTickets` string lives in SEARCH domain (not entity-based) |
| BE `ticket-service/.../ticket.service.ts:4496,4552` | `bulkApplyRelationLabel`/`bulkUnlinkRelationLabel` (manual label, not entity) |
| BE `ticket.open.controller.ts` + `ticket.schema.ts` | list filter no contactId/external; ticket no contactId field (§2.4 dep) |
