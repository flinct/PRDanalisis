# **PRODUCT REQUIREMENT DOCUMENT**

> **Judul:** WhatsApp Group Visibility (Fase 1)
> **Status:** PRD Requirement-Ready (Gate B)
> **Versi:** v0.2
> **Domain:** Conversation — WhatsApp Web subsurface
> **PRD Mode:** Standard
> **Product Manager:** Dany Christian
> **Engineering Lead:** Naftal Yunior
> **Source Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6, §4.4 Fase 1)
> **Baseline Evidence:** `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` (code-verified)
> **Tanggal:** 2026-11-12

---

## **1. Revision History**

| Versi | Tanggal | Perubahan | Author |
|-------|---------|-----------|--------|
| v0.1 | 2026-11-12 | PRD v0 awal dari Change Intake Brief v1.6 Fase 1 (Gate A draft) | Dany Christian |
| v0.2 | 2026-11-12 | Gate A APPROVE_WITH_NOTES — resolve N1 (UX guard = disable+tooltip), N2 (icon change ditandai assumption/P3), N3 (klarifikasi no double-handle subject), N4 (OQ-02 dikunci on-open). Status naik ke Requirement-Ready | Dany Christian |

---

## **2. Overview**

WhatsApp group di SatuInbox saat ini diperlakukan sebagai conversation biasa (`isGroup` flag). Messaging grup (inbound/outbound, @mention, reply, edit, delete) sudah matang. Yang belum: **visibility** konteks grup bagi agent — perubahan keanggotaan (join/leave/promote/demote) tidak terlihat di timeline, dan tidak ada proteksi saat agent non-admin mencoba kirim ke grup announcement-only (kirim gagal silent).

PRD ini menutup gap visibility dengan memanfaatkan data yang **sudah di-supply BE** (`memberContactInfo`, `isAdmin`) dan infrastruktur FE yang **sudah ada** (`ConversationGrupMemberContent`, `MessageUtilitySeparator`).

### **Scope Definition**

**In Scope (Fase 1):**
1. Avatar initial pada member list card.
2. Rendering membership system event (join/leave/add/remove/promote/demote/subject/icon change) di timeline conversation.
3. Announcement-mode guard: indikator "only admins can send" + proteksi composer untuk agent non-admin.

**Out of Scope:**
- Group management write (add/remove/promote/demote dari SatuInbox) — Fase 3, DEFERRED.
- Ephemeral indicator, group photo asli, poll vote aggregation.
- Reaction rendering & `groups.upsert` — Fase 2 (terpisah).
- Rename terminologi `participants`→`groupMembers` — scope refactor terpisah (OQ-05).

---

## **3. Problem Statement**

- **P1 — Konteks perubahan grup hilang.** Event membership (join/leave/promote/demote) hanya disinkronkan sebagai snapshot member-contact; tidak dirender sebagai event di timeline. Agent kehilangan konteks "siapa masuk/keluar/dipromosi" saat menangani percakapan grup. (BE: `handleParticipantsUpdate` abaikan `data.action`; FE: tidak ada system message membership.)
- **P2 — Kirim gagal silent di announcement-only group.** ~70% akun bisnis adalah non-admin. Di grup announcement-only, hanya admin boleh kirim. Agent non-admin yang mengirim akan gagal tanpa feedback jelas. BE tidak membaca flag `announce`; FE tidak punya guard.
- **P3 (minor) — Member card tanpa identitas visual.** Member list sudah ada tapi card hanya teks (phone + nama), tanpa avatar.

---

## **4. Objectives and Key Results**

| Objective | Key Result |
|-----------|-----------|
| O1: Agent punya konteks penuh perubahan grup | Semua event membership (add/remove/promote/demote) + subject/icon change tampil sebagai system line di timeline |
| O2: Cegah kirim gagal silent | Agent non-admin di grup announcement-only mendapat indikator jelas + composer ter-guard sebelum kirim |
| O3: Tidak ada regresi + zero perf impact | Group messaging path existing lolos regresi; perubahan BE event-read bersifat incremental (bukan full re-fetch) |

---

## **5. User Stories and Acceptance Criteria**

| ID | Prioritas | User Story | Acceptance Criteria |
|----|-----------|------------|---------------------|
| US-001 | P1 | Sebagai Agen, saya ingin melihat ketika ada anggota ditambahkan/dikeluarkan dari grup sehingga saya tahu perubahan keanggotaan. | 1. Given ada member add/remove di WA grup, When agen buka room, Then system line tampil ("X ditambahkan oleh Y" / "X keluar"). 2. Given event, Then timestamp + pelaku (jika ada) benar. 3. Given system line, Then bukan bubble message (centered separator). |
| US-002 | P1 | Sebagai Agen, saya ingin melihat ketika anggota dipromosi/didemosi admin sehingga saya tahu perubahan peran. | 1. Given promote/demote di WA grup, When agen buka room, Then system line tampil ("X dijadikan admin" / "X bukan lagi admin"). 2. Given snapshot `isAdmin` berubah di member list, Then badge admin di member content ikut ter-update. |
| US-003 | P2 | Sebagai Agen, saya ingin melihat ketika nama/ikon grup diubah sehingga konteks grup tetap jelas. | 1. Given subject change, Then system line "Nama grup diubah menjadi ...". 2. Given icon change terdeteksi, Then system line "Ikon grup diubah". |
| US-004 | P0 | Sebagai Agen non-admin, saya ingin tahu bahwa grup announcement-only sehingga saya tidak mengirim pesan yang gagal. | 1. Given grup `announce=true` dan akun bisnis non-admin, When agen buka room, Then indikator "Hanya admin yang bisa kirim" tampil di header/composer. 2. Given kondisi tsb, Then composer disable atau beri warning sebelum kirim. 3. Given akun bisnis adalah admin, Then composer normal (tanpa guard). 4. Given grup non-announcement, Then composer normal. |
| US-005 | P2 | Sebagai Agen, saya ingin melihat avatar initial di member list sehingga lebih mudah membedakan member. | 1. Given member list grup, Then tiap card tampil avatar initial dari displayName. 2. Given tidak ada displayName, Then fallback inisial dari phone/"?" . |

---

## **6. Functional Requirements**

### **Membership System Event (BE emit)**
- **FR-001 [P1]:** BE MUST membaca field `action` (`add`/`remove`/`promote`/`demote`) dari event `group-participants.update` alih-alih hanya re-snapshot.
- **FR-002 [P1]:** BE MUST meng-emit event membership sebagai **MessageUtility** (bukan tipe message baru) dengan `metaData.{action, userName, timestamp, translationKey}`.
- **FR-003 [P1]:** BE MUST melakukan update member incremental berdasarkan `action` — MUST NOT full `getGroupMetadata` re-fetch per event (perf).
- **FR-004 [P3 — assumption]:** BE SHOULD meng-emit event subject change (dari `groups.update`) sebagai MessageUtility. Icon change TIDAK dijamin terdeteksi dari WA (tidak ada sinyal eksplisit selain `groups.update` yang sudah menyediakan `photo` fetch) — tandai sebagai assumption, verifikasi saat implementasi; turunkan ke P3/drop bila WA tidak kirim sinyal icon yang andal. *(Catatan: `handleGroupUpdate` existing SUDAH update contact subject+photo (`baileys.service.ts:1940-1952`) — FR-004 menambah EMIT EVENT di jalur yang sama, bukan handler terpisah, agar tidak double-handle.)*

### **Membership System Event (FE render)**
- **FR-005 [P1]:** FE MUST merender membership event via `MessageUtilitySeparator` existing dengan `translationKey` baru per jenis event. MUST NOT membuat `MessageTypeEnum` baru.
- **FR-006 [P1]:** FE MUST menampilkan event sebagai centered system line (bukan bubble).

### **Announcement-mode Guard**
- **FR-007 [P0]:** BE MUST membaca flag `announce` dari `groups.update` dan `groupMetadata` initial → simpan ke contact/conversation metadata.
- **FR-008 [P0]:** FE MUST mendeteksi apakah akun bisnis adalah admin grup (match `accountChannel.phoneNumber` ter-normalisasi vs `memberContactInfo` yang `isAdmin`).
- **FR-009 [P0]:** FE MUST menampilkan indikator "Hanya admin yang bisa kirim" ketika `announce=true` dan akun non-admin.
- **FR-010 [P0]:** FE MUST men-disable composer (input + tombol kirim) dan menampilkan tooltip "Hanya admin yang bisa kirim" ketika kondisi FR-009 terpenuhi. *(Keputusan Gate A: disable+tooltip, bukan warning-before-send.)*
- **FR-011 [P0]:** FE MUST membiarkan composer normal ketika akun admin ATAU grup non-announcement.

### **Member Avatar**
- **FR-012 [P2]:** FE MUST menampilkan avatar initial (dari `displayName`, fallback phone/"?") di tiap member card. MUST NOT memuat foto grup asli.

---

## **7. Error Handling**

- **EH-001:** Jika `action` tidak dikenali di `group-participants.update`, BE MUST fallback ke re-snapshot member (behavior lama) + log, TIDAK crash.
- **EH-002:** Jika `translationKey` membership tidak ada di i18n, FE MUST fallback ke `content` string mentah (pola `MessageUtilitySeparator` existing), TIDAK blank.
- **EH-003:** Jika deteksi self-admin gagal (data `accountChannel`/`memberContactInfo` tidak lengkap), FE MUST default ke composer normal (fail-open) — jangan blokir agent karena data tak lengkap.
- **EH-004:** Jika flag `announce` tidak tersedia dari WA, FE MUST treat sebagai non-announcement (composer normal).

---

## **8. Edge Cases**

- **EC-001:** Grup besar (ratusan member) burst event membership — incremental update (FR-003) harus tetap efisien; tidak boleh N× full metadata fetch.
- **EC-002:** Akun bisnis adalah admin DAN grup announcement-only → composer normal (FR-011), tanpa indikator.
- **EC-003:** Promote lalu demote cepat berturut → dua system line berurutan, snapshot `isAdmin` akhir benar.
- **EC-004:** Member yang di-remove adalah akun bisnis sendiri (grup di-kick) → tetap render event; behavior conversation setelahnya mengikuti behavior existing (di luar scope).
- **EC-005:** `announce` berubah saat agent sedang buka room → indikator + guard ter-update tanpa reload (jika socket update tersedia); minimal ter-apply saat refresh.

---

## **9. UI & UX Requirements**

- Membership event: centered system line, teks abu-abu kecil, konsisten dengan date/junk separator existing (`my-4 text-center text-sm text-slate-600`).
- Announcement indikator: badge/banner di area header atau atas composer, teks jelas Bahasa Indonesia ("Hanya admin yang bisa mengirim pesan di grup ini").
- Composer guard: disable + tooltip sebelum kirim. *(Dikunci Gate A — lihat FR-010.)*
- Avatar initial: konsisten dengan `AvatarWithFallback` style non-group (inisial 2 huruf uppercase).

---

## **10. Field & Validation**

### Membership Event MessageUtility `metaData` (BE → FE)
| Field | Tipe | Wajib | Catatan |
|-------|------|-------|---------|
| `action` | string | Ya | `member_added`/`member_removed`/`member_promoted`/`member_demoted`/`subject_changed`/`icon_changed` |
| `userName` | string | Tidak | Pelaku aksi (jika WA menyediakan) |
| `targetName` | string | Tidak | Target aksi (member yang ditambah/dikeluarkan) |
| `timestamp` | string ISO | Ya | Waktu event |
| `translationKey` | string | Ya | Kunci i18n per jenis event |

### Announcement flag (BE → FE, di contact/conversation metadata)
| Field | Tipe | Wajib | Catatan |
|-------|------|-------|---------|
| `announce` | boolean | Tidak | `true` = only-admins-can-send; absent = treat false |

---

## **11. Non-Functional Requirements**

- **NFR-001 (Perf, zero-tolerance):** Perubahan BE event-read MUST incremental; tidak menambah beban `getGroupMetadata` fetch dibanding baseline. Idealnya **mengurangi** (baseline saat ini full re-fetch per event).
- **NFR-002 (No regresi):** Group & direct messaging path existing (text/media/reply/edit/delete/@mention) MUST lolos regresi penuh.
- **NFR-003 (Feature flag):** Membership event rendering SHOULD flag-gated untuk rollout bertahap.
- **NFR-004 (i18n):** Semua string membership event + announcement indikator MUST tersedia di i18n Bahasa Indonesia.

---

## **12. API / Event Contract**

### Event: `group-participants.update` (Baileys → BE)
- BE membaca `{ id, participants, action }` (sebelumnya hanya `{ id }`).
- `action ∈ {add, remove, promote, demote}`.

### Event: `groups.update` (Baileys → BE)
- BE membaca `{ id, subject?, announce? }` (sebelumnya hanya `subject`).

### MessageUtility (BE → conversation-service → FE)
- Emit via jalur event existing (seperti junk/number-change MessageUtility) dengan `metaData` di §10.

### Protected contract
- `CONVERSATION_UPDATE_MEMBER_CONTACT` existing TIDAK boleh berubah shape-nya.
- Terminologi `participants`/`memberIds`/`MEMBERS_ADDED` existing = agen assignee, TIDAK boleh di-repurpose.

---

## **13. Dependencies & Risks**

| Item | Tipe | Catatan |
|------|------|---------|
| `handleParticipantsUpdate` (`baileys.service.ts:1875-1902`) | Dependency | Titik baca `action` + incremental update |
| `handleGroupUpdate` (`baileys.service.ts:1940-1952`) | Dependency | Titik baca `announce` + subject |
| `MessageUtilitySeparator.tsx:54-107` | Dependency | Renderer existing untuk system line |
| `ConversationGrupMemberContent.tsx` | Dependency | Member list + admin split existing (avatar + badge) |
| conversation-service inbound processor | Dependency | Terima MessageUtility membership |
| R1 — Burst event grup besar | Risk | Mitigasi via incremental update (FR-003/NFR-001) |
| R2 — Self-admin detection salah | Risk | Fail-open (EH-003) agar tidak blokir agent |
| R3 — Terminologi tertukar (agen vs WA member) | Risk | Protected di §12; jangan pakai tipe `MEMBERS_ADDED` existing |

---

## **14. Success Metrics**

- 100% jenis event membership (add/remove/promote/demote) + subject change ter-render di timeline (verifikasi QA trigger per event).
- 0 regresi pada group messaging path (regression suite).
- Agent non-admin di grup announcement-only mendapat guard sebelum kirim (0 kirim gagal silent di skenario uji).
- Perf: jumlah `getGroupMetadata` call per event membership ≤ baseline (idealnya turun).

---

## **15. Future Considerations**

- Fase 2: reaction rendering + `groups.upsert` subscribe.
- Fase 3 (DEFERRED): group management write (announcement toggle, add/remove/promote, invite, settings).
- Ephemeral indicator (dilepas dari Fase 1).
- Poll vote aggregation (plan-only).

---

## **16. Limitations**

- Visibility only — tidak ada aksi management (sesuai scope Fase 1).
- Announcement guard bergantung ketersediaan flag `announce` dari WA; jika WA tidak kirim, treat non-announcement (EH-004).
- Subject/icon change bergantung event `groups.update` dari WA.

---

## **17. Appendix**

### Glossary
- **MessageUtility:** tipe message non-bubble SatuInbox yang dirender sebagai centered system line (existing, dipakai junk/number-change).
- **announce:** flag WA grup = "only admins can send".
- **self-admin:** akun bisnis (account channel) yang berstatus admin di grup.

### UI Labels (Bahasa Indonesia)
- "{nama} ditambahkan ke grup"
- "{nama} keluar dari grup"
- "{nama} dijadikan admin"
- "{nama} bukan lagi admin"
- "Nama grup diubah menjadi {subject}"
- "Hanya admin yang bisa mengirim pesan di grup ini"

### Open Questions
- ~~**OQ-02:** Member list refresh real-time atau on-open?~~ **RESOLVED (Gate A):** on-open via `use-refresh-group-participants`, tidak real-time di Fase 1.
- **OQ-05:** Rename terminologi `participants`→`groupMembers` — scope refactor terpisah, tidak di PRD ini.
- ~~**OQ-A:** UX composer guard~~ **RESOLVED (Gate A):** disable+tooltip (lihat FR-010).

### References
- Change Intake Brief v1.6 §4.4 Fase 1
- `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md`
