# Change Intake Brief: Sales Module (Prospek/Lead Pipeline) — Replacement

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request 2026-11-11 + prototype `prototypes/satuinbox-prototype/sales-clone-standalone.html` + UAT `prototypes/satuinbox-prototype/uat/uat-prototype-sales.md`
> **Artifact Path:** `Assessments/sales/sales-module-v2/sales-module-v2-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
> **Supporting Context:** `Memory/global-memory.md`, prototype + UAT (above), `README.md` prototype (existing `#/leads` = card-grid)
> **Tanggal Intake:** 2026-11-11
> **Status:** Ready for PRD

---

## 0. Ringkasan Update Brief

- Initial version. Request: **ganti modul Sales/Leads eksisting** SatuInbox dengan desain baru (board pipeline + visit + pipeline config), bukan menambah modul paralel.
- Scope **dikunci keras**: perubahan HANYA menyentuh **modul Sales** — halaman Sales (Prospek) + **Settings Sales** (Pipeline Leads). Semua di luar itu (Auth, app shell, role/permission model, Contact, SLA engine, Analytics) **dikonsumsi apa adanya**, tidak diubah.
- Routing: `ROUTE_NEW_PRD` (belum ada PRD Sales di `PRD/`; eksisting hanya prototype card-grid tanpa PRD resmi).

---

## 1. Request Snapshot

**Request Summary:** Modul Sales baru (dari prototype `sales-clone-standalone.html`) menjadi **pengganti** modul Sales/Leads eksisting SatuInbox. Buat PRD-nya, dengan versioning saat ada perubahan.

**Business Problem:** Modul Leads eksisting (prototype induk `#/leads`) hanya card-grid + status flat + create/edit modal — tidak cukup untuk kerja sales nyata: tak ada pipeline bertingkat, tak ada manajemen kunjungan (visit), tak ada deteksi lead mandek/overdue, tak ada konfigurasi pipeline per-kebutuhan bisnis.

**Target User / Role / Stakeholder:** Sales Agent, Sales Supervisor, Admin. (Konsumsi role model SatuInbox yang sudah ada — tidak membuat role baru.)

**Expected Outcome:** Halaman Sales SatuInbox memakai desain baru (Board/Table, KPI, funnel, visit approval, pipeline config dinamis) menggantikan halaman leads lama, **tanpa mengubah modul lain**.

**Urgency / Why Now:** Prototype sudah ter-UAT (28 skenario, 2026-09-29, PM Dany Christian, TechLead Naftal Yunior). Butuh PRD resmi untuk masuk governance → freeze → implementasi.

**Demand Level:** L3 (workflow blocker — sales tak bisa kerja pipeline di tool eksisting; sudah ada prototype + UAT = bukti usage/validasi, bukan sekadar permintaan).

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `MIXED_REQUEST` → `BEHAVIOR_CHANGE` (replace modul leads) + `NEW_FEATURE` (Visit, Pipeline Config, funnel, aging) |
| Primary Domain | Sales (modul baru, bukan Conversation/Ticket/WA) |
| Request Shape | Replace (modul lama) + Add (kapabilitas baru di dalam modul yang sama) |
| Initial Complexity Signal | High |
| Needs Split? | No — satu modul, satu owner, satu delivery path. Phasing di-handle di dalam PRD (bukan split artefak). |

### Classification Rationale
- Mengganti perilaku modul leads lama = BEHAVIOR_CHANGE, tapi blast radius **sengaja dibatasi** ke modul Sales saja.
- Visit, Pipeline Config, Conversion Funnel, Aging/Overdue, PIC Unknown pool = kapabilitas baru → NEW_FEATURE, tapi semuanya **self-contained di modul Sales**.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | **Tidak ada** PRD Sales/Leads di `PRD/` (tidak ada folder Sales/Prospek/Lead) |
| PRD status | Not found |
| PRD treatment candidate | **New PRD** (`PRD/Sales/`) |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Partial (prototype) — modul leads lama = card-grid flat | `prototypes/.../README.md` (`#/leads`: "Card grid + status filter, create/edit modal") |
| FE (target) | Prototype pengganti lengkap, ter-UAT | `sales-clone-standalone.html`, `uat/uat-prototype-sales.md` (28 skenario) |
| BE | Not verified in this brief — perlu cek service lead/visit saat implementasi | — |
| Runtime / Current Behavior | Leads lama: status flat, no visit, no pipeline config | README prototype |

### 3.3 Related Sources
- `Memory/global-memory.md`: "Sales only sees Sales Area Context" (visibility), SLA reopen open-risk (relevan hanya bila lead SLA menyentuh SLA engine — di PRD ini lead-SLA dibuat **self-contained**, lihat §4.3).
- Prototype encode requirement BD-1..BD-6 (priority score, aging, no-plan, funnel, configurable metrics, dummy quantity).
- UAT 28 skenario = basis test strategy.

---

## 4. Scope Boundary

### 4.1 In Scope (HANYA modul Sales)
- Halaman **Sales / Prospek**: Board (kanban per stage) + Table, KPI summary, Conversion Funnel, filter (stage/follow-up/no-plan/overdue/PIC-unknown), sort.
- **Lead detail**: inline-edit, pipeline tracker, transition guard (forward/terminal reason/backward-approval), activity timeline, komentar.
- **Create Lead**: form + validasi (3 varian UI opsional).
- **Visit management** (di dalam modul Sales): schedule → check-in → waiting_review → approve/reject (bulk + single).
- **Settings → Sales (Pipeline Leads)**: stage CRUD + reorder + terminal flag, segment CRUD, preset, konfigurasi metrik (value/count/quantity), live preview.
- Lead lifecycle: priority score, aging/overdue (SLA lead lokal), PIC Unknown pool (throw/claim).

### 4.2 Out of Scope (ikut SatuInbox apa adanya — TIDAK diubah)
- **Auth** (login/register/forgot/onboarding) — konsumsi flow SatuInbox eksisting.
- **App shell / SideNav / global search / notification** — reuse komponen eksisting; hanya entri menu Sales yang di-mount.
- **Role & Permission model** — **tidak** membuat role baru; gating Sales (delete, visit approve, backward-transition) **memetakan ke role SatuInbox yang sudah ada** (Agent/Supervisor/Admin).
- **Contact** — lead menautkan/menyimpan kontak via **Contact service eksisting**; tidak mengubah model Contact.
- **SLA engine Conversation/Ticket** — tidak disentuh. SLA aging lead di modul ini **terpisah** (field `overdueDays` lokal Sales), bukan ekstensi SLA engine.
- **Analytics/Export, Broadcast, Ticket, Conversation, WA Web** — tidak diubah.

### 4.3 Protected Existing Behavior (tidak boleh rusak)
- Auth & session: modul Sales masuk **setelah** auth SatuInbox, memakai `currentUser` + role dari sesi yang ada.
- Role gating existing: Sales tidak boleh menaikkan/menurunkan privilege role di luar modul.
- Contact uniqueness/unification: auto-link/save kontak dari lead harus patuh aturan Contact eksisting (tidak membuat duplikat liar).
- Zero perf impact pada service eksisting (hard requirement user): render pipeline/funnel/priority = client-side; query lead/visit tidak boleh membebani path Conversation/Ticket.
- SLA engine Conversation/Ticket: lead-SLA **tidak** boleh mendaftar sebagai rule baru di SLA engine (hindari 3-way conflict Hold/Snooze/SLA — global-memory open-risk).

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Partial** | Contact di-*consume* (tautan), bukan diubah. Lead = entity baru milik Sales. |
| RBAC / visibility / assignment | **Yes (consume only)** | Gating Sales map ke role existing; "Sales Area Context" visibility (global-memory) dihormati. Tidak ada role baru. |
| API / webhook / socket / queue / cron | **Yes (new, Sales-scoped)** | Endpoint lead/visit baru; tidak menyentuh queue/socket Conversation. |
| SLA / reporting / export | **No (isolated)** | Lead-SLA lokal; tidak masuk SLA engine; tidak mengubah Analytics existing. |
| Migration / rollback / feature flag | **Yes** | Ganti modul leads lama → butuh feature flag + migrasi data lead lama (card-grid status → stage). |
| Existing regression scope | **Low** | Blast radius ditahan di modul Sales; regресi fokus ke Sales + titik integrasi (auth mount, contact link, role gating). |

### Early Blast-Radius Notes
- Titik sentuh ke luar hanya **3 integrasi read/consume**: (1) auth/session+role, (2) Contact link, (3) mount menu di shell. Semua = konsumsi, bukan mutasi.
- Risiko utama = migrasi status lead lama ke stage baru (mapping by-position, lead tak cocok → "Unknown").

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_NEW_PRD` |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | **PRD Sales v1.0** (`PRD/Sales/`) + (opsional) Assessment Report sebelum freeze |
| Can Proceed to PRD? | **Yes** |

### Routing Rationale
- Belum ada PRD Sales → PRD baru, bukan patch/rewrite.
- Scope containment eksplisit → tidak perlu split artefak; cukup satu PRD modul Sales dengan Out-of-Scope yang mengunci "ikut SatuInbox".

---

## 7. Blocking Questions & Decisions Needed — RESOLVED 2026-11-11

Semua di-decide ke rekomendasi A (PM Dany Christian).

| ID | Question / Gap | Decision | Owner |
|----|----------------|----------|-------|
| OQ-01 | Backward-from-terminal approval | **v1 lock penuh (amended 2026-11-24, sesuai prototype)**; request→approve + approval-flow/audit = v1.1 (satu paket) | PM |
| OQ-02 | Migrasi data lead lama (status flat → stage) | **By-position remap**, unmatched→first stage, di balik feature flag; BE validasi bila ada data produksi | PM/BE |
| OQ-03 | Lead-SLA (`overdueDays`) scope | **Global, configurable** di Settings Sales; per-pipeline/segment = v2 | PM |
| OQ-04 | "Sales Area Context" visibility | **Assignee/team scope** (role model existing), tanpa entity "Sales Area" baru | PM |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst (Dany Christian) | Scope lock | Aligned (request eksplisit containment) |  |
| TechLead (Naftal Yunior) | Technical direction | Pending | Validasi integrasi consume-only + perf |
| FE / BE | Feasibility + migrasi | Pending |  |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD | `PRD/Sales/PRD - Sales Module (Prospek Pipeline + Visit).md` | source scope, change class, current-state baseline, Out-of-Scope lock |
| Assessment Report | `Assessments/sales/sales-module-v2/sales-module-v2-qa-assessment.md` (jika dibuat) | scope, protected behavior, routing |
| QA Pre-Impl Review | — | impact flags, protected behavior, UAT 28 skenario |
| Automation / Test Spec | — | traceability + non-scope guard |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-11 | Initial brief — classify replacement modul Sales, lock scope containment (Sales only; Auth/shell/role/contact/SLA = consume) | Analyst (Dany Christian) |
| 2026-11-11 | OQ-01..04 di-resolve ke rekomendasi A (PM-decided); status → Ready for PRD, OQ no longer blocking. PRD bumped v1.0→v1.1. | Analyst (Dany Christian) |
| 2026-11-24 | Dua divergensi PRD↔UAT (DIV-01 FR-11/UAT-13 far jump; DIV-02 FR-13+OQ-01/UAT-15 terminal-backward) di-resolve **sesuai prototype** (PM-decided): DIV-01 → far jump diizinkan, UAT-13 expected dikoreksi; DIV-02 → terminal lock penuh di v1, request→approval pindah ke v1.1, OQ-01 amended. PRD v1.2→v1.3 (v1.2 archived), UAT revision v1.1. | Analyst (Dany Christian) |
