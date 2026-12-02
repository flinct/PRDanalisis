# Plan Eksekusi Desember 2026 — SatuInbox (Task H ≤ 20 Des + Antrean M/L)

> **Artifact Type:** Execution Plan (delivery, bukan PRD)
> **Owner:** Dany Christian · Engineering Lead: Naftal Yunior
> **Path:** `SatuInbox/Assessments/planning/2026-12-desember-execution-plan.md`
> **Version:** v2.0 — 2026-12-01
> **Previous Version:** v1.0 (summary/2026-12-01-plan-desember-task-h-m-l.md — superseded)
> **Sumber keputusan:** P-01..P-04 (keputusan PM 2026-12-01, verbatim di §9)
> **Aturan:** `Rules/core/change-management.md`, `Rules/profiles/satuinbox.yml` · Status: **menunggu D-01..D-04**

---

## 1. Ringkasan Eksekutif

10 task aktif, dibagi dua zona:
- **Zona 1 (H)** — target selesai **≤ 20 Desember 2026** (≈ 13 hari kerja efektif).
- **Zona 2 (M/L)** — menyusul setelah Zona 1.

**Realitas kapasitas:** 8 task H dalam 13 hari kerja tidak mungkin semuanya berstatus "selesai penuh". Plan ini menetapkan **apa yang realistis selesai 20 Des** vs **apa yang masuk 20 Des sebagai parsial/spike**, supaya tidak ada klaim selesai palsu di akhir bulan.

| Verdict 20 Des | Task |
|---|---|
| ✅ **Selesai** | Global search performance · Bug fix v2.8.5 |
| ⚠ **Parsial (terukur)** | Ticketing Lincah (subset WP Ready) · SSO (spike + desain terkunci) · Sales (vertical slice atau track terpisah — D-01) |
| ➡ **Bukan Des** | Mobile ticketing · semua M/L |

---

## 2. Verifikasi Task ke Repo (bukan asumsi)

| Task | Tiket | Dokumen | Temuan kode |
|---|---|---|---|
| Global search performance (H) | #3201 (+#3214, #3006) | `Assessments/global-search/global-search/global-search-qa-assessment.md` v2.3 Draft | `conversation-search.repository.ts` 978 baris; dua jalur `atlas`/`regex`; cache 10 mnt; **0 text index** di repo; `MessageSchema` tanpa index pencarian |
| Sales modul (H) | #4432, #4457, #2970, #3727 | PRD v1.2 + Assessment v1.0 (`PROCEED_WITH_CAUTION`) | FE modul leads lama; replacement |
| Ticketing Lincah (H) | Epic 4625 (17 WP) | 17 PRD di `PRD/req-lincah-ticket/` — **13 Draft, 4 Ready** | Akses via Open API + custom properties |
| Bug fix 2.8.5 (H) | belum ada bundle di seed | Release notes ada s.d. v2.8.4 | — |
| Widget domain (M) | #2908 | requirement di strategy doc | BE `apps/widget` sudah ada (widget-setting, topic, marketplace-widget-setting) → enhancement |
| Onboarding wizard (M) | #4451 | strategy doc: quick guide sekali muncul, bisa diulang | FE punya form onboarding company, **bukan** guided tour |
| AI chat auto response (M) | #4453 | PRD v0.1 DRAFT, OQ blocking | BE **0 dependency LLM**, 0 modul AI |
| Super admin page (L) | #2331, #2332 | TRD Phase 1+2 detail | greenfield di auth-service/system |
| SSO + auth service (H) | **tidak ada di seed** | P1 eksplisit out-of-scope SSO | 19 route auth tanpa SSO; **0 hit** saml/oidc; FE next-auth 1 `CredentialsProvider` |
| Mobile ticketing (H) | **tidak ada di seed** | tidak ada PRD | tidak ada repo mobile lokal; hanya 1 komentar `mobile` di auth.controller |

---

## 3. Zona 1 — Target ≤ 20 Desember

### P1 · Global Search Performance Improvement (H) — ✅ REALISTIS

**Arah (keputusan P-02):** optimasi **jalur regex + kandidat set**. Bukan Atlas tuning, bukan scope-limiting.

**4 titik serang:**

| # | Titik | Masalah | Perbaikan |
|---|---|---|---|
| S1 | Jalur `regex` | Regex tanpa anchor + tanpa index → collection scan `messages` | anchor prefix `^`, batasi field, prefilter ketat |
| S2 | Kandidat set (`GLOBAL_SEARCH_CANDIDATE_IDS`) | Cache ada, tapi isi kandidat besar | persempit kandidat via filter **terindeks** (assignee/team/tanggal) sebelum regex |
| S3 | `MessageSchema` | Index hanya `{conversationId,tempMessageId}` + `{conversationId,timestamp,_id}` | index komposit pendukung prefilter kandidat |
| S4 | Ranking | `$meta searchScore` hanya jalur Atlas | tetapkan ranking eksplisit jalur regex |

**Baseline wajib dulu** (jangan tuning tanpa angka): P95 `/api/search` untuk (i) query 1 kata umum, (ii) identifier AWB/order, (iii) nama kontak. Gunakan `logStageTiming()` yang sudah ada.

**Definition of Done 20 Des:** P95 skenario (i) ≥ 40% lebih baik; (ii)/(iii) tanpa regresi; test `conversation-search.repository.spec.ts` hijau.

**Constraint keras:** `satuinbox_ticket.tickets` pernah menyentuh **Mongo 64-index cap**. Cek jumlah index (target < 60) sebelum menambah index apa pun.

---

### P2 · Bug Fix v2.8.5 (H) — ✅ REALISTIS, menunggu daftar (D-02)

Deliverable: bundle defect fix + release notes v2.8.5 (tech/user/gdoc) + QA regression.
**Blocker:** daftar WP/defect bundle belum ada di roadmap seed.

---

### P3 · Ticketing Lincah (H) — ⚠ PARSIAL

17 WP; **13 PRD masih Draft** (OQ belum lock) → secara governance belum boleh masuk dev (Requirement Package Freeze).

**Realistis 20 Des:**
- 4 WP `Ready`: **11A** (readonly custom attr fix), **7A** (broadcast detail/search/deeplink), **9A** (team inbox verify-only, 0 dev).
- WP Draft yang OQ-nya bisa di-lock cepat: **17A** (custom properties API — prerequisite 1A/13A/3A), **4A** (broadcast attachment).

**Urutan aman:** 17A → 11A → 3A/13A → 4A → 6A/15A.

---

### P4 · SSO + Adjustment Auth Service (H) — ⚠ SPIKE, bukan GA

**Fakta:** tidak ada PRD, tidak ada tiket di seed, 0 kode. SSO = fitur identitas baru.

**6 keputusan wajib sebelum kode (D-04):**

| # | Keputusan |
|---|---|
| SSO-1 | Protokol: SAML 2.0 vs OIDC |
| SSO-2 | IdP: satu "partner IdP" SatuInbox, atau tiap tenant bawa IdP sendiri |
| SSO-3 | Kunci identitas: email vs `NameID`/`sub`; cara kaitkan ke member existing |
| SSO-4 | Auto-provision member saat login SSO pertama vs wajib pre-invite |
| SSO-5 | Interaksi dengan subscription gating (P5) — SSO tidak boleh bypass gate |
| SSO-6 | NextAuth tetap (tambah provider) vs auth flow pindah ke backend |

**Deliverable 20 Des:** Phase 0 brief + spike OIDC 1 provider + desain terkunci. **Bukan GA** — salah pilih SSO-1/SSO-3 = rewrite total.

---

### P5 · Sales Modul Revamp Penuh (H) — ⚠ TERGANTUNG D-01

Keputusan P-03: revamp penuh PRD v1.2, sadar risiko tidak selesai 20 Des.

| Opsi | Isi | Konsekuensi |
|---|---|---|
| **D-01a** | Cut-off 20 Des mengikat 6 task non-Sales; Sales track terpisah (P0 + core board Des, polish Jan) | Tanggal 20 bermakna untuk 6 task |
| **D-01b** | Sales dikerjakan sebagai vertical slice (1 pipeline → board → visit) demo-able 20 Des | Ada demo 20 Des, bukan revamp penuh |

Tujuan akhir sama: revamp penuh v1.2. Bedanya **apa yang dijanjikan tanggal 20**.

---

## 4. Zona 2 — Setelah Zona 1

| Urut | Task | Alasan urutan |
|---|---|---|
| 1 | **Onboarding wizard (M)** | Quick-guide berbasis `data-cy` existing → **risk regresi paling rendah**; membuka jalan widget |
| 2 | **AI chat auto response (M)** | PRD v0.1 DRAFT; OQ blocking harus dijawab dulu |
| 3 | **Widget domain (M)** | Menyentuh embed di situs tenant → paling aman setelah settings/onboarding stabil |
| 4 | **Super admin page (L)** | TRD Phase 1/2 sudah detail, effort rendah, tidak blocking |
| 5 | **Mobile ticketing (H)** | Dipindah PM (P-01). Belum ada repo/PRD → discovery dulu |

**Detail onboarding wizard (M) yang disepakati (P-04):** quick-guide in-app, muncul sekali, bisa diulang.
- Target berbasis `data-cy` existing → tidak mengubah markup produk.
- State "sudah lihat" per user **di BE** (bukan hanya localStorage) supaya konsisten lintas device.
- Aksi "ulangi guide" di settings — ini pembeda dari toast biasa.
- Guide pertama: halaman conversation (elemen paling padat).

---

## 5. Tabrakan yang Harus Dijaga

| # | Tabrakan | Risiko | Mitigasi |
|---|---|---|---|
| 1 | Global search ↔ Lincah 13A/12A | index duplikat, regresi query | **satu pemilik lapisan search/index di Des** |
| 2 | Sales revamp ↔ Lincah 1A/12A | UI memanggil sumber data yang sedang berubah | urutkan: Lincah 12A selesai dulu, atau Sales pakai jalur read-only |
| 3 | SSO ↔ subscription gating P5 | login SSO jadi bypass gate | gate order eksplisit di desain SSO (SSO-5) |
| 4 | Index baru ↔ bundle 2.8.5 | index migration di prod | index global search dirilis terpisah dari bundle bugfix |

### Dependency Lincah (dari README epic)
```
17A (custom props) ─┬─→ 1A grouping
                    ├─→ 13A contact search ─→ 12A entity discovery ─→ 2A link fallback
                    └─→ 3A bulk update (butuh 11A juga)
4A (attachment) ─→ 6A WA group attach, 15A email broadcast
```

---

## 6. Kapasitas & Kalender (asumsi: hari kerja 1–19 Des)

| Minggu | Fokus |
|---|---|
| 1–5 Des | Baseline global search + perbaikan S1/S2; daftar bug 2.8.5 dikunci; Lincah 17A + 11A; SSO brief |
| 8–12 Des | Global search S3/S4 + benchmark; Lincah 7A/9A/4A; SSO spike OIDC; Sales (D-01) |
| 15–19 Des | Verifikasi performa, regression QA, release notes 2.8.5, Lincah sisa, desain SSO dikunci |

---

## 7. Keputusan Tersisa

| ID | Pertanyaan | Blocking untuk |
|---|---|---|
| D-01 | Sales: opsi a (6 task) atau b (vertical slice)? | Komitmen 20 Des |
| D-02 | Daftar WP/defect bundle v2.8.5 | Bundle P2 |
| D-03 | Lincah: OQ mana di 13 Draft yang di-lock minggu ini | Kapasitas sisa Des |
| D-04 | SSO-1..SSO-4 | Spike tidak bisa mulai |

---

## 8. Next Action
Jawab D-01..D-04. Tanpa itu, eksekusi mulai dari **P1 Global Search** (satu-satunya yang bisa diukur langsung).

---

## 9. Lampiran — Keputusan PM Verbatim (2026-12-01)

| ID | Jawaban |
|---|---|
| P-01 | "SSO target Des, mobile ticketing belum" |
| P-02 | "Optimasi jalur regex + kandidat set (paling mungkin bisa selesai Des)" |
| P-03 | "Revamp penuh (PRD v1.2) — sadar risk tidak selesai 20 Des" |
| P-04 | "Quick-guide in-app (tooltip/tour sekali muncul, bisa diulang) — sesuai strategy doc" |

---

## 10. Change Log

| Date | Versi | Change |
|---|---|---|
| 2026-12-01 | v1.0 | Plan awal 10 task; asumsi sales = P0 fixes; status SSO/mobile belum jelas (`summary/`) |
| 2026-12-01 | v2.0 | Revisi setelah P-01..P-04: sales revamp penuh (D-01), global search 4 titik serang, SSO 6 keputusan + status spike, onboarding = quick-guide. Dipindah ke `Assessments/planning/` sebagai artefak permanen |
