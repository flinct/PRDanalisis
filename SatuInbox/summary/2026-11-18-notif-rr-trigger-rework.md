# 2026-11-18 — Rework Pemicu Auto-Pull RR di notification-recipient-events.spec.js

## Ringkasan
- Spec `sixV2Automation/playwright/tests/e2e/notification/notification-recipient-events.spec.js`
  di-rework: DRAIN backlog FIFO → conv widget → LOGIN BURST (logout+fresh login
  leherayam01) → poll participants 120s (+ secondary trigger AWAY→READY di 60s) →
  fallback admin assign. Token di-refresh tiap test (fix token-expired TC-104/105).
- **ROOT CAUSE run lama ditemukan: `organization.roundRobin=false`** (master switch
  auto-pull) — semua pemicu di-guard `if (!organization?.roundRobin) return`.
  Dibalik ke true via PATCH api/organization/:id (200, verified).
- Setelah roundRobin on: **auto-pull RR terbukti jalan** — TC-101 & batch TC-104
  ter-assign otomatis `assignSource=system` (FIFO; assignee ahsayap01, AGENT
  rekan di team), lalu fallback append member_a sesuai desain.
- **BLOCKED emission (B-03) tetap**: 0 record notifikasi baru utk SEMUA akun pada
  SEMUA event (system assign, manual assign, close+reopen, self-assign). Emission
  pipeline conversation→notification-service belum live di image dev.
- Run final: 5 passed / 4 skipped (12.6m). Skip = BLOCKED (101/104/105/107);
  pass = TC-102 (assert negatif sup) + TC-109/602/603 (vacuous — assert 0 record).
- Jejak machine-readable: `sixV2Automation/playwright/test-results/notif-rr-run-report.json`.

## Keputusan teknis
- Drain backlog memakai CLOSE (bukan assign ke leherayam01) — assign ke dia
  menghabiskan slot maxConv yang dibutuhkan burst; close unassigned tidak memicu
  close-replacement (autoPullCloseConversation return bila participants kosong).
- Slot leherayam01 19/20 dibersihkan (close conv basi, exclude fixture) sebelum burst.
- roundRobin dinyalakan via API admin sebagai fixture test Auto-Pull RR (dilaporkan
  apa adanya; dibiarkan true).
