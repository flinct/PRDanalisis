# Summary — 2026-11-09 Realtime Delivery Unreliable (Poin #1)

## Konteks
Keluhan production SatuInbox (4 gejala) dilaporkan via WP #5303. User minta: buat Assessment Report, link ke WP #5303 dulu, bahas **poin #1** (balasan agent tak muncul tanpa reload).

## Yang dikerjakan
1. Analisa 2 Chrome DevTools trace (`143136` kotor Jam.dev, `144717` bersih). Bottleneck main-thread: fungsi `z @ c2e3ffe170d631ee.js:1:7127` ~3s, TBT ~5s, LCP ~6s.
2. Verifikasi kode FE `v2.8.3` `5f50d761` jalur socket→store.
3. Tulis Assessment Report: `Assessments/conversation/realtime-delivery-unreliable/realtime-delivery-unreliable-qa-assessment.md`.
4. Push comment temuan poin #1 ke WP #5303.

## Temuan poin #1 (code-verified)
3 root cause menumpuk:
- **RC-1 (primary, Bug):** `use-conversation-socket-event.ts:211` — `return isNewerExhausted ? [message, ...messages] : messages`. Pesan socket baru di-DROP diam-diam saat `isNewerExhausted===false` (window/anchored/scroll-up). → reload baru muncul.
- **RC-2 (Task):** infinite query `setQueryData` tak re-render; ditambal dual-write Zustand yang dijaga guard RC-1 → dua-duanya gagal.
- **RC-3 (Bug/Task):** listener terikat `isConnected`; reconnect hanya re-queue outbound, tak catch-up refetch inbound terlewat.

Tautan ke #5303: room besar sering dibuka mode window → `isNewerExhausted=false` → poin #1 paling sering di room besar. Jadi #4 memperparah #1.

## Scope
Poin #1–#3 di LUAR scope #5303 (yang hanya load room besar). Rekomendasi: WP payung terpisah untuk cluster realtime. Pending keputusan PM.

## Next
- Semua 3 poin realtime (balasan tak muncul, double-send, status stuck) + poin #4 (load, #5303) sudah dianalisis.
- Keputusan PM: tetap di #5303 atau buat WP payung "Realtime delivery unreliable (Conversation)" dengan child per poin.

---

## Poin #3 — Status stuck / segitiga merah (code-verified FE 5f50d761 + BE 47a7693b)
Assessment: `Assessments/conversation/message-status-stuck/message-status-stuck-qa-assessment.md`. Comment WP #5303: activity #32204 + #32205.

**Root cause:** `useUpdateStatusMessage` (RQ cache status bubble) match **BY id ONLY** (`use-update-status-message.ts`). Optimistic entry yang belum di-promote (id masih = tempMessageId) tak match status event (id = real mongo _id) → status stuck sampai refresh. Jalur lain (useUpdateMessage, Zustand updateOrInsertRegularMessage, useUpdateLatestMessageStatus) SUDAH match by id OR tempMessageId — hanya status bubble yang salah.
- Segitiga merah = markMessageAsFailed (ACK timeout 8s) set FAILED spekulatif.
- Diperparah poin #1: jika `message` event (promote) ter-drop guard window, entry tak dapat real id → status by-id gagal selamanya.

**Fix:** RC-1a samakan matching ke id OR tempMessageId (~1 baris, perf 0). RC-3 (list vs bubble) otomatis beres. RC-2 teratasi via fix poin #1/#2.

## Kesimpulan cluster realtime (3 poin)
Satu cluster saling menguatkan. Semua fix utama FE-only, perf ~0 kecuali poin #2 (BE SET NX + unique index). Comment activity: #32189, #32199 (poin1), #32200 (poin2), #32204/#32205 (poin3).

## Child WP dibuat (parent #5303, Bug, Urgent, prod-2.8.4)
- **#5321** RLT-1 Balasan/inbound socket tak muncul di window (silent drop) + tak ada badge (FE)
- **#5322** RLT-2 Double-send outbound: dedup tempMessageId non-atomik (BE)
- **#5323** RLT-3 Status message stuck/segitiga merah: update match by id only (FE)

Parent #5303 kini punya 6 child: RC-1/2/3 (5304-5306, load room besar) + RLT-1/2/3 (5321-5323, realtime delivery).

---

## Poin #2 — Double-send (code-verified FE 5f50d761 + BE 47a7693b)
Assessment: `Assessments/conversation/double-send-outbound/double-send-outbound-qa-assessment.md`. Comment WP #5303: activity #32200.

**Root cause:** BE dedup by tempMessageId 3-lapis (L1 gateway Redis, L2 service Redis 10-min, L3 DB findOne) TAPI **non-atomic check-then-act** + key di-SET sesudah persist (`message.service.ts:200`) → race window antar retry FE.
- `cacheService.set` plain SET bukan SET NX (`redis-cache.service.ts:108`)
- index `{conversationId,tempMessageId}` NON-unique (`message.schema.ts:376`)
- FE retry: ACK_TIMEOUT=8000, MAX_SEND_ATTEMPTS=3; ACK >8s pada kondisi lambat → emit ulang.

**Fix:** RC-1a atomic SET NX sebelum persist (primary, perf ~0) + RC-1b unique partial index (jaring, hati2 migrasi). RC-2 naikkan ACK timeout (kurangi trigger). RC-3 FE dedup render final.
