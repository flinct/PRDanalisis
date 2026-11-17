# Assessment Report — Message Status Stuck / Segitiga Merah (Conversation)

**Domain:** Conversation V2
**Owner:** Analyst
**Author:** Dany Christian (Product Manager)
**Engineering Lead:** Naftal Yunior
**Status:** Draft v0 — Poin #3 (centang tak langsung 2, segitiga merah, harus refresh baru delivered)
**Linked WP:** OpenProject #5303 (di-link sementara; di luar scope #5303)
**Code baseline:** FE `v2.8.3` `5f50d761`, BE `v2.8.3` `47a7693b`
**Tanggal:** 2026-11-09

---

## 1. Keluhan
Setelah send, centang **tidak langsung jadi 2** / muncul **segitiga merah** (failed), padahal pesan sebenarnya terkirim. Harus **refresh** dulu baru status jadi delivered.

## 2. Scope Boundary
Bagian cluster realtime (poin #1–#3), **bukan** scope WP #5303. Berkaitan erat dengan poin #1 (guard drop) dan poin #2 (ACK timeout).

---

## 3. Alur Status (code-verified)

**Optimistic send:** `use-message-cache-builder.ts:51,65` → entry baru `id = tempId` DAN `tempMessageId = tempId` (keduanya sama), status `PENDING`.

**Segitiga merah (FAILED):** `use-conversation-socket-event-emitter.ts markMessageAsFailed` dipicu saat ACK socket timeout (`ACK_TIMEOUT=8000`) → set `{ id: tempMessageId, status: FAILED }`. Render: `IconAlertTriangle text-red-500` (`EmailBubbleFooter.tsx:36-38`; bubble reguler serupa). `isLocallyFailed = message.id === message.tempMessageId` (`ConversationChatroomBuble.tsx:262`).

**Promote optimistic→real:** saat `message` event tiba, FE mencocokkan **by `tempMessageId`** lalu merge real mongo `_id` → entry jadi `id = <realId>`.

**Status update dari BE:** webhook delivery → `outbound-message.processor.ts:352-366` update status → emit `SOCKET_HANDLE_MESSAGE_STATUS` dengan **full DB doc** (`updatedMessage`, punya `tempMessageId` + `_id`) → gateway `emitMessageStatus` (`conversation.service.ts:241-256`) kirim `statusPayload = { ...message.message, id: _id }` ke event `message.status` / `notification.message.status`.

**FE terima status:** `handleUpdateStatus` → `handleUpdateStatusMessage` (`useUpdateStatusMessage`) + `updateZustandChatroomMessages`.

---

## 4. Root Cause

### RC-1 🔴 (primary) — Inkonsistensi key matching: status update RQ cache match BY `id` ONLY
`use-update-status-message.ts`:
```js
updateData: (oldMessage) => {
  if (oldMessage.id !== message.id) return oldMessage   // ← match by id ONLY
  return { ...oldMessage, status: resolveNextMessageStatus(oldMessage.status, message.status) }
}
```
- Status event bawa `id = realMongoId`. Bila optimistic entry **belum di-promote** (masih `id = tempMessageId`), `oldMessage.id !== message.id` → **skip** → status **tidak ter-update** di RQ cache. Centang/segitiga stuck.
- **Inkonsistensi:** jalur lain match benar (by id OR tempMessageId):
  - `useUpdateMessage` (`use-update-message.ts`): by `tempMessageId` ✅
  - Zustand `updateOrInsertRegularMessage` (`use-conversation-socket-event.ts:185-189`): `id === id || tempMessageId === tempMessageId` ✅
  - `useUpdateLatestMessageStatus` (chat list): `isByTempId || isByMessageId` ✅
  - **HANYA `useUpdateStatusMessage` (bubble status di room) yang by-id-only** ❌
- Status event **tidak membawa jalur fallback tempMessageId** di sisi FE untuk cache ini → begitu `id` tak cocok, status hilang.

### RC-2 — Segitiga merah spekulatif + interaksi dengan poin #1
`markMessageAsFailed` set FAILED saat ACK timeout **walau server mungkin sukses** (ACK telat, bukan gagal). Lalu:
- Jika `message` event (promote tempMessageId→realId) **ter-DROP oleh guard window poin #1** (`isNewerExhausted===false` → silent drop, `use-conversation-socket-event.ts:211`), entry **tak pernah dapat real `id`**.
- Status event berikutnya (DELIVERED, by `id`) → RC-1 → **tak match** → segitiga **tak sembuh** → **harus refresh** (refetch bawa doc real lengkap).

Jadi **poin #3 = gabungan RC-1 (key mismatch) + poin #1 (drop promote) + poin #2 (ACK timeout memicu FAILED spekulatif)**.

### RC-3 — Divergensi status list vs bubble
Chat-list status (`useUpdateLatestMessageStatus`) match benar (tempId OR id), tapi bubble di room (`useUpdateStatusMessage`) by-id-only → **list bisa benar, bubble salah** (atau sebaliknya), memperkuat kesan "tidak sinkron, harus refresh".

---

## 5. Klasifikasi

| RC | Lapisan | Sifat | Usulan Child |
|---|---|---|---|
| RC-1 | FE RQ cache status | **Defect (logic)** — match by id only, abaikan tempMessageId | Bug |
| RC-2 | FE ACK + interaksi poin #1 | **Defect (interaksi)** — FAILED spekulatif + promote drop | Bug (tergantung poin #1/#2) |
| RC-3 | FE list vs bubble | **Inkonsistensi** — key matching beda antar cache | Task |

Primary = **RC-1**. RC-2 bergantung fix poin #1/#2. RC-3 konsekuensi RC-1.

---

## 6. Impact Analysis per Rekomendasi

### RC-1 (a) — Samakan key matching status ke `id` OR `tempMessageId` — ✅ REKOMENDASI
Ubah `useUpdateStatusMessage` agar match `oldMessage.id === message.id || oldMessage.tempMessageId === message.tempMessageId` (konsisten dgn `updateOrInsertRegularMessage` & `useUpdateMessage`).

| Aspek | Impact |
|---|---|
| Perf | **~0.** Hanya menambah 1 kondisi OR di predikat update cache. Tidak ada query/refetch tambahan. **Lolos zero-tolerance perf.** |
| Blast radius | **Kecil.** Satu file `use-update-status-message.ts`. Pola sudah terbukti di 3 cache lain. |
| Risiko regresi | **Rendah.** Perlu pastikan `resolveNextMessageStatus` tetap mencegah regresi status (DELIVERED tak turun ke SENT). Sudah ada (weight-based). |
| UX | Status langsung update tanpa refresh walau promote belum terjadi. |
| Effort | **S.** FE-only, 1 baris logika. |

### RC-2 — Jangan tandai FAILED spekulatif; cek status sebelum fail — 🔸 (tergantung poin #1/#2)
Sebelum `markMessageAsFailed`, cek apakah ada `message`/status event sukses in-flight (sudah ada sebagian: `SUCCESS_STATUSES` guard di `markMessageAsFailed`). Perkuat dengan delay/confirm. **Akar sebenarnya ada di poin #1 (drop promote) & poin #2 (ACK timeout).** Fix poin #1 RC-1(a) badge + poin #2 RC-1(a) SET NX akan mengurangi RC-2 secara signifikan.

| Aspek | Impact |
|---|---|
| Perf | Netral. |
| Blast radius | Kecil (emitter), tapi **saling bergantung** dgn fix poin #1/#2. |
| Risiko regresi | Rendah. |
| Effort | **S**, tapi utamakan fix poin #1/#2 dulu. |

### RC-3 — otomatis beres setelah RC-1(a) — ✅ (tidak terpisah)
Menyamakan key matching (RC-1a) menghilangkan divergensi list vs bubble. Tak butuh perubahan tambahan.

---

## 7. Ringkasan Keputusan

| RC | Verdict | Effort | Perf | Prioritas #3 |
|---|---|---|---|---|
| **RC-1 (a) match id OR tempMessageId** | ✅ Lakukan | S | **0** | **Primary** |
| RC-2 FAILED spekulatif | 🔸 Ikuti fix poin #1/#2 | S | netral | Dependent |
| RC-3 list vs bubble | ✅ Otomatis beres via RC-1a | - | - | - |

**Inti:** segitiga merah / status stuck utamanya karena **`useUpdateStatusMessage` match by `id` saja** padahal optimistic entry bisa belum punya real `id` — sementara cache & store lain sudah match by `id` OR `tempMessageId`. Fix = **samakan key matching (RC-1a)**, perubahan 1-baris, perf nol. Sisanya (FAILED spekulatif) teratasi otomatis ketika poin #1 (drop promote) dan poin #2 (ACK timeout) diperbaiki.

---

## 8. Keterkaitan 3 poin realtime
- **Poin #1** (drop promote `message` event) → mencegah entry dapat real `id` → memperparah **#3** (status by id gagal match).
- **Poin #2** (ACK timeout 8s) → memicu FAILED spekulatif (segitiga) → bahan baku **#3**.
- **Poin #3** (status match by id only) → status tak sembuh tanpa refresh.

Ketiganya **satu cluster**, saling menguatkan. Rekomendasi tetap: **WP payung "Realtime delivery unreliable (Conversation)"** dengan child per poin, keputusan PM.

---

## 9. Regression-sensitive (wajib diuji)
Centang 1→2 (sent→delivered) tanpa refresh, read receipt (double centang biru), send saat lambat (segitiga tak muncul bila server sukses), status update saat promote belum terjadi, status update di window/anchored room, status di chat-list vs bubble konsisten, retry dari segitiga merah lalu sukses (segitiga hilang), resolveNextMessageStatus tak regresi (DELIVERED tak turun ke SENT), email & WhatsApp channel.

---

## 10. Referensi Kode
- FE `apps/omnichannel/hooks/conversation/cache-handler/use-update-status-message.ts` — **match by id only** (RC-1)
- FE `use-update-message.ts` — match by tempMessageId (kontras benar)
- FE `use-update-latest-message-status.ts` — match by tempId OR messageId (kontras benar)
- FE `hooks/conversation/socket/use-conversation-socket-event.ts:185-189` — Zustand match id OR tempMessageId (kontras benar); `:342-362` `handleUpdateStatus`
- FE `use-conversation-socket-event-emitter.ts` — `markMessageAsFailed` (segitiga), `SUCCESS_STATUSES` guard
- FE `components/.../ConversationChatroomBuble.tsx:262` — `isLocallyFailed = id === tempMessageId`
- FE `hooks/conversation/cache-handler/use-message-cache-builder.ts:51,65` — optimistic `id=tempId`
- BE `apps/conversation-service/src/app/processors/outbound-message.processor.ts:352-366` — emit status (full doc)
- BE `apps/api-gateway/src/websocket/services/conversation.service.ts:241-256` — `emitMessageStatus` (`id = _id`, bawa tempMessageId)
- BE `apps/conversation-service/src/app/schemas/message.schema.ts:172` — `tempMessageId` persisted
