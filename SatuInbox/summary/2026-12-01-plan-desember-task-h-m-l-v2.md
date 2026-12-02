# 2026-12-01 — Plan Eksekusi Desember SatuInbox (REVISI setelah keputusan PM)

> Versi: **v2** (menggantikan `2026-12-01-plan-desember-task-h-m-l.md` v1) · Author: Dany Christian
> Alasan revisi: 4 keputusan PM masuk (P-01..P-04), dan keputusan Sales mengubah jendela delivery.

## Status
Plan revisi. **Tidak ada perubahan kode/roadmap.** 1 keputusan turunan menunggu (D-01: cut-off Sales).

---

## 1. Keputusan PM yang sudah masuk

| ID | Keputusan |
|---|---|
| P-01 | **SSO = target Desember.** Mobile ticketing **bukan** target Des (pindah antrean). |
| P-02 | Global search performance = **optimasi jalur regex + kandidat set** (bukan Atlas tuning, bukan scope-limiting). |
| P-03 | Sales modul = **revamp penuh PRD v1.2**, dengan kesadaran risiko **tidak selesai 20 Des**. |
| P-04 | Onboarding wizard = **quick-guide in-app** (tooltip/tour sekali muncul, bisa diulang) — sesuai strategy doc. |

---

## 2. Dampak keputusan terhadap plan

### 2.1 Sales revamp penuh → jendela H bergeser (D-01, blocking)

Sales v1.2 bukan "satu task di antara 8" — ia **rewrite modul** (FE+BE, board/table, KPI, funnel, visit approval, pipeline config dinamis) di atas PRD yang decision-nya `PROCEED_WITH_CAUTION`. Kalau revamp penuh dikerjakan paralel dengan 6 task H lain dalam 13 hari kerja, yang terjadi bukan "semua hampir selesai", tapi **semua setengah jadi**.

Dua opsi realistis:

| Opsi | Isi | Konsekuensi |
|---|---|---|
| **D-01a** | H tetap 8 task; **cut-off 20 Des hanya mengikat 6 task non-Sales**. Sales revamp = track terpisah yang menyelesaikan P0 + core board Des, UI polish Jan. | 20 Des tetap bermakna untuk 6 task; Sales jujur diakui berlanjut |
| **D-01b** | Cut-off 20 Des tetap untuk semua; Sales dikerjakan sebagai **vertical slice** (1 pipeline → board → visit) supaya demo-able 20 Des, sisanya Jan. | Ada hasil demo 20 Des, tapi bukan "revamp penuh" |

Keduanya tetap "revamp penuh PRD v1.2" sebagai tujuan akhir — bedanya **apa yang dijanjikan tanggal 20**.

### 2.2 Global search = jalur regex → ini bisa selesai Des, dengan bukti

Arah yang dipilih (optimasi jalur regex + kandidat set) punya 4 titik serang terukur di `conversation-search.repository.ts` (978 baris):

| # | Titik | Apa masalahnya | Arah perbaikan |
|---|---|---|---|
| S1 | Jalur `regex` (`pathTag: 'regex'`) | Regex tanpa anchor + tanpa index = **collection scan** pada `messages` | Anchor prefix (`^`), prefilter kandidat ketat, batasi field yang di-regex |
| S2 | Kandidat set (`GLOBAL_SEARCH_CANDIDATE_IDS`) | Cache 10 menit per-scope, tapi **isi kandidat** bisa besar (semua conversation company dalam window) | Persempit kandidat via filter terindeks dulu (assignee/team/tanggal) sebelum regex |
| S3 | `MessageSchema` | Index hanya `{conversationId, tempMessageId}` + `{conversationId, timestamp, _id}` → tidak ada bantuan untuk scan isi pesan **lintas** conversation | Tambah index komposit yang membantu prefilter kandidat (bukan text index — itu akan butuh Atlas) |
| S4 | `$meta: 'searchScore'` (`_atlasSearchScore`) | Jalur regex tidak punya skor → sorting/ranking kemungkinan fallback ke urutan non-optimal | Tetapkan ranking eksplisit untuk jalur regex |

**Baseline yang harus diukur lebih dulu** (jangan tuning tanpa angka): P95 latency `/api/search` untuk 3 skenario — (i) query 1 kata sangat umum, (ii) query AWB/order ID (identifier), (iii) query nama kontak. Repo sudah punya `logStageTiming()` per stage → tinggal agregasi.

**Syarat selesai (20 Des):** latency P95 ≥ 40% lebih baik untuk skenario (i), tanpa regresi di (ii)/(iii), tanpa index baru yang memicu masalah kapasitas.

> ⚠ **Constraint keras:** `satuinbox_ticket.tickets` sudah pernah menyentuh **Mongo 64-index cap** (insiden sebelumnya). Index baru di `tickets`/`messages` wajib cek jumlah index dulu (target < 60), bukan createIndex langsung.

### 2.3 SSO target Des → ini masalah spec, bukan masalah effort

Fakta kode (verified hari ini):
- `apps/api-gateway/src/app/auth/auth.controller.ts`: 19 route — login, register, refresh-token, me, logout, reset, dsb. **Tidak ada route SSO.**
- `apps/auth-service`: tidak ada `strategies` SSO, **0 hit** `saml`/`oidc`/`openid`.
- FE: next-auth hanya satu `CredentialsProvider` (`app/api/auth/[...nextauth]/authOption.ts`, 176 baris, `providers: [CredentialsProvider({...})]`). Tidak ada provider OAuth.
- PRD P1 eksplisit: *"Tidak menambah SSO/2FA (out-of-scope)"* dan *"SSO/social login … 0 hit di kode, bukan bagian P1"*.

Artinya SSO = **fitur identitas baru**, bukan adjustment. Yang minimal harus diputuskan sebelum ada kode:

| # | Keputusan SSO | Kenapa blocking |
|---|---|---|
| SSO-1 | Protokol: SAML 2.0 vs OIDC? | Menentukan library, metadata, dan vendor IdP |
| SSO-2 | Siapa IdP-nya per tenant: satu "partner IdP" SatuInbox, atau tiap tenant bawa IdP sendiri? | Menentukan model data (1 record vs N config per tenant) |
| SSO-3 | Model identitas: email sebagai kunci, atau `NameID`/`sub`? Bagaimana mengaitkan ke member existing? | Menentukan auth-service + people-service |
| SSO-4 | Auto-provision member saat login SSO pertama, atau wajib pre-invite? | Menentukan RBAC & jumlah member |
| SSO-5 | Interaksi dengan subscription gating (P5): SSO login tidak boleh bypass gate | Menentukan urutan gate |
| SSO-6 | NextAuth tetap dipakai (tambah provider), atau auth flow dipindah sepenuhnya ke backend? | Menentukan besar perubahan FE |

**Rekomendasi keras:** dilarang mulai implementasi SSO sebelum SSO-1..SSO-4 dijawab. Bukan karena governance formalitas, tapi karena salah pilih protokol/model identitas = rewrite total.

**Jalur realistis 1–20 Des:** Phase 0 brief + spike (OIDC 1 provider, 1 tenant pilot) selama 3–4 hari. "SSO selesai Des" versi jujur = **spike + desain terkunci**, bukan GA.

### 2.4 Onboarding wizard = quick-guide in-app → ini task (M) yang paling cepat

Ini keputusan bagus: tidak menyentuh form onboarding company yang sudah jalan (menghindari risiko regresi di alur registrasi), dan sesuai requirement yang sudah tertulis.

Scope minimal yang bisa dieksekusi (belum masuk Des — ini antrean M):
- Komponen tour/tooltip client-side, target berbasis `data-cy` yang **sudah ada** di app (banyak elemen sudah ber-`data-cy`) → tidak perlu mengubah markup komponen produk.
- State "sudah lihat" per user per guide (persist di BE, bukan localStorage saja, supaya konsisten lintas device).
- Aksi "ulangi guide" di settings — ini yang membedakan dari toast biasa.
- Guide pertama: halaman conversation (yang paling padat elemen).

Karena berbasis `data-cy` yang sudah ada, **risk regresi rendah** — ini alasan saya taruh onboarding wizard sebagai item M pertama.

---

## 3. Plan final Desember

### Zona 1 — Des, target ≤ 20 Des

| # | Task (H) | Deliverable 20 Des | Bisa 20 Des? | Syarat |
|---|---|---|---|---|
| 1 | **Global search performance** | Patch regex+candidate (+ index prefilter) + before/after P95 | ✅ realistis | Baseline diukur dulu |
| 2 | **Bug fix v2.8.5** | Bundle bugfix + release notes + QA regression | ✅ realistis | **Daftar bug WP belum ada** (lihat D-02) |
| 3 | **Ticketing Lincah** | 4 WP `Ready` (11A, 7A, 9A) + WP Draft yang OQ cepat di-lock | ⚠ parsial | 13 dari 17 PRD masih **Draft** (OQ belum lock) |
| 4 | **SSO + auth service** | Phase 0 brief + spike OIDC 1 provider + desain terkunci | ⚠ parsial (spike, bukan GA) | SSO-1..SSO-4 dijawab |
| 5 | **Sales modul (revamp penuh)** | Vertical slice demo-able (1 pipeline → board → visit) | ⚠ parsial | **D-01 diputuskan** |

### Zona 2 — setelah H

| Urut | Task | Alasan urutan |
|---|---|---|
| 1 | **Onboarding wizard (M)** | Risk regresi paling rendah (pakai `data-cy` existing), membuka jalan untuk widget |
| 2 | **AI chat auto response (M)** | PRD v0.1 DRAFT, OQ blocking belum dijawab → jawab OQ dulu, baru kode |
| 3 | **Widget domain (M)** | Menyentuh embed di situs tenant → paling aman setelah settings/onboarding stabil |
| 4 | **Super admin page (L)** | TRD Phase 1/2 sudah detail, effort rendah, tidak blocking apa pun |
| 5 | **Mobile ticketing (H)** | Dipindah PM. Belum ada repo mobile lokal maupun PRD → discovery dulu |

---

## 4. Peringatan tabrakan (yang harus dijaga Desember)

1. **Global search ≠ Lincah 13A.** Keduanya menyentuh index/query lintas collection (`contact metadata search`, entity discovery). Dua pemilik = index duplikat/regresi. → **satu pemilik untuk lapisan search/index di Des.**
2. **Sales revamp ≠ Lincah 1A/12A.** PRD Sales memakai contact & pipeline config; Lincah 12A mengubah cara ticket ditemukan by entity. Kalau menyala bersamaan, UI sales bisa memanggil sumber data yang sedang berubah.
3. **SSO ≠ subscription gating (P5).** Login SSO tidak boleh jadi jalan pintas melewati `subscription-gate`. Urutan gate harus eksplisit di desain SSO.
4. **Bug fix v2.8.5 tidak boleh mencampur** index baru dari global search ke dalam bundle rilis tanpa koordinasi (index migration = risiko di prod).

---

## 5. Keputusan tersisa

| ID | Pertanyaan | Blocking untuk |
|---|---|---|
| **D-01** | Sales: cut-off 20 Des hanya untuk 6 task non-Sales (D-01a), atau Sales dikerjakan sebagai vertical slice demo-able 20 Des (D-01b)? | Komitmen tanggal 20 Des |
| **D-02** | Bug fix v2.8.5: daftar WP/defect yang masuk bundle? | Bundle #2 tidak bisa di-plan tanpa daftar |
| **D-03** | Lincah: 13 PRD masih Draft — OQ mana yang boleh di-lock cepat minggu ini? | Sisa kapasitas Des |
| **D-04** | SSO: SSO-1..SSO-4 (protokol / IdP per tenant / kunci identitas / auto-provision) | Spike tidak bisa mulai |

---

## 6. Next action
Jawab D-01..D-04. Tanpa itu, saya mulai dari **#1 Global search** (satu-satunya yang bisa langsung diukur dan tidak menunggu keputusan).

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
tambahan task: microsoft clarity / satuinbox plugin / mcp satuinbox / onboarding wizard / auto chat response CS (landing page + company official)

### Turn 3 — Assistant
[klasifikasi + 3 keputusan blocking K-01..K-03]

### Turn 4 — User
task sekarang: global search performance (H) / sales modul (H) / ticketing lincah (H) / bug fix ver 2.8.5 (H) / widget domain (M) / onboarding wizard (M) / AI chat auto response (M) / super admin page (L) / SSO adjustment auth service (H) / mobile ticketing (H). Task H dikerjakan Des s.d. tgl 20, sisanya menyusul.

### Turn 4 — Assistant
[plan v1: verifikasi 10 task, Zona 1/Zona 2, 4 konfirmasi P-01..P-04]

### Turn 5 — User
Jawaban P-01..P-04: **SSO target Des, mobile ticketing belum** · **global search = optimasi jalur regex + kandidat set** · **sales = revamp penuh PRD v1.2 (sadar tidak selesai 20 Des)** · **onboarding wizard = quick-guide in-app**.

### Turn 5 — Assistant
Revisi plan ke v2: Sales revamp penuh menggeser jendela → keputusan D-01 (cut-off). Global search diberi 4 titik serang terukur + syarat selesai. SSO diverifikasi 0 kode & 0 PRD → dirumuskan 6 keputusan desain (SSO-1..SSO-6) dan status jujur "spike, bukan GA". Onboarding wizard ditempatkan sebagai M pertama karena berbasis `data-cy` existing. Keputusan tersisa D-01..D-04.
