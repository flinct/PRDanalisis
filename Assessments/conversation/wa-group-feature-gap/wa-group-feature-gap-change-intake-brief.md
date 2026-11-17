# Change Intake Brief: WhatsApp Group Feature Enablement

> **Artifact Type:** Change Intake Brief
> **Source Request / BRD:** User request 2026-11-12 ("bahas wa-group-feature-gap, buat roadmap fase 1/2/3")
> **Artifact Path:** `Assessments/conversation/wa-group-feature-gap/wa-group-feature-gap-change-intake-brief.md`
> **Version:** `v1.6`
> **Previous Version:** `v1.5` (lihat Change Log)
> **Rules Applied:** `Rules/core/change-management.md`, `Rules/core/task-router.md`, `Rules/profiles/satuinbox.yml`
> **Supporting Context:** `Memory/global-memory.md`, `Assessments/conversation/wa-group-feature-gap/wa-group-features-BE-map.md`, `Assessments/conversation/wa-group-feature-gap/wa-group-features-FE-map.md`
> **Tanggal Intake:** 2026-11-12
> **Status:** Ready for PRD (Fase 1)

---

## 0. Ringkasan Update Brief

**v1.1 (2026-11-12) — update setelah jawaban OQ-03/OQ-04:**
- OQ-03 dijawab: group management saat ini **hanya dilakukan di WA mobile app** → demand Fase 3 di SatuInbox = **L0/L1** (bukan workflow blocker; agent sudah bisa manage lewat HP).
- OQ-04 dijawab: ratio akun bisnis ~**70% non-admin : 30% admin** → mayoritas akun tidak eligible menjalankan management action.
- **Konsekuensi:** Fase 3 (Group Management) di-**DEFER** (demoted dari HOLD). Tidak lanjut PRD tanpa demand L3+ baru.
- **Pindah scope:** admin-only action guard / indikator "non-admin" (cegah kirim gagal silent di announcement-group) dipindah dari Fase 3 → **Fase 1** karena justru makin relevan dengan ratio 70:30.

**v1.0 (2026-11-12) — initial:**
- Dibangun di atas dua Assessment Report code-verified (BE `v2.7.0`, FE `apps/omnichannel` 1.0.0).
- Scope dikunci sebagai **COMPOSITE_CHANGE** terbagi 3 fase prioritas (Visibility → Messaging gaps → Group Management).
- Routing: SPLIT_REQUEST per fase.

---

## 1. Request Snapshot

**Request Summary:** Tutup gap fitur WhatsApp group di SatuInbox secara bertahap. Saat ini WA group diperlakukan sebagai conversation biasa (messaging solid), tapi visibility member, system event, settings, dan group management hampir seluruhnya absent.

**Business Problem:** Agent menangani percakapan grup WA tanpa bisa melihat daftar member/admin, tanpa konteks perubahan grup (join/leave/promote), tanpa indikator settings (announcement/ephemeral), dan tanpa kemampuan mengelola grup. Konteks hilang → risiko salah tindakan, pesan gagal silent (announcement-only group), dan tidak ada audit perubahan keanggotaan.

**Target User / Role / Stakeholder:** Agent/CS (konsumen utama UI conversation), Supervisor (visibility & audit), PM (Dany Christian), Engineering Lead (Naftal Yunior).

**Expected Outcome:** Roadmap bertahap yang: (1) memanfaatkan data yang sudah ada (`memberContactInfo`) untuk visibility cepat, (2) menutup gap messaging kecil, (3) membangun group management penuh bila terbukti dibutuhkan.

**Urgency / Why Now:** Fondasi messaging sudah matang; gap visibility (Fase 1) low-hanging karena data sudah di-supply BE tapi tidak dirender FE. Fase 3 (management) berat dan harus divalidasi demand sebelum investasi.

---

## 2. Change Classification

| Item | Value |
|------|-------|
| Change Class | `COMPOSITE_CHANGE` (split: Fase 1 ADDITIVE_IMPROVEMENT, Fase 2 ADDITIVE_IMPROVEMENT, Fase 3 NEW_FEATURE) |
| Primary Domain | `Conversation` (WhatsApp Web subsurface) |
| Request Shape | Add (Fase 1-2) + Add/Change (Fase 3) |
| Initial Complexity Signal | Fase 1 Medium · Fase 2 Low · Fase 3 High |
| Needs Split? | Yes — 3 fase, owner & delivery path berbeda |

### Classification Rationale
- Fase 1 & 2 = additive, memanfaatkan data/kapabilitas existing, reversible, blast radius kecil → lane Standard.
- Fase 3 = kapabilitas baru (RPC WA write, Baileys group write, model role granular) yang menyentuh shared WA service + conversation-service → lane Governed, butuh approval.
- Objektif, owner, risk, dan delivery path tiga fase berbeda → wajib split.

---

## 3. Current State Verification

### 3.1 PRD Status
| Item | Finding |
|------|---------|
| Relevant existing PRD | `PRD/Whatsapp web v2/` (SOURCE OF TRUTH); WA Group Mention tercatat sebagai fitur (sebagian built) |
| PRD status | Partial — group messaging tercakup; group visibility/management belum ada PRD khusus |
| PRD treatment candidate | Fase 1: New PRD. Fase 2: patch PRD WA Web v2 + tickets. Fase 3: DEFERRED (no PRD sampai demand L3+) |

### 3.2 Implementation Status
| Surface | Finding | Evidence / Source |
|---------|---------|-------------------|
| BE | BUILT 10 · PARTIAL 6 · ABSENT 34. Group = consume-only (read metadata, sync member, send/receive). Zero group-write RPC. | `wa-group-features-BE-map.md`; `libs/common/src/lib/enums/index.ts:348-362`; `baileys.service.ts:245-308,425,1574-1651` |
| FE | BUILT 10 · PARTIAL 9 · ABSENT 14. Messaging + mention solid; member drawer, system event, settings UI absent. | `wa-group-features-FE-map.md`; `use-group-participants.ts:57`; `ConversationChatroomBuble.tsx:425-449` |
| Runtime / Current Behavior | WA group = conversation ber-flag `isGroup`; member tersimpan di `memberContactInfo` (nama, phone, `isAdmin`, `lid`) tapi hanya dipakai mention picker. | kedua report |

### 3.3 Related Sources
- `Memory/global-memory.md`: WA Group Mention tercatat di daftar fitur belum/partial diimplementasi.
- `Assessments/conversation/wa-group-feature-gap/wa-group-features-BE-map.md` — mapping BE exhaustive.
- `Assessments/conversation/wa-group-feature-gap/wa-group-features-FE-map.md` — mapping FE exhaustive.

---

## 4. Scope Boundary

### 4.1 In Scope

**Fase 1 — Group Visibility (data sudah ada, UI sebagian sudah terbangun) · Medium · prioritas tertinggi** *(scope di-refine v1.3 setelah re-verify repo — detail di §4.4)*
- Member list: **sudah terbangun** (`ConversationGrupMemberContent.tsx` — list, admin/regular split, count, see-all). Sisa: avatar **initial** di card (foto grup di-drop). [FE — report F-GAP-1 usang]
- WA group **membership event** rendering (join/leave/add/remove/promote/demote/subject/icon): BE emit sebagai **MessageUtility** (baca `action`), FE render via `MessageUtilitySeparator` yang **sudah ada** + `translationKey` baru. [BE P3, FE F-GAP-2 — infra separator sudah ada]
- Announcement-mode guard: indikator "only admins can send" + guard composer untuk akun non-admin (~70% akun). Gabungan BE (baca `announce`) + FE (self-admin detection + disable/warn). [FE risk admin-only + F-GAP-3 subset]
- *(Dropped dari Fase 1: group photo asli; ephemeral indicator — fokus announce-mode.)*

**Fase 2 — Messaging Gap Closure · Low** *(scope dikunci v1.4 — detail §4.4)*
- Reaction rendering FE (BE sudah proses data via `messages.upsert`; render saja). [FE F-GAP-4]
- Subscribe `groups.upsert` agar grup baru ter-register tanpa menunggu pesan masuk. [BE P2]
- *(Plan-only, bukan priority: poll vote aggregation — butuh BE decrypt+aggregate, bukan sekadar unsuppress. Didokumentasikan untuk referensi, tidak develop sekarang.)*
- *(Skip default: subscribe `messages.reaction` BE — reaction yang datang sebagai message sudah tertangkap; zero-tolerance perf.)*
- *(Pindah ke Fase 1: granular promote/demote — overlap penuh dengan 1.5a membership event.)*

**Fase 3 — Group Management (kapabilitas baru) · High · DEFERRED**
> **Status: DEFERRED (v1.1).** OQ-03 = management hanya dilakukan di WA mobile app (demand L0/L1, bukan workflow blocker). OQ-04 = ~70% akun non-admin, tidak eligible. Tidak lanjut ke PRD tanpa demand L3+ baru. Catatan scope disimpan untuk referensi masa depan.
- RPC baru `WHATSAPP_GROUP_*`: create, add/remove member, promote/demote, edit subject/description/icon, invite link (get/revoke/join), settings (announcement/locked/member-add-mode), ephemeral toggle, membership approval mode + approve/reject pending.
- Handler Baileys write + model data member role granular.
- UI group settings edit (admin-only). *(Admin-only read guard/indikator sudah dipindah ke Fase 1.)*
- Outbound reaction & poll create (opsional, bila diminta).

### 4.2 Out of Scope
- Community / announcement-community / linked groups / subgroups (ABSENT total; fitur terpisah).
- Forward message, pin pesan WA (beda dari pin conversation inbox).
- Per-participant read receipt (read-by list) — WA group read semantics kompleks; tandai follow-up terpisah.

### 4.3 Protected Existing Behavior
- Jalur inbound/outbound group messaging existing (text/media/location/contact, reply, edit, delete, @mention/@all) TIDAK boleh regresi.
- Zero-tolerance perf impact pada WA service & conversation-service (user constraint). Fase 3 group-write tidak boleh menambah beban event burst di grup besar; granular promote/demote (Fase 2) justru mengurangi beban existing.
- Terminologi `participants`/`memberIds`/`MEMBERS_ADDED` existing = agen assignee; TIDAK boleh di-repurpose jadi WA member tanpa keputusan eksplisit. [FE F-INC-1]
- Distinction `isGroup`/`isGroupComment` dan guard direct-only action (hide camera/ticket/close) tetap.

### 4.4 Action Breakdown (per fase)

> Estimasi = rentang jam engineering indikatif untuk prioritisasi (bukan tabel kompleksitas→durasi final); angka final ditetapkan eng saat PRD/planning (OP hour-based). Baseline = 2 Assessment Report code-verified.

**Fase 1 — Group Visibility** *(REVISI v1.3 — re-verified langsung ke repo FE+BE; member list/count/separator ternyata sudah terbangun, estimasi turun ~45%)*

| # | Action | Surface | Baseline (verified) | Kerja tersisa | Evidence anchor | Est (jam) |
|---|---|---|---|---|---|---|
| 1.1 | Member list (bukan drawer baru) | FE | **BUILT** — `ConversationGrupMemberContent.tsx` sudah render `memberContactInfo`: list phone+displayName, connection badge, see-all expand, empty/loading state | Tambah avatar **initial** di `MemberCard` (foto grup drop per keputusan) | `ConversationGrupMemberContent.tsx:145-157,268-301` | 2–4 |
| 1.2 | Admin badge | FE | **PARTIAL** — admin sudah dipisah via section (`filterMembersByRole` → section "admin"/"memberAccount") | Badge "Admin" inline per-card (opsional; grouping sudah informatif) | `ConversationGrupMemberContent.tsx:130-135,291-295` | 0–1 |
| 1.3 | Member count | FE | **BUILT** — `totalCount` → `AccordionDetails count` | — (done) | `ConversationGrupMemberContent.tsx:235,195,286` | 0 |
| 1.4 | Group photo asli | FE | — | **DROP** (keputusan: avatar initial saja) | `AvatarWithFallback.tsx:64` | 0 |
| 1.5a | Membership event: BE emit (termasuk granular action eks-2.4) | BE | **ABSENT** — `handleParticipantsUpdate` abaikan `data.action` (destructure `{id}` saja), full `getGroupMetadata` re-fetch; `messageStubType` nihil | Baca `action` (add/remove/promote/demote) → update **incremental** (bukan full re-fetch, perf) + emit sebagai **MessageUtility** (bukan tipe message baru); subject/icon dari `groups.update`/upsert | `baileys.service.ts:1875-1902,1940-1952`; grep `messageStubType` nihil | 14–22 |
| 1.5b | Membership event: FE render | FE | **ABSENT event, infra BUILT** — `MessageUtilitySeparator` sudah handle `metaData.{action,userName,reason,timestamp,translationKey}` + i18n (dipakai junk/number-change); route `type:'utility'` di `MessageItem` | Tambah `translationKey` membership + mapping di separator (TANPA enum/renderer baru) | `MessageUtilitySeparator.tsx:54-107`; `MessageItem.tsx:59-67` | 2–4 |
| 1.6+1.7 | Announcement-mode guard (announce = "only admins can send") | BE+FE | **ABSENT** — `handleGroupUpdate` abaikan `announce`; tak ada self-admin detection/guard composer | BE: baca `announce` dari `groups.update`+metadata → simpan ke contact/conversation. FE: deteksi akun bisnis admin? (match `accountChannel.phoneNumber` vs `memberContactInfo.isAdmin`); jika announce & non-admin → indikator + disable/warn composer (cegah kirim gagal silent; ~70% akun non-admin) | `baileys.service.ts:1940-1952`; `ConversationGrupMemberContent.tsx:68,100-108`; `use-group-participants.ts:54` | 8–12 |

Total indikatif Fase 1: **~26–41 jam** (termasuk perf-fix eks-2.4 di 1.5a). Dependency: 1.2←1.1; 1.5b←1.5a (kontrak MessageUtility BE↔FE); 1.7(FE)←1.6(BE announce) + self-admin detection.

> **Catatan verifikasi v1.3:** Report FE-map menilai member drawer/count ABSENT & system-event butuh tipe message baru — ternyata usang. `ConversationGrupMemberContent.tsx` + `MessageUtilitySeparator.tsx` sudah ada di repo. Scope riil Fase 1 = (a) avatar initial minor, (b) BE emit membership event sebagai MessageUtility + FE i18n mapping, (c) announcement guard BE+FE. 1.6 ephemeral indicator dilepas dari Fase 1 (fokus announce-mode sesuai keputusan).

**Fase 2 — Messaging Gap Closure** *(REVISI v1.4 — re-verified repo; scope develop dikunci)*

| # | Action | Surface | Baseline (verified) | Keputusan + kerja | Evidence anchor | Est (jam) |
|---|---|---|---|---|---|---|
| 2.1 | Reaction render | FE | **BE sudah proses** — `reactionMessage` ∈ `STRUCTURED_TYPES`, `extractReactionPayload` → `MessageTypeEnum.UTILITY` (`rawType=reactionMessage`) via `messages.upsert`; FE buang ke fallback "unsupported" | **DEVELOP.** Buat `ReactionMessage` renderer (pola `PollMessage`); route `rawType==='reactionMessage'` di `UtilityMessage` sebelum fallback; baca `metaData.whatsapp.reaction` | `structured-payload.util.ts:460-474,570-578`; `baileys.util.ts:51,453`; `UtilityMessage.tsx:57-58` | 4–6 |
| 2.1-BE | Subscribe `messages.reaction` | BE | ABSENT (`MESSAGES_REACTION` const ada, tak di-subscribe) | **SKIP (default).** Reaction yang datang sebagai message sudah tertangkap; subscribe hanya jika terbukti ada reaction real-time/remove yang hilang. Zero-tolerance perf: event extra tak di-auto-kerjakan | `baileys-events.constant.ts:18`; `setHandlers` nihil | 0 (skip) |
| 2.2 | Poll vote (sampai action) | BE+FE | **PARTIAL** — poll creation sudah render (question+options); `pollUpdateMessage` sengaja disuppress; BE sudah plan aggregation sebagai "Phase 2" di komentar kode | **PLAN-ONLY (bukan priority).** Tidak develop sekarang. Jika diaktifkan: BE `decryptPollVote`+`getAggregateVotesInPollMessage` → update `metaData.whatsapp.poll`, FE `PollContent` render count | `PollMessage.tsx:9-11`; `UtilityMessage.tsx:29,44-47` | (plan) 10–18 |
| 2.3 | Subscribe `groups.upsert` | BE | ABSENT (const ada, tak di-subscribe) | **DEVELOP.** Daftar `GROUPS_UPSERT` di `setHandlers` → register grup baru (resolve contact + initial member sync) tanpa menunggu pesan | `baileys-events.constant.ts:13`; `setHandlers` nihil | 3–5 |
| 2.4 | Granular promote/demote (perf) | BE | PARTIAL (destructure `{id}`, abaikan `action`, full `getGroupMetadata` re-fetch) | **PINDAH KE FASE 1 (1.5a).** `action` yang dibaca di sini = sumber membership event Fase 1 → satu pekerjaan, jangan dihitung dua kali | `baileys.service.ts:1875-1902` | 0 (di Fase 1) |

Total develop Fase 2 (scope terkunci): **~7–11 jam** (2.1 + 2.3). Poll (plan-only) ~10–18 jam jika diaktifkan terpisah. 2.4 diserap Fase 1.

> **Catatan verifikasi v1.4:** Report + breakdown v1.2 salah di dua titik. (a) Reaction inbound SUDAH diproses BE via `messages.upsert` (bukan butuh subscribe `messages.reaction`) — gap hanya di FE render. (b) Poll vote BUKAN "unsuppress FE" — butuh BE decrypt+aggregate (sudah di-plan BE sebagai Phase 2). Keputusan PM: poll plan-only (bukan priority); subscribe reaction BE skip default; 2.4 pindah ke Fase 1.

**Fase 3 — Group Management · DEFERRED** (breakdown referensi bila demand L3+)

| # | Action group | Surface | Kerja | RPC baru |
|---|---|---|---|---|
| 3.1 | Create group | BE+FE | `groupCreate` + form | `WHATSAPP_GROUP_CREATE` |
| 3.2 | Add/remove member | BE+FE | `groupParticipantsUpdate(add/remove)` + UI | `WHATSAPP_GROUP_PARTICIPANTS_UPDATE` |
| 3.3 | Promote/demote | BE+FE | `groupParticipantsUpdate(promote/demote)` + UI | (sama 3.2) |
| 3.4 | Edit subject/description/icon | BE+FE | `groupUpdateSubject/Description`, `updateProfilePicture(groupJid)` + form | `WHATSAPP_GROUP_UPDATE_INFO` |
| 3.5 | Invite link (get/revoke/join) | BE+FE | `groupInviteCode`/`groupRevokeInvite`/`groupAcceptInvite` + UI | `WHATSAPP_GROUP_INVITE` |
| 3.6 | Settings (announce/locked/member-add-mode) | BE+FE | `groupSettingUpdate`/`groupMemberAddMode` + toggle edit UI | `WHATSAPP_GROUP_SETTING` |
| 3.7 | Ephemeral toggle | BE+FE | `groupToggleEphemeral` + UI | `WHATSAPP_GROUP_EPHEMERAL` |
| 3.8 | Membership approval | BE+FE | `groupJoinApprovalMode`/`groupRequestParticipantsUpdate` + approve/reject UI | `WHATSAPP_GROUP_APPROVAL` |
| 3.9 | Model role granular | BE | member role data model + audit "siapa promosi siapa" | — |
| 3.10 | Outbound reaction & poll create (opsional) | BE+FE | `sendMessage({react})`, `sendMessage({poll})` | extend `SEND_MESSAGE` |

Absence evidence: `enums/index.ts:348-362` (RPC list tanpa group-write); grep `apps/whatsapp/src` group-write Baileys methods → nihil.

#### 4.4.1 Fase 3 — Detailed Breakdown (referensi, DEFERRED)

> Re-verified v1.5 langsung ke repo. Kesimpulan: **bukan greenfield arsitektur** — pola RPC/permission/model sudah ada, tinggal tambah action write. Total **~74–118 jam**. Jangan develop tanpa demand L3+.

**Fondasi yang SUDAH ada (tidak perlu dibangun):**

| Fondasi | Evidence | Manfaat |
|---|---|---|
| RPC pattern `@MessagePattern` | `app.controller.ts:364-370` (`refreshGroupParticipants`) | Template persis tiap group action baru |
| Permission `MANAGE_WHATSAPP_WEB` | `default-permission.constant.ts:99,282` | RBAC gate sudah ada |
| `updateProfilePicture(id, url)` | `baileys.service.ts:1225-1234` | Icon edit grup **sudah bisa** (param `id` = group JID) |
| Member sync `saveParticipants` | `baileys.service.ts:1336-1374` | Data model member siap |
| `getGroupMetadata` | `baileys.service.ts:425` | Read untuk verifikasi pasca-action |

**A. Membership write · ~10–16 jam**

| ID | Action | Baileys | RPC baru | Est |
|---|---|---|---|---|
| 3A.1 | Add member | `groupParticipantsUpdate(jid,[jids],'add')` | `WHATSAPP_GROUP_PARTICIPANT_UPDATE` | 4–6 |
| 3A.2 | Remove/kick | `groupParticipantsUpdate(...,'remove')` | (param action) | 2–3 |
| 3A.3 | Promote/demote | `groupParticipantsUpdate(...,'promote'/'demote')` | (param action) | 2–3 |
| 3A.4 | Handle result/error per-participant | — | — | 2–4 |

Satu RPC melayani add/remove/promote/demote via param `action`; return status per-JID (WA bisa partial-fail).

**B. Group info write · ~6–10 jam**

| ID | Action | Baileys | RPC | Est |
|---|---|---|---|---|
| 3B.1 | Edit subject | `groupUpdateSubject` | `WHATSAPP_GROUP_UPDATE_INFO` | 2–3 |
| 3B.2 | Edit description | `groupUpdateDescription` | (sama) | 2–3 |
| 3B.3 | Edit icon | `updateProfilePicture(groupJid,url)` | (sama) — fungsi sudah ada | 2–4 |

**C. Invite · ~8–12 jam**

| ID | Action | Baileys | RPC | Est |
|---|---|---|---|---|
| 3C.1 | Get invite link | `groupInviteCode` | `WHATSAPP_GROUP_INVITE` | 2–3 |
| 3C.2 | Revoke invite | `groupRevokeInvite` | (sama) | 2–3 |
| 3C.3 | Join via invite | `groupAcceptInvite` | (sama) | 2–3 |
| 3C.4 | Preview invite info | `groupGetInviteInfo` | (sama) | 2–3 |

**D. Settings · ~14–20 jam**

| ID | Action | Baileys | RPC | Est |
|---|---|---|---|---|
| 3D.1 | Announcement mode write | `groupSettingUpdate('announcement'/'not_announcement')` | `WHATSAPP_GROUP_SETTING` | 3–5 |
| 3D.2 | Lock edit info | `groupSettingUpdate('locked'/'unlocked')` | (sama) | 2–4 |
| 3D.3 | Member add mode | `groupMemberAddMode` | (sama) | 2–3 |
| 3D.4 | Ephemeral toggle | `groupToggleEphemeral` | `WHATSAPP_GROUP_EPHEMERAL` | 3–5 |
| 3D.5 | Join approval (mode + approve/reject) | `groupJoinApprovalMode`, `groupRequestParticipantsList/Update` | `WHATSAPP_GROUP_APPROVAL` | 4–8 |

**E. Create + Leave · ~6–10 jam**

| ID | Action | Baileys | RPC | Est |
|---|---|---|---|---|
| 3E.1 | Create group | `groupCreate(subject,participants)` | `WHATSAPP_GROUP_CREATE` | 4–6 |
| 3E.2 | Leave/dismiss group | `groupLeave` | `WHATSAPP_GROUP_LEAVE` | 2–4 |

**F. Model + FE · ~30–50 jam**

| ID | Action | Surface | Kerja | Est |
|---|---|---|---|---|
| 3F.1 | Model role granular + audit | BE | Simpan role history ("siapa promosi siapa, kapan") — sekarang hanya snapshot `isAdmin[]` | 8–14 |
| 3F.2 | FE group settings panel | FE | Form edit subject/desc/icon + toggle settings | 10–16 |
| 3F.3 | FE member management | FE | Add/remove/promote/demote dari member list existing (`ConversationGrupMemberContent`) | 8–12 |
| 3F.4 | FE invite link UI | FE | Tampil/copy/revoke invite | 4–8 |

**Total Fase 3: ~74–118 jam** + feature flag wajib + regression full group path + Governed approval lane.

**Kenapa DEFERRED (angka konkret):** 74–118 jam untuk fitur yang sudah bisa dilakukan di WA mobile (demand L0/L1); **70% akun non-admin** tidak eligible → ROI lemah. Masuk akal hanya jika muncul demand L3 (mis. SOP melarang agent buka WA mobile).

**Urutan paling hemat bila nanti dibuka:**
1. **3D.1 announcement write** (3–5 jam) — pasangan alami guard Fase 1; 30% akun admin langsung bisa pakai.
2. **3A.1–3A.3 membership write** (10–16 jam) — kebutuhan operasional CS paling sering (kick spam).
3. **3B info write** (icon/subject/desc) — nice-to-have.
4. **3C invite & 3D.5 approval** — paling jarang.
5. **3E.1 create group** — kemungkinan tak perlu (grup dibuat di HP dulu).

---

## 5. Early Impact Flags

| Area | Flag | Notes |
|------|------|-------|
| Shared entity / lifecycle / state | Yes | WA service + conversation-service bersama; member role model (Fase 1 event, Fase 3 write) menyentuh contact & member-contact entity |
| RBAC / visibility / assignment | Yes | Fase 1 admin-mode guard (self-admin detect) + admin badge visibility; Fase 3 admin-only write action |
| API / webhook / socket / queue / cron | Yes | Fase 2 subscribe `groups.upsert` (reaction sudah tertangkap via `messages.upsert`); Fase 3 RPC `WHATSAPP_GROUP_*` baru + RabbitMQ events |
| SLA / reporting / export | No | Tidak menyentuh SLA/report (verifikasi saat PRD) |
| Migration / rollback / feature flag | Yes | Fase 3 wajib feature flag; membership event rendering (Fase 1) sebaiknya flag-gated |
| Existing regression scope | Yes | Group messaging path existing harus diregresikan tiap fase |

### Early Blast-Radius Notes
- Fase 1: member list/count sudah ada; kerja riil = BE emit membership event sebagai MessageUtility (baca `action`, incremental — perf-positive) + FE i18n mapping di `MessageUtilitySeparator` existing + announcement guard BE+FE. Blast radius kecil-sedang.
- Fase 2: tambah subscribe `groups.upsert` + FE reaction render; reaction sudah diproses BE. Volume event tetap dijaga (zero-tolerance perf).
- Fase 3: DEFERRED. Blast radius besar — RPC + Baileys write + model + UI; menyentuh shared WA service. Governed lane bila dibuka.

---

## 6. Routing Decision

| Item | Value |
|------|-------|
| Routing Decision | `SPLIT_REQUEST` → Fase 1 `ROUTE_NEW_PRD`, Fase 2 `ROUTE_PATCH_EXISTING_PRD` (+ tickets), Fase 3 `HOLD_NEEDS_DISCOVERY` (DEFERRED — demand L0/L1, 70% akun non-admin) |
| Recommended Next Rules | `Rules/core/requirements.md`, `Rules/core/analysis-and-risk.md`, `Rules/core/test-design.md` |
| Recommended Next Artifact | Fase 1: PRD v0 Group Visibility (+ admin-guard). Fase 2: patch PRD WA Web v2 + feature tasks. Fase 3: tidak ada — defer sampai demand L3+ |
| Can Proceed to PRD? | Fase 1 Yes · Fase 2 Yes (patch) · Fase 3 No (DEFERRED) |

### Routing Rationale
- Fase 1 ROI tertinggi: data sudah ada di BE, tinggal render + additive event-read → PRD langsung. Admin-guard dipindah ke sini (relevan dengan 70% non-admin).
- Fase 2 perbaikan kecil, cukup patch PRD existing + tickets, tidak perlu PRD baru.
- Fase 3 DEFERRED: management hanya dilakukan di WA mobile (demand L0/L1) + 70% akun non-admin tidak eligible → ROI lemah. Jangan trigger PRD tanpa demand L3+ terbukti.

---

## 7. Blocking Questions & Decisions Needed

| ID | Question / Gap | Why It Matters | Blocking? | Owner |
|----|----------------|----------------|-----------|-------|
| OQ-01 | Delete-for-everyone semantics (for-me vs for-everyone) belum terverifikasi di FE/API contract | Menentukan apakah masuk Fase 2 atau butuh klarifikasi kontrak | No | BE/Analyst |
| OQ-02 | Apakah member drawer butuh real-time refresh atau cukup on-open (via `use-refresh-group-participants`)? | Memengaruhi desain Fase 1 + beban refresh | No | PM/FE |
| OQ-03 | Demand level Fase 3 (group management) | **RESOLVED (2026-11-12):** management hanya dilakukan di WA mobile app → demand L0/L1, bukan workflow blocker. Fase 3 DEFERRED. | Resolved | PM |
| OQ-04 | Akun bisnis umumnya admin di grup? | **RESOLVED (2026-11-12):** ~70% non-admin : 30% admin. Mayoritas tidak eligible management action → ROI Fase 3 lemah; admin-guard dipindah ke Fase 1. | Resolved | PM |
| OQ-05 | Rename terminologi `participants`→`assignees` vs `groupMembers` — scope refactor terpisah atau digabung Fase 1? | Hindari salah-baba analis lanjutan; refactor punya blast radius sendiri | No | Tech Lead |

---

## 8. Approval / Alignment Targets

| Target | Needed For | Status | Notes |
|--------|------------|--------|-------|
| PM / Analyst (Dany Christian) | Scope lock 3 fase + prioritas | Pending | Brief ini sebagai dasar |
| Stakeholder / Business User | Demand validation Fase 3 (OQ-03/04) | Resolved | OQ-03/04 dijawab → Fase 3 DEFERRED |
| FE / BE / Tech Lead (Naftal Yunior) | Technical direction + perf sanity (zero-tolerance) | Pending | Fokus Fase 2 event volume & Fase 3 group-write load |

---

## 9. Downstream Reuse Map

| Downstream Artifact | Path | How This Brief Is Reused |
|---------------------|------|--------------------------|
| PRD Fase 1 (Group Visibility) | `PRD/Whatsapp web v2/PRD WA Web - Group Visibility (Fase 1).md` (v0.1) | source scope, current-state baseline, protected behavior |
| PRD patch Fase 2 | `PRD/Whatsapp web v2/PRD WA Web - Group Messaging Gap Closure (Fase 2).md` (v0.2) | scope messaging gap, impact flags |
| PRD Fase 3 (Group Management) | `PRD/Whatsapp web v2/PRD WA Web - Group Management (Fase 3) [DEFERRED SKELETON].md` (v0.0-draft, DEFERRED non-Gate) | source scope, routing rationale, demand gate (§4.4.1 breakdown) |
| Assessment Report (sumber) | `wa-group-features-BE-map.md`, `wa-group-features-FE-map.md` | baseline evidence code-verified |
| QA Pre-Implementation Review | per fase | impact flags, protected behavior, regression scope |

---

## 10. Change Log

| Date | Change | Author |
|------|--------|--------|
| 2026-11-12 | Initial brief created — split 3 fase dari 2 Assessment Report BE+FE | Dany Christian (PM) |
| 2026-11-12 | v1.1 — OQ-03/04 resolved: Fase 3 DEFERRED (demand L0/L1, 70% non-admin); admin-guard dipindah ke Fase 1 | Dany Christian (PM) |
| 2026-11-12 | v1.2 — tambah §4.4 Action Breakdown per fase (action atomik, BE/FE split, evidence anchor, est jam) | Dany Christian (PM) |
| 2026-11-12 | v1.3 — re-verify Fase 1 langsung ke repo: member list/count/separator sudah BUILT; 1.5b pakai `MessageUtilitySeparator` existing; drop group photo + ephemeral; merge 1.6+1.7 announce-guard; est Fase 1 turun ~41-67→~22-37 jam | Dany Christian (PM) |
| 2026-11-12 | v1.4 — re-verify Fase 2: reaction sudah diproses BE (develop FE render saja); poll vote PLAN-ONLY bukan priority (butuh BE decrypt+aggregate); subscribe `messages.reaction` BE skip default; 2.4 pindah ke Fase 1 (1.5a, overlap); Fase 1 total naik ~22-37→~26-41 jam (serap 2.4) | Dany Christian (PM) |
| 2026-11-12 | v1.5 — tambah §4.4.1 detailed breakdown Fase 3 (referensi, DEFERRED): fondasi existing (RPC pattern/permission/updateProfilePicture), kelompok A-F per action + est, total ~74-118 jam, urutan paling hemat | Dany Christian (PM) |
| 2026-11-12 | v1.6 — review fix: hapus duplikat header Fase 2 (D1); Status Scoped→Ready for PRD (I1); selaraskan Fase 3 DEFERRED di §4.1/§6 (I2); §3.1 Fase 3 no-PRD (I3); anchor `enums:346-358`→`348-362` (S1); §5 impact flags + blast-radius sinkron dengan v1.3/v1.4 (S2/S3); §9 Fase 3 deferred (S4) | Dany Christian (PM) |
