# Summary — Competitor Release Scan (Qontak/Qiscus/Barantum)

> **Date:** 2026-10-20 · **Analyst:** Dany Christian

## Scope
User kirim 7 rilis kompetitor (Sep–Okt 2026), minta analisa + review per poin, research semua, dan "jika SatuInbox mengarah ke sana, apa yang perlu disiapkan".

## Classification
Competitive intelligence / discovery scan. Demand screen diterapkan (`change-management.md`) → mayoritas L0–L2, bukan trigger PRD. Tidak ada Phase 0 brief / PRD dibuat.

## Work done
- Load: task-router, global-memory, agent-init, analysis-and-risk, change-management, profil satuinbox.yml.
- Research/verify sumber primer: Qontak release note (7 endpoint, Rp21/email, kuota 4k/hari 10k/bln) ✅; Qiscus Helpdesk MCP (35 tools, 4 tier izin, OAuth per-user, audit) ✅; Qiscus Omnichannel v4.3.0 Handoff WA→Live Chat ✅; Qiscus Helpdesk v1.32.0 @mention follower+access+webhook ✅; Qiscus Shop MCP + Doku ✅. Barantum Lock Chat = release page 403 (proxy), pakai intake user — needs-validation.
- Cek state SatuInbox: Open API ada, Transcript email ada (bukan campaign), Ticket Room `@` mention ada (max 20) tanpa follower/grant/webhook, no MCP, no handoff, no lock chat.

## Output
`Assessments/competitor-analysis/2026-10-20-competitor-release-scan.md` (v1.0) — 7 poin + decision enum + "yang perlu disiapkan" per item.

## Decisions
- #5 @mention follower+access+webhook = **PROCEED_WITH_CAUTION**, demand L3, kandidat Phase 0 brief pertama (fondasi existing, gap sempit).
- #2 MCP Server = PROCEED_WITH_CAUTION → **spike dulu**, bukan PRD penuh. Diperkuat #6 (Shop MCP).
- #3 Lock Chat = HOLD, gabung desain Collaborator role.
- #1 Email Campaign API, #4 Handoff, #6/#7 Shop = HOLD/monitor (L0–L2, no demand).

## Next
Tunggu konfirmasi PM: adopsi arah MCP/AI? prioritas Collaborator role? demand email campaign nyata?

---

## Transcript

### Turn 1 — User
analisa dan review / jika perlu research semua nya / buat per poin agar bisa spesifik / jika satuinbox mengarah ke sana apa yang perlu di siapkan
[attachment: 7 rilis kompetitor — Qontak Email Campaign API; Qiscus Helpdesk MCP Server 35 tools; Barantum Setting Lock Chat; Qiscus Handoff WA→Live Chat v4.3.0; Qiscus @mention ticket; Qiscus Shop MCP v1.21.0; Qiscus Shop Doku v1.20.0]

### Turn 1 — Assistant
Load rules (task-router, global-memory, agent-init, analysis-and-risk, change-management, profil). Research 5 kompetitor (verify sumber primer; Barantum diblok proxy). Cek state SatuInbox (Open API/email/mention existing). Tulis Assessment Report per poin + decision enum + "yang perlu disiapkan". Buat summary + transkrip. Tidak draft PRD (demand screen L0–L3).
