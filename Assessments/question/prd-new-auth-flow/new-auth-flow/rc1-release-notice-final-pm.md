# RC-1 RELEASE NOTICE — APPROVED (CONTENT), PENDING CONFIG VALUES

**Status**: CONTENT APPROVED by PM (Dany Christian, 2026-11-10). All §6 decisions are closed (see §6). NOT YET SENDABLE: config values in §2 (release dates, send date, lead days, support contact) are still to be filled by engineering/PM when the deploy schedule is set. Do not send until every `{{...}}` config value in §2 is resolved and the copy is re-checked against the then-current TRD (GOV-1).
**Purpose**: Customer communication for existing customers, sent by email and in-app BEFORE the new subscription timing applies (TRD §11.3 RI-5, OQ-R3).
**Language of customer copy**: Bahasa Indonesia.
**Analyst**: analist-coder (kanban t_71eb0629)
**Date**: 2026-11-09
**Source TRD**: `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` v0.20, re-checked 2026-11-10 (kanban t_70d7eaee); the file moved to v0.21 (2026-11-10, OQ-R4 deferral only) during the re-check, so line numbers in §5 are cited against v0.21. Both versions are Draft, NOT frozen (GOV-1). Changelogs read: `trd/new-auth-flow/CHANGELOG-v0.18.md`, `CHANGELOG-v0.19.md`, `CHANGELOG-v0.20.md`, `CHANGELOG-v0.21.md`. First mapping (v0.1) used v0.19 and `trd/new-auth-flow/phases/trd-P1-login-session-lifecycle.md`.
**PRD cross-check**: `prd/new-auth-flow/subscribtion-new/S3-lifecycle.md` (FR-302, A-8), `prd/new-auth-flow/P1-login-session-lifecycle.md` (P1-N6).

---

## 1. Revision History

| Version | Date | Author | Changes |
|---|---|---|---|
| 0.1 | 2026-11-09 | analist-coder | First draft from PM content list (t_71eb0629). Lead days left as placeholder. Claims mapped to TRD v0.19. |
| 1.0 | 2026-11-10 | Dany Christian (PM) | Content approved. All §6 decisions closed. Reminder cadence de-specified in copy and moved to config (D-ruling). Re-login block made non-optional, email + in-app. Over-quota paragraph dropped from the notice. Member email restriction added to both channels. All timing/date/contact values parametrized as config keys — no hardcoded numbers in copy. |
| 1.1 | 2026-11-10 | analist-coder | TRD source re-checked against v0.20; no copy change. Also checked against v0.21 (published 2026-11-10 during the re-check; changes only OQ-R4 OPEN → DEFERRED). §5 gains a re-check column with v0.21 line cites; §5.1 records the re-check results; §8 gains a re-check line; new §9 lists re-check items (0 copy mismatches, 1 non-copy note). No copy, no §6 ruling, no `{{...}}` value, and no send status changed (kanban t_70d7eaee). |

---

## 2. Config parameters (dynamic — rendered into copy at send time, never hardcoded)

All timing, dates, and contact values are **config keys**, resolved at render/send time via ConfigService (TRD pattern §6.5.4). The copy below uses `{{placeholder}}` tokens that map 1:1 to these keys. Engineering wires them; no literal number or date is written into the customer copy.

| Config key / token | Meaning | Default | Status |
|---|---|---|---|
| `release_notice.lead_days` (`{{release_notice_lead_days}}`) | Days before release the notice is sent | none | TO SET (PM/eng at schedule time) |
| `release_notice.send_date` (`{{TANGGAL_KIRIM}}`) | Send date for the notice | none | TO SET |
| `release.p1_date` (`{{TANGGAL_RILIS_P1}}`) | Release date of the P1 session release (logout scope change, one-time mass re-login, email-change limit) | none | TO SET |
| `release.subscription_gating_date` (`{{TANGGAL_RILIS_LANGGANAN}}`) | Release date of the subscription gating release (grace + suspension timing) | none | TO SET |
| `subscription.grace_days` (`{{GRACE_DAYS}}`) | Grace period length after due date, features still active | 14 | DEFAULT SET, config-overridable |
| `auth.emailChange.minIntervalHours` (`{{EMAIL_CHANGE_INTERVAL_HOURS}}`) | Min interval between email changes | 24 | DEFAULT SET, config-overridable |
| `{{NAMA_OWNER}}` | Owner name, per recipient | — | Merge field |
| `support.contact` (`{{KONTAK_SUPPORT}}`) | Support contact for questions | none | TO SET |

Notes:
- **Reminder cadence (H-x / H-0) is NOT a copy value.** It is driven by the dunning/banner config (`reminder` offsets in S3/P5). The copy only says "diingatkan sebelum dan saat jatuh tempo" — no specific day count — so changing the banner schedule never requires editing this notice. (PM D-ruling 2026-11-10.)
- **Per-customer dates** (due date, reminder dates, grace start/end, suspend date) are computed per account from each invoice and are NOT in this notice.
- **Release dates** (`release.p1_date`, `release.subscription_gating_date`) are GLOBAL deploy dates, one value for all customers — not per-subscriber.

Do not hardcode any of these values in copy. All are ConfigService keys (TRD §6.5.4).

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
Alamat email akun hanya dapat diubah satu kali dalam {{EMAIL_CHANGE_INTERVAL_HOURS}} jam.
Perubahan alamat email akun hanya dapat dilakukan oleh owner. Anggota tim tidak dapat mengubah alamat email akun sendiri.

3. Masa tenggang dan status langganan
- Jika tagihan langganan jatuh tempo dan belum dibayar, Anda akan diingatkan sebelum dan pada hari jatuh tempo.
- Fitur tetap aktif selama masa tenggang {{GRACE_DAYS}} hari sejak tanggal jatuh tempo.
- Jika tagihan belum dibayar sampai masa tenggang berakhir, akun masuk ke status ditangguhkan. Dalam status ini, hanya owner yang dapat masuk, untuk memilih paket dan berlangganan kembali. Anggota tim tidak dapat masuk selama akun ditangguhkan.
- Berlangganan kembali dimulai sebagai langganan baru. Tagihan yang belum dibayar dari langganan sebelumnya tetap harus dibayar dan akan ditambahkan ke tagihan baru.
- Perubahan status ini berlaku mulai {{TANGGAL_RILIS_LANGGANAN}}. Untuk akun yang sudah berstatus ditangguhkan atau berakhir, aturan ini berlaku saat status akun berubah, bukan saat rilis.

4. Masuk ulang sekali
Pada rilis {{TANGGAL_RILIS_P1}}, Anda perlu masuk ulang sekali di setiap perangkat setelah pembaruan ini.

Jika ada pertanyaan, hubungi kami di {{KONTAK_SUPPORT}}.

Terima kasih,
Tim SatuInbox
```

Notes on the email:
- Over-quota is NOT written in this notice. The migration over-quota rule (TRD §7.4, FR-505 / PRD S5 FR-505) applies only to the one-time migration of selected existing companies (some picked into Custom/grandfather, the rest move to the new packages) and is handled by ops with per-company communication — not a broadcast item. The ongoing MUV overage (PRD P9) is a separate billing rule and is also NOT in this notice. (PM ruling 2026-11-10, §6 item 5.)
- Reminder day counts (H-x/H-0) are deliberately NOT stated; copy says only "sebelum dan pada hari jatuh tempo". Cadence lives in dunning/banner config. (§2 notes, §6 item 1.)
- No internal terms are used (no RI-, OQ-, F-xx, MUV, H-x as a label, suspended in English).

---

## 4. In-app notice (draft)

Same content, short form. Shown in-app to existing customers until the send date passes.

**Judul**: Perubahan keluar, email, dan langganan

**Isi**:
```
Mulai {{TANGGAL_RILIS_P1}}, tombol keluar hanya mengakhiri sesi di perangkat ini. Untuk keluar dari semua perangkat, pilih "Keluar dari semua perangkat". Email akun hanya dapat diubah sekali dalam {{EMAIL_CHANGE_INTERVAL_HOURS}} jam, dan hanya oleh owner.

Mulai {{TANGGAL_RILIS_LANGGANAN}}, tagihan yang jatuh tempo memberi masa tenggang {{GRACE_DAYS}} hari. Jika belum dibayar, hanya owner yang dapat masuk untuk berlangganan kembali. Detail selengkapnya ada di email kami.

Pada rilis {{TANGGAL_RILIS_P1}}, Anda perlu masuk ulang sekali di setiap perangkat.
```

Button label (draft): "Pelajari selengkapnya" — PM to confirm. Label is copy, not a TRD item.

---

## 5. Claim-to-TRD map

Status key:
- **SUPPORTED**: the TRD states it directly.
- **SUPPORTED, CAVEAT**: the TRD supports it, but a condition or open item applies (see caveat column). The claim stays in the draft, and the caveat is a PM decision in §6.
- **UNSUPPORTED**: no TRD support. Must be removed or raised. None remain in the draft body. Items that were UNSUPPORTED in the first wording are listed as such and were rewritten to match the TRD.

| # | Claim in copy | Where in copy | TRD support | Status | Caveat | Re-check v0.20/v0.21 (2026-11-10) |
|---|---|---|---|---|---|---|
| C1 | Logout ends only this device's session by default | Email §3.1; In-app | TRD §6.1.2 "Logout scope" (OQ-P1-2 CLOSED, PM ruling 2026-11-09); §11.1 OQ-P1-2 row; CHANGELOG-v0.18 §3 | SUPPORTED, CAVEAT | Ships in the P1 release (TRD §11.3 RI-6). Release date for the P1 release is not set (§6 item 2). Escalation E-1 (presence/`USER_LOGGED_OUT`) is open. It does not change what the customer sees, so it is not in the copy. | MATCHES v0.20/v0.21. TRD :344 "**Logout scope (OQ-P1-2 CLOSED, PM ruling 2026-11-09).** A plain `Logout` ends **this device's session only**"; :1338 OQ-P1-2 row CLOSED; :1369 RI-6 (P1 own release). Wording unchanged from v0.19. Note: the logout-scope paragraph sits at the end of §6.1.1 (:330-344), just above the §6.1.2 heading (:346); citation "§6.1.2" kept as written. |
| C2 | "Keluar dari semua perangkat" option exists | Email §3.1; In-app | TRD §6.1.2 (`LogoutAllSessions` RPC, "log out everywhere", P1-N6); §6.1.1 "Session list / terminate / logout-all" | SUPPORTED, CAVEAT | The option label is copy, not in TRD. Menu location is not specified in TRD. PM to confirm label and location (§6 item 3). | MATCHES. TRD :352 `rpc LogoutAllSessions(LogoutAllSessionsRequest)`; :339 "Session list / terminate / logout-all"; :344 "`LogoutAllSessions` is the explicit 'log out everywhere' action". Label confirmed by PM (§6 item 3). |
| C3 | Email change is limited to once per 24 hours | Email §3.2; In-app | TRD §6.10.2 frequency paragraph; OQ-P7-2 CLOSED 2026-11-09; config `auth.emailChange.minIntervalHours` = 24 | SUPPORTED, CAVEAT | Counting point and window type are DERIVED, not ruled (CHANGELOG-v0.18 §4 D-1: request counts, rolling 24 h per user). Copy says "per 24 jam" without saying what counts. Release that carries this change is not stated in TRD (§6 item 2). | MATCHES. TRD :981 "one email change per account per 24 hours (anti-abuse), carried as config `auth.emailChange.minIntervalHours` (= 24) via ConfigService"; :1339 OQ-P7-2 CLOSED. Owner-only part of the copy: :979 "Email change is owner-only (consistent with OQ-P7-3)"; :1337 OQ-P7-5 CLOSED. D-1 (counting point) still DERIVED; the copy does not state it. |
| C4 | Subscription grace period is 14 days from the due date, features stay active | Email §3.3; In-app | TRD §6.5.4 (FR-302): "grace +14 days from due date (features still active)" | SUPPORTED | None. | MATCHES. TRD :716 "grace +14 days from due date (features still active); `suspended` at +14 from due date (grace ends, suspend starts)". Value in copy is `{{GRACE_DAYS}}`, default 14. See §9 N-1 (config key name, non-copy). |
| C5 | Reminders are sent 3 days before and on the due date | Email §3.3 | TRD §6.5.4: "reminder H-3 and H-0". Offsets are relative to invoice due date. | SUPPORTED, CAVEAT | PRD `S3-lifecycle.md` A-8 labels H-3/H-0 as **ASSUMED**, and the PRD FR-302 says "A-8 (H-3/H-0 ASSUMED)". No PM ruling confirms H-3/H-0. Kept in the draft because the TRD uses it, but flagged (§6 item 1). | MATCHES (historical row). TRD :716 "reminder H-3 and H-0" unchanged. v1.0 copy carries no day count (PM §6 item 1); "sebelum dan pada hari jatuh tempo" is consistent with H-3/H-0 offsets from the due date. PRD `S3-lifecycle.md:56` and `:109` still say "H-3/H-0 ASSUMED"; not a copy issue because no number is in copy. |
| C6 | Reminders go before the expiry. (First wording, "H-3 and H-0 before expiry") | Not in draft | TRD §6.5.4 offsets are from the **due date**, not from the end of grace. H-0 is the due date itself. "Before expiry" does not match. | UNSUPPORTED as first worded. Rewritten to "3 hari sebelum dan pada hari jatuh tempo". | Resolved in the draft. PM to confirm the rewrite (§6 item 1). | N/A, not in copy. TRD :716 offsets still from the due date, so the rewrite stays correct. |
| C7 | After grace, account is suspended; only the owner can log in to choose a package and resubscribe | Email §3.3; In-app | TRD §6.5.3 state machine (`suspended` final, owner picks package = NEW subscription); §6.5.4 ("In `suspended`, only the owner can log in ... routed to `/settings/subscriptions/*`"); §6.5.2 (D-P5-1) | SUPPORTED | "Ditangguhkan" is a copy term for `suspended`. | MATCHES. TRD :694 "suspended --> [*]: FINAL. Owner picks a package = NEW subscription"; :716 "In `suspended`, only the owner can log in (routed to `/settings/subscriptions/*` per OQ-6, plus logout, FR-303)". |
| C8 | Members cannot log in while the account is suspended | Email §3.3 | TRD §6.5.4 ("Members are force-logged-out and blocked, the same as `expired`"); §6.5.2 (D-P5-1) | SUPPORTED, CAVEAT | TRD §11.3 RI-4 (OQ-R1 CLOSED 2026-11-09): for accounts that are ALREADY suspended at rollout, no forced logout at rollout. The block applies at the next status change. Copy wording "Mulai {{TANGGAL_RILIS_LANGGANAN}} ... berlaku saat status akun berubah" reflects this. | MATCHES. TRD :716 "Members are force-logged-out and blocked, the same as `expired` (D-P5-1)"; :1367 RI-4 "Forced logout at rollout: **none**" governs; :1377 OQ-R1 CLOSED. Copy wording "berlaku saat status akun berubah" still matches. |
| C9 | Resubscribing starts a new subscription; unpaid invoices from the old one still have to be paid and are added to the new invoice | Email §3.3 | TRD §6.5.4 "Fresh start governs the subscription, NOT the debt" (OQ-S5-2 / OQ-A4 CLOSED); §6.9.5 (resubscribe arrears, step 2); §11.1 OQ-S5-2 row | SUPPORTED, CAVEAT | Included because TRD states it and it affects how customers resubscribe. Whether to tell customers this is a PM call (§6 item 6). | MATCHES. TRD :718 "Fresh start governs the subscription, NOT the debt"; :950 "Resubscribe arrears (v0.16 ...)" unpaid invoices enter the new invoice at step (2), paid in full. |
| C10 | Over-quota: 14-day grace with H-3 and H-0 notices, then block like suspended | Not in draft as a separate paragraph (PM content item 3) | TRD §7.4 (FR-505, OQ-S5-2 / OQ-A4 CLOSED), §11.1 OQ-S5-2 row | SUPPORTED, CAVEAT | The rule is for **migration of existing subscribers** only. It is not the ongoing MUV overage rule (TRD §6.9.1, Rp 300 per extra visitor, billed on next invoice). Copy would be misleading if it implied an ongoing rule. Included only in the TRD-scoped form (§6 item 5). | N/A, not in copy (PM §6 item 5). TRD :1050 §7.4 over-quota rule unchanged. |
| C11 | One-time re-login for all users at the P1 release | Email §3.4 (OPTIONAL); In-app (OPTIONAL) | TRD §11.3 RI-6: "one-time mass re-login for all users — accepted, and covered by release comms". TRD §7.3 and OQ-16 CLOSED. | SUPPORTED, CAVEAT | The PM content list excludes this unless the TRD says so. RI-6 says it is "covered by release comms", so it is included as an OPTIONAL block. Inclusion is PM decision (§6 item 4). | MATCHES. TRD :1369 RI-6 "one-time mass re-login for all users** — accepted, and covered by release comms"; :1315 OQ-12 / :1326 OQ-16 CLOSED; :1040 §7.3. Note: the "(OPTIONAL)" labels in this row's columns predate PM §6 item 4. The block is now non-optional in both channels. The row text is history and was left as written. |
| C12 | Notice is sent before the new timing and the logout change apply | Section 2 and email header | TRD §11.3 RI-5 ("told by email and in-app before the new grace and suspend timing applies"); OQ-R3 (send date and copy NOT set) | SUPPORTED, CAVEAT | Send date and lead days are NOT set. OQ-R3 remains OPEN. | MATCHES. TRD :1368 RI-5 "existing customers are told by email and in-app **before** the new grace and suspend timing applies"; :1379 OQ-R3 still OPEN; :1382 RC-1. v0.21 deferred OQ-R4 (:1373, :1380). OQ-R4 is tenant sizing, not a copy item, so no effect on copy. |
| C13 | Vendor-dependent features (P8 Lincah) | Not in draft | TRD §6.8 (P8 moved to BACKLOG, CHANGELOG-v0.19 §1 row 1) | Excluded by design (PM content item 5) | Nothing in copy. Not mentioned unless PM asks. | N/A, not in copy. TRD :885 "### 6.8 P8 — Register via Lincah (BACKLOG, PM 2026-11-09)"; CHANGELOG-v0.19 citation is still the source of that ruling. |

Claims with no TRD support in the final draft body: **none**. Two first-draft wordings were removed (C6 "before expiry" wording, and C10 as an unqualified over-quota statement).

### 5.1 Re-check against TRD v0.20 / v0.21 (2026-11-10, analist-coder, kanban t_70d7eaee)

Line numbers below are from `trd/new-auth-flow/trd-new-auth-flow-subscription-registration.md` as of v0.21 (mtime 2026-11-10 10:37 +07). v0.21 was published during this re-check by t_cf224970. Per `CHANGELOG-v0.21.md` §3–§4 it changes only §11.3 OQ-R4 (OPEN → DEFERRED), with §6, §7, §10, §12 and RI-1..RI-6 untouched. So every v0.20 statement used below is identical in v0.21.

- **Claims re-verified:** 13 of 13 rows (C1–C13). 10 rows back copy that is in the notice (C1, C2, C3, C4, C5, C7, C8, C9, C11, C12). 3 rows are not in copy (C6, C10, C13).
- **Copy mismatches against v0.20/v0.21:** 0. No row is marked `MISMATCH v0.20`. Copy not edited.
- **Release gates (v0.20 G-1..G-3, F-4):** no copy claim affected. The gates are at TRD :1386-1392 (G-1 `timingSafeEqual` :1390, G-2 secret rotation :1391, G-3 IP restriction :1392). They cover only the APIBayar payment-webhook guard (`webhook-payment.guard.ts`). The notice copy (§3, §4) does not mention webhooks, APIBayar, payment authentication, or IP restriction (checked by text search: no hit for "webhook", "APIBayar", "G-1", "F-4"). One thing to note: the gates are release gates for the subscription release, so they may affect when `release.subscription_gating_date` can be set. That is a scheduling input for §2, not a copy change.
- **Email change rule:** unchanged. TRD §6.10.2 :981 still says "one email change per account per 24 hours (anti-abuse), carried as config `auth.emailChange.minIntervalHours` (= 24) via ConfigService". :979 still says "Email change is owner-only". :1339 OQ-P7-2 is still CLOSED. Copy uses `{{EMAIL_CHANGE_INTERVAL_HOURS}}` (default 24). Matches.
- **Logout scope:** unchanged. TRD :344 "A plain `Logout` ends **this device's session only**"; `LogoutAllSessions` is the explicit 'log out everywhere' action (:344, :352). OQ-P1-2 is still CLOSED (:1338). Location note: the card and the v1.0 map cite this as "§6.1.2". In the TRD the paragraph is the last block of §6.1.1 (:330-344), and §6.1.2 is the proto block (:346-353) holding the `LogoutAllSessions` RPC. Same content; the citation is kept.
- **Grace / suspend / owner-only:** unchanged. TRD §6.5.4 :716 says "grace +14 days from due date (features still active); `suspended` at +14 from due date"; "`suspended` is the final state"; "In `suspended`, only the owner can log in"; "Members are force-logged-out and blocked". §6.5.3 :694 says "suspended --> [*]: FINAL". Matches.
- **Release-impact items read by the copy:** RI-4 (:1367), RI-5 (:1368), RI-6 (:1369), OQ-R1 CLOSED (:1377), OQ-R3 OPEN (:1379). All unchanged. OQ-R4 moved to DEFERRED (v0.21, :1373/:1380). It covers tenant sizing, not copy.

---

## 6. PM decisions — ALL CLOSED (2026-11-10, Dany Christian)

Every item below is ruled. Remaining `{{...}}` tokens are config values to be filled at schedule time (§2), not open decisions.

1. **Reminder timing — CLOSED (D-ruling).** Copy does NOT state day counts. It says "diingatkan sebelum dan pada hari jatuh tempo". Reminder cadence (H-x/H-0) is a dunning/banner **config** value, not copy. Note for PRD follow-up (separate from this notice): S3 dunning (H-3) vs P5 banner (H-10) are inconsistent inside the PRD and must be reconciled there; it does not block this notice because the copy carries no number.

2. **Release grouping and dates — CLOSED.** One notice, two global release dates (`release.p1_date`, `release.subscription_gating_date`), both config. Email-change limit ships with the P1 release date. Lead-days counts back from the **earlier** of the two release dates. Exact dates filled at schedule time (§2).

3. **Log-out-everywhere label — CLOSED.** Label "Keluar dari semua perangkat" confirmed. UI menu location left to engineering/FE.

4. **One-time re-login notice — CLOSED: INCLUDE, both channels.** Re-login block is non-optional and appears in BOTH email and in-app. (PRD P1 OQ-P1-3: "catat di release note".) Posting placement left to dev.

5. **Over-quota wording — CLOSED: DROP from notice.** Migration over-quota (select companies → Custom/grandfather, rest → new packages) is ops-handled with per-company comms, not broadcast. Ongoing MUV overage (PRD P9) also excluded.

6. **Unpaid invoices on resubscribe — CLOSED: INCLUDE.** Customers ARE told unpaid invoices carry into the new invoice (email §3 point 3).

7. **Member email change — CLOSED: INCLUDE, both channels.** Both notices state (a) email changes limited to once per `{{EMAIL_CHANGE_INTERVAL_HOURS}}` jam, and (b) only the owner can change the account email.

8. **Lead days — CONFIG.** `release_notice.lead_days` is a config value, filled at schedule time (§2).

9. **Send date — CONFIG.** `release_notice.send_date` filled at schedule time (§2). Copy owner: PM (Dany Christian).

10. **Support contact and button label — CONFIG / CONFIRM.** `support.contact` is config (§2). Button label "Pelajari selengkapnya" confirmed.

11. **Already-suspended accounts — CLOSED.** Copy wording ("berlaku saat status akun berubah, bukan saat rilis") is approved for this state; no separate message needed.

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
| PM | Dany Christian | **Approved (content)** — all §6 decisions closed; config values in §2 (release dates, send date, lead days, support contact) to be filled at schedule time before send | 2026-11-10 |
| Engineering lead (dates) | Naftal Yunior | Pending — supply `release.p1_date`, `release.subscription_gating_date`, `release_notice.send_date`, `release_notice.lead_days`, `support.contact` when deploy schedule is set | |
| Analyst (TRD re-check) | analist-coder | Re-checked against TRD v0.20 (and v0.21, published during the re-check) on 2026-11-10: 13 claims, 0 copy mismatches, no copy change. Not a send authorization (§5.1, §9) | 2026-11-10 |

**Content approval scope:** copy, claims, and all §6 rulings are approved. This is NOT a send authorization. Before send: (1) fill every `{{...}}` config value in §2, (2) re-check copy against the then-current TRD (GOV-1, TRD still Draft), (3) confirm the two global release dates are set in ConfigService.

Follow-up (does not block this notice): reconcile S3 dunning reminder (H-3) vs P5 pre-expiry banner (H-10) inconsistency in the PRD — tracked separately, not a copy change here.

---

## 9. Open re-check items for the PM

Re-check of 2026-11-10 against TRD v0.20 / v0.21 (kanban t_70d7eaee).

**Copy mismatches: none.** Every claim in §3 and §4 still matches the TRD (§5 re-check column, §5.1). Nothing needs a PM ruling for the copy.

**Non-copy note (no PM copy decision needed; for engineering when wiring §2):**

| # | Item | Notice text | TRD text (v0.21) | Effect on copy | Suggested owner |
|---|---|---|---|---|---|
| N-1 | Config key name for grace days | §2 row: `subscription.grace_days` (`{{GRACE_DAYS}}`), default 14 | :716 "Config (not hardcoded): `payment.dunning.*` env with defaults, read via ConfigService"; :1050 "config `payment.dunning.graceDays`, the same single grace number as dunning §6.5.4" | None. The value (14) and meaning match. Only the key name in §2 differs from the TRD key. Engineering should render `{{GRACE_DAYS}}` from the TRD key `payment.dunning.graceDays` (or the PM/eng agree the alias). The §2 row was NOT edited, per the card rule. | Engineering lead, at wiring time |

**Still NOT sendable:** config values TO SET in §2 (`release.p1_date`, `release.subscription_gating_date`, `release_notice.send_date`, `release_notice.lead_days`, `support.contact`). TRD remains Draft, NOT frozen (GOV-1). Re-check again against the then-current TRD before send.
