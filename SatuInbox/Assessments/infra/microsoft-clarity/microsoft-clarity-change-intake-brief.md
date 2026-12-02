# Change Intake Brief: Implementasi Microsoft Clarity (Session Replay + Heatmap) di SatuInbox

> **Artifact Type:** Change Intake Brief (Phase 0)
> **Source Request / BRD:** Permintaan user 2026-12-01 — "microsoft clarity jika di implement ke satuinbox" (mode: analisis kelayakan + risiko; surface: semua permukaan yang masuk akal)
> **Artifact Path:** `Assessments/infra/microsoft-clarity/microsoft-clarity-change-intake-brief.md`
> **Version:** `v1.0`
> **Previous Version:** `none`
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/profiles/satuinbox.yml`
> **Supporting Context:** `Assessments/infra/microsoft-clarity/microsoft-clarity-implementation-assessment.md` (v1.0 — code-verified + vendor-verified)
> **Tanggal Intake:** 2026-12-01
> **Status:** Awaiting product decision (OQ-P1…OQ-P4)

---

## 0. Ringkasan Update Brief
- Initial version. Request: mengevaluasi pemasangan Microsoft Clarity (free behavioral analytics: session replay, heatmap, insight) di SatuInbox.
- Tidak ada PRD existing untuk observability perilaku produk di FE.
- **Demand screen:** L1 — satu permintaan, tanpa bukti blocker workflow. Sesuai `change-management.md`, L1 = "record, do not prioritize" **kecuali** user menaikkan sendiri. Brief ini dicatat sebagai keputusan terbuka, bukan tiket prioritas tinggi.
- Scope sengaja dipersempit: analisis saja. Tidak ada kode FE/BE yang diubah pada intake ini.

---

## 1. Request Snapshot

**Request Summary:** Pasang Microsoft Clarity pada FE SatuInbox untuk memahami perilaku agent/admin (heatmap + session replay) sebagai dasar perbaikan UX.

**Business Problem:** Perbaikan UX saat ini bersandar pada laporan agen ("tombolnya susah dicari") tanpa data perilaku. Tidak ada alat yang menunjukkan di mana agen berhenti, mengulang klik, atau gagal menyelesaikan alur.

**Target User / Role / Stakeholder:**
- Produk/analis (konsumen data Clarity).
- Engineering (pemilik implementasi & kill switch).
- **Agent CS & admin tenant** (subjek rekaman).
- **Konsumen akhir tenant** (PII-nya yang muncul di layar chat).
- Legal/kepatuhan.

**Expected Outcome:** Data perilaku yang menjawab pertanyaan desain spesifik, tanpa memindahkan isi percakapan pelanggan ke pihak ketiga.

**Urgency / Why Now:** Tidak ada urgensi. Alat gratis; biaya pemasangan rendah; risiko privacy tinggi bila terburu-buru.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `ADDITIVE_CHANGE` (instrumentasi eksternal) |
| Primary Domain | `Cross-domain` (semua layar FE) — bukan domain Conversation/Ticket/Broadcast |
| Request Shape | Change (infrastruktur observability FE) |
| Initial Complexity Signal | Medium (implementasi) / **High** (risiko privacy & kepatuhan) |
| Needs Split? | **Ya** — pisahkan "Clarity di app agent/admin" dari "Clarity di widget publik & halaman token" |

### Classification Rationale
- Menambah dependency pihak ketiga + cookie non-essential + aliran data keluar. Tidak mengubah perilaku produk, tetapi berpotensi mengekspos data pelanggan (shared entity: Conversation, Contact).
- Lane = **governed**: menyentuh data pelanggan lintas tenant + pihak ketiga + kepatuhan. Phase 0 + Gate A non-bypassable.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | Tidak ada PRD untuk analytics/behavioral tracking FE |
| PRD status | Not found |
| PRD treatment candidate | New PRD (`PRD/Infra/`) bila proceed |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| `apps/omnichannel` (agent/admin) | **GA4 aktif** (`G-1NK3HXP2EC`) di root layout; **tidak ada** consent banner | `app/[locale]/layout.tsx:64-66`, `components/molecules/GoogleAnalytics.tsx:14` |
| `apps/widget` (widget livechat) | Tidak ada analytics apa pun | `apps/widget/app/[locale]/layout.tsx` |
| Halaman publik token | Di dalam `apps/omnichannel` (`/t/[token]`, `/csat/[token]`), ikut root layout → ikut GA4 | `find app -name page.tsx` |
| CSP | Belum aktif; `SECURITY_HEADERS` (`default-src 'self'`) = konstanta mati; BE hanya `helmet()` default | `libs/security/.../security.constants.ts:90`, `apps/api-gateway/src/main.ts:54` |
| BE | Tidak ada kaitan Clarity | grep `clarity` di BE = 0 |

**Temuan penting:** Titik pemasangan yang paling natural (root layout) **juga** mencakup halaman publik berbasis token — route yang justru harus dikecualikan. Pola ini wajib diperbaiki saat implementasi (lihat C-20).

### 3.3 Related Sources
- `Assessments/infra/microsoft-clarity/microsoft-clarity-implementation-assessment.md` — assessment lengkap (C-01…C-22)
- `Rules/profiles/satuinbox.yml` (owners, non-bypassable controls)
- Dokumentasi Microsoft Clarity (setup, masking, cookies, consent, data retention) — dicapture 2026-12-01

---

## 4. Scope Boundary

### 4.1 In Scope
- Evaluasi & desain pemasangan Clarity di `apps/omnichannel`.
- Analisis privacy data (PII, cookie, retensi, region).
- Desain masking + consent + kill switch.
- Identifikasi surface yang harus dikecualikan.

### 4.2 Explicit Non-Goals (v1)
- **Tidak** memasang Clarity di `apps/widget` (pengunjung milik tenant).
- **Tidak** memasang di `/t/{token}` dan `/csat/{token}` (token = kredensial).
- **Tidak** membuat dashboard internal dari Clarity Data API (limit 10 req/hari, 1000 baris).
- **Tidak** mengganti GA4 atau menambah alat analitik lain.
- **Tidak** membuat banner consent lintas-tool penuh (diputuskan sebagai OQ terpisah).

### 4.3 Protected Existing Behavior
- **Zero perf impact** pada halaman conversation (socket streaming) — user zero-tolerance.
- Isi percakapan pelanggan tidak boleh keluar dari boundary SatuInbox tanpa keputusan eksplisit.
- Token transcript/CSAT (kapabilitas akses) tidak boleh dikirim ke pihak ketiga dalam bentuk mentah.
- GA4 existing tetap berfungsi tanpa perubahan konfigurasi.
- Widget embed tenant tidak boleh tersentuh sama sekali.

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | Yes | Conversation (isi pesan), Contact (nomor telepon), Payment (nominal) |
| RBAC / visibility / assignment | No | Clarity tidak mengubah otorisasi |
| API / webhook / socket / queue | No | Tidak ada perubahan kontrak; hanya request keluar ke `clarity.ms/collect` |
| SLA / reporting / export | No | — |
| Migration / rollback / feature flag | Yes | Wajib env flag + kill switch + runbook |
| Existing regression scope | Yes | Login, conversation room, settings/billing, transcript publik |

### Early Blast-Radius Notes
- Blast radius terbesar bukan teknis, tapi **kontraktual**: SatuInbox adalah data processor untuk pelanggan tenant. Memindahkan isi percakapan ke akun Clarity Microsoft membutuhkan dasar yang bisa dipertahankan (bukan sekadar "toolnya gratis").
- Clarity beroperasi sebagai **data controller**, bukan processor — ini mengubah analisis DPA.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `ROUTE_NEW_PRD` (setelah keputusan produk) / `HOLD` bila legal menolak |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | PRD baru (`PRD/Infra/prd-microsoft-clarity.md`) + QA pre-implementation review |
| Can Proceed to PRD? | **Belum** — tunggu OQ-P1…OQ-P4 + telaah legal (U-01/U-02/U-04) |

### Routing Rationale
- Tidak ada PRD existing; topik baru (observability FE). Assessment sudah tersedia (code-verified). PRD baru hanya bernilai setelah cakupan surface dikunci.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-P1 | Cakupan v1: omnichannel saja, atau termasuk widget? | Widget = pengunjung milik tenant; risiko trust | Yes | PM |
| OQ-P2 | Conversation room: replay atau heatmap saja? | Menentukan boleh/tidaknya isi chat keluar | Yes | PM |
| OQ-P3 | Consent banner: dikerjakan sekarang (GA4+Clarity) atau tunda Clarity? | Baseline saat ini sudah memasang cookie tanpa disclosure | Yes | PM |
| OQ-P4 | 3–5 pertanyaan desain yang harus dijawab | Penentu nilai; tanpa ini hanya pengumpul data | Yes | PM |
| OQ-T1 | npm `@microsoft/clarity` vs `<Script>` manual | Konsistensi repo vs kelengkapan API | No | Eng Lead |
| OQ-T2 | Route deny-list final | `/t/*`, `/csat/*`, `/conversation/*`? | Yes | Eng Lead + PM |
| OQ-T3 | Kill switch: env flag atau runtime config | Kecepatan rollback | No | Eng Lead |
| OQ-T4 | Budget TBT delta | Zero-tolerance user | No | Eng Lead |
| U-01 | Region penyimpanan data akun Clarity | Kepatuhan/kontrak tenant | Yes | Legal/Eng |
| U-02 | Status data controller + DPA | Dasar pemrosesan | Yes | Legal |
| U-03 | Ada tenant yang melayani pengguna <18 tahun? | Clarity melarang target audiens <18 | No | PM/Sales |
| U-04 | Perubahan terms "research & development" | Mempengaruhi disclosure | Yes | Legal |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst (Dany Christian) | Surface lock + definisi sukses | Pending | OQ-P1…P4 |
| Eng Lead (Naftal Yunior) | Pemilihan mekanisme + deny-list + budget perf | Pending | OQ-T1…T4 |
| Legal / Kepatuhan | Dasar pemrosesan pihak ketiga | Pending | U-01/U-02/U-04 |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| Assessment Report | `Assessments/infra/microsoft-clarity/microsoft-clarity-implementation-assessment.md` | baseline current-state + scope boundary |
| PRD | `PRD/Infra/prd-microsoft-clarity.md` (belum dibuat) | scope, non-goals, protected behavior |
| QA Pre-Implementation | TBD | deny-list, canary test, perf budget |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-12-01 | Initial brief created (analysis-only intake) | Dany Christian |
