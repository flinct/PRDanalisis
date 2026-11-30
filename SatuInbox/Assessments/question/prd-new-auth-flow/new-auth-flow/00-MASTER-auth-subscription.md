# 00 — MASTER Index: Auth & Subscription New Flow

> **Artifact Type:** Master index (payung tertinggi suite auth + subscription) + referensi lintas-task/fase  
> **Owner:** PM: Dany Christian | **Eng Lead:** Naftal Yunior  
> **Path:** `PRD/Auth/new-auth-flow/00-MASTER-auth-subscription.md`  
> **Version:** `v0.9` | **Tanggal:** 2026-11-09 | **Status:** Draft (PRE-FREEZE)  
> **Changelog:** v0.9 (2026-11-09) — Sync TRD→PRD 11 keputusan PM 2026-11-09: (1) MUV per platform (`platformId`) bukan per channel (A-13 follow-up); (2) `terminated` DIHAPUS final — suspended final (dipertegas); (3) route `/settings/subscriptions/*` (OQ-6); (4) OQ-P7-4 RESOLVED (konfirmasi 2 arah); (5) OQ-P7-5 RESOLVED (member tidak ganti email sendiri); (6) Sales role DIHAPUS = SUPER_ADMIN only (OQ-S2-1); (7) OQ-S6-5 detail: voucher TIDAK kurangi arrears; (8) refresh 24h (OQ-1/OQ-2); (9) P1-N3 = P0 (OQ-P1-9); (10) OQ-R1/RI-4 rollout: no forced logout; (11) OQ-S5-2/OQ-A4: over-quota grace 14h; (12) fresh start tidak hapus utang; (13) P1 rilis terpisah (OQ-12/OQ-16/RI-6). Lihat `CHANGELOG-sync-2026-11-09.md`. Status TETAP Draft (PRE-BRIEF/PRE-FREEZE). v0.8 (2026-11-06) — PM: OQ-P7-3 RESOLVED (owner ganti email sendiri + owner dapat ganti email member). Klaim "member tidak ganti email sendiri" (inferensi) DIHAPUS dari changelog, §batch 3, dan tabel OQ; member self-service email change = BELUM DIPUTUSKAN (undecided) → OQ-P7-5. v0.7 (2026-11-06) — PM FINAL OQ-22a RESOLVED: status `suspended` pada +14 hari dari jatuh tempo; ~~`terminated` pada +30 hari dari jatuh tempo~~ **[HISTORIS — `terminated` DIHAPUS oleh keputusan HUMAN 2026-11-06, dipertegas PM 2026-11-09; suspended = final, tidak ada +30]**. Menggantikan "notice only". v0.6 (2026-11-06) — PM: A-14 / OQ-NEW-A14 RESOLVED (cancel mid-term tanpa refund & kredit; upgrade mid-term prorata sisa hari periode berjalan). OQ-P7-3 RESOLVED (owner ganti email sendiri + email member; [klaim member — dikoreksi di v0.8]). v0.5 (2026-11-06) — LOCKED PM: tidak ada downgrade package, upgrade only (§5 baru; A-14 bagian downgrade CLOSED). v0.4 (2026-11-06) — PM batch 2: OQ-P4-3, OQ-P4-4, OQ-P5-2, OQ-P5-3, OQ-P6-2, OQ-P6-4, OQ-P7-3 (wording to confirm), OQ-S6-5, OQ-NEW-A2, OQ-NEW-A4, OQ-17 (= A-4), A-14 / OQ-NEW-A14 tidak diubah. v0.3 (2026-11-06) — OQ-NEW-A13 (A-13, MUV unique visitor) RESOLVED — Rule A (PM): dedup per channel, dijumlah lintas channel. v0.2 (2026-11-06) — PM answers: OQ-P3-5 LOCKED NO; OQ-P1-1 LOCKED idle 30m / absolute 8h; BC LOCKED flat Rp 100/pesan; MUV-Q LOCKED Basic MUV 300 (intended). A-13, A-14, OQ-P4-1, OQ-P8-1 tetap OPEN.  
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
- **MUV** (kuota 300/500/1000, overage Rp 300/visitor arrears, counter dedup **per PLATFORM** — `platformId`, PM 2026-11-09 A-13 follow-up — lalu dijumlah lintas platform; Rule A; 2 akun WhatsApp tenant sama = 1; MENURUNKAN billed MUV vs per-channel) · **add-on channel** Rp 300k (Basic&Pro) · **add-on akun channel** Rp 25k (semua tier) · **span-time** 1/6/12 (6→bayar 5, 12→bayar 10). Broadcast Rp 100/pesan TETAP.
- **D-P2-1:** non-custom skip approval total. **D-P5-1:** expired/suspended → hanya OWNER bisa login; MEMBER force-logout + blok login. **D-P6:** custom REPLACE paket B2C.
- **Keputusan PM 2026-11-06 (batch 2):** OQ-P4-3 LOCKED (paket sama = renewal; ganti paket = engine upgrade existing) · OQ-P4-4 LOCKED (timeout APIBayar, dengan TTL SatuInbox sebagai safety net) · OQ-P5-2 LOCKED (banner grace copy berbeda, "bayar dalam N hari") · OQ-P5-3 LOCKED (gate cache TTL 60s).
- **Keputusan PM 2026-11-06 (batch 3):**
  - **OQ-NEW-A14 / A-14 (span-time): RESOLVED.** Cancel mid-term: tidak ada refund dan tidak ada kredit untuk sisa waktu; akses berlanjut sampai akhir periode berbayar, lalu subscription tidak diperpanjang. Upgrade mid-term: prorata hanya untuk sisa hari periode berjalan (bukan periode penuh), memakai engine proration existing. Downgrade: tidak ada (LOCKED, upgrade only). **[PM 2026-11-09 residual CLOSED]:** `totalDays` untuk span 6/12 bulan = **full paid span** (12 bln → ~365 hari), bukan bulan kalender tanggal transaksi. `calculateProrata` HARUS menerima span sebagai input (saat ini di-derive dari bulan kalender — GAP, TRD §6.7.1c).
  - **OQ-P7-3: RESOLVED.** Owner dapat mengganti email owner sendiri dan email member. **OQ-P7-4: RESOLVED (PM 2026-11-09)** — konfirmasi dua arah (email LAMA member + email BARU) berlaku saat owner mengganti email member. **OQ-P7-5: RESOLVED (PM 2026-11-09)** — member TIDAK bisa ganti email sendiri; email change owner-only.
- **Keputusan HUMAN 2026-11-06 (LOCKED):** status `terminated` DIHAPUS; `suspended` = status final subscription. Grace = +14 hari dari jatuh tempo (bukan +7); suspended pada +14 hari dari jatuh tempo (grace berakhir = suspend dimulai). Reaktivasi dari suspended = subscription BARU (fresh start — owner pilih paket baru via halaman subscription), bukan renewal subscription lama; tidak ada proration/carry-over **waktu & benefit** dari subscription lama. **Klarifikasi PM 2026-11-09: "no carry-over" = waktu & benefit subscription, BUKAN tagihan. Invoice yang belum dibayar TETAP ADA dan dimasukkan ke invoice baru saat resubscribe (TRD §6.5.4).** D-P5-1 berlaku untuk suspended (owner-only login, member force-logout + blok). `past_due → active` pada pembayaran TETAP berlaku.
- **MUV unique visitor — OQ-NEW-A13 (A-13): RESOLVED — Rule A (PM 2026-11-06); granularitas DIPERBARUI PM 2026-11-09 (A-13 follow-up):**
  - MUV billing = distinct inbound senders **PER PLATFORM** (key = `platformId`, ObjectId ref koleksi `Platform`, di-resolve dari `channel.platform`), summed across platforms.
  - One person on N platforms counts as N. One person on two WhatsApp accounts of the same tenant counts as **ONE** (both accounts share one Platform).
  - Dedup applies only within a single platform.
  - **LOWERS billed MUV vs the per-channel rule of 2026-11-06 (revenue impact accepted by PM).**
  - Identity key = sender.referenceId on the message collection. Each platform has a different unique id; do not invent another field. TRD §6.7.1b.

> Detail money path: `subscribtion-new/PRD-subscription-redesign.md` §6.1 + Change Intake Brief `Assessments/audit/subscription/subscription-muv-addon-spantime-change-intake-brief.md`.

---

## 5. OPEN blocker lintas-suite

| ID | Item | Status |
|---|---|---|
| ~~A-13~~ (OQ-NEW-A13) + follow-up | Definisi "unique visitor" MUV — Rule A (lihat §4) | **RESOLVED — Rule A (PM 2026-11-06); granularitas per PLATFORM (`platformId`) PM 2026-11-09** |
| **LOCKED (PM 2026-11-06)** — tidak ada downgrade package; upgrade only | Semua downgrade path dihapus dari suite (customer self-serve, SuperAdmin timing A-10/FR-308/EC-003, status downgrade_scheduled, R4-3). Guard LOWER_PACKAGE_NOT_ALLOWED (S1 FR-110, AC-7) tetap: setiap pengurangan paket ditolak. | **LOCKED** |
| ~~A-14~~ (OQ-NEW-A14) + residual | Span-time prepay: upgrade/cancel di tengah komitmen 6/12 bln. | **RESOLVED (PM 2026-11-06)** — cancel mid-term: tanpa refund & tanpa kredit; akses sampai akhir periode berbayar, lalu tidak diperpanjang. Upgrade mid-term: prorata hanya sisa hari periode berjalan (engine proration existing). Downgrade: tidak ada (LOCKED). **[PM 2026-11-09 residual CLOSED]:** `totalDays` untuk span 6/12 bulan = **full paid span** (12 bln → ~365 hari), bukan bulan kalender tanggal transaksi. `calculateProrata` HARUS menerima span sebagai input (saat ini di-derive dari bulan kalender — GAP, TRD §6.7.1c). |
| ~~BC~~ (OQ-NEW-BC) | Broadcast: flat Rp 100/pesan vs kuota+overage? | **RESOLVED — LOCKED flat Rp 100/pesan (PM 2026-11-06)** |
| ~~MUV-Q~~ (OQ-NEW-MUVQ) | Kuota MUV Basic(300)=free(300) — recheck? | **RESOLVED — LOCKED intended, tetap 300 (PM 2026-11-06)** |
| ~~OQ-P3-5~~ | Tenant never-subscribed boleh invite member sebelum bayar? | **RESOLVED — LOCKED NO: invite butuh subscription ACTIVE (PM 2026-11-06)** |
| ~~OQ-P1-1~~ | Idle/absolute session timeout | **RESOLVED — LOCKED idle 30m, absolute 8h (PM 2026-11-06)** |
| OQ-P4-1 | APIBayar inquiry endpoint | OPEN — owner: vendor APIBayar (NOT CONFIRMED). **Fallback locked, vendor unconfirmed** (PM 2026-11-06): pending pakai TTL expiry (P4-N3) |
| ~~OQ-P4-3~~ | Ganti paket saat expired = proration atau fresh? | **RESOLVED — LOCKED: paket sama = renewal; ganti paket = engine upgrade existing (PM 2026-11-06)** |
| ~~OQ-P4-4~~ | Batas waktu pending: APIBayar atau TTL sendiri? | **RESOLVED — LOCKED: timeout APIBayar + TTL SatuInbox safety net (PM 2026-11-06)** |
| ~~OQ-P5-2~~ | Banner grace berbeda? | **RESOLVED — LOCKED: copy beda, "bayar dalam N hari" (PM 2026-11-06)** |
| ~~OQ-P5-3~~ | Gate cache TTL | **RESOLVED — LOCKED: 60 detik + refresh event (PM 2026-11-06)** |
| ~~OQ-P6-2~~ | Batas KYB manual → semi-otomatis | **RESOLVED — LOCKED: manual sampai ada kebutuhan; trigger masih undefined (PM 2026-11-06)** |
| ~~OQ-P6-4~~ | Custom package harga/quota input | **RESOLVED — LOCKED: Superadmin/system UI, input manual (PM 2026-11-06)** |
| ~~OQ-P7-3~~ | Siapa bisa ganti email | **RESOLVED (PM 2026-11-06): owner ganti email sendiri + owner dapat ganti email member.** |
| ~~OQ-P7-4~~ **RESOLVED** | Owner ganti email member: konfirmasi dua arah (email lama + baru) tetap berlaku? | **RESOLVED (PM 2026-11-09): YA** — konfirmasi dari email LAMA member + email BARU, sama seperti owner ganti email sendiri. |
| ~~OQ-P7-5~~ **RESOLVED** | Member self-service email change (member ganti email sendiri)? | **RESOLVED (PM 2026-11-09): TIDAK** — member tidak bisa ganti email sendiri; email change owner-only (konsisten OQ-P7-3). _Catatan: edit v0.8 pernah menghapus klaim ini sebagai inferensi tak bersumber; kini keputusan PM baru — dicatat sebagai baru diputuskan, bukan restorasi._ |
| ~~OQ-S6-5~~ | Urutan assembly invoice | **RESOLVED — LOCKED: referral credit → carried arrears → voucher → PPN → grand-total guard; voucher cap base Rp 0 (PM 2026-11-06). Detail (PM 2026-11-09): voucher TIDAK PERNAH mengurangi arrears — arrears dibayar penuh.** |
| ~~OQ-NEW-A2~~ | Max member semua tier | **RESOLVED — LOCKED as written: 100 semua tier (PM 2026-11-06)** |
| ~~OQ-NEW-A4~~ | Channel awal semua tier | **RESOLVED — LOCKED as written: WA Web + 1 semua tier (PM 2026-11-06)** |
| ~~OQ-17~~ (= A-4) | Kebijakan migrasi ganti total | **RESOLVED — LOCKED remap + grandfather (PM 2026-11-06); tag ASSUMED dihapus** |
| OQ-22a | Dunning +14 offset (S3) | **RESOLVED — PM 2026-11-06 (keputusan final, SUPERSEDED by human decision 2026-11-06):** `suspended` pada +14 hari dari jatuh tempo = status FINAL. `terminated` DIHAPUS. Grace = +14 hari dari jatuh tempo (fitur aktif selama grace). Reaktivasi dari suspended = subscription baru (fresh start — tidak menghapus invoice belum dibayar, PM 2026-11-09). FR-302 & state diagram S3 sudah diselaraskan. |
| OQ-P8-1 | Kontrak OAuth Lincah | **OPEN — NOT CONFIRMED (PM 2026-11-06).** Owner: tim Lincah. P8 belum bisa di-freeze |
| ~~OQ-1 / OQ-2~~ | Refresh token lifetime | **RESOLVED (PM 2026-11-09): 24h** (`backend/.env.example:38`); `'7d'` = fallback kode saja. Lihat P1 R1-2 |
| ~~OQ-6~~ | Route subscription | **RESOLVED (PM 2026-11-09): `/settings/subscriptions/*`** (route kode existing); `/subscription` di PRD = defect, dikoreksi |
| ~~OQ-S2-1~~ | Siapa provision Custom | **RESOLVED (PM 2026-11-09): SUPER_ADMIN only** — tidak ada role Sales (S2 FR-207) |
| ~~OQ-P1-9~~ | Prioritas P1-N3 (`expiresAt` unit bug) | **RESOLVED (PM 2026-11-09): P0** (override P1 §9 P2). Prioritas = urutan; GOV-1 tetap gating |
| ~~OQ-R1~~ | Rollout member tenant `suspended` existing | **RESOLVED (PM 2026-11-09): RI-4 governs** — no forced logout saat rilis; owner-only berlaku pada perubahan status berikutnya |
| ~~OQ-12 / OQ-16~~ | Re-login massal P1 + sequencing rilis | **RESOLVED (PM 2026-11-09):** re-login sekali diterima; P1 ship di rilis TERPISAH dari subscription gating (RI-6) |
| ~~OQ-S5-2 / OQ-A4~~ | Over-quota pasca-migrasi | **RESOLVED (PM 2026-11-09):** grace 14 hari, H-3/H-0, block = `suspended`/D-P5-1; manual invoice (SUPER_ADMIN, audit record); ikut invoice baru saat resubscribe; voucher tidak mengurangi (S5) |
| OQ-R2 / OQ-R3 / OQ-R4 · OQ-S4-2 · OQ-S5-1 · OQ-S2-2 · F-2 / F-4 | Rollout ops, code tracing, feature-flag list, vendor APIBayar | **OPEN** (tidak diubah sync 2026-11-09) |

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
