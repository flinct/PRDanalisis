# 2026-11-04 — Bug OP: WA Group outbound gagal terkirim

## Request
Buat ticket bug di OP ver 2.8.4 (assignee agung, accountable dany, prio high) — case: grup WhatsApp ±2 hari gagal terima outbound message, asumsi grup di-delete. Riset internet soal penyebabnya.

## Output
- **OP WP #5234** — `[channels] WhatsApp Group — Outbound message gagal terkirim ±2 hari (asumsi grup terhapus)`
  - Type Bug (7) · Priority High (9) · Version `prod-2.8.4` (id 97) · Status New (1)
  - Assignee: agung d (11) · Accountable/Responsible: dany christian (14) — responsible di-set via REST PATCH (`_links.responsible`), karena MCP schema tidak punya field itu
  - Description: bug-report template (Summary / Env / Steps / Actual vs Expected / Impact / Evidence / Initial Observation / Possible Root Cause / Recommendation / References)
- Duplikat check di ver prod-2.8.4 (28 WP): tidak ada ticket serupa.

## Riset (ringkas)
1. Grup di-delete → JID deprecated di server WA, semua pesan gagal 404 "This Group Is No Longer Available" (wapio.io/docs/group-no-longer-available).
2. Alternatif: nomor session dikeluarkan dari grup (JID ada, session bukan member).
3. Stale/missing `cachedGroupMetadata` (Baileys) = penyebab umum group message failure (baileys.wiki/advanced/troubleshooting).
4. Error codes: 131041 Group unknown, 131020 Bad Group, 131207 Group suspended (whatsapp-docs.kap.so groups/error-codes).

## Update 2026-11-04 (siang) — Reklasifikasi #5234 Bug → Feature
- Confirmed root cause (PM): nomor session **dikeluarkan dari grup** — bukan grup terhapus.
- WP #5234 diubah: Type Bug → Feature (raw REST `_links.type`), subject baru `[channels] WhatsApp Group — Tandai status "nomor dikeluarkan dari grup" & hentikan outbound`, description ditulis ulang pakai feature-task-template Profil A (Current/Expected/AC/Notes).
- Field: assignee agung d, accountable dany christian, prio High, ver prod-2.8.4 — dipertahankan. Status: OP me-drop write `Confirmed` untuk type Feature → tetap `Specified` (side effect workflow type baru).
- Lesson (masuk skill openproject-work-packages): raw REST PATCH `description` harus object `{"format","raw"}` — plain string = "Description deleted"/no-op; type change coerce status.

## Status
Ticket created + accountable terisi. Investigasi root cause (log engine, code-trace outbound group) menyusul — di-scoped ke WP #5234.
