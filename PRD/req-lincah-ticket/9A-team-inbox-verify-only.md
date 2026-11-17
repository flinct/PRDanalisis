# PRD — 9A: Team Inbox via Open API (QA Verify-Only)

| Field | Value |
|---|---|
| **WP** | 4458 (9A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P2 |
| **Target** | prod-2.8.4 |
| **Status** | Ready for review |
| **Mode** | QA verify-only (0 dev) |
| **Iteration** | 1 (Core First Mile — verify existing) |
| **AC Covered** | AC-18, AC-21 (SatuInbox-side: team routing + RBAC) |
| **Gap IDs** | §8 (s8-team-inbox-seller-facing-breakdown) — reuse-ready |
| **Source** | PRD Lincah V2 §8 (line 548-562), AC-18 & AC-21; Assessment `section-breakdown/s8-team-inbox-seller-facing-breakdown.md` |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD verify-only. Fitur sudah shipped; hanya QA konfirmasi. |
| v1.1 | 2026-11-04 | Dany Christian | AC verbatim §10 (AC-18, AC-21) di-map ke AC-001..005 QA. Status tetap Ready (0 dev, verify-only). |

## 2. Overview
Lincah mengubah Team Inbox sebuah ticket via Open API untuk merutekan ticket antar tim (mis. FM Support → 3PL-JNE → FM Support) tanpa mengubah ticket ID. **Fitur SUDAH ADA di prod** — `PATCH /open-api/ticket/:id/team` sudah jalan. 9A = **verify-only (QA)**, bukan development.

## 3. Current State (code-verified v2.7.0 — SUDAH SHIPPED)
- `PATCH /open-api/ticket/:id/team` (assignTeam) ada.
- Conversation `team.teamId` = field terpisah dari Ticket Team Inbox.
- `ticketNumber` tak regenerate saat pindah tim.

## 4. Scope — Yang Diverifikasi (bukan dibangun) (§8, line 554-562)
1. Lincah bisa ubah Team Inbox ticket via Open API (sudah ada).
2. Ticket ID tetap sama saat pindah tim (`ticketNumber` stabil).
3. Perubahan tim → memicu TICKET_UPDATED webhook.
4. Conversation Team Inbox bisa diubah independen dari Ticket Team Inbox (field terpisah).
5. Perubahan tim tercatat di audit trail.
6. Routing 1 ticket tak mengubah ticket/conversation lain.

## 5. Acceptance Criteria (QA)
**AC-001** — PATCH team via Open API → ticket pindah tim, `ticketNumber` tetap.
**AC-002** — Pindah tim → TICKET_UPDATED webhook ter-emit.
**AC-003** — Ubah conversation team tak mengubah ticket team (independen).
**AC-004** — Audit trail mencatat perubahan tim.
**AC-005** — Routing 1 ticket tak berefek ke ticket/conversation lain.

### 5b. Acceptance Criteria PRD Lincah V2 §10 (Step 3) — mapping ke AC QA

| AC §10 | Skenario | QA AC | Testability (s10) |
|---|---|---|---|
| AC-18 | Ticket FM→3PL-JNE→FM: ID/CustomProps/history/audit tetap + webhook | AC-001, AC-002, AC-004 | 🟢/🟡 team+id+webhook ✅ (SatuInbox-side); Custom Props sisi §4.2A |
| AC-21 | 3PL akses via Team Inbox; tak buka luar scope + tak edit read-only Custom Props | AC-005 (+ RBAC existing) | 🟡/🔴 RBAC ✅; read-only guard = 11A (di luar scope 9A) |

> Catatan: AC-18/AC-21 punya sisi Custom Properties (dep §4.2A/11A) dan seller-facing (sisi Lincah) yang BUKAN scope 9A. 9A hanya verify team routing + id stability + webhook + audit + RBAC (yang sudah shipped).

## 6. Regression Safety
0 perubahan kode (reuse murni). Hanya QA confirm behavior existing + cek webhook + audit trail ter-emit benar.

## 7. Dependencies & Risks
- Tak ada dependency. Kemungkinan TIDAK ada endpoint baru.

## 8. Effort
1d QA (tanpa dev).
