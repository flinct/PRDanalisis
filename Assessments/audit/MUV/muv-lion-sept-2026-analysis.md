# MUV Lion Parcel September 2026 — Analisis Selisih

**Tanggal analisis:** 2026-11-04
**Dataset:** `/home/advan/lion-conversation.json` (927 conversations), `/home/advan/lion-messages.json` (206,064 messages)
**Tenant:** Lion Parcel — companyId `698e8b568792e8351c4913b4`, organizationId `698e8b568792e8351c4913b6`
**Channel di export:** `whatsapp_web` (satu-satunya platform di data)
**Referensi:** OpenProject OP-3732 — PRD v1.3, TRD v1.2 §4.3 / §6.2.3, implementasi `apps/conversation-service/src/app/services/unique-inbound-aggregation.service.ts`

---

## TL;DR

| Perhitungan | MUV | Catatan |
|---|---:|---|
| Pipeline manual (apa adanya, UTC window) | 652 | ❌ Ikut hitung grup |
| Pipeline manual + window WIB | 652 | ❌ Ikut hitung grup |
| Pipeline manual + filter `isGroup`/`isGroupComment`/`isJunked` + window WIB | **33** | ✅ Sesuai OP-3732 (per-message) |
| Produksi-like (per conversation, bucket = first inbound msg, key = phone dari referenceId) | **35** | ✅ Sesuai OP-3732 |
| Produksi-like, bucket = `createdAt` | 35 | ✅ Sesuai OP-3732 |

**Jawaban:** MUV WhatsApp Web Lion Parcel September 2026 = **35** (bukan 652).

---

## Pipeline Manual yang Dipakai

```js
[
  { $match: { companyId: ObjectId("698e8b568792e8351c4913b4"), isDeleted: { $ne: true } } },
  { $lookup: {
      from: "messages",
      let: { cid: "$_id" },
      pipeline: [
        { $match: {
            $expr: { $eq: ["$conversationId", "$$cid"] },
            direction: "inbound",
            "sender.type": "client",
            isDeleted: { $ne: true },
            isCsat: { $ne: true },
            timestamp: { $gte: ISODate("2026-09-01"), $lt: ISODate("2026-10-01") }
        } },
        { $project: { _id: 0, sender: "$sender.referenceId" } }
      ],
      as: "msgs"
  } },
  { $unwind: "$msgs" },
  { $group: { _id: { $ifNull: ["$contactInfo.id", "$msgs.sender"] }, messageCount: { $sum: 1 } } },
  { $group: { _id: null, muv: { $sum: 1 }, totalInboundMessages: { $sum: "$messageCount" } } },
  { $project: { _id: 0, company: "Lion Parcel", muv: 1, totalInboundMessages: 1 } }
]
```

**Hasil pipeline ini pada data Lion Parcel:** `muv = 652`, `totalInboundMessages = 66,639`.

---

## Kenapa 652 Salah Menurut OP-3732

### 1. Breakdown dari 652 "client" yang dihasilkan pipeline

| Sumber | Jumlah "client" |
|---|---:|
| Dari conversation **group** (`isGroup = true`) | **619** |
| Dari conversation **1:1** | 33 |
| **Total** | 652 |

Dari 927 conversation Lion, **695 adalah group WhatsApp**. Setiap pesan di group punya `sender.referenceId` member yang berbeda-beda, sehingga `$group` by `{ $ifNull: ['$contactInfo.id', '$msgs.sender'] }` meledakkan satu grup menjadi puluhan "client" semu.

### 2. Yang diputuskan OP-3732

**PRD v1.3 FR-004 (OQ-01 closed, 2026-09-28):**
> "a *client* is a **unique normalized contact** (not a unique conversation). One person contacting the same channel via ten conversations in one month counts as one client for that channel."

**TRD v1.2 §4.3 (Conversations are included if):**
- `isDeleted != true`
- **`isGroup != true` — exclude group chats**
- **`isGroupComment != true` — exclude IG comment threads**
- **`isJunked != true` — exclude junked conversations**
- `channel.platform.code` ∈ 6 in-scope platforms

**TRD contoh pipeline (`unique-inbound-aggregation.service.ts:128-144`):**
```ts
{
  'channel.platform.code': { $in: IN_SCOPE_PLATFORMS },
  companyId: new Types.ObjectId(companyId),
  createdAt: { $gte: widenedStart, $lt: dayEnd },
  isDeleted: { $ne: true },
  isGroup: { $ne: true },        // ← wajib
  isGroupComment: { $ne: true },  // ← wajib
  isJunked: { $ne: true },        // ← wajib
  organizationId: new Types.ObjectId(organizationId),
}
```

**PRD EC-002c:** grup memang **dirancang skip** sejak awal karena SLA sidecar tidak dibuat untuk grup (`conversation.service.ts:836-841`, guard `!isGroup && !isHistorySync`).

Filter `isGroup != true` **wajib**, bukan opsi.

---

## Perbedaan Lain Pipeline Manual vs Produksi

Selain filter grup, pipeline manual juga menyimpang di beberapa hal:

### Window waktu — UTC vs WIB
- Manual: `ISODate("2026-09-01")` = `2026-09-01T00:00Z`
- Produksi: WIB `Asia/Jakarta` → `2026-08-31T17:00Z` s.d. `2026-09-30T17:00Z` (`unique-inbound-aggregation.service.ts:114`, const `UNIQUE_INBOUND_TIMEZONE = 'Asia/Jakarta'`)

Pergeseran 7 jam: pipeline manual kehilangan pesan 1 Sep 00:00–07:00 WIB dan ikut pesan 1 Okt 00:00–07:00 WIB.

### Basis bucket — per pesan vs per conversation
- Manual: filter per *pesan* pada `message.timestamp`
- Produksi: bucket per *conversation* berdasarkan `bucketTs = firstCustomerMessageAt ?? createdAt` (`unique-inbound-aggregation.service.ts:160-166`, dari `conversationslametrics`)

Konsekuensi: client yang conversation-nya dimulai Agustus lalu kirim pesan September dihitung oleh manual tapi tidak oleh produksi (bucket-nya Agustus).

### Kunci identitas — generik vs per platform
Manual: `contactInfo.id` → fallback `sender.referenceId` untuk semua channel.

Produksi (`utils/unique-inbound-identity.util.ts:52-80`):
- **WhatsApp:** `normalizePhone(phone ?? referenceId)` → fallback `contactInfo.id`
- **Widget:** `contactInfo.id` saja
- **Instagram:** `referenceId` (IGSID)
- **Facebook Messenger:** `referenceId` (PSID)
- **Email:** lowercase `email ?? parse(referenceId)`

Nomor WhatsApp yang sama di beberapa conversation dengan `contactInfo.id` berbeda bisa terhitung dua kali di pipeline manual.

### Filter channel yang hilang di pipeline manual
Produksi hanya menghitung 6 platform in-scope: `email`, `facebook_messenger`, `instagram`, `whatsapp_api`, `whatsapp_web`, `widget` (`unique-inbound-clients.constant.ts:20-27`). Pipeline manual tidak memfilter platform sama sekali.

### Filter `isCsat` di pipeline manual tidak ada di produksi
Produksi tidak membaca koleksi messages. Kriteria "inbound" sudah diwakili oleh bucket conversation.

---

## Catatan Verifikasi

- **Nomor telepon di export ter-mask** (`+628****2426`), termasuk `contactInfo.phone`. Saya pakai `contactInfo.referenceId` (format `628xxxxx@s.whatsapp.net`) yang masih digit penuh untuk key WhatsApp — itu persis yang dipakai `resolveWhatsAppKey` saat `phone` tidak bisa dinormalisasi.
- **Export tidak memuat `conversationslametrics`**, jadi `firstCustomerMessageAt` saya rekonstruksi dari `min(timestamp)` pesan inbound-client. Bisa meleset untuk conversation yang terdampak alur broadcast (`sla-pause.service.ts:323`), tapi di dataset ini bucket=first-msg dan bucket=createdAt hanya beda 1 conversation.
- **Earliest message** di export: `2026-08-21T04:14:42Z`. Window September penuh ada di data.
- **Dari 927 conversation:** 695 group, 232 non-group; 53 junked; 0 deleted; semua `whatsapp_web`.

---

## Kalau Stakeholder Tetap Ingin "Include Group"

Itu **di luar scope OP-3732**. Angka 652 tidak bisa dijustifikasi menurut PRD v1.3 saat ini.

Opsi:

1. **Negosiasi dengan PM (Dany Christian)** — grup secara desain memang dikecualikan karena tidak sesuai definisi "unique normalized contact". Rollup produksi tidak akan include group selamanya sampai PRD/TRD direvisi.
2. **Kalau tetap mau include group** → perlu definisi baru:
   - Opsi A: Satu grup = satu "client" (pakai `contactInfo.id` grup) → tidak mencerminkan pelanggan unik, lebih mirip "active group".
   - Opsi B: Tiap member grup = satu client (perilaku pipeline manual saat ini, hasil 652) → bukan MUV, lebih mirip "distinct inbound senders" dan bisa sangat noisy karena 1 grup bisa punya ratusan member.
   
   Dua-duanya bukan MUV menurut PRD saat ini. Perlu revisi PRD + TRD dulu sebelum ada implementasi.

**Rekomendasi:** klarifikasi ke stakeholder — "tanpa filter group" itu maksudnya apa? Kalau "tiap member grup dihitung", angka 652 technically benar untuk definisi itu, tapi definisi itu bukan MUV OP-3732.

---

## Referensi Kode

| Komponen | Path |
|---|---|
| Service aggregasi harian | `apps/conversation-service/src/app/services/unique-inbound-aggregation.service.ts` |
| Konstanta (timezone, platform in-scope, cap) | `apps/conversation-service/src/app/constants/unique-inbound-clients.constant.ts` |
| Derivasi identity key per platform | `apps/conversation-service/src/app/utils/unique-inbound-identity.util.ts` |
| Rollup bulanan | `apps/analytics-service/src/app/services/unique-inbound-rollup.service.ts` |
| PRD | OpenProject attachment 786 — `prd-analytics-unique-inbound-clients-per-channel.md` |
| TRD | OpenProject attachment 693 — `trd-analytics-unique-inbound-clients-per-channel.md` |
