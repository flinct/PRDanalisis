# 2026-11-28 — Cek status develop WP #4894 + #5557

## Request
User minta cek WP https://project.ordo.co.id/wp/4894 lalu https://project.ordo.co.id/wp/5557 — sudah di-develop atau belum.

## WP #4894 (OpenProject)
- Subject: **Conversation Group - Mention history button kosong meski list menampilkan mention icon** (Type: Bug)
- Status: **Confirmed** — belum pernah naik ke In progress / Developed
- % Complete: **0%**, Work 20h, Remaining 20h (diset eksplisit 2026-11-24)
- Version: prod-2.8.4 (dinaikkan dari prod-2.8.3), Assignee: agung d, Parent: "Conversation - Jump to tagged/mentioned bubble..."
- Aktivitas: 6 journal, tidak ada komentar dev; hanya 1 komentar (2026-11-03) "possibly related to WP 5195"

## Verdict per tracking OP
**Belum di-develop** (status Confirmed, 0%, sisa 20h penuh).

## Verdict per kode (checkout lokal v2.8.4, BE+FE)
Mekanisme "Mention History" (Mention Navigator) SUDAH ada di kode:
- FE: `mention-navigator/MentionNavigatorPopover.tsx` + `services/conversation/use-account-channel-mentions.service.ts` → `GET /conversation/:id/account-mentions` (cursor pagination, 20/page). Commit `5e2d0815` (2026-10-20, `feat(#4521)`).
- BE: `api-gateway/.../conversation.controller.ts:1236` + `conversation-service/.../message.service.ts:2173` (`account-mentions`). Commit `749cc96d` (2026-10-20, `#4523`). Follow-up fix `d0c7ac7a` (2026-11-03) sanitize replyFromMessage (OP-5195 — WP terkait yang dikomentari di #4894).
- Bug "icon hilang saat room dibuka": `use-update-unread-count.ts:23` masih reset `unreadMentionCount: 0` saat mark-read, tapi panel history sekarang bersumber endpoint dedicated (bukan badge), jadi mention tetap bisa ditelusuri — sesuai expected result WP.

## Discrepancy
Bug report dibuat 2026-10-26 di branch `data-cy` (dev-v2 = FE lama) yang saat itu tidak punya komponen/endpoint Mention History — padahal commit kode masuk 2026-10-20 di branch v2.8.x. Kemungkinan bundle dev-v2 belum bawa kode itu, atau analisis dilakukan di branch tanpa cherry-pick.

## Kesimpulan fix history #4894 (follow-up question)
Fix ADA tapi tidak ada di WP #4894 — lewat WP #5195:
- 2026-10-20: fitur Mention History dibangun (FE 5e2d0815 #4521, BE 749cc96d #4523)
- 2026-11-03: BE `d0c7ac7a` (OP-5195) `cleanMessageReplyFrom` — strip ObjectId replyFromMessage yang belum ter-populate supaya proto encoding `listAccountChannelMentions` tidak gagal → panel kosong (response error) tertangani. Ada unit test. Merged ke v2.8.3 (47a7693b).
- Symptom "icon hilang saat buka room" MASIH ada apa adanya (`use-update-unread-count.ts:23` reset `unreadMentionCount: 0`) — tapi expected result WP mengizinkan badge ter-clear asal history tetap ditelusuri, jadi bukan sisa bug menurut WP-nya.
- Tidak ada commit yang menyebut #4894 eksplisit; WP masih Confirmed 0%.

## Status verifikasi #4894
- OP status: verified (API).
- Kode ada end-to-end: verified (grep + git log, BE & FE).
- Apakah bug benar-benar hilang di app berjalan (dev-app): **BELUM diverifikasi** — perlu walk ke dev-app.satuinbox.com.

## WP #5557 (OpenProject)
- Subject: **Auth Register - Missing Full Name and WhatsApp Number fields on Complete Profile page (DEV V2)** (Type: Bug)
- Status: **In progress** sejak 2026-11-23 (New → In progress, assignee agung d), author Fatiah Al zahra (QA), QA Assignee: Fatiah Al zahra
- Version: prod-2.8.4, Parent: Notification Service Improvement
- Journal 23-11 mencatat 3 MR target `v2.8.4.0`: BE !852 (`fix/snapshot-cache-and-complete-registration`), FE !715 (`fix/register-fullname-and-logout-redirect`), FE !716 (`feat/auth-subscription-new-flow`)

## Verdict WP #5557 per tracking OP
**Sudah di-develop / sedang dikerjakan** (In progress, fix commit + MR ada).

## Verdict per kode (FE checkout, branch origin/v2.8.4.0 per 2026-11-26)
Fix SUDAH masuk branch rilis `v2.8.4.0` (content-verified, bukan cuma commit ancestry):
- `registerCompleteSchema.ts`: validasi `fullName` + `phone` (PHONE_PATTERN/min/max)
- `use-register-complete-form.ts:126-134`: submit `fullName` + `phone` (dengan country code, strip leading 0)
- `email-first/RegisterCredentialFields.tsx`: render fullName + RegisterPhoneField ("step D3")
- i18n `register/id.json` `flow.complete`: `fullNameLabel: "Nama lengkap"`, `phoneLabel: "Nomor WhatsApp"` — label sesuai expected result WP
- Commit fix: `fe6f4c66` (20-11, di branch `origin/fix/register-fullname-and-logout-redirect`, squash-merged ke v2.8.4.0 via antara lain `7fa9e0ba` 23-11 "add phone, auto-login to /subscription")
- Catatan: checkout lokal branch `v2.8.4` TIDAK punya kode ini (ketinggalan; branch rilis = `v2.8.4.0`)

## Status verifikasi #5557
- OP status + MR list: verified (API journal)
- Fix di branch v2.8.4.0: verified (git show content)
- Tampil di app berjalan (dev-v2/dev-app): **BELUM diverifikasi**
