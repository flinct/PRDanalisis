# Assessment Report: Owner-Ceiling Permission Rule (member permission ⊆ owner)

> **Assessment Type:** Change Intake (Phase 0) + Gap/Impact analysis atas aturan baru, code-verified
> **Owner:** Analyst (PM: Dany Christian) — Eng Lead: Naftal Yunior
> **Source Input:** User request (chat, 2026-10-28): semua member permission HARUS mengacu ke 1 user (owner); member tak boleh punya permission > owner; jika jumlah sama, isi HARUS identik dengan owner. Klaim user: "`isOwner` sudah ada di collection".
> **Artifact Path:** `Assessments/audit/detail-auth/owner-ceiling-permission-rule-assessment.md`
> **Version:** `v1.0` | **Previous:** none
> **Rules Applied:** `Rules/core/task-router.md`, `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Evidence base:** BE `omnichannel-satuinbox-be` (branch `v2.7.0`, commit `3e2d9bc1`) — **code-verified sesi ini**. Related: `roles-management-custom-rbac-qa-assessment.md`.
> **Tanggal:** 2026-10-28 | **Status:** Draft

---

## 0. Aturan yang diminta (restated)

1. Semua permission member **mengacu ke 1 user = owner** (owner = ceiling/batas atas).
2. Member **tidak boleh** punya permission di luar set permission owner.
3. Owner punya N permission (contoh: 15 dari 20 total) → member maks N permission, dan **setiap** permission member harus ∈ permission owner (subset).
4. Jika member punya jumlah permission **sama** dengan owner → isinya **HARUS identik** (konsekuensi logis dari subset + jumlah sama = set equal).
5. Jika owner permission berubah (tambah/kurang) → permission member **ikut menyesuaikan** (reconcile turun bila ada yang keluar dari set owner).

> Formal: untuk setiap member m, `permission(m) ⊆ permission(owner)`. Jika `|permission(m)| = |permission(owner)|` maka `permission(m) = permission(owner)`.

---

## 1. Decision Summary

**Decision Enum:** `IMPLEMENT_NEW_RULE` (aturan belum ada)
**Decision Class:** `CONDITIONAL_GO` — perlu lock definisi "owner" + strategi reconcile dulu.

**Statement:**
> **Aturan ini BELUM ada di kode (`v2.7.0`).** Lebih dari itu, **premis user salah**: `isOwner` **TIDAK ADA** di collection (0 hit di schema member & role). Konsep owner di-implement sebagai **member pertama dengan role `ADMIN`** (bukan flag, bukan role "OWNER"). Permission di-assign per-**role** (bukan per-member langsung), dan `updatePermissions` **set mentah tanpa validasi subset/ceiling apa pun**. Untuk mengimplementasi aturan, perlu: (a) definisi owner yang tegas, (b) validasi ceiling saat update permission, (c) mekanisme reconcile member saat owner berubah. Impact menyentuh RBAC inti → blast radius besar.

---

## 2. Temuan As-Built (code-verified)

| # | Temuan | Bukti | Implikasi aturan |
|---|---|---|---|
| F1 | **`isOwner` TIDAK ADA** di schema member maupun role. Premis user tidak terkonfirmasi. | `grep isOwner` = 0 hit; `member.schema.ts`, `role.schema.ts` tak punya field owner | Harus **tambah penanda owner** (flag `isOwner` atau identifikasi via role) sebelum aturan bisa jalan |
| F2 | **Tidak ada `RoleTypeEnum.OWNER`.** Enum: AGENT, ADMIN, MANAGER, SUPER_ADMIN, SUPERVISOR, TEAM_LEAD, USER | `libs/common/.../enums/index.ts:14` | "Owner" bukan role formal; perlu definisi |
| F3 | **Owner = member pertama ber-role ADMIN** (implisit). Saat company register, event `company-roles-created` meng-assign **role ADMIN ke owner member**. | `company-roles-created-event.dto.ts:37,46,67` ("ADMIN role data to be assigned to the owner member"); `auth-service/app.controller.ts:488-513` `updateOwnerAuthOnboardingStatus` | Owner teridentifikasi via **creator company / member pertama**, bukan flag. Ambigu bila ada >1 ADMIN |
| F4 | **Permission di-assign per-ROLE, bukan per-member.** `Role.permission: string[]`. Member menyimpan **salinan** `role.permission` (denormalized) + `lastSyncedAt`. | `role.schema.ts` (permission[]), `member.schema.ts` RoleInfo (permission[] + lastSyncedAt) | Aturan "member ⊆ owner" sebenarnya = "role member ⊆ role owner". Perlu putuskan: ceiling di level role atau member-effective |
| F5 | **`updatePermissions` set MENTAH, tanpa validasi ceiling/subset.** Satu-satunya cek = `contactScope` valid. | `role.service.ts:223-234` | **Tidak ada enforcement** aturan ini saat ini. Role apa pun bisa diberi permission apa pun |
| F6 | **135 permission** terdefinisi (resource:action), dikelompok per resource (Conversation, Ticket, Company, dll). | `default-permission.constant.ts` (135 konstanta) | "20 jenis permission" di contoh user = ilustrasi; real = 135. Prinsip tetap sama |
| F7 | **Denormalisasi role→member** sudah ada (`RoleInfo.lastSyncedAt`). Ada mekanisme sync role ke member. | `member.schema.ts` RoleInfo | Mekanisme propagasi "owner berubah → member ikut" bisa **menumpang** jalur sync existing, bukan dari nol |

**Kesimpulan gap:** aturan **0% terimplementasi**. Premis `isOwner` salah. Fondasi (role-based permission + sync) ada, tapi ceiling/subset + definisi owner + reconcile belum.

---

## 3. Keputusan (DI-LOCK user 2026-10-28)

| # | Keputusan | Catatan |
|---|---|---|
| **Q1** | **Flag owner ditaruh di collection `company`** (bukan member). Company menyimpan referensi owner (mis. `ownerUserId`/`ownerMemberId`), sumber tunggal "siapa owner" per tenant. | Lebih bersih dari flag per-member: 1 company = 1 owner, tak ambigu. Owner permission = permission role milik owner member yang ditunjuk company. Migrasi: backfill `company.owner*` dari `createdBy`/event `company-roles-created`. |
| **Q2** | **Pilih yang minimum impact & effort.** → Ceiling di **level ROLE**, enforcement **hanya di write-path** `updatePermissions`/create-role/assign-role. Owner permission = union permission role(s) milik owner member (realistis: owner punya 1 role ber-permission tertinggi, kemungkinan ADMIN existing). | Minimum: TIDAK bikin role "OWNER" baru, TIDAK ubah runtime guard, TIDAK per-member resolution. Cukup 1 guard di titik tulis + 1 reconcile. Reuse sync `RoleInfo` existing. |
| **Q3** | Mengikut Q1/Q2: **tidak** perlu role "OWNER" baru. Owner = member yang ditunjuk `company.owner*`; owner permission dibaca dari role member tsb. | Hindari penambahan enum role; minimum impact. |
| **Q4** | **Lihat §3.1 (trade-off sync vs async).** | Keputusan final menunggu pilihan berdasarkan plus-minus di bawah. |
| **Q5** | **SUPER_ADMIN bypass** ceiling owner. | Platform-level lintas tenant; aturan owner-ceiling hanya untuk member DALAM 1 company. Konsisten global memory (SUPER_ADMIN bypass RBAC). |
| **Q6** | **Owner tambah permission TIDAK otomatis menambah ke member.** Aturan = ceiling (batas atas) saja. "Isi harus sama" hanya berlaku saat jumlah permission member = owner (konsekuensi subset + equal count). | Dikonfirmasi user. Mirror ke bawah hanya terjadi saat owner **mengurangi** (strip member yang keluar dari set), bukan saat menambah. |

### 3.1 Q4 — Reconcile saat owner permission TURUN: Sync vs Async (plus-minus)

> Konteks: owner kurangi permission → role/member yang punya permission di luar set owner baru harus di-strip. Pertanyaan: dilakukan **langsung dalam request owner** (sync) atau **lewat job/event** (async)?

| Aspek | **Sync (langsung dalam request update owner)** | **Async (emit event → job reconcile)** |
|---|---|---|
| **Konsistensi** | ✅ Kuat — begitu owner simpan, semua member langsung patuh (tak ada window anomali) | ⚠️ Eventual — ada jeda singkat di mana member masih punya permission > owner sampai job jalan |
| **Perf / latensi request owner** | ❌ Request owner menanggung reconcile N member → bisa lambat bila member banyak (ratusan). Melanggar standing zero-perf bila berat | ✅ Request owner cepat (cuma simpan + emit); beban reconcile di luar request |
| **Zero-perf constraint (user)** | ❌ Berisiko — update permission owner jadi O(N member) di hot path tulis | ✅ Sesuai — pola event sudah dipakai (`COMPANY_APPROVE`, `USER_DEACTIVATED` via RabbitMQ) |
| **Konsistensi runtime (session aktif)** | ✅ Bisa sekalian invalidate session member terdampak dalam 1 transaksi | ✅ Tetap bisa, lewat event `SESSION_INVALIDATION` `ROLE_CHANGED` (sudah ada) |
| **Kompleksitas** | ✅ Lebih sederhana (1 alur, tanpa queue/consumer) | ⚠️ Perlu event + consumer idempotent + handling kegagalan/retry |
| **Kegagalan parsial** | ❌ Kalau reconcile gagal di tengah → owner update bisa rollback semua (atomic besar) atau inkonsisten | ✅ Job retry per-member; owner update tetap sukses; dead-letter bila gagal |
| **Skala (company besar / banyak member)** | ❌ Buruk — makin banyak member makin lambat request | ✅ Skalabel — reconcile throughput diatur worker |
| **UX owner** | ✅ Feedback instan "member sudah disesuaikan" | ⚠️ Perlu indikator "penyesuaian sedang diproses" / preview "N member terdampak" |

**Rekomendasi (minimum impact + zero-perf):** **ASYNC event-driven** — konsisten dengan arsitektur event existing (RabbitMQ) dan standing zero-perf. Mitigasi window anomali: **validasi ceiling di write-path member juga** (member tak bisa di-assign permission > owner saat itu juga), jadi anomali hanya terjadi pada member lama saat owner *menurunkan* set, dan ditutup job dalam detik. Untuk company kecil, async tetap aman; untuk besar, wajib.

> **Hybrid opsional:** strip **sinkron** untuk reconcile ringan (update dokumen role, tanpa fan-out), + **async** untuk invalidate session + re-sync `RoleInfo` denormalized ke tiap member. Tapi default lazy = full async.

---

## 4. Impact / Blast Radius (analysis-and-risk)

| Dimensi | Dampak |
|---|---|
| **Service** | `auth-service` (role CRUD, `updatePermissions`, seed), `people-service` (member RoleInfo sync), `api-gateway/roles.guard.ts` (enforcement runtime). |
| **Schema** | **Migrasi**: tambah referensi owner di collection **`company`** (`ownerUserId`/`ownerMemberId`) — per keputusan Q1. Backfill untuk SEMUA company existing dari `createdBy`/event `company-roles-created` — data migration wajib. (Member/role schema TIDAK berubah → minimum impact.) |
| **Validasi** | `role.service.updatePermissions` + create role + assign-role-to-member: tambah guard `permissions ⊆ ownerPermissions`. Owner permission dibaca dari role member yang ditunjuk `company.owner*`. Titik tunggal write-path (Q2 minimum). |
| **Reconcile** | Owner permission dikurangi → role/member non-owner dengan permission di luar set baru di-strip **async event-driven** (Q4 rekomendasi) + re-sync `RoleInfo` + `SESSION_INVALIDATION` `ROLE_CHANGED` existing. |
| **Runtime guard** | `roles.guard.ts` enforce per-request **tak berubah** (Q2). Zero-perf: ceiling dicek saat **write** saja. Runtime baca permission member seperti biasa. |
| **Denormalisasi** | `RoleInfo.permission` di member = salinan. Reconcile harus update salinan ini (jalur `lastSyncedAt`). Risiko stale bila reconcile owner tak re-sync member. |
| **Edge: SUPER_ADMIN** | Bypass ceiling (Q5). Guard harus skip bila aktor/role = SUPER_ADMIN. |
| **Edge: owner sendiri** | Owner = ceiling, tak dibatasi dirinya. Owner bisa ≤ 135 permission. |

---

## 5. Risk

| ID | Risk | Mitigasi |
|---|---|---|
| RK1 | **Lock-out massal saat reconcile owner turun** — banyak member kehilangan akses serentak | Reconcile async + notifikasi; preview "N member terdampak" sebelum owner simpan perubahan |
| RK2 | **Migrasi owner salah** (set isOwner ke member yang salah) → ceiling salah untuk company itu | Backfill pakai sumber otoritatif: `createdBy`/event `company-roles-created` (owner = pendaftar company). Verifikasi per-company. |
| RK3 | **Stale denormalized permission** di member (RoleInfo) tak ter-reconcile | Jadikan reconcile owner mentrigger re-sync `RoleInfo` (`lastSyncedAt`) — jangan update Role saja |
| RK4 | **Ambiguitas owner** (>1 ADMIN) bila tak pakai flag/role eksplisit | Q1/Q3: pilih flag `isOwner` atau role OWNER (1 per company) — hindari "ADMIN pertama" yang rapuh |
| RK5 | **Super admin platform ikut ter-ceiling** → bisa merusak akses lintas tenant | Q5: exclude SUPER_ADMIN dari aturan (scope = member dalam company) |
| RK6 | **Zero-perf** — jika ceiling dicek per-request → regresi | Cek ceiling di **write-path** saja (update permission). Runtime guard tak berubah. |

---

## 6. Rekomendasi Implementasi (lazy-first, sesuai keputusan §3)

1. **Owner marker di `company`:** tambah `ownerUserId`/`ownerMemberId` di collection company (Q1) + backfill dari `createdBy`/event company-roles-created. 1 owner per company. Member/role schema tak berubah.
2. **Guard write-path:** di `role.service` (create + `updatePermissions`) + assign-role-to-member — validasi `newPermissions ⊆ ownerPermissions` (owner permission dibaca dari role member `company.owner*`). Tolak bila melebihi. Owner exempt; SUPER_ADMIN exempt (Q5). Runtime guard tak berubah (Q2 minimum impact).
3. **Reconcile ASYNC event-driven (Q4):** owner permission berkurang → emit event → strip permission out-of-ceiling dari role/member non-owner + re-sync `RoleInfo` + invalidate session (`ROLE_CHANGED`). Menambah permission owner TIDAK propagate ke member (Q6).
4. **Migration:** backfill `company.owner*` semua company existing + one-time reconcile (strip + log member yang sudah > owner).
5. **FE:** di UI edit permission role, disable permission di luar set owner + badge "dibatasi oleh owner".

> **Skipped (ponytail):** desain detail event payload, UI permission editor, daftar 135 permission → PRD v0. Reviewer Gate A dulu.

---

## 7. Next Step (governance)

- **Q4 masih perlu pilihan final** (sync vs async) — rekomendasi kuat: **ASYNC** (§3.1). Konfirmasi PM.
- **Koreksi premis (DISAMPAIKAN):** `isOwner` BELUM ada di kode — aturan ini **implement dari nol**, bukan "aktifkan yang sudah ada". Owner marker diputuskan di collection `company`.
- Reviewer Gate A atas change intake ini → PRD v0 per `requirements.md`.
- Hubungkan ke `roles-management-custom-rbac-qa-assessment.md` (RBAC existing) bila ada tumpang tindih.
