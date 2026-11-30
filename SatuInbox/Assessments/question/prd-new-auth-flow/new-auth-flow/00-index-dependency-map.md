# PRD Auth — Index + Dependency Map (7 Phase)

> **Artifact Type:** PRD suite index + dependency map  
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/00-index-dependency-map.md`  
> **Version:** `v0.8` | **Tanggal:** 2026-11-09 | **Status:** Draft  
> **Changelog:** v0.8 (2026-11-09) — Sync TRD→PRD 11 keputusan PM 2026-11-09: (1) MUV per platform (`platformId`) bukan per channel (A-13 follow-up); (2) `terminated` DIHAPUS final — suspended final (dipertegas); (3) route `/settings/subscriptions/*` (OQ-6); (4) OQ-P7-4 RESOLVED (konfirmasi 2 arah); (5) OQ-P7-5 RESOLVED (member tidak ganti email sendiri); (6) Sales role DIHAPUS = SUPER_ADMIN only (OQ-S2-1); (7) OQ-S6-5 detail: voucher TIDAK kurangi arrears; (8) refresh 24h (OQ-1/OQ-2); (9) P1-N3 = P0 (OQ-P1-9); (10) OQ-R1/RI-4 rollout: no forced logout; (11) OQ-S5-2/OQ-A4: over-quota grace 14h; (12) fresh start tidak hapus utang; (13) P1 rilis terpisah (OQ-12/OQ-16/RI-6). Lihat `CHANGELOG-sync-2026-11-09.md`. Status TETAP Draft (PRE-BRIEF/PRE-FREEZE). v0.7 (2026-11-06) — PM: OQ-P7-3 RESOLVED (owner ganti email sendiri + owner dapat ganti email member); member self-service email change = BELUM DIPUTUSKAN (undecided) → OQ-P7-5 (owner PM). v0.6 (2026-11-06) — PM: OQ-NEW-A14 / A-14 RESOLVED (cancel mid-term tanpa refund/kredit; upgrade mid-term prorata sisa hari periode berjalan). OQ-P7-3 RESOLVED (owner ganti email sendiri + email member; [klaim member self-service — dikoreksi di v0.7]). v0.5 (2026-11-06) — LOCKED PM: tidak ada downgrade package, upgrade only (§5 baru). OQ-NEW-A14 / A-14: bagian downgrade CLOSED, mid-term cancel dan span-time upgrade tetap OPEN. v0.3 (2026-11-06) — OQ-NEW-A13 (A-13, MUV unique visitor) RESOLVED — Rule A (PM): dedup per channel, dijumlah lintas channel. v0.2 (2026-11-06) — OQ-P1-1 RESOLVED (idle 30m / absolute 8h, PM); OQ-P3-5 RESOLVED (LOCKED NO, PM).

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
| **P4 (subscribe jalan)** | P5 | user harus bisa bayar dari /settings/subscriptions/* (OQ-6 PM 2026-11-09) |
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
| **P1-N3** | Session `expiresAt` unit bug (login ~10 menit, refresh ~86 detik) | **P0** (OQ-P1-9, PM 2026-11-09; urutan saja — GOV-1 tetap gating) |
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
| — | — | Tidak ada downgrade package; upgrade only. Semua downgrade path dihapus dari suite (customer self-serve, SuperAdmin timing A-10/FR-308/EC-003, status downgrade_scheduled, R4-3). Guard LOWER_PACKAGE_NOT_ALLOWED (S1 FR-110, AC-7) tetap. | **LOCKED (PM 2026-11-06)** — closed | ~~YA~~ closed |
| ~~OQ-NEW-A14~~ / ~~A-14~~ **RESOLVED** (span-time) | S1 OQ-11 / PRD-sub A-14 | Span-time prepay: cancel mid-term tanpa refund/kredit; upgrade mid-term prorata sisa hari. | **RESOLVED (PM 2026-11-06)**. Residual CLOSED (PM 2026-11-09): `totalDays` = full paid span (12 bln → ~365 hari), bukan bulan kalender. GAP: `calculateProrata` butuh span sebagai input. TRD §6.7.1c. | — closed |
| OQ-P4-1 | P4 | APIBayar punya inquiry endpoint? | OPEN (vendor, owner: APIBayar — NOT CONFIRMED). **Fallback locked** (PM 2026-11-06): pending pakai TTL expiry (P4-N3) | Tidak |
| ~~OQ-P4-3~~ **RESOLVED** | P4 | Ganti paket saat expired = proration atau fresh? | **LOCKED (PM 2026-11-06):** paket sama = renewal; ganti paket = upgrade via engine existing | — closed |
| ~~OQ-P4-4~~ **RESOLVED** | P4 | "Batas waktu" pending: APIBayar atau TTL sendiri? | **LOCKED (PM 2026-11-06):** timeout APIBayar, dengan TTL SatuInbox sebagai safety net | — closed |
| ~~OQ-P4-2~~ **RESOLVED** | P4 | Naming + harga paket final? | **LOCKED: Basic/Pro/Business 199/699/1499 (spec M pen)** | ~~YA~~ closed |
| OQ-P3-1 | P3 | Member wajib fullName? | Ya | Tidak |
| OQ-P3-2 | P3 | Pisah perm invite vs assign_role? | Tidak | Tidak |
| ~~OQ-P3-5~~ **RESOLVED** | P3 | Tenant never-subscribed boleh invite member sebelum bayar? | **LOCKED: NO — invite butuh subscription ACTIVE** (PM 2026-11-06) | — closed |
| OQ-P5-1 | P5 | Copy & titik gate expired | Route-locked | Tidak |
| ~~OQ-P5-2~~ **RESOLVED** | P5 | Saat grace: banner beda? | **LOCKED (PM 2026-11-06):** copy berbeda, "pay within N days" / "bayar dalam N hari" | — closed |
| ~~OQ-P5-3~~ **RESOLVED** | P5 | Zero-perf: gate cache TTL? | **LOCKED (PM 2026-11-06):** 60 detik + refresh event | — closed |
| OQ-P6-1 | P6 | B2C aktif selama KYB? | Ya | Tidak |
| ~~OQ-P6-2~~ **RESOLVED** | P6 | Kapan KYB evolve ke semi-otomatis? | **LOCKED (PM 2026-11-06):** manual sampai ada kebutuhan. Trigger masih undefined (open) | — closed (trigger open) |
| ~~OQ-P6-4~~ **RESOLVED** | P6 | Custom package harga/quota input? | **LOCKED (PM 2026-11-06):** Superadmin/system UI, input manual | — closed |
| ~~OQ-P1-1~~ **RESOLVED** | P1 | Idle/absolute timeout angka | **LOCKED: idle 30m, absolute 8h** (PM 2026-11-06) | ~~Tidak~~ closed |
| ~~OQ-P5-5~~ **RESOLVED → D-P5-1** | P5 | member saat expired? | **LOCKED: hanya OWNER bisa login (force /settings/subscriptions/*; OQ-6 PM 2026-11-09); MEMBER force-logout+blok. Butuh reactivateOrganizationMembers baru** | ~~YA~~ closed |
| OQ-P7-1 | P7 | Invalidate sesi saat ganti email? | Ya | Tidak |
| ~~OQ-P7-3~~ **RESOLVED** | P7 | Siapa bisa ganti email? | **RESOLVED (PM 2026-11-06): owner ganti email sendiri + owner dapat ganti email member.** | — closed |
| ~~OQ-P7-4~~ **RESOLVED** | P7 | Owner ganti email member: konfirmasi dua arah (email lama + baru) tetap berlaku? | **RESOLVED (PM 2026-11-09): YA** — konfirmasi email LAMA member + email BARU | ~~Ya~~ closed |
| ~~OQ-P7-5~~ **RESOLVED** | P7 | Member self-service email change (member ganti email sendiri)? | **RESOLVED (PM 2026-11-09): TIDAK** — email change owner-only (konsisten OQ-P7-3); baru diputuskan, bukan restorasi | ~~Ya~~ closed |
| OQ-P8-1 | P8 | Kontrak OAuth Lincah | **OPEN — NOT CONFIRMED (PM 2026-11-06).** Owner: tim Lincah. P8 belum bisa di-freeze | YA (blocker P8) |
| ~~OQ-1 / OQ-2~~ **RESOLVED** | P1 | Refresh token lifetime | **PM 2026-11-09: 24h** (`backend/.env.example:38`); `'7d'` = fallback kode saja | — closed |
| ~~OQ-6~~ **RESOLVED** | P5 | Route subscription | **PM 2026-11-09: `/settings/subscriptions/*`**; `/subscription` di PRD = defect, dikoreksi | — closed |
| ~~OQ-S2-1~~ **RESOLVED** | S2 | Siapa provision Custom | **PM 2026-11-09: SUPER_ADMIN only** — tidak ada role Sales | — closed |
| ~~OQ-S6-5~~ detail **RESOLVED** | S6 | Voucher vs arrears | **PM 2026-11-09:** voucher TIDAK PERNAH mengurangi arrears; cap base line Rp 0 saja | — closed |
| ~~OQ-P1-9~~ **RESOLVED** | P1 | Prioritas P1-N3 | **PM 2026-11-09: P0** (override §9 P2); GOV-1 tetap gating | — closed |
| ~~OQ-R1~~ **RESOLVED** | P5/S3 | Rollout member tenant `suspended` existing | **PM 2026-11-09: RI-4 governs** — no forced logout saat rilis | — closed |
| ~~OQ-12 / OQ-16~~ **RESOLVED** | P1 | Re-login massal + sequencing rilis | **PM 2026-11-09:** diterima; P1 rilis TERPISAH dari gating (RI-6) | — closed |
| ~~OQ-S5-2 / OQ-A4~~ **RESOLVED** | S5 | Over-quota pasca-migrasi | **PM 2026-11-09:** grace 14 hari, H-3/H-0, block = `suspended`/D-P5-1; manual invoice SUPER_ADMIN + audit; ikut invoice baru; voucher tidak mengurangi | — closed |
| OQ-R2 / OQ-R3 / OQ-R4 · OQ-S4-2 · OQ-S5-1 · OQ-S2-2 · F-2 / F-4 | S/rollout | Rollout ops, code tracing, feature-flag list, vendor APIBayar | **OPEN** (tidak diubah sync 2026-11-09) | lihat sub-PRD |
| ~~OQ-NEW-A13~~ **RESOLVED** (= A-13, S1 OQ-10); A-13 follow-up **RESOLVED (PM 2026-11-09)** | S1 (subscription, lintas-suite) | Definisi "unique visitor" MUV: dedup per platform/channel/identity? | **LOCKED Rule A (PM 2026-11-06), granularitas DIPERBARUI (PM 2026-11-09):** distinct inbound sender **PER PLATFORM** (key = `platformId`, ObjectId ref koleksi `Platform` di-resolve dari `channel.platform`); dedup hanya dalam satu platform; per-platform dijumlah lintas platform; satu orang pakai N platform = N; **satu orang di 2 akun WhatsApp tenant sama = 1** (berbagi satu Platform). MENURUNKAN billed MUV vs per-channel 2026-11-06 (diterima PM). Identity key = `sender.referenceId`. TRD §6.7.1b | ~~Ya~~ closed |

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
