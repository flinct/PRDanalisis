# Summary — Playwright specs untuk Notification Recipient & Channel Expansion (WP #2697)

**Tanggal:** 2026-11-17
**Task:** Buat test script Playwright untuk subset automatable dari `Test/notification/notification-recipient-channel-expansion-test-plan.md` §5+§6 di repo `sixV2Automation`.

## Hasil

- 4 spec baru di `sixV2Automation/playwright/tests/e2e/notification/` (23 tests: 18 active + 5 fixme):
  - `notification-preferences-api.spec.js` — TC-201, TC-202 (API x2), TC-204, TC-209, TC-703 (x2); TC-208 fixme (butuh fault injection).
  - `mobile-device-tokens-api.spec.js` — TC-701 (x5, token sintetis `ExponentPushToken[abc-123._-]` + negatif), TC-702 (x2); TC-704 fixme (butuh device token nyata + route unconfirmed).
  - `notification-preferences-ui.spec.js` — TC-203 (role gate Admin/Supervisor/Member), TC-202 (toggle independence UI).
  - `notification-tap-through.spec.js` — TC-502/503/505 fixme jujur (requires notification fixture, B-03 deploy unverified).
- Support baru: `support/config/notification-fixtures.js` (placeholder fixture B-05 + TODO), `support/pages/notification-preferences.page.js` (registered di `pages/index.js`), endpoints ditambahkan di `support/config/endpoints.js`.
- Selector UI berbasis role/text locale-aware — FE commit `0a6bbd78` TIDAK punya data-cy di halaman preferensi (verified via `git show`), tidak ada selector karangan.
- Verifikasi: `npx playwright test .../notification --project=chromium --list` → 23 tests, 0 parse error; full `--list` → 3856 tests / 38 files, 0 error.

## Konfirmasi kondisi (jujur)

- Deploy fitur ke dev-app belum terkonfirmasi (B-03) — 404 endpoint = BLOCKED awaiting deploy, bukan defect.
- Fixture multi-role (B-05) belum siap — test yang butuh akun role punya conditional `test.skip` eksplisit.
- **AGENTS.md sixV2Automation TIDAK ter-update** — write diblokir protected-file permission gate. Delta yang tertunda: 4 baris "Test Files (All)", 1 baris Page Objects (`NotificationPreferencesPage`), 1 baris Config (`notification-fixtures.js`), dan recount total (live tree: 1103 active / 92 fixme / 40 files — baris lama "224/698/30" basi).
- Manual by design (tidak dibuat script): push E2E device fisik (TC-4xx), receipt lifecycle (TC-407/408), NFR burst/load (TC-904).

## Catatan

- Plan vs TRD: unregister token unknown — plan bilang 404, TRD §7.1 bilang idempotent. Test mengikuti plan (source of truth expected result); jika aktual berbeda = konflik plan-vs-implementasi untuk direkonsiliasi.
