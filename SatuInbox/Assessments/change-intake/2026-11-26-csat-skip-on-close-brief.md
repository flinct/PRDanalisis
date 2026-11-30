# Change Intake Brief: Opsi Kirim / Tidak Kirim CSAT saat Close Conversation

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** Percakapan user 2026-11-26 — "saya mau tambah ada opsi kirim dan tidak kirim csat saat close conversation"
> **Artifact Path:** `Assessments/change-intake/2026-11-26-csat-skip-on-close-brief.md`
> **Version:** `v1.1`
> **Previous Version:** `v1.0` (OQ terbuka, belum ada keputusan)
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml` (governance strict)
> **Supporting Context:** `Rules/formats/satuinbox-op-task-title.md`, `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md`, `PRD/CSAT/PRD Setting - Auto Follow-up Ticket for Low CSAT.md`, `PRD/Analytics/PRD Analytics - post survey.md`, memory sesi (CSAT existing code audit)
> **Tanggal Intake:** 2026-11-26
> **Status:** **Ready for PRD** (OQ blocking sudah terjawab di v1.1)

---

## 0. Ringkasan Update Brief

### v1.1 — Keputusan user 2026-11-26 (OQ resolved)

Semua OQ blocking sudah dijawab PM. Ringkas:

| OQ | Keputusan user | Konsekuensi implementasi |
|----|----------------|--------------------------|
| OQ-01 | **"Yang punya permission"** — tidak ada batasan role hardcoded; gate memakai permission | Perlu permission baru `conversation:skip_csat`. Siapa pun yang diberi Admin permission ini boleh skip. Agent tanpa permission itu tidak melihat opsi. |
| OQ-02 | **"Ambil keputusan ulang, itu kan room baru"** — reopen = conversation baru | Tidak ada pewarisan decision. Setelah reopen, close berikutnya menampilkan popup lagi. Sesuai dengan perilaku `reopenConversation` yang memang membuat record baru. |
| OQ-04 | **Metrik baru + bisa breakdown** | Metrik baru "CSAT Prompt Coverage" / "CSAT Skipped" yang dapat di-breakdown (channel, team inbox, agent/source) di samping metrik existing. Tidak mengganti metrik existing — menambah. |
| OQ-05 | **Popup: pilih kirim atau abaikan CSAT setelah klik button Tutup** | Dialog konfirmasi wajib muncul **pada setiap klik Tutup**, bukan hanya saat ada tiket terbuka (memperbaiki G-06). |
| OQ-06 | **Default kirim** | Company existing & baru tetap `send`. Tidak ada perubahan perilaku diam-diam. |

### v1.0 — Initial

- Belum ada artefak sebelumnya untuk topik "skip CSAT saat close".
- **Scope dikunci:** tambah kontrol per-aksi close agar agent dapat memilih mengirim atau tidak mengirim survei CSAT saat menutup **Conversation**. Bukan perubahan skala penilaian, bukan perubahan copy, bukan analytics.
- **Routing decision:** `ROUTE_PATCH_EXISTING_PRD` — patch pada PRD **CSAT Inline Closing Survey** (bukan PRD baru), karena ini memperluas trigger rule yang sudah ada (FR-001/FR-002/FR-003/FR-004) menjadi trigger rule + aksi operator.
- **Temuan penting yang mengubah bentuk request:** saat ini agent **tidak punya** kontrol per-close sama sekali. Kontrol yang ada hanya setting per-company (`CsatConfig.ticket`, `CsatConfig.conversation`, `channels[].enabled`). Jadi request ini bukan "menambah satu opsi di samping yang ada", melainkan **menaikkan granularitas dari company-level ke per-transaction level**.

---

## 1. Request Snapshot

**Request Summary:**
Saat agent menutup sebuah conversation, tersedia pilihan untuk mengirim atau tidak mengirim survei CSAT ke customer.

**Business Problem:**
CSAT saat ini dikirim **tanpa syarat** setiap kali conversation ditutup pada company yang mengaktifkan CSAT conversation. Akibatnya survei juga terkirim pada kondisi di mana survei tidak relevan atau berbahaya bagi pengalaman customer — misalnya: spam/junk, customer hanya minta informasi sekali pakai, eskalasi karena komplain agent, atau customer yang sudah marah dan justru akan menilai lebih rendah bila dipaksa menilai. Kondisi ini belum punya jalan keluar selain mematikan CSAT untuk seluruh company.

**Target User / Role / Stakeholder:**
- **Primary:** Agent dan Supervisor — pengambil keputusan per-close.
- **Secondary:** Admin — pemilik kebijakan default dan siapa yang boleh override.
- **Tertiary:** Product Manager (kualitas sinyal CSAT), Analytics consumer (rata-rata CSAT).

**Expected Outcome:**
Agent dapat menutup conversation tanpa mengirim CSAT, dengan keputusan yang **tercatat** (bukan hilang tanpa jejak), sehingga:
1. Customer tidak menerima survei pada kasus yang tidak tepat.
2. Metrik CSAT tidak terdistorsi secara diam-diam — supervisor tahu berapa conversation ditutup tanpa survei dan oleh siapa.

**Urgency / Why Now:**
L3 (real workflow blocker). Agent saat ini tidak punya pilihan; satu-satunya cara menghindari survei adalah mematikan fitur untuk seluruh company, yang menghilangkan seluruh sinyal CSAT. Demand level: **L3 — worth building**.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `ADDITIVE_CHANGE` (menambah kontrol baru) yang memicu `BEHAVIOR_CHANGE` pada trigger rule CSAT |
| Primary Domain | `Conversation` (cross-domain ke `Ticket` dan `Analytics` sebagai bounded impact) |
| Request Shape | Add |
| Initial Complexity Signal | **High** — menyentuh lifecycle close, 3 jalur pemanggilan berbeda, API contract, state mesin conversation, dan metrik CSAT |
| Needs Split? | **Yes** — lihat §6 Routing Decision |

### Classification Rationale
- Bukan pure additive: menambah opsi berarti trigger CSAT berubah dari *deterministik* (selalu kirim bila enabled) menjadi *bergantung keputusan runtime*. Setiap konsumen metrik CSAT harus memahami bahwa closure ≠ prompt.
- `impact_analysis_shared` **wajib** menurut `satuinbox.yml` karena request menyentuh: `lifecycle`, `state_machine`, `api_contract`, dan `report/analytics`.
- Ada **3 jalur close** di codebase yang harus disamakan perilakunya; bila tidak, fitur akan setengah jalan (lihat §3.2).

---

## 3. Current State Verification

### 3.1 PRD Status

| Item | Finding |
|------|---------|
| Relevant existing PRD | `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` (v1.0, 2026-01-15, PM: Yusril Ibnu Maulana) |
| PRD status | Existing, sudah diimplementasikan (WP #180, done, P1) |
| PRD treatment candidate | **Patch** — tambahkan satu FR group baru + 2 EC + 1 EH; revisi FR-001/FR-002 agar merujuk mode trigger |

**Kontradiksi dokumen yang harus diselesaikan lebih dulu:** PRD Inline Closing Survey §2 Scope Definition menyatakan "Auto-Notification after close and routing matrix" dan "Analytics dashboard and report exports" sebagai **Out of Scope**, tetapi PRD Auto Follow-up Ticket for Low CSAT (§2, §6 FR-001) **mengasumsikan** CSAT response sebagai trigger follow-up. Implikasi untuk brief ini: fitur skip-CSAT **tidak boleh** diasumsikan aman terhadap #486 tanpa keputusan — lihat OQ-03.

### 3.2 Implementation Status

| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | **Partial** — ada dialog konfirmasi khusus close dengan open ticket, tetapi tidak ada opsi CSAT | `apps/omnichannel/hooks/conversation/useConversationAction.ts:191-241` (`useHandleCloseConversation`), `apps/omnichannel/components/molecules/conversations/chat-room/ConversationChatRoomHeader.tsx:409-449` (`CloseConversationWarningDialog`), `:1541-1569` |
| FE | Bulk close **tanpa dialog konfirmasi** — langsung mutate | `apps/omnichannel/components/molecules/conversations/chat-lists/ConversationChatListBulkAction.tsx:452-469` |
| FE | Payload bulk close hanya `{ ids: string[] }` | `apps/omnichannel/types/conversation/conversation.ts:239-241` |
| FE | Dialog close warning **hanya muncul** bila conversation punya tiket yang belum CLOSED; conversation tanpa tiket tertutup **tanpa dialog apa pun** | `useConversationAction.ts:203-212` (`if (openCount > 0) setIsWarningOpen(true) else executeClose(pendingId)`) |
| BE | Single close: `@Patch(':id/close')` tanpa body; proto `GetConversationRequest { id, userContext }` | `apps/api-gateway/src/app/conversation/conversation.controller.ts:1541-1569`; `proto/conversation.proto:377-380` |
| BE | Bulk close: `@Patch('bulk/close')`, `BulkCloseDto extends BulkBaseDto` (hanya `ids`) | `apps/api-gateway/src/app/conversation/dto/bulk-close.dto.ts`; `bulk-base.dto.ts:7-17` |
| BE | **Bulk close tidak melewati konfirmasi apa pun** dan memanggil `closeConversation` per id | `apps/conversation-service/src/app/services/conversation.service.ts:6972-6986` |
| BE | CSAT dikirim **di awal** `closeConversation()`, sebelum status conversation diubah — kegagalan CSAT tidak memblokir close, tetapi CSAT bisa terkirim walau update status kemudian gagal | `conversation.service.ts:2161-2172` |
| BE | Gate CSAT saat ini **hanya dua level**: company-level `csatConfig.conversation` dan channel-level `channelSetting.enabled` | `conversation.service.ts:2282-2286`, `:2373-2380` |
| Runtime | Tidak ada field/flag per-conversation yang merekam apakah CSAT diminta | grep `skipCsat`/`csatEnabled`/`sendCsat` → nol hasil di `apps/` |

**Kesimpulan current state:** opsi per-close **belum ada di semua layer**. Menambahkannya bukan penambahan UI saja — perlu field baru, kontrak API baru di 2 endpoint, dan perubahan pada `closeConversation` yang dipakai bersama oleh single + bulk.

### 3.3 Related Sources

- `Memory/global-memory.md`: CSAT bukan Open Risk kritis; tidak ada konflik kebijakan produk tercatat.
- `Memory/reference-index.md`: tidak ada reference CSAT yang tersedia.
- PRD terkait:
  - `PRD/CSAT/PRD Setting - Auto Follow-up Ticket for Low CSAT.md` — **backlog (WP #486), tanpa kode sama sekali**; `autoTicketCreation` + `threshold` di `CsatConfig` ada sebagai field mati tanpa consumer dan tanpa UI.
  - `PRD/Analytics/PRD Analytics - post survey.md` — modul berbeda (multi-question survey), belum dibangun. **Bukan** target patch brief ini.
- FE/BE reference: `Memory/Codex-be.md`, `Memory/Codex-fe.md` (domain Conversation + `csat` resource).

---

## 4. Scope Boundary

### 4.1 In Scope

1. Popup konfirmasi **"Kirim CSAT"** / **"Abaikan CSAT"** yang muncul setelah klik tombol Tutup pada close **Conversation** (single close), untuk user yang punya permission.
2. Popup yang sama pada **bulk close** — satu pilihan untuk seluruh batch (semantik: `sendCsat` tunggal per request).
3. Permission baru `conversation:skip_csat` (nama final disesuaikan konvensi `PermissionActionEnum`), di-assign ke role oleh Admin.
4. Persistensi keputusan per conversation: `csatDecision`, `csatDecidedBy`, `csatDecidedAt`.
5. Metrik baru yang dapat di-breakdown: jumlah prompt dikirim / diabaikan / response, per channel, per team inbox, per agent.
6. Perilaku **reopen → close ulang**: keputusan diambil ulang (conversation baru, tanpa pewarisan).
7. Copy UI (Bahasa Indonesia) untuk popup dan label metrik.

### 4.2 Out of Scope

- **CSAT untuk Ticket** (`sendCsatSurveyForClosedTicket`). Tidak diubah pada patch ini. Alasan: request eksplisit menyebut conversation; menyentuh ticket memperluas ke per-stage state machine.
- Perubahan skala rating (tetap 1–5) dan skema `csats`.
- Penambahan text-reply mode (FR-010/011/012 PRD existing yang belum dibangun).
- Perubahan pada `{{link_csat}}` / template variable.
- Auto Follow-up Ticket (#486) dan Analytics Post Survey.
- Pengiriman ulang / pengingat CSAT (`Auto-Notification after close`, sudah Out of Scope di PRD existing).
- Backfill data historis untuk conversation yang sudah ditutup.
- **Penggantian** metrik CSAT existing. Metrik baru bersifat **aditif**; metrik lama tidak dihapus agar tren historis tetap bisa dibandingkan.

### 4.3 Protected Existing Behavior

Hal berikut **tidak boleh berubah** tanpa keputusan eksplisit:

1. **Default perilaku saat ini = kirim.** Company yang hari ini mengaktifkan CSAT Conversation harus tetap mendapat CSAT pada close berikutnya setelah rilis. Fitur baru tidak boleh diam-diam mengubah default menjadi "tidak kirim" (ini akan menghapus sinyal CSAT seluruh tenant pada hari deploy).
2. **CSAT tidak boleh memblokir close.** Pola `try/catch` di `sendCsatForClosedConversation` harus dipertahankan: kegagalan CSAT tetap tidak menggagalkan close.
3. **Unique constraint informal:** satu CSAT per conversation (saat ini dijamin token one-time). Fitur skip tidak boleh memperkenalkan jalur kedua yang bisa menulis `csats` untuk conversation yang sama.
4. **RBAC close conversation:** `@RequirePermissions([ConversationPermission.CHANGE_STATUS])` tetap jadi gerbang utama. Opsi baru tidak boleh menjadi jalan bagi role tanpa CHANGE_STATUS untuk menutup conversation.
5. **Gate channel-level** (`channels[].enabled`) tetap berlaku. Skip per-close hanya bisa **mengurangi** pengiriman, tidak pernah **menambah** di channel yang disabled.
6. **Reopen → close ulang:** perilaku saat ini mengirim CSAT lagi dengan token baru (tidak ada dedupe prompt). Patch tidak boleh mengubah ini di luar keputusan OQ-02, dan Assessment Report harus mencatat bahwa dedupe prompt adalah gap existing yang belum diperbaiki.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Yes** | `closeConversation` dipakai oleh single close, bulk close, dan (via `moveToDone`) jalur ticket. Field baru harus tidak mengganggu state machine `OPEN → CLOSE → REOPEN`. |
| RBAC / visibility / assignment | **Yes** | Perlu keputusan apakah agent boleh skip atau hanya Supervisor/Admin (OQ-01). Menambah opt-in di dialog berarti menyentuh permission surface. |
| API / webhook / socket / queue / cron | **Yes** | 2 endpoint berubah kontrak: `PATCH /conversation/:id/close` (dari tanpa-body → opsional body) dan `PATCH /conversation/bulk/close` (payload extended). Proto `CloseConversation` perlu request message baru karena `GetConversationRequest` dipakai bersama `ReopenConversation`. |
| SLA / reporting / export | **Yes** | CSAT response rate saat ini = `responses / messages(isCsat=true)`. Skip menurunkan denominator, sehingga rate **naik secara artifisial** bila tidak ada penanda. Ini risiko metrik utama (OQ-04). |
| Migration / rollback / feature flag | **Yes** | Field baru pada conversation harus default kompatibel (`undefined` = legacy = perilaku lama). Perlu feature flag per company untuk rollout aman. |
| Existing regression scope | **Yes** | Semua test CSAT existing (single close, bulk close, reopen, analytics CSAT) terdampak. |

### Early Blast-Radius Notes

- **Blast radius #1 — dialog close.** Saat ini dialog close hanya muncul bila ada tiket terbuka. Bila opsi CSAT ditempatkan di dialog itu, conversation tanpa tiket (mayoritas kasus livechat) tetap tidak akan pernah melihat opsi. Keputusan bentuk UI wajib menyelesaikan ini (OQ-05).
- **Blast radius #2 — bulk close tanpa konfirmasi.** Bulk close langsung menutup N conversation. Bila opsi tidak disediakan, agent yang menutup 50 spam conversation sekaligus akan mengirim 50 survei. Ini justru kasus yang paling butuh skip, jadi bulk harus masuk scope.
- **Blast radius #3 — metrik.** `CSAT Response Rate` akan terbaca lebih tinggi setelah fitur ini dipakai. Tanpa perubahan definisi atau penanda eksplisit, tim akan salah menyimpulkan kualitas layanan naik.
- **Blast radius #4 — order of operations.** CSAT dikirim sebelum `findOneAndUpdateByTenant` mengubah status. Menambah parameter skip ke titik ini lebih aman daripada memindahkan urutan; memindahkan urutan adalah perubahan terpisah yang berisiko.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `SPLIT_REQUEST` → parent `ROUTE_PATCH_EXISTING_PRD` |
| Recommended Next Rules | `Rules/core/analysis-and-risk.md` (wajib), `Rules/core/requirements.md` (untuk patch PRD), `Rules/core/test-design.md` (setelah freeze) |
| Recommended Next Artifact | Patch PRD `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` + Assessment Report di `Assessments/` |
| Can Proceed to PRD? | **Yes**, setelah OQ-01/OQ-02/OQ-04/OQ-05 terjawab |

### Routing Rationale

Patch PRD, bukan PRD baru, karena:
- PRD Inline Closing Survey adalah dokumen yang memiliki trigger rule CSAT conversation (`FR-001`..`FR-004`).
- Perubahan menambah **kondisi tambahan** pada rule yang sama, bukan kapabilitas produk baru.
- Patokan `prd_rewrite_threshold_pct: 30` tidak tercapai: perkiraan perubahan isi PRD < 15% (satu FR group + revisi 2 FR + 2 EC + 1 EH + 1 komponen UI/UX).

**Split yang diusulkan (3 irisan, urut prioritas):**

| # | Irisan | Alasan split |
|---|--------|--------------|
| **S1** | Backend + kontrak API + field persistensi + single close | Fondasi; tanpa ini UI tidak punya tempat menyimpan keputusan |
| **S2** | UI single close (opsi di dialog) + default setting + RBAC | Nilai user pertama; bisa rilis setelah S1 |
| **S3** | Bulk close (payload extended + pilihan batch) | Volume tertinggi (spam cleanup), tetapi butuh desain UI berbeda dan bisa rilis menyusul |

Ticket-CSAT skip, text-reply mode, dan #486 **tidak** diiriskan di sini — keluar scope.

---

## 7. Blocking Questions & Decisions Needed

### 7.1 Status OQ (per v1.1)

| ID | Question / Gap | Keputusan | Status |
|----|----------------|-----------|--------|
| **OQ-01** | Siapa yang boleh memilih "tidak kirim"? | **"Yang punya permission."** Gate = permission `conversation:skip_csat`, bukan role hardcoded. | ✅ Resolved |
| **OQ-02** | Reopen → close ulang: keputusan diambil ulang, diwarisi, atau dipaksa? | **Ambil keputusan ulang.** Reopen membuat conversation baru (`createUniqueConversation`), jadi tidak ada state yang diwarisi. | ✅ Resolved |
| **OQ-04** | Bagaimana `CSAT Response Rate` diperlakukan? | **Metrik baru + breakdown.** Aditif, bukan pengganti. Breakdown mengikuti dimensi analytics existing (channel, team inbox, agent, source). | ✅ Resolved |
| **OQ-05** | Bentuk UI untuk single close? | **Popup setelah klik Tutup** dengan dua pilihan: kirim / abaikan CSAT. | ✅ Resolved |
| **OQ-06** | Default untuk company existing & baru? | **Kirim** (`send`). Tidak ada perubahan perilaku diam-diam. | ✅ Resolved |

### 7.2 Keputusan turunan yang perlu dikonfirmasi di Gate B

| ID | Turunan | Usulan Analyst | Blocking? |
|----|---------|----------------|-----------|
| **OQ-09** | Nama & bentuk permission | `conversation:skip_csat` sebagai action baru di `PermissionActionEnum` + entry `ConversationPermission.SKIP_CSAT`. Alternatif: reuse permission setting-level `MANAGE_CSAT`, tetapi itu mencampur "boleh atur setting" dengan "boleh aksi per-room" — **tidak disarankan**. | Yes (Gate B) |
| **OQ-10** | Bila user **tidak punya** permission skip, popup tetap muncul? | **Tidak.** Tutup langsung tanpa popup (perilaku seperti hari ini), agar agent tanpa permission tidak mendapat langkah tambahan yang tidak berguna. Konsekuensi: `csatDecision` = `sent`/`not_eligible` saja. | Yes (Gate B) |
| **OQ-11** | Bila CSAT Conversation **disabled** di company/channel, popup masih muncul? | **Tidak.** Tidak ada yang bisa dikirim, jadi popup tidak relevan. Popup hanya tampil bila CSAT benar-benar akan terkirim. | Yes (Gate B) |
| **OQ-12** | Posisi opsi pada bulk close | **Popup yang sama**, satu pilihan untuk seluruh batch. Tidak menambah dua entri menu (menghindari menu bulk makin panjang). | No |

### 7.3 Constraint yang dikunci (tidak perlu keputusan)

| ID | Constraint |
|----|-----------|
| C-01 | **Default = kirim.** Tiga state di kontrak (`UNSPECIFIED` / `SEND` / `SKIP`), bukan boolean. `UNSPECIFIED` = perilaku lama. |
| C-02 | **Skip hanya mengurangi.** Tidak bisa memaksa kirim pada channel yang disabled (OQ-07 lama). |
| C-03 | **CSAT tidak boleh memblokir close.** Pola try/catch dipertahankan. |
| C-04 | **Satu CSAT per conversation** tetap dijaga (unique index, memperbaiki G-01/G-02). |
| C-05 | **Ticket CSAT tidak disentuh** pada irisan ini. |
| C-06 | **Metrik lama tidak dihapus** — metrik baru aditif agar tren historis tetap comparable. |
| C-07 | **Audit trail wajib** — `csatDecidedBy` + `csatDecidedAt` disimpan agar skip dapat diaudit tanpa menebak. |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst | Scope lock + jawab OQ-01, 02, 04, 05, 06 | **Pending** | Menghambat penulisan patch PRD |
| FE / BE / Tech Lead | Sanity check arah kontrak API (opsional body vs request baru) + split S1/S2/S3 | **Pending** | Gate B |
| QA | Regression scope CSAT + close flow | Pending | Gate C |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| Patch PRD | `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` | source scope, protected behavior, OQ resolution |
| Assessment Report | `Assessments/` (domain CSAT/Conversation) | source scope, blast radius, gap register |
| QA Pre-Implementation Review | `Assessments/templates/Setup/` (qa pre) | impact flags, protected behavior, regression list |
| QA Post-Implementation Validation | - | validate terhadap scoped intent + default "kirim" tidak berubah |
| Automation Mapping | `integrations/satuinbox-playwright-bridge.md` | traceability: single close, bulk close, reopen |
| WP OpenProject | `Rules/formats/satuinbox-op-task-title.md` | satu WP per irisan S1/S2/S3 |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-26 | v1.0 — initial brief created (Phase 0) — classification, split, OQ-01..OQ-08 | Dany Christian |
| 2026-11-26 | **v1.1** — OQ-01/02/04/05/06 resolved oleh PM. Scope dikunci: popup kirim/abaikan, permission-based gate, metrik baru yang bisa di-breakdown, reopen ambil keputusan ulang, default kirim. Status → Ready for PRD. Tambah OQ-09..OQ-12 (turunan Gate B) + C-01..C-07 (constraint). | Dany Christian |