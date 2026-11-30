# PRD — 4A: Broadcast Create via Open API — Attachment Support

| Field | Value |
|---|---|
| **WP** | 4443 (4A) |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — OQ-7e RESOLVED (attachment contract); sisa OQ-4a (size/tipe limit config)** |
| **Mode** | Standard PRD (additive field + media handling) |
| **Iteration** | 1 (Core First Mile — foundation for 6A/15A) |
| **AC Covered** | AC-11, AC-13 (partial — attachment infra) |
| **Gap IDs** | G7-7 (s7-broadcast-open-api-breakdown §5) |
| **Source** | PRD Lincah V2 §7.1 (line 371), §5.3 req-1 (line 275), AC-11; Assessment `section-breakdown/s7-broadcast-open-api-breakdown.md` §5 |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Gap murni = field `attachment` (properties + create sudah ada). Koreksi: TIDAK depends 11A. |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim, current-state file:line, Open Questions (attachment contract shared 6A/15A). Status → Draft. |
| v1.2 | 2026-11-04 | Dany Christian | OQ-7e RESOLVED (§4.1, lock 4A/6A/15A): storage = `mediaId` media-service SELALU (bukan URL eksternal — SSRF+rapuh), ingest `sourceUrl` opsional di-guard. Per-channel: WA 1 attachment+caption / Email attachment[]+body, validasi strategy. Code-verified pola `MessageAttachment`/`batchGenerateSharedTokens`. |
| v1.3 | 2026-11-04 | Dany Christian | §4.2 dua jenis attachment: LINK (URL di `message` body, free-text, 0 dev) vs MEDIA/DOC (field `attachment.mediaId`). Boleh barengan. FR-004 + AC. Jawab notule "broadcast attachment link vs doc/media". Code-verified `message` free-text tanpa filter URL. |

---

## 2. Overview

Lincah membuat broadcast via Open API dengan lampiran file (report Excel/PDF, dll). Create broadcast + Custom Properties **sudah ada** di Open API — gap **murni** = field `attachment`.

## 3. Current State (code-verified v2.7.0 — JANGAN bangun ulang)

`OpenApiBroadcastDto` existing sudah punya: `name`, `channel`, `teamInboxId`, `sender`, `audience[]`, `message`, `scheduleAt`, **`properties[]`** (→ di-map ke `broadcast.metaData`), `broadcastTemplateId`, `variableSamples[]`. Custom Properties broadcast **sudah mengalir** (`data.properties` → `metaData` di `broadcast.open.controller.ts:111`). Response create sudah kembalikan broadcast id + status.

**Gap:** schema broadcast belum punya field `attachment`; DTO belum terima `attachment`.

## 4. Scope

### In Scope
1. Tambah field `attachment` di `OpenApiBroadcastDto` — OPTIONAL, berisi **`mediaId`** (reference ke media-service), BUKAN URL mentah.
2. Handle resolve mediaId → permanent token URL di broadcast service (reuse pola `batchGenerateSharedTokens` existing) + pipeline kirim.
3. **Ingest opsional** `sourceUrl` → fetch sekali (di-guard) → simpan ke media-service → jadi mediaId internal.
4. Validasi tipe/ukuran file ikut batasan channel (strategy per-channel).

### Out of Scope
- Custom Properties / `properties` (sudah ada).
- Create broadcast flow (sudah ada).
- Jenis attachment WA Group lengkap → 6A (§7.5).

### 4.1 Kontrak Attachment — OQ-7e RESOLVED (lock untuk 4A/6A/15A)

**Storage = SELALU media-service reference (`mediaId`), bukan URL eksternal** (keputusan PM 2026-11-04). Alasan (code-verified): pola attachment existing (`MessageAttachment`/`AttachmentTicket` = `{type,url,filename?,mimeType?,size?}`) selalu simpan **permanent token URL dari media-service**, bukan presigned/eksternal. Media-service presigned URL expire 15 menit → di-convert ke token URL permanen (`message.service.ts:1761-1797` `batchGenerateSharedTokens`). URL eksternal = SSRF + delivery rapuh (URL integrator bisa mati) → ditolak sebagai storage.

**Kontrak unified (shared 4A/6A/15A):**
```
attachment: {
  mediaId: string,           // reference media-service (jalur utama, WAJIB sbg storage)
  sourceUrl?: string,        // OPSIONAL — ingest sekali: fetch→media-service→mediaId (di-guard allowlist+size+mime)
  type: IMAGE|VIDEO|AUDIO|DOCUMENT,   // MessageAttachmentTypeEnum existing
  filename?: string,
  mimeType?: string,
  caption?: string           // WA: caption menyatu; Email: diabaikan (pakai body)
}
```
- **Jalur utama**: integrator upload file ke media-service → dapat `mediaId` → kirim di create broadcast. SatuInbox resolve → token URL permanen → kirim recipient. File di-host SatuInbox, delivery reliable, no SSRF.
- **Ingest opsional**: integrator kasih `sourceUrl` → SatuInbox fetch **sekali** saat create (guard: allowlist domain + size + mime) → simpan ke media-service → pakai mediaId internal untuk delivery. URL eksternal TIDAK disimpan sebagai sumber delivery (tak re-fetch tiap kirim).

**Per-channel capability (OQ-7e-b):**
| Channel | Bentuk | Caption/body | Tipe |
|---|---|---|---|
| WA 1:1 (4A) / WA Group (6A) | **1 attachment** + caption menyatu | caption | enum WA (IMAGE/VIDEO/AUDIO/DOCUMENT) + provider limit |
| Email (15A) | **`attachment[]` array** (multi-lampiran MIME) | subject + HTML body (caption diabaikan) | lebih luas (XLSX/PDF/zip) + size email provider |

Validasi per-channel = **strategy** (ikut pola `AudienceValidator` conditional yang sudah diputus 6A/15A): WA validator tipe-enum+limit, Email validator mime+size-email.

### 4.2 Dua Jenis Attachment — LINK vs MEDIA/DOC (keputusan PM 2026-11-04)

PRD Lincah §7.5 menyebut attachment termasuk **"file/report link"** dan **file media/doc**. Keduanya = **dua jalur berbeda**, keduanya didukung:

| Jenis | Jalur | Mekanisme | Dev |
|---|---|---|---|
| **Attachment LINK** | URL disisipkan di **`message` body** | free-text (`message?: string`, `@IsString`); recipient klik (WA/Email auto-render clickable) | **0 dev** (code-verified: `OpenApiBroadcastDto.message` = free-text, tanpa filter URL) |
| **Attachment MEDIA/DOC** | field **`attachment.mediaId`** (§4.1) | upload media-service → mediaId → kirim sbg lampiran | WP ini (4A) |

- **Link di body = free-text apa adanya** (keputusan PM): tanpa validasi/sanitasi URL, tanpa allowlist. Integrator (terkontrol via API key) tanggung jawab atas isi link. Konsisten behavior `message` existing.
- **Boleh barengan**: satu broadcast boleh punya link di body **DAN** `attachment` media/doc sekaligus (tak eksklusif). Contoh: body "Laporan harian: https://lincah.app/r/123" + attachment XLSX.
- Code-verified: `message?: string` (`post-open-api-broadcast.dto.ts:113`) = `@IsString` + `MinWordsValidator` + maxLength, **tak ada filter URL** → link di body sudah jalan, 0 perubahan.

## 5. Functional Requirements

### FR-001 — Field `attachment` (mediaId) di DTO (P0)
`OpenApiBroadcastDto` terima `attachment` (lihat §4.1 kontrak), optional. Storage = `mediaId`; `sourceUrl` ingest opsional.
**AC-FR-001a** — Given integrator create broadcast dengan `attachment.mediaId` valid, When valid, Then attachment tersimpan (reference media-service) & terkirim bersama broadcast.
**AC-FR-001b** — Given create broadcast tanpa `attachment`, When submit, Then berhasil (backward-compatible).
**AC-FR-001c** — Given `attachment.sourceUrl` (tanpa mediaId), When valid (allowlist+size+mime), Then di-ingest ke media-service → mediaId internal → tersimpan; URL eksternal tak disimpan sbg sumber delivery.
**AC-FR-001d** — Given `sourceUrl` di luar allowlist / oversize / mime tak didukung, When submit, Then REJECT (guard SSRF).

### FR-002 — Media handling di broadcast service (P0)
Broadcast service resolve `mediaId` → permanent token URL (reuse `batchGenerateSharedTokens`); schema broadcast simpan reference.
**AC-FR-002a** — Given attachment `mediaId` valid, When broadcast dikirim, Then recipient menerima pesan + attachment (via token URL permanen, tak expire).

### FR-003 — Validasi attachment per-channel (P0)
Tipe/ukuran ikut batasan channel via strategy (WA: enum+provider limit; Email: mime+size email).
**AC-FR-003a** — Given attachment melebihi batas / tipe tak didukung channel, When submit, Then ditolak dengan error jelas per-channel.

### FR-004 — Attachment LINK via body (P0 · §4.2, 0 dev verify)
URL di `message` body = jalur "attachment link", free-text apa adanya (tanpa validasi URL). Boleh barengan dengan `attachment` media/doc.
**AC-FR-004a** — Given broadcast dengan URL di `message` body, When dikirim, Then recipient terima pesan dengan link (clickable di WA/Email), tanpa error.
**AC-FR-004b** — Given broadcast dengan URL di body **DAN** `attachment.mediaId`, When dikirim, Then recipient terima body (link) + lampiran file keduanya.

### 3b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 2)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-11 | Broadcast Custom Properties (`ref.tracking_no`/`ref.external_id`/`ref.batch_id`) tersimpan + dibaca | (properties existing) + FR-001 | 🟢 `properties[]` ✅; baca via 7A GET /:id |
| AC-13 | Hourly/daily report XLSX/PDF/image attachment | FR-001/002/003 | 🔴 attachment infra = WP ini (enabler 6A/15A) |

## 6. Regression Safety

- Field `attachment` OPTIONAL → broadcast tanpa attachment + yang pakai `properties` existing **0 perubahan**.
- Tak menyentuh create/retry/delivery existing.

## 7. Dependencies & Risks

- **Butuh:** infra attachment (shared dengan **6A** & **15A**).
- **TIDAK depends 11A** — `properties` broadcast payload sudah ada; 11A = model Custom Properties TICKET, beda domain.
- **Memblokir:** 6A (4445) — WA Group broadcast reuse attachment handling 4A.

| ID | Risk | Mitigasi |
|---|---|---|
| R-001 | ~~Format media ID vs URL beda antar channel~~ RESOLVED (§4.1) → storage selalu mediaId | Lihat §4.1 kontrak; delivery via token URL permanen |
| R-002 | Ingest `sourceUrl` = SSRF vector | Guard allowlist domain integrator + size + mime; fetch sekali saat create, bukan delivery-time |

## 7b. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-7e | Attachment contract: media-service reference (media id) atau URL? per-channel capability matrix (WA caption+doc vs email attach)? **Lock sekali untuk 4A/6A/15A.** | BE | ✅ **RESOLVED → mediaId (media-service) SELALU sbg storage** + ingest `sourceUrl` opsional (di-guard). Per-channel: WA 1 attachment+caption / Email attachment[]+body, validasi strategy. Keputusan PM 2026-11-04 (code-verified pola `MessageAttachment`+`batchGenerateSharedTokens`). Lihat §4.1. |
| OQ-4a | Ukuran/tipe limit attachment per channel — hardcode atau config per-channel? | BE + PM | ☐ Open |

## 8. Effort

2-3d dev + 2d QA (turun dari 3d: properties sudah ada).
