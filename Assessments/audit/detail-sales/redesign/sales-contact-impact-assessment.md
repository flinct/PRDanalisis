# Assessment Report — Impact Modul Sales (Prospek) ke Area Lain (Contact + Member/Team/Settings/Notification/Search/RBAC/Statistic)

| Field | Value |
|---|---|
| Report ID | ASR-SALES-CONTACT-2026-10-27 |
| Tanggal | 2026-10-27 (rev 2026-10-27c: + flow per-area existing vs setelah perubahan; koreksi F-009/F-010) |
| Tipe | Impact / Risk Analysis (cross-domain) |
| Owner | Analyst |
| Author/PM metadata | Dany Christian |
| Status | Draft v1.0 (decision-bearing) |
| Decision taxonomy | **Proceed with conditions** |
| Source artefak | `prototypes/satuinbox-prototype/pages/{leads,contacts,visits,settings-lead-pipeline}.js`, `shared/data.js` |
| Lokasi | `Assessments/audit/detail-sales/redesign/sales-contact-impact-assessment.md` (corpus audit detail-sales/redesign) |
| Related | `sales-module-qa-assessment.md` (ERD CLIENT_CONTACT, GAP-001 no PRD), `prototype-vs-existing-deep-review.md` |
| Rule | `Rules/core/analysis-and-risk.md`, `Memory/global-memory.md`, skill `analyze` |

> Scope = analisa dampak *jika perubahan Sales di prototype diimplementasikan*. Prototype = spesifikasi UX, bukan kode produksi. Verifikasi produksi memakai audit code-verified `Assessments/audit/detail-sales/sales-module-qa-assessment.md`.

---

## 1. Executive Summary

Modul Sales (Prospek/Leads) di prototype menambah: pipeline stage dinamis dari Settings, Board+Table, Visit lifecycle, metrik konfigurable (value/count/quantity), aging/SLA lead, PIC-Unknown pool, dan **integrasi dua arah dengan Contact** (autocomplete lintas field + "Simpan ke daftar kontak"). Mayoritas fitur Sales **terisolasi** (collection `leads`, `visits`, `leadActivities` sendiri) dan **tidak** mengubah behavior modul lain.

**Satu titik sentuh terberat ke modul lain = Contact** (F-001/F-002), tapi **bukan satu-satunya.** Sales juga bergantung/menyentuh **Member/User directory** (`DB.agents`), **Team Inbox** (`teamId`), **Settings** (schema pipeline/segment/metric/SLA lead), **Notification**, **Global Search**, **RBAC roles**, dan **Statistic/Report**. Section 6 merinci impact non-Contact ini (F-007..F-013).

**Temuan paling material (F-001):** prototype memodelkan Sales contact = **Contact global yang sama** (satu `DB.contacts`). Produksi code-verified justru **memisahkan** `CLIENT_CONTACT` (CRM Sales) dari Contact global (customer/conversation), dan `LEAD.contact` adalah **embedded snapshot**, bukan foreign key. Mengimplementasikan model prototype apa adanya = meng-couple Sales ke Contact global → blast radius ke Conversation, Broadcast, dedup kontak, RBAC Sales-Area, dan beban write Contact. Ini melanggar prinsip user **"zero tolerance perf impact ke existing service"** dan canonical rule **"One global contact per customer / phone unique identifier"**.

Rekomendasi: **Proceed with conditions** — kunci keputusan model kontak Sales dulu (reuse Contact global vs CLIENT_CONTACT terpisah + snapshot) sebelum PRD/implementasi Prospek v1.

---

## 2. Scope & Context

- **In-scope:** titik integrasi Sales→Contact, side effect tulis/baca Contact, konsistensi identitas kontak, RBAC, performa.
- **Out-of-scope:** internal Sales (drag-drop board, funnel, visit approval) yang tidak menyentuh modul lain; review penuh PRD Contact/Conversation.
- **Affected modules:** Contact (utama), Conversation, Broadcast, RBAC/Sales-Area, Search global, Settings (lead pipeline).

### Peta integrasi Sales ↔ Contact (prototype)

| Arah | Fungsi | Evidence (leads.js) | Efek ke Contact |
|---|---|---|---|
| Baca | `findContact()`, `contactDatalist()` | scan `DB.contacts` lintas name/phone/email | read-only |
| Baca | `clFillContact()`, `saveContactField()` autofill | autofill phone/email dari match | read-only |
| Link | `contactId` di-set saat match | `saveContactField`, `saveCreateLead` | pointer Lead→Contact |
| **Tulis** | **`saveNewContact()`** | `dbAdd('contacts',{...channel:'manual'})` | **INSERT row Contact global baru** |

---

## 3. Evidence (FACT)

1. **FACT** — Lead menautkan Contact via `contactId` dan menyalin `contact/phone/email` ke dokumen lead. `saveContactField` set `{contactId:c.id, contact, phone, email}` (leads.js:865-880).
2. **FACT** — `saveNewContact` menulis dokumen baru ke collection Contact global: `dbAdd('contacts',{id,name,phone,email,channel:'manual',tags:[],lastActive})` (leads.js:891-899).
3. **FACT** — Contact global dipakai lintas modul: `conversations[].contactId` (data.js) dan `contacts.js` menghitung `DB.conversations.filter(cv=>cv.contactId===id)` sebagai "percakapan tercatat" (contacts.js:154,162).
4. **FACT** — Seed: 110 lead, **0** punya `contactId`; `contactId` justru melekat di `conversations` (c1–c8). Artinya lead lama tak tertaut; hanya lead baru via autocomplete dapat `contactId`.
5. **FACT** — Tidak ada normalisasi nomor / guard duplikat di prototype (`grep normaliz|duplicate|unique` = kosong di data.js/contacts.js/leads.js). `findContact` = exact-match case-insensitive, bukan normalized-phone.
6. **FACT (produksi)** — ERD code-verified: `LEAD }o--|| CLIENT_CONTACT`, `LEAD.contact` = **embedded object (snapshot)**; Add Lead memakai endpoint CRM terpisah `GET /client-contact/lead-picker`, `POST /client-contact`, `POST /client-contact/:id/reuse` — bukan `/contacts` (sales-module-qa-assessment.md:67-85,156-176).
7. **FACT (canonical)** — Memory: "One global contact per customer. Phone number unique identifier. Duplicate detection uses normalized phone number" (global-memory.md Contact + Resolved Decisions).
8. **FACT** — Field Contact yang dipakai Sales (`email`) ada di schema contact (data.js: `email`,`location`,`os`,`browser`) tapi **tidak dirender** oleh `contacts.js`. Sales mulai mengandalkan `email`; Contact UI belum mengeksposnya.
9. **FACT** — `channel` Contact enum di `contacts.js` = `whatsapp-api` / `whatsapp-web`. `saveNewContact` menulis `channel:'manual'` — **nilai di luar enum** filter Contact.

---

## 4. Findings

### F-001 — Model kontak Sales keliru di prototype (Contact global vs CLIENT_CONTACT) · CRITICAL · P0
- **type:** contradiction / architecture
- **evidence:** E2, E6, E7
- **classification:** FACT (prototype) + FACT (produksi ERD)
- **observation:** Prototype menulis & menaut Sales ke **satu Contact global**. Produksi memisahkan `CLIENT_CONTACT` dan menyimpan `LEAD.contact` sebagai snapshot.
- **analysis:** Jika implementasi mengikuti prototype, Sales men-share tabel Contact dengan Conversation/Broadcast. Setiap lead baru (sales-driven) menyuntik row ke Contact global yang tadinya hanya berisi customer dari channel nyata. Ini mengubah arti "Contact" (customer ber-channel) menjadi "customer + prospek manual".
- **impact:** Contact list membengkak prospek yang belum pernah chat; Broadcast audience bocor ke prospek; dedup phone bentrok; RBAC Sales-Area vs Contact visibility tercampur.
- **risk:** likelihood HIGH jika spesifikasi prototype dijadikan acuan langsung.
- **recommendation:** Pakai model produksi: entity Sales contact terpisah (`CLIENT_CONTACT`) + `lead.contact` snapshot; integrasi ke Contact global hanya via **link/picker eksplisit**, bukan auto-insert.
- **confidence:** HIGH

### F-002 — `saveNewContact` auto-insert ke Contact global tanpa dedup/normalisasi · HIGH · P1
- **evidence:** E2, E5, E7
- **observation:** Nama lead diisi → tombol "Simpan ke daftar kontak" → INSERT contact baru tanpa cek nomor sudah ada (normalized).
- **analysis:** Melanggar "phone unique / duplicate detection by normalized phone". Dua sales input nomor sama format beda (`0812…` vs `+62812…`) → dua Contact → race duplicate (open risk "Duplicate contact merge race condition").
- **impact:** Contact ganda, KPI/percakapan terpecah, Broadcast kirim dobel, merge manual.
- **recommendation:** Sebelum insert: normalisasi E.164 + lookup existing; jika match → link, bukan create. Jika tetap entity terpisah (F-001) masalah ini pindah ke CLIENT_CONTACT, severity turun.
- **confidence:** HIGH

### F-003 — `channel:'manual'` keluar dari enum Contact · MEDIUM · P2
- **evidence:** E9
- **observation:** Contact dibuat Sales bernilai `channel:'manual'`; filter Contact hanya kenal `whatsapp-api/whatsapp-web`.
- **impact:** Kontak sales-origin tak muncul di filter channel manapun → "hilang" dari Contact UI meski ada di DB; inkonsistensi reporting channel.
- **recommendation:** Definisikan sumber/origin kontak (`source: sales|conversation|import`) terpisah dari `channel`; atau jangan taruh sales contact di Contact global (lihat F-001).
- **confidence:** MEDIUM

### F-004 — Sales bergantung field Contact yang belum dieskpos Contact UI (`email`) · LOW · P3
- **evidence:** E8
- **observation:** Sales autofill/baca `email`; `contacts.js` tak menampilkan/meng-edit `email`.
- **impact:** Email bisa diubah Sales tapi tak terlihat/terkelola di Contact → sumber kebenaran email kabur.
- **recommendation:** Jika Contact jadi SoT email, ekspos di Contact UI; jika tidak, email milik CLIENT_CONTACT.
- **confidence:** MEDIUM

### F-005 — Hapus kontak di Contact tak sadar tautan Lead (dangling `contactId`) · MEDIUM · P2
- **evidence:** contacts.js `doDelete` → `dbRemove('contacts')` tanpa cek lead; leads.js baca `l.contactId`.
- **observation:** Contact `doDelete` tak mengecek lead yang menaut. Setelah hapus, lead menyimpan `contactId` menggantung.
- **analysis:** Inverse dari arah utama, tapi tetap cross-domain: aksi Contact merusak integritas Sales. (Sebaliknya `deleteLead` sudah membersihkan visits+activities, tapi tak menyentuh Contact — benar, karena Contact bisa shared.)
- **impact:** Lead detail menampilkan kontak yang sudah terhapus; snapshot `contact/phone` di lead jadi satu-satunya jejak.
- **recommendation:** Model snapshot (F-001) menyelesaikan ini: lead tetap punya salinan; `contactId` jadi referensi lunak. Tambah guard "kontak tertaut N lead" saat delete.
- **confidence:** MEDIUM

### F-006 — RBAC: Sales menulis Contact global lintas Sales-Area · MEDIUM · P2
- **evidence:** global-memory RBAC "Sales only sees Sales Area Context"; audit permission `client_contact:*`.
- **observation:** Auto-insert Contact global oleh Sales melewati boundary Sales-Area (Contact global = company-wide).
- **impact:** Potensi kebocoran lintas-divisi ("Cross-division visibility leakage" open risk) — kontak yang dibuat sales satu area muncul di Contact global semua area.
- **recommendation:** Scope tulis Sales ke CLIENT_CONTACT ber-permission `client_contact:*` (sudah ada di produksi), bukan ke Contact global.
- **confidence:** MEDIUM

---

## 5. Impact Analysis per Modul

| Modul | Impacted? | Mekanisme | Severity | Finding |
|---|---|---|---|---|
| **Contact** | **YA** | auto-insert + link + autofill baca/tulis | **CRITICAL** | F-001/002/003/005 |
| Conversation | YA (tidak langsung) | share `contactId`; lead-origin contact masuk Conversation contact pool | HIGH | F-001 |
| Broadcast | YA (tidak langsung) | "Broadcast depends on Contact visibility" → audience ikut membengkak | HIGH | F-001 |
| **Member/User directory** | **YA** | `assignee` = agent id; `assignee:'unknown'` nilai sintetis; hapus/nonaktif member → lead yatim | **HIGH** | **F-007** |
| **Team Inbox** | **YA** | lead `teamId` menunjuk team **support** (`t2`); Sales team ≠ support team | **MEDIUM** | **F-008** |
| **Settings** | **YA** | Sales runtime baca `leadStages/leadSegments/leadMetrics/leadSla`; remap stage by-position sudah ada tapi lossy | **MEDIUM** | **F-009** |
| **Notification** | **YA** | type `lead` + deep-link sudah terdaftar; **emitter event Sales belum ada** | **LOW** | **F-010** |
| **Global Search** | **YA (gap)** | search index conv/contact/ticket, **TIDAK** index lead/visit → Sales invisible di Cari | **MEDIUM** | **F-011** |
| **RBAC roles** | **YA** | hanya admin/spv/agent; role **Sales / Supervisor Sales** (produksi) tak ada di model role | **MEDIUM** | **F-012** |
| **Statistic / Report** | **YA (gap)** | KPI Sales (pipeline value, conversion, visit) tak masuk Laporan existing | **LOW** | **F-013** |
| RBAC/Sales-Area | YA | tulis Contact global lintas area | MEDIUM | F-006 |
| Ticket | TIDAK | tak ada referensi silang di prototype | N/A | — |
| WA Web / SLA engine Conversation | TIDAK | tak ada referensi silang | N/A | — |

**Non-impacted (terisolasi, aman):** board drag-drop, transition guard, funnel chart, visit approval flow, PIC-Unknown pool internal, metrik konfigurable, aging/SLA lead — semua operasi pada `leads/visits/leadActivities`, tak menyentuh collection modul lain.

---

## 6. Impact ke Area Lain (non-Contact) — Detail

> Section ini jawab permintaan "cari impact ke area lain juga". Semua temuan di bawah berdasarkan referensi silang nyata di kode prototype (`grep DB.*` lintas file Sales).

### F-007 — Sales assignee kopel ke Member/User directory; tak ada handling member keluar · HIGH · P1
- **type:** dependency / gap
- **evidence:** `leads.js` 7× `DB.agents.find(x=>x.id===l.assignee)`; `assignee:'unknown'` adalah string sintetis (bukan id agent); seed agents = `u1..u4` dengan `role/teamId` (data.js).
- **observation:** Setiap lead/visit menyimpan `assignee` = id member. Directory member dibagi dengan Conversation/Ticket (satu `DB.agents`). Tidak ada logika bila member dihapus/nonaktif/pindah team.
- **analysis:** Menghapus/menonaktifkan member (operasi modul Member/Settings) membuat lead & visit **yatim** — `DB.agents.find` return undefined → card tampil assignee `?`, KPI per-agent pecah, visit approval kehilangan pemilik. Inverse dependency: aksi modul Member merusak Sales.
- **impact:** Lead/visit tanpa owner valid; metrik Sales per-agent salah; tak ada reassignment otomatis.
- **recommendation:** Saat member di-nonaktifkan, Sales harus punya hook reassign / lempar ke PIC-Unknown pool (mekanisme sudah ada: `throwToUnknown`). Definisikan di PRD: lifecycle assignee saat member berubah.
- **confidence:** HIGH

### F-008 — Lead `teamId` menunjuk Team **Support**, bukan Team Sales · MEDIUM · P2
- **type:** contradiction
- **evidence:** `saveCreateLead` set `teamId:'t2'` (hardcode); `teams` seed = `t1 Tim Support A`, `t2 Tim Support B` (data.js) — keduanya tim support/CS.
- **observation:** Sales meminjam konsep Team Inbox milik Conversation/Ticket. Tidak ada konsep "Team Sales" terpisah.
- **analysis:** Team Inbox existing dirancang untuk routing percakapan CS (RBAC Supervisor scoped ke Team Inbox). Menaruh lead di team support mencampur scope: Supervisor support bisa "melihat" lead, atau sebaliknya Sales-Area RBAC bentrok dengan Team Inbox RBAC.
- **impact:** Visibility bocor lintas fungsi (support ↔ sales); laporan per-team tercampur.
- **recommendation:** Pisahkan entity team Sales atau beri dimensi `salesTeam` sendiri; jangan reuse `teamInboxes` CS. Selaras produksi: audit menunjukkan `lead.teamInbox` embedded snapshot — klarifikasi apakah itu Team Inbox CS yang sama.
- **confidence:** MEDIUM

### F-009 — Sales bergantung penuh pada Settings (schema hidup); migrasi stage sudah ada tapi lossy · MEDIUM (turun dari HIGH) · P2
- **type:** dependency
- **evidence:** `leads.js` baca `DB.settings.leadStages/leadSegments/leadMetrics/leadSla`; `settings-lead-pipeline.js` tulis via `saveAndApply` (line 276-305).
- **observation:** Pipeline stage, terminal flag, segment, metric axis, ambang SLA — semua dari Settings. **Koreksi vs rev sebelumnya:** prototype **sudah** punya anti-orphan — `saveAndApply` me-remap `lead.status` **by posisi index** (old stage#i -> new stage#i, overflow clamp ke stage terakhir); `removeStage` pakai `confirm` dengan hitungan lead terdampak; preset mempertahankan data ("status tak cocok -> Unknown").
- **analysis:** Mekanisme migrasi ADA, tapi **lossy & posisional**: mengganti 7-stage preset ke 4-stage menggeser arti status (lead `negotiation` idx 4 bisa jatuh ke stage lain). Won/Lost (terminal) bisa ter-remap ke non-terminal -> `wonAt/lostReason` tertinggal tanpa status terminal. Tidak ada audit trail perubahan massal, tidak ada preview dampak per-lead.
- **impact:** Status historis bergeser makna; terminal flag & reason bisa tak sinkron; funnel/KPI retroaktif berubah tanpa jejak.
- **recommendation:** Pertahankan remap, tapi tambah: (a) mapping eksplisit old->new (bukan posisi), (b) proteksi stage terminal, (c) activity log bulk-migration per lead, (d) preview jumlah terdampak sebelum apply. Di produksi `lead.pipelineStatus` = string bebas -> wajib validasi enum aktif.
- **confidence:** HIGH

### F-010 — Notification sudah kenal type `lead` tapi belum ada emitter event Sales · LOW · P3
- **type:** gap
- **evidence:** `notification.js` `ICONS` sudah memuat `lead:'📊'`; `readNotif(id,link)` -> `go(link)` sudah men-deep-link `leads` (data.js:680 contoh notif lead). **Tidak ada** kode di `leads.js/visits.js` yang membuat notifikasi saat lead dibuat / visit `waiting_review` / lead overdue.
- **observation:** Sisi konsumen Notification (render + routing) **siap**; sisi produsen (emit) **belum ada**.
- **impact:** Event Sales tak pernah memunculkan notifikasi; badge `notifBadge` tak bertambah untuk aktivitas Sales. Konsumen siap = penghematan, hanya perlu emitter + recipient rule.
- **recommendation:** Tambah emitter: lead assigned -> notif assignee; visit `waiting_review` -> notif Supervisor; lead overdue -> notif owner. Daftarkan ke recipient/channel matrix (cross-domain `notification-recipient-channel-expansion`).
- **confidence:** HIGH

---

## 7. Flow per Area — Existing vs Setelah Perubahan Sales

> Setiap area: (A) flow existing yang berjalan sekarang, (B) flow setelah modul Sales diimplementasi. Delta = node bertanda **[BARU]** / **[UBAH]** / **[GAP]** / **[RISIKO]**. Berbasis kode prototype + audit produksi.

### 7.1 Contact

**Existing — Contact dibuat hanya dari channel nyata + CRUD manual**
```
Customer chat (WA/Widget) --> Conversation --> Contact dibuat (channel: whatsapp-api/web)
                                                   |
Admin/CS --> Kontak page --> Tambah/Edit/Hapus ----+ (channel enum: whatsapp-api | whatsapp-web)
                                                   v
                                    DB.contacts (one global contact / phone unique)
                                                   |
                        +--------------------------+---------------------------+
                        v                          v                           v
                 Conversation.contactId      Broadcast audience          Global Search
```
- Sumber kontak = inbound channel atau CRUD manual. `showDetail` tampilkan jumlah percakapan (`conversations.filter contactId`).

**Setelah Sales — Sales jadi sumber tulis baru ke Contact global [prototype]**
```
Sales --> Lead detail / Create Lead
   |
   +- ketik nama/telp/email --> findContact() exact-match --+
   |                                                        +- match -> link contactId + autofill   [BARU]
   |                                                        +- no match ->
   |                                                            "Simpan ke daftar kontak"
   |                                                                |
   |                                            saveNewContact() --> dbAdd('contacts',{channel:'manual'})  [BARU][RISIKO]
   v                                                                |
 lead.contactId + lead.contact/phone/email (disalin)                v
                                                        DB.contacts membengkak (prospek non-channel)
                                                        -> Broadcast audience, Conversation pool, Search ikut
```
- **[RISIKO]** auto-insert tanpa normalisasi/dedup (F-002), `channel:'manual'` di luar enum (F-003), lintas Sales-Area (F-006).
- **Target (produksi, direkomendasikan):** tulis ke `CLIENT_CONTACT` terpisah; `lead.contact` = snapshot; link ke Contact global hanya via picker eksplisit. Cabang auto-insert **dihapus**.

### 7.2 Member / User directory

**Existing — member dipakai sebagai assignee Conversation/Ticket**
```
Settings > Anggota --> DB.agents (u1..u4: name, role, teamId, maxConv)
                           |
            +--------------+--------------+
            v              v              v
     Conversation      Ticket       (team membership)
      assignee         assignee
```

**Setelah Sales — assignee lead/visit + pool PIC-Unknown**
```
DB.agents --+--> Lead.assignee (board avatar, KPI per-agent)        [BARU]
            +--> Visit.assignee (kolom "Sales", approval owner)     [BARU]
            +--> assignee:'unknown' = pool sintetis (bukan id)      [BARU]
                   ^                        |
                   | throwToUnknown (spv)   | claimLead (ambil)
                   +------------------------+
[GAP F-007] member di-nonaktif/hapus di Settings --> lead/visit YATIM (DB.agents.find->undefined)
            (tak ada hook reassign otomatis)
```

### 7.3 Team Inbox

**Existing — Team Inbox = routing percakapan CS**
```
Settings > Tim Inbox --> teamInboxes[{agents[], sla}]  +  teams[{members[]}]
                              |
                              v
           Conversation/Ticket routing + RBAC Supervisor (scoped per Team Inbox)
```

**Setelah Sales — lead meminjam teamId CS**
```
Create Lead --> lead.teamId = 't2' (hardcode = "Tim Support B" = tim CS)   [UBAH/RISIKO F-008]
                     |
                     v
     Scope bercampur: RBAC Supervisor CS vs RBAC Sales-Area ambigu
Target: dimensi "Team Sales" terpisah / lead.teamInbox snapshot (produksi)  [REKOMENDASI]
```

### 7.4 Settings (Lead Pipeline)

**Existing — Settings lain (SLA, CSAT, Macros) tak dibaca runtime domain lain secara skematik.** Lead Pipeline adalah Settings pertama yang jadi **schema hidup** runtime domain.

**Flow Sales <-> Settings (sudah ada di prototype)**
```
Settings > Pipeline Leads
   | draftStages/draftSegments (in-memory)
   | add/remove/reorder/preset/metric
   v saveAndApply()
   +- remap lead.status BY POSITION (old#i->new#i, clamp)   [ADA - anti-orphan]
   +- DB.settings.leadStages/Segments/Metrics = draft
   +- saveStore()
          |
          v (halaman Prospek re-derive semua)
   getStages()/getTerminal()/getForwardMap() --> board kolom, funnel, filter chip,
                                                  transition guard, create form
[GAP F-009] remap posisional lossy, terminal bisa ter-remap, tak ada audit trail  (turun ke MEDIUM)
```

### 7.5 Notification

**Existing — konsumen siap, type lead sudah terdaftar**
```
DB.notifications --> notification.js render (ICONS incl. lead)
     | click --> readNotif(id,link) --> go(link)  (deep-link 'leads' sudah jalan)
     v
notifBadge (unread count)
```

**Setelah Sales — perlu EMITTER (belum ada)**
```
Lead dibuat / Visit waiting_review / Lead overdue
        |  [BARU - belum ada kode emit]
        v
  dbAdd('notifications',{type:'lead',link:'leads',...}) --> konsumen existing menampilkan
Recipient rule: assignee / Supervisor (F-010)
```

### 7.6 Global Search

**Existing — index 3 domain**
```
[search] modal --> doGlobalSearchLive(q)
   +- DB.conversations (via contact name / lastMsg)
   +- DB.contacts (name / phone)
   +- DB.tickets (subject)
   (placeholder: "Cari percakapan, kontak, tiket...")
```

**Setelah Sales — tambah lead (gap sekarang)**
```
doGlobalSearchLive(q)
   +- conversations / contacts / tickets
   +- DB.leads (company / contact PIC / value)   [BARU - belum ada]
        +- WAJIB scoped RBAC Sales-Area (jangan bocor lintas area, selaras aturan Chat List search)
   placeholder ->  "..., tiket, prospek"   [UBAH]
```

### 7.7 RBAC Roles

**Existing — 3 role generik CS**
```
roles: Admin(all) / SPV(assign,view_all,manage_members) / Agent(reply,view_assigned)
role-switcher #app.role-* --> gating UI (admin/spv/agent)
```

**Setelah Sales — gating Sales menyandar role CS (salah)**
```
Lead delete / throwToUnknown --> canDelete() = admin|spv  (role CS, bukan Sales)   [UBAH/RISIKO F-012]
Target (produksi): role Sales + Supervisor Sales dengan perms
   lead:*, visit:approve, client_contact:*  --> Sales-Area context ter-enforce       [BARU]
```

### 7.8 Statistic / Report

**Existing — Laporan baca objek pre-computed**
```
statistic.js --> DB.statistics (agregat jadi, TIDAK baca DB.leads)
```

**Setelah Sales — Sales punya KPI sendiri, Laporan belum mencakup**
```
Sales page --> renderSummary()/funnelData() hitung sendiri (pipeline value, conversion, overdue, visit)
Laporan global --> DB.statistics (tak termasuk Sales)   [GAP F-013]
Target opsional: tambah Sales sebagai data source Laporan
```

### 7.9 Visit lifecycle (internal Sales — untuk kelengkapan)

**Flow visit (baru, tak ada padanan existing)**
```
Lead detail > Buat Visit --> visit on_plan
   --> (Sales) Check-in --> waiting_review  (outcome: visited)
   --> (Supervisor) Approve/Reject --> approved | rejected
Bulk approve/reject di halaman Kunjungan. Reject wajib alasan.
Catatan: approval owner = DB.agents (kena F-007); approver default fallback 'u3'.
```

---

## 8. Dependencies

- DEP-001: Broadcast → Contact visibility (global-memory). Membesarnya Contact mengubah audience Broadcast.
- DEP-002: Conversation `contactId` → Contact. Identitas kontak dibagi.
- DEP-003: Dedup kontak → normalized phone (canonical). Sales create harus tunduk aturan ini.
- DEP-004: RBAC Sales-Area ↔ Contact company-wide — boundary berbeda.
- DEP-005: Sales `assignee` → Member/User directory (shared dengan Conversation/Ticket). (F-007)
- DEP-006: Sales `teamId` → Team Inbox CS (reuse). (F-008)
- DEP-007: Sales runtime schema → Settings (`leadStages/Segments/Metrics/Sla`). (F-009)
- DEP-008: Sales events → Notification engine. (F-010)
- DEP-009: Sales discoverability → Global Search (`router.js`). (F-011)
- DEP-010: Sales gating → RBAC roles/permission. (F-012)

---

## 9. Risks & Mitigations

| Risk | Likelihood | Mitigation |
|---|---|---|
| Contact global membengkak prospek non-channel | HIGH | Entity CLIENT_CONTACT terpisah + snapshot (F-001) |
| Duplikat kontak (format nomor beda) | HIGH | Normalisasi E.164 + lookup sebelum create (F-002) |
| Broadcast audience bocor ke prospek | MEDIUM | Audience query exclude sales-origin / entity terpisah |
| Dangling `contactId` saat Contact dihapus | MEDIUM | Snapshot + guard delete (F-005) |
| Kebocoran lintas Sales-Area via Contact global | MEDIUM | Scope tulis ke CLIENT_CONTACT ber-permission (F-006) |
| Perf: write Contact per lead baru | MEDIUM | Hindari auto-insert; create eksplisit + index |

---

## 10. Recovery / Reversibility

- Auto-insert Contact **sulit di-rollback** begitu Broadcast/Conversation memakai row tsb. Mitigasi: jangan auto-insert; buat jalur create eksplisit dan reversible (soft-delete `deletedAt`, sudah ada di schema lead produksi).
- Deteksi dini: metrik jumlah Contact per `source`; alert jika sales-origin melonjak.
- Member dihapus (F-007): reversibel via reassign/throw-to-unknown; sediakan audit trail agar owner lama terlacak.
- Stage Settings diubah saat ada lead (F-009): remap by-position **otomatis sudah ada** (anti-orphan), tapi **lossy** — tambah mapping eksplisit + proteksi terminal + audit trail sebelum apply.

---

## 11. Edge Cases

- Nama lead = substring nama kontak lain → `findContact` exact-match aman (tak false-link), tapi tak menangkap duplikat nomor beda format.
- Lead tanpa kontak (`no-contact` card) → valid, mayoritas seed begini; jangan paksa create Contact.
- Dua sales simpan kontak sama bersamaan → race duplicate (open risk).
- Edit `email` lead untuk kontak ter-link → menimpa Contact global? Prototype `saveContactField` autofill tapi tak push balik; definisikan arah SoT.

---

## 12. Recommendations (prioritas)

**Contact (utama):**
1. **P0 — Kunci model kontak Sales** sebelum PRD/implementasi: adopsi produksi (CLIENT_CONTACT terpisah + `lead.contact` snapshot). Prototype hanya spec UX; jangan port model data-nya 1:1.
2. **P1 — Larang auto-insert ke Contact global.** Integrasi ke Contact global hanya via picker/link eksplisit dengan normalisasi + dedup.
3. **P2 — Definisikan `source/origin` kontak** dan perilaku Broadcast audience terhadap sales-origin.
4. **P2 — Guard delete Contact** yang tertaut lead; snapshot melindungi Sales.
5. **P3 — Perjelas SoT field** (`email`, `phone`) antara Contact global, CLIENT_CONTACT, dan snapshot lead.

**Area lain (non-Contact):**
6. **P1 — Member lifecycle (F-007):** hook reassign/throw-to-unknown saat member dinonaktifkan; jangan biarkan lead/visit yatim.
7. **P1 — Settings migration (F-009):** remap by-position sudah ada; upgrade ke mapping eksplisit old->new + proteksi stage terminal + audit trail + preview dampak.
8. **P2 — Team Sales (F-008):** pisahkan konsep team Sales dari Team Inbox CS; jangan hardcode `teamId` support.
9. **P2 — RBAC role Sales (F-012):** tambah role Sales/Supervisor Sales + permission set produksi; gating Sales tak boleh menyandar role CS.
10. **P2 — Global Search (F-011):** index lead scoped Sales-Area; update placeholder "Cari percakapan, kontak, tiket…".
11. **P3 — Notification (F-010) & Statistic (F-013):** daftarkan event Sales ke Notification matrix; pertimbangkan Sales sebagai data source Laporan.

---

## 13. Open Questions

- Q-001: Sales contact = entity sendiri (CLIENT_CONTACT) atau reuse Contact global? (menentukan F-001..006). **Blocking.**
- Q-002: Broadcast boleh menyasar prospek Sales? (menentukan apakah boleh satu pool).
- Q-003: Saat Lead "Won", kontak dipromosikan jadi Contact global? Jika ya, kapan & oleh siapa.
- Q-004: SoT email/phone bila berbeda antara snapshot lead dan Contact.
- Q-005: Sales punya Team sendiri atau reuse Team Inbox CS? (menentukan F-008 + scope RBAC).
- Q-006: Lead/Visit masuk Global Search & Laporan global di v1 atau fase lanjut? (F-011/F-013).
- Q-007: Role Sales/Supervisor Sales didefinisikan terpisah dari admin/spv/agent CS? (F-012). **Blocking untuk authorization.**

---

## 14. Next Action

Bawa Q-001 & Q-002 ke PM/Engineering (Dany Christian / Naftal Yunior) untuk keputusan model kontak Sales. Setelah diputuskan → Phase 0 Change Intake Brief untuk "Prospek/Sales v1" (fitur menambah behavior + menyentuh shared Contact → wajib brief per `change-management.md`), lalu PRD Sales (saat ini GAP-001: belum ada PRD Sales).

---

## 15. Traceability

| Source | Finding | Impact | Risk | Recommendation |
|---|---|---|---|---|
| leads.js:891-899 (saveNewContact) | F-002 | Contact ganda | HIGH | normalisasi+dedup / entity terpisah |
| audit ERD LEAD.contact snapshot + CLIENT_CONTACT | F-001 | coupling Contact global | HIGH | adopsi model produksi |
| contacts.js:134 enum channel | F-003 | kontak sales hilang dari filter | MEDIUM | source≠channel |
| data.js contact.email vs contacts.js | F-004 | SoT email kabur | LOW | ekspos / pindah ke CLIENT_CONTACT |
| contacts.js doDelete | F-005 | dangling contactId | MEDIUM | snapshot+guard |
| global-memory RBAC Sales-Area | F-006 | leak lintas area | MEDIUM | scope ke client_contact |
| leads.js DB.agents.find + assignee:'unknown' | F-007 | lead yatim saat member hilang | HIGH | reassign hook |
| leads.js saveCreateLead teamId:'t2' | F-008 | scope team support↔sales campur | MEDIUM | team Sales terpisah |
| leads.js DB.settings.lead* + saveAndApply remap | F-009 | remap posisional lossy (terminal bisa bergeser) | MEDIUM | mapping eksplisit + audit |
| data.js:680 notification type:'lead' | F-010 | event Sales tak terkirim | LOW | daftar ke Notification matrix |
| router.js doGlobalSearchLive (no DB.leads) | F-011 | Sales invisible di Cari | MEDIUM | index lead scoped RBAC |
| settings.roles admin/spv/agent only | F-012 | authorization Sales salah | MEDIUM | role Sales/Supervisor Sales |
| statistic.js tak baca DB.leads | F-013 | KPI Sales tak di Laporan | LOW | Sales sebagai data source |

## 16. Confidence
HIGH untuk arah temuan (model mismatch + auto-insert). MEDIUM untuk severity angka (prototype ≠ kode final; tergantung keputusan Q-001).
