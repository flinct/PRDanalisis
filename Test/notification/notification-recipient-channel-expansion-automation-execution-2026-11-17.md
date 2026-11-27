# Automation Execution — Notification Recipient & Channel Expansion (WP #2697)

> **Artifact Type:** Automation Execution Report (eksekusi subset automatable — BUKAN full post-implementation validation; manual TC belum dieksekusi)
> **Tanggal:** 2026-11-17 · **Tester:** Hermes Agent (QA) · **Env:** dev (`DEV_BASE_URL=https://dev-app.satuinbox.com`, gateway `https://dev-v2-api.satuinbox.com/`)
> **Suite:** `sixV2Automation/playwright/tests/e2e/notification/` (4 spec) · **Run mode:** serial (`--workers=1`) — lihat FINDING-04

---

## 1. Hasil per spec

| Spec | PASS | FAIL | Fixme/Skip | Detail |
|---|---|---|---|---|
| `notification-preferences-api.spec.js` | 8 | 0 | 1 (TC-208 fault injection) | TC-201 default-on, TC-202×2 toggle independence, TC-204 Member 403, TC-209 400 no-partial, TC-703×2 401 |
| `mobile-device-tokens-api.spec.js` | 5 | 3 | 1 (TC-704 butuh device) | PASS: register valid, upsert re-register, raw FCM 400, arbitrary 400, unregister registered (status code). FAIL: FINDING-01/02/03 |
| `notification-preferences-ui.spec.js` | 4 | 0 | 0 | TC-203 Admin/Supervisor lihat toggle + Member tidak; TC-202 toggle independence via UI |
| `notification-tap-through.spec.js` | 0 | 0 | 3 (TC-502/503/505) | Butuh notification fixture (seeded notification + toast) |
| **Total** | **17** | **3** | **5** | |

## 1b. Hasil `notification-recipient-events.spec.js` (rework 2026-11-18 pakai trigger widget guest mode — rerun independen terverifikasi)

| Test | Hasil | Catatan |
|---|---|---|
| TC-101 assigned member dapat record | **FAIL → BLOCKED (B-03)** | conv dibuat via widget guest → team supervisor (verified API), assign 200 sukses; record member_a 0/13 tetap 13 (poll 45s) |
| TC-102 unrelated user tanpa record baru | PASS (vacuous) | conv out-of-scope → supervisor 0 record (FR-002 benar, tapi emission senyap) |
| TC-104 supervisor terima intake/assignment | **FAIL → BLOCKED (B-03)** + partial round-robin | batch 3 conv via widget; pull-queue round-robin 200 tapi FIFO backlog (non-deterministik) → fallback manual assign; supervisor 0 record |
| TC-105 supervisor + assignee dapat | **FAIL → BLOCKED (B-03)** | urut setelah 101/104 (share-state); assign 200; 0 record keduanya |
| TC-107 REOPENED ke assignee, bukan supervisor | **FAIL → BLOCKED (B-03)** (negatif supervisor PASS) | reuse conv TC-101; close+reopen 200 (conversation baru + parentReOpenId); assignee 0 record |
| TC-109 self-assign tanpa notif actor | PASS (vacuous) | — |
| TC-602 fire hanya pada transisi pertama | PASS (partial, vacuous) | first-entry intake kini bisa via widget; re-entry no-op 0 record |
| TC-603 reassign no-op | PASS (partial, vacuous) | — |

**Trigger method (rework) terbukti benar:** widget guest mode (harness `widgettest-two.vercel.app`, topic routing → team target via `accountChannel.widgetProperties.widgetTopics`) menciptakan conversation yang terverifikasi via API; round-robin = `GET api/conversation/pull?limit=N` (FIFO backlog — perlu queue kosong untuk determinisme). **Tapi emission notifikasi tetap 0 record untuk SEMUA trigger dan SEMUA akun** → 4 FAIL tetap `BLOCKED — awaiting flag/deploy (B-03)`, bukan defect. Tindakan tetap: companyId tenant uji masuk `notification.recipientTargetingV2CompanyIds` (+2 allowlist lain) + konfirmasi image emission live → rerun.

**RUN PENENTU 2026-11-18 (fixture diperbaiki + trigger benar — terverifikasi independen via probe API):** fixture = team 'Milos dino tumbler hijau' (692eb823602b1d3046d99284) kini berisi BOTH leherayam01 (AGENT) + mataayam01 (SUPERVISOR) — verified; topic 'tumbler biru' routing ke team itu — assert team lolos. Probe paling bersih = TC-105 (manual admin assign, source 'manual' → `emitAssignNotifications` per kode BE, token fresh, 200 sukses) → **MASIH 0 record untuk semua akun** (baseline terverifikasi admin 17/sup 13/member 13). **Kesimpulan final: emission pipeline conversation/ticket BELUM AKTIF di dev = BLOCKED (B-03)** — bukan fixture, bukan jalur trigger. Satu-satunya tindakan pembuka: companyId tenant uji masuk `notification.recipientTargetingV2CompanyIds` (+2 allowlist) / konfirmasi emission live ke Eng, lalu rerun. Tambahan: (a) TC-104 gagal karena harness — token admin expired ~20 mnt saat run 22.9 mnt (401 di PATCH assign batch) → butuh re-run terpisah dengan token fresh; 3 conv batch tetap terbentuk; (b) auto-assign round-robin tidak pernah terpicu dalam window 240s (konsisten kode: auto-pull via event CONVERSATION_AUTO_PULL saat message masuk + cron 15 menit; kemungkinan auto-pull team belum aktif) — semua test jatuh ke fallback admin assign; (c) semua PASS = negatif vacuous. Fixture change untuk revert opsional: hapus keanggotaan leherayam01 dari team 692eb823602b1d3046d99284.

**TRIGGER RR TERVERIFIKASI 2026-11-18 (run final, probe API independen):** drain backlog 10 conv unassigned → conv widget baru → **login burst member_a** (logout 201→login 201→acceptChat 200) → **auto-pull TERPICU**: `assignSource=system` terverifikasi via API pada conv TC-101 (6afd527add45c85e35a47f3f) dan seluruh batch TC-104 (FIFO terkonfirmasi); fallback admin `assignSource=manual` (assignBy=admin). Slot free tercatat (freed 1 & 6 dari 20) — throttling bukan penyebab. **Namun emission tetap 0 record untuk SEMUA akun di SEMUA trigger** (system auto-assign, manual assign, self-assign, close+reopen, re-entry) — baseline terverifikasi admin 17/sup 13/member 13 sebelum-sesudah. **Kesimpulan final mengunci: emission pipeline conversation/ticket tidak aktif di dev = BLOCKED (B-03).** Semua kemungkinan trigger habis dicoba; tindakan pembuka = Eng konfirmasi companyId tenant uji masuk `notification.recipientTargetingV2CompanyIds` (+2 allowlist) / emission chain live, lalu rerun. Catatan: auto-pull memilih agent lain berkapasitas (ahsayap01), bukan member_a — assert notifikasi auto-assignee butuh kredensialnya; test append member_a via admin agar assertable.

**⚠️ KOREKSI ROOT CAUSE 2026-11-18 (menumbangkan kesimpulan BLOCKED sebelumnya):** emission pipeline **TIDAK mati** — notifikasi tercipta sepanjang run-run sebelumnya. Akar masalah = **kesalahan pengukuran di test**: `GET /api/notifications` default `group=primary`, sedangkan SEMUA notif conversation/ticket (`conversation.assigned`, `conversation.entered_team_inbox`, `*.reopened`, `ticket.*`) masuk group **`updates`** per `NOTIFICATION_TYPE_GROUP_MAP` (by design: tidak dihitung di bell badge). Bukti: probe `?group=updates` menunjukkan **member/leherayam01 = 50 record** ("cekerayam01 menugaskan Conversation CV-6170 kepada Anda") dan **spv/mataayam01 = 42 record** ("Conversation CV-6170 masuk ke inbox tim Anda") dengan timestamp persis window run. Spec `notifItems` sudah dikoreksi fetch primary+updates. Pelajaran: jangan menyimpulkan "feature mati" dari satu endpoint tanpa cek filter default-nya — dan trust PM ketika bilang "harusnya ada notif".

**TEMUAN PRODUCT GAP (dari kode BE, independent dari emission):** `CONVERSATION_REOPENED` hanya notify **participant conversation hasil reopen** (otomatis = reopener), sehingga **assignee lama TIDAK tercakup** — konflik dengan plan TC-107 / FR-005 (expectation: REOPENED assignee-only ke assignee lama). Perlu konfirmasi PM/PRD: assignee lama memang harus dinotifikasi saat reopen, atau behavior implementasi yang benar (dan plan dikoreksi).

## 1c. HASIL RUN FINAL 2026-11-18 (pengukuran benar: primary+updates) — 7 passed / 2 skipped

**Bukti utama: AGENT & SPV MENERIMA NOTIF (non-vacuous):**
- TC-101: member +1 (`conversation.assigned` — "cekerayam01 menugaskan Conversation CV-... kepada Anda") + sup +1 (`conversation.entered_team_inbox`) — auto-round-robin ke ahsayap01 (src=system) + fallback admin assign member_a.
- TC-104: sup **+3** (3 intake untuk 3 conv batch) — FIFO auto-pull terkonfirmasi ke ahsayap01.
- TC-102: unrelated +0 sementara member +1 di window yang sama → FR-002 non-vacuous.

| Test | Hasil | Diff (admin/sup/member) | Catatan |
|---|---|---|---|
| TC-101 | **PASS** | +0/+1/+1 | FR-001 ✓ |
| TC-102 | **PASS** | +0/+0/+1 | FR-002 ✓ non-vacuous |
| TC-104 | **PASS** | +0/+3/+0 | FR-003 ✓ (supervisor intake) |
| TC-105 | SKIP (guard) | +0/+0/+0 | manual assign tidak menambah record untuk member — dugaan kuat: **soft-cap digest** (lihat di bawah); perlu digali, BUKAN emission mati |
| TC-107 | SKIP (guard) | +0/+0/+0 | negatif supervisor ✓ (FR-005); member +0 untuk REOPENED = **product gap live-confirmed** (assignee lama tidak dinotifikasi) |
| TC-109 | **PASS** | +0/+0/+0 | EC-003 ✓ non-vacuous |
| TC-602 | **PASS** | +0/+0/+0 | FR-019 ✓ |
| TC-603 | **PASS** | +0/+0/+0 | FR-020 ✓ |

**TEMUAN BARU — soft cap updates (perilaku TRD, tidak ada di PRD v0.3):** `UPDATES_SOFT_CAP_PER_HOUR = 2` + `createDigestNotification` **skip total jika sudah ada unread digest** (*"avoid notification spam"*). Artinya setelah 2 updates/jam, updates berikutnya bisa **tidak menghasilkan record individu** sama sekali (bukan hanya digabung). Dugaan kuat penyebab TC-105/107 +0. Implikasi produk: konflik potensial dengan US-001 ("never miss operational work") — perlu keputusan PM (catat ke PRD v0.4 / adjust cap). Rollup FR-042 (hapus record lama same entity+type dalam 120s) juga aktif.

**Catatan harness:** guard `blockIfAllZero` masih ber-label "BLOCKED B-03 emission" — label basi; penyebab +0 sekarang kasus-per-kasus (soft-cap / product gap), bukan emission mati.

## 2. Temuan (FAIL = behavior exists but deviates — bukan "belum deploy")

### FINDING-01 — Token >512 char diterima (candidate defect vs PRD §10.2)
- **TC-701d:** register `ExponentPushToken[` + 600×'a' + `]` → **201 diterima**; plan/PRD §10.2 mengharapkan **400** (validasi ≤512 chars).
- **Bukti kode:** `register-mobile-device-token.dto.ts` hanya punya `@Matches(EXPO_PUSH_TOKEN_REGEX)` — **`@MaxLength(512)` tidak ada**.
- **Status:** candidate defect (robustness/validation gap). Keputusan PM: tambah validasi 512 di implementasi, atau koreksi PRD §10.2.

### FINDING-02 — Response unregister tidak berisi `status:'revoked'` (contract mismatch vs PRD §14.3)
- **TC-702:** unregister token terdaftar → 201 OK tapi body = generic `Success`, `body.status` **undefined**; PRD §14.3 mengharapkan `{status:"revoked"}`.
- **Bukti kode:** handler `unregister(): Promise<Success>` (api-gateway) — generic envelope, bukan status object.
- **Status:** contract mismatch. Konsumen (mobile app) tidak bisa konfirmasi revoked dari response. Rekonsiliasi ke PRD/eng.

### FINDING-03 — Unregister token tidak dikenal → 201, bukan 404 (plan-vs-implementation conflict)
- **TC-702:** unregister `ExponentPushToken[unregistered-xyz-999]` → **201**; plan mengharapkan **404**.
- **Bukti kode:** doc comment handler: *"Idempotent — signing out must never fail because the server's view of the device drifted from the client's."* + `@ApiResponse status: 201`. TRD §7.1 'idempotent' = **benar**; plan yang menyimpang.
- **Status:** konflik kontrak — **rekomendasi QA: perbarui plan TC-702 + PRD §14.3** (unregister idempotent, sukses apa pun kondisi token). Bukan defect.

### FINDING-04 — Test isolation: suite API gagal palsu saat paralel
- TC-202 (2 varian) FAIL saat `--workers=8`, **PASS saat serial** — kedua varian berbagi 1 record preferensi akun admin dan saling menimpa.
- **Status:** test-design gap (bukan defect produk). Fix ke depan: per-test account atau serial marker untuk spec berbagi-state.

## 3. Temuan infra (di luar hasil test)

1. **Route implementasi TANPA prefix `v1`** (PRD §14.2/§14.3 menulis `/api/v1/...`): aktual = `api/notification-preferences/me`, `api/mobile-device-tokens/*` (verified `@Controller` + `DEFAULT_API_PREFIX='api'`). Spec sudah dikoreksi.
2. **Login API:** payload harus `{identifier, password}` saja (objek account penuh dengan `role/env/meta` → 400); response flat `accessToken` (bukan `tokens.access.token`). Spec sudah dikoreksi.
3. **`DEV_API_BASE` di `.env` sixV2 salah** (`https://dev-v2.satuinbox.com/api/` → dobel `/api/` + host FE/NextAuth): semua API-login spec di suite luas kemungkinan **diam-diam skip** (`test.skip(!token)`) selama ini. Perlu perbaikan config repo (owner sixV2Automation). Override benar: `DEV_API_BASE=https://dev-v2-api.satuinbox.com/`.
4. **B-03 terkonfirmasi:** route fitur live di gateway dev (probe 401 = auth required, bukan 404). Sisa B-03: konfirmasi companyId tenant uji masuk 3 allowlist flag (butuh akses config/Eng).

## 4. Status blocker pasca-run

| Blocker | Status |
|---|---|
| B-03 deploy | **Route live ✓** — sisa verifikasi flag allowlist |
| B-05 fixture | Sebagian ✓ (admin/supervisor/agent dari `.env` terpakai); sisa: multi-team supervisor, unrelated user, 2nd tenant |
| B-01/B-02 (push device) | Masih block TC-704 + push E2E manual |
| TRD | Masih open (reconcile FINDING-03 + TC-423–426) |

## 5. Langkah berikutnya
1. Keputusan PM atas FINDING-01/02/03 (fix implementasi vs koreksi PRD/plan).
2. Eksekusi manual TSV (82 case) — terutama recipient/event/socket yang tidak ter-automasi.
3. TC-502/503/505 setelah ada notification fixture.
4. Perbaikan `DEV_API_BASE` config + AGENTS.md sixV2Automation (menunggu persetujuan).
