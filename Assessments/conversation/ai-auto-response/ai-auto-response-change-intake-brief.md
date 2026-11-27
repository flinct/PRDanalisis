# Change Intake Brief: AI Auto Response (24/7 AI Agent + Human Escalation)

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request 2026-11-24 — auto chat response 24/7 dengan pilihan key model: SatuInbox-managed key ("satuinbox key") atau Bring Your Own Key (BYOK). Roadmap anchor: OP WP #4453 `chat bot auto response (AI agent + eskalasi human)`.
> **Artifact Path:** `Assessments/conversation/ai-auto-response/ai-auto-response-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** none
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`
> **Supporting Context:** `Memory/global-memory.md`, `PRD/Conversationv2/PRD Ticket - Availability Auto-Reply with Conversation and Ticket Templates.md`, `Assessments/conversation/auto-response-flow/auto-response-flow-change-intake-brief.md`, OP WP #4453
> **Tanggal Intake:** 2026-11-24
> **Status:** Draft

---

## 0. Ringkasan Update Brief

- Initial version — fitur AI baru, belum ada PRD sebelumnya. Anchor roadmap: WP #4453 (status New, version prod-2.9.0, catatan OP: "Feature besar; butuh PRD, guard, SLA/escalation design").
- Fitur ini = **LLM-driven auto response** (AI menjawab customer 24/7, eskalasi ke human). **Bukan** Availability Auto-Reply (statis, V2 file 1) dan **bukan** Auto-Response Flow (decision tree, brief 2026-09-17) — keduanya tetap hidup berdampingan, precedence perlu diputuskan (OQ-06).
- Dua mode key provider LLM: **SatuInbox-managed key** (platform sediakan, usage di-meter ke tenant) dan **BYOK** (tenant pakai API key sendiri). Ini dimensi baru yang tidak ada di brief manapun sebelumnya — menyentuh security (key vault), financial (cost/margin), dan subscription tier.
- Scope: per company, semua channel aktif, fail-safe di jalur inbound (error AI tidak boleh memblokir pesan masuk).

---

## 1. Request Snapshot

**Request Summary:**
SatuInbox menyediakan auto chat response 24/7 berbasis AI — setiap inbound customer message (sesuai konfigurasi trigger) dijawab otomatis oleh AI agent, dengan eskalasi ke human agent saat diperlukan. Tenant memilih sumber key model LLM: menggunakan key milik SatuInbox (managed) atau bring your own key (BYOK, API key provider milik tenant sendiri).

**Business Problem:**
Customer mengharapkan respons kapan saja (24/7), sementara agent manusia terbatas jam operasional dan kapasitasnya. Auto-reply statis yang direncanakan (Availability Auto-Reply) hanya mengakui pesan, tidak menjawab pertanyaan customer. Tanpa AI auto response: (1) pertanyaan di luar jam menumpuk sampai shift berikutnya, (2) agent membuang waktu untuk repeat inquiry yang bisa dijawab otomatis, (3) kompetitor (Mekari Qontak dkk — AI chatbot sudah jadi fitur paket) menawarkan hal ini sebagai standar. Dua opsi key menyelesaikan dua segmen pasar berbeda: tenant yang mau zero-config (managed key) dan tenant yang sudah punya akun LLM provider sendiri serta mau kontrol biaya langsung ke provider (BYOK).

**Target User / Role / Stakeholder:**
- **Admin/Supervisor:** mengkonfigurasi AI auto response (mode key, persona, guardrail, escalation rules) di Settings
- **Customer:** menerima jawaban AI 24/7, bisa minta eskalasi ke human
- **Agent:** menerima eskalasi dari AI dengan context percakapan, bisa takeover
- **PM (Dany Christian):** owner fitur
- **Engineering Lead (Naftal Yunior):** arsitektur BE (ai-service baru + integrasi inbound pipeline)
- **Finance/Operations:** exposure biaya LLM untuk mode managed key

**Expected Outcome:**
Customer mendapat jawaban substantif (bukan sekadar acknowledgement) 24/7. Repeat inquiry terjawab tanpa agent. Eskalasi ke human berjalan mulus dengan context lengkap. Tenant bebas memilih model key economics: flat/managed (SatuInbox tanggung provider, usage di-meter) atau BYOK (tenant tanggung provider sendiri).

**Urgency / Why Now:**
WP #4453 sudah masuk roadmap prod-2.9.0 (dibuat 2026-10-13, oleh PM sendiri) dengan catatan eksplisit "Feature besar; butuh PRD, guard, SLA/escalation design" — brief ini adalah prasyarat PRD tersebut. Demand level: **L4** (revenue/retention: AI response = fitur kompetitif utama di segmen CS platform; skema BYOK membuka segmen tenant yang cost-conscious). Competitor benchmark: Mekari Qontak (AI chatbot di paket Service Suite Plus/Ultimate), Chatwoot (AI features), Freshdesk (Freddy AI).

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `NEW_CAPABILITY` |
| Primary Domain | `Cross-domain` (Conversation + WhatsApp Web/Widget channel + Ticket context + Auth/Subscription) |
| Request Shape | Add |
| Initial Complexity Signal | **Critical** |
| Needs Split? | Yes — fase: (1) core AI response + key management, (2) grounding/KB + metering/billing, (3) analytics + ticket-context AI |

### Classification Rationale
- Fitur baru fundamental: LLM interception di jalur inbound, tidak ada PRD existing yang bisa di-extend.
- Dua sub-kapabilitas dengan risk profile berbeda: (a) AI response engine + guardrail + eskalasi (product behavior), (b) key management BYOK + metering managed key (security + financial). Keduanya satu feature tapi delivery boleh ber-fase.
- Menyentuh jalur paling kritis (inbound processing), SLA metrics, assignment/queue, subscription/billing, dan menyimpan rahasia tenant (API key) — cross-domain + security-sensitive → governed lane.
- Demand screen (per `core/change-management.md`): **L4** — roadmap commitment WP #4453 + competitive parity + revenue feature. Bukan L0-L2; boleh lanjut ke classification normal.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | `PRD/Conversationv2/PRD Ticket - Availability Auto-Reply with Conversation and Ticket Templates.md` (V2 file 1) — **berbeda fitur** (statis, conditional trigger, "AI-generated reply content" eksplisit OUT OF SCOPE di PRD itu) |
| PRD status | Auto-Reply existing = undeveloped. AI Auto Response = **tidak ada PRD sama sekali** |
| PRD treatment candidate | **New PRD** — "AI Auto Response (24/7)" — mereuse kontrak dari V2 file 1 (SatuInbox Bot sender, SLA exclusion FR-048, frequency limit, timeline audit) sebagai foundation |
| Roadmap anchor | OP WP #4453 `chat bot auto response (AI agent + eskalasi human)` — Feature, status New, version prod-2.9.0, description: "Feature besar; butuh PRD, guard, SLA/escalation design" |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| FE | Not found | Tidak ada UI AI/bot response di codebase FE |
| BE | Not found | Tidak ada `ai-service`/LLM gateway di `apps/` BE (37 service: conversation, ticket, whatsapp, channel, dst — nol modul LLM) |
| Runtime / Current Behavior | Tidak ada auto response aktif | Inbound message langsung ke agent queue tanpa bot/AI intercept |

### 3.3 Related Sources
- `Memory/global-memory.md`: Auto-reply = fitur belum diimplementasi; SLA bot-exclusion (FR-048) sudah didefinisikan di PRD V2 file 1 dan bisa di-reuse.
- `Assessments/conversation/auto-response-flow/auto-response-flow-change-intake-brief.md` (2026-09-17): interactive decision-tree bot — fitur tetangga, perlu precedence rules (OQ-06).
- `Assessments/conversation/conversation-snooze/conversation-snooze-qa-assessment.md` OQ-05: definisi event wake snooze harus exclude bot/auto-reply — AI reply juga wajib di-exclude.
- `Assessments/reference/roadmap-milestone-categories.md` kategori `ai`: t23/OP 4453 (fitur ini), t24/OP 2910 (conversation AI summary — saudara, bisa berbagi ai-service).
- `Memory/reference-index.md`: belum ada reference analysis untuk fitur ini.
- Subscription spec (Brief v1.2, 2026-11-19): tiers Basic/Pro/Business (+Enterprise Custom) — AI Auto Response kemungkinan tier-gated / add-on (OQ-03).

---

## 4. Scope Boundary

### 4.1 In Scope (usulan, menunggu lock PM di PRD)
- **AI Response Engine:** LLM-generated reply untuk inbound customer message, per-company toggle, 24/7 (independen dari office hours).
- **Key Mode:** pilihan per company — `managed` (SatuInbox key) atau `byok` (API key tenant). Satu provider-abstraction layer untuk keduanya.
- **Managed key:** credential platform disimpan di vault, usage (token) di-meter per tenant, quota/cap sederhana mencegah cost overrun.
- **BYOK:** CRUD API key tenant (tersimpan ter-encrypt, masked di UI, test-validasi, rotasi/replace), provider adapter (OpenAI, Anthropic, Gemini, OpenAI-compatible endpoint).
- **Escalation ke human:** trigger eskalasi (customer minta agent, keyword, confidence rendah) → conversation masuk queue dengan context AI → assignment rules existing berlaku.
- **Human takeover:** agent reply menghentikan AI untuk conversation itu; bot state per conversation (active/ended).
- **Guardrail minimum:** system prompt persona per tenant, max turns per conversation, output moderation dasar, tidak menjawab di closed room, tidak membangunkan snoozed conversation, prompt-injection hardening.
- **SLA & metrics exclusion:** pesan AI tidak dihitung FRT/ART/TTC/RLT/agent performance (reuse FR-048 V2 file 1).
- **Timeline/audit:** setiap event AI (reply, skip, escalate, error) tercatat di conversation timeline + internal log.
- **Fail-safe inbound:** error AI tidak pernah memblokir/men-drop inbound message — bypass ke queue normal.

### 4.2 Out of Scope (Fase 2+)
- Knowledge base grounding (upload dokumen/FAQ tenant, RAG) — Fase 2 (OQ-02 menentukan apakah perlu dimajukan).
- Billing integration penuh (credit purchase, overage billing otomatis) — Fase 2; MVP = quota manual/cap.
- Analytics dashboard AI (resolution rate, escalation rate, cost per conversation) — Fase 2.
- AI untuk ticket room / ticket-context reply — Fase 3 (MVP = conversation only, OQ-09).
- Voice AI, AI summary (WP #2910 terpisah), multi-language tone tuning, per-segment persona.
- Decision-tree flow builder (fitur terpisah, brief 2026-09-17).

### 4.3 Protected Existing Behavior
- **Inbound processing pipeline** — AI hook harus non-blocking dan fail-safe (error AI → pesan tetap masuk queue normal). Ini jalur kritis semua channel.
- **SLA metrics integrity** — pesan AI/bot tidak boleh masuk hitungan FRT/ART/TTC/RLT (FR-048). Juga: AI reply bukan "first agent reply" (T3).
- **Assignment flow** — pull, round robin, manual assign tetap berjalan setelah eskalasi AI → human.
- **Closed room immutable** — AI tidak boleh mengirim pesan di conversation `closed`.
- **Snooze semantics** — AI reply tidak boleh memicu auto-unsnooze (cross-ref OQ-05 conversation-snooze).
- **Availability Auto-Reply (V2 file 1) & Auto-Response Flow (brief 2026-09-17)** — coexist, precedence eksplisit (OQ-06), tidak boleh double-reply.
- **RBAC** — pengaturan AI auto response + key management hanya Admin/authorized Supervisor.
- **Chat list behavior** — sorting/filtering/status tidak terpengaruh bot state.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | **Yes** | Conversation state bertambah: bot state (active/ended), turn counter, escalation flag. Message metadata: sender=bot/AI. |
| RBAC / visibility / assignment | **Yes** | Eskalasi AI → conversation masuk queue (assignment rules). Key management = Admin-only surface baru. |
| API / webhook / socket / queue / cron | **Yes** | Inbound pipeline intercept baru; `ai-service` baru (NestJS + gRPC/RabbitMQ); socket event untuk bot activity; usage metering pipeline. |
| SLA / reporting / export | **Yes** | Wajib exclude AI reply dari semua metric (FR-048). Reporting AI usage (token/cost) = surface baru. |
| Migration / rollback / feature flag | **Yes** | Feature flag per company wajib (flag mati = behavior persis seperti hari ini). BYOK key data = secret baru di storage. |
| Existing regression scope | **Yes** | Inbound processing semua channel, assignment, SLA calculation, chat list, snooze, auto-reply precedence. |
| Security / secret management | **Yes** | Menyimpan API key tenant (BYOK) = attack surface baru. Encrypt at rest, masking, audit, no-log. |
| Financial / cost | **Yes** | Mode managed key = COGS LLM di atas SatuInbox. Quota/cap wajib sebelum GA. Billing model = OQ-03. |

### Early Blast-Radius Notes
- **Inbound pipeline** = jalur paling kritis (sama seperti brief auto-response-flow). Bug di AI hook tanpa fail-safe bisa memblokir SEMUA inbound semua channel. Fail-safe async + circuit breaker wajib.
- **SLA** = risiko kedua. Satu AI reply yang terhitung sebagai agent reply merusak seluruh FRT/RLT/TTC tenant.
- **Cost (managed key)** = risiko ketiga (baru, tidak ada di fitur sebelumnya). Tenant dengan volume tinggi tanpa quota bisa menghabiskan budget API key platform. Hard cap + alert wajib sebelum GA.
- **Secret leakage (BYOK)** = risiko keempat. Key tenant yang bocor ke log/error message = insiden keamanan.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_NEW_PRD` |
| Recommended Next Rules | `Rules/core/requirements.md` (PRD writing — Full mode), `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | PRD baru "AI Auto Response (24/7)" + Assessment Report (`ai-auto-response-qa-assessment.md`) |
| Can Proceed to PRD? | **Yes** — setelah blocking questions OQ-01..OQ-03 dijawab (sisanya bisa jalan paralel dengan default yang direkomendasikan) |

### Routing Rationale
- Tidak ada PRD existing yang bisa di-patch/revive. PRD V2 file 1 (Availability Auto-Reply) = fitur berbeda yang eksplisit mengecualikan "AI-generated reply content" — jadi AI Auto Response adalah PRD sendiri yang **mereuse kontrak** (bot sender, SLA exclusion, frequency limit, timeline audit) dari V2 file 1.
- Cross-domain + security-sensitive + financial exposure → governed lane, PRD mode **Full** (bukan Lite/Patch).
- Prasyarat WP #4453 ("butuh PRD, guard, SLA/escalation design") dipenuhi oleh artefak di folder ini: brief (ini) + Assessment Report (plan & analisa) → PRD.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | **Trigger semantics "24/7":** apakah AI selalu menjawab lebih dulu (AI-first, human takeover saat agent reply/minta agent), atau AI hanya saat "tidak ada agent available / di luar jam" (seperti trigger Auto-Reply)? | Menentukan seluruh interaction model, eskalasi, dan interaksi dengan office hours. AI-first = perubahan fundamental jalur inbound. Conditional = lebih konservatif. | **Yes** | PM |
| OQ-02 | **Grounding:** AI menjawab dari mana — general LLM knowledge (risiko halusinasi), knowledge base tenant (FAQ/dokumen — perlu pipeline RAG), atau instruksi sistem terbatas + eskalasi jika tidak yakin? | Menentukan guardrail design, scope jawaban, dan apakah KB/RAG masuk MVP (perkiraan effort naik 30-50% jika ya). | **Yes** | PM + Eng |
| OQ-03 | **Monetisasi managed key:** included quota per tier (Basic/Pro/Business), credit-based, atau MUV-based? Apakah BYOK = feature fee flat / tier gate saja? | Menentukan metering & billing surface. Tanpa keputusan ini, managed key hanya boleh rilis dengan quota manual. | **Yes** | PM |
| OQ-04 | Provider LLM mana yang didukung di MVP? (rekomendasi: OpenAI + OpenAI-compatible endpoint dulu; Anthropic/Gemini fase 2) | Effort adapter per provider. OpenAI-compatible endpoint memberi fleksibilitas maksimal dengan 1 adapter. | No (ada rekomendasi) | Eng |
| OQ-05 | Aturan eskalasi: keyword ("bicara dengan agent"), confidence threshold, max turns, atau tombol eksplisit di semua channel? | Menentukan UX eskalasi per channel (WA vs widget beda capability). | No (default: keyword + max turns + tombol di widget) | PM |
| OQ-06 | **Precedence** dengan Availability Auto-Reply (V2 file 1) dan Auto-Response Flow (brief 2026-09-17): mutually exclusive (satu mode aktif per company) atau chained (AI → fallback statis)? | Mencegah double-reply dan konflik trigger. Rekomendasi: single "Auto Response Mode" selector per company (off/static/flow/ai) + fallback statis saat AI error. | **Yes** (blocking untuk PRD cross-reference) | PM |
| OQ-07 | PII/compliance: pesan customer dikirim ke provider LLM pihak ketiga — perlu consent/tenant opt-in, DPA provider, region processing? | Compliance posture SatuInbox (SaaS multi-tenant). Minimal: data-minimization (jangan kirim PII tidak perlu ke LLM) + catatan DPA di PRD. | No (default: minimisasi + admin acknowledgment) | PM + Legal |
| OQ-08 | Persona bot: "SatuInbox Bot" (konsisten dgn Auto-Reply PRD) atau nama bot custom per tenant? | Konsistensi brand + kepercayaan customer. | No (default: SatuInbox Bot + custom name opsional fase 2) | PM |
| OQ-09 | Scope conversation-only atau termasuk ticket room di MVP? | Effort + dual-context resolution (reuse pola FR-024..FR-030). | No (default: conversation-only MVP) | PM |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Dany Christian | Scope lock, OQ-01..OQ-03, OQ-06 | **Pending** | Brief draft — perlu PM decision sebelum PRD Full |
| Engineering Lead / Naftal Yunior | Arsitektur ai-service + key vault + fail-safe inbound | **Pending** | Sanity check: provider abstraction, secret storage, circuit breaker |
| Finance / Operations | Exposure managed key + quota model (OQ-03) | **Pending** | Tidak ada pemilik budget LLM yang teridentifikasi — perlu penunjukan |
| Stakeholder / Business User | Business intent confirmation | Pending | Tidak ada stakeholder eksternal teridentifikasi |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD AI Auto Response | `PRD/Conversationv2/` (baru) | source scope, change class, current-state baseline, protected behavior, kontrak reuse dari V2 file 1 |
| Assessment Report (plan & analisa) | `Assessments/conversation/ai-auto-response/ai-auto-response-qa-assessment.md` | source scope, protected behavior, impact flags, blast radius |
| QA Pre-Implementation Review | `Test/` | source scope, impact flags, protected behavior |
| QA Post-Implementation Validation | `Test/` | validate against original scoped intent (fail-safe, SLA exclusion, key security) |
| Automation Mapping / Test Spec | `Test/` | traceability + non-scope guard |
| OP WP #4453 | OpenProject | description/estimasi PRD + fase; referensi brief ini |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-24 | Initial brief created | Dany Christian |
