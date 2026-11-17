# CHANGELOG — new-auth-flow TRD set v0.19

- Date (Asia/Jakarta): 2026-11-09
- Task: t_3a6bb366 (vendor blockers as PM assumptions: F-1 P8 to backlog; F-2 TTL fallback; F-4 static secret as ASSUMED with new residual R-6; docs only)
- Basis: PM rulings dated 2026-11-09 on vendor blockers, recorded as given. Gated behind v0.18 (t_796935a9).
- Status: all TRD files remain **Draft, NOT frozen** (GOV-1). The PRD suite is PRE-BRIEF. No implementation card may be cut from this TRD. Docs only. No change to `backend/`, `frontend/` or `prd/`. F-01..F-20 remain discharged. R-1..R-5 unchanged.

## 1. PM rulings applied

| # | Item | Ruling (as given) | Where it now reads |
|---|---|---|---|
| 1 | F-1 Lincah OAuth (P8) | **Move P8 to backlog.** Removed from the active TRD set. Not counted in the GOV-1 freeze set. §6.8 placeholder kept, file not deleted. Re-activation trigger: **Lincah contract received.** Owner: PM. Status: ASSUMPTION. | P8 phase: header Status `BACKLOG (PM 2026-11-09) — no IdP contract`, v0.4 row and revision, §0, §5 F-1 row. Consolidated: §1 table row, §6.8 heading and body, §9.8 heading, §9.x P8 row, §11.1 OQ-4 row, §11.2, §12.2 F-1 row, §12.2 row, Appendix B item 13 (sequencing). Foundation: §0 bullet, §1 table row, §3 phasing table, §9.8, §11.1 OQ-4, §11.2, §12.2 F-1 row. README index and migration list item 13. |
| 2 | F-2 APIBayar status inquiry (P4-N2) | **ASSUMED: no status-inquiry endpoint.** The P4-N3 TTL fallback is the as-built design. Update P4-N2 to "not used". OQ-P4-1 moves to RESOLVED-BY-CODE. Re-verify trigger: APIBayar publishes an inquiry endpoint. Owner: PM. | P4 phase: v0.14, §3.4, §5 table row, §5 OQ-P4-1 row, §7, §8 table, §9, §10 step 4. Consolidated: §6.4.4 P4-N2 bullet, §9 P4-N2 row, §12.2 F-2 row, §11.2. Foundation: §11.2 OQ-P4-1. S slice: nothing. |
| 3 | F-4 APIBayar webhook auth (S4 FR-403 / NFR-003) | **ASSUMED: current static-secret design accepted for now.** Residuals (a) no body signature, (b) plain `!==` compare, both stated. Added as residual **R-6**, owner PM, status "accepted for now, PM to confirm explicitly". Recommend (not decide) a timing-safe compare as an implementation card. Re-verify trigger: APIBayar confirms a signing scheme or the rotation policy changes. | `review-reconciliation-F01-F20-v0.10.md` §3 (new R-6 entry). Consolidated §12.2 F-4 row. S slice §3.3 BLOCKED paragraph, §4 F-4 row, §8.1 item 2 and the §11 row. P4 phase §5, §5 F-4 row, §7. Foundation §12.2 F-4 row. |

Version bumps: consolidated v0.18 → v0.19. Foundation v0.18 → v0.19. P4 v0.13 → v0.14. P8 v0.3 → v0.4. S slice v0.14 → v0.15. Residual register updated in place. `phases/README.md` index and change log updated. P1, P2, P3, P5, P6, P7 unchanged.

## 2. Code verification (done for this card)

- `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:24-29`: reads a header named by `payment.apiBayar.webhookHeader` and compares it with `payment.apiBayar.webhookSecret` using `!==` at `:28`. No HMAC, no timestamp, no body signature. **Confirmed.**
- `backend/apps/payment-service/src/app/services/gateway.service.ts:34`: the only outbound APIBayar call is `POST {baseUrl}/widget/token/server`. A grep over `backend/apps/payment-service/src` for APIBayar HTTP usage found no other outbound call. No status-inquiry call exists. **Confirmed.**

## 3. Discrepancies found while verifying (flagged, not silently resolved)

1. **P4-N3 is not built.** The PM ruling describes the TTL fallback as "as built". The code does not match that. A grep over `backend/apps/payment-service/src` for `@Cron`, `pendingTtl`, `pendingSweep`, or a pending-expiry sweep found no pending-expiry processor. The P4 TRD's own §7 and the R-1 register already say "No `@Cron` in payment-service" and "P4-N3 missing". So F-2's design is the TTL fallback as **designed**, not as built. The TRD now says so (P4 §3.4, consolidated §12.2 F-2). The card's wording "as built" is not carried into the TRD. PM to confirm.
2. **The F-08 interim fix is not applied in code.** The TRD (F-08, [REV F-08]) requires `crypto.timingSafeEqual` with a length check. The guard still uses `!==`. R-6(b) records this. The card says the timing-safe compare is an implementation card, and the TRD already requires it. Only the code change is pending.
3. **ID collision: `R-6`.** `R-6` already appears in consolidated and foundation §8.1 X-D5 ("refresh-token storage"), as a cross-reference to a residual that does not exist in the register. The new register entry uses the `R-6` ID as the card specifies. X-D5's reference is left unchanged. PM or the analyst should either retire the X-D5 cross-reference or renumber the new residual.

## 4. DERIVED items

None introduced by this card. Every ruling is recorded as given. The P4-N3 "as built" wording discrepancy (§3.1) is a factual correction, not a derived decision, and is flagged for PM.

## 5. Escalated, not resolved

- E-1 (from v0.18, unchanged): `USER_LOGGED_OUT` consumer vs this-device logout (CHANGELOG-v0.18 §8).
- E-2 (from v0.18, unchanged): frontend cross-tab logout assumptions not fully audited.
- §3.1 and §3.3 above.

## 6. Consistency sweep

Grep over `trd/new-auth-flow/` for `F-1`, `F-2`, `F-4`, `OQ-P4-1`, `OQ-P8-1`, `R-6`, `BLOCKED`, and `blocked` after the edits:

- **F-1 / OQ-P8-1 / P8 status**: every active mention now says BACKLOG (PM 2026-11-09). The remaining "BLOCKED" text is the historical v0.1 revision line in P8's revision history, which is kept as the record. Not a live status.
- **F-2 / OQ-P4-1**: every live mention now says ASSUMED absent / not used / RESOLVED-BY-CODE. The consolidated and foundation OQ-P4-1 rows agree. The audit document `audit-prd-vs-trd-delta.md` and the v0.2 review are historical records and are left as they are.
- **F-4**: every live mention now says ASSUMED accepted for now with R-6. The S slice §8.1 item 2 and the P4 §7 forgery bullet agree. The `review-trd-new-auth-flow-v0.2.md` and the F-08 "interim fix required" text remain (that fix is still required and is still not in code, see §3.2).
- **OQ-P4-1 / OQ-P8-1**: consolidated §11.2 and foundation §11.2 agree with the phase rows.
- **R-6**: one register entry (`review-reconciliation-F01-F20-v0.10.md` §3). The X-D5 cross-reference is the only other use (see §3.3).
- **GOV-1 and Draft / NOT frozen**: unchanged everywhere. P8 is still Draft and NOT frozen, now BACKLOG as well.

## 7. Not touched

- No ruling from v0.10–v0.18 was reopened.
- No security finding was closed. F-4 stays a documented residual, and R-6 is a new residual that is not marked closed.
- `backend/`, `frontend/` and `prd/` are not edited.
- CRLF line endings are preserved in every file that had them (consolidated TRD, foundation, S slice, phases README). The P4, P8 and residual-register files were LF and stay LF. Verified by counting `\r` per line after the edits.
