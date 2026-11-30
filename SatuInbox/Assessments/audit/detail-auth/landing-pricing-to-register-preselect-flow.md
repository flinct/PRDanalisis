# Flow Baru: Landing Pricing CTA -> Register -> Paket Preselect (Plan-Intent Handoff)

> **Assessment Type:** Flow design (gap baru) + simulasi + security research
> **Owner:** Analyst (PM: Dany Christian) — Eng Lead: Naftal Yunior
> **Source Input:** User (chat, 2026-10-28): "user akses landing satuinbox.com -> klik paket subscription -> diarahkan ke register -> saat sampai pemilihan paket, paket tadi sudah ter-highlight & terselect. cek dulu, simulasikan."
> **Artifact Path:** `Assessments/audit/detail-auth/landing-pricing-to-register-preselect-flow.md`
> **Version:** `v1.0` | **Previous:** none
> **Scope:** Jembatan **landing pricing CTA -> register (email-first) -> step pilih paket preselect**. Terkait: `register-flow-new-design.md` (flow register email-first), `auth-flow-redesign-change-intake.md` (D1 Landing->Register, step Subscribe), subscription spec canvas pen.
> **Evidence base:** BE `omnichannel-satuinbox-be` `v2.7.0` `3e2d9bc1` (code-verified). Research: onetimesecret #4306/#4307 (plan-intent handoff + single-use consumption), Stripe pricing-table, ever-works ?plan= preselect.
> **Tanggal:** 2026-10-28 | **Status:** Draft

---

## 1. Jawaban singkat: flow ini BELUM ADA (as-built & desain)

| Cek | Hasil | Bukti |
|---|---|---|
| `RegisterDto` bawa paket pilihan? | **TIDAK** — field: fullName, email, username, phone, password. Tak ada `packageId`/`plan`/`tier`. | `register.dto.ts` (full, code-verified) |
| Register service teruskan paket? | **TIDAK** — `PACKAGE_NAME` di service = gRPC proto package, bukan subscription plan. | `app.service.ts:32-47` |
| Endpoint subscribe terima packageId? | **YA, tapi POST-login** — `createSubscription({ packageId })` butuh `@RequestContext` (user terautentikasi). | `payment.controller.ts:407-414` |
| Doc auth bahas landing bawa paket? | **TIDAK** — diagram cuma `A[Landing] --> B[Register: email only]`; preselect tak disebut. | `auth-flow-redesign-change-intake.md:77` |
| Doc subscription bahas preselect? | **TIDAK** — 0 hit landing/preselect/deep-link. | grep subscription/ |
| Canvas pen punya screen landing->preselect? | **TIDAK** — canvas pricing cards berdiri sendiri (dalam app), bukan hasil preselect dari landing. | pen subscription spec |

**Kesimpulan:** mekanisme carry paket dari landing publik -> melewati register email-first -> preselect di step pilih paket **tidak ada di mana pun**. Yang ada hanya: (a) landing -> register (tanpa paket), (b) `createSubscription(packageId)` setelah login. **Jembatan di antaranya hilang.** Ini flow baru yang perlu didesain.

---

## 2. Simulasi: apa yang terjadi SEKARANG vs yang DIHARAPKAN

### 2.1 SEKARANG (tanpa handoff) — simulasi
```
1. User di satuinbox.com/pricing, klik "Pilih Silver"
2. -> redirect ke /register (paket "Silver" HILANG; tak ada param/state)
3. User isi email -> verifikasi -> lengkapi profil -> login
4. Sampai halaman "Pilih Paket" -> SEMUA paket netral, tidak ada yang ter-highlight
5. User harus memilih ULANG Silver (padahal sudah memilih di landing)
```
**Efek:** intent hilang, friksi dobel-pilih, drop-off. (Persis masalah onetimesecret #4306: "selected plan has no user-visible effect".)

### 2.2 DIHARAPKAN (dengan plan-intent handoff)
```
1. satuinbox.com/pricing, klik "Pilih Silver"
2. -> /register?plan=silver&interval=monthly  (CTA bawa plan + interval)
3. Backend simpan PENDING PLAN INTENT (validasi via katalog paket)
4. email -> verifikasi (link bisa dibuka di browser/sesi BERBEDA) -> lengkapi profil -> login
5. Setelah auth: handoff intent -> halaman "Pilih Paket" dengan Silver SUDAH ter-highlight & terselect
6. Intent DI-CONSUME (single-use) begitu handoff sukses -> tak bisa replay
```

---

## 3. Flow target (desain) + diagram

```mermaid
flowchart TD
    A["Landing satuinbox.com/pricing"] -->|klik Pilih Silver| B["/register?plan=silver&interval=monthly"]
    B --> C["Register email-first (POST /auth/register)"]
    C --> D["Backend: validasi plan via katalog paket -> simpan pending_plan_intent (bind ke pending identity)"]
    D --> E["Verifikasi email (link, bisa browser/sesi lain)"]
    E --> F["Lengkapi profil: username/password/jenis usaha"]
    F --> G["Login / auth selesai"]
    G --> H{pending_plan_intent valid?}
    H -->|ya, plan masih ada & belum subscribe| I["Halaman Pilih Paket: Silver PRESELECT + highlight"]
    H -->|plan invalid/discontinued| J["Fallback aman: halaman pilih paket netral + notice"]
    H -->|sudah subscribe plan sama| K["Routing same-plan existing"]
    H -->|sudah subscribe plan beda| L["Routing different-plan (upgrade/downgrade)"]
    I --> M["createSubscription(packageId) -> payment -> aktif"]
    M --> N["CONSUME intent (single-use, hapus) -> tak bisa replay"]
```

---

## 4. Carry param lintas flow — opsi mekanisme

| Opsi | Cara | Plus | Minus | Rekomendasi |
|---|---|---|---|---|
| **A. Query param saja** (`?plan=`) | FE baca param, preselect di halaman paket | sederhana | **hilang** saat verifikasi di browser/sesi lain; tak survive email-link cross-device | ❌ tak cukup sendiri |
| **B. localStorage FE** | simpan plan di client | survive reload | **tak survive cross-device** (buka email di HP lain); tak aman untuk sumber kebenaran | ❌ sebagai satu-satunya |
| **C. Pending plan-intent di BE** (bind ke pending identity) | backend simpan intent saat register, validasi katalog, consume saat handoff | **survive cross-device & sesi baru**; validasi server; single-use | perlu field + logika consume | ✅ **REKOMENDASI** (pola onetimesecret #4306/#4307) |
| **C+A hybrid** | param untuk UX cepat + intent BE sebagai source of truth | terbaik: instan + tahan cross-device | sedikit lebih kompleks | ✅ **ideal** |

> **Penting (research):** jangan andalkan **server-side redirect** yang SPA JSON tak consume — intent harus dikembalikan dalam auth response / route FE eksplisit, bukan 302 yang ditelan SPA (bug inti onetimesecret #4306).

---

## 5. Carry-over dari kode existing (apa yang sudah bisa dipakai)

| # | Aset existing | Pakai untuk |
|---|---|---|
| CV-P1 | `auth.schema.ts` pending record (`emailVerified:false` + `expiry` + TTL) | **Tempat lampirkan `pendingPlanIntent`** — bind intent ke pending identity yang sama (tak perlu store terpisah). Konsisten dgn `register-flow-new-design.md` O1. |
| CV-P2 | `PackagePricing` + katalog paket (`payment-service`) | **Validasi plan dari landing** sebelum simpan intent (tolak plan invalid/discontinued/custom). |
| CV-P3 | `createSubscription({ packageId })` `payment.controller.ts:407` | Endpoint final checkout setelah paket preselect dikonfirmasi. Tak berubah. |
| CV-P4 | `isCustom` di `PackagePricing` | Paket **Custom TIDAK bisa di-preselect** dari landing (harus lewat Contact CS, lihat §6 edge). |

---

## 6. Edge cases (wajib — dari research + konteks SatuInbox)

| Edge | Perilaku target |
|---|---|
| Plan invalid / discontinued di param | Tak ada preselect; fallback halaman paket netral + notice ("paket tak tersedia"). Jangan error keras. |
| **Paket Custom** di param | **BLOKIR preselect** — Custom bukan self-serve; arahkan ke flow Contact CS (lihat `auth-flow-redesign` §12). Param `plan=custom` -> fallback netral + CTA Contact CS. |
| Verifikasi dibuka di **browser/sesi lain** | Intent harus tetap terbawa (karena disimpan di BE / bind pending identity, bukan cuma localStorage). |
| User **sudah subscribe** plan sama | Routing same-plan existing (bukan checkout ulang). |
| User sudah subscribe plan **beda** | Routing upgrade/downgrade (hormati `LOWER_PACKAGE_NOT_ALLOWED`). |
| Intent **replay** | Consume single-use: hapus setelah handoff sukses ke billing flow; link verifikasi lama tak boleh resurrect intent. (onetimesecret #4307) |
| Interval (bulan/tahun) | Carry `interval` bersama `plan`; preselect toggle billing-cycle juga. |
| Enumeration | Validasi plan jangan bocorkan info akun; intent non-sensitif, tapi tetap patuh anti-enumeration register (RG-01). |

---

## 7. Rekomendasi

| # | Aksi | Prioritas |
|---|---|---|
| LP1 | **Adopsi plan-intent handoff (opsi C+A):** CTA landing -> `/register?plan=&interval=`; BE simpan `pendingPlanIntent` bind ke pending identity (CV-P1), validasi via katalog (CV-P2). | **P1** (ini fitur yang diminta) |
| LP2 | **Preselect di halaman Pilih Paket:** setelah auth, handoff intent -> highlight+select paket; FE route eksplisit (bukan server redirect yang SPA abaikan). | **P1** |
| LP3 | **Single-use consumption:** consume intent hanya SETELAH handoff ke billing sukses; cegah replay. | **P1** |
| LP4 | **Edge handling** (§6): invalid/custom/already-subscribed/cross-device/interval. Custom -> Contact CS, bukan preselect. | **P2** |
| LP5 | **Validasi katalog** server-side sebelum preselect (jangan percaya param mentah). | **P2** |

> **Skipped (ponytail):** nama field/skema `pendingPlanIntent`, kontrak auth-response handoff, copy fallback -> PRD v0. Reviewer Gate A dulu.

---

## 8. Open Questions

1. **Scope landing:** landing page `satuinbox.com` di repo mana? (BE ini tak memuat landing; kemungkinan FE/marketing site terpisah) — perlu konfirmasi untuk tentukan tempat CTA & param.
2. **Interval di landing:** pricing card landing sudah punya toggle bulan/tahun? (menentukan apakah `interval` perlu di-carry)
3. **Preselect = auto-checkout atau cuma highlight?** Rekomendasi: highlight+select saja, user tetap klik konfirmasi (hindari surprise charge).
4. **Custom dari landing:** param `plan=custom` -> fallback Contact CS (bukan preselect) — konfirmasi.

---

## 9. Next Step (governance)

- Konfirmasi lokasi landing page (Open Q1) — tentukan repo FE untuk CTA + param.
- Jawab Open Questions section 8 (PM: Dany).
- Integrasikan dengan `register-flow-new-design.md` (pending identity = tempat intent) + subscription spec (preselect di pricing cards).
- Reviewer Gate A -> PRD v0.
