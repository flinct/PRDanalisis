# PRD Auth — Index + Dependency Map (7 Phase)

> **Artifact Type:** PRD suite index + dependency map
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Path:** `PRD/Auth/new-auth-flow/00-index-dependency-map.md`
> **Version:** `v0.1` | **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice (berlaku untuk SELURUH suite)

7 PRD di folder ini dibuat **PRE-BRIEF** — **bypass eksplisit** atas kontrol non-bypassable `Rules/profiles/satuinbox.yml`:
- `change_intake_brief` (belum ada)
- `reviewer_gates` (Gate A belum)
- `requirement_package_freeze` (belum)

**Keputusan bypass:** user (2026-10-29), sadar risiko. **Wajib:** Brief → Gate A → Freeze sebelum implementasi. Setelah freeze, PRD di-reconcile & naik versi.

---

## 1. Daftar PRD

| Phase | File | Fokus | Impact | Readiness |
|---|---|---|---|---|
| **P1** | `P1-login-session-lifecycle.md` | Login/session/refresh/logout + session-mgmt | ISOLATED (X3 HIGH) | ✅ siap |
| **P2** | `P2-new-register-email-first.md` | Register email-first + non-custom self-serve | **HIGH** (X1,X7) | ✅ siap (B1 blocker) |
| **P3** | `P3-register-member-owner-ceiling.md` | Invite member + owner-ceiling RBAC | **HIGH** (RBAC core) | ✅ siap |
| **P4** | `P4-subscribe-payment-pending.md` | Paket → widget APIBayar → pending → aktif | **HIGH** (money/queue) | ✅ siap (OQ N8) |
| **P5** | `P5-subscription-gating.md` | Gating expired/expiring + API-key/WS enforcement | **HIGHEST** | ✅ siap (OQ) |
| **P6** | `P6-custom-mode-kyb.md` | Custom upgrade: CS gate → KYB → superadmin | **HIGH** | ✅ siap (3 keputusan locked) |
| **P7** | `P7-account-recovery-email-change.md` | Reset password + confirm email change | ISOLATED | ✅ siap |

> **Design PRD (untuk tim Design):** `design-spec/auth-subscription-design-spec.md` — spec visual/UX screen-by-screen (komponen, field, state, copy) untuk SELURUH flow P1-P7, referensi canvas `auth.pen` (87 frame). Melengkapi 7 PRD teks di atas dengan lapisan desain; bukan requirement.

> **Subscription Redesign PRD (money path):** `subscribtion-new/` — PRD induk `PRD-subscription-redesign.md` + **sudah di-breakdown jadi S1-S6** (`00-index-subscription.md` + `S1-package-catalog`/`S2-custom-package`/`S3-lifecycle`/`S4-money-path`/`S5-migration`/`S6-billing-contract`). Paket baru GANTI TOTAL (Basic/Pro/Business/Custom) + lifecycle + money-path fix (F-01/F-02/F-12) + migrasi. Sumber: `Assessments/audit/subscription/`. Relasi: subscribe (P4) reuse S1/S2, gating (P5) reuse S3, custom (P6) reuse S2.

---

## 2. Dependency Map (kanonik)

```mermaid
flowchart TD
    P1["P1 Login / Session"]
    P2["P2 New Register (email-first)"]
    P3["P3 Register Member + Owner-Ceiling"]
    P4["P4 Subscribe"]
    P5["P5 Gating"]
    P6["P6 Custom Mode"]
    P7["P7 Recovery / Email Change"]

    P2 --> P4
    P2 --> P5
    P3 --> P5
    P4 --> P5
    P4 --> P6
    P5 --> P6
    P5 --> P3
    P1 --> P5
    P2 --> P7
    P3 --> P6

    X3["X3 4-jalur split"] -.- P1
    X3 -.- P5
    X1["X1 approval-removal"] -.- P2
    X1 -.- P5
    X2["X2 API-key/WS gating"] -.- P5
    X2 -.- P6
    X7["X7 email migration"] -.- P2
    X7 -.- P7
    WS["WS socket-disconnect"] -.- P5

    classDef high fill:#fdd,stroke:#c00,color:#000;
    class P2,P3,P4,P5,P6 high
```

### 2.1 Dependency HARDBLOCK (harus urut)

| Prasyarat | Memblokir | Alasan |
|---|---|---|
| **P2 (non-custom self-serve, X1)** | P5 | tanpa X1, gating tetap pakai approval-status, bukan subscription |
| **P4 (subscribe jalan)** | P5 | user harus bisa bayar dari /subscription |
| **P4** | P6 | custom = replace paket B2C (butuh subscribe dulu) |
| **P5** | P6 | entry custom butuh subscription ACTIVE |
| **P3 (owner-ceiling)** | P6 | custom role tunduk ceiling |
| **X3 (4-jalur split)** | P1-N7 + P5-N3 | keduanya sentuh `deactivateAuthByUserId`, harus bareng |
| **X7 (email migration)** | P7 | email change pakai normalisasi + unique index |
| **X6 (naming/harga paket)** | P4 | D4/D5 tampilkan paket final — **kanonik di `subscribtion-new/PRD-subscription-redesign.md` (S1)**. Naming **LOCKED = Basic/Pro/Business/Custom** (PM 2026-11-04). +MUV/add-on/span-time (Brief 2026-11-04) |
| **SUB (paket+lifecycle+Custom)** | P4, P5, P6 | `subscribtion-new/PRD-subscription-redesign.md` = **sumber kanonik**; P4 konsumsi paket/Custom, P5 konsumsi lifecycle/status, P6 konsumsi model Custom snapshot. Auth suite tidak definisi ulang. |

### 2.2 Dependency SOFT (koordinasi, tak hard-block)

| Item | Terkait | Catatan |
|---|---|---|
| X2 API-key gating | P5 + P6 | P5 gate expired, P6 gate ceiling |
| WS socket-disconnect (P1-N11 = P5-N10, **shared**) | P5 + P1(X4) | **1 implementasi, 4 event** (USER_DEACTIVATED, force-logout, remote-terminate, SUBSCRIPTION_EXPIRED). Code-verified gap: WS tak punya consumer invalidation; infra room ADA → `disconnectSockets`. Jangan duplikasi P1 vs P5. |
| notification reminder | P4 + P5 | copy align |
| mobile app | P1, P2, P7 | koordinasi rilis versi API |

---

## 3. Urutan Eksekusi Rekomendasi

### 3.1 Urutan brief & implementasi

| # | Batch | Phase | Alasan |
|---|---|---|---|
| 1 | **Auth token flow** | P3 → P2 (+P7) | P3 paling matang (anchor owner-ceiling); P2+P7 satu rumpun token flow |
| 2 | **Login hardening** | P1 | standalone, cepat |
| 3 | **Billing** | P4 | setelah AUTH-12 fix + X6 naming lock |
| 4 | **Gating** | P5 | butuh P2+P4 selesai; **paling berisiko** |
| 5 | **Custom** | P6 | butuh P4+P5 aktif |

### 3.2 Bug-fix track (tak nunggu brief/PRD)

| ID | Item | Prioritas |
|---|---|---|
| **AUTH-12** | Topup webhook double-credit (money P0) | **P0** |
| **C6-f / AUTH-02** | REJECTED screen blank | **P0** |
| **X7** | Migrasi email-normalisasi (bisa standalone) | P1 |

---

## 4. Cross-Phase Work Items (X1-X7) — peta rumah

| ID | Nama | Phase utama | Phase terkait |
|---|---|---|---|
| **X1** | D9 approval-removal non-custom | P2 (N9) | P5 |
| **X2** | API-key/WS gating + owner-ceiling | P5 (N8/N9) | P6 (N8) |
| **X3** | deactivateAuthByUserId 4-jalur split | P1 (N7) | P5 (N3) |
| **X4** | Session-management | P1 (N6) | — |
| **X5** | CAPTCHA/anti-bot | P2 (N10) | P3 (N6) |
| **X6** | Naming + harga paket lock | P4 (N9) | — |
| **X7** | Email-normalisasi migration | P2 (N5) | P7 |
| **WS** | socket-disconnect-on-invalidation | P5 (N10) | P1 (X4) |

---

## 5. Open Questions Konsolidasi (lintas phase)

| ID | Phase | Pertanyaan | Default | Blocking? |
|---|---|---|---|---|
| ~~OQ-P2-1~~ **RESOLVED** | P2 | Non-custom tanpa approval+KYC? | **LOCKED: skip approval TOTAL** (PM 2026-10-29); P5-N7 jadi gerbang pengganti | ~~YA~~ closed |
| OQ-P4-1 | P4 | APIBayar punya inquiry endpoint? | Fallback TTL | Tidak |
| ~~OQ-P4-2~~ **RESOLVED** | P4 | Naming + harga paket final? | **LOCKED: Basic/Pro/Business 199/699/1499 (spec M pen)** | ~~YA~~ closed |
| OQ-P3-1 | P3 | Member wajib fullName? | Ya | Tidak |
| OQ-P3-2 | P3 | Pisah perm invite vs assign_role? | Tidak | Tidak |
| OQ-P5-1 | P5 | Copy & titik gate expired | Route-locked | Tidak |
| OQ-P6-1 | P6 | B2C aktif selama KYB? | Ya | Tidak |
| OQ-P1-1 | P1 | Idle/absolute timeout angka | 30m/8h | Tidak |
| ~~OQ-P5-5~~ **RESOLVED → D-P5-1** | P5 | member saat expired? | **LOCKED: hanya OWNER bisa login (force /sub); MEMBER force-logout+blok. Butuh reactivateOrganizationMembers baru** | ~~YA~~ closed |
| OQ-P7-1 | P7 | Invalidate sesi saat ganti email? | Ya | Tidak |

---

## 6. Ringkasan Impact (dari impact doc)

| Phase | Verdict |
|---|---|
| P1 | ISOLATED (kecuali X3 = HIGH) |
| P2 | **HIGH** |
| P3 | **HIGH** (RBAC core) |
| P4 | **HIGH** (money/queue) |
| P5 | **HIGHEST** (all routes + API-key + WS) |
| P6 | **HIGH** (subsistem baru + RBAC) |
| P7 | ISOLATED |

**Rule:** HIGH-ripple → brief wajib punya section impact + protected-behavior eksplisit. ISOLATED → backlog normal.

---

## 7. Source Documents

| Dokumen | Peran |
|---|---|
| `Assessments/audit/detail-auth/auth-subscription-new-flow-phase-review.md` | gap/readiness/keputusan per phase |
| `Assessments/audit/detail-auth/auth-subscription-impact-blast-radius.md` | impact 7-dimensi + missed coupling |
| `Assessments/audit/detail-auth/register-flow-new-design.md` | email-first design + subscribe §8 |
| `Assessments/audit/detail-auth/auth-flow-redesign-change-intake.md` | Phase-0 + Custom §12 |
| `Assessments/audit/detail-auth/owner-ceiling-permission-rule-assessment.md` | owner-ceiling rule |
| `Assessments/audit/detail-auth/auth-subscription-flow-deep-review-assessment.md` | A-1..13 session/billing |
| `Assessments/audit/detail-auth/auth-register-onboard-subscription-audit.md` | Track K AUTH-01..12 |
| Canvas `auth.pen` | D1-D8, W-pending, M/M2 member forms, RBAC editor |
