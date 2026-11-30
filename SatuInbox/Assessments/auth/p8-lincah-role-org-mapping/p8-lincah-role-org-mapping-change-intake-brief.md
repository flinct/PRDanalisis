# Change Intake Brief: P8 Lincah Role+Org Mapping (Owner vs Member)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request 2026-11-11 (WP OP #5125 detailing) — "owner vs member via Lincah harus ada perbedaan"
> **Artifact Path:** `Assessments/auth/p8-lincah-role-org-mapping/p8-lincah-role-org-mapping-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
> **Supporting Context:** `PRD/Auth/new-auth-flow/P8-register-via-lincah.md`, `PRD/Auth/new-auth-flow/P3-register-member-owner-ceiling.md`, `PRD/Auth/new-auth-flow/P2-new-register-email-first.md`, `PRD/Auth/new-auth-flow/P1-login-session-lifecycle.md`, OP WP #5125 (parent Epic #5089)
> **Tanggal Intake:** 2026-11-11
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Status:** Scoped

---

## 0. Ringkasan Update Brief

- Initial version (v1.0).
- Memperluas scope **P8 Register via Lincah** (WP #5125) dari **owner-only, register-only, email-flat** menjadi **role+org-aware**: akun Lincah membawa identitas organisasi (`lincahOrgId`) + role (`seller-utama` vs `member-seller`), dan SatuInbox memetakannya ke owner vs member tenant.
- Keputusan user terkunci (2026-11-11):
  1. **Arah:** perluas P8 — Lincah kirim `role`+`org`, **member-seller auto-join tenant owner** (bukan bikin tenant baru).
  2. **Edge member tanpa owner:** **TOLAK** dengan pesan "Owner organisasi belum mendaftar" (tenant-owner-first, paling aman).

---

## 1. Request Snapshot

**Request Summary:**
User minta register/login via Lincah membedakan **owner (seller utama Lincah)** vs **member (member seller Lincah)**. PRD P8 current hanya mengatur owner dan memperlakukan Lincah sebagai IdP flat (1 akun = 1 email = 1 calon owner), sehingga member-seller yang masuk via Lincah akan **salah dibuat jadi owner tenant terpisah**.

**Business Problem:**
Satu organisasi seller di Lincah (seller utama + beberapa member) seharusnya memetakan ke **satu tenant SatuInbox** dengan satu owner + beberapa member. Tanpa pemetaan role+org, organisasi Lincah pecah menjadi banyak tenant SatuInbox tak terhubung (data silo, quota/billing kacau, owner-ceiling tidak berlaku).

**Target User / Role / Stakeholder:**
- Seller utama Lincah → Owner tenant SatuInbox.
- Member seller Lincah → Member tenant SatuInbox (role ≤ owner, kena owner-ceiling P3).
- PM (Dany Christian), Eng Lead (Naftal Yunior), tim Lincah (penyedia kontrak OAuth).

**Expected Outcome:**
- Register via Lincah mengenali role Lincah: seller-utama → owner+company baru; member-seller → **auto-join tenant owner yang `lincahOrgId` sama**.
- Member yang mencoba masuk sementara owner **belum pernah register** SatuInbox → **ditolak** dengan pesan jelas.
- Tidak ada akun/tenant ganda untuk satu organisasi Lincah.

**Urgency / Why Now:**
P8 (#5125) masih `New`, estimasi baru dinaikkan 50h→96h (2026-11-09). Blocker eksternal (kontrak OAuth Lincah) belum ada — perluasan scope role+org harus masuk kontrak OAuth **sebelum** kontrak difinalisasi, kalau tidak harus negosiasi ulang.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `BEHAVIOR_CHANGE` + `ADDITIVE_IMPROVEMENT` (perluasan jalur register existing P8, bukan fitur baru dari nol) |
| Primary Domain | `Auth` |
| Request Shape | Change + Add |
| Initial Complexity Signal | High |
| Needs Split? | No (satu perluasan P8 kohesif; login-via-Lincah tetap out-of-scope) |

### Classification Rationale
- Mengubah **perilaku dedup & provisioning** P8 (P8-N5) dan **kontrak OAuth** (P8-N2) → BEHAVIOR_CHANGE.
- Menambah pemetaan role+org baru (field `lincahOrgId`, `lincahRole`) → ADDITIVE di schema (tanpa migrasi existing).
- Menyentuh RBAC core (owner-ceiling P3) + provisioning member → High.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | `PRD/Auth/new-auth-flow/P8-register-via-lincah.md` (v0.1 Draft, PRE-BRIEF) |
| PRD status | Existing (Draft, belum freeze) |
| PRD treatment candidate | **Patch** P8 (perluas N2/N5, tambah requirement role-org mapping + penolakan member) |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Not found | Tombol "Daftar dengan Lincah" belum ada; P8 masih Draft |
| BE | Not found | OAuth Lincah endpoint belum ada; blocker eksternal (kontrak OAuth belum ada) — P8 §Governance |
| Runtime / Current Behavior | Register = email-first (P2) + invite member (P3). Login = lokal identifier+password (P1). Lincah belum terintegrasi. | P1/P2/P3 PRD |

### 3.3 Related Sources
- `PRD/Auth/new-auth-flow/P8-register-via-lincah.md`: D-P8-1 (register-only, bukan login), D-P8-2 (skip D2 jika `email_verified`), D-P8-3 (D3↓ identik P2); P8-N5 dedup berbasis email saja; §1.2 Non-Tujuan: "tidak mengubah register member (P3)".
- `PRD/Auth/new-auth-flow/P3-register-member-owner-ceiling.md`: member dibuat via `POST /member/invite`; owner-ceiling `permission(member) ⊆ permission(owner)`; owner marker `company.owner.userId`; member ikut gating subscription tenant (P3-N7); invite butuh subscription ACTIVE (OQ-P3-5).
- `PRD/Auth/new-auth-flow/P1-login-session-lifecycle.md`: login lokal, tenant-scoped, tidak membaca struktur org eksternal.

---

## 4. Scope Boundary

### 4.1 In Scope
- **Perluas kontrak OAuth Lincah (P8-N2):** scope tambahan `lincah_org_id` + `lincah_role` (seller-utama | member-seller) + `lincah_subject`, selain `email` + `email_verified`.
- **Mapping role Lincah → SatuInbox:**
  - `seller-utama` → owner + company baru (flow P8 existing, D3↓ identik P2).
  - `member-seller` → **auto-join tenant existing** yang `company.lincahOrgId` sama, dengan role default ≤ owner (kena owner-ceiling P3), **tanpa bikin company**.
- **Dedup berbasis org (perluas P8-N5):** urutan cek bertambah — sebelum create company, cek apakah `lincahOrgId` sudah punya tenant.
- **Edge "member tanpa owner terdaftar": TOLAK** — pesan "Owner organisasi belum mendaftar di SatuInbox. Minta seller utama mendaftar dulu." (keputusan user 2026-11-11).
- **Auto-provision member via Lincah** = jalur join baru di samping invite P3 (tetap tunduk owner-ceiling + gating subscription tenant).
- Field data baru: `company.lincahOrgId`, `auth.lincahRole` (additive, tanpa migrasi existing).

### 4.2 Out of Scope
- **SSO login penuh via Lincah** — login pasca-register tetap lokal P1 (D-P8-1 dipertahankan). Perbedaan owner/member berlaku di **register/provisioning**, bukan di login.
- Social login lain (Google/Facebook/Apple).
- Sinkronisasi profil/role berkelanjutan dari Lincah (one-shot saat register/join saja; perubahan role di Lincah TIDAK auto-propagate ke SatuInbox).
- Register via Lincah di mobile (tetap out v0.1, konfirmasi).
- Mengubah billing/subscription (P4) atau gating (P5) selain reuse existing.

### 4.3 Protected Existing Behavior
- **D-P8-1 (login lokal):** login pasca-register tetap identifier+password lokal (P1) — TIDAK berubah.
- **Owner-ceiling P3:** `permission(member) ⊆ permission(owner)` berlaku penuh untuk member yang auto-join via Lincah.
- **Email-first P2 (manual path):** jalur register email manual tidak boleh rusak; dedup lintas-jalur (email manual vs Lincah) tetap solid (P8-N5/N8).
- **Invite P3:** jalur invite tetap ada sebagai alternatif; auto-join Lincah bukan pengganti, tapi tambahan.
- **Gating subscription tenant (P3-N7):** member auto-join ikut status subscription tenant; member tidak bisa join tenant yang belum subscribe jika invite butuh ACTIVE (OQ-P3-5 berlaku).
- Normalisasi email (P2-N5/X7), BCRYPT rounds 12, StrongPassword, pending TTL — dipertahankan.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Yes** | `company` (tambah `lincahOrgId`), member lifecycle (jalur provisioning baru), pending identity |
| RBAC / visibility / assignment | **Yes** | owner-ceiling P3 berlaku ke member auto-join; role default member-seller harus ditetapkan; SUPER_ADMIN bypass tetap |
| API / webhook / socket / queue / cron | **Yes** | OAuth callback diperluas (baca role+org); provisioning member event-driven (reuse pola P3 reconcile/RoleInfo denormalized) |
| SLA / reporting / export | No | Tidak menyentuh SLA/report langsung |
| Migration / rollback / feature flag | **Yes (ringan)** | Field `lincahOrgId`/`lincahRole` additive tanpa backfill; disarankan feature flag untuk jalur Lincah |
| Existing regression scope | **Yes** | Register email manual (P2), invite (P3), dedup lintas-jalur, login lokal (P1) |

### Early Blast-Radius Notes
- **Risiko utama #1 (bug laten dicegah):** tanpa org-dedup, member-seller register via Lincah → P8-N5 bikin company baru + dia jadi OWNER → organisasi pecah jadi 2 tenant. Perluasan ini menutup lubang tersebut.
- **Risiko #2 (trust boundary):** `lincah_role` dari Lincah harus terverifikasi via token/signature, bukan parameter mentah (bisa dipalsukan untuk eskalasi member→owner). Sejajar dengan catatan P8 §12.2.
- **Risiko #3 (owner belum register):** member auto-join menuntut tenant owner ada. Kebijakan terkunci = **tolak** (tenant-owner-first), menghindari state pending menggantung + ambiguitas kepemilikan.
- **Ketergantungan eksternal:** perluasan scope OAuth (role+org) **harus** masuk kontrak Lincah. Blocker P8 (OQ-P8-1) kini bertambah cakupan.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_PATCH_EXISTING_PRD` (patch P8) |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | Patch `P8-register-via-lincah.md` (requirement N11..N13 baru + perluasan N2/N5 + flow update) → Assessment Report (impact owner-ceiling + provisioning) → QA pre-impl review |
| Can Proceed to PRD? | **Yes** (setelah brief ini di-align PM) |

### Routing Rationale
- P8 sudah ada & masih Draft → patch lebih tepat daripada PRD baru.
- Perubahan menyentuh RBAC core + kontrak eksternal → butuh Assessment Report impact sebelum freeze (Gate A/B/C + Requirement Package Freeze).
- Login tetap out-of-scope → D-P8-1 tidak diubah, tidak perlu menyentuh PRD P1.

---

## 7. Blocking Questions & Decisions Needed

> **Update 2026-11-11:** OQ-02..06 (internal) **RESOLVED** oleh user → terkunci sebagai D-P8-7..10 di PRD P8 v0.2. Hanya **OQ-01 (kontrak OAuth Lincah)** yang OPEN (blocker eksternal).

| ID | Question / Gap | Why It Matters | Blocking? | Status / Keputusan |
|----|----------------|----------------|-----------|--------------------|
| OQ-01 | Kontrak OAuth Lincah balikkan `lincah_org_id` + `lincah_role` + `lincah_subject` ter-signed? | Tanpa ini perbedaan owner/member tidak bisa ditegakkan (blocker inti) | **Yes** | 🔴 **OPEN** — tim Lincah / Eng Lead |
| OQ-02 | Role default member-seller auto-join + owner override? | Permission awal, harus ≤ owner (ceiling P3) | Yes | ✅ RESOLVED: map role Lincah bila ada identifier, else default `Agent`; owner override via P3 (D-P8-8) |
| OQ-03 | Member auto-join saat tenant belum subscribe? | Konsistensi gating; invite butuh ACTIVE (quota AGENT) | Yes | ✅ RESOLVED: **tahan sampai paid/ACTIVE** (D-P8-9) |
| OQ-04 | `lincahOrgId` 1:1 dengan tenant? | Cegah tenant ganda; dasar org-dedup | Yes | ✅ RESOLVED: **1 company = 1 org (1:1)** sekarang; roadmap 1 company multi-org (D-P8-10) |
| OQ-05 | Perubahan role di Lincah pasca-join reconcile? | Sync vs one-shot | No | ✅ RESOLVED: **one-shot, tidak sync** |
| OQ-06 | Jika `lincah_role` tidak dikirim: fallback owner atau tolak? | Cegah mis-provisioning | Yes | ✅ RESOLVED: **tolak/klarifikasi, jangan auto-owner** (D-P8-7) |
| OQ-07 | `email_verified` absen → trust atau fallback? | Trust boundary email | Yes | ✅ RESOLVED: **selalu fallback D2** (D-P8-7) |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst | Scope lock (owner/member mapping + edge tolak) | **Aligned** | Keputusan user 2026-11-11 (arah perluas + tolak member tanpa owner) |
| Stakeholder / Business User | Konfirmasi intent org Lincah = 1 tenant SatuInbox | Pending | Butuh konfirmasi model org Lincah |
| Tim Lincah | Kontrak OAuth diperluas (role+org) | Pending | OQ-01 — blocker eksternal |
| FE / BE / Tech Lead | Sanity teknis provisioning member + org-dedup + trust boundary role | Pending | Naftal Yunior |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD (patch) | `PRD/Auth/new-auth-flow/P8-register-via-lincah.md` | source scope, change class, keputusan locked owner/member + edge tolak |
| Assessment Report | `Assessments/auth/p8-lincah-role-org-mapping/p8-lincah-role-org-mapping-qa-assessment.md` | impact owner-ceiling, org-dedup, trust boundary, protected behavior |
| QA Pre-Implementation Review | `Assessments/auth/p8-lincah-role-org-mapping/...-qa-pre-implementation-review.md` | impact flags, protected behavior, regression scope (P1/P2/P3) |
| QA Post-Implementation Validation | (tbd) | validate against scoped intent (member join, tolak, no tenant ganda) |
| Automation Mapping / Test Spec | (tbd) | traceability + non-scope guard (login tetap lokal) |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-11 | Initial brief created — perluas P8 role+org mapping (owner vs member), edge member-tanpa-owner = tolak | Analyst (Dany Christian) |
| 2026-11-11 | OQ-02..07 (internal) RESOLVED → D-P8-7..10 di PRD P8 v0.2; hanya OQ-01 (kontrak Lincah) OPEN | Analyst (Dany Christian) |
