# Competitor Study — urfavcrm.com

> **Artifact Type:** Competitor Study (product analysis, decision-bearing reference)
> **Owner/Author:** Dany Christian
> **Tanggal:** 2026-11-26
> **Sources:** live extraction `https://urfavcrm.com/` + `https://urfavcrm.com/pricing` (2026-11-26); status fitur SatuInbox dari source-of-truth session (BE apps list, PRD V2, `Memory/global-memory.md`, PRD AI Auto Response DRAFT v0.1)
> **Tier:** 🔴 Direct (inbox + AI agent + pasar Indonesia) — overlap ~55-65% dengan SatuInbox
> **Status:** Final (studi awal — pricing 3/6-bulan tidak ter-extract, lihat §Sumber & Confidence)

---

## 1. Profil & Positioning

- **Produk:** urfavcrm.com — "The All-in-One Social CRM Platform". Tagline: **"Turn Conversations Into Revenue"**. Hook: *"Your competitor replied in 2 minutes. You replied in 2 days."* — positioning = kecepatan respon → revenue.
- **Kategori:** social media management + omnichannel inbox + CRM pipeline + AI assistant (hybrid CS/Sales).
- **Segmen (6):** B2B Sales & SDRs, Founders/Solopreneurs, Agencies & Marketers, Influencers/Creators, Customer Support, High-Ticket Consultants — **lebih lebar dari SatuInbox** (kita CS-centric; mereka sales+CS).
- **Pasar:** Indonesia + SG — currency toggle **SGD/IDR**, sales via WhatsApp `wa.me/6285189991741` (nomor +62). **Pesaing langsung di pasar yang sama.**
- **Kanal live:** Messenger, WhatsApp, Instagram, Threads, Telegram, Webchat, TikTok. **Coming soon:** YouTube, Google, X, LinkedIn, Email.

## 2. Fitur Inti (dari homepage + pricing page)

| Klaster | Isi |
|---|---|
| Unified Inbox | Semua kanal dalam 1 tempat; assign ke teammate / team / **AI agent**; reply templates |
| Lead Generation | Capture inquiry dari social channels; filter/organize otomatis; pass qualified lead ke tim |
| Pipeline & CRM | Deal Kanban; automated follow-up ke kontak yang diam; customer profile + history |
| **AI Assistant** | "Answer common questions instantly, **24/7**"; "**Train the AI on your brand's unique tone**"; "**Hands off complex questions to your human team**" |
| Content Scheduling | Visual calendar; publish multi-platform; cek limit platform sebelum publish |
| Reports & Analytics | Followers/reach/messages; response time & volume; breakdown per channel & teammate |
| Moderation (detail) | Keyword rules untuk komentar FB/IG (auto reply/like/delete/kirim DM); IG DM; WA/Telegram/webchat dalam satu queue |
| Collaboration | Team collision detection (cegah 2 agent balas bareng) |
| Multi-tenancy | "Multi-tenant workspace switching" (untuk agency multi-brand) |
| UI demo | Tombol "**Suggest reply**" pada thread — AI agent-in-the-loop suggestion, bukan hanya auto-reply |

**Cara AI mereka di-position (FAQ pricing):** "How does the AI Agent handoff work?" — handoff AI→human adalah selling point utama, bukan fitur sekunder.

## 3. Pricing (live extraction 2026-11-26)

| Plan | Harga (12 bln) | Channels | Seats | Catatan |
|---|---|---|---|---|
| Starter | S$156/thn (≈ S$13/bln) | 5 | 3 | **30-day free trial, no CC** |
| Professional | S$300/thn (≈ S$25/bln) | 10 | 5 | "Most Popular" |
| Agency | S$1.188/thn (≈ S$99/bln) | 30 | 10 | Multi-brand |
| Enterprise | Custom | Custom | Custom | Dedicated account manager |
| Custom calculator | channels × seats × durasi (3/6/12 bln), diskon 10% untuk 3 bln | | | Contoh: 10ch/10seat/3bln = S$138/bln |

**Model monetisasi:** per **channel + seat + durasi** — **bukan usage-based**. Paling penting untuk OQ-03 kita: **"24/7 AI agents with human handoff" tercantum sebagai STANDARD FEATURE di semua plan** — AI tidak dijual sebagai add-on terpisah dan tidak ada metering token yang terlihat di pricing page. [unverified: apakah ada fair-use cap tersembunyi]

## 4. Feature Matrix vs SatuInbox

Status SatuInbox diverifikasi dari source-of-truth (BE apps list, PRD V2, PRD AI Auto Response DRAFT):

| Kemampuan | SatuInbox | urfavcrm | Catatan arsitektur |
|---|---|---|---|
| WhatsApp | ✅ (WA Web hybrid + WA API) | ✅ | Kita punya jalur unofficial+official; mereka tidak menunjukkan hybrid |
| Instagram / Messenger | ✅ | ✅ | |
| Telegram / TikTok / Threads | ❌ (tidak ada di BE apps) | ✅ | Gap kanal social-first |
| Webchat/Widget | ✅ | ✅ | |
| Email | ⚠️ (app `email` ada) | 🔜 coming soon | Kita lebih dulu |
| Ticketing | ✅ (ticket-service, Ticket V2) | ❌ tidak terlihat | **Advantage kita** |
| SLA engine (FRT/RLT/TTC) | ✅ (PRD SLA + engine) | ❌ tidak terlihat (hanya "response times" analytics) | **Advantage kita** |
| Broadcast + anti-spam plan | ✅ (broadcast-service; anti-spam di roadmap) | ❌ tidak terlihat | Advantage |
| AI auto response 24/7 | 🔜 WP #4453, PRD DRAFT v0.1 | ✅ (standard, semua tier) | Mereka sudah jual; kita masih pre-dev |
| AI human handoff | 🔜 (di PRD draft — FR-041..046) | ✅ (selling point utama) | Konvergen |
| AI brand/tone training | 🔜 (persona di PRD draft FR-032) | ✅ ("train on brand's tone") | Mereka lebih dalam |
| AI suggested reply (agent-in-loop) | ❌ tidak direncanakan | ✅ (tombol "Suggest reply") | Gap — varian murah dari auto-response |
| Knowledge grounding (docs) | 🔜 Fase 2 plan (turn sebelumnya) | ⚠️ tidak eksplisit ("common questions") | Peluang diferensiasi kita (BYOK+sitasi) |
| Assignment ke AI agent | ⚠️ model kita = bot intercept + bot state | ✅ (AI = assignee di inbox) | **Model arsitektur beda** — AI-as-assignee lebih sederhana secara state |
| CRM pipeline / deals | ⚠️ (sales-service + roadmap/prototipe) | ✅ (Kanban deals, auto follow-up) | Mereka lebih matang |
| Content scheduling | ❌ | ✅ | Gap |
| Moderation keyword rules (komentar) | ❌ (Auto-Response Flow ≠ comment moderation) | ✅ | Gap |
| Collision detection | ⚠️ (multi-handler sync ada, collision UX tidak) | ✅ | Gap UX |
| Analytics | ✅ (analytics-service) | ✅ | |
| Multi-tenant workspace | ✅ | ✅ (workspace switching) | Nama sama, arsitektur beda — jangan asumsikan ekuivalen |
| Free trial | ❌ (manual approval, no trial — audit AUTH) | ✅ (30 hari, no CC) | **Gap onboarding** |
| Pricing model | Subscription tier (Basic/Pro/Business) + MUV | Channel+seat+duration | Model beda |

## 5. Positioning Map

```
        Lebih dalam CS/Ticketing/SLA
                    ▲
                    │   ★ SatuInbox
                    │      (WA hybrid, SLA, ticket,
                    │       broadcast, AI+BYOK rencana)
                    │
 Social-first ◄─────┼─────────────► CRM/Sales-first
                    │
                    │        urfavcrm ★
                    │        (social moderation, deals,
                    │         scheduling, AI standard)
                    ▼
        Lebih luas channel social + sales tooling
```

## 6. Gap Analysis

**Keunggulan unik SatuInbox (sulit ditiru cepat):**
1. Ticketing + SLA engine lengkap (FRT/RLT/TTC) — mereka hanya punya response-time analytics.
2. WA hybrid (unofficial Web + official API) — fleksibilitas untuk pasar ID.
3. Broadcast + rencana anti-spam (humanization/warming).
4. Rencana AI dengan **dual key mode (managed/BYOK)** — mereka tidak menunjukkan BYOK; ini bisa jadi diferensiasi untuk segmen cost-conscious.

**Gap yang harus ditutup (competitive necessity):**
1. **AI 24/7 + human handoff sudah jadi standar pasar** (dijual di semua tier mereka) — WP #4453 jangan terlalu lama di draft. Timing risk nyata.
2. **Free trial 30 hari no-CC** vs onboarding SatuInbox (approval manual) — friction gap besar di top-of-funnel.
3. AI suggested reply (agent-in-the-loop) — jalur adopsi AI yang lebih murah/aman, bisa jadi fallback tier bawah.

**Gap nice-to-have:** content scheduling, comment moderation keyword rules, collision detection, CRM deals maturity, kanal TikTok/Threads/Telegram.

**Pelajaran untuk keputusan feature kita (AI Auto Response):**
- **A-01 (AI-first 24/7 + handoff) tervalidasi** — kompetitor langsung memposisikan persis model itu sebagai standard.
- **OQ-03 (monetisasi managed key):** mereka mem-bundle AI di semua tier tanpa metering terlihat (channel+seat pricing). Opsi untuk kita: (a) ikut bundle per tier dengan cap, atau (b) metered/credit dengan alasan transparansi + BYOK. Jangan metered tanpa komunikasi nilai jelas — pasar sudah terbiasa "AI included".
- **OQ-02e (grounding lebih awal):** "Train AI on brand's tone" mereka sudah ada — grounding/knowledge (docs URL + PDF kita, dengan sitasi) bisa jadi lompatan diferensiasi, bukan sekadar parity.
- **"AI sebagai assignee"** (model mereka) vs **"bot intercept + bot state"** (model PRD kita) — perlu diuji di Gate A: model assignee lebih sederhana untuk UI inbox, model bot state lebih eksplisit untuk SLA exclusion. Minimal catat sebagai alternatif desain.

## 7. Sumber & Confidence

| Data | Sumber | Confidence |
|---|---|---|
| Positioning, segmen, kanal, fitur homepage | live extract urfavcrm.com (2026-11-26) | Tinggi |
| Pricing 4 tier + custom calculator + standard features | live extract /pricing (2026-11-26) | Tinggi |
| Harga 3/6 bulan, harga IDR, fair-use cap AI | toggle JS, tidak ter-extract | **Tidak diketahui** — [not extracted] |
| "Suggest reply" & collision detection | homepage UI copy/section | Sedang (marketing copy, bukan dokumentasi) |
| Status fitur SatuInbox | BE apps list + PRD V2 + memory + PRD AI Auto Response DRAFT (session 2026-11-24..26) | Tinggi |
