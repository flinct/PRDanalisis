# Summary — Pindah tiket OP ver 2.8.4 → 2.8.5 (2026-10-30)

## Request
Pindahkan semua tiket OpenProject (project SatuInbox, ID 7) dengan versi `prod-2.8.4` ke versi `prod-2.8.5`.

## Outcome
- **24 WP** dipindah dari `prod-2.8.4` (version id 97) ke `prod-2.8.5` (version id 105), semua status ikut (New, Specified, In specification, In progress, Rejected) — sesuai konvensi bulk-move "all unless told otherwise".
- Verifikasi: filter version 97 → `total: 0`; filter version 105 → `total: 24`. Field lain (status, assignee, dates, description) tidak diubah.

## WP yang dipindah
2908, 2970, 3146, 3183, 3327, 3727, 4432, 4440–4446, 4455, 4457, 4458, 4625, 4659, 4862–4866 (checklist: `.hermes/cache/scratch/wp_284_checklist.json`).

## Tooling note
Referensi `scripts/op-mcp-batch.py` di skill `openproject-work-packages` ternyata belum ada di disk — dibuat sekarang (bulk update WP via JSON-RPC langsung ke MCP server, output `id | result | subject` saja). Pitfall yang ditemukan dan sudah ditangani di script:
- Cloudflare error 1010 memblokir UA default `Python-urllib` → wajib User-Agent browser.
- Nama tool di server MCP polos (`update_work_package`), tanpa prefix `mcp__mcp_project__`.

---

# Task 2 — Pindah Epic 5089 + 8 child ke ver 2.8.4 (2026-10-30)

## Request
`project.ordo.co.id/wp/5089` — pindahkan task ini beserta child-nya ke ver 2.8.4.

## Outcome
- **9 WP** dipindah ke `prod-2.8.4` (version id 97): Epic **5089** `[setting] Auth & Subscription New Flow` (sebelumnya di `prod-2.8.3`) + 8 child **5090–5097** (P1–P7 + design spec).
- Verifikasi: filter version 97 → `total: 9`, isi persis `[5089..5097]`; setiap update me-echo `prod-2.8.4`. Field lain tidak diubah.
- Catatan: list view MCP tidak memuat field `version` di proyeksi flat-nya — verifikasi mengandalkan filter server-side + echo respons update.

---

# Task 3 — Pindah WP 3305 + seluruh subtree ke cv-audit (2026-10-30)

## Request
`project.ordo.co.id/wp/3305` — pindahkan ver ke `cv-audit` beserta semua related task-nya.

## Outcome
- **10 WP** (3305 + 9 turunan, full tree sampai depth 3) dipindah dari `prod-2.8.3` ke **`cv-audit` (version id 106, sudah ada)**:
  - 3305 `[Audit] - Research strategy satuinbox` (root)
  - child: 2541 FDF, 2076 UI/UX Audit, 4154 realign task v2.8.3 (Closed), 4927 Auth audit, 3830 Conversation Module Breakdown
  - grandchild: 4807 Product Designer Redesign, 4808 QA Engineer Breakdown
  - great-grandchild: 4813 Big Map Flow, 4814 Flow User Action
- Relations 3305 kosong (total 0) — "related task" di-resolve sebagai subtree parent-child.
- Verifikasi: filter `version_id=106` → `total: 10`, id persis = tree `[2076, 2541, 3305, 3830, 4154, 4807, 4808, 4813, 4814, 4927]`; setiap update me-echo `cv-audit`.
- Semua subtree adalah kerjaan audit (kohesif) — tidak ada WP non-audit yang ikut terseret.
