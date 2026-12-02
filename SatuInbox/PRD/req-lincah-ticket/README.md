# PRD Index — Satuinbox × Lincah Integration (req-lincah-ticket)

> **Epic:** 4625 — Satuinbox x Lincah new req
> **Source of Truth:** `PRD Lincah V2.pdf` (9 section, 52 AC, 3 iterasi)
> **Assessment (analisa decision-bearing):** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0) + `section-breakdown/s1..s10`
> **Last updated:** 2026-11-26 — tambah `19A-get-wa-groups-open-api.md` (enabler 6A, tutup OQ-7a). 2026-11-04 — PRD dilengkapi self-contained (AC verbatim di-embed, FR→AC mapping, current-state file:line, Open Questions/Pre-Dev Locks, status realignment).

## Konvensi

Setiap PRD kini **self-contained untuk implementasi** — dev/QA tak perlu buka assessment untuk tahu *apa* yang dibangun + *AC*-nya. Assessment tetap sumber analisa (gap, effort, risk). Tiap PRD memuat:
- Header: WP, Epic, Priority, **Iteration**, **AC Covered**, **Gap IDs**, Depends, Source.
- Current State: tabel **code-verified file:line**.
- Functional Requirements dengan **FR → AC** mapping inline.
- Section **Acceptance Criteria — verbatim PRD Lincah V2 §10**.
- Section **Open Questions / Pre-Dev Locks** (status ☐ Open / ✅ Locked) — gate sebelum dev.
- Regression Safety + Effort.

**Status = Draft** berarti masih ada Open Question belum di-lock → belum boleh masuk dev (Requirement Package Freeze belum). **Ready** = tak ada OQ terbuka (bug-fix / verify-only).

## Daftar PRD

| WP | File | Fitur | Prio | Iter | Status | Depends |
|---|---|---|---|---|---|---|
| 5256 | `16A-auto-create-ticket-policy.md` | Ticket Policy: dedup per-unit (`ref.tracking_no`) + idempotency | P0 | 1 | Draft | 17A |
| 5257 | `17A-custom-properties-api.md` | Custom Properties API write path + index | P0 | 1 | Draft | 11A |
| 4862 | `11A-fix-ticket-custom-attr-readonly.md` | Fix read-only custom attr (casing bug) | P0 | 1 | Ready (bug-fix) | — |
| 4455 | `8A-webhook-incoming-reliability.md` | Webhook payload + incoming + reliability | P0 | 1 | Draft | 11A, §7 |
| 4443 | `4A-broadcast-attachment-support.md` | Broadcast attachment field | P0 | 1 | Draft | — |
| 4445 | `6A-wa-group-broadcast-attachment.md` | WA Group Broadcast + attachment | P0 | 1 | Draft | 4A |
| 5784 | `19A-get-wa-groups-open-api.md` | GET WA Groups via Open API (enabler 6A — tutup OQ-7a) | P0 | 1 | Draft | — (6A depends on this) |
| 4866 | `15A-email-broadcast-channel.md` | Email Broadcast channel (greenfield) | P0 | 1 | Draft | 4A |
| 4446 | `7A-broadcast-detail-search-deeplink.md` | Broadcast detail/search/deeplink (expose) | P0 | 1 | Ready | — |
| 4458 | `9A-team-inbox-verify-only.md` | Team Inbox via Open API (verify-only) | P2 | 1 | Ready (0 dev) | — |
| 4864 | `13A-contact-metadata-multiple-search.md` | Contact metadata multiple + search + index | P0 | 2 | Draft | — |
| 4865 | `14A-wa-group-edit-contact-external-ref.md` | Edit external-ref contact dari grup | P0 | 2 | Draft | 13A |
| 4863 | `12A-entity-based-discovery.md` | Entity-based ticket/conv discovery | P0 | 2 | Draft | 13A |
| 4442 | `3A-bulk-ticket-field-update.md` | Bulk ticket field update + Select-All-Filter | P0 | 2 | Draft | 11A |
| 4440 | `1A-configurable-ticket-grouping.md` | Configurable ticket grouping | P1 | 3 | Draft | — |
| 4441 | `2A-link-chat-to-ticket-fallback.md` | Manual link conv↔ticket (fallback) | P1 | 3 | Draft (conditional) | 12A |
| 5783 | `18A-relation-panel-detail-views.md` | §3 Relation Panel (IA-1, 2 surface) + chip AWB | P0 | 2 | Draft | 12A, 13A, 17A |

## Traceability WP → PRD Lincah V2 (PDF)

Setiap WP menunjang poin spesifik di `PRD Lincah V2.pdf` (source of truth). Kolom **PDF line** = nomor baris di PDF (hasil ekstraksi) untuk verifikasi cepat. Ini guideline mapping task ↔ requirement PRD.

| WP | Code | PRD V2 Section | PDF line | Menunjang (requirement) |
|---|---|---|---|---|
| 5257 | 17A | §4.2 A (Custom Properties — Read-Only, API Only) | 144-182 | Dua mekanisme field: Custom Properties read-only API-managed. Write path Open API + enforcement + webhook + index. Req §4.2A.1-5. |
| 5256 | 16A | §1 Ticket Policy + §4.1 (Ticket Creation & Update) | 20-28, 130-139 | Dedup 1 unit (`ref.tracking_no`)=1 active, `ref.external_id` uniqueness, idempotency single-create, ticket-id stabil. Ketentuan §1 + §4.1.2-4. |
| 4862 | 11A | §4.2 A req-2/3 (Custom Properties read-only di UI) | 177-179 | Custom Properties read-only di Ticket Detail; agent/3PL tak bisa edit via UI termasuk bulk. (Bug casing isReadonly.) |
| 4443 | 4A | §7.1 + §7.5 + §5.3 req-1 (Broadcast Attachment) | 371, 486-495, 275 | Broadcast Attachment: file sesuai channel (XLS/PDF/image/doc). Broadcast bawa Custom Properties. Enabler 6A/15A. |
| 4446 | 7A | §7.7 + §7.8 + §7.9 (Status/History/Deep Link/Search) | 516-546 | Broadcast Status API, History, Deep Link ke specific Broadcast Detail, Search by reference. Expose Open API. |
| 4864 | 13A | §2.1 (Contact Open API & External References) | 31-56 | Upsert + Search Contact by `ref.client_id`/`ref.store_id` (sub-doc `metaData.refs[]`); Custom Properties indexed+searchable; backfill; audit. Req §2.1.1-7. |
| 4866 | 15A | §7.3 (Email Broadcast NEW/P0) + §7.4 | 425-470, 476 | Email Broadcast channel baru: subject/body/attachment, sender account, per-recipient status, retry. Req §7.3.1-12. |
| 4455 | 8A | §5.1 + §5.2 + §5.4 (Ticket/Incoming Webhook + Reliability) | 226-258, 287-296 | Ticket event payload (Custom Properties), Incoming Conversation Message Webhook (conv_id/sender/attachment), retry 8/24h + backoff + loop guard. |
| 4445 | 6A | §7.2 (WhatsApp Group Broadcast NEW/P0) + §7.5 | 381-423, 486-495 | WA Group Broadcast: group-id recipient, 1-group-1-recipient, per-group status, attachment types. Req §7.2.1-12. |
| 4442 | 3A | §6.1 (Bulk Ticket Update P0) | 300-329 | Bulk field update: Select All Matching Filter, supported field types, partial success, guard read-only Custom Properties (§6.1 rule-1). Req §6.1. |
| 4863 | 12A | §2.4 (Entity-Based Discovery) + §3 | 85-99, 100-124 | Ticket findable by contact_id/`ref.client_id`/`ref.store_id`; standalone ticket; closed conv tak pengaruh; search/filter/sort/pagination. Feeds §3 detail views. |
| 4865 | 14A | §2.3 (WhatsApp Group Custom Attributes NEW/P0) | 67-83 | Authorized agent isi external_client/store/partner di WA Group; manual/search picker; audit; group tanpa mapping tetap jalan. Req §2.3.1-8. |
| 4440 | 1A | §6.3 (Configurable Ticket Grouping P1) | 344-357 | Grouping ticket by Custom Properties (`ref.client_id`/`ref.store_id`/`ref.partner_id`/`ref.tracking_no`/issue_type/workflow_stage/action_required_by), configurable, tak hardcode. |
| 4441 | 2A | §2.4 req-7 + §3 req-6 (Explicit Link fallback P1) | 99, 119 | Explicit Conversation-Ticket Link/Unlink bila diperlukan — fallback; jalur utama = entity discovery (§2.4 line 99 larang wajib manual link). |
| 4458 | 9A | §8 (Team Inbox Integration P0) | 548-568 | Team Inbox change via Open API, routing FM→3PL→FM, ticket-id stabil, webhook on change, RBAC 3PL, seller-facing. Verify-only (shipped). |

> Catatan: §9 (Feature Development Priority, line 569-611) = pembagian Iteration 1/2/3 — tercermin di kolom **Iter** tabel Daftar PRD. §10 (Acceptance Criteria, line 613-750) = 52 AC, ter-map di AC Coverage Map bawah.

## AC Coverage Map (52 AC → WP)

| AC | Topik | WP pemilik | Catatan |
|---|---|---|---|
| AC-01 | Auto Create Ticket (id, external ref, Custom Props) | **16A (5256)** + 17A (Custom Props) | ✅ berPRD |
| AC-02 | Idempotency + uniqueness cegah duplicate | **16A (5256)** | ✅ berPRD |
| AC-03 | Dedup per-AWB (1 AWB = 1 active) | **16A (5256)** | ✅ berPRD |
| AC-04 | AWB resolved → ticket baru + historical | **16A (5256)** | ✅ berPRD |
| AC-05 | Ticket via API tanpa conversation | **16A (5256)** | ✅ berPRD (verify) |
| AC-06 | Custom Props read-only di UI | 11A | |
| AC-07, AC-08 | WA Group Broadcast | 6A | |
| AC-09, AC-10 | Email Broadcast | 15A | |
| AC-11 | Broadcast Custom Properties | 4A (+ existing) | |
| AC-12 | Multi-recipient partial-fail | 6A / 15A | |
| AC-13 | Report attachment | 4A / 6A | |
| AC-14, AC-17 | Broadcast status + deep link | 7A | |
| AC-15, AC-16 | Retry failed-only / cancel | 7A (DROP → reuse existing) | |
| AC-18 | Team routing id/history/webhook | 9A | sisi Custom Props → 11A |
| AC-19, AC-20 | 3PL reply via Ticket Room | **⚠️ UNOWNED** (verify) | §4.3/§5.3 ✅ reuse — butuh PRD verify |
| AC-21 | 3PL RBAC + read-only guard | 9A + 11A | |
| AC-22..AC-28 | Webhook events + reliability | 8A | AC-22/23 dep 11A |
| AC-29, AC-33 | Contact upsert/search external ref | 13A | |
| AC-30 | Multi-PIC terkait external ref | 13A | |
| AC-31, AC-32 | WA Group external-ref mapping | 14A (+ 12A scope) | |
| AC-34..AC-38 | Entity-based history + detail views | 12A (data) | **⚠️ §3 detail views UI UNOWNED** |
| AC-39, AC-40, AC-41 | Bulk ticket update | 3A | |
| AC-42 | Bulk 3PL reply | **⚠️ UNOWNED** (verify) | §6.2 ✅ reuse full-stack — butuh PRD verify |
| AC-43..AC-46 | Seller-facing ticket | **⚠️ sisi Lincah + partial** | §8 G8-3 visibility projection; dashboard = Lincah |
| AC-47 | Contact Merge (verified) | **⚠️ UNOWNED** (P1) | §2.2 G2-9 — tak ada PRD |
| AC-48 | Configurable grouping | 1A | |
| AC-49 | Broadcast prefill deep link | **⚠️ UNOWNED** (P1) | §7 prefill |
| AC-50 | Explicit conv-ticket link | 2A | |
| AC-51 | Broadcast search indexed props | 7A (diserap) | |
| AC-52 | Lark/3rd-party connector | **⚠️ UNOWNED** (P1, partner-dependent) | §7.4 |

## ⚠️ Coverage Gap — AC/Section P0 TANPA PRD (WAJIB diputuskan)

Temuan 2026-11-04: beberapa requirement **P0 Iteration-1 schedule driver** belum punya PRD file. Ini lubang coverage terbesar, bukan kekurangan kualitas PRD yang sudah ada.

| Area | AC | Prio/Iter | Status | Rekomendasi |
|---|---|---|---|---|
| **§1/§4.1 Ticket Policy** — dedup per-unit (`ref.tracking_no`) + `ref.external_id` + idempotency single-create | AC-01, AC-02, AC-03, AC-04 | **P0 Iter 1 (schedule driver, G1-1..G1-4)** | ✅ **BERPRD → 16A (WP 5256)** | Done. OQ-1a/1b resolved=reuse Custom Properties + reserved `ref.*`. Sisa OQ-1c/1d/1e di-lock sebelum dev. |
| **§4.2A Custom Properties write path** (integrator API-managed + index) | AC-01, AC-06, AC-22/23, AC-41 | **P0 Iter 1 (G4-1/G4-2/G4-4 + index)** | ✅ **BERPRD → 17A (WP 5257)** | Done. OQ-4a..4e semua RESOLVED (sub-doc + reserved `ref.*` + endpoint CP terpisah + Open-API-vs-UI). Sisa = hard-gate `explain()` index. 11A fix flag; 17A write path. |
| **§3 Detail Views** (All Related vs Linked, ticket-by-contact, group) | AC-34, AC-35, AC-36, AC-37, AC-38 (UI) | P0 Iter 2 (FE, gating §2.4) | ✅ **BERPRD → 18A** (IA-1, conv+ticket detail) + patch 12A (filter AWB) | AC-34 Contact Detail = surface lanjut (out of scope 18A). Pre-dev lock OQ-18a/18b. |
| **§4.3 / §5.3 3PL feedback flow** (reply via Ticket Room) | AC-19, AC-20 | P0 Iter 1 (✅ reuse) | 🟡 verify-only tanpa PRD | Tambah ke 9A (verify-only) atau PRD verify kecil. |
| **§6.2 Bulk 3PL Reply** (spreadsheet) | AC-42 | P0 Iter 2 (✅ reuse full-stack) | 🟡 verify-only tanpa PRD | PRD verify kecil (reuse `bulk-reply.service`). |
| **§2.3 Open API exposure** session-detail (read untuk Lincah) | AC-31 (partial) | P0 Iter 2 (G2-6) | 🔴 tak jelas di WP mana | Tambahkan eksplisit ke 14A atau PRD terpisah. |
| **§2.2 Contact Merge** (verified) | AC-47 | P1 Iter 3 | 🔴 tanpa PRD | P1 — buat saat Iter 3. |
| **Seller-facing visibility projection** (hide internal notes) | AC-44 | P0 Iter 1 (G8-3) | 🟡 di 9A disebut sisi-Lincah | Pisahkan bagian SatuInbox (projection PUBLIC/INTERNAL) vs Lincah. |

> **Aksi PM:** putuskan apakah buat WP/PRD baru untuk Ticket Policy (§1/§4.1) + Custom Properties API (§4.2A write path) sebelum freeze Iteration 1. Tanpa ini, 8A/12A kehilangan prasyarat dan ticket Iter-1 ter-create tanpa external refs → butuh backfill (anti-pattern, lihat s9 §3).
