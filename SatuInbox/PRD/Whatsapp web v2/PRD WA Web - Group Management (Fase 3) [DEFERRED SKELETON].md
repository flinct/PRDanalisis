# **PRODUCT REQUIREMENT DOCUMENT (SKELETON — DEFERRED)**

> ⚠️ **STATUS: DEFERRED — REFERENCE DRAFT ONLY. BUKAN requirement-ready. TIDAK masuk Gate A/B.**
> Dibuat sebagai arsip rencana. Jangan implementasi tanpa demand L3+ terbukti + re-entry Phase 0 (update Change Intake Brief → demand validation → Gate A/B penuh).

> **Judul:** WhatsApp Group Management (Fase 3)
> **Status:** PRD Skeleton (DEFERRED)
> **Versi:** v0.0-draft
> **Domain:** Conversation — WhatsApp Web subsurface
> **PRD Mode:** Full (bila diaktifkan) — Governed lane
> **Product Manager:** Dany Christian
> **Engineering Lead:** Naftal Yunior
> **Source Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6, §4.4.1)
> **Baseline Evidence:** `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` (code-verified)
> **Tanggal:** 2026-11-12

---

## 0. Status Gate & Alasan DEFERRED

| Item | Nilai |
|------|-------|
| Demand level (OQ-03) | **L0/L1** — group management saat ini hanya dilakukan di WA mobile app; bukan workflow blocker di SatuInbox |
| Eligibility (OQ-04) | ~**70% akun bisnis non-admin** → mayoritas tidak bisa menjalankan management action |
| Routing (brief §6) | `HOLD_NEEDS_DISCOVERY` |
| Estimasi (brief §4.4.1) | ~**74–118 jam** + feature flag + regression + Governed approval |
| Syarat aktivasi | Demand L3+ terbukti (mis. SOP perusahaan melarang agent buka WA mobile) → re-entry Phase 0 |

**Re-entry gate sebelum PRD ini boleh jadi requirement-ready:**
1. Update Change Intake Brief dengan bukti demand L3+ (workflow blocker nyata).
2. Assessment Report demand-validation.
3. Konfirmasi eligibility (akun admin cukup untuk justifikasi).
4. Gate A (brief + assessment + PRD v0) → Gate B (requirement package freeze).

---

## 1. Revision History

| Versi | Tanggal | Perubahan | Author |
|-------|---------|-----------|--------|
| v0.0-draft | 2026-11-12 | Skeleton referensi dari brief §4.4.1 (DEFERRED, non-Gate) | Dany Christian |

---

## 2. Overview

WA group di SatuInbox saat ini **consume-only** — zero group-write RPC. Fase 3 menambah kapabilitas management (create/add/remove/promote/demote/invite/settings/approval). Arsitektur **bukan greenfield**: pola RPC `@MessagePattern`, permission `MANAGE_WHATSAPP_WEB`, `updateProfilePicture(id,url)`, member sync sudah ada (brief §4.4.1 "Fondasi existing"). Fase 3 menambah action write + model role granular + UI.

### Scope Definition (bila diaktifkan)

**In Scope:** membership write (add/remove/promote/demote), info write (subject/desc/icon), invite (get/revoke/join/preview), settings (announce/locked/member-add-mode/ephemeral/approval), create/leave, model role granular + audit.
**Out of Scope:** community/linked groups/subgroups, outbound reaction/poll create (opsional terpisah).

---

## 3. Problem Statement (hipotesis — belum tervalidasi demand)

- Agent **tidak bisa** mengelola grup dari SatuInbox (harus buka WA mobile). **Status: bukan blocker terbukti** (OQ-03 = L0/L1).
- 70% akun non-admin → management action tidak eligible untuk mayoritas (OQ-04).

> Problem statement ini HIPOTESIS. PRD requirement-ready butuh bukti demand nyata dulu.

---

## 4. Objectives and Key Results (draft)

| Objective | Key Result (bila diaktifkan) |
|-----------|------------------------------|
| O1: Admin kelola grup dari SatuInbox | Admin bisa add/remove/promote/demote/edit/invite/settings tanpa buka WA mobile |
| O2: Guard RBAC + eligibility | Hanya akun admin yang bisa action write; non-admin ter-guard (nyambung Fase 1) |
| O3: Zero perf impact + audit | Group-write tidak menambah beban event burst; audit "siapa melakukan apa" tercatat |

---

## 5. Functional Requirements (skeleton — per kelompok §4.4.1)

> ID final & acceptance criteria diisi saat PRD requirement-ready. Berikut peta action → Baileys → RPC baru.

### A. Membership Write (~10–16 jam)
- **FR-3A.1:** RPC `WHATSAPP_GROUP_PARTICIPANT_UPDATE` → `groupParticipantsUpdate(jid,[jids],action)` untuk add/remove/promote/demote (satu RPC, param `action`).
- **FR-3A.2:** Return status per-JID (WA bisa partial-fail).
- **FR-3A.3:** Guard: hanya akun admin grup (reuse self-admin detection Fase 1).

### B. Group Info Write (~6–10 jam)
- **FR-3B.1:** RPC `WHATSAPP_GROUP_UPDATE_INFO` → `groupUpdateSubject` / `groupUpdateDescription`.
- **FR-3B.2:** Edit icon via `updateProfilePicture(groupJid,url)` (fungsi sudah ada).

### C. Invite (~8–12 jam)
- **FR-3C.1:** RPC `WHATSAPP_GROUP_INVITE` → `groupInviteCode` / `groupRevokeInvite` / `groupAcceptInvite` / `groupGetInviteInfo`.

### D. Settings (~14–20 jam)
- **FR-3D.1:** RPC `WHATSAPP_GROUP_SETTING` → `groupSettingUpdate('announcement'/'not_announcement')` (announce write — pasangan guard Fase 1).
- **FR-3D.2:** `groupSettingUpdate('locked'/'unlocked')` (lock edit info).
- **FR-3D.3:** `groupMemberAddMode`.
- **FR-3D.4:** RPC `WHATSAPP_GROUP_EPHEMERAL` → `groupToggleEphemeral`.
- **FR-3D.5:** RPC `WHATSAPP_GROUP_APPROVAL` → `groupJoinApprovalMode` + `groupRequestParticipantsList/Update` (approve/reject pending).

### E. Create + Leave (~6–10 jam)
- **FR-3E.1:** RPC `WHATSAPP_GROUP_CREATE` → `groupCreate(subject,participants)`.
- **FR-3E.2:** RPC `WHATSAPP_GROUP_LEAVE` → `groupLeave`.

### F. Model + FE (~30–50 jam)
- **FR-3F.1:** Model role granular + audit history ("siapa promosi siapa, kapan") — bukan hanya snapshot `isAdmin[]`.
- **FR-3F.2:** FE group settings panel (edit subject/desc/icon + toggle settings).
- **FR-3F.3:** FE member management (add/remove/promote/demote dari `ConversationGrupMemberContent` existing).
- **FR-3F.4:** FE invite link UI (tampil/copy/revoke).

---

## 6. Non-Functional (draft)

- **NFR-001 (Perf, zero-tolerance):** group-write tidak boleh menambah beban event burst di grup besar.
- **NFR-002 (RBAC):** semua action write gated `MANAGE_WHATSAPP_WEB` + admin eligibility.
- **NFR-003 (Feature flag):** WAJIB flag-gated untuk rollout bertahap.
- **NFR-004 (Audit):** setiap action write tercatat (actor, target, timestamp).

---

## 7. Dependencies & Risks (draft)

| Item | Catatan |
|------|---------|
| RPC pattern `@MessagePattern` (`app.controller.ts:364-370`) | Template action baru |
| Permission `MANAGE_WHATSAPP_WEB` (`default-permission.constant.ts:99,282`) | RBAC gate |
| `updateProfilePicture(id,url)` (`baileys.service.ts:1225-1234`) | Icon edit sudah bisa group |
| conversation-service | Terima event hasil action |
| Risk — shared WA service | Blast radius besar, Governed lane |
| Risk — 70% non-admin | Mayoritas tak eligible → ROI lemah |

---

## 8. Urutan Aktivasi Paling Hemat (bila dibuka)

1. **FR-3D.1 announcement write** (3–5 jam) — pasangan alami guard Fase 1; 30% admin langsung pakai.
2. **FR-3A.1–3 membership write** (10–16 jam) — operasional CS tersering (kick spam).
3. **FR-3B info write** (icon/subject/desc) — nice-to-have.
4. **FR-3C invite & FR-3D.5 approval** — paling jarang.
5. **FR-3E.1 create group** — kemungkinan tak perlu (grup dibuat di HP dulu).

---

## 9. Limitations

- Skeleton — bukan spesifikasi lengkap. Acceptance criteria, error handling, edge case, field/validation, UI/UX detail diisi saat requirement-ready.
- Semua action write bergantung akun bisnis berstatus admin di grup target (non-admin ter-guard).

---

## 10. References
- Change Intake Brief v1.6 §4.4.1 (breakdown + absence evidence)
- `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md`
