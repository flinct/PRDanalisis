# Assessment Report: Opsi Kirim / Tidak Kirim CSAT saat Close Conversation

> **Artifact Type:** Assessment Report (decision-bearing)
> **Owner:** Analyst
> **Source Brief:** `Assessments/change-intake/2026-11-26-csat-skip-on-close-brief.md` (v1.0)
> **Version:** `v1.1`
> **Previous Version:** `v1.0` (pre-decision, OQ terbuka)
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`, `Rules/profiles/satuinbox.yml`
> **Tanggal:** 2026-11-26
> **Decision:** `PROCEED` (v1.1 — semua syarat v1.0 sudah dipenuhi PM)

---

## 1. Ringkasan Eksekutif

Request: user dengan permission memilih **kirim atau abaikan CSAT** saat menutup conversation.

Keputusan PM (2026-11-26) menutup semua blocker v1.0:

| Keputusan | Konsekuensi teknis yang sudah diverifikasi |
|-----------|--------------------------------------------|
| Gate = **permission**, bukan role | Butuh permission baru. **Temuan:** tidak ada action `skip_csat` — harus dibuat di `PermissionActionEnum` + `ConversationPermission`. `MANAGE_CSAT` existing bersifat setting-level (`setting:csat`), bukan per-room. |
| Reopen = **room baru**, keputusan ulang | Cocok dengan perilaku kode: `reopenConversation` memanggil `createUniqueConversation` → record baru, tanpa pewarisan state. **Tidak ada pekerjaan tambahan.** |
| **Metrik baru + breakdown** | Harus aditif. Skema `csats` tidak menyimpan prompt/decision, jadi sumber data metrik baru = field `csatDecision` di conversation, bukan koleksi `csats`. |
| **Popup** setelah klik Tutup | Wajib mengubah `useHandleCloseConversation` yang sekarang hanya membuka dialog bila ada tiket terbuka (G-06). Untuk user tanpa permission, popup tidak muncul. |
| Default **kirim** | Aman: `undefined` = perilaku lama. Tidak ada migrasi data. |

Status analisis: **siap masuk patch PRD.** Sisa 3 pertanyaan turunan (OQ-09..OQ-11) adalah keputusan desain teknis yang dapat diselesaikan di Gate B tanpa mengubah scope.

---

## 2. Bukti Current Behavior (code-level)

| # | Fakta | Bukti |
|---|-------|-------|
| E-1 | CSAT dikirim **sebelum** status conversation diubah menjadi CLOSE | `apps/conversation-service/src/app/services/conversation.service.ts:2161-2172` |
| E-2 | Gate CSAT hanya 2 level: `csatConfig.conversation` dan `channelSetting.enabled` | `conversation.service.ts:2282-2286`, `:2373-2380` |
| E-3 | Tidak ada parameter skip di jalur close mana pun | `proto/conversation.proto:377-380` (`GetConversationRequest { id, userContext }`) |
| E-4 | Bulk close memanggil `closeConversation` per id, tanpa body tambahan | `conversation.service.ts:6972-6986` |
| E-5 | Gateway single close: `@Patch(':id/close')` tanpa `@Body()` | `apps/api-gateway/src/app/conversation/conversation.controller.ts:1541-1569` |
| E-6 | Gateway bulk close: `BulkCloseDto extends BulkBaseDto`, hanya `ids` | `apps/api-gateway/src/app/conversation/dto/bulk-close.dto.ts`, `bulk-base.dto.ts:7-17` |
| E-7 | Dialog close di FE hanya muncul bila ada tiket belum CLOSED | `apps/omnichannel/hooks/conversation/useConversationAction.ts:203-212` |
| E-8 | Bulk close di FE tanpa dialog konfirmasi | `ConversationChatListBulkAction.tsx:452-469` |
| E-9 | `CsatConfig` tidak punya field granularitas per-close | `apps/company-service/src/app/schemas/csat-config.schema.ts:36-96` |
| E-10 | Conversation document tidak punya field penanda CSAT | grep `skipCsat`/`csatEnabled`/`sendCsat` = 0 hasil di `apps/` |
| E-11 | CSAT tidak memblokir close (try/catch) | `conversation.service.ts:2272-2306` |
| E-12 | Response Rate = responses / messages `isCsat=true` | `libs/common/src/lib/utils/csat-aggregation.util.ts:169-201` |

---

## 3. Gap Register (existing, relevan untuk fitur ini)

| ID | Gap | Bukti | Dampak ke fitur baru | Perbaiki kapan |
|----|-----|-------|----------------------|----------------|
| **G-01** | `csats` tidak punya index apa pun (tidak ada unique, tidak ada `companyId`) | grep `createIndex`/`index(` di 2 schema + `base-csat` = 0 | Fitur skip menambah volume tulis ke koleksi tak ber-index → analytics CSAT makin lambat | **Bersamaan S1** (unique `{companyId, conversationId}`) |
| **G-02** | "One response per entity" hanya dijamin token one-time Redis, bukan storage | `csat.controller.ts:150-155` (cek hanya saat GET, tidak saat POST submit) | Skip mengubah alur prompt; tanpa unique index, double-submit tetap mungkin | **Bersamaan S1** |
| **G-03** | Response Rate memakai denominator *messages terkirim*, bukan *prompt sukses* | `csat-aggregation.util.ts:169-201` | Skip menurunkan denominator → rate naik artifisial | **Bersamaan S2** (penanda skip) atau metrik baru |
| **G-04** | Token TTL 7 hari, PRD EC-003 minta window 14 hari | `CacheTTLEnum.ONE_WEEK` di `conversation.service.ts:2361` | Tidak langsung — tapi skip mempersulit reasoning tentang "prompt yang tidak pernah dijawab" | Terpisah |
| **G-05** | `isEnabled` (master switch) tidak dicek di jalur trigger | `conversation.service.ts:2283` hanya cek `.conversation` | Menambah mode baru di atas flag yang sudah setengah berfungsi | **Bersamaan S1** ( minimal: konsistenkan) |
| **G-06** | Close tanpa tiket tidak memunculkan dialog apa pun di FE | `useConversationAction.ts:203-212` | Opsi CSAT tidak akan terlihat pada mayoritas close livechat | **Bersamaan S2** (blocking UI) |

**Catatan:** G-01..G-06 adalah gap **existing**, bukan akibat request ini. Namun tiga di antaranya (G-01, G-02, G-06) membuat fitur baru tidak bisa diimplementasikan dengan benar tanpa disentuh lebih dulu. Ini bukan scope creep — ini dependency teknis.

---

## 4. Design Options

### 4.1 Bentuk UI (OQ-05 RESOLVED: popup)

**Keputusan: popup setelah klik tombol Tutup.**

Konsekuensi yang harus diimplementasikan:

1. **`useHandleCloseConversation` diubah.** Sekarang: `pendingId` → tunggu `ticketData` → jika ada tiket terbuka buka dialog, selain itu `executeClose` langsung (`useConversationAction.ts:203-212`). Baru: selalu tampilkan popup (dengan dua pilihan) untuk user ber-permission, dan popup juga memuat daftar tiket terbuka bila ada — dua informasi dalam satu dialog, bukan dua dialog berurutan.
2. **User tanpa permission skip** → perilaku hari ini dipertahankan (tutup langsung bila tak ada tiket terbuka). Menghindari langkah tambahan yang tidak berguna (OQ-10).
3. **CSAT disabled** (company `conversation=false` atau channel `enabled=false`) → popup tidak muncul sama sekali (OQ-11), karena tidak ada CSAT untuk dikirim.
4. Brief §5 R-05 (opsi tak terlihat karena dialog hanya muncul saat ada tiket) **tertutup** oleh keputusan ini — tetapi konsekuensinya adalah dialog sekarang muncul pada **setiap** close untuk user ber-permission. Ini biaya interaksi yang harus diterima PM secara sadar.

Mockup copy (dua tombol + satu baris penjelasan) masuk PRD §9 UI & UX.

### 4.2 Semantik nilai (tiga state, bukan boolean)

Yang harus dibedakan bukan dua kondisi, melainkan **tiga**:

1. `SEND` — user eksplisit memilih kirim.
2. `SKIP` — user eksplisit memilih abaikan.
3. `UNSPECIFIED` — tidak ada keputusan; **perilaku lama berlaku** (kirim bila company+channel enabled).

State ketiga wajib ada agar: (a) client lama (mobile, integrasi eksternal, request yang tidak di-update) tidak berubah perilaku; (b) rollback tidak butuh migrasi; (c) bug client tidak bisa mematikan CSAT massal.

**Konsekuensi penting:** nilai boolean `false` pada payload baru berbahaya bila tidak dibedakan dari `undefined`. Implementasi harus memakai enum (`CsatDecision { UNSPECIFIED=0, SEND=1, SKIP=2 }`) atau pemeriksaan eksplisit `=== false`. Bila OQ-06 = "default kirim", maka `UNSPECIFIED` → jalankan gate lama → kirim.

### 4.3 Persistensi keputusan

| Pilihan | Isi | Trade-off |
|---------|-----|-----------|
| **P1. Field di conversation** | `csatDecision: 'sent' \| 'skipped' \| 'not_eligible' \| null`, `csatDecidedBy`, `csatDecidedAt` | Audit trail penuh, **dan satu-satunya sumber data untuk metrik baru** yang diputuskan di OQ-04. Perlu perubahan schema conversation + projection di list API. |
| **P2. Event di timeline** | Event `CSAT_SKIPPED` | Terlihat supervisor tanpa query baru | Menyentuh event contract + socket payload. Tetap opsional. |
| **P3. Tidak dipersistensi** | Skip = tidak terjadi apa-apa | Effort nol | **Gugur** — bertentangan langsung dengan keputusan OQ-04 (metrik baru butuh sumber data). ❌ |

**Keputusan: P1 wajib.** OQ-04 (metrik baru + breakdown) tidak mungkin dipenuhi tanpa P1, karena `csats` hanya menyimpan **jawaban**, bukan **prompt yang diabaikan**.

---

## 5. Impact Analysis

### 5.1 Conversation lifecycle & state machine

- Close saat ini: kirim CSAT → update status → auto-pull → track metrics. Menambah parameter tidak mengubah urutan; hanya menambah cabang pada langkah pertama.
- **Risiko:** `closeConversation` juga dipakai oleh `bulkCloseConversation` dan oleh alur "move to done" pada conversation bertiket. Bila parameter diberi default `skip` karena inisialisasi yang salah, semua close otomatis berhenti mengirim CSAT. Mitigasi: `undefined` = kirim (lihat §4.2) + unit test eksplisit untuk `undefined`, `true`, `false`.
- **Reopen:** `reopenConversation` membuat **conversation baru** (`createUniqueConversation`), sehingga keputusan close sebelumnya tidak otomatis terbawa. Ini artinya OQ-02 punya konsekuensi implementasi nyata: mewarisi keputusan butuh lookup ke `parentReOpenId`.

### 5.2 API & contract

| Endpoint | Perubahan | Backward compatibility |
|----------|-----------|------------------------|
| `PATCH /conversation/:id/close` | Tambah body opsional `{ sendCsat?: boolean }` | Aman: tanpa body = `undefined` = perilaku lama |
| `PATCH /conversation/bulk/close` | Payload `{ ids, sendCsat? }` | Aman dengan alasan sama |
| gRPC `CloseConversation` | **Tidak bisa** memakai `GetConversationRequest` lagi bila parameter ditambahkan (message itu dipakai bersama `ReopenConversation`, `GetConversation`, dll) | Perlu message baru `CloseConversationRequest { id, userContext, optional bool sendCsat }` + `bulk` request. Proto change = regenerasi client — perlu koordinasi deploy BE sebelum FE. |
| Socket / webhook | Tidak berubah bila P2 tidak diambil | - |

**Temuan teknis yang perlu diputuskan di Gate B:** bentuk `optional bool sendCsat` pada protobuf3 tidak membedakan `false` dari absen pada beberapa generator bahasa. Alternatif yang lebih aman: enum `CsatDecision { UNSPECIFIED = 0, SEND = 1, SKIP = 2 }`. Ini sesuai §4.2 dan menghilangkan kelas bug "falsy default".

### 5.3 Metrik CSAT (OQ-04 RESOLVED: metrik baru + breakdown)

**Keputusan user: metrik baru, bisa di-breakdown.** Aditif.

Kondisi existing (G-03): `CSAT Response Rate` = `totalResponses / totalSent`, di mana `totalSent` dihitung dari jumlah message `isCsat=true` (`csat-aggregation.util.ts:169-201`). Setelah skip tersedia, denominator ini **tidak lagi mencerminkan niat** karena prompt yang diabaikan tidak pernah menjadi message.

**Sumber data metrik baru = `csatDecision` di conversation (P1), bukan koleksi `csats`.**
Alasan: `csats` hanya menyimpan jawaban yang masuk. Skip tidak menghasilkan dokumen apa pun di `csats` — sehingga tanpa P1, skip tidak terhitung sama sekali.

**Metrik baru yang diusulkan:**

| Metrik | Definisi | Status |
|--------|----------|--------|
| **CSAT Prompt Sent** | conversation closed dengan `csatDecision = 'sent'` | Baru |
| **CSAT Prompt Skipped** | conversation closed dengan `csatDecision = 'skipped'` | Baru |
| **CSAT Prompt Not Eligible** | closed tapi CSAT disabled / channel disabled / tanpa identifier customer | Baru |
| **CSAT Prompt Coverage** | `sent / (sent + skipped)` — seberapa sering tim benar-benar mengirim | Baru |
| **Skip Rate** | `skipped / (sent + skipped)` — indikator perilaku tim | Baru |
| **CSAT Response Rate (v2)** | `responses / prompt_sent` — rate yang benar secara semantik | Baru, di samping yang lama |
| CSAT Response Rate (existing) | `responses / messages isCsat` | **Dipertahankan** (C-06) |

**Dimensi breakdown** (mengikuti dimensi analytics existing agar konsisten):
channel · team inbox · agent (assignee / last handled by) · source (conversation vs ticket) · rentang tanggal.

**Implikasi teknis:**
- `CsatMetricsService` sekarang punya 2 sumber: agregasi `csats` (jawaban) dan agregasi conversation (`csatDecision`). Merge dilakukan di layer metric, bukan di service conversation.
- Perlu endpoint/RMQ baru ke conversation-service: hitung `csatDecision` per dimensi. Ini pekerjaan BE paling berat di fitur ini.
- Data historis (sebelum rilis) tidak punya `csatDecision` → harus ditampilkan sebagai `not_eligible`/`unknown`, **bukan** dihitung sebagai skip. Ini mencegah tren "skip meledak" pada hari deploy.
- **Tidak ada perubahan** pada metrik lama, sehingga dashboard existing tidak breaking.

### 5.4 RBAC (OQ-01 RESOLVED: permission-based)

**Keputusan user: "yang punya permission".**

Temuan verifikasi:

| Fakta | Bukti |
|-------|-------|
| Tidak ada action `skip_csat` di enum | `apps/omnichannel/types/rbac.ts` — grep `csat` → hanya `CSAT = 'csat'` (setting-level) |
| `MANAGE_CSAT` = `setting:csat` — level setting, **bukan** level room | `constants/rbac.ts:84`; dipakai hanya untuk gating nav item `SettingNavItemDefault.tsx:73` |
| Close conversation dijaga `conversation:change_status` | `conversation.controller.ts:1555` `@RequirePermissions([ConversationPermission.CHANGE_STATUS])` |
| **Tidak ada RBAC di endpoint CSAT config** | `company.controller.ts` — grep `RequirePermissions` = **0 hasil**; `POST/GET csat/config` hanya `@UseGuards(JwtAuthGuard)` |
| Page `settings/inbox/csat` **tidak punya guard** | `ManageCsatSettings.tsx` tanpa permission check; route `page.tsx` hanya generate metadata |

**Keputusan implementasi:**

1. Buat action baru `SKIP_CSAT = 'skip_csat'` di `PermissionActionEnum` (FE) + entry `ConversationPermission.SKIP_CSAT`, dan padanannya di BE permission registry.
2. Gate endpoint `PATCH /conversation/:id/close` tetap `CHANGE_STATUS`; `SKIP_CSAT` **dicek terpisah** hanya bila request berisi `decision = SKIP`. Tidak boleh menjadi syarat untuk close biasa.
3. FE: entri/opsi "Abaikan CSAT" di popup **hanya di-render** bila user punya `SKIP_CSAT`. User tanpa permission → popup tidak muncul (OQ-10).
4. **Rekomendasi tambahan (di luar scope patch ini, tapi wajib dicatat):** celah RBAC pada `company/csat/config` dan page CSAT Settings adalah temuan existing — siapa pun yang login bisa mengubah konfigurasi CSAT seluruh company. Ini **tidak** diperbaiki di sini (bukan scope), tapi harus menjadi WP terpisah.

**Catatan risiko metrik:** karena gate berbasis permission (bukan role), Admin dapat memberikan `SKIP_CSAT` ke Agent. Bila itu terjadi, CSAT menjadi self-selected. Mitigasi: metrik **Skip Rate per agent** wajib ada sejak v1 agar efek ini terlihat, bukan tersembunyi.

### 5.5 Bulk close

- Tanpa opsi di bulk, kasus paling butuh skip (bersihkan 50 chat spam) tetap mengirim 50 survei. Jadi bulk **masuk scope**.
- **Keputusan (OQ-12): popup yang sama**, satu pilihan untuk seluruh batch. Tidak menambah dua entri menu.
- **Risiko:** bulk close tidak punya dialog konfirmasi sama sekali (E-8). Menambahkan popup = satu klik tambahan pada aksi yang dirancang cepat, tetapi konsisten dengan keputusan OQ-05 (popup untuk single close). PM sudah memilih konsistensi di atas kecepatan.
- Batch campuran (sebagian CSAT disabled) → popup hanya muncul bila minimal satu conversation akan mengirim CSAT.

### 5.6 Reopen (OQ-02 RESOLVED)

**Keputusan: keputusan diambil ulang, karena reopen = room baru.**

Ini **cocok dengan kode** tanpa pekerjaan tambahan: `reopenConversation` memanggil `createUniqueConversation(payload)` (`conversation.service.ts:2498`) yang membuat record conversation baru. Field `csatDecision` pada record baru bernilai default (`null`), sehingga close berikutnya menampilkan popup lagi.

Konsekuensi yang harus dicatat di PRD:
- Conversation yang di-skip lalu direopen → close kedua **bisa** mengirim CSAT. Ini disengaja: reopen berarti masalah belum tuntas, dan CSAT kedua justru lebih bernilai.
- Untuk audit, riwayat skip tetap terlihat pada record conversation lama (yang tertutup), tidak hilang.

### 5.7 Regression scope

Wajib diuji ulang setelah perubahan:

1. Single close dengan CSAT enabled → prompt terkirim (default lama tidak boleh berubah).
2. Single close dengan CSAT disabled (company) → tidak terkirim.
3. Single close di channel yang disabled → tidak terkirim.
4. Single close + skip → tertutup, tidak ada prompt, keputusan tercatat.
5. Bulk close campuran (beberapa conversation punya tiket terbuka) → tidak ada perubahan perilaku selain CSAT.
6. Reopen setelah skip → sesuai OQ-02.
7. Member Performance CSAT tab → angka tidak error, Response Rate sesuai keputusan OQ-04.
8. Close ticket (`moveToDone`) → **tidak berubah** (out of scope, verifikasi tidak tersentuh).

### 5.7 Risk register

| ID | Risiko | Probabilitas | Dampak | Mitigasi |
|----|--------|--------------|--------|----------|
| R-01 | Default salah → CSAT berhenti terkirim massal pada rilis | Medium | **Critical** | Tiga state (§4.2), enum bukan bool, feature flag per company, unit test `undefined` |
| R-02 | Response Rate naik artifisial → keputusan bisnis salah | **High** | High | P1 + OQ-04(b) dirilis bersamaan, bukan menyusul |
| R-03 | Agent skip massal → sinyal CSAT hilang sebagai metrik agent | Medium | High | OQ-01: batasi role atau laporkan skip rate per agent |
| R-04 | Proto shared message diubah sembarangan → regenerate client rusak untuk `ReopenConversation` | Medium | High | Message baru, jangan modifikasi `GetConversationRequest` |
| R-05 | Opsi tidak terlihat karena dialog close hanya muncul saat ada tiket terbuka | **High** | Medium | G-06 diperbaiki di S2, atau pakai UI opsi C |
| R-06 | Bulk close melewatkan opsi → survei massal ke chat spam | High | Medium | S3 dalam scope, tidak ditunda tanpa keputusan |
| R-07 | Mobile app (belum punya CSAT) memanggil close tanpa flag | Low | Low | `undefined` = perilaku lama (sudah tertangani) |

---

## 6. Rekomendasi Bentuk Fitur (v1.1, final setelah keputusan PM)

**Backend (S1)**
1. Proto: `enum CsatDecision { UNSPECIFIED = 0; SEND = 1; SKIP = 2 }`; **message baru** `CloseConversationRequest { id, userContext, CsatDecision decision }` — jangan modifikasi `GetConversationRequest` (dipakai bersama `ReopenConversation`/`GetConversation`).
2. Gateway: `@Patch(':id/close')` menerima body opsional `{ csatDecision?: 'send' | 'skip' }`; `BulkCloseDto` diperluas dengan field yang sama.
3. Permission: action baru `skip_csat` di BE permission registry; dicek **terpisah** hanya bila `decision = SKIP`. `CHANGE_STATUS` tetap gate utama close.
4. `closeConversation`: `SKIP` → lewati `sendCsatForClosedConversation`, tulis `csatDecision='skipped'` + `csatDecidedBy` + `csatDecidedAt`; `SEND`/`UNSPECIFIED` → perilaku lama, lalu tulis `'sent'` / `'not_eligible'` sesuai hasil gate.
5. Field conversation: `csatDecision`, `csatDecidedBy`, `csatDecidedAt` (default `null` = legacy).
6. Sekalian: unique index `{companyId, conversationId}` pada `csats` (tutup G-01 + G-02).

**Frontend (S2)**
1. `useHandleCloseConversation` diubah: selalu buka popup untuk user ber-`skip_csat`, dengan dua tombol — **Kirim CSAT** / **Abaikan CSAT** (dan daftar tiket terbuka bila ada, dalam dialog yang sama).
2. User tanpa permission → alur hari ini dipertahankan.
3. Popup tidak dirender bila CSAT tidak akan terkirim (company/channel disabled).
4. Copy Indonesia + 1 baris penjelasan konsekuensi masing-masing pilihan.

**Frontend (S3)**
1. Popup yang sama pada bulk close, satu pilihan untuk seluruh batch.

**Metrik (S4)**
1. `CsatMetricsService`: agregasi kedua sumber (`csats` jawaban + conversation `csatDecision`), merge di layer metric.
2. Endpoint/RMQ baru ke conversation-service: hitung decision per dimensi (channel, team inbox, agent, source, tanggal).
3. Metrik baru di UI: Prompt Sent / Skipped / Not Eligible / Coverage / Skip Rate / Response Rate v2. Metrik lama **tidak dihapus**.

**Tidak di-scope, catat sebagai WP terpisah**
- RBAC pada `POST/GET company/csat/config` (tidak ada `@RequirePermissions`) dan page `settings/inbox/csat` (tanpa guard).
- Default `threshold` tidak konsisten (0 / 1 / 2).
- i18n key yatim `thresholdLabel`, `thresholdDesc`, `autoTicketLabel`.

---

## 7. Estimasi (hour-based, sesuai konvensi)

| Irisan | Item | BE | FE | QA |
|--------|------|----|----|----|
| **S1** | Proto enum + message baru + gateway body + service + field + permission + index + unit test | 14 | 0 | 5 |
| **S2** | Popup close (dua pilihan) + render condition + copy + i18n | 0 | 8 | 5 |
| **S3** | Bulk: payload + popup batch | 3 | 4 | 3 |
| **S4** | Metrik baru + breakdown + endpoint conversation decision | 10 | 6 | 4 |
| **Total** | | **27** | **18** | **17** |

**S1+S2 (MVP yang bisa dirilis) = 32 jam.** Dengan S3+S4 = 62 jam total.

Perbandingan dengan v1.0: naik dari 27 → 32 jam untuk MVP, karena keputusan OQ-05 (popup) menambah refactor `useHandleCloseConversation` dan OQ-01 (permission) menambah action baru di dua sisi.

---

## 8. Decision

**`PROCEED`**

Dasar:
- Semua OQ blocking v1.0 sudah dijawab PM dengan keputusan yang **konsisten dengan arsitektur existing** (reopen = record baru, default kirim = `undefined` = perilaku lama).
- Tidak ada migrasi data; rollback cukup dengan mengabaikan field baru.
- Risiko utama v1.0 (R-01 default salah, R-02 metrik terdistorsi) sudah dimitigasi oleh keputusan OQ-06 (default kirim) dan OQ-04 (metrik baru dari sumber `csatDecision`).

**Syarat yang tetap berlaku saat implementasi (bukan blocker PRD):**
1. Tiga state di kontrak — enum, bukan boolean.
2. `csatDecision` dipersistensi **sebelum** metrik S4 dikerjakan; metrik tanpa field ini akan salah sejak hari pertama.
3. Popup **tidak boleh** muncul untuk user tanpa permission atau saat CSAT tidak akan terkirim — kalau tidak, agent mendapat klik tambahan tanpa manfaat.
4. Data historis tanpa `csatDecision` ditampilkan sebagai unknown, bukan skip.
5. `CSAT Prompt Coverage` dan **Skip Rate per agent** wajib ada di v1 S4 — tanpanya, keputusan "gate = permission" membuka celah CSAT menjadi self-selected tanpa terdeteksi.

---

## 9. Keputusan PM (tercatat)

| # | Keputusan | Tanggal |
|---|-----------|---------|
| OQ-01 | Gate = permission (bukan role hardcoded) | 2026-11-26 |
| OQ-02 | Reopen = room baru → keputusan diambil ulang | 2026-11-26 |
| OQ-04 | Metrik baru + breakdown (aditif, metrik lama tetap) | 2026-11-26 |
| OQ-05 | Popup kirim / abaikan setelah klik Tutup | 2026-11-26 |
| OQ-06 | Default kirim | 2026-11-26 |

Sisa pertanyaan turunan (OQ-09 nama permission, OQ-10 popup untuk user tanpa permission, OQ-11 popup saat CSAT disabled) diputuskan dengan usulan Analyst di §7.2 brief dan **tidak mengubah scope**.

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-26 | v1.0 — initial assessment, gap register, impact, decision PROCEED_WITH_CAUTION | Dany Christian |
| 2026-11-26 | **v1.1** — OQ-01/02/04/05/06 resolved. §4.1 UI jadi popup, §4.3 P1 wajib (sumber metrik), §5.3 metrik baru + breakdown, §5.4 RBAC permission-based + temuan celah RBAC existing, §5.6 reopen, §6 bentuk final, §7 estimasi naik (MVP 32 jam), §8 decision → PROCEED. | Dany Christian |