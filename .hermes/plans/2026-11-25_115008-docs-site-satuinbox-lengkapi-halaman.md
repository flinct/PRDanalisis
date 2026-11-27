# Plan — Melengkapi Seluruh Halaman Docs Site SatuInbox

> **Artifact:** Implementation Plan (prototype)
> **Target file:** `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html`
> **Owner:** Dany Christian (PM) · **Author plan:** Hermes (Analyst)
> **Version:** v1.0 · **Tanggal:** 2026-11-25
> **Status:** PLAN — belum eksekusi
> **Acuan governance:** `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-change-intake-brief.md` (v1.0) + `Assessments/reference/2026-11-17-qiscus-omnichannel-docs-benchmark-and-satuinbox-docs-plan.md` (v1.1)

**Goal:** Semua halaman di navigasi docs site punya isi nyata (bukan stub "Konten sedang disusun"), disusun dari sumber internal yang bisa diverifikasi (PRD V2 / Feature List / Release notes), tanpa mengarang langkah untuk fitur yang belum developed.

**Architecture:** tetap **satu file standalone** (tanpa build step, buka via `file://`) dengan model `SECTIONS` (nav) + `PAGES` (body) + router hash yang sudah ada. Yang ditambah hanya: helper penulis konten, metadata sumber per halaman, dan 6 halaman baru untuk menutup gap IA.

---

## 1. Kondisi sekarang (hasil audit file)

| Ukuran | Nilai |
|---|---|
| Ukuran file | 33.948 byte (~34 KB) |
| Total halaman di nav | 38 (10 seksi A–J) |
| Sudah ada isi | 4 → `pengenalan`, `quick-start`, `chat-list`, `langganan` |
| Stub (`status:'dev'`, tampil "Konten sedang disusun") | **32** |
| Teaser `Soon` (renderer sudah menangani) | 2 → `related-merge`, `coming-soon` |

**Kesimpulan:** pekerjaan inti = menulis 32 body halaman + merapikan 2 halaman Soon.

### 1.1 Gap IA vs plan benchmark v1.1 (halaman yang belum ada di nav)

| Topik di plan v1.1 | Ada di nav? | Rekomendasi |
|---|---|---|
| B4 Detail Percakapan (drawer: tag, custom attribute, timeline) | ❌ | **Tambah halaman** — dipakai tiap hari oleh agen |
| B7 WhatsApp Group (grup, reply privately, mention) | ❌ | Jadi **section di dalam** `wa-web` (jangan halaman sendiri) |
| B8 Macros / Quick Reply & Tag | ❌ | Jadi **section di dalam** `chat-room` |
| D4 Ticket Room, D5 Membuat Ticket, D6 Bulk Reply & Export | ❌ | D5+D6 → **section** di `ticket-list`/`ticket-detail`; D4 → section di `ticket-detail` |
| D7 Ticket Workflow Settings (type/stage/custom attribute/SLA reminder) | ❌ | **Tambah halaman** — audiens Admin, tidak nyambung di halaman lain |
| D8 View Scope per role (Ambil Tiket, queue) | ❌ | Section di `ticket-list` |
| E3 Visit Management (approve/reject, duplicate warning) | ❌ | **Tambah halaman** — modul Sales sudah live |
| G6 Laporan Offline & Advanced Export | ❌ | Section di `analitik-role` |
| H3 Autentikasi & Password (login, reset, ganti password) | ❌ | **Tambah halaman** — pertanyaan support paling sering |
| H6 Shipping credential, H8 Media & Transcript | ❌ | Section di `organisasi` |
| J3 Open API request log & audit log | ❌ | Section di `open-api` |
| J6 Verifikasi & keamanan webhook | ❌ | Section di `webhook-ticket` |
| I2 FAQ & Troubleshooting (tabel pesan error → arti → solusi) | ❌ | **Tambah halaman** — nilai support tertinggi |

**Total halaman target: 38 + 6 baru = 44** (`detail-percakapan`, `ticket/workflow-setting`, `kontak/visit`, `setting/autentikasi`, `lainnya/faq-troubleshooting`, + halaman Soon `coming-soon` ditulis ulang sebagai daftar fitur mendatang).

---

## 2. Keputusan yang saya kunci (default — bisa kamu override)

| # | Pertanyaan | Default yang dipakai plan ini | Alasan |
|---|---|---|---|
| D1 | Tambah 6 halaman baru? | **Ya**, 6 seperti tabel §1.1 | Tanpa itu nav punya lubang yang membuat docs terasa tidak lengkap |
| D2 | Terjemahan EN sekarang? | **Belum.** Konten ID dulu; mekanisme `en` disiapkan | 32 halaman × 2 bahasa dalam satu batch = risiko kualitas. EN = fase terpisah |
| D3 | Verifikasi ke dev-app sekarang? | **Belum.** Semua halaman hasil tulis tetap `status:'dev'` dengan chip "belum diverifikasi dev-app" | dev-app bisa lebih baru dari repo PRD — jangan klaim "Tersedia" sebelum dicek |
| D4 | Halaman `coming-soon` | Daftar 10 fitur 🔴 dari `Memory/comprehensive-undeveloped-features-analysis.md`, **tanpa tanggal rilis** | Konsisten dengan keputusan PM #5 (flag Soon tanpa komitmen tanggal) |
| D5 | Screenshot/gambar? | Tidak ada aset gambar. Ilustrasi pakai blok `.mock` yang sudah ada (baris + dot + chip) | File harus tetap 1 file standalone & bebas PII |
| D6 | Struktur file | Tetap 1 file. Tidak dipecah jadi folder `pages/*.js` | Prototype masih di tahap review, buka-dobel-klik lebih penting |

**Yang masih benar-benar terbuka (tidak menghambat penulisan):** OQ-01/OQ-02 (hosting landing), OQ-03 (target link pricing — sudah diwakili switcher di bilah prototype), OQ-05 (batas publikasi endpoint Open API → halaman `open-api` memakai contoh generik, tanpa endpoint internal), OQ-06 (status 🟡 WA API/Telegram/TikTok → default: ditulis sebagai batasan, badge `Draf`, bukan `Soon`).

---

## 3. Aturan penulisan (non-negotiable, biar tidak jadi konten palsu)

1. **Satu fakta = satu sumber.** Tiap halaman wajib punya chip meta `Sumber: <file>` yang menunjuk file nyata di repo (bukan "PRD" generik). Kalau fakta tidak ada di sumber → jangan ditulis.
2. **Kerangka baku per halaman** (diadaptasi dari plan §3, dipangkas agar tidak bertele-tele):
   `lead` 1–2 kalimat → chip meta (Peran · Sumber · Status verifikasi) → `Apa itu` → `Kapan dipakai` (3 bullet) → `Sebelum mulai` (prasyarat) → `Langkah` (`.steps`, hanya untuk fitur live) → `Aturan & Batasan` → `Pesan error umum` + `FAQ` (bila ada sumbernya) → `Halaman terkait`.
3. **Fitur 🔴 tidak boleh punya langkah penggunaan.** Hanya `<div class="callout soon">` teaser. Daftar 🔴: Collaborator, Snooze Conversation, Related Conversations, Related Tickets & Merge, WA Group Mention, Auto-reply, Import Modes, Anti-spam, Room Reminder, Hold/Resume.
4. **Area open risk tidak dijabarkan:** perilaku Hold/Snooze vs SLA pause, dan perilaku reopen SLA. Halaman `sla-percakapan` hanya memuat rumus kanonik (T1–T4, FRT/RLT/TTC/Wait Time) dari `Memory/global-memory.md` §Conversation SLA.
5. **Tidak ada harga/limit biaya** di halaman mana pun. Semua ke Comm pointer `langganan`.
6. **Tanpa PII.** Nama dummy Indonesia fiktif, nomor `0812-0000-xxxx`, email `@contoh.id`. Tidak ada data dev/prod nyata.
7. **Semua link internal pakai slug yang benar-benar ada** (`#/<seksi>/<slug>`) — divalidasi otomatis (§7).
8. **Setiap `h2` punya `id`** agar TOC kanan terisi (helper `H.h2` men-generate id dari teks).
9. **Status tetap jujur:** `ok` = isi + terverifikasi dev-app (hanya 4 halaman lama), `dev` = sudah ditulis tapi belum diverifikasi, `soon` = fitur belum ada.

### 3.1 Helper yang ditambahkan (supaya 44 halaman tidak menulis HTML berulang)

Diletakkan **di atas** `const PAGES` (harus dievaluasi lebih dulu), dan `TITLE` map dibangun tepat setelah `SECTIONS` (karena `rel()` butuh slug→judul, sementara `flat`/`findItem` baru ada di bawah):

```js
const TITLE = {};                      // slug -> {id, en, section}
SECTIONS.forEach(s => s.items.forEach(i => TITLE[i.slug] = {id:i.title.id, en:i.title.en, section:s.id}));

const H = {
  meta:  chips => `<div class="meta">${chips.map(c=>`<span>${c}</span>`).join('')}</div>`,
  h2:    (t,id) => `<h2 id="${id||t.toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'')}">${t}</h2>`,
  steps: arr  => `<ol class="steps">${arr.map(s=>`<li>${s}</li>`).join('')}</ol>`,
  tbl:   (head, rows) => `<table><thead><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr></thead><tbody>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</tbody></table>`,
  note:  (kind,t,b) => `<div class="callout ${kind||''}"><b>${t}</b>${b}</div>`,
  faq:   arr  => `${H.h2('FAQ','faq')}${arr.map(([q,a])=>`<h3>${q}</h3><p>${a}</p>`).join('')}`,
  rel:   slugs => `${H.h2('Halaman terkait','terkait')}<ul>${slugs.filter(s=>TITLE[s]).map(s=>`<li><a href="#/${TITLE[s].section}/${s}">${TITLE[s].id}</a></li>`).join('')}</ul>`
};
```

`BODY[slug]` ditulis sebagai template literal yang memanggil `H.*`. Estimasi 1,2–2,5 KB per halaman → file akhir ±110–130 KB (masih nyaman untuk `file://`).

---

## 4. Fase eksekusi

Tiap fase = satu batch kerja + satu probe verifikasi. Urutan mengikuti plan v1.1 §4 (fondasi → core user → channel/ticket → outbound/insight → admin/dev → pendukung) supaya konsisten dengan dokumen yang sudah disetujui PM.

### Fase A — Fondasi (2 halaman)

| slug | Judul | Sumber | Outline h2 |
|---|---|---|---|
| `konsep-istilah` | Konsep & Istilah | `Memory/global-memory.md` (§Domain, Contact, Room Chat, Chat List, SLA), `Feature List` §3–§5 | Percakapan vs Room vs Ticket · Channel vs Account Channel · Kontak & Participant · Team Inbox · Status percakapan · Istilah SLA (FRT/RLT/TTC/Wait Time) · Tabel istilah ID↔EN |
| `peran-akses` | Peran & Hak Akses | `Feature List` §2, §18; `PRD/Masking/*` | Tiga peran bawaan · Matriks menu × peran · Cakupan data (own/team/all) · Masking email & telepon · Yang tidak bisa diubah sendiri |

### Fase B — Inbox & Percakapan (5 halaman: 4 stub + 1 baru)

| slug | Judul | Sumber | Catatan isi |
|---|---|---|---|
| `filter-cari` | Filter & Pencarian | `Feature List` §3; `PRD/Conversationv2/global search/PRD - Global Search (Conversation + Ticket).md` | Filter channel/tag/assignee/team/tanggal · scope search ikut RBAC · global search lintas conversation+ticket |
| `chat-room` | Chat Room | `Feature List` §5; `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Room.md`; `Release notes/v2.8.3-user.md` | Kirim teks/media · reply & quote · edit/hapus/pin · typing indicator · retry gagal kirim · cari dalam room · **section** Quick Reply/Macro + Tag · catatan internal |
| `assignment` | Penugasan & Aksi Massal | `Feature List` §4; `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Get New Conversation (Agent Pull Queue).md`; `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Ownership Decoupling (Team Inbox x Channel Numbers).md` | Assign/unassign/assign-to-me · round-robin & auto-pull (login burst, close replacement, cron 15 menit) · bulk: close/reopen/star/pin/spam/read |
| `team-inbox` | Team Inbox | `Feature List` §19; `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Team Inbox Navigation.md`; `PRD Ticket - Team Inbox Member Drawer and Online Status HUD.md` | Konsep grup channel+member · icon/warna · routing · member drawer + status online |
| **`detail-percakapan`** (baru) | Detail Percakapan | `PRD/Conversationv2/PRD Ticket - Omnichannel Inbox - Conversation Detail.md`; `PRD Ticket - Conversation Custom Attributes (Single + Collections).md` | Panel detail: kontak, assigned/team, tag, custom attribute, riwayat, timeline event · relasi (label sistem) |

### Fase C — Channel (5 halaman)

| slug | Sumber | Catatan isi |
|---|---|---|
| `channel-ringkasan` | `Feature List` §11, §22 | Hierarki platform → account channel → team inbox · main account · restore/hapus · channel mana yang berbayar (pointer ke `langganan`, tanpa angka) |
| `wa-web` | `PRD/Whatsapp web v2/PRD Satuinbox V2 (1–6).md`; `PRD WA Web - Group Visibility (Fase 1).md`; `Release notes/v2.8.3-user.md` | Scan QR · sesi & relogin · batasan koneksi · **section** Grup WhatsApp (visibilitas grup yang diikuti, reply privately) · flag: WA Group Mention = `Soon` |
| `wa-api` | `PRD/Add ons/Whatsapp official/*`; `PRD/Broadcast/prd-whatsapp-api-template-builder.md` | Embedded signup/OAuth · template wajib · **jendela 24 jam** · batasan pengiriman · status: belum semua setting FE final (badge `Draf`, bukan langkah detail yang belum pasti) |
| `livechat-widget` | `PRD/Widget/PRD Widget.md`; `Feature List` §12–§13 | Pasang script · topic/subtopic · form pra-chat · resume session · CSAT bubble · transcript · branding/launcher/suara |
| `email-ig-messenger` | `PRD/Add ons/Facebook messager/*`; `Feature List` §11 | Email IMAP/SMTP (batasan) · Instagram DM · Messenger · Telegram & TikTok: **satu section batasan + `Soon`**, tanpa langkah |

### Fase D — Ticket & Kontak (8 halaman: 6 stub + 2 baru)

| slug | Sumber | Catatan isi |
|---|---|---|
| `ticket-ringkasan` | `PRD/ticketv2/PRD Ticket - Ticketing V2.md`; `PRD/Conversationv2/PRD Ticket - Ticketing V2.md` | Kapan conversation jadi ticket · perbedaan SLA · alur status |
| `ticket-list` | `PRD/ticketv2/PRD Ticket - Ticket List Page (Tabs, View Settings, Filters, Search, Bulk Actions, Bulk Reply).md` | KPI strip · kolom & view setting · tab per tipe · filter/search · bulk reply & export · view scope per role (Ambil Tiket/queue) |
| `ticket-detail` | `PRD/ticketv2/PRD Ticket - Ticket Detail.md`; `PRD Ticket - Ticket Room.md`; `PRD Ticket - Create Ticket Consistency Patch.md` | Sidebar & stage · SLA chip · custom attribute · Ticket Room (balas pelanggan vs catatan internal, mention) · membuat ticket (manual / dari percakapan / dari bubble) |
| `ticket-sla` | `PRD/SLA conversation n ticket/PRD Ticket - SLA ticket.md`; `PRD/Conversationv2/PRD - SLA Engine Contract (Conversation x Ticket).md` | Metrik ticket · pause saat *Waiting on Customer* · siklus reopen (level tinggi, tanpa janji perilaku yang belum final) |
| **`ticket-workflow-setting`** (baru) | `Feature List` §19–§20; `PRD/ticketv2/*` (type, stage, custom attribute) | Buat tipe & stage ticket · custom attribute · SLA reminder · siapa yang boleh ubah |
| `kontak` | `PRD/Contact/PRD Contact.md`; `PRD Contact - context and visibility.md`; `prd-sync-contact-third-party.md` | List & tambah/edit · duplicate check (normalisasi nomor) · riwayat percakapan · visibility/context · sync pihak ketiga |
| `leads` | `PRD/Sales/*`; `Feature List` §8 | Pipeline & stage · nilai deal · aktivitas & jadwal follow-up · konversi |
| **`kontak/visit`** (baru) | `PRD/Sales/*`; `Feature List` §8 | Rencana visit · check-in · approve/reject · peringatan duplikat |

### Fase E — Broadcast + SLA/CSAT/Analytics (7 halaman)

| slug | Sumber | Catatan isi |
|---|---|---|
| `broadcast-ringkasan` | `PRD/Broadcast/PRD Broadcast.md` | WA Web vs WA API · kapan pakai · batasan opt-out |
| `broadcast-kirim` | `PRD Broadcast - Create.md`, `draft list.md`, `Message list.md`, `approval workflow.md` | Audience (kontak/manual/area/upload) · variable · draft · schedule · retry · approval (maker-checker bila aktif) |
| `template` | `PRD Broadcast - create template.md`, `template list.md`; `prd-whatsapp-api-template-builder.md` | Buat/edit template · submit review Meta · kategori/bahasa/variabel · status template |
| `broadcast-analitik` | `PRD/Analytics/PRD Analytics - broadcast.md`; `Release notes/v2.8.3-user.md` | Per kampanye vs per penerima · metrik terkirim/dibaca/gagal · export |
| `sla-percakapan` | `Memory/global-memory.md` §SLA; `PRD/SLA conversation n ticket/PRD Conversation SLA.md`, `PRD Conversation RLT.md` | Definisi T1–T4 & FRT/RLT/TTC/Wait Time · office hours · warna ambang 50%/10% · **`callout warn`**: perilaku Hold/Snooze/reopen belum final |
| `csat` | `PRD/CSAT/PRD Setting - CSAT Inline Closing Survey.md`, `Auto Follow-up Ticket for Low CSAT.md`; `Feature List` §16 | Survey saat tutup percakapan · setelan per channel · link publik · auto follow-up CSAT rendah · analitik |
| `analitik-role` | `PRD/Analytics/*.md`; `Feature List` §14; `PRD/Analytics/Unique Inbound Clients (MUV)/*v1.3*` | Tab per peran (Admin/SPV/Agent) · Conversation/Ticket/Responsiveness/Member Performance · MUV · laporan offline & advanced export |

### Fase F — Settings + Developer + Pendukung (11 halaman: 7 stub + 4 baru/rewrite)

| slug | Sumber | Catatan isi |
|---|---|---|
| `organisasi` | `Feature List` §18, §20 (shipping credential), §23 (media/transcript) | Profil organisasi · bahasa · API key · shipping credential · shared media token & transcript publik |
| `notifikasi` | `Feature List` §17; `PRD/Notification/*` | Notifikasi in-app · grup notifikasi · filter & read/unread · email/mobile push (level perusahaan, tanpa env var internal) |
| `tim-shift` | `Feature List` §19 | Tim & member · jam kerja/office hours · away reason · shift |
| **`setting/autentikasi`** (baru) | `Feature List` §1; `PRD/Auth/new-auth-flow/*` | Login · verifikasi email · lupa/reset password · ganti password · sesi kedaluwarsa. **Tidak** menulis SSO/2FA (tidak ada di feature list) |
| `developer/overview` | `Feature List` §21; `PRD/OPEN API/*` | Siapa butuh · prasyarat · base URL (configurable, tanpa host `v2`) · pembagian Open API vs Webhook |
| `open-api` | `PRD/OPEN API/PRD OPEN API - conversation n ticket.md`, `ticket.md`, `Broadcast System.md`, `Broadcast list.md` | Buat API key · autentikasi · daftar resource (conversation, ticket, broadcast) · **section** request log & audit log (method/path/status/durasi/correlation ID/TTL) · contoh generik saja (OQ-05) |
| `webhook-ticket` | `PRD/Platform/PRD Platform - Inbound Message Outbound Webhook.md` | Event status ticket · payload · test endpoint · activate/deactivate · **section** verifikasi & keamanan (signature bila ada — kalau sumber tidak menyebut, tulis "belum tersedia") |
| `webhook-transkrip` | `PRD/Transcript email/*`; `PRD/Conversationv2/PRD Ticket - Live Chat Transcript Reply via Email and Auto Linked Conversation.md` | Event transcript livechat · payload · alur email transcript |
| `changelog` | `Release notes/v2.7.0..v2.8.3-user.md` | Satu `<h3>` per versi (`vX.Y.Z — tanggal`) + 3–6 bullet user-facing. Sumber ID-only |
| `coming-soon` (rewrite) | `Memory/comprehensive-undeveloped-features-analysis.md` | Tabel 10 fitur 🔴: nama · satu kalimat manfaat · area · **tanpa tanggal** |
| **`lainnya/faq-troubleshooting`** (baru) | `Memory/global-memory.md`, `Release notes/*-tech.md`, `Memory/qa-tooling.md` | Tabel pesan error → arti → solusi (chat tidak terkirim, QR gagal, template ditolak Meta, SLA tidak jalan, notifikasi tidak masuk) + FAQ umum |

### Fase G — Sanity UI (1 batch kecil, setelah F)

- Home: counter diubah jadi `44 halaman · 44 punya konten · 4 terverifikasi dev-app · 2 Soon`.
- Home "Start with" ditambah baris: Ticket, Broadcast, Developer webhook.
- Chip meta halaman `dev` ditambah `Belum diverifikasi di dev-app` supaya badge "Draf" terbaca sebagai status verifikasi, bukan "belum ditulis".
- Nav: badge `Draf` dipertahankan; halaman baru masuk urutan logis (bukan di akhir).

---

## 5. File yang berubah

| File | Perubahan |
|---|---|
| `prototypes/new prototype satuinbox/2026-11-17-docs-site-satuinbox.html` | **Satu-satunya file produksi.** +`TITLE`, +`H` helper (§3.1), +`PAGES` 38 entri, +6 item `SECTIONS`, +`renderHome` counter, +chip meta |
| `Assessments/cross-domain/docs-literacy-site/docs-literacy-site-content-matrix.md` | **Baru (opsional, disarankan).** Matrix 44 baris: slug · judul · sumber file · status verifikasi · fase. Jadi bukti "setiap halaman punya sumber" untuk reviewer Gate |
| `summary/2026-11-25-docs-site-lengkapi-halaman.md` | **Baru.** Summary session (wajib per `core/artifact-governance.md`) |

Tidak menyentuh PRD, Rules, Memory, atau prototype lain.

---

## 6. Urutan pengerjaan & estimasi

| Fase | Halaman | Beban tulis | Verifikasi |
|---|---|---|---|
| A | 2 | 1 batch | probe + link-check |
| B | 5 | 1 batch | probe + link-check |
| C | 5 | 1 batch | probe + link-check |
| D | 8 | 2 batch | probe + link-check |
| E | 7 | 2 batch | probe + link-check |
| F | 11 | 2–3 batch | probe + link-check + `node --check` |
| G | — | 1 batch | probe + screenshot |

Total ±9 batch tulis. Tiap batch = tulis body → jalankan probe → perbaiki → lanjut. **Tidak** menunggu konfirmasi per halaman (sesuai preferensi "langsung buat semua"), tapi saya laporkan tabel halaman selesai per fase.

---

## 7. Verifikasi (konkret, wajib lulus sebelum bilang selesai)

Skrip probe ditulis **di dalam repo** (`_probe_docs.py`), bukan `/tmp` (MSYS path tidak resolve untuk python native), lalu dihapus setelah selesai. Chrome: `C:\Program Files\Google\Chrome\Application\chrome.exe --headless=new --remote-debugging-port=9333 --remote-allow-origins=* --user-data-dir=<repo>/_cp_docs`, dijalankan dengan `C:/Python314/python.exe` + `websocket-client`.

| # | Asersi | Cara |
|---|---|---|
| V1 | Sintaks JS valid | ekstrak blok `<script>` terakhir → `node --check` → harus cetak `SYNTAX_OK` |
| V2 | Semua 44 slug render body | untuk tiap slug: set `location.hash`, tunggu `render()`, ambil `#main`.innerHTML; **gagal** kalau mengandung `Konten sedang disusun` atau `<h2` = 0 (kecuali slug `soon`) |
| V3 | Tidak ada link internal mati | kumpulkan semua `a[href^="#/"]` dari 44 halaman, cocokkan dengan daftar slug; 0 orphan |
| V4 | TOC terisi | setiap halaman dengan `h2` punya `#toc a` ≥ 2 |
| V5 | Badge nav benar | hitung `#nav .b-dev` = jumlah halaman `dev`; `#nav .b-soon` = 2 |
| V6 | Pencarian hidup | isi `#q` = `broadcast` → `#nav a` ≥ 3; isi `zzz` → tampil `searchEmpty` |
| V7 | Toggle EN tidak error | pasang `window.onerror` collector → klik `#lang-en` → 0 error, body tidak kosong |
| V8 | Tidak ada harga di docs | `grep -o 'Rp *[0-9]'` pada file = 0 hit (kecuali contoh generik payload yang disengaja) |
| V9 | Tidak ada langkah untuk fitur Soon | halaman `soon` tidak mengandung `class="steps"` |
| V10 | Ukuran file wajar | < 200 KB |

Bukti visual: screenshot 6 halaman perwakilan (pengenalan, chat-room, wa-web, ticket-detail, open-api, faq) via CDP `Page.captureScreenshot`, dikirim sebagai `MEDIA:` di laporan.

---

## 8. Risiko & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Konten "terlihat benar" tapi tidak ada di sumber | Kredibilitas docs rusak | Chip `Sumber:` per halaman + matrix §5; reviewer bisa cek satu per satu |
| dev-app lebih baru dari PRD | Docs usang sejak publish | Semua halaman baru tetap `dev` + chip "belum diverifikasi"; verifikasi dev-app jadi fase terpisah |
| Menjabarkan fitur 🔴 / area open risk | Klaim palsu + konflik dengan PM | Aturan §3.3 & §3.4, dicek V9 |
| Dua PRD kembar (Ticket V2 di `PRD/ticketv2` dan `PRD/Conversationv2`) | Isi bertentangan | `PRD/ticketv2` = acuan utama ticket; `Conversationv2` hanya untuk sisi conversation |
| Duplikasi isi antar halaman inbox | Docs bertele-tele & cepat basi | Satu fakta satu tempat: list→`chat-list`, room→`chat-room`, panel→`detail-percakapan`, penugasan→`assignment`; sisanya cross-link |
| File membengkak & sulit di-review | Review lambat | Helper §3.1, target < 200 KB (V10) |
| Menyentuh 4 halaman lama tanpa sengaja | Regresi halaman yang sudah OK | 4 slug itu tidak ditulis ulang; probe V2/V3 tetap mencakupnya |
| Probe CDP gagal (chrome/browser_exec tidak tersedia) | Verifikasi tidak jalan | Fallback: parse file + jalankan router di Node `vm` dengan stub DOM minimal, **plus** laporkan bahwa verifikasi visual belum dilakukan (jangan klaim terverifikasi) |

---

## 9. Acceptance checklist

- [ ] 44 halaman di nav; 0 halaman menampilkan "Konten sedang disusun"
- [ ] 6 halaman baru masuk seksi yang benar + urutan nav logis
- [ ] Setiap halaman punya chip `Sumber:` yang menunjuk file nyata
- [ ] 2 halaman Soon tetap teaser tanpa langkah; `coming-soon` berisi tabel 10 fitur
- [ ] 0 harga di seluruh file; 0 PII di contoh
- [ ] V1–V10 lulus, screenshot 6 halaman dilampirkan
- [ ] `docs-literacy-site-content-matrix.md` dibuat (44 baris) + summary session ditulis
- [ ] 4 halaman lama tidak berubah perilaku (render + link + TOC)

---

## 10. Change log

| Tanggal | Versi | Perubahan |
|---|---|---|
| 2026-11-25 | v1.0 | Plan awal: audit 38 halaman (32 stub), 6 halaman baru, 6 fase + sanity UI, 10 asersi verifikasi |
