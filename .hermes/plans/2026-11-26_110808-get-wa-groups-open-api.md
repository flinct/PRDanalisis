# GET WhatsApp Groups (Open API) — Implementation Plan

> **For Hermes:** Use subagent-driven-development skill to implement this plan task-by-task.

> ⚠️ **CONVERTED (2026-11-26):** plan ini dikonversi menjadi PRD — source of truth sekarang `PRD/req-lincah-ticket/19A-get-wa-groups-open-api.md`. Implementasi kode dibatalkan dan semua perubahan sempat dibuat sudah di-revoke (BE repo + patch 6A bersih). Dokumen ini hanya referensi teknis (design comparison, task breakdown, file paths) di belakang PRD.

**Goal:** Sediakan endpoint Open API `GET /wa-groups` supaya integrator (Lincah) bisa melihat daftar WhatsApp Group (JID + nama) dari channel WA Web yang terkoneksi — menutup gap "cara dapat Group ID untuk broadcast" (OQ-7a di `PRD/req-lincah-ticket/6A-wa-group-broadcast-attachment.md:87`).

**Architecture:** api-gateway (Open API, `@ApiKeyAuth`) → gRPC → whatsapp service (Baileys) → `sock.groupFetchAllParticipating()` dengan cache Redis (pola sama dengan `getGroupMetadata` yang sudah ada). Tidak ada perubahan skema DB.

**Tech Stack:** NestJS, gRPC (proto-types), Baileys (`@whiskeysockets/baileys`), Redis cache, Jest.

---

## 0. Keputusan Desain — Pilihan Sumber Data

Ada 2 kandidat cara memperoleh daftar grup. Perbandingan:

| Aspek | **Opsi A: Live Baileys `groupFetchAllParticipating`** (REKOMENDASI) | Opsi B: Agregasi DB dari conversation (`distinct groupJid`) |
|---|---|---|
| Cakupan | SEMUA grup yang diikuti akun WA (bahkan belum pernah ada chat masuk) | Hanya grup yang sudah punya conversation (minimal 1 pesan masuk) |
| Data | JID + subject + participant count, real-time (per cache) | JID + nama terdenormalisasi, bisa basi |
| Effort | ~8-10 jam (1 RPC baru + 1 endpoint baru) | ~6-8 jam (query agregasi + index + lookup nama) |
| Risiko perf | Rendah — read ke session + cache Redis, 0 sentuh collection besar | **Sentuh `conversations` collection besar** (zero-tolerance perf; butuh index `groupJid`+platform, `explain()` gate) |
| Dependency | Session WA harus connected (kalau putus → error jelas, bukan list kosong silent) | Tidak tergantung session |
| Stack existing | ✅ Pola cache `GROUP_META_DATA` sudah ada (`baileys.service.ts:457-467`) | 🟡 `buildWhatsAppWebGroupFilter` ada (`conversation.repository.ts:3254`) tapi belum untuk distinct list |
| Anti-ban | ✅ Aman — `groupFetchAllParticipating` = operasi list ringan (setara buka daftar chat) | ✅ tidak kena |

**Verdict:** **Opsi A** — cakupan lengkap (grup tanpa chat pun muncul, wajib untuk picker broadcast), 0 risiko perf ke collection existing, dan reuse pola cache yang sudah ada. Opsi B ditolak karena cakupan tidak lengkap + nyentuh collection besar.

**Keputusan lain (diasumsikan, bisa di-override):**
- Path endpoint: `GET /wa-groups` (generic, bukan di bawah `/broadcast`) — supaya bisa dipakai ulang oleh fitur lain (mis. 14A panel group detail).
- Cache: Redis TTL **10 menit** per `accountChannelId` — cukup segar untuk picker, tetap lindungi session dari call berulang. Tanpa `?refresh=true` (YAGNI — bisa ditambah kalau ada kebutuhan).
- 1 grup = 1 entri (konsisten 6A FR-003 "1 group = 1 recipient"), tanpa fan-out anggota.

---

## 1. Konteks & Asumsi

- Repo BE: `C:\Users\MyBook SAGA 12\Desktop\BE satuinbox\omnichannel-satuinbox-be` (read-only reference — **implementasi butuh persetujuan user**; lihat Risiko).
- Pola Open API existing: `@ApiKeyAuth()` + `@LogOpenApiRequest()` + `ClientGrpc` (`apps/api-gateway/src/app/broadcast/broadcast.open.controller.ts:29-31,48`).
- gRPC contract: `libs/proto-types/src/lib/whatsapp.ts:154-179` (`WhatsappController` + `WhatsappControllerMethods()`).
- Cache pattern: `apps/whatsapp/src/app/services/baileys.service.ts:457-467` (`getGroupMetadata`, `REDIS_PREFIX.GROUP_META_DATA`, TTL 1 hari) + `whatsapp-connection.service.ts:115-118` (`cachedGroupMetadata`).
- Baileys menyediakan `sock.groupFetchAllParticipating()` native → map `{ [jid]: GroupMetadata }` — **belum ter-wire** di codebase (0 hit, sudah digrep).
- PRD impact: 6A masih **Draft** dengan OQ-7a open ("Group ID source dari channel integration mana?"). Endpoint ini = jawaban OQ-7a. Asumsi: FR baru ditambahkan ke 6A (bukan PRD baru) — konfirmasi PM saat eksekusi.
- Asumsi proto: `whatsapp.ts` di proto-types adalah source of truth (generated atau hand-maintained — **cek file `.proto` sumber saat Task 1**; kalau generated, edit `.proto` + regen).

---

## 2. Bentuk API (kontrak yang akan dibangun)

```
GET /wa-groups?accountChannelId=<opsional>
Header: x-api-key (Open API key, sama seperti /broadcast)

Response 200:
{
  "groups": [
    {
      "accountChannelId": "665f…",
      "groupJid": "120363000000000000@g.us",
      "name": "Grup 3PL Batch AWB",
      "participantsCount": 42
    }
  ]
}

Error:
- 401  x-api-key tidak valid (existing ApiKeyAuth)
- 404  ACCOUNT_CHANNEL_NOT_FOUND — accountChannelId bukan milik company dari API key
- 409  SESSION_NOT_CONNECTED — session WA channel tidak connected (jangan return list kosong silent)
```

Tanpa `accountChannelId` → gabungkan semua account channel WA Web milik company yang connected.

Alur:

```
Lincah ── GET /wa-groups ──▶ api-gateway (ApiKeyAuth + tenant resolve)
                                │ gRPC FetchGroups
                                ▼
                          whatsapp service
                                │ cache hit? ── ya ──▶ return
                                │ tidak
                                ▼
                          Baileys sock.groupFetchAllParticipating()
                                │ tulis cache (TTL 10m)
                                ▼
                             response
```

---

## 3. Task Breakdown

### Task 0: Phase 0 Change Intake Brief + Patch PRD 6A

**Objective:** Penuhi governance (brief wajib sebelum patch PRD) + dokumentasikan FR baru.

**Files:**
- Create: `Assessments/req-lincah-ticket/change-intake/get-wa-groups-brief.md` (pakai template `Assessments/templates/Setup/change-intake-brief-template.md`)
- Modify: `PRD/req-lincah-ticket/6A-wa-group-broadcast-attachment.md` — tambah **FR-006 — List WA Group (GET)** di §5, update OQ-7a → **Partial RESOLVED** (source group ID = endpoint `GET /wa-groups`), revision history v1.2 (Author: Dany Christian)

**Steps:**
1. Isi brief: perubahan = behavior baru (endpoint read-only baru), blast radius = additive (0 perubahan behavior existing), classification = new-endpoint.
2. Patch 6A: FR-006 + AC-FR-006a (given 3 grup terkoneksi, when GET /wa-groups, then 3 entri JID+nama kembali) + AC-FR-006b (session putus → 409 SESSION_NOT_CONNECTED, bukan list kosong).
3. Verifikasi: baca ulang 6A, pastikan tabel OQ dan revision history konsisten.

**Estimasi: ~1.5 jam**

### Task 1: Proto — tambah RPC `FetchGroups`

**Objective:** Extend gRPC contract whatsapp service.

**Files:**
- Modify: `libs/proto-types/src/lib/whatsapp.ts` (interface `WhatsappController:154` + `WhatsappControllerMethods():177` grpcMethods array) — dan file `.proto` sumbernya jika ada (cek `libs/proto-types/` untuk `.proto`; kalau generated, edit `.proto` lalu regen)

**Steps:**
1. Cek sumber proto: `search_files("*.proto", path="libs/proto-types")`. Edit sumber yang benar.
2. Tambah message `FetchGroupsRequest { account_channel_id }` dan `FetchGroupsResponse { groups[] }` (tiap group: `account_channel_id`, `group_jid`, `name`, `participants_count`).
3. Tambah method `FetchGroups` ke interface + `grpcMethods` array.
4. Build proto-types: `npx nx build proto-types` — expected: PASS.

**Estimasi: ~1 jam**

### Task 2: whatsapp service — `fetchAllGroups` + cache

**Objective:** Implementasi list grup live via Baileys dengan cache.

**Files:**
- Modify: `apps/whatsapp/src/app/services/baileys.service.ts` (dekat `getGroupMetadata:457`)
- Modify: `apps/whatsapp/src/app/app.controller.ts` (tambah handler `fetchGroups`, ikuti pola `getInstance:145`)
- Modify: constants file tempat `REDIS_PREFIX` (tambah `GROUP_LIST`)

**Step 1 — tulis test dulu (TDD):** `apps/whatsapp/src/app/services/baileys.service.spec.ts` (buat jika belum ada):

```ts
it('fetchGroups returns all groups and caches for 10 minutes', async () => {
  (service as any).sock = {
    groupFetchAllParticipating: jest.fn().mockResolvedValue({
      '120363001@g.us': { id: '120363001@g.us', subject: 'Grup 3PL', participants: [1, 2] },
      '120363002@g.us': { id: '120363002@g.us', subject: 'Seller VIP', participants: [1] },
    }),
  };
  const result = await service.fetchAllGroups(false);
  expect(result).toHaveLength(2);
  expect(result[0]).toMatchObject({ groupJid: '120363001@g.us', name: 'Grup 3PL', participantsCount: 2 });
  // second call served from cache — socket NOT called again
  await service.fetchAllGroups(false);
  expect((service as any).sock.groupFetchAllParticipating).toHaveBeenCalledTimes(1);
});

it('fetchGroups throws SESSION_NOT_CONNECTED when sock is null', async () => {
  (service as any).sock = null;
  await expect(service.fetchAllGroups(false)).rejects.toThrow(/SESSION_NOT_CONNECTED/);
});
```

**Step 2:** run → FAIL (fungsi belum ada).

**Step 3 — implementasi minimal:**

```ts
async fetchAllGroups(refresh = false): Promise<GroupListItem[]> {
  if (!this.sock) throw new Error('SESSION_NOT_CONNECTED');
  const key = REDIS_PREFIX.GROUP_LIST + accountChannelId;
  const has = await this.deps.cache.exists(key);
  if (!has || refresh) {
    const map = await this.sock.groupFetchAllParticipating();
    const list = Object.values(map).map(g => ({
      groupJid: g.id, name: g.subject ?? '', participantsCount: g.participants?.length ?? 0,
    }));
    await this.deps.cache.set(key, list, CacheTTLEnum.TEN_MINUTES); // fallback: detik = 600
    return list;
  }
  return (await this.deps.cache.get(key)) ?? [];
}
```

(Catatan: `sock.groupFetchAllParticipating()` native Baileys — cek signature aktual di `node_modules/@whiskeysockets/baileys` saat implementasi; map bisa berupa `Map` atau object.)

**Step 4:** run test → PASS.

**Step 5:** controller handler `fetchGroups` → map error `SESSION_NOT_CONNECTED` ke gRPC error code yang benar (ikuti pola `GrpcInternalException` di `app.controller.ts:108-112`, tapi dengan code spesifik).

**Estimasi: ~3 jam**

### Task 3: api-gateway — Open API endpoint `GET /wa-groups`

**Objective:** Expose ke Lincah dengan auth + logging yang sama seperti broadcast Open API.

**Files:**
- Create: `apps/api-gateway/src/app/wa-group/wa-group.open.controller.ts`
- Create: `apps/api-gateway/src/app/wa-group/dto/get-wa-groups.dto.ts` (`accountChannelId?` optional, `@IsString()`)
- Create: `apps/api-gateway/src/app/wa-group/constants.ts` (swagger docs)
- Modify: module api-gateway (register controller + gRPC client `WHATSAPP_PACKAGE_NAME` — mirror binding `broadcast.open.controller.ts:17-27`)

**Steps (TDD — e2e-ish controller test, mirror test broadcast open controller yang ada):**
1. Test: valid API key → 200 + groups ter-map; `accountChannelId` bukan milik tenant → 404; session putus → 409.
2. Implementasi controller: `@Controller('wa-groups')`, `@ApiKeyAuth()`, `@LogOpenApiRequest()`, `@Get()` → `firstValueFrom(this.whatsappClient.fetchGroups(...))` → map ke response shape §2.
3. Validasi kepemilikan `accountChannelId` terhadap company dari `RequestContext` (API key) — **jangan bocorkan data tenant lain**.
4. Swagger summary konsisten dengan `BROADCAST_DOCS` style.

**Estimasi: ~3 jam**

### Task 4: Verifikasi end-to-end + QA

**Objective:** Buktikan endpoint jalan di environment dev.

**Steps:**
1. Unit + lint: `npx nx test whatsapp`, `npx nx test api-gateway`, `npx nx lint` — expected PASS.
2. Smoke di dev (dev-v2-api.satuinbox.com atau local stack sesuai `satuinbox-local-stack` skill): `curl -H "x-api-key: …" "https://…/api/wa-groups"` → bandingkan isi dengan daftar grup di UI (Saluran → Wa Web Group) — harus match.
3. Kasus negatif: session logout → expect 409, bukan `200 []`.
4. QA artifact: test case manual TSV (opsional, sesuai `satuinbox-manual-tsv-suite`) — 4 kasus: happy path, filter accountChannelId, accountChannelId asing (404), session putus (409).

**Estimasi: ~2.5 jam**

---

## 4. Total Estimasi

| Task | Jam |
|---|---|
| 0 — Intake brief + patch 6A | ~1.5 |
| 1 — Proto RPC | ~1 |
| 2 — whatsapp service + cache (TDD) | ~3 |
| 3 — api-gateway endpoint (TDD) | ~3 |
| 4 — Verifikasi + QA | ~2.5 |
| **Total** | **~11 jam (≈1.5 hari dev)** |

## 5. Risiko & Open Questions

| # | Item | Catatan |
|---|---|---|
| R-1 | Session WA putus | Didesain eksplisit: 409 SESSION_NOT_CONNECTED, bukan list kosong (jebakan silent-failure) |
| R-2 | Anti-ban | `groupFetchAllParticipating` = call ringan (setara buka chat list) + cache 10m → volume negligible. Koordinasi tetap ke `Assessments/whatsapp-web/wa-outbound-anti-ban-guard` sebelum GO (6A §7) |
| R-3 | Multi-account tenant | Tanpa param = gabung semua channel; kalau ternyata tenant banyak akun, response sudah bawa `accountChannelId` per entri |
| OQ-1 | Repo BE = reference read-only | **Butuh persetujuan sebelum edit** — jalankan implementasi via workflow-coder + konfirmasi user |
| OQ-2 | PRD placement: FR di 6A vs PRD baru | Asumsi di plan ini: FR-006 di 6A (karena OQ-7a ada di sana). Konfirmasi PM |
| OQ-3 | Sumber proto (`.proto` vs TS hand-edit) | Diverifikasi di Task 1 step 1 |
| OQ-4 | Cache TTL 10 menit cukup? | Bisa dinaikkan/turunkan tanpa ubah kontrak API |

## 6. Files Likely to Change (summary)

```
PRDanalisis (artifacts):
  Assessments/req-lincah-ticket/change-intake/get-wa-groups-brief.md   (new)
  PRD/req-lincah-ticket/6A-wa-group-broadcast-attachment.md            (patch FR-006 + OQ-7a)

BE (omnichannel-satuinbox-be):
  libs/proto-types/src/lib/whatsapp.ts (+ .proto sumber jika ada)       (patch)
  apps/whatsapp/src/app/services/baileys.service.ts                    (patch — fetchAllGroups)
  apps/whatsapp/src/app/services/baileys.service.spec.ts               (new/patch — TDD)
  apps/whatsapp/src/app/app.controller.ts                              (patch — handler fetchGroups)
  apps/whatsapp/.../constants (REDIS_PREFIX.GROUP_LIST)                (patch)
  apps/api-gateway/src/app/wa-group/wa-group.open.controller.ts        (new)
  apps/api-gateway/src/app/wa-group/dto/get-wa-groups.dto.ts           (new)
  apps/api-gateway/src/app/wa-group/constants.ts                       (new)
  apps/api-gateway module (register)                                   (patch)
```
