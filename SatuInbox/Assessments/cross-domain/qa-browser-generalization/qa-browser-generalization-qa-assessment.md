# Assessment Report: QA Browser Generalization — Multi-Workspace Doc & Multi-User

> **Assessment Type:** Type 1 — Feature Development Analysis (+ elemen Type 3 interconnection)
> **Owner:** Analyst (Dany Christian, PM — requester & decision owner)
> **Source Input:** User request 2026-11-27 ("terima other doc selain satuinbox, general, multiple user — plan dan analisa")
> **Source Change Intake Brief:** `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-change-intake-brief.md`
> **Assessment Artifact Path:** `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-qa-assessment.md`
> **Version:** `v1.2`
> **Previous Version:** `v1.0`–`v1.1` (dokumen yang sama, lihat §0)
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`, `Rules/core/task-router.md`
> **Reference Context:** `summary/2026-10-06-qa-browser-login-multiuser-review.md`, skill `qa-browser-setup-dashboard`, source code `server.js` + `Test/testcase-browser.html` + `Test/modules/*` + `scripts/*` + `Setup/*` (semua verified read langsung 2026-11-27)
> **Tanggal Analisa:** 2026-11-27
> **Status:** Draft

---

## 0. Ringkasan Perubahan Analisa

- **v1.2 (2026-11-27 — reconsideration multi-user × cloud):** tambah **Lampiran C — Cloud Deployment & Dampak ke Multi-User** (konstraint filesystem-centric QA Browser vs serverless; opsi VPS+auth sendiri / VPS+Cloudflare Tunnel+Access (free ≤50 user) / VPS+Clerk (`@clerk/express`) / full-serverless; rekomendasi bertahap), Q3 diaktifkan, Fase C + C6 Cloud hardening (3–5h), total di-update.
- **v1.1 (2026-11-27 — audit ulang "cek lagi plan"):**
  1. **Lubang utama:** permintaan user "path url nya dulu benerin" + struktur nav final TIDAK tercakup workstream mana pun → ditambah **Fase D — Nav & URL Restructure** (independen, bisa dikerjakan duluan).
  2. Sinkronisasi flag/nav final: Big Picture & Monitoring tetap top-nav, Monitoring generik tanpa flag; New Request & Tracker V1 sudah dihapus (B.4).
  3. **Aturan kompatibilitas data:** key `app_state` existing & key nav-state lama TIDAK di-rename untuk workspace `default` (endpoint alias tetap membacanya).
  4. Open Questions diperbarui (tambah Q5 nasib Planner & Cost; Q4 sebagian terjawab).
  5. Header B.3 dikoreksi (tahap 1–2 sudah dieksekusi, lihat B.4).
- v1.0 — Initial version.
- Keputusan yang diusulkan: **PROCEED_WITH_CAUTION** — generalisasi layak dilakukan dengan pola *strangler* (workspace SatuInbox jadi workspace default), tapi multi-user TIDAK boleh diklaim selesai tanpa enforcement server-side (bukti: review 2026-10-06).

---

## 1. Overview

**Feature / Issue:** QA Browser (dashboard QA/workspace PRDanalisis) saat ini single-workspace dan single-trust-domain. User ingin: (1) menerima dokumen di luar SatuInbox, (2) dipakai general, (3) multi-user.

**Objective:** QA Browser menjadi tool QA/dokumen lintas proyek dengan multi-user terkontrol, tanpa regresi ke flow SatuInbox yang ada.

**Business Context:** Tool ini sudah jadi pusat kerja QA (roadmap, tracker, test cases, monitoring, docs browser) tapi seluruh kontrak datanya hardcode ke struktur repo PRDanalisis. Setiap proyek baru = tidak bisa dilayani.

**Change Class / Routing:** COMPOSITE → 4 workstream (A multi-workspace, B doc intake, C multi-user, **D nav & URL restructure**) — lihat brief.

**Protected Existing Behavior:** Semua flow SatuInbox (brief §4) — 10 section, TSV import, OP roadmap/tracker, gdocs mirror, 4 user existing.

**Scope In:**
- Analisa arsitektur & coupling (dokumen ini)
- Target design + phased plan + estimasi jam + risk matrix
- Rekomendasi keputusan untuk user

**Scope Out:**
- Implementasi fase A/B/C/D (menunggu approval prioritas) — **pengecualian:** penghapusan Tracker V1 + New Request sudah dieksekusi (Lampiran B.4)
- Migrasi password eksekusi (masuk fase C)

---

## 2. Decision Summary

### 2.1 Final Decision

**Decision Enum:** `PROCEED_WITH_CAUTION`
**Decision Class:** `CONDITIONAL_GO`

**Alasan:**
1. Generalisasi secara teknis **layak** — coupling ke SatuInbox ternyata terbatas dan terkonsentrasi di beberapa titik teridentifikasi (§3), bukan merata di seluruh kode. Kode UI modular (`Test/modules/*.js`) dan API server sudah punya pola config-driven (`SECTIONS` single source of truth).
2. Multi-user **layak TAPI hanya dengan fondasi baru** — kondisi sekarang (terverifikasi 2026-11-27, konsisten dengan review 2026-10-06): login = compare plaintext ke `Setup/users.yaml` (tracked di git), tanpa token/sesi/cookie; semua mutation terbuka ke siapa pun di LAN; `updatedBy` spoofable; edit bersamaan last-write-wins.
3. Urutan aman: **A (multi-workspace) → C (multi-user) → B (intake lanjutan)** — A memberi struktur "workspace" yang dibutuhkan C untuk per-workspace ACL, dan mengurangi risiko B dikerjakan di atas fondasi yang salah.

### 2.2 Opsi yang Dipertimbangkan

| Opsi | Deskripsi | Verdict |
|------|-----------|---------|
| O1 — Multi-repo deploy | Copy QA Browser per proyek | DITOLAK: duplikasi maintenance, multi-user tetap tidak beres, db/state terfragmentasi |
| O2 — Workspace registry dalam 1 deploy | 1 server, N workspace (root path + taksonomi + feature flags), user × workspace ACL | **DIPILIH** — strangler, SatuInbox = workspace default, blast radius terkontrol |
| O3 — Full SaaS multi-tenant | Akun cloud, dsb | DITOLAK untuk sekarang: over-scope, tool tetap LAN/self-host |

### 2.3 Open Questions untuk User (lihat §8)

---

## 3. Current State — Arsitektur & Coupling Map

```mermaid
flowchart LR
  subgraph Client["Test/testcase-browser.html (9.551 baris, inline Babel)"]
    M["Test/modules/*.js — 11 module JSX aktif (+2 diarsipkan 2026-11-27:<br/>tracker v1 · new-request)<br/>overview · workspace · roadmap · planner<br/>tracker v2 · monitoring · memory<br/>cost · settings · error-analyzer"]
  end
  subgraph Server["server.js (2.608 baris, Express :3001)"]
    API["83 endpoint REST + SSE tree watcher"]
    DB[("qa.db — SQLite<br/>test_cases · test_runs · app_state")]
  end
  subgraph Scripts["scripts/"]
    IMP["import.js — parser TSV card-format"]
    GD["gdocs.js · google-auth.js · mirror.js"]
    SC["setup-config.js · automation.js · tracker-sheets.js"]
  end
  subgraph Setup["Setup/"]
    U["users.yaml — 4 user, plaintext"]
    C["rules-config.yaml · manifest.yaml · agents/workflows/pointers"]
  end
  FS[("Workspace root = PRDanalisis<br/>BASE = __dirname")]
  OP["OpenProject API (projectId 7)"]
  GDOCS["Google Docs (OAuth)"]
  Client -->|fetch| API
  API --> DB
  API --> FS
  API --> OP
  API --> GD --> GDOCS
  IMP --> DB
  SC --> C
  API --> U
```

### 3.1 Titik Coupling SatuInbox/PRDanalisis (inventaris evidence)

| # | Titik | Lokasi | Sifat |
|---|-------|--------|-------|
| 1 | `BASE = __dirname` — single workspace root | `server.js:17` | Struktural — dokumen di luar repo **fisik tidak bisa diakses** (`safePath` `server.js:146-150` menolak path di luar BASE) |
| 2 | `SECTIONS` — 10 folder taksonomi hardcode | `server.js:932-943` + duplikat client `testcase-browser.html:~815-910` | Konfigurasi — sudah single-source di server, tapi duplikat di client |
| 3 | `walkDir` — SKIP set + filter ekstensi `tsv\|csv\|md\|txt\|pptx` | `server.js:483-509` | Konfigurasi — format lain (docx/pdf/xlsx) tidak dikenali |
| 4 | `/api/prd/authors` — klasifikasi author hardcode `yusril`/`dany` | `server.js:953-977` | Data — spesifik orang SatuInbox |
| 5 | Parser TSV "card-format used by SatuInbox QA team" | `scripts/import.js:14-60` | Data — skema test case terkunci satu format |
| 6 | OP default `projectId = 7` (SatuInbox) | `server.js:1052` | Data — roadmap/tracker/estimasi assume proyek tunggal |
| 7 | `rules-config.yaml` `source_of_truth` → path `Rules/core/*`, `Rules/profiles/satuinbox.yml` | `Setup/rules-config.yaml` | Data — Rules/Memory browser terikat anatomi repo ini |
| 8 | gdocs mirror `SRC_DIRS` = PRD/BRD/Assessments | `scripts/mirror.js:13-17` | Konfigurasi |
| 9 | Nav state localStorage `qa_browser_nav_state_v1`, mapping section↔nav | `testcase-browser.html:6962-6978` | Struktural — state model assume satu workspace |
| 10 | File watcher hanya `SECTIONS` | `server.js:2489-2491` | Konfigurasi |

**Pembacaan:** 3 sisi struktural (#1, #2 duplikat client, #9), sisanya konfigurasi/data. Ini kabar baik — generalisasi = memindahkan yang konfigurasi/data ke registry workspace + memecah 3 sisi struktural, bukan rewrite.

### 3.2 Kanal Dokumen Masuk (saat ini)

| Kanal | Mekanisme | Keterangan |
|-------|-----------|------------|
| Drop file ke folder section | `fs.watch` recursive + SSE `broadcastTreeChange` (`server.js:2486-2573`) | md/tsv/csv/txt/pptx saja |
| Google Docs | OAuth + `mirror.js` auto-push md → gdoc; `/api/gdocs*` CRUD | Terikat SRC_DIRS |
| TSV import | `/api/import` → `importAll` → `test_cases` | Hanya card-format |
| **Upload API** | **TIDAK ADA** | Tidak ada cara menerima dokumen via UI/API dari luar filesystem |

### 3.3 Kondisi Multi-User (re-verified 2026-11-27, konsisten dengan `summary/2026-10-06-qa-browser-login-multiuser-review.md`)

- `POST /api/login` (`server.js:517-541`): plaintext compare ke `Setup/users.yaml` — 4 user (admin×2: admin/danyatmin, viewer×2: viewer/aprizal), password 7-9 char, **file tracked di git** (verified `git ls-files`) → kredensial bocor permanen di history.
- Response login = identitas saja, **tanpa token/sesi/cookie**; client simpan `localStorage.qa_user` (`testcase-browser.html:5783, 7138`), logout = `removeItem` (`:8628`).
- Enforcement role = **UI gate saja** (sembunyikan menu Settings); server **tidak mengenali pemanggil**: semua mutation (`PUT /api/files/content`, `PUT /api/tracker`, `PUT /api/new-request`, `PATCH work-package`, `PUT /api/gdocs/:id`, `POST /api/mirror`, …) tanpa auth. `updatedBy` = string bebas dari body (spoofable).
- Server listen semua interface + print LAN IP (`server.js:2576-2583`) → siapa pun di LAN bisa mutate tanpa login.
- Edit bersamaan: `app_state` (tracker, new-request) = 1 key full-replacement, **last-write-wins**, `updatedAt` dikirim balik tapi tidak dipakai cek.
- Pengecualian: `/api/setup/*` dan `/api/hermes` loopback-only.

---

## 4. Target Architecture

```mermaid
flowchart TB
  subgraph Client
    WS["Workspace switcher (per-user, ACL-filtered)"]
    M2["Modules existing — path/API di-parameter per workspace"]
  end
  subgraph Server
    AUTH["Auth middleware<br/>session token (SQLite) + requireAuth/requireAdmin<br/>updatedBy dari sesi · rate limit · optimistic lock 409"]
    WSR["Workspace registry<br/>workspaces.yaml / tabel workspaces<br/>rootPath (allowlist) · sections · featureFlags · schemaMap"]
    API2["/api/ws/:wsId/... scoped endpoints"]
    DB2[("qa.db<br/>+ workspaces, sessions, audit_log<br/>test_cases + workspace_id")]
  end
  subgraph Sources["Doc sources per workspace"]
    F1["Folder lokal (mount eksternal, allowlist)"]
    F2["Upload API (multipart)"]
    F3["Google Docs (opsional per workspace)"]
    F4["TSV/CSV + column mapping per workspace"]
  end
  WS --> M2 -->|fetch + wsId + session cookie| AUTH --> API2
  API2 --> WSR
  API2 --> DB2
  WSR --> Sources
```

> **PROTEKSI — Workspace = File Explorer (koreksi 2026-11-27, request user):** bagian Workspace pada QA Browser existing adalah **file explorer** (filter "filter files...", accordion section berwarna + tombol New folder/TSV, tree folder/file expandable, doc viewer/editor + simpan, SSE tree update, sidebar resizable). **Seluruh UI & perilaku ini TIDAK BOLEH BERUBAH.** Multiproject hanya mengganti sumber datanya — root folder + daftar section per-workspace dibaca dari registry; bentuk explorer, interaksi, dan viewer-nya sama persis. Halaman "Workspace Overview" pada prototype versi awal (cards + feature flags + ACL di area Workspace) **BUKAN usulan redesign** — sudah dihapus dari prototype; info ringkasan workspace ada di Dashboard → Overview, konfigurasi di Settings.

**Prinsip desain:**
1. **SatuInbox = workspace `default`** dengan konfigurasi identik perilaku hari ini → regresi nol selama tidak menyentuh flag.
2. Semua kontrak lama dipetakan ke workspace context; endpoint lama tetap hidup (alias → workspace default) selama 1 fase transisi.
3. Feature flags per workspace: `bigpic`, `roadmap`, `tracker`, `planner`, `cost`, `opIntegration`, `gdocsMirror`, `prdAuthors`, `memory` — modul berat hanya ON untuk SatuInbox; `monitoring` = modul generik tanpa flag. Nav final (keputusan 2026-11-27): Big Picture & Monitoring tetap top-nav; New Request & Tracker V1 sudah dihapus (B.4). Modul berat tidak dipaksa general.
4. Multi-user enforcement di **server** (middleware), bukan UI.

---

## 5. Risk Analysis

| # | Risk | Dampak | Probabilitas | Mitigasi |
|---|------|--------|--------------|----------|
| R1 | Regresi flow SatuInbox saat refactor API/client | Tinggi | Sedang | Workspace default = copy exact perilaku lama; regression pass manual per fase (checklist §7); endpoint lama di-alias dulu, bukan dihapus |
| R2 | Multi-user diklaim padahal enforcement nol (kondisi sekarang) | Tinggi (keamanan) | Sudah terjadi | Fase C wajib server-side; jangan expose ke user non-tepercaya sebelum C selesai |
| R3 | Kredensial plaintext tracked di git | Tinggi | Sudah terjadi | Rotasi semua password + hash scrypt + `users.yaml` keluar dari git saat C (history tetap bocor — anggap password lama mati) |
| R4 | Concurrent edit hilang (last-write-wins) | Sedang | Tinggi (multi-user) | Optimistic lock `updatedAt` → 409 + audit_log |
| R5 | `qa.db` schema migration (`test_cases.workspace_id`) merusak data existing | Sedang | Rendah | Migration additive (kolom default `'default'`) + backup `qa.db` sebelum migrasi |
| R6 | Perf tree browse turun (N workspace × walkDir) | Sedang | Sedang | Cache per workspace + invalidate via SSE watcher yang sudah ada |
| R7 | Scope creep: roadmap/tracker/OP ikut digeneralisasi | Sedang | Tinggi | Feature flags — modul SatuInbox-only TIDAK digeneralisasi di fase ini |
| R8 | Client monolith 9.551 baris menyimpan state single-workspace (`localStorage` keys) | Sedang | Sedang | State model di-parameter per workspace; modul yang sudah terpecah (`modules/*.js`) jadi titik sentuh utama |

---

## 6. Estimasi & Phased Plan (jam kerja efektif)

> Estimasi bottom-up per komponen, bukan tabel complexity→durasi. Range = asumsi kerja hati-hati + regression pass.

### Fase A — Multi-Workspace Doc Source (prioritas 1) ≈ **20–26 jam**

> **REALISASI 2026-11-28 (permintaan user "plan beres eksekusi"): A1–A4 DIBUAT & DIVERIFIKASI, A5 (regresi default) hijau.**
> - **A1**: `Setup/workspaces.yaml` (registry: id/name/root/sections/flags + `allowedRoots`) + `Scripts/workspaces.js` (loader, validasi root anti path-traversal). Default = SatuInbox, 10 section identik.
> - **A2**: `safePath(rel, ws)` multi-root (containment check + tolak `..`); endpoint `/api/workspaces` (baru) + `/api/ws/:wsId/files*` (alias) + `?ws=` pada endpoint lama (default = tanpa perubahan). Verified **18/18 probe**: tree default identik, isolasi root (contoh tak bawa data SatuInbox), content per-ws, **traversal `../` ditolak 400** dari semua workspace.
> - **A3**: workspace switcher di top-bar (muncul bila >1 ws) + `wsP()` membungkus 9 titik fetch file explorer (default → URL tak berubah) + reset state saat ganti ws. **Sidebar section kini ws-aware** (filter nav item yang section-nya ada — default semua resolve → tampil persis; workspace lain hanya yang berdata). Verified via CDP+vision: default tampil persis (11 section), switch → Contoh Proyek hanya 3 section (PRD 1/Testcase 1/Release Notes 1), switch balik → default kembali.
> - **A4**: kolom `test_cases.workspace_id` + backfill idempoten (2362 baris → 'default'); watcher multi-root (tree update di semua workspace — terkonfirmasi di log: `..\Contoh-Proyek\...` ikut di-watch).
> - **A5 regression**: default identical (probe API + screenshot CDP), lock C4 + audit C3 tetap jalan.
>
> **Sisa / refinement A (jujur):** (1) **Auto-import testcases per-workspace** — kolom `workspace_id` sudah ada, tapi `importAll` masih scan SatuInbox saja; per-ws import + filter `?ws=` menyusul bersama modul testcases (featureFlags). (2) ~~Section ID kustom~~ **SUDAH DIPERBAIKI 2026-11-28**: sidebar kini dibangun dari section aktif workspace (bukan taksonomi hardcode) — section kustom (mis. ERP: panduan/templates/examples) tampil apa adanya; section ber-id SatuInbox tetap pakai label+urutan canonical sehingga **default tidak berubah**. (3) Nav state localStorage belum di-scope per-ws (reset-on-switch sudah menangani isolasi fungsional). (4) `app_state` optimistic lock presisi detik (minor). **3 MASTER aktif (2026-11-28, opsi A): `default`=SatuInbox (10 section), `erp`=ERP (`PRDanalisis/ERP`, section panduan/templates/examples), `contoh-proyek`=demo (`Desktop/Contoh-Proyek`).** ERP dirapikan: 2 file panduan dipindah ke `ERP/panduan/`. Verified 12/12 probe isolasi + smoke CDP+vision (switcher 3 master, tiap workspace terisolasi, default identik).

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| A1. Workspace registry (`Setup/workspaces.yaml` + loader; rootPath allowlist; sections/taksonomi per workspace; featureFlags) | 3–4h | Config SatuInbox menghasilkan 10 section identik hari ini |
| A2. `safePath` multi-root + scoping API (`/api/ws/:wsId/files*`, dll) + alias endpoint lama → `default` | 6–8h | Semua endpoint lama masih 200; path di luar allowlist tetap ditolak |
| A3. Client: sections dari server config (hapus duplikat hardcode), workspace switcher, nav state per-workspace (`qa_browser_nav_state_v1` → scoped) | 6–8h | Buka 2 workspace bergantian tanpa state bocor; workspace SatuInbox tampil sama persis; **file explorer (filter/accordion/tree/viewer) bentuk & interaksi TIDAK berubah** |
| A4. `qa.db` migration `workspace_id` + watcher/SSE scoped | 2–3h | Auto-import & tree update bekerja di semua workspace |
| A5. Regression pass SatuInbox (sidebar, editor, tracker, roadmap, gdocs, rules/memory) | 3h | Checklist hijau; nol perubahan perilaku yang tidak diminta |

### Fase C — Multi-User (prioritas 2) ≈ **16–23 jam**

> **REALISASI PARSIAL 2026-11-28 — C1 (session gate) SUDAH DIIMPLEMENTASI & DIVERIFIKASI** (audit keamanan atas permintaan user): tabel `sessions` SQLite + cookie httpOnly `qb_session` (idle TTL 12j) wajib untuk semua `/api/*` (kecuali `/api/login|logout|me`) + `/tmp` + `/oauth2callback`; brute-force 5x gagal/15m → 429; endpoint `/api/logout` + `/api/me`; client: kredensial default DIHAPUS dari login page, validasi sesi saat load, refetch data setelah login, guard Array.isArray (anti-crash 401). Verified 20/20 probe + smoke UI end-to-end (login → dashboard). **Sisa pekerjaan Fase C:** ~~C2 hash password~~ **SELESAI 2026-11-28 (tanpa rotasi)**: hash scrypt (`scrypt$N$r$p$salt$hash`, timing-safe) + migrasi otomatis saat start + DUA alur reset TERPISAH — `/api/change-password` (self, wajib password lama, sesi lain diputus) & `/api/users/:u/reset-password` (admin-only, tanpa password lama, temp-password tampil sekali, sesi target diputus) + `/api/users` GET/POST (registrasi superadmin-only) + UI tombol 🔑 Ganti Password (menu atas) & panel Settings → Users & Access (admin). Verified 20/20 probe + UI smoke. **C3+C4 SELESAI 2026-11-28**: C3 = `updatedBy` dari `req.user.username` (body diabaikan) + tabel `audit_log` (middleware audit semua mutasi, body tidak dicatat) + `GET /api/audit` (admin) + panel "Aktivitas terakhir". C4 = optimistic lock 409: `X-File-Mtime` di GET + `updatedAt` di PUT (file & app_state; tanpa `updatedAt` = kompatibel/unconditional). Verified 22/22 probe + UI audit smoke. Lanjut: C5 (sisa: per-workspace ACL — sebaiknya bersama Fase A), C6 hardening; users.yaml masih tracked di git (history bocor — pertimbangkan filter/rotasi), PINDAHKAN `OPENPROJECT_API_KEY` hardcoded (server.js:21-23) ke env/secret file.

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| C1. Session token (random, tabel `sessions`, cookie httpOnly) + middleware `requireAuth`/`requireAdmin` di SEMUA mutation | 6–8h | curl tanpa token → 401 di semua mutation; viewer ditolak 403 di mutation admin |
| C2. Hash password scrypt + rotasi semua kredensial + `users.yaml` → lokasi non-git (mis. `Setup/.local/`) | 2–3h | Login sukses dengan password baru; password lama tidak berlaku; file tidak tracked |
| C3. `updatedBy` dari sesi server + tabel `audit_log` (siapa, apa, kapan, workspace) | 2–3h | Log terisi tanpa input client |
| C4. Optimistic lock: client kirim `updatedAt`, server tolak 409 | 3–4h | Dua edit bersamaan → yang kalah dapat 409 + data tidak hilang |
| C5. Login rate-limit/lockout + per-workspace ACL (user × workspace × role) | 3–5h | Brute-force terkunci; user hanya melihat workspace yang di-grant |
| C6. Cloud hardening (saat deploy cloud): `Secure`/HTTPS cookie, CSRF, rate-limit per IP via trusted proxy, backup otomatis `qa.db` + folder dokumen | 3–5h | Uji di staging cloud: cookie HTTPS-only, CSRF tolak cross-origin, backup terverifikasi restore-nya |

> **Varian cloud (Lampiran C):** dengan Cloudflare Access / Clerk, C1–C2 dapat diganti auth eksternal (trust header/JWT + mapping email→role) — C3–C5 tetap wajib.

### Fase B — Doc Intake Lanjutan (prioritas 3) ≈ **15–20 jam**

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| B1. Upload API (multipart) ke folder workspace + validasi tipe/size | 3–4h | File ter-upload via UI, muncul di tree, SSE update |
| B2. Format lanjutan: preview docx/pdf/xlsx read-only | 6–8h | Tiga format tampil terbaca di viewer |
| B3. Column mapping TSV/CSV per workspace (generalisasi `import.js`) | 4–6h | TSV non-card-format bisa diimpor via mapping config |
| B4. Mount folder eksternal tambahan (allowlist admin) | 2–3h | Folder di luar root repo bisa di-register dan dibrowse |

### Fase D — Nav & URL Restructure (independen — bisa dikerjakan duluan) ≈ **3–7 jam**

> Sesuai permintaan user ("path url nya dulu benerin" + struktur nav final) — tidak tergantung multiproject, risiko rendah (murni UI/routing).

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| D1. Top-nav final: **Dashboard (sub: Overview/Roadmap/Tracker) · Big Picture · Workspace · Monitoring · Memory · Settings** — item yang diputus keluar (New Request & Tracker V1 sudah beres, B.4); akses modul yang tidak di nav ada di Settings → Modul | 1–2h | Nav sesuai struktur final; tidak ada fitur existing yang hilang aksesnya |
| D2. URL path per halaman (`#/dashboard/overview\|roadmap\|tracker`, `#/workspace/<Section>/<file>`, `#/memory`, `#/settings/*`, suffix `?ws=`) + deep-link + back/forward + redirect hash lama | 2–3h | Bookmark/share URL membuka halaman yang benar; hash lawas tetap redirect |
| D3. Nasib sub Dashboard **Planner/Cost** (Open Questions #5) — terapkan hasil keputusan | 0–2h | Sesuai keputusan user |

**Total ≈ 57–81 jam** (A+C+D ≈ 42–61 jam untuk "general + multi-user + nav final"; A+C dulu ≈ 36–49 jam; +C6 3–5h saat jalur cloud aktif).

---

## 7. Urutan Eksekusi yang Direkomendasikan

**A → C → B**, dengan **D independen** — bisa dikerjakan kapan saja (user meminta ini duluan; murni UI/routing, tanpa perubahan data). Alasan:
- A memberi konsep workspace yang menjadi dasar ACL per-workspace di C.
- C menutup risiko keamanan yang saat ini terbuka lebar (LAN tanpa auth) — makin cepat makin baik begitu tool dipakai lebih dari satu orang.
- B paling aman dikerjakan di atas fondasi A+C (upload butuh auth + workspace target).

Selama B belum dikerjakan, "terima other doc" sudah terpenuhi lewat A: dokumen proyek lain bisa ditaruh di folder workspace baru yang di-register.

---

## 8. Open Questions (keputusan user)

| # | Pertanyaan | Status |
|---|-----------|--------|
| 1 | **Prioritas "other doc":** dokumen proyek lain (diasumsikan utama) vs format file lain vs upload via UI? — rekomendasi: A dulu (proyek lain), B menyusul | OPEN |
| 2 | **Multi-user:** cukup trusted-LAN dengan label, atau enforcement penuh (rekomendasi: penuh, jalur C)? | OPEN |
| 3 | **Deploy target:** LAN, home server, cloud free VM, atau VPS berbayar? | **AKTIF** — opsi + perbandingan lengkap di **Lampiran C** (C.8–C.9). Kandidat terkuat 2026-11-27: **home server + Cloudflare Tunnel + Access** (murah, data di rumah, tembus CGNAT) vs **VPS berbayar** (reliabilitas); Cloudflare tidak punya VPS (C.8) |
| 4 | Modul roadmap/tracker/OP tetap khusus SatuInbox (feature flags)? | SEBAGIAN TERJAWAB — Big Picture & Monitoring = top-nav umum (keputusan 2026-11-27); roadmap/tracker/OP diasumsikan tetap khusus SatuInbox via flag (belum dikonfirmasi eksplisit) |
| 5 | **Nasib Planner & Cost** (sub Dashboard existing): tetap di sub Dashboard, dipindah ke Settings (tampilan prototype), atau dihapus? | OPEN — prototype menampilkan "dipindah" sementara app asli masih mempertahankan keduanya; butuh keputusan eksplisit |

---

## 9. Lampiran A — Detail Desain Multi-Project (Workspace)

> Diperdalam 2026-11-27 atas request user ("multiproject itu gimana konsepnya? per detail lagi"). Terminologi: **1 project = 1 workspace**.

### A.1 Definisi Workspace

Workspace = unit isolasi terkecil: **root folder dokumen + taksonomi section + feature flags + integrations + ACL**. Satu server melayani N workspace; `BASE = __dirname` (server.js:17) diganti resolve per-workspace dari registry.

### A.2 Registry (`Setup/workspaces.yaml`)

```yaml
version: 1
default_workspace: satuinbox          # alias endpoint lama → ini
allow_roots:                          # batas absolut yang boleh di-mount
  - "C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
  - "D:/projects"
workspaces:
  satuinbox:
    label: "SatuInbox"
    rootPath: "C:/Users/MyBook SAGA 12/Desktop/PRDanalisis"
    sections:                         # persis SECTIONS hari ini (server.js:932-943)
      - { id: test, folderName: "Test", label: "Test Cases", color: "#60a5fa" }
      - { id: prd, folderName: "PRD", label: "PRD", color: "#a78bfa" }
      # ... 10 section, identik perilaku lama
    features: { bigpic: true, roadmap: true, tracker: true, planner: true, cost: true,
                opIntegration: true, gdocsMirror: true, prdAuthors: true, memory: true }
    # monitoring = modul generik, selalu tampil (tanpa flag)
    integrations:
      openproject: { projectId: 7 }
      gdocs: { srcDirs: [PRD, BRD, Assessments] }
    schemaMap: card-tsv               # parser TSV card-format (scripts/import.js)
  lincah:
    label: "Lincah"
    rootPath: "D:/projects/lincah-docs"
    sections:                         # taksonomi boleh beda/sederhana
      - { id: prd, folderName: "PRD", label: "PRD" }
      - { id: test, folderName: "Test", label: "Test Cases" }
    features: { bigpic: false, roadmap: false, tracker: false, planner: false, cost: false,
                opIntegration: false, gdocsMirror: false, prdAuthors: false, memory: false }
    schemaMap: generic-tsv            # column mapping (fase B)
```

### A.3 Kontrak Perubahan per Lapisan

| Lapisan | Hari ini | Sesudah |
|---------|----------|---------|
| File access | `safePath(rel)` → `BASE` tunggal (`server.js:146-150`) | `safePath(wsId, rel)` → `registry[wsId].rootPath` + validasi `allow_roots` |
| API | `/api/files*`, `/api/testcases*` global | `/api/ws/:wsId/...`; **endpoint lama = alias ke `default_workspace`** (fase transisi, nol regresi) |
| Sections | `SECTIONS` hardcode server + duplikat client (`testcase-browser.html:~815-910`) | Server kirim per workspace (`GET /api/workspaces`); client hapus duplikat |
| DB | `test_cases`, `test_runs`, `app_state` tanpa scope | Kolom `workspace_id DEFAULT 'default'` (migration additive) + key `app_state` untuk workspace BARU = `ws:<id>:<key>`. **Kompatibilitas:** key existing di workspace `default` (mis. `tracker`, `new_request_blocks`) TIDAK di-rename — tetap dibaca apa adanya oleh endpoint alias, agar data & alur existing tidak putus |
| Watcher/SSE | `fs.watch` SECTIONS global (`server.js:2486-2573`) | Watch per workspace root; event SSE di-tag `wsId`, client filter |
| Nav state | `qa_browser_nav_state_v1` tunggal (`testcase-browser.html:6962`) | Per workspace: `qa_browser_nav_state_v1:<wsId>`; **key lama tetap berlaku untuk workspace `default`** (nav restore user tidak reset) |
| Modul berat (roadmap/tracker/planner/OP/gdocs/prdAuthors) | Selalu tampil | Dirender/didaftarkan hanya jika `features.*` true — **tidak digeneralisasi**, tetap khusus SatuInbox (kendali scope R7) |
| Parser test case | card-TSV saja (`scripts/import.js`) | `schemaMap` per workspace: `card-tsv` (default) / `generic-tsv` + column mapping (fase B) |

### A.4 Alur Request

```mermaid
sequenceDiagram
  participant C as Client
  participant MW as Auth + Workspace middleware
  participant S as API scoped
  participant FS as Filesystem
  C->>MW: fetch /api/ws/lincah/files (+ session cookie)
  MW->>MW: validasi sesi + ACL user×workspace (fase C)
  MW->>S: req.ws = registry["lincah"]
  S->>FS: safePath("lincah", "PRD/x.md") → rootPath lincah
  FS-->>S: file content
  S-->>C: tree/content scoped lincah
```

### A.5 Lifecycle Nambah Project Baru

1. Siapkan folder dokumen proyek mana pun (struktur bebas).
2. Settings → Workspaces → **Add Workspace**: isi label + rootPath (divalidasi masuk `allow_roots`) → wizard **auto-detect** folder level-1 sebagai kandidat section (user centang/ubah label+warna) → toggle feature flags.
3. Simpan → server reload registry → workspace muncul di switcher sidenav atas.
4. (Fase C) Grant user ke workspace (role admin/member/viewer).

### A.6 Opsi Penyimpanan Data (diputuskan di implementasi)

| Opsi | Plus | Minus | Rekomendasi |
|------|------|-------|-------------|
| 1 DB + kolom `workspace_id` | Query lintas project (monitoring/cost global), 1 jalur migrasi | Backup per project = filter | **Dipilih** |
| DB per workspace (`qa-<ws>.db`) | Isolasi/backup per project mentah | Statistik global sulit; N koneksi | Alternatif kalau user mau backup-per-project |

### A.7 Batasan Sadar (Non-Goals Fase Ini)

- Roadmap/Tracker/Planner/OP integration TIDAK digeneralisasi — hanya di-flag mati untuk workspace non-SatuInbox.
- Bukan multi-tenant SaaS (tidak ada register publik, billing, dsb).
- Bukan multi-repo deploy (ditolak O1 — duplikasi maintenance).

## 10. Lampiran B — Tracker V1: Hasil Cek Pemakaian & Rencana Deprecasi

> Request user 2026-11-27: "tracker v1 sepertinya udh ga kepake, cek dlu dan plan". Hasil cek kode (read-only) + plan — **belum ada perubahan kode**.

### B.1 Bukti Pemakaian (verified 2026-11-27)

| Aspek | Tracker V1 | Tracker V2 |
|---|---|---|
| Modul | `Test/modules/ui-tracker.js` → `window.TrackerModule.TrackerView` (tracker spreadsheet / Google-Sheets, `sourceSheet`) | `Test/modules/ui-tracker-v2.js` → `TrackerPage` (terhubung OpenProject) |
| Titik render | **Hanya** top-nav "Tracker" (`testcase-browser.html:9479-9499`, `mainNav === "tracker"`) | Dashboard sub "tracker" (`:9074`) |
| API | `/api/tracker` GET/PUT (`server.js:725,882`) + `/api/tracker/source*` (`:831-880`) — **hanya** dipanggil dari `ui-tracker.js:580,594,624-649` | `/api/dashboard/openproject/*` + `/api/dashboard/tracker-history*` |
| Backend data | `Scripts/tracker-sheets.js` + `tracker-sheet-config.json` + `app_state` key `tracker` | OP API + `tracker_history` table |
| Commit terakhir | **2026-10-09** ("update") — dorman | **2026-11-17** — aktif dikembangkan (multi-select version, present/operator version split) |
| State UI khusus | `trackerTab`, `trackerSheet`, `trackerSheetTabs`, `handleTrackerDirty` + sidebar sheet-tabs (`:8687-8780`) | — |

### B.2 Verdict

V1 **confirmed legacy** — digantikan V2 (Dashboard → Tracker). Cukupan bukti: (1) satu-satunya entry point = pill "Tracker" top-nav yang akan hilang di struktur nav baru; (2) semua pemakaian API v1 berasal dari modul v1 saja; (3) dorman sejak 2026-10-09 sementara v2 aktif. `ui-tracker-v2-presentation.js` + tracker-history = milik V2 — **TIDAK ikut dihapus**.

### B.3 Rencana Deprecasi (tahap 1–2 sudah dieksekusi 2026-11-27 → lihat B.4; tahap 3–4 menyusul)

| Tahap | Aksi | Est. |
|---|---|---|
| 1 | Hapus entry nav "Tracker" (top-nav) + render branch `mainNav === "tracker"` (`:9479-9499`) + blok sidebar sheet-tabs (`:8687-8780`) + state `trackerTab/trackerSheet/trackerSheetTabs/handleTrackerDirty` — otomatis tertutup oleh restrukturisasi nav baru (Dashboard → Tracker = V2) | 1–2h |
| 2 | Arsipkan `Test/modules/ui-tracker.js` → rename `ui-tracker.js.deprecated-20261127` (ikuti pola `.bak` repo, jangan hapus mentah) + hapus `<script>` tag `:439` | 0.5h |
| 3 | Server (setelah periode observasi): cabut route `/api/tracker` GET/PUT + `/api/tracker/source*`, lalu `Scripts/tracker-sheets.js` + `tracker-sheet-config.json`; `app_state` key `tracker` dibiarkan (cleanup data terpisah) | 1–2h |
| 4 | QA smoke: nav tanpa pill Tracker; Dashboard → Tracker (V2) jalan; export/presentation V2 jalan; console bersih (tidak ada panggilan 404 `/api/tracker`); PUT `/api/tracker` tidak reachable | 1h |

**Risiko:** jika masih ada alur manual yang bergantung data v1 (`app_state` key `tracker`, sheet-config) — karena itu route server dipisah ke tahap 3 (revertible) dan modul cukup diarsipkan, tidak dihapus.

### B.4 Realisasi (dieksekusi 2026-11-27, keputusan user)

**Keputusan user:** "new req hapus · tracker v1 hapus · big pic biarkan di top nav · monitoring biarkan di top nav".

| Aksi | Status | Bukti |
|---|---|---|
| Hapus nav "Tracker" (V1) + "New Request" dari NAV_ITEMS + `normalizeMainNav` | ✅ | grep: 0 ref `id: "tracker"` / `"new-request"` di valid list |
| Hapus render branch Tracker V1 (`TrackerView`, ~21 baris) + `renderNewRequestView` + call-nya | ✅ | grep: 0 ref `TrackerModule` / `NewRequestModule` / `renderNewRequestView` |
| Hapus sidebar sheet-tabs Tracker V1 (6.192 chars) + state `trackerTab/trackerSheet/trackerSheetTabs` + `handleTrackerDirty` | ✅ | grep: 0 ref `trackerSheetTabs` |
| Hapus `<script>` tag `ui-tracker.js` + `ui-new-request.js` | ✅ | — |
| Arsipkan modul → `ui-tracker.js.deprecated-20261127` + `ui-new-request.js.deprecated-20261127` | ✅ | file ada di `Test/modules/` |
| Sintaks check `node Test/check-jsx.js` | ✅ | "OK: inline JSX parses (8795 lines)" |
| Smoke test live (server :3001, browser session terpisah) | ✅ | top-nav = Dashboard · Big Picture · Workspace · Monitoring · Memory; "Input Table"/"Sheet Selector"/"Statistic" (marker V1) = 0; app render normal (OverviewPage) |

**Sisa (cleanup tahap lanjut):** route server `/api/tracker*` + `Scripts/tracker-sheets.js` + `tracker-sheet-config.json` (tahap 3 plan); endpoint `/api/new-request` + data `app_state.new_request_blocks` **dibiarkan sengaja** (preservasi data); 3 ref `"new-request"` mati di effect dormant (`testcase-browser.html:8199,8430-8431`) + state `requestBlocks/blockNoteState` dibiarkan (tidak tercapai sejak nav dihapus). Big Picture & Monitoring **tetap di top-nav** (tidak disentuh).

## 11. Lampiran C — Cloud Deployment & Dampak ke Multi-User

> Reconsideration request 2026-11-27: "pertimbangkan lagi soal multiuser, kalau nanti nya deployed to cloud server gimana… waktu itu pernah cek soal cloudflare pages, dan ada lagi lain, untuk handle login dll". Cek sebelumnya = studi stack Cloudflare Pages · Neon · Clerk · Resend · R2 (@session:default/20261101_193836_bbc0f7 — konten studi lengkap tersimpan di session tersebut; file studi aslinya sudah tidak ada di disk). Fakta di bawah diverifikasi ulang 2026-11-27.

### C.1 Konstraint Arsitektur QA Browser untuk Cloud

QA Browser adalah app **berpusat filesystem**: file explorer membaca/menulis folder workspace lokal, `fs.watch` + SSE untuk live tree, atomic save, database `qa.db` (SQLite file), parser TSV lokal. Implikasi:

- **Cloudflare Pages/Workers (serverless edge) TIDAK cocok langsung** — tidak ada persistent filesystem, `fs.watch` tidak ada, SQLite file tidak jalan (butuh D1/Neon), SSE butuh Durable Objects. Deploy ke sana = **rework besar** (dokumen → R2, db → D1/Neon, watcher → polling/R2 events) — tidak sepadan untuk tool internal.
- "Deploy ke cloud server" yang paling masuk akal untuk app ini = **VPS cloud** (app jalan apa adanya: filesystem + SQLite tetap bebas), opsional di depani Cloudflare (Tunnel/Access) untuk login & proteksi.

### C.2 Opsi Deploy + Siapa yang Handle Login

| Opsi | Hosting | Login ditangani | Role/ACL app | Biaya | Effort | Catatan |
|------|---------|-----------------|--------------|-------|--------|---------|
| 1. VPS + auth sendiri | VPS (Hetzner/DO/EC2, ±$4–6/bln) | App sendiri — Fase C (session token + scrypt) | Penuh di app (C3–C5) | Termurah | Ikut Fase C | Paling sederhana & portable; HTTPS via Caddy/Let's Encrypt atau CF Tunnel |
| 2. VPS + **Cloudflare Tunnel + Access** | VPS di belakang Tunnel (tanpa port publik) | **Cloudflare Access (Zero Trust)** — SSO Google/email OTP, MFA, device posture; **free s/d 50 user** (hard cap; lebih = $7/user/bln, verified 2026-11-27) | App mapping `Cf-Access-Authenticated-User-Email` → role/workspace (C3–C5 tetap) | **$0** (≤50 user) | Sedang | Login/MFA di-managed Cloudflare; app tidak simpan password; ideal tim internal |
| 3. VPS + **Clerk** | VPS | **Clerk** via `@clerk/express` (`clerkMiddleware()` + `requireAuth()` — SDK Express resmi, verified docs) — email/social/passkey/MFA, managed user directory | Mapping Clerk userId/email → role/workspace | $0 (≤50k MRU), Pro $25/bln | Sedang | Butuh koneksi keluar VPS→Clerk; exit cost = data user di Clerk |
| 4. Full serverless (Pages + D1/Neon + R2 + Clerk) | Cloudflare Pages/Workers | Clerk | App (D1/Neon) | $0–130/bln | **Tinggi** | Rework besar sesuai C.1 — hanya sepadan kalau jadi produk publik |

### C.3 Rekomendasi (bertahap, tidak mengunci)

1. **Fase C tetap dibangun dulu apa adanya** (session token + scrypt + ACL per-workspace) — desain portable, jalan di LAN maupun VPS; role/ACL workspace tetap milik app (tidak disediakan layanan luar).
2. **Saat pindah ke cloud:** VPS + **Cloudflare Tunnel** (HTTPS gratis, tanpa port publik); kalau mau login di-managed → tambah **Cloudflare Access** (gratis ≤50 user) sebagai lapis luar, Fase C beralih ke mode "trust Access header" (mapping email → role). **Dengan Opsi 2, Clerk TIDAK diperlukan** (Access sudah menangani login/SSO/MFA; user dikelola di Zero Trust + IdP) — Clerk hanya cadangan jika user >50 atau butuh user-management kaya (self-serve signup, organizations, passkeys UI).
3. **Hindari** full-serverless Pages untuk QA Browser (konstraint C.1) kecuali ada keputusan menjadikannya produk publik.
4. Wajib saat cloud: HTTPS-only `Secure` cookie, CSRF, rate-limit per IP (hormati `X-Forwarded-For` dari proxy), backup otomatis `qa.db` + folder dokumen (mis. rclone/Litestream → R2), fail2ban.

### C.4 Peta Dokumen "Secure MCP servers" ke Opsi 2 (dipelajari 2026-11-27)

> Sumber: https://developers.cloudflare.com/cloudflare-one/access-controls/ai-controls/secure-mcp-servers/ (Cloudflare docs). Dokumen itu untuk **MCP server** (client = AI agent yang butuh OAuth) — bukan resep langsung untuk web app, tapi blok penyusunnya = fondasi Opsi 2.

| Elemen di dokumen Secure MCP | Implementasi Opsi 2 untuk QA Browser |
|---|---|
| Access policies + IdP + "Apply instant authentication" | Konfigurasi **Access application (self-hosted)** untuk hostname QA Browser (via Tunnel) — pola utama, bukan MCP portal |
| Server "sudah handle OAuth sendiri" vs "trust Access" | Analog pilihan mode: Fase C (auth app sendiri) bisa hidup berdampingan — hindari double-manage |
| Access sebagai **OIDC provider** (authorization/token/JWKS endpoint — pola "SaaS-managed") | Client **non-browser** (Hermes agent, automation): OAuth ke Access → `access_token` → panggil `/api/*`. Alternatif machine-to-machine lebih sederhana: **Service Tokens** (`Cf-Access-Client-Id`/`Cf-Access-Client-Secret`) |
| Forward `Cf-Access-Jwt-Assertion` sebagai `Cf-Access-Token` (Linked App Token) | Antara app yang sama-sama di belakang Access (QA Browser ↔ app lain); Linked App Token juga bisa antar self-hosted app |
| MCP Portals (customer-managed) | Hanya jika nanti expose **MCP server** (mis. agent AI query QA Browser) — bukan untuk UI browser |

**Resep inti middleware `requireAccessAuth` (verified via CF docs "Validate JWTs" + reference architecture "identity-gated edge"):**
1. Baca `Cf-Access-Jwt-Assertion` (fallback cookie `CF_Authorization`).
2. Verifikasi **RS256** via JWKS `https://<team>.cloudflareaccess.com/cdn-cgi/access/certs` (paket `jose`), `issuer` = team domain, `audience` = AUD tag aplikasi, wajib claim `exp`/`iss`/`aud`.
3. Email dari claim → mapping role/workspace ACL (C3–C5 tetap milik app).
4. **Jangan percaya header identitas tanpa validasi JWT** — "A client-supplied identity header alone is not trusted" (CF reference architecture).
5. Origin (VPS) hanya menerima koneksi dari Tunnel/Cloudflare agar header tidak bisa dipalsukan langsung.

**Alur:** user → Cloudflare Access (login + policy) → Tunnel → VPS:3001 → QA Browser validasi JWT → mapping email→role. Endpoint login app (C1–C2) opsional di mode ini. Caveat: cap 50 user tetap; SSE/live-tree perlu smoke test via Tunnel saat implementasi.

### C.5 Siapa Handle Apa: Login vs Manajemen Akses (klarifikasi 2026-11-27)

> Pertanyaan user: "login itu handle oleh app atau pakai cloudflare? kalau sebagai superadmin (saya) yg daftarin user siapa yg bisa akses berarti handle app kan?" — **benar.** Pemisahan tegas:

| Tahap | Ditangani | Dikelola superadmin di |
|---|---|---|
| Halaman login + verifikasi identitas (SSO Google / One-time PIN, MFA) | **Cloudflare Access** | — |
| Pintu kasar: email/grup mana yang boleh melewati Access (policy) | **Cloudflare Access** | Zero Trust dashboard |
| Cocokkan email → tabel user lokal; email tak terdaftar → 403 | **App** | — |
| **Registrasi user, role (admin/viewer), grant/revoke per-workspace** | **App** | Settings → Users & Access |
| Audit, optimistic lock, rate-limit aplikasi | **App** (C3–C5) | — |

**Aturan main:** app TIDAK pernah pegang password (login = Cloudflare); **app = sumber kebenaran user/role/workspace** — superadmin mendaftarkan user hanya di app. Policy Access dibuat **kasar tapi aman** (mis. semua akun Google organisasi / grup) dan **app yang menolak email yang belum terdaftar (403)** — satu tempat pendaftaran. Opsi defense-in-depth: duplikasi allowlist per email juga di policy Access (lebih aman, tapi daftar dikelola di dua tempat).

**Registrasi = SUPERADMIN-ONLY (konfirmasi user 2026-11-27):** hanya superadmin yang bisa mendaftarkan/mengundang/mencabut user; **member TIDAK bisa** daftar sendiri (tanpa self-signup) maupun mengundang orang lain. Menu Users & Access = admin-only (konsisten dengan gate UI existing: viewer tidak melihat Settings).

**Varian TANPA Cloudflare Access (pertanyaan user 2026-11-27):** = **Fase C penuh** (C1 session token + C2 hash scrypt wajib) — app menyediakan login sendiri (halaman login + password hash + session + reset oleh superadmin), MFA tidak ada bawaan (opsional TOTP nanti), tanpa batas user, tanpa dependency eksternal, bisa jalan LAN/offline. Registrasi user + role + workspace tetap di app (sama seperti mode Access). Konsekuensi: keamanan penuh di tangan app (C2 + C5 + C6). Catatan: **"tanpa Access" tidak berarti tanpa Cloudflare** — **Cloudflare Tunnel tetap boleh dipakai murni untuk networking/HTTPS** (gratis, VPS tanpa port publik) tanpa lapis Access; untuk LAN-only bahkan Tunnel tidak perlu. Access hanya memangkas urusan password/MFA/lupa-password dengan tukar dependency + cap 50 user.

### C.6 Dampak ke Fase C

- C1–C5 tetap relevan di semua opsi (middleware enforcement, audit, optimistic lock, ACL).
- **Varian dengan Opsi 2/3:** auth eksternal menggantikan login+password app — C1 (session token) dapat diganti validasi trust-header/JWT, C2 (hash password) tidak perlu; C3–C5 tetap wajib.
- Tambahan baru: **C6. Cloud hardening** (secure cookie, CSRF, trusted-proxy rate limit, backup otomatis) — masuk tabel Fase C.

### C.7 Catatan DB untuk Cloud (riset 2026-11-27)

> Pertanyaan user: "untuk DB nya cloudflare juga sediain ga?". Fakta verified via dokumentasi resmi CF + changelog (limit free D1 di-hard-fail sejak 1 Sep 2026).

| Produk Cloudflare | Fungsi | Free tier | Cocok untuk QA Browser? |
|---|---|---|---|
| **D1** (serverless SQLite) | DB SQL milik CF | 5 GB total/akun · 5M rows read/hari · 100K rows write/hari · max 500 MB/db · 10 db — **hard-fail** lewat limit harian (sejak 2026-09-01) | **Tidak** untuk jalur VPS: akses dari luar Workers hanya via REST API (dokumen CF: "best suited for administrative use", kena rate limit global) atau harus bikin proxy Worker — tiap query = HTTP round-trip. Hanya masuk akal untuk Opsi 4 (serverless penuh, sudah ditolak) |
| **Hyperdrive** | Bukan DB — connection pooler untuk Postgres/MySQL eksternal (Neon/Supabase/PlanetScale) | — (fitur Workers) | Hanya jika pindah ke Postgres + pakai Workers |
| **R2** | Object storage, egress $0 | 10 GB | **Ya — sebagai tujuan backup** `qa.db` + folder dokumen (C6) |
| KV / Durable Objects | Key-value / edge state | ada | Tidak relevan untuk model data QA Browser |

**Keputusan DB untuk Opsi 2:** tetap `qa.db` (SQLite file) di VPS — nol perubahan kode, latency lokal, konsisten dengan arsitektur filesystem-centric (fs.watch + atomic save). Cloudflare "ikut menampung" lewat **backup otomatis ke R2** (rclone/Litestream). Kalau nanti butuh multi-instance/managed DB → evaluasi Neon/Turso/Supabase (Postgres/libSQL), **bukan D1**.

### C.8 Cloudflare Tidak Punya VPS — Opsi Hosting Compute (riset 2026-11-27)

> Pertanyaan user: "cloudflare ini punya vps gratis yg bisa di pake buat qa browser ga?". Jawaban: **tidak ada** — Cloudflare tidak menjual VPS/VM (gratis maupun berbayar).

| Produk compute Cloudflare | Sifat | Verdict untuk QA Browser |
|---|---|---|
| Workers / Pages Functions | Serverless edge, tanpa proses always-on & disk persisten | Tidak (sudah dibahas C.1) |
| **Containers** (baru) | Docker di jaringan Cloudflare; **disk ephemeral** (official FAQ: sleep → fresh disk dari image; persistensi = snapshot immutable / FUSE→R2) | **Tidak layak** — file explorer (qa.db + folder dokumen + fs.watch) kehilangan state saat container tidur; FUSE→R2 bukan performa SSD untuk fs.watch/atomic write. **Tanpa free tier**: butuh Workers Paid $5/bln + meter per detik CPU/RAM/disk aktif |
| KV / R2 / D1 / Durable Objects | Storage services, bukan disk VM | — |

**Opsi VPS gratis beneran (verified 2026):**

| Provider | Spesifikasi | Durasi | Catatan |
|---|---|---|---|
| **Oracle Cloud Always Free** | 2× VM AMD micro (1GB) + ARM A1 Flex 2 OCPU/12GB RAM (1.500 OCPU-h/bln), 200 GB block storage, 10 TB egress | **Permanen** | Paling generous; kapasitas ARM sering kosong, idle bisa di-reclaim, butuh kartu untuk verifikasi |
| **Google Cloud Always Free** | 1× e2-micro (2 shared vCPU, 1GB RAM), 30 GB disk, 1 GB egress/bln | **Permanen** | Kecil tapi pasti; US-only (Oregon/Iowa/SC), tidak di-reclaim idle |
| Azure / AWS | VM kecil + credit | 12 bulan / trial | Berbatas waktu |

**Kecocokan untuk QA Browser:** bebannya ringan (Express + SQLite + file IO + fs.watch; transpile Babel di sisi browser) — e2-micro 1GB sudah mepet-layak, Oracle ARM 12GB lebih dari cukup. Kombinasi gratis yang viable: **Oracle/GCP free VM + Cloudflare Tunnel (gratis) untuk HTTPS tanpa port publik**. Praktis anti-ribet untuk kerja rutin: VPS berbayar ±$4–6/bln (Hetzner/DO).

### C.9 Opsi HOME SERVER (riset + plan 2026-11-27)

> Pertanyaan user: "kalau pakai home server gimana? coba research dan plan, perbandingannya jg".

**Akses dari internet (kunci utama):** **Cloudflare Tunnel (`cloudflared`)** — koneksi **outbound-only** dari rumah ke edge Cloudflare: **tembus CGNAT** (banyak ISP rumah pakai CGNAT → port forwarding tidak bisa), tanpa IP statis, IP rumah tersamar, HTTPS gratis + DDoS filtering. Alternatif: **Tailscale** (VPN mesh privat — free hanya **3 user**, kurang untuk 4 akun QA Browser existing) atau DDNS+port forward (TIDAK disarankan: rapuh, IP rumah terekspos, patah oleh CGNAT). Dengan Tunnel + Cloudflare Access → **persis Opsi 2 dengan "VPS" diganti home server**.

**Perbandingan hosting untuk QA Browser:**

| | **Home server** (mini PC/laptop lama + Tunnel) | Cloud free VM (Oracle/GCP + Tunnel) | VPS berbayar + Tunnel | Laptop sekarang (LAN saja) |
|---|---|---|---|---|
| Biaya bulanan | ±Rp 16–42rb listrik (15–40W @±Rp1.450/kWh ≈ $1–2,5) | $0 | ±$4–6 | listrik laptop |
| Biaya awal | Rp 1,5–3jt mini PC bekas / **$0 jika hardware sudah ada** | $0 (butuh kartu) | $0 | $0 |
| Akses lintas lokasi | ✅ via Tunnel | ✅ via Tunnel | ✅ via Tunnel | ❌ hanya LAN/VPN |
| Eksposur keamanan | ✅ nol inbound port | ✅ sama | ✅ sama | — |
| Reliabilitas | ⚠️ mati listrik/internet/router = down; hardware = tanggung jawab sendiri | VM datacenter; Oracle bisa reclaim idle | ✅ terbaik (UPS/redundansi/SLA) | tergantung laptop |
| Storage dokumen | ✅ TB murah (HDD lokal) | 30–200 GB | 25–80 GB (nambah bayar) | terbatas |
| Kontrol data | ✅ data di rumah | di cloud | di cloud | ✅ |
| Performa user LAN | ✅ cepat | via internet | via internet | ✅ |

**Kecocokan untuk QA Browser:** traffic rendah + dokumen besar + user sedikit → home server = pilihan yang **sangat masuk akal**, terutama bila hardware sudah tersedia; data (PRD/test case internal) tetap di rumah. Kunci sukses: **Tunnel (jangan port-forward)** + backup R2 + auto-restart.

**Plan deploy home server (est. 3–5 jam, di luar Fase C):**
1. Hardware: laptop lama / mini PC bekas (≤15W, **SSD** — jangan SD card untuk SQLite), always-on + auto-start saat listrik pulih.
2. Runtime: Debian/Ubuntu Server (atau Windows) + Node LTS + PM2/systemd auto-restart + NTP.
3. Migrasi QA Browser: repo + `Setup/` + `qa.db` + folder dokumen workspace.
4. Akses: `cloudflared` → `qa.<domain>` (HTTPS otomatis, tanpa port terbuka) + **Cloudflare Access** (login, Opsi 2) — atau Tailscale bila user ≤3 dan ingin sepenuhnya privat.
5. Keamanan: Fase C tetap (role/ACL app) + C6 hardening; larangan port-forward.
6. Backup: rclone harian `qa.db` + folder dokumen → R2 + uji restore.
7. Reliabilitas: auto-restart on crash/boot, UPS kecil (opsional), uptime monitor via URL publik.

**Verdict:** home server ≈ setara cloud free VM dalam biaya (bahkan lebih murah jangka panjang bila hardware sudah ada), menang di storage & kontrol data, kalah di reliabilitas. Untuk tool QA internal ini direkomendasikan **home server + Cloudflare Tunnel + Access**; VPS berbayar dipilih bila butuh ketersediaan kerja tim harian yang tidak boleh turun.

## 12. Referensi

- Change Intake Brief: `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-change-intake-brief.md`
- Review multi-user 2026-10-06: `summary/2026-10-06-qa-browser-login-multiuser-review.md`
- Studi stack Cloudflare Pages · Neon · Clerk · Resend · R2 (2026-11-01): @session:default/20261101_193836_bbc0f7
- Fakta Cloudflare Access free ≤50 user + `@clerk/express` — diverifikasi via dokumentasi resmi 2026-11-27
- Skill pemeliharaan tool: `qa-browser-setup-dashboard`
- Evidence kode: `server.js:17,146-150,483-509,517-541,932-977,1052,2486-2573,2576-2583`, `Test/testcase-browser.html:~815-910,5783,6962-6978,7138,8628`, `scripts/import.js`, `scripts/mirror.js:13-17`, `Setup/users.yaml`, `Setup/rules-config.yaml`
