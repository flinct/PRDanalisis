# Benchmark Qiscus Omnichannel Docs → Plan Halaman Literasi / Dokumentasi SatuInbox

> **Version:** 1.1 · **Date:** 2026-11-17 · **Owner:** Dany Christian (PM) · **Status:** Draft — 6 keputusan PM terkunci (§5); brief Phase 0: `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-change-intake-brief.md`
> **Sumber benchmark:** `documentation.qiscus.com/omnichannel-chat/*` (54 halaman, dibaca 2026-11-17; sitemap + outline heading tiap halaman)
> **Sumber SatuInbox:** `Feature List/satuinbox-feature-list.md` (25 domain), `Memory/global-memory.md`, `Release notes/v2.7.0–v2.8.3-user.md`, `PRD/*` (V2 = source of truth)
> **Change history:** v1.0 — dokumen awal. v1.1 — §5 diganti dengan keputusan PM terkunci; flag 🔴 → "Soon"; pricing = pointer ke Subscription; tambah section Developer terpisah, i18n ID/EN, hosting bareng landing.

---

## 1. Hasil Pelajari: Cara Qiscus Menyusun Docs-nya

### 1.1 Struktur navigasi (urutan sidebar)

```
Introduction                      ← 4 paragraf pitch + 1 gambar (apa itu, 4 pilar fitur)
Getting Started                   ← Quick Start (5 langkah) → Inbox → Chat List → Filter → Room → Customer Info
Channel Integration               ← 1 halaman per channel (WA, FB, IG, TikTok, LINE, Telegram, Custom, Live Chat)
Bot–Human Collaboration           ← bot integration, webhook, global vs local deactivation
Settings & Configuration          ← agent, divisi, office hours, auto responder, quick reply, custom property
Customization                     ← custom agent allocation (extensibility)
Authentication                    ← login, SSO (per IdP), 2FA, password lifecycle
Customers (CDP)                   ← list, detail, group, merge/unmerge, import/export
Outbound / Broadcast              ← template, audience, schedule, opt-out, approval (maker-checker)
Analytics                         ← dipisah PER ROLE: Admin / Supervisor / Agent
Subscriptions                     ← plan, usage, billing, top-up
Webhook / API                     ← event, signature verification
Change Log                        ← versi + tanggal, per rilis
Video Tutorials
```

### 1.2 Pola penulisan yang bisa ditiru

| # | Pola | Contoh di Qiscus | Nilai |
|---|---|---|---|
| 1 | **Quick Start dulu, konsep belakangan** | Register → verifikasi → login → pasang widget → "Voila!" | Time-to-first-value rendah |
| 2 | **Dipecah per role** | Chat list Agent (Ongoing/Resolved) vs Admin/SPV (All/Unserved/Served/Resolved); Analytics 3 halaman | Sesuai RBAC, tidak membingungkan |
| 3 | **Template halaman fitur baku** | *What is → When to use → Before you start → Steps → FAQ* (Maker Checker, Handoff, Broadcast Assign Agent) | Konsisten, mudah ditulis massal |
| 4 | **Satu halaman per channel** | whatsapp, instagram-dm, tiktok-dm, line, telegram, custom-channel | Tiap channel punya batasan beda |
| 5 | **Limitation & Beta jujur** | "Whisper is in Beta. Not available yet: …" | Mengurangi tiket support |
| 6 | **Tabel error message → arti → solusi** | "Couldn't send — check your connection…" | Self-service troubleshooting |
| 7 | **FAQ di akhir halaman** | "Can the customer ever see a whisper? No." | Menjawab pertanyaan sensitif langsung |
| 8 | **Pricing/billing dijelaskan per fitur** | whatsapp-pricing, group "Pricing", coexistence "Pricing" | Transparansi biaya |
| 9 | **Change Log versi + tanggal** | v.4.8.0 – 10 Nov 2026 | Jejak rilis publik |
| 10 | **Pemisahan dokumen user vs developer** | Halaman operasional vs webhook/API/signature | Audiens beda, tone beda |

### 1.3 Yang TIDAK perlu ditiru (beda produk)

Qiscus punya bot integration, WhatsApp Call, Coexistence, Maker-Checker, Whisper, SSO Entra, 2FA, MAU top-up, CDP merge — sebagian **tidak ada / belum developed** di SatuInbox. Docs SatuInbox hanya boleh menjabarkan yang **sudah live**; sisanya masuk "Roadmap/Coming soon" atau tidak dipublikasikan.

---

## 2. List Topik Literasi SatuInbox (dapat dijabarkan sekarang)

Legenda status bahan: ✅ = ada sumber lengkap (PRD V2 / feature list / release note) · 🟡 = ada sumber, perlu verifikasi di dev-app (bisa lebih baru dari repo) · 🔴 = belum developed → **tampil dengan flag "Soon"** (teaser 1–2 kalimat, tanpa tanggal, tanpa langkah penggunaan).

### A. Fondasi (P0)

| # | Halaman | Isi inti | Role | Sumber | Status |
|---|---|---|---|---|---|
| A1 | **Introduction** | Apa itu SatuInbox, 4 pilar: inbox multi-channel, conversation & ticket, broadcast, analytics/SLA | Semua | Feature List "Ringkasan Domain" | ✅ |
| A2 | **Quick Start** | Daftar → verifikasi email → onboarding organisasi → hubungkan 1 channel (WA Web QR) → terima chat pertama | Admin | Feature List §1, §11 | ✅ |
| A3 | **Konsep & Istilah (Glossary)** | Conversation, Room, Ticket, Contact, Team Inbox, Channel/Account Channel, Participant, Status `open/closed`, SLA (FRT/RLT/TTC/Wait Time) | Semua | `global-memory.md` | ✅ |
| A4 | **Peran & Hak Akses (RBAC)** | Role, permission per menu, scope Sales vs Operational, masking email/phone | Admin | Feature List §2, §18; PRD Masking | ✅ |

### B. Inbox & Percakapan (P0)

| # | Halaman | Isi inti | Sumber | Status |
|---|---|---|---|---|
| B1 | **Inbox & Chat List** | Navigasi (Your Inbox, Unassigned, All, Closed, Starred, Spam, Junk), kartu chat, warna SLA, sorting, search | PRD Conversation V2 file 8 | ✅ |
| B2 | **Filter & Pencarian** | Filter channel/tag/assignee/team/tanggal; scope search mengikuti RBAC | Feature List §3 | ✅ |
| B3 | **Chat Room** | Kirim teks/media, reply, edit/delete/pin message, emoji, typing, retry, cari chat dalam room, loncat ke unread | PRD Room v1.1; Release 2.8.3 | ✅ |
| B4 | **Detail Percakapan** | Assigned/Unassigned, team, tag, notes, custom attributes, history, event timeline | PRD Detail v2.1 | ✅ |
| B5 | **Assignment & Bulk Action** | Assign/unassign, assign to me, round-robin, close/reopen, star, pin, spam/junk, read/unread | Feature List §4, §19 | ✅ |
| B6 | **Team Inbox** | Grouping channel + member, icon/warna, routing | Feature List §19 | ✅ |
| B7 | **WhatsApp Group** | Cara kerja grup di inbox, reply privately, navigasi mention | PRD WA Web V2; Release 2.8.3 | 🟡 (WA Group Mention = belum developed) |
| B8 | **Macros / Quick Reply & Tags** | Buat macro, tag aktif/arsip | Feature List §19 | ✅ |

### C. Channel Integration (P0 – satu halaman per channel)

| # | Halaman | Catatan | Status |
|---|---|---|---|
| C1 | Ringkasan Channel & Account Channel | Konsep platform → account channel → team inbox, main account, restore | ✅ |
| C2 | **WhatsApp Web (QR)** | Scan QR, sesi, relogin, batasan | ✅ |
| C3 | **WhatsApp API (WABA)** | OAuth/embedded signup, template, 24-jam window | 🟡 (settings page FE ada dummy/stub) |
| C4 | Email (IMAP/SMTP) | Setup & batasan | ✅ |
| C5 | Instagram | Setup | ✅ |
| C6 | Facebook Messenger | Setup | ✅ |
| C7 | Telegram (add-on) | Add-on berbayar | 🟡 (disembunyikan di checkout 2.8.3 — verifikasi) |
| C8 | TikTok | Riset ada, status rilis belum jelas | 🟡 `Assessments/reference/2026-11-12-tiktok-chat-integration-research.md` |
| C9 | **Livechat Widget** | Pasang script, topic/subtopic, form, resume session, CSAT bubble, transcript | ✅ |
| C10 | Widget Settings | Branding, tema, launcher, logo, suara, whitelabel | ✅ |

### D. Ticketing / Helpdesk (P1)

| # | Halaman | Sumber | Status |
|---|---|---|---|
| D1 | Konsep Ticket vs Conversation (kapan pakai yang mana) | Ticket V2 | ✅ |
| D2 | Ticket List (KPI strip, kolom, view settings, tab per tipe) | Ticket V2 base | ✅ |
| D3 | Ticket Detail (sidebar, SLA chips, custom attributes) | Ticket V2 file 1 | ✅ |
| D4 | Ticket Room (balas pelanggan vs catatan internal, mention) | Ticket V2 file 3 | ✅ |
| D5 | Membuat Ticket (manual / dari conversation / dari pesan) | Feature List §6 | ✅ |
| D6 | Bulk Reply & Export | Ticket V2 file 2, 4 | ✅ |
| D7 | Ticket Workflow Settings (type, stage, custom attribute, SLA reminder) | Feature List §20 | ✅ |
| D8 | View Scope per role (Ambil Tiket, queue) | Ticket V2 base | ✅ |
| D9 | Related Tickets & Merge | Ticket V2 file 5 | 🔴 |

### E. Kontak & Sales (P1)

| # | Halaman | Status |
|---|---|---|
| E1 | Contact: list, tambah/edit, duplicate check (normalized phone), riwayat percakapan | ✅ (beberapa route FE masih placeholder) |
| E2 | Leads & Pipeline | ✅ |
| E3 | Visit Management (approve/reject, duplicate warning) | ✅ |

### F. Broadcast & Outbound (P1)

| # | Halaman | Sumber | Status |
|---|---|---|---|
| F1 | Jenis & alur broadcast (WA Web vs WA API) | PRD Broadcast | ✅ |
| F2 | Buat broadcast: audience (contact/manual/area/bulk upload), variable, draft, schedule, retry | Feature List §9 | ✅ |
| F3 | Template: buat/edit, submit review Meta, kategori/bahasa/variable | Feature List §10 | ✅ |
| F4 | Analytics & export broadcast (per penerima / per kampanye) | Release 2.8.3 | ✅ |
| F5 | ~~Biaya broadcast & wallet/token~~ → **hanya pointer ke halaman Subscription** (keputusan #6) | Feature List §22 | ✅ |

### G. SLA, CSAT, Analytics (P1)

| # | Halaman | Catatan | Status |
|---|---|---|---|
| G1 | **SLA Conversation** — T1–T4, FRT/RLT/TTC/Wait Time, office hours, warna 50%/10% | Rumus sudah canonical. **Jangan** jabarkan perilaku Hold/Snooze/SLA & reopen (open risk) | 🟡 |
| G2 | SLA Ticket (pause saat Waiting on Customer, siklus reopen) | ✅ |
| G3 | Office Hours / Shift / Away reason | ✅ |
| G4 | CSAT: setting per channel, link publik, analytics | ✅ |
| G5 | Analytics (Conversations, Ticket, Responsiveness, Member Performance, MUV) | ✅ — **pecah per role** seperti Qiscus |
| G6 | Laporan Offline & Advanced Export | Release 2.8.3 | ✅ |

### H. Settings, Keamanan, Developer, Billing (P2)

| # | Halaman | Status |
|---|---|---|
| H1 | Pengaturan Organisasi (profil, bahasa, API key) | ✅ |
| H2 | Notifikasi (in-app, filter, read/unread) | ✅ |
| H3 | Autentikasi & Password (login, reset, ganti password) | ✅ (SSO/2FA tidak ada di feature list — jangan ditulis) |
| H4 | → **pindah ke Section Developer (J)** | — |
| H5 | → **pindah ke Section Developer (J)** | — |
| H6 | Shipping credential | ✅ |
| H7 | **Pointer ke halaman Subscription** (tidak dijabarkan: harga, paket, add-on, invoice) | ✅ (target link = OQ-03) |
| H8 | Media & Transcript (shared media token, transcript publik) | ✅ |

### J. Developer (section terpisah — keputusan #3)

| # | Halaman | Isi inti | Status |
|---|---|---|---|
| J1 | Overview Developer | Siapa yang butuh, prasyarat, base URL | ✅ |
| J2 | Open API: API key & autentikasi | Generate/validasi key, partner Open API | ✅ |
| J3 | Open API: request log & audit log | method, path, status, durasi, correlation ID, TTL | ✅ (OQ-05: endpoint mana yang boleh publik) |
| J4 | Webhook: ticket status | Event, payload, test endpoint, activate/deactivate | ✅ |
| J5 | Webhook: livechat transcript | Event, payload | ✅ |
| J6 | Verifikasi & keamanan webhook | Signature/verification bila ada | 🟡 verifikasi |

> Catatan: host API (`v2-api.*`) tetap serve apa adanya (constraint OP #5502) — contoh URL di docs harus memakai host yang final & stabil.

### I. Pendukung

| # | Halaman | Catatan |
|---|---|---|
| I1 | **Change Log / What's New** | Sudah ada `Release notes/vX.Y.Z-user.md` → konversi hampir langsung |
| I2 | **FAQ & Troubleshooting** | Tabel pesan error → arti → solusi (dari QA/test case + Grafana error log) |
| I3 | **Coming Soon** | Halaman agregat + badge "Soon" inline di halaman fitur terkait: Collaborator, Snooze, Related Conversations, Related Tickets & Merge, WA Group Mention, Auto-reply, WA Import Modes, Anti-spam, Room Reminder, Hold — 🔴 |
| I4 | Video Tutorials | Fase akhir |

**Total: ±55 halaman kandidat** per bahasa (×2 untuk ID + EN ≈ 110 file konten). 🔴 tampil "Soon"; 🟡 menunggu OQ-06.

---

## 3. Template Halaman Baku (diusulkan)

```
# <Nama Fitur>
> Berlaku untuk: <Agent | Supervisor | Admin>  ·  Versi: vX.Y  ·  Channel: <…>  ·  [Soon] (bila belum developed)  ·  Bahasa: ID | EN

## Apa itu <fitur>?            (2–3 kalimat)
## Kapan dipakai               (3 use case)
## Sebelum mulai               (prasyarat: role, channel, add-on, plan)
## Langkah-langkah             (bernomor + screenshot)
## Aturan & Batasan            (limitasi jujur, flag Beta)
## Pesan error umum            (tabel: pesan → arti → solusi)
## FAQ
## Halaman terkait
```

---

## 4. Plan Eksekusi (Fase)

| Fase | Output | Halaman | Prasyarat |
|---|---|---|---|
| **0 — Keputusan** | ✅ 6 keputusan terkunci. Sisa: OQ-01..03 (blocking) | — | Jawaban PM / owner landing |
| **1 — Kerangka** | PRD Public Docs Site, sitemap final ID/EN, template halaman, glossary, aturan linking (base URL app configurable) | A1, A3, I3 + skeleton semua | OQ-01..03 |
| **2 — Core user** | Quick Start, Inbox, Chat Room, Assignment, Channel (WA Web, Widget) | A2, A4, B1–B6, C1–C2, C9–C10 | Verifikasi di dev-app + screenshot |
| **3 — Channel & Ticket** | Channel lain, Ticket, Contact | C3–C8, D1–D8, E1–E3 | Fase 2 |
| **4 — Outbound & Insight** | Broadcast, SLA, CSAT, Analytics (per role) | F1–F5, G1–G6 | Fase 3; G1 tunggu keputusan SLA bila mau bahas Hold/Snooze |
| **5 — Admin & Developer** | Settings, keamanan, section Developer (J), pointer Subscription | H1–H3, H6, H7, H8, J1–J6 | Fase 4; OQ-05 |
| **6 — Pendukung** | Change log, FAQ, video | I1, I2, I4 | Berjalan paralel sejak Fase 2 |

**Aturan kualitas:** setiap halaman wajib (1) punya sumber PRD/release-note, (2) diverifikasi di dev-app (bukan hanya repo lokal — dev-app bisa lebih baru), (3) tidak menjabarkan langkah penggunaan fitur 🔴, (4) tidak memuat PII produksi di screenshot, (5) tersedia ID + EN dengan versi sama, (6) link ke app memakai base URL configurable (host app sedang pindah `v2`→`app`, OP #5502), (7) fitur 🔴 hanya sebagai teaser "Soon".

---

## 5. Keputusan PM (terkunci 2026-11-17)

| # | Topik | Keputusan | Implikasi |
|---|---|---|---|
| 1 | Format & hosting | **Linked ke app & landing page; dihosting bareng landing page** | Satu domain/ingress dengan landing. Opsi: subpath `satuinbox.com/docs/` atau subdomain `docs.`. **Stack landing belum diketahui** → OQ-01/02 di brief |
| 2 | Bahasa | **ID + EN** | Konten ×2; pola `/id/` & `/en/` (widget sudah pakai prefix `/id`); aturan ID = source, EN mengikuti; tiap halaman memuat versi |
| 3 | Audiens | **End user**; Open API & webhook **section terpisah (J)** | Tone beda; navigasi terpisah |
| 4 | Akses | **Publik** | Tidak boleh ada detail sensitif keamanan/PII; SEO penting; sitemap + meta per bahasa |
| 5 | Fitur undeveloped | **Flag "Soon"** | Badge konsisten; teaser tanpa tanggal; dicabut saat rilis (hubungkan ke release note) |
| 6 | Pricing | **Ke halaman Subscription** | Docs tidak memuat harga/limit biaya; tombol pointer saja |

### Pertanyaan yang masih terbuka (ada di brief §7)

- **OQ-01** stack/repo/hosting landing page (blocking)
- **OQ-02** subpath vs subdomain (blocking)
- **OQ-03** target pointer Subscription: halaman pricing publik di landing, atau Subscription di app (butuh login)? (blocking)
- OQ-04 owner konten + sinkron ID↔EN · OQ-05 batas publikasi Open API · OQ-06 status 🟡 · OQ-07 wording "Soon"

## 6. Risiko

| Risiko | Mitigasi |
|---|---|
| Docs menjabarkan fitur yang belum developed | Hanya teaser "Soon"; checklist "verifikasi dev-app" per halaman |
| Link docs→app rusak saat cutover host `v2`→`app` | Base URL app = env/konstanta; link-check otomatis |
| ID dan EN tidak sinkron | ID = source; versi per halaman; checklist rilis |
| Docs publik membuka detail keamanan/API internal | Review OQ-05 sebelum Section J publish |
| Hosting bareng landing memengaruhi landing (SEO/perf/ingress) | Asesmen opsi subpath vs subdomain di Assessment Report; tidak menyentuh ingress app/widget/API |
| Docs usang tiap rilis | Change Log (I1) dari release notes; versi tertera di header tiap halaman |
| SLA Hold/Snooze/SLA & reopen masih open | G1 hanya jabarkan rumus + perilaku yang sudah canonical |
| Screenshot membocorkan data nyata | Pakai akun dummy/dev; masking aktif |
