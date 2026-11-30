# Fase A — Multi-Workspace Doc Source · PLAN RINCI

> Dokumen perencanaan (belum dieksekusi). Dibuat: 2026-11-28.
> Sumber: `qa-browser-generalization-qa-assessment.md` §Fase A (A1–A5, est. 20–26 jam).
> Tujuan: QA Browser menerima dokumen dari **banyak proyek** ("general"), bukan hanya SatuInbox —
> tanpa mengubah bentuk/interaksi file explorer yang ada, dan tanpa merusak perilaku SatuInbox.

---

## 0. Konteks & batasan yang mengikat

- **UI existing TIDAK boleh berubah** (aturan user, terutama file explorer: filter/accordion/tree/viewer). A3 = mengisi data dari sumber baru, bukan redesain.
- Konsep **workspace sudah dipakai sekarang dengan arti lain** ("Workspace" di nav = file explorer). Agar tidak ambigu, gunakan istilah **`ws` / "Sumber Dokumen"** untuk konsep baru (registry multi-root), dan pertahankan label "Workspace" untuk nav file explorer yang ada. *(Keputusan penamaan — konfirmasi di review.)*
- Fondasi keamanan sudah ada (C1–C4) dan **harus ikut bekerja per-workspace**: session gate, audit (kolom `workspace` sudah ada di `audit_log`), optimistic lock (file mtime + app_state `updatedAt`).
- Target deploy staging = laptop ini + quick tunnel (URL publik, login app). Fase A tidak menyentuh infra tunnel.

**Landasan yang sudah ada (relevan untuk A):**
- `safePath(rel)` sekarang single-root (`BASE`) — `server.js` (~baris awal `function safePath`).
- `app_state` (SQLite) menyimpan state global (planner/schedule/new-request) + `test_cases`/`automation_map`/`test_runs`/`prd_files` **tanpa kolom workspace**.
- Client `testcase-browser.html` + `Test/modules/ui-*.js` meng-hardcode daftar section (taxonomi).
- Watcher `fs.watch` + auto-import TSV/MD + SSE `/api/files/events` (broadcast global, belum scoped).

---

## A1 · Workspace Registry (est. 3–4 jam)

**Isi:** satu file konfigurasi + loader yang mendefinisikan semua sumber dokumen.

**File baru:** `Setup/workspaces.yaml`
```yaml
version: 1
active: default            # workspace yang aktif bila client tidak memilih
workspaces:
  - id: default
    name: SatuInbox
    root: .                # relatif terhadap BASE (repo root) — perilaku hari ini
    sections:              # taksonomi = 10 section yang hari ini hardcoded
      - { id: PRD,   label: PRD,   icon: "📄" }
      - { id: BRD,   label: BRD,   icon: "📄" }
      # ... (lengkapi persis = section SatuInbox hari ini)
    featureFlags: { roadmap: true, tracker: true, openproject: true, gdocs: true }
  - id: other-project
    name: Proyek Lain
    root: ../other-project-docs     # path diizinkan, wajib dalam allowlist
    sections: [ ... ]
    featureFlags: { roadmap: false, tracker: false, openproject: false }
```

**File baru:** `Scripts/workspaces.js` (module, dipakai server.js)
- `loadWorkspaces(BASE)` → baca + validasi YAML (id unik, root valid, sections array).
- **Validasi keamanan root:** setiap `root` di-resolve ke path absolut dan **wajib berada dalam allowlist** (mis. `BASE` sendiri + `BASE/../` folder yang didaftar eksplisit, atau daftar `allowedRoots` di file yang sama). Tolak root yang menembus keluar (mis. `C:\Windows`). Ini titik keamanan paling penting di A.
- `getWorkspace(id)` / `listWorkspaces()` / `resolveWsRoot(id)`.
- **Default = konfigurasi SatuInbox hari ini** → menghasilkan 10 section identik (AC A1: "Config SatuInbox menghasilkan 10 section identik hari ini").

**Acceptance A1:** load `workspaces.yaml` → workspace `default` memuat 10 section yang sama persis dengan UI sekarang; root di luar allowlist ditolak saat load.

---

## A2 · `safePath` Multi-Root + Scoping API (est. 6–8 jam)

**Isi:** `safePath` sadar-workspace + endpoint scoped + alias endpoint lama.

**Perubahan server.js:**
1. `safePath(rel, wsId)` → resolve ke `resolveWsRoot(wsId)` + `rel`, tolak `..` dan di luar root ws (bukan hanya di luar BASE). Semua pemanggil `safePath` diberi `wsId`.
2. Middleware `resolveWorkspace`: baca `req.params.wsId` (route scoped) atau `?ws=` / header, set `req.ws = { id, root, sections, flags }`. Default `default` bila tidak ada.
3. **Endpoint scoped baru** `/api/ws/:wsId/...` untuk keluarga `files*`:
   - `GET /api/ws/:wsId/files` (tree), `GET/PUT /api/ws/:wsId/files/content`, `GET /api/ws/:wsId/files/open`, `POST /api/ws/:wsId/files/mkdir`, `GET /api/ws/:wsId/files/events` (SSE).
   - `testcases*`, `tracker*`, `dashboard/*` — scoped bertahap (lihat risiko).
4. **Alias endpoint lama** `/api/files*` → `wsId=default` (AC A2: "Semua endpoint lama masih 200"). Catat di audit sebagai `workspace=default`.
5. Interaksi keamanan: `requireAuth` (C1) tetap di semua route; audit (C3) kini mengisi kolom `workspace` dengan `wsId`; optimistic lock (C4) tidak berubah (path file berbeda per ws).

**Acceptance A2:** semua endpoint lama balas 200 seperti sekarang; path di luar allowlist root ws tetap ditolak (uji `../` lintas ws + root sistem).

---

## A3 · Client Multi-Workspace (est. 6–8 jam) — **risiko tertinggi (UI jangan berubah)**

**Isi:** section dari server, workspace switcher, nav state per-ws.

1. **Hapus duplikasi hardcode sections** di `testcase-browser.html` (+ `ui-*.js`): muat dari `GET /api/workspaces` (baru) atau dari payload `files` yang sudah membawa sections. Bentuk visual section **tetap sama**.
2. **Workspace switcher** di top-nav (dropdown sederhana, konsisten dgn gaya nav yang ada). Pindah ws → ganti konteks file explorer + data.
3. **Nav state per-ws:** `qa_browser_nav_state_v1` → `qa_browser_nav_state_v1::<wsId>`. Buka 2 ws bergantian tanpa state bocor (AC A3).
4. **Feature flags:** module roadmap/tracker/OP/gdocs hanya render bila `featureFlags[ws]` true. Untuk `default` (SatuInbox) semua true → tampil persis seperti sekarang.
5. **Constraint keras:** file explorer (filter/accordion/tree/viewer) bentuk & interaksi identik — hanya sumber data sections/tree yang berubah.

**Acceptance A3:** buka 2 workspace bergantian tanpa kebocoran state; workspace SatuInbox tampil **sama persis**; file explorer tidak berubah.

---

## A4 · `qa.db` Migration `workspace_id` + Watcher/SSE scoped (est. 2–3 jam)

**Isi:** kolom workspace di DB + watcher/SSE per ws.

1. Tambah kolom `workspace_id TEXT DEFAULT 'default'` ke `test_cases`, `automation_map`, `test_runs`, `prd_files`. Untuk `app_state`: scope key (`<key>::<wsId>`) atau kolom `workspace_id`.
2. **Backfill** baris existing → `'default'` (idempoten; aman dijalankan berulang).
3. **Watcher + SSE scoped:** `fs.watch` per root ws; event tree di-tag `wsId`; `GET /api/ws/:wsId/files/events` hanya kirim perubahan ws itu.
4. Auto-import TSV/MD mengisi `workspace_id` sesuai root asal.

**Acceptance A4:** auto-import & tree update bekerja di **semua** workspace; baris lama tetap terbaca (default).

---

## A5 · Regression Pass SatuInbox (est. 3 jam)

Checklist hijau, **nol perubahan perilaku yang tidak diminta**:
- Sidebar + file explorer (filter/accordion/tree/viewer) identik.
- Editor MD & TSV card (termasuk simpan + optimistic lock C4) berfungsi.
- Tracker, Roadmap, Planner, Cost, Monitoring, Memory, Settings.
- Google Docs mirror (bila `gdocs` flag on).
- Rules/Memory managed-doc (hash/save).
- Audit (C3) & user management tetap jalan.
- Cross-workspace: ganti ws → data bersih, tanpa state bocor.

---

## Urutan & dependensi

```
A1 (registry+loader) ──► A2 (safePath multi-root + API scoped + alias)
                              │
                              ├──► A3 (client: sections/switcher/nav/flags)
                              │
                              └──► A4 (qa.db workspace_id + watcher/SSE)
                                        │
                                        └──► A5 (regression pass)
```
- **A2 sebelum A3/A4** (server scope dulu, baru client & DB).
- A3 & A4 bisa paralel setelah A2.
- A5 paling akhir.

**Setelah A:** C5 (ACL **user × workspace × role**) paling tepat dikerjakan di atas registry A1 + scope A2 (mapping user→ws→role sudah punya "wadah"). C6 hardening saat jalur cloud.

---

## Risiko & mitigasi

| Risiko | Severity | Mitigasi |
|---|---|---|
| **Path traversal / root escape** (workspace root membaca disk sembarang) | CRITICAL | Allowlist `allowedRoots` eksplisit + validasi resolve saat load + uji `../` di A2 |
| **UI file explorer berubah** (melanggar aturan user) | MAJOR | A3 = ganti sumber data saja; regression visual (screenshot) di A5; jangan sentuh CSS/interaksi |
| **Sections hardcode di banyak tempat** → bocor/terlewat | MAJOR | Audit dulu semua titik hardcode sections (grep) sebelum A3; satu sumber (server) |
| **Migration qa.db merusak data existing** | MAJOR | Kolom `DEFAULT 'default'` + backfill idempoten; backup `qa.db` sebelum migration; uji di copy dulu |
| **Watcher kebanyakan folder** → import berat / SSE noisy | MINOR | Per-root watcher; scoping SSE; opsi `watch: false` per ws |
| **Feature flags salah** → module hilang untuk ws yang butuh | MINOR | Default `default` semua true; verifikasi A5 |
| Istilah "Workspace" ambigu (nav vs konsep baru) | MINOR | Pakai "Sumber Dokumen"/`ws`; konfirmasi penamaan saat review |

---

## Estimasi (bottom-up, jam-orang)

| Task | Est. |
|------|------|
| A1 Registry + loader + validasi root | 3–4h |
| A2 safePath multi-root + API scoped + alias | 6–8h |
| A3 Client (sections/switcher/nav/flags) | 6–8h |
| A4 qa.db migration + watcher/SSE scoped | 2–3h |
| A5 Regression pass | 3h |
| **Total** | **20–26h** |

---

## Keputusan yang perlu dikonfirmasi sebelum eksekusi

1. **Penamaan:** konsep baru disebut "Sumber Dokumen" / `ws` (nav "Workspace" tetap untuk file explorer) — OK?
2. **`allowedRoots`:** workspace baru boleh dari mana? (a) subfolder dalam repo, (b) folder saudara `Desktop/...`, atau (c) path bebas yang didaftar admin. Rekomendasi: (b) dengan allowlist eksplisit.
3. **Scope `app_state`:** pakai kolom `workspace_id` (lebih rapi, perlu migration) atau suffix key `<key>::<wsId>` (tanpa migration, mirip pola `planner_people_v1::<vid>` yang sudah ada)? Rekomendasi: **suffix key** — konsisten dgn pola existing, migration minim.
4. **Workspace pertama non-SatuInbox:** contoh nyata apa yang mau didaftarkan dulu (untuk A5 nyata, bukan dummy)?
