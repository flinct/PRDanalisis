# Summary — 2026-11-06 — Heavy message load di room tidak pernah di-close (28.500+ msg)

## Task
Analisa defect: loading message berat pada 1 conversation room yang tidak pernah di-close, menampung 28.500+ message.

## Rule/Memory dibaca
- `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
- `Memory/global-memory.md`, `Memory/README.md`
- skill `satuinbox-existing-domain-audit`

## Repo
- BE `v2.8.3` `47a7693b` (`C:/Users/.../Desktop/BE satuinbox/omnichannel-satuinbox-be`)
- FE `v2.8.3` `5f50d761` (`C:/Users/.../Desktop/FE satuinbox/omnichannel-satuinbox-fe`)

## Temuan (code-verified) — 3 root cause menumpuk
- **RC-1 FE render:** `ConversationChatRoomMessage.tsx:59-86` InfiniteScroll + `combinedItems.map` mount SEMUA bubble ke DOM. `@tanstack/react-virtual` ada di deps tapi 0 dipakai. `chatroomMessages` = `flatMap(all pages)` tanpa cap (`use-chat-room-message.ts:105`).
- **RC-2 FE fetch:** path default room (tanpa unread anchor) pakai offset `page+1` (`use-message.service.ts:89-93` + `useQueryWithSession.ts:58-65`), bukan cursor. Cursor-window hanya aktif saat ada unread anchor resolved (`use-chat-room-source.ts`).
- **RC-3 BE query:** `buildAggregatePipeline` (`libs/common/.../repositories/index.ts:716-742`) `$facet.totalCount:[{$count}]` dihitung tiap request → scan ~28.500 dok/fetch. `$skip` tumbuh (diperparah RC-2). Index `(conversationId,timestamp,_id)` sudah ada (ticket 4522).

## Rekomendasi
- P0 RC-1 (virtualisasi react-virtual, API tak berubah), P0 RC-3 (skip $count di hot path, hasNext via limit+1), P1 RC-2 (cursor di path default), P2 sliding-window state, P3 index (profiling dulu). Decision: Proceed with conditions.

## Output
`Assessments/conversation/heavy-message-room-load/heavy-message-room-load-qa-assessment.md`
