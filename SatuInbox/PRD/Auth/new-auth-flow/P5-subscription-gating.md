# PRD Lite — P5 Subscription Lifecycle Gating

> **PRD Mode:** Lite | **Phase:** P5 dari 7
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/P5-subscription-gating.md`
> **Version:** `v0.3` (Draft — PRE-FREEZE) | **Previous:** v0.2
> **Perubahan v0.2 (2026-11-19, PM):** grace **14 hari** (menggantikan 10); banner masa tenggang (OQ-P5-2 closed); pasca-grace owner login tapi **dipaksa ke pilih/perpanjang paket** (P5-N13/N14). Brief `v1.3`.
> **Perubahan v0.3 (2026-11-25, PM):** banner H-10 (P5-N6) + masa tenggang (P5-N13) dikunci **global + non-dismissible** — tampil di semua halaman workspace termasuk Langganan/Billing, tanpa tombol close. Konsolidasi perilaku banner: `banner-subscription-expiry.md`.
> **Source:** `auth-subscription-new-flow-phase-review.md` §6, §15 (15.1-15.8) · `auth-subscription-impact-blast-radius.md` §1 P5, §6.1, §6.2
> **Sumber kanonik lifecycle/status:** `subscribtion-new/PRD-subscription-redesign.md` §13 state machine + S3 (FR-301..307) — P5 gating **mengonsumsi** status subscription (active/past_due/suspended/expired) & route-lock dari sana; FR-303 PRD subscription secara eksplisit "align P5 route-lock".
> **Evidence base:** BE `v2.7.0` `3e2d9bc1`; FE `data-cy`
> **Tanggal:** 2026-10-29 | **Status:** Draft

---

## ⚠️ Governance Notice
**PRE-BRIEF bypass** (user 2026-10-29). Wajib Gate A + freeze sebelum implementasi.

---

## 0. Ringkasan

P5 = **gating berdasarkan status subscription** saat user login/pakai app. BE (grace→expiry→event) sudah mature; **FE routing gating nol**. Keputusan user: expired = **route-locked, login ulang TETAP BISA**, tidak ada yang lolos ke app.

**Konflik as-built kritis:** expired saat ini `deactivateAuthByUserId` → **blokir login** (`AUTH_DISABLED`). Harus diubah.

**Temuan impact:** gating FE saja TIDAK cukup — API-key (11 open-controller) + **WebSocket** juga bocor.

### Status code-verification (2026-10-29) — semua net-new confirmed
| Req | Status kode | Verdict |
|---|---|---|
| P5-N1 proxy subscription redirect | `firstRedirect` chain (`proxy.ts:458-485`) = auth+onboarding+root, **NO handleSubscription** | net-new |
| P5-N2 JWT subscription claim | `jwt-token.service.ts:87` punya `companyId`, **NO subscription field** | net-new (infra claim ADA, tinggal tambah) |
| P5-N3 expired-no-deactivate | konflik pinpoint `app.controller.ts:704` → `deactivateAuthByUserId` (`:360` isActive=false) | fix 1 baris |
| P5-N5 member lockout | `deactivateOrganizationMembers` (`member.service.ts:1373`) bulk-deactivate SEMUA member + emit per-user | **2-titik + OQ-P5-5** |
| P5-N8 ApiKeyGuard | `api-key.guard.ts` cuma `validateApiToken`+cache, **0 subscription check** | net-new |
| P5-N10 WS socket-disconnect | WS tak punya consumer invalidation; infra room ADA | net-new (shared P1-N11) |

**Readiness P5:** semua requirement code-grounded. **OQ-P5-5 RESOLVED → D-P5-1 (§12.5):** saat expired, hanya OWNER bisa login (force /subscription), MEMBER force-logout + blok login. Butuh komponen baru `reactivateOrganizationMembers`. Semua OQ blocking P5 tertutup.

---

## 1. Tujuan & Non-Tujuan

### 1.1 Tujuan
1. Expired → user **tetap bisa login**, tapi **force ke /subscription**; nol route lolos.
2. Banner pre-expiry H-10 (fitur tetap buka).
3. Lepas `isActive=false` **khusus** jalur subscription-expired (3 jalur lain tetap blokir login).
4. Tutup bocor gating via **API-key + WebSocket** saat tenant expired.
5. Zero-perf: status subscription via JWT claim + cache (bukan fetch per-request).

### 1.2 Non-Tujuan
- **Grace semantics berubah (v0.2):** durasi 10 → **14 hari** (config). Semantik tetap: grace = ACTIVE = buka. Status enum tidak berubah.
- Tidak mengubah definisi status enum.
- Tidak menyentuh billing (P4).

---

## 2. Requirement

### 2.1 As-Built DIPERTAHANKAN (protected)

| # | Perilaku | Bukti |
|---|---|---|
| R5-1 | Grace = subscription **tetap ACTIVE** (buka); EXPIRED hanya setelah grace + unpaid. **As-built BE: 10 hari**; **target PRD v0.2: 14 hari** → ubah `SUBSCRIPTION_GRACE_PERIOD_DAYS` + `SUBSCRIPTION_EXPIRY.GRACE_PERIOD_DAYS` | `subscription.constant.ts:70,103`, `subscription-expiry.processor.ts:95-109` |
| R5-2 | `SessionInvalidationReasonEnum.SUBSCRIPTION_EXPIRED` + FE toast | `enums/index.ts` |
| R5-3 | Status enum ACTIVE/INACTIVE/CANCELLED/EXPIRED/PENDING | `subscription.constant.ts` |
| R5-4 | Reminder schedule pre-expiry (basis banner H-10) | `REMINDER_DEFAULTS`, reminder processors |
| R5-5 | **3 jalur lain `deactivateAuthByUserId`** (MEMBER_DELETED `:635`, admin `:742`+`:588`, self `:629`) **tetap blokir login** | `app.controller.ts`, `auth.controller.ts` |

### 2.2 Requirement BARU

| ID | Requirement | Prioritas | Acceptance |
|---|---|---|---|
| **P5-N1 (G5-a)** | **`handleSubscriptionRedirect` di `proxy.ts`** — subscription tidak ACTIVE → force semua route ke `/subscription` (kecuali `/subscription`, logout). **Nol route lolos.** | **P1** | Semua route ter-gate; hanya /subscription + logout |
| **P5-N2 (G5-b)** | **Subscription state ke JWT claim** (status + endDate + plan) — refresh event-driven, BUKAN fetch per-request | **P1** | FE tahu status tanpa round-trip tambahan |
| **P5-N3 (G5-e/X3)** | **Expired: gate per-userId (owner vs member)** — **REVISI per D-P5-1 (§12.5):** bukan hapus `deactivateAuthByUserId` total. **Owner** (`company.owner.userId`) DILEWATI → `auth.isActive` tetap true → bisa login → force /subscription. **Member non-owner** tetap di-`deactivateAuthByUserId` (`app.service.ts:360`) → force-logout + blok login. Handler `:704` + `deactivateOrganizationMembers` (`:1373`) tambah exclude owner. **3 jalur lain** (MEMBER_DELETED/admin/self) tak berubah. | **P1** | Owner expired → login → /subscription; member expired → force-logout + tak bisa login |
| **P5-N4 (G5-f)** | Pertahankan `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` (user tahu kenapa) — berlaku owner (sesi lama) + member (force-logout) | P1 | User dapat toast alasan |
| **P5-N5 (G5-g)** | **Member non-owner DI-deactivate saat expired (D-P5-1)** — hanya owner yang tetap aktif. **Butuh `reactivateOrganizationMembers` (komponen BARU)** untuk reaktivasi member non-owner saat subscription ACTIVE lagi (lihat §12.5/12.6). Tanpa reactivate, member hilang permanen setelah tenant bayar. | **P1** | Member non-owner: expired→logout, subscription pulih→reaktivasi otomatis |
| **P5-N6 (G2)** | **Banner pre-expiry H-10** di FE (fitur tetap buka). **GLOBAL + non-dismissible** (PM 2026-11-25): tampil di semua halaman workspace termasuk Langganan/Billing, tanpa tombol close, persist s/d bayar | P2 | Banner muncul ≤10 hari sebelum endDate; konsisten di semua halaman |
| **P5-N7 (G6)** | Gate **"never-subscribed"** → force /subscription dgn copy berbeda dari expired. **KRUSIAL untuk D-P2-1:** non-custom skip approval → langsung `APPROVED` tanpa subscribe → **gate ini satu-satunya yang menahan mereka masuk app**. Ini jalur utama SEMUA registrasi baru non-custom, bukan edge case. | **P1** (naik dari P3) | User baru belum pernah bayar → /subscription; tanpa gate ini, non-custom APPROVED bebas masuk app tanpa bayar |
| **P5-N8 (G5-h/X2)** | **Subscription check di `ApiKeyGuard`** — tolak/degrade bila tenant tidak ACTIVE. Berlaku 11 open-controller. | **HIGH** | API-key tenant expired → ditolak |
| **P5-N9 (§6.1)** | **Subscription check di `WsAuthGuard` API_KEY path** | **HIGH** | WS connect via API-key tenant expired → ditolak |
| **P5-N10 (§6.1)** | **Socket-disconnect-on-invalidation** — saat SUBSCRIPTION_EXPIRED/force-logout → tutup socket aktif user tsb. **= SHARED dgn P1-N11** (bangun sekali, konsumsi 4 event). **CODE-VERIFIED:** WS tak punya consumer invalidation (`apps/api-gateway/src/websocket`); infra room ada (`auth.service.ts:172` join `PREFIX_USER+userId`) → tambah consumer `server.in(PREFIX_USER+userId).disconnectSockets(true)`. | **HIGH** | User expired/force-logout → socket langsung putus |
| **P5-N11 (§6.2)** | **Reminder/comeback copy align** dgn semantik expired baru (user di-remind tapi masih bisa login) | MED | Copy konsisten |
| **P5-N12 (G5-j)** | Zero-perf: cek subscription di guard via **cache** (pola `SESSION:`/`USER:`), bukan DB hit per request | P1 | Tidak ada latency tambahan terukur |
| **P5-N13 (OQ-P5-2)** | **Banner masa tenggang** — `endDate < now ≤ endDate + 14 hari`: app normal + banner varian **peringatan keras**: "Paket [X] sudah berakhir — masa tenggang tersisa N hari" + "Bayar sebelum [tanggal] agar akses fitur tidak terkunci." + CTA **Perpanjang paket**. Tampil **GLOBAL di semua halaman workspace termasuk Langganan/Billing** (PM 2026-11-25, konsisten), **non-dismissible** (tanpa tombol close). Hari ke-0 (`endDate`) = banner H-10 ("berakhir hari ini"), bukan grace. | P1 | Banner muncul tepat di `endDate+1`; hilang setelah bayar |
| **P5-N14 (PM 2026-11-19)** | **Pasca-grace: login tetap bisa, dipaksa ke pilih/perpanjang paket.** Grace habis → EXPIRED → owner login **berhasil**, FE force ke halaman `/subscription` mode terkunci (banner "Masa tenggang berakhir", CTA **Perpanjang paket** + **Pilih paket**); route lain diblok. Berlaku juga untuk **sesi yang sedang berjalan** (claim refresh event-driven, P5-N2) — navigasi/request berikutnya terkunci. Bayar → ACTIVE → akses penuh. Member non-owner tetap D-P5-1. | **P1** | Login owner 14+ hari lewat → halaman paket; tidak ada route lolos; bayar → Conversation |

---

## 3. Flow (state)

### 3.1 Gating per-login (target)

```mermaid
flowchart TD
    A["Login sukses"] --> B{"Subscription state?"}
    B -->|"none / never subscribed"| C["Force /subscription — copy 'belum ada paket'"]
    B -->|"ACTIVE, endDate - now > 10d"| D["App normal"]
    B -->|"ACTIVE, endDate - now ≤ 10d"| E["App normal + banner H-10"]
    B -->|"ACTIVE, endDate lewat ≤ 14d (GRACE)"| E2["App normal + banner masa tenggang (P5-N13)"]
    B -->|"EXPIRED (post-grace)"| F{"Owner atau Member?"}
    F -->|"Owner (company.owner.userId)"| G["Bisa login → Force /subscription (SEMUA route diblok)"]
    F -->|"Member (non-owner)"| H["Force-logout + blok login (auth.isActive=false)"]
    G --> I["Owner bayar (P4) → ACTIVE → reactivateOrganizationMembers → member balik"]
    C --> I
    H -.->|"subscription pulih"| I
```

### 3.2 Enforcement berlapis (nol kebocoran)

```mermaid
flowchart LR
    U["User / Klien"] --> A["FE proxy.ts<br/>P5-N1"]
    U --> B["REST JWT<br/>session+jwt.strategy"]
    U --> C["REST API-key<br/>ApiKeyGuard — P5-N8"]
    U --> D["WebSocket<br/>WsAuthGuard — P5-N9"]
    A --> E["Tidak ACTIVE → /subscription"]
    C --> F["Tidak ACTIVE → tolak"]
    D --> G["Tidak ACTIVE → tolak socket"]
    H["Invalidasi (expired/force-logout)"] --> I["Socket-disconnect — P5-N10"]
```

---

## 4. Data & Validation

- **JWT claim baru:** `subscriptionStatus`, `subscriptionEndDate`, `plan` (masuk `session.schema` + `authOption.ts`).
- **Cache:** key subscription per company (TTL pendek) untuk guard API-key/WS.
- Tidak ada schema baru; hanya penambahan claim + cache key.
- **Risiko staleness:** claim basi → refresh event-driven (`COMPANY_APPROVE`/`USER_DEACTIVATED` pola existing) + revalidate di entry `/subscription`.

---

## 5. Permission / RBAC

- Tidak ada permission baru.
- `/subscription` route tetap butuh `SettingPermission.MANAGE_SUBSCRIPTION` (existing).
- **Owner-ceiling tidak berubah** (P3), tapi API-key path tunduk keduanya (P5-N8 + P3 ceiling).

---

## 6. Dependency

### 6.1 Dependency IN
| Item | Kenapa | Status |
|---|---|---|
| **P2 (X1 non-custom self-serve)** | gating via subscription (bukan approval) untuk non-custom | Belum |
| **Lifecycle & status subscription** | gating baca status (active/past_due/suspended/expired) dari state machine kanonik | `subscribtion-new/PRD-subscription-redesign.md` §13 + S3 — **sumber kanonik** |
| **P4 Subscribe** | user harus bisa bayar dari /subscription | Belum |
| **JWT claim infrastructure** | pola event refresh existing | ✅ ADA (reuse) |
| **X3 4-jalur split** | P5-N3 patch harus presisi, jangan rusak 3 jalur lain — **bareng P1-N7** | Belum |

### 6.2 Dependency OUT
| Phase | Ketergantungan |
|---|---|
| P6 Custom | custom package aktif → gating lepas |
| P4 | setelah bayar → gating clear |
| P3 | member ikut gating tenant |

### 6.3 Cross-cutting (HIGHEST)
- **`proxy.ts`** = 11 handler, dipakai SEMUA route.
- **`OnboardingStatusEnum`/session/JWT** shape dipakai semua auth.
- **ApiKeyGuard** = 11 open-controller.
- **WsAuthGuard** = conversation/ticket live gateway.
- **`deactivateAuthByUserId`** = 3 call-site / 4 jalur.

---

## 7. Impact Area (ringkas — impact doc §1 P5, §6.1)

| Dimensi | Nilai |
|---|---|
| Service | api-gateway (proxy, jwt.strategy, ApiKeyGuard, WsAuthGuard), auth-service (expired handler), payment-service (subscription state) |
| Shared behavior | **YA — semuanya** (proxy/JWT/session/key/WS) |
| Data/migration | JWT claim baru (session shape) |
| API/queue/socket | webhook→event→invalidation; **socket disconnect**; reminder queue |
| RBAC | tidak berubah (tapi interaksi P3 ceiling di API-key) |
| Regression | SEMUA route; login; force-logout; API-key clients; widget; WS |
| Cross-phase | P2 (gating basis), P4 (bayar), P6 (custom), P1 (X3 bareng) |

**Verdict impact: HIGH-RIPPLE (TERTINGGI dari 7 phase).**

---

## 8. Acceptance Criteria

1. Expired → login ulang **BERHASIL**; semua route force /subscription; tidak ada yang lolos.
2. ACTIVE >10 hari → app normal.
3. ACTIVE ≤10 hari → app normal + banner H-10.
4. Never-subscribed → /subscription, copy beda.
5. **API-key** tenant expired → ditolak (11 open-controller).
6. **WS** connect API-key tenant expired → ditolak.
7. User expired/force-logout → **socket aktif langsung putus**.
8. Member tenant expired → tetap bisa login, ter-gate.
9. MEMBER_DELETED/admin-deactivate/self-deactivate → **tetap** blokir login (tidak ikut dilepas).
10. Tidak ada latency tambahan terukur (zero-perf: cache/claim).
11. Lewat `endDate` 1..14 hari → ACTIVE, app normal + banner masa tenggang; lewat 13 hari masih buka; lewat 14 hari → terkunci (P5-N13).
12. Grace habis → owner login **berhasil**, dipaksa ke pilih/perpanjang paket; Conversation/Langganan/semua route terkunci (P5-N14).
13. User yang sedang di Conversation saat grace habis → navigasi berikutnya dipaksa ke pilih/perpanjang paket (P5-N14).

---

## 9. Open Questions

| ID | Pertanyaan | Default |
|---|---|---|
| **OQ-P5-1 (G-3)** | Expired = route-locked (locked user 2026-10-29) — konfirmasi copy & titik gate | Route-locked, login boleh |
| ~~OQ-P5-2 (G-4)~~ **RESOLVED v0.2** | Saat grace: banner beda? | **LOCKED (PM 2026-11-19): ya — banner masa tenggang "tersisa N hari" + batas tanggal bayar** (P5-N13). Grace = 14 hari. |
| OQ-P5-3 (G-6) | Zero-perf: claim cache TTL berapa? | 60 detik + refresh event |
| OQ-P5-4 | Apakah widget/embed publik juga perlu gating? | Ya — via license-key path (P5-N9) |
| ~~OQ-P5-5~~ **RESOLVED → D-P5-1** | Saat expired, member non-owner diapakan? | **LOCKED (PM 2026-10-29): hanya OWNER bisa login (force /subscription); MEMBER force-logout + blok login.** Butuh `reactivateOrganizationMembers` baru. Lihat §12.5. |

---

## 10. Out of Scope
Status enum change, dunning/collection automation baru. _(Grace period change **masuk scope** sejak v0.2 — 10→14 hari, P5-N13/N14.)_

---

## 11. Traceability

| Requirement | Sumber |
|---|---|
| P5-N1..N5 | §15.3 G5-a..g, §15.7 G-3 locked |
| P5-N6/N7 | G-2 / G-6 |
| P5-N8 | X2 (§15.8) |
| P5-N9/N10 | impact §6.1 (WS) |
| P5-N11 | impact §6.2 (notification) |
| P5-N12 | R1/R3 zero-perf |
| P5-N13 | PM 2026-11-19 (Brief v1.3) — banner masa tenggang, OQ-P5-2 closed |
| P5-N14 | PM 2026-11-19 (Brief v1.3) — pasca-grace login + force pilih/perpanjang |

---

## 12. Jabaran OQ-P5-5 — `member.isActive` saat expired (code-grounded)

### 12.1 Masalah inti
Flow expired saat ini (code-verified): `deactivateOrganizationMembers` (`member.service.ts:1373`) **bulk-set `member.isActive=false`** untuk SEMUA member + emit `SUBSCRIPTION_EXPIRED` per-user → handler auth disable `auth.isActive`. Keputusan PM baru (expired tetap bisa login) sudah menangani `auth.isActive` (P5-N3). **Tersisa: apa yang terjadi pada `member.isActive`?**

### 12.2 Dua gate TERPISAH (temuan kunci)
| Gate | Field | Dipakai untuk | Lokasi |
|---|---|---|---|
| **Login** | `auth.isActive` | boleh login atau tidak | `local.strategy.ts:227` (`if (!auth.isActive) reject`) |
| **Operasional** | `member.isActive` | muncul di list, bisa di-assign conversation/ticket, masuk pool agent | ~10 `$match {isActive:true}` — `member.repository.ts:111/223/390/586/644` dll |

**Login TIDAK bergantung `member.isActive`.** Jadi menonaktifkan member tidak memblok login — tapi **menyembunyikan member dari operasional** (hilang dari list, tak bisa di-assign).

### 12.3 Risiko bila `member.isActive=false` dibiarkan (status quo)
- **Tidak ada `reactivateOrganizationMembers`** (grep kosong) → saat tenant bayar lagi, member **tidak otomatis balik aktif**.
- Konsekuensi: tenant expired → bayar → owner masuk app, tapi **semua member hilang dari list** (`:111` filter `isActive:true`) sampai di-reactivate manual (yang endpoint-nya pun belum ada). **Regресi operasional serius.**

### 12.4 Tiga opsi (butuh keputusan PM)

| Opsi | Mekanik | Plus | Minus |
|---|---|---|---|
| **A — Jangan set false (rekomendasi)** | Hapus/skip `bulkDeactivateByIds` saat expired; gating murni via subscription (P5-N1 proxy). `member.isActive` tetap true. | Tak ada member hilang; tak perlu reactivate; gating tunggal (subscription) | `member.isActive` tak lagi mencerminkan status bayar (tapi memang bukan tujuannya) |
| **B — Set false + bangun reactivate** | Pertahankan bulk-deactivate; **tambah `reactivateOrganizationMembers`** dipicu saat subscription ACTIVE lagi | `member.isActive` konsisten dgn status bayar | Butuh komponen baru (reactivate) + rawan race (sebagian member gagal reactivate) + 2 gate tumpang-tindih |
| **C — Status quo (tolak)** | Biarkan set false, tanpa reactivate | — | **Bug**: member hilang permanen setelah expired. Tidak boleh. |

### 12.5 KEPUTUSAN PM (LOCKED 2026-10-29) — D-P5-1

**Saat expired: HANYA OWNER yang bisa login (force /subscription). SEMUA MEMBER di-force-logout + tidak bisa login** sampai tenant aktif lagi.

Rasional: hanya owner yang bisa membayar; member tak perlu akses sampai subscription pulih.

**Mekanik implementasi (code-grounded):**
- **Identifikasi owner:** `company.owner.userId` (`company.schema.ts`). **CATATAN PENTING:** owner member dibuat dgn role **ADMIN**, bukan role `OWNER` (enum `RoleTypeEnum` = AGENT/ADMIN/SUPER_ADMIN saja — tak ada OWNER). Jadi **owner HARUS diidentifikasi via `company.owner.userId`, bukan role code member.**
- Di `deactivateOrganizationMembers` (`member.service.ts:1373`): **kecualikan member yang `userId === company.owner.userId`** dari `bulkDeactivateByIds` DAN dari emit `SUBSCRIPTION_EXPIRED`.
  - **Owner:** `auth.isActive` tetap true + `member.isActive` tetap true → bisa login → force /subscription (P5-N1).
  - **Member (non-owner):** tetap kena `deactivateAuthByUserId` (`auth.isActive=false`) + `deleteAllSessions` → force-logout + tak bisa login.
- **P5-N3 REVISI:** handler expired `app.controller.ts:704` TIDAK dihapus total — tetap deactivate untuk member, DILEWATI untuk owner. Jadi bukan "hapus baris", melainkan **gate per-userId (owner vs bukan)**.
- **Reactivate member saat bayar lagi:** karena member non-owner di-set `auth.isActive=false` + `member.isActive=false`, saat subscription ACTIVE lagi **BUTUH reactivate** (owner sudah aktif, bisa trigger). → **D-P5-1 mewajibkan `reactivateOrganizationMembers`** (reaktivasi auth+member non-owner saat subscription pulih). Ini komponen BARU.

### 12.6 Konsekuensi scope (akibat D-P5-1)
| Item | Dampak |
|---|---|
| Handler expired (`:704`) | gate per-userId: skip owner, proses member |
| `deactivateOrganizationMembers` (`:1373`) | exclude `company.owner.userId` dari bulk-deactivate + emit |
| **`reactivateOrganizationMembers` (BARU)** | wajib — reaktivasi member non-owner (auth.isActive + member.isActive) saat subscription ACTIVE lagi |
| Trigger reactivate | saat `SUBSCRIPTION` kembali ACTIVE (webhook Paid → activate) → emit event reactivate ke people-service |
| Owner | tak pernah di-deactivate saat expired (login + force /subscription) |
