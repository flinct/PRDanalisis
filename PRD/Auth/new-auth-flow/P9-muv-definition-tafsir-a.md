# PRD Lite — P9 MUV Definition (Tafsir A) + Billing Dedup Rule

> **PRD Mode:** Lite | **Phase:** fase 5 (dikerjakan PALING AKHIR — setelah seluruh Auth & Subs beres; Analytics/MUV)
> **Owner:** Analyst | **PM:** Dany Christian | **Eng Lead:** Naftal Yunior
> **Artifact Path:** `PRD/Auth/new-auth-flow/P9-muv-definition-tafsir-a.md`
> **Version:** `v0.1` (Draft — PRE-BRIEF)
> **OpenProject:** WP 5271 (parent Epic 5089) · related WP 5291 ([OP-3732 follow-up] Include WhatsApp group senders in MUV — BE)
> **Source kanonik:** OP-3732 (PRD v1.3, TRD v1.2 §4.3/§6.2.3) · Assessment `Assessments/audit/MUV/muv-lion-sept-2026-analysis.md`
> **Tanggal:** 2026-11-06 | **Status:** Draft

---

## ⚠️ Governance Notice

**PRE-BRIEF bypass** (sejalan suite new-auth-flow, user 2026-10-29). Perubahan ini = **DEFINITION CHANGE** metrik (membalik keputusan OP-3732). Wajib Change Intake Brief → Gate A → Freeze sebelum implementasi.

---

## 0. Ringkasan

Dua keputusan manajemen di-lock di PRD ini:

1. **MUV dihitung dengan Tafsir A** — setiap pengirim inbound unik dihitung, **tanpa peduli sumbernya group chat atau personal chat**. Member group chat yang mengirim pesan **ikut dihitung** sebagai sender unik. Ini membalik OP-3732 yang mengecualikan grup (`isGroup != true` wajib di TRD §4.3; grup skip by design — PRD EC-002c).
2. **Billing MUV pakai Aturan A (sum per-channel)** — dedup hanya di dalam channel, **tidak lintas channel**, karena SatuInbox belum punya contact unification.

### Dampak angka (data Lion Parcel September 2026)

| Definisi | MUV | Status |
|---|---:|---|
| OP-3732 sekarang (grup dibuang, dedup per contact) | **35** | definisi lama |
| **Tafsir A (target) — semua inbound sender incl. member grup** | **652** | definisi baru |

Selisih 617 dari 619 "sender" di dalam group chat (695 dari 927 conversation Lion = grup).

---

## 1. Definisi target MUV (Tafsir A)

> **MUV = jumlah PENGIRIM inbound unik ke satu channel dalam satu bulan, termasuk tiap member group chat yang mengirim pesan.**

- Unit hitung = **distinct inbound sender** (bukan distinct contact, bukan distinct conversation).
- Identity key sender tetap per-platform (OP-3732):
  - WhatsApp: `normalizePhone(phone ?? referenceId)` → fallback `contactInfo.id`
  - Widget: `contactInfo.id` · Instagram: IGSID · Facebook: PSID · Email: lowercased email
- Group chat **TIDAK lagi di-exclude**; tiap `sender.referenceId` di dalam grup = satu sender unik.
- Window waktu tetap WIB `Asia/Jakarta` per bulan kalender.
- Platform in-scope tetap 6 (email, facebook_messenger, instagram, whatsapp_api, whatsapp_web, widget).

---

## 2. Billing dedup rule (OQ-NEW-A13) — money path

**Pertanyaan:** bagaimana "unique visitor" MUV di-dedup **lintas channel** untuk input counter billing?

**Keputusan — Aturan A (sum per-channel):**

> Billing MUV = distinct inbound sender dihitung **PER CHANNEL**, lalu **dijumlahkan antar channel**. Satu orang via N channel berbeda dihitung **N kali**. Dedup HANYA berlaku di dalam satu channel (identity key OP-3732). Dedup lintas channel **tidak dilakukan**.

**Root cause kenapa lintas-channel tidak di-dedup:** contact belum ter-generalisasi. Contact dibuat **per channel** — orang A via widget = 1 contact, orang A via WhatsApp = 1 contact terpisah; SatuInbox belum bisa otomatis menyimpulkan keduanya 1 orang (tidak ada `person_id`/identifier pemersatu). Identity key antar channel juga beda ruang & tak comparable (telepon ≠ email ≠ IGSID).

**Over-count pelanggan multi-channel adalah konsekuensi yang diterima secara sadar**, bukan bug. Finance harus tahu angka tagihan saat ini over-count pelanggan yang menghubungi lewat >1 channel.

**Kenapa bukan B/C:**
- Aturan B (global unique lintas channel) — tidak feasible tanpa contact unification penuh; tidak reliable untuk money path.
- Aturan C (tagih per channel terpisah) — tidak menghasilkan satu counter agregat; tidak dipilih.
- Aturan A — deterministik, auditable, reproducible. Untuk counter uang, angka yang bisa dibuktikan ulang > angka "lebih benar konsep" tapi bergantung kualitas stitching.

---

## 3. Interaksi dengan Tafsir A

Tafsir A **memperkuat** pilihan Aturan A. Member grup diidentifikasi oleh `sender.referenceId` (nomor WA mentah di dalam grup) dan **tidak punya contact record sama sekali** — bukan kontak tersimpan, cuma pengirim. Jadi member grup tidak bisa di-stitch lintas channel walau unification nanti ada, otomatis jadi "WhatsApp-only sender". Mengejar "1 orang = 1" di money path tidak akan pernah lengkap selama Tafsir A berlaku.

---

## 4. Contact Unification — DITUNDA (bukan sekarang)

Solusi root cause (identity resolution / contact unification) **ditunda** karena menambah kapasitas kerja. Di-adjust **setelah Auth + Subscription requirement saat ini (Epic 5089) selesai**. Eksekusi fase 5 (after-all).

**Ketentuan sudah ditulis:** `PRD/Auth/new-auth-flow/P10-contact-unification-parent-channel.md` → **WP 5299** (parent Epic 5089, fase 5).

Keputusan desain (user 2026-11-06): struktur **Parent Contact → Channel Contact**, parent terbentuk **HANYA via human action** (agent manual merge). **TIDAK ada auto-matching** (deterministic/probabilistic/fuzzy) — fuzzy dilarang untuk money path (false-merge = salah tagih).

Setelah unification tersedia, billing boleh dipertimbangkan ulang pindah ke dedup "1 parent = 1" untuk contact yang sudah di-merge manual (member grup tetap tidak tercakup).

---

## 5. Scope implementasi (BE)

> Detail BE di WP 5291 (related). Ringkas:

1. **PRD v1.3 → v1.4:** revisi FR-004 definisi "client" → "inbound sender (incl. group members)". Cabut/ubah EC-002c.
2. **TRD v1.2 → v1.3 §4.3:** hapus/relax `isGroup != true` & `isGroupComment != true`. `isJunked != true` + `isDeleted != true` tetap.
3. **Agregasi** (`unique-inbound-aggregation.service.ts`): basis hitung pindah dari **per-conversation** ke **per-inbound-sender** (grup punya banyak sender per conversation). Perubahan basis fundamental, bukan hapus satu filter.
4. **Identity util** (`unique-inbound-identity.util.ts`): key per sender member grup ter-derive benar (bukan key grup).
5. **Rollup bulanan** (`unique-inbound-rollup.service.ts`): dedup set jadi per-sender.
6. **Billing counter:** dedup per-channel + SUM antar channel. **Tanpa cross-channel join**, tanpa dependency ke contact unification.
7. **Penamaan metrik:** evaluasi label "MUV/Monthly Unique Visitor" vs "Monthly Inbound Senders" (keputusan PM).

---

## 6. Regression Safety (WAJIB — zero tolerance perf)

- Grup bisa ratusan member → per-sender = ledakan kardinalitas aggregation + rollup. **Wajib benchmark** tenant grup-berat (Lion) sebelum rilis.
- Agregasi group member butuh sender-level identity; kalau sumbernya koleksi `messages`, ini akses data baru yang berat — evaluasi conversation-based vs message-based.
- Guard SLA/metrics downstream yang asumsinya `!isGroup` harus dicek agar scope MUV tidak membangunkan jalur SLA grup yang memang tidak diimplementasi.

---

## 7. Acceptance Criteria

1. PRD v1.4 + TRD v1.3 di-freeze: definisi Tafsir A, EC-002c dicabut, billing Aturan A, change-log terisi.
2. Agregasi menghasilkan MUV per-inbound-sender incl. member grup; reproduksi Lion Sept 2026 = **652** (± drift identity key terdokumentasi).
3. Billing counter = dedup per-channel + SUM antar channel; tidak ada cross-channel dedup.
4. Benchmark perf tenant grup-berat: tidak ada regresi service existing.
5. Keputusan label metrik tercatat.
6. Reviewer Gate (A/B/C) lolos.

---

## 8. Open Questions

| ID | Pertanyaan | Status |
|---|---|---|
| OQ-NEW-A13 | Dedup lintas channel untuk billing | **RESOLVED → Aturan A** (§2) |
| OQ-P9-1 | Label metrik: tetap "MUV" atau "Monthly Inbound Senders"? | OPEN — keputusan PM |
| OQ-P9-2 | Backfill historis MUV bulan sebelumnya? | OPEN — out of scope sementara |
| OQ-P9-3 | Agregasi per-sender: conversation-based masih cukup atau wajib message-based? | OPEN — keputusan Eng (perf) |

---

## 9. Dependencies

- **WP 5291** (related) — implementasi BE include group senders.
- **Epic 5089** (parent) — Auth & Subscription; contact unification di-unblock setelah epic ini selesai.
- Approval PM (Dany Christian) untuk membalik keputusan OP-3732 — kontrol non-bypassable (Phase 0).
- Repo kode: `apps/conversation-service` (aggregation, identity, constants) + `apps/analytics-service` (rollup) — repo backend terpisah, bukan PRDanalisis.
