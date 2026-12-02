# 2026-12-02 — QA Browser: path view bulan roadmap, fix live sidebar, rapihin branch worktree

**Session:** QA Browser multi-project lanjutan
**Owner:** Dany Christian (PM) · eksekusi: agent

---

## Ringkasan

Tiga pekerjaan dalam session ini:

1. **Roadmap view bulan punya path URL sendiri** — sebelumnya `monthView` state lokal murni, reload/bookmark/share selalu balik ke All View.
2. **Fix sidebar live (SSE)** — bug asli: koneksi SSE dibuka sekali saat mount; kalau app dibuka sebelum login, server balas 401 dan EventSource tidak pernah pulih → sidebar tidak pernah live tanpa refresh penuh.
3. **Rapihin branch worktree `wt/t_b74edaad`** (team-inbox re-audit, kerja September) — konten di-fold ke main lalu worktree + branch (lokal & remote) dihapus.

---

## 1. Path khusus view bulan

Format: `#/dashboard-v2/roadmap/<qLabel>/<mi>` (contoh `#/dashboard-v2/roadmap/Q1-2027/0`).

- `parseHash` mengembalikan `detail` (segmen ke-3+), `navToHash` menulis segmen dari `window.__rmMonthPath`.
- `RoadmapPage` init `monthView` dari hash (deep link) dan menulis balik via `history.replaceState` (bukan pushState — klik antar-bulan tidak menumpuk riwayat Back).
- Slug pakai `-` bukan `%20` (`Q1-2027`).
- All View menghapus segmen (URL bersih).

Verifikasi: klik bulan → URL berubah; reload tetap di bulan itu; buka URL langsung masuk month view; 0 pageerror.

## 2. Fix live sidebar (SSE)

Root cause: `useEffect` tanpa dependensi → koneksi `EventSource("/api/files/events")` dibuka saat mount (sebelum login) → 401 → permanen mati. Perbaikan di `app/testcase-browser.html`: dependensi `[user]` + auto-reconnect saat `readyState === 2`, timer dibersihkan saat cleanup.

Verifikasi: `SSE RESP 401` → `200`; `data: change` terkirim saat file berubah; file baru muncul di sidebar dalam ~1 detik tanpa refresh.

Catatan: pengukuran awal keliru (probe di halaman Dashboard, bukan Workspace) — dikoreksi setelah navigasi benar. Section sidebar bernama "Testcase" (bukan "Test Cases").

## 3. Fold & cleanup worktree team-inbox re-audit

Branch `wt/t_b74edaad` (commit 4 Sep 2026, job kanban) = audit Team Inbox surface (sidebar nav + Member Drawer) — bukan produk kerja session ini.

Yang dilakukan (struktur repo Des 2026 ≠ struktur Sep 2026):

- `Assessments/conversation/team-inbox-audit/team-inbox-audit-qa-assessment.md` (+ `versions/...-v1.0.md`) → `SatuInbox/Assessments/conversation/team-inbox-audit/`
- `summary/2026-09-04-team-inbox-re-audit.md` → `SatuInbox/summary/`
- 14 findings TI-01..TI-14 di-fold ke `SatuInbox/Assessments/audit/01-audit-master-register.md` (v2.2 → **v2.3**: section TEAM INBOX RE-AUDIT + baris statistik, total 144 → 158).
- Worktree `.worktrees/t_b74edaad` + branch lokal + branch remote dihapus.

Temuan TI ringkas: 4 reuse-confirmed (PERF-01/03/04, UX-05/06), 1 baru (PERF-05, counter N+1), 9 needs-validation (termasuk TI-06 privacy leak add-member picker, TI-14 race concurrent supervisor). Semua status `inference`/`needs-validation` karena repo FE/BE tidak ada di worktree analisa — verifikasi kode = prasyarat naik `confirmed`.

---

## Sisa / lanjutan

- Force-push GitHub (history rewrite) masih tertunda; `origin/main` diverged (commit `syncm09` di GitHub tidak ada di lokal) — koordinasi dulu sebelum force-push.
- Restart `npm start` untuk aktifkan perubahan (path bulan + SSE) di :3001.
- QA Browser: docs per task roadmap masih IndexedDB-only (belum masuk DB, belum live).
