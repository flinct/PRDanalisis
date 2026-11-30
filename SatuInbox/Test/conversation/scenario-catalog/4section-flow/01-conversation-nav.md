# Conversation — Section 1: Conversation Nav — Scenario & Flow

> **Author:** Dany Christian · **Created:** 2026-10-23 · **Code-verified** terhadap FE `omnichannel-satuinbox-fe`
> **Scope:** section paling kiri halaman Conversation (sidebar navigation). Komponen: `nav-lists/ConversationNav.tsx` + child.
> **Legend flag:** `[IMPL]` ada di kode & bisa dites sekarang · `[MISMATCH]` ada tapi beda dari PRD · `[NOT-IMPL]` di PRD tapi belum ada di nav (expected-gap case) · `[STUB]` ada UI tapi handler kosong.

---

## Flow — Conversation Nav

```
Masuk /conversation
      │
      ▼
Sidebar render (width 260) ── header "Inbox"
      │
      ├── InboxSection (RBAC-filtered)
      │     Your Inbox* · Unassigned(non-agent) · All(non-agent) · Spam* · Starred* · Junk*
      │     (*always visible)  → klik → setActiveInbox + route + leaveActiveConversation + resetSearch + clearBulk
      │
      ├── ChannelsSection (accordion, dinamis dari API counts.channels)
      │     → klik channel → route CHANNEL?channel=<id>  (toggle balik ke Your Inbox kalau klik yg aktif)
      │
      └── TeamInboxSection (accordion, dinamis dari API counts.teams)
            → klik team → route TEAM?team=<title>  (toggle)
            → tombol "+" (Admin/Supervisor) → /settings/inbox/team-inbox

Toggle sidebar (IconLayoutSidebar di List header) → collapse width 0
Leave layout → resetSectionExpansion (accordion collapse)
Count badge per item: 0..999 apa adanya; >999 → "999+" + tooltip; negatif → clamp 0; update via socket
```

---

## A. Sidebar container & visibility

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-01 | IMPL | P0 | Positive/State | User login, punya akses conversation | 1. Buka `/conversation` | Sidebar render width 260px; header "Inbox"; Your Inbox aktif (highlight); default `activeInboxTab=your-inbox` |
| NAV-02 | IMPL | P0 | State | Sidebar terbuka | 1. Klik ikon toggle sidebar (di header List) | Sidebar collapse: width 0, opacity 0, `pointer-events-none`; konten nav tersembunyi |
| NAV-03 | IMPL | P1 | State | Sidebar ter-collapse | 1. Klik toggle lagi | Sidebar expand kembali width 260px; konten nav muncul penuh |
| NAV-04 | IMPL | P1 | State/Cleanup | Channels & Team accordion dalam keadaan expanded | 1. Navigasi keluar dari layout conversation | `resetSectionExpansion` dipanggil → Channels & Team accordion collapse |
| NAV-05 | IMPL | P1 | Regression | Pernah expand accordion lalu keluar | 1. Masuk kembali ke `/conversation` | Accordion Channels & Team mulai dari collapsed (fresh), bukan state lama |
| NAV-06 | IMPL | P1 | Loading | Count API belum resolve | 1. Buka conversation saat count loading | `SkeletonNav` tampil di area Channels & Team section |
| NAV-07 | IMPL | P2 | Accessibility | — | 1. Inspect sidebar `<aside>` | Ada `aria-label=CONVERSATION_SIDENAV` + `data-cy` hook |
| NAV-08 | IMPL | P2 | Boundary/UI | Banyak team/channel (konten > tinggi viewport) | 1. Scroll sidebar | overflow-y auto (bisa scroll vertikal), overflow-x hidden |

## B. Inbox Section — item & RBAC

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-09 | IMPL | P0 | Permission | Login sebagai **Agent** | 1. Lihat Inbox section | Hanya tampil: Your Inbox, Spam, Starred, Junk. Unassigned & All **tidak tampil** |
| NAV-10 | IMPL | P0 | Permission | Login sebagai **Admin/Supervisor** | 1. Lihat Inbox section | Tampil 6 item termasuk Unassigned & All |
| NAV-11 | IMPL | P0 | Positive | Di conversation | 1. Klik "Your Inbox" | Route ke YOURINBOX; `activeInboxTab=your-inbox`; item highlight aktif |
| NAV-12 | IMPL | P0 | Positive | Role non-Agent | 1. Klik "Unassigned" | Route UNASSIGNED; state aktif di Unassigned |
| NAV-13 | IMPL | P0 | Positive | Role non-Agent | 1. Klik "All" | Route ALL; state aktif |
| NAV-14 | IMPL | P0 | Positive | — | 1. Klik "Spam" | Route SPAM; state aktif |
| NAV-15 | IMPL | P0 | Positive | — | 1. Klik "Starred" | Route STARRED; state aktif |
| NAV-16 | IMPL | P0 | Positive/State | — | 1. Klik "Junk" | **Set filter status=CLOSED** lalu route JUNK; state aktif (side-effect khusus Junk) |
| NAV-17 | IMPL | P0 | Integration/Socket | Ada conversation yang sedang dibuka (active) | 1. Klik item inbox lain | `leaveActiveConversation`: socket leave room + `activeConversation=null` sebelum pindah |
| NAV-18 | IMPL | P1 | Regression | Ada search/bulk-selection aktif | 1. Klik item inbox | `resetSearch('')` + `clearBulkSelection` ter-trigger; search box & selection kosong |

## C. Count badge

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-19 | IMPL | P0 | Positive | Item punya count 0–999 | 1. Lihat badge | Angka tampil apa adanya |
| NAV-20 | IMPL | P1 | Boundary | Count > 999 | 1. Lihat badge; 2. Hover | Tampil "999+"; hover tooltip tampilkan angka asli (mis. 1234) |
| NAV-21 | IMPL | P1 | Boundary/Negative | Count negatif (socket drift) | 1. Lihat badge | Clamp ke 0 (tidak tampil negatif) |
| NAV-22 | IMPL | P0 | Integration/Socket | Ada pesan masuk baru | 1. Tunggu event socket | Badge count update real-time tanpa reload |
| NAV-23 | MISMATCH | P2 | Conflict/Clarify | — | 1. Lihat badge Spam | PRD: Spam "no count". Implementasi: tetap render `CountBadge`. **Konfirmasi expected** |
| NAV-24 | IMPL | P2 | Keyboard/State | Shortcut reset count tersedia | 1. Trigger `useResetConversationCountShortcut` | Badge count ter-reset sesuai handler |

## D. Channels Section

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-25 | IMPL | P1 | State | — | 1. Klik header "Channels" | Accordion toggle expand/collapse (single, collapsible) |
| NAV-26 | IMPL | P0 | Integration | API `counts.channels` berisi N channel | 1. Expand Channels | N channel dirender, icon per channel code, title PascalCase |
| NAV-27 | IMPL | P0 | Positive/State | Channel belum aktif | 1. Klik channel | Route `CHANNEL?channel=<id>`; `activeChannel` set; `activeInboxTab=null` |
| NAV-28 | IMPL | P1 | Toggle | Channel X sudah aktif | 1. Klik channel X lagi | Toggle off → balik ke Your Inbox (route YOURINBOX) |
| NAV-29 | IMPL | P1 | DeepLink | — | 1. Buka URL `...?channel=<id>` langsung | Auto-expand Channels accordion + `activeChannel` sync dari query |
| NAV-30 | IMPL | P2 | UI/Boundary | Channel bernama panjang | 1. Lihat item | Title truncate + `title` tooltip HTML tampil nama penuh |
| NAV-31 | IMPL | P2 | Empty | API return 0 channel | 1. Expand Channels | Accordion kosong (tidak ada item) |

## E. Team Inbox Section

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-32 | IMPL | P1 | State | — | 1. Klik header "Team Inbox" | Accordion toggle expand/collapse |
| NAV-33 | IMPL | P0 | Integration | API `counts.teams` berisi team dgn icon/color | 1. Expand | Team dirender; icon custom + warna, atau fallback IconUsersGroup kalau tak ada icon |
| NAV-34 | IMPL | P0 | Positive/State | Team belum aktif | 1. Klik team | Route `TEAM?team=<title>`; `activeTeam` set; inbox tab null |
| NAV-35 | IMPL | P1 | Toggle | Team aktif | 1. Klik team yg sama | Toggle off → balik Your Inbox |
| NAV-36 | IMPL | P1 | DeepLink | — | 1. Buka URL `...?team=<title>` | Auto-expand Team accordion + sync (match **by title**) |
| NAV-37 | IMPL | P0 | Permission | Role Admin/Supervisor | 1. Lihat header Team Inbox | Tombol "+" (create) tampil |
| NAV-38 | IMPL | P0 | Permission/Negative | Role Agent | 1. Lihat header Team Inbox | Tombol "+" **tidak tampil** |
| NAV-39 | IMPL | P1 | Edge | Role Admin/Supervisor | 1. Klik tombol "+" | `stopPropagation` (accordion tidak toggle) + route ke `/settings/inbox/team-inbox` |
| NAV-40 | IMPL | P2 | UI/Boundary | Team bernama panjang | 1. Lihat item | Title truncate + tooltip nama penuh |

## F. URL ↔ state sync & regression

| ID | Flag | Prioritas | Tipe | Pre-condition | Steps | Expected Result |
|---|---|---|---|---|---|---|
| NAV-41 | IMPL | P0 | DeepLink | — | 1. Buka `/conversation/unassigned` (dll path valid) | `setActiveInbox` dari segment path terakhir |
| NAV-42 | IMPL | P0 | Default | — | 1. Buka `/conversation` (tanpa section) | Default `your-inbox` aktif |
| NAV-43 | IMPL | P1 | Precedence | URL punya `?channel=` DAN path section | 1. Buka URL tsb | Precedence: channel > team > inbox (channel menang) |
| NAV-44 | IMPL | P1 | Negative | — | 1. Buka `?team=<title tak ada>` | Tidak set active team (graceful, no crash) |
| NAV-45 | IMPL | P0 | Regression | — | 1. Switch inbox→channel→team berturut | Hanya 1 section aktif (mutual-exclusive: set satu, null-kan lainnya) |
| NAV-46 | IMPL | P1 | Nav | Pernah pindah antar section | 1. Browser Back / Forward | State nav ikut sync dari URL |

## G. PRD-only / belum diimplementasi di nav (expected-gap case — flag)

| ID | Flag | Prioritas | Tipe | Scenario | Expected (saat ini) |
|---|---|---|---|---|---|
| NAV-47 | NOT-IMPL | P1 | Expected-gap | Drag & drop chat ke Team Inbox (assign via sidebar) | Tidak ada drop zone / handler di nav. **Gap** vs PRD Team Inbox US-4 |
| NAV-48 | NOT-IMPL | P1 | Expected-gap | Multi-select checkbox batch assign/handover dari nav | Tidak ada di nav (bulk ada di List, bukan nav) |
| NAV-49 | NOT-IMPL | P1 | Expected-gap | Quick search bar inbox/team name di sidebar | Tidak ada search di sidebar nav (search ada di List header) |
| NAV-50 | NOT-IMPL | P2 | Expected-gap | Reorder team inbox via drag di sidebar | Tidak ada reorder handler |
| NAV-51 | NOT-IMPL | P2 | Expected-gap | Duplicate/Delete/Archive team dari context menu sidebar | Hanya tombol "+" route ke settings; CRUD di settings page |
| NAV-52 | NOT-IMPL | P2 | Expected-gap | Tooltip breakdown counter (Unassigned/Ongoing/Resolved) | Badge = single number; tidak ada breakdown tooltip |
| NAV-53 | STUB | P2 | Expected-gap | Keyboard shortcuts navigasi ≥5 (PRD) | Hanya `useResetConversationCountShortcut`; shortcut nav lainnya belum ada |

---

**Nav total: 53 scenario** — 46 testable sekarang (A–F), 7 flagged gap (G).
