# 00 — MASTER Index: Auth & Subscription New Flow

> **Artifact Type:** Master index (payung tertinggi suite auth + subscription) + referensi lintas-task/fase
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/00-MASTER-auth-subscription.md`
> **Version:** `v0.1` | **Tanggal:** 2026-11-05 | **Status:** Draft (PRE-FREEZE)
> **Scope:** payung untuk **2 suite** — Auth (P1–P8) + Subscription Redesign (S1–S6) — plus Design & Test. **BUKAN** index seluruh domain PRD SatuInbox (Conversation/Ticket/WA/Broadcast/dll punya rumah sendiri di `PRD/<domain>/`).

---

## ⚠️ Governance Notice (berlaku SELURUH suite)

Seluruh PRD di bawah payung ini masih **v0.1 PRE-BRIEF** — bypass eksplisit kontrol non-bypassable `Rules/profiles/satuinbox.yml` (`change_intake_brief`, `reviewer_gates`, `requirement_package_freeze`). Keputusan bypass: user (2026-10-29/30), sadar risiko. **Wajib Brief → Reviewer Gate A → Requirement Package Freeze sebelum implementasi.** Subscription = **money path**: regresi billing wajib sebelum ship.

---

## 0. Peta Hierarki (siapa induk siapa)

```
00-MASTER-auth-subscription.md          ← payung tertinggi (file ini)
│
├─ Auth suite (P1–P8)
│   └─ 00-index-dependency-map.md        ← index + dependency map auth
│       P1 … P8  (login, register, ceiling, subscribe, gating, custom, recovery, lincah)
│
├─ Subscription Redesign (S1–S6)
│   └─ subscribtion-new/00-index-subscription.md
│       PRD-subscription-redesign.md      ← "induk subscription" (parent S1–S6, BUKAN induk auth)
│       S1 … S6
│
├─ Design
│   ├─ design-spec/auth-subscription-design-spec.md           (onboarding P1–P7)
│   └─ subscribtion-new/design-spec-subscription-inapp.md     (6 screen in-app)
│
└─ Test
    └─ test-plan/00-test-scenario-plan.md
```

> **Relasi auth ↔ subscription = supplier–consumer, bukan parent–child.** PRD subscription = **sumber kanonik** paket/lifecycle/Custom; auth phase P4/P5/P6 = **consumer** (tidak mendefinisikan ulang).

---

## 1. OpenProject (sumber kebenaran task/jam)

- **Epic induk:** [WP 5089 — `[setting] Auth & Subscription New Flow`](https://project.ordo.co.id/projects/satuinbox/work_packages/5089)
- **Canvas pen.dev:** [`auth.pen`](https://app.pen.dev/s/OiLO8VuowBjRHuIzQCqiGlqUyVZfeyboKINOCNHvrYQ)
- **Audit sumber:** WP 4927 `[Audit] - Auth - redesign and breakdown`

### 1.1 Child WP — Auth (P1–P8) + Design

| WP | Phase | Subject | File PRD |
|---|---|---|---|
| [5090](https://project.ordo.co.id/work_packages/5090) | P1 | Login & session lifecycle hardening | `P1-login-session-lifecycle.md` |
| [5091](https://project.ordo.co.id/work_packages/5091) | P2 | New register email-first (owner, skip approval) | `P2-new-register-email-first.md` |
| [5092](https://project.ordo.co.id/work_packages/5092) | P3 | Register member (invited) + owner-ceiling RBAC | `P3-register-member-owner-ceiling.md` |
| [5093](https://project.ordo.co.id/work_packages/5093) | P4 | Subscribe, widget APIBayar & pending state | `P4-subscribe-payment-pending.md` |
| [5094](https://project.ordo.co.id/work_packages/5094) | P5 | Lifecycle gating (expired owner-only, API-key & WS) | `P5-subscription-gating.md` |
| [5095](https://project.ordo.co.id/work_packages/5095) | P6 | Custom mode: CS gate → KYB → superadmin | `P6-custom-mode-kyb.md` |
| [5096](https://project.ordo.co.id/work_packages/5096) | P7 | Account recovery & confirm email change | `P7-account-recovery-email-change.md` |
| [5097](https://project.ordo.co.id/work_packages/5097) | Design | Design spec UI auth & subscription (canvas) | `design-spec/auth-subscription-design-spec.md` |
| [5125](https://project.ordo.co.id/work_packages/5125) | P8 | Register via Lincah (OAuth, email-first reuse) | `P8-register-via-lincah.md` |

### 1.2 Child WP — Subscription Redesign (S1–S6) + Design

| WP | Sub | Fokus | File PRD |
|---|---|---|---|
| [5116](https://project.ordo.co.id/work_packages/5116) | S1 | Package Catalog (Basic/Pro/Business, ganti total) | `subscribtion-new/S1-package-catalog.md` |
| [5117](https://project.ordo.co.id/work_packages/5117) | S2 | Custom Package (snapshot per-company + feature flag) | `subscribtion-new/S2-custom-package.md` |
| [5118](https://project.ordo.co.id/work_packages/5118) | S3 | Lifecycle (state machine, dunning/grace/suspend) | `subscribtion-new/S3-lifecycle.md` |
| [5119](https://project.ordo.co.id/work_packages/5119) | S4 | Money-Path Hardening (F-01/F-02/F-12) — **P0** | `subscribtion-new/S4-money-path.md` |
| [5120](https://project.ordo.co.id/work_packages/5120) | S5 | Migration (remap/grandfather existing subscriber) | `subscribtion-new/S5-migration.md` |
| [5121](https://project.ordo.co.id/work_packages/5121) | S6 | Billing Contract Fixes (arrears/PPN/credit-note/...) | `subscribtion-new/S6-billing-contract.md` |
| [5122](https://project.ordo.co.id/work_packages/5122) | Design | Design spec Subscription in-app (6 screen) | `subscribtion-new/design-spec-subscription-inapp.md` |

---

## 2. Dependency lintas-fase (koneksi antar-task)

```mermaid
flowchart TD
    subgraph AUTH[Auth P1-P8]
        P1[P1 Login/Session #5090]
        P2[P2 Register owner #5091]
        P3[P3 Member+Ceiling #5092]
        P4[P4 Subscribe #5093]
        P5[P5 Gating #5094]
        P6[P6 Custom KYB #5095]
        P7[P7 Recovery #5096]
        P8[P8 Lincah #5125]
    end
    subgraph SUB[Subscription S1-S6]
        S1[S1 Catalog #5116]
        S2[S2 Custom #5117]
        S3[S3 Lifecycle #5118]
        S4[S4 Money-Path P0 #5119]
        S5[S5 Migration #5120]
        S6[S6 Billing #5121]
    end

    P2 --> P4
    P2 --> P5
    P3 --> P5
    P4 --> P5
    P4 --> P6
    P5 --> P6
    P1 --> P5
    P2 --> P7
    P2 -.reuse.-> P8

    S1 --> S2
    S1 --> S3
    S1 --> S5
    S2 --> S5
    S1 --> S6
    S3 --> S6

    S1 -.katalog.-> P4
    S2 -.model Custom.-> P4
    S2 -.model Custom.-> P6
    S3 -.state machine.-> P5

    classDef p0 fill:#fdd,stroke:#c00,color:#000;
    class S4 p0
```

### 2.1 Jembatan auth ↔ subscription (jangan duplikasi)

| Auth consumer | Subscription supplier | Catatan |
|---|---|---|
| P4 #5093 subscribe | S1 #5116 katalog + S2 #5117 Custom | P4 pakai katalog & model Custom; tidak definisi ulang paket |
| P5 #5094 gating | S3 #5118 state machine | S3 = definisi state+dunning; P5 = enforcement expired owner-only/API-key/WS |
| P6 #5095 custom KYB | S2 #5117 model Custom snapshot | S2 = model data; P6 = flow UX upgrade |
| P4/P5 money | S4 #5119 (FR-402 = AUTH-12) | topup double-credit = **satu perbaikan**, jangan dobel |

---

## 3. Urutan eksekusi (fase)

| Fase | WP | Alasan |
|---|---|---|
| **0 — Design (paralel)** | #5097, #5122 | semua impl FE butuh design dulu |
| **1 — Auth foundation** | #5090 → #5091 → #5092 | login/session → register owner → member+RBAC |
| **2 — Subscription core** | #5116 → #5117 → #5118 → **#5119** → #5120 → #5121 | S1→S6; S4 butuh S3; S5 butuh S1–S4 |
| **3 — Gating & flow** | #5094 → #5093 → #5095 | #5094 butuh JWT claim #5090 + state #5118 |
| **4 — Tambahan** | #5125 → #5096 | Lincah reuse #5091; recovery paling akhir |

**Bug-fix P0 (tak nunggu brief):** AUTH-12 topup double-credit (#5119 FR-402), REJECTED screen blank (#5095 N9).

---

## 4. Keputusan PM terkunci (ringkas)

- **Paket (LOCKED 2026-11-04):** Basic 199k (2 member) · Pro 699k (3) · Business 1.499k (5) · Custom (sales). _Naming lama Flow/Connect/Command deprecated._
- **MUV** (kuota 300/500/1000, overage Rp 200/visitor arrears, semua channel) · **kuota channel premium gratis** Basic 1 / Pro 2 / Business semua (opsional, terkunci; WA API Basic hold) · **add-on channel** Rp 300k (Basic&Pro) · **add-on akun channel** Rp 25k (semua tier) · **span-time** 1/6/12 (6→bayar 5, 12→bayar 10). Broadcast Rp 100/pesan TETAP.
- **D-P2-1:** non-custom skip approval total. **D-P5-1:** expired → hanya OWNER bisa login. **D-P6:** custom REPLACE paket B2C.

> Detail money path: `subscribtion-new/PRD-subscription-redesign.md` §6.1 + Change Intake Brief `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md`.

---

## 5. OPEN blocker lintas-suite

| ID | Item | Status |
|---|---|---|
| A-13 | Definisi "unique visitor" MUV (dedup lintas channel) | OPEN (PM+Eng) — blocker money |
| A-14 | Span-time prepay: upgrade/downgrade/cancel di tengah komitmen | OPEN (PM) — blocker money |
| BC | Broadcast: flat Rp 100/pesan vs kuota+overage? | CONFIRM PM (notes 2026-11-05) |
| MUV-Q | Kuota MUV Basic(300)=free(300) — recheck? | CONFIRM PM (notes 2026-11-05) |
| OQ-P4-1 | APIBayar inquiry endpoint | belum dikonfirmasi vendor |
| OQ-P8-1 | Kontrak OAuth Lincah | belum ada (tim Lincah) |

---

## 6. Referensi dokumen

| Jenis | Path |
|---|---|
| Index auth | `00-index-dependency-map.md` |
| Index subscription | `subscribtion-new/00-index-subscription.md` |
| Induk subscription | `subscribtion-new/PRD-subscription-redesign.md` |
| Design onboarding | `design-spec/auth-subscription-design-spec.md` |
| Design in-app | `subscribtion-new/design-spec-subscription-inapp.md` |
| Test plan | `test-plan/00-test-scenario-plan.md` |
| Assessment auth | `Assessments/audit/detail-auth/` |
| Assessment subscription | `Assessments/audit/subscription/` |
| GDocs induk (eksternal) | https://docs.google.com/document/d/1f4xsim340ZLkPJpwcub3VGwP5sm3pZ7y_F-RlAJmxVc/edit |

---

## 7. Catatan scope (kenapa bukan index semua domain)

Payung ini **sengaja dibatasi** ke suite auth + subscription karena itu batas Epic WP 5089. Domain lain (Conversation V2, Ticket V2, WA Web V2, Broadcast, Analytics, Contact, dll) **tidak** punya induk lintas-domain tunggal di repo — masing-masing berdiri di `PRD/<domain>/`. Kalau butuh index global seluruh PRD SatuInbox, itu artefak terpisah (belum ada; konfirmasi PM dulu).
