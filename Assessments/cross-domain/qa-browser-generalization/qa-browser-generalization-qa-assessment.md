# Assessment Report: QA Browser Generalization — Multi-Workspace Doc & Multi-User

> **Assessment Type:** Type 1 — Feature Development Analysis (+ elemen Type 3 interconnection)
> **Owner:** Analyst (Dany Christian, PM — requester & decision owner)
> **Source Input:** User request 2026-11-27 ("terima other doc selain satuinbox, general, multiple user — plan dan analisa")
> **Source Change Intake Brief:** `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-change-intake-brief.md`
> **Assessment Artifact Path:** `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-qa-assessment.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`, `Rules/core/task-router.md`
> **Reference Context:** `summary/2026-10-06-qa-browser-login-multiuser-review.md`, skill `qa-browser-setup-dashboard`, source code `server.js` + `Test/testcase-browser.html` + `Test/modules/*` + `scripts/*` + `Setup/*` (semua verified read langsung 2026-11-27)
> **Tanggal Analisa:** 2026-11-27
> **Status:** Draft

---

## 0. Ringkasan Perubahan Analisa

- Initial version.
- Keputusan yang diusulkan: **PROCEED_WITH_CAUTION** — generalisasi layak dilakukan dengan pola *strangler* (workspace SatuInbox jadi workspace default), tapi multi-user TIDAK boleh diklaim selesai tanpa enforcement server-side (bukti: review 2026-10-06).

---

## 1. Overview

**Feature / Issue:** QA Browser (dashboard QA/workspace PRDanalisis) saat ini single-workspace dan single-trust-domain. User ingin: (1) menerima dokumen di luar SatuInbox, (2) dipakai general, (3) multi-user.

**Objective:** QA Browser menjadi tool QA/dokumen lintas proyek dengan multi-user terkontrol, tanpa regresi ke flow SatuInbox yang ada.

**Business Context:** Tool ini sudah jadi pusat kerja QA (roadmap, tracker, test cases, monitoring, docs browser) tapi seluruh kontrak datanya hardcode ke struktur repo PRDanalisis. Setiap proyek baru = tidak bisa dilayani.

**Change Class / Routing:** COMPOSITE → 3 workstream (A multi-workspace, B doc intake, C multi-user) — lihat brief.

**Protected Existing Behavior:** Semua flow SatuInbox (brief §4) — 10 section, TSV import, OP roadmap/tracker, gdocs mirror, 4 user existing.

**Scope In:**
- Analisa arsitektur & coupling (dokumen ini)
- Target design + phased plan + estimasi jam + risk matrix
- Rekomendasi keputusan untuk user

**Scope Out:**
- Implementasi (menunggu approval prioritas fase)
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
    M["Test/modules/*.js — 13 module JSX<br/>overview · workspace · roadmap · planner<br/>tracker v1/v2 · monitoring · memory<br/>cost · settings · new-request · error-analyzer"]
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
3. Feature flags per workspace: `roadmap`, `tracker`, `opIntegration`, `gdocsMirror`, `prdAuthors` hanya ON untuk SatuInbox — modul berat tidak dipaksa general.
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

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| A1. Workspace registry (`Setup/workspaces.yaml` + loader; rootPath allowlist; sections/taksonomi per workspace; featureFlags) | 3–4h | Config SatuInbox menghasilkan 10 section identik hari ini |
| A2. `safePath` multi-root + scoping API (`/api/ws/:wsId/files*`, dll) + alias endpoint lama → `default` | 6–8h | Semua endpoint lama masih 200; path di luar allowlist tetap ditolak |
| A3. Client: sections dari server config (hapus duplikat hardcode), workspace switcher, nav state per-workspace (`qa_browser_nav_state_v1` → scoped) | 6–8h | Buka 2 workspace bergantian tanpa state bocor; workspace SatuInbox tampil sama persis; **file explorer (filter/accordion/tree/viewer) bentuk & interaksi TIDAK berubah** |
| A4. `qa.db` migration `workspace_id` + watcher/SSE scoped | 2–3h | Auto-import & tree update bekerja di semua workspace |
| A5. Regression pass SatuInbox (sidebar, editor, tracker, roadmap, gdocs, rules/memory) | 3h | Checklist hijau; nol perubahan perilaku yang tidak diminta |

### Fase C — Multi-User (prioritas 2) ≈ **16–23 jam**

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| C1. Session token (random, tabel `sessions`, cookie httpOnly) + middleware `requireAuth`/`requireAdmin` di SEMUA mutation | 6–8h | curl tanpa token → 401 di semua mutation; viewer ditolak 403 di mutation admin |
| C2. Hash password scrypt + rotasi semua kredensial + `users.yaml` → lokasi non-git (mis. `Setup/.local/`) | 2–3h | Login sukses dengan password baru; password lama tidak berlaku; file tidak tracked |
| C3. `updatedBy` dari sesi server + tabel `audit_log` (siapa, apa, kapan, workspace) | 2–3h | Log terisi tanpa input client |
| C4. Optimistic lock: client kirim `updatedAt`, server tolak 409 | 3–4h | Dua edit bersamaan → yang kalah dapat 409 + data tidak hilang |
| C5. Login rate-limit/lockout + per-workspace ACL (user × workspace × role) | 3–5h | Brute-force terkunci; user hanya melihat workspace yang di-grant |

### Fase B — Doc Intake Lanjutan (prioritas 3) ≈ **15–20 jam**

| Task | Est. | Acceptance Criteria |
|------|------|---------------------|
| B1. Upload API (multipart) ke folder workspace + validasi tipe/size | 3–4h | File ter-upload via UI, muncul di tree, SSE update |
| B2. Format lanjutan: preview docx/pdf/xlsx read-only | 6–8h | Tiga format tampil terbaca di viewer |
| B3. Column mapping TSV/CSV per workspace (generalisasi `import.js`) | 4–6h | TSV non-card-format bisa diimpor via mapping config |
| B4. Mount folder eksternal tambahan (allowlist admin) | 2–3h | Folder di luar root repo bisa di-register dan dibrowse |

**Total ≈ 51–69 jam** (A+C dulu ≈ 36–49 jam untuk kondisi "general + multi-user" yang aman).

---

## 7. Urutan Eksekusi yang Direkomendasikan

**A → C → B.** Alasan:
- A memberi konsep workspace yang menjadi dasar ACL per-workspace di C.
- C menutup risiko keamanan yang saat ini terbuka lebar (LAN tanpa auth) — makin cepat makin baik begitu tool dipakai lebih dari satu orang.
- B paling aman dikerjakan di atas fondasi A+C (upload butuh auth + workspace target).

Selama B belum dikerjakan, "terima other doc" sudah terpenuhi lewat A: dokumen proyek lain bisa ditaruh di folder workspace baru yang di-register.

---

## 8. Open Questions (keputusan user)

1. **Prioritas "other doc":** dokumen proyek lain (diasumsikan utama) vs format file lain vs upload via UI? — rekomendasi: A dulu (proyek lain), B menyusul.
2. **Multi-user:** cukup trusted-LAN dengan label, atau enforcement penuh (rekomendasi: penuh, jalur C)?
3. **Deploy target:** tetap single-machine LAN, atau nanti diakses lintas jaringan? (mempengaruhi kebutuhan HTTPS/cookie secure di C)
4. Modul roadmap/tracker/OP tetap khusus SatuInbox (rekomendasi, via feature flags) — setuju?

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
    features: { roadmap: true, tracker: true, planner: true, opIntegration: true,
                gdocsMirror: true, prdAuthors: true }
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
    features: { roadmap: false, tracker: false, planner: false, opIntegration: false,
                gdocsMirror: false, prdAuthors: false }
    schemaMap: generic-tsv            # column mapping (fase B)
```

### A.3 Kontrak Perubahan per Lapisan

| Lapisan | Hari ini | Sesudah |
|---------|----------|---------|
| File access | `safePath(rel)` → `BASE` tunggal (`server.js:146-150`) | `safePath(wsId, rel)` → `registry[wsId].rootPath` + validasi `allow_roots` |
| API | `/api/files*`, `/api/testcases*` global | `/api/ws/:wsId/...`; **endpoint lama = alias ke `default_workspace`** (fase transisi, nol regresi) |
| Sections | `SECTIONS` hardcode server + duplikat client (`testcase-browser.html:~815-910`) | Server kirim per workspace (`GET /api/workspaces`); client hapus duplikat |
| DB | `test_cases`, `test_runs`, `app_state` tanpa scope | Kolom `workspace_id DEFAULT 'default'` (migration additive) + key `app_state` = `ws:<id>:<key>` |
| Watcher/SSE | `fs.watch` SECTIONS global (`server.js:2486-2573`) | Watch per workspace root; event SSE di-tag `wsId`, client filter |
| Nav state | `qa_browser_nav_state_v1` tunggal (`testcase-browser.html:6962`) | Per workspace: `qa_browser_nav_state_v1:<wsId>` |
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

### B.3 Rencana Deprecasi (belum dieksekusi — menunggu approval)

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

## 11. Referensi

- Change Intake Brief: `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-change-intake-brief.md`
- Review multi-user 2026-10-06: `summary/2026-10-06-qa-browser-login-multiuser-review.md`
- Skill pemeliharaan tool: `qa-browser-setup-dashboard`
- Evidence kode: `server.js:17,146-150,483-509,517-541,932-977,1052,2486-2573,2576-2583`, `Test/testcase-browser.html:~815-910,5783,6962-6978,7138,8628`, `scripts/import.js`, `scripts/mirror.js:13-17`, `Setup/users.yaml`, `Setup/rules-config.yaml`
