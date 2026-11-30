# **PRODUCT REQUIREMENT DOCUMENT**

**Feature**: CSAT Closing Decision (Kirim / Abaikan CSAT saat Close Conversation)
**Product Manager**: Dany Christian
**Engineering Lead**: Naftal Yunior
**Design Lead**: TBD
**Contributors**: Engineering Team, QA Team, Design Team
**Version**: v1.1
**TRD**: —

> **Hubungan dengan PRD Lain**
> PRD ini **mandiri** dan **tidak menggantikan** `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` (v1.0, 2026-01-15, PM: Yusril Ibnu Maulana). PRD lama tetap berlaku untuk: skala rating 1–5, copy per channel, template variable, pengiriman via link, dan gate per-company/per-channel. PRD ini **menambah satu lapis keputusan baru** di atas perilaku tersebut: keputusan per-close untuk mengirim atau mengabaikan CSAT, beserta konsekuensinya pada audit dan metrik.
> Bila terjadi konflik antara dokumen ini dan PRD lama, ketentuan pada dokumen ini yang berlaku **khusus untuk perilaku skip/abaikan, permission, persistensi keputusan, dan metrik prompt**. Untuk hal lain, PRD lama tetap menjadi acuan.
> PRD Auto Follow-up Ticket for Low CSAT (#486) belum dibangun; dokumen ini tidak mengasumsikan keberadaannya.

---

## **1. Revision History**

| Version | Date | Author | Changes |
| ----- | ----- | ----- | ----- |
| v1.0 | 2026-11-26 | Dany Christian | Initial PRD for per-close CSAT decision (send/skip), permission-gated, with decision persistence and prompt-level metrics. Derived from Change Intake Brief v1.1. |
| v1.1 | 2026-11-26 | Dany Christian | Reviewer pass. Tambah FR-026a/026b (guard idempotensi close yang belum ada di kode), FR-014a (fokus awal popup pada Batal), FR-040..042 + §9 (surface audit per Conversation untuk US-003), §15 Traceability, R-09..R-11, dan empat known gap di §17 (token 7 vs 14 hari, `organizationId` kosong, label rating Inggris, `threshold`/`autoTicketCreation` mati). Perjelas aktor FR-021, tandai target KPI sebagai usulan, dan tambah §19 Open Questions. |

---

## **2. Overview**

| Item | Description |
| ----- | ----- |
| **Purpose** | Memberi user yang berwenang kemampuan memilih mengirim atau mengabaikan survei CSAT pada saat menutup sebuah Conversation, sehingga survei tidak terkirim pada kasus yang tidak relevan tanpa harus mematikan CSAT untuk seluruh company. |
| **Scope** | Keputusan per-close (kirim / abaikan) pada close Conversation, digerbangi permission; popup konfirmasi; persistensi keputusan; metrik baru berbasis prompt; berlaku untuk single close dan bulk close. |
| **Key Capabilities** | Popup keputusan setelah klik Tutup; permission `conversation:skip_csat`; penyimpanan `csatDecision` + siapa dan kapan memutuskan; metrik Prompt Sent / Skipped / Not Eligible / Coverage / Skip Rate beserta breakdown. |
| **Outcome** | Tim dapat menahan survei pada kasus yang tidak tepat, sementara keputusan tetap tercatat sehingga kualitas sinyal CSAT bisa diaudit dan tidak terdistorsi diam-diam. |
| **Non-goal** | Bukan pengganti CSAT Inline Closing Survey; bukan perubahan skala, copy, atau kanal pengiriman. |

### **Scope Definition**

| In Scope | Out of Scope |
| ----- | ----- |
| Popup keputusan kirim/abaikan CSAT saat close Conversation. | CSAT untuk Ticket (close ticket tetap mengirim sesuai gate existing, tanpa perubahan). |
| Permission baru untuk aksi abaikan. | Perubahan skala rating (tetap 1–5) dan skema collection `csats`. |
| Persistensi `csatDecision`, `csatDecidedBy`, `csatDecidedAt` per conversation. | Text-reply mode rating (balas angka 1–5 di chat). |
| Keputusan untuk bulk close (satu pilihan untuk seluruh batch). | Perubahan `{{link_csat}}` dan template variable. |
| Metrik baru berbasis prompt + breakdown (channel, team inbox, agent, source, tanggal). | Auto Follow-up Ticket for Low CSAT (#486) dan Analytics Post Survey. |
| Audit trail keputusan skip. | Pengiriman ulang / pengingat CSAT (auto-notification after close). |
| | Backfill data historis conversation yang sudah ditutup. |

### **Definitions**

| Term | Definition |
| ----- | ----- |
| **Decision** | Keputusan eksplisit user pada satu aksi close: `SEND` (kirim) atau `SKIP` (abaikan). |
| **Unspecified** | Kondisi tidak ada keputusan (request tanpa field decision). Diperlakukan sama dengan perilaku sebelum PRD ini: kirim bila gate company+channel mengizinkan. |
| **Eligible** | Conversation yang, menurut gate existing (company `conversation=true`, channel `enabled=true`, ada identifier customer), benar-benar akan menerima CSAT. |
| **Prompt** | Message CSAT yang dikirim ke customer pada channel bersangkutan. |
| **Skip** | Kondisi conversation ditutup tanpa mengirim prompt, atas keputusan user. |

---

## **3. Problem Statement**

| ID | Problem | Impact |
| ----- | ----- | ----- |
| **PS-001** | CSAT dikirim tanpa syarat setiap kali Conversation ditutup pada company yang mengaktifkan CSAT Conversation. | Survei terkirim pada kasus yang tidak relevan (spam, informasi sekali pakai, customer yang sedang komplain), menurunkan kualitas respons dan mengganggu customer. |
| **PS-002** | Satu-satunya cara menghindari pengiriman adalah mematikan CSAT untuk seluruh company. | Sinyal CSAT hilang total, bukan dikurangi pada kasus yang tepat. |
| **PS-003** | Tidak ada catatan keputusan per-close. | Ketika prompt tidak muncul, tidak dapat dibedakan antara "sengaja diabaikan", "tidak eligible", dan "gagal terkirim" — audit dan metrik menjadi ambigu. |

---

## **4. Objectives and Key Results**

| ID | Objective | Key Result |
| ----- | ----- | ----- |
| **OKR-001** | Mengurangi pengiriman CSAT yang tidak relevan tanpa kehilangan sinyal secara keseluruhan. | Prompt Coverage (sent / sent+skipped) tetap ≥ 80% pada 30 hari pertama setelah adopsi. |
| **OKR-002** | Membuat keputusan skip dapat diaudit sepenuhnya. | 100% conversation yang di-skip memiliki `csatDecidedBy` dan `csatDecidedAt` terisi. |
| **OKR-003** | Menjaga makna metrik CSAT setelah fitur aktif. | Seluruh metrik prompt baru tersedia dan dapat di-breakdown per channel, team inbox, dan agent pada rilis pertama. |

---

## **5. User Stories and Acceptance Criteria**

| ID | Priority | User Story | Acceptance Criteria |
| ----- | ----- | ----- | ----- |
| **US-001** | P0 | Sebagai user yang memiliki permission skip, saya ingin memilih mengirim atau mengabaikan CSAT saat menutup Conversation, agar survei hanya terkirim pada kasus yang tepat. | 1. Given user punya permission `skip_csat` dan Conversation eligible, When user klik Tutup, Then popup muncul dengan dua pilihan: Kirim CSAT dan Abaikan CSAT. 2. Given user memilih Abaikan CSAT, When dikonfirmasi, Then Conversation tertutup dan **tidak ada** prompt CSAT terkirim. 3. Given user memilih Kirim CSAT, When dikonfirmasi, Then Conversation tertutup dan prompt terkirim sesuai gate existing. |
| **US-002** | P0 | Sebagai user tanpa permission skip, saya ingin alur close saya tidak berubah, agar tidak ada langkah tambahan yang tidak bisa saya gunakan. | 1. Given user tidak punya `skip_csat`, When user klik Tutup, Then **tidak ada** popup keputusan CSAT. 2. Given Conversation tidak punya tiket terbuka, When user klik Tutup, Then Conversation langsung tertutup (perilaku sebelum PRD ini). 3. Given Conversation punya tiket terbuka, When user klik Tutup, Then dialog peringatan tiket terbuka tetap muncul seperti sebelumnya, tanpa pilihan CSAT. |
| **US-003** | P0 | Sebagai Supervisor, saya ingin tahu siapa yang mengabaikan CSAT dan kapan, agar keputusan dapat dipertanggungjawabkan. | 1. Given sebuah Conversation ditutup dengan Skip, When audit dilihat untuk Conversation tersebut, Then `csatDecidedBy` dan `csatDecidedAt` terisi dan terbaca. 2. Given Conversation ditutup dengan Kirim, Then `csatDecision` = `sent`. 3. Given gate existing menolak pengiriman, Then `csatDecision` = `not_eligible`. **Catatan:** surface audit per-conversation saat ini **belum ada** — lihat FR-040 dan OQ-02. |
| **US-004** | P0 | Sebagai user yang berwenang, saya ingin keputusan yang sama tersedia saat menutup banyak Conversation sekaligus, agar pembersihan massal tidak memicu survei massal. | 1. Given user punya `skip_csat` dan memilih beberapa Conversation, When memilih aksi Close, Then popup yang sama muncul dengan satu pilihan untuk seluruh batch. 2. Given user memilih Abaikan, Then seluruh Conversation pada batch ditutup tanpa prompt, masing-masing tercatat `skipped`. |
| **US-005** | P1 | Sebagai Supervisor, saya ingin melihat berapa banyak prompt dikirim, diabaikan, dan berapa yang tidak eligible, agar saya dapat menilai perilaku tim dan kualitas sinyal CSAT. | 1. Given periode dan filter dipilih, When halaman metrik CSAT dibuka, Then tersedia angka Prompt Sent, Prompt Skipped, Prompt Not Eligible, Prompt Coverage, dan Skip Rate. 2. Given filter diubah (channel / team inbox / agent / source), Then seluruh angka mengikuti filter. 3. Given data historis sebelum fitur, Then conversation tersebut tidak dihitung sebagai skipped. |
| **US-006** | P1 | Sebagai user, saya ingin keputusan diambil ulang setelah Conversation di-reopen, agar kasus yang belum tuntas tetap mendapat kesempatan dinilai. | 1. Given Conversation di-skip lalu ditutup, When di-reopen dan ditutup kembali, Then popup muncul lagi dan keputusan diambil ulang. 2. Given Conversation baru hasil reopen, Then `csatDecision` bernilai awal (kosong), tidak mewarisi nilai dari Conversation lama. |

---

## **6. Functional Requirements**

### 6.1 Decision & Trigger

| ID | Requirement |
| ----- | ----- |
| **FR-001** | System MUST provide a per-close CSAT decision with exactly three semantic states: `SEND`, `SKIP`, and `UNSPECIFIED`. |
| **FR-002** | System MUST treat `UNSPECIFIED` as the pre-existing behavior: send when the existing company and channel gates allow, otherwise not send. |
| **FR-003** | System MUST NOT treat an absent decision field as `SKIP`. Absence MUST be handled as `UNSPECIFIED`. |
| **FR-004** | System MUST send no CSAT prompt when the decision is `SKIP`, regardless of whether the company and channel gates would otherwise allow sending. |
| **FR-005** | System MUST send the CSAT prompt when the decision is `SEND` and the existing company and channel gates allow it. |
| **FR-006** | System MUST NOT allow `SEND` to override a disabled channel or a disabled company conversation flag. A decision may only reduce sending, never add it. |
| **FR-007** | System MUST keep CSAT sending non-blocking: any failure in prompt generation or delivery MUST NOT prevent the Conversation from being closed. |

### 6.2 UI — Popup

| ID | Requirement |
| ----- | ----- |
| **FR-008** | System MUST show the decision popup when the acting user has the skip permission AND the Conversation is eligible for CSAT. |
| **FR-009** | System MUST NOT show the decision popup when the Conversation is not eligible (company flag off, channel disabled, or no customer identifier). |
| **FR-010** | System MUST NOT show the decision popup to a user without the skip permission. |
| **FR-011** | The popup MUST present exactly two primary actions: send CSAT and skip CSAT, plus a cancel action that aborts the close. |
| **FR-012** | When the Conversation has open tickets, the popup MUST also list those tickets in the same dialog, replacing the separate open-ticket warning dialog for users who see the decision popup. |
| **FR-013** | The popup MUST default the primary action to send CSAT, consistent with the default behavior of this PRD. |
| **FR-014** | Selecting skip MUST require an explicit confirmation step inside the popup; a single mis-click MUST NOT be able to skip CSAT. |
| **FR-014a** | The popup MUST open with focus placed on the cancel action, not on either of the two decision actions. This prevents a stray Enter keypress from closing the Conversation and from sending a survey the user did not choose. |
| **FR-015** | Bulk close MUST use the same popup with a single decision applied to the entire batch. |
| **FR-016** | When a bulk selection contains both eligible and non-eligible conversations, the popup MUST appear if at least one Conversation is eligible, and the decision MUST apply to eligible ones only. |

### 6.3 Permission

| ID | Requirement |
| ----- | ----- |
| **FR-017** | System MUST introduce a dedicated permission action for skipping CSAT on close, separate from the close permission itself. |
| **FR-018** | Closing a Conversation MUST continue to require the existing close permission; the skip permission MUST NOT be required for a normal (send/unspecified) close. |
| **FR-019** | The skip permission MUST be checked independently, and only when the request carries a skip decision. |
| **FR-020** | System MUST reject a skip request from a user without the skip permission, and MUST NOT close the Conversation in that case. |
| **FR-021** | The skip permission MUST be assignable per role by a user holding the role-management permission. |
| **FR-022** | The settings page that governs CSAT configuration MUST be accessible only to users holding the CSAT settings permission. |

> FR-022 menutup celah yang ditemukan saat analisis: endpoint konfigurasi CSAT saat ini hanya memerlukan autentikasi, sehingga pengguna mana pun yang login dapat mengubah konfigurasi CSAT seluruh company. Lihat §12 R-04.

### 6.4 Persistence & Audit

| ID | Requirement |
| ----- | ----- |
| **FR-023** | System MUST persist the decision outcome on the Conversation as one of: `sent`, `skipped`, `not_eligible`. |
| **FR-024** | System MUST persist who made the decision (`csatDecidedBy`) and when (`csatDecidedAt`) for both `sent` and `skipped` outcomes. |
| **FR-025** | System MUST persist `not_eligible` without a deciding user, since no user decision occurred. |
| **FR-026** | System MUST record the decision outcome exactly once per Conversation close transaction. The outcome MUST be written atomically with the status transition, not before it. |
| **FR-026a** | System MUST reject a close request for a Conversation that is not in an open state, and MUST NOT send a CSAT prompt in that case. This guard does not exist today and is required by this PRD — see §12 R-09. |
| **FR-026b** | When the close request is rejected by FR-026a, the system MUST return an error that the caller can distinguish from a successful close, so the client can reconcile its UI. |
| **FR-027** | A Conversation created by reopen MUST start with no decision outcome; it MUST NOT inherit the outcome of the Conversation it was reopened from. |

### 6.5 Metrics

| ID | Requirement |
| ----- | ----- |
| **FR-028** | System MUST provide Prompt Sent: count of Conversations closed with outcome `sent` in the selected period. |
| **FR-029** | System MUST provide Prompt Skipped: count of Conversations closed with outcome `skipped`. |
| **FR-030** | System MUST provide Prompt Not Eligible: count of Conversations closed with outcome `not_eligible`. |
| **FR-031** | System MUST provide Prompt Coverage = `sent / (sent + skipped)`, displayed as a percentage, and as N/A when the denominator is zero. |
| **FR-032** | System MUST provide Skip Rate = `skipped / (sent + skipped)`, displayed as a percentage, and as N/A when the denominator is zero. |
| **FR-033** | System MUST support breakdown of all metrics in this section by channel, team inbox, agent, source (conversation vs ticket), and date range. |
| **FR-034** | Conversations closed before this feature ships MUST NOT be counted as `skipped`; they MUST be excluded from the Coverage and Skip Rate denominators. |
| **FR-035** | System MUST NOT alter or remove the existing CSAT Response Rate metric. The prompt-level metrics in this section are additive. |
| **FR-036** | System MUST provide a CSAT Response Rate v2 = `responses / sent`, presented alongside the existing metric so the two can be compared during migration. |

### 6.6 Compatibility

| ID | Requirement |
| ----- | ----- |
| **FR-037** | System MUST accept close requests without a decision field and behave exactly as before this PRD (backward compatible). |
| **FR-038** | System MUST NOT reuse a shared request contract that is also used by other operations (reopen, detail) to carry the decision field. |
| **FR-039** | System MUST ensure at most one CSAT response exists per Conversation at storage level, independent of the one-time token mechanism. |

### 6.7 Audit Surface

| ID | Requirement |
| ----- | ----- |
| **FR-040** | System MUST expose the recorded decision for a single Conversation to users who can already read that Conversation, showing outcome, decider name, and decision timestamp, without requiring access to the metrics page. |
| **FR-041** | The audit surface MUST NOT be shown when no outcome has been recorded for that Conversation. |
| **FR-042** | The audit surface MUST be available for both `skipped` and `not_eligible` outcomes, so the absence of a prompt can be explained rather than merely observed. |

---

## **7. Error Handling**

| ID | Type | Handling | UI Copy (Bahasa Indonesia) |
| ----- | ----- | ----- | ----- |
| **EH-001** | Skip permission denied | Reject the request; do not close the Conversation; log the attempt. | "Anda tidak memiliki izin untuk menutup tanpa survei CSAT." |
| **EH-002** | Decision popup fails to load eligibility data | Do not show a partial popup; fall back to the previous behavior for that user and log. | "Gagal memuat pengaturan survei. Percakapan akan ditutup seperti biasa." |
| **EH-003** | Invalid decision value received | Reject the close request with a validation error; do not close. | "Pilihan survei tidak valid." |
| **EH-004** | Prompt delivery fails after `SEND` | Do not roll back the close; record outcome as `sent` attempt failure in logs and surface an internal notification. | "Percakapan tertutup. Survei gagal terkirim." |
| **EH-005** | Bulk close partially fails | Apply per-Conversation: some closed, some not. Report the count in the result. | "Sebagian percakapan gagal ditutup." |
| **EH-006** | Metrics data unavailable | Render the page with available metrics and mark the rest as unavailable; do not block. | "Sebagian data tidak tersedia." |

---

## **8. Edge Cases**

| ID | Edge Case | Expected Behavior |
| ----- | ----- | ----- |
| **EC-001** | User has skip permission but CSAT is disabled company-wide | No popup; Conversation closes as today; outcome `not_eligible`. |
| **EC-002** | User has skip permission but this channel is disabled | No popup; outcome `not_eligible`. |
| **EC-003** | Conversation has no customer identifier for the channel | No popup; outcome `not_eligible`. |
| **EC-004** | Skip then reopen then close again | New Conversation record; popup shown again; decision taken fresh; previous record keeps `skipped`. |
| **EC-005** | Client calls close endpoint without the decision field | Treated as `UNSPECIFIED`; existing gate decides; no change from before. |
| **EC-006** | Double-submit close (two requests, same Conversation) | Second request rejected by FR-026a; no second prompt; outcome recorded once by the first request. **Catatan:** perilaku ini baru ada setelah FR-026a diimplementasikan — sebelum itu, close ganda mengirim dua prompt (lihat R-09). |
| **EC-006a** | Close requested on a Conversation that is already closed (from a stale client, retry, or automation) | Rejected per FR-026a; no prompt sent; no outcome overwritten. |
| **EC-007** | Bulk selection mixes eligible and non-eligible | Popup appears; decision applies to eligible only; non-eligible recorded `not_eligible`. |
| **EC-008** | Bulk selection has zero eligible Conversations | No popup; all close as today. |
| **EC-009** | User loses skip permission while popup is open | Request is rejected (EH-001); popup shows the error; Conversation stays open. |
| **EC-010** | Conversation is at a state where CSAT already exists (response received) | No popup; no additional prompt; outcome recorded as `sent` (already sent previously). |
| **EC-011** | Metrics period includes dates before feature launch | Those Conversations excluded from Coverage/Skip Rate denominators (FR-034). |

---

## **9. UI & UX Requirements**

| Component | Description | UX Flow | Related User Story IDs |
| ----- | ----- | ----- | ----- |
| **CSAT Decision Popup** | Dialog appearing after the user clicks Close on a Conversation. Contains: title, open-ticket list (when applicable), and two primary actions — "Kirim CSAT" and "Abaikan CSAT" — plus "Batal". | 1. User klik Tutup. 2. Popup muncul. 3. User memilih Kirim atau Abaikan (Abaikan meminta konfirmasi kedua). 4. Conversation tertutup; toast konfirmasi. | US-001, US-002 |
| **Skip confirmation step** | In-popup second confirmation when the user chooses to skip. | 1. User klik "Abaikan CSAT". 2. Teks konfirmasi + tombol "Ya, tutup tanpa survei" muncul. 3. Konfirmasi → close. | US-001 |
| **Bulk CSAT Decision Popup** | Same dialog for bulk close, with a count of affected Conversations. | 1. User memilih beberapa Conversation. 2. Pilih Close. 3. Popup muncul dengan jumlah percakapan. 4. Pilih Kirim atau Abaikan. | US-004 |
| **Prompt metrics section** | Card/section in CSAT analytics with the five prompt-level numbers and breakdown filters. | 1. User buka halaman metrik CSAT. 2. Melihat angka. 3. Mengubah filter breakdown. | US-005 |
| **CSAT decision audit row** | Row in the existing Conversation detail area showing the recorded outcome, decider name, and timestamp. Rendered only when an outcome exists. | 1. User membuka Conversation yang sudah ditutup. 2. Melihat baris "Survei diabaikan oleh {nama}, {waktu}" atau "Survei terkirim". | US-003 |
| **Reopen continuity** | No new component; the popup reappears on the next close of the reopened Conversation. | 1. Conversation hasil reopen dibuka. 2. Klik Tutup. 3. Popup muncul seperti close pertama. | US-006 |
| **Response Rate v2 presentation** | Presented in the same CSAT metrics section as the existing Response Rate, labelled distinctly so both can be compared. | 1. User buka halaman metrik CSAT. 2. Melihat dua rate berdampingan dengan label berbeda. | US-005 |

### **UI Copy (Bahasa Indonesia)**

| Context | Copy |
| ----- | ----- |
| Popup title | "Tutup Percakapan" |
| Popup body (eligible) | "Kirim survei kepuasan ke pelanggan setelah percakapan ditutup?" |
| Popup body (with open tickets) | "Percakapan ini masih memiliki tiket terbuka." |
| Action — send | "Kirim CSAT" |
| Action — skip | "Abaikan CSAT" |
| Action — cancel | "Batal" |
| Skip confirmation text | "Pelanggan tidak akan menerima survei untuk percakapan ini. Lanjutkan?" |
| Skip confirmation action | "Ya, tutup tanpa survei" |
| Toast — closed with CSAT | "Percakapan ditutup dan survei dikirim." |
| Toast — closed without CSAT | "Percakapan ditutup tanpa survei." |
| Bulk popup body | "Pilih tindakan survei untuk {count} percakapan." |
| Error — permission | "Anda tidak memiliki izin untuk menutup tanpa survei CSAT." |
| Metrics label — sent | "Survei Terkirim" |
| Metrics label — skipped | "Survei Diabaikan" |
| Metrics label — not eligible | "Tidak Memenuhi Syarat" |
| Metrics label — coverage | "Cakupan Survei" |
| Metrics label — skip rate | "Rasio Pengabaian" |
| Metrics label — response rate existing | "Tingkat Respons (data pesan)" |
| Metrics label — response rate v2 | "Tingkat Respons (survei terkirim)" |
| Audit row — skipped | "Survei diabaikan oleh {nama} pada {waktu}" |
| Audit row — sent | "Survei terkirim pada {waktu}" |
| Audit row — not eligible | "Survei tidak dikirim (tidak memenuhi syarat)" |

---

## **10. Field & Validation**

### 10.1 Decision Request Field

| Field | Type | Validation Rules | Required |
| ----- | ----- | ----- | ----- |
| `csatDecision` | Enum | `send` \| `skip`. Absent = unspecified. | No |
| `ids` | Array of ids | Required for bulk; min 1; valid ids. | Yes (bulk) |

### 10.2 Conversation Decision Fields

| Field | Type | Validation Rules | Required |
| ----- | ----- | ----- | ----- |
| `csatDecisionOutcome` | Enum | `sent` \| `skipped` \| `not_eligible`. Null when no close has occurred yet. | No |
| `csatDecidedBy` | User id | Required when outcome is `sent` or `skipped`; empty for `not_eligible`. | Conditional |
| `csatDecidedAt` | Datetime | Set at the same time as the outcome; immutable once written for that close event. | Conditional |

### 10.3 Permission Field

| Field | Value |
| ----- | ----- |
| Resource | Conversation |
| Action | Skip CSAT on close |
| Format | Follows the project permission convention: `<resource>:<action>` |

---

## **11. Non-Functional Requirements**

| Area | Requirement |
| ----- | ----- |
| **Performance** | Decision popup eligibility resolution must complete under 500 ms at p95; the close request itself must not exceed the current close latency by more than 10%. |
| **Reliability** | Recording the decision outcome must not fail silently. If the outcome cannot be persisted, the close still proceeds but an internal error is logged with the Conversation id. |
| **Availability** | 99.9% monthly for the close endpoint and the metrics read endpoint. |
| **Security** | Skip authorization must be enforced server-side, never by UI rendering alone. |
| **Privacy** | No customer identifiers are added to any new field; audit fields contain only internal user id. |
| **Observability** | Log events: popup shown, decision received, skip authorized/denied, outcome persisted, prompt sent/suppressed. |
| **Accessibility** | Popup is keyboard navigable; focus is trapped inside the dialog; the two primary actions are reachable by keyboard; reduced-motion respected. |
| **Localization** | UI copy is Bahasa Indonesia for this release. |

---

## **12. Dependencies & Risks**

| Item | Owner | Impact | Mitigation |
| ----- | ----- | ----- | ----- |
| **R-01** — Default mishandling could stop CSAT for all tenants | Engineering | Critical | Three states, not boolean; enum in the contract; explicit tests for absent/`send`/`skip`. |
| **R-02** — Skip depresses the prompt denominator, making the existing Response Rate look better than reality | Product, Data | High | Additive prompt metrics shipped with the feature (FR-028..FR-036), not after. |
| **R-03** — Permission is granted broadly, making CSAT self-selected | Product | High | Skip Rate per agent is mandatory at launch (FR-032, FR-033) so the effect is always visible. |
| **R-04** — CSAT configuration endpoint is currently reachable by any authenticated user | Engineering | High | FR-022 closes this; treat as part of the release, not a follow-up. |
| **R-05** — Popup appears on every close, slowing the common path | Product, Design | Medium | Default action is send (FR-013); no popup when not eligible or when the user cannot skip. |
| **R-06** — Shared request contract reused for the decision field would break other operations | Engineering | High | FR-038: a dedicated request contract for close. |
| **R-07** — Historical data lacks outcome, so charts could show a false skip spike | Engineering, Data | Medium | FR-034: exclude pre-launch data from denominators. |
| **R-08** — Bulk popup is a new step on a deliberately fast action | Product | Low | Single decision for the batch; popup omitted when nothing is eligible. |
| **R-09** — Close is not idempotent today: `closeConversation` has no status guard before sending CSAT, and the update filter is `_id` + tenant only | Engineering | **Critical** | FR-026a/FR-026b add the guard. Must ship with this PRD, otherwise double-close double-sends prompts and corrupts the Prompt Sent metric. |
| **R-10** — CSAT prompt written before the status transition, so a failed status update leaves a prompt sent for a Conversation that never closed | Engineering | High | FR-026 requires the outcome to be recorded atomically with the transition; implementer must not copy today's ordering. |
| **R-11** — Permission granted to all agents makes CSAT self-selected, and the population becomes non-comparable over time | Product | High | Mandatory Skip Rate per agent (FR-032/FR-033) plus a stated review checkpoint 30 days after adoption. |

---

## **13. Success Metrics**

| KPI | Target | Time Window | Data Source |
| ----- | ----- | ----- | ----- |
| Prompt Coverage | ≥ 80% — **target usulan, belum ada baseline; konfirmasi setelah 30 hari data nyata** | 30 days after adoption | Decision outcome records |
| Skip audit completeness | 100% of skipped Conversations have decider + timestamp | 30 days | Decision outcome records |
| CSAT Response Rate (v2) stability | Tidak turun > 2 poin persentase vs baseline pra-rilis yang diukur pada prompt terkirim | 30 days | Prompt + response records |
| Popup abandonment (close cancelled at popup) | < 5% dari popup — **target usulan** | 30 days | Popup interaction logs |

---

## **14. Future Considerations**

| Topic | Why it matters later |
| ----- | ----- |
| Auto Follow-up Ticket for Low CSAT (#486) | Needs to distinguish "not rated" (skipped) from "rated low"; the persisted outcome already makes this possible. |
| Skip reason capture | Would explain why users skip, improving the decision policy. |
| Text-reply rating mode | Would raise response rate on channels where a link is a barrier. |
| Per-team-inbox policy for skip permission | Allows different strictness per team. |
| Ticket CSAT parity | The same decision concept may be needed for ticket close later. |

---

## **15. Traceability (Requirement → Verification)**

Setiap requirement wajib punya cara verifikasi ATAU alasan eksplisit tidak dapat diuji. Kolom **Level** menyatakan di lapisan mana verifikasi dilakukan. **Tipe** menyatakan apakah verifikasi otomatis atau manual.

| Requirement | Verification | Level | Tipe |
| ----- | ----- | ----- | ----- |
| FR-001, FR-003, FR-005, FR-006 | Unit test pada resolver keputusan: absen → `UNSPECIFIED`, `send` → kirim bila gate lolos, `skip` → tidak kirim, `send` + channel disabled → tetap tidak kirim. | Service unit | Auto |
| FR-002, FR-037 | Integration test: request close tanpa field decision menghasilkan perilaku identik dengan build sebelum PRD (prompt terkirim bila gate lolos). | Integration | Auto |
| FR-004 | Integration test: `skip` pada Conversation eligible tidak menghasilkan record `csats` dan tidak menghasilkan message `isCsat=true`. | Integration | Auto |
| FR-007 | Test kegagalan injeksi: bila pembuatan prompt melempar error, status Conversation tetap berubah ke closed. | Integration | Auto |
| FR-008, FR-009, FR-010 | Component test pada popup: render hanya bila permission ada DAN eligible; tidak render pada tiga kondisi non-eligible; tidak render tanpa permission. | Component | Auto |
| FR-011, FR-013, FR-014, FR-014a | Component test: dua aksi utama + Batal; default primary = Kirim; skip memicu langkah konfirmasi; fokus awal pada Batal. | Component | Auto |
| FR-012 | Component test: Conversation dengan tiket terbuka menampilkan daftar tiket di dialog yang sama, dan dialog peringatan terpisah tidak muncul. | Component | Auto |
| FR-015, FR-016 | Component + integration test pada bulk: satu keputusan untuk batch; batch campuran hanya memengaruhi yang eligible. | Integration | Auto |
| FR-017, FR-019 | Unit test permission resolver: close normal tidak memerlukan `skip_csat`; skip memerlukan. | Service unit | Auto |
| FR-018 | Regression test: close oleh user tanpa `skip_csat` tetap sukses. | Integration | Auto |
| FR-020 | Integration test: request skip dari user tanpa permission ditolak DAN status Conversation tidak berubah. | Integration | Auto |
| FR-021 | Manual verifikasi di halaman role management: permission dapat di-assign per role dan berlaku setelah re-login. | UI | Manual |
| FR-022 | Integration test: user tanpa permission CSAT settings mendapat 403 pada endpoint konfigurasi, dan nav item tidak tampil. | Integration | Auto |
| FR-023, FR-024, FR-025 | Integration test: tiga outcome tersimpan dengan field audit yang tepat (`not_eligible` tanpa decider). | Integration | Auto |
| FR-026 | Integration test: outcome tertulis bersamaan dengan transisi status; kegagalan penulisan outcome tidak menghasilkan status closed tanpa catatan. | Integration | Auto |
| FR-026a, FR-026b | Integration test: close kedua pada Conversation yang sudah closed ditolak, tidak mengirim prompt kedua, dan mengembalikan error yang berbeda dari sukses. | Integration | Auto |
| FR-027 | Integration test: close → reopen → close menghasilkan dua record dengan outcome independen. | Integration | Auto |
| FR-028, FR-029, FR-030 | Unit test agregasi: hitung per outcome pada rentang tanggal dan dimensi. | Service unit | Auto |
| FR-031, FR-032 | Unit test rumus: coverage dan skip rate; pembagi nol → N/A (bukan 0, bukan error). | Service unit | Auto |
| FR-033 | Integration test: tiap dimensi filter (channel, team inbox, agent, source, tanggal) mengubah angka secara konsisten. | Integration | Auto |
| FR-034 | Unit test: Conversation tanpa outcome (data historis) tidak masuk pembagi coverage/skip rate. | Service unit | Auto |
| FR-035 | Regression test: angka Response Rate existing identik dengan baseline sebelum PRD untuk dataset yang sama. | Integration | Auto |
| FR-036 | Integration test: Response Rate v2 muncul berdampingan dan nilainya = responses / sent. | Integration | Auto |
| FR-038 | Code review gate + compile check: kontrak request close terpisah; operasi reopen/detail tidak terpengaruh. | Review | Manual |
| FR-039 | Integration test: dua submission pada entity yang sama gagal pada constraint storage, bukan hanya pada pemeriksaan aplikasi. | Integration | Auto |
| FR-040, FR-041, FR-042 | Component test pada baris audit: tampil untuk `skipped`/`sent`/`not_eligible`; tidak tampil saat outcome kosong. | Component | Auto |
| US-005 (end-to-end) | UAT manual oleh QA di dev: buka halaman metrik, ubah filter, bandingkan angka dengan query langsung. | E2E | Manual |
| NFR Performance (popup < 500 ms, close +10%) | Load test terkontrol pada endpoint close, dibandingkan dengan baseline pengukuran sebelum rilis. | Perf | Manual |
| NFR Accessibility | Manual keyboard traversal + screen reader pass pada popup. | UI | Manual |
| NFR Observability | Verifikasi log event muncul pada satu siklus close kirim dan satu siklus close skip. | Integration | Manual |

**Requirement yang tidak dapat diverifikasi otomatis:** FR-021, FR-038, seluruh NFR. Alasannya bukan ketidakjelasan requirement, melainkan ketiadaan harness (role management UI, load test baseline, dan aksesibilitas) pada pipeline saat ini.

---

## **16. Limitations**

| Limitation | Impact |
| ----- | ----- |
| Skip requires an explicit permission; organisations that grant it broadly will obtain a self-selected CSAT population | The Skip Rate metric is the only guard; policy enforcement remains an operational responsibility. |
| Metric data before launch has no outcome recorded | Coverage and Skip Rate cannot be computed retroactively. |
| Popup adds one interaction on every close for permitted users | Accepted trade-off chosen over a separate menu entry. |
| Conversation CSAT records do not carry organisation scope in the existing implementation | Breakdown by organisation is limited for conversation CSAT. |
| Existing prompt window and token behaviour are unchanged | A prompt that is never answered still expires under the existing mechanism; not addressed here. |
| **Token CSAT berlaku 7 hari** (implementasi saat ini), sedangkan PRD CSAT lama mensyaratkan window penerimaan 14 hari | Prompt yang dijawab pada hari ke-8 s/d ke-14 akan ditolak sebagai token kedaluwarsa. Tidak diperbaiki di PRD ini; dicatat sebagai selisih spesifikasi. |
| **Conversation CSAT tidak menyimpan `organizationId`** di implementasi saat ini | Breakdown per organisasi tidak dapat dilakukan untuk CSAT conversation; FR-033 dibatasi ke dimensi yang benar-benar terisi. |
| **Label rating di UI masih berbahasa Inggris** ("Terrible/Bad/Okay/Good/Great") | Bertentangan dengan §11 Localization sampai diperbaiki; tidak termasuk scope PRD ini. |
| **`threshold` dan `autoTicketCreation` tidak memiliki UI** dan tidak dikonsumsi kode mana pun | Field ini tidak berfungsi; PRD ini tidak mengaktifkannya dan tidak boleh diasumsikan sebagai kontrol yang hidup. |

---

## **17. Appendix**

| Term | Definition |
| ----- | ----- |
| Decision | Explicit user choice on a close action: send or skip. |
| Unspecified | No decision present; falls back to pre-existing gate behavior. |
| Eligible | A Conversation that would receive CSAT under existing gates. |
| Prompt Coverage | Ratio of sent prompts to (sent + skipped). |
| Skip Rate | Ratio of skipped to (sent + skipped). |
| Prompt Metric | A metric derived from the decision outcome, not from responses. |

### Source References (untuk implementasi)

| Area | Reference |
| ----- | ----- |
| Close conversation flow | `apps/conversation-service/src/app/services/conversation.service.ts` |
| Bulk close | same file, `bulkCloseConversation` |
| Close controller | `apps/api-gateway/src/app/conversation/conversation.controller.ts` |
| CSAT config | `apps/company-service/src/app/schemas/csat-config.schema.ts` |
| CSAT metrics | `apps/analytics-service/src/app/services/metrics/csat-metrics.service.ts`, `libs/common/src/lib/utils/csat-aggregation.util.ts` |
| FE close flow | `apps/omnichannel/hooks/conversation/useConversationAction.ts` |
| FE close dialog | `apps/omnichannel/components/molecules/conversations/chat-room/ConversationChatRoomHeader.tsx` |
| FE bulk action | `apps/omnichannel/components/molecules/conversations/chat-lists/ConversationChatListBulkAction.tsx` |
| RBAC | `apps/omnichannel/constants/rbac.ts`, `apps/omnichannel/types/rbac.ts` |
| Related old PRD | `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md` (v1.0) |
| Change intake | `Assessments/change-intake/2026-11-26-csat-skip-on-close-brief.md` (v1.1) |
| Assessment | `Assessments/2026-11-26-csat-skip-on-close-assessment.md` (v1.1) |

---

## **18. Open Questions**

| ID | Question | Why it matters | Owner | Status |
| ----- | ----- | ----- | ----- | ----- |
| **OQ-01** | Apakah rekonstruksi URL CSAT per Conversation (untuk melihat respons yang masuk pada satu Conversation) masuk scope, atau tetap out-of-scope dengan alasan eksplisit? | Saat ini token CSAT disimpan di cache dengan TTL dan tidak terhubung ke URL mana pun setelah dikirim; tanpa rekonstruksi, audit hanya bisa menunjukkan outcome, bukan jawaban. | PM | Terbuka |
| **OQ-02** | Di mana baris audit CSAT ditempatkan — di panel Conversation detail (tab mana), atau di panel informasi klien? | Menentukan effort FE dan menghindari dua tempat berbeda untuk informasi yang sama. | PM + Design | Terbuka |
| **OQ-03** | Apakah `not_eligible` perlu ditampilkan ke user, atau cukup tersimpan untuk metrik? | Bila ditampilkan, user dapat memahami mengapa tidak ada survei; bila tidak, noise UI bertambah. | PM | Terbuka |
| **OQ-04** | Apakah selisih window token (7 hari implementasi vs 14 hari PRD lama) diperbaiki dalam rilis ini atau menjadi WP terpisah? | Mengubah TTL memengaruhi volume jawaban yang diterima, sehingga menyentuh metrik yang sedang dibangun. | PM + Eng | Terbuka |
| **OQ-05** | Siapa yang menetapkan baseline Response Rate v2 sebelum rilis, dan kapan diukur? | Tanpa baseline pra-rilis, KPI "tidak turun > 2 poin" tidak dapat diverifikasi. | PM + Data | Terbuka |