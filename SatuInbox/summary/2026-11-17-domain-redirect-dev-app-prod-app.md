# Summary — Kesiapan Redirect Domain: `dev-v2`→`dev-app`, `v2`→`app`

> **Tanggal:** 2026-11-17
> **Task type:** Impact/risk analysis (konsultasi) — domain rename + redirect readiness
> **Rules:** `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Related:** `PRD/infra/prd-base-url-migration.md`, `Assessments/infra/base-url-migration-v2-to-app/` (brief + impact analysis)

## Request
1. Rename host: dev `dev-v2.satuinbox.com` → `dev-app.satuinbox.com` (sudah berubah), prod `v2.satuinbox.com` → `app.satuinbox.com` (upcoming).
2. Apa yang perlu dipastikan agar tidak ada redirect/path yang tidak bisa diakses.
3. Apakah auto-redirect saat user akses `dev-v2` / `v2` bisa?

## Kondisi Aktual (verified via curl 2026-11-17)
| Host | Status |
|---|---|
| `dev-app.satuinbox.com` | ✅ serve app ("Satuinbox \| Login") |
| `dev-v2.satuinbox.com` | ⚠️ masih serve app (dual-serve, belum redirect ke dev-app) |
| `v2.satuinbox.com` | serve app prod (login) |
| `app.satuinbox.com` | ❌ **placeholder** "Launching to SatuInbox v2…" (static cached) — DNS/TLS hidup, app belum pindah |
| `dev-v2-api` / `v2-api` | API hidup (root 404 = normal) |
| `dev-v2-widget` / `v2-widget` | widget hidup (307 → /id) |

## Jawaban
- **Auto-redirect BISA** — 301 host-level wildcard di ingress (bukan per-page), path+query utuh (`$request_uri`). Sudah dirancang di PRD (FR-04, Fase 7).
- **Dev:** boleh pasang redirect `dev-v2` → `dev-app` **sekarang** (target sudah serve).
- **Prod:** **JANGAN** pasang redirect `v2` → `app` sekarang — `app.satuinbox.com` masih placeholder; redirect sekarang = prod rusak. Ikuti fase P1–P5 PRD.

## Constraint Final (user, 2026-11-17 sesi lanjutan)
1. Semua FE path harus bisa diakses via **kedua** host (lama + baru) → terpenuhi via 301 wildcard path+query utuh.
2. URL mengandung `v2` (FE host lama) → redirect ke host baru.
3. **Open API endpoint & API request yang mengandung `v2` (`v2-api.*`) tetap bisa diakses apa adanya** — serve normal, TANPA redirect, TANPA retire. Rename API host opsional (alias serve). Implikasi: FE env `NEXT_PUBLIC_BASE_URL`/`NEXT_PUBLIC_SOCKET_URL` tidak berubah; scope migrasi lebih kecil.

## Caveat (tidak bisa mengandalkan 301)
- Webhook POST (WA/Messenger/IG, payment callback) → repoint di dashboard provider.
- WebSocket → FE env socket URL harus menunjuk host baru (redirect tidak berlaku).
- OAuth redirect_uri (Meta) → repoint di Meta App Dashboard.
- Cookie host-only → user login ulang sekali saat cutover (expected, bukan error).

## Tindak Lanjut
- [x] Ticket OP dibuat: **#5502** `[infra] Migrasi base URL FE — v2.satuinbox.com → app.satuinbox.com + redirect host lama (v2-api tetap serve)` — Feature, versi `prod-2.8.5` (id 105), status New, author dany christian (2026-11-17)
- [ ] DevOps: pasang 301 `dev-v2` → `dev-app` (+ `dev-v2-api`/`dev-v2-widget` jika ikut rename) — cek dulu webhook dev yang terdaftar ke host lama.
- [ ] Prod redirect hanya setelah cutover P4 (`app.satuinbox.com` serve app beneran).
- [ ] Repoint external (Meta OAuth redirect URI; webhook/payment dicek) sebelum retire host lama.
- [ ] Brief diupdate v1.1/v1.2 (done sesi ini).
