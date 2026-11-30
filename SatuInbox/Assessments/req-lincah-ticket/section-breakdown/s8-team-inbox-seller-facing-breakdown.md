# §8 Team Inbox Integration & Seller-Facing Ticket — Breakdown Detail (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§8** (P0) — 9 requirements Team Inbox + Seller-Facing Ticket.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Code-verified:** BE `omnichannel-satuinbox-be` branch `master` (2026-10-14).
> **Verdict §8:** **Section paling ringan — mostly reuse.** Team change via Open API (`PATCH /:id/team`) ✅, conversation team independen dari ticket team ✅, ticket-id stabil ✅, internal/public visibility enum ✅, GET ticket untuk Lincah ✅. Gap kecil: 3PL team-scope access guard (verify) + seller-facing public-view projection (mostly sisi Lincah).

---

## 1. Requirement §8 (9 butir) vs Current State

Legend: ✅ reuse · 🟡 verify/extension · 🔴 new.

| # | Req PDF §8 | Current State (verified) | Verdict |
|---|---|---|---|
| 1 | Lincah ubah Team Inbox ticket via Open API | `PATCH /open-api/ticket/:id/team` (`assignTeam`, AssignTeamDto) ✅ | ✅ reuse |
| 2 | Routing contoh: FM Support → 3PL-JNE → FM Support | team change berulang didukung (PATCH idempotent) ✅ | ✅ |
| 3 | Existing Team Inbox roles/permissions untuk akses partner | `team-member.schema` (junction Team↔Member, multi-team) + RBAC existing ✅ | ✅ (verify 3PL scope) |
| 4 | 3PL cukup balas via Ticket/Conversation Message Room | `POST /:id/message` ✅ (§4.3) | ✅ |
| 5 | 3PL tak bisa ubah read-only workflow Custom Properties | `isReadonly` kosmetik (§4.2A); guard belum | 🔴 (= §4.2A G4-2) |
| 6 | Ticket ID tetap saat pindah antar-Team Inbox | `ticketNumber` stabil; PATCH team tak regenerate ✅ | ✅ |
| 7 | Assignment/Team change → Ticket Webhook | `TICKET_UPDATED` on team change ✅ (§5) | ✅ |
| 8 | Conversation Team Inbox diubah independen dari Ticket Team | conversation `team.teamId` + `PATCH /conversation/:id` terpisah dari ticket team ✅ | ✅ (verify) |
| 9 | Perubahan routing tak ubah ticket/conversation lain | team change scoped per-id ✅ | ✅ |

---

## 2. Current State (verified)

### Team change
- Ticket: `PATCH /open-api/ticket/:id/team` (`assignTeam` → `AssignTeamRequest`) ✅.
- Conversation: `team.teamId` field + `PATCH /open-api/conversation/:id` (team updatable terpisah) → **independen dari ticket team** ✅ (§8.8).
- Index `team.teamId` untuk query.

### RBAC team access
- `team-member.schema` = junction table Team↔Member (many-to-many, multi-team per member) ✅.
- RBAC existing (role × permission) — akses partner/3PL = assign ke Team Inbox tertentu, scope by membership ✅.

### Ticket-ID stability
- `ticketNumber` unique per company/org; team/status/member update via PATCH **tak regenerate** ✅ (§8.6, = §1 P6).

### Seller-facing visibility fondasi
- `WebhookMessageVisibilityEnum` = `PUBLIC` / `INTERNAL` ✅ — webhook bedakan internal note vs customer-facing.
- `emitTicketInternalNoteNotification` + internal-note concept di message.service ✅.
- GET ticket: `GET /open-api/ticket` (list) + `GET /:id` (`getOpenApiTicketById`) ✅ — Lincah baca untuk seller-facing dashboard.

---

## 3. Seller-Facing Ticket (PDF §8 sub-section)

PDF: Lincah tampilkan **authorized public ticket info** via Ticket API; internal notes + raw 3PL communication **tak otomatis ditampilkan**; Lincah ubah respons 3PL jadi seller-facing summary (tak ubah fakta/nominal/keputusan/janji waktu).

| Req PDF | Current State | Verdict |
|---|---|---|
| Lincah tampilkan authorized public info via Ticket API | GET ticket/:id ✅ (full ticket) | ✅/🟡 (projection) |
| Internal notes + raw 3PL comm tak otomatis terekspos | `WebhookMessageVisibilityEnum` (PUBLIC/INTERNAL) ada; **GET ticket API belum filter by visibility** | 🟡 **new** (public-view projection) |
| Lincah ubah respons 3PL → seller-facing summary | **sisi Lincah** (transform di Lincah engine) | ✅ out-of-scope SatuInbox |
| Summary tak ubah fakta/nominal/keputusan/waktu | **sisi Lincah** (governance Lincah) | ✅ out-of-scope |

**Seller-facing verdict:** sebagian besar **sisi Lincah** (Lincah yang bikin seller dashboard + transform summary). SatuInbox sisi = sediakan GET ticket + **optional public-view projection** (filter internal-note out). Visibility enum sudah ada (webhook); tinggal apply ke GET ticket read path kalau Lincah butuh SatuInbox yang filter (vs Lincah filter sendiri). → OQ-8c.

---

## 4. Gap Summary §8

| ID | Gap | Severity | Status | Depends |
|---|---|---|---|---|
| G8-1 | 3PL tak bisa ubah read-only Custom Properties (guard) | 🔴 P0 | new | §4.2A G4-2 |
| G8-2 | 3PL Team Inbox scope access — verify partner tak bisa buka ticket luar scope + tak edit read-only | 🟡 P0 | verify | RBAC existing |
| G8-3 | Seller-facing public-view projection (GET ticket filter internal-note) — JIKA SatuInbox yang filter | 🟡 | new/verify | visibility enum (ada) |
| G8-4 | Verify conversation team change benar-benar independen dari ticket team (no cascade) | 🟡 | verify | — |

**Reuse-ready:** team change Open API (ticket + conversation), ticket-id stability, TICKET_UPDATED on team change, team-member RBAC junction, internal/public visibility enum, GET ticket (list + by-id), 3PL reply via message room.

---

## 5. Catatan arsitektur §8

1. **§8 paling ringan dari 9 section** — mayoritas reuse. Tidak ada greenfield besar; gap = guard (G8-1 = §4.2A) + verify (G8-2/G8-4) + optional projection (G8-3).
2. **Seller-facing = mostly Lincah.** SatuInbox tak bikin seller dashboard; cukup sediakan GET ticket + visibility enum. Keputusan: SatuInbox filter internal-note di API, atau Lincah filter sendiri dari full payload? → OQ-8c. Default aman: SatuInbox sediakan `visibility` per message, Lincah filter (konsisten dgn PDF "Lincah tampilkan authorized info").
3. **3PL access = Team Inbox membership**, bukan role baru. 3PL = member di-assign ke Team Inbox tertentu (reuse RBAC). Read-only Custom Properties guard (G8-1) mencegah 3PL ubah workflow state — satu guard melayani §4.2A/§6.1/§8.
4. **Conversation team ≠ ticket team** (§8.8) sudah struktural (field terpisah). Verify no cascade saat salah satu berubah.

---

## 6. Open Questions §8

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-8a | 3PL access model: member di Team Inbox (reuse RBAC) atau role partner khusus? | PM + Architecture |
| OQ-8b | 3PL permission: boleh reply + lihat ticket, TAK boleh edit Custom Properties + TAK boleh lihat ticket luar team — confirmed via existing RBAC? | BE |
| OQ-8c | Seller-facing: SatuInbox filter internal-note di GET ticket API, atau kirim full + Lincah filter by `visibility`? | PM + Lincah |
| OQ-8d | Conversation team change independen — ada use-case Lincah ubah conversation team via API? atau cuma ticket team? | PM |

---

## 7. Files Referenced

| File | Checked |
|---|---|
| `apps/api-gateway/src/app/ticket/ticket.open.controller.ts:471,486,147,161` | PATCH /:id/team (assignTeam), GET / + GET /:id |
| `apps/conversation-service/src/app/schemas/conversation.schema.ts:159,261,583` | `team.teamId`, `inTeam`, index — independen dari ticket |
| `apps/api-gateway/src/app/conversation/conversation.open.controller.ts` + `conversation.controller.ts:227` | PATCH conversation (team updatable terpisah) |
| `apps/people-service/src/app/schemas/team-member.schema.ts` | junction Team↔Member, multi-team RBAC |
| `libs/common/src/lib/enums/index.ts:1517` | WebhookMessageVisibilityEnum = PUBLIC/INTERNAL |
| `apps/ticket-service/src/app/services/message.service.ts:243,1223` | internal note concept + notification |
| `apps/ticket-service/src/app/schemas/ticket.schema.ts:825` | ticketNumber unique (id stability §8.6) |
