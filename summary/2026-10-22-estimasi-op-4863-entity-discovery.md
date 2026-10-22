# Summary — Estimasi Effort OP #4863 (12A Entity-Based Ticket & Conversation Discovery)

> Session 2026-10-22 · Task: engineering estimation berbasis data real repo (read-only BE/FE).

## Ringkasan
- Klasifikasi: **new** (confidence high) — grep BE+FE `external_client_id`/`externalStoreId`/entity discovery = 0 hasil; §2.4 code-verified gap di `Assessments/req-lincah-ticket/section-breakdown/s2-contact-entity-history-breakdown.md`.
- Baseline reuse kuat: ticket list filter infra (`buildTicketFilters`/`combineFilters`), Atlas global ticket search, `ContactReference` (people-service, sourceType 'ticket' sudah ada enum, belum diisi ticket-service), `conversation.repository.findByContactId`.
- Estimasi: dev 62 jam-orang (≈7.75 d), QA 32 jam-orang (4 d), terpisah.

## Bukti kunci
- `apps/ticket-service/src/app/schemas/ticket.schema.ts` — tanpa contactId/external key (gap).
- `apps/ticket-service/src/app/repositories/ticket.repository.ts` — filter builder reusable (relationLabelKey/status/customFields/pagination/RBAC view).
- `apps/people-service/src/app/schemas/contact-reference.schema.ts` — model link contact↔ticket/conversation + index `{contactId, sourceType}`.
- FE: `apps/omnichannel/stores/ticket/ticket.store.ts`, `components/molecules/ticket/filter/` — filter UI baseline.

## Output
JSON estimasi dikirim ke user sesuai format kontrak (devHours=62, qaHours=32). Tidak ada perubahan file di repo BE/FE (read-only dipatuhi).
