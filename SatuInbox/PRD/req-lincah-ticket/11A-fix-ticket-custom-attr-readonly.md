# PRD — 11A: Fix Ticket Custom Attribute Read-Only (Casing isReadonly FE↔BE)

| Field | Value |
|---|---|
| **WP** | 4862 (11A) · **Type: Bug** |
| **Epic** | 4625 — Satuinbox x Lincah new req |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | Ready for review |
| **Mode** | Bug-fix (Opsi B — reuse `customAttributes.isReadonly`) |
| **Iteration** | 1 (Core First Mile — enabler guard untuk 3A/§6.1) |
| **AC Covered** | AC-06, AC-41 (enabler — guard dipakai oleh 3A) |
| **Gap IDs** | G4-2 (s4-auto-create-custom-properties-breakdown §2.2) |
| **Source** | PRD Lincah V2 §4.2A; Assessment `section-breakdown/s4-auto-create-custom-properties-breakdown.md` §2.2 (update 2026-10-26) |

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD bug-fix. Opsi B final (reuse existing, bukan array `properties` baru). Root cause = casing mismatch FE↔BE. |
| v1.1 | 2026-11-04 | Dany Christian | AC verbatim §10 (AC-06, AC-41) di-embed + FR→AC mapping. Current-state file:line sudah lengkap (v1.0). Status tetap Ready (bug-fix, tanpa OQ terbuka). |

---

## 2. Overview

PRD Lincah V2 §4.2A butuh Custom Properties ticket yang **read-only** (API-managed oleh Lincah, agent tak bisa edit). Code-verify: mekanisme read-only **sudah ada** di BE, hanya **rusak karena casing mismatch FE↔BE** → flag tak pernah tersimpan/ter-render. 11A = **bug-fix**, bukan membangun model baru (Opsi B, keputusan PM 2026-10-26; Opsi A array `properties` terpisah = DROP).

## 3. Problem Statement

**Gejala (report user):** set custom attribute di Ticket Type sebagai read-only → Save → attribute tetap **editable** oleh agent.

**Root cause (code-verified v2.7.0):** casing field tak konsisten:
- BE DTO & service pakai `isReadonly` (o kecil).
- FE pakai `isReadOnly` (O besar).
- Akibat: nilai FE tak pernah terbaca BE (selalu default `false`), dan flag BE tak pernah ter-render FE.

## 4. Current State (code-verified v2.7.0)

| Layer | Field | Bukti |
|---|---|---|
| BE guard | `isReadonly` ✅ ADA | `ticket.service.ts:3809` `validateReadonlyConstraints()` throw `CUSTOM_ATTR_READONLY`; `:3837` double guard |
| BE DTO create | `isReadonly` | `create-ticket-type.dto.ts:201` |
| BE service store | `isReadonly ?? false` | `ticket-type.service.ts:96,119` |
| FE save (create type) | `isReadOnly` ❌ MISMATCH | `WrapperInputField.tsx:845` kirim `${fieldName}.isReadOnly` |
| FE display | `isReadOnly` ❌ MISMATCH | `EditableAttribute.tsx:394/429/813` baca `attr.isReadOnly` |

→ **Dua defect:** (1) save-path: FE kirim `isReadOnly`, BE baca `isReadonly` → selalu `false`; (2) display-path: BE simpan `isReadonly`, FE baca `isReadOnly` → tak ter-render read-only.

## 5. Scope

### In Scope
1. Samakan casing FE↔BE menjadi **`isReadonly`** (ikut BE, konvensi existing) di save-path.
2. Samakan casing di display-path FE.
3. Verifikasi guard BE `validateReadonlyConstraints` ter-trigger end-to-end.

### Out of Scope
- Array `properties` terpisah (Opsi A) — DROP.
- Custom Properties sebagai model baru — tidak dibuat; reuse `customAttributes` existing.
- Perubahan guard logic BE (sudah benar).

## 6. Functional Requirements

### FR-001 — Fix save-path casing (P0)
FE saat create/edit Ticket Type mengirim `isReadonly` (bukan `isReadOnly`), sehingga nilai tersimpan benar di BE.
**AC-FR-001a** — Given agent set attribute read-only di Ticket Type, When Save, Then BE menyimpan `isReadonly=true` (bukan default false).

### FR-002 — Fix display-path casing (P0)
FE Ticket Detail membaca `isReadonly` (bukan `isReadOnly`), sehingga attribute read-only ter-render non-editable.
**AC-FR-002a** — Given attribute `isReadonly=true`, When agent buka Ticket Detail, Then field tampil read-only (tak bisa diedit via UI).

### FR-003 — Guard enforcement end-to-end (P0)
Update attribute read-only via UI/bulk ditolak oleh guard existing.
**AC-FR-003a** — Given attribute read-only, When agent coba ubah via `PATCH :id/custom-attributes`, Then BE throw `CUSTOM_ATTR_READONLY` (reject, bukan silent-ignore).
**AC-FR-003b** — Given Lincah update attribute read-only via Open API create, When write, Then berhasil (Lincah = source of truth, allowed).

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-06 | Agent edit Custom Properties via UI → tetap read-only, hanya via API | FR-002, FR-003 | 🔴 enforcement belum (flag kosmetik — WP ini fix) |
| AC-41 | Agent coba ubah read-only Custom Properties via Bulk → ditolak / API-only | FR-003 (enabler untuk 3A) | 🔴 guard belum — WP ini enabler, enforcement bulk di 3A |

> 11A = enabler: memperbaiki flag `isReadonly` agar guard `CUSTOM_ATTR_READONLY` berfungsi di single-edit (AC-06). AC-41 (bulk) di-enforce oleh 3A yang depends WP ini.

## 7. Regression Safety

- Perubahan casing tak mengubah skema/behavior guard — hanya menyambungkan field yang putus.
- `customAttributes` editable (non-read-only) tetap bisa diedit agent → 0 perubahan.
- Tak ada migration (flag sudah ada di schema; nilai lama yang salah tersimpan `false` akan benar saat re-save).

## 8. Dependencies & Risks

- **Memblokir:** 3A (4442) — bulk update WAJIB hormati guard read-only (AC-41). 3A tak boleh menimpa field terkunci.
- **Tidak memblokir** 12A/13A/14A/15A (custom attribute sudah dipakai di prod; mereka tak butuh read-only berfungsi).

| ID | Risk | Mitigasi |
|---|---|---|
| R-001 | Ada tempat lain yang pakai `isReadOnly` (O besar) belum ketemu | Grep seluruh FE+BE untuk kedua casing sebelum merge |
| R-002 | Data lama tersimpan `isReadonly=false` salah | Dokumentasikan: perlu re-save Ticket Type untuk mengoreksi (bukan migration otomatis) — atau backfill opsional |

## 9. Effort

2-3d dev + 2d QA (fix casing 2 path + verify guard + regression ticket type/detail).
