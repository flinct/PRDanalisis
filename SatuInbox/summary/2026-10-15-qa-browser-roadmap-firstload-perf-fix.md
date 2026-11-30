# 2026-10-15 — QA Browser Roadmap: Fix First-Load Lag (OP Work-Packages Fetch)

**Tipe:** Bug Fix / Performance
**Author:** Dany Christian (PM) · dieksekusi agent
**Status:** Selesai — terverifikasi

---

## Masalah

Halaman QA Browser → **Roadmap** punya jeda lama saat first load. Hasil diagnosa + pengukuran langsung ke server (port 3001):

| Endpoint saat mount Roadmap | Sebelum |
|---|---|
| `/api/dashboard/openproject/work-packages?all=1&includeClosed=1` | **12.5–13.4s** ⚠️ |
| relations/all, meta, available-assignees, seed file | 0.03–0.33s (bukan bottleneck) |

### Rantai sebab
1. `server.js` `fetchAllOpenProjectWorkPackages` — paginasi **sekuen­sial**: 1.547 WP (project 7, incl. closed) ÷ 200/page = 8 request HTTPS berurutan ke OpenProject, masing-masing ~1.5s (latensi OP untuk query besar + filter + sort).
2. Endpoint juga fetch page-1 paralel (`pageData`) yang redundan (filter+sort identik dengan aggregate).
3. `ui-roadmap.js:2299` — render baris di-gate: kalau IDB `op_cache_v1` kosong (first visit), UI menampilkan "Loading OP work packages…" sampai fetch selesai → jeda terasa.
4. `refreshOpCache()` dipanggil tiap mount RoadmapPage → request 13s itu terjadi di setiap visit (blocking hanya saat cache IDB dingin).

## Perubahan (Fix A + B, `server.js`)

**A — Paralelisasi + hilangkan fetch redundan:**
- `fetchAllOpenProjectWorkPackages` (server.js:209): page-1 dulu (butuh `total`), sisanya paralel batch `PARALLEL=8`.
- Endpoint `/api/dashboard/openproject/work-packages`: buang `pageData` (round-trip redundan); `workPackages` (paged slice) kini di-derive dari `aggregate.rows.slice(offset, offset+pageSize)` — ekuivalen karena filter+sort identik, sekaligung memperbaiki konsistensi paged path lama (offset vs page-number ambiguity di OP).

**B — Server-side cache:**
- `fetchAllOpenProjectWorkPackagesCached`: TTL cache 90s (`OP_AGG_TTL_MS` bisa di-override via env) + in-flight dedupe (request barengan share 1 fetch). Key = filters+sort.
- Berlaku untuk semua consumer endpoint: Roadmap, Planner, script audit (`chk_cache.js`, `reconcile.js`, dst).

## Hasil Terukur (setelah restart server)

| Skenario | Sebelum | Sesudah |
|---|---|---|
| Cold (cache server kosong) | 12.5–13.4s | **6.2s** |
| Warm (cache hit, ≤90s) | 12.5–13.4s | **0.03s** |
| Paged path (page=2, size=50) | — | 200 OK, count=50 ✓ |
| Versioned path (versionIds=97) | — | 200 OK, 0.17s ✓ |

Catatan: sisa 6.2s saat cold = latensi OP itu sendiri untuk 8 query WP besar (OP memprosesnya antre walau diminta paralel). Untuk first-load benar-benar instan butuh **Fix C** (jangan gate render ke fetch OP; render skeleton/cache lokal, sync background) — belum diterapkan (di luar scope A+B yang diminta).

## Blast Radius / Risiko

- Konsumen endpoint `work-packages`: RoadmapPage (ui-roadmap.js), PlannerPage (ui-planner.js fallback), TrackerPage v2 (ui-tracker-v2.js, jalur versioned), script audit root (`audit_created.js`, `chk_cache.js`, `dupcheck.js`, `reconcile.js`) — semua dapat manfaat cache; shape response tidak berubah.
- Data bisa stale maksimal 90s setelah edit di OP (trade-off yang disengaja; tombol ↻ Refresh di UI memanggil endpoint yang sama → masih kena cache — force-refresh butuh `OP_AGG_TTL_MS=0` atau restart server).
- Server di-restart (process background agent dihentikan setelah verifikasi; port 3001 diserahkan kembali ke `npm start` user).

## Verifikasi

- `node --check server.js` ✓
- curl timing cold/warm/paged/versioned ✓ (angka di atas)
- `npm start` user sebelumnya gagal EADDRINUSE karena instance background agent masih listen di 3001 — sudah dibunuh, port free.
