# Conversation — Section 2: Conversation List — Scenario & Flow

> **Author:** Dany Christian · **Created:** 2026-10-23 · **Code-verified** terhadap FE `omnichannel-satuinbox-fe`
> **Scope:** section ke-2 (daftar chat). Komponen: `chat-lists/*` (header, filter, card, quick-action, bulk-action, modals, pull button).
> **Legend:** `[IMPL]` · `[MISMATCH]` beda dari PRD · `[NOT-IMPL]` gap · `[STUB]` UI ada handler kosong.

---

## Flow — Conversation List

```
List header: [toggle sidebar] [Title dinamis] [search toggle]
      │  search → min 2 char; prefix "CV-" harus "CV-<digit>" (else invalid-format tooltip); Esc clear
      ▼
Filter bar: Status(Open/Close) · Read(All/Unread/Read) · Sort(SortBy/Newest/Oldest) · Advance(Agent,Tag,Relation) · Layout columns
      ▼
Chat cards (infinite scroll)
   card = channel icon · nama · preview(trunc) · timestamp · tag chips · ⭐fav · 📌pin · SLA-duration chip · typing dots
   hover → QuickAction "•••" popover:
        assignTo · markRead/Unread · close/reopen · setReminder[STUB] · star/unstar · pin/unpin · markSpam · markJunk
   klik card → buka Room
      │
   Bulk mode (checkbox) → BulkActionHeader (selected count) + menu overflow + primary Close/Reopen
      ▼
Empty → EmptyConversation (title+desc)
Refresh notification banner (ada chat baru)
PullButton → hanya Your Inbox + role Agent + Round Robin OFF (agent pull queue)
```

---

## A. Header, title & search

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-01 | IMPL | P0 | Positive | Di conversation | 1. Lihat header List | Tampil: ikon toggle sidebar + title dinamis + ikon search |
| LIST-02 | IMPL | P1 | State | Section inbox aktif | 1. Perhatikan title | Title = nama section (Your Inbox/dll). Jika `?channel=` → TitleCase channel; `?team=` → TitleCase team (precedence channel>team>section) |
| LIST-03 | IMPL | P0 | Positive | — | 1. Klik ikon search | Search input terbuka (autofocus) |
| LIST-04 | IMPL | P0 | Boundary | Search terbuka | 1. Ketik 1 char | Hint "butuh N char lagi" muncul; search BELUM trigger (min 2 char) |
| LIST-05 | IMPL | P0 | Positive | Search terbuka | 1. Ketik ≥2 char | Search trigger (debounced) ke store; list ter-filter |
| LIST-06 | IMPL | P1 | Negative/Validation | — | 1. Ketik "CV-" lalu huruf (mis "CV-abc") | Invalid format: ikon ⚠ merah + tooltip "format ID tidak valid"; search tidak jalan |
| LIST-07 | IMPL | P1 | Positive | — | 1. Ketik "CV-123" | Dinormalisasi uppercase, search by ID valid |
| LIST-08 | IMPL | P1 | State | Search ada isi | 1. Tekan Esc (atau klik X) | Search clear + input tertutup |

## B. Filter bar

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-09 | IMPL | P0 | Positive | — | 1. Buka filter Status | Opsi: Open, Closed — masing-masing dengan count total |
| LIST-10 | IMPL | P0 | Positive | — | 1. Pilih Status=Closed | List tampil hanya closed; count sinkron |
| LIST-11 | IMPL | P0 | Positive | — | 1. Buka filter Read | Opsi: All, Unread(count), Read(count) |
| LIST-12 | IMPL | P1 | Positive | Status terpilih | 1. Lihat Read count | Read/Unread count scoped ke status terpilih |
| LIST-13 | IMPL | P1 | Positive | — | 1. Buka Sort | Opsi: Sort By(default), Newest, Oldest |
| LIST-14 | IMPL | P1 | Positive | — | 1. Pilih Sort=Oldest | Urutan list berubah; persist dalam sesi |
| LIST-15 | IMPL | P1 | Integration | Advance filter | 1. Buka Advance Filter modal | Section: Agent, Tag, **Relation Label** (fetch dari API, limit 100) |
| LIST-16 | IMPL | P1 | Positive | Advance modal | 1. Pilih 1 agent + 1 tag + 1 relation label; 2. Apply | List ter-filter (`relationLabelKey`); badge "N active filters" tampil |
| LIST-17 | IMPL | P1 | State | Ada filter aktif | 1. Klik Reset Filters | Semua advance filter clear |
| LIST-18 | IMPL | P2 | Integration | Channel = WA Group aktif | 1. Perhatikan filter | Perilaku filter menyesuaikan group channel (isGroupChannel) |
| LIST-19 | IMPL | P2 | Positive | Layout columns | 1. Buka Layout Columns modal | Bisa atur kolom/tampilan list |

## C. Chat card — konten & indikator

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-20 | IMPL | P0 | Positive | Ada conversation | 1. Lihat card | Tampil: channel icon, nama kontak, preview pesan (truncate), timestamp |
| LIST-21 | IMPL | P0 | Positive | Channel beragam | 1. Bandingkan card WA/widget/IG | Icon channel sesuai `platform.code` (fallback live-chat) |
| LIST-22 | IMPL | P0 | Positive | Chat punya tag | 1. Lihat card | Tag chips via TagList; >3 (MAX_VISIBLE_TAGS=3) → "+count", hover tooltip full list |
| LIST-23 | IMPL | P1 | State | Chat di-favorite | 1. Lihat card | Ikon ⭐ (StarFilled) tampil |
| LIST-24 | IMPL | P1 | State | Chat di-pin | 1. Lihat card | Ikon 📌 (PinFilled) tampil |
| LIST-25 | MISMATCH | P0 | Conflict | Chat punya SLA | 1. Lihat SLA chip | Chip = **durasi elapsed ticking** (real-time, GlobalTicker). **PRD minta color %-threshold (Green>50/Yellow/Red≤10)** → mismatch |
| LIST-26 | IMPL | P0 | Integration/Socket | Lawan sedang mengetik | 1. Tunggu event typing | Typing indicator (dots + nama user, max N lalu "+rest") muncul; avatar penulis |
| LIST-27 | IMPL | P1 | Positive | Chat punya linked ticket | 1. Lihat card | Indikator CreatedTicket tampil |
| LIST-28 | IMPL | P1 | Boundary | Preview pesan panjang | 1. Lihat preview | Ter-truncate (tidak overflow) |
| LIST-29 | IMPL | P0 | Positive | — | 1. Klik card | Buka Conversation Room (card jadi active/selected) |
| LIST-30 | IMPL | P0 | State | Chat punya pesan belum dibaca | 1. Lihat card | Unread badge (angka) tampil |
| LIST-31 | IMPL | P1 | State | Ada mention belum dibaca | 1. Lihat card | Unread **mention** badge terpisah (`unreadMentionCount`) |
| LIST-32 | IMPL | P0 | Positive | Non-admin role | 1. Lihat nama kontak | Nama di-mask (`maskDisplayName`) untuk non-admin; admin lihat penuh |
| LIST-33 | IMPL | P1 | Positive | Group conversation | 1. Lihat preview | Format "sender: pesan" (sender label group) |
| LIST-34 | IMPL | P1 | Positive | — | 1. Lihat timestamp | `formatToDynamicDateTime`: relatif (<7hr/hari) atau tanggal penuh |
| LIST-35 | IMPL | P0 | State/Regression | — | 1. Lihat urutan list | **Pinned selalu di atas** (pinnedAt desc), lalu timestamp sesuai arah sort (newest/oldest) |
| LIST-36 | IMPL | P1 | Performance | List sangat panjang (ribuan) | 1. Scroll | Virtualized (InfiniteVirtualContainer), hanya render item visible |

## D. Quick action (per card "•••")

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-37 | IMPL | P0 | Positive | Hover card | 1. Klik "•••" | Popover action terbuka; `stopPropagation` (card tidak ikut terbuka) |
| LIST-38 | IMPL | P0 | Positive | Unassigned chat | 1. Klik "Assign to"; 2. Pilih tipe member/team di AssignConversationModal; 3. Submit | Assign ke member atau team |
| LIST-39 | IMPL | P0 | Positive | Chat unread | 1. Klik "Mark as Read" | Jadi read (label toggle Mark as Unread saat read) |
| LIST-40 | IMPL | P0 | Positive | Chat status open | 1. Klik "Close" | Status → closed; label jadi "Reopen" saat closed |
| LIST-41 | IMPL | P0 | Positive | Chat status closed | 1. Klik "Reopen" | Status → open |
| LIST-42 | STUB | P1 | Expected-gap | — | 1. Klik "Set Reminder" | Handler = `console.log('reminder')` → **NOT-IMPL (stub), tidak ada efek** |
| LIST-43 | IMPL | P1 | Positive | — | 1. Klik "Star"/"Unstar" | Toggle favorite |
| LIST-44 | IMPL | P1 | Positive | — | 1. Klik "Pin"/"Unpin" | Toggle pin (langsung pindah ke atas list) |
| LIST-45 | IMPL | P1 | Positive | — | 1. Klik "Mark as Spam"/"Unmark" | Toggle spam |
| LIST-46 | IMPL | P1 | Positive | — | 1. Klik "Mark as Junked"; 2. Pilih reason (required) + note opsional di JunkReasonModal; 3. Confirm | Junk dengan reason; unmark = toggle balik |
| LIST-47 | IMPL | P2 | Regression | Action apa pun selesai | 1. Lakukan action | Popover tutup (`handleAfterAction setOpen(false)`) |

## E. Bulk action

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-48 | IMPL | P0 | State | — | 1. Aktifkan multi-select | Card avatar berubah jadi **checkbox** (ChatCardCheckboxOrAvatar); BulkActionHeader tampil dengan jumlah terpilih |
| LIST-49 | IMPL | P0 | Positive | ≥1 selected, ada chat open | 1. Klik "Close" bulk | Konfirmasi modal → bulk close |
| LIST-50 | IMPL | P0 | Positive | ≥1 selected closed | 1. Klik "Reopen" bulk | Bulk reopen |
| LIST-51 | IMPL | P1 | Positive | ≥1 selected | 1. Buka menu overflow "⋮" | Secondary bulk actions tampil (assign, dll) |
| LIST-52 | IMPL | P1 | Positive | Bulk assign | 1. Pilih "Assign"; 2. Submit BulkAssignConversationModal | Bulk assign; ValidationBulkConversationModal muncul bila sebagian tak valid |
| LIST-53 | IMPL | P2 | Negative | Group conversation terpilih | 1. Perhatikan primary action | Close/Reopen primary disembunyikan untuk group (tidak bisa resolve group) |
| LIST-54 | IMPL | P1 | State | Nothing actionable | 1. Deselect semua | Toolbar bulk tidak render (hemat DOM) |

## F. Empty, loading, pull, refresh, work-hours

| ID | Flag | Prio | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| LIST-55 | IMPL | P1 | Empty | Filter menghasilkan 0 chat | 1. Lihat list | EmptyConversation (title + description + `data-cy=conversation-empty-state`) |
| LIST-56 | IMPL | P1 | Loading | List sedang fetch | 1. Lihat list | ConversationListSkeleton tampil |
| LIST-57 | IMPL | P0 | Integration | List panjang | 1. Scroll ke bawah | Infinite scroll fetch halaman berikutnya (`useConversations`) |
| LIST-58 | IMPL | P0 | Integration/Socket | Ada chat baru masuk saat idle | 1. Tunggu | ConversationRefreshNotification banner muncul; klik → `refreshAndDismiss` refresh list |
| LIST-59 | IMPL | P0 | Permission/Positive | Role **Agent** + **Your Inbox** + **Round Robin OFF** | 1. Lihat area bawah list | PullButton tampil (agent pull queue) |
| LIST-60 | IMPL | P0 | Negative | Role non-Agent ATAU bukan Your Inbox ATAU Round Robin ON | 1. Lihat area bawah | PullButton **tidak tampil** |
| LIST-61 | IMPL | P1 | Positive | PullButton tampil | 1. Set jumlah (min 1, max=maxPullable); 2. Klik Pull | Tarik N conversation ke agent; badge assigned `current/max` update |
| LIST-62 | IMPL | P1 | Boundary | Agent sudah di limit max conversation | 1. Lihat PullButton | AgentLimitBadge; increment di-disable saat limit tercapai |
| LIST-63 | IMPL | P1 | State/Positive | Role **Agent** + **Round Robin ON** + **di luar jam kerja** + Your Inbox | 1. Lihat list | OutsideWorkHoursBanner tampil; agent bisa accept chat di luar jam (`useAcceptChatOutsideWorkHours`) |
| LIST-64 | IMPL | P2 | Negative | Dalam jam kerja / role lain | 1. Lihat list | OutsideWorkHoursBanner tidak tampil |

## G. Identity, delivery/read, presence, SLA color, Hold — PRD vs implementasi

| ID | Flag | Prio | Tipe | Scenario | Expected (saat ini) |
|---|---|---|---|---|---|
| LIST-65 | NOT-IMPL | P1 | Expected-gap | Delivery/read indicator (✓ / ✓✓ grey / ✓✓ blue) di card list (PRD US-6) | Tidak ditemukan di ConversationCard list; indikator read ada di Room, bukan list card |
| LIST-66 | NOT-IMPL | P1 | Expected-gap | Presence "agent lain sedang lihat chat ini" (PRD US-16) | Tidak ada presence indicator antar-agent di card list |
| LIST-67 | NOT-IMPL | P0 | Expected-gap | Hold indicator di card + tooltip (who/time) + filter On Hold (PRD US-13) | Tidak ada Hold indicator di card; Hold feature undeveloped |
| LIST-68 | MISMATCH | P0 | Expected-gap | SLA color threshold 50/10% (PRD US-14) | FE pakai durasi ticking, bukan warna threshold. Perlu sinkronisasi (global-memory open risk) |
| LIST-69 | NOT-IMPL | P1 | Expected-gap | Hover mini-profile (sender info + last 3 ticket) (PRD US-5) | Hover profile preview belum ada; **catatan: masking nama sudah ada (LIST-32), hover-card belum** |
| LIST-70 | NOT-IMPL | P2 | Expected-gap | Sort by Mentions / Reminder / Longest Waiting (PRD US-15) | Sort aktual hanya Newest/Oldest/SortBy + pin-first |
| LIST-71 | MISMATCH | P2 | Expected-gap | Count cap "99+" (PRD List) | Nav badge cap "999+"; perlu konfirmasi angka cap list card |

---

**List total: 71 scenario** — 64 testable sekarang (A–F), 7 flagged gap/mismatch (G).
