# Automation Mapping — Notification Recipient & Channel Expansion (WP #2697)

> **Artifact Type:** Automation Mapping (supporting doc untuk test plan + TSV suite)
> **Source Test Plan:** `Test/notification/notification-recipient-channel-expansion-test-plan.md` (v1.2)
> **Test Case Suite:** `Test/notification/Notification Recipient Channel Expansion.tsv` (82 cases, `SIX-NOTIF-001..082`)
> **Automation Repo:** `C:\Users\MyBook SAGA 12\Desktop\sixV2Automation` → `playwright/tests/e2e/notification/`
> **Bridge Contract:** `Rules/integrations/satuinbox-playwright-bridge.md` (PRDanalisis = requirement/coverage source; sixV2Automation = implementation target)
> **Tanggal:** 2026-11-17 · **Version:** v1.0

---

## 1. Crosswalk: plan TC ↔ TSV Test ID ↔ automation

| Plan TC | TSV ID | Area | Automation | Lokasi / status |
|---|---|---|---|---|
| TC-101–112 | SIX-NOTIF-001–012 | Recipient rules | Manual | Butuh fixture multi-team + event trigger (B-05) |
| TC-201, 202 | SIX-NOTIF-013, 014 | Preference API | **Automated** | `notification-preferences-api.spec.js` |
| TC-202 (UI) | SIX-NOTIF-014 | Toggle independence | **Automated** | `notification-preferences-ui.spec.js` |
| TC-203 | SIX-NOTIF-015 | Role gate UI | **Automated** (conditional skip tanpa akun role — B-05) | `notification-preferences-ui.spec.js` |
| TC-204, 209, 703 | SIX-NOTIF-016, 021, 069 | Pref PATCH/auth negative | **Automated** | `notification-preferences-api.spec.js` |
| TC-205–207 | SIX-NOTIF-017–019 | Forced-on / list / both-on | Manual | Butuh fixture role + delivery evidence |
| TC-208 | SIX-NOTIF-020 | Pref-read fallback | fixme | Butuh fault injection = unit test repo BE (sesuai plan §3) |
| TC-301–305 | SIX-NOTIF-022–026 | Dedupe & delivery | Manual + unit BE | Butuh log/DB access (B-04) |
| TC-401–422 | SIX-NOTIF-027–048 | Expo push transport | Manual + unit BE | Push device fisik + receipt timing (B-01/B-02/B-07) — by design |
| TC-423–426 | SIX-NOTIF-049–052 | Inbound-message class | Manual | **Provisional — pending TRD** |
| TC-501 | SIX-NOTIF-053 | Payload entityType+entityId | Manual/contract | Inspect envelope saat eksekusi |
| TC-502, 503, 505 | SIX-NOTIF-054, 055, 057 | Tap-through web | **fixme** (spec ditulis, menunggu notification fixture) | `notification-tap-through.spec.js` |
| TC-504, 506 | SIX-NOTIF-056, 058 | Mobile tap / company_wide click | Manual | Device fisik / out-of-scope v0 |
| TC-601–609 | SIX-NOTIF-059–067 | Event & socket | Manual | Socket harness + event trigger (B-05) |
| TC-701, 702 | SIX-NOTIF-068, 070 | Token register/unregister | **Automated** (token sintetis) | `mobile-device-tokens-api.spec.js` |
| TC-704 | SIX-NOTIF-071 | test-push endpoint | fixme | Butuh token device nyata + konfirmasi route/role/rate-limit ke Eng |
| TC-801–805 | SIX-NOTIF-072–076 | Regression | Manual | Flag-off (TC-804) butuh env change + restart terjadwal |
| TC-901–906 | SIX-NOTIF-077–82 | NFR | Manual + harness | TC-904 Versi B default (burst terkontrol) |

**Ringkasan:** 23 automated tests ditulis (18 active + 5 fixme) di 4 spec files; 59 TC sisanya manual/by-design.

## 2. Files di sixV2Automation

| File | Isi |
|---|---|
| `playwright/tests/e2e/notification/notification-preferences-api.spec.js` | GET/PATCH `/api/v1/notification-preferences/me` — TC-201/202/204/209/703 |
| `playwright/tests/e2e/notification/mobile-device-tokens-api.spec.js` | register/unregister — TC-701/702, token sintetis `ExponentPushToken[...]`, raw FCM ditolak |
| `playwright/tests/e2e/notification/notification-preferences-ui.spec.js` | Role gate + toggle independence — TC-202/203 |
| `playwright/tests/e2e/notification/notification-tap-through.spec.js` | TC-502/503/505 — fixme (menunggu notification fixture) |
| `playwright/support/config/notification-fixtures.js` | Placeholder fixture (companyId, akun role) dengan TODO B-05; akun dari config repo, tanpa password hardcode |
| `playwright/support/pages/notification-preferences.page.js` | Page object `NotificationPreferencesPage` (role/text selector — FE commit `0a6bbd78` tidak punya data-cy di halaman ini) |
| Modified: `playwright/support/config/endpoints.js`, `playwright/support/pages/index.js` | 4 getter API + `visitNotificationPreferences`; register page object |

**Verifikasi:** `npx playwright test playwright/tests/e2e/notification --list` → parse bersih (70 listing = 23 tests × 3 browser projects), full suite 3856 tests in 38 files 0 parse error.

## 3. Manual by design (bukan kelalaian automation)

- Push E2E device fisik (TC-401–421 sebagian) — butuh device + Expo creds (B-01/B-02).
- Receipt lifecycle (TC-407/408) — window 15 menit–24 jam.
- NFR burst/load (TC-904) — Versi B manual terukur; Versi A = harness terpisah on-override.
- Recipient/event/socket (TC-1xx, 6xx) — butuh fixture multi-role + trigger event bisnis.

## 4. Konflik plan vs implementasi yang ditemukan saat generate script

1. **Unregister token (TC-702):** plan mengharapkan `404` untuk token tidak ditemukan; referensi TRD di kode menyebut unregister bersifat **idempotent** (kemungkinan 200/204 tanpa error). Spec mengikuti plan — jika aktual berbeda, ini konflik untuk direkonsiliasi ke TRD/PRD v0.4 (satu paket dengan open item TRD), bukan otomatis defect.
2. **Selector FE:** halaman `ManageNotificationSettingsPage` tidak memiliki `data-cy` (verified `git show 0a6bbd78`) — spec memakai role/text selector locale-aware. Risiko: rapuh terhadap copy change. Rekomendasi: minta Eng menambah `data-cy` di halaman preferensi notifikasi sebelum spec dijadikan regression harian.

## 5. Pending (belum beres)

- **AGENTS.md sixV2Automation belum ter-update** (write diblokir protected-file gate — butuh persetujuan user). Delta yang perlu diterapkan: +4 baris Test Files table (4 spec baru), +1 baris Page Objects (`NotificationPreferencesPage`), +1 baris Config (`notification-fixtures.js`), recount total (live tree 1103 active / 92 fixme / 40 files; angka lama '224/698/30' basi).
- Runnability penuh menunggu B-03 (deploy + companyId masuk 3 allowlist) dan B-05 (fixture).
- Expected final TC-423–426 + konflik #1 menunggu TRD dari Eng.
