# PRD Lite — P10 Contact Unification (Parent → Channel Contact)

> **PRD Mode:** Lite | **Phase:** fase 5 (dikerjakan PALING AKHIR — setelah seluruh Auth & Subs beres)
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/P10-contact-unification-parent-channel.md`
> **Version:** `v0.1` (Draft — PRE-BRIEF)
> **OpenProject:** (WP menyusul) · parent Epic 5089 · terkait WP 5271 (MUV Tafsir A), WP 5291 (MUV group senders BE)
> **Source:** keputusan sesi 2026-11-06 (user) · root cause OQ-NEW-A13 (`PRD/Auth/new-auth-flow/P9-muv-definition-tafsir-a.md` §2)
> **Requirement induk:** **AC-47 "Verified Contact Merge lintas channel tanpa kehilangan history"** (PDF Lincah V2 §2.2) — status saat ini **⚠️ UNOWNED / tanpa PRD, P1 Iteration 3, greenfield** (`PRD/req-lincah-ticket/README.md:92,111` · `Assessments/req-lincah-ticket/section-breakdown/s10-...traceability.md:104` · `s9-feature-priority-iteration-breakdown.md:51,65`). **PRD P10 ini mengisi AC-47 tersebut.**
> **Prior art (konsisten):** `s2-contact-entity-history-breakdown.md` §2.2 (model per-channel, **no auto-merge** sesuai PDF Lincah; Contact Merge greenfield 0-di-repo, code-verified 2026-10-14 v2.7.0; `mergeContact` = 0 hits) · §2.4 discovery by external entity (grouping tanpa merge — lihat OQ-C-5) · `Assessments/audit/subscription/2026-11-04-muv-addon-spantime-change-intake.md` OQ-1 (sumber MUV = **semua channel**, LOCKED) + OQ-10 (dedup lintas channel, RESOLVED → Aturan A oleh PRD ini) · `PRD/Conversation/PRD Inbox Conversation - omnichannel.md` (cross-channel merge = P2) · `PRD/Contact/PRD Contact.md` + `PRD Contact - context and visibility.md` (merge/dedup = out of scope v1)
> **⚠️ Klaim perlu code-verify sebelum freeze:** `Assessments/strategy/periskope-competitive-deep-dive-qa-assessment.md` (L421,443) menyatakan **"contact entity sudah unified / global contact entity ada, tinggal linking layer"** — BERTENTANGAN dengan temuan code-verified s2 §2.2 (per-channel, no merge). Kemungkinan yang dimaksud = external-entity grouping §2.4, bukan ParentContact penuh. **Wajib diverifikasi di repo BE** — kalau global entity sungguh ada, scope P10 menyusut dari "build-from-scratch" ke "build-linking-layer".
> **Tanggal:** 2026-11-06 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (sejalan suite new-auth-flow). Wajib Change Intake Brief → Gate A → Freeze sebelum implementasi.

**Scope besar / blast radius tinggi** — mengubah model data contact menyentuh banyak domain (conversation, ticket, broadcast, SLA, analytics/MUV). Impact analysis wajib sebelum eksekusi.

---

## 0. Ringkasan

Saat ini contact dibuat **per channel** — satu manusia yang menghubungi via widget + WhatsApp = **2 contact record terpisah**, tanpa penghubung. SatuInbox belum bisa menyimpulkan keduanya 1 orang.

PRD ini menetapkan struktur baru:

```
Parent Contact (person)
├── Channel Contact { channel: whatsapp, key: 628xxx }
├── Channel Contact { channel: widget,   key: contactInfo.id }
└── Channel Contact { channel: email,    key: budi@mail }
```

**Keputusan kunci (user 2026-11-06):** Parent Contact **HANYA terbentuk via human action** — agent/user secara manual menyatukan beberapa channel contact menjadi satu parent. **TIDAK ada** penyatuan otomatis (deterministic/probabilistic). Sistem tidak menebak.

---

## 1. Keputusan desain yang sudah locked

| # | Keputusan | Detail |
|---|---|---|
| D-1 | **Pembentukan parent = human action only** | Agent/user tekan "Merge" / "Satukan contact". Tidak ada auto-match by email/phone, tidak ada fuzzy. |
| D-2 | **Member group chat TIDAK masuk** | Member grup diidentifikasi `sender.referenceId` (nomor WA mentah), bukan contact tersimpan → tidak punya channel contact untuk disatukan. Tetap di luar model ini. |
| D-3 | **Eksekusi fase 5 (after-all)** | Dikerjakan setelah seluruh Auth & Subs (Epic 5089) beres. Bukan prasyarat MUV. |
| D-4 | **MUV billing tidak menunggu ini** | Billing tetap Aturan A (per-channel sum, no cross-channel dedup) — lihat P9 §2. Setelah unification live, billing BOLEH dipertimbangkan ulang ke dedup "1 parent = 1" untuk contact yang sudah di-merge manual. |

---

## 2. Model data (target)

### 2.1 Entitas baru: `ParentContact` (person)
- `_id`
- `displayName` (editable, default dari channel contact pertama)
- `avatar` (opsional)
- `companyId` / `organizationId`
- `mergedBy` (userId agent yang melakukan merge), `mergedAt`
- `channelContactIds[]` (referensi ke child)

### 2.2 Contact existing → `ChannelContact` (child)
- Struktur contact existing **dipertahankan** (tidak break). Tambah field:
  - `parentContactId` (nullable — null = belum di-merge / standalone)
- Identity key tetap per-channel (OP-3732): WhatsApp `normalizePhone`, Widget `contactInfo.id`, dst.

> **Prinsip:** channel contact adalah source of truth per-channel; parent adalah lapisan pengelompokan di atasnya. Contact yang belum di-merge = channel contact dengan `parentContactId = null` (berperilaku persis seperti sekarang).

---

## 3. Functional Requirements

| ID | Requirement |
|---|---|
| FR-1 | Agent dapat memilih ≥2 channel contact dan **Merge** menjadi satu ParentContact. |
| FR-2 | Saat merge, sistem buat ParentContact baru (atau tambahkan ke parent existing), set `parentContactId` di tiap child. |
| FR-3 | Agent dapat **Unmerge** / lepaskan satu channel contact dari parent (`parentContactId = null`). |
| FR-4 | UI contact menampilkan parent dengan daftar channel contact-nya + channel badge. |
| FR-5 | Tidak ada proses otomatis yang membuat/mengubah parent. **Human action only.** |
| FR-6 | Audit: setiap merge/unmerge tercatat (`mergedBy`, `mergedAt`, actor unmerge). |
| FR-7 | Member group chat sender dikecualikan dari UI merge (tidak punya channel contact). |
| FR-8 | **Merge TIDAK BOLEH menghilangkan history** — seluruh riwayat conversation & ticket dari tiap channel contact tetap tertaut & terlihat setelah merge (inti AC-47 "tanpa kehilangan history"). Unmerge mengembalikan kepemilikan history ke channel contact asalnya. |
| FR-9 | **Dedup/normalisasi identitas konsisten** — nomor telepon dinormalisasi (E.164) sebelum dibandingkan agar `0812…` vs `+62812…` tidak dianggap orang berbeda; merge bersifat idempoten & anti-race (hindari duplicate-merge race condition). |

---

## 4. Out of Scope

- Auto-matching apa pun (email/phone/fuzzy). Dilarang (D-1).
- Backfill otomatis contact existing jadi parent — tidak ada; parent terbentuk saat agent merge saja.
- Perubahan billing MUV ke dedup lintas channel (tetap Aturan A sampai ada keputusan terpisah).
- Merge lintas company/organization.

---

## 5. Impact / Regression Safety (WAJIB — blast radius tinggi)

Semua domain yang membaca contact harus di-audit:

| Domain | Risiko | Mitigasi |
|---|---|---|
| Conversation | refer `contactInfo.id` (= channel contact) | channel contact tidak berubah; parent hanya lapisan atas → conversation tetap pakai channel contact. Aman kalau parent opsional. |
| Ticket | sama | sama |
| Broadcast | target by contact | pastikan broadcast ke channel contact, bukan parent (1 orang 2 channel = jangan dobel kirim / jangan salah channel) |
| SLA | per conversation (sudah `!isGroup`) | tidak terdampak langsung |
| Analytics / MUV | billing Aturan A per-channel | TIDAK berubah; unification tidak dipakai MUV sampai keputusan terpisah |

**Zero-tolerance perf:** `parentContactId` nullable + index; merge = operasi manual low-frequency, bukan batch job. Tidak ada scan besar. Read contact existing tetap by channel key (tidak ada join wajib ke parent kecuali UI parent view).

### 5.1 Open risk existing (sudah tercatat di repo — P10 wajib address)

| Risiko | Sumber | Dampak ke P10 |
|---|---|---|
| **Duplicate contact merge race condition** | `Memory/global-memory.md:341` (open risk) | Merge harus idempoten + locking; dua agent merge contact sama bersamaan tidak boleh buat 2 parent (FR-9). |
| **Phone normalization inconsistency** (`0812…` vs `+62812…` → 2 Contact) | `Assessments/audit/detail-sales/redesign/sales-contact-impact-assessment.md:80` | Perbandingan identitas saat merge wajib normalize E.164 dulu (FR-9); kalau tidak, orang sama tampak beda & merge meleset. |

---

## 6. Acceptance Criteria

1. ParentContact + `parentContactId` di channel contact ter-implement, contact existing tetap berfungsi (parentId null).
2. Merge/unmerge jalan via UI agent, dengan audit trail.
3. Tidak ada jalur otomatis yang membuat parent (verifikasi: tidak ada matching service).
4. Member grup sender tidak muncul di flow merge.
5. Impact audit conversation/ticket/broadcast/SLA: tidak ada regresi.
6. **AC-47 terpenuhi:** merge lintas channel tidak menghilangkan history conversation/ticket (FR-8); unmerge mengembalikan history ke asal.
7. Merge idempoten + anti-race; identitas dinormalisasi E.164 sebelum dibandingkan (FR-9).
8. Reviewer Gate (A/B/C) lolos.

---

## 7. Open Questions

| ID | Pertanyaan | Status |
|---|---|---|
| OQ-C-1 | Field mana yang di-override parent vs tetap per-channel saat tampil (nama, avatar)? | OPEN |
| OQ-C-2 | Permission: role apa yang boleh merge/unmerge contact? | OPEN |
| OQ-C-3 | Setelah unification live, apakah MUV billing pindah ke "1 parent = 1" atau tetap Aturan A? | OPEN — keputusan terpisah (money path) |
| OQ-C-4 | Owning service untuk ParentContact (contact-service existing?) | OPEN — Eng |
| OQ-C-5 | **Bangun `ParentContact` baru, atau reuse external-entity grouping §2.4 yang sudah ada?** (s2 §2.2: "entity-based history tanpa merge bekerja via §2.4 discovery by external entity") | OPEN — Eng, blocking scope |
| OQ-C-6 | **Apakah "global contact entity" klaim strategy doc benar-benar ada di repo BE?** Hasilnya menentukan P10 = build-from-scratch vs build-linking-layer. | OPEN — WAJIB code-verify sebelum freeze |

---

## 8. Dependencies

- **AC-47 (PDF Lincah §2.2)** — P10 adalah PRD yang mengisi AC-47 "Verified Contact Merge" yang selama ini UNOWNED/tanpa PRD. Align dengan requirement Lincah §2.2 (no-auto-merge) + §2.4 (external-entity discovery).
- **Epic 5089** (parent) — dikerjakan setelah Auth & Subs beres (fase 5).
- **WP 5271 / 5291** (MUV) — terkait tapi tidak blocking; MUV jalan tanpa unification.
- **Code-verify repo BE** (OQ-C-5, OQ-C-6) sebelum freeze — konfirmasi apakah ParentContact greenfield atau ada entity/grouping existing.
- Approval PM (Dany Christian) + impact analysis blast-radius sebelum eksekusi.
