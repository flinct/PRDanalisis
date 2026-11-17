# PRD Lite — P3 Register Member (Invited) + Owner-Ceiling

> **PRD Mode:** Lite | **Phase:** P3 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P3-register-member-owner-ceiling.md`  
> **Version:** `v0.3` (Draft — PRE-BRIEF)  
> **Changelog:** v0.3 (2026-11-09) — Sync TRD→PRD: route subscription = `/settings/subscriptions/*` (OQ-6, PM 2026-11-09). v0.2 (2026-11-06) — OQ-P3-5 RESOLVED (PM): LOCKED NO, invite butuh subscription ACTIVE. Lihat §2 P3-N7 & §9.  
> **Source:** `auth-subscription-new-flow-phase-review.md` §4 (+§4.3) · `owner-ceiling-permission-rule-assessment.md` · `auth-subscription-impact-blast-radius.md` §1 P3  
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; canvas `AOFeM` (Undang Member) + `IhgKk` (Gabung Organisasi)  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P3 = flow **member diundang** oleh owner/admin ke tenant existing. Endpoint & desain **sudah lengkap** (code-verified); yang kurang: **owner-ceiling enforcement** (0% di kode, confirmed) + konsistensi email-first + gating tenant.

**Phase paling matang** dari ketiga register path.

### Temuan code-verified (2026-10-29) yang membentuk scope

- **Owner-ceiling = 0% implemented** (grep `ceiling|ownerPermission|subset|isSubset` → nol hit terkait RBAC permission). Confirmed.
- **Write-path permission yang AKTIF & ter-expose saat ini hanya 2:** `POST /member/invite` (`member.controller.ts:194`) + `updateRoles`/`updateRoleMember` (`member.controller.ts:261`). `updatePermissions` ADA di service (`role.service.ts:223`) tapi **TIDAK ter-expose endpoint gateway** (role.controller hanya `@Get`); create-role = `createDefaultRole` internal (seed). → **Ceiling guard P3 cukup pasang di invite + updateRoleMember.** `updatePermissions`/create-role baru relevan saat custom-role-editor dibangun (P6/future, out-of-scope P3).
- **`OwnerInfo` (`company.schema.ts:21-53`) punya `userId` (required) TAPI TIDAK menyimpan `permission`** → untuk ceiling, permission owner harus **di-fetch dari role by `owner.userId`**, bukan dibaca langsung dari OwnerInfo. Nuansa implementasi (extra lookup).
- **`RoleInfo` denormalized** (`member.schema.ts:117-144`): `permission: string[]` + `lastSyncedAt` → reconcile WAJIB update denormalized copy ini, bukan cuma `Role`.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Dokumentasikan flow invite → accept → set credential as-built.
2. **Enforce owner-ceiling** di write-path invite + assign-role (PR-1..5).
3. Tambah form **Undang Member** (shift) + **Gabung Organisasi** (set credential) ke desain.
4. Member ikut status subscription tenant (tenant expired → member ikut ter-gate).

### 1.2 Non-Tujuan

- Tidak mengubah flow register owner (P2).
- Tidak membuat custom role editor baru (reuse RBAC existing).
- Tidak mengubah billing (P4).

---

## 2. Requirement

### 2.1 As-Built DIPERTAHANKAN

| # | Perilaku | Bukti |
|---|---|---|
| R3-1 | `POST /member/invite` — `email[]` + `role` + `shiftId`, perms `MemberSettingPermission.CREATE`, throttle 10/mnt | `member.controller.ts:194` |
| R3-2 | `POST /member/:id/resend-invitation` + `GET /member/invited` (pending list) | `member.controller.ts:226,161` |
| R3-3 | `POST /auth/validate-member` — member set `fullName, username?, password` via token | `auth.controller.ts:187` |
| R3-4 | `GET /auth/user-info?token=` — resolve profil dari invite token (email prefilled) | `auth.controller.ts:207` |
| R3-5 | Pending TTL + dual email template (`/verification-member`) | `auth.schema.ts` |
| R3-6 | `POST /auth/member/:id/generate-member-password` (admin) | `auth.controller.ts:510` |

### 2.2 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P3-N1 (PR-1)** | **Owner-ceiling di invite**: role yang di-assign HARUS ⊆ permission owner. Tolak bila melebihi. **Impl:** fetch permission owner via `company.owner.userId` → role owner (OwnerInfo tak simpan permission). Guard di `POST /member/invite` (`member.controller.ts:194`). | **P1** | Undang dgn role > owner → ditolak |
| **P3-N2 (PR-1)** | **Owner-ceiling di `updateRoleMember`** (ubah role member existing) — guard di `updateRoles` (`member.controller.ts:261`). | **P1** | Ubah role ke > owner → ditolak |
| **P3-N3 (PR-3)** | **Reconcile owner turun** → member/role out-of-ceiling di-strip **async event-driven** + re-sync `RoleInfo` denormalized (`member.schema.ts:117-144`, update `permission[]` + `lastSyncedAt`, bukan cuma `Role`) + invalidate session (`ROLE_CHANGED`) | P1 | Owner kurangi permission → member terdampak menyesuaikan |
| **P3-N4 (PR-4)** | **SUPER_ADMIN bypass** ceiling (platform lintas tenant) | P1 | SUPER_ADMIN tak dibatasi owner company |
| **P3-N5 (PR-2)** | **FE: role dropdown invite difilter** ke role ⊆ owner + badge "dibatasi owner" | P2 | Dropdown hanya role valid; role lebih tinggi disabled |
| **P3-N6 (M-9/X5)** | **CAPTCHA hook** di endpoint invite (risk-based) | MED | Hook ada; enable on abuse |
| **P3-N7 (M-3)** | **Member ikut gating subscription tenant** — tenant expired/never-subscribed → member ter-gate (P5-N5/N7). **Interaksi dgn D-P2-1:** tenant non-custom baru register belum subscribe → owner sendiri ter-gate /settings/subscriptions/*. **OQ-P3-5 RESOLVED (PM 2026-11-06, LOCKED NO):** tenant never-subscribed TIDAK boleh invite member; invite butuh subscription ACTIVE. | P2 | Member tenant expired force /settings/subscriptions/* |
| **P3-N8 (M-1)** | **Konsistensi fullName** member vs owner email-first. **RESOLVED (sejalan D-P2-1):** owner buang fullName (email-first), **member TETAP wajib fullName** — beda konteks: member diundang = identitas sudah diketahui org saat invite. Bukan inkonsistensi. | P2 | Member set fullName di form Gabung Organisasi |

### 2.3 Owner-Ceiling — Definisi Formal

> Dikonfirmasi user 2026-10-28 (`owner-ceiling-permission-rule-assessment.md` §3).

**Aturan:** `permission(member) ⊆ permission(owner)`. Jika `|permission(member)| = |permission(owner)|` → set identik.

- **Owner marker:** `company.owner` (OwnerInfo embedded, `company.schema.ts:21-53`, field `userId` required) — **SUDAH ADA**. **Catatan:** OwnerInfo **tidak menyimpan permission** → ceiling harus fetch role via `owner.userId` (extra lookup, cache-able).
- **Ceiling level:** ROLE (bukan per-member) — minimum impact.
- **Enforcement:** write-path yang ter-expose saat ini = **invite + updateRoleMember** (confirmed 2 endpoint aktif). `updatePermissions`/create-role belum ter-expose → di luar scope P3. Runtime guard tidak berubah (zero-perf).
- **Reconcile:** async event-driven saat owner permission turun, update `RoleInfo` denormalized. Owner **tambah** permission TIDAK auto-propagate ke member.
- **Bypass:** SUPER_ADMIN (`RoleTypeEnum.SUPER_ADMIN`, seed `role.seed.ts` — ADA).

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["Owner/Admin buka Undang Member (AOFeM)"] --> B["Isi email + role + shift"]
    B --> C{"P3-N1: role ⊆ owner?"}
    C -->|tidak| D["Tolak: role melebihi owner"]
    C -->|ya| E["POST /member/invite → pending member + email"]
    E --> F["Member terima email → klik link"]
    F --> G["Gabung Organisasi (IhgKk)<br/>nama lengkap + username? + password"]
    G --> H["POST /auth/validate-member"]
    H --> I["Member aktif di tenant"]
    I --> J{"Tenant subscription ACTIVE?"}
    J -->|tidak| K["Force /settings/subscriptions/* (P5)"]
    J -->|ya| L["Akses app sesuai role (≤ owner)"]
```

---

## 4. Data & Validation

- `InviteMemberDto`: `email: string[]` (bulk), `role: ObjectId`, `shiftId: ObjectId` — semua wajib.
- `RegisterMemberDto`: `token`, `fullName` (wajib), `username?` (opsional), `password`, `email?`.
- **Ceiling:** validasi `role.permission ⊆ ownerPermission` sebelum create pending member.
- `member.RoleInfo.permission` = salinan denormalized + `lastSyncedAt` — reconcile harus update ini (bukan cuma Role).

---

## 5. Permission / RBAC

| Aksi | Permission | Catatan |
|---|---|---|
| Undang member | `MemberSettingPermission.CREATE` | OQ: pisah `invite` dari `assign_role`? |
| Ubah role member | `MemberSettingPermission.UPDATE` | + ceiling guard P3-N2 |
| Lihat member | `MemberSettingPermission.READ` | |
| Hapus member | `MemberSettingPermission.DELETE` | |

**OQ-P3-2:** apakah perlu pisah permission `invite` vs `assign_role`? (PR-5)

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| `company.owner` owner marker | sumber ceiling | ✅ ADA |
| RBAC `Role.permission[]` | ceiling basis | ✅ ADA |
| P5 Gating | member ikut gating tenant | Belum |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P5 | member ter-gate saat tenant expired |
| P6 | custom package → role/permission juga kena ceiling |

### 6.3 Cross-cutting (HIGH — RBAC core)

- **Owner-ceiling menyentuh RBAC inti** (`role.service.ts updatePermissions`, create-role, assign-role). 0% implemented → semua write-path perlu guard baru.
- **API-key path** juga harus tunduk ceiling (X2/C6-h).
- **`RoleInfo` denormalized** harus ter-reconcile (risiko stale).

---

## 7. Impact Area (ringkas — impact doc §1 P3)

| Dimensi | Nilai |
|---|---|
| Service | auth-service (role CRUD, permissions), people-service (member RoleInfo sync), api-gateway (member controller) |
| Shared behavior | **YA** — RBAC core dipakai semua fitur |
| Data/migration | **Tidak ada migrasi** — `company.owner.userId` sudah `required` (`company.schema.ts`) → owner marker konsisten, tak perlu backfill. Tidak ada schema baru. |
| API | invite + updateRoleMember (guard baru) |
| RBAC | **INTI** — ceiling enforcement |
| Regression | Semua role/permission management; member lifecycle |
| Cross-phase | P5 gating, P6 custom, X2 API-key |

**Verdict impact: HIGH-RIPPLE (RBAC core).**

---

## 8. Acceptance Criteria

1. Undang member dgn role ⊆ owner → sukses; role > owner → ditolak dgn pesan jelas.
2. Ubah role member ke > owner → ditolak.
3. Owner kurangi permission → member out-of-ceiling otomatis di-strip (async) + session invalidated.
4. SUPER_ADMIN bisa assign apa pun (bypass).
5. Form undang punya shift; form gabung punya nama+username+password.
6. Member tenant expired → force /settings/subscriptions/*.
7. Role dropdown FE hanya tampil role valid.

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| ~~OQ-P3-1 (M-1)~~ **RESOLVED** | Member wajib `fullName` vs owner email-first buang fullName? | **Member tetap wajib fullName** — beda konteks (diundang = identitas diketahui). Lihat P3-N8. Konsisten dgn D-P2-1. |
| **OQ-P3-2 (PR-5)** | Pisah permission `invite` vs `assign_role`? | Tidak (cukup CREATE + UPDATE) sampai ada kebutuhan |
| OQ-P3-3 | Default shift bila tenant belum punya data shift? | Wajib pilih; bila kosong, blok invite + arahkan buat shift dulu |
| OQ-P3-4 | Reconcile: async penuh atau hybrid (strip role sync + session async)? | Async penuh (rekomendasi assessment) |
| ~~**OQ-P3-5 (BARU)**~~ **RESOLVED (PM 2026-11-06)** | Tenant **never-subscribed** (belum bayar, akibat D-P2-1) boleh invite member sebelum subscribe? | **LOCKED: TIDAK** — invite butuh subscription ACTIVE (member menambah quota AGENT; `validateMemberOnboarding` panggil `updateQuota` AGENT). Owner harus subscribe dulu. |

---

## 10. Out of Scope

Custom role editor granular (reuse RBAC existing), 2FA member, SSO.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P3-N1..N4 | owner-ceiling assessment (PR-1, PR-3, PR-4) |
| P3-N5 | PR-2 |
| P3-N6 | X5 / M-9 |
| P3-N7 | M-3 |
| P3-N8 | M-1 |
