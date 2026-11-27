# Assessment Report: AI Auto Response (24/7 AI Agent + Human Escalation) — Plan & Analisa

> **Assessment Type:** Type 1 — Feature Development Analysis
> **Owner:** Analyst
> **Source PRD / Source Input:** User request 2026-11-24 (auto chat response 24/7, key mode: SatuInbox key / BYOK) + OP WP #4453
> **Source Change Intake Brief:** `Assessments/conversation/ai-auto-response/ai-auto-response-change-intake-brief.md`
> **Assessment Artifact Path:** `Assessments/conversation/ai-auto-response/ai-auto-response-qa-assessment.md`
> **Version:** `v1.0`
> **Previous Version:** none
> **Rules Applied:** `Rules/core/analysis-and-risk.md`, `Rules/core/change-management.md`, `Rules/core/task-router.md`
> **Reference Context:** `Memory/global-memory.md`, `PRD/Conversationv2/PRD Ticket - Availability Auto-Reply with Conversation and Ticket Templates.md`, `Assessments/conversation/auto-response-flow/auto-response-flow-change-intake-brief.md`, `Assessments/conversation/conversation-snooze/conversation-snooze-qa-assessment.md`, OP WP #4453
> **Tanggal Analisa:** 2026-11-24
> **Status:** Draft

---

## 0. Ringkasan Perubahan Analisa

- Initial version — plan & analisa pra-PRD untuk AI Auto Response 24/7 dengan dua mode key (SatuInbox-managed / BYOK).
- Kontribusi utama dokumen ini: (1) perbandingan kedua mode key + rekomendasi arsitektur, (2) blast radius & guardrail design, (3) rencana ber-fase + estimasi jam untuk OP WP #4453, (4) decision enum.

---

## 1. Overview

**Feature / Issue:**
AI Auto Response — AI agent menjawab inbound customer message 24/7 berbasis LLM, dengan eskalasi otomatis/manual ke human agent. Tenant memilih mode key: **managed** (key LLM milik SatuInbox, usage di-meter per tenant) atau **BYOK** (API key provider milik tenant, tersimpan ter-encrypt di SatuInbox).

**Objective:**
Customer mendapat jawaban substantif kapan saja; repeat inquiry terjawab tanpa agent; tenant memilih economics key yang sesuai (zero-config managed vs cost-control BYOK).

**Business Context:**
Roadmap WP #4453 (prod-2.9.0): "chat bot auto response (AI agent + eskalasi human) — Feature besar; butuh PRD, guard, SLA/escalation design." Kompetitor sudah menjual AI chatbot sebagai fitur paket (Mekari Qontak Service Suite Plus/Ultimate, Freddy AI, dst). Subscription spec Brief v1.2 (Basic/Pro/Business) belum memuat item AI — monetisasi = open question.

**Change Class / Routing Decision from Brief:**
`NEW_CAPABILITY` / `ROUTE_NEW_PRD` — PRD Full mode. Cross-domain: Conversation + channel adapters + Auth/Subscription + security (secret management).

**Protected Existing Behavior from Brief:**
Inbound pipeline fail-safe; SLA exclusion (FR-048 reuse); assignment flow utuh; closed room immutable; snooze tidak dibangunkan bot; precedence dgn Auto-Reply & Auto-Response Flow; RBAC Admin-only untuk settings & key.

**Scope In:**
- AI response engine (per-company toggle, 24/7), key mode managed/BYOK di atas satu provider-abstraction layer, escalation ke human + takeover, guardrail minimum, SLA exclusion, timeline/audit, quota/cap managed key, key vault BYOK.

**Scope Out:**
- RAG/KB grounding (Fase 2), billing integration penuh (Fase 2), analytics dashboard AI (Fase 2), ticket-room AI (Fase 3), voice AI, flow builder (fitur terpisah).

---

## 2. Decision Summary

### 2.1 Final Decision

**Decision Enum:** `PROCEED_WITH_CAUTION`

**Decision Class:** `CONDITIONAL_GO`

**Decision Statement:**
> Fitur layak lanjut ke PRD Full (demand L4, roadmap commitment, kebutuhan kompetitif jelas), dengan syarat: OQ-01 (trigger semantics), OQ-02 (grounding), OQ-03 (monetisasi managed key), dan OQ-06 (precedence) dijawab sebelum requirement freeze. Rilis managed-key TIDAK boleh GA tanpa hard quota/cap. Blast radius menuntut fail-safe inbound + SLA exclusion di-test sejak fase dev pertama.

### 2.2 Required Actions Before Development

- [ ] PM jawab OQ-01, OQ-02, OQ-03, OQ-06 (blocking) — sisanya pakai default rekomendasi
- [ ] PRD Full "AI Auto Response (24/7)" — reuse kontrak V2 file 1 (FR-048, bot sender, frequency limit, timeline audit)
- [ ] Gate A (reviewer) atas PRD sebelum implementasi
- [ ] Keputusan quota/cap awal untuk managed key (bisa manual dulu, tanpa billing integration)
- [ ] Penunjukan pemilik budget LLM untuk mode managed (Finance/Ops)
- [ ] Konfirmasi Eng Lead: provider abstraction + key vault approach

### 2.3 Key Blocking Reasons / Conditions

- Trigger semantics (OQ-01) menentukan apakah AI mengintersep SEMUA inbound atau hanya saat tidak ada agent — dua desain berbeda di jalur kritis.
- Tanpa keputusan monetisasi (OQ-03), managed key membuka COGS tak terbatas (margin risk).
- Precedence (OQ-06) belum jelas → risiko double-reply dengan Auto-Reply/Flow.

### 2.4 Complexity and Risk Snapshot

- **Complexity Level:** Critical
- **Risk Level:** High
- **Primary Impact Areas:** Backend (inbound pipeline, microservice baru), API, Database, RBAC, SLA, Reporting, Security (secret mgmt), Financial, Integration (LLM provider)

---

## 3. Requirement Summary

### 3.1 Business Rules (draft untuk PRD)

| BR ID | Business Rule | Source |
|------|---------------|--------|
| BR-01 | AI Auto Response aktif 24/7 per company (toggle), independen dari office hours; office hours hanya relevan untuk eskalasi ke human. | Request 2026-11-24 |
| BR-02 | Setiap company memilih satu key mode: `managed` atau `byok`. Pergantian mode tidak menghapus riwayat usage. | Request 2026-11-24 |
| BR-03 | Pesan AI tidak dihitung sebagai FRT, ART, TTC, RLT, Ticket SLA response, maupun agent performance reply. | Reuse V2 file 1 FR-048 |
| BR-04 | AI reply tidak pernah mengubah status conversation (`open`/`closed`) dan tidak pernah mengirim di room `closed`. | Protected behavior |
| BR-05 | AI reply tidak memicu auto-unsnooze; wake snooze hanya dari customer-authored message. | conversation-snooze OQ-05 |
| BR-06 | Eskalasi ke human menempatkan conversation ke queue mengikuti assignment rules existing (pull / round robin / manual). | WP #4453 "eskalsi human" |
| BR-07 | Agent reply customer-facing (atau takeover eksplisit) mengakhiri bot state conversation itu; AI tidak menjawab lagi sampai state di-reset. | Takeover semantics |
| BR-08 | Error/ketidaktersediaan AI tidak pernah memblokir inbound — pesan tetap masuk queue normal (fail-safe). | Protected behavior, blast radius |
| BR-09 | Key BYOK disimpan ter-encrypt (AES-256 or better, KMS-managed), ditampilkan masked, tidak pernah masuk log/error/trace, setiap operasi CRUD tercatat di audit log. | Security baseline |
| BR-10 | Mode managed: usage token di-meter per tenant; hard cap harian/bulanan + alert; melewati cap = AI non-aktif otomatis, fallback ke alur normal. | Cost control |
| BR-11 | Hanya Admin / authorized Supervisor yang boleh mengakses settings AI + key management. | RBAC |
| BR-12 | Setiap event AI (reply, skip, escalate, error, takeover) tercatat di conversation timeline + internal log dengan sender, reason, timestamp, model, token usage. | Reuse V2 file 1 FR-060..064 |

### 3.2 Acceptance Criteria (ringkas)

- Given AI aktif dan mode valid, When customer mengirim pesan, Then AI membalas sesuai konfigurasi trigger (OQ-01) dengan sender bot yang jelas.
- Given AI error/timeout, When inbound masuk, Then pesan diproses normal ke queue tanpa delay terasa dan event error tercatat.
- Given mode BYOK dengan key invalid, When AI akan membalas, Then sistem skip AI (log), fallback statis jika dikonfigurasi, dan pesan masuk queue normal; customer tidak melihat error provider.
- Given AI membalas, When SLA dihitung, Then tidak ada metric yang berubah karena pesan AI.
- Given eskalasi terpicu, When conversation masuk queue, Then agent menerima transcript AI + context.

### 3.3 Assumptions

- "24/7" = AI merespons di luar dan dalam jam operasional; eskalasi human mengikuti ketersediaan agent (bukan 24/7).
- MVP = conversation channel dulu (WA Web + Widget); channel lain menyusul mengikuti adapter yang sama.
- Managed key memakai 1 provider default milik SatuInbox; model per tenant bisa dikonfigurasi terbatas (mis. 2-3 pilihan model).
- Bahasa jawaban mengikuti bahasa customer (ID/EN dasar) via prompt, bukan pipeline translate.

### 3.4 Clarifications Needed

- OQ-01/02/03/06 (blocking) — lihat brief §7.
- Apakah AI boleh mengambil "action" (mis. cek status tiket) atau text-only? (asumsi MVP: text-only)

---

## 4. Current State vs Proposed State

### 4.1 Current State (As-Is)

Inbound message → channel adapter → conversation-service → agent queue (assignment). Tidak ada intercept, tidak ada auto response, tidak ada LLM integration di 37 microservice BE. Auto-Reply (V2 file 1) dan Auto-Response Flow (brief 2026-09-17) belum dikembangkan.

### 4.2 Proposed State (To-Be)

```mermaid
flowchart TD
    A[Inbound customer message] --> B{Feature flag AI aktif?}
    B -->|Tidak| C[Queue normal - behavior hari ini]
    B -->|Ya| D[AI Policy Engine - trigger, bot state, guardrail]
    D -->|Skip: closed room / snooze / max turns| C
    D --> E[LLM Gateway - provider abstraction]
    E --> F{Key resolver}
    F -->|managed| G[SatuInbox Key Vault + usage meter + cap]
    F -->|byok| H[Tenant Key Vault - encrypted, masked]
    E --> I[LLM Provider - OpenAI / Anthropic / Gemini / compatible]
    I --> J{Hasil}
    J -->|Jawaban OK| K[Kirim sebagai Bot - SLA-excluded]
    J -->|Error / invalid key / cap habis| L[Fallback: static reply jika ada]
    L --> C
    J -->|Eskalasi terpicu| M[Escalation ke human queue + AI context]
    K --> N[Timeline + usage log]
    M --> C
```

### 4.3 State Transition / Data Flow Notes

- **Bot state per conversation:** `idle → active → ended` (ended saat agent takeover / max turns / timeout). State tidak mengubah status conversation `open/closed`.
- **Key resolution terjadi per-request** — pergantian mode/key berlaku untuk request berikutnya, tanpa restart.
- **Usage metering async** (RabbitMQ) — kegagalan metering tidak memblokir pengiriman jawaban, tapi cap enforcement harus read-fast (Redis counter).
- **Fail-safe:** setiap exception di D/E/I → langsung C. Circuit breaker per provider: setelah N error beruntun, AI di-skip otomatis selama cooldown.

---

## 5. Analyst Review Checklist

- [x] lifecycle / state impact
- [x] SLA impact
- [x] RBAC / permission impact
- [x] dependency impact
- [x] backward compatibility
- [x] edge-case / exception behavior

### 5.1 Notes per Checklist Item

| Area | Finding | Impact Level | Notes / Clarification Needed |
|------|---------|--------------|-------------------------------|
| Lifecycle / State | Bot state baru per conversation (idle/active/ended) + turn counter; status conversation tidak berubah | HIGH | Definisi state machine wajib eksplisit di PRD (kandidat konflik baru jika ambigu) |
| SLA | AI reply harus excluded dari semua metric (FR-048); escalation bukan T3 | HIGH | Cross-check dgn `conversation-sla-rlt-frt-ttc-analysis.md` BR-10 (bot reply status masih undefined — fitur ini MENUTUP gap itu dengan aturan eksplisit) |
| RBAC / Permission | Settings + key management Admin-only; agent melihat bot activity read-only | MEDIUM | Key CRUD = audit log wajib |
| Dependency | Inbound pipeline semua channel; assignment/queue; SLA engine; subscription (quota); audit service | HIGH | ai-service baru harus non-blocking dari conversation-service |
| Backward Compatibility | Flag off = zero behavior change; Auto-Reply & Flow coexist via precedence (OQ-06) | MEDIUM | Double-reply = failure mode utama jika precedence tidak jelas |
| Edge / Exception | Invalid key, quota habis, provider outage, prompt injection, closed room, snooze, rapid messages, multi-ticket context | HIGH | Lihat risk matrix §8 |

---

## 6. Impact Analysis

| Dimension | What Changes | What Is Affected | Impact Level | Mitigation / Notes |
|----------|---------------|------------------|--------------|--------------------|
| Module | `ai-service` baru (NestJS, gRPC + RabbitMQ consumer); hook di conversation-service inbound | Inbound pipeline, conversation-service | HIGH | Hook async + circuit breaker; flag per company |
| Database | Collections baru: `ai_bot_state`, `ai_usage_events`, `company_ai_settings`, `company_llm_keys` (encrypted) | MongoDB multi-tenant | MEDIUM | Key ter-encrypt field-level; usage event TTL/retention |
| API | Endpoints baru: AI settings, key CRUD, test-key, usage summary | api-gateway, RBAC | MEDIUM | Admin-only guard; rate limit key-test endpoint |
| UI/UX | Settings AI (mode, persona, guardrail, escalation); key management (masked); room: bot badge, escalation banner, takeover | FE Settings + Room | MEDIUM | Reuse pola Auto-Reply settings (tab Office hours) atau section baru — keputusan desain saat PRD |
| Security / RBAC | Penyimpanan secret tenant (BYOK); pengiriman PII ke provider pihak ketiga | Vault, audit, compliance | HIGH | Encrypt-at-rest, masking, no-log, data minimization, DPA note |
| Performance | Latency tambahan per inbound (LLM call 1-5s); concurrency tinggi = cost + rate limit | Inbound pipeline | HIGH | Timeout pendek (mis. 5-8s) → fallback; queue isolation; provider rate limit handling |
| Integration | LLM provider APIs (OpenAI/Anthropic/Gemini/compatible); subscription quota | External | MEDIUM | Satu abstraction layer; 1 provider dulu di MVP |
| Reporting / Analytics | Usage report (token, cost, escalation rate) baru; SLA report tetap bersih | Analytics-service | MEDIUM | Metering event terpisah dari SLA metrics |
| Financial / Operational | COGS LLM (managed key); support burden key tenant (BYOK) | Finance/Ops | HIGH | Hard cap + alert; OQ-03 monetisasi |

---

## 7. Dependency Analysis

### 7.1 Dependency Matrix

| Feature / Module | Depends On | Dependency Type | Direction | Notes |
|------------------|------------|-----------------|-----------|-------|
| AI Auto Response | conversation-service inbound pipeline | Runtime (critical) | Inbound → AI | Fail-safe wajib |
| AI Auto Response | SLA engine (exclusion contract FR-048) | Contract | AI → SLA | Jangan sampai metric tercemar |
| AI Auto Response | Assignment/queue (escalation) | Runtime | AI → Queue | Ikuti rules existing |
| AI Auto Response | Subscription/tier (quota managed key) | Business | Sub → AI | OQ-03; MVP bisa quota manual |
| AI Auto Response | Audit service (key CRUD + bot events) | Runtime | AI → Audit | Compliance |
| AI Auto Response | Availability Auto-Reply + Auto-Response Flow | Coexistence contract | Mutual | Precedence OQ-06 |
| AI Summary (WP #2910) | ai-service yang sama (potensi) | Shared infra | Future | Desain ai-service agar multi-consumer |

### 7.2 Shared Resources / Event Mapping

- RabbitMQ: `ai.usage.metered` (baru), inbound event existing (consumer baru, jangan ubah kontrak existing).
- Socket.IO: event `bot.activity` (baru) untuk room UI; chat list update tetap via event existing.
- Redis: counter quota managed key (fast-path enforcement).

---

## 8. Risk Analysis

### 8.1 Risk Matrix

| Risk ID | Scenario | Likelihood | Severity | Level | Mitigation |
|---------|----------|------------|----------|-------|------------|
| R-01 | AI error memblokir inbound (jalur kritis semua channel) | Medium | Critical | **Critical** | Fail-safe async; exception → queue normal; circuit breaker; load test inbound + AI failure injection |
| R-02 | AI reply terhitung sebagai agent reply → corrupt FRT/RLT/TTC | Medium | High | **High** | Exclude sejak message metadata (senderType=bot); regression test SLA eksplisit; cross-check BR-10 analysis existing |
| R-03 | Managed key: tenant high-volume → cost overrun tak terkendali | High (tanpa cap) | High | **Critical** | Hard cap + auto-disable + alert SEBELUM GA; metering akurat; kill-switch platform-level |
| R-04 | BYOK key bocor ke log/error/trace | Medium | Critical | **Critical** | Masking menyeluruh; secret scanner di CI; review error serializer; audit key access |
| R-05 | Halusinasi AI (jawaban salah janji refund/harga/kebijakan) | High (tanpa grounding) | High | **High** | Scope prompt sempit + eskalasi saat tidak yakin (OQ-02); disclaimer; dilarang menjawab isu finansial/kebijakan di MVP |
| R-06 | Double-reply (AI + Auto-Reply/Flow aktif bersamaan) | Medium | Medium | **Medium** | Single mode selector per company (OQ-06); idempotency key per inbound event (reuse FR-074) |
| R-07 | Prompt injection customer → AI menjawab di luar scope / meng-expose system prompt | Medium | High | **High** | Input sanitization; tool-less AI; system prompt hardening; output filter; jangan expose data tenant lain |
| R-08 | Provider outage global (managed key) → semua tenant tanpa AI | Medium | Medium | **Medium** | Fallback chain (statis → queue); multi-provider fase 2; status monitoring |
| R-09 | Latency AI membuat customer experience buruk (typing lama) | High | Low | **Medium** | Typing indicator; timeout pendek; batasi konteks window |
| R-10 | AI reply membangunkan snoozed conversation / mengubah list state tak terduga | Low | Medium | **Low** | BR-05 eksplisit; regression snooze & chat list |

### 8.2 Worst-Case Scenarios

- **W1:** Bug di AI hook + fail-safe gagal → semua inbound semua channel tertahan → outage customer-facing. → Pencegahan: R-01 mitigation wajib di-test sebagai acceptance gate.
- **W2:** Managed key bocor/tercuri → tagihan LLM liar + kewajiban breach disclosure. → Pencegahan: quota cap + alert + key rotation runbook.
- **W3:** AI menjawab salah ke customer besar (janji kompensasi/refund) → reputasi + tuntutan. → Pencegahan: scope guardrail sempit di MVP, eskalasi agresif untuk topik sensitif.

---

## 9. Test Strategy Input for QA

### 9.1 Functional Scope
- Trigger semantics (per OQ-01), key mode managed/BYOK, escalation + takeover, guardrail (max turns, closed room, snooze, injection), timeline/audit, settings UI + key CRUD.

### 9.2 Regression Scope
- Inbound processing semua channel (flag on/off), SLA metrics (FRT/RLT/TTC tidak tercemar), assignment/round-robin setelah eskalasi, chat list updates, snooze behavior, Auto-Reply/Flow precedence.

### 9.3 Integration Scope
- LLM provider mock + live sandbox (jangan live di CI); key invalid/rotated/expired; quota cap enforcement; RabbitMQ metering; socket events.

### 9.4 UAT / Business Validation
- Kualitas jawaban AI untuk 20 pertanyaan representatif tenant (script evaluasi); eskalasi terasa natural; BYOK flow dari sudut pandang admin.

### 9.5 Automation-Relevant Notes
- Semua trigger bisnis WAJIB di-automate lewat alur produk nyata (prinsip QA 2026-11-18): inbound via widget guest mode / WA test, bukan mock internal. Failure injection (AI error, invalid key) via test hook/env di dev.

---

## 10. Production Safety

- **Rollback Strategy:** feature flag per company (off = zero-change); kill-switch platform untuk mode managed; key vault tidak dihapus saat rollback (state preserved).
- **Feature Toggle Requirement:** Wajib — per company + per mode.
- **Backward Compatibility Notes:** flag off = perilaku identik hari ini; tidak ada perubahan kontrak event existing; schema additive-only.
- **Staged Rollout Recommendation:** internal tenant dulu (1-2 company dev) → 1 tenant pilot (BYOK + managed) → GA per tier.
- **Monitoring / Alerting Needs:** AI error rate, latency p95 per provider, usage/cap consumption, escalation rate, circuit-breaker trips.
- **Logging / Audit Gaps:** key access log; token usage per conversation; jangan log prompt berisi PII tanpa redaction.

---

## 11. Open Questions

| OQ ID | Question | Why It Matters | Blocking? |
|------|----------|----------------|-----------|
| OQ-01 | Trigger "24/7": AI-first always-on vs conditional (no-agent / off-hours)? | Interaction model inti | Yes |
| OQ-02 | Grounding: general LLM vs KB tenant vs strict-scope + eskalasi? | Guardrail + effort (RAG = +30-50%) | Yes |
| OQ-03 | Monetisasi managed key: quota per tier / credit / MUV? BYOK fee model? | Metering + billing surface | Yes |
| OQ-06 | Precedence dengan Availability Auto-Reply & Auto-Response Flow | Double-reply prevention | Yes |
| OQ-04..05, OQ-07..09 | Lihat brief §7 (provider, eskalasi, PII, persona, ticket scope) | Desain detail | No |

---

## 12. Recommendation

### 12.1 Recommendation Rationale

- Demand L4 + roadmap commitment (WP #4453) + competitive parity → bukan candidate hold.
- Risk profile kritis tapi termitigasi dengan baik jika fail-safe + SLA exclusion + hard cap diperlakukan sebagai acceptance gate, bukan afterthought.
- Fitur harus **split per fase** (bukan split jadi dua feature): core engine + key management dulu, grounding/billing/analytics menyusul — supaya MVP punya exposure finansial yang terkendali.
- **Rekomendasi mode key untuk MVP:** keduanya di belakang satu abstraction layer, tapi managed key rilis dengan **quota manual/cap ketat** (tanpa billing integration) dan BYOK rilis penuh (lebih aman secara finansial, jadi pilot path). Provider MVP: OpenAI + OpenAI-compatible endpoint (1 adapter, fleksibilitas maksimal).

### 12.2 Operational Recommendation

| Item | Value |
|------|-------|
| Final Decision Enum | `PROCEED_WITH_CAUTION` |
| Owner for Follow-up | PM (OQ-01/02/03/06) → Analyst (PRD Full) → Reviewer Gate A → Eng Lead (arsitektur) |
| Required Revisions | Tidak ada pada brief; PRD harus memuat guardrail + SLA/escalation design eksplisit (syarat WP #4453) |
| Suggested Delivery Strategy | Phase split (bawah), pilot 1-2 tenant sebelum GA |
| Earliest Safe Next Step | PM jawab OQ blocking → PRD Full → Gate A |

### 12A. Delivery Plan & Estimasi (jam kerja, estimasi expert — untuk OP WP #4453)

> Satuan jam, sejajar dengan konvensi OP. Angka = estimasi kasar untuk planning, bukan commit.

| Fase | Workstream | Estimasi (jam) |
|------|-----------|----------------|
| **Fase 0 — Requirement** | PRD Full + guardrail/SLA/escalation design + review Gate A | 16–24 |
| **Fase 1 — MVP Core** | ai-service scaffold + policy engine (trigger, bot state, guardrail) | 40–60 |
| | LLM gateway + provider adapter (OpenAI + OpenAI-compatible) | 24–32 |
| | Key management BYOK (vault, CRUD, masking, test-key, audit) | 24–32 |
| | Escalation + takeover + assignment integration | 16–24 |
| | SLA exclusion + timeline/audit integration | 12–20 |
| | FE settings + key management UI | 32–48 |
| | Room UI (bot badge, escalation banner, takeover) | 16–24 |
| | QA pre/post + automation (fail-safe, SLA, key security) | 24–40 |
| | **Subtotal Fase 1** | **~188–280** |
| **Fase 1.5 — Managed Key GA** | Metering + cap enforcement + alerting (billing integration menyusul) | 24–32 |
| **Fase 2 — Grounding & Monetisasi** | KB/RAG pipeline (upload, retrieval, prompt grounding) | 40–60 |
| | Billing/quota per tier (integrasi subscription Brief v1.2) | 32–48 |
| | Multi-provider (Anthropic, Gemini) + model picker | 16–24 |
| | Analytics AI (resolution, escalation, cost per convo) | 24–32 |
| **Fase 3 — Ekspansi** | Ticket-room AI (dual context FR-024..030 reuse) | 32–48 |
| | Integrasi AI summary (WP #2910) via ai-service yang sama | 24–32 |

**Path tercepat ke nilai (rekomendasi):** Fase 0 → Fase 1 dengan **BYOK sebagai pilot path** + managed key tertutup quota → Fase 1.5 sebelum managed key GA.

---

## 13. Traceability Matrix

PRD Requirement → Analysis Finding → Impact Area → QA Input Status

| Req ID | Requirement | Finding | Impact Area | QA Input Status |
|--------|-------------|---------|-------------|-----------------|
| BR-01 | AI 24/7 per company toggle | Trigger semantics = OQ-01 (blocking) | Inbound, SLA | Pending |
| BR-02 | Key mode managed/BYOK | Abstraction layer + vault; monetisasi = OQ-03 | Security, Financial | Pending |
| BR-03 | SLA exclusion (FR-048 reuse) | R-02; tutup gap BR-10 analysis lama | SLA | Pending |
| BR-06 | Eskalasi ke human queue | Ikuti assignment existing; context handoff | Assignment | Pending |
| BR-08 | Fail-safe inbound | R-01 (Critical); acceptance gate | Inbound pipeline | Pending |
| BR-09 | Key security baseline | R-04; audit + masking | Security | Pending |
| BR-10 | Managed-key cap | R-03 (Critical tanpa cap) | Financial | Pending |
| BR-12 | Timeline/audit events | Reuse FR-060..064 | Reporting | Pending |

---

## 14. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-24 | Initial assessment created (plan & analisa pra-PRD) | Dany Christian |
