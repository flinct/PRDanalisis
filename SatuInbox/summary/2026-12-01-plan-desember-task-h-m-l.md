# 2026-12-01 — Plan Eksekusi Desember: Task H (deadline < 20 Des) + Antrean M/L

> ⚠ **SUPERSEDED oleh `2026-12-01-plan-desember-task-h-m-l-v2.md`** (revisi setelah 4 keputusan PM masuk).
> Disimpan sebagai riwayat: v1 disusun sebelum P-01..P-04 dijawab, sehingga masih memakai asumsi
> "sales = P0 fixes" dan "SSO/mobile belum jelas statusnya".

## Status
Plan disusun. **Tidak ada perubahan kode/roadmap.** Menunggu 4 konfirmasi (P-01..P-04).

## Objective
User menetapkan 10 task aktif dengan bobot dan constraint:
- **H (8 task)** → dikerjakan Desember, selesai **≤ 20 Des 2026**.
- **M/L (3 task)** → menyusul setelah H selesai.
- Task sudah ada di timeline + sudah punya tiket.

## Verifikasi (yang benar-benar dicek di repo, bukan asumsi)

| Task (user) | Tiket nyata | Status dokumen | Temuan kode |
|---|---|---|---|
| **Global search performance (H)** | OP #3201 `global search logic improvements` (+#3214 typo tolerance, #3006 toast) | Assessment `global-search-qa-assessment.md` v2.3 (2026-06-15, **Draft**) | Repo = **code-verified** (lihat temuan di bawah). **9 masalah performa nyata**, bukan greenfield |
| **Sales modul (H)** | #4432 (PRD+P0), #4457 (revamp UI), #2972/#3727 | PRD v1.2 + Assessment v1.0, decision `PROCEED_WITH_CAUTION`, OQ semua closed | FE sudah ada modul leads lama; replacement = PRD baru |
| **Ticketing Lincah (H)** | Epic 4625; 17 WP (5256,5257,4862,4455,4443,4445,4866,4446,4458,4864,4865,4863,4442,4440,4441,4447,TBD) | 17 PRD di `PRD/req-lincah-ticket/` — **13 masih `Draft`, 4 `Ready`** | 13 Draft = masih ada OQ belum lock → **belum boleh masuk dev** (Requirement Package Freeze) |
| **Bug fix v2.8.5 (H)** | Belum ada bundle WP di roadmap seed | — | Release notes ada s.d. v2.8.4; v2.8.5 = target berikutnya |
| **Widget domain (M)** | #2908 `widget module (UI/UX + workflow + domain per widget)` | Requirement ada di strategy doc | BE `apps/widget` sudah ada (`widget-setting`, `topic`, `marketplace-widget-setting`) → **M berarti enhancement**, bukan greenfield |
| **Onboarding wizard (M)** | #4451 | Strategy requirement: quick guide muncul sekali, bisa diulang | FE punya form onboarding company (onboarding→waiting_approval→approved), **bukan** guided wizard |
| **AI chat auto response (M)** | #4453 (Backlog) | PRD v0.1 DRAFT, OQ blocking belum dijawab | BE: **0 dependency LLM**, 0 modul AI |
| **Super admin page (L)** | #2331 (Phase 1), #2332 (Phase 2 impersonation) | TRD Phase 1+2 sudah sangat detail | Belum diimplementasi (greenfield di auth-service) |
| **SSO + adjustment auth service (H)** | **Tidak ada tiket di roadmap seed** | **Tidak ada PRD/TRD.** P1 login secara eksplisit menulis "Tidak menambah SSO/2FA" | auth-service **0 hit** `saml`/`oidc`/`sso`. Ini **task tanpa artefak** |
| **Mobile ticketing (H)** | **Tidak ada tiket di roadmap seed** | Tidak ada PRD/assessment | **Tidak ada repo mobile di lokal.** BE hanya punya jejak `mobile` di 1 komentar auth.controller (deactivate account) |

> Catatan penting: dua task **H** (SSO, mobile ticketing) **tidak ada tiketnya** di roadmap seed dan **tidak ada PRD-nya** di repo. Itu bukan berarti user salah — bisa jadi tiketnya di luar seed (OpenProject langsung) atau progress tidak tersinkron. Ini harus dikonfirmasi sebelum saya anggap task-nya siap.

## Temuan paling konkret: Global Search (satu-satunya H yang bisa saya ukur)

`apps/conversation-service/src/app/repositories/conversation-search.repository.ts` (978 baris):
1. Ada **dua jalur** pencarian: `atlas` (Atlas `$search`) dan `regex` (fallback). `pathTag: 'atlas' | 'regex'` — artinya deployment non-Atlas jatuh ke regex, yang **tidak pakai index** sama sekali.
2. Ada cache-aside (`GLOBAL_SEARCH_CANDIDATE_IDS`, `GLOBAL_SEARCH_MESSAGE_MATCH_IDS`, TTL 10 menit) — jadi masalah performa bukan ketiadaan cache, tapi struktur query di jalur fallback dan kandidat set yang bisa besar.
3. **Tidak ada text index MongoDB** di seluruh repo (`grep "type: 'text'"` = 0 hit; satu-satunya `$text` ada di `libs/common/repositories/index.ts` generic, dipakai mencari teks dalam filter).
4. `MessageSchema` hanya punya index `{conversationId, tempMessageId}` + `{conversationId, timestamp, _id}` — **tidak ada index yang membantu scan isi pesan lintas conversation**.
5. `ConversationSchema` punya 6+ index tapi semuanya untuk filter/list, bukan search.
6. DB di dev/prod masih tercatat **Mongo 64-index cap** pada `satuinbox_ticket.tickets` (insiden sebelumnya) → menambah index baru di ticket **butuh perencanaan kapasitas**, bukan sekadar createIndex.

**Implikasi plan:** "global search performance improvement" punya 3 arah berbeda (bukan satu):
- (a) optimasi query & kandidat set di jalur regex,
- (b) pastikan Atlas `$search` index benar-benar ter-deploy & tuned (kalau tidak, fitur selalu jatuh ke regex),
- (c) batasi scope pencarian (window waktu, per-domain) — sudah ada `updatedAfter` di cache key, jadi arah ini murah.

Keputusan (a)/(b)/(c) **menentukan effort dan apakah bisa selesai ≤20 Des** — ini pertanyaan blocking pertama.

## Struktur plan Desember

### Zona 1 — Des ini, selesai ≤ 20 Des (H)

Kapasitas nyata: hari kerja 1–19 Des 2026 (≈ 13 hari kerja, karena 20 Des = deadline). 8 task H dalam 13 hari kerja **tidak realistis sebagai 8 pekerjaan penuh** — jadi plan ini memisahkan:

**A. Yang benar-benar bisa selesai 1–20 Des (H, siap-spec):**
| Prioritas | Task | Deliverable 20 Des | Prasyarat |
|---|---|---|---|
| A1 | **Global search performance** | Patch performa + benchmark before/after (P95 latency) | P-01 keputusan arah (a/b/c) |
| A2 | **Bug fix v2.8.5** | Bundle bugfix + release notes v2.8.5 + QA regression | Daftar bug WP (lihat P-02) |
| A3 | **Ticketing Lincah — subset** | 4 WP `Ready` (11A, 7A, 9A) + WP Draft yang OQ-nya bisa di-lock cepat | OQ lock per WP (13 Draft) |

**B. Yang harus digeser keluar jendela 20 Des (H, tapi belum siap):**
| Task | Kenapa tidak realistis ≤20 Des | Jalur tercepat |
|---|---|---|
| **Sales modul (H)** | PRD v1.2 siap tapi replacement modul = FE+BE rewrite + UAT ulang. Assessment bilang `PROCEED_WITH_CAUTION`. 13 hari kerja tidak cukup untuk build+QA. | Phasing: P0 (fixes keamanan/transition guard/team transfer, #4432) di Des; revamp UI (#4457) ke Jan |
| **SSO + auth service (H)** | Tidak ada PRD/TRD/tiket. SSO = identity provider baru (SAML/OIDC), session model, tenant mapping, RBAC, audit. 0 hit di kode. | Phase 0 brief → spike 3 hari → PRD. **Bukan Des** |
| **Mobile ticketing (H)** | Tidak ada repo mobile lokal, tidak ada PRD. Butuh app client + API surface khusus + auth token flow. | Konfirmasi ownership dulu (P-04) |

> Jadi realistis: **3–4 task H benar-benar SELESAI ≤ 20 Des; 3 task H berjalan/parsial; 1–2 harus diakui tidak masuk jendela itu.** Saya nyatakan ini sekarang, bukan di 18 Des.

### Zona 2 — Menyusul (M/L, setelah H)

| Task | Kenapa setelah H | Entry criteria |
|---|---|---|
| **Widget domain (M)** | Enhancement di atas widget existing; menyentuh embed tenant (risiko regresi di situs customer) | Settings/onboarding beres dulu (sesuai catatan roadmap review: "jalan setelah settings/onboarding beres") |
| **Onboarding wizard (M)** | Harus diputuskan dulu: lanjutan *form onboarding company* atau *quick guide in-app*. Roadmap review: "heavy UI/regression, lebih aman setelah simplicity settings" | P-03 keputusan scope |
| **AI chat auto response (M)** | PRD v0.1 DRAFT dengan OQ blocking; 0 dependency LLM di BE | Jawab OQ PRD dulu |
| **Super admin page (L)** | TRD Phase 1/2 sudah sangat detail → effort rendah, tapi bukan prioritas | Setelah M |

**Urutan Zona 2 yang saya sarankan:** onboarding wizard → AI chat auto response → widget domain → super admin. (Onboarding dulu karena membuka jalan widget; AI setelah itu karena butuh guard design; widget terakhir karena menyentuh embed tenant; superadmin paling ringan jadi bisa diselipkan kapan pun ada slot.)

## Dependensi & tabrakan yang harus dijaga

```
Lincah 17A (custom properties index)  ─┬─→ 1A grouping      (butuh custom field)
                                       ├─→ 13A contact search (butuh index)
                                       └─→ 3A bulk update
Lincah 11A (readonly fix)             ──→ 3A bulk update
Lincah 4A (broadcast attachment)      ──→ 6A WA group attach, 15A email broadcast
Lincah 13A                            ──→ 12A entity discovery ──→ 2A link fallback
Global search perf                    ⚠ bertabrakan dengan 13A (contact search index) + 12A (entity discovery)
```

**Tabrakan nyata:** Global search performance dan Lincah 13A sama-sama menyentuh **index & query lintas collection**. Dikerjakan paralel oleh dua jalur berbeda = risiko index duplikat / regresi query. Rekomendasi: satu pemilik untuk lapisan search/index di Desember.

## Konfirmasi yang dibutuhkan (blocking)

| ID | Pertanyaan | Kenapa blocking |
|---|---|---|
| **P-01** | Global search: arah perbaikan mana yang dimaksud "performance improvement"? (a) optimasi jalur regex, (b) deploy/tuning Atlas `$search` index, (c) batasi scope/window pencarian, (d) semua | Menentukan apakah selesai Des atau tidak |
| **P-02** | Bug fix v2.8.5: daftar bug WP-nya apa? (bundle-nya belum ada di roadmap seed) | Tidak bisa plan QA tanpa daftar |
| **P-03** | Onboarding wizard (M): lanjutan form onboarding company, atau quick-guide in-app? | Menentukan artefak & pemilik |
| **P-04** | SSO + mobile ticketing: benar-benar target Des, atau sudah ada tiket/PRD di luar repo ini? Repo lokal tidak punya keduanya | Kalau dipaksa Des, keduanya akan masuk Des dalam kondisi "spec belum ada" |

## Next action
Jawab P-01..P-04 → saya buat change-intake brief untuk task yang lolos + sequencing mingguan Zona 1 (1–20 Des). Kalau tidak dijawab, saya mulai dari A1 (global search) karena itu satu-satunya yang sudah terukur.

---

## Transkrip Verbatim

### Turn 1 — User
microsoft clarity
jika di implement ke satuinbox

### Turn 1 — Assistant
[mengajukan klarifikasi]

### Turn 2 — User
[jawaban klarifikasi: analisis kelayakan; semua surface]

### Turn 2 — Assistant
[membuat Change Intake Brief + Assessment Report Microsoft Clarity]

### Turn 3 — User
tambahan task untuk satuinbox — microsoft clarity / satuinbox plugin / mcp satuinbox / onboarding wizard / auto chat response CS (landing page + company official)

### Turn 3 — Assistant
[klasifikasi 5 task + 3 keputusan blocking K-01..K-03]

### Turn 4 — User
task sekarang yang harus di kerjakan: global search performance improvement (H) / sales modul (H) / ticketing lincah (H) / bug fix (H) ver 2.8.5 / widget domain (M) / onboarding wizard (M) / AI chat auto response (M) / super admin page (L) / SSO adjustment auth service (H) / mobile ticketing (H). Task sudah masuk timeline dan sudah ada ticket. Minta cek, analisa, dan plan. Task H harus dikerjakan Desember sampai tgl 20, sisanya menyusul.

### Turn 4 — Assistant
Memverifikasi 10 task ke roadmap seed (`.roadmap-seed.json`, 95 task, 24 kategori), PRD/assessment di repo, dan kode BE/FE. Hasil: 8 task punya tiket di seed; **SSO dan mobile ticketing tidak ada tiket maupun PRD**; 13 dari 17 PRD Lincah masih Draft; global search punya 9 temuan performa terukur (dua jalur atlas/regex, tidak ada text index, message schema tanpa index pencarian). Plan dipisah Zona 1 (H, ≤20 Des) dan Zona 2 (M/L), dengan 4 konfirmasi blocking P-01..P-04. Tidak ada perubahan kode/roadmap.
