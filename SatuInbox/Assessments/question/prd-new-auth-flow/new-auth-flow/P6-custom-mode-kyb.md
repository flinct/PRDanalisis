# PRD Lite — P6 Custom Mode (KYB Upgrade + SuperAdmin Activation)

> **PRD Mode:** Lite | **Phase:** P6 dari 7  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Artifact Path:** `PRD/Auth/new-auth-flow/P6-custom-mode-kyb.md`  
> **Version:** `v0.2` (Draft — PRE-BRIEF)  
> **Changelog:** v0.2 (2026-11-06) — PM: OQ-P6-2 & OQ-P6-4 RESOLVED (LOCKED)  
> **Source:** `auth-flow-redesign-change-intake.md` §12 · `auth-subscription-new-flow-phase-review.md` §7, §16 · `auth-subscription-impact-blast-radius.md` §1 P6  
> **Sumber kanonik Custom package:** `subscribtion-new/PRD-subscription-redesign.md` §7 / S2 (FR-201..207) — model Custom = **snapshot `PackagePricing` per-company + feature flag** (1 instance = 1 company). P6 = flow upgrade (CS gate → KYB → approval → provisioning) yang **mengonsumsi** model Custom itu; provisioning aktual (snapshot+flag) di-definisi di PRD subscription, bukan di sini.  
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; canvas `kfdsr` (Mode Custom), `Pw7Uv` (Langkah 1 dari 3)  
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P6 = user yang **sudah subscribe paket tier** (bukan istilah B2C/B2B — dihapus per koreksi subscription v1.1) upgrade ke **Custom**: Contact CS → KYB (verifikasi bisnis by human) → approval → **superadmin aktifkan fitur** → custom package **khusus company tsb** (snapshot per-company + feature flag, lihat `subscribtion-new` S2).

**3 keputusan LOCKED (user 2026-10-29):** C-6 = **replace**, R10 = **manual admin toggle**, C-sa = **hybrid (RBAC granular reuse + feature-flag tipis per-company)**.

### Reuse vs net-new (code-verified 2026-10-29) — koreksi klaim awal

| Komponen | Status |
|---|---|
| `company.owner`, `isCustom` flag, onboarding 4-state, KYB fields, approval event, upgrade engine | ✅ **REUSE** (ada) |
| `getPackages` filter `isCustom:false` (custom tersembunyi) | ✅ **REUSE** |
| `companyId` binding di PackagePricing (P6-N5) | ❌ **FIELD BARU** (isCustom ada, companyId tidak) |
| `kybUnlocked`, `featureFlags` (P6-N3/N6) | ❌ **FIELD BARU** (0 hit) |
| Superadmin assign/create subscription package (P6-N4) | ❌ **ENDPOINT BARU** — `system/template-pricing` = WhatsApp template, bukan subscription |
| Custom role editor expose (P6-N7) | ⚠️ engine `updatePermissions` ada tapi **tak ter-expose** (role.controller cuma @Get) |
| REJECTED/APPROVED screen (P6-N9) | ❌ **BUG** — `ManageOnboardingPage.tsx` cuma handle ONBOARDING+WAITING → blank |

**Jadi P6 lebih banyak net-new dari framing "reuse minimal":** 3 field baru + 1 endpoint superadmin baru + 1 role-editor expose + 1 bug-fix. Yang benar reuse: onboarding/approval/upgrade-engine/isCustom.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan

1. Entry "Custom mode" dari halaman subscription (hanya user ber-subscription aktif).
2. Gate Contact CS (manual) → CS buka akses KYB.
3. Form KYB (reuse field existing) → approval by human.
4. Superadmin **assign custom package khusus company** (replace paket tier).
5. Feature-flag tipis per-company untuk pembeda custom + fitur non-RBAC.

### 1.2 Non-Tujuan

- Tidak membangun subsistem feature-flag granular penuh (keputusan C-sa).
- Tidak membangun custom role editor baru (reuse RBAC existing).
- Tidak mengubah billing engine (reuse upgrade P4).
- Tidak auto-approve KYB (R10 = manual, sementara).

---

## 2. Requirement

### 2.1 As-Built REUSE (jangan bangun ulang)

| # | Kapabilitas | Bukti |
|---|---|---|
| R6-1 | `company.owner` (OwnerInfo embedded) | `company.schema.ts:150-152` |
| R6-2 | `PackagePricing.isCustom` flag — ADA. **TAPI `companyId` binding BELUM ADA** (grep companyId di schema = 0) → P6-N5 field baru | `package-pricing.schema.ts:73` |
| R6-3 | Custom tersembunyi dari self-serve (`findActive` + `getGroupedSubscriptionPackages` filter `isCustom:false`) | `package-pricing.repository.ts:40,53` |
| R6-4 | Onboarding 4-state + KYB fields (NIB/NPWP/NIK + URL) | `OnboardingStatusEnum`, `register-company.dto.ts`, `company.schema.ts:117-141` |
| R6-5 | Approval event `COMPANY_APPROVE`/`REJECTED` (RabbitMQ) | company-service |
| R6-6 | Superadmin surface **minimal** = `system/template-pricing` (Meta template rate-card SUPER_ADMIN). **CATATAN: ini untuk WhatsApp template pricing, BUKAN subscription package.** Tidak ada endpoint superadmin assign/create custom subscription package → P6-N4 = net-new surface | `apps/api-gateway/src/app/system/template-pricing/` |
| R6-7 | **RBAC granular** (`Role.permission[]`, `updatePermissions` di service `role.service.ts:223`). **CATATAN (dari P3):** `updatePermissions` **tidak ter-expose endpoint gateway** (role.controller cuma `@Get`) → custom role editor UI/endpoint belum ada (P6-N7 reuse engine, tapi butuh expose endpoint) | `role.schema.ts:37` |
| R6-8 | Upgrade engine (cancel-old + carry-over + proration) | `subscription.service.ts:707-729` |

### 2.2 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P6-N1 (C6-c)** | **Entry "Custom mode"** di halaman subscription — hanya tampil untuk user dgn subscription ACTIVE | P2 | Tombol muncul hanya bila subscribed |
| **P6-N2 (C6-d)** | **Gate Contact CS** (manual) — user diarahkan ke CS; KYB **terkunci** sampai dibuka | P2 | KYB tak bisa diakses sebelum CS unlock |
| **P6-N3 (C6-b / R10)** | **Flag `kybUnlocked` per company** + aksi **superadmin/CS toggle** (manual, by human) | P2 | CS toggle → KYB terbuka untuk company tsb |
| **P6-N4 (C6-a / C-6)** | **Superadmin assign custom package KHUSUS company** — **REPLACE** paket tier (paket lama → CANCELLED, reuse upgrade engine `subscription.service.ts:707-729`). **CODE-VERIFIED: net-new surface** — tidak ada endpoint manage subscription package (`/payment/subscriptions*` = subscribe/cancel/proration, BUKAN create package; `system/template-pricing` = WhatsApp template). Butuh endpoint superadmin baru (create custom package + assign ke company). | P2 | Custom aktif menggantikan paket tier; company lain tak bisa akses |
| **P6-N5 (C6-g)** | **Custom package terikat 1 company** — **CODE-VERIFIED: `companyId` binding field BARU** (isCustom ada, companyId tidak). Tambah `package_pricing.companyId` + filter query. | P2 | Company lain tak lihat/akses custom package tsb |
| **P6-N6 (C-sa)** | **Feature-flag tipis per-company** — pembeda custom + fitur non-RBAC (bukan subsistem granular penuh) | P2 | Flag per company; fitur non-RBAC bisa diaktifkan |
| **P6-N7 (C-sa)** | **RBAC granular = reuse** untuk permission custom (bukan build baru) | — (reuse) | Permission via role editor existing |
| **P6-N8 (C6-h/X2)** | **API-key path tunduk owner-ceiling + custom flag** | P2 | API-key custom company hormati ceiling + flag |
| **P6-N9 (C6-f)** | **REJECTED screen** — fix AUTH-02 P0. **CODE-VERIFIED (pinpoint):** `ManageOnboardingPage.tsx` hanya handle `ONBOARDING` (`:19`) + `WAITING_APPROVAL` (`:40`); **TIDAK ada branch `REJECTED` maupun `APPROVED`** → user di 2 state itu lihat **halaman blank**. Fix: tambah branch REJECTED (alasan + re-submit) + APPROVED (redirect). | **P0 (bug-fix track)** | REJECTED tampil alasan + re-submit; APPROVED redirect |

### 2.3 Keputusan LOCKED

| ID | Keputusan | Tanggal | Konsekuensi |
|---|---|---|---|
| **D-P6-1 (C-6)** | Custom **REPLACE** paket tier (paket lama tak kepakai) | 2026-10-29 | reuse upgrade engine; paket tier → CANCELLED |
| **D-P6-2 (R10)** | **Manual admin toggle** — KYB by human, **sementara** | 2026-10-29 | flag `kybUnlocked` + aksi superadmin; no auto-approve |
| **D-P6-3 (C-sa)** | **Hybrid**: RBAC granular reuse + **feature-flag tipis** per-company | 2026-10-29 | RBAC reuse; flag hanya pembeda + non-RBAC |

---

## 3. Flow (state)

```mermaid
flowchart TD
    A["User sudah subscribe paket tier (ACTIVE)"] --> B["Halaman Subscription → Entry 'Custom mode' (P6-N1)"]
    B --> C["Diarahkan ke Contact CS (P6-N2)"]
    C --> D["CS/superadmin toggle kybUnlocked (P6-N3)"]
    D --> E["Form KYB terbuka — legal NIB/NPWP/NIK + jenis usaha"]
    E --> F["Submit → waiting_approval"]
    F --> G{"Approval by human"}
    G -->|Reject| H["REJECTED screen (P6-N9) + alasan + re-submit"]
    G -->|Approve| I["Superadmin assign custom package khusus company (P6-N4)"]
    I --> J["paket tier CANCELLED → custom REPLACE aktif"]
    J --> K["Feature-flag tipis per-company aktif (P6-N6) + RBAC custom role"]
```

---

## 4. Data & Validation

### 4.1 Field baru

- `company.kybUnlocked: boolean` (default false) — di-set CS/superadmin.
- `company.featureFlags: Record<string, boolean>` (atau array) — fitur non-RBAC per-company.
- `package_pricing.isCustom: true` + **`companyId` binding** (custom package eksklusif 1 company).

### 4.2 Validation

- KYB: reuse `register-company.dto` (NIB 13 digit, NIK 16, NPWP 15 — optional, `isValid`-gated) + jenis usaha (P2).
- Custom package: wajib `isCustom:true` + `companyId`; tidak muncul di `getPackages` global.

---

## 5. Permission / RBAC

| Aksi | Permission | Catatan |
|---|---|---|
| Entry Custom mode | `SettingPermission.MANAGE_SUBSCRIPTION` | hanya user subscribed |
| Toggle `kybUnlocked` | SUPER_ADMIN / CS role | platform-level |
| Approve KYB | SUPER_ADMIN / admin | by human (R10) |
| Assign custom package | SUPER_ADMIN | platform-level |
| Set feature-flag | SUPER_ADMIN | |
| Custom role permission | `Role.permission[]` (reuse) | tunduk owner-ceiling (P3) |

**SUPER_ADMIN bypass owner-ceiling** (P3-N4) tetap berlaku.

---

## 6. Dependency

### 6.1 Dependency IN

| Item | Kenapa | Status |
|---|---|---|
| **P4 Subscribe** | user harus punya paket tier aktif sebelum upgrade custom | Belum |
| **Model Custom (snapshot+flag)** | definisi provisioning Custom per-company | `subscribtion-new` S2 (FR-201..207) — **sumber kanonik** |
| **P5 Gating** | subscription ACTIVE = prasyarat entry custom | Belum |
| **P3 Owner-ceiling** | custom role tetap tunduk ceiling | Belum |
| **Onboarding 4-state** | reuse approval | ✅ ADA |
| **Upgrade engine** | replace paket | ✅ ADA |

### 6.2 Dependency OUT

| Phase | Ketergantungan |
|---|---|
| P5 | custom aktif → gating lepas (paket custom) |
| P3 | custom role ceiling |

### 6.3 Cross-cutting

- **C6-f REJECTED screen (P0)** = bug-fix standalone, **bisa dipisah** dari P6 (tak perlu nunggu custom).
- **Feature-flag** = surface baru tapi TIPIS (keputusan C-sa).
- **Company binding** custom package = risiko bocor lintas tenant bila salah.

---

## 7. Impact Area (ringkas — impact doc §1 P6)

| Dimensi | Nilai |
|---|---|
| Service | payment-service (package/assign), company-service (KYB/flag), api-gateway (system/superadmin), auth (role) |
| Shared behavior | **YA** — RBAC core + subscription state |
| Data/migration | field baru (`kybUnlocked`, `featureFlags`, custom `companyId`) — no existing-data migration |
| API | entry custom, toggle KYB, assign package, set flag |
| RBAC | RBAC core reuse + ceiling |
| Regression | RBAC, package listing, onboarding approval, subscription |
| Cross-phase | P4 (replace), P5 (gating), P3 (ceiling), X2 (API-key) |

**Verdict impact: HIGH-RIPPLE (subsistem baru + RBAC core).**

---

## 8. Acceptance Criteria

1. Entry "Custom mode" hanya muncul untuk user ber-subscription ACTIVE.
2. KYB terkunci sampai CS/superadmin toggle `kybUnlocked`.
3. KYB by human — tidak ada auto-approve.
4. Approve → superadmin assign custom package **khusus company**; paket tier CANCELLED (replace).
5. Company lain tidak bisa lihat/akses custom package tsb.
6. Feature-flag per-company berfungsi untuk fitur non-RBAC.
7. Custom role permission tunduk owner-ceiling; API-key path juga.
8. REJECTED screen tampil (alasan + re-submit), tidak blank.

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| **OQ-P6-1 (R9)** | Status paket tier selama proses KYB (nunggu CS/approval)? | paket tier **tetap aktif** sampai custom approved |
| ~~**OQ-P6-2**~~ **RESOLVED** | Batas "sementara" R10 — kapan evolve ke semi-otomatis? | **LOCKED (PM 2026-11-06):** manual sampai ada kebutuhan. **Trigger semi-otomatis masih undefined** (open) |
| OQ-P6-3 | `featureFlags` bentuk: map string→bool atau array? | Map string→bool (fleksibel) |
| ~~OQ-P6-4~~ **RESOLVED** | Custom package harga/quota = hasil negosiasi CS — diinput manual di mana? | **LOCKED (PM 2026-11-06):** Superadmin/system UI, input manual |
| OQ-P6-5 | Kalau custom ditolak, paket tier tetap jalan? | Ya, paket tier tetap aktif (reject tidak memutus) |

---

## 10. Out of Scope

Subsistem feature-flag granular per-fitur (keputusan C-sa), custom role editor baru, auto-approve KYB, self-serve KYB tanpa CS.

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P6-N1..N5 | §16.2 C6-a..d, C-6 locked |
| P6-N6/N7 | C-sa locked (hybrid) |
| P6-N8 | X2 / C6-h |
| P6-N9 | C6-f / AUTH-02 P0 |
