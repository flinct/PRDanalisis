# PRD — 14A: WA Group — Edit Contact External-Ref dari Group Detail

| Field | Value |
|---|---|
| **WP** | 4865 (14A) |
| **Epic** | 4625 |
| **Product Manager** | Dany Christian |
| **Engineering Lead** | Naftal Yunior |
| **Priority** | P0 |
| **Target** | prod-2.8.4 |
| **Status** | **Draft — pending 13A (fondasi)** |
| **Mode** | Standard PRD (FE edit-from-group + wiring ke contact 13A) |
| **Iteration** | 2 (Contact & Operational Scale) |
| **AC Covered** | AC-31, AC-32 (partial) |
| **Gap IDs** | G2-5 (s2-contact-entity-history-breakdown §3) |
| **Depends** | 13A (4864) |
| **Source** | PRD Lincah V2 §2.3 (line 67-83, poin 4 DIREVISI), AC-31 & AC-32; Assessment `section-breakdown/s2-contact-entity-history-breakdown.md` §3 |

---

## 1. Revision History
| Version | Date | Author | Changes |
|---|---|---|---|
| v1.0 | 2026-10-26 | Dany Christian | PRD awal. Keputusan arsitektur: external-ref disimpan di CONTACT (reusable), bukan sessionDetails. Depends 13A (bukan 11A). |
| v1.1 | 2026-11-04 | Dany Christian | Self-contained: AC verbatim §10 Step 5, FR→AC, current-state file:line, Open Question (picker scope). Status → Draft (pending 13A). |

## 2. Overview
Satu WA Group (grup 3PL / seller VIP) dipetakan ke seller/partner. Agent isi mapping manual dari panel detail conversation grup; SatuInbox tak menebak otomatis. Mapping = external-ref pada **identitas (contact)**, reusable lintas grup.

## 3. Keputusan Arsitektur (PM 2026-10-26) — REVISI PRD §2.3 poin 4
External-ref (`ref.client_id`/`ref.store_id`/`ref.partner_id`/`ref.namespace`) melekat pada **contact** (sub-doc `metaData.refs[]`, 13A), bukan wadah grup. Alasan: contact reusable — seller/partner sama muncul di banyak grup; simpan di `sessionDetails` (terkunci per-grup) = duplikat & rawan drift. Simpan di contact = satu sumber, muncul di mana pun contact ada. `sessionDetails` hanya untuk atribut murni-grup.

## 4. Current State (code-verified v2.7.0)

| Aspek | Status | Bukti (file:line) |
|---|---|---|
| Panel group detail (UI) | ✅ ADA | panel detail conversation (chat-detail) grup; member group = `conversation.memberContactInfo: ContactInfo[]` (snapshot) link ke `client-contact` (sumber editable) |
| sessionDetails CRUD+UI | ✅ shipped | `conversation.schema.ts:289-342` `CustomAttributeCollection`/`CustomAttributeField`; gateway CRUD `conversation.controller.ts:2288-2489`; FE `chat-detail/custom-attribute/*` — **tetap untuk atribut murni-grup, bukan external-ref** |
| Storage external-ref (target) | ✅ contact (via 13A) | `client-contact.metaData` (people-service) — reusable; multiple set = 13A |
| Search contact by external-ref (picker) | 🔴 dep 13A | `buildSearchFilter` belum external-ref — 13A FR-003/004 |

## 5. Scope (§2.3, line 75-83, target = contact)
1. Agent isi/update `ref.client_id`/`ref.store_id`/`ref.partner_id`/`ref.namespace` pada CONTACT (member grup) dari panel group detail → tersimpan di `metaData.refs[]` contact (13A), editable.
2. Input manual ATAU cari dari external reference existing — reuse search contact by external ref (13A) sebagai picker.
3. Grup seller VIP → customer/store ref; grup 3PL → partner ref + konteks batch; semua ke contact (multiple set, 13A).
4. Mapping = identitas contact (reusable), bukan terkunci per-grup.
5. Ubah mapping tak hapus history; dicatat audit log contact.
6. Grup tanpa mapping tetap bisa komunikasi.

## 6. Functional Requirements
**FR-001 — Edit contact external-ref dari group detail (P0 · AC-31).** AC: agent edit di panel grup → tersimpan ke `client-contact.metaData`; muncul di konteks contact lain.
**FR-002 — Picker via search external ref (P0).** AC: cari contact by external ref (13A) → pilih → ter-map.
**FR-003 — Multiple set external-ref (P0).** AC: contact simpan >1 set external-ref (reuse 13A multiple).
**FR-004 — Audit + non-destructive (P0 · AC-31).** AC: ubah mapping tercatat audit, history tak hilang.
**FR-005 — Grup tanpa mapping tetap jalan (P0 · AC-32).** AC: grup 3PL banyak seller / belum mapping → tetap bisa komunikasi, tak auto-show ticket tak terkait.

### 6b. Acceptance Criteria — verbatim PRD Lincah V2 §10 (Step 5)

| AC | Skenario | FR | Testability (s10) |
|---|---|---|---|
| AC-31 | Agent isi external_client/store/partner di WA Group → tersimpan + audit | FR-001, FR-004 | 🟢/🟡 CRUD+audit ✅ (via contact 13A); semantics external-ref |
| AC-32 | WA Group 3PL banyak seller / belum mapping → tetap dipakai, tak auto-show ticket tak terkait | FR-005 (scope by entity = 12A) | 🔴 discovery scope via 12A |

## 7. Regression Safety
`sessionDetails` CRUD/UI existing TIDAK diubah (tetap untuk atribut murni-grup). Member snapshot `memberContactInfo` tetap; edit menulis ke client-contact asli. Additive.

## 8. Dependencies & Risks
- **Depends 13A (4864)** — fondasi contact metaData editable + render + search + multiple set. 14A = UI edit-from-group + write ke contact.
- R-001: sinkron snapshot `memberContactInfo` vs `client-contact` setelah edit.

## 8b. Open Questions / Pre-Dev Locks (dari s2 §7)

| OQ | Pertanyaan | Owner | Status |
|---|---|---|---|
| OQ-2c | Reuse `sessionDetails` apa adanya untuk atribut grup, atau collection konvensi khusus? (external-ref sendiri sudah pindah ke contact) | PM + BE | ☐ Open |
| OQ-2f | Edit external-ref dari grup: write hanya untuk authorized agent (bukan Lincah auto)? audit siapa yang edit | PM | ☐ Open |
| OQ-14a | Picker search: scope hasil search contact (per-workspace/RBAC) saat pilih dari grup | BE | ☐ Open |

## 9. Effort
2-3d dev + 2d QA. Bergantung 13A selesai dulu.
