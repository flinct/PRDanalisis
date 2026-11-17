# Assessment Report — Loading Message Berat di Room Tidak Pernah Di-close (28.500+ Message)

- **Domain:** Conversation (Room / Message rendering)
- **Tipe:** Defect investigation + performance impact analysis
- **Owner:** Analyst — PM: Dany Christian — Eng Lead: Naftal Yunior
- **Tanggal:** 2026-11-06
- **Status produk:** code-verified
- **Baseline kode:** BE `v2.8.3` `47a7693b` (tag `prod-2.8.3.1`), FE `v2.8.3` `5f50d761`
- **Artifact path:** `Assessments/conversation/heavy-message-room-load/heavy-message-room-load-qa-assessment.md`

---

## 1. Ringkasan Eksekutif

Room yang tidak pernah di-close menumpuk 28.500+ message. Loading berat **bukan** disebabkan satu bug tunggal, melainkan **tiga penyebab independen yang saling menumpuk**, dua di FE dan satu di BE:

| # | Lapisan | Penyebab | Dampak dominan |
|---|---------|----------|----------------|
| **RC-1** | **FE render** | `InfiniteScroll` + `combinedItems.map()` merender SEMUA message terakumulasi ke DOM — **tidak ada virtualization** | Browser freeze / memory, makin parah tiap scroll-up |
| **RC-2** | **FE fetch** | Path default room (tanpa unread anchor) pakai **offset pagination** (`page: pageParam`, `page+1`) — bukan cursor | Query BE makin lambat tiap page (skip tumbuh) |
| **RC-3** | **BE query** | `$facet.totalCount: [{ $count }]` dihitung **setiap** request message | Scan ~28.500 dok per fetch, konstan berat |

Catatan penting: BE **sudah** dioptimasi sebagian (lookups dipindah setelah `$skip/$limit`, index `(conversationId, timestamp, _id)` sudah ada untuk ticket 4522), dan FE **sudah** punya path cursor-window yang benar — tetapi path tersebut **hanya aktif ketika ada unread anchor**. Room yang dibuka tanpa unread (kasus umum room lama) jatuh ke path offset lama.

Zero-tolerance perf user terpenuhi dengan catatan: perbaikan RC-1 dan RC-3 bisa dilakukan **tanpa** mengubah kontrak existing service, sehingga tidak ada risiko regresi ke room normal.

---

## 2. Bukti (code-verified)

### RC-1 — FE merender seluruh message tanpa virtualization

`apps/omnichannel/components/molecules/conversations/chat-room/ConversationChatRoomMessage.tsx:59-86`

```tsx
<InfiniteScroll dataLength={combinedItems.length} next={onLoadMore} hasMore={hasMore} inverse ...>
  {combinedItems.map((item, index) => (
    <MessageItem key={...} item={item} ... />
  ))}
</InfiniteScroll>
```

- `react-infinite-scroll-component` me-mount **semua** item ke DOM; tidak ada windowing.
- `combinedItems` berasal dari `useCombinedItems({ messages })` yang memproses **seluruh** array (`use-combined-items.ts`): `groupItemsByDate`, `Math.min(...messages.map(...))`, enrich mention per item.
- `chatroomMessages` (sumber `messages`) = akumulasi semua page: `use-chat-room-message.ts:105` → `data.pages.flatMap((page) => page.items)`. **Tidak ada cap jumlah page.**
- **Dependency `@tanstack/react-virtual@^3.13.12` SUDAH ada di `package.json` tetapi 0 dipakai** di seluruh komponen chat room (hanya muncul di output `.next/`). Virtualizer terpasang tapi tidak dirangkai.

Konsekuensi: scroll-up terus menambah 50 bubble baru ke DOM tiap page, bersama re-run `useMemo` `groupItemsByDate` atas array yang terus membesar. Di 28.500 message, cukup beberapa belas kali scroll untuk membuat DOM ribuan node → jank / freeze / memory spike.

### RC-2 — Path default room memakai offset pagination

Pemilih sumber: `hooks/conversation/message-handler/use-chat-room-source.ts:86-111`
- `isWindow` (cursor, benar) hanya aktif bila anchor unread **resolved** (`toWindowAnchor`, status `resolved` + id/timestamp/readBoundary lengkap).
- Selain itu → `useInfiniteConversationMessages` (path default).

Path default: `services/conversation/use-message.service.ts:89-93`
```ts
return useInfiniteQueryWithSession<Message, ErrorResponse>({
  queryFn: (pageParam) =>
    getMessagesByConversationId({ conversationId, limit, page: pageParam }),
  ...
})
```
Default param pager: `packages/react-query/src/hooks/useQueryWithSession.ts:58-65`
```ts
const defaultGetNextPageParam = (lastPage) =>
  lastPage.pagination.hasNext ? lastPage.pagination.page + 1 : undefined
// initialPageParam = 1
```
→ Mengirim `page: 1, 2, 3, ...` ke `GET /conversation/:id/messages`. BE menerjemahkan ke `$skip = (page-1) * 50` (lihat RC-3). Room lama tanpa unread = selalu path ini.

Cursor-window (`useAnchoredMessageWindow`, `message-window.ts`) sudah benar pakai `beforeId/beforeTimestamp` + `afterId/afterTimestamp`, tetapi **tidak menjangkau kasus ini**.

### RC-3 — BE menghitung `$count` penuh tiap request

`apps/conversation-service/src/app/repositories/message.repository.ts:65-135` memanggil `paginateAggregate`.

`libs/common/src/lib/repositories/index.ts:716-742` (`buildAggregatePipeline`):
```ts
const skip = (safePage - 1) * safeLimit;
const facetPipelines = {
  items: [{ $skip: skip }, { $limit: safeLimit }],
  totalCount: [{ $count: 'count' }],   // ← dihitung setiap request
};
return [ ...pipeline, { $sort: sort }, { $facet: facetPipelines } ];
```

- Cabang `totalCount` menjalankan `$count` atas **seluruh** hasil `$match` (semua message di room) pada **tiap** fetch — termasuk tiap scroll-up. Di room 28.500 ini = full index scan tiap kali.
- `aggregate.allowDiskUse(true)` (`index.ts`) menandakan pipeline ini memang bisa tumpah ke disk pada koleksi besar.
- `$skip` tumbuh linear dengan page → MongoDB tetap memindai + membuang `skip` dokumen sebelum `$limit` (RC-2 memperberat ini). Index `(conversationId, timestamp, _id)` membantu `$sort`, tetapi `$skip` tinggi + `$count` penuh tetap mahal.

Index yang tersedia (`message.schema.ts:376-386`):
```ts
MessageSchema.index({ conversationId: 1, tempMessageId: 1 });
MessageSchema.index({ conversationId: 1, timestamp: 1, _id: 1 }); // ticket 4522 cursor
```

---

## 3. Diagram

### 3.1 Rantai penyebab (end-to-end)

```mermaid
flowchart TD
  A["Room tidak pernah di-close\n28.500+ message"] --> B{Ada unread anchor\nresolved?}
  B -- "Ya (jarang utk room lama)" --> C["useAnchoredMessageWindow\ncursor beforeId/beforeTimestamp\n(OK, ringan)"]
  B -- "Tidak (kasus umum)" --> D["useInfiniteConversationMessages\npage = 1,2,3... (OFFSET) [RC-2]"]
  D --> E["BE findByConversationId\n$facet: items[$skip,$limit] + totalCount[$count] [RC-3]"]
  E --> F["Mongo: $skip tumbuh + $count\nscan ~28.500 dok tiap fetch"]
  C --> G["FE: chatroomMessages = flatMap(all pages)\nTANPA cap"]
  D --> G
  G --> H["useCombinedItems: groupItemsByDate\natas SELURUH array (makin besar)"]
  H --> I["InfiniteScroll + map()\nmount SEMUA bubble ke DOM [RC-1]"]
  I --> J["DOM ribuan node\nfreeze / memory spike / jank"]
```

### 3.2 Flow aktual vs sesudah perbaikan (per lapisan)

```mermaid
flowchart LR
  subgraph NOW["SEKARANG"]
    N1["Fetch: page+1 (skip)"] --> N2["BE: $count penuh tiap request"] --> N3["Render: semua bubble di DOM"]
  end
  subgraph AFTER["SESUDAH"]
    A1["Fetch: cursor beforeId/ts\n(samakan dgn window path)"] --> A2["BE: skip $count saat cursor\n(hasNext via limit+1)"] --> A3["Render: virtualizer\n(react-virtual yg sudah terpasang)"]
  end
```

---

## 4. Impact & Blast Radius

| Dimensi | Penilaian |
|---|---|
| **Behavior** | Tidak ada perubahan fungsional yang diinginkan; hanya performa. Perbaikan harus transparan ke room normal. |
| **Performance/Reliability** | Penyebab utama keluhan. Memburuk monotonik terhadap jumlah message & jumlah scroll. |
| **Data** | Tidak ada perubahan skema wajib. (Opsional: index tambahan — lihat §5.) |
| **Interfaces** | RC-1 & RC-3 dapat diperbaiki tanpa mengubah kontrak API. RC-2 mengubah strategi paging FE pada path default (perlu regression). |
| **Concurrency/Realtime** | Socket insert hanya saat `isNewerExhausted` (`use-chat-room-message.ts:91`). Virtualization & cursor tidak boleh merusak insert pesan live di ujung terbaru. |
| **UX** | Harus menjaga: scroll-to-unread anchor, "jump to latest", reverse/inverse scroll, date separator, unread separator. |

**Regression-sensitive (wajib diuji):** scroll-up load older, insert socket di latest, jump-to-latest release window (`useJumpToLatestMessages`), reply jump-to-quoted (`usePendingJumpMessage`), room kecil (<50), room sedang, dan room ekstrem (28.500).

---

## 5. Rekomendasi (prioritas)

**Decision: Proceed with conditions** — perbaiki berlapis, mulai dari yang paling berdampak & paling aman.

### P0 — RC-1: Virtualisasi daftar bubble (dampak terbesar, risiko paling terkendali)
- Rangkai `@tanstack/react-virtual` (sudah ada di deps) pada `ConversationChatRoomMessage` / container `scrollableChatDiv`, menggantikan mount penuh `combinedItems.map`.
- Pertahankan `inverse`/`column-reverse` dan `scrollableTarget`. Gunakan dynamic size measurement (tinggi bubble variatif: teks, media, album, email, reply).
- Tidak mengubah API BE. Risiko terbatas ke komponen render.

### P0 — RC-3: Hentikan `$count` penuh pada fetch message room
- Tambah opsi di `paginateAggregate` / jalur `findByConversationId` untuk **melewati** cabang `totalCount` ketika caller cursor-based (room chat tidak butuh `total`/`totalPages`, hanya `hasNext`).
- `hasNext` cukup dideteksi via pola `limit + 1` (sudah dipakai di `findAccountChannelMentions:676`). Ini menghapus full-collection `$count` dari hot path.
- Backward-safe: endpoint lain yang butuh `total` tetap pakai default.

### P1 — RC-2: Samakan path default room ke cursor
- Ubah `useInfiniteConversationMessages` agar memakai `beforeId/beforeTimestamp` (seperti `useAnchoredMessageWindow`) alih-alih `page+1`, sehingga **semua** room — dengan/tanpa unread — bebas dari `$skip`.
- Alternatif minimal: selalu masuk window path dengan anchor = latest message saat unread = 0.
- Perlu regression penuh paging dua arah.

### P2 — Guard akumulasi DOM/state (opsional, pelengkap virtualization)
- Batasi jumlah page yang disimpan di memori (sliding window) agar `flatMap` + `groupItemsByDate` tidak memproses array tak terbatas saat sesi scroll panjang.

### P3 — Index (validasi dulu)
- Index `(conversationId, timestamp, _id)` sudah ada untuk cursor. Jika setelah P0–P1 masih ada query by `createdAt` default, pertimbangkan cover index sesuai sort final. **Jangan tambah index tanpa profiling** (biaya tulis pada koleksi message besar).

---

## 6. Recovery & Validasi

- **Deteksi:** profiling query message (`explain`) di room besar + FE performance trace (DOM node count, long task) sebelum/sesudah.
- **Containment:** semua perbaikan berlapis & independen; P0 dapat dirilis lebih dulu tanpa menunggu P1.
- **Rollback:** tiap item reversible (feature-flag FE untuk virtualizer; flag `skipCount` BE default-off di jalur lain).
- **Exit criteria:** buka room 28.500 message < target waktu interaktif; scroll-up tidak menaikkan DOM node secara tak terbatas; `$count` hilang dari hot path message; room normal tidak mengalami regresi perilaku.

---

## 7. Open Questions

1. Apakah ada kebutuhan menampilkan `total` message di UI room? Jika tidak, RC-3 aman sepenuhnya.
2. Target angka perf (waktu interaktif open room, batas DOM node) — perlu PM/Eng tetapkan sebagai exit criteria.
3. Apakah offset path (`useInfiniteConversationMessages`) masih dipakai pemanggil lain selain room chat (mis. ticket create flow via `newTicketId`)? Perlu dicek sebelum RC-2 diganti kontraknya.
