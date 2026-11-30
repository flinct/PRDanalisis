# Fase E — Filter Per-Project (Semua Modul) + Akses Per-Member · PLAN

> Dokumen perencanaan (belum dieksekusi). Dibuat: 2026-11-28.
> Permintaan user: "project harus filter semua nya, termasuk akses per member loginnya juga — cek dan plan".
> Kondisi awal (hasil cek): multi-project baru diterapkan di **file explorer** (`files*` ws-scoped);
> modul lain (Dashboard/Planner/Cost/Roadmap/Tracker/TestCases/Monitoring/Memory) masih **global/SatuInbox**;
> model user = `role` global (`admin`/`viewer`), **tanpa** akses per-workspace.

---

## 0. Kondisi awal (hasil cek — bukan asumsi)

| Aspek | Saat ini | Bukti |
|---|---|---|
| File explorer (tree/content/open/mkdir/SSE) | ✅ per-project | `wsFromReq` hanya di 5 endpoint `files*` (server.js:1383/1422/1439/1456/1485) |
| app_state (planner_people_v1, version_schedule_v1, new-request) | ❌ global | key global + suffix `::versionId`, **bukan** `::wsId` |
| Test Cases dashboard | ❌ global | kolom `workspace_id` ada tapi query tidak filter |
| Tracker (`/api/tracker*`) | ❌ global | source config global |
| OpenProject (`/api/dashboard/openproject*`) | ❌ SatuInbox | `projectId` hardcode `7` |
| Monitoring / Memory | ❌ global | data global |
| featureFlags (`workspaces.yaml`) | ❌ disimpan, tak dipakai | grep client `flags` = 0 |
| Akses per member | ❌ tidak ada | `role` global `admin`/`viewer`; semua user lihat semua master |

---

## Desain yang diusulkan

### Model akses member (ACL)
Perpanjang `users.yaml`:
```yaml
users:
  - username: danyatmin
    password: scrypt$...
    role: admin                 # kapabilitas global (admin kelola user/grant; viewer read-only)
    name: Dany Christian
    workspaces: [default, erp]  # master yang boleh diakses user ini
```
- `role` = kapabilitas (admin bisa kelola user + grant; viewer read-only).
- `workspaces` = **grant akses** (master mana yang boleh dilihat/diakses).
- **Enforcement server:** middleware `requireWsAccess(req, ws)` — user hanya boleh akses ws yang di-grant, selain itu **403**. `/api/workspaces` hanya return ws yang di-grant (switcher otomatis terfilter).
- **UI Users & Access:** admin centang workspace per user + set role.

### Scoping data per-project
- **app_state** → key `::<wsId>` (pola `::versionId` sudah ada): `planner_people_v1::<ws>`, `version_schedule_v1::<ws>`, `new_request::<ws>`. Backfill existing → `default`.
- **Test Cases** → `SELECT ... WHERE workspace_id = ?` (dari `?ws=`) + `importAll(root, db, wsId)` scan tiap master + tag `workspace_id`.
- **Tracker** → source config per ws (key app_state scoped).
- **OpenProject** → `projectId` per master di `workspaces.yaml` (`config.openProjectId`).
- **featureFlags** → gate nav + render modul di client (ERP/contoh cukup Workspace + Test Cases bila flag false).

---

## Fase & estimasi

| Task | Isi | Est. | Acceptance Criteria |
|------|-----|------|---------------------|
| **E0. ACL member** | `workspaces` grant per user + `requireWsAccess` + `/api/workspaces` terfilter + UI Users & Access (centang ws + role) | 4–6h | User hanya lihat/akses master yang di-grant; akses ws tak di-grant → 403; admin kelola grant |
| **E1. featureFlags** | Gate nav + modul per `ws.flags` (roadmap/tracker/openproject/planner/cost/gdocs) | 1–2h | ERP/contoh tidak menampilkan modul flag-false; default tetap semua |
| **E2. app_state per-project** | Suffix key `::wsId` untuk planner/schedule/new-request + backfill | 2–3h | Roadmap/Planner/Cost tiap master terpisah; default identik |
| **E3. Test Cases per-project** | Filter `WHERE workspace_id = ?ws` + `importAll` per-root + tag | 3–4h | Tiap master punya set test case sendiri; auto-import dari folder master |
| **E4. Tracker + OpenProject per-project** | Tracker source config per ws + `openProjectId` per master | 3–5h | Tracker/OP tiap master pakai datanya sendiri |
| **E5. Monitoring/Memory** | Keputusan: global vs per-project | 0–2h | Sesuai keputusan |
| **E6. Regression** | Default identik + isolasi per member + per master | 2–3h | Checklist hijau; nol kebocoran lintas project/member |

**Total ≈ 15–25 jam.** Urutan: **E0 → E1** (kunci akses + bersihkan UI dulu) → **E2/E3/E4** (scoping data, bisa paralel) → **E5 → E6**.

> **REALISASI 2026-11-28:** **E0 SELESAI** (role superAdmin/admin/viewer + `requireWsAccess` + grant per user + UI chip assign + `PUT /api/users/:u/workspaces`) — verified 16/16 ACL + 8/8 grant + UI smoke. **E2 SELESAI** (app_state per-project: `planner_people_v1`/`version_schedule_v1`/`new_request_blocks` → key `::<wsId>`, default = key lama backward-compat; + `requireWsAccess` di 6 endpoint dashboard; + interceptor `window.fetch` auto-append `?ws=`) — verified 10/10 isolasi default↔erp + ACL. **E3 SELESAI** (testcases per-project: `importAll` scan per-root `wsAbs`+`section.folderName` → tag `workspace_id`; + filter `WHERE workspace_id` di `/api/testcases` + `/stats`; + `requireWsAccess`) — verified 9/9 (default 2362 identik, contoh 3 case sendiri, erp 0; isolasi + ACL). **E1 SELESAI** (featureFlags: `activeFlags`+`flagOn` → hide nav `bigpic` (roadmap) + dashboard sub roadmap/planner/tracker/cost + `google-docs` (gdocs) utk ws flag-false) — verified UI (Big Picture tampil di default, sembunyi di ERP; sidebar default+ERP render normal). **E4 SELESAI** (OpenProject `projectId` per-master + tracker config per-root: `openproject:{projectId}` di workspaces.yaml + `wsProjectId(req)` + `wsRoot(req)` ganti `BASE` di 8 endpoint `trackerSheets` + `requireWsAccess` di 8 route tracker) — verified 8/8 (monitoring default 9660 runs vs erp 0 terpisah; tracker per-root; ACL). **E5 SELESAI** (Monitoring per-project: `/api/monitoring/errors` → `wsRoot(req)/monitoring/grafana-errors` + `requireWsAccess`) — verified (default 9660 vs erp 0). **E6 (regression)**: backward-compat default terverifikasi lintas E2/E3/E4/E5 probe (default 2362 case identik, planner key lama, monitoring 9660, modul tampil). **Fase E inti SELESAI.**

> E0+E1 adalah yang paling berdampak: menutup kebocoran "user/master A lihat data master B" dan membereskan akses per member — sisanya scoping data per modul.

---

## Keputusan yang perlu dikonfirmasi sebelum eksekusi

1. **Granularitas ACL:** (a) `role` global + `workspaces` grant per user [rekomendasi — sederhana, cukup untuk "siapa boleh akses project mana"], atau (b) role per user × per workspace (viewer/editor/admin tiap master — lebih granular tapi lebih kompleks)?
2. **Grant default user lama** (admin/viewer/aprizal yang belum punya field `workspaces`): semua master (kompatibel, tidak mengunci siapa pun) / hanya `default` / wajib diisi admin?
3. **Modul yang tetap GLOBAL** (tidak di-filter per project): **Memory** (agent memory) & **Monitoring** (infra) — tetap global, atau ikut per-project? Audit log tetap global (tapi ada kolom `workspace`).
4. **OpenProject `projectId` per master** — diisi manual di `workspaces.yaml` per master? (default punya 7; ERP/contoh kosong/nonaktif.)
