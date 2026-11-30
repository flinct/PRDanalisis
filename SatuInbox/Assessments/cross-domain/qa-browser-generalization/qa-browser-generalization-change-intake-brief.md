# Change Intake Brief: QA Browser Generalization (Multi-Workspace Doc + Multi-User)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request langsung (chat 2026-11-27): "cek repo qa browser, saya mau kembangin biar bisa terima other doc selain satuinbox, biar general dipakai nya, dan kalau bisa multiple user — plan dan analisa"
> **Artifact Path:** `Assessments/cross-domain/qa-browser-generalization/qa-browser-generalization-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
> **Supporting Context:** `summary/2026-10-06-qa-browser-login-multiuser-review.md`, skill `qa-browser-setup-dashboard`
> **Tanggal Intake:** 2026-11-27
> **Status:** Scoped (plan + analisa diminta user; implementasi menunggu approval scope)

---

## 0. Ringkasan Update Brief

- Initial version. Intake untuk perubahan tooling workspace (QA Browser), bukan PRD produk SatuInbox.
- Scope dipecah jadi 3 workstream (lihat §3) karena objective, risiko, dan jalur delivery berbeda.

---

## 1. Request Snapshot

**Request Summary:** QA Browser (`server.js` + `Test/testcase-browser.html`) harus berhenti terkait SatuInbox/PRDanalisis saja: (a) bisa menerima/mengelola dokumen dari proyek lain, (b) dipakai secara umum (general), (c) mendukung multiple user.

**Business Problem:** Saat ini seluruh dokumen terkunci ke satu root workspace (`PRDanalisis`, `BASE = __dirname`) dengan taksonomi folder hardcode dan satu identitas login semu. Tool tidak bisa dipakai untuk proyek lain, dan "multi-user" yang ada hanya label UI tanpa enforcement.

**Target User / Role / Stakeholder:** Dany Christian (PM, owner tool) + QA/rekan tim yang butuh workspace dokumen per proyek; kemungkinan user lintas proyek (mis. Lincah/crikket/dokumen eksternal).

**Expected Outcome:** QA Browser = tool QA/dokumen general: multi-workspace (banyak proyek/dokumen), intake dokumen lebih luas, multi-user dengan pembagian hak nyata.

**Urgency / Why Now:** Kebutuhan langsung user (demand screen **L3** — workflow blocker: tool tidak bisa menerima dokumen di luar SatuInbox). Lanjut ke klasifikasi.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `MIXED_REQUEST` → dipecah: (A) `NEW_CAPABILITY` multi-workspace doc, (B) `ADDITIVE_IMPROVEMENT` intake/format dokumen, (C) `NEW_CAPABILITY` + `BEHAVIOR_CHANGE` multi-user auth |
| Demand Level | L3 (workflow blocker, diminta owner langsung) |
| Proportionality Lane | A/B: **Standard** (local tool, reversible). C: **Governed-lite** (security-sensitive → butuh review keamanan sebelum rollout, kredensial rotasi) |
| Affected System | Tooling internal `PRDanalisis` (server.js 2.608 baris, testcase-browser.html 9.551 baris, 13 module JSX, scripts/*, Setup/*, qa.db) |
| Affected Users | Semua pemakai QA Browser di LAN (4 akun existing di `Setup/users.yaml`) |

---

## 3. Pecahan Workstream

| WS | Objective | Kepemilikan Risiko | Delivery |
|----|-----------|-------------------|----------|
| A — Multi-workspace doc source | Registry workspace (root + taksonomi + feature flags), API & client scoped per workspace, SatuInbox = workspace default | Regresi UI/existing flow | Strangler: refactor berdampingan, default workspace = perilaku lama |
| B — Doc intake generalisasi | Upload API, format file lebih luas (docx/pdf/xlsx), mapping skema TSV configurable, mount folder eksternal | Data model test_cases, parser | Additive per format |
| C — Multi-user | Session token server-side, hash password, enforcement role di server, updatedBy dari sesi, optimistic lock, per-workspace ACL — **varian cloud:** auth eksternal (Cloudflare Access free ≤50 user / Clerk) dapat ganti C1–C2, lihat Assessment Lampiran C | Security + concurrent edit | Big-bang auth middleware (semua mutation terdampak) |
| D — Nav & URL restructure (ditambah 2026-11-27) | Struktur nav final (Dashboard sub Overview/Roadmap/Tracker · Big Picture · Workspace · Monitoring · Memory · Settings) + URL path per halaman (`#/...`, `?ws=`) | UX/routing — tanpa perubahan data | Independen — bisa dikerjakan duluan |

---

## 4. Protected Existing Behavior (tidak boleh regresi)

- Workspace SatuInbox (10 section: Test/PRD/BRD/Assessments/Feature List/incident report/summary/Release notes/UAT/presentation) tampil & berfungsi sama.
- **File explorer Workspace (filter files, accordion section + New folder/TSV, tree folder/file, doc viewer/editor + simpan, SSE tree update) — bentuk & perilaku TIDAK berubah sama sekali**; multiproject hanya mengganti sumber data (root + sections per-workspace).
- Import TSV card-format → `test_cases` + auto-import watcher tetap jalan.
- Roadmap/Tracker/Planner/OP integration (projectId 7), gdocs mirror, Rules/Memory browser tetap jalan.
- 4 user existing tetap bisa login (dengan migrasi kredensial diam-diam di belakang).
- Perf: tree browse & first-load tidak boleh lebih lambat (constraint user: zero perf impact).

---

## 5. Dependencies & Unknowns

- **Unknown 1 (materi):** "other doc selain satuinbox" — asumsi utama = dokumen proyek lain (multi-workspace). Alternatif = format file lain / upload dari UI. Fase A+B mencakup keduanya; prioritas menunggu konfirmasi user.
- **Unknown 2:** Multi-user = trusted LAN (label saja) vs enforcement nyata. Review 2026-10-06 membuktikan enforcement saat ini NOL — asumsi: user butuh yang nyata (C).
- **Dependency:** `Setup/users.yaml` plaintext + tracked di git → rotasi password wajib saat C dijalankan.
- **Dependency:** `qa.db` schema (`test_cases.file_path`) perlu scoping workspace saat A.

---

## 6. Routing Decision

- Output sesi ini: **Assessment Report + plan** (`qa-browser-generalization-qa-assessment.md`, kini v1.1) — sesuai request "plan dan analisa". Update 2026-11-27: workstream D (nav & URL) ditambahkan setelah audit ulang; penghapusan Tracker V1 + New Request sudah dieksekusi (Assessment B.4).
- Implementasi: menunggu user memilih prioritas fase (A → C → B atau A → B → C). Rekomendasi ada di Assessment Report §7.
- Tidak ada PRD produk yang dihasilkan/diubah (ini tooling internal).
