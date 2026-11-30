# 2026-11-20 — Recheck repo FE/BE + re-plan test auth-new-flow (v0.2)

## Ringkasan
Recheck repo lokal setelah user melaporkan perubahan. Kedua repo pindah ke branch **`integration/full-test`** (BE `648d50e9`, FE `740ca126`) yang menggabungkan semua epic auth/subscription + kerja **PRD-gap** (`prdgap-*`) + v2.8.4. Plan di-rebuild jadi v0.2 + matrix v0.3.

## Temuan utama
- **P2 lengkap berkode**: `start-email-registration` (email-only, 202 generik anti-enumeration), `complete-registration` (businessCategory + Other→422), `validate-registration-token` (tanpa sesi), `plan-intent/consume`, throttle, normalize-emails, `@RequireCaptcha`, non-custom APPROVED.
- **Endpoint QA verification link ADA** (commit `f3b14d3b`, fix `648d50e9`): `GET /api/qa/verification-link?email&type` + header `X-QA-Key`, tipe `welcome`/`reset-password`/`member-invite`. Ini menyelesaikan O-2 dan membuka pembuatan akun sekali-pakai.
- P1/P3/P4/P5/P6/P7/S1-S6 hampir semua berkode (detail di plan §2.1). **Masih NO-CODE:** P8 Lincah (0 commit), P5-N6 banner H-10, P4-N2 inquiry APIBayar (vendor).
- **Dev belum ter-deploy** (probe 2026-11-20: semua route baru 404, register masih 5-field). Runbook deploy ada (`docs(release) v2.8.4 full-integration deploy runbook`).
- Deviasi PRD vs kode: P1-N4 HMAC (bukan SHA-256); `prdgap-be-p6-kyb-resubmit` masuk padahal PM 2026-11-18 menunda ajukan-ulang (O-8); A-13 diimplementasi sebagai tafsir-A (O-9); A-14 masih open.

## Klasifikasi baru (137 case, sumbu ganda)
Kelas kode: IMPL-INT 111 | NO-CODE 11 | BLOCKED-VENDOR 1 | BLOCKED-PM 1 | OUT-OF-E2E-DB 9 | COVERED-EXISTING 4.
Fixture run: AKUN 49 | TENANT 50 | TIME 2 | FLAG 4 | WEBHOOK 1 | - 31.

## Perubahan file
- `test-plan/01-test-case-and-automation-plan.md` → **v0.2** (evidence baru, kontrak QA §5, langkah: deploy → set QA key → tulis test IMPL-INT → run).
- `test-plan/02-traceability-matrix.md` → **v0.3** (regenerate via gen3.py, kolom Kelas + Fixture).
- `sixV2Automation/playwright/support/helpers/disposable-user.js` → adapter QA endpoint **kontrak nyata** + alur register baru (start → QA link → complete → login).
- 8 spec scaffold di-regenerate dengan label `[REQ-ID] [KELAS] [FIXTURE]`.
- Run verifikasi: 145 test = 4 PASS / 141 skipped / 0 FAIL (dev build lama).

## Keputusan terbuka baru
O-5 (jalur API set status tenant), O-6 (secret webhook dev), O-7 (distribusi `QA_MAIL_CAPTURE_KEY`), O-8 (kyb-resubmit vs keputusan PM), O-9 (tafsir-A MUV + A-14). O-2 RESOLVED.

## Belum selesai
- Penulisan test IMPL-INT by-phase (P2 → P1 → P3 → P5 → P4/S1 → P6) — langkah 3 plan §7.
- Deploy dev + set QA key → lalu run dan lapor PASS/FAIL/BLOCKED nyata.
- TSV manual `SIX-AUTH-NNN` (granularity belum diputuskan).
