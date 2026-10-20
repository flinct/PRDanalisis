# §9 Feature Development Priority — Breakdown & Validasi Iterasi (PRD Lincah V2)

> **Parent Assessment:** `Assessments/req-lincah-ticket/lincah-integration-qa-assessment.md` (v2.0)
> **Scope:** PDF `PRD Lincah V2` **§9** — Iteration 1 (Core First Mile P0), Iteration 2 (Contact & Operational Scale P0), Iteration 3 (Supporting P1).
> **Date:** 2026-10-14
> **Owner:** Analyst / PM — Dany Christian · Eng Lead — Naftal Yunior
> **Basis:** konsolidasi breakdown §1-§8 (code-verified) + kapasitas tim SatuInbox.
> **Verdict §9:** **Pembagian 3-iterasi PDF secara logis SOUND**, tapi **Iteration 1 under-estimated** — 3 broadcast greenfield (WA Group + Email + Attachment) adalah beban terberat seluruh PRD, bukan "reuse existing Open API". **Iteration 1 ≈ Iteration 2 dalam berat** (keduanya ~4 release cycle). Urutan dependency wajib: identifier model (§1/§4.2A) **harus lahir di Iteration 1** walau konsumennya (entity discovery) di Iteration 2.

---

## 1. Iterasi PDF vs realita (konsolidasi §1-§8)

### Iteration 1 — Core First Mile (P0)
PDF deliverable: Ticket Open API, Ticket Webhook, WA Group Broadcast, Email Broadcast, Incoming Message Webhook, Broadcast API Metadata, Team Inbox API.

| Deliverable PDF | Breakdown verdict | Beban |
|---|---|---|
| Ticket Open API (auto create/update, 1-AWB dedup, dedup) | §1/§4.1: create/update ✅ reuse; **dedup per-AWB + external_case_id + idempotency single-create = greenfield** (G1-1..G1-4) | 🔴 medium |
| Ticket Webhook (full changes, Custom Properties, retry) | §5.1/5.4: 4 events ✅; **payload Custom Properties (dep §4.2A) + retry 8/24h tune** | 🟡 medium |
| **WA Group Broadcast** | §7.2: greenfield (enum + group recipient + 1-group-1-recipient semantics + conv history + anti-ban) | 🔴 **berat 5-7d** |
| **Email Broadcast** | §7.3: greenfield (channel baru + email model + sender + delivery wiring) | 🔴 **berat 6-8d** |
| Incoming Message Webhook | §5.2: infra ✅; **payload kurang conversation_id/sender/attachment/external-ref** | 🔴 medium |
| Broadcast API Metadata (title/ref + Custom Properties) | §7.6: `properties[]` ✅ | ✅ ringan |
| Team Inbox API | §8: `PATCH /:id/team` ✅ | ✅ ringan |

**Hidden dependency Iteration 1:** `external_case_id`/Custom Properties (§4.2A) + attachment (§7.5) **tidak eksplisit di deliverable PDF** tapi **prasyarat** 4 item di atas (ticket dedup, webhook payload, broadcast attachment). **Harus masuk Iteration 1.**

**Iteration 1 beban nyata:** ~25-35 dev-day. Didominasi **3 broadcast greenfield** (~14-19d) + webhook/dedup (~8-11d). **BUKAN "reuse existing".**

### Iteration 2 — Contact & Operational Scale (P0)
PDF deliverable: Contact Open API, WA Group Custom Attributes, Entity-Based Ticket Discovery, Contact/Conv/Ticket Views, Bulk Ticket Update, Bulk 3PL Reply, Broadcast Reliability.

| Deliverable PDF | Breakdown verdict | Beban |
|---|---|---|
| Contact Open API (upsert/search external refs) | §2.1: upsert ✅; **search by external refs + indexed = greenfield** (G2-1/G2-2) | 🔴 medium |
| WA Group Custom Attributes | §2.3: **sessionDetails shipped** — semantics + Open API exposure saja | 🟡 ringan (~2-3d) |
| **Entity-Based Ticket Discovery** | §2.4: greenfield (entity key di ticket + discovery query + index) | 🔴 **berat 6-8d** |
| Contact/Conv/Ticket Views | §3: FE konsumen §2.4; collapse/pagination ✅ | 🟡 medium (dep §2.4) |
| **Bulk Ticket Update** | §6.1: greenfield (field-update engine + Select All Matching Filter) | 🔴 **berat 6-8d** |
| Bulk 3PL Reply | §6.2: full-stack ✅ reuse | ✅ ringan |
| Broadcast Reliability (retry/history/status/deep link) | §7.7/7.8: expose internal ✅ infra | 🟡 medium |

**Iteration 2 beban nyata:** ~30-40 dev-day. Didominasi **entity discovery (§2.4) + bulk update (§6.1) + contact search (§2.1)**.

### Iteration 3 — Supporting (P1)
PDF: Contact Merge, Ticket Grouping, Broadcast Search, Explicit Ticket-Conversation Link, Lark/3rd-party Connector.

| Deliverable | Breakdown verdict | Beban |
|---|---|---|
| Contact Merge (verified) | §2.2: greenfield P1 | 🟡 |
| Ticket Grouping (configurable) | §6.3: FE-only (BE label index ada) atau by Custom Prop (dep §4.2A) | 🟡 FE |
| Broadcast Search | §7.9: indexed properties | 🟡 |
| Explicit Ticket-Conversation Link | §2.4-adjacent: link endpoint (v1.0 2A) | 🟡 |
| Lark/3rd-party Connector | §7.4: connector baru | 🔴 (partner-dependent) |

**Iteration 3 beban:** ~8-15 dev-day. P1, tidak blocker MVP.

---

## 2. Validasi: apakah pembagian iterasi PDF benar?

### ✅ Yang benar
1. **Urutan logis** — First Mile (ticket + broadcast + webhook) dulu, lalu contact/entity scale, lalu supporting. Sesuai value delivery (Lincah bisa create ticket + broadcast + terima reply di Iteration 1).
2. **P1 di Iteration 3** — Contact Merge, Grouping, Lark = benar ditunda (bukan blocker MVP). Konsisten temuan breakdown.
3. **Release outcome Iteration 1** ("Lincah deteksi issue → ticket → follow-up → update") = achievable kalau broadcast + webhook + dedup selesai.

### ⚠️ Yang perlu dikoreksi
1. **Iteration 1 bukan "reuse ringan".** PDF §7.1 bilang "Reuse Existing + Enhancement" untuk broadcast — tapi WA Group + Email = **greenfield channel**, bukan enhancement. Ini **beban terberat seluruh PRD**, ada di Iteration 1.
2. **Hidden prerequisites tak eksplisit di §9.** `external_case_id`/Custom Properties (§4.2A) + attachment (§7.5) tidak terdaftar sebagai Iteration-1 deliverable, padahal prasyarat ticket-dedup + webhook-payload + broadcast-attachment. **Harus ditambahkan eksplisit.**
3. **Iteration 2 setara berat Iteration 1.** PDF framing "Scale" terkesan lebih ringan — realitanya 3 greenfield (entity discovery + bulk update + contact search). Jangan under-plan.

---

## 3. Dependency cross-iterasi (wajib dijaga)

Pola konsolidasi dari breakdown §1-§8:

1. **Identifier model (`external_case_id`/`external_client_id`/`awb` via Custom Properties §4.2A)** = artefak arsitektur tunggal paling berdampak. Lahir di **Iteration 1** (dibutuhkan ticket dedup §1 + webhook §5). Dikonsumsi **Iteration 2** (entity discovery §2.4 + contact search §2.1 + grouping §6.3).
2. **Attachment (§7.5)** = dependency bersama WA Group + Email → Iteration 1, bangun sekali.
3. **Read-only Custom Properties guard (§4.2A G4-2)** = satu guard, 3 konsumen: single-edit (§4.2A), bulk (§6.1 Iteration 2), 3PL team (§8 Iteration 1). Guard harus ada saat konsumen pertama (§8/§4 Iteration 1).
4. **Entity discovery (§2.4)** = bottleneck Iteration 2 → gating §3 (views). §3 jangan dijadwalkan sebelum §2.4.

**Aturan:** meski entity discovery (konsumen) di Iteration 2, **identifier model (produsen) wajib di Iteration 1** — kalau tidak, ticket Iteration-1 ter-create tanpa external refs, lalu Iteration-2 butuh backfill.

---

## 4. Timeline realistis (2 dev + 1 QA, ~2-minggu/cycle, sekuensial)

| Iterasi | Beban dev | Release cycle | Catatan |
|---|---|---|---|
| **Iteration 1** | ~25-35 dev-day | **3-4 cycle** | 3 broadcast greenfield = kritis; identifier model + attachment prerequisite |
| **Iteration 2** | ~30-40 dev-day | **3-4 cycle** | entity discovery + bulk update greenfield; setara berat Iter 1 |
| **Iteration 3** | ~8-15 dev-day | **1-2 cycle** | P1 supporting |

**Total realistis: ~7-10 release cycle (≈ 3.5-5 bulan).** Paralelisasi penuh tak feasible — broadcast (§7) & entity (§2) berbagi 0 kode tapi berbagi 2 dev yang sama.

**Critical path Iteration 1:** Email Broadcast (6-8d, tertinggi) + WA Group Broadcast (5-7d). Mulai keduanya awal; attachment (shared) sebelum keduanya.

> Catatan: v1.0 assessment timeline 6.5 minggu **tidak valid** untuk scope V2 (basisnya 1 dev, 10 item kecil, email=P2). Scope V2 ~2-3× lebih besar.

---

## 5. Rekomendasi re-sequencing dalam Iteration 1

Urutan build Iteration 1 (dependency-aware):

1. **Identifier model + Custom Properties read-only** (§4.2A) — fondasi, tanpa ini dedup/webhook/discovery semua tertunda.
2. **Attachment infra** (§7.5) — shared broadcast dependency.
3. **WA Group Broadcast** (§7.2) + **Email Broadcast** (§7.3) — paralel kalau 2 dev (split channel), mulai setelah attachment.
4. **Ticket dedup per-AWB + idempotency** (§1) — pakai Custom Properties dari step 1.
5. **Webhook payload** (§5.1 Custom Properties + §5.2 incoming fields + retry tune) — pakai identifier dari step 1.
6. **Team Inbox API** (§8) — ringan, kapan saja.

---

## 6. Gap Summary §9 (meta)

| ID | Gap | Severity |
|---|---|---|
| G9-1 | PDF §9 tak list `external_case_id`/Custom Properties (§4.2A) sebagai Iteration-1 deliverable eksplisit (padahal prerequisite) | 🔴 planning |
| G9-2 | PDF §9 tak list attachment (§7.5) sebagai Iteration-1 deliverable (prerequisite broadcast) | 🔴 planning |
| G9-3 | Iteration 1 framing "reuse broadcast" menyesatkan — WA Group + Email = greenfield | 🔴 planning |
| G9-4 | Iteration 2 under-framed sebagai "scale" — setara berat Iteration 1 | 🟡 planning |

---

## 7. Open Questions §9

| OQ | Pertanyaan | Owner |
|---|---|---|
| OQ-9a | Konfirmasi identifier model (§4.2A) masuk Iteration 1 eksplisit sebagai prerequisite? | PM + Eng Lead |
| OQ-9b | WA Group + Email broadcast: dikerjakan paralel (2 dev split channel) atau sekuensial? | Eng Lead |
| OQ-9c | Iteration 1 bisa di-descope? (mis. Email Broadcast geser ke Iter 1.5 kalau timeline ketat) — tapi PM sudah tetapkan Email P0 | PM |
| OQ-9d | MVP minimum: butuh WA Group + Email keduanya di Iter 1, atau salah satu cukup untuk First Mile launch? | PM + Lincah |

---

## 8. Catatan

- §9 = **planning validation**, bukan gap teknis repo. Temuan: struktur iterasi SOUND, tapi effort Iteration 1 under-estimated karena broadcast greenfield + hidden prerequisites (identifier model, attachment).
- **Prinsip:** produsen (identifier model) di iterasi lebih awal dari konsumen (entity discovery), walau PDF menaruh konsumen di Iteration 2. Hindari backfill.
- Untuk import ke OpenProject roadmap: lihat `lincah-roadmap-import.md` (template v2) — milestone per deliverable + breakdown per gap (G1-x..G8-x) dengan effort dari breakdown files.
