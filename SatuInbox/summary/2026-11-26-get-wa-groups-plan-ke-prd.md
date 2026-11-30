# Summary — 2026-11-26: GET WhatsApp Groups (plan → PRD)

**Task:** Cek gap "list WhatsApp Group" untuk broadcast Open API Lincah → susun plan implementasi → **revoke implementasi, konversi plan jadi PRD** (keputusan user sesi ini).

## Hasil akhir

| Artefak | Status |
|---|---|
| `PRD/req-lincah-ticket/19A-get-wa-groups-open-api.md` | ✅ BARU — PRD `GET /wa-groups` (FR-001..005 + AC, contract §6, OQ-19a/b/c, effort ~11 jam) |
| `PRD/req-lincah-ticket/README.md` | ✅ update index (row 19A + last updated) |
| `Assessments/req-lincah-ticket/get-wa-groups/get-wa-groups-change-intake-brief.md` | ✅ brief Phase 0 (diupdate: routing → ROUTE_NEW_PRD) |
| `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md` | ✅ plan (diberi catatan CONVERTED → jadi referensi teknis di belakang 19A) |

## Revoke (dibatalkan, sudah bersih)

- **BE repo** (`omnichannel-satuinbox-be`): `proto/whatsapp.proto` + regenerasi `libs/proto-types/*` → `git checkout` — verified clean.
- **6A** (`6A-wa-group-broadcast-attachment.md`): patch FR-006/OQ-7a/v1.2 → `git checkout` — verified clean (satu-satunya diff di file itu = perubahan sesi ini).

## Temuan analisis yang mendasari PRD (code-verified)

- Broadcast Open API cuma 3 endpoint; **0 endpoint list group di seluruh BE**.
- `groupFetchAllParticipating()` native Baileys ada (`node_modules/baileys/lib/Socket/groups.d.ts:44`) tapi belum ter-wire; `getGroupMetadata` per-JID + cache sudah ada (`baileys.service.ts:457-467`).
- PRD set `req-lincah-ticket` tidak punya GET chat/conversation sama sekali — conversation hanya input ID (2A) atau webhook push (8A).
- 6A OQ-7a (source Group ID) = gap yang ditutup 19A.

## Keputusan desain (tercatat di PRD §11 + plan)

- Sumber data = live Baileys + cache Redis TTL ≤10 menit per account channel (Opsi A) — ditolak: agregasi dari `conversations` (cakupan tidak lengkap + perf risk collection besar).
- Error eksplisit 409 `SESSION_NOT_CONNECTED`, jangan list kosong silent.
