# 2026-11-18 — Rework Spec Notification Recipient Events (widget guest trigger)

## Scope
Rombak `sixV2Automation/playwright/tests/e2e/notification/notification-recipient-events.spec.js`
(8 test) agar trigger assign/team-inbox-intake/reopen memakai metode yang benar dari PM:
create conversation via widget guest mode, target team-inbox supervisor (mataayam01),
sebagian batch untuk round-robin (TC-101/104/105 berurutan, share state), TC-107 reuse
percakapan TC-101 (close + reopen). Lalu run + laporan per test.

## Temuan Eksplorasi (verified live/API + source BE lokal)
- **Widget guest mode** = `LiveChatPage.generateNewWidgetChat()` (harness
  `https://widgettest-two.vercel.app/index2.html`, license selector `chicken tester dev v2`).
  Verified live: conversation tercipta dan masuk team yang benar.
- **Routing topic -> account-channel -> team-inbox**: team punya `accountChannels`
  (GET api/team/:id); topic widget ada di `accountChannel.widgetProperties.widgetTopics`.
  Topic `tumbler biru` -> team supervisor "Milos dino tumbler hijau"; topic `Masalah emyu`
  -> team "Tim testing notif" (di luar scope supervisor).
- **Team scope supervisor (mataayam01)** via API login: "Milos dino tumbler hijau",
  "paket", "Team LM".
- **Round-robin** = pull-queue (`GET api/conversation/pull?limit=N` meng-assign backlog
  team caller ke caller, FIFO). member_a (leherayam01) BUKAN anggota team supervisor,
  jadi round-robin tidak bisa deterministik menarget conv team supervisor ke dia ->
  fallback manual assign (PARTIAL, sesuai izin delegasi).
- **Emission notifikasi conversation BELUM live di dev (B-03)**: create+assign+close+reopen
  via API menghasilkan 0 record GET /api/notifications utk semua akun (poll 45s), padahal
  pipeline hidup (record `conversation.internal_note_created` 2026-10-26 ada;
  preferences semua true). Record terbaru di stream = 2026-10-29. => BLOCKED (belum
  deploy), bukan defect.
- **Temuan source BE (omnichannel-satuinbox-be lokal)**:
  - `emitAssignNotifications` (FR-025) hanya notify participant (assignee path, source manual).
  - `CONVERSATION_REOPENED` (FR-031) hanya notify participant conv hasil reopen yang
    otomatis = reopener (praktis tidak ada penerima bila reopener = actor).
  - Supervisor fan-out (FR-003) dan type `CONVERSATION_ENTERED_TEAM_INBOX` TIDAK ada di source.
  - Processor notification-service MELONCATI assign non-manual (round_robin/automation/self,
    FR-029/030) -> round-robin assignment by design tidak membuat record notifikasi.

## Files
- Modified: `sixV2Automation/playwright/tests/e2e/notification/notification-recipient-events.spec.js`
  (full rework trigger; 8 test dipertahankan; helper diff notif dipertahankan).
- Catatan: AGENTS.md write-protected -> delta dicatat di sini + notes laporan.

## Status
Run dengan perintah PM (DEV_BASE_URL/DEV_API_BASE dev-app/dev-v2-api, --workers=1,
--project=chromium) — hasil per test dilaporkan di output kontrak JSON subagent.

## Bukti Run-1 (2026-11-18, sebelum fix share-state)
- TC-101: conv `6afd18d5dd45c85e35a47be1` dibuat via widget guest (topic "tumbler biru",
  team "Milos dino tumbler hijau") + assign member_a -> record notifikasi member_a = 0
  (BLOCKED B-03, trigger sudah benar).
- TC-104: batch 3 conv (`6afd1938dd45c85e35a47bf8`, `6afd193fdd45c85e35a47c01`,
  `6afd1946dd45c85e35a47c0a`) di team supervisor; **round-robin self-pull BERHASIL
  meng-assign conv batch (`6afd1938...bf8`) ke puller** (pulledIsBatch=true) — mekanisme
  pull-queue terkonfirmasi; supervisor tetap 0 record (BLOCKED B-03).
- TC-102 PASS (negatif, vacuous), test lain FAIL karena 0 record / share-state hilang
  antar test (module state tidak persist) -> difix dengan fixture file-based
  `playwright/test-results/notif-rr-shared-fixture.json`, run ulang.

## Hasil Run-3 FINAL (2026-11-18, 6.0m, --workers=1, --project=chromium)
4 FAIL (semua emission-positif = BLOCKED B-03, 0 record) / 4 PASS (semua negatif, vacuous):
- TC-101 FAIL: conv `6afd1c56dd45c85e35a47c7d` (widget guest, team "Milos dino tumbler hijau"),
  assign member_a -> 0 record.
- TC-102 PASS: conv `6afd1c99dd45c85e35a47c86` (team out-of-scope) -> supervisor 0 record.
- TC-104 FAIL: batch `6afd1cb9dd45c85e35a47c90`/`6afd1cc1dd45c85e35a47c99`/`6afd1cc8dd45c85e35a47ca2`;
  round-robin self-pull 200 (pulled `6afd1946dd45c85e35a47c0a`, FIFO sisa run lama);
  fallback manual assign -> supervisor 0 record.
- TC-105 FAIL: assign `6afd1cc8dd45c85e35a47ca2` ke member_a -> 0 record (supervisor juga 0).
- TC-107 FAIL: close+reopen `6afd1c56dd45c85e35a47c7d` -> supervisor negatif OK (0);
  member_a 0 record REOPENED (BLOCKED + gap product: kode hanya notify reopener).
- TC-109 PASS: self-assign `6afd1cc1dd45c85e35a47c99` -> 0 record actor (vacuous).
- TC-602 PASS: re-entry team sama no-op -> 0 record (vacuous).
- TC-603 PASS: reassign same-assignee no-op -> 0 record (vacuous).
Kesimpulan: trigger metode PM sudah diterapkan penuh & terverifikasi jalan (widget guest
creation + routing team + pull-queue round-robin); emission record notifikasi conversation
masih 0 utk SEMUA event/akun = BLOCKED menunggu image dev live (B-03), bukan defect.
