# 2026-12-01 — Task Tambahan Roadmap SatuInbox: Klasifikasi Kandidat

## Status
Selesai (intake + klasifikasi). **Tidak ada task yang ditambahkan ke roadmap / DB.** Menunggu keputusan user untuk 3 hal struktural (lihat §5).

## Objective
User mengirim 5 task tambahan untuk SatuInbox:
1. microsoft clarity (sudah dianalisis lebih dulu — `summary/2026-12-01-microsoft-clarity-kelayakan-implementasi.md`)
2. satuinbox plugin
3. mcp satuinbox ("mungkin ada hubungannya dengan satuinbox plugin")
4. onboarding wizard
5. auto chat response CS SatuInbox — implementasi khusus landing page + company SatuInbox official

## Yang ditemukan (code/docs-verified)

| Task | Status existing | Ancor | Acceptance hilang |
|---|---|---|---|
| **Microsoft Clarity** | Greenfield. GA4 aktif di root layout, tanpa consent. | Assessment v1.0 selesai | 4 OQ produk + legal |
| **Satuinbox plugin** | **Ambiguitas terkunci** — dua konsep: (A) *plugin* pihak ketiga yang dipasang tenant ke inbox mereka (marketplace/add-on) vs (B) plugin/extension yang diinstal customer ke produk mereka sendiri (Slack-connector / browser extension / plugin ke sistem tenant). Repo tidak punya konsep (A) maupun (B). **Belum ada brief.** | Riset `shopee-channel-addon/2026-11-27-shopee-as-third-party-app-research.md` menyatakan eksplisit: *"gap SatuInbox bukan pada dokumen, tapi pada 'App' sebagai konsep"* | Definisi produk = blocking |
| **MCP SatuInbox** | Bukan greenfield total. Fondasi = Open API: `/open-api/*` (27 modul gateway), auth `x-api-key` → `ApiKeyAuthGuard` → `api_tokens` schema dengan `scopes`/`permissions`/`allowedIps`/`allowedOrigins`/`rateLimit`/`expiresAt`/`revoke*`/`lastUsed*`. Scan kompetitor 2026-10-20 sudah Menetapkan **PROCEED_WITH_CAUTION (spike)**. | `Assessments/competitor-analysis/2026-10-20-competitor-release-scan.md` §2 | Auth model (OAuth per-user vs per-tenant token), permission tiers, audit |
| **Onboarding wizard** | Sudah ada di roadmap (t18, UI/UX, P3, setting) **dan** tertulis di strategy requirement. Saat ini implementasi = *form onboarding company* (onboarding → waiting_approval → approved/rejected), **bukan** guided wizard pasca-approve. | `satuinbox_product_strategy_requirements.md:391-396` (quick guide muncul sekali, bisa diulang), `roadmap t18` | Pivot: form company vs guided setup guide |
| **Auto chat response (CS official)** | **Ada PRD**: `PRD/Conversationv2/PRD - AI Auto Response (24-7) with Managed and BYOK Model Keys.md` v0.1 DRAFT, WP #4453 (roadmap t23, Backlog). **Tapi premisnya beda** — PRD = AI auto-reply untuk *semua tenant, semua channel*. Request user = auto response untuk **landing page + company SatuInbox official** (first-party sales/pre-sales use case). | PRD v0.1 + roadmap t23 | Scope baru (landing page) belum ada di PRD mana pun |

## Insight kunci

1. **"Plugin" ≠ "MCP" — dua produk berbeda, bukan satu.** plugin = distribusi/integrasi; MCP = protokol tool-call untuk AI client. Bisa jadi plugin *membungkus* MCP (MCP server yang dijual sebagai plugin), tapi itulah keputusan desain, bukan asumsi.
2. **MCP bukan proyek baru dari nol.** `api_tokens` sudah mendukung scopes, permissions, IP/origin allowlist, rate limit, expiry, revoke, usage tracking — itu 80% dari "MCP auth + permission tier + audit" yang dibutuhkan. Yang belum: OAuth consent per-user, tier destructive confirmation, audit tool-call.
3. **Auto chat response official = jalur yang lebih sempit dan lebih cepat** dari PRD v0.1. Karena targetnya landing page + company official (bukan multi-tenant customer copy), tidak perlu BYOK/managed key architecture penuh, tidak perlu Railway metering, tidak perlu tenant toggle UI. Tetapi untuk tenant lain ia **tidak boleh** salah diinterpretasikan sebagai fitur produk umum.
4. **Onboarding wizard berpotensi jadi jebakan scope.** Roadmap review sudah menandai: *"onboarding untuk tenant baru atau admin settings?"* dan *"High impact tapi heavy UI/regression; lebih aman setelah simplicity settings."* Ini harus diputuskan dulu.
5. **Landing page SatuInbox tidak ada di repo FE yang saya periksa** — hanya `apps/omnichannel` + `apps/widget`. Basis kode (dan artefak integrasi widget di sana) perlu dipastikan sebelum task #5 dijadwalkan.

## Usulan urutan eksekusi (input untuk keputusan, bukan komitmen)

| Urut | Task | Kenapa di sini | Ukuran |
|---|---|---|---|
| 1 | **MCP SatuInbox — spike** | Fondasi ada, kompetitor jalan, desain auth sudah 80% | Spike 1–2 hari → brief |
| 2 | **Microsoft Clarity** | Analisis sudah jadi, biaya rendah, risiko terkonsentrasi pada keputusan consent | Implementasi 1–3 hari setelah OQ |
| 3 | **Auto chat response official (narrow)** | Ada PRD induk, tapi butuh fork keputusan scope | Brief + PRD delta |
| 4 | **Onboarding wizard** | Harus diputuskan: form/pivot/quick-guide | Brief |
| 5 | **SatuInbox plugin** | Definisi belum ada → tidak bisa dijadwalkan | Discovery dulu |

## Keputusan yang menunggu user (3, blocking)

| ID | Pertanyaan | Opsi | Mengapa blocking |
|---|---|---|---|
| **K-01** | Plugin SatuInbox = apa? | A: tenant install add-on/integration pihak ketiga ke inbox mereka (marketplace) · B: kode/plugin yang diinstal customer di produk mereka sendiri · C: plugin buat memperluas SatuInbox sendiri (marketplace internal, mis. Channel WA Multi-Library) | Menentukan wadah, billing, izin, dan siapa yang menjadi user |
| **K-02** | MCP disatukan dengan plugin atau terpisah? | A: MCP = produk tersendiri (API-first, seperti Qiscus Helpdesk MCP) · B: MCP = salah satu plugin di marketplace | Menentukan roadmap datar vs bertingkat |
| **K-03** | Add ke roadmap sekarang atau dokumentasi saja? | A: tambah task baru ke roadmap (DB `/api/dashboard/roadmap-state`, kategori existing) · B: dokumen brief dulu, roadmap belakangan | Saya **tidak** akan menulis ke DB tanpa persetujuan; Roadmap state DB = sumber kebenaran (`GET/PUT /api/dashboard/roadmap-state`) |

## Asumsi & catatan orkestrasi
- Intake ini memakai jalur *light* per `decision.md` risk-based depth: 5 item, semuanya masih pra-brief. Ini bukan assessment decision-bearing penuh — tetapi **ada** satu artifact proyek yang terdampak (roadmap). Karena itu tidak ada penulisan ke roadmap/DB.
- Rekomendasi taksonomi yang diusulkan: gunakan slug kategori yang **sudah ada** bila task diterima (`setting` untuk onboarding wizard, `ai` untuk auto response, `infra` untuk Clarity, dan `growth` atau kategori baru untuk plugin/MCP) — tidak membuat kategori baru tanpa persetujuan.

## Next action
Jawab K-01/K-02/K-03 → saya buat change-intake brief per item yang diterima lalu (bila diminta) tambahkan ke roadmap dengan kategori yang tepat.

---

## Transkrip Verbatim

### Turn 1 — User
microsoft clarity
jika di implement ke satuinbox

### Turn 1 — Assistant
[mengajukan klarifikasi: jenis pekerjaan + surface target]

### Turn 2 — User
[jawaban klarifikasi: analisis kelayakan + risiko; surface "semua surface yang masuk akal"]

### Turn 2 — Assistant
[membuat Change Intake Brief v1.0 + Assessment Report v1.0 untuk Microsoft Clarity; ringkasan hasil disampaikan di chat]

### Turn 3 — User
tambahan task untuk satuinbox
- microsoft clarity
- satuinbox plugin
- mcp satuinbox, mungkin ini ada hubungannya dengan satuinbox plugin
- onboarding wizard
- auto chat response untuk CS satuinbox. implementasi itu khusus untuk landing page ( dan company satuinbox official )

### Turn 3 — Assistant
Memeriksa: roadmap seed + katalog kategori (roadmap_v1, 95 task; vocab 24 slug), strategy requirement onboarding wizard, PRD AI Auto Response v0.1, Open API gateway surface, `api_tokens` schema, widget service (sudah ada, marketplace-widget-setting schema), scan kompetitor MCP. Hasil: klasifikasi 5 task + 3 keputusan blocking (K-01 plugin definisi, K-02 MCP vs plugin, K-03 tulis ke roadmap atau tidak). Tidak ada penulisan ke roadmap DB.
