# PRD — 19A: GET WhatsApp Groups via Open API (List WA Group)

| Field | Value |
|---|---|
| **WP** | **5784** |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 (enabler 6A — blocking WA Group Broadcast) |
| **Target** | prod-2.8.5 |
| **Status** | **Draft — pending lock (OQ-19a, OQ-19b)** |
| **Mode** | Standard PRD (additive read-only endpoint) |
| **Iteration** | 1 (Core First Mile — prasyarat 6A) |
| **AC Covered** | AC baru (tidak ada di PDF §10 — enabler penutup OQ-7a 6A) |
| **Gap IDs** | OQ-7a (6A), turunan G7-1 (s7-broadcast-open-api-breakdown §2) |
| **Depends** | — (sebaliknya: **6A FR-001/002 bergantung PRD ini**) |
| **Source** | Plan `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md`; Change Intake Brief `Assessments/req-lincah-ticket/get-wa-groups/get-wa-groups-change-intake-brief.md`; PRD Lincah V2 §7.2 (line 381-423) via 6A OQ-7a |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-11-26 | Dany Christian | PRD baru — dikonversi dari implementation plan "GET WhatsApp Groups (Open API)". Menutup OQ-7a 6A (source Group ID). Revisi arah: implementasi TIDAK jalan dulu — PRD ini jadi source of truth sebelum dev. |

## 2. Overview

Integrator (Lincah) memilih Group ID sebagai recipient WA Group Broadcast (6A), tapi **tidak ada cara mengambil daftar grup** — baik via Open API maupun lainnya. PRD ini mendefinisikan endpoint read-only `GET /wa-groups`: daftar WhatsApp Group (JID + nama + jumlah anggota) yang diikuti channel WA Web perusahaan. Tanpa endpoint ini, 6A tidak operasional (recipient = Group ID dari channel integration, tapi tak ada kanal untuk memperolehnya).

**Peran:** enabler untuk 6A (broadcast recipient picker) dan kebutuhan sejenis yang butuh identitas grup (mis. 14A panel group detail).

## 3. Current State (code-verified BE local checkout)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Broadcast Open API | 🔴 hanya 3 endpoint | `POST /broadcast`, `GET /broadcast/team-inboxes`, `GET /broadcast/list` (`broadcast.open.controller.ts:48-175`) — tanpa list group |
| List WA group di API manapun | 🔴 TIDAK ADA | grep endpoint list group di api-gateway + semua service = 0 hit |
| Group metadata per-JID | ✅ ada (internal) | `getGroupMetadata(remoteJid)` cache-first Redis `groupMetaData:` TTL 1 hari (`baileys.service.ts:457-467`) — per grup, butuh JID yang sudah diketahui |
| List semua grup (live) | 🟡 native Baileys, belum ter-wire | `sock.groupFetchAllParticipating() → Promise<{[jid]: GroupMetadata}>` (`node_modules/baileys/lib/Socket/groups.d.ts:44`) — 0 hit di codebase |
| Daftar grup via UI agent | ✅ ada | Conversation list filter `whatsapp_web_group` (`conversation.repository.ts:3254-3256`) — internal JWT, bukan Open API |
| gRPC contract whatsapp | 🔴 tanpa method list group | `Whatsapp` service = init/getInstance/getQrCode/stop/logout/triggerHistorySync (`libs/proto-types/src/lib/whatsapp.ts:154-199`) |
| Session registry | ✅ ada | `sessionService.sessions` Map keyed `accountChannelId` (`session.service.ts:38`) |

## 4. Scope

### In Scope
1. `GET /wa-groups` Open API (API key, sama seperti `/broadcast*`) — read-only.
2. Response: daftar grup `{accountChannelId, groupJid, name, participantsCount}`.
3. Filter opsional `accountChannelId`; default = semua channel WA Web milik company.
4. Error semantics eksplisit (session putus, account channel bukan milik tenant).
5. Cache per account channel (batasi volume call ke session).

### Out of Scope
- GET conversation/chat umum (kebutuhan terpisah — 2A/12A/18A).
- Endpoint write group (join/leave/create/kirim pesan).
- Broadcast recipient picker FE (UI Lincah).
- Persistensi registry grup di DB (cukup live session + cache).
- Metadata detail grup (deskripsi, aturan, foto) — cukup `name` + `participantsCount`.

### Protected Existing Behavior
- Endpoint Open API existing (`/broadcast*`, `/account-channel*`) tidak berubah.
- `WhatsAppNumberValidator` WA 1:1 tidak disentuh (6A FR-002).
- Session lifecycle WA (init/QR/logout/reconnect) tidak berubah.
- **Zero perf impact ke collection DB** — tidak ada query ke `conversations`/collection besar lain.

## 5. Functional Requirements

**FR-001 — `GET /wa-groups` (P0).** Endpoint Open API (API key) mengembalikan daftar grup dari channel WA Web terkoneksi. Item: `accountChannelId`, `groupJid` (format `*@g.us`), `name` (subject grup), `participantsCount`. 1 grup = 1 entri (konsisten 6A FR-003).
**AC-FR-001a** — Given akun WA Web terkoneksi mengikuti 3 grup, When Lincah panggil `GET /wa-groups`, Then 3 entri (JID + nama + jumlah anggota) kembali.
**AC-FR-001b** — Given grup tanpa chat masuk sekalipun, When panggil, Then grup tetap muncul (cakupan = keanggotaan akun, bukan aktivitas chat).

**FR-002 — Tenant scoping + filter (P0).** `accountChannelId?` opsional. Dengan param → grup channel itu saja; tanpa param → gabungan semua channel WA Web milik company dari API key. Data tenant lain tidak boleh bocor.
**AC-FR-002a** — Given `accountChannelId` milik company lain, When panggil, Then 404 (bukan 200 kosong, bukan data tenant lain).
**AC-FR-002b** — Given tanpa param, When panggil, Then hanya grup dari channel WA Web milik company API key yang kembali.

**FR-003 — Error semantics eksplisit (P0).** Session tidak connected → **409 `SESSION_NOT_CONNECTED`** — JANGAN list kosong silent (list kosong = terbaca "tidak ada grup" oleh integrator → salah). Berlaku untuk mode single-channel.
**AC-FR-003a** — Given session WA channel tidak connected, When panggil dengan `accountChannelId` itu, Then 409 dengan code `SESSION_NOT_CONNECTED`.
**AC-FR-003b** — Given session putus, When panggil, Then response TIDAK berupa `200 []`.

**FR-004 — Cache per account channel (P0 — perf & volume).** Hasil list di-cache per `accountChannelId` dengan TTL maksimal **10 menit** (nilai final = OQ-19a). Dalam 1 TTL, call live `groupFetchAllParticipating` maksimal 1× per channel — melindungi session dari call berulang dan menjaga volume negligible untuk anti-ban.
**AC-FR-004a** — Given panggilan berulang dalam TTL, When panggil lagi, Then response dari cache (call live tidak naik).

**FR-005 — Multi-channel partial-failure isolation (P1).** Mode tanpa `accountChannelId`: 1 channel gagal tidak menggagalkan channel lain — grup channel sukses tetap kembali, channel gagal dilaporkan eksplisit (bukan di-silent-skip). Jika SEMUA channel gagal → 409.
**AC-FR-005a** — Given 3 channel, 1 di antaranya session putus, When panggil tanpa param, Then grup dari 2 channel sukses kembali + channel gagal tercatat dengan reason `SESSION_NOT_CONNECTED`.
**AC-FR-005b** — Given semua channel session putus, When panggil tanpa param, Then 409.

## 6. Interface Contract (usulan — binding untuk implementasi kecuali OQ-19b memutuskan lain)

```
GET /wa-groups?accountChannelId=<opsional>
Header: x-signature-key (Open API key — sama dengan endpoint /broadcast*)

200:
{
  "groups": [
    { "accountChannelId": "…", "groupJid": "120363…@g.us", "name": "Grup 3PL Batch AWB", "participantsCount": 42 }
  ],
  "failedChannels": [ { "accountChannelId": "…", "reason": "SESSION_NOT_CONNECTED" } ]   // hanya mode multi-channel
}

401  API key tidak valid (existing ApiKeyAuth)
404  ACCOUNT_CHANNEL_NOT_FOUND — accountChannelId bukan milik company API key
409  SESSION_NOT_CONNECTED — session WA tidak connected (single-channel, atau semua channel gagal)
```

## 7. Regression Safety

Endpoint baru murni read-only (additive). 0 perubahan DTO/schema/jalur existing. Rollback = hapus endpoint. Jalur WA 1:1 broadcast, validator nomor, dan lifecycle session tidak tersentuh.

## 8. Dependencies & Risks

- **6A (WP 4445)** bergantung pada PRD ini untuk source Group ID (OQ-7a) + resolver FR-002 6A.
- **Anti-ban:** `groupFetchAllParticipating` = call ringan (setara buka daftar chat) + cache → volume negligible. Koordinasi tetap ke `Assessments/whatsapp-web/wa-outbound-anti-ban-guard` sebelum GO.
- R-001: dependency session connected — by design error eksplisit (FR-003), bukan silent fallback.
- R-002: cache basi maksimal TTL — acceptable untuk picker recipient; integrator yang butuh fresh bisa panggil ulang setelah TTL (OQ-19a).

## 9. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-19a | Cache TTL final (10 menit cukup?) + perlu parameter `refresh` bypass cache? | BE + PM | ☐ Open |
| OQ-19b | Response shape multi-channel failure: `failedChannels[]` inline (usulan §6) vs strict all-or-nothing 409? | BE + Lincah | ☐ Open |
| OQ-19c | Path final: `/wa-groups` (usulan) vs nested `/broadcast/wa-groups`? Pertimbangkan reusabilitas lintas fitur (14A). | BE | ☐ Open |

## 10. Effort

**~11 jam** (≈1.5 hari dev) — rincian di plan `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md` (proto gRPC + service Baileys + cache + Open API endpoint + TDD + verifikasi).

## 11. Design Direction (non-binding — referensi implementasi)

Dua kandidat sumber data sudah dibandingkan di plan; keputusan: **live Baileys `groupFetchAllParticipating` + cache Redis** (cakupan lengkap termasuk grup tanpa chat, 0 risiko perf ke collection DB, reuse pola cache `groupMetaData` existing). Opsi agregasi DB dari `conversations` ditolak (cakupan tidak lengkap + nyentuh collection besar). Detail teknis, task breakdown TDD, dan file paths ada di plan — PRD ini yang mengikat *apa* yang dibangun, plan mengusulkan *cara*.
