# Conversation — Section 4: Conversation Detail — Scenario & Flow

> **Author:** Dany Christian · **Created:** 2026-10-23 · **Code-verified** terhadap FE `omnichannel-satuinbox-fe`
> **Scope:** section ke-4 (panel detail kanan). Komponen: `chat-detail/*` + `tracking/*`.
> **Legend:** `[IMPL]` · `[MISMATCH]` beda dari PRD · `[NOT-IMPL]` gap · `[STUB]` UI ada handler kosong.

---

## Flow — Conversation Detail

```
Room header: toggle detail → panel Detail buka/tutup (isDetailsOpen)
      ▼
Urutan section (render order verified di ConversationChatDetailsContent):
  1. Assignee  (team avatar + participants/member; assign/unassign; + SLA metrics FRT/TTC/RLT/Wait di sini)
  2. Attributes (read-only API attributes; account-channel used)
  3. Dynamic Attributes (show-all expandable)
  4. Custom Attribute — Collections (add/rename/delete collection + field; text/select/date/file)
  5. Tracking (courier/shipment tracking timeline — Shopee/logistik, BUKAN SLA)
  6. Client Data (non-group)
  7. Linked Tickets (+ create ticket)
  8. Group Member (group only)
  9. Screenshot (non-group)
 10. Pinned Messages
 11. Conversation History (split view 1:1; group terbatas)
 12. Media
 13. Files
 14. Note
 15. Events / Activity log
 16. Tag (add/remove via popover)
 17. Relation Label (link/unlink conversation & ticket)
Setiap section punya "Show All" expand (ShowAllKey) → full view.
```

---

## A. Panel, header & assignee + SLA metrics

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-01 | IMPL | P0 | State | Room terbuka | 1. Klik toggle detail di Room header | Panel Detail buka (`isDetailsOpen=true`); toggle lagi → tutup |
| DET-02 | IMPL | P1 | Positive | Panel terbuka | 1. Klik Copy ID di header detail | Conversation ID tersalin; toast copySuccess (gagal → copyError; "idUnavailable" bila kosong) |
| DET-03 | IMPL | P0 | Positive | Panel terbuka | 1. Lihat section Assignee | Tampil team inbox avatar + participants (member) |
| DET-04 | IMPL | P0 | Positive | Role bisa manage, belum assigned | 1. Klik assign team | AssignTeamSingleModal; pilih team → assign |
| DET-05 | IMPL | P0 | Positive | — | 1. Klik assign member | AssignMemberMultipleModal; pilih member → assign |
| DET-06 | IMPL | P1 | Positive | Ada participant | 1. Klik unassign pada participant | UnAssignMemberModal → konfirmasi → participant dihapus |
| DET-07 | IMPL | P1 | Permission | Role read-only / override read-only | 1. Lihat assignee | Aksi assign/unassign disabled (isReadOnly) |
| DET-08 | IMPL | P0 | Positive | Conversation punya SLA metrics | 1. Lihat area SLA di Assignee | Tampil FRT / TTC + RLT / Wait Time in Queue (`useGetConversationSLAMetrics`) |
| DET-09 | IMPL | P0 | State | SLA masih berjalan (belum breach/close) | 1. Amati badge SLA | **RealTimeSLABadge** ticking tiap detik; **warna badge via `getDueDateBadgeVariant`** (due-date variant) |
| DET-10 | IMPL | P0 | State | SLA paused (Hold/AUX/di luar office hours) | 1. Amati badge | Badge **pause** (ikon pause), stop ticking; `isWithinOfficeHours` menentukan pause visual |
| DET-11 | IMPL | P1 | State | Agent assigned tapi belum reply | 1. Lihat RLT | RLT pending state (menghitung business ms via officeHoursSnapshot, fallback wall-clock) |
| DET-12 | IMPL | P1 | State | `waitTimeInQueueMs` / `rltMs` null | 1. Lihat metric | Metric null tidak ditampilkan (conditional) |
| DET-13 | IMPL | P2 | Positive | Ada officeHoursSnapshot | 1. Lihat SLA | Snapshot office-hours dipakai untuk perhitungan elapsed (business-hours-aware) |
| DET-14 | IMPL | P1 | State | `participants.length===0` | 1. Lihat assignment state | State = Unassigned; status conversation tetap open/closed (terpisah dari assignment) |

## B. Attributes, dynamic attributes & custom attribute (Collections)

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-15 | IMPL | P1 | Positive | — | 1. Lihat Attributes section | Read-only: conversationId, channelSource (platform), accountConnected (channel used), createdAt |
| DET-16 | IMPL | P1 | Positive | — | 1. Copy conversation ID dari Attributes | ID tersalin + toast |
| DET-17 | IMPL | P1 | Positive | Ada dynamic/open-api attributes | 1. Lihat Dynamic Attributes | metadata key→value (camel→normal label); collapse max N |
| DET-18 | IMPL | P1 | State | Dynamic attributes > max | 1. Klik "See All" | **Overlay full view** (ShowAllKey.CUSTOM_ATTRIBUTES) menggantikan konten panel |
| DET-19 | IMPL | P1 | Positive | Custom Attribute section | 1. Klik "+ Collection" | Collection baru ditambah (handleAddCollection) |
| DET-20 | IMPL | P1 | Positive | Ada collection | 1. Rename collection | Nama ter-update (handleRenameCollection) |
| DET-21 | IMPL | P1 | Positive | — | 1. Add new field (text/select/date/file) | Field baru muncul di collection (handleAddNewField) |
| DET-22 | IMPL | P1 | Positive | Field editable | 1. Isi text/select/date/upload file | Nilai tersimpan per tipe field (TextInputField/SelectInputField/DateInputField/FileInputField) |
| DET-23 | IMPL | P1 | Negative | — | 1. Delete field; 2. Konfirmasi DeleteFieldCollectionModal | Field dihapus |
| DET-24 | IMPL | P1 | Negative | — | 1. Delete collection; 2. Konfirmasi DeleteCollectionModal | Collection dihapus |
| DET-25 | IMPL | P2 | Empty | Belum ada custom attribute | 1. Lihat section | NoDataComponent tampil |

## C. Tracking, client data, linked ticket, group member

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-26 | IMPL | P2 | Positive | Ada data tracking kurir | 1. Lihat Tracking section | Timeline pengiriman (courier, event+waktu). **Catatan: shipment tracking, BUKAN SLA** |
| DET-27 | IMPL | P1 | Positive | Non-group/non-groupComment | 1. Lihat Client Data | Nama + phone + email (opsional) tampil |
| DET-28 | IMPL | P0 | Positive | Non-admin role | 1. Lihat Client Data | Phone & email **di-mask** (`maskPhone`/`maskEmail`); admin lihat penuh |
| DET-29 | IMPL | P1 | Negative | Group / groupComment | 1. Lihat panel | Client Data **tidak** dirender |
| DET-30 | IMPL | P0 | Positive | Ada linked ticket | 1. Lihat Linked Tickets | TicketCard per ticket; collapse max N + See All overlay |
| DET-31 | IMPL | P1 | Positive | — | 1. Klik create ticket di detail | ConversationChatDetailsCreateTicket flow |
| DET-32 | IMPL | P1 | Positive | Group / groupComment | 1. Lihat Group Member section | Daftar member: avatar + isAdmin badge + StatusBadge |
| DET-33 | IMPL | P1 | Negative | Non-group | 1. Lihat panel | Group Member **tidak** dirender |

## D. Screenshot, pinned, history, media, files, note

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-34 | IMPL | P2 | Positive | Non-group, ada screenshot | 1. Lihat Screenshot section | ScreenshotContent / list tampil |
| DET-35 | IMPL | P2 | Negative | Group | 1. Lihat panel | Screenshot section **tidak** dirender (hanya non-group) |
| DET-36 | IMPL | P1 | Positive | Ada pesan di-pin | 1. Lihat Pinned Messages | Daftar pinned (count badge); See All overlay |
| DET-37 | IMPL | P1 | Positive | 1:1 (non-group/non-groupComment) | 1. Buka Conversation History | List history; pilih satu → ConversationHistorySplitView (kiri messages, kanan detail; expand 360→720px) |
| DET-38 | MISMATCH | P2 | Boundary | Group / groupComment | 1. Lihat panel | History **tidak** dirender untuk group (PRD: perlu behavior 1:1 vs group terpisah) |
| DET-39 | IMPL | P1 | Positive | Ada media | 1. Lihat Media section | Grid media; See All overlay |
| DET-40 | IMPL | P1 | Positive | Ada file | 1. Lihat Files section | Daftar file; See All overlay |
| DET-41 | IMPL | P1 | Positive | — | 1. Buka Note; 2. Ketik + submit (Input) | Note dibuat (useCreateConversationNote, optimistic); gagal → temp dihapus + toast failed-create |
| DET-42 | IMPL | P2 | State | Note di-pin | 1. Lihat urutan note | Pinned note di atas (comparePinned → pinnedAt → createdAt) |

## E. Events, tag, relation label

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-43 | IMPL | P1 | Positive | Ada aktivitas | 1. Lihat Events/Activity | ConversationEventsList tampil (assign, close, tag, dll) |
| DET-44 | IMPL | P2 | State | Banyak event | 1. Klik See All events | ConversationEventsExpanded overlay full view |
| DET-45 | IMPL | P1 | Positive | — | 1. Buka Tag popover; 2. **Pilih tag dari daftar existing** (SearchableSelect, exclude yg sudah ada); 3. Add | Tag ter-add; chip muncul. (Bukan create tag baru di sini) |
| DET-46 | IMPL | P1 | Positive | Ada tag | 1. Remove tag | Tag dihapus dari conversation |
| DET-47 | IMPL | P1 | Positive | Relation Label section | 1. Link ke conversation/ticket lain | RelationConversationList / RelationTicketList ter-update |
| DET-48 | IMPL | P1 | Negative | Ada relation | 1. Unlink; 2. Konfirmasi UnlinkRelationLabelModal | Relation dihapus |

## F. Sync, regression & read-only override

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| DET-49 | IMPL | P0 | Regression/Socket | Detail terbuka | 1. Ubah assignee/team | Chat List + Room ter-update via socket/event |
| DET-50 | IMPL | P0 | Regression | — | 1. Ubah tag di detail | Tag update sinkron ke card list |
| DET-51 | IMPL | P1 | Regression | — | 1. Pin pesan di room | Pinned Messages section ter-update |
| DET-52 | IMPL | P1 | Permission | Detail dibuka via override provider (mis. dari history/relation) | 1. Lihat seluruh section | Mode read-only (`ConversationDetailOverrideProvider isReadOnly`); semua aksi mutasi disabled |

## G. PRD-only / mismatch (expected-gap)

| ID | Flag | Prio | Tipe | Scenario | Expected (saat ini) |
|---|---|---|---|---|---|
| DET-53 | NOT-IMPL | P1 | Expected-gap | Reminder user-specific tampil di Detail + align dgn room/list sorting (PRD Detail) | Reminder belum terimplementasi (stub di quick-action) |
| DET-54 | NOT-IMPL | P2 | Expected-gap | Collaborator role terpisah dari assignee (PRD) | Participants = assignee; Collaborator role belum ada |
| DET-55 | MISMATCH | P1 | Expected-gap | SLA metric names "First Response Due / Time to Close Due" (PRD Detail v2.1) | **Koreksi: color/variant badge SUDAH ada (`getDueDateBadgeVariant`, DET-09)**; yang perlu dikonfirmasi = penamaan label "Due" sesuai PRD |
| DET-56 | MISMATCH | P2 | Expected-gap | RLT & Wait Time = tracked non-SLA Phase 1 (no breach) | Pastikan tidak masuk breach engine (global-memory open risk) |
| DET-57 | NOT-IMPL | P2 | Expected-gap | Related Conversations grouping penuh (PRD Related Conversations) | Relation Label ada; grouping "Related Conversations" lengkap belum tentu penuh |
| DET-58 | NOT-IMPL | P2 | Expected-gap | Snooze state visible di Detail | Snooze Conversation undeveloped |

---

**Detail total: 58 scenario** — 52 testable sekarang (A–F), 6 flagged gap/mismatch (G).

> **Catatan verifikasi penting:** beberapa fitur yang global-memory tandai "undeveloped" ternyata **sudah ada di FE**: Custom Attribute **Collections** (add/rename/delete), Relation Label link/unlink, SLA metrics (FRT/TTC/RLT/Wait) **dengan real-time ticking + pause state + due-date badge variant** render di Assignee, masking client data (phone/email). Perlu update memory/assessment. Yang masih gap: Reminder, Collaborator role terpisah, Snooze, Hold di header. SLA "color-threshold" sebagian sudah terwakili badge variant — bukan gap penuh.
