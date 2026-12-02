# Assessment Report — Implementasi Microsoft Clarity di SatuInbox (Replay + Heatmap)

> **Artifact Type:** Assessment Report (decision-bearing)
> **Author / Owner:** Dany Christian (PM) · Analyst: Analyst
> **Artifact Path:** `Assessments/infra/microsoft-clarity/microsoft-clarity-implementation-assessment.md`
> **Version:** `v1.0` — 2026-12-01
> **Previous Version:** none
> **Change Intake Brief:** `Assessments/infra/microsoft-clarity/microsoft-clarity-change-intake-brief.md` (v1.0)
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/analysis-and-risk.md`, `Rules/profiles/satuinbox.yml`
> **Evidence base:** kode FE (checkout `prod-2.8.3.1-3`, HEAD `0a6bbd78` 2026-11-16), kode BE (checkout `prod-2.8.3.1-15`), dokumentasi Microsoft resmi (dicapture 2026-12-01). **Tidak ada** implementasi/eksperimen yang dijalankan.
> **Status:** Draft — menunggu Gate A + Gate B (requirement freeze)

---

## Executive Summary

**System understanding.** SatuInbox adalah platform customer service omnichannel. FE terdiri dari dua app: `apps/omnichannel` (aplikasi kerja agent/admin — Next.js 16 App Router, sudah memuat Google Analytics 4) dan `apps/widget` (widget livechat milik third-party embedding, plus halaman publik `/t/[token]` dan `/csat/[token]`). Semua layar mengandung PII kelas tinggi: nomor telepon, isi pesan WhatsApp, email, catatan internal, nominal pembayaran.

**Kesimpulan utama.** Clarity **bisa** diimplementasikan, tetapi **bukan sebagai "pasang script lalu jalan"**. Untuk SatuInbox, session replay mentah = arsip isi percakapan pelanggan tenant yang kami proses sebagai data processor. Karena itu keputusan yang benar bukan "pakai/tidak pakai", melainkan **cakupan per-permukaan (surface)**:

| Surface | Isi | Rekomendasi | Alasan utama |
|---|---|---|---|
| Auth & onboarding (`login`, `register`, reset, verification) | email, form kredensial | **Boleh** (masking strict + konsen) | Nilai UX tinggi, PII low. Input form otomatis ter-mask di semua mode. |
| Billing / subscription (paket, pembayaran) | nominal, metode bayar, invoice | **Boleh, replay restricted** | Tidak ada PAN/CVC di DOM SatuInbox (pay-widget pihak ketiga di iframe → tidak direkam Clarity). |
| Entity list/CRUD generik (contacts, ticketing, leads, broadcast list, settings) | nama, nomor telepon, email | **Bersyarat** — masking strict + allowlist unmask minimal | PII langsung di DOM. |
| **Conversation / chat room (inbox agent)** | isi pesan pelanggan + catatan internal | **Heatmap/click-analytics saja. Replay DILARANG** (kecuali pilot terbatas & opt-in tertulis) | Ini arsip isi percakapan real-time customer tenant. |
| **Widget publik & halaman token (`/t/{token}`, `/csat/{token}`)** | pengunjung milik tenant, anonim | **DILARANG** untuk v1 | Rekaman perilaku pengunjung di situs tenant = risiko hukum tenant + trust; data anonymized SatuInbox bukan milik SatuInbox untuk direkam. |
| Admin console / COD form | data pembayaran kurir | **DILARANG** (noClarity) | Nominal high-risk, tidak ada kebutuhan UX. |

**Decision:** **PROCEED_WITH_CAUTION**

Syarat (conditions of proceed) — 5 poin, lihat §8:
1. Lingkup v1 = `apps/omnichannel` saja (tanpa widget, tanpa halaman token publik, tanpa csat publik).
2. Mode masking tunggal: **Strict**, dengan allowlist unmask berbasis selector eksplisit (bukan opt-out).
3. Consent gating wajib (Consent Mode aktif) — mengubah baseline saat ini yang **tanpa banner konsen**; ini keputusan legal yang lebih besar dari sekadar pemasangan Clarity.
4. Storage masa retensi Clarity tercatat di data-processing disclosure (dan sebaiknya DPA bila tersedia).
5. Pilot 30 hari sebelum rollout penuh, dengan success criteria terukur (pertanyaan desain yang dijawab).

**Finding counts (v1.0):** P1 = 4 · P2 = 9 · P3 = 8 · Requirement Gap = 3 · Unknown/Verify = 5.

---

## System Model

### Actors
- **Agent CS** (izin per role — RBAC) — produsen layar conversation, ticket, contact.
- **Admin / Owner tenant** — produsen layar settings, billing, members.
- **Pengunjung (visitor) tenant** — konsumen widget & halaman token (bukan pengguna SatuInbox).
- **Tim produk SatuInbox** — konsumen data Clarity (viewer/recordings).
- **Microsoft Clarity** — pihak ketiga pengolah data (data controller untuk akun Clarity).

### Components
| Layer | Komponen | Catatan relevan Clarity |
|---|---|---|
| FE app | `apps/omnichannel` | Root layout `app/[locale]/layout.tsx` → sudah memuat `GoogleAnalytics` via `next/script` `afterInteractive`. **Titik pemasangan Clarity sudah ada.** |
| FE widget | `apps/widget` | App terpisah, `app/[locale]/layout.tsx` tanpa analytics apa pun. |
| Halaman publik | `app/[locale]/t/[token]`, `app/[locale]/csat/[token]` | Di dalam `apps/omnichannel`, route group terpisah dari `(main)` — layak di-exclude. |
| BE | api-gateway (NestJS, `helmet()`), 20 service | Tidak menerima data Clarity. Relevan hanya untuk header/CSP pada domain API. |
| Script pihak ketiga lain | GA4 (`G-1NK3HXP2EC`), `widget.min.js` SatuInbox sendiri, pay-widget (`NEXT_PUBLIC_API_BAYAR_WIDGET_JS`) | Semua diakhiri pada domain pihak ketiga; Clarity tidak merekam isi iframe third-party. |

### Data & source of truth
| Data | Sumber | Sensitivitas | Potensi bocor ke Clarity |
|---|---|---|---|
| Isi pesan percakapan | BE → socket/API | **Tinggi (PII pelanggan tenant)** | Ya, bila replay aktif di halaman conversation |
| Nomor telepon kontak | BE | Tinggi | Ya (list contact, bubble) |
| Email/nama member | BE | Sedang | Ya (settings > members) |
| Nominal & metode pembayaran | payment-service | Tinggi | Sebagian (nominal di DOM; PAN tidak) |
| Token akses publik | URL | Sedang | **Ya — URL path direkam** (`/t/{token}`) |
| Catatan internal (internal note) | BE | Tinggi | Ya (di dalam chat room) |

### State machines relevan
- **Consent state** (per user, per browser): `absent → granted/denied` (Clarity Consent Mode default `denied`). Bersinggungan dengan gate subscription (route-lock) — dua gate berbeda, jangan dicampur.
- **Session lifecycle Clarity**: session berakhir setelah user idle 30 menit; kembali ke tab = session baru. Artinya pemetaan "Clarity session" ≠ "conversation session" ≠ "auth session (idle 30m / absolute 8h)".

### Dependencies
- Microsoft Clarity script (`https://www.clarity.ms/tag/{projectId}` atau paket npm `@microsoft/clarity` 1.0.2), endpoint collect `POST https://www.clarity.ms/collect`, cookie `_clck`/`_clsk` (first-party) + `CLID`/`MUID`/`MR`/`SM`/`ANONCHK` (third-party, tujuan advertising/operasional Microsoft).
- GA4 yang sudah ada (Clarity dapat diintegrasikan dengan GA4 — perlu project ID GA4 terpisah dari measurement ID `G-…`).

---

## Traceability

| Req | Business rule | Flow | Komponen | API | Test scenario | Expected |
|---|---|---|---|---|---|---|
| FR-01 | Clarity hanya aktif di `apps/omnichannel` | boot app | `app/[locale]/layout.tsx` | — | buka `dev-app`, cek `window.clarity` | script ada, `clarity.q` terinisialisasi |
| FR-02 | Tidak ada request ke `clarity.ms` di widget & halaman publik | buka widget/token/csat | layout masing-masing | — | network log | 0 request `clarity.ms` |
| FR-03 | Mode `Strict` + unmask allowlist | semua halaman | config Clarity project | — | lihat playback | isi pesan/nominal/email ter-mask; hanya label tombol/menu yang terbaca |
| FR-04 | Administrator (internal) bisa menonaktifkan | session flag | helper FE | — | akun @satuinbox.com | `clarity('stop')` dipanggil, tidak ada collect |
| FR-05 | Surface ber-noClarity tidak pernah mengirim data | conversation replay & COD | wrapper component | — | buka halaman dilarang | 0 collect setelah navigasi dari/ke halaman itu |
| FR-06 | Consent gating | first visit | consent component | — | clear cookie, kunjungi ulang | `_clck`/`_clsk` tidak diset sebelum consent |
| FR-07 | Recorded session dapat difilter per role/tenant | playback filter | tag API (`setTag`) | — | buka recordings | filter `role`, `plan`, `platform` tersedia; **tidak ada** tenant name |
| FR-08 | Dokumentasi → privacy policy | dokumen | — | — | review legal | clause Clarity + retention tercantum |

---

## Findings

### C-01 · P1 · SECURITY ISSUE — Session replay pada halaman conversation merekam isi percakapan pelanggan tenant
**Status:** Suspected (by design of session replay; belum dibuktikan di SatuInbox karena belum dipasang)
**Location:** `apps/omnichannel/components/molecules/conversations/chat-room/MessageItem.tsx` dan turunannya (`message-renderer/*`, platform bubbles), halaman `(main)/conversation/[convoSection]`.
**Scenario:** Agent membuka room → Clarity merekam DOM termasuk `<div>` bubble. Pada mode `Balanced`/`Relaxed` (atau bila DOM unmask dipakai) seluruh kalimat chat, nomor telepon, dan internal note ikut terkirim ke `clarity.ms/collect`.
**Expected:** Isi percakapan tidak pernah keluar dari boundary SatuInbox tanpa dasar pemrosesan & persetujuan.
**Actual / Failure mode:** Terkirim ke cloud Microsoft dan dapat dilihat semua viewer Clarity di project (termasuk anggota tim non-product bila diundang).
**Root cause:** Session replay mengambil DOM, bukan metadata. SatuInbox tidak mendesain layar agent untuk "aman direkam".
**Evidence:** Struktur bubble di `MessageItem.tsx:38-51` merender konten pesan langsung sebagai text node anak; masking Clarity hanya berdasarkan mode + selector, default `Balanced` (Microsoft Learn, Masking Content, diakses 2026-12-01).
**Impact:** Pelanggaran kepercayaan tenant (SatuInbox = data processor untuk isi percakapan), potensi breach data pribadi pihak ketiga (konsumen akhir tenant).
**Blast radius:** Semua tenant aktif, semua percakapan yang terekam dalam window retensi 30 hari (playback) / 9 bulan (click data).
**Recommendation:** Untuk v1: replay **off** di area conversation (allowlist route; conversation hanya heatmap/click). Bila tetap ingin replay: masking per-selector pada container bubble + `data-clarity-mask="True"` pada root chat list & composer, dan pilot tertulis.
**Suggested test:** Buka room berisi pesan berisi string unik (`CLARITY-CANARY-123`) → buka playback → cari string. Harus `0` hasil.

### C-02 · P1 · SECURITY ISSUE — Halaman publik berbasis token (`/t/{token}`, `/csat/{token}`) menyimpan token akses di URL yang direkam
**Status:** Confirmed (struktur route terverifikasi)
**Location:** `apps/omnichannel/app/[locale]/t/[token]/page.tsx`, `apps/omnichannel/app/[locale]/csat/[token]/page.tsx`.
**Scenario:** Token transcript/CSAT adalah kapabilitas akses (URL = kredensial). Clarity merekam URL dan, dalam perilaku umum tool analytics, mengirimkannya ke collector.
**Expected:** Kredensial tidak dikirim ke pihak ketiga.
**Actual / Failure mode:** Token terkirim sebagai bagian path/URL; berada di semua laporan, filter, dan export.
**Root cause:** Clarity tidak memiliki redaksi path otomatis.
**Evidence:** `t/[token]/page.tsx:21-24` mengambil `token` dari params route. Retention laporan 9 bulan (Learn, Data Retention).
**Impact:** Token bocor → link transcript pelanggan dapat dibuka pihak lain selama masa berlaku.
**Recommendation:** Exclude route publik dari Clarity (`noClarity`), dan bila record halaman, kirim page id generik (`/t/[redacted]`) bukan raw path.
**Suggested test:** Cek filter `Page` di Clarity: path yang muncul harus `/t/[token]` atau tidak ada, bukan token nyata.

### C-03 · P1 · SECURITY ISSUE — Consent Mode belum ada di SatuInbox (baseline cookie non-essential tanpa konsen)
**Status:** Confirmed
**Location:** `apps/omnichannel/app/[locale]/layout.tsx` (hanya GA4), tidak ada komponen banner consent di seluruh `apps/omnichannel` (grep `consent|cookie` = 0 hit).
**Scenario:** User baru membuka `app.satuinbox.com` → cookie `_clck`, `_clsk` (first-party) dan `CLID`, `MUID`, `MR`, `SM`, `ANONCHK` (third-party, tujuan advertising/operasional Microsoft) diset **tanpa** persetujuan.
**Expected:** Untuk audience non-EEA tidak ada kewajiban eksplisit dari Clarity, tetapi (a) Clarity *Terms of use* mewajibkan memberi tahu user tentang cookie-nya, (b) baseline ini juga berlaku untuk GA4 yang sudah aktif → risiko legal sudah ada hari ini, bukan dibuat oleh Clarity.
**Actual / Failure mode:** Cookie non-essential diset tanpa disclosure.
**Evidence:** `clarity-cookies` (Learn): daftar cookie + "Clarity's typical usage requires that non-essential cookies are set"; Consent Management: Consent Mode default `denied`, `analytics_storage: denied` → tag tetap load tapi **cookieless** (fitur terbatas). Enforcement consent signal hanya untuk EEA/UK/CH sejak 31 Okt 2025.
**Impact:** Risiko kepatuhan (UU PDP Indonesia + ekspektasi tenant enterprise). Bukan risiko teknis, tapi keputusan go/no-go sebenarnya.
**Recommendation:** Putuskan satu strategi: (i) Clarity + Consent Mode dengan API konsen sederhana (json lokal) — 1–2 hari kerja FE, atau (ii) tidak pakai Clarity di area yang butuh konsen, atau (iii) tunda sampai banner konsen lintas-tool dibangun (GA4 + Clarity + widget sekaligus).
**Suggested test:** Clear cookie → kunjungi ulang tanpa consent → DevTools: tidak ada `_clck`/`_clsk`; masih ada `POST clarity.ms/collect` dengan mode cookieless.

### C-04 · P1 · DATA INTEGRITY / PRIVACY — Deletion request tidak bisa per-user: hanya bisa per-project
**Status:** Confirmed (pernyataan vendor)
**Location:** Proses operasional (SatuInbox + akun Clarity).
**Evidence:** FAQ Clarity: *"Can I delete data for a specific user? You need to delete the entire project to delete user's data."*
**Impact:** Bila ada satu pelanggaran (replay memuat PII), satu-satunya remediasi = hapus seluruh project → seluruh histori hilang. Tidak ada selective purge.
**Recommendation:** Jangan pernah menaruh PII di replay; sediakan prosedur "nuclear reset" project yang didokumentasikan (siapa yang berwenang, kapan).
**Blast radius:** Semua data historis dalam project.

### C-05 · P2 · RISK — Replay merekam layar admin/billing & COD (nominal, metode pembayaran, nama kurir)
**Status:** Suspected
**Location:** `(main)/settings/subscriptions/*`, `ChatboxApiKurirWidget`, `WidgetPayment`.
**Evidence:** `WidgetPayment` memuat script eksternal `NEXT_PUBLIC_API_BAYAR_WIDGET_JS` (iframe/tag pihak ketiga → tidak direkam Clarity), tetapi nominal & ringkasan invoice di DOM SatuInbox tetap direkam.
**Recommendation:** Balancing: gunakan masking selector untuk `.amount`, `.invoice`, table poles; atau `noClarity` pada modal pembayaran.
**Test:** Playback halaman billing: angka nominal harus `▫▫▫`.

### C-06 · P2 · DESIGN FLAW — Mode default `Balanced` hanya menutup angka & email; teks bebas lolos
**Status:** Confirmed (dokumentasi vendor)
**Evidence:** Masking Content: *Balanced — "Only sensitive content is masked. We classify numbers and email addresses as sensitive content."* Input box & dropdown **selalu** ter-mask di semua mode.
**Impact:** Nama pelanggan, isi pesan, alamat, nama tenant tetap terbaca. Untuk SatuInbox, `Balanced` = tidak cukup.
**Recommendation:** Nyatakan `Strict` sebagai konfigurasi wajib, bukan preferensi. Verifikasi via playback canary.

### C-07 · P2 · REQUIREMENT GAP — Tidak ada pemisahan internal vs eksternal di akun Clarity; project ID bersifat publik
**Status:** Confirmed
**Location:** `apps/omnichannel/.env*` (pola `NEXT_PUBLIC_…`), 29 pemakaian `NEXT_PUBLIC_*` di app.
**Scenario:** Project ID Clarity akan di-bake ke bundle publik (`NEXT_PUBLIC_CLARITY_PROJECT_ID`) — siapa pun bisa menyuntikkan data palsu ke project via tag sendiri.
**Impact:** Data noise, sesi palsu, potensi merusak insight. Tidak ada auth pada collector.
**Recommendation:** Project ID dianggap non-secret (bukan risiko kebocoran), tetapi (a) pisahkan project dev/staging/prod, (b) aktifkan bot detection (default on), (c) jangan pakai project prod untuk pengujian QA.
**Test:** Kirim manual POST ke `clarity.ms/collect` dengan project ID dari bundle publik → data muncul. Diharapkan: diterima (by design). Mitigasi = governance, bukan teknis.

### C-08 · P2 · DESIGN FLAW — Clarity session ≠ auth session; filter playback per user/role tidak otomatis
**Status:** Suspected
**Evidence:** Session Clarity berakhir setelah 30 menit idle lalu tab kembali = sesi baru (Recordings overview). Auth session SatuInbox: idle 30 menit / absolute 8 jam (work package auth-p1, `jwt.strategy.ts`), dengan refresh-token rotation.
**Impact:** Satu agent bisa menghasilkan puluhan recording per shift; rasio recording:membingungkan; sulit mengaitkan replay ke satu workflow.
**Recommendation:** Pakai `Clarity.setTag('role', …)` / `'plan'` / `'channel'` + `Clarity.identify()` dengan **hash** user id internal (Clarity meng-hash customId di client), bukan email/nama. Jangan kirim tenant name.
**Test:** Recording list → filter tag `role=agent` → hanya sesi agent.

### C-09 · P2 · PERFORMANCE ISSUE — Risiko interaksi dengan gaya FE existing (socket stream, TanStack Query refetch, rely on `next/script`)
**Status:** Unknown (butuh pengukuran)
**Evidence:** Clarity menyatakan JS-nya asynchronous dan tidak memperlambat load; clamp pada SatuInbox belum diukur. Conversation page memakai streaming socket (`providers/NotificationSocketProviders`, `SocketProviders`) yang sudah memicu beban render tinggi.
**Recommendation:** Ukur sebelum/sesudah dengan Chrome Performance trace pada room dengan 200+ pesan; target <2% TBT delta. Clarity tidak boleh dipasang pada route conversation bila budget ini tidak terpenuhi.
**Test:** TBT & DOM mutation rate 5 menit sesi agent, before vs after di dev.

### C-10 · P2 · OPERABILITY ISSUE — Tidak ada jalur "matikan cepat" di produksi
**Status:** Confirmed (belum ada mekanisme)
**Scenario:** Replay terbukti memuat PII → harus bisa dihentikan dalam hitungan menit, tanpa deploy.
**Recommendation:** Gating env `NEXT_PUBLIC_CLARITY_ENABLED` + endpoint config runtime (atau `Clarity.stop()` dipicu flag) + runbook. Jangan bergantung pada dashboard Clarity (butuh 1 jam untuk perubahan masking berlaku, tidak retroaktif).
**Evidence:** Masking Content: *"Changes to masking settings affect new recordings and could take up to one hour to be reflected. Masking changes can't be applied retroactively."*

### C-11 · P2 · REQUIREMENT GAP — Tidak ada policy internal: siapa boleh akses recordings Clarity
**Status:** Confirmed (belum ada)
**Recommendation:** Batasi member project ke 3–5 orang, wajib MFA, review akses kuartalan; recordings = dataset sensitif.

### C-12 · P2 · RISK — Rekaman lintas tenant: satu project Clarity = semua tenant bercampur
**Status:** Confirmed (by design)
**Impact:** Satu playback bisa berisi data tenant A dan tenant B dalam alur yang sama; filter hanya berbasis tag yang kita kirim sendiri.
**Recommendation:** Jangan pernah mengirim nama tenant/nomor kontak ke tag. Reporter harus sadar konteks lintas-tenant saat menganalisis.

### C-13 · P3 · OPERABILITY — API export Clarity sangat terbatas untuk analisis kustom
**Status:** Confirmed
**Evidence:** Data API: maksimum 10 request/project/hari, 1000 baris/request (Microsoft Q&A, lihat §9 Evidence).
**Recommendation:** Jangan merancang dashboard internal bergantung pada Clarity API; gunakan export/copy untuk analisis ad-hoc saja.

### C-14 · P3 · DESIGN FLAW — Clarity tidak merekam isi canvas / iframe third-party
**Status:** Confirmed (documentation)
**Impact:** Pay-widget (iframe) & komponen berbasis canvas tidak akan muncul → jangan interpretasikan heatmap kosong sebagai "tidak ada interaksi".
**Recommendation:** Catat batasan ini di dokumen analis.

### C-15 · P3 · OPERABILITY — Hanya satu mode masking per project, perubahan tidak retroaktif
**Status:** Confirmed
**Impact:** Bila dilakukan pilot `Relaxed` di satu route, seluruh project ikut.
**Recommendation:** Kunci `Strict`; gunakan per-selector unmask, bukan mode global.

### C-16 · P3 · RISK — Retensi 30 hari (playback) / 9 bulan (click, favorited) tidak sesuai "trace 6 bulan" bila dibutuhkan
**Status:** Confirmed
**Evidence:** Data Retention (Learn, update 2026-06-30): Playback 30 hari; Click data & sessions labeled/favorited 9 bulan; hapus permanen, tidak bisa dipulihkan.
**Recommendation:** Bila analisis butuh >30 hari, favoritkan sesi relevan (9 bulan) atau ekspor ringkasan.

### C-17 · P3 · RISK — Kebijakan Clarity berubah (data digunakan untuk research & development)
**Status:** Unknown (butuh verifikasi legal terkini)
**Evidence:** Perubahan terms Clarity — data digunakan untuk research & development (dikutip dari diskusi publik r/microsoft365; belum diverifikasi ke dokumen legal resmi). Catatan dokumen Learn: "Clarity tidak menjual data", beroperasi sebagai **data controller** — bukan processor untuk kami.
**Impact:** Status "data controller" berarti Microsoft menentukan tujuan pemrosesan; ini mengubah analisis DPA.
**Recommendation:** Legal review terhadap *Terms of use* + Microsoft Privacy Statement versi berjalan sebelum go-live.

### C-18 · P3 · RISK — Script pihak ketiga menambah attack surface CSP
**Status:** Confirmed
**Location:** `apps/api-gateway/src/main.ts:54` — `helmet()` default (API only; tidak mempengaruhi FE). FE tidak memiliki CSP sama sekali.
**Evidence:** `libs/security/src/lib/constants/security.constants.ts:90-99` (`SECURITY_HEADERS` dengan `default-src 'self'`, `X-Frame-Options: DENY`) **tidak dipakai** — grep `SECURITY_HEADERS` = 0 referensi. Jadi CSP belum aktif di mana pun.
**Implication:** Clarity tidak "merusak CSP" karena CSP belum ada; tapi bila CSP nanti dibuat, `clarity.ms` wajib masuk `script-src`/`connect-src`.

### C-19 · P3 · REQUIREMENT GAP — Belum ada definisi sukses: pertanyaan desain apa yang ingin dijawab
**Status:** Confirmed
**Impact:** Tanpa definisi, Clarity menjadi pengumpul data tanpa tujuan (dan risiko PII tanpa manfaat).
**Recommendation:** Tetapkan 3–5 pertanyaan (contoh: "agent menemukan tombol assign dalam <5 detik?", "form broadcast gagal di step mana?", "onboarding drop-off di step mana?") dan metrik jawabannya sebelum pemasangan.

### C-20 · P2 · DESIGN FLAW — Dipasang di root layout = aktif juga pada route yang harus dilarang
**Status:** Confirmed (struktur)
**Location:** `apps/omnichannel/app/[locale]/layout.tsx:61-72` — root layout memuat `GoogleAnalytics` untuk SEMUA route, termasuk `(auth)`, `(main)`, `/t/[token]`, `/csat/[token]`.
**Impact:** Bila Clarity mengikuti pola yang sama, halaman token publik dan halaman login otomatis terekam. Memilih "exclude" harus dilakukan secara eksplisit (pindahkan script ke layout terpisah atau pakai allowlist path).
**Recommendation:** Pasang Clarity di `(main)/layout.tsx` + `(auth)/layout.tsx` (setelah consent), **bukan** di root. Route `/t/` dan `/csat/` di luar keduanya.

### C-21 · P3 · RISK — Clarity tidak merespons sinyal Do-Not-Track, tapi mendukung Global Privacy Control
**Status:** Confirmed (FAQ)
**Recommendation:** Jika ingin menghormati preferensi privasi, gunakan GPC/consent API; jangan mengandalkan DNT.

### C-22 · P3 · RISK — Recording browser = vektor exfiltrasi bila viewer Clarity dikompromikan
**Status:** Possible
**Impact:** Data replay sensitif pada akun Microsoft = target kredensial phishing.
**Recommendation:** MFA wajib untuk semua member project; audit akses.

---

## Data & Privacy Matrix (ringkas)

| Aspek | Fakta (sumber: Learn/MS docs) | Konsekuensi SatuInbox |
|---|---|---|
| Biaya | Gratis selamanya, tanpa batas trafik | Tidak ada penghalang komersial |
| Limit rekaman | 100.000 sesi/project/hari | Cukup; langit-langit hanya relevan pada skala enterprise besar |
| Retensi | Playback 30 hari; click data & favorited 9 bulan; dihapus permanen | Analisis historis terbatas |
| Lokasi data | Microsoft Azure; pelanggan EU kontrak dengan Microsoft Ireland (MIOL) + SCC | **Region aktual untuk akun Indonesia = Unknown** (perlu konfirmasi akun/produk) |
| Peran | Clarity = **data controller**; Microsoft punya akses data | DPA standar customer→processor tidak otomatis berlaku; perlu telaah legal |
| Cookie | `_clck`, `_clsk` (first-party) + `CLID`, `MUID`, `MR`, `SM`, `ANONCHK` (third-party, advertising/operasional) | Wajib disclosure; third-party cookie = bahan bakar iklan Microsoft |
| DNT | Tidak direspons; GPC didukung | — |
| Batasan audiens | **Tidak boleh** untuk situs/aplikasi yang menargetkan <18 tahun | Relevan bila ada tenant dengan pengguna anak (mis. edukasi) → endorsement? |
| Consent | Enforcement EEA/UK/CH sejak 31 Okt 2025; Consent Mode default `denied`; consent valid s.d. 9 bulan | Audience Indonesia = tidak diwajibkan, tapi disclosure wajib |
| Deletion | Hanya bisa hapus seluruh project | Tidak ada selective purge |
| Masking | Strict/Balanced(default)/Relaxed; input box & dropdown selalu ter-mask; perubahan hingga 1 jam & tidak retroaktif | `Strict` wajib; verifikasi wajib |
| Batasan capture | Tidak bisa merekam isi canvas & third-party iframe | Pay-widget aman; heatmap kosong ≠ tanpa interaksi |
| DNT/opt-out | Ada opt-out via Digital Advertising Alliance | — |

---

## Recommended Implementation Shape (bila PROCEED_WITH_CAUTION diterima)

> Belum ada baris kode yang diubah. Ini kerangka untuk fase coder setelah Gate A/B.

1. **Dependency:** `@microsoft/clarity` (npm, v1.0.2, zero dependencies) — **atau** `<Script>` seperti `GoogleAnalytics` yang sudah ada. Direkomendasikan npm agar `setTag`/`identify`/`stop` typed, tapi `<Script>` lebih konsisten dengan pola repo. Keputusan = Eng Lead (OQ-07).
2. **Env:** `NEXT_PUBLIC_CLARITY_PROJECT_ID` (non-secret), `NEXT_PUBLIC_CLARITY_ENABLED` (gating default OFF di dev/QA, ON di prod setelah approval).
3. **Komponen** `components/molecules/MicrosoftClarity.tsx`: client component, `usePathname()` → allowlist/denylist (denylist: `/t/`, `/csat/`, `/coding-*`, `/login` bila diputuskan). Init `Strict` + `consentV2({analytics_Storage: <state>, ad_Storage: 'denied'})`.
4. **Tagging:** `setTag('role', …)`, `setTag('plan', …)`, `setTag('platform', …)`; `identify(hash(userId))` — tidak ada email/nama/tenant.
5. **Masking markup:** `data-clarity-mask="True"` pada root container chat list, composer, contact detail, tabel billing, member list. `data-clarity-unmask` hanya untuk label tombol/navigasi (allowlist minimal).
6. **Kill switch:** env flag + endpoint config runtime; runbook "matikan Clarity" (aset: siapa bisa, langkahnya, verifikasi).
7. **QA harness:** string canary di data test; probe: `window.clarity` ada, 1 POST ke `clarity.ms/collect`, playback tidak memuat canary.

**Alternatif vendor yang perlu dibandingkan sebelum memutuskan (bukan scope analisis ini):** PostHog (self-host → data tetap di infra sendiri, replay on-prem), OpenReplay, Matomo (self-host, heatmap tanpa replay DOM). Bila kendala utama adalah "data pelanggan tidak boleh keluar", self-host adalah jalur yang berbeda secara fundamental.

---

## Requirement Gaps

| ID | Gap | Why it matters | Blocking? |
|---|---|---|---|
| RG-01 | Definisi sukses/tujuan analisis belum ada | Menentukan cakupan surface & mode masking | Yes |
| RG-02 | Kebijakan internal akses recordings & MFA belum ada | Recording = dataset sensitif | Yes |
| RG-03 | Kebijakan retensi SatuInbox vs retensi Clarity (30 hari/9 bulan) belum ditetapkan | Ekspektasi investigasi insiden | No |

---

## Open Questions / Decisions Needed

### Untuk PM (Dany) — keputusan produk
| ID | Pertanyaan | Opsi | Rekomendasi |
|---|---|---|---|
| OQ-P1 | Cakupan v1: `apps/omnichannel` saja, atau termasuk `apps/widget`? | A: omnichannel saja · B: + widget | **A** (widget tidak boleh dulu) |
| OQ-P2 | Conversation room: replay atau heatmap saja? | A: heatmap only · B: replay dengan masking agresif + pilot | **A** untuk v1 |
| OQ-P3 | Consent banner: mau dicakup sekarang (GA4 + Clarity) atau Clarity dulu? | A: tunda Clarity sampai banner ada · B: banner sekarang · C: Clarity tanpa banner (Indonesian audience) | **B**, karena GA4 sudah memasang cookie hari ini tanpa disclosure |
| OQ-P4 | 3–5 pertanyaan desain yang harus dijawab (RG-01) | — | Isi sebelum coder |

### Untuk Eng Lead (Naftal) — keputusan teknis
| ID | Pertanyaan | Catatan |
|---|---|---|
| OQ-T1 | npm `@microsoft/clarity` vs `<Script>` manual? | Konsistensi repo = `<Script>`; API filtering = npm |
| OQ-T2 | Route deny-list final: `/t/*`, `/csat/*`, `/conversation/*` (replay)? | Perlu keputusan atas OQ-P2 |
| OQ-T3 | Kill switch: env flag saja (butuh redeploy) atau runtime config? | Runtime lebih aman; butuh tambahan |
| OQ-T4 | Budget performa: TBT delta maksimum yang dapat diterima? | Zero-tolerance default user → usulkan <2% |

### Unknown / Verify (harus dikonfirmasi sebelum Gate B)
| ID | Yang harus diverifikasi | Cara |
|---|---|---|
| U-01 | Region penyimpanan data untuk akun Clarity milik SatuInbox | Konfirmasi saat membuat project + tanya Microsoft/dukungan |
| U-02 | Status "data controller" vs DPA dari Microsoft | Legal review Terms of Use + Privacy Statement versi berjalan |
| U-03 | Apakah ada tenant SatuInbox yang melayani pengguna <18 tahun | Data PM/sales |
| U-04 | Perubahan terms terkait "research & development" | Legal update |
| U-05 | Kinerja aktual di conversation page (200+ pesan) | Probe Chrome Performance sebelum Gate B |

---

## Verification log (apa yang benar-benar dicek)

| Klaim | Cara dicek | Hasil |
|---|---|---|
| FE app punya GA4 di root layout, tanpa consent | `read_file apps/omnichannel/app/[locale]/layout.tsx` + grep `consent` (0 hit) | Confirmed |
| Widget app tanpa analytics | `read_file apps/widget/app/[locale]/layout.tsx` | Confirmed |
| Route token publik ada di `apps/omnichannel` | `find app -name page.tsx` | Confirmed (`/t/[token]`, `/csat/[token]`) |
| CSP belum aktif di BE/FE | grep `SECURITY_HEADERS` = hanya definisi; `helmet()` default di `main.ts:54` | Confirmed (CSP `default-src 'self'` = konstanta mati) |
| BE stack tidak relevan | grep `clarity` di BE = 0 | Confirmed |
| Pay-widget = script eksternal | `components/molecules/WidgetPayment.tsx` | Confirmed |
| Bubble merender konten sebagai text node | `MessageItem.tsx:38-51` | Confirmed |
| Fakta vendor (retensi, cookie, masking, limit, deletion) | Fetch dokumentasi Learn/MS (2026-12-01) | Confirmed |
| Perilaku Clarity di SatuInbox | — | **Tidak diuji** (belum dipasang) |
| Region data akun | — | **Unknown** |

---

## Risk Register (ringkas, prioritas pemulihan)

| # | Risiko | Prob | Dampak | Deteksi | Mitigasi |
|---|---|---|---|---|---|
| R1 | Isi chat terekam | Tinggi (jika replay aktif) | Sangat tinggi | Canary string + review playback | Replay off / masking strict |
| R2 | Token publik bocor ke analitik | Tinggi | Tinggi | Filter Page di dashboard | Deny-list route |
| R3 | Cookie tanpa konsen | Kepastian (status quo) | Sedang–tinggi | Cookie check | Consent Mode / banner |
| R4 | Retensi 30 hari tidak cukup | Sedang | Rendah | — | Favoritkan sesi / ekspor |
| R5 | Noise data (project ID publik) | Sedang | Rendah | Anomali volume | Project terpisah per env |
| R6 | Rollback lambat | Sedang | Sedang | — | Kill switch + runbook |

---

## Recommendation / Next Action

**Decision: PROCEED_WITH_CAUTION**

Boleh lanjut ke PRD (fase requirements) dengan lingkup minimal, bukan penuh. Urutan aman:

1. **PM:** jawab OQ-P1…P4 (terutama RG-01 definisi sukses) → update Change Intake Brief v1.1 dengan surface lock.
2. **Eng Lead:** pilih OQ-T1…T4.
3. **Legal:** telaah U-01/U-02/U-04 (data controller, region, terms).
4. **Baru** tulis PRD (`PRD/Infra/prd-microsoft-clarity.md`) + traceability + QA pre-implementation.
5. Gate A → Gate B (freeze) → coder → QA → pilot 30 hari → evaluasi.

Bila salah satu dari tiga kondisi berikut muncul, ubah ke **HOLD_FEATURE**: (a) legal menilai "data controller" tidak dapat diterima untuk data pelanggan, (b) tidak ada consent mechanism yang disetujui namun PM menuntut replay di area chat, (c) budget performa conversation tidak terpenuhi.

---

## Change Log

| Date | Change | Author |
|---|---|---|
| 2026-12-01 | v1.0 — initial Assessment Report (analysis-only, no code change) | Dany Christian |
