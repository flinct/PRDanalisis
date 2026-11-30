# PRD — 7A: Broadcast Detail, Search & Deep Link via Open API (expose, no retry)

| Field | Value |
|---|---|
| **WP** | 4446 (7A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | Ready for review |
| **Mode** | Standard PRD (expose endpoint + index) |
| **Iteration** | 1 (Core First Mile) — expose-only, scope menyusut |
| **AC Covered** | AC-14, AC-17 (served); AC-15/AC-16 reuse existing (retry/cancel DROP); AC-51 (P1 search) |
| **Gap IDs** | G7-8, G7-10 (s7-broadcast-open-api-breakdown §7) |
| **Source** | PRD Lincah V2 §7.7/§7.8/§7.9; Assessment `section-breakdown/s7-broadcast-open-api-breakdown.md` §7 (update 2026-10-26) |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD scope final (menyusut): expose GET detail + search + deep-link. Retry/cancel/status-terpisah DROP (reuse mekanisme existing). |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 2 (incl AC yang di-DROP + alasan reuse), current-state file:line, Open Questions. |
| v1.2 | 2026-11-04 | Dany Christian | `batch_reference → ref.batch_id` (reserved `ref.*` namespace, sinkron 17A OQ-4b; tetap key di `broadcast.metaData`, injection). |

## 2. Overview
Lincah perlu melihat detail broadcast, mencari broadcast by reference, dan deep-link ke halaman detail via Open API. Create broadcast sudah ada; yang kurang = expose endpoint baca + search by `ref.batch_id` terindex.

## 3. Current State (code-verified v2.7.0)
- `GET /open-api/broadcast/list` hanya filter status. Internal `broadcast.controller.ts:80` `GET /` punya `search` (name/originContent/recipients/sender, `broadcast.repository.ts:126`) — TIDAK by reference/batch, belum Open API.
- `getById` ada internal (`broadcast.service.ts:587`), belum ter-expose.
- Retry-until-reply ada (`broadcastRetryEnabled` default false, delay 24h) — reuse.
- `ref.batch_id` disimpan sebagai key namespaced di `broadcast.metaData` (Mixed, via `properties`→`metaData` di `broadcast.open.controller.ts:111`), **un-indexed** (collection-scan risk).

## 4. Scope
### In Scope
1. Expose `GET /open-api/broadcast/:id` — return SEMUA detail (status + recipients + metadata).
2. Expose search broadcast via Open API; tambah search by `ref.batch_id`.
3. Promote `ref.batch_id` jadi field terindex (Opsi 2) — hindari regex Mixed. Backfill migration.
4. Deep-link: Lincah construct URL + SatuInbox route halaman detail baca endpoint ini (serap 5A/AC-17).

### Out of Scope
- Endpoint retry baru (reuse `broadcastRetryEnabled` / Lincah re-hit create).
- Endpoint status terpisah (digabung ke `GET /:id`).
- Cancel broadcast.

## 5. Functional Requirements
**FR-001 — GET /:id detail (P0).** AC: Lincah GET by id → status + recipients + metadata lengkap.
**FR-002 — Search by ref.batch_id (P0, indexed).** AC: search `ref.batch_id` → broadcast muncul via index (bukan collection scan); search name/sender existing tetap jalan.
**FR-003 — Index ref.batch_id (Opsi 2, P0).** Promote ke field terindex + backfill. AC: query `explain()` index-backed.
**FR-004 — Deep link (P0).** AC: URL `app.satuinbox/broadcast/{id}` → halaman detail ter-render dari `GET /:id`.

### 5b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 2)

| AC | Skenario | FR / Resolusi | Testability (s10) |
|---|---|---|---|
| AC-14 | Broadcast Status by broadcast_id (overall + per-recipient + reason + ts) | FR-001 (`GET /:id` gabung status) | 🟡 internal ada, expose = WP ini |
| AC-17 | Deep link buka specific Broadcast Detail | FR-004 | 🟡 GET /:id = WP ini |
| AC-15 | 94 sukses 6 gagal → Retry Failed Only | **DROP endpoint baru** — reuse `broadcastRetryEnabled` per-org (delay 24h) / Lincah re-hit create | 🟡 (lihat §4 Out of Scope + s7 §7 UPDATE) |
| AC-16 | Cancel sebagian Pending/Queued | **DROP** — cancel tidak dibangun (`BroadcastStatusEnum.CANCELED` ada, open-api cancel tidak perlu) | — out of scope |
| AC-51 | Search Broadcast via indexed Custom Properties (P1) | FR-002/003 (search by `ref.batch_id` indexed) | 🟡 P1 — diserap in-scope via index Opsi 2 |

> s7 §7 UPDATE 2026-10-26: retry endpoint & cancel di-DROP (keputusan PM). `POST /:id/retry` tidak dibangun → concern idempotency double-send jadi moot untuk 7A. Status detail digabung ke `GET /:id`.

## 6. Regression Safety
Expose GET = read-only, 0 impact delivery/retry existing. Index `ref.batch_id` additive (sparse). Tak ubah processor/create.

## 7. Dependencies & Risks
- Independen (no cross-WP dep). Menyerap 5A (4444, Rejected).
- R-001: index `ref.batch_id` perlu **backfill migration** untuk broadcast existing.

## 7b. Open Questions / Pre-Dev Locks

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-7f | Status/detail response shape per-recipient berbeda per channel (WA number vs group vs email)? `GET /:id` harus akomodasi 3 bentuk (koordinasi 6A/15A) | BE + Lincah | ☐ Open |
| OQ-7h | `ref.batch_id` promote: field top-level baru vs partial index di `metaData`? backfill window? | BE | ☐ Open |

## 8. Effort
2-3d dev + 2d QA (turun dari 5.5d — scope menyusut: expose-only, retry/cancel drop).
