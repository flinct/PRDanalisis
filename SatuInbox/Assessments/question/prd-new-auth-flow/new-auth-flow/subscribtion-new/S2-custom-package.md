# Sub-PRD S2 — Custom Package (Snapshot per-Company + Feature Flag)

> **Phase:** S2 dari 6 | **Mode:** Standard | **Prioritas:** HIGH  
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/subscribtion-new/S2-custom-package.md`  
> **Version:** `v0.2` (Draft — PRE-BRIEF) | **Tanggal:** 2026-11-09  
> **Changelog:** v0.2 (2026-11-09) — Sync TRD→PRD: Sales role DIHAPUS = SUPER_ADMIN only (OQ-S2-1 PM 2026-11-09). Tidak ada role Sales di codebase.  
> **Source:** `PRD-subscription-redesign.md` §7 (FR-200) · assessment v1.1 §3.3 (C-1..C-4)  
> **Evidence:** BE `v2.7.0` `3e2d9bc1` (`PackagePricing.isCustom` ada). ⚠️ verify scope per-company di `prod-2.8.1`.  
> **Depend:** S1 (resolver FR-120 + paket dasar untuk snapshot)

---

## ⚠️ Governance Notice

PRE-BRIEF (user 2026-10-29). Money path.

## 0. Ringkasan

Custom **bukan** tier ke-4 bersama. Custom = **snapshot `PackagePricing` per-company + feature flag**: 1 instance = 1 company, company lain custom = record berbeda (identifier lain). Di-provision **SUPER_ADMIN only** (bukan self-serve). _Tidak ada role Sales di codebase; OQ-S2-1 dikoreksi PM 2026-11-09._

---

## 1. Tujuan & Non-Tujuan

**Tujuan:** model + provisioning Custom per-company (snapshot + flag); isolasi antar-company; **SUPER_ADMIN-gated** (tidak ada role Sales).

**Non-tujuan:** flow UX upgrade (P6 auth: CS gate→KYB→approval), katalog tier (S1), lifecycle (S3).

---

## 2. Model Custom (kanonik)

| Properti | Nilai |
|---|---|
| Bentuk | Record `PackagePricing` baru ber-`isCustom:true`, hasil **snapshot** quota/benefit paket dasar (tier mana pun / kosong) |
| Scope | **1 company** (`ownerCompanyId` / setara) — hanya berlaku untuk company itu |
| Feature flag | `features: {openApi, screenshotToInternal, ...}` boolean per-record di atas quota numerik |
| Multi-company | Company lain custom → **record berbeda** (identifier unik), snapshot & flag independen |
| Provisioning | **SUPER_ADMIN only**, bukan self-serve (tidak ada role Sales — OQ-S2-1 PM 2026-11-09) |
| Entitlement | resolver (S1 FR-120): snapshot quota + feature flag Custom, tunduk owner-ceiling + role |

---

## 3. Functional Requirements

| ID | Requirement | Status |
|---|---|---|
| FR-201 | Provisioning Custom MUST membuat record `PackagePricing` baru `isCustom:true` = snapshot quota/benefit paket dasar. | **Dev (C-3)** |
| FR-202 | Record Custom MUST di-scope ke 1 company (`ownerCompanyId`). | **Dev (C-1 — GAP terkonfirmasi: field belum ada, verified BE v2.7.0 `package-pricing.schema.ts`)** |
| FR-203 | Custom MUST mendukung feature flag per-record (reuse resolver S1 FR-120). | Dev (= C-2/F-06) |
| FR-204 | Company lain custom MUST dapat record terpisah (identifier beda). | Dev |
| FR-205 | Record Custom MUST NOT muncul di katalog self-serve company manapun. | **Verify (C-4)** |
| FR-206 | Entitlement resolver MUST baca snapshot quota + flag Custom, tunduk owner-ceiling + role. | Dev |
| FR-207 | Provisioning Custom MUST hanya **SUPER_ADMIN** (tidak ada role Sales — OQ-S2-1 PM 2026-11-09). | Dev + permission |

---

## 4. Acceptance Criteria

- **AC-1** SuperAdmin provision Custom company X → record `PackagePricing` baru `isCustom:true`, `ownerCompanyId=X`.
- **AC-2** Company Y provision Custom → record **berbeda** (identifier ≠ X); ubah flag X tak memengaruhi Y.
- **AC-3** Company Z (non-custom) buka katalog → record Custom X/Y **tak muncul**.
- **AC-4** Custom X dengan flag `openApi:true` → owner X bisa akses Open API walau snapshot dari Flow.
- **AC-5** Agent/Admin/Owner coba provision Custom → ditolak (hanya **SUPER_ADMIN**).
- **AC-6** Resolver Custom tetap tunduk owner-ceiling (member tak bisa > owner).

---

## 5. Data & Validation

- `PackagePricing` + field scope `ownerCompanyId` — **GAP terkonfirmasi: field BELUM ADA** di `package-pricing.schema.ts` (verified BE v2.7.0), wajib tambah (C-1).
- `features[]` per-record (reuse FR-120) — **GAP terkonfirmasi: field BELUM ADA** di schema (verified BE v2.7.0), wajib tambah (C-2).
- Validasi: cegah provision duplikat untuk company yang sudah custom (update, bukan buat kedua — EH-006 induk).

## 6. Permission / RBAC

| Aksi | SUPER_ADMIN | lainnya |
|---|---|---|
| Provision Custom (snapshot+flag) | ✅ | ❌ |
| Set/ubah feature flag Custom | ✅ | ❌ |

## 7. Dependency

**IN:** S1 (resolver FR-120 + paket dasar snapshot). P6 auth (flow upgrade yang memicu provisioning).

**OUT:** S5 (grandfather migrasi = Custom snapshot). Auth P6 (konsumsi model ini).

## 8. Impact Area

- payment-service (provisioning snapshot, scope query), katalog filter (FR-205), resolver.
- **Risk bocor lintas-tenant** bila scope salah → AC-2/AC-3 wajib.

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| A-5 | Scope `ownerCompanyId` sudah ada? | **RESOLVED (code-verified BE v2.7.0): TIDAK ada di `package-pricing.schema.ts` → wajib tambah field (GAP, bukan verify). Re-cek prod-2.8.1 sebelum build.** |
| — | Daftar feature flag yang bisa di-set Custom | TBD (minimal openApi, screenshotToInternal, waApi) |

## 10. Traceability

FR-201..207 ← induk §7 / S2 ← assessment v1.1 §3.3 (C-1..C-4), PKG-05.
