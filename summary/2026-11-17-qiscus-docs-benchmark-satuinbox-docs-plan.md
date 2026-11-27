# 2026-11-17 — Benchmark Qiscus Omnichannel Docs → Plan Docs SatuInbox

## Objective
User ingin SatuInbox punya page dokumentasi seperti `documentation.qiscus.com/omnichannel-chat/introduction`. Pelajari dulu, lalu list + plan topik literasi yang bisa dijabarkan.

## Classification
Discovery / analisis benchmark (non-behavior-change → Phase 0 change intake belum perlu; baru relevan saat jadi PRD/feature "Docs page").

## Evidence
- Sitemap Qiscus: section `omnichannel-chat` = 54 halaman; outline heading tiap halaman dibaca (getting-started, settings, analytics per role, broadcast, maker-checker, handoff, dll).
- Inventaris SatuInbox: `Feature List/satuinbox-feature-list.md` (25 domain), `Memory/global-memory.md`, `Release notes/`.

## Decisions (PM, Turn 2)
1. Hosting bareng landing page, linked ke app & landing. 2. Bahasa ID + EN. 3. Audiens end user; Open API & webhook section terpisah. 4. Publik. 5. Fitur undeveloped = flag "Soon". 6. Pricing = pointer ke halaman Subscription.

## Changed artifacts
- NEW `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md` (v1.0 → v1.1: keputusan terkunci, section J Developer, flag Soon, pointer pricing)
- NEW `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-change-intake-brief.md` (v1.0, Phase 0, lane governed, class NEW_CAPABILITY, SPLIT_REQUEST)
- NEW `summary/2026-11-17-qiscus-docs-benchmark-satuinbox-docs-plan.md` (file ini)
- Memory/ TIDAK diubah.

## Evidence tambahan
- Repo landing page TIDAK ditemukan di workspace / Desktop. FE monorepo hanya `apps/omnichannel` + `apps/widget` (tidak ada app marketing/docs). → hosting belum bisa dikunci.
- Host app sedang pindah `v2`→`app` (OP #5502) → link docs→app wajib pakai base URL configurable.

## Open items (blocking di brief §7)
- OQ-01 stack/repo/hosting landing · OQ-02 subpath vs subdomain · OQ-03 target pointer Subscription (pricing publik vs Subscription in-app login).
- Non-blocking: OQ-04 owner konten/sinkron ID↔EN · OQ-05 batas publikasi Open API · OQ-06 status fitur 🟡 · OQ-07 wording "Soon".

## Next action
Jawab OQ-01..03 → brief ke Ready for PRD → PRD "Public Docs Site" → Fase 1 (sitemap ID/EN + template + glossary).

## Transcript

### Turn 1 — User
@url:`https://documentation.qiscus.com/omnichannel-chat/introduction`

satuinbox mau di buat page seperti in
cb pelajari dulu
lalu list dan plan apa saja yang bisa di jabarkan literasi nya

### Turn 1 — Assistant
Ringkasan hasil: Qiscus menyusun docs dengan pola Quick Start → Inbox → Channel (1 halaman/channel) → Settings → Analytics per-role → Broadcast → Webhook/API → Change Log, dengan template halaman baku (What/When/Before/Steps/FAQ/Limitations). Dari situ saya petakan ±55 halaman kandidat untuk SatuInbox di 9 grup (A–I), ditandai ✅/🟡/🔴 menurut kesiapan fitur, plus plan 6 fase dan 6 keputusan terbuka untuk PM. Detail lengkap di `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md`.

### Turn 2 — User
1 harus linked to app dan landing page. mungkin hosted bareng dengan landing page
2. kedua nya
3. end user, untuk open api dan webhook bisa di section terpisah
4. publik
5. undeveloped bisa di flag soon
6. ke halaaman subscription

### Turn 2 — Assistant
Mengunci 6 keputusan; membuat Change Intake Brief Phase 0 (governed, NEW_CAPABILITY, SPLIT_REQUEST, OQ-01..07); update plan v1.1 (section J Developer, flag Soon, pointer Subscription, i18n ID/EN, aturan quality + risiko baru). Temuan: repo landing page tidak ada di workspace → hosting belum bisa dikunci; host app pindah v2→app (#5502).

### Turn 3 — User
lanjutkan

### Turn 3 — Assistant
Membuat prototype docs site: `prototypes/2026-11-17-docs-site-satuinbox.html` (single-file, standalone file://, bahasa ID/EN toggle, sidebar 10 grup, flag Segera untuk fitur undeveloped, section Developer, pointer Subscription, bilah kontrol host app & target pricing untuk OQ-02/03). Verifikasi: parse tag, browser DOM (search sinonim, Soon page, app-host switch, pricing toggle, mobile menu, 0 error), screenshot desktop+mobile; perbaikan overflow mobile (tabel scroll, main min-width 0).
