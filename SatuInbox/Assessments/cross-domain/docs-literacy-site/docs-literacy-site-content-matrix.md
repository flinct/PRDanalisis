# Content Matrix — SatuInbox Docs Site (prototype)

> **Artifact Type:** Content Matrix (pendukung plan)
> **Owner:** Dany Christian (PM) · **Author:** Hermes (Analyst)
> **Version:** v1.1 · **Tanggal:** 2026-11-25
> **Prototype:** `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html`
> **Plan:** `.hermes/plans/2026-11-25_115008-docs-site-satuinbox-lengkapi-halaman.md`
> **Fungsi:** membuktikan klaim "setiap halaman punya sumber" — satu baris per halaman, dengan file acuan yang bisa dicek reviewer.

---

## 1. Ringkasan

| Ukuran | Nilai |
|---|---|
| Halaman di navigasi | 43 |
| Punya konten | 42 |
| Masih stub ("Konten sedang disusun") | 0 |
| Badge `Tersedia` | 4 |
| Badge `Draf` (ditulis, belum diverifikasi dev-app) | 38 |
| Badge `Segera` (fitur belum tersedia) | 1 |

**Catatan status:** semua halaman `Draf` membawa chip "Belum diverifikasi dev-app" — isinya disusun dari PRD/Feature List/Release notes, belum dicek ulang ke runtime. Halaman `Tersedia` adalah halaman yang sudah ada sejak prototype v1; chip verifikasinya kini seragam.

---

## 2. Halaman baru yang ditambahkan (tidak ada di nav v1)

- `detail-percakapan` — panel konteks non-chat (penugasan, SLA, atribut, riwayat)
- `ticket-workflow-setting` — tipe ticket, stage, custom field, SLA reminder
- `autentikasi` — masuk, verifikasi email, reset & ganti kata sandi
- `visit` — siklus kunjungan lapangan di modul Sales
- `faq-troubleshooting` — pesan error → sebab → solusi

Halaman stub lain dari nav v1 kini terisi semua; `coming-soon` dan `related-merge` dipertahankan sebagai halaman informasi fitur mendatang (bukan stub).

---

## 3. Matrix lengkap

| # | Seksi | Slug | Judul | Status | Sumber (file acuan) | Verifikasi dev-app |
|---|---|---|---|---|---|---|
| 1 | Mulai | `pengenalan` | Pengenalan SatuInbox | Tersedia | Feature List; Memory/global-memory.md | Belum (chip) |
| 2 | Mulai | `quick-start` | Quick Start | Tersedia | Feature List §1, §11 | Belum (chip) |
| 3 | Mulai | `konsep-istilah` | Konsep & Istilah | Draf | Memory/global-memory.md, Feature List §3–§5 | Belum |
| 4 | Mulai | `peran-akses` | Peran & Hak Akses | Draf | Feature List §2, §18; PRD/Masking/*; Memory/global-memory.md | Belum |
| 5 | Inbox & Percakapan | `chat-list` | Daftar Chat & Navigasi | Tersedia | PRD Conversation V2 (Chat List) | Belum (chip) |
| 6 | Inbox & Percakapan | `filter-cari` | Filter & Pencarian | Draf | Feature List §3; PRD Global Search (Conversation + Ticket); Memory/global-memory.md §Chat List Rules | Belum |
| 7 | Inbox & Percakapan | `chat-room` | Chat Room | Draf | Feature List §5; PRD Conversation Room v1.1; Release notes v2.8.3 | Belum |
| 8 | Inbox & Percakapan | `detail-percakapan` | Detail Percakapan | Draf | PRD Conversation Detail v2.1; Memory/global-memory.md §Conversation Detail Rules | Belum |
| 9 | Inbox & Percakapan | `assignment` | Penugasan & Aksi Massal | Draf | Feature List §4, §19; PRD Agent Pull Queue; PRD Chat List; Memory/global-memory.md | Belum |
| 10 | Inbox & Percakapan | `team-inbox` | Team Inbox | Draf | Feature List §19; PRD Team Inbox Navigation; PRD Team Inbox Member Drawer | Belum |
| 11 | Channel | `channel-ringkasan` | Ringkasan Channel | Draf | Feature List §11, §22; PRD Add Ons; PRD WhatsApp official | Belum |
| 12 | Channel | `wa-web` | WhatsApp Web (QR) | Draf | PRD WhatsApp Web V2 (file 1, 2, 3); PRD WA Web Group Visibility Fase 1; Release notes v2.8.3 | Belum |
| 13 | Channel | `wa-api` | WhatsApp API | Draf | PRD WhatsApp official; PRD Broadcast template builder; Feature List §11 | Belum |
| 14 | Channel | `livechat-widget` | Livechat Widget | Draf | PRD Widget; Feature List §12–§13 | Belum |
| 15 | Channel | `email-ig-messenger` | Email, Instagram, Messenger | Draf | PRD Facebook Messenger; Feature List §11; PRD Add Ons; Release notes v2.8.3 | Belum |
| 16 | Ticket | `ticket-ringkasan` | Ticket vs Percakapan | Draf | PRD Ticketing V2; PRD Ticket - Ticketing V2 (Conversationv2); Memory/global-memory.md §Ticket Rules | Belum |
| 17 | Ticket | `ticket-list` | Daftar Ticket | Draf | PRD Ticket List Page (Tabs, View Settings, Filters, Search, Bulk Actions, Bulk Reply); Memory/global-memory.md §Ticket List Rules | Belum |
| 18 | Ticket | `ticket-detail` | Detail Ticket | Draf | PRD Ticket Detail; PRD Ticket Room; PRD Create Ticket Consistency Patch | Belum |
| 19 | Ticket | `ticket-sla` | SLA Ticket | Draf | PRD Ticket - SLA ticket; PRD SLA Engine Contract (Conversation x Ticket); Memory/global-memory.md §Ticket SLA Rules | Belum |
| 20 | Ticket | `ticket-workflow-setting` | Pengaturan Workflow Ticket | Draf | Feature List §19–§20; PRD Ticket - SLA ticket; PRD Ticket Detail §Atribut | Belum |
| 21 | Ticket | `related-merge` | Related Tickets & Merge | Segera | PRD Ticket - Related Tickets and Ticket Merge Suggestion; Memory/comprehensive-undeveloped-features-analysis.md | Teaser — fitur belum tersedia |
| 22 | Kontak & Sales | `kontak` | Kontak | Draf | PRD Contact; PRD Contact - context and visibility; Memory/global-memory.md §Contact | Belum |
| 23 | Kontak & Sales | `leads` | Leads & Pipeline | Draf | PRD Sales Module New (Prospek Pipeline + Visit) | Belum |
| 24 | Kontak & Sales | `visit` | Kunjungan (Visit) | Draf | PRD Sales Module New — §6.6 Visit Management | Belum |
| 25 | Broadcast | `broadcast-ringkasan` | Jenis Broadcast | Draf | PRD Broadcast; PRD Broadcast - Create; Release notes v2.8.3 | Belum |
| 26 | Broadcast | `broadcast-kirim` | Membuat Broadcast | Draf | PRD Broadcast - Create; PRD Broadcast - draft list, Message list, approval workflow | Belum |
| 27 | Broadcast | `template` | Template WhatsApp | Draf | PRD Broadcast - create template, template list; PRD template builder | Belum |
| 28 | Broadcast | `broadcast-analitik` | Analitik & Ekspor | Draf | PRD Analytics - broadcast; Release notes v2.8.3 | Belum |
| 29 | SLA, CSAT & Analitik | `sla-percakapan` | SLA Percakapan | Draf | Memory/global-memory.md §Conversation SLA; PRD Conversation SLA; PRD Conversation RLT | Belum |
| 30 | SLA, CSAT & Analitik | `csat` | CSAT | Draf | PRD Setting - CSAT Inline Closing Survey; PRD Setting - Auto Follow-up Ticket for Low CSAT | Belum |
| 31 | SLA, CSAT & Analitik | `analitik-role` | Analitik per Peran | Draf | PRD Analytics - Conversation, member performance, member responsive; Feature List §14; PRD MUV v1.3; PRD offline report download | Belum |
| 32 | Pengaturan | `organisasi` | Organisasi & API Key | Draf | Feature List §18, §20, §23 | Belum |
| 33 | Pengaturan | `notifikasi` | Notifikasi | Draf | Feature List §17; Release notes v2.8.3 | Belum |
| 34 | Pengaturan | `tim-shift` | Tim & Jam Kerja | Draf | Feature List §2, §18, §19; PRD Conversation SLA §Kebijakan | Belum |
| 35 | Pengaturan | `autentikasi` | Autentikasi & Kata Sandi | Draf | Feature List §1, §18; PRD Auth (new auth flow) | Belum |
| 36 | Pengaturan | `langganan` | Langganan & Harga | Tersedia | roadmap produk (keputusan PM #6) | Belum (chip) |
| 37 | Developer | `overview` | Ringkasan Developer | Draf | Feature List §21; PRD OPEN API; PRD Platform - Inbound Message Outbound Webhook | Belum |
| 38 | Developer | `open-api` | Open API & API Key | Draf | Feature List §21; PRD OPEN API - conversation n ticket, ticket, Broadcast System, Broadcast list | Belum |
| 39 | Developer | `webhook-ticket` | Webhook: Status Ticket | Draf | Feature List §20; PRD Platform - Inbound Message Outbound Webhook | Belum |
| 40 | Developer | `webhook-transkrip` | Webhook: Transkrip Livechat | Draf | PRD Email Summary - SatuInbox send mode; PRD Widget - email transcript; Feature List §23 | Belum |
| 41 | Lainnya | `coming-soon` | Segera Hadir | Draf | Memory/comprehensive-undeveloped-features-analysis.md | Belum (chip) |
| 42 | Lainnya | `faq-troubleshooting` | FAQ & Troubleshooting | Draf | Memory/global-memory.md; Release notes v2.7.0–v2.8.3; PRD terkait per topik | Belum |
| 43 | Lainnya | `changelog` | Catatan Rilis | Draf | Release notes v2.7.0–v2.8.3 (varian user) | Belum (chip) |

---

## 4. Aturan yang dijaga saat penulisan

| Aturan | Cara dijaga |
|---|---|
| Satu fakta satu sumber | Setiap halaman memuat chip `Sumber:` menunjuk file di repo (kolom Sumber di atas) |
| Fitur belum rilis tanpa langkah penggunaan | Halaman `Segera` tidak memuat blok langkah; dicek otomatis (asersi V9) |
| Area open risk tidak dijabarkan | Hold/Snooze/reopen terhadap SLA dinyatakan eksplisit "belum final" |
| Tanpa harga | 0 kemunculan pola harga di seluruh file (asersi V8) |
| Tanpa PII | Contoh memakai nama dan nomor fiktif |
| Link internal hidup | Semua `#/seksi/slug` divalidasi, 0 orphan (asersi V3) |

---


---

## 5. Addendum v1.1 — hasil review & perbaikan (2026-11-25)

Review terhadap v1.0 menemukan 7 kelemahan; semuanya sudah dikerjakan di prototype.

| # | Temuan | Status v1.0 | Tindakan | Hasil terukur |
|---|---|---|---|---|
| 1 | Template halaman baku (plan §3) tidak dipakai konsisten | "Apa itu" 0/43, "Kapan dipakai" 1/43, FAQ 0/43 | Menambah section **"Apa itu …"** sebagai H2 pertama di halaman fitur | **35/43** halaman (8 sisanya memang konsep/daftar, bukan halaman fitur) |
| 2 | Halaman terlalu tipis (<250 kata) | 7 halaman | Menulis ulang `wa-api`, `visit`, `autentikasi`, `tim-shift`, `langganan`, `coming-soon`, `related-merge`, `overview`, `pengenalan`, `quick-start` | **0 halaman** di bawah 250 kata |
| 3 | Tabel "Pesan yang mungkin muncul" hanya sedikit | 15/43 | Menambah lewat helper `H.err()` ke halaman yang paling sering ditanya | **23/43** halaman |
| 4 | Tidak ada tanggal/versi per halaman | 0/43 | Menambah chip `Ditulis 25 Nov 2026` lewat konstanta `DOC_DATE` | **43/43** halaman |
| 5 | Badge `Tersedia` kontradiktif dengan chip "belum diverifikasi" | 4 halaman `ok` | Menurunkan ke `dev` — verifikasi dev-app belum pernah dilakukan | **0 halaman** ber-badge `Tersedia` palsu |
| 6 | Chip sumber memakai judul PRD, bukan path | 38 halaman | Mengganti `Sumber:` → `Acuan:` dengan path file nyata | **0** chip `Sumber:` tersisa; semua `Acuan:` menunjuk path |
| 7 | Ilustrasi hampir tidak ada | 6 blok `.mock` | Menambah blok contoh untuk halaman UI-intensif | **12 blok** di 11 halaman |

Perbaikan tambahan di luar daftar: halaman `related-merge` (satu-satunya `Soon` tersisa) diberi body lengkap berisi rencana perilaku, alternatif yang bisa dipakai sekarang, dan persiapan sebelum rilis — tetap tanpa blok langkah.

### Verifikasi ulang setelah perbaikan

| Asersi | Hasil |
|---|---|
| Sintaks JS (`node --check`) | `SYNTAX_OK` |
| Semua 43 slug render body | 0 gagal, 0 stub |
| Link internal `#/seksi/slug` | 0 rusak |
| Halaman < 250 kata | 0 |
| Chip `Acuan:` per halaman | 43/43 |
| Chip `Ditulis …` per halaman | 43/43 |
| Harga di dokumen | 0 |
| Error JS saat 43 halaman dibuka | `[]` |
| Ukuran file | 216 KB |

### Sisa yang masih terbuka

| Item | Alasan belum dikerjakan |
|---|---|
| 20 halaman tanpa tabel error | Halaman konsep/daftar (mis. `konsep-istilah`, `coming-soon`, `changelog`) tidak punya pesan kesalahan yang bermakna |
| Verifikasi dev-app | Butuh sesi terpisah dengan akun dev; semua halaman tetap `Draf` + chip "belum diverifikasi" |
| Terjemahan EN | ID = sumber; EN fase terpisah |

## 6. Yang belum dikerjakan (v1.0, sebagian sudah dikerjakan — lihat §5)

| Item | Alasan |
|---|---|
| Verifikasi isi ke dev-app | dev-app bisa lebih baru dari repo; butuh sesi terpisah dengan akun dev |
| Terjemahan EN | Konten ID adalah sumber; EN menyusul agar kualitas terjaga |
| Video tutorial | Fase akhir pada plan benchmark |
| Daftar endpoint Open API | Menunggu keputusan OQ-05 (batas publikasi) |

---

## 7. Change log

| Tanggal | Versi | Perubahan |
|---|---|---|
| 2026-11-25 | v1.0 | Matrix awal: 43 halaman, sumber per halaman, status verifikasi |
| 2026-11-25 | v1.1 | Addendum §5: 7 temuan review + tindakan + verifikasi ulang; badge `Tersedia` diturunkan, chip `Acuan:` pakai path file, semua halaman ≥250 kata |
