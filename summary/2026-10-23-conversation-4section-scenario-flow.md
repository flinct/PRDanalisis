# Summary — Conversation 4-Section Scenario & Flow (Nav → List → Room → Detail)

**Author:** Dany Christian · **Created:** 2026-10-23 · **Lane:** TEST DESIGN (scenario-first, code-verified)

## Goal
User request: buat skenario test + flow untuk halaman Conversation, dibagi 4 section, urutan **Nav → List → Room → Detail**. Mulai dari Conversation Nav (section paling kiri). Code-verified terhadap FE repo (`~/Desktop/FE satuinbox/omnichannel-satuinbox-fe`). Fitur PRD yang belum diimplementasi tetap dibuat tapi **di-flag `[NOT-IMPL]`**.

## Decisions (user clarify timed out → sensible defaults, preferensi analyze-first + no incremental gates)
- Output: **suite BARU terpisah** di `Test/conversation/scenario-catalog/4section-flow/` — tidak menyentuh `Conversation.tsv` (725 case existing).
- Format: markdown readable (tabular full test case) + TSV block-per-case 19-line (importer-compatible).
- Granularitas: semua skenario didetailkan; NOT-IMPL dibuat sebagai expected-gap case + flag.

## Source verified
- PRD: `PRD/Conversationv2/` — Inbox Navigation v1.2, Team Inbox Navigation v2.1, Omnichannel Inbox v1.1, Chat List v1.1.
- FE code: `components/molecules/conversations/nav-lists/*`, `chat-lists/*`, store `conversationNav.store.ts`, `conversationFilter.store.ts`.

## Key code-vs-PRD deltas (flagged in cases)
- Nav: drag&drop assign, multi-select, quick-search nav, reorder, duplicate/delete sidebar, team mention, breakdown tooltip counter → **NOT-IMPL** (sebagian di settings page).
- Nav inbox items: aktual = Your Inbox, Unassigned(non-agent), All(non-agent), Spam, Starred, Junk. PRD "Closed" → diganti Junk (klik Junk set status=closed). Group Chat section = static "0" placeholder.
- List: SLA chip = durasi ticking, BUKAN color %-threshold (PRD 50/10%) → **mismatch**. Reminder quick-action = `console.log` stub → **NOT-IMPL**. Hold indicator di card → tidak ada → **NOT-IMPL**.
- List quick actions aktual: assignTo, markRead/Unread, close/reopen, setReminder(stub), star/unstar, pin/unpin, spam, junk. Bulk: menu overflow + Close/Reopen primary.

## Status
- [x] Nav scenarios (53) — detailed → `scenario-catalog/4section-flow/01-conversation-nav.md`
- [x] List scenarios (71) — detailed + **reviewed ulang vs kode** → `scenario-catalog/4section-flow/02-conversation-list.md`
- [x] Room scenarios (63) — detailed + **reviewed ulang vs kode** → `scenario-catalog/4section-flow/03-conversation-room.md`
- [x] Detail scenarios (58) — detailed + **reviewed ulang vs kode** → `scenario-catalog/4section-flow/04-conversation-detail.md`
- [x] TSV generated (245 cases) → `scenario-catalog/4section-flow/Conversation-4Section.tsv` (+ `gen_tsv.py`, `README.md`)

## Total: 245 scenario (Nav 53 + List 71 + Room 63 + Detail 58). Testable 214, flagged gap 31.
