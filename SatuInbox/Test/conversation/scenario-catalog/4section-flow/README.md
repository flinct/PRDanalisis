# Conversation — 4-Section Scenario & Flow Suite

> **Author:** Dany Christian · **Created:** 2026-10-23 · **Lane:** TEST DESIGN (scenario-first, code-verified)
> Suite BARU terpisah — tidak menyentuh `Conversation.tsv` (725 case existing). Urutan sesuai request: **Nav → List → Room → Detail**.

## Isi

| File | Section | Jumlah | Testable (A–F) | Flagged gap (G) |
|---|---|---:|---:|---:|
| `01-conversation-nav.md` | Conversation Nav (sidebar kiri) | 53 | 46 | 7 |
| `02-conversation-list.md` | Conversation List | 71 | 64 | 7 |
| `03-conversation-room.md` | Conversation Room | 63 | 52 | 11 |
| `04-conversation-detail.md` | Conversation Detail (panel kanan) | 58 | 52 | 6 |
| **Total** | | **245** | **214** | **31** |

- `Conversation-4Section.tsv` — importable block-per-case (format `Rules/formats/satuinbox-manual-tsv.md`), ID `SIX-NAV/LIST/ROOM/DET-NN`, semua status `No Status`.
- `gen_tsv.py` — regenerator TSV dari 4 markdown. Jalankan ulang setelah edit markdown: `python gen_tsv.py`.

## Metode
- **Code-verified** terhadap FE `omnichannel-satuinbox-fe` (bukan PRD penuh). Setiap case diberi flag:
  - `[IMPL]` ada di kode, testable sekarang
  - `[MISMATCH]` ada tapi beda dari PRD
  - `[NOT-IMPL]` di PRD tapi belum ada (expected-gap case)
  - `[STUB]` UI ada tapi handler kosong
- Source PRD: `PRD/Conversationv2/` (Inbox Navigation v1.2, Team Inbox Navigation v2.1, Omnichannel Inbox v1.1, Chat List v1.1, Room v1.1, Detail v2.1).

## Temuan penting (perlu masuk assessment / update memory)
- **Sudah ada di FE** padahal global-memory tandai undeveloped: Custom Attribute **Collections** (add/rename/delete), **Relation Label** link/unlink, **SLA metrics** (FRT/TTC/RLT/Wait) render di Detail Assignee.
- **Masih gap**: Reminder (stub `console.log`), Collaborator role terpisah, Snooze, Hold di header Room, drag&drop/multi-select/search di Nav.
- **Mismatch**: SLA color-threshold (PRD 50/10%) vs FE durasi ticking — konsisten dengan open risk di global-memory.
- `Tracking` section di Detail = **shipment/courier tracking**, BUKAN SLA.
