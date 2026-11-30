# 2026-11-19 — Test case & automation plan: Auth New-Flow

## Ringkasan
Plan test + scaffold automation untuk `PRD/Auth/new-auth-flow` (P1–P8 + S1–S6). Folder baru `auth-new/` di `sixV2Automation/playwright/tests/e2e/`. Spec lama `e2e/auth/` tidak disentuh.

## Keputusan user
- Fix ada di repo → test nyata; belum ada → kerangka `fixme`.
- Tanpa akses DB/Redis/RMQ; hanya API.
- Akun sekali-pakai dibuat sendiri; **email dev = sandbox internal**, endpoint get-verification-link akan disediakan → pembuatan akun BLOCKED sampai ada.

## Artefak
- `PRD/Auth/new-auth-flow/test-plan/01-test-case-and-automation-plan.md` (plan, baru)
- `PRD/Auth/new-auth-flow/test-plan/02-traceability-matrix.md` (136 case, generated, baru)
- `sixV2Automation/playwright/tests/e2e/auth-new/` — 8 spec scaffold (136 `fixme`) + `p1-sessions.live.spec.js` (4) + `p7-resend-throttle.live.spec.js` (3)
- `sixV2Automation/playwright/support/helpers/disposable-user.js` — adapter akun (BLOCKED sampai endpoint)
- `sixV2Automation/playwright.config.js` — regex `chromium`/`chromium-auth` mengenali `auth-new/`

## Temuan
- Fix P1/P3/P5/P7-N3 ada di branch epic BE/FE, **belum di `origin/dev`**, dan **belum ter-deploy ke dev** (`/auth/sessions` 404, `owner-ceiling` 500, resend 404 as-built).
- P2/P6/P8/P7-N1,N2,N4 tidak punya code di repo.
- PRD P1-N4 bilang SHA-256, code pakai HMAC-SHA256.
- Throttle login per-IP default off.
- Tanpa DB/Redis, case waktu (idle/absolute/H-10/TTL) tidak punya jalur API → keputusan terbuka O-1.

## Hasil run (dev, 2026-11-19)
Run penuh `auth-new/`: 145 test = **4 PASS, 141 skipped, 0 FAIL**.
- 4 PASS = baseline regresi as-built (`regression-asbuilt.live.spec.js`): password lemah -> 400 (x2), akun belum terverifikasi -> 401 identik dgn user tak dikenal, validate-reset-token invalid -> 404.
- 9 test fitur baru (P1-N6 x4, P3 x2, P7-N3 x3) = skipped BLOCKED, fix belum ter-deploy.
- 132 stub `fixme`.

## Belum selesai
- Test yang butuh akun (40) / tenant (22): menunggu endpoint get-verification-link + cara set status tenant lewat API.
- Update `sixV2Automation/AGENTS.md`: tabel Test Files (1 baris scaffold + 4 baris spec live), total, dan baris helper sudah masuk. **Belum masuk:** baris `auth-new/` di blok "Structure" (edit ditolak, approval timeout) — perlu persetujuan ulang.
- TSV manual `SIX-AUTH-NNN` (granularity belum diputuskan).
- Keputusan terbuka O-1..O-4 (plan §8).
