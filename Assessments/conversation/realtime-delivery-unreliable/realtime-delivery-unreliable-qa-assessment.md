# Assessment Report — Realtime Delivery Unreliable (Conversation)

**Domain:** Conversation V2
**Owner:** Analyst
**Author:** Dany Christian (Product Manager)
**Engineering Lead:** Naftal Yunior
**Status:** Draft v0 — Poin #1 (balasan agent tak muncul tanpa reload)
**Linked WP:** OpenProject #5303 (`[conversation] Optimasi loading message room besar`) — di-link sementara sesuai instruksi; keluhan ini lebih luas dari scope #5303.
**Code baseline:** FE `v2.8.3` `5f50d761`, BE `v2.8.3` (belum di-verify untuk cluster ini)
**Tanggal:** 2026-11-09

---

## 1. Keluhan Production (4 gejala)

| # | Keluhan | Sifat | Scope Assessment ini |
|---|---|---|---|
| 1 | **Balasan agent tak langsung muncul, harus reload dulu** | Realtime push / cache update gagal | ✅ DIBAHAS |
| 2 | Send chat terkirim 2× padahal kirim 1× | Double-emit / retry tanpa idempotency | ⏳ Belum (poin berikutnya) |
| 3 | Centang tak langsung 2, muncul segitiga merah, harus refresh baru delivered | ACK status update gagal via socket | ⏳ Belum |
| 4 | Buka chat loading lama; shift ke-2 delay chat masuk | Heavy load room besar | ✅ Sudah di WP #5303 (RC-1/2/3) |

> Assessment ini **fokus poin #1**. Poin #2 & #3 cluster realtime yang sama tapi dibahas terpisah. Poin #4 sudah tercakup #5303.

---

## 2. Scope Boundary

Keluhan #1–#3 **BUKAN** bagian dari WP #5303. #5303 menutup **beban render/fetch room besar** (RC-1 virtualisasi, RC-2 cursor pagination, RC-3 `$count`). Poin #1 adalah **kegagalan jalur realtime delivery** — pesan tidak muncul di UI walau sudah ada di server, independen dari ukuran room (walau diperparah olehnya). Memasukkannya ke #5303 akan salah klasifikasi; WP payung/terpisah direkomendasikan (lihat §7).

---

## 3. Root Cause — Poin #1 (code-verified)

Investigasi jalur: socket `message` / `notification.new.message` → `handleNewOrUpdate` → `updateZustandChatroomMessages` → `updateOrInsertRegularMessage` → render.

Ditemukan **3 root cause independen yang menumpuk**, satu di antaranya adalah drop pesan diam-diam.

### RC-1 — Pesan baru di-DROP diam-diam saat window belum di ujung terbaru 🔴 (primary)

**File:** `apps/omnichannel/hooks/conversation/socket/use-conversation-socket-event.ts:211`

```js
// updateOrInsertRegularMessage — INSERT path (pesan belum ada di list)
return isNewerExhausted ? [message, ...messages] : messages
```

- Kalau pesan baru **tidak ditemukan** di `chatroomMessages` (harus di-insert) **dan** `isNewerExhausted === false`, fungsi **mengembalikan list lama tanpa pesan baru** → pesan **dibuang**.
- `isNewerExhausted` = `!hasNewerMessage` (`use-chat-room-message.ts:91`). Bernilai `false` kapan pun list **tidak mencapai pesan terbaru**: anchored window (buka room via jump/unread anchor), sudah scroll ke atas, atau room besar dibuka di mode window.
- **Konsekuensi:** balasan agent (atau inbound) yang tiba lewat socket saat user tidak di ujung bawah **tidak pernah masuk UI**. Satu-satunya cara memunculkannya = refetch, yaitu **reload**. ← persis keluhan #1.
- **Tautan ke #5303:** room besar hampir selalu dibuka dalam mode window (`isWindow`/anchored), jadi `isNewerExhausted` sering `false` di sana → poin #1 **paling sering muncul di room besar**, memperkuat bahwa #4 memperparah #1.

> Intent kode: hindari menempel pesan di atas gap window. Tapi efek sampingnya **data loss di UI**.
>
> **Koreksi (code-verified L205-216 `ConversationChatRoomContainer.tsx`):** tombol **jump-to-latest SUDAH ADA**, muncul saat `hasNewerMessage` (= `isNewerExhausted===false`). Tapi tombolnya **generik** — hanya label `button-jump-to-latest`, **TIDAK ada badge/indikator "ada pesan baru di bawah"**. Jadi pesan tidak benar-benar hilang dari server (jump memuatnya), tapi **user tak punya sinyal** bahwa ada balasan tertinggal → secara UX = "balasan tak muncul, harus reload". Ada juga auto-load saat scroll near-bottom (`handleScrollNearBottom` L120-125).

### RC-2 — Infinite query `setQueryData` tidak memicu re-render (diakui di kode)

**File:** `use-conversation-socket-event.ts` (docstring `updateZustandChatroomMessages`)

> "React Query's `setQueryData` for infinite queries doesn't reliably trigger component re-renders."

- Mitigasi mereka = **dual-write ke Zustand**. Tapi jalur Zustand itu persis yang dijaga guard RC-1. Saat `isNewerExhausted===false`, **kedua jalur gagal**: RQ cache tidak re-render, Zustand di-skip → UI benar-benar tidak update sampai reload.

### RC-3 — Listener terikat `isConnected`; event selama gap reconnect hilang (DIKOREKSI — dampak lebih kecil dari asumsi awal)

**File:** `use-conversation-socket-event.ts` (useEffect `if (!socket || !isConnected) return`) + `use-on-socket-reconnect.ts:87-116`

- `socket.on(...)` hanya terpasang saat `isConnected===true`. Jika koneksi drop lalu reconnect telat, event `message` yang tiba **sebelum** re-subscribe tidak tertangkap.
- **KOREKSI penting (code-verified `use-on-socket-reconnect.ts:92`):** `handleOnReconnect` **SUDAH** memanggil `queryClient.invalidateQueries()` **penuh** (refetch SEMUA query termasuk inbound messages) + re-join room. Jadi **catch-up inbound sudah ada** saat event `reconnect` fire — asumsi awal ("hanya re-queue outbound") **salah**. Re-queue outbound FAILED (`requeueLocallyFailedMessages`) adalah langkah **tambahan**, bukan satu-satunya.
- **Sisa celah nyata RC-3 (menyempit):** pesan hanya hilang permanen bila socket **tidak pernah** fire `reconnect` — kondisi *silent degrade* / zombie connection (socket "terlihat" connected tapi tak terima event), atau jendela mikro sebelum reconnect terdeteksi. Di kasus reconnect normal, tidak butuh reload manual.

---

## 4. Klasifikasi

| RC | Lapisan | Sifat | Usulan Child |
|---|---|---|---|
| RC-1 | FE socket→store | **Defect (logic)** — guard window membuang pesan insert | Bug |
| RC-2 | FE RQ↔render | **Arsitektur** — infinite query tidak reaktif, ditambal rapuh | Task |
| RC-3 | FE socket lifecycle | **Defect by omission (menyempit)** — reconnect-invalidate SUDAH ada; sisa celah hanya silent-degrade/zombie connection | Task (opsional) |

Primary driver keluhan #1 = **RC-1**. RC-2 memperbesar window kegagalan. RC-3 sebagian besar sudah tertangani reconnect-invalidate; tinggal edge-case silent-degrade.

---

## 4b. Impact Analysis per Rekomendasi (code-verified)

Semua perubahan FE-only. Guard `isNewerExhausted` dibaca di 3 tempat: `updateOrInsertRegularMessage` (L211), `handleSendMessage` (`use-chatroom-message-action.ts:48`), `jumpToLatest` flow. Opsi di bawah hanya menyentuh yang disebut.

### RC-1 opsi (a) — badge "pesan baru" andal pada tombol jump-to-latest (SUDAH ADA) — ✅ REKOMENDASI
Set flag store `hasPendingNewerMessage=true` saat drop (L211), render badge di tombol L205-216 yang sudah ada.

| Aspek | Impact |
|---|---|
| Perf | **~0.** Tak ada refetch tambahan; room normal (`isNewerExhausted===true`) tetap jalur lama. Hanya 1 boolean + badge. **Lolos zero-tolerance perf.** |
| Blast radius | **Kecil.** `message.store` (flag baru) + `updateOrInsertRegularMessage` + komponen tombol. Tidak sentuh merge-strategy maupun 2 pembaca `isNewerExhausted` lain. |
| Risiko regresi | **Rendah.** Anti-glue window tak berubah; hanya menambah sinyal visual. |
| UX | Menuntaskan akar keluhan: user **tahu** ada balasan tertinggal, 1 klik memuat. Tak auto-scroll (tidak mengganggu yang baca riwayat). |
| Effort | **S–M**, FE-only. |

### RC-1 opsi (b) — auto jump-to-latest utk outbound agen sendiri — ❌ SKIP
| Aspek | Impact |
|---|---|
| Perf | **Ada refetch** (`invalidateQueries INFINITE_FETCH_MESSAGES`) tiap outbound saat di window — bukan nol. |
| Blast radius | Sedang; mengubah scroll user otomatis (bisa mengagetkan saat baca riwayat). |
| Risiko regresi | Sedang (interaksi `unreadAnchorAt`/`isReleased`/window release). |
| UX | Hanya menolong balasan **agen sendiri**; **tidak** menolong inbound customer (juga bagian keluhan #1). |

### RC-2 — infinite query reaktif tanpa dual-write Zustand — ⏸ PISAH (jangan gabung fix #1)
| Aspek | Impact |
|---|---|
| Perf | Netral–positif, TAPI `select`/structural-sharing pada room 28k bisa tambah re-compute → **wajib diukur**. |
| Blast radius | **Besar.** Menyentuh `useChatRoomMessages` merge-strategy (socketOnly+merged+dedup, `use-chat-room-message.ts:40-170`) — jantung sinkron RQ↔Zustand↔pending-localStorage, optimistic send, dedup tempMessageId, window release, restore pending. |
| Risiko regresi | **Tinggi** (foundational; risiko duplikasi/hilang pesan). |
| Effort | **L.** Butuh desain + regression suite penuh. **Jadikan Task refactor tersendiri, bukan bagian fix #1.** |

### RC-3 — tutup celah silent-degrade — 🔸 OPSIONAL (sesudah RC-1a)
Karena reconnect sudah invalidate penuh, sisa = socket tak pernah fire `reconnect`. Tambah heartbeat/visibility-based catch-up: saat `visibilitychange→visible` atau idle-tanpa-event, refetch ringan **hanya active conversation + tab visible + debounce**.

| Aspek | Impact |
|---|---|
| Perf | Perlu guard ketat (jangan interval refetch room 28k tanpa batas). |
| Blast radius | Kecil–sedang (hook baru, tak sentuh merge-strategy). |
| Risiko regresi | Rendah bila refetch = invalidate query existing. |
| Effort | **S–M.** Nilai tambah kecil (reconnect sudah menangani mayoritas). |

### Ringkasan keputusan
| RC | Verdict | Effort | Perf | Prioritas #1 |
|---|---|---|---|---|
| **RC-1 (a)** | ✅ Lakukan | S–M | **0** | **Primary fix** |
| RC-1 (b) | ❌ Skip | S | kecil | – |
| RC-2 | ⏸ Refactor terpisah | L | ukur | Bukan utk #1 |
| RC-3 | 🔸 Opsional | S–M | hati² | Nice-to-have |

**Inti:** keluhan #1 tuntas dengan **satu perubahan kecil berdampak-nol-perf (RC-1a)** — pertahankan anti-glue window, tambahkan badge "pesan baru" andal pada tombol jump-to-latest yang sudah ada.

---

## 5. Usulan Perbaikan (ringkas, belum final)

- **RC-1:** Saat insert pesan socket yang belum ada dan `isNewerExhausted===false`, **jangan silent-drop**. Pilihan:
  (a) tetap tidak menempel ke window TAPI tandai "ada pesan baru di bawah" yang andal + tombol jump-to-latest yang memuat pesan itu; atau
  (b) untuk pesan **milik room aktif yang direction OUTBOUND agen sendiri / reply agen**, paksa jump-to-latest otomatis (konsisten dengan `handleSendMessage` yang sudah memanggil `jumpToLatest` saat `!isNewerExhausted`).
- **RC-3:** `reconnect` **sudah** `invalidateQueries()` penuh (`use-on-socket-reconnect.ts:92`) → catch-up inbound sudah ada. Yang kurang hanya **silent-degrade** (socket tak fire reconnect): tambah heartbeat/visibility-based catch-up ringan (opsional).
- **RC-2:** Evaluasi select/structural-sharing agar perubahan RQ infinite memicu re-render tanpa bergantung pada dual-write Zustand.

> Zero-tolerance perf (user rule): perbaikan RC-1/RC-3 **tidak boleh** menambah refetch pada room normal yang sudah di ujung terbaru (`isNewerExhausted===true` → jalur insert lama tetap dipakai, tanpa overhead baru).

---

## 6. Regression-sensitive (wajib diuji)

Balasan agent di room kecil (di ujung), balasan agent di room besar/anchored window, inbound saat scroll ke atas, inbound saat tab hidden, pesan tiba selama socket reconnect gap, email channel (`notification.new.message`-only), jump-to-latest memuat pesan yang tadinya drop, tidak ada duplikasi pesan setelah fix. Room normal: zero regresi perilaku + tidak ada refetch tambahan.

---

## 7. Rekomendasi WP

1. **Sementara (sesuai instruksi):** laporkan temuan poin #1 sebagai **comment di WP #5303**.
2. **Disarankan berikutnya:** buat **WP payung terpisah** "Realtime delivery unreliable (Conversation)" dengan child RC-1/RC-2/RC-3, karena scope-nya di luar #5303. Minta keputusan PM (Dany Christian).

---

## 8. Referensi Kode

- `apps/omnichannel/hooks/conversation/socket/use-conversation-socket-event.ts` — handler socket, `updateOrInsertRegularMessage`, guard `isNewerExhausted` (L211)
- `apps/omnichannel/hooks/conversation/message-handler/use-chat-room-message.ts:91` — `setIsNewerExhausted(!hasNewerMessage)`
- `apps/omnichannel/hooks/conversation/message-handler/use-chatroom-message-action.ts:48` — `jumpToLatest` saat send bila `!isNewerExhausted`
- `apps/omnichannel/hooks/conversation/socket/use-on-socket-reconnect.ts` — recovery outbound-only
- `apps/omnichannel/stores/conversation/message.store.ts:175,250` — default `isNewerExhausted:true`, setter

**Perf trace pendukung:** `Trace-20261109T144717` (bersih) — main-thread busy ~17s, TBT ~5s, fungsi `z @ c2e3ffe170d631ee.js` ~3s. Main thread freeze 1s+ berulang memperbesar peluang event socket terlewat/terlambat diproses → memperkuat RC-2/RC-3 dan tautan #4→#1.
