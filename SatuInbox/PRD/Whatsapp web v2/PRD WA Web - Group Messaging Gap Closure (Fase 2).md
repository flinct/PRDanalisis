# **PRODUCT REQUIREMENT DOCUMENT**

> **Judul:** WhatsApp Group Messaging Gap Closure (Fase 2)
> **Status:** PRD Requirement-Ready (Gate B)
> **Versi:** v0.2
> **Domain:** Conversation — WhatsApp Web subsurface
> **PRD Mode:** Patch_Addendum (patch terhadap WA Web v2 — reaction & group registration)
> **Product Manager:** Dany Christian
> **Engineering Lead:** Naftal Yunior
> **Source Brief:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md` (v1.6, §4.4 Fase 2)
> **Baseline Evidence:** `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` (code-verified)
> **Tanggal:** 2026-11-12

---

## **1. Revision History**

| Versi | Tanggal | Perubahan | Author |
|-------|---------|-----------|--------|
| v0.1 | 2026-11-12 | PRD v0 awal Fase 2 dari Change Intake Brief v1.6 (Gate A draft) | Dany Christian |
| v0.2 | 2026-11-12 | Gate A APPROVE_WITH_NOTES — resolve N-F2-1 (reaction aggregation out-of-scope eksplisit), N-F2-2 (groups.upsert dedup existing contact). Status naik Requirement-Ready | Dany Christian |

---

## **2. Overview**

Fase 2 menutup dua gap messaging kecil pada WhatsApp (berlaku grup & direct), memanfaatkan kapabilitas BE yang sebagian sudah ada:
1. **Reaction rendering (FE)** — BE sudah mengekstrak reaction inbound (`reactionMessage` → `MessageTypeEnum.UTILITY`, `metaData.whatsapp.reaction`), tapi FE membuangnya ke fallback "unsupported". Fase 2 merender reaction read-only.
2. **Subscribe `groups.upsert` (BE)** — grup baru yang di-join tak ter-register sampai ada pesan masuk. Fase 2 men-subscribe event agar grup ter-register segera.

### **Scope Definition**

**In Scope (Fase 2):**
1. FE render reaction read-only (emoji) dari `metaData.whatsapp.reaction`.
2. BE subscribe `groups.upsert` → register grup baru (resolve contact + initial member sync).

**Out of Scope:**
- Outbound reaction (kirim reaksi) — bukan Fase 2.
- Poll vote aggregation — plan-only (brief §4.4), butuh BE decrypt+aggregate, tidak develop.
- Subscribe `messages.reaction` BE — skip default (reaction yang datang sebagai message sudah tertangkap; zero-tolerance perf).
- Granular promote/demote (`action`) — pindah ke Fase 1 (1.5a).

---

## **3. Problem Statement**

- **P1 — Reaction tampil "unsupported".** `reactionMessage` masuk sebagai `MessageTypeEnum.UTILITY` dengan `rawType=reactionMessage`, tapi `UtilityMessage.tsx:57-58` membuangnya ke `BubbleUnavailableContent`. Agent melihat "Pesan tidak didukung" alih-alih reaksi emoji — data `metaData.whatsapp.reaction.{emoji, targetMessageId}` sudah tersedia tapi tak dirender.
- **P2 — Grup baru tak ter-register tepat waktu.** `GROUPS_UPSERT` ada di constant tapi tidak di `setHandlers`. Grup yang di-join baru dikenali saat pesan pertama masuk → delay/konteks hilang.

---

## **4. Objectives and Key Results**

| Objective | Key Result |
|-----------|-----------|
| O1: Reaction terlihat benar | Reaction inbound dirender sebagai emoji read-only, bukan "unsupported" |
| O2: Grup baru ter-register segera | Grup yang di-join ter-register tanpa menunggu pesan masuk |
| O3: Zero perf impact + no regresi | Subscribe `groups.upsert` tidak menambah beban berlebih; tidak men-duplicate contact existing; messaging path tidak regresi |

---

## **5. User Stories and Acceptance Criteria**

| ID | Prioritas | User Story | Acceptance Criteria |
|----|-----------|------------|---------------------|
| US-001 | P1 | Sebagai Agen, saya ingin melihat reaksi emoji yang dikirim customer sehingga saya memahami respons mereka. | 1. Given customer react emoji ke pesan, When agen buka room, Then reaksi tampil sebagai emoji (bukan "Pesan tidak didukung"). 2. Given reaction dihapus (emoji kosong), Then tampilan reaksi hilang/ter-update. 3. Given agen melihat reaction, Then read-only (tidak ada tombol react). |
| US-002 | P2 | Sebagai Agen, saya ingin grup WA yang baru di-join langsung muncul/ter-register sehingga saya tidak menunggu pesan pertama. | 1. Given akun bisnis join grup baru, When event `groups.upsert` diterima, Then grup ter-register (contact + initial member sync) tanpa menunggu pesan. 2. Given grup sudah ter-register sebelumnya, Then tidak dibuat contact duplikat. |

---

## **6. Functional Requirements**

### **Reaction Rendering (FE)**
- **FR-001 [P1]:** FE MUST merender reaction ketika `metaData.whatsapp.rawType === 'reactionMessage'` — route keluar dari fallback "unsupported" di `UtilityMessage`.
- **FR-002 [P1]:** FE MUST menampilkan emoji dari `metaData.whatsapp.reaction.emoji` (read-only).
- **FR-003 [P2]:** FE SHOULD mengaitkan reaction ke pesan target via `metaData.whatsapp.reaction.targetMessageId` (tampilan dekat pesan target bila layak; minimal tampil sebagai entri reaksi).
- **FR-004 [P2]:** FE MUST menangani reaction removed (`emoji` null/kosong) — hilangkan/tidak render reaksi, bukan "unsupported".
- **FR-005 [P1]:** FE MUST NOT menyediakan action kirim reaksi (read-only, outbound out-of-scope).

### **Group Registration (BE)**
- **FR-006 [P2]:** BE MUST men-subscribe `GROUPS_UPSERT` di `setHandlers`.
- **FR-007 [P2]:** BE MUST meregister grup baru dari `groups.upsert` (resolve contact + initial member sync via jalur existing).
- **FR-008 [P2]:** BE MUST NOT membuat contact duplikat bila grup sudah ter-register (idempotent — cek `getClientContactByReferenceId`).

---

## **7. Error Handling**

- **EH-001:** Jika `metaData.whatsapp.reaction` tidak lengkap/absent padahal `rawType=reactionMessage`, FE MUST fallback ke tampilan netral (bukan crash, bukan "unsupported" yang menyesatkan).
- **EH-002:** Jika `groups.upsert` membawa grup yang gagal di-resolve metadata, BE MUST log + skip tanpa crash listener lain.
- **EH-003:** Jika `targetMessageId` reaction tidak ditemukan di timeline (pesan target belum/ tidak ada), FE MUST tetap render reaksi sebagai entri (tanpa anchor), tidak crash.

---

## **8. Edge Cases**

- **EC-001:** Reaction ke pesan yang di luar window render (lama) — reaksi tetap tampil sebagai entri tanpa anchor (EH-003).
- **EC-002:** Multiple reaction dari beberapa user ke pesan sama — tiap reaksi tertangani (read-only Fase 2; agregasi count bukan scope).
- **EC-003:** `groups.upsert` untuk grup yang sudah ada → idempotent, tidak duplikat (FR-008).
- **EC-004:** Reaction removed lalu re-added → tampilan ter-update sesuai event terakhir.

---

## **9. UI & UX Requirements**

- Reaction: tampil sebagai emoji kecil (read-only), konsisten dengan konvensi bubble WA. Bila feasible, anchor dekat pesan target; minimal entri reaksi di timeline.
- Tidak ada tombol/aksi react dari SatuInbox.
- Tidak ada perubahan UX untuk `groups.upsert` (murni BE registration).

---

## **10. Field & Validation**

### Reaction metaData (BE → FE, sudah ada)
| Field | Tipe | Wajib | Catatan |
|-------|------|-------|---------|
| `rawType` | string | Ya | `reactionMessage` |
| `reaction.emoji` | string\|null | Tidak | null = reaction removed |
| `reaction.targetMessageId` | string\|null | Tidak | id pesan target |

---

## **11. Non-Functional Requirements**

- **NFR-001 (Perf, zero-tolerance):** Subscribe `groups.upsert` MUST tidak menambah beban berlebih (idempotent, tidak loop re-resolve). Reaction render FE murni presentational, no extra fetch.
- **NFR-002 (No regresi):** Messaging path existing (poll render, link preview, fallback unsupported untuk tipe lain) MUST tidak regresi — perubahan `UtilityMessage` hanya menambah route reaction sebelum fallback.
- **NFR-003 (i18n):** Jika ada label pendamping reaction, MUST tersedia Bahasa Indonesia.

---

## **12. API / Event Contract**

### Event: `groups.upsert` (Baileys → BE)
- BE subscribe + handler register grup baru via jalur `resolveContact`/`saveParticipants` existing.

### MessageUtility reaction (BE → FE, existing)
- `metaData.whatsapp.reaction` sudah di-emit oleh `extractReactionPayload` — tidak ada perubahan kontrak BE.

### Protected contract
- `UtilityMessage` fallback untuk tipe lain (interactive, commerce, unknown) MUST tetap jalan — hanya reaction yang di-route keluar.
- `pollUpdateMessage` suppress tetap (tidak disentuh Fase 2).

---

## **13. Dependencies & Risks**

| Item | Tipe | Catatan |
|------|------|---------|
| `UtilityMessage.tsx:40-59` | Dependency | Titik route reaction sebelum fallback |
| `extractReactionPayload` (`structured-payload.util.ts:460-474`) | Dependency | Sumber `metaData.reaction` (existing) |
| `setHandlers` (`baileys.service.ts:278-325`) | Dependency | Titik subscribe `GROUPS_UPSERT` |
| `getClientContactByReferenceId` | Dependency | Idempotent check FR-008 |
| R1 — targetMessageId tak ketemu | Risk | Mitigasi EH-003 (render tanpa anchor) |
| R2 — groups.upsert duplikat contact | Risk | Mitigasi FR-008 idempotent |
| R3 — regresi fallback tipe lain | Risk | NFR-002 + route reaction sebelum fallback, sisanya intact |

---

## **14. Success Metrics**

- 100% reaction inbound dirender sebagai emoji (0 kasus "unsupported" untuk reaction).
- Grup baru ter-register dari `groups.upsert` tanpa menunggu pesan (verifikasi via log/registration time).
- 0 contact duplikat dari `groups.upsert`.
- 0 regresi pada poll/link-preview/fallback tipe lain.

---

## **15. Future Considerations**

- Outbound reaction (kirim reaksi) — Fase 3 opsional.
- Poll vote aggregation — plan-only (brief §4.4), aktifkan bila demand muncul.

---

## **16. Limitations**

- Reaction read-only; tidak ada agregasi count per-emoji di Fase 2 (hanya tampil).
- `groups.upsert` registration bergantung ketersediaan metadata grup dari WA.

---

## **17. Appendix**

### Glossary
- **reactionMessage:** tipe WA reaction; sudah dipetakan BE ke `MessageTypeEnum.UTILITY` dengan `metaData.whatsapp.reaction`.
- **groups.upsert:** event Baileys saat grup baru masuk/ter-upsert.

### Open Questions
- **OQ-F2-1:** Anchor reaction ke pesan target (FR-003) — tampil inline di bubble target atau entri terpisah? Default: entri/tampil dekat bila layak, verifikasi UX saat implementasi.

### References
- Change Intake Brief v1.6 §4.4 Fase 2
- `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md`
