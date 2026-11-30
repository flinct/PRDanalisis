# 2026-11-26 — Recalibration Suite Test Subscription-Gate (Orchestrator Run)

**Task:** cek ulang semua test subscription-gate terhadap PRD + OP ticket + code, update test bila perlu (mode orchestrator).
**Status:** REVIEW PASS (putaran 1) — run verifikasi penuh berjalan (proc_e8699bc636e7), menunggu hasil.

## Alur Orchestration (delegate_as → worker → reviewer)

| Iter | Role | Model | Output | Hasil |
|---|---|---|---|---|
| 1 | analysis (PRD) | cbx/openai/gpt-5.5 → **gagal 401** → cmc/deepseek/deepseek-v4-flash | `Assessments/reference/subscription-gate-recalibration/prd-rules.md` (28 KB, RULE-PRD-01..69 + GRACE-01..15) | COMPLETED |
| 1 | analysis (OP) | idem (gagal 401, dispatch ulang flash) | `op-rules.md` (26,5 KB, RULE-OP-54 dari WP #5094/#5118/#5086/#5632) | COMPLETED |
| 1 | analysis (code) | idem (gagal 401, stop + dispatch ulang flash) | `code-truth.md` (perilaku kode aktual, gap G1–G6) | COMPLETED |
| 2 | analysis (gap) | cmc/deepseek/deepseek-v4-flash | `gap-matrix.md` (disposition per test + 16 test baru + larangan assert + revisi plan doc) | COMPLETED |
| 3 | coding (workflow-coder) | cmc/deepseek/deepseek-v4-pro (di-probe sehat 6 dtk) | 10 file spec + plan doc 04 (6 UPDATE, 16 ADD, 65 test [LSG-]) | COMPLETED |
| 4 | review (workflow-reviewer) | cmc/deepseek/deepseek-v4-pro | Verdict **PASS** putaran 1 | COMPLETED |
| 5 | QA run (orchestrator langsung) | — | `node ... test playwright/tests/e2e/auth-new/ --project=chromium-auth --workers=1 --retries=0` | berjalan |

## Keputusan & Asumsi Orchestration (log)

1. **Provider outage:** `cbx/openai/gpt-5.5` (delegation.model per role routing) 401 "No active credentials" — 3 worker pertama jatuh setelah ~48 menit retry. Mitigasi: fallback ke `cmc/deepseek/deepseek-v4-flash` (analysis) dan probe + `cmc/deepseek/deepseek-v4-pro` (coding/review). Per user preference "explicit fallbacks per role" — deviasi dari delegate_as primary dicatat di sini.
2. **Kontradiksi kode diselesaikan, bukan dipilih diam-diam:** `code-truth.md` melaporkan "working tree tidak memuat kode gating" sementara bacaan 2026-11-23 memuatnya. Reflog membuktikan: tree **berpindah branch** `integration/full-test` → `v2.8.4` (+pull #2697) di antara tanggal itu. Kode gating ada di `integration/full-test` & `v2.8.4.0` (dua varian: processors vs SubscriptionLifecycleCronService). Test meng-assert perilaku dev LIVE, bukan working tree.
3. **Prinsip kalibrasi expected:** hanya aturan berstatus LOCKED / AS-BUILT-PROTECTED / DECIDED-D-P5-1 / BUG-REPORTED yang boleh jadi assert. OPEN-OQ / KONTRADIKSI (K1/K2 member-expired, C-1/C-2 suspended≙EXPIRED, K5 grace 10-vs-14, copy OPEN, flag `p5NeverSubscribedGate`) → skip/annotasi, tidak di-assert.
4. **Gap diketahui = test.fail() (EXPECTED-FAIL),** kejutan = FAIL merah. A3 & E15 (BUG #5632 auto-transisi) → `test.fail(true)`.
5. **E4 dibalik expected-nya:** PRD RULE-PRD-50/52 (LOCKED) = saat locked hanya `/subscription`+logout; dev mem-bounce billing = sesuai PRD; yang menyimpang justru allow-list kode FE → **K13, eskalasi PM/Eng** (ubah kode vs ubah aturan).
6. Fixture akun shared dev **READ-ONLY** (tanpa mutasi sub/DB); case butuh mutasi = `test.skip` BLOCKED-* beralasan.

## Temuan Kunci untuk PM/Eng

- **K13 (baru):** allow-list FE `subscriptionLockAllowedPaths` mengizinkan `/settings/subscriptions/billing` saat locked — bertentangan dengan RULE-PRD-50/52. Butuh keputusan: ubah kode atau ubah aturan.
- **#5632 / G1:** row ACTIVE endDate lewat tetap lolos gate (claim `active`) — auto-transisi ke status non-aktif tidak terjadi; A3/E15 = expected-fail sampai Eng fix.
- **K1/K2:** kontradiksi PRD soal member tenant expired (AC-8 'tetap bisa login ter-gate' vs D-P5-1 'force-logout + blok login') — test E2 dibuat observasional, tidak mengunci salah satu.
- **G2:** flag `p5NeverSubscribedGate` default OFF → never-subscribed tidak dikunci default; E1 flag-aware.
- **G4:** lock final otomatis = `SUSPENDED` (bukan `EXPIRED`); EXPIRED hanya via manual-expire SUPER_ADMIN.

## Hasil Run Verifikasi (2026-11-26, 2 putaran)

**Run 1 (65 test): 24 PASS / 12 EXPECTED-FAIL / 10 FAIL / 19 SKIP** → triage 10 FAIL = 3 sebab:
1. **Fixture drift**: `satuinboxlincah` beli paket `Business` ACTIVE (25-11→25-12) — fixture "locked" basi (A2/C2/E2/E3/E5/E6). `itapusspitasari` juga drift ke active/business.
2. **Fitur baru channel gating** (FE commit `3d3d9acc`, agungd 25-11): `settings/channels/widget/layout.tsx` — platform widget belum open di subscription → redirect `/settings/subscriptions/overview` (claim modal bonus channels). Tenant aktif BISA sah ter-redirect (C1×3). Expected di-update ke flow baru, tanpa mutasi.
3. **Test bug** (E16): rute Business-only yang diasumsikan 404; terverifikasi `FEATURE_NOT_ENABLED` tidak pernah di-throw di BE → skip `BLOCKED-ASSUMPTION` jujur.

**Coder putaran 2** (repoint fixture → `seperti2` satu-satunya locked tersisa, claim `inactive`, BE 403 `SUBSCRIPTION_REQUIRED` terverifikasi; C1 channel-gating aware; E16 skip) → **Run 2 final: 32 PASS / 12 EXPECTED-FAIL / 21 SKIP / 0 unexpected (exit 0).**

Detail skip 21: BLOCKED-CREDS (salfokdev), BLOCKED-DEPLOY (E1 verification-link 401), BLOCKED-FIXTURE (E2/E9/E24/E25), BLOCKED-VENDOR (E10), BLOCKED-SUPER_ADMIN (E11/E19–E23), BLOCKED-APIKEY/INFRA (E17/E18), BLOCKED-WINDOW (D1–D4, E8 — fixture tidak lagi di window grace/H-10), BLOCKED-ASSUMPTION (E16).

12 EXPECTED-FAIL = gap #5632 (A3×6 + E15×6) — claim `active` dengan endDate lewat tetap lolos; berubah jadi "unexpected pass" saat Eng fix.

## Catatan untuk PM/Eng

- **#5632 tetap open**: auto-transisi pasca-grace tidak terjadi (A3/E15 expected-fail).
- **Gap mapping paket legacy** (indikasi, belum di-assert): paket legacy `plan=null` (B2C Suite/B2B/B2C) platform-nya tidak "open" di model channel-gating baru → tenant legacy ter-redirect ke overview. Katalog paket (S1) mengandung widget — konfirmasi apakah legacy harus klaim channel dulu (flow `use-claim-initial-channels`) atau ini gap mapping.
- **K13**: allow-list FE `subscriptionLockAllowedPaths` memuat `/settings/subscriptions/billing`, tapi live behavior mem-bounce billing saat locked (E4 PASS per RULE-PRD-50/52) — sinkronkan kode vs PRD.
- **Kelemahan regex E4** (pre-existing): regex `/\/subscription/` cocok substring 'subscriptions' pada URL billing — perlu peregatan assert (out-of-scope putaran ini).
- **K1/K2 & C-1/C-2** (member-expired login; suspended≙EXPIRED) masih menunggu keputusan PM — E2 observasional/blocked.
- Fixture shared dev makin menipis: locked tersisa hanya `seperti2` — pertimbangkan provision akun khusus QA (skill `satuinbox-account-provisioning`).

## Artefak

- Rule matrices + gap: `Assessments/reference/subscription-gate-recalibration/{prd-rules,op-rules,code-truth,gap-matrix}.md`
- Test suite: `sixV2Automation/playwright/tests/e2e/auth-new/` (10 spec, 65 test [LSG-]) + `support/helpers/subscription-gate.js`
- Test plan: `PRDanalisis/PRD/Auth/new-auth-flow/test-plan/04-subscription-gate-login-and-feature-validation.md` (revisi 11 item)
- Baseline run lama: `summary/2026-11-23-subscription-gate-run-report.md` (18/6/1/6 atas 31 test)
