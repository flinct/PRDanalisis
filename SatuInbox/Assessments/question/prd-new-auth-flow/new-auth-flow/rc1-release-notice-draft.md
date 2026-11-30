# RC-1 RELEASE NOTICE — DRAFT FOR PM REVIEW

**Status**: DRAFT. NOT APPROVED. NOT SENT. Do not publish, send, or wire this text into any channel until the PM signs off and every item in §6 is resolved.
**Purpose**: Customer communication for existing customers, sent by email and in-app BEFORE the new subscription timing applies (TRD §11.3 RI-5, OQ-R3).
**Language of customer copy**: Bahasa Indonesia.
**Analyst**: analist-coder (kanban t_71eb0629)
**Date**: 2026-11-09
**Source TRD**: `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` v0.19 (Draft, NOT frozen, GOV-1). Checked against `trd/new-auth-flow/CHANGELOG-v0.18.md`, `CHANGELOG-v0.19.md`, and `trd/new-auth-flow/phases/trd-P1-login-session-lifecycle.md`.
**PRD cross-check**: `prd/new-auth-flow/subscribtion-new/S3-lifecycle.md` (FR-302, A-8), `prd/new-auth-flow/P1-login-session-lifecycle.md` (P1-N6).

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 0.1 | 2026-11-09 | analist-coder | First draft from PM content list (t_71eb0629). Lead days left as placeholder. Claims mapped to TRD v0.19. |

---

## 2. Placeholders (must be filled by the PM before any send)

| Placeholder | Meaning | Status |
|---|---|---|
| `{{release_notice_lead_days}}` | Days before release that the notice is sent. Config key name fixed by PM ruling 2026-11-09. | NOT DECIDED. No number is set in this draft. |
| `{{TANGGAL_KIRIM}}` | Send date for the notice | NOT SET (TRD OQ-R3) |
| `{{TANGGAL_RILIS_P1}}` | Release date of the P1 session release (logout change, log-out-everywhere, email change limit if it ships there) | NOT SET (see §6, item 2) |
| `{{TANGGAL_RILIS_LANGGANAN}}` | Release date of the subscription gating release (grace and suspension timing) | NOT SET |
| `{{NAMA_OWNER}}` | Owner name, per recipient | Merge field |
| `{{KONTAK_SUPPORT}}` | Support contact for questions | NOT SET in TRD. PM to supply. |

Config (for engineering when it is wired, not for this card to implement):

```
release_notice_lead_days: {{PLACEHOLDER — PM to decide, no value set}}
```

Do not hardcode the value. The TRD pattern for configurable timing is ConfigService (see TRD §6.5.4).

---

## 3. Email

**Subject (draft)**: Perubahan pada Keluar, Keamanan Akun, dan Langganan SatuInbox

**Body (draft)**:

```
Yth. {{NAMA_OWNER}},

Kami akan memperbarui beberapa hal di SatuInbox. Berikut ringkasan perubahannya.

1. Keluar (logout) hanya untuk perangkat ini
Mulai {{TANGGAL_RILIS_P1}}, tombol keluar hanya mengakhiri sesi di perangkat yang sedang Anda gunakan. Sesi di perangkat lain tetap aktif.
Jika ingin keluar dari semua perangkat sekaligus, gunakan opsi "Keluar dari semua perangkat".

2. Perubahan email akun
Alamat email akun hanya dapat diubah satu kali dalam 24 jam.

3. Masa tenggang dan status langganan
- Jika tagihan langganan jatuh tempo dan belum dibayar, Anda mendapat pengingat 3 hari sebelum dan pada hari jatuh tempo.
- Fitur tetap aktif selama masa tenggang 14 hari sejak tanggal jatuh tempo.
- Jika tagihan belum dibayar sampai masa tenggang berakhir, akun masuk ke status ditangguhkan. Dalam status ini, hanya owner yang dapat masuk, untuk memilih paket dan berlangganan kembali. Anggota tim tidak dapat masuk selama akun ditangguhkan.
- Berlangganan kembali dimulai sebagai langganan baru. Tagihan yang belum dibayar dari langganan sebelumnya tetap harus dibayar dan akan ditambahkan ke tagihan baru.
- Perubahan status ini berlaku mulai {{TANGGAL_RILIS_LANGGANAN}}. Untuk akun yang sudah berstatus ditangguhkan atau berakhir, aturan ini berlaku saat status akun berubah, bukan saat rilis.

[OPSIONAL — PM putuskan apakah bagian ini dimasukkan. Lihat §6 item 4]
4. Masuk ulang sekali
Pada rilis {{TANGGAL_RILIS_P1}}, Anda perlu masuk ulang sekali di setiap perangkat setelah pembaruan ini.

Jika ada pertanyaan, hubungi kami di {{KONTAK_SUPPORT}}.

Terima kasih,
Tim SatuInbox
```

Notes on the email:
- Section 3 point 2 ("over-quota handling") from the PM content list is NOT written as a separate paragraph. The TRD over-quota rule applies only to the migration of existing subscribers (TRD §7.4, FR-505). It is not an ongoing rule. Its wording and whether it appears at all is PM decision §6 item 5.
- No internal terms are used (no RI-, OQ-, F-xx, MUV, H-3 as a label, suspended in English).

---

## 4. In-app notice (draft)

Same content, short form. Shown in-app to existing customers until the send date passes.

**Judul**: Perubahan keluar, email, dan langganan

**Isi**:
```
Mulai {{TANGGAL_RILIS_P1}}, tombol keluar hanya mengakhiri sesi di perangkat ini. Untuk keluar dari semua perangkat, pilih "Keluar dari semua perangkat". Email akun hanya dapat diubah sekali dalam 24 jam.

Mulai {{TANGGAL_RILIS_LANGGANAN}}, tagihan yang jatuh tempo memberi masa tenggang 14 hari. Jika belum dibayar, hanya owner yang dapat masuk untuk berlangganan kembali. Detail selengkapnya ada di email kami.
```

[OPSIONAL — sama dengan email §3 poin 4, jika PM setuju]

Button label (draft): "Pelajari selengkapnya" — PM to confirm. Label is copy, not a TRD item.

---

## 5. Claim-to-TRD map

Status key:
- **SUPPORTED**: the TRD states it directly.
- **SUPPORTED, CAVEAT**: the TRD supports it, but a condition or open item applies (see caveat column). The claim stays in the draft, and the caveat is a PM decision in §6.
- **UNSUPPORTED**: no TRD support. Must be removed or raised. None remain in the draft body. Items that were UNSUPPORTED in the first wording are listed as such and were rewritten to match the TRD.

| # | Claim in copy | Where in copy | TRD support | Status | Caveat |
|---|---|---|---|---|---|
| C1 | Logout ends only this device's session by default | Email §3.1; In-app | TRD §6.1.2 "Logout scope" (OQ-P1-2 CLOSED, PM ruling 2026-11-09); §11.1 OQ-P1-2 row; CHANGELOG-v0.18 §3 | SUPPORTED, CAVEAT | Ships in the P1 release (TRD §11.3 RI-6). Release date for the P1 release is not set (§6 item 2). Escalation E-1 (presence/`USER_LOGGED_OUT`) is open. It does not change what the customer sees, so it is not in the copy. |
| C2 | "Keluar dari semua perangkat" option exists | Email §3.1; In-app | TRD §6.1.2 (`LogoutAllSessions` RPC, "log out everywhere", P1-N6); §6.1.1 "Session list / terminate / logout-all" | SUPPORTED, CAVEAT | The option label is copy, not in TRD. Menu location is not specified in TRD. PM to confirm label and location (§6 item 3). |
| C3 | Email change is limited to once per 24 hours | Email §3.2; In-app | TRD §6.10.2 frequency paragraph; OQ-P7-2 CLOSED 2026-11-09; config `auth.emailChange.minIntervalHours` = 24 | SUPPORTED, CAVEAT | Counting point and window type are DERIVED, not ruled (CHANGELOG-v0.18 §4 D-1: request counts, rolling 24 h per user). Copy says "per 24 jam" without saying what counts. Release that carries this change is not stated in TRD (§6 item 2). |
| C4 | Subscription grace period is 14 days from the due date, features stay active | Email §3.3; In-app | TRD §6.5.4 (FR-302): "grace +14 days from due date (features still active)" | SUPPORTED | None. |
| C5 | Reminders are sent 3 days before and on the due date | Email §3.3 | TRD §6.5.4: "reminder H-3 and H-0". Offsets are relative to invoice due date. | SUPPORTED, CAVEAT | PRD `S3-lifecycle.md` A-8 labels H-3/H-0 as **ASSUMED**, and the PRD FR-302 says "A-8 (H-3/H-0 ASSUMED)". No PM ruling confirms H-3/H-0. Kept in the draft because the TRD uses it, but flagged (§6 item 1). |
| C6 | Reminders go before the expiry. (First wording, "H-3 and H-0 before expiry") | Not in draft | TRD §6.5.4 offsets are from the **due date**, not from the end of grace. H-0 is the due date itself. "Before expiry" does not match. | UNSUPPORTED as first worded. Rewritten to "3 hari sebelum dan pada hari jatuh tempo". | Resolved in the draft. PM to confirm the rewrite (§6 item 1). |
| C7 | After grace, account is suspended; only the owner can log in to choose a package and resubscribe | Email §3.3; In-app | TRD §6.5.3 state machine (`suspended` final, owner picks package = NEW subscription); §6.5.4 ("In `suspended`, only the owner can log in ... routed to `/settings/subscriptions/*`"); §6.5.2 (D-P5-1) | SUPPORTED | "Ditangguhkan" is a copy term for `suspended`. |
| C8 | Members cannot log in while the account is suspended | Email §3.3 | TRD §6.5.4 ("Members are force-logged-out and blocked, the same as `expired`"); §6.5.2 (D-P5-1) | SUPPORTED, CAVEAT | TRD §11.3 RI-4 (OQ-R1 CLOSED 2026-11-09): for accounts that are ALREADY suspended at rollout, no forced logout at rollout. The block applies at the next status change. Copy wording "Mulai {{TANGGAL_RILIS_LANGGANAN}} ... berlaku saat status akun berubah" reflects this. |
| C9 | Resubscribing starts a new subscription; unpaid invoices from the old one still have to be paid and are added to the new invoice | Email §3.3 | TRD §6.5.4 "Fresh start governs the subscription, NOT the debt" (OQ-S5-2 / OQ-A4 CLOSED); §6.9.5 (resubscribe arrears, step 2); §11.1 OQ-S5-2 row | SUPPORTED, CAVEAT | Included because TRD states it and it affects how customers resubscribe. Whether to tell customers this is a PM call (§6 item 6). |
| C10 | Over-quota: 14-day grace with H-3 and H-0 notices, then block like suspended | Not in draft as a separate paragraph (PM content item 3) | TRD §7.4 (FR-505, OQ-S5-2 / OQ-A4 CLOSED), §11.1 OQ-S5-2 row | SUPPORTED, CAVEAT | The rule is for **migration of existing subscribers** only. It is not the ongoing MUV overage rule (TRD §6.9.1, Rp 300 per extra visitor, billed on next invoice). Copy would be misleading if it implied an ongoing rule. Included only in the TRD-scoped form (§6 item 5). |
| C11 | One-time re-login for all users at the P1 release | Email §3.4 (OPTIONAL); In-app (OPTIONAL) | TRD §11.3 RI-6: "one-time mass re-login for all users — accepted, and covered by release comms". TRD §7.3 and OQ-16 CLOSED. | SUPPORTED, CAVEAT | The PM content list excludes this unless the TRD says so. RI-6 says it is "covered by release comms", so it is included as an OPTIONAL block. Inclusion is PM decision (§6 item 4). |
| C12 | Notice is sent before the new timing and the logout change apply | Section 2 and email header | TRD §11.3 RI-5 ("told by email and in-app before the new grace and suspend timing applies"); OQ-R3 (send date and copy NOT set) | SUPPORTED, CAVEAT | Send date and lead days are NOT set. OQ-R3 remains OPEN. |
| C13 | Vendor-dependent features (P8 Lincah) | Not in draft | TRD §6.8 (P8 moved to BACKLOG, CHANGELOG-v0.19 §1 row 1) | Excluded by design (PM content item 5) | Nothing in copy. Not mentioned unless PM asks. |

Claims with no TRD support in the final draft body: **none**. Two first-draft wordings were removed (C6 "before expiry" wording, and C10 as an unqualified over-quota statement).

---

## 6. PM decisions needed

These are things the copy needs that the TRD does not settle. Each needs a PM ruling before send. Nothing here has been assumed.

1. **Reminder timing (H-3 / H-0).** The PRD labels H-3/H-0 as ASSUMED (`S3-lifecycle.md` A-8). The TRD uses them but no PM ruling confirms them. Also, the PM's wording "before expiry" does not match the TRD offsets, which are from the invoice due date. Decide: (a) confirm H-3/H-0 relative to due date (draft wording), or (b) give another schedule.

2. **Release grouping and dates.** The TRD requires the P1 session release (logout change, log-out-everywhere, re-login) and the subscription gating release to be **separate** (RI-6). The copy covers both in one notice, with two dates (`{{TANGGAL_RILIS_P1}}`, `{{TANGGAL_RILIS_LANGGANAN}}`). Also:
   - The TRD does not say which release carries the email change limit (P7). P7 sits in batch 1 (`phases/README.md` order), which is before batch 2 (P1). Decide which release date the 24-hour email rule uses.
   - Decide whether one notice with two dates is acceptable, or whether two notices are needed.
   - Decide which date the `release_notice_lead_days` count backwards from (P1 date, gating date, or the earlier of the two). TRD RI-5 does not say.

3. **Log-out-everywhere label and location.** The label "Keluar dari semua perangkat" is a draft copy choice. TRD names the RPC `LogoutAllSessions` but does not specify UI label or menu location. Confirm label and where it appears.

4. **One-time re-login notice.** TRD RI-6 says it is "accepted, and covered by release comms". The PM content list says it is NOT part of this notice unless the TRD says so. Since RI-6 does say it, the copy includes it as an OPTIONAL block. Decide: include or exclude. If included, decide whether the email and in-app versions both say it.

5. **Over-quota wording.** TRD §7.4 is a migration rule for existing subscribers only. Decide:
   - (a) Keep the over-quota paragraph, limited to the migration case, with the excess billed manually and outside the app (TRD §7.4). Note that "billed manually outside the app" is a customer-facing claim the PM must approve.
   - (b) Drop it from the notice entirely.
   - (c) Some other wording. The ongoing MUV overage (TRD §6.9.1) is a different rule and is NOT in this draft.

6. **Unpaid invoices on resubscribe.** TRD says unpaid invoices from the previous subscription are carried into the new invoice (TRD §6.5.4, §6.9.5). Decide whether customers are told this in the notice. Leaving it out does not change the product rule.

7. **Member email change (not in PM content list).** TRD OQ-P7-5 CLOSED 2026-11-09: members cannot change their own email; owner-only. This is a user-visible restriction, but it is NOT in the PM's five content items, so it is NOT in the copy. Decide whether to add it. The analyst has not added it on its own.

8. **Lead days.** `release_notice_lead_days` is not set. The draft does not pick a number (PM ruling 2026-11-09).

9. **Send date and copy owner.** TRD OQ-R3 is OPEN: send date and copy are owned by PM / product. This draft is not approval.

10. **Support contact and in-app button label.** `{{KONTAK_SUPPORT}}` and "Pelajari selengkapnya" are not in TRD. PM to supply or confirm.

11. **Customer-visible message for already-suspended accounts.** TRD RI-4 says existing suspended accounts keep their sessions and are blocked at the next status change. The copy says this, but the PM should confirm that customers in that state are fine with this wording, or whether a separate message is needed for them. TRD does not define one.

---

## 7. Out of scope for this card

- No sending, publishing, scheduling, or wiring into any channel.
- No changes to `backend/` or `frontend/`.
- No new product rule was added to make the copy read better. Where the TRD is silent, the item is in §6.
- Escalations in TRD that the copy does NOT cover: E-1 (`USER_LOGGED_OUT` presence consumer, CHANGELOG-v0.18 §8) and E-2 (frontend cross-tab logout assumptions). These are for PM/engineering, not customers.
- TRD remains Draft and NOT frozen (GOV-1). This draft should be re-checked against any TRD version after v0.19 before the PM approves it.

---

## 8. Sign-off

| Role | Name | Decision | Date |
|---|---|---|---|
| PM | | Approved / Approved with edits / Rejected | |
| Engineering lead (dates) | | | |

Note: a sign-off here does not replace the TRD open items in §6.
