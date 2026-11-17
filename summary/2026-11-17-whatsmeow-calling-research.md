# 2026-11-17 — Riset whatsmeow Calling Function

## Task
Riset library whatsmeow: incoming call, call history, call log, dan semua hal terkait calling function.

## Output
- **`Assessments/reference/whatsmeow-calling-research.md`** — tech reference lengkap (11 section): capability matrix, event call, `RejectCall`, 3 sumber call log (real-time events / `CallLogRecord` history sync / `CallLogMessage` chat), tipe pesan call di proto E2E, limitasi, perbandingan vs Baileys, implikasi SatuInbox.
- `Memory/reference-index.md` — ditambah row navigasi ke reference di atas.

## Key Findings (verified dari source primer tulir/whatsmeow main, 17 Nov 2026)
1. **Event incoming call lengkap & typed**: `CallOffer` (1:1), `CallOfferNotice` (group), `CallRelayLatency`, `CallPreAccept`, `CallAccept`, `CallTransport`, `CallTerminate` (+Reason), `CallReject`, `UnknownCallEvent`, `FBCallEvent` — semua embed `BasicCallMeta` (CallID, CallCreator, GroupJID, caller_pn/lid) + `CallRemoteMeta` (platform/versi caller).
2. **Call action API cuma satu**: `cli.RejectCall(ctx, callFrom, callID)`; answer/place/media call TIDAK BISA (README: "Calls" not implemented — no WebRTC). Known issue #1182 (RejectCall + tctoken).
3. **Call log/history = 3 jalur**: (a) real-time event stream (build sendiri, tanpa backfill), (b) `HistorySync.callLogRecords` → `CallLogRecord` (callResult 11 enum, duration, startTime, isIncoming, isVideo, callType, participants, call link) — gate flag `HistorySyncConfig.supportCallLogHistory` (whatsmeow main = `true`, versi lama `false`), (c) `Message.callLogMesssage` (typo 3 s) → `CallLogMessage` (callOutcome, durationSecs) sebagai entri chat.
4. **vs Baileys (connector sekarang)**: paritas fungsional untuk call (detect + reject); pembeda whatsmeow = metadata caller lebih kaya + typed events + default call-log history aktif. Untuk real call handling (answer/dial) jalur resmi = WhatsApp Business Calling API (Cloud API, WebRTC/SIP via BSP, sejak 2025).

## Follow-up
- Putuskan di brief #3973: sumber call log (`callLogRecords` vs `CallLogMessage`) + versi minimum whatsmeow yang menjamin `SupportCallLogHistory: true`.
- Re-test `RejectCall` (issue #1182) saat PoC connector.
- Cek default `supportCallLogHistory` di codebase Baileys connector kita sendiri.
