# QA Test Plan — Notification Recipient & Channel Expansion

> **Artifact Type:** QA Test Plan (pre-implementation, test design)
> **Source Requirement:** PRD v0.3 — *Notification Recipient & Channel Expansion* (Google Doc `1Ldj7H6hpQlcdNePj2eEwMPuJgB3o9zpEEwMrqbFV4u0`), ter-mirror penuh di deskripsi WP.
> **Source WP:** OpenProject #2697 — `Notification Service Improvement`
> **WP Meta:** Type Feature · Status Developed · Version `prod-2.8.4` · Assignee Naftal Yunior · Author dany christian · Est 5d20h · Spent 2d15.5h · Roadmap meta: Impact/Effort/Testing = H/H/H
> **Owner:** Dany Christian (PM) · **Eng Lead:** Naftal Yunior
> **Artifact Path:** `Test/notification/notification-recipient-channel-expansion-test-plan.md`
> **Version:** `v1.2` (v1.1 → v1.2: keputusan PM 2026-11-17 — env = dev saja (tanpa staging), TC-904 dua versi (B default / A on-override), OQ3+OQ4-claim closed dari kode, flag ketiga `inboundMessageAlertCompanyIds`, tambah TC-423–426 kelas inbound-message alert, B-06 diperluas: konflik privasi push preview + TRD. v1.0 → v1.1: recheck repo — merge BE+FE confirmed, deploy image dev berjalan)
> **Tanggal:** 2026-11-17
> **Status:** Draft — Ready for Reviewer (Gate B)
> **Catatan requirement:** PRD v0.3 statusnya masih *Draft — ready for review*. Semua expected result di plan ini mengacu ke v0.3; jika PRD berubah pasca-review, plan naik ke v1.2.

---

## 0. Scope & Relasi Fitur

Fitur = 2 perubahan besar yang digabung dalam 1 PRD:

1. **Recipient tightening** — notifikasi conversation/ticket hanya ke assigned member + supervisor (by team scope), bukan pola company-wide lama. Kategori `conversation_ticket` vs `company_wide` dipisah tegas.
2. **Channel expansion** — preferensi web/mobile independen (toggle), + kanal **mobile push via Expo Push Notification Service** (server-to-server, ticket → receipt confirmation), + tap-through deep-link.

**In scope (diuji):** FR-001–FR-025, US-001–US-009, EH-001–EH-014, EC-001–EC-012, §9 UI, §12 state model, §13 permission matrix, §14 contracts.
**Out of scope (jangan diuji sebagai fitur baru):** email channel, redesign notification center, RBAC redesign, SLA breach notif, transfer notif, internal-note mention, coalescing, web push (browser push).

**Flag yang menentukan perilaku (nama config terverifikasi di kode, recheck 2026-11-17):**
- `notification.recipientTargetingV2CompanyIds` (config key `RECIPIENT_TARGETING_V2_CONFIG_KEY`) — **daftar companyId** (per-company, sesuai Q5), bukan boolean global. Menyalakan recipient targeting + category branch + preference gate + dedupe + socket rule.
- `notification.mobilePushV1CompanyIds` (config key `MOBILE_PUSH_V1_CONFIG_KEY`) — daftar companyId; kill-switch kanal mobile push.
- `notification.inboundMessageAlertCompanyIds` (config key `INBOUND_MESSAGE_ALERT_CONFIG_KEY`) — daftar companyId; menyalakan kelas **inbound-message alert** (lihat TC-422–426) secara independen.

Mekanisme semua flag sama (verified `notification-feature-flag.service.ts`): env var daftar companyId dipisah koma, `*` = semua company, kosong/tidak ada = off (legacy path). **Perubahan flag = env change + restart service.** Implementasi sudah merge ke `v2.8.4` (BE `2191ec95` + FE `0a6bbd78`, 2026-11-16); test TC flag = manipulasi keanggotaan companyId di config + restart terjadwal.

---

## 1. Tujuan Test

Membuktikan:
1. Notifikasi conversation/ticket hanya diterima user yang berkepentingan (assignee + supervisor team-scope) — **tidak ada leak** ke user lain maupun cross-tenant (KR: 0 leak).
2. Supervisor menerima notifikasi intake (`*_ENTERED_TEAM_INBOX`) dan assignment (`*_ASSIGNED`) sesuai team scope-nya, dengan dedupe yang benar.
3. Toggle web/mobile bekerja independen di 4 kombinasi on/off tanpa efek samping lintas kanal; Member forced-on; riwayat notifikasi tetap terlihat walau kedua toggle off.
4. Mobile push via Expo berfungsi end-to-end: token register → batched send → ticket → receipt → deep-link tap → mark read, termasuk error policy EH-003–EH-014.
5. Tap-through web (toast + notification card) dan mobile membuka entity yang benar + mark-read.
6. **Regresi nol** pada notifikasi `company_wide` (billing/wallet/subscription/plan-changed/announcement) dan flow socket existing.

---

## 2. Acceptance Criteria / FR → Test Case Mapping

| FR / AC | Area | Test Case | Status |
|---|---|---|---|
| FR-001 deliver ke assigned member regardless of role | Recipient | TC-101 | Covered |
| FR-002 NOT deliver ke unrelated company users | Recipient | TC-102, TC-103 | Covered |
| FR-003 supervisor by team-inbox/team scope (intake + assigned) | Recipient | TC-104, TC-105 | Covered |
| FR-004 supervisor multi-team fan-out | Recipient | TC-106 | Covered |
| FR-005 no supervisor notif on `*_REOPENED` | Recipient | TC-107 | Covered |
| FR-006 company_wide unchanged | Regression | TC-801, TC-802 | Covered |
| FR-007/008 independent toggles + default on | Preference | TC-201, TC-202 | Covered |
| FR-009 toggle only for Supervisor/Admin | Preference | TC-203, TC-204 | Covered |
| FR-010 Member forced-on | Preference | TC-205 | Covered |
| FR-011 toggle = real-time only, list unaffected | Preference | TC-206 | Covered |
| FR-012 both channels deliver when both on | Preference | TC-207 | Covered |
| FR-013 dedupe `(userId, eventId)` | Delivery | TC-301, TC-302 | Covered |
| FR-014 no coalesce across eventIds | Delivery | TC-303 | Covered |
| FR-015 push via Expo Push API only | Push | TC-401 | Covered |
| FR-016 `DeviceNotRegistered` → token invalid | Push | TC-402 | Covered |
| FR-017 weekly purge invalid >30d | Push | TC-403 (job-level) | Covered |
| FR-017a payload carries entityType+entityId | Push/Tap | TC-501 | Covered |
| FR-017b/c web toast + card clickable → entity | Tap | TC-502, TC-503 | Covered |
| FR-017d mobile push deep-link | Tap | TC-504 | Covered |
| FR-017e open notif → mark read | Tap | TC-505 | Covered |
| FR-017g token regex, raw FCM/APNs rejected 400 | API | TC-701 | Covered |
| FR-017h batching ≤100, gzip | Push | TC-404 | Covered |
| FR-017i auth header + secret hygiene | Push/Security | TC-405, TC-905 | Covered |
| FR-017j ticket persisted per (user,event,token) | Push | TC-406 | Covered |
| FR-017k receipt reconciliation ≥15min, ≤1000 ids, <24h | Push | TC-407, TC-408 | Covered |
| FR-017l payload ≤4096 + deterministic truncation | Push | TC-409, TC-903 | Covered |
| FR-017m rate cap 600/s + backoff on 429/5xx | Push | TC-410, TC-904 | Covered |
| FR-017n message fields (title/body/priority/ttl/channelId/sound/data, no message content) | Push | TC-411 | Covered |
| FR-017o no collapseId/tag | Push | TC-412 | Covered |
| FR-017p delivery attempt log ticket+receipt per token | Push | TC-413 | Covered |
| FR-018 distinct event types (6 macam) | Event | TC-601 | Covered |
| FR-019/020 fire only on real state transition | Event | TC-602, TC-603 | Covered |
| FR-021 category field on all events | Event | TC-604 | Covered |
| FR-022 reuse existing assign helpers (payload extend) | Event | TC-605 | Covered |
| FR-023/024 socket `user:{userId}` only, no company fallback | Socket | TC-606, TC-607 | Covered |
| FR-025 company_wide socket preserved | Socket | TC-802 | Covered |
| EH-001–EH-008 (RPC down, pref read fail, retry, dup, PATCH 400) | Error | TC-414, TC-208, TC-304, TC-702 | Covered |
| EH-009–EH-014 (429, MessageTooBig, MessageRateExceeded, credential errors, UNAUTHORIZED, unresolved) | Push Error | TC-415–TC-419 | Covered |
| EC-001–EC-012 | Edge | TC-108–TC-112, TC-305, TC-420, TC-421, TC-608, TC-609 | Covered |
| US-007 / US-009 tap-through parity web+mobile | Tap | TC-502–TC-505 | Covered |
| §11 NFR (latency, security scoping, retention 90d) | NFR | TC-901, TC-902, TC-905, TC-906 | Covered |
| `POST .../test-push` (QA hook, tidak ada di PRD — endpoint rate-limited untuk test push) | API | TC-704 | Covered |
| `MOBILE_PUSH_CLAIM_*` (claim per (message, device) — verified kode) | Push | TC-422 | Covered |
| Inbound-message alert class (di luar PRD v0.3; expected dari kode + TRD) | Extension | TC-423–TC-426 | Covered (scope tambahan) |

---

## 3. Test Strategy

| Tipe | Scope | Prioritas | Env |
|---|---|---|---|
| Smoke | Flag on: assignee menerima notif conv/ticket; supervisor terima intake; push terkirim ke device uji | P0 | Staging/dev-app |
| Functional | Recipient rules, preference gate, dedupe, event emission, socket routing, tap-through | P0/P1 | Staging/dev-app |
| API Contract | `GET/PATCH /notification-preferences/me`, `POST /mobile-device-tokens/register|unregister` | P0 | Staging (curl/Postman) |
| Integration (BE) | Envelope RabbitMQ → notification-service pipeline → delivery log; people-service RPC | P0 | Staging + unit tests repo BE |
| Push Transport | Expo send → ticket → receipt reconciliation → error policy | P0/P1 | Staging + device uji fisik |
| Negative | Token format salah, PATCH Member role (403), leak scope, event false-fire | P0 | Staging |
| Regression | Company-wide 5 kategori, socket existing, notification list, assign/reopen existing | P0 | Staging/dev-app |
| State/Edge | Multi-team supervisor, multi-device, self-assign, reassign antar team, EC-001–012 | P1/P2 | Staging |
| Non-Functional | Latency p95 ≤3s, payload cap, rate limit, scoping companyId, TTL 90d, secret hygiene | P1 | Staging |

**Kontrak terpisah (rule QA):** BE / FE / mobile adalah kontrak terpisah. Bukti satu kanal tidak membuktikan kanal lain — verdict per kanal wajib dipisah (mis. ticket `ok` ≠ device menerima; socket event ≠ toast render).

**Verifikasi deterministik via unit test repo BE** (jest): dedupe `(userId, eventId)`, regex token FR-017g, truncation FR-017l, batching FR-017h, preference gate default-on, error-policy mapping EH-003/010–013. Live test tidak bisa memaksa error kelas receipt — itu kontrak unit test + staging job.

**Environment rule:** environment yang disebut user adalah source of truth. Feature belum ter-deploy = `BLOCKED — awaiting deploy`, bukan FAILED. Cek dulu (grep bundle / observasi UI) sebelum menyimpulkan "belum diimplementasi".

---

## 4. Test Data & Environment

| Data / Env | Keterangan | Owner |
|---|---|---|
| Tenant uji (companyId terpisah) | 1 tenant aktif + 1 tenant kontrol untuk uji cross-tenant leak | QA/Eng |
| User `member_a` | Member, assignee conversation/ticket | QA |
| User `sup_teamA` | Supervisor scope team A | QA |
| User `sup_multi` | Supervisor di team A + team B (uji fan-out EC-002) | QA |
| User `admin_1` | Admin (toggle + supervisor path) | QA |
| User `unrelated_1` | User satu tenant TANPA kaitan (harus TIDAK dapat notif) | QA |
| User `sup_teamB` | Supervisor team B (kontrol: tidak dapat notif event team A) | QA |
| Team inbox A + B | Team scope berbeda | Eng |
| Conversation `conv_X`, ticket `tkt_Y` (conversation-originated), ticket `tkt_Z` standalone | EC-004 Opsi A | QA/Eng |
| Device Android + iOS uji | ≥2 device, terdaftar Expo push token (multi-device EC-006) | QA/Mobile |
| Mobile app build dengan `expo-notifications` | **Blocking dependency** (lihat B-02) | Mobile Eng |
| EAS credentials + `EXPO_ACCESS_TOKEN` di secret store | **Blocking dependency** (lihat B-01) | DevOps |
| Flag `notification.recipientTargetingV2CompanyIds`, `notification.mobilePushV1CompanyIds` | Akses untuk toggle keanggotaan companyId per-company | Eng |
| Delivery attempt log + push ticket/receipt collection | Akses baca untuk verifikasi (mongosh staging / log) | Eng (B-04) |
| Akun login dev-app | `E2E_DEV_ADMIN_USER` / `E2E_DEV_ADMIN_PASSWORD` dari `../sixV2Automation/.env` — jangan cetak password | QA |

> **Verifikasi akun:** sebelum eksekusi, konfirmasi `username:account()` lewat Playwright named session terpisah — jangan sentuh Chrome milik user.

---

## 5. Detailed Test Cases

### Area 1 — Recipient Rules (FR-001–006)

**TC-101 — Assigned member selalu menerima (forced-on)** · FR-001 · US-001 · E2E · Positive · P0
- Pre: `member_a` assigned ke `conv_X`; semua toggle off (uji forced-on).
- Steps: Trigger event eligible di `conv_X` (mis. pesan masuk / update). Cek web notification list `member_a` + push device `member_a`.
- Expected: Notifikasi tercatat + terkirim web & mobile (jika token aktif) meski preferensi off (FR-010).

**TC-102 — Tidak ada delivery ke unrelated user** · FR-002 · E2E · Negative · P0
- Pre: `unrelated_1` satu tenant, tidak assigned, bukan supervisor scope.
- Steps: Trigger event di `conv_X`. Cek `unrelated_1` (list + web socket + device).
- Expected: Nol notifikasi baru. Delivery attempt log tidak memuat `unrelated_1`.

**TC-103 — Cross-tenant leak** · FR-002 · §11 Security · E2E · Negative · P0
- Pre: Event di tenant A pada `conv_X`.
- Steps: Cek semua user tenant B (termasuk yang assigned di objek lain).
- Expected: Nol notifikasi bocor ke tenant B (KR: 0 leak = P0 bug jika bocor).

**TC-104 — Supervisor terima `*_ENTERED_TEAM_INBOX`** · FR-003 · US-002 · E2E · Positive · P0
- Pre: `sup_teamA` supervisor team A; `conv_X` dalam state `null/external_intake/unowned_queue`.
- Steps: Assign `conv_X` ke team-inbox A (transisi pertama). Cek `sup_teamA`.
- Expected: `CONVERSATION_ENTERED_TEAM_INBOX` diterima `sup_teamA` walau bukan actor (skip-actor hanya untuk actor = dirinya sendiri; EC-003 tetap berlaku saat actor = dia).

**TC-105 — Supervisor terima `*_ASSIGNED`** · FR-003 · US-003 · E2E · Positive · P0
- Pre: `tkt_Y` di team-inbox A.
- Steps: Assign `tkt_Y` ke `member_a` oleh user lain. Cek `sup_teamA` + `member_a`.
- Expected: `sup_teamA` dapat `TICKET_ASSIGNED` (supervisor path), `member_a` dapat (assignee path) — masing-masing 1 record.

**TC-106 — Supervisor multi-team fan-out** · FR-004 · EC-002 · E2E · Boundary · P0
- Pre: `sup_multi` supervisor di team A dan B.
- Steps: Event intake di team A saja.
- Expected: `sup_multi` terima **tepat 1** notifikasi (bukan per keanggotaan team).

**TC-107 — `*_REOPENED` tidak notify supervisor** · FR-005 · E2E · Negative · P0
- Pre: `tkt_Y` closed, `sup_teamA` supervisor team A.
- Steps: Reopen `tkt_Y` (assignee `member_a`).
- Expected: `member_a` terima `TICKET_REOPENED`; `sup_teamA` TIDAK terima apa pun.

**TC-108 — Assignee = supervisor (dedupe 1 notif)** · EC-001 · E2E · Edge · P0
- Pre: `sup_teamA` di-assign sebagai assignee `conv_X` di team A-nya sendiri.
- Steps: Event `CONVERSATION_ASSIGNED` fires.
- Expected: Tepat 1 notifikasi (dedupe `userId+eventKey`).

**TC-109 — Self-assign: actor tidak diberi notif** · EC-003 · E2E · Edge · P1
- Steps: `member_a` assign dirinya sendiri ke `conv_X`.
- Expected: `member_a` tidak dapat notif (skip actor dipertahankan).

**TC-110 — Ticket standalone tanpa conversation (Opsi A)** · EC-004 · E2E · Edge · P1
- Pre: `tkt_Z` dibuat tanpa originating conversation.
- Steps: Masukkan ke team-inbox A.
- Expected: Intake notification supervisor **defer** (tidak fire / tidak error); assignee notification normal jika di-assign.

**TC-111 — Event dengan team tanpa supervisor** · EC-008 · E2E · Edge · P2
- Steps: Event di team tanpa supervisor.
- Expected: Hanya assignee yang menerima; tidak error.

**TC-112 — Actor = supervisor (memicu intake sendiri)** · US-002 AC2 · E2E · Edge · P1
- Steps: `sup_teamA` sendiri yang memasukkan item ke team inbox A.
- Expected: Tidak ada self-notification; supervisor lain dalam scope tetap terima (jika ada).

### Area 2 — Channel Preference (FR-007–012)

**TC-201 — Default on saat user baru / first evaluation** · FR-008 · API · Positive · P0
- Steps: `GET /api/v1/notification-preferences/me` untuk user tanpa record.
- Expected: `{ webEnabled: true, mobileEnabled: true }`.

**TC-202 — Toggle independen tersimpan** · FR-007 · US-004/005 · API+UI · Positive · P0
- Steps: Supervisor set `webEnabled=false` (mobile tetap on) via UI Settings → Notification; lalu kebalikannya di test terpisah.
- Expected: PATCH 200, state persist, keduanya independen.

**TC-203 — Toggle UI hanya untuk Supervisor/Admin** · FR-009 · §13 · UI · Permission · P0
- Steps: Login sebagai Member → buka Settings → Notification; ulangi sebagai Supervisor dan Admin.
- Expected: Member tidak melihat toggle; Supervisor & Admin melihat 2 toggle default ON.

**TC-204 — PATCH oleh Member ditolak** · FR-009 · §14.2 · API · Negative · P0
- Steps: `PATCH /notification-preferences/me` sebagai Member.
- Expected: `403`, tidak ada partial update (EH-007: validasi gagal = 400 tanpa partial update).

**TC-205 — Member forced-on (preferensi diabaikan)** · FR-010 · E2E · Negative · P0
- Pre: `member_a` (role Member) punya record preferensi false/false (dibuat via seed DB karena UI tidak mengekspos).
- Steps: Event assigned untuk `member_a`.
- Expected: Notifikasi tetap terkirim (preferensi diabaikan untuk `conversation_ticket`).

**TC-206 — Toggle off ≠ hilang dari list** · FR-011 · US-006 · E2E · Positive · P0
- Pre: Supervisor set kedua toggle off.
- Steps: Event fires untuk dia. Buka notification list.
- Expected: Tidak ada delivery real-time (toast/socket/push), TAPI record muncul di list saat dibuka.

**TC-207 — Kedua kanal on → keduanya deliver** · FR-012 · E2E · Positive · P1
- Expected: 1 event → web notification + push terkirim (masing-masing kanal tercatat di delivery log).

**TC-208 — Preference read gagal → fallback default-on** · EH-002 · Integration · Negative · P1
- Method: Unit test / fault injection (mock preference read error).
- Expected: Asumsi `true/true`, error logged, notifikasi tetap jalan.

**TC-209 — PATCH invalid body → 400 tanpa partial update** · EH-007 · API · Negative · P1
- Steps: PATCH dengan `webEnabled: "not-boolean"` / field invalid.
- Expected: 400 + error detail; state server tidak berubah.

### Area 3 — Dedupe & Delivery Record (FR-013–014)

**TC-301 — Dedupe `(userId, eventId)`** · FR-013 · Integration · Positive · P0
- Method: Kirim 2× event dengan `eventId` sama (consumer retry simulation).
- Expected: Tepat 1 notification record per recipient; log `notification.event.deduped` pada skip.

**TC-302 — Dedupe DB-level unique index** · FR-013 · §18 · Integration · P0
- Method: Unit/integration test repo BE — insert ganda langsung ke collection.
- Expected: Unique index menolak duplikat (bukan hanya app-level check).

**TC-303 — Event berbeda tidak di-coalesce** · FR-014 · E2E · Positive · P1
- Steps: 2 event berbeda (`eventId` beda) cepat berurutan pada `conv_X`.
- Expected: 2 record terpisah; tidak ada `collapseId`/tag di push (FR-017o).

**TC-304 — Queue crash mid-event → redelivery aman** · EH-005 · Integration · Negative · P1
- Method: Kill consumer setelah ack belum terkirim / force nack.
- Expected: Redelivery tidak membuat duplikat (dedupe menahan).

**TC-305 — Reopen + reassign dalam window sama** · EC-010 · E2E · Edge · P2
- Expected: 2 event terpisah (`*_REOPENED` + `*_ASSIGNED` jika assignee berubah), 2 notifikasi, tidak coalesce.

### Area 4 — Expo Push Transport (FR-015–017p)

> Butuh B-01 (credentials) + B-02 (mobile app). Tanpa itu, semua TC-4xx kecuali TC-404/409/410/411 (unit) berstatus **BLOCKED**, bukan FAILED.

**TC-401 — Push hanya via Expo Push API** · FR-015 · Code+Integration · Positive · P0
- Method: Review code (tidak ada pemanggilan Firebase Admin/FCM/APNs langsung) + log outbound hanya ke `exp.host`.
- Expected: Satu-satunya transport = `POST https://exp.host/--/api/v2/push/send`.

**TC-402 — `DeviceNotRegistered` → token invalid, stop sending** · FR-016 · EH-003 · Integration · Negative · P0
- Method: Token device yang sudah uninstall app / force receipt error di staging.
- Expected: Token `status=invalid`, tidak dikirim lagi; token lain user tetap menerima (EC-006 paralel).

**TC-403 — Weekly cleanup invalid >30 hari** · FR-017 · Job · Positive · P2
- Method: Seed token `invalid` dengan umur >30d, jalankan/trigger job cleanup.
- Expected: Row terhapus (hard delete), audit `token.cleanup`.

**TC-404 — Batching ≤100/request + chunking + gzip** · FR-017h · Unit+Integration · Positive · P0
- Method: Unit test payload builder (fan-out 250 → 3 chunk) + intercept request staging.
- Expected: Chunk ≤100, request gzip, `accept-encoding` sesuai.

**TC-405 — Auth header + EXPO_ACCESS_TOKEN dari secret** · FR-017i · Code+Security · Positive · P0
- Expected: Header `Authorization: Bearer …` ada; token dari config/secret store; tidak ada di log/repo.

**TC-406 — Ticket persist per (recipientUserId, eventId, expoPushToken)** · FR-017j · Integration · Positive · P0
- Expected: Setiap message menghasilkan record ticket (`status: ok` + `id`) tersimpan; makna "accepted ≠ delivered" terdokumentasi di log.

**TC-407 — Receipt reconciliation ≥15 menit, ≤1000 ids** · FR-017k · Job · Positive · P0
- Method: Kirim push, tunggu job jalan (≥15 menit setelah send).
- Expected: `getReceipts` dipanggil tidak lebih awal dari 15 menit; ≤1000 id per request; ticket → `delivery_confirmed`/`delivery_failed`.

**TC-408 — Receipt expiry 24h → `unresolved`** · EH-014 · Job · Edge · P1
- Method: Ticket tanpa receipt dengan waktu >24h (seed time di staging).
- Expected: Status `unresolved`, dihitung *unknown* (bukan failure) di KPI ≥95%.

**TC-409 — Payload >4096 byte → truncation deterministik** · FR-017l · Unit · Positive · P0
- Method: Unit test body panjang (nama entity panjang + copy lokal).
- Expected: Truncate dengan ellipsis deterministik, push tetap terkirim; pesan identik selalu terpotong di titik sama.

**TC-410 — Rate limit 600/s + backoff on 429/5xx** · FR-017m · EH-004/009 · Integration · Negative · P0
- Method: Load/burst staging (atau mock Expo balas 429).
- Expected: Batch di-requeue dengan exponential backoff + jitter, tidak pernah drop; retry ≤3 untuk transient (EH-004).

**TC-411 — Field message lengkap, body tanpa konten pesan** · FR-017n · §11 Privacy · Unit+E2E · Positive · P0
- Expected: `title`, `body` (entity display ID + actor name SAJA), `priority: 'high'`, `ttl`, `channelId` (Android), `sound` (iOS), `data: { notificationId, category, entityType, entityId, entityDisplayId }`. Body TIDAK memuat isi pesan chat.

**TC-412 — Tidak ada collapseId/tag** · FR-017o · Unit · Positive · P2
- Expected: Field tersebut tidak pernah di-set di v0.

**TC-413 — Delivery attempt log lengkap per token** · FR-017p · §11 Observability · Integration · Positive · P1
- Expected: Log memuat `eventId`, `userId`, `channel`, `result`, `errorCode`, `ticketId`, `receiptStatus` per token; TTL 90 hari.

**TC-414 — people-service RPC down → fallback assignee-only** · EH-001 · Integration · Negative · P1
- Method: Mock/kill RPC di staging.
- Expected: Assignee tetap dapat notif, branch supervisor di-skip, alert observability fire.

**TC-415 — MessageTooBig → no retry + alert** · EH-010 · Unit/Integration · Negative · P1
- Expected: Tidak retry (deterministic), alert engineering, tidak mempengaruhi push lain.

**TC-416 — MessageRateExceeded → backoff per-token** · EH-011 · Integration · Negative · P2
- Expected: Supresi push ke token itu selama backoff window; token lain user tidak terdampak.

**TC-417 — Credential errors (MismatchSenderId dkk) → DevOps page, token TIDAK di-invalid-kan** · EH-012 · Integration · Negative · P0
- Expected: Error kelas credential TIDAK menandai token invalid; alert DevOps; web tidak terdampak.

**TC-418 — UNAUTHORIZED (token salah) → fail fast** · EH-013 · Integration · Negative · P1
- Expected: Tidak retry unauthenticated; alert langsung; mobile channel down, web jalan.

**TC-419 — Multi-device: semua token aktif dikirim 1 message/token** · EC-006 · E2E · Edge · P1
- Pre: `member_a` dengan 2 device terdaftar.
- Expected: Push muncul di semua device; ticket 1:1 per token.

**TC-420 — Tidak ada token terdaftar → skip mobile, web jalan** · EC-005 · E2E · Edge · P1
- Expected: Tanpa error; web deliver normal.

**TC-421 — Logout/login mobile → token upsert pindah user** · EC-011 · E2E · Edge · P2
- Expected: `userId` token ter-update ke user baru; user lama tidak terima push di device itu.

**TC-422 — Behavior claim semantics (`MOBILE_PUSH_CLAIM_*`) vs PRD** · Gap PRD v0.3 · E2E+Code · Positive · P1
- Pre: `claimDevices()` di `expo-push.service.ts` = *"atomically reserve each device before any provider request"*; key `(messageId|eventId, sha256(token), userId, companyId)`, TTL 30 hari (*"outlive the maximum broker/provider redelivery window"*); gagal claim → skip `DUPLICATE`.
- Steps: (a) Kirim 1 event → push ke device; (b) force redelivery event yang sama (retry/RabbitMQ redeliver).
- Expected: Tepat 1 push per device per (message, event) — claim menahan duplikat, konsisten memperkuat FR-013 + EC-006 (multi-device tetap 1 per device). Retention claim 30 hari dicatat (berbeda dengan delivery log 90 hari — dokumentasikan, bukan defect).
- Catatan: mekanik terverifikasi dari kode; konfirmasi 1 kalimat ke Eng cukup untuk menutup.

#### Area 4a — Inbound-Message Alert Class (di luar PRD v0.3 — expected result dari kode + TRD)

> Kelas ini terverifikasi ada di build (pipeline `inbound-message-notification`: producer di conversation-service, dispatch di notification-service) tapi **tidak dideskripsikan di PRD v0.3** (FR-018 hanya 6 event type). Expected result disusun dari kode; **wajib direkonsiliasi dengan TRD dari Eng** (OQ-TRD) sebelum verdict final.

**TC-423 — Recipient inbound-message = active participants saja (tidak melebar)** · FR-004 (TRD) · E2E · Positive · P0
- Pre: `conv_X` dengan 2 active participant (`member_a`, `member_b`); `unrelated_1` bukan participant; supervisor team A ada.
- Steps: Kirim pesan inbound ke `conv_X`.
- Expected: Notif hanya ke `member_a` + `member_b`; **TIDAK** ke supervisor/team members (resolver producer-side, *"notification-service treats this array as final and never broadens it"*). Sender (jika user) tidak dinotifikasi (self-suppression). Conversation belum di-assign → nol recipient (by design).

**TC-424 — Web branch sound-only, TIDAK membuat record notification** · TRD §6.1.2 · E2E · Positive · P0
- Steps: Inbound masuk saat `member_a` online di web.
- Expected: Hanya event sound websocket ke `user:{userId}` (payload tanpa konten pesan — inert saat replay); **tidak** ada record baru di notification list/bell (asymmetry by design vs mobile). Pesan tetap terlihat di chat via socket existing.

**TC-425 — Mobile branch: record + push dengan preview pesan** · Gap PRD §11 · E2E · Positive · P0
- Steps: Inbound masuk saat `member_a` punya device terdaftar.
- Expected: Record notification dibuat (ada yang bisa dibuka app) + push: **title = nama pengirim, body = teks pesan (preview, maks 300 code points, whitespace collapse)**; email channel → subject, media-only → copy dari `messageType`. ⚠️ **Konflik dengan PRD §11** ("body MUST NOT contain message content") — implementasi mengikuti *product decision 2026-09-21*. Verifikasi behavior aktual, catat sebagai gap PRD untuk keputusan PM (B-06), jangan auto-defect.

**TC-426 — Flag `notification.inboundMessageAlertCompanyIds` off → suppressed** · Flag · E2E · Negative · P1
- Steps: Keluarkan companyId dari `inboundMessageAlertCompanyIds` (+ restart), kirim inbound.
- Expected: Envelope di-reject dengan rejection reason `feature_disabled` (tercatat di observability log `notification.inbound_message.outcome`); tidak ada push/sound/record.

### Area 5 — Tap-Through & Mark-Read (FR-017a–f)

**TC-501 — Payload event membawa entityType + entityId** · FR-017a · Contract · Positive · P0
- Method: Inspect envelope RabbitMQ / push `data` untuk setiap `conversation_ticket` notification.
- Expected: `entityType` + `entityId` selalu ada untuk deep-link.

**TC-502 — Web toast clickable → route ke entity + mark read** · FR-017b · US-009 · UI · Positive · P1
- Steps: Trigger event, klik toast saat muncul.
- Expected: Route ke conversation/ticket yang benar; notifikasi terkait jadi read; auto-dismiss tetap sesuai perilaku existing.

**TC-503 — Notification card clickable → route + mark read** · FR-017c · US-009 · UI · Positive · P1
- Steps: Buka notification center, klik card `conversation_ticket`.
- Expected: Route ke entity; unread cleared.

**TC-504 — Mobile push tap → deep-link entity** · FR-017d · US-007 · E2E (device) · Positive · P1
- Steps: Tap push di device Android & iOS.
- Expected: App membuka entity view yang benar.

**TC-505 — Open via tap/click = mark read** · FR-017e · E2E · Positive · P1
- Expected: Konsisten di web toast, web card, dan mobile tap.

**TC-506 — company_wide tap-through (opsional v0)** · FR-017f · UI · P2
- Expected: Tidak wajib route; tidak error jika diklik (bila clickable).

### Area 6 — Event Emission & Websocket (FR-018–025)

**TC-601 — 6 event type terpisah** · FR-018 · Contract · Positive · P0
- Method: Inspect emitted event untuk masing-masing transisi (conv/ticket × entered/assigned/reopened).
- Expected: Enum persis sesuai FR-018.

**TC-602 — `*_ENTERED_TEAM_INBOX` hanya pada transisi pertama** · FR-019 · E2E · Positive · P0
- Steps: Transisi `null/external_intake/unowned_queue` → `team_inbox_scoped`.
- Expected: Fire. Ulangi operasi setara tanpa state change.

**TC-603 — Tidak fire pada rehydrate / reconnect / retry / reassign same team** · FR-020 · EC-009 · Integration · Negative · P0
- Steps: (a) read-model rehydrate, (b) socket reconnect, (c) consumer retry tanpa state change, (d) reassign dalam team yang sama, (e) pindah team setelah pernah masuk team inbox lain.
- Expected: Semuanya TIDAK memicu `*_ENTERED_TEAM_INBOX` (EC-009: fire untuk team baru hanya jika first entry ke team inbox mana pun).

**TC-604 — Field `category` di semua event** · FR-021 · Contract · Positive · P0
- Expected: `conversation_ticket` | `company_wide` hadir di setiap notification event.

**TC-605 — Helper assign existing dipakai, payload di-extend** · FR-022 · Code review · Positive · P1
- Expected: `emitAssignNotifications` / `emitTicketAssignNotifications` tetap dipakai, bukan diganti.

**TC-606 — Socket `conversation_ticket` hanya ke `user:{userId}`** · FR-023 · Integration · Positive · P0
- Method: Monitor api-gateway emit saat event conversation_ticket.
- Expected: Room `user:{userId}` saja.

**TC-607 — Tidak ada fallback broadcast company room** · FR-024 · Integration · Negative · P0
- Expected: Tidak ada emit `company:{companyId}` untuk `conversation_ticket` (uji dengan user lain satu tenant yang listen socket).

**TC-608 — Pindah team (item antar team inbox)** · EC-009 · E2E · Edge · P2
- Expected: Sesuai FR-020 — fire hanya untuk first entry; kalau sudah pernah masuk team inbox mana pun, tidak fire lagi.

**TC-609 — Ticket conversation-originated resolve teamInboxId (Opsi A)** · EC-004 · Integration · Positive · P1
- Expected: `tkt_Y` (dari `conv_X`) me-resolve `teamInboxId` dari conversation induk; supervisor notif intake terkirim.

### Area 7 — API Contract (§14.2–14.3)

**TC-701 — Register token: validasi format** · FR-017g · §10.2 · API · Negative · P0
- Steps: POST `/api/v1/mobile-device-tokens/register` dengan (a) token valid `ExponentPushToken[abc-123]`, (b) raw FCM token, (c) string arbitrary, (d) token >512 char.
- Expected: (a) 200 upsert `status: active`; (b,c,d) `400`. Upert by `expoPushToken` (daftar ulang token sama tidak menggandakan row).

**TC-702 — Unregister token** · §14.3 · API · Positive · P1
- Expected: `status: revoked`; error 400/404/500 sesuai skenario (token tidak ada → 404).

**TC-703 — GET/PATCH preferences auth** · §14.2 · API · Negative · P0
- Steps: Tanpa auth header → 401.
- Expected: 401 untuk GET dan PATCH.

**TC-704 — Endpoint `POST .../test-push` (QA hook, rate-limited)** · Di luar PRD · API · Positive · P1
- Pre: Endpoint `@Post('test-push')` ada di api-gateway (recheck 2026-11-17) dengan `SendTestMobilePushDto` + rate limit (`TEST_PUSH_RATE_LIMIT`). Konfirmasi route + role gate ke Eng sebelum pakai.
- Steps: (a) Panggil dengan token terdaftar valid → cek push terkirim ke device uji + ticket tercatat; (b) panggil berulang melewati limit → cek 429/rate-limit; (c) panggil tanpa auth → 401; (d) token tidak valid → 400.
- Expected: Test push terkirim dan masuk pipeline ticket→receipt yang sama (bukan jalur terpisah yang tidak tercatat); rate limit bekerja; auth/validasi sesuai.
- **Catatan:** Ini mempercepat verifikasi B-01 (pipeline push tanpa trigger event bisnis) — tapi TIDAK menggantikan TC-4xx skenario event nyata.

### Area 8 — Regression (company_wide & existing)

**TC-801 — 5 kategori company_wide tidak berubah** · FR-006 · US-008 · E2E · Positive · P0
- Steps: Trigger billing, wallet, subscription, plan-changed, system-announcement (atau seed event equivalent).
- Expected: Delivery persis perilaku existing (bisa dicek dari test suite existing + observasi UI).

**TC-802 — Socket company_wide dipertahankan** · FR-025 · EC-012 · Integration · Positive · P0
- Steps: Company-wide event untuk supervisor dengan `webEnabled=false`.
- Expected: Masih diterima (preference gate hanya `conversation_ticket` — Q8 lock); broadcast `company:{companyId}` existing tetap.

**TC-803 — Regression: assign/reopen/close conversation & ticket existing** · Regression · E2E · P0
- Expected: Flow existing tidak berubah saat companyId tenant tidak ada di `notification.recipientTargetingV2CompanyIds` (baseline) dan tetap benar saat terdaftar.

**TC-804 — Flag off = baseline penuh** · §15 Rollout · E2E · Positive · P0
- Steps: Keluarkan companyId tenant uji dari `notification.recipientTargetingV2CompanyIds` (+ restart service — flag = env change + restart, jadwalkan dengan Eng; hindari flapping antar TC dengan urutan test yang disusun).
- Expected: Perilaku kembali ke broadcast path lama (legacy path terkonfirmasi masih ada — log flag service: *"every envelope stays on the legacy path"*); tidak ada error; data preferensi/token tidak corrupt.

**TC-805 — Notification list & unread count existing** · Regression · UI · P1
- Expected: List, filter/kategori (§9 visual distinction), dan unread count tidak regresi.

### Area 9 — Non-Functional (§11)

**TC-901 — Latency web p95 ≤ 3 detik** · §11 Performance · NFR · P1
- Method: Timestamp event → notifikasi tampil di client (staging, beban normal); untuk mobile diukur sampai Expo ticket acceptance.
- Expected: p95 ≤3s (web), supervisor intake ≥99% ≤3s (KR §19).

**TC-902 — Recipient resolution RPC p95 ≤ 200ms** · §11 · NFR · P2
- Method: Trace/metric people-service RPC.

**TC-903 — Payload cap stress** · FR-017l · NFR · P1
- Expected: Kasus copy terpanjang tetap ≤4096 bytes (unit + 1 live push ber-copy panjang).

**TC-904 — Fan-out besar (burst) paced, tidak drop** · §11 Scalability · NFR · P1
- Method (default **Versi B** — burst terkontrol ±200–500 recipient sekali event di dev; ukur pacing queue, chunking ≤100, backoff saat 429). **Versi A** (load test penuh, ribuan recipient, harness terpisah + estimasi sendiri) hanya jika di-override PM.
- Expected: Queue pacing + chunking bekerja; push telat tapi tidak hilang. Versi B menghasilkan PASS (partial) pada level burst terukur — klaim penuh throughput hanya untuk Versi A.

**TC-905 — Security scoping & secret hygiene** · §11 Security · NFR · P0
- Steps: (a) Cek log tidak memuat `EXPO_ACCESS_TOKEN` / plain Expo push token; (b) preference API terotentikasi + role-gated (sudah TC-204/703); (c) cross-tenant TC-103.
- Expected: Lolos semua.

**TC-906 — Retention 90 hari (delivery log, push ticket/receipt)** · §16 · NFR · P2
- Method: Cek TTL index di collection staging.
- Expected: TTL terpasang pada `timestamp`, 90 hari.

---

## 6. Automation Readiness

| Area | Deterministic? | Automation candidate | Catatan |
|---|---|---|---|
| Preference API (TC-201–204, 208–209, 703) | Tinggi | Ya — API test sixV2Automation | Seed user per role; cleanup record preferensi |
| Token register/unregister (TC-701–702) | Tinggi | Ya — API test | Token regex boundary |
| Recipient & dedupe (TC-101–108, 301–303) | Sedang | Sebagian — perlu fixture team scope + event trigger | Trigger event = API conversation/ticket; assert via notification list API |
| Socket routing (TC-606–607) | Sedang | Ya — socket listener harness | Perlu listener 2 user paralel |
| Tap-through web (TC-502–503, 505) | Tinggi | Ya — UI test (data-cy) | Route assertion + unread state |
| Expo push end-to-end (TC-401–421) | Rendah (device fisik, timing ≥15 min, pihak ketiga) | Tidak untuk v0 — manual + unit test | Kontrak deterministik (regex, batching, truncation, error mapping) di-cover unit test BE |
| Receipt lifecycle (TC-407–408) | Rendah (window 15 min–24h) | Job test di staging via time seed | Bukan kandidat CI |

---

## 7. Blockers & Open Questions (pre-execution) — status per recheck repo 2026-11-17

**Bukti recheck (branch `v2.8.4` lokal + remote-tracking ref per 2026-11-17; `git fetch` segar timeout = remote strict-unverified, tapi ref cukup segar):**
- BE: `feat/2697-notification-improvement` **merged** ke `v2.8.4` (`2191ec95`, 2026-11-16, + 2 merge CI-fix). Kode fitur terverifikasi ada di `origin/v2.8.4` @ `92ebd515` (Expo push module, `notification-preference.controller`, `mobile-device-tokens` register/unregister, `@Post('test-push')`, supervisor/team-inbox).
- FE: **merged** (`0a6bbd78`, 2026-11-16) — UI `settings/notification/preferences`, `RoleGuard`, `ManageNotificationSettingsPage`.
- Deploy: `92ebd515 2026-11-17 09:44 ci: #2697 trigerring re-build image dev` — rebuild image dev dipicu hari ini.
- Flag terimplementasi sebagai **daftar companyId**: `notification.recipientTargetingV2CompanyIds`, `notification.mobilePushV1CompanyIds`.
- Nuansa kode di luar PRD v0.3: `MOBILE_PUSH_CLAIM_RETENTION_DAYS` + `INBOUND_MESSAGE_OUTCOME.MOBILE_PUSH_SENT|FAILED` (→ TC-422).

| # | Item | Dampak | Owner | Status recheck 2026-11-17 |
|---|---|---|---|---|
| B-01 | EAS/Expo credentials (FCM v1 service account + `google-services.json` sender-id match, APNs key, `EXPO_ACCESS_TOKEN`) — **provisioning ke dev** (tidak ada staging, keputusan OQ1) | Block TC-401–421 live (kecuali unit) | DevOps + Mobile | **OPEN** — tapi ada shortcut `POST test-push` (TC-704) untuk verifikasi pipeline push begitu kredensial dev siap, tanpa trigger event bisnis |
| B-02 | Mobile app `expo-notifications` integration shipped (permission → `getExpoPushTokenAsync` → register → Android channel `channelId`) | Block end-to-end mobile push, TC-504, TC-419 | Mobile Eng | **OPEN** — token register API (TC-701) tetap bisa diuji via API dengan token sintetis `ExponentPushToken[...]` tanpa device |
| B-03 | Konfirmasi deploy + flag state di environment eksekusi (PRD §15 Phase 1–5) | Tanpa ini, "belum jalan" ≠ defect — status `BLOCKED — awaiting deploy` | Eng/PM | **HAMPIR BERES** — merge done 2026-11-16; rebuild image dev dipicu 2026-11-17 09:44. Sisa: (a) konfirmasi image sudah live di `dev-app.satuinbox.com`, (b) companyId tenant uji masuk ke **ketiga** allowlist: `notification.recipientTargetingV2CompanyIds`, `notification.mobilePushV1CompanyIds`, `notification.inboundMessageAlertCompanyIds` |
| B-04 | Akses baca delivery attempt log / push ticket-receipt collection di dev | Block verifikasi FR-017j/p, EH mapping, TC-413 | Eng | **OPEN** — catatan: branch fitur bawa `notification-retention-index.contract.js` + `notification-push-index-rollout.js`; TTL/struktur collection bisa diverifikasi setengah jalan lewat script ini (TC-906) |
| B-05 | Fixture multi-role: Member, Supervisor multi-team, Admin, unrelated user, 2 tenant | Block TC-1xx/2xx parsial; TC-103 (cross-tenant leak = KR utama) butuh tenant kedua | QA + Eng | **OPEN** — manfaatkan `notification-preference-permission-backfill` (sudah ada di kode) sebagai basis seed role/permission |
| B-06 | PRD v0.3 vs implementasi: (a) push preview berisi teks pesan vs §11 privacy (*product decision 2026-09-21*) — TC-425; (b) kelas inbound-message + flag ketiga tidak ada di PRD; (c) TRD belum dipegang | Jika PRD berubah → plan v1.2; expected result TC-423–426 bergantung TRD | PM + Eng | **OPEN** — keputusan PM diminta: update PRD v0.4 (opsi a, rekomendasi QA) atau ubah implementasi (opsi b); minta TRD ke Eng |
| B-07 | Timing receipt reconciliation (≥15 menit, 24h expiry) tidak bisa dimanipulasi tanpa time-seed di staging | TC-407/408 butuh window tunggu atau job trigger manual | Eng | **OPEN** — mitigasi: job trigger manual / time-seed / test 2 hari (logistik penjadwalan, bukan blocker keras) |

**Open questions — status per keputusan PM 2026-11-17:**
1. ~~Environment eksekusi~~ **DIPUTUSKAN: tidak ada staging — hanya dev + prod.** Semua eksekusi QA di dev (`dev-app.satuinbox.com`); dev berperan sebagai staging untuk provisioning Expo (PRD §18 "provision staging first" disesuaikan ke dev). Semua referensi "staging" di plan ini = environment dev.
2. ~~Load test scope~~ **DIPUTUSKAN: dua versi.** TC-904 default = **Versi B** (burst terkontrol); **Versi A** (load test penuh) hanya jika di-override.
3. ~~Dual-emit Phase 1~~ **CLOSED (solved dari kode):** legacy path masih aktif (log flag service: *"every envelope stays on the legacy path"* saat flag off) → TC-804 relevan. Catatan logistik: flag = env change + restart service (lihat TC-804).
4. `MOBILE_PUSH_CLAIM` → **CLOSED (mekanik terverifikasi dari kode):** claim per (message, device) = idempotency guard exactly-once, memperkuat FR-013. Residual: konfirmasi 1 kalimat ke Eng (TC-422).
5. **OPEN — TRD:** kode mengutip "TRD §6.3/§8.1/§6.1.2/D1" + FR numbering milik TRD sendiri — spec aktual kelas inbound-message. **Minta TRD ke Eng (Naftal)** untuk reconcile expected result TC-423–426 sebelum verdict final.
6. **OPEN — keputusan PM (privasi push preview):** implementasi mengirim **teks pesan sebagai body push** (preview maks 300 CP, *product decision 2026-09-21*) vs PRD §11 yang melarang konten pesan di push. Pilih: (a) update PRD v0.4 §11 mengikuti keputusan 2026-09-21 (catat trade-off lock-screen privacy), atau (b) minta Eng ubah implementasi sesuai PRD v0.3. Rekomendasi QA: (a) — keputusan produk sudah ada, tapi harus terdokumentasi resmi.
7. ~~Apakah dual-emit...~~ (gabung ke 3). Sisa: "Testing: H" sudah terjawab via keputusan OQ2.

### Sequencing eksekusi (revisi pasca-recheck)

| Gelombang | Scope | Gate |
|---|---|---|
| 1 (sekarang) | B-03 sisa: konfirmasi image live di dev-app + companyId masuk kedua flag (±30 menit) | — |
| 2 | TC recipient (1xx), preference (2xx), dedupe (3xx), event/socket (6xx), tap-through web (501–503, 505), API contract (7xx), regression (8xx) — ±70% plan | B-03 clear + B-05 fixture |
| 3 (paralel dengan 2) | Unit test push contract di branch fitur; TC-704 test-push; minta B-01 provisioning staging; kumpulkan jawaban open questions | — |
| 4 | Live mobile push (4xx), receipt lifecycle (407/408), TC-422 claim behavior | B-01 + B-02 + B-07 |

Mobile push tertunda **tidak menahan** gelombang 2; laporan akhir tetap dipisah per kanal (web PASS mandiri, mobile `BLOCKED` jika B-01/B-02 belum beres).

---

## 8. Entry / Exit Criteria

**Entry:**
- WP #2697 status Developed pada build yang benar-benar ter-deploy di env eksekusi (verifikasi bundle/UI, bukan local checkout).
- B-01/B-02 selesai untuk scope mobile push; B-03 terkonfirmasi.
- Akun uji + device uji siap; akses log (B-04) tersedia.

**Exit:**
- Semua TC P0 PASS (atau PASS (partial) dengan alasan tertulis — jangan claim PASS penuh tanpa bukti).
- 0 cross-tenant/cross-team leak (TC-103).
- Regression TC-801–805 PASS.
- Hasil di-post ke deskripsi WP #2697 sebagai **QA Post-Implementation Validation** (append di bawah `---`, brief existing tetap utuh), dengan verdict eksplisit `VERDICT: PASS | CONDITIONAL PASS | NEEDS_REVISION | FAIL`.
- Gap yang tidak ter-cover dicatat eksplisit di laporan (bukan disembunyikan).

---

## 9. Referensi

- PRD v0.3 — Google Doc `1Ldj7H6hpQlcdNePj2eEwMPuJgB3o9zpEEwMrqbFV4u0` (mirror lengkap di WP #2697)
- `Rules/core/test-design.md` — aturan test design
- Skill `workflow-qa`, `satuinbox-backend-wp-qa` — konvensi eksekusi QA SatuInbox
- PRD sections acuan: §5 US, §6 FR, §7 EH, §8 EC, §9 UI, §11 NFR, §12 state, §13 permission, §14 contract, §15 rollout, §17 Q1–Q11 (all locked)
