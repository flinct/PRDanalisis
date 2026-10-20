# §10 Acceptance Criteria Utama — Breakdown & Traceability (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§10** — 52 Acceptance Criteria (AC-01..AC-52) dalam 9 Step.
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior · QA
> **Basis:** map tiap AC → gap breakdown §1-§8 (code-verified) + testability verdict.
> **Verdict §10:** AC terstruktur baik per Step/Iteration. **Dari 52 AC: ~8 testable-now (reuse), ~40 blocked-by-gap (greenfield/extension), ~4 sisi-Lincah.** AC paling kritis = AC-02/03 (dedup idempotency), AC-07/08/09 (broadcast greenfield), AC-25 (incoming webhook), AC-34..38 (entity discovery).

---

## 1. Testability legend

- 🟢 **testable now** — fondasi repo ada, bisa langsung uji (mungkin verify).
- 🟡 **testable after extension** — infra ada, perlu field/endpoint tambahan.
- 🔴 **blocked by greenfield** — fitur belum ada, AC tak bisa diuji sampai gap ditutup.
- ⚪ **sisi Lincah** — behavior di luar SatuInbox (SatuInbox hanya sediakan data).

---

## 2. Map 52 AC → Gap + Testability

### Step 1 — Auto Create Ticket & Custom Properties (P0 · Iter 1)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-01 | Auto Create Ticket via Open API (ticket_id, external case ref, issue type, Custom Properties) | §1 G1-1, §4 G4-1 | 🔴 (Custom Properties belum) |
| AC-02 | Idempotency + uniqueness cegah duplicate | §1 G1-4 | 🔴 (idempotency single-create belum) |
| AC-03 | AWB punya active ticket → reuse; exception only eksplisit | §1 G1-3 | 🔴 (dedup per-AWB belum; existing by conversationId) |
| AC-04 | AWB resolved → ticket baru dgn external case ref baru; historical tetap | §1 G1-1 + ticket lifecycle | 🟡 (lifecycle ✅; external case ref belum) |
| AC-05 | Ticket via API tanpa Conversation, lifecycle independen | §1 K4 | 🟢 (`conversationId?` optional ✅) |
| AC-06 | Agent edit Custom Properties via UI → tetap read-only, hanya API | §4 G4-2 | 🔴 (enforcement belum, flag kosmetik) |

### Step 2 — Broadcast Integration & Multi-Channel (P0 · Iter 1)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-07 | WA Group Broadcast ke group 3PL (NEW) | §7 G7-1/G7-2 | 🔴 greenfield |
| AC-08 | WA Group Broadcast ke private group seller VIP (NEW) | §7 G7-1/G7-2 | 🔴 greenfield |
| AC-09 | Email Broadcast seller reguler (NEW) | §7 G7-4/G7-5 | 🔴 greenfield |
| AC-10 | Email ke 3PL / Personal WA untuk VVIP | §7 G7-4 + Personal WA (ada) | 🔴/🟢 (Personal WA ✅; email 🔴) |
| AC-11 | Broadcast Custom Properties (awb/external_case_id/batch_ref) tersimpan + dibaca | §7.6 (ada) | 🟢 (`properties[]` ✅; baca via §7.8) |
| AC-12 | Multi-recipient, sebagian invalid → lain tetap diproses + failure reason | §7 G7-2 (partial-fail per channel) | 🔴/🟡 (WA number ada; group/email belum) |
| AC-13 | Hourly/daily report XLSX/PDF/image attachment | §7.5 G7-7 (attachment) + scheduling Lincah | 🔴 (attachment belum) |
| AC-14 | Broadcast Status by broadcast_id (overall + per-recipient + reason + ts) | §7.7 G7-8 | 🟡 (internal ada, expose belum) |
| AC-15 | 94 sukses 6 gagal → Retry Failed Only (tak kirim ulang 94) | §7.7 G7-8 | 🟡 (retry internal ada, expose belum) |
| AC-16 | Cancel saat sebagian Pending/Queued → yang belum batal; sudah terkirim tetap | §7.7 (cancel endpoint belum) | 🟡 (BroadcastStatusEnum.CANCELED ada; open-api cancel belum) |
| AC-17 | Deep link buka specific Broadcast Detail | §7.8 G7-8 | 🟡 (GET /:id belum) |

### Step 3 — Team Inbox & 3PL Communication (P0 · Iter 1)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-18 | Ticket FM→3PL-JNE→FM; ID/CustomProps/history/audit tetap + webhook | §8 (team change ✅) + §4 CustomProps | 🟢/🟡 (team+id+webhook ✅; Custom Props dep §4.2A) |
| AC-19 | 3PL buka Ticket Room, reply AWB → tercatat ke ticket_id + webhook | §4.3/§8 (message room ✅) | 🟢 |
| AC-20 | WA Group follow-up batch; 3PL jawab via Ticket Room (bukan auto-map chat) | §5.3 prinsip ✅ | 🟢 (verify) |
| AC-21 | 3PL akses via Team Inbox; tak buka luar scope + tak edit read-only Custom Props | §8 G8-2 + §4 G4-2 | 🟡/🔴 (RBAC ✅; read-only guard belum) |

### Step 4 — Webhook & Automation Engine (P0 · Iter 1)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-22 | Create → TICKET_CREATED (id, status, external refs, Custom Properties) | §5.1 + §4.2A | 🟡 (event ✅; external refs/Custom Props belum) |
| AC-23 | Status/team/assignment/CustomProps/CustomAttr berubah → TICKET_UPDATED snapshot | §5.1 G5-1 | 🟡 (snapshot ✅; Custom Properties belum) |
| AC-24 | 3PL/agent reply → MESSAGE_CREATED (id, actor, visibility, content, attachment) | §5.1 (ada) | 🟢 (verify visibility/attachment) |
| AC-25 | Seller reply via Email/personal WA/WA Group → Incoming Conversation Event (conv id, channel, sender, content) | §5.2 G5-2/G5-3 | 🔴 (payload kurang conv_id/sender/attachment) |
| AC-26 | Webhook timeout/5xx/duplicate/out-of-order → retry, event id konsisten, Lincah dedup | §5.4 G5-5 | 🟡 (event_id ✅, retry 3x≠8/24h) |
| AC-27 | Lincah update via API → terima TICKET_UPDATED balik, tak loop | §5.4 G5-8 | 🟡 (event_id ada; loop guard = Lincah dedup) |
| AC-28 | Webhook gagal sampai exhausted → delivery logs + reconciliation via GET | §5.4 G5-6 + GET ✅ | 🟢/🟡 (logs+GET ✅; RETRY_EXHAUSTED status belum) |

### Step 5 — Contact Management & Entity Mapping (P0 · Iter 2)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-29 | Upsert/Search Contact by phone/email/external_client_id/store_id, no dup | §2.1 G2-1/G2-2 | 🟡/🔴 (upsert+phone/email ✅; external refs search 🔴) |
| AC-30 | Seller banyak PIC/WA/Email dgn client/store ref sama → terpisah tapi terkait | §2.2 + §2.1 | 🟡 (no-auto-merge ✅; "terkait" via external ref 🔴) |
| AC-31 | Agent isi external_client/store/partner di WA Group → Group Custom Attr + audit | §2.3 (sessionDetails ✅) | 🟢/🟡 (CRUD+audit ✅; semantics external-ref + open-api) |
| AC-32 | WA Group 3PL banyak seller / belum mapping → tetap bisa pakai, tak auto-show ticket tak terkait | §2.4 (entity discovery) | 🔴 (discovery belum) |
| AC-33 | Lincah backfill/update client email/ref → mapping update, history tak hilang | §2.1 G2-3 | 🟡 (upsert ✅; backfill bulk belum) |

### Step 6 — Entity-Based History (P0 · Iter 2)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-34 | Contact Detail → Active Tickets/Conv + History by contact/entity | §2.4 G2-7/G2-8 + §3 | 🔴 (ticket-by-contact belum) |
| AC-35 | Conversation Room → bedakan All Related vs Linked to This Conversation | §3 G3-1/G3-2 + §2.4 | 🔴 (All Related entity-based belum) |
| AC-36 | Ticket Detail dari API ticket → Linked Conv + Active Related + history tanpa wajib conv | §3 G3-2 + §2.4 | 🔴 |
| AC-37 | Conv closed saat ticket ongoing → ticket tetap ditemukan via entity discovery | §2.4 | 🔴 (discovery belum) |
| AC-38 | Seller 100+ active tickets → search/filter/sort/pagination tanpa muat semua | §3 G3-5 (pagination ✅) + §2.4 | 🟡/🔴 (pagination ✅; entity scope 🔴) |

### Step 7 — Bulk Ticket Operations (P0 · Iter 2)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-39 | Select All Matching Filter pada 200 ticket lintas pagination + count sebelum update | §6.1 G6-2 | 🔴 greenfield |
| AC-40 | Bulk update Standard Fields/Custom Attr (semua field type) + audit + webhook | §6.1 G6-1 | 🔴 greenfield |
| AC-41 | Agent coba ubah read-only Custom Properties via Bulk → ditolak / API-only | §6.1 G6-3 + §4.2A | 🔴 (guard belum) |
| AC-42 | Bulk Reply spreadsheet valid/invalid/dup/ambiguous → valid kirim, invalid dilaporkan | §6.2 (ada) | 🟢 reuse |

### Step 8 — Seller-Facing Ticket (P0 · Iter 1)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-43 | Seller buka daftar/detail ticket via Dashboard Lincah; akses dibatasi data seller | §8 seller-facing + GET ✅ | ⚪/🟡 (GET ✅; dashboard = Lincah) |
| AC-44 | Internal notes/attachment/raw 3PL comm tak otomatis terekspos seller-facing | §8 G8-3 (visibility enum ✅) | 🟡 (PUBLIC/INTERNAL ✅; projection) |
| AC-45 | Lincah ubah jawaban 3PL → seller-facing summary (fakta/nominal/waktu tak berubah) | §8 (sisi Lincah) | ⚪ Lincah |
| AC-46 | Workflow state berubah → seller lihat progress + next action | §8 (sisi Lincah) + Custom Props | ⚪/🔴 Lincah (dep Custom Props) |

### Step 9 — Supporting Enhancements (P1 · Iter 3)
| AC | Skenario | Gap ref | Verdict |
|---|---|---|---|
| AC-47 | Verified Contact Merge lintas channel tanpa kehilangan history | §2.2 G2-9 | 🔴 P1 (merge belum) |
| AC-48 | Configurable Ticket Grouping by Custom Properties | §6.3 G6-7 | 🟡 P1 (FE/by-CustomProp) |
| AC-49 | Create Broadcast dari Lincah via prefilled deep link | §7 (prefill P1) | 🟡 P1 |
| AC-50 | Explicit Conversation-Ticket Link/Unlink tanpa hapus history | §2.4-adjacent (v1.0 2A) | 🟡 P1 (link endpoint belum) |
| AC-51 | Search Broadcast via arbitrary indexed Custom Properties | §7.9 G7-10 | 🟡 P1 |
| AC-52 | Partner Lark/3rd-party connector | §7.4 (connector) | 🔴 P1 (partner-dependent) |

---

## 3. Rekap testability

| Verdict | Jumlah (approx) | AC |
|---|---|---|
| 🟢 testable now (reuse, verify) | ~6 | AC-05, 19, 20, 24, 42, (18/28 partial) |
| 🟡 testable after extension | ~20 | AC-04,11,14,15,16,17,22,23,26,27,29,31,33,38,44,48,49,50,51 |
| 🔴 blocked by greenfield | ~22 | AC-01,02,03,06,07,08,09,12,13,25,32,34,35,36,37,39,40,41,47,52,(10,46 partial) |
| ⚪ sisi Lincah | ~4 | AC-43,45,46 (+dashboard parts) |

**Insight:** **~85% AC butuh gap ditutup dulu** (greenfield atau extension). Hanya ~6 AC testable tanpa development. Ini konsisten dengan temuan: PRD Lincah V2 = mayoritas build, bukan reuse.

---

## 4. AC kritis (highest-risk, test lebih awal)

| AC | Kenapa kritis |
|---|---|
| AC-02, AC-03 | Dedup per-AWB + idempotency = akar data integrity (double ticket). Test dgn retry/concurrent nyata. |
| AC-07, AC-08, AC-09 | 3 broadcast greenfield — channel baru, test delivery dgn WA Group/email nyata lebih awal (risk tinggi). |
| AC-12 | Partial-failure isolation multi-recipient — mudah bug (1 gagal gagalkan semua). |
| AC-25 | Incoming conversation webhook — jalur reply seller/3PL yang Lincah andalkan; payload harus lengkap. |
| AC-34..37 | Entity discovery — bottleneck Iter 2; test closed-conv + standalone-ticket + 100+ ticket perf. |
| AC-41 | Read-only Custom Properties guard di bulk — data governance Lincah (source of truth). |
| AC-26, AC-27 | Webhook reliability + loop guard — automation correctness. |

---

## 5. Catatan QA (pre-implementation)

1. **AC = test spec, bukan gap baru.** Tiap AC sudah ter-map ke gap §1-§8. QA pakai ini sebagai traceability: AC → gap → PRD requirement → test case.
2. **Jangan tulis test case untuk AC 🔴 sebelum gap ditutup** — buang effort. Prioritas test = AC 🟢 (verify existing) + AC 🟡 (siapkan skeleton).
3. **Regression scope per gap** (dari breakdown): broadcast pipeline + anti-ban (§7), ticket webhook consumer compat (§5), people/ticket query perf (§2.4), read-state/permission (§8), bulk partial-success (§6).
4. **Test data Lincah-realistic:** AWB, external_case_id, group id, email recipient, 100+ ticket per entity — siapkan fixture.
5. **AC sisi-Lincah (⚪)** = SatuInbox hanya test "data tersedia via API", bukan behavior Lincah (dashboard/summary transform).

---

## 6. Open Questions §10

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-10a | AC-16 cancel broadcast: butuh Open API cancel endpoint (selain status/retry)? | PM + BE |
| OQ-10b | AC-24 MESSAGE_CREATED: visibility (internal/public) + attachment metadata sudah di payload? verify | BE + QA |
| OQ-10c | AC-30 "Contact terkait" tanpa merge: via external_client_id grouping — definisi "terkait" di UI? | PM |
| OQ-10d | AC-38 100+ ticket perf: target latency + pagination cursor (zero-tolerance perf)? | BE + DevOps |
| OQ-10e | AC-45/46 seller-facing summary governance: SatuInbox validasi apapun, atau murni Lincah? | PM + Lincah |

---

## 7. Catatan

- §10 = **traceability & test-readiness**, menutup breakdown §1-§9. Semua 52 AC ter-trace ke gap.
- **Testability 🔴 ~42%** mengkonfirmasi: ini PRD **build-heavy**, bukan integrasi reuse. AC tak bisa dites sebelum PRD per-cluster + implementasi gap.
- Untuk QA artifact resmi: ubah tabel §2 ini jadi test matrix (AC × test case × status) saat PRD per-cluster sudah ditulis.
