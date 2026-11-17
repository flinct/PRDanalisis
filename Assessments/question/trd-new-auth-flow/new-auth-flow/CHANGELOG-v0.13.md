# CHANGELOG — new-auth-flow TRD set v0.13

- Date (Asia/Jakarta): 2026-11-09
- Task: t_81120677 (close the final PM batch: refresh 24h, P1 separate release, route, pending TTL, plus 9 confirmed defaults; docs only)
- Basis: human rulings 2026-11-09.
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). Docs only. No code, no implementation cards, no change to `backend/`, `frontend/` or `prd/`.

After v0.13 the only OPEN items are: vendor blockers **F-1** (Lincah OAuth), **F-2** and **F-4** (APIBayar), **OQ-R2 / OQ-R3 / OQ-R4**, and the **OQ-17 S5 residual** (mapping-table contents and over-quota reconcile detail). Phase-local engineering OQs that were not in this batch (for example OQ-P1-2, OQ-P1-4, OQ-P1-5, P3-Q2/Q3, OQ-P7-2, OQ-S5-2, OQ-1 of the S4 PRD) are unchanged.

## 1. Rulings that change the TRD

### A1. OQ-1 / OQ-2: refresh lifetime is 24h (CLOSED)

The TRD was wrong. It said 7d, and this release corrects it rather than annotating it.

- Source of truth: `backend/.env.example:38`, which sets `JWT_REFRESH_EXPIRATION=24h`. The `'7d'` at `jwt-token.service.ts:48` is only the fallback used when the env var is absent. The engineer verified both during triage; this pass did not re-read `jwt-token.service.ts`.
- **C-5** (consolidated §2.1 and foundation §2.1) is now **RESOLVED**. The old "effective prod value unknown here" hypothetical is now stated as fact: the 24h refresh JWT is the real daily re-login.
- **CF-9** is RESOLVED. **CF-1** no longer depends on OQ-1. It now names the 24h refresh lifetime as the real daily re-login.
- **[REV F-20] key retirement** (consolidated §7.3): an old `refreshTokenKeyId` is retired after the longest refresh lifetime, which is now **24h** instead of 7d. This shortens how long an old key must be honoured.
- **[REV F-20] legacy-session revoke window** (consolidated §7.3, P1 §5.2 step 4): the window is now **24h** to match the refresh lifetime (it was 7d).
- The session `expiresAt` target window and its tests changed from now + 7d to now + refresh lifetime (24h in prod). Affected places: P1 §4.1 [REV F-15], P1 handoff BE-P1-a, P1 §9 test rows, the P1 sequence diagram, the consolidated §6.1.5 sequence diagram, consolidated §9.6 and §10 P1-N3, and foundation §9.
- Unchanged, because they are current-state code facts: C-2, C-P1-1, and the `CacheTTLEnum.ONE_WEEK` / `ONE_DAY` references (the seconds-enum unit bug and the ~19-year Redis TTL).

### A2. OQ-12 / OQ-16: mass re-login accepted, and P1 ships in its own release (CLOSED)

New row **RI-6** in consolidated §11.3 (Release impact / rollout):

- P1 ships in its OWN release. P1 covers refresh hashing, reuse detection, the `expiresAt` unit fix and email normalization. That release forces a one-time re-login for all users. This is accepted and must be covered by release comms.
- The subscription-gating release (P5 / RI-1..RI-5) MUST NOT coincide with the P1 release. This keeps RI-4 ("no forced logout at rollout") true for the gating release.
- No phase card or release may bundle the two.

OQ-12, OQ-16 and OQ-P1-3 are closed with a cross-reference to RI-6 and RI-4. The ordering constraint is also stamped into:

- Appendix B of the consolidated TRD and the foundation: shared decision 12, plus a cross-dependency bullet saying BE-2 and FE-4 ship apart from BE-5 and FE-2.
- P1 §8 (cross-dependencies).
- The P5 revision note.

### A3. OQ-6: the subscription route stays `/settings/subscriptions/*` (CLOSED)

- Consolidated §11.1 OQ-6 and **CF-5** (consolidated §12.1 and foundation §12.1) are RESOLVED in favour of the code. There is no FE route migration and no `proxy.ts` route change.
- `/subscription` in the PRD is now a PRD defect (see §3 below).
- P4-N6 (`phases/trd-P4-subscribe-payment-pending.md` §5 FE step 1) and S slice FE step 2 are updated. The consolidated §6.11 row is updated.
- New Appendix B shared decision 10: wherever this TRD set or its inline diagrams say `/subscription` (gate redirect target, route-lock allow-list, post-register redirect), read it as `/settings/subscriptions/*`. The ~50 existing inline `/subscription` mentions were deliberately not rewritten one by one. That would be a large, purely mechanical diff that could fall out of step with the PRD amendment. The shared-decision rule governs instead.

### A4. OQ-21: pending-payment TTL 24h, sweep cron every 15 minutes (CLOSED)

- Both values are config, not hardcoded. Following the F-19 precedent (`payment.dunning.*`), they live under `payment.*` and are read via ConfigService:
  - `payment.pendingTtlHours` = `24`
  - `payment.pendingSweepCron` = `*/15 * * * *`

  The final key names are for the P4-N3 card to confirm, but they must stay under `payment.*`.
- What expiry does: a `Pending` row (`payment_logs` or `wallet_transactions`) older than 24h is moved to `Expired` by the idempotent sweeper. The sweeper also releases any slot that the pending payment reserved. For voucher-backed subscribe flows, that means:
  1. Delete the PENDING voucher redemption.
  2. Decrement the voucher global-usage counter. This restores the voucher quota.

  The existing release path is `VoucherService.releasePendingRedemptions` (`backend/apps/payment-service/src/app/services/voucher.service.ts:945-964`) → `VoucherRepository.decrementGlobalUsageAtomically` (`voucher.repository.ts:68-77`). It was read this pass. The subscription stays non-ACTIVE and the owner stays routed to `/settings/subscriptions/*`.
- Updated places: consolidated §6.4.4 P4-N3 bullet, §10 P4-N3 row, §11.1 OQ-21 row, Appendix B item 9. In P4: the §1 table row, §3.2, the §7 OQ table and §5 BE step 2. Foundation: the §11.1 OQ-21 row.

## 2. Defaults confirmed as written (CLOSED, human ruling 2026-11-09; substance unchanged)

| ID | Ruling recorded | Where |
|---|---|---|
| OQ-7 | SUPER_ADMIN **bypasses** the member ceiling (P3-N4) | consolidated §6.3.1, §10 P3-N4, §11.1; foundation §11.1; P3 §3.1, §5, §9, §10, OQ table, BE step 6 |
| OQ-9 | **One shared** socket-disconnect consumer for P1 and P5 (X-D4). Closed on the decision (shared, not split). The owning service is named on the P1/P5 FR card. The TRD places the file in api-gateway `websocket/controllers/session-invalidation.controller.ts` | consolidated §11.1; foundation §11.1; P1 §4.3 and OQ table (no longer "owner to assign"); P5 §1, §4, §5, OQ table |
| OQ-11 | On email change, **invalidate the user's other sessions** (plus notify). Consistent with OQ-P7-3/P7-4 | consolidated §6.10 diagram, §11.1, §11.2; foundation §11.1, §11.2; P1 and P7 OQ tables, P7 diagram |
| OQ-15 | The owner does **NOT** count toward the member quota. Basic quota 2 = owner + 2 members (3 seats); Pro = owner + 3; Business = owner + 5 | consolidated §11.1, Appendix B item 13; foundation §11.1, Appendix B; S slice §2.1 and OQ table; P3 revision note |
| OQ-13 | `businessCategory` = the PRD's 18 values plus `OTHER` | consolidated §6.2.3, §10 P2-N8, §11.1, §12.2 F-7; foundation §11.1, §12.2 F-7; P2 §3, §4 table, OQ table, FE handoff |
| OQ-18 | Refresh reuse grace window = **30 seconds** (X-D6). It was "e.g. 10 to 30 s" | consolidated X-D6, §11.1, §12.4 R-REUSE; foundation X-D6, §11.1, §12.4; P1 §4.2 and OQ table |
| OQ-19 | Subscription-claim staleness of **≤15 minutes** accepted for the FE `proxy.ts`, with real enforcement via the Redis gate (X-D2). The fail-closed §6.5.1 rule ([REV F-13]) is not weakened; the 15 minutes applies to the FE claim only | consolidated §11.1, §12.4 R-JWT; foundation §11.1, §12.4; P5 §1, §4, OQ table; S slice §2.1 and OQ table |
| OQ-20 | The **gateway** orchestrates complete-registration (§6.2.2) | consolidated §6.2.2, §11.1; foundation §11.1; P2 §3, BE step 3, OQ table; P8 §3, §5, OQ table |
| OQ-A1 | The current-state analysis stays in the **task workspace**, not in `research/` or `trd/` | consolidated §11.1; foundation §11.1 |

## 3. PRD follow-ups (for the PM; NOT actioned here, because `prd/` is out of scope)

- **OQ-6:** the PRD still says `/subscription`. Amend the PRD to `/settings/subscriptions/*` to match the code (human ruling 2026-11-09). Until the PRD changes, TRD Appendix B shared decision 10 governs the mapping.

## 4. Version bumps

| File | Version |
|---|---|
| `trd-new-auth-flow-subscription-registration.md` | v0.12 → v0.13 (revision row added) |
| `phases/trd-00-foundation.md` | v0.11 → v0.12 |
| `phases/trd-P1-login-session-lifecycle.md` | v0.4 → v0.5 |
| `phases/trd-P2-register-email-first.md` | v0.3 → v0.4 |
| `phases/trd-P3-register-member-owner-ceiling.md` | v0.3 → v0.4 |
| `phases/trd-P4-subscribe-payment-pending.md` | v0.10 → v0.11 |
| `phases/trd-P5-subscription-gating.md` | v0.8 → v0.9 |
| `phases/trd-P7-account-recovery-email-change.md` | v0.4 → v0.5 |
| `phases/trd-P8-register-via-lincah.md` | v0.2 → v0.3 |
| `phases/trd-S-subscription-catalog-billing-migration.md` | v0.10 → v0.11 |
| `phases/README.md` | change-log line v0.13; the phase-file index "Status" column refreshed to current versions (it had drifted, e.g. foundation showed v0.8) |
| `CHANGELOG-v0.13.md` | new (this file) |

P6 is unchanged; none of the OQs in this batch appear in it.

## 5. Verification

Scope: `trd/new-auth-flow/`, excluding `CHANGELOG-v0.*`, `review-*.md` and `audit-prd-vs-trd-delta.md`.

1. **`7d` in a refresh-lifetime context.** I grepped for `7d|7-day|7 day`. Every remaining hit is one of these:
   - an explicit historical or struck-through note (the `~~...7d...~~` question text in OQ-1/OQ-2);
   - a statement that `'7d'` is the env-absent code fallback (C-5, CF-9, the token-pair rows in the consolidated TRD, foundation and P1);
   - the C-2 current-state bug description;
   - a revision note describing this change.

   No live rule states 7d as the refresh lifetime, the session window, or the F-20 key-retirement or legacy window.
2. **OQ ids.** Every §11.1 / OQ-table / conflict-table row was checked across all files for OQ-1, OQ-2, OQ-6, OQ-7, OQ-9, OQ-11, OQ-12, OQ-13, OQ-15, OQ-16, OQ-18, OQ-19, OQ-20, OQ-21, OQ-A1, OQ-P1-3, CF-5, CF-9 and C-5. All of them carry CLOSED or RESOLVED.
   - The one remaining "OPEN" hit is `OQ-1 (S4 PRD)` in the S slice. That is a different question (deduct on delivery) with the same short id, and it is intentionally untouched.
   - Prose that still said "pending OQ-13", "Ownership is open (OQ-9)", "TTL value open", "confirm under OQ-20", "**Open** (OQ-7)" or "**B** on OQ-13" was also fixed.
3. **§11.1 against the phase docs.** The consolidated and foundation §11.1 rows match the P1, P2, P3, P4, P5, P7, P8 and S OQ-table status columns for every id above (54 rows checked, 0 stale; the 55th match is the unrelated S4-PRD `OQ-1` row).
4. **Out-of-scope items are unchanged:** OQ-R2, OQ-R3 and OQ-R4 are still OPEN; OQ-17 still says "remain open in S5"; F-1, F-2 and F-4 are still blocked; Draft / NOT frozen and GOV-1 still stand.
5. **Line endings:** each edited file kept its original endings. CRLF files stayed CRLF: consolidated, foundation, P1, P3, P4, P5, S and README. LF files stayed LF: P2, P7 and P8.
6. **Diagrams:** no `diagram/` file belongs to this TRD set (grep found none). The inline Mermaid diagrams that carried 7d or "OQ-11 default" were updated.

## 6. Out of scope (unchanged)

- `prd/` was not edited. The OQ-6 PRD correction is the follow-up in §3.
- OQ-R1, the A-13 platform ruling, OQ-NEW-A14, OQ-S6-5 and OQ-P7-3/4/5 were not reopened or changed.
- No security finding was closed. F-01..F-20 remain discharged per `review-reconciliation-F01-F20-v0.10.md`. Its residuals R-1..R-5 are implementation-time items, not TRD edits.
- Historical files (`CHANGELOG-v0.2..v0.12`, `review-*.md`, `audit-prd-vs-trd-delta.md`) were not edited.
