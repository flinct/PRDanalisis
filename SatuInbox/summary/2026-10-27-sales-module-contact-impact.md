# Summary — Sales Module → Contact Impact Analysis

- **Tanggal:** 2026-10-27
- **Tipe tugas:** Impact / risk analysis (cross-domain)
- **Trigger:** User minta cek perubahan modul Sales di `prototypes/satuinbox-prototype/index.html` (Prospek/Leads + Visit + Pipeline config) dan dampak implementasinya ke modul lain, terutama Contact.
- **Rule dimuat:** `Rules/core/task-router.md`, `Rules/core/analysis-and-risk.md`, `Memory/global-memory.md`, skill `analyze`.

## Scope yang dibaca
- `prototypes/satuinbox-prototype/pages/leads.js` (Sales board/table, create, detail, transition guard, **contact autocomplete + saveNewContact**).
- `prototypes/satuinbox-prototype/pages/contacts.js` (Contact CRUD).
- `prototypes/satuinbox-prototype/pages/visits.js`, `settings-lead-pipeline.js` (konteks).
- `shared/data.js` (schema contacts/leads/conversations/visits).
- Existing audit: `Assessments/audit/detail-sales/sales-module-qa-assessment.md` (ERD produksi: `LEAD.contact` embedded snapshot + entity `CLIENT_CONTACT` terpisah).

## Temuan inti
Prototype menggabungkan Sales contact ke satu `DB.contacts` global; produksi BE memisahkan **CLIENT_CONTACT (CRM)** dari **Contact global (customer/conversation)**. `LEAD.contact` di produksi = embedded snapshot, bukan FK. Implementasi naif ala prototype = coupling tulis Sales ke Contact global → blast radius ke Conversation/Broadcast/dedup.

## Impact ke area lain (rev 2026-10-27b/c)
Selain Contact, Sales menyentuh: **Member/User directory** (assignee, lead yatim saat member hilang — F-007), **Team Inbox** (lead pakai team support — F-008), **Settings** (schema pipeline hidup; remap by-position sudah ada tapi lossy — F-009 **turun ke MEDIUM**), **Notification** (type lead + deep-link sudah ada; emitter belum — F-010), **Global Search** (lead tak ter-index — F-011), **RBAC roles** (tak ada role Sales — F-012), **Statistic/Report** (KPI Sales tak masuk Laporan — F-013).

## Flow per area (rev 2026-10-27c)
Report Section 7 menjabarkan flow existing vs setelah perubahan Sales per area (Contact, Member, Team Inbox, Settings, Notification, Search, RBAC, Statistic, Visit lifecycle) dengan diagram ASCII + tanda [BARU]/[UBAH]/[GAP]/[RISIKO]. Koreksi atas rev b: F-009 migrasi stage **sudah ada** (anti-orphan by-position), F-010 konsumen notif **sudah siap** (hanya emitter yang kurang).

## Output
- Assessment Report: `Assessments/audit/detail-sales/redesign/sales-contact-impact-assessment.md`

## Next action
Keputusan arsitektur model kontak Sales (reuse Contact global vs CLIENT_CONTACT terpisah + snapshot) sebelum PRD Sales / implementasi Prospek v1.
