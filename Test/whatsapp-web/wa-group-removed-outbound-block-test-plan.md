# QA Test Plan — WA Group "Nomor Dikeluarkan dari Grup" & Hentikan Outbound

> **Artifact Type:** QA Test Plan (pre-implementation, test design)
> **Source WP:** OpenProject #5234 — `[channels] WhatsApp Group — Tandai status "nomor dikeluarkan dari grup" & hentikan outbound`
> **WP Meta:** Type Feature · Status Developed · Version `prod-2.8.4` · Assignee agung d · Accountable Dany Christian
> **Owner:** Dany Christian (PM) · **Eng Lead:** Naftal Yunior
> **Artifact Path:** `Test/whatsapp-web/wa-group-removed-outbound-block-test-plan.md`
> **Version:** `v1.0`
> **Tanggal:** 2026-11-12
> **Status:** Draft — Ready for Reviewer (Gate B)

---

## 0. Catatan Scope & Relasi Fitur

- Fitur ini **berbeda** dari paket WA Group lain yang sedang jalan:
  - Fase 1 (Group Visibility), Fase 2 (Messaging Gap) → render system-event, announce-guard, reaction. **Bukan** scope plan ini.
  - Plan ini **khusus** kasus: nomor session **dikeluarkan (kick)** dari grup → outbound harus **diblokir dengan alasan jelas**, bukan gagal senyap, dan **pulih** saat di-add kembali.
- WP #5234 semula Bug (outbound gagal ±2 hari, insiden 2026-11-04), direklasifikasi jadi Feature atas request PM. **Confirmed root cause (PM):** nomor dikeluarkan dari grup — bukan grup di-delete.
- **Belum ada PRD khusus WP #5234.** Plan ini diturunkan dari Current/Expected/AC pada deskripsi WP. Sebelum eksekusi, WP perlu PRD/clarity minimal (lihat §9 Open Questions).

---

## 1. Tujuan Test

Membuktikan:
1. Saat nomor session **dikeluarkan** dari grup, grup/chat terkait **ditandai eksplisit** ("nomor dikeluarkan dari grup") di UI.
2. Outbound ke grup ber-penanda **diblokir** dengan alasan jelas (bukan error generik / gagal senyap).
3. Saat nomor **di-add kembali**, penanda **hilang** dan outbound **normal** lagi.
4. **Tidak ada regresi** pada outbound grup normal, personal chat, dan kasus grup di-delete (perilaku existing tetap).

---

## 2. Acceptance Criteria → Test Mapping

| AC (dari WP #5234) | Test Case | Status |
|---|---|---|
| AC1 — Event participant-remove (target = nomor session) → grup ditandai "nomor dikeluarkan dari grup" di UI (chat list & conversation) | TC-101, TC-102, TC-103 | Covered |
| AC2 — Saat penanda aktif, outbound tidak dikirim; agent lihat alasan spesifik (bukan generik/senyap) | TC-104, TC-105, TC-106 | Covered |
| AC3 — Nomor di-add kembali → penanda hilang & outbound normal | TC-107, TC-108 | Covered |
| AC4 — Grup di-delete/dibubarkan tetap sesuai existing (tidak regresi, tidak salah-tandai) | TC-201, TC-202 | Covered |
| AC5 — Berlaku untuk semua group chat WA Web; personal chat tidak terdampak | TC-203, TC-204 | Covered |

---

## 3. Test Strategy

| Tipe | Scope | Prioritas | Env |
|---|---|---|---|
| Smoke | Kick → penanda tampil + outbound terblokir dengan alasan | P0 | Staging |
| Functional | AC1–AC3 (deteksi, block, recovery) | P0/P1 | Staging |
| Negative | Grup delete vs grup kick (tidak tertukar) | P0 | Staging |
| Regression | Outbound grup normal, personal chat, retry engine tak berubah | P0 | Staging |
| Integration | BE event `group-participants.update` → tandai → FE render + block path | P0/P1 | Staging |
| State/Edge | Multi-channel, re-add cepat, kick saat ada draft/queue | P2 | Staging |

---

## 4. Test Data & Environment

| Data / Env | Keterangan | Owner |
|---|---|---|
| Grup WA `grp_kick` | Grup di mana nomor session **akan di-kick** (admin eksternal yang kick) | QA/Eng |
| Grup WA `grp_normal` | Grup aktif, session tetap member (kontrol regresi) | QA |
| Grup WA `grp_delete` | Grup yang akan **di-delete/dibubarkan** (bedakan dari kick) | QA/Eng |
| Personal chat `chat_personal` | Kontrol: penanda tidak boleh muncul | QA |
| Fixture/seed event | Simulasi `group-participants.update` action `remove` (target=session) & `add` | Eng (blocking — lihat B-01) |
| Multi-channel akun | ≥2 account channel, 1 di-kick dari grup, 1 tidak | QA |
| Log/metric akses | Log alasan outbound-block + state penanda per grup | Eng (B-02) |

> **Catatan verifikasi akun:** sebelum eksekusi, QA konfirmasi `username:account()` akun uji lewat Playwright dan serahkan probe — jangan jalankan di Chrome milik user (pakai named session terpisah).

---

## 5. Detailed Test Cases

### TC-101 — Deteksi kick → penanda di conversation
- **AC:** AC1 · **Level:** Integration/E2E · **Tipe:** Positive · **Prio:** P0
- **Precondition:** `grp_kick` aktif, session masih member, room terbuka.
- **Steps:** 1. Seed/trigger event participant-remove target = nomor session. 2. Amati room grup.
- **Expected:** Penanda/banner "nomor dikeluarkan dari grup" tampil di conversation; timestamp benar; render stabil (tidak flicker).

### TC-102 — Penanda di chat list
- **AC:** AC1 · **Level:** E2E · **Tipe:** Positive · **Prio:** P1
- **Steps:** 1. Setelah kick (TC-101 state). 2. Buka chat list.
- **Expected:** Grup `grp_kick` menampilkan badge/label berbeda dari grup normal; agent langsung bisa bedakan tanpa buka room.

### TC-103 — Penanda hanya pada grup yang kick, bukan grup lain
- **AC:** AC1, AC5 · **Level:** E2E · **Tipe:** Negative · **Prio:** P0
- **Steps:** 1. Kick terjadi di `grp_kick`. 2. Amati `grp_normal` + `chat_personal`.
- **Expected:** `grp_normal` & `chat_personal` tanpa penanda; tidak ada false-positive ke chat lain.

### TC-104 — Outbound diblokir dengan alasan jelas
- **AC:** AC2 · **Level:** E2E · **Tipe:** Positive(P0 path) · **Prio:** P0
- **Steps:** 1. State `grp_kick` ber-penanda. 2. Coba kirim outbound (teks) ke grup. 
- **Expected:** Pesan **tidak terkirim**; agent melihat alasan spesifik "nomor sudah dikeluarkan dari grup" (banner/toast/message-status). **Bukan** error generik, **bukan** gagal senyap, **bukan** loading tak selesai.

### TC-105 — Tidak ada gagal senyap (status pesan)
- **AC:** AC2 · **Level:** E2E/Integration · **Tipe:** Negative · **Prio:** P0
- **Steps:** 1. Dari TC-104, inspeksi status bubble/message state + log.
- **Expected:** Status pesan eksplisit (failed + reason), tidak stuck "sending" selamanya; log mencatat alasan block. Tidak ada retry membabi-buta ke grup yang kick (retry engine tak berubah — lihat regresi TC-205).

### TC-106 — Block berlaku untuk semua tipe outbound ke grup
- **AC:** AC2 · **Level:** E2E · **Tipe:** Positive · **Prio:** P1
- **Steps:** 1. State ber-penanda. 2. Coba kirim: teks, media/attachment, reply.
- **Expected:** Semua jalur outbound ke grup tersebut diblokir dengan alasan sama; konsisten (tidak hanya teks).

### TC-107 — Re-add → penanda hilang
- **AC:** AC3 · **Level:** Integration/E2E · **Tipe:** Positive · **Prio:** P0
- **Steps:** 1. Dari state kick, seed/trigger event participant-add target = session. 2. Amati chat list + room.
- **Expected:** Penanda otomatis hilang (real-time jika socket; minimal setelah refresh/metadata resync).

### TC-108 — Re-add → outbound normal lagi
- **AC:** AC3 · **Level:** E2E · **Tipe:** Positive · **Prio:** P0
- **Steps:** 1. Setelah TC-107. 2. Kirim outbound ke grup.
- **Expected:** Pesan terkirim normal; tidak ada residual block/penanda.

---

### Negative / Diferensiasi — grup delete vs kick

### TC-201 — Grup di-delete tetap perilaku existing
- **AC:** AC4 · **Level:** Integration/E2E · **Tipe:** Negative · **Prio:** P0
- **Steps:** 1. `grp_delete` dibubarkan/di-delete. 2. Amati UI + outbound.
- **Expected:** Perilaku mengikuti existing (tidak crash, tidak regresi). Grup delete **tidak** salah-ditandai sebagai "nomor dikeluarkan".

### TC-202 — Penanda tidak salah antara delete vs kick
- **AC:** AC4 · **Level:** Integration · **Tipe:** Negative · **Prio:** P0
- **Steps:** 1. Satu grup kick, satu grup delete bersamaan. 2. Bandingkan penanda.
- **Expected:** Hanya grup kick yang dapat penanda "nomor dikeluarkan"; grup delete ikut jalur existing. Tidak tertukar.

### TC-203 — Personal chat tidak terdampak
- **AC:** AC5 · **Level:** E2E · **Tipe:** Negative/Regression · **Prio:** P0
- **Steps:** 1. Dengan `grp_kick` ber-penanda. 2. Buka `chat_personal`, kirim pesan.
- **Expected:** Personal chat tidak ada penanda; outbound personal normal. Guard tidak leak ke non-group.

### TC-204 — Berlaku untuk semua group chat
- **AC:** AC5 · **Level:** E2E · **Tipe:** Positive · **Prio:** P1
- **Steps:** 1. Kick di 2 grup berbeda. 2. Amati keduanya.
- **Expected:** Mekanisme konsisten di semua group chat WA Web, bukan hanya grup pertama.

---

### Edge / State

### TC-301 — Multi-channel: hanya channel yang kick yang terblok
- **Level:** Integration · **Tipe:** Edge · **Prio:** P2
- **Steps:** 1. Channel A di-kick dari grup, Channel B tidak (grup lain). 2. Amati per channel.
- **Expected:** Penanda+block hanya pada grup/channel yang kena kick; channel lain normal.

### TC-302 — Re-add cepat setelah kick (urutan event)
- **Level:** Integration · **Tipe:** Edge · **Prio:** P2
- **Steps:** 1. Seed `remove` lalu `add` target=session dalam <2s. 2. Amati state akhir.
- **Expected:** State akhir = member (penanda hilang, outbound normal); tidak stuck di penanda akibat race.

### TC-303 — Kick saat ada draft/pesan dalam antrian
- **Level:** Integration/E2E · **Tipe:** Edge · **Prio:** P2
- **Steps:** 1. Siapkan draft/outbound queued ke grup. 2. Kick terjadi sebelum terkirim.
- **Expected:** Pesan queued tidak terkirim senyap; mendapat alasan block yang sama; tidak masuk loop retry.

---

## 6. Regression Coverage

| Impact Area | Existing Behavior | Test | Risk |
|---|---|---|---|
| Outbound grup normal | Kirim ke grup di mana session masih member tetap jalan | TC-204 + full group send | HIGH |
| Personal/direct chat | Outbound personal tidak terpengaruh guard | TC-203 | HIGH |
| Grup di-delete | Jalur existing (tidak berubah) | TC-201, TC-202 | HIGH |
| **TC-205 — Retry engine** | Retry tidak di-ubah oleh fitur ini (Out of scope WP); pastikan tidak ada retry tak berhingga ke grup kick | Inspeksi retry log + TC-105 | HIGH |
| Inbound grup | Terima pesan grup tetap jalan meski outbound terblok | Integration inbound check | MEDIUM |

---

## 7. Automation Candidate Mapping

| TC | Automation Status | Target |
|---|---|---|
| TC-101, TC-102, TC-103 | Conditional (butuh seed B-01) | `playwright/tests/e2e/conversation/wa-group-removed-flag.spec.js` |
| TC-104, TC-105, TC-106 | Conditional | `wa-group-removed-outbound-block.spec.js` |
| TC-107, TC-108 | Conditional | `wa-group-readd-recovery.spec.js` |
| TC-201, TC-202, TC-203, TC-204 | Conditional / Manual (delete sulit di-seed) | `wa-group-removed-flag.spec.js` + manual delete |
| TC-205, TC-301..303 | Manual Only (retry log, multi-channel, race) | N/A — manual + log harness |

> Page object & spec akan dibuat di repo `sixV2Automation` mengikuti konvensi existing (skill `satuinbox-automation-page-objects`). Nama spec di atas placeholder.

---

## 8. Open Items (pre-execution — BLOCKING)

- **B-01:** Fixture/endpoint untuk seed event `group-participants.update` action `remove`/`add` dengan target = nomor session. Blocking semua TC otomatis.
- **B-02:** Instrumentasi log alasan outbound-block + state penanda per grup (untuk assert TC-105).
- **B-03:** Cara men-trigger grup delete vs kick secara terkontrol di staging (TC-201/202).

---

## 9. Open Questions untuk PM / Eng (sebelum eksekusi)

1. **Surface penanda:** Di mana persisnya penanda muncul — banner atas room, badge chat list, atau keduanya? (AC bilang "surface detail saat implementasi".)
2. **Copy/alasan outbound-block:** Teks final alasan ("nomor sudah dikeluarkan dari grup") + i18n key?
3. **Sumber deteksi:** Apakah deteksi murni dari event `group-participants.update` (Baileys) atau fallback via error code outbound (131xxx)? Menentukan reliabilitas TC-101 vs TC-104.
4. **Recovery trigger:** Re-add terdeteksi real-time (socket) atau butuh resync metadata/refresh? Menentukan expected TC-107.
5. **Persistensi penanda:** Apakah state penanda tersimpan (survive reload/restart service) atau in-memory?
6. **Hubungan dengan Fase 1 announce-guard:** Apakah block outbound reuse mekanisme composer-disable Fase 1, atau jalur terpisah? (Hindari dua guard tumpang tindih.)

---

## 10. QA Recommendation to Reviewer (Gate B)

| Item | Value |
|---|---|
| QA Plan Status | READY_WITH_OPEN_QUESTIONS |
| Blocking sebelum eksekusi | B-01, B-02, B-03 + OQ-1..OQ-6 di-jawab PM/Eng |
| Coverage | 5/5 AC covered; regresi delete/personal/retry masuk |
| Catatan | WP #5234 belum punya PRD khusus — plan ini diturunkan dari AC WP. Jika surface/copy/deteksi berubah saat implementasi, test case TC-101/104/107 perlu re-align. |

### Summary
Plan menutup semua 5 AC WP #5234 (deteksi kick, block outbound dengan alasan, recovery saat re-add) plus regresi kritis (grup delete tidak tertukar, personal chat tak terdampak, retry engine tak berubah). Eksekusi otomatis ter-gate pada fixture seed event (B-01); beberapa TC (retry, multi-channel, race) manual. 6 Open Question ke PM/Eng harus dijawab dulu agar expected result (surface, copy, deteksi, recovery) pasti.
