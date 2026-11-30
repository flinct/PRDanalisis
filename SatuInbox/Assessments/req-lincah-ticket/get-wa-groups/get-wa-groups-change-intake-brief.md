# Change Intake Brief: GET WhatsApp Groups (Open API)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** `PRD/req-lincah-ticket/PRD Lincah V2.pdf` §7.2 (implicit — OQ-7a); request user 2026-11-26 ("plan untuk get whatsappgroup")
> **Artifact Path:** `Assessments/req-lincah-ticket/get-wa-groups/get-wa-groups-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`
> **Supporting Context:** `Memory/global-memory.md`, plan `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md`
> **Tanggal Intake:** 2026-11-26
> **Status:** Ready for PRD

---

## 0. Ringkasan Update Brief

- Initial version. Request = tambah endpoint Open API `GET /wa-groups` (list WhatsApp Group dari channel WA Web terkoneksi).
- Scope dikunci: endpoint read-only baru + FR-006 di 6A. Tanpa perubahan behavior existing.
- Routing: PATCH PRD 6A (OQ-7a Partial RESOLVED), bukan PRD baru.
- **Update 2026-11-26 (sesi sama):** keputusan user berubah — implementasi kode **dibatalkan** (semua perubahan di-revoke: BE repo + patch 6A bersih), deliverable = **PRD baru `19A-get-wa-groups-open-api.md`**. Routing berubah → `ROUTE_NEW_PRD`. OQ-01 terjawab: PRD baru, bukan patch 6A.

---

## 1. Request Snapshot

**Request Summary:** Integrator (Lincah) butuh cara mengambil daftar WhatsApp Group (JID + nama) yang diikuti akun WA Web perusahaan — untuk memilih Group ID sebagai recipient broadcast (6A) dan kebutuhan sejenis.

**Business Problem:** Tanpa list group, Lincah tidak bisa tahu Group ID mana yang valid untuk broadcast → 6A (WA Group Broadcast) tidak operasional (recipient = Group ID dari channel integration, tapi tak ada cara mengambilnya).

**Target User / Role / Stakeholder:** Integrator Lincah (Open API consumer); PM Dany Christian; Eng Lead Naftal Yunior.

**Expected Outcome:** Endpoint `GET /wa-groups` (API key) → daftar `{accountChannelId, groupJid, name, participantsCount}`; error eksplisit saat session tidak connected.

**Urgency / Why Now:** Blocking gap untuk 6A (P0, target prod-2.8.4); menutup OQ-7a yang wajib lock sebelum dev 6A.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `NEW_FEATURE` (additive endpoint read-only) |
| Primary Domain | `WhatsApp Web` / `Broadcast` |
| Request Shape | Add |
| Initial Complexity Signal | Low–Medium |
| Needs Split? | No |

### Classification Rationale
- Endpoint baru murni read-only, tidak menyentuh lifecycle/state existing → additive, low blast radius.
- Menyentuh 2 service (whatsapp-service + api-gateway) tapi hanya penambahan, 0 modifikasi behavior existing.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | `PRD/req-lincah-ticket/6A-wa-group-broadcast-attachment.md` (Draft; OQ-7a open) |
| PRD status | Existing (Draft) |
| PRD treatment candidate | Patch (tambah FR-006 + resolve OQ-7a partial) |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Not found (tidak ada UI list group untuk integrator; UI agent punya group chat list internal) | — |
| BE | Not found — Broadcast Open API hanya 3 endpoint (`POST /broadcast`, `GET /broadcast/list`, `GET /broadcast/team-inboxes`); `groupFetchAllParticipating` 0 hit di codebase; `getGroupMetadata` per-JID ada (`baileys.service.ts:457-467`) | code-verified BE local checkout |
| Runtime / Current Behavior | Daftar grup hanya bisa dilihat agent via UI (Saluran → Wa Web Group / conversation list `whatsapp_web_group`) | `conversation.repository.ts:3254-3256` |

### 3.3 Related Sources
- `Memory/global-memory.md`: canonical product rules — 1 group = 1 recipient; anti-ban guard WA outbound.
- Assessment `Assessments/req-lincah-ticket/section-breakdown/s7-broadcast-open-api-breakdown.md` §2 + OQ-7a.
- Plan: `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md`.

---

## 4. Scope Boundary

### 4.1 In Scope
1. `GET /wa-groups` Open API (API key) — list group per `accountChannelId?` (opsional, default semua channel WA Web company).
2. gRPC `FetchGroups` di whatsapp-service + Baileys `groupFetchAllParticipating` + cache Redis TTL 10 menit.
3. Patch PRD 6A: FR-006 + AC + OQ-7a → Partial RESOLVED.

### 4.2 Out of Scope
- List conversation/chat umum (GET conversations) — kebutuhan terpisah (2A/12A).
- Endpoint write (join/leave/create group, send).
- Broadcast recipient picker FE.
- Registry/persistensi grup di DB (cukup live + cache).

### 4.3 Protected Existing Behavior
- Endpoint Open API existing (`/broadcast*`) tidak berubah.
- `WhatsAppNumberValidator` WA 1:1 tidak disentuh (6A FR-002).
- Session lifecycle WA (init/QR/logout) tidak berubah.
- Zero perf impact ke collection DB existing (tidak ada query ke `conversations`).

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | No | Read-only, tanpa state baru |
| RBAC / visibility / assignment | Yes | Wajib scope `accountChannelId` ke company API key (jangan bocor tenant lain) |
| API / webhook / socket / queue / cron | Yes | Endpoint API baru + 1 gRPC method baru |
| SLA / reporting / export | No | — |
| Migration / rollback / feature flag | No | Additive; rollback = hapus endpoint |
| Existing regression scope | No | 0 perubahan jalur existing |

### Early Blast-Radius Notes
- Call `groupFetchAllParticipating` = operasi list ringan (setara buka chat list), volume dibatasi cache 10 menit — negligible untuk anti-ban. Koordinasi tetap ke `Assessments/whatsapp-web/wa-outbound-anti-ban-guard` sebelum GO.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_NEW_PRD` (awalnya ROUTE_PATCH_EXISTING_PRD — berubah 2026-11-26: PRD terpisah, patch 6A di-revoke) |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | PRD `PRD/req-lincah-ticket/19A-get-wa-groups-open-api.md` ✅ dibuat 2026-11-26 |
| Can Proceed to PRD? | Yes — ✅ done |

### Routing Rationale
- Awalnya: OQ-7a (Group ID source) ada di 6A → FR penutup diusulkan ke 6A. Keputusan user 2026-11-26: jadikan PRD tersendiri (19A) — requirement lebih besar dari sekadar patch FR (ada contract, cache, error semantics), dan 6A tidak diubah.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | FR-006 di 6A vs PRD baru? | penempatan requirement | No (asumsi: 6A; user sudah approve plan) | PM |
| OQ-02 | Cache TTL 10 menit cukup? | freshness vs volume | No | BE |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst | Scope lock | Aligned | User approve plan 2026-11-26 ("ya") |
| Stakeholder / Business User | Business intent confirmation | Aligned | Lincah = integrator penerima |
| FE / BE / Tech Lead | Technical direction sanity check | Pending | Opsi A (live Baileys + cache) dalam plan |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD | `PRD/req-lincah-ticket/19A-get-wa-groups-open-api.md` ✅ | source scope, change class, current-state baseline |
| Implementation Plan | `.hermes/plans/2026-11-26_110808-get-wa-groups-open-api.md` | scope, protected behavior |
| QA Pre-Implementation Review | (belum ada) | source scope, impact flags, protected behavior |
| QA Post-Implementation Validation | (belum ada) | validate against scoped intent (AC-FR-006a/b) |
| Automation Mapping / Test Spec | (belum ada) | traceability dan non-scope guard |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-26 | Initial brief created | Dany Christian |
| 2026-11-26 | Implementasi dibatalkan (revoke semua perubahan kode/6A); deliverable → PRD baru `19A-get-wa-groups-open-api.md`; routing → ROUTE_NEW_PRD | Dany Christian |
