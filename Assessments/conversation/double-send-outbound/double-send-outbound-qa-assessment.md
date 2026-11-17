# Assessment Report — Double-Send Outbound Message (Conversation)

**Domain:** Conversation V2
**Owner:** Analyst
**Author:** Dany Christian (Product Manager)
**Engineering Lead:** Naftal Yunior
**Status:** Draft v0 — Poin #2 (send chat terkirim 2× padahal kirim 1×)
**Linked WP:** OpenProject #5303 (di-link sementara sesuai instruksi; di luar scope #5303)
**Code baseline:** FE `v2.8.3` `5f50d761`, BE `v2.8.3` `47a7693b`
**Tanggal:** 2026-11-09

---

## 1. Keluhan
Agent kirim pesan **1×**, tapi recipient/room menerima **2×**.

## 2. Scope Boundary
Bagian dari cluster realtime-delivery (poin #1–#3), **bukan** scope WP #5303 (load room besar). Dibahas terpisah; lihat Assessment `realtime-delivery-unreliable`.

---

## 3. Alur Send (code-verified)

**FE:** `useChatroomTextMessage.handleSendTextMessage` → optimistic cache + `savePendingMessage` + `handleOutboundMessage` → `addToQueue` (`useConversationSocketEmitter`) → drain (`useSocketEmitterBase`) → `emitConversationWithAck` = `socket.timeout(8000).emit(OUTBOUND_MESSAGE, {tempMessageId,...})`.

**Retry FE** (`use-socket-emitter-base.ts`): `ACK_TIMEOUT=8000`, `MAX_SEND_ATTEMPTS=3`. Bila `emitOutbound` return `false` (ACK timeout/err/`success:false`) dan belum 3× → `requeue` → **emit ulang payload identik** (`tempMessageId` sama).

**BE dedup by `tempMessageId`** (3 lapis):
- **L1** gateway Redis `exists` — `conversation.service.ts:87` (`handleOutboundMessage`)
- **L2** service Redis 10-min `exists` — `message.service.ts:1197` (`checkOutboundDuplicateInCache`)
- **L3** DB `findOne({conversationId, tempMessageId})` — `message.service.ts:1226` (`checkOutboundDuplicateInDatabase`), + re-emit status existing ke client.

Urutan `sendMessageFromConversation` (L169-200): **check dup → persist (`createOutboundMessage`) → `saveOutboundMessageKey` (set key) → kirim WA**.

---

## 4. Root Cause

### RC-1 🔴 (primary) — Race window: dedup non-atomic (check-then-act)
Semua lapis = **read-then-write tak atomic**, dan key/record baru ditulis **setelah** persist (`saveOutboundMessageKey` di L200, sesudah `createOutboundMessage` L182).

Skenario: retry FE emit ke-2 tiba **sebelum** request ke-1 selesai persist+saveKey (request ke-1 lambat / under load / ACK ke-1 hilang padahal server masih proses):
1. Req#2 L1 `exists` → false (key belum di-set oleh req#1)
2. Req#2 L2 `exists` → false (idem)
3. Req#2 L3 `findOne` → null (req#1 belum commit)
4. → Req#2 lolos semua lapis → **message ke-2 dibuat + WA send ke-2**.

Bukti non-atomic:
- `cacheService.set` = `this.client.set(key, data, 'EX', ttl)` (`redis-cache.service.ts:108`) — **plain SET, bukan `SET NX`**. Tidak ada atomic claim.
- Index `MessageSchema.index({ conversationId: 1, tempMessageId: 1 })` (`message.schema.ts:376`) — **NON-unique**. DB tidak menolak insert duplikat; L3 hanya read, bisa kalah race.
- Tidak ada distributed lock per `tempMessageId`.

### RC-2 — ACK timeout 8s terlalu agresif untuk kondisi lambat (trigger utama retry)
`ACK_TIMEOUT=8000`. Pada room besar / main-thread freeze (lihat trace: TBT ~5s, task 1s+ berulang) atau jaringan lambat, ACK balik **> 8s walau server sukses**. FE menilai gagal → retry → memicu RC-1. Trace poin #4 (#5303) **langsung menaikkan peluang** retry (main thread sibuk memperlambat pemrosesan ACK di client).

### RC-3 — `reemitExistingMessageStatus` hanya emit status, FE harus benar dedup render
Saat L3 menangkap duplikat (post-TTL resend), BE re-emit status existing. FE harus mencocokkan via `tempMessageId` (lihat `updateOrInsertRegularMessage` dedup). Jika FE sudah terlanjur punya 2 entri (kasus RC-1 yang lolos), re-emit status **tidak menghapus** entri ke-2. Perlu dipastikan FE merge/dedup final.

---

## 5. Klasifikasi

| RC | Lapisan | Sifat | Usulan Child |
|---|---|---|---|
| RC-1 | BE dedup | **Defect (concurrency)** — check-then-act non-atomic, no unique index | Bug |
| RC-2 | FE emitter | **Tuning/defect** — ACK timeout terlalu pendek vs kondisi lambat | Task |
| RC-3 | FE reconcile | **Hardening** — pastikan dedup render final saat duplikat terjadi | Task |

Primary = **RC-1**. RC-2 memperbanyak trigger. RC-3 mitigasi dampak.

---

## 6. Impact Analysis per Rekomendasi

### RC-1 (a) — Atomic claim `SET NX` sebagai gate dedup — ✅ REKOMENDASI
Ganti pola `exists`→`set` dengan **`SET key '1' NX EX 600`** sebagai klaim atomik **sebelum** persist. Bila `NX` gagal (key sudah ada) → duplikat, return + re-emit status.

| Aspek | Impact |
|---|---|
| Perf | **~0 / positif.** Satu round-trip Redis atomik menggantikan `exists`+`set` (bahkan lebih sedikit). Tidak menambah beban DB. **Lolos zero-tolerance perf.** |
| Blast radius | Terbatas pada `conversation.service` (L1) + `message.service` dedup (L2) + `redis-cache.service` (perlu method `setNx`). Group message (`handleOutboundGroupMessage`) ikut. |
| Risiko regresi | Rendah–sedang. Harus jaga **fail-open** saat Redis error (jangan blok pesan sah). Perlu handling bila klaim sukses tapi persist gagal (release key / biarkan TTL). |
| Effort | **M.** BE-only. |

### RC-1 (b) — Unique index `{conversationId, tempMessageId}` sebagai jaring terakhir — ✅ PELENGKAP
Ubah index L376 jadi `{ unique: true, partialFilterExpression: { tempMessageId: { $exists: true } } }`.

| Aspek | Impact |
|---|---|
| Perf | **~0.** Index sudah ada; hanya tambah constraint unique. |
| Blast radius | **Migrasi index wajib hati-hati.** Harus cek **data existing** dulu: bila sudah ada duplikat `{conversationId,tempMessageId}` di prod, build unique index **gagal**. Perlu dedup data lama + build `background`. |
| Risiko regresi | Sedang. Insert duplikat akan throw `E11000` → BE **harus** catch dan treat sebagai duplikat (bukan error 500 ke user). |
| Effort | **M** (termasuk migrasi + cleanup data). |

> RC-1(a) + RC-1(b) saling melengkapi: (a) cegah di hot path (cepat), (b) jaring terakhir di DB. Idealnya keduanya.

### RC-2 — Naikkan ACK timeout + jangan retry bila kemungkinan sukses — 🔸 OPSIONAL
Naikkan `ACK_TIMEOUT` (mis. 8s→15s) atau exponential, DAN sebelum retry, **cek dulu** apakah message sudah muncul (via `message` event / status) sebelum emit ulang.

| Aspek | Impact |
|---|---|
| Perf | Netral. Timeout lebih panjang = user tunggu lebih lama sebelum "failed" (UX trade-off). |
| Blast radius | Kecil (`use-socket-emitter-base.ts`). |
| Risiko regresi | Rendah. |
| Effort | **S.** Mengurangi **frekuensi** trigger, bukan akar; tetap butuh RC-1. |

### RC-3 — Pastikan FE dedup render final — 🔸 HARDENING
Setelah RC-1, kasus duplikat UI seharusnya hilang. Tetap tambahkan dedup final by `tempMessageId` + `id` saat merge (sudah sebagian ada di `updateOrInsertRegularMessage`).

---

## 7. Ringkasan Keputusan

| RC | Verdict | Effort | Perf | Prioritas #2 |
|---|---|---|---|---|
| **RC-1 (a) SET NX** | ✅ Lakukan | M | ~0 | **Primary** |
| **RC-1 (b) unique index** | ✅ Pelengkap (hati² migrasi) | M | ~0 | Jaring terakhir |
| RC-2 ACK tuning | 🔸 Opsional | S | netral | Kurangi trigger |
| RC-3 FE dedup render | 🔸 Hardening | S | ~0 | Mitigasi |

**Inti:** double-send = **BE dedup non-atomik (check-then-act)** dengan `SET` biasa + index non-unique → race window antara retry FE. Fix utama: **atomic `SET NX` claim sebelum persist** (RC-1a) + **unique index** sebagai jaring (RC-1b). RC-2 (ACK timeout) hanya mengurangi frekuensi.

---

## 8. Regression-sensitive (wajib diuji)
Send normal (tidak dobel), send saat jaringan lambat/ACK timeout, send burst (spam cepat), retry setelah offline singkat, resend setelah TTL 10-min, group message, send saat room besar (main-thread sibuk), concurrent dari 2 tab/device dengan tempMessageId berbeda (tidak boleh terblok), Redis down (fail-open, pesan tetap terkirim 1×), DB E11000 handling (tidak 500 ke user).

---

## 9. Referensi Kode
- FE `apps/omnichannel/hooks/socket/use-socket-emitter-base.ts` — `ACK_TIMEOUT=8000`, `MAX_SEND_ATTEMPTS=3`, requeue
- FE `hooks/conversation/socket/use-conversation-socket-event-emitter.ts` — `handleOutboundMessage`, `emitOutbound`
- FE `packages/helpers/src/socket/global-conversation-socket-helper.ts` — `emitConversationWithAck` (`socket.timeout().emit`)
- BE `apps/api-gateway/src/websocket/services/conversation.service.ts:82-149` — L1 dedup (gateway)
- BE `apps/conversation-service/src/app/services/message.service.ts:165-208` — `sendMessageFromConversation` (urutan check→persist→setKey)
- BE `message.service.ts:1181-1283` — L2/L3 dedup + `saveOutboundMessageKey`
- BE `libs/cache/src/lib/services/redis-cache.service.ts:94-110` — `set` plain (bukan NX)
- BE `apps/conversation-service/src/app/schemas/message.schema.ts:376` — index `{conversationId,tempMessageId}` NON-unique
