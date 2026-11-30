# TECHNICAL REQUIREMENT DOCUMENT (TRD)

**Feature**: New Auth Flow — Re-engineering Registration & Subscription (P1–P8 auth suite + S1–S6 subscription redesign)
**Source PRD**: [`prd/new-auth-flow/00-MASTER-auth-subscription.md`](../../prd/new-auth-flow/00-MASTER-auth-subscription.md) (v0.8, 2026-11-06, umbrella) · [`prd/new-auth-flow/00-auth-flow-master-diagram.md`](../../prd/new-auth-flow/00-auth-flow-master-diagram.md) (2026-11-05, Draft, no version field) · [`prd/new-auth-flow/00-index-dependency-map.md`](../../prd/new-auth-flow/00-index-dependency-map.md) (v0.2, 2026-11-06) · [`prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md`](../../prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md) (v0.12, 2026-11-10) · [`prd/new-auth-flow/subscribtion-new/00-index-subscription.md`](../../prd/new-auth-flow/subscribtion-new/00-index-subscription.md) (v0.8, 2026-11-10) · [`prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md`](../../prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md) (v1.3, 2026-11-04) · [`prd/new-auth-flow/design-spec/auth-subscription-design-spec.md`](../../prd/new-auth-flow/design-spec/auth-subscription-design-spec.md) (v1.0, 2026-10-29) · [`prd/new-auth-flow/test-plan/00-test-scenario-plan.md`](../../prd/new-auth-flow/test-plan/00-test-scenario-plan.md) (v0.1, 2026-10-30). Sub-PRD versions as cited in §1: P4 v0.2, S1 v0.3, S4 v0.2, S6 v0.2 (all 2026-11-04).
**Engineering Lead**: Naftal Yunior (per PRD)
**Author**: Technical Analyst (`tech-analist-coder`)
**Version**: v0.22
**Status**: Draft — NOT frozen. PRD suite is PRE-BRIEF (GOV-1, see §11.0). Freeze gate (A1) OPEN — PM decision pending. Do not start implementation cards from this document until Brief → Gate A → Freeze is complete.
**Date (Asia/Jakarta)**: 2026-11-10

> This TRD is codebase-grounded. Every "current state" claim cites `path:line` and is marked by verification status: **✔** verified by reading source in this pass, **◐** partially verified, **P** taken from the parent analysis or PRD and re-checked only where noted, **✖** not verified (treat as assumption). **v0.2 code-cite status (2026-11-05):** only the code cites listed in `CHANGELOG-v0.2.md` §2a were re-read against source in the v0.2 pass. Every other pre-v0.2 `path:line` code cite in this file is **UNVERIFIED (not re-checked)** and must not be read as verified. Input baseline: `current-code-analysis.md` (task t_ea215f74, workspace copy; see OQ-A1). When code and this document disagree, **the code wins — fix this file.** Repo rules followed: `.claude/rules/backend-*.md`, `.claude/rules/frontend-*.md`.

**Revision history**

| Version | Date (Asia/Jakarta) | Change | PRD source |
|---|---|---|---|
| v0.1 | 2026-11-03 | Initial consolidated TRD | PRD v0.1 (2026-10-29) |
| v0.2 | 2026-11-05 | Naming LOCKED to Basic/Pro/Business/Custom (Flow/Connect/Command removed). Added MUV counter and overage arrears (FR-111/112/405/608), add-on channel and akun (FR-113/114/610), span-time prepay (FR-115/609), channel activation and in-app add-on (FR-116/117/118), P4-N10..12, FR-606 extension. OQ-14 closed. New OQs A-13, A-14, BC, MUV-Q. Sources bumped to S1 v0.3, S4 v0.2, S6 v0.2, P4 v0.2, sub-index v0.2, design-spec-inapp v1.3, new 00-MASTER v0.1. Status stays Draft, NOT frozen. Full change list: `trd/new-auth-flow/CHANGELOG-v0.2.md` | PRD suite 2026-11-04/05 |
| v0.3 | 2026-11-05 | Security review fixes: [REV F-01] API-key cache-hit bypass; [REV F-02] OQ-10 closed (replica set confirmed), Option A mandatory, crash-safety rule; [REV F-03] MUV marker+counter atomicity choice; [REV F-04] period close freeze+lateness rule; [REV F-05] visitorHash keyId per period; [REV F-06] marker TTL 90d, counter hotspot budget; [REV F-07] idempotency keys for add-on and span-prepay lines; [REV F-08] timingSafeEqual+length-check+replay TTL; [REV F-09] widget redirect trust and amount verification; [REV F-10] resolver add-on input and precedence; [REV F-11] subscription_addon_audit schema fields; [REV F-12] OQ-3 closed from code (owner has member row), reactivation scope; [REV F-13] fail-closed on Redis error, single TTL 60s; [REV F-14] clamp carry-forward; [REV F-15] (P1 only); [REV F-16] broadcast reserve state machine; [REV F-17] MUV/broadcast invariant; [REV F-18] dead credit path note; [REV F-19] grace migration list, D3 stamp; [REV F-20] refresh-hash rotation. | security review t_7cf38a6b |
| v0.22 | 2026-11-10 | **PM answers 2026-11-10 recorded (source: `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` PM ANSWER blocks; docs only, no code).** OQ-R2 CLOSED (answer a): D-P5-1 alone governs `expired`; the RI-1 `expired` clause is struck; `expired` is NOT moved to `suspended` (the two stay distinct states). G-1 confirmed release blocker (OPEN, release gate, owner Backend). G-2 owner Shared (Ops + Backend), cutover = two-secret window (OPEN, release gate; backend guard card after GOV-1). G-3 pending APIBayar vendor reply, NOT a release blocker, stays NOT APPLICABLE (conditional; re-verify). OQ-17: policy LOCKED, mapping table BLOCKED on OQ-S5-1 (no mappings drafted). OQ-R4 stays DEFERRED. Header Source PRD now cites PRD-subscription-redesign v0.12 and 00-index-subscription v0.8. Kept OPEN, PM decision pending: OQ-R3, B1, B2, B5, A1 (freeze gate). Changed: header, §11.1 OQ-17 row, §11.3 intro/RI-1/open-items/OQ-R2/OQ-R3/G-1..G-3, new §11.4. S slice v0.17, P4 v0.16, phases README aligned. GOV-1 intact; TRD stays Draft, NOT frozen. Full list: `trd/new-auth-flow/CHANGELOG-v0.22.md` | PRD-subscription-redesign v0.12 (2026-11-10) |
| v0.21 | 2026-11-10 | **OQ-R4 moved from OPEN to DEFERRED (pre-release engineering task); no rule change.** Ruling 2026-11-10 by orchestrator-coder on behalf of user: OQ-R4 answers how many tenants each of RI-1..RI-3 touches, not what the rules are, and it needs production read access. PRD/TRD finalization does NOT wait on OQ-R4; it moves to the pre-release checklist, owned by engineering, to be answered before the subscription-gating release ships. Changed: §11.3 OQ-R4 row (OPEN → DEFERRED), one paragraph added above the open-items table restating the rule in prose. No other section touched; OQ-R2/OQ-R3 and G-1/G-2/G-3 unchanged; GOV-1 intact; TRD stays Draft, NOT frozen. Full list: `trd/new-auth-flow/CHANGELOG-v0.21.md` | PRD unchanged |
| v0.20 | 2026-11-09 | **F-4 release gates G-1..G-3 recorded (docs only, no code, no ruling changed; F-4 NOT closed).** PM ruling 2026-11-09 option 2: static-secret check accepted as interim. G-1 `timingSafeEqual` (as-built plain `!==`, `webhook-payment.guard.ts:28`); G-2 secret rotation per environment with ops procedure; G-3 IP restriction only if APIBayar publishes fixed IPs (NOT APPLICABLE as of 2026-11-09). Gates in §11.3, S slice §3.3 and §8.1 item 2, P4 §5 and §7. Full list: `trd/new-auth-flow/CHANGELOG-v0.20.md` |
| v0.19 | 2026-11-09 | Vendor blockers per PM ruling 2026-11-09 (docs only): F-1 P8 BACKLOG (P8 v0.4); F-2 P4-N2 ASSUMED, TTL fallback as the design, OQ-P4-1 RESOLVED-BY-CODE (P4 v0.14); F-4 webhook static secret ASSUMED accepted for now, residual R-6 (`review-reconciliation-F01-F20-v0.10.md` §3). Full list: `trd/new-auth-flow/CHANGELOG-v0.19.md` |
| v0.18 | 2026-11-09 | **OQ-P1-2 and OQ-P7-2 CLOSED (PM rulings 2026-11-09; docs only, no code, no PRD change).** Plain logout = this device only; explicit logout-all added (P1-N6, §6.1.2 logout scope). Email change: 1 per account per 24 h, configurable (`auth.emailChange.minIntervalHours`, §6.10.2). Logout-scope security impact stated (CHANGELOG-v0.18 §3). OQ-R3 scope extended (still OPEN). Escalated, not resolved: `USER_LOGGED_OUT` consumer and logout sequencing (CHANGELOG-v0.18 §8). | PM rulings 2026-11-09 |
| v0.17 | 2026-11-09 | **Two DERIVED markers flipped to PM rulings (docs only, no code, no PRD change).** Manual over-quota invoice injection restricted to `SUPER_ADMIN` (consistent with OQ-S2-1). Injection writes an append-only audit row (`subscription_addon_audit` precedent, [REV F-11]). Changed: §7.1 manual-invoice audit row, §7.4, §8.2 RBAC row, §11.1 OQ-S5-2 row, Appendix B item 14. Full list: `trd/new-auth-flow/CHANGELOG-v0.17.md` | PRD suite unchanged |
| v0.16 | 2026-11-09 | **OQ-S5-2 / OQ-A4 CLOSED (human ruling 2026-11-09; docs only, no code, no PRD change).** Over-quota at migration: 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then block identical to `suspended` (D-P5-1); excess charged manually and recorded as a normal hand-injected invoice; included on resubscribe with a notice; vouchers never reduce it. Fresh start governs the subscription, NOT the debt (§6.5.4 new paragraph; §3.3, §6.5.3, §8.2, §11.3 RI-1/RI-3/OQ-R1 qualified). Changed: §6.5.4, §6.9.5, §7.1, §7.4, §8.2, §9.9, §10 FR-501..506, §11.1 (OQ-17, new OQ-S5-2 / OQ-A4 row), §11.3, Appendix B item 14. **PM ruling 2026-11-09:** SUPER_ADMIN-only injection and an audit row. Full list: `trd/new-auth-flow/CHANGELOG-v0.16.md` | PRD suite unchanged |
| v0.15 | 2026-11-09 | **Four human rulings CLOSED (docs only, no code, no PRD change):** OQ-S4-1 CLOSED: `updateWalletCreditFromBilling` needs idempotency key `billing-credit:{billingCycleId}`, following [REV F-07] (§6.9 bullet; S slice §3.5). OQ-S2-1 CLOSED: SUPER_ADMIN only, no Sales role (§3.2 diagram, §6.7.4, §8.2). OQ-S2-3 CLOSED (human ruling 2026-11-09): base is a real tier, never empty (§6.7.2). OQ-P1-9 CLOSED: P1-N3 is a P0 bug fix, ahead of PRD §9 P2; GOV-1 still applies (§4 row 0c, §10, §11.1). Full list: `trd/new-auth-flow/CHANGELOG-v0.15.md` |
| v0.14 | 2026-11-09 | **TRD-set consistency sweep (docs only, no ruling changed, no security finding closed):** foundation index row `muv_visitor_marker` TTL set from TBD to 90 days `expireAfterSeconds: 7776000` ([REV F-06]); foundation §8.3 subscription key TTL set from "proposed 5m" to 60 s ([REV F-13]). Consolidated and phase files were checked; only version and revision text changed here. Full list: `trd/new-auth-flow/CHANGELOG-v0.14.md` | PRD suite 2026-11-06, unchanged |
| v0.13 | 2026-11-09 | **Final PM batch of open questions CLOSED (human rulings 2026-11-09; docs only, no code).** Refresh lifetime corrected to **24h** (OQ-1/OQ-2, source `.env.example:38`): C-5 resolved, [REV F-20] key-retirement / legacy-revoke window and the login/refresh `expiresAt` target are now 24h, not 7d. OQ-12/OQ-16: mass re-login accepted AND P1 ships in its own release, separate from subscription gating (new §11.3 RI-6, interacts with RI-4). OQ-6/CF-5: subscription route stays `/settings/subscriptions/*` (code wins; PRD `/subscription` is a PRD defect, flagged for PM). OQ-21: pending-payment TTL 24h + sweep cron every 15 min, both config under `payment.*`. Confirmed-as-written and CLOSED: OQ-7, OQ-9, OQ-11, OQ-13, OQ-15, OQ-18 (30s), OQ-19 (≤15m FE claim), OQ-20, OQ-A1. Still OPEN: F-1/F-2/F-4 (vendor), OQ-R2/R3/R4, OQ-17 S5 residual. Full list: `trd/new-auth-flow/CHANGELOG-v0.13.md` | human rulings 2026-11-09 |
| v0.12 | 2026-11-09 | **Stale per-channel MUV wording purged (docs only, no ruling changed):** the MUV counter row in the §6.7.1a catalog table, the [REV F-17] invariant (§6.9.1), and the OQ-NEW-A13 row (§11.1) now state the v0.11 follow-up ruling: dedup is per PLATFORM, keyed by `platformId`, summed across platforms. Rule A (PM-locked 2026-11-06) is unchanged in substance; only the granularity key changed. Full list: `trd/new-auth-flow/CHANGELOG-v0.12.md` | PRD suite v0.10, unchanged |
| v0.11 | 2026-11-09 | **Five human rulings CLOSED (2026-11-09):** A-13 follow-up: MUV dedup is per PLATFORM (not per connected channel instance); key is `platformId` (ObjectId ref to `Platform` collection resolved from `channel.platform`); `channelId` replaced throughout §6.7.1b. Billing consequence: one person on two WhatsApp accounts of the same tenant counts ONCE (LOWERS billed MUV). OQ-NEW-A14 residual CLOSED: `totalDays` = full paid span (12-month → ~365 days), not calendar month of transaction date; `calculateProrata` must accept span as input — GAP marker added to §6.7.1c. OQ-S6-5 open detail CLOSED: voucher NEVER reduces the arrears line; arrears always paid in full; voucher caps base line at Rp 0 only. OQ-P7-4 CLOSED: owner changes member email → two-way confirmation (old + new address) applies. OQ-P7-5 CLOSED: members cannot change their own email; email change is owner-only. Updated: §6.7.1b, §6.7.1c GAP, §6.9.5, §6.10.2, §7.1 index, §8.3, §10, §11.1, §12.2 F-10. Status stays Draft, NOT frozen (GOV-1). Full list: `trd/new-auth-flow/CHANGELOG-v0.11.md` | PRD suite v0.10, unchanged |
| v0.10 | 2026-11-09 | **OQ-R1 CLOSED (human ruling 2026-11-09): RI-4 governs. No forced logout at rollout; existing sessions continue; the owner-only rule for `suspended` takes effect at the NEXT status change, not at rollout.** The RI-1 member clause "members of an existing `suspended` tenant are blocked from login NOW at rollout" is OVERRIDDEN by RI-4 (named explicitly in §11.3 RI-1). RI-1's owner-only rule and fresh-start rule (new subscription record, no proration or carry-over; [v0.16 note: carry-over = subscription time and benefits; unpaid invoices survive, §6.5.4]) still stand. Updated: §11.3 default bullets, RI-1, RI-4, OQ-R1 row, §6.5.4 scope note. P5 slice v0.8 and phases README aligned. OQ-R2, OQ-R3, OQ-R4 stay OPEN. No security finding (F-01..F-20) closed. Status stays Draft, NOT frozen (GOV-1). Docs only. Full list: `trd/new-auth-flow/CHANGELOG-v0.10.md` | PRD suite v0.10 (2026-11-06), unchanged |
| v0.9 | 2026-11-06 | LOCKED PM (2026-11-06): status `terminated` removed; `suspended` is the final state (no +30 step). Grace +14 (not +7); suspend at +14 from due date. Reactivation from suspended = fresh start: owner picks a package and a NEW subscription record is created (no proration or carry-over; [v0.16 note: carry-over = subscription time and benefits; unpaid invoices survive, §6.5.4]). Suspended = owner-only login, members force-logged-out (D-P5-1). Changed: §6.5.3 diagram and table, §6.5.4, FR-302 row, §8.2 RBAC row, OQ-8, OQ-22, OQ-22a, CF-3, CF-4, flowchart arrow (§5), new §11.3 Release impact / rollout (RI-1..RI-5, OQ-R1..R4, RC-1). Gate behaviour (fail-closed, 60 s cache, SUBSCRIPTION_REQUIRED) unchanged. Existing records: no change beyond §11.3. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.9.md` | PRD suite v0.10 (2026-11-06) |
| v0.8 | 2026-11-06 | Batch-2 PM answers synced (docs only, no code). CLOSED: OQ-P4-3 (same package = renewal; package change = upgrade via existing engine, no downgrade per v0.7), OQ-P4-4 (APIBayar timeout, SatuInbox TTL as safety net), OQ-P5-2 (grace banner copy "bayar dalam N hari"), OQ-P5-3 (gate cache 60 s + event refresh), OQ-P6-2 (manual KYB until a need), OQ-P6-4 (Superadmin/system UI, manual input), OQ-NEW-A2/A4 (confirmed as written), OQ-17 (remap + grandfather, ASSUMED tag removed), OQ-S6-5 (invoice order DECIDED, §6.9.5). P4-N2 row: B on vendor confirmation (OQ-P4-1); fallback P4-N3 decided. OQ-P4-1 vendor item, OQ-P8-1 stay OPEN. Full list: `trd/new-auth-flow/CHANGELOG-v0.8.md` |
| v0.7 | 2026-11-06 | **LOCKED PM: no downgrade package, upgrade only.** Removed: `downgrade_scheduled` from enum/state diagram/mapping (CF-3, §6.5.3); FR-308 row struck; A-10 references removed; R4-3 noted as removed; UC14 "Manual expire or downgrade" → "Manual expire"; OQ-NEW-3 (naming) closed as moot; "upgrade/downgrade" → "upgrade". Guard `LOWER_PACKAGE_NOT_ALLOWED` kept (any reduction rejected). OQ-NEW-A14 downgrade part CLOSED (mid-term cancel/upgrade stay OPEN per task scope). **OQ-22a CLOSED (PM FINAL 2026-11-06):** `suspended` at +14 from due date, `terminated` at +30 from due date; grace +7 (features active). §6.5.4, state diagram, OQ-22/OQ-22a rows updated. Sources: PRD-subscription-redesign v0.8, S3-lifecycle v0.5, 00-MASTER v0.8, P4 v0.4, design-spec-inapp v1.4, 00-index-subscription v0.6, test-plan v0.2. Full list: `trd/new-auth-flow/CHANGELOG-v0.6.md` | PRD suite 2026-11-06 |
| v0.5 | 2026-11-06 | OQ-NEW-A13 CLOSED, Rule A (PM 2026-11-06, LOCKED): MUV = distinct inbound sender per channel; dedup within one channel only; per-channel counts summed across channels; one person on N channels = N. Marker key gains `channelId`; `visitorHash` input is channel-scoped `sender.referenceId`; counter gains `perChannelCount` map; `visitorCount` = Σ per-channel counts. Changed: §6.7.1a MUV row, §6.7.1b, §6.9.1 F-17 note, §8.3, §10 FR-111/112/405 rows, §11.1 OQ-NEW-A13 (CLOSED), new A-13 follow-up row (channel granularity, OPEN), F-10 row, index table rows for muv collections. Source PRD refs: PRD-subscription-redesign v0.5, 00-index-subscription v0.5, 00-MASTER v0.4 (PM batch 2 closures of A-4/OQ-17, OQ-S6-5, OQ-NEW-A2/A4 are NOT reflected in this TRD revision; tracked as drift, see CHANGELOG-v0.5 §5). Still OPEN: OQ-NEW-A14, OQ-S6-5, OQ-NEW-A2/A4, OQ-P4-1, OQ-P8-1, OQ-17 and all others. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.5.md` |
| v0.4 | 2026-11-06 | PM decisions recorded: OQ-P3-5 LOCKED NO (invite requires ACTIVE subscription; P3-N7 Decided). OQ-P1-1 LOCKED idle 30 min / absolute 8 h (P1-N9 unblocked). OQ-NEW-BC CLOSED (flat Rp 100/msg). OQ-NEW-MUVQ CLOSED (Basic MUV quota 300 intended). Source PRD suite bumped (00-MASTER v0.2, 00-index v0.2, PRD-subscription-redesign v0.3, 00-index-subscription v0.3). Still OPEN: OQ-NEW-A13, OQ-NEW-A14, OQ-S6-5, OQ-NEW-A2/A4, OQ-P4-1, OQ-P8-1 and all others not listed. Security review v0.2 NOT approved; no finding closed by this revision. Status stays Draft, NOT frozen. Full change list: `trd/new-auth-flow/CHANGELOG-v0.4.md` | PRD suite 2026-11-06 |
| v0.6 | 2026-11-06 | OQ-NEW-A14 / A-14 CLOSED (PM 2026-11-06, LOCKED): cancel mid-term = no refund, no credit, access to end of paid period, no renewal; upgrade mid-term = prorata of remaining days of current period via existing `calculateProrata`, charge = price difference for remaining days. Replaced the 'do not implement mid-term' text in §6.7.1c; §6.9.4, §10 FR-115 row, §11.1 OQ-NEW-A14 row and §12.2 F-10 (A-14 part) updated. OQ-P7-3 CLOSED (PM 2026-11-06): owner changes own email and owner can change a member's email; member self-service = OQ-P7-5 undecided (§6.10.2, §11.1). Still OPEN: OQ-P8-1, OQ-P4-1 vendor item, A-13 channel-granularity follow-up, OQ-S6-5, OQ-NEW-A2/A4, OQ-17. No security finding closed. Full list: `trd/new-auth-flow/CHANGELOG-v0.6.md` | PRD suite 2026-11-06 (A-14 and OQ-P7-3 decisions) |

---

## 0. Summary for the reader

- Login/session core is solid (stateful Redis session, per-request revocation check). Two defects are confirmed in it: no refresh-token reuse detection, and a unit bug in the DB session `expiresAt`. The parent analysis's "logout every 24h" claim is **not supported by the code** (§2.1, correction C-1).
- Registration is a single 5-field owner register that creates no company. Company creation happens later in company-service on `COMPANY_REGISTERED`, which sets `WAITING_APPROVAL`. Email-first registration, `complete-registration`, and owner-ceiling RBAC do not exist.
- Subscription gating does not exist in any enforcement layer (proxy, JWT, API-key, WS). The existing expiry path deactivates the owner along with members. Package catalog (S1) and custom-per-company (S2) are net-new fields.
- The money path has a confirmed P0 double-credit on topup webhook replay (`wallet.service.ts:472-496` [UNVERIFIED (not re-checked)]). The webhook "security" is a static header compare with no HMAC (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]).
- **Scope blockers for the analyst (§12.2):** Lincah OAuth contract absent (P8 is BACKLOG per PM 2026-11-09); APIBayar inquiry endpoint ASSUMED absent (F-2); webhook HMAC deferred, static secret accepted for now (F-4, R-6); D-P2-1 (non-custom skips approval) is unsafe to ship before P5-N7 (never-subscribed gate). Ship-order coupling must be decided.

---

## 1. How this maps to the PRD (traceability summary)

| PRD cluster | IDs | TRD section | Phase (index §3.1 batch) |
|---|---|---|---|
| Login / session lifecycle | P1-N1..N11, R1-1..R1-6 | §6.1 | Batch 2 (login hardening) |
| Register email-first + non-custom self-serve | P2-N1..N11, R2-1..R2-5, D-P2-1 | §6.2 | Batch 1 (token flow) |
| Member invite + owner-ceiling RBAC | P3-N1..N8, R3-1..R3-6 | §6.3 | Batch 1 (anchor) |
| Subscribe / payment pending | P4-N1..N9, R4-1..R4-8 | §6.4, §6.9 (S4) | Batch 3 (billing) |
| Subscription gating | P5-N1..N12, R5-1..R5-5, D-P5-1 | §6.5 (+ §6.8 S3) | Batch 4 (gating, riskiest) |
| Custom mode / KYB | P6-N1..N9, R6-1..R6-8, D-P6-1..3 | §6.6 (+ §6.7 S2) | Batch 5 |
| Account recovery / email change | P7-N1..N4, R7-1..R7-4 | §6.7 | Batch 1 (with P2) |
| Register via Lincah | P8-N1..N10, R8-1..R8-5, D-P8-1..3 | §6.8 — **BACKLOG** (PM 2026-11-09, F-1) | After the Lincah contract is received |
| S1 package catalog | FR-101..118, FR-120 | §6.7 (FR-111..118 added v0.2, §6.7.1a) | Batch S2 |
| P4 v0.2 additions (channel activation, span-time, MUV disclosure) | P4-N10, P4-N11, P4-N12 (P4 v0.2 `:74-76`) | §6.4.7 (added v0.2) | Batch 3 (billing) |
| MUV counter and overage arrears | FR-111, FR-112, FR-405, FR-606 (ext), FR-608 (S1 v0.3 `:85-86`, S4 v0.2 `:39`, S6 v0.2 `:40-42`) | §6.7.1a, §6.9.1, §6.9.2 (added v0.2) | Batch S2 / P0 money-path counterpart |
| Add-on (member, channel-open, akun channel) and in-app add-on | FR-107 (existing), FR-113, FR-114, FR-118, FR-610 (S1 v0.3 `:87-89, 189-234`; S6 v0.2 `:44`) | §6.7.1a, §6.9.3, §6.11 (added v0.2) | Batch S2 |
| Span-time prepay (1/6/12) | FR-115, FR-609 (S1 v0.3 `:89`, S6 v0.2 `:43`) | §6.7.1a, §6.9.4 (added v0.2) | Batch S2 / money |
| S2 custom package | FR-201..207 | §6.7 | Batch S3 |
| S3 lifecycle | FR-301..308 | §6.5.3, §6.5.4 | Batch S3 |
| S4 money path | FR-401..404 | §6.4.1 | **P0, parallel-safe** |
| S5 migration | FR-501..506 | §7.4 | After S1+S2 |
| S6 billing contract | FR-601..607 | §6.9 | Last |
| Cross-cutting | NFR-001..004, EH-001..006, EC-001..005 | §5, §8, §6.x | — |

Every FR/P-N ID is mapped in §10 (acceptance traceability). Any ID not listed there is a gap to flag, not to drop.

---

## 2. Current-state architecture (verified)

### 2.1 Corrections to the parent analysis (C-series)

| ID | Parent claim | Verified finding | Evidence |
|---|---|---|---|
| **C-1** | Session truncated to 1 day on refresh, causing a logout every 24h (R-3, P1-N3 "bug nyata") | **Not supported as stated.** The gateway enforces the Redis session, and `updateSession` re-sets the Redis session TTL to `ONE_WEEK` on every refresh. The real defect is that the **DB `expiresAt` is computed with a seconds-based enum added to milliseconds**. See C-2. | `session.service.ts:83-93` [UNVERIFIED (not re-checked)] (update → delete+set cache), `session.service.ts:255` [UNVERIFIED (not re-checked)] (`CacheTTLEnum.ONE_WEEK`), `jwt.strategy.ts:64-73` [UNVERIFIED (not re-checked)] (gateway reads Redis, not `expiresAt`) ✔ |
| **C-2** | `expiresAt` = 7d at login, 1d at refresh (P1-N3) | **Unit bug confirmed and worse than described.** `CacheTTLEnum` (imported from `@omnichannel-satuinbox-be/cache`) is in **seconds** (`ONE_WEEK = 604800`, `ONE_DAY = 86400`). `cache.service.ts:84` [UNVERIFIED (not re-checked)] multiplies by 1000 for Redis, but `app.controller.ts` adds the raw value to `Date.now()` (milliseconds). Result: login sets `expiresAt` ≈ **now + 10 min** (604 800 ms); refresh sets ≈ **now + 86 s**. A second enum with the same names in `libs/common` is in **milliseconds** (`libs/common/src/lib/enums/index.ts:1080-1086` [UNVERIFIED (not re-checked)]), so the wrong one is easy to import. | `app.controller.ts:814` [UNVERIFIED (not re-checked)], `:923` ✔; `libs/cache/src/lib/enums/cache.enum.ts:32-33` [UNVERIFIED (not re-checked)] ✔; `cache.service.ts:84` [UNVERIFIED (not re-checked)] ✔; `libs/common/src/lib/enums/index.ts:1085-1086` [UNVERIFIED (not re-checked)] ✔ |
| **C-3** | Stale-"now" risk (not in parent) | `DATE_NOW` is a **module-load constant** (`new Date(Date.now())` evaluated once at import), used as "now" in `SessionRepository.findActiveOne` (`expiresAt: { $gt: DATE_NOW }`). After any process restart the filter compares against boot time, so sessions whose (wrong, short) `expiresAt` is older than boot are invisible. Callers: `updateOwnerSessionOnboardingStatus` (silently no-ops — `session.service.ts:113-115` [UNVERIFIED (not re-checked)]). Runtime impact requires confirmation in an environment (◐). | `session.repository.ts:27-30` [UNVERIFIED (not re-checked)] ✔; `base.constant.ts:103` [UNVERIFIED (not re-checked)] ✔; `session.service.ts:113-115` [UNVERIFIED (not re-checked)] ✔ |
| **C-4** | Topup double-credit at `wallet.service.ts:30-39` [UNVERIFIED (not re-checked)] (P0) | The bug is real but the citation is wrong. The guard and credit are inside `handleTopupWebhook` at `wallet.service.ts:459-510` [UNVERIFIED (not re-checked)]. The only short-circuit is `Cancelled` (`:472-477`). `Paid` credits unconditionally via `updateToken` (`:488-496` → `wallet.repository.ts:81-91` [UNVERIFIED (not re-checked)], `$inc` at `:88`). | ✔ |
| **C-5** | Refresh TTL (R1-2) | **RESOLVED (human ruling 2026-11-09, OQ-1/OQ-2 CLOSED): prod refresh lifetime is 24h.** `backend/.env.example:38` sets `JWT_REFRESH_EXPIRATION=24h`; the `'7d'` at `jwt-token.service.ts:48` is only the fallback used when the env var is absent, not the production value. Refresh JWTs expire after 24h, and that **is** the real daily re-login mechanism (no longer a hypothetical). See OQ-1/OQ-2. | `backend/.env.example:38` ✔; `jwt-token.service.ts:47-48` [UNVERIFIED (not re-checked)] |

### 2.2 Verified as-is by area

**Login / session (P1)**

| Step | Where | Status |
|---|---|---|
| Login route | `api-gateway/src/app/auth/auth.controller.ts:103-104` [UNVERIFIED (not re-checked)] (throttled 100/min) | ✔ |
| Account gate `lockUntil` / `isActive` / `emailVerified` | `auth-service/src/app/strategies/local.strategy.ts:222-233` [UNVERIFIED (not re-checked)] | ✔ |
| Lockout 5 attempts / 15 min | `auth-service/src/app/constants/base.constant.ts:13-15` [UNVERIFIED (not re-checked)] | ✔ (resolves analysis ✖) |
| Token pair (access 15m; refresh 24h in prod per `.env.example:38`, code fallback `'7d'`) | `auth-service/src/app/services/jwt-token.service.ts:47-48` [UNVERIFIED (not re-checked)], `backend/.env.example:38` ✔, payload `:78-100` | ✔ |
| Refresh validation: session exists + `isActive` only, **no comparison** with stored token | `auth-service/src/app/strategies/refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] | ✔ (P1-N1 confirmed) |
| Refresh stored **plaintext** | `auth-service/src/app/schemas/session.schema.ts:45` [UNVERIFIED (not re-checked)] (`refreshToken: string`) | ✔ (P1-N4 confirmed) |
| Session rotation on refresh | `app.controller.ts:909-926` [UNVERIFIED (not re-checked)] (`handleSessionUpdate`) | ✔ |
| Per-request revocation: Redis `SESSION:{sid}` + `USER:{sub}`; invalidation reason from `SESSION_INVALIDATED:{userId}` | `api-gateway/src/strategies/jwt.strategy.ts:57-90` [UNVERIFIED (not re-checked)], `:96-107` (pull-based) | ✔ |
| Session Redis TTL = `ONE_WEEK`, refreshed on every update | `session.service.ts:255` [UNVERIFIED (not re-checked)], `:92-93` | ✔ |
| Idle / absolute timeout | none (grep 0) | ✔ (P1-N9 missing) |
| Socket disconnect on invalidation | none; `disconnectSockets` 0 hits in `api-gateway/src` | ✔ (P1-N11 missing) |
| Gateway already has RMQ consumers (precedent for a new gateway event consumer) | `api-gateway/src/websocket/controllers/channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] (`@MessagePattern`) | ✔ |

**Registration (P2, P3, P8, company)**

| Step | Where | Status |
|---|---|---|
| Owner user register: **5-field** DTO (fullName, email, username, phone, password) | `api-gateway/src/app/auth/dtos/register.dto.ts:23-55` [UNVERIFIED (not re-checked)]; route `auth.controller.ts:138-139` [UNVERIFIED (not re-checked)] | P (re-verified by parent) |
| Register service: uniqueness → create user → create auth; **no company** | `auth-service/src/app/app.service.ts:153-158` [UNVERIFIED (not re-checked)] | ✔ |
| Email conflict returns a **distinguishable** error (enumeration oracle) | `auth-service/src/app/app.service.ts:514-540` [UNVERIFIED (not re-checked)] (`GrpcConflictException` on email, `ERROR_CODES.EXISTING_USER`) | ✔ (P2-N3 confirmed) |
| Email verify + token TTL 48h | `auth.controller.ts:167` [UNVERIFIED (not re-checked)]; `app.service.ts:172-178` [UNVERIFIED (not re-checked)]; `base.constant.ts:10` [UNVERIFIED (not re-checked)] | P |
| Company creation via gateway | `api-gateway/src/app/company/company.controller.ts:80` [UNVERIFIED (not re-checked)] (`@Post('register')`) → company-service `RegisterCompany` (`proto/company.proto:8` [UNVERIFIED (not re-checked)]) | ✔ |
| Company-service emits `COMPANY_REGISTERED` to people + auth | `company-service/src/app/services/company.service.ts:400-406` [UNVERIFIED (not re-checked)] | ✔ |
| Auth handler sets owner **`WAITING_APPROVAL`** in auth and session | `auth-service/src/app/app.controller.ts:493-511` [UNVERIFIED (not re-checked)] (`:504-511`) | ✔ (P2-N9 conflict confirmed) |
| Manual approve/reject | `proto/company.proto:11-12` [UNVERIFIED (not re-checked)] (`ApproveCompany`, `RejectCompany`) | ✔ |
| Onboarding enum `ONBOARDING / WAITING_APPROVAL / APPROVED / REJECTED` | `libs/common/src/lib/enums/index.ts:531-536` [UNVERIFIED (not re-checked)] | P |
| FE onboarding gate: `ONBOARDING` (`:19`) and `WAITING_APPROVAL` (`:40`) branches only; **no REJECTED / APPROVED** → blank page | `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx:19 [UNVERIFIED (not re-checked)],40` | ✔ (P6-N9 / AUTH-02 confirmed) |
| FE proxy onboarding redirect | `frontend/apps/omnichannel/proxy.ts` (`handleOnboardingRedirect`, parent cites `:394-416`; firstRedirect `:458-486`) | P |
| Register throttle 100/min; inline comment says "5 attempts per minute" (misleading) | `auth.controller.ts:139` [UNVERIFIED (not re-checked)]; `base.constant.ts:44-45` [UNVERIFIED (not re-checked)] | ✔ (R-12) |
| `businessCategory` | 0 hits in backend + frontend | P (parent grep) |
| Lincah | Only a shipping-vendor integration exists (`ticket-service/.../lincah.adapter.ts`, `libs/common/.../shipping.config.ts`); no OAuth IdP | P (parent grep) |
| Member invite handler: **no ceiling check** | `people-service/src/app/controllers/member.controller.ts:172-176` [UNVERIFIED (not re-checked)] → `member.service.ts` `inviteMember`; `proto/people.proto` | ✔ (P3-N1 missing). Gateway route `member.controller.ts:194` [UNVERIFIED (not re-checked)] and `updateRoles :261`: ✖ not re-read |
| Owner-ceiling logic anywhere | 0 hits (`ceiling|isSubset|subset`) | P (parent grep) |
| Role controller exposes only `@Get` (no `updatePermissions`) | `api-gateway/src/app/role/role.controller.ts:39` [UNVERIFIED (not re-checked)] | P |

**Subscription / billing (P4, P5, S1–S6)**

| Item | Where | Status |
|---|---|---|
| Subscription status enum: `ACTIVE, INACTIVE, CANCELLED, EXPIRED, PENDING, SCHEDULED` | `payment-service/src/app/constants/subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | ✔ (S3 requires 7 states, `downgrade_scheduled` removed 2026-11-06 — conflict, §12.3) |
| `PackagePricing`: `name, basePrice, rulePrice[], pricingTiers[], isActive, isCustom`; **no `companyId`, no `features[]`** | `payment-service/src/app/schemas/package-pricing.schema.ts:73` [UNVERIFIED (not re-checked)] (`isCustom`); grep `companyId`/`features` 0 | ✔ (S1/S2 GAP confirmed) |
| Basic/Pro/Business seed | not found | ✔ |
| Payment log created `Pending` with no duplicate-cycle guard | `payment-service/src/app/services/payment.service.ts:520-525` [UNVERIFIED (not re-checked)] | ◐ (P4-N4) |
| Pending expiry cron | `@Cron` in payment-service: 0 hits | ✔ (P4-N3 missing) |
| Topup `referenceId` unique | `payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)] (`unique: true`) | ✔ |
| Topup double-credit | `wallet.service.ts:459-510` [UNVERIFIED (not re-checked)] (see C-4) | ✔ **P0** |
| Atomic wallet deduct (balance guard already present) | `wallet.repository.ts:104-121` (`$expr: { $gte: ['$token', amount] }`), re-read in v0.3 | ✔ (partial mitigation of F-01 for wallet deduct; direct deduct only). Broadcast reserve-then-deduct: ✖ not in code, contract in §6.4.2 [REV F-16] |
| Webhook auth: static header value compare, no HMAC, no timestamp | `api-gateway/src/guards/webhook-payment.guard.ts:17-30`; plain `!==` compare at `:28` (re-read in v0.3); route `api-gateway/src/app/payment/payment-webhook.controller.ts:21-22` [UNVERIFIED (not re-checked)] | ✔ (F-12 confirmed). Not constant-time: [REV F-08] |
| Expiry chain: processor → people `deactivateOrganizationMembers` → emits `SUBSCRIPTION_EXPIRED` per user | `people-service/src/app/services/member.service.ts:1378-1410` [UNVERIFIED (not re-checked)] (bulk `:1395`, emit `:1405`); `people-service/src/app/repositories/member.repository.ts:674-676` [UNVERIFIED (not re-checked)] (`isActive:false`) | ✔ |
| **Owner excluded?** No. Function body has no owner exclusion | `member.service.ts:1378-1420` [UNVERIFIED (not re-checked)] | ✔ (P5-N3 conflict) |
| Auth handler deactivates **every** listed user | `auth-service/src/app/app.controller.ts:696-716` [UNVERIFIED (not re-checked)] (`:704` `deactivateAuthByUserId`, `:714` reason) | ✔ |
| `reactivateOrganizationMembers` | 0 hits in backend | ✔ (P5-N5 missing) |
| Manual expire (SuperAdmin) | `api-gateway/src/app/payment/payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] (`@RequireRoles(SUPER_ADMIN)`); `proto/payment.proto:35` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription RPCs present | `proto/payment.proto:32` [UNVERIFIED (not re-checked)] (`CreateSubscription`), `:34` (`CancelSubscription`), `:36` (`GetSubscriptionPackage`), `:37` (`CalculateSubscriptionProrate`) | ✔ |
| Superadmin create/assign custom package | none (`template-pricing` is WhatsApp template rate card) | P (parent) |
| Frontend subscription routes | `frontend/apps/omnichannel/app/[locale]/(main)/settings/subscriptions/*` (no top-level `/subscription`) | P |
| API-key guard: validates token only, no subscription/company status | `api-gateway/src/guards/api-key.guard.ts:83-106` (re-read in v0.3: cache hit returns at `:88-91`, `validateApiToken` at `:93-98`) | ✔ (P5-N8 missing). **[REV F-01, CRITICAL] BUG in design:** the cache-hit branch at `:88-91` returns before `validateApiToken`, so the subscription check must run on the cache-hit branch too. See §6.5.1. |
| WS guard: no subscription check (grep 0) | `api-gateway/src/guards/ws-auth.guard.ts` | ✔ (P5-N9 missing) |
| JWT payload has no subscription claim | `jwt-token.service.ts:78-100` [UNVERIFIED (not re-checked)] | P (parent) |
| Gating in `proxy.ts` | none (no subscription handler) | P |

**Account recovery (P7)**

| Item | Where | Status |
|---|---|---|
| Reset-password flow (send / validate / reset) | `auth.controller.ts:385 [UNVERIFIED (not re-checked)],416,447` | P |
| Reset expiry 30 min | `base.constant.ts:9` [UNVERIFIED (not re-checked)] | P (correct; do not change) |
| Resend verification **without** `@Throttle` | `auth.controller.ts:483-486` [UNVERIFIED (not re-checked)] | P (re-checked around `:476-486`) |
| Email change | not implemented (0 hits) | ✔ |

**Proto inventory (current)**

- `proto/auth.proto:12-39` [UNVERIFIED (not re-checked)]: `Login, Logout, RefreshToken, ValidateToken, Register, ValidateEmailToken, ValidateMemberOnboarding, GetUserInfo, CreateMemberAuthRecord, ChangePassword, revokeInvitedUser, GenerateApiKey, GetApiKey, GetApiKeyByLicenseKey, ValidateApiToken, ValidateResetToken, SendLinkResetPassword, ResetPassword, SendEmailRegister, GenerateMemberPassword, ResendMemberAuthToken, ActivateUser, DeactivateUser, GetUserIdsByAuthStatus, GetAuthStatusByUserIds, GetRoles, GetRolesById, UpdateRolePermissions`. **No** session list / terminate, no `CompleteRegistration`, no email change.
- `proto/people.proto:107-122` [UNVERIFIED (not re-checked)]: member RPCs incl. `UpdateRoleMember:112`, `InviteMember:115`, `DeactivateOrganizationMembers:122`. **No** `ReactivateOrganizationMembers`.
- `proto/company.proto:8-16` [UNVERIFIED (not re-checked)]: `RegisterCompany, GetCompany, ListCompanies, ApproveCompany, RejectCompany, ValidateWebhookUrl, UpdateWebhookStatus, UpdateCsatConfig, GetCsatConfig`. **No** KYB unlock / feature flags.
- `proto/payment.proto` (29 RPCs): `WebhookPaymentBill:29`, `RequestPaymentBill:28`, `TopupWallet:46`, `ValidateVoucher:62`, and the subscription RPCs above. **No** custom-package create/assign, no pending reconcile.

---

## 3. Target architecture

### 3.1 Component view

```mermaid
flowchart LR
    subgraph FE[frontend omnichannel]
        PX[proxy.ts gate: onboarding plus subscription]
        RG[D1 to D3 register screens]
        SB[subscription and manage-package pages]
    end
    subgraph GW[api-gateway HTTP only]
        AG[AuthController and CompanyController]
        JWT[JwtStrategy: Redis SESSION and USER and SUBSCRIPTION]
        AK[ApiKeyGuard plus subscription check]
        WS[WsAuthGuard plus subscription check]
        WSC[WS invalidation consumer over RMQ]
        WHG[WebhookPaymentGuard to HMAC]
    end
    subgraph AUTH[auth-service gRPC plus RMQ]
        AS[Auth, Session, Register, Refresh, ReuseDetect]
        ASub[SUBSCRIPTION_EXPIRED and ACTIVATED consumers]
    end
    subgraph COMP[company-service]
        CS[RegisterCompany, Approve, KYB unlock]
    end
    subgraph PEO[people-service]
        PS[Member invite with ceiling, reconcile, reactivate]
    end
    subgraph PAY[payment-service]
        PY[Subscription state machine, dunning, pending expiry]
        PK[Package catalog and Custom snapshot]
        WL[Wallet topup idempotent, deduct atomic]
    end
    subgraph BRD[broadcast-service]
        BC[Reserve-then-deduct, unverified]
    end
    subgraph EXT[external]
        APB[APIBayar widget and webhook]
        LIN[Lincah OAuth IdP, contract missing]
    end
    RG --> AG
    PX --> AG
    AG --> AS
    AG --> CS
    AG --> PY
    AG --> PS
    JWT --> AS
    AK --> AS
    AK --> PY
    WSC -.consume.-> AS
    AS -.emit.-> ASub
    PY -.emit SUBSCRIPTION_EXPIRED.-> PS
    PY -.emit SUBSCRIPTION_EXPIRED.-> AS
    PS -.emit.-> AS
    APB -->|webhook| WHG --> PY
    WL --> PY
    BC -.deduct.-> WL
    AG -.optional.-> LIN
```

Rules respected: `api-gateway` stays HTTP-only (gRPC client + RMQ *consumer* only for WS fan-out, matching the existing `channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] precedent). No cross-DB reads; subscription state reaches auth/gateway by event + cache. Every tenant query scopes by `companyId` (+ `organizationId`).

### 3.2 Use case view

```mermaid
flowchart TB
    Anon([Anonymous visitor])
    Owner([Owner / company admin])
    Member([Invited member])
    SA([SuperAdmin])
    Ops([Finance / CS])
    Anon --> UC1[Register with email]
    Anon --> UC2[Register via Lincah - BACKLOG]
    Anon --> UC3[Login]
    Anon --> UC4[Reset password]
    Owner --> UC3
    Owner --> UC5[Complete registration: username, password, company, business category]
    Owner --> UC6[Pick package and pay via APIBayar widget]
    Owner --> UC7[Cancel subscription]
    Owner --> UC8[Manage sessions and logout all]
    Owner --> UC9[Invite member with ceiling]
    Owner --> UC10[Change email with two-way confirm]
    Owner --> UC11[Request Custom mode]
    Member --> UC3
    Member --> UC12[Validate invite and set fullName, password]
    SA --> UC13[Provision Custom package per company]
    SA --> UC14[Manual expire]
    Ops --> UC15[Approve or reject KYB, toggle kybUnlocked]
```

### 3.3 Activity view: login and gating

```mermaid
flowchart TD
    A[Login success] --> B{Company subscription state}
    B -->|never subscribed| C[Owner: force /subscription, copy: no package yet]
    B -->|ACTIVE and more than 10d left| D[App normal]
    B -->|ACTIVE and 10d or less left| E[App normal plus banner H-10]
    B -->|past_due or grace in progress| F[App normal, dunning reminders]
    B -->|suspended or expired post-grace| G{Is company owner?}
    G -->|yes| H[Login allowed: all routes except /subscription blocked]
    G -->|no| I[Force-logout, login blocked until reactivated]
    H --> J[Owner pays: ACTIVE event, reactivate members]
    C --> J
    I -.new subscription activated, fresh start: new record, unpaid invoices survive §6.5.4.-> K[Auto reactivate member auth and member, SUBSCRIPTION_EXPIRED rows only]
    J --> K
```

---

## 4. Phasing overview

Sequence follows PRD index §3.1 and the bug-fix track §3.2. Items marked **P0** ship first and do not wait for the brief.

| Order | Track | Items | Notes |
|---|---|---|---|
| 0a | Bug-fix P0 (money) | S4 FR-402 = P4-N1 topup idempotency | Parallel-safe. §6.4.1 |
| 0b | Bug-fix P0 (UI) | P6-N9 REJECTED / APPROVED screen | Frontend only. §6.6.3 |
| 0c | Bug-fix P0 (P1-N3, OQ-P1-9 CLOSED 2026-11-09); Bug-fix P1 (P7-N3) | P1-N3 unit fix in `expiresAt` (C-2, C-3); P7-N3 throttle resend. Priority sets order only; GOV-1 still applies | §6.1.2, §6.7 |
| 0d | Bug-fix P1 | X7 email normalization (forward-fix only; migration in §7.2) | §6.2.4 |
| 1 | Auth token flow | P3 (ceiling) → P2 (email-first + complete-registration) → P7 (email change) | Anchor P3. P2-N9 (skip approval) **gated by F-5** |
| 2 | Login hardening | P1-N1 reuse, P1-N4 hashing, P1-N6 session mgmt, P1-N11 socket disconnect (shared with P5-N10) | One socket implementation (OQ-9) |
| 3 | Billing | P4-N2..N8, S4 FR-401/403/404, S1 seed | After AUTH-12 fix (0a) and X6 naming (locked) |
| 4 | Gating | P5-N1..N12 + S3 state machine | Riskiest. Must land with or before P2-N9 for non-custom |
| 5 | Custom | P6-N1..N8 + S2 | After P4 and P5 are live |
| 6 | Migration | S5 FR-501..506 | After S1 and S2 are ready; dry-run and reversible |
| 7 | Contract fixes | S6 FR-601..607 | Last |
| — | Lincah | P8 | BACKLOG (PM 2026-11-09). Re-activate only when the Lincah contract is received (F-1) |

---

## 5. Cross-cutting decisions (proposed for engineering lead sign-off)

| ID | Decision | Rationale |
|---|---|---|
| **X-D1** | Fix the `expiresAt` unit by computing `new Date(Date.now() + ttlSeconds * 1000)` with the **cache** enum, and set `expiresAt` from `new Date()` per call. Remove the `libs/common` ms duplicate from auth-service imports. | C-2, C-3 |
| **X-D2** | Subscription state is stored in the **Redis session** (`SESSION:{sid}`) as well as the JWT claim. Gateway enforcement reads the session cache (already read per request in `jwt.strategy.ts:64` [UNVERIFIED (not re-checked)]), so enforcement is not stale for up to the 15m access TTL. The JWT claim is for FE `proxy.ts` only. | Avoids the 15m staleness of a pure JWT claim (§12.3 risk R-JWT). Zero extra DB hits (NFR-001) |
| **X-D3** | Events on RabbitMQ are the only cross-service state propagation. Names: reuse `subscription.activated`, `subscription.expired`, `user.deactivated` (`libs/common/src/lib/enums/index.ts:279` [UNVERIFIED (not re-checked)], `:247-251`). New: `session.terminated` (remote-terminate, P1-N6), `subscription.reactivated` (members, P5-N5), `registration.completed` (P2-N1), `email.change.confirmed` (P7-N1). Every consumer is **idempotent** (P1-N8): dedup key = event `id` + `aggregateId`. | Single propagation model |
| **X-D4** | Socket invalidation consumer lives in `api-gateway/src/websocket/controllers/` (new `session-invalidation.controller.ts`, `@MessagePattern`). It joins events `user.deactivated`, `subscription.expired`, `session.terminated`, and force-logout, and calls `server.in(PREFIX_USER+userId).disconnectSockets(true)`. One implementation for P1-N11 and P5-N10. | Matches existing precedent (`channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)]). Socket room already exists (`auth.service.ts:172` [UNVERIFIED (not re-checked)], parent-verified) |
| **X-D5** | Refresh-token storage: store `refreshTokenHash = HMAC-SHA256(serverSecret, token)` (not bare SHA-256). Rationale: refresh tokens are high-entropy, so unsalted SHA-256 is acceptable, but a keyed HMAC prevents offline verification by a DB-only attacker. Migration per §7.3 (forced re-login, OQ-16). | P1-N4; R-6 |
| **X-D6** | Refresh reuse detection: compare `sha256/HMAC(incoming)` with `session.refreshTokenHash` before rotation. Mismatch on an active session → revoke all sessions of the user, reason `REFRESH_REUSE`, emit `session.terminated`. Concurrent legitimate refresh (multi-tab) needs a **grace window** (previous hash kept for N seconds). Window size **N = 30 s** (OQ-18 CLOSED, human ruling 2026-11-09). | P1-N1 |
| **X-D7** | Entitlement resolver (S1 FR-120 / S2 / S6 FR-603): `entitlement(plan) ∩ ownerCeiling ∩ role`, evaluated in one shared module, consumed by payment, channel, and api-gateway. Lives in `libs/common` as a pure function over a `features` map. | PRD index §4: build once, not three times |
| **X-D8** | Owner identity is `company.owner.userId` (`company.schema.ts:21-53` [UNVERIFIED (not re-checked)]). Never identify the owner by role code (owner member role is ADMIN, not OWNER). | D-P5-1 mechanics (P5 §12.5) |
| **X-D9** | Error model: typed `Grpc*Exception` with stable `internalCode` in each service's `constants/`. New codes listed in §6.x per phase. HTTP mapping done by gateway filter. | backend-conventions.md |
| **X-D10** | Anti-enumeration: all email-accepting public endpoints return the same response shape and timing bucket, regardless of existence (P2-N3). Existing-account signal goes by email, not in the response. | P2-N3 |
| **X-D11** | Rate limits are declared per route with explicit `@Throttle` (no inline misleading comments). Values per PRD: register and resend 1/60s and 5/h per email, plus 5 to 10 per minute per IP. | P2-N4, P7-N3, R-11, R-12 |

---

## 6. Detailed design by surface

### 6.1 P1 — Login / session lifecycle

#### 6.1.1 Components and files

| Change | File | Notes |
|---|---|---|
| Fix `expiresAt` unit (X-D1) | `backend/apps/auth-service/src/app/app.controller.ts:814` [UNVERIFIED (not re-checked)], `:923` | Also `:909-926` `handleSessionUpdate` |
| Keep Redis TTL as is | `session.service.ts:255` [UNVERIFIED (not re-checked)] | Already correct |
| Replace `DATE_NOW` usage | `backend/apps/auth-service/src/app/repositories/session.repository.ts:27-30` [UNVERIFIED (not re-checked)] | Use a `new Date()` per call. Do not import the module constant for "now" |
| Hash refresh (X-D5) | `session.schema.ts:45` [UNVERIFIED (not re-checked)] → `refreshTokenHash`; `jwt-token.service.ts` | Migration §7.3 |
| Reuse detection (X-D6) | `refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] (add compare before the active check) | Reuse → `revokeAllUserSessions` |
| Session list / terminate / logout-all | new `auth.proto` RPCs (below); gateway routes under `auth.controller.ts` | Self-service, no new permission |
| Socket consumer (X-D4) | `api-gateway/src/websocket/controllers/session-invalidation.controller.ts` (new) | Shared with P5 |
| Idle / absolute timeout (P1-N9) | `session.service.ts`, `jwt.strategy.ts` | **Decided** (OQ-P1-1, PM 2026-11-06): idle 30 m / absolute 8 h |
| Lockout DoS mitigation (P1-N10) | `local.strategy.ts:222-233` [UNVERIFIED (not re-checked)], `base.constant.ts:13-15` [UNVERIFIED (not re-checked)] | CAPTCHA hook is P2-N10 pattern; forgot-password must stay usable while locked |

**Logout scope (OQ-P1-2 CLOSED, PM ruling 2026-11-09).** A plain `Logout` ends **this device's session only**, identified by the `sessionId` in the access token. `LogoutRequest` (`backend/proto/auth.proto:135-137`) carries only `userId` today and must gain `string sessionId` (proto-first, then `npm run generate-proto-types`). The gateway `validate()` does not return `sessionId` (`apps/api-gateway/src/strategies/jwt.strategy.ts:85-90`), so the logout route (`auth.controller.ts:348-353`) must read it from the token and pass it explicitly. The as-built all-sessions delete (`apps/auth-service/src/app/app.controller.ts:175-177`, `deleteAllSessionsByUserId`) is replaced for plain logout. `LogoutAllSessions` is the explicit 'log out everywhere' action. Logout-all and remote terminate ship in the P1 release (BE-P1-d / FE-P1-b; RI-6). Security impact and release note: CHANGELOG-v0.18 §3.

#### 6.1.2 Proto (proposed)

```proto
// proto/auth.proto (additions, proto-first; then npm run generate-proto-types)
rpc ListSessions(ListSessionsRequest) returns (ListSessionsResponse);
rpc TerminateSession(TerminateSessionRequest) returns (common.Success);   // remote-terminate, socket disconnect via event
rpc LogoutAllSessions(LogoutAllSessionsRequest) returns (common.Success);
```

Session list fields: `sessionId, deviceInfo, location, lastActivity, isCurrent`. Device fields are PRD-cited as existing on `session.schema`. ◐ Not verified field-by-field; confirm before implementation.

#### 6.1.3 Data

- `session.refreshTokenHash` (new, indexed, unique per active session) replaces `refreshToken` after migration.
- `session.expiresAt`: stored value = `now + ttlSeconds*1000`. Existing docs keep wrong values until they expire; the Mongo TTL (`session.schema.ts:109-115` [UNVERIFIED (not re-checked)], `expireAfterSeconds: 2592000`) cleans them.

#### 6.1.4 State machine (session)

```mermaid
stateDiagram-v2
    [*] --> Anonymous
    Anonymous --> Authenticated: login OK, isActive and emailVerified and not locked
    Anonymous --> Locked: 5 failed attempts, 15 min lock
    Locked --> Anonymous: lock elapsed
    Authenticated --> Refreshing: access token expired
    Refreshing --> Authenticated: refresh valid and hash matches
    Refreshing --> Anonymous: refresh invalid or session inactive
    Refreshing --> RevokedAll: hash mismatch on active session, reuse detected
    RevokedAll --> Anonymous: all sessions terminated, reason REFRESH_REUSE
    Authenticated --> Anonymous: logout this device
    Authenticated --> Anonymous: logout all (explicit), or force logout with reason
    Authenticated --> Deactivated: self deactivate, isActive false, login blocked
    Deactivated --> Authenticated: reactivated by user or admin
```

#### 6.1.5 Sequence: refresh with reuse detection and socket teardown

```mermaid
sequenceDiagram
    participant FE as Frontend
    participant GW as api-gateway
    participant AS as auth-service
    participant R as Redis
    participant MQ as RabbitMQ
    participant WS as WS gateway consumer
    FE->>GW: POST refresh-token with refresh JWT
    GW->>AS: RefreshToken gRPC
    AS->>AS: verify JWT and load session
    alt hash matches active session
        AS->>AS: rotate pair, store new hash, expiresAt now plus 24h
        AS->>R: set SESSION with ONE_WEEK seconds
        AS-->>GW: new token pair
    else hash mismatch on active session
        AS->>AS: deactivate all user sessions reason REFRESH_REUSE
        AS->>R: delete SESSION keys, set SESSION_INVALIDATED
        AS->>MQ: emit session.terminated
        MQ->>WS: consume
        WS->>WS: disconnectSockets on user room
        AS-->>GW: 401 SESSION_EXPIRED
    end
```

#### 6.1.6 Protected behavior (must not break)

R1-1 (stateful revocable session), R1-3 (5 attempts / 15 min), R1-4 (login gate), R1-5 (reason enum toast), R1-6 (`USER_DEACTIVATED` propagation). Regression tests in §9.1.

### 6.2 P2 — Register email-first + non-custom self-serve (D-P2-1)

#### 6.2.1 Flow and states

```mermaid
stateDiagram-v2
    [*] --> Requested: POST register email, always generic response
    Requested --> PendingVerified: link clicked, token bound to pending identity
    Requested --> Expired: TTL 48h elapsed
    PendingVerified --> CredentialsSet: POST complete-registration username, password, company, businessCategory
    CredentialsSet --> Approved: non-custom, D-P2-1 skip approval
    CredentialsSet --> WaitingApproval: custom, KYB path
    WaitingApproval --> Approved: admin approve
    WaitingApproval --> Rejected: admin reject
    Rejected --> WaitingApproval: resubmit KYB
    Expired --> [*]
    Approved --> [*]
```

#### 6.2.2 API contracts (gateway HTTP)

| Method and path | Auth | Request | Response | Errors |
|---|---|---|---|---|
| `POST /auth/register` (**breaking**: email only) | Public, throttled, captcha hook | `{ email }` | `202` generic `{ message }` (X-D10) | `400` invalid email; `429` |
| `POST /auth/send-email-verification` | Public, **new** throttle 1/60s, 5/h per email | `{ email }` | `202` generic | `429` |
| `GET /auth/validate-email?token=` | Public | token | `{ valid, expiresAt }` (no auto-login, P2-N11) | `410` expired, `404` unknown |
| `POST /auth/complete-registration` | Public with single-use token | `{ token, username, password, companyName, businessCategory, businessCategoryOther? }` | `201 { userId, companyId, onboardingStatus }` | `400` weak password; `409 EXISTING_USER`; `410` token expired; `422 BUSINESS_CATEGORY_OTHER_REQUIRED` |

Proto (proposed):

```proto
// proto/auth.proto
rpc StartEmailRegistration(StartEmailRegistrationRequest) returns (common.Success);
rpc CompleteRegistration(CompleteRegistrationRequest) returns (CompleteRegistrationResponse);
```

Orchestration (OQ-20 **CLOSED 2026-11-09**): `complete-registration` needs auth-service (user + credentials) and company-service (`RegisterCompany`, `proto/company.proto:8` [UNVERIFIED (not re-checked)]). **The gateway orchestrates** the two gRPC calls, idempotent by `pendingIdentityId`. (Alternative — auth-service calls company-service directly — rejected.)

#### 6.2.3 Data

- `auth.registrationSource: 'EMAIL' | 'LINCAH'` (new; P8 uses `LINCAH`).
- `auth.expiry` (existing TTL, `auth.schema.ts:144-149` [UNVERIFIED (not re-checked)]) is reused as the pending TTL (R2-4). Surface restriction: pending identity has no login (`local.strategy.ts:227` [UNVERIFIED (not re-checked)] already rejects `!isActive`; add `!emailVerified` path is already there).
- `company.businessCategory` (enum of 18 + `OTHER`), `company.businessCategoryOther` (conditional). Enum values: the PRD's 18 + `OTHER` (OQ-13 CLOSED 2026-11-09).
- Verification token: single use, 48h (`base.constant.ts:10` [UNVERIFIED (not re-checked)]), bound to `{pendingIdentityId, email}` (P2-N6). Store `hash(token)`, not plaintext.
- Business licence / identification fields remain optional (`register-company.dto.ts:13-60` [UNVERIFIED (not re-checked)]), so D-P2-1 does not drop required legal data (PRD §2.3 rationale verified).

#### 6.2.4 Email normalization (X7 forward fix)

- DTO: `@Transform(({value}) => value?.trim().toLowerCase())` on `RegisterDto.email` and `RegisterMemberDto.email`.
- Schema: `auth.email` normalized in `auth.repository.ts` writes and `findByEmail`. Migration in §7.2.
- Unique index: case-insensitive via collation `{ locale: 'en', strength: 2 }` on the email unique index (applied only after §7.2 step 4).

#### 6.2.5 Sequence: email-first to active (non-custom)

```mermaid
sequenceDiagram
    participant U as Owner browser
    participant GW as api-gateway
    participant AS as auth-service
    participant CS as company-service
    participant PS as people-service
    participant PY as payment-service
    U->>GW: POST register with email
    GW->>AS: StartEmailRegistration
    AS->>AS: upsert pending identity, token hash, TTL 48h
    AS-->>GW: success always
    GW-->>U: 202 generic
    U->>GW: GET validate-email with token
    GW->>AS: ValidateEmailToken
    AS-->>GW: valid, pendingIdentityId
    U->>GW: POST complete-registration
    GW->>AS: CompleteRegistration credentials
    AS->>AS: create user and auth, emailVerified, status pending
    GW->>CS: RegisterCompany ownerUserId, businessCategory
    CS->>CS: create company, owner, org
    CS-->>PS: COMPANY_REGISTERED
    CS-->>AS: COMPANY_REGISTERED
    alt non-custom
        AS->>AS: set onboarding APPROVED on auth and session
    else custom
        AS->>AS: set WAITING_APPROVAL
    end
    GW-->>U: 201, redirect to /subscription (P5-N7 gate)
```

Compensation: if `RegisterCompany` fails after credentials are created, the pending identity is marked `FAILED` and the user may retry `complete-registration` with the same token until TTL (idempotent on `pendingIdentityId`).

#### 6.2.6 Protected behavior

R2-1 (bcrypt 12, `security.constants.ts:25` [UNVERIFIED (not re-checked)]), R2-2 (StrongPasswordValidator), R2-3 (48h), R2-4 (pending TTL cleanup), R2-5 (custom approval gate stays). Regression §9.2.

### 6.3 P3 — Member invite + owner-ceiling RBAC

#### 6.3.1 Rule

`permission(member) ⊆ permission(owner)`, ceiling at **role level** (PRD P3 §2.3). Owner permission = permission set of the role held by `company.owner.userId`'s member row (owner member role code is ADMIN, X-D8). SUPER_ADMIN bypasses (OQ-7 CLOSED 2026-11-09).

#### 6.3.2 Components

| Change | File | Notes |
|---|---|---|
| Guard on invite | `people-service/src/app/services/member.service.ts` `inviteMember` (controller `member.controller.ts:172-176` [UNVERIFIED (not re-checked)]) | Service-level check (not controller) per backend-architecture |
| Guard on role update | `member.controller.ts:261` [UNVERIFIED (not re-checked)] (PRD cite) / `UpdateRoleMember` `proto/people.proto:112` [UNVERIFIED (not re-checked)] | ✖ gateway line not re-read |
| Ceiling cache | Redis key `OWNER_CEILING:{companyId}` (TTL 1h), invalidated on `ROLE_CHANGED` | NFR-001 zero perf |
| Reconcile on owner permission drop (P3-N3) | consumer in people-service on `role.permission.changed` (new event) | Async; strip out-of-ceiling members; re-sync `member.RoleInfo.permission` + `lastSyncedAt` (`member.schema.ts:117-144` [UNVERIFIED (not re-checked)]); emit `ROLE_CHANGED` to auth |

Proto (proposed):

```proto
// proto/people.proto
rpc GetOwnerCeiling(GetOwnerCeilingRequest) returns (OwnerCeilingResponse); // internal, for FE dropdown P3-N5
rpc ReactivateOrganizationMembers(ReactivateOrganizationMembersRequest) returns (common.Success); // P5-N5
```

Error codes: `OWNER_CEILING_EXCEEDED` (`403`), `ROLE_NOT_ASSIGNABLE`.

#### 6.3.3 Sequence: invite under ceiling

```mermaid
sequenceDiagram
    participant A as Owner or Admin UI
    participant GW as api-gateway
    participant PS as people-service
    participant AS as auth-service
    A->>GW: POST member invite emails, role, shift
    GW->>PS: InviteMember
    PS->>PS: load company owner, owner role permission
    PS->>PS: check role.permission subset of owner permission
    alt exceeds ceiling
        PS-->>GW: 403 OWNER_CEILING_EXCEEDED
    else within ceiling
        PS->>PS: create pending member
        PS->>AS: CreateMemberAuthRecord, email link
        PS-->>GW: 201
    end
```

#### 6.3.4 Member gating

Member follows tenant subscription state (P3-N7): member is blocked when the owner is blocked (§6.5). Decided (OQ-P3-5, PM 2026-11-06): a never-subscribed tenant may NOT invite members; invite requires an ACTIVE subscription (§11).

### 6.4 P4 — Subscribe, payment pending, topup money path

#### 6.4.1 S4 money path (P0): topup idempotency (FR-402 = P4-N1 = AUTH-12)

**[REV F-02] Decision (v0.3):** OQ-10 is closed. The deployment runs a 3-member MongoDB replica set (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`), and payment-service already uses transactions (`payment.service.ts:306-307`, `:352-353`). **Option A is mandatory.** Option B is rejected.

**Crash-safety rule (required):** the status transition write and the credit write must be in one Mongo session/transaction. A crash between the two writes must leave the system in the pre-Paid state (transaction rolled back) or fully-Paid (committed). No partial state is acceptable. If the transaction cannot be used (e.g., test environment), the engineer must contact the tech lead before shipping.

Fix (OQ-10 closed). **Option A (mandatory):** conditional state transition with the credit in one transaction:

```ts
// wallet.service.ts, inside a Mongo transaction (session param already exists: wallet.repository.ts:82-85 [UNVERIFIED (not re-checked)])
const transitioned = await walletTxRepo.findOneAndUpdate(
  { referenceId, status: { $ne: ApibayarPaymentStatusEnum.Paid } },
  { $set: { status: webhookData.status, transactionId: webhookData.id, webhooksResponse: webhookData, paymentChannel: webhookData.channel, paymentMethod: webhookData.method } },
  { session, new: false },
);
if (!transitioned) return; // already Paid, idempotent success
await walletRepo.updateToken(wallet._id, requestToken, session); // credit once
```

Keep the existing `Cancelled` short-circuit. Unique `referenceId` already exists (`wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)]), so replays are bounded.

Acceptance AC-2 (S4): replay the same `Paid` twice → token increases exactly once. Test in §9.4.

**Option B (fallback):** `if (tx.status === Paid) return` before update. Not atomic under concurrent webhooks; rejected unless Option A is blocked by Mongo transaction constraints (replica set required; ◐ confirm the deployment supports transactions).

#### 6.4.2 Deduct guard (S4 FR-401, F-01)

Wallet `deductToken` already uses an atomic `$expr: { $gte: ['$token', amount] }` guard (`wallet.repository.ts:104-121`, verified this pass). That guard covers a direct deduct only. Broadcast **reserve-then-deduct** (approve → reserve; on delivery → deduct; release remainder) is a new state machine; sizing stays with the analyst (F-3, §12.2), but the contract below is mandatory when it is built **[REV F-16]**:

- **Schema:** `wallet.reserved: number` (default 0, new field on `wallet.schema.ts`; today only `token` exists at `:32`). Available balance = `token - reserved`.
- **Reserve (approve):** one atomic `updateOne({ _id, $expr: { $gte: [{ $subtract: ['$token', '$reserved'] }, amount] } }, { $inc: { reserved: amount } })`. Fails closed (broadcast not approved) when the guard does not match. Idempotency key `broadcast-reserve:{broadcastId}` stored on a `wallet_reservation` row (unique index) so a retried approve reserves once.
- **Deduct (per recipient):** on terminal delivered status only (FR-404 table), atomically `$inc: { token: -unit, reserved: -unit }` with a per-recipient key `broadcast-deduct:{broadcastId}:{recipientId}` (unique) so a redelivered status event deducts once.
- **Release:** on terminal broadcast state (completed, failed, cancelled) a release job returns `reserved - deducted` with `$inc: { reserved: -remainder }`, retried until applied, idempotent via the reservation row's `releasedAt`. Covers S4 AC-5 (approved but failed send releases the reserve).
- **Partial delivery:** delivered recipients are charged, failed or undelivered recipients are released. No recipient is charged twice and none is charged without a delivered status.
- **Crash recovery:** a sweeper finds `wallet_reservation` rows in a terminal broadcast state with `releasedAt` null and runs the release. A crash between deduct and release can therefore not leak reserved balance.
- **Name collision:** `apps/broadcast-service/src/app/processors/spin-text.processor.ts` "reserves" the sender CPS queue (`isCpsQueueScheduled`, call `:477`, definition `:493-495`). That is queue pacing, not a wallet reservation. Use the term `wallet_reservation` for the money path.
- **MUV interaction:** none. See [REV F-17] in §6.9.1.

#### 6.4.3 Webhook authentication (S4 FR-403, F-12)

Current: static header compare (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]). **[REV F-08] Interim fix (required before static-secret phase ships):** replace the `!==` string compare at `:28` with `crypto.timingSafeEqual` after a **length check first** (mismatched buffer lengths would throw without the check). Reference: `libs/common/src/lib/utils/webhook.utils.ts:30` uses `timingSafeEqual` but does not length-check; callers must check lengths before passing buffers.

Target: HMAC-SHA256 over `timestamp + '.' + rawBody` with rotating secret, header `X-Signature` and `X-Timestamp`, reject if `|now - ts| > 300s`. **[REV F-08] Replay cache TTL:** the replay cache must be keyed on `signature` (not `(referenceId, signature)` alone) with TTL `>= 600s` (at least 2× the skew window) so a captured request cannot be replayed within the skew window after the cache expires. **[REV F-08] Secret rotation rule:** two active secrets during a rotation window; each has a named end date; the guard accepts both until the old secret's end date passes. **Blocked:** requires APIBayar to document a signing scheme (F-4). Until then, keep static secret with `timingSafeEqual` (interim above), add IP allowlist, and document the rotation procedure.

#### 6.4.4 Pending lifecycle (P4-N3 / N4 / N5)

```mermaid
stateDiagram-v2
    [*] --> Pending: request bill or topup, widget opened
    Pending --> Paid: webhook Paid, idempotent
    Pending --> Expired: webhook Expired or TTL cron
    Pending --> Cancelled: webhook Cancelled or user cancel
    Pending --> Pending: retry reuses same pending for same cycle, no stacking
    Paid --> [*]
    Expired --> [*]
    Cancelled --> [*]
```

- P4-N4: before create in `payment.service.ts:520-525` [UNVERIFIED (not re-checked)], look up `payment_logs` with same `billingCyclesId` and `status: Pending`; reuse it. Index: partial unique `{ billingCyclesId: 1 }` with `partialFilterExpression: { status: 'Pending' }`.
- P4-N3: new `@Cron` processor in payment-service: expire `Pending` older than TTL (billing and topup). **TTL = 24h, sweep cron = every 15 minutes (OQ-21 CLOSED, human ruling 2026-11-09).** Both are config under `payment.*` read via ConfigService (F-19 precedent), e.g. `payment.pendingTtlHours` = 24 and `payment.pendingSweepCron` = `*/15 * * * *` — not hardcoded. On expiry the sweeper releases any slot the pending payment reserved: for voucher-backed subscribe flows it deletes the PENDING voucher redemption and decrements the voucher global-usage counter (`VoucherService.releasePendingRedemptions`, `voucher.service.ts:945-964`), restoring the voucher quota; the subscription stays non-ACTIVE and the owner is routed to `/settings/subscriptions/*`.
- P4-N2 reconcile: **ASSUMED not used (F-2, PM 2026-11-09).** No APIBayar status-inquiry call exists (the only outbound call is `gateway.service.ts:34`). The TTL fallback P4-N3 is the design; the P4-N3 sweep is not yet built.

#### 6.4.5 Sequence: subscribe, pay, activate

```mermaid
sequenceDiagram
    participant U as Owner
    participant FE as Frontend
    participant GW as api-gateway
    participant PY as payment-service
    participant APB as APIBayar
    participant AS as auth-service
    participant PS as people-service
    U->>FE: pick package D4, see launcher D5
    FE->>GW: POST payment subscriptions
    GW->>PY: CreateSubscription, catalog from S1
    PY->>PY: ensure no existing Pending for cycle
    PY->>APB: callApiBayar referenceId, amount
    PY-->>FE: Pending, widget config
    U->>APB: pay in widget
    APB->>GW: POST payment-webhook Paid
    GW->>PY: WebhookPaymentBill, guard
    PY->>PY: idempotent transition, activate subscription ACTIVE
    PY->>AS: emit subscription.activated
    PY->>PS: emit subscription.activated
    PS->>PS: reactivate members non-owner
    PS->>AS: user.reactivated per member
```

Existing behavior protected (R4-1..R4-8, excluding removed R4-3): proration `calculateProrata`, upgrade carry-over (`subscription.service.ts:707-729` [UNVERIFIED (not re-checked)]), ~~R4-3 downgrade delayed (`:687-689`, `downgrade-transition.processor.ts`)~~ **REMOVED 2026-11-06 (LOCKED PM): no downgrade package; processor is a removal target, not a protected behavior**, renewal (`payment.service.ts:777-788` [UNVERIFIED (not re-checked)]), tier guard (`LOWER_PACKAGE_NOT_ALLOWED`), roll-over (`quota-usage.service.ts`), zero-amount bypass (`payment.service.ts:516` [UNVERIFIED (not re-checked)]), voucher dedup (`voucher.service.ts:280` [UNVERIFIED (not re-checked)]). **Do not change these in P4 work.**

**[REV F-09] Widget redirect trust rules (required):** (1) the APIBayar widget redirect carries **no authority** — the success page reads state only from the server; activation is never triggered by a redirect. (2) `Pending → active` happens only inside the webhook handler (`WebhookPaymentBill`), after the [REV F-08] guard and the [REV F-02] conditional transition. (3) The `referenceId` is bound to the owner's `companyId` and `userId` at creation; the status endpoint must check ownership before returning state. (4) Amount verification: the webhook handler compares `webhookData.amount` to the stored `pending.requestAmount` and rejects if they differ (APIBayar inquiry endpoint is blocked on F-2; this is a local check only). Note: APIBayar inquiry capability is blocked upstream (F-2); do not design around it.

#### 6.4.6 Naming and price (P4-N9, X6)

Locked names Basic / Pro / Business / Custom; prices 199k / 699k / 1.499k; add-on member 99k / 149k / 199k per tier (P4 v0.2 P4-N9 `:73, 181`; S1 v0.3 FR-101 `:75`, FR-107 `:84`; 00-MASTER §4 `:150`, LOCKED 2026-11-04). Naming and prices are now PM-LOCKED. The prior OQ-14 "ASSUMED from image" status is closed in §11.1 (v0.2). Remaining price-adjacent items (A2 member max 100, A4 channel start WA Web+1 for all tiers) are PM-confirm items in S1 §11.4 `S1:184-188`, not locked.

#### 6.4.7 P4 v0.2 additions: channel activation, add-on offer, span-time, MUV disclosure

Source: P4 v0.2 P4-N10 (`P4-subscribe-payment-pending.md:74`, flow `:126-156`), P4-N11 (`:75`), P4-N12 (`:76`). Also S1 FR-115..118.

- P4-N10 (P1): after plan and span pick, step 1 is Activate Channel (§6.7.1a channel rules), then step 2 is an optional Add-on offer (member, channel-open, akun), then D5 launcher. Add-ons are skippable at onboarding and can be added later in-app (FR-118).
- P4-N11 (P1): D4 span-time picker 1/6/12 (§6.7.1c). D5 summary shows the effective prepay price.
- P4-N12 (P2): D4 and D5 disclose the tier MUV quota and the Rp 300/visitor overage rule as information only. No charge at subscribe (`P4:76`).
- D-P4-1 (LOCKED, `P4:82`): payment method is chosen **inside the APIBayar hosted widget**. SatuInbox does not build a method picker. Pending-state webhook handling (P4-N1, N3, N4, N5) is unchanged.

### 6.5 P5 + S3 — Subscription gating and lifecycle

#### 6.5.1 Enforcement layers (no leak)

| Layer | Mechanism | Source of truth | Latency budget |
|---|---|---|---|
| FE `proxy.ts` | Redirect non-ACTIVE to `/subscription` (P5-N1) | JWT claim `subscriptionStatus` (P5-N2) | Up to 15m stale; refresh-on-transition via event |
| REST JWT | `jwt.strategy.ts` reads `SUBSCRIPTION:{companyId}` or `SESSION` cache (X-D2) and rejects with `SUBSCRIPTION_REQUIRED` | Redis | ~0 DB |
| REST API-key | `api-key.guard.ts` [UNVERIFIED (not re-checked)] subscription check runs **before** the cache-hit early return. Verified this pass: a cache hit on `API_KEY:{key}` does `request.user = { user }; return true;` at `:88-91` before `validateApiToken` at `:93`, so a check placed only after `validateApiToken` is never reached for a cached key. **[REV F-01, CRITICAL]** The subscription read (`SUBSCRIPTION:{companyId}`, deny with `SUBSCRIPTION_REQUIRED` when not ACTIVE) must run on **both** branches: (a) after the cache get and before `return true` at `:88-91`, and (b) after `validateApiToken` on the miss path. The company id comes from the cached `User` (`user.company.companyId`, verify field in P5-N8). Residual risk: `API_KEY:*` entries are cached with their own TTL (`session.service.ts:194`), so the subscription key, not the API-key cache, is the authority; document the API-key TTL as residual. Fail-closed per [REV F-13]. | Redis company subscription key | ~0 DB |
| WS | `ws-auth.guard.ts` API_KEY path rejects (P5-N9); WS invalidation consumer (X-D4) disconnects on `subscription.expired` | Redis + RMQ | Immediate on event |
| **Miss / Redis error (all layers)** | **[REV F-13]** Fail-closed. On a `SUBSCRIPTION:{companyId}` miss, read the source of truth (payment-service gRPC) once and repopulate the key; if that read also fails, or Redis itself errors, **deny** with `SUBSCRIPTION_REQUIRED` (never default-allow). Emit metric `subscription_gate_blocked_total{reason="cache_unavailable"}`. A cache is an optimisation, not a bypass. Single TTL for `SUBSCRIPTION:{companyId}`: **60 s** plus event refresh (matches P5 OQ-P5-3). | Redis, fallback payment-service | bounded by one gRPC on miss |

#### 6.5.2 Owner vs member on expiry (D-P5-1, LOCKED)

**[REV F-12] OQ-3 CLOSED from code (v0.3).** The owner **is** a `member` row. `createMemberOnRegister` (`backend/apps/people-service/src/app/services/member.service.ts:552`, creates `{ user: ownerUserId, role: ADMIN, isActive: true }` via `createWithTenant` at `:583-591`; `company.owner` is `OwnerInfo` at `company-service/src/app/schemas/company.schema.ts:152`) runs from the `COMPANY_ROLES_CREATED` handler (`backend/apps/people-service/src/app/controllers/user.controller.ts:253`). Consequence: `findActiveByOrganization` (`member.repository.ts:638-646`, filter `{ isActive: true, isDeleted: { $ne: true } }`, no owner filter) returns the owner, and `deactivateOrganizationMembers` (`member.service.ts:1378-1405`) deactivates the owner row and emits `SUBSCRIPTION_EXPIRED` for the owner today. The bug is live in code. The LOCKED exclusion is therefore required, not optional, and it must be applied in the query or loop (exclude `member.user === company.owner.userId`).

- Owner (`company.owner.userId`, X-D8) is **excluded** from `deactivateOrganizationMembers` (`member.service.ts:1378-1420` [UNVERIFIED (not re-checked)]) and from `SUBSCRIPTION_EXPIRED` emission for that user (`:1405`). **[REV F-12]** Exclusion key is `userId !== company.owner.userId` (X-D8), never role code (the owner has role ADMIN, shared with other admins).
- Owner stays logged in and is force-routed to `/subscription` (P5-N1). Owner can pay (P4) and manage packages. Owner does not get full app access.
- Member (non-owner): `deactivateAuthByUserId` (auth `app.controller.ts:704` [UNVERIFIED (not re-checked)]) + `deleteAllSessionsByUserId` + reason `SUBSCRIPTION_EXPIRED` (`:714`). Member `isActive` **remains** `false` (status quo) and is restored on reactivation, per D-P5-1.
- **[REV F-12] Reactivation scope.** Neither `member` nor `auth` has a deactivation-reason field today (verified: no `deactivationReason` hit in `member.schema.ts` or `apps/auth-service/src/app/schemas/`; `bulkDeactivateByIds` at `member.repository.ts:674-676` only sets `isActive: false`; `deactivateAuthByUserId` at `auth-service app.service.ts:360-365` only sets `isActive: false`). New field `deactivationReason: 'SUBSCRIPTION_EXPIRED' | …` (typed enum, nullable) on the `member` and `auth` documents, written by this expiry path only. On `subscription.activated`, `ReactivateOrganizationMembers` (new) restores **only** rows whose `deactivationReason === 'SUBSCRIPTION_EXPIRED'`, and clears the field. Members an admin deactivated manually before expiry stay inactive. Idempotent per member, emits `subscription.reactivated`. Partial failure: retry queue with dead-letter; surface count to owner. Backfill: members already deactivated by a past expiry carry no reason, so the first rollout must either backfill from the audit log or leave them for manual reactivation (state this in the migration card).

Alternative A (keep `member.isActive` true, gate only by subscription) is recorded in P5 §12.4 and may be preferred by PM. Not decided here (OQ-P5-5 mechanics, §11).

#### 6.5.3 State machine (S3 canonical; mapping to runtime enum)

```mermaid
stateDiagram-v2
    [*] --> inactive: registration
    inactive --> active: first invoice paid
    active --> cancelled: cancel, effective period end
    active --> past_due: invoice overdue, dunning starts
    past_due --> active: paid
    past_due --> suspended: +14 from due date (OQ-22a CLOSED)
    suspended --> [*]: FINAL. Owner picks a package = NEW subscription (fresh start; unpaid invoices survive, §6.5.4)
    active --> expired: SuperAdmin manual expire
    cancelled --> [*]
    expired --> [*]
```

| S3 state | Runtime `SubscriptionStatusEnum` today | Gap |
|---|---|---|
| `inactive` | `INACTIVE` | ✔ maps |
| `active` | `ACTIVE` | ✔ maps |
| ~~`downgrade_scheduled`~~ | — | **Removed 2026-11-06 (LOCKED PM): no downgrade package.** OQ-NEW-3 closed as moot. |
| `past_due` | none | **add** |
| `suspended` | none | **add** |
| ~~`terminated`~~ | — | **Removed 2026-11-06 (LOCKED PM): `suspended` is the final state.** |
| `cancelled` | `CANCELLED` | ✔ maps |
| `expired` | `EXPIRED` | ✔ maps |
| — | `PENDING` (payment pending) | keep as separate payment dimension, not a subscription state |

Route-lock: `past_due` stays app-open until the `suspended` offset. **OQ-8 CLOSED 2026-11-05 (D3, human):** the PRD dunning schedule governs (S3 FR-302, A-8, `subscribtion-new/S3-lifecycle.md:57`). The +10-day grace in `subscription-expiry.processor.ts` (R5-1) is retired as the target and logged as a migration item (§7). **[REV F-19] Migration list is three sites, not two:** `subscription.constant.ts:70` (`GRACE_PERIOD_DAYS = 10`), `subscription-expiry.processor.ts:95-109`, and `payment-service/src/app/services/payment.service.ts:1821-1825` (`calculateGracePeriodEndDate`, hard-coded `GRACE_PERIOD_DAYS = 10`, verified this pass). Removing only the first two would leave a live 10-day grace in the payment service.

#### 6.5.4 Dunning schedule (FR-302, A-8; governing per D3)

Offsets relative to invoice due date (S3 FR-302, A-8; updated 2026-11-06): reminder H-3 and H-0; `past_due` at due date; grace +14 days from due date (features still active); `suspended` at +14 from due date (grace ends, suspend starts). `suspended` is the final state. There is no +30 step and no `terminated` status (PM LOCKED 2026-11-06). In `suspended`, only the owner can log in (routed to `/settings/subscriptions/*` per OQ-6, plus logout, FR-303). Members are force-logged-out and blocked, the same as `expired` (D-P5-1). Reactivation from `suspended` is a fresh start: the owner chooses a package again and a NEW subscription record is created (no reactivation of the old record, no proration or carry-over of subscription time or benefits; unpaid invoices are NOT forgiven, see the paragraph below). `past_due` to `active` on payment is unchanged. Config (not hardcoded): `payment.dunning.*` env with defaults, read via ConfigService (backend-coding-patterns: no hardcoded values). **Scope of the rule:** the new timing and states apply to new transitions. Existing records are handled only by the OQ-17 remap and grandfather policy and by §11.3 (Release impact / rollout).

**Fresh start governs the subscription, NOT the debt (human ruling 2026-11-09, OQ-S5-2 / OQ-A4 CLOSED).** "Reactivation is a fresh start" and "no proration or carry-over" refer to the **subscription record only**: a new subscription record is created, the old record is not reactivated, and no unused time or benefits carry over. Fresh start does **NOT** forgive debt. Any unpaid invoice from the previous subscription (for example an over-quota charge injected at migration, §7.4, or any `muv_overage` arrears) **survives** and is included in the new invoice when the owner resubscribes (§6.9.5, §7.4). A reader must not conclude that resubscribing clears a debt, nor that an old subscription record is revived — both rules hold at once. "No carry-over" is about subscription time and benefits; outstanding invoices are a separate obligation that persists.

#### 6.5.5 Sequence: expiry with owner exclusion and reactivation

```mermaid
sequenceDiagram
    participant CRON as subscription-expiry processor
    participant PY as payment-service
    participant PS as people-service
    participant AS as auth-service
    participant MQ as RabbitMQ
    participant WS as WS consumer
    CRON->>PY: suspend offset reached (+14 from due date), unpaid
    PY->>PY: status SUSPENDED (final; owner-only, D-P5-1)
    PY->>PS: DeactivateOrganizationMembers, owner excluded
    PS->>PS: bulk deactivate non-owner members
    PS->>AS: SUBSCRIPTION_EXPIRED per non-owner user
    AS->>AS: deactivate auth, delete sessions, reason SUBSCRIPTION_EXPIRED
    AS->>MQ: emit session.terminated per user
    MQ->>WS: disconnect sockets
    Note over PY,AS: Owner untouched, owner sessions kept, owner routed to /subscription
```

#### 6.5.6 Pre-expiry banner and copy (P5-N6, P5-N11)

FE banner at `endDate - 10d` (H-10, R5-4). Copy must match semantics: "subscription ends, you still have access until X" for grace; "no package yet" for never-subscribed. i18n keys only (frontend rules). Copy text is a product decision (OQ-P5-1).

### 6.6 P6 — Custom mode and KYB

#### 6.6.1 Flow

Entry on `/subscription` for ACTIVE only (P6-N1) → CS contact gate (P6-N2) → CS/SuperAdmin toggles `company.kybUnlocked` (P6-N3, D-P6-2 manual) → KYB form (legal fields, jenis usaha) → `WAITING_APPROVAL` → admin decision → on approve, SuperAdmin assigns custom package (P6-N4, replaces tier per D-P6-1) → features flag and custom RBAC role editor (P6-N6/N7).

#### 6.6.2 Data

- `company.kybUnlocked: boolean (default false)`, indexed. Only SuperAdmin/CS may write (RBAC §8.2).
- `company.featureFlags: Record<string, boolean>` (non-RBAC only, D-P6-3).
- `package_pricing_rules.companyId` (see §6.7.2, `ownerCompanyId`) for custom.

#### 6.6.3 P6-N9 — REJECTED / APPROVED screen (P0 bug)

`frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx`: add branches for `REJECTED` (show reason from `company.rejectionReason` and resubmit CTA) and `APPROVED` (redirect to `/subscription` for non-custom, or `/` for custom active). Replace literal strings with i18n keys (frontend hard rule). Test: UI E2E (Playwright candidate per test plan §7).

#### 6.6.4 Sequence: custom provisioning (SuperAdmin)

```mermaid
sequenceDiagram
    participant SA as SuperAdmin UI
    participant GW as api-gateway
    participant PY as payment-service
    participant CS as company-service
    SA->>GW: POST system subscriptions custom, companyId, base snapshot, features
    GW->>PY: ProvisionCustomPackage, role SUPER_ADMIN
    PY->>PY: upsert custom package scoped to companyId, uniqueness per company
    PY->>PY: upgrade engine: cancel current tier, carry-over quota
    PY->>CS: set company customPackageId
    PY-->>GW: success
```

Error: `CUSTOM_ALREADY_EXISTS` → update instead of duplicate (EH-006).

### 6.7 S1 + S2 — Package catalog and custom snapshot

#### 6.7.1 Catalog (S1 FR-101..110)

Seed via migration script (data only, no hardcoded code), three `PackagePricing` rows (Basic, Pro, Business). Quota per type per platform through `package_rule_price` (existing `rulePrice[]`). Tier order `Basic < Pro < Business` (FR-110, enforced by `LOWER_PACKAGE_NOT_ALLOWED`). Old packages `isActive:false` (FR-109).

Non-data work (developer-required, S1 FR-103/104/105/106):

- FR-103 Basic composition: 1 WA Web plus 1 premium free channel. Validation in channel-service at connect time via gRPC (`channel` quota check).
- FR-104 WA Business API gate (Basic off).
- FR-105 Open API and webhook gate (Business only) via FR-120 resolver.
- FR-106 Screenshot-to-internal gate (Business only).

#### 6.7.1a Catalog additions (v0.2): MUV, add-ons, span-time, channel activation

Source: S1 v0.3 FR-102 (`S1-package-catalog.md:76`), FR-111..118 (`:85-89`, `:170-174`, `:189-234`), §11.1 add-on table (`S1:164-166`). S1 §11.4 items A2 and A4 (`S1:184-188`) are PM-confirm, not locked.

| Item | Rule (source) | Design |
|---|---|---|
| MUV quota per tier | Basic 300 · Pro 500 · Business 1000 (FR-102, `S1:76`). Basic 300 = free 300 is CLOSED as intended (OQ-NEW-MUVQ, v0.4, 00-MASTER §5 `:164`) | Config row `PackageRulePrice` type `MUV`, values as above |
| MUV counter | Unique visitor per platform per tenant per monthly period (dedup within one platform only, keyed by `platformId`), per-platform counts **summed across platforms**; one person on N platforms = N. Reset 00:00 WIB day 1 (FR-112 v0.4, Rule A; granularity per platform since v0.11) | §6.7.1b below |
| MUV overage | Rp 300 × max(0, MUV − quota), post-paid arrears, next-period invoice line-item, NOT a wallet deduct (FR-111, `S1:85`; S4 FR-405, `S4:39`) | §6.9.1 below |
| Add-on channel (buka jenis) | Rp 300.000 per type per month. Basic and Pro only; Business disabled (FR-113 `S1:87`; AC-22 `S1:225`) | Entitlement check in resolver FR-120 (`features[]` flag `addonChannelType`), enforced server-side. Type set: IG, FB, Widget, WA_API, EMAIL |
| Add-on akun channel | Rp 25.000 per account per month, flat, all tiers; only for types already open (FR-114 `S1:88`; AC-15 `S1:179`) | Per-type max: WA Web 10, WA API 10, Widget 20, Email 10, FB 10, IG 10 (§11.1 `S1:166`, AC-14 `S1:178`) |
| Add-on member | Rp 99k/149k/199k per member per month by active tier, max 100, separate from package quota (FR-107 `S1:81`; §11.1 `:163`; AC-13, AC-17, AC-21) | `isAddon:true`, `type: member` |
| Channel activation (new user) | WA Web locked default + exactly 1 extra from {IG, FB, Widget, WA API (Pro/Business only), Email}; initial pick locked after activation (FR-116 `S1:168-174`; FR-117 `S1:173`; AC-16 `S1:180`) | Activation writes initial channel set; the initial pick is immutable (FR-117). Changes only via add-on or remove-add-on |
| In-app add-on | Existing active subscriber adds or removes add-ons from Settings > Subscription. Effective next billing period, recurring line-item, payment through the APIBayar widget (FR-118 `S1:189-234`; AC-19..23) | Mutation endpoint + audit row (§7.1). Removal credits from next period, no mid-period refund (AC-23) |
| Span-time | 1/6/12 months. 6 pays 5, 12 pays 10. Applies to subscribe and renewal (FR-115 `S1:89`; §2 table `:62-66`) | §6.7.1c below |

#### 6.7.1b MUV counter engine (new, S1 FR-112, money path)

- Collection `muv_usage_counter`: `{ companyId, periodKey: "YYYY-MM" (WIB), visitorCount, perPlatformCount: { <platformId>: number }, quotaSnapshot, updatedAt }`. Unique index `{ companyId: 1, periodKey: 1 }`. (`perPlatformCount` replaces the former `perChannelCount` map — v0.11, A-13 follow-up CLOSED.)
- Dedup collection `muv_visitor_marker`: `{ companyId, periodKey, platformId, visitorHash, keyId, createdAt }`. Unique index `{ companyId: 1, periodKey: 1, platformId: 1, visitorHash: 1 }` (v0.11, A-13 follow-up CLOSED: dedup is per platform). `platformId` is the ObjectId of the `Platform` document referenced by `channel.platform` (`channel-service/schemas/channel.schema.ts:45`; `platform.schema.ts` has unique `code`, `isAddOns`, `isBroadcast`, `billing`). Resolve it from the inbound event's channel. **[REV F-03] Atomicity rule:** the marker insert and counter `$inc` (see Counting rule below) must be in one Mongo transaction (single session). A crash after the insert but before `$inc` must leave the state pre-insert (transaction rolled back). Option (b) — derive `visitorCount` from a periodic count of markers with the counter as a cache — is acceptable if a reconcile job is specified; without it, use option (a) (transaction). Option (c) outbox retry is an acceptable alternative. The choice must be recorded in the phase card. Add an AC: kill the process between the two writes, then assert the final count equals the number of distinct markers.
- **[REV F-04] Period close freeze rule:** `periodKey` is derived from the **event's source timestamp** (not the processing time). A lateness window of 24h applies: events that arrive more than 24h after the period boundary are assigned to the **next** period (not the closed one) and logged. The close job (`muv-period-close`) sets `closedAt` on the counter document. Writes to a closed period are rejected with a warning and logged for audit. The overage is computed from a **snapshot** of `visitorCount` at close, stored with the arrears line. The counter schema gains `closedAt: Date?`.
- **[REV F-05] visitorHash key rotation:** store `keyId` on each marker row. The HMAC key is pinned per period (a new `keyId` is issued at each period boundary, never mid-period). Key rotation therefore never causes a mid-period overcount. The key lives in `ConfigService` (never in `.env` as printed text; never committed; see §8.1 Secrets). The active key list (at most 2 during a rotation window) is kept in a versioned config entry.
- **[REV F-06] Marker TTL and counter hotspot:** retention is 90 days (period close date + dispute window). A TTL index on `createdAt` with `expireAfterSeconds: 7776000` enforces this. The per-tenant counter document is a hotspot under burst traffic; the write budget is scoped to NFR-001 (§8.3). If batching counter increments is used to reduce lock contention, the atomicity trade-off with [REV F-03] must be stated: batch counters lose the strong invariant and require the reconcile-job variant.
- `visitorHash` = HMAC-SHA256 of the normalized, platform-scoped identifier `<platformId>|<sender.referenceId>`, keyed by the period-pinned server secret (v0.11, A-13 follow-up CLOSED). Raw identifiers are not stored (privacy, see §8.1).
- **Counting rule (Rule A, A-13 RESOLVED + A-13 follow-up CLOSED, 2026-11-09; PRD FR-112 v0.4):** a MUV is a distinct inbound sender **per platform**. Dedup happens only inside one platform. The per-platform counts are **summed across platforms** for the period, so one person on N platforms counts as N. One person using two WhatsApp accounts of the same tenant counts as **ONE** (both accounts share one Platform document, so both hash to the same `platformId`; this LOWERS the billed MUV count vs the former per-channel proposal). Identity key = `sender.referenceId` from the message collection, read on the channel that received the message. Platforms use different unique ids, so no global identity is assumed.
- **Platform field:** `platformId` = `channel.platform` ObjectId (resolved from the inbound event's channel document). Two connected accounts of the same platform (e.g. two WhatsApp Web channels) share the same `platformId` and are therefore deduped together. Different platforms (WhatsApp vs Instagram) have different `platformId` values.
- **Counter increment (per inbound event):** for an event on a channel whose platform is `p`, compute `visitorHash` and insert the marker `{ companyId, periodKey, platformId: p, visitorHash }`. If the insert succeeds, run `$inc: { visitorCount: 1, perPlatformCount.<p>: 1 }` in the same transaction ([REV F-03]). A duplicate-key error (same visitor, same platform, same period) means no increment. The same visitor on a different platform is a new marker and increments that platform's count and `visitorCount`.
- **Invariant:** `visitorCount` = Σ over platforms of `perPlatformCount[p]` = number of marker rows for `(companyId, periodKey)`. The reconcile check ([REV F-03] option b) groups markers by `platformId`. Overage reads `visitorCount` (the sum) per tenant against the tier quota (FR-102).
- Window: a period runs from 00:00 WIB on day 1 to 00:00 WIB on the next day 1, which is 17:00 UTC on the last day of the previous month. Counter rows are created lazily on the first event of the period.
- Hot path: every inbound event performs one marker insert (keyed on `platformId` resolved from `channel.platform`), plus one counter `$inc` (`visitorCount` and `perPlatformCount.<platformId>`) in the same transaction. Cost and latency warning in §8.3.
- Backfill: existing tenants start at 0 on the first period after cutover (proposal; §7.4).

#### 6.7.1c Span-time prepay model (new, S1 FR-115, FR-609)

- `Subscription.durationMonths` ∈ {1, 6, 12}. Billed units: `{1: 1, 6: 5, 12: 10}`.
- Subtotal = `billedUnits × basePrice`. Example: Pro 12 months = 10 × 699.000 = 6.990.000 (S6 AC-9, `S6:58`).
- The discount is an explicit prepay credit line-item on the invoice, so the invoice shows base, discount, and net (S1 §2 `:67`).
- PPN is computed on net, after the prepay discount (FR-609, `S6:43`).
- **Mid-term rules (A-14 CLOSED, PM 2026-11-06, LOCKED; v0.6):**
  - **Cancel mid-term:** no refund and no credit for the unused time. No credit-ledger row is created for the cancel. Access continues until the end of the paid period. The subscription does not renew after that period (S3 FR-304, AC-3).
  - **Upgrade mid-term:** prorate only the remaining days of the current period, using the existing proration engine `calculateProrata` (`backend/apps/payment-service/src/app/services/payment.service.ts:1237-1249`). Charge = price difference (new effective price minus old effective price) for the remaining days: `(newPrice - oldPrice) × remainingDays / totalDays`.
  - **Downgrade:** no downgrade package exists (PRD LOCKED 2026-11-06, upgrade only). No mid-term downgrade rule.
  - **[GAP — OQ-NEW-A14 residual CLOSED 2026-11-09] `calculateProrata` must accept the full paid span as input.** Human ruling: `totalDays` = the full paid span (e.g. ~365 days for a 12-month subscription), **not** the calendar month of the transaction date. The current implementation (`payment.service.ts:1240-1244`) derives `totalDays` from `new Date(year, month+1, 0).getDate()` (days in the transaction month). This is WRONG for 6- and 12-month spans. The phase card that implements upgrade mid-term **must** refactor `calculateProrata` to accept `spanDays` as an explicit parameter. The calling site must pass the full span length (derived from `Subscription.durationMonths` and the subscription start date) rather than letting the function derive a calendar month. Formula stays `(newPrice - oldPrice) × remainingDays / totalDays`; `remainingDays` = days left in the paid span; `totalDays` = full span length.
- Renewal: a renewal re-applies the same span selection (FR-115 "subscribe + renewal").

#### 6.7.2 Schema (S2 FR-201..207, GAP confirmed)

```ts
// payment-service/src/app/schemas/package-pricing.schema.ts (additions)
@Prop({ type: SchemaTypes.ObjectId, index: true, default: null })
ownerCompanyId?: Types.ObjectId;            // null for catalog packages

@Prop({ type: SchemaTypes.Mixed, default: {} })
features: Record<string, boolean>;          // openApi, screenshotToInternal, waApi, ...

// partial unique: one custom snapshot per company (EH-006)
PackagePricingSchema.index(
  { ownerCompanyId: 1 },
  { unique: true, partialFilterExpression: { isCustom: true } },
);
```

Catalog query (FR-205, AC-3): every self-serve query adds `{ isCustom: false }` **and** `{ $or: [{ ownerCompanyId: null }, { ownerCompanyId: <companyId> }] }`. Existing filter `isCustom:false` at `package-pricing.repository.ts:40 [UNVERIFIED (not re-checked)],53` (P6 R6-3) already hides custom from self-serve; add the owner scope for the company-specific custom path (FR-204).

Snapshot model: custom record copies the base tier's `rulePrice[]` at provisioning time (snapshot, not reference). The base is always a real tier (`Basic`, `Pro` or `Business`); "empty" is not a valid base (OQ-S2-3 CLOSED 2026-11-09). Provisioning therefore never has a "no base" branch. Changing the catalog later does not change the custom record.

#### 6.7.3 Resolver (FR-120, X-D7)

**[REV F-10]** The resolver must accept add-on entitlements as an additional input so that add-ons can widen (not only narrow) capacity:

```ts
// libs/common/src/lib/entitlement/resolve-entitlement.ts (pure)
export function resolveEntitlement(input: {
  plan: PackageSnapshot;          // features + rulePrice
  ownerCeiling: PermissionSet;    // from owner role
  role: PermissionSet;            // requester role
  addons?: AddonEntitlement[];    // paid add-ons for this subscription  [REV F-10]
}): { features: Record<string, boolean>; allowed: PermissionSet; effectiveLimits: Record<string, number> }
```

Precedence rules **[REV F-10]**:
- For **counts** (members, channel slots): `effective = tierLimit + sum(paidAddons.quantity)`.
- For **boolean features** (openApi, waApi, etc.): `tierAllows(feature) OR addonGrants(feature)`.
- Business tier: add-on channel-open is **disabled** even if an add-on is purchased (AC-22). The tier ceiling still bounds Business.
- The `AddonEntitlement` type carries `{ addonType, quantity, paidThrough: periodKey }` and is loaded from the subscription's active add-on lines.

Add a table row per precedence case to §9.5 acceptance criteria.

Enforce server-side: `403 FEATURE_NOT_ENABLED` (EH-003, AC-4 S1). Pure function, unit-testable, no DB.

#### 6.7.4 SuperAdmin provisioning RBAC (FR-207)

`RoleTypeEnum.SUPER_ADMIN` only (matches `payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] pattern). OQ-S2-1 CLOSED (human ruling 2026-11-09): there is no Sales role, and none is introduced. The PRD wording "Sales/SuperAdmin" (FR-207, PRD S2 §6) is the defect, flagged to PM in `CHANGELOG-v0.15.md`.

### 6.8 P8 — Register via Lincah (BACKLOG, PM 2026-11-09)

**BACKLOG.** Out of the active TRD set; not counted in the GOV-1 freeze set. Re-activation trigger: Lincah OAuth contract received (F-1). Placeholder only. **Do not implement** until the contract (authorize URL, token URL, client credentials, userinfo fields including `email_verified`) is supplied (F-1).

Proposed shape (for analyst review, not final):

- `GET /auth/lincah/authorize` → 302 to Lincah with `state` (single use, 10 min TTL, bound to session) and PKCE `code_challenge` (S256).
- `GET /auth/lincah/callback?code&state` → validate state (mismatch → 400, back to D1), exchange code for token, read `email` and `email_verified`, **discard** Lincah token (P8-N7).
- If `email_verified=true` → dedup (P8-N5 order: normalized email → active account → login; pending → resume; none → create pending `registrationSource=LINCAH`, skip D2). If false → fall back to email verification (D-P8-2).
- D3 submit reuses `CompleteRegistration` (D-P8-3). Local password mandatory (P8-N6, D-P8-1).
- Name collision: this IdP must not reuse the existing Lincah shipping adapter names (`lincah.adapter.ts`). Use `ExternalIdp` naming in code (OQ-4).

### 6.9 S4 (remainder), S6 — billing contract

- FR-404 delivered-status table per channel (WA Web / WA API / Email): config table in broadcast-service; deduct only on terminal delivered. ✖ Channel terminal-status code not verified.
- FR-601 arrears voucher: voucher applies to **current period draft**, not future invoice (EC-020 change in Voucher Engine PRD).
- FR-602 referral free month = credit line-item on invoice (not end-date manipulation). Ledger immutable.
- FR-604 credit note: negative line-item, guard non-negative total; role Finance/SuperAdmin. **[REV F-14]** If a credit would push the grand total below 0, clamp the invoice at 0 and **carry the excess forward as a credit ledger row** (keyed by the credit's own idempotency key, e.g. `referral-free-month:{referralId}:{targetPeriodKey}`), not as an audit note. The customer's credit is money owed to them. OQ-S6-5 (assembly order) stays open.
- **[REV F-18]** `wallet.service.ts:515-528` `updateWalletCreditFromBilling` is a second wallet credit path (credits `billingCycle.totalAmount` via `updateToken`, no session, no idempotency key). Verified this pass: no non-spec caller in `backend/apps` or `backend/libs`. Rule: delete it, or require the [REV F-02] conditional-transition-plus-session pattern **and** the billing-credit idempotency key before anyone wires it. **OQ-S4-1 CLOSED (human ruling 2026-11-09): the key is required**, `billing-credit:{billingCycleId}`, mirroring [REV F-07]. Derivation, scope, rationale and tests: S slice §3.5.
- FR-605 PPN: `line-item → taxable Y/N` table; token top-up taxable (A-9, ASSUMED).
- FR-606 quota reset: BROADCAST resets 00:00 WIB on the 1st; CHANNEL and AGENT carry over (matches R4-6 existing behavior; verify in `quota-usage.service.ts`, ✖ not re-read).
- FR-607 voucher × referral co-existence (A-11).

#### 6.9.1 FR-405 — MUV overage arrears (S4 money path)

Source: S4 v0.2 FR-405 (`S4-money-path.md:39`), AC-6 (`:50`), AC-7 (`:51`); S1 FR-111 (`S1:85`).

- Computed once at period close (job `muv-period-close`, runs after 00:00 WIB day 1). `overage = max(0, MUV − quotaTier)`; `amount = 300 × overage`.
- Stored in `billing_arrears_line` with unique index on `idempotencyKey = "muv-overage:{companyId}:{periodKey}"`. A retry or re-run inserts nothing new (AC-6 idempotent).
- Attached as a line-item on the **next** period's invoice (post-paid arrears). Never a wallet deduct. It does not touch the broadcast Rp 100/msg wallet path (S4 FR-405; S1 FR-108 `S1:82`).
- Guard: overage 0 creates no line (AC-7). Negative values are clamped to 0 before insert.
- Owner: payment-service (S4 §7). Counter source: `muv_usage_counter` (§6.7.1b).
- Example: Pro MUV 520, quota 500 → 20 × Rp 300 = Rp 6.000 on next invoice (S4 AC-6; S6 AC-8).
- Separate from broadcast: MUV and broadcast are distinct entities (S4 FR-405 "terpisah dari broadcast"; S1 FR-108). Do not merge the two paths.
- **[REV F-17] Invariant:** MUV counts **inbound visitors only**. Broadcast outbound sends never create or increment a `muv_visitor_marker`. A visitor who receives a broadcast and replies counts once per platform per period, through the per-platform marker unique index `{ companyId, periodKey, platformId, visitorHash }`, regardless of prior broadcasts. The marker write belongs to the inbound pipeline (proposed owner: conversation-service; the FR-112 card confirms the service before coding). Add a test: a broadcast to N recipients leaves `visitorCount` unchanged; N replies add N.

#### 6.9.2 FR-606 (extended) — quota reset for BROADCAST and MUV (S6)

Source: S6 v0.2 FR-606 (`S6-billing-contract.md:40`).

- **DECIDED 2026-11-05 (D4, human): PRD wins.** BROADCAST and MUV reset 00:00 WIB on the 1st (S6 FR-606 `S6-billing-contract.md:40`; S6 AC-6). CHANNEL and AGENT carry over (unchanged from v0.1).
- The MUV reset is the period boundary in §6.7.1b. The code anniversary-based BROADCAST anchor (`quota-usage.service.ts:426-428` [UNVERIFIED (not re-checked)]) is a **migration item** for S5/S6, not a target. It is no longer an open conflict (OQ-S6-1 closed; see the S slice §5.1 CF-S6).

#### 6.9.3 FR-608 and FR-610 — taxable arrears and add-on line-items (S6 v0.2)

Source: S6 FR-608 (`S6:42`, AC-8 `:57`), FR-610 (`S6:44`, AC-10 `:59`).

- FR-608: MUV overage line-item is taxable (PPN applies to the Rp amount). Rule table `line-item → taxable` (FR-605) includes the `muv_overage` type with taxable = Y.
- FR-610: member, channel-open, and channel-akun add-ons are recurring per-period line-items, each taxable and each its own line (AC-10: Rp 300k Basic channel + Rp 25k akun → two separate taxable lines).
- **[REV F-07] Idempotency keys (required):** every recurring per-period line type has a unique idempotency key indexed on the collection. Keys: `addon:{subscriptionId}:{addonType}:{periodKey}` for all add-on types (member, channel-open, channel-akun); `span-prepay:{subscriptionId}:{periodKey}` for the span-prepay discount line. These are unique indexes on `billing_arrears_line` (or the equivalent recurring-line collection). A retried renewal or re-run job inserts nothing new for a key that already exists. See §7.1 for index definitions.

#### 6.9.4 FR-609 — span-time prepay (S6 v0.2)

Source: S6 FR-609 (`S6:43`), AC-9 (`S6:58`).

- Expressed as effective price: 6 months = 5 × base, 12 months = 10 × base. PPN on net after the prepay discount. Applies to subscribe and renewal.
- Interaction with credit-note (FR-604): a mis-charged span is corrected by a credit-note negative line-item, not by editing the original invoice. Partial-span cancellation: no refund and no credit for unused time (A-14 CLOSED v0.6, §6.7.1c). A credit-note still corrects a mis-charge; it is not a cancellation credit.

#### 6.9.5 FR-601 / FR-602 / FR-607 — invoice assembly order (v0.8, DECIDED)

Source: S6 FR-601 (`S6-billing-contract.md:35`), FR-602 (`:36`), FR-607 (`:41`), AC-2 (`:51`), AC-7 (`:56`). S6 states the rules and, as of PM 2026-11-06 (S6 §8 OQ-S6-5 LOCKED), the assembly order: (1) referral credit, (2) carried arrears, (3) voucher after arrears, (4) PPN, (5) grand-total guard. The voucher caps the base-plan line at Rp 0. The slice file `phases/trd-S-subscription-catalog-billing-migration.md` §5.3 carries the same order. **OQ-S6-5 open detail CLOSED (human ruling 2026-11-09): a voucher NEVER reduces the arrears line.** Carried arrears (`muv_overage` and any other arrears) are always paid in full. The voucher applies only to the base-plan line and caps it at Rp 0; it does not touch arrears. Treat the assembly step order as: apply referral credit to base-plan line; apply carried arrears (always full, never reduced by voucher); apply voucher discount to base-plan line (capped at Rp 0, cannot go below); compute PPN; apply grand-total guard.

Key rule: referral free-month credit touches the base-plan line only (Rp 0 for the target month). Add-ons stay charged (AC-2). Arrears (`muv_overage`) are never reduced by the referral credit.

**Resubscribe arrears (v0.16, OQ-S5-2 CLOSED 2026-11-09).** Unpaid invoices from a previous subscription (including a hand-injected over-quota invoice, §7.4) enter the new invoice at step (2), carried arrears. They are paid in full: the voucher never reduces them (OQ-S6-5) and the order above is unchanged.

### 6.10 P7 — Recovery and email change

#### 6.10.1 Resend throttle (P7-N3, R-11)

`@Throttle` 1 per 60 s and 5 per hour per email on `send-email-verification` (`auth.controller.ts:483-486` [UNVERIFIED (not re-checked)]). Implemented in gateway (rate key = normalized email) plus Redis counter in auth-service (defense in depth).

#### 6.10.2 Email change (P7-N1, P7-N2, P7-N4)

```mermaid
sequenceDiagram
    participant U as User
    participant GW as api-gateway
    participant AS as auth-service
    participant M as Mail
    U->>GW: POST change-email newEmail
    GW->>AS: RequestEmailChange, auth required
    AS->>AS: token bound to userId, oldEmail, newEmail, single use, TTL 30m
    AS->>M: confirm link to OLD email
    U->>GW: confirm old
    GW->>AS: ConfirmOldEmail
    AS->>M: confirm link to NEW email
    U->>GW: confirm new
    GW->>AS: ConfirmNewEmail
    AS->>AS: normalize, unique check, update email
    AS->>AS: invalidate other sessions (OQ-11 CLOSED yes), notify old email
```

**Scope (OQ-P7-3 CLOSED, v0.6; OQ-P7-4 and OQ-P7-5 CLOSED, v0.11, human ruling 2026-11-09):** the owner can change the owner's own email, and the owner can change a member's email. **OQ-P7-4 CLOSED: when the owner changes a member's email, the two-way confirmation applies — confirm from BOTH the member's old address and the new address**, exactly as when an owner changes their own email. **OQ-P7-5 CLOSED: members cannot change their own email.** Email change is owner-only (consistent with OQ-P7-3); there is no member self-service email-change path.

Company binding and subscription are **not** touched (P7-N4, AC). **Frequency limit (OQ-P7-2 CLOSED, PM ruling 2026-11-09):** one email change per account per 24 hours (anti-abuse), carried as config `auth.emailChange.minIntervalHours` (= 24) via ConfigService following the `payment.*` pattern; never hardcoded. Counting point and window type are DERIVED, PM to confirm (CHANGELOG-v0.18 D-1).

### 6.11 Frontend (cross-cutting)

| Surface | Files (existing) | Change | Rule |
|---|---|---|---|
| Gate | `frontend/apps/omnichannel/proxy.ts` | Add subscription redirect `handleSubscriptionRedirect` before root redirect; allow `/subscription` and logout only | Route-level gate per P5-N1 |
| Onboarding | `components/pages/ManageOnboardingPage.tsx:19 [UNVERIFIED (not re-checked)],40` | Add REJECTED and APPROVED branches (§6.6.3) | i18n only |
| Register | `app/[locale]/(auth)/register/page.tsx`, `.../verify-email/page.tsx` (◐ not read) | Email-only form, generic success state, D3 form | Zod + react-hook-form, error messages as i18n keys |
| Subscription | `app/[locale]/(main)/settings/subscriptions/*` (route OQ-6 CLOSED 2026-11-09: this route is kept; `/subscription` elsewhere in this TRD means this path, Appendix B item 10) | Pricing cards from S1; launcher D5 per D-P4-2 | React Query only; no `useEffect` fetch |
| Subscription add-on (v0.2) | same route family; Add-on Management screen (canvas `pjtSY`), Settings card `BMIQW` → `pjtSY` | In-app add-on member/channel/akun (FR-118, S1 `:189-234`; design-spec-inapp v1.3 §12). Payment handed to APIBayar widget; no in-house method UI | React Query mutation; i18n keys; Business channel row disabled with note (AC-22) |
| Subscription canvas surfaces (v0.2) | `design-spec-subscription-inapp.md` v1.4: overview `BMIQW`, grid `RHLV9`, wallet modal `XwnuQ`, custom provisioning `b7uvTJ`, cancel `d7A0o`, proration preview `wG7SQ`, MUV usage card on overview | Canvas-verified surfaces. Upgrade, Invoice & Billing, Dunning/Suspend are **rebuild candidates, design not in canvas** (`design-spec-subscription-inapp.md:24-30`). See §12.1 CF-12. (v0.6: "Upgrade/Downgrade" → "Upgrade" per LOCKED no-downgrade.) | Do not build from missing canvas without a design card |
| Onboarding Channel + Add-on (v0.2) | `I7PVC` (Activate Channel), `pjtSY` (Add-on offer) | P4-N10 (§6.4.7) | React Query for add-on pricing; no hardcoded prices |
| Design sources (v0.2) | `prd/new-auth-flow/design-spec/auth-subscription-design-spec.md` v1.0 (onboarding D1..D5, verification, pending) | Canonical FE source for P1–P7 onboarding screens (0 backlinks before v0.2) | Link from §10.2 |
| Session | `app/api/auth/[...nextauth]/authOption.ts` | Add subscription claim to session; handle `SUBSCRIPTION_REQUIRED` | Tokens only via session |
| Socket | `packages/helpers` `initializeSocket` | Handle `session.terminated` event and disconnect UI | `use-socket-connection` hook |

No `useEffect` fetching, no hardcoded user-facing strings (`frontend-architecture.md`, `frontend-conventions.md`).

---

## 7. Indexes and migration

### 7.1 Indexes (new)

| Collection | Index | Reason |
|---|---|---|
| `session` | `{ refreshTokenHash: 1 }` unique sparse | Reuse lookup |
| `session` | `{ userId: 1, isActive: 1 }` | Terminate all |
| `auth` | email unique, collation `strength: 2` | X7 (after §7.2 step 4) |
| `auth` | `{ registrationSource: 1 }` | Analytics and dedup |
| `package_pricing_rules` | `{ ownerCompanyId: 1 }` unique, partial `{ isCustom: true }` | EH-006 |
| `payment_logs` | `{ billingCyclesId: 1 }` unique, partial `{ status: 'Pending' }` | P4-N4 no stacking |
| `wallet_transactions` | `referenceId` unique (exists) | Topup idempotency; billing-credit idempotency `billing-credit:{billingCycleId}` (OQ-S4-1 CLOSED 2026-11-09) |
| `company` | `{ kybUnlocked: 1 }` | CS queue |
| `muv_usage_counter` (v0.2, S1 FR-112) | `{ companyId: 1, periodKey: 1 }` unique | One counter per tenant per WIB month. `visitorCount` = sum of per-platform distinct counts, `perPlatformCount` map (§6.7.1b, v0.11). Idempotent write path |
| `muv_visitor_marker` (v0.2, S1 FR-112) | `{ companyId: 1, periodKey: 1, platformId: 1, visitorHash: 1 }` unique (v0.11, A-13 follow-up CLOSED: per platform); TTL index on `createdAt` `expireAfterSeconds: 7776000` (90 days) **[REV F-06]** | Dedup marker; duplicate key = already counted. Hot path, see §8.3. `keyId` field stores the period-pinned HMAC key id ([REV F-05]) |
| `billing_arrears_line` (v0.2, S4 FR-405) | `{ idempotencyKey: 1 }` unique, key `muv-overage:{companyId}:{periodKey}` | One overage line per company per period (AC-6) |
| `billing_arrears_line` (v0.3, FR-610, [REV F-07]) | `{ idempotencyKey: 1 }` unique, keys `addon:{subscriptionId}:{addonType}:{periodKey}` and `span-prepay:{subscriptionId}:{periodKey}` | One add-on and one span-prepay line per subscription per period; retried renewal inserts nothing new |
| `subscription_addon_audit` (v0.2, S1 FR-118) | `{ companyId: 1, createdAt: -1 }` index. **[REV F-11] Schema fields:** `{ companyId, subscriptionId, actorUserId, actorRole, action (add\|remove), addonType, quantity, effectivePeriodKey, requestId, createdAt }`, append-only, no update path. Covers owner in-app add-on and SuperAdmin provisioning (S2 §6). | Audit of in-app add-on mutations (add, remove, effective period) |
| `payment_logs` / `subscriptions` (v0.2, S1 FR-115) | `durationMonths` field (1/6/12) on `Subscription` and `PaymentLog`; index only if queried | Span-time for prepay math and renewal |
| `subscriptions` (v0.16, S5 FR-505) | `overQuotaGraceEndsAt` (Date, nullable) field; no index (read by the expiry handler by id) | Over-quota grace end (§7.4, S slice §4.5) |
| `billing_cycles` (v0.16, S5 FR-505) | Debt marker for hand-injected or rendered-service rows; field name open (S slice OQ-S5-3); `{ companyId: 1, organizationId: 1, status: 1 }` if the resubscribe read needs it | Resubscribe arrears check (§7.4) |
| manual-invoice audit (v0.16, **PM ruling 2026-11-09**) | Append-only, `{ companyId: 1, createdAt: -1 }`, fields `{ companyId, billingCycleId, actorUserId, actorRole, amount, periodKey, reason, requestId, createdAt }` ([REV F-11] precedent) | Who injected, when, amount, tenant, period |

Existing TTL/index caveat: `session.expiresAt` TTL index (`session.schema.ts:109-115` [UNVERIFIED (not re-checked)], 30 days) stays; do not change its unit.

### 7.2 Email normalization migration (P2-N5, WAJIB berurutan)

1. Deploy normalization forward fix (§6.2.4).
2. Audit script (read-only): group `toLower(trim(email))`; buckets > 1 are collisions.
3. Resolve collisions **manually** (no auto-merge). Check owner ceiling and company binding first.
4. Normalize existing rows; then create the case-insensitive unique index.

Pre-req: dry-run and backup. Highest identity risk.

### 7.3 Refresh-token hashing migration (P1-N4)

- Deploy dual-read (accept plaintext match during window, write hash).
- Plaintext sessions expire naturally or are force-logged-out at release (OQ-16 CLOSED 2026-11-09: forced re-login accepted; it happens in the separate P1 release, §11.3 RI-6).
- Remove plaintext after window. Document as release impact.
- **[REV F-20] Hash key rotation:** store a key id with the hash (`session.refreshTokenKeyId`, new field) so `serverSecret` can rotate without a mass logout: verify with the key named on the row; new sessions use the active key; retire an old key only after the longest refresh lifetime (**24h**, OQ-1/OQ-2 CLOSED, `.env.example:38`) has elapsed. Rotating without a key id logs everyone out; that is a release-impact item if it ever has to happen.
- **[REV F-20] Legacy sessions and reuse detection (X-D6):** sessions created before the migration have no `refreshTokenHash`, so reuse detection cannot compare against them. Rule: at cutover, force-revoke all sessions that still hold a plaintext `refreshToken` and have no hash once the dual-read window ends (bounded window; the window length is set in the P1 card, **24h** to match the refresh lifetime per OQ-1/OQ-2, `.env.example:38`). During the window reuse detection is explicitly **off** for legacy rows and **on** for every hashed row.

### 7.4 Subscription migration (S5, FR-501..506)

- **Scope:** every existing subscriber on a deprecated package moves to a new tier or a grandfathered Custom snapshot.
- **Mapping table** (A-4, ASSUMED): old package → nearest new tier; mapping lives in a versioned config, not code.
- **Grandfather**: subscriber whose quotas or features do not fit any tier gets `isCustom:true` snapshot with `ownerCompanyId` (S2).
- **Over-quota reconcile** (FR-505, AC-4): **OQ-S5-2 / OQ-A4 CLOSED (human ruling 2026-11-09).** A tenant whose current usage exceeds the remapped package's quota (after OQ-17 remap + grandfather) gets a **14-day grace** (config `payment.dunning.graceDays`, the same single grace number as dunning §6.5.4; ConfigService, no new constant), **H-3 and H-0 warning notices** (same offsets as dunning), and, if still over quota at expiry, a block **identical to `suspended`** (D-P5-1; owner only, routed to `/settings/subscriptions/*` per OQ-6, plus logout; members force-logged-out). No new access state: the record moves to `suspended` and the P5 gate serves it with one code path. The excess is charged **manually, outside the app**, and recorded as a **normal invoice** (`billing_cycles` row, `billing-cycles.schema.ts:54`) whose record is injected by hand instead of by the billing engine. On resubscribe (fresh start, §6.5.4) the unpaid invoice is **included** in the new invoice and the owner is **notified** (check sits in `createSubscription`, before `cancelPendingRecords` `subscription.service.ts:1259`, which would otherwise void it). Vouchers never reduce it (OQ-S6-5, §6.9.5). Full design and tests: S slice §4.5 / §4.4. **PM ruling 2026-11-09:** injection restricted to SUPER_ADMIN (OQ-S2-1 precedent) and an append-only audit row (`subscription_addon_audit` precedent, [REV F-11]); see §8.2 and §11.1.
- **Dry-run report** (AC-5) and **backup** of the subscription collection before execution (FR-506). Rollback restores from the backup (AC-6).
- Owner and member entitlement changes emit events; no access cut for active tenants (FR-504).
- Vouchers re-evaluated against new package (EC-005).

Sequence:

```mermaid
sequenceDiagram
    participant OPS as Ops script
    participant DB as payment DB
    participant BK as backup collection
    OPS->>DB: dry-run read, report remap, grandfather, over-quota
    OPS->>BK: snapshot subscription collection
    OPS->>DB: apply remap and snapshot, idempotent by subscriptionId
    OPS->>DB: verify count of deprecated subscribers equals 0
    alt verify fails
        OPS->>DB: restore from backup
    end
```

---

## 8. Observability, security, performance

### 8.1 Security

| Concern | Control | Ref |
|---|---|---|
| Refresh theft | Hashing (X-D5) and reuse detection with revoke-all (X-D6) | P1-N1, P1-N4 |
| Enumeration | Generic responses (X-D10) | P2-N3 |
| MUV visitor identifiers (v0.2, S1 FR-112) | Store only `visitorHash` = HMAC-SHA256 with a server-side key pinned per period; `keyId` stored on each marker; rotation only at a period boundary; never persist raw visitor identifiers ([REV F-05]) | §6.7.1b; PII-adjacent data |
| Add-on and MUV mutations (v0.2) | Server-side tier check via FR-120 resolver (`features[]`) for add-on channel gate; audit row per mutation | S1 AC-4 pattern, `S1:81-89` |
| Email bombing | Per-email throttle (X-D11) | P7-N3 |
| Webhook forgery | `timingSafeEqual` with length check now ([REV F-08]); HMAC plus timestamp, replay TTL >= 600 s (blocked, F-4) | F-12 |
| Replay | Idempotency on `referenceId` (topup) and `pendingIdentityId` (register) | S4 AC-2 |
| CSRF on OAuth (P8) | `state` plus PKCE, one-shot (blocked) | P8-N7 |
| Token scope | Lincah token discarded after email read | P8-N7 |
| Cross-tenant leak | Custom package unique per company, catalog filter (§6.7.2) | S2 AC-2, AC-3 |
| Privilege escalation | Owner ceiling at invite and role update (§6.3); API-key honors ceiling (P6-N8) | P3-N1, P3-N2 |
| Secrets | Never print `.env`; secrets via ConfigService; HMAC secret rotation procedure (S4 OQ-1, TBD Eng Lead) | CLAUDE.md |
| Lockout DoS | CAPTCHA or backoff; forgot-password usable while locked | P1-N10 |

### 8.2 RBAC matrix (consolidated)

| Action | Owner | Admin | Agent | Finance | SuperAdmin | Source |
|---|---|---|---|---|---|---|
| Pick or upgrade package | ✅ | ❌ | ❌ | ❌ | ✅ | S1 §6, PRD §12 |
| Cancel subscription | ✅ | ❌ | ❌ | ❌ | ✅ | PRD §12 |
| Manual expire, suspend | ❌ | ❌ | ❌ | ❌ | ✅ | S3 §6, PRD §12 |
| Reactivate from suspended = NEW subscription (owner picks package, fresh start, 2026-11-06; unpaid invoices from the previous subscription are included in the new invoice, §6.5.4, OQ-S5-2 CLOSED 2026-11-09) | ✅ | ❌ | ❌ | ❌ | ❌ | S3 FR-303, PRD-subscription-redesign v0.10 |
| Inject a manual invoice record (over-quota charge, §7.4) — **PM ruling 2026-11-09** | ❌ | ❌ | ❌ | ❌ | ✅ | OQ-S5-2 ruling 2026-11-09; precedent OQ-S2-1 (SUPER_ADMIN only) |
| Provision custom, set flags | ❌ | ❌ | ❌ | ❌ | ✅ | S2 §6 |
| Toggle `kybUnlocked` | ❌ | ❌ | ❌ | ❌ | ✅ (SuperAdmin / CS) | P6 §5 |
| Issue credit note | ❌ | ❌ | ❌ | ✅ | ✅ | S6 §5 |
| Invite / role update | per `MemberSettingPermission` + ceiling | — | — | — | — | P3 §5 |
| Session list / terminate | self only | self only | self only | self only | self only | P1 §5 |

### 8.3 Performance (NFR-001)

- Gateway guards (JWT, API-key, WS) read Redis only. No new DB hit per request.
- Ceiling cache TTL 1h, invalidated on `ROLE_CHANGED`.
- Subscription key TTL is **60 s** plus event refresh ([REV F-13]; was "proposed 5m", now single value matching P5 OQ-P5-3). On miss or Redis error the gate fails closed (§6.5.1).
- Broadcast send hot path: no new DB read except the already-existing wallet atomic deduct (§6.4.2). Reserve-then-deduct must be benchmarked (F-3).
- MUV counter (v0.2, v0.11): one `muv_visitor_marker` insert per inbound event on its own platform (dedup per platform; `platformId` resolved from `channel.platform`). **[REV F-06]** Hot-path budget: marker insert plus counter `$inc` in one transaction ([REV F-03]) must fit a p95 of 20 ms added per inbound event (provisional, to be replaced by the NFR-001 benchmark before enabling). The marker index is the cost driver; counter writes are per-company, so it is a per-tenant hotspot under burst traffic. Batching counter increments reduces contention but breaks the single-transaction invariant; if batched, the counter becomes a cache and `visitorCount` is derived from a marker count by the reconcile job ([REV F-03] option b). Marker write owner: the inbound pipeline in conversation-service ([REV F-17]; confirm in the FR-112 card).

### 8.4 Observability

- Structured logs with `companyId`, `userId`, `sessionId`, `referenceId`, `event`.
- Metrics: `refresh_reuse_detected_total`, `topup_duplicate_webhook_total`, `subscription_gate_blocked_total{route,layer}`, `socket_disconnect_total{reason}`, `reactivate_members_failed_total`.
- Alerts: any `refresh_reuse_detected` spike; wallet balance < 0 (should be impossible; alert if seen).

---

## 9. Testing strategy (mapped to test plan)

No test results are asserted here. Scenario IDs follow the test plan (`SIX-AUTH-NNN` to be assigned when cases are generated).

### 9.1 Batch 2 — Session hardening (test plan batch 6)

Covers P1-N1, P1-N2, P1-N4, P1-N6, P1-N11. Harness: event harness for socket disconnect; API test for reuse; DB inspect for hash (non-UI).

### 9.2 Batch 4 — Register pipeline (test plan batch 4)

Covers P2-N1..N11. Negative: enumeration parity, rate limit, token binding, expired token. E2E candidate: register → verify → D3 → Pilih Paket (Playwright, per test plan §7).

### 9.3 RBAC ceiling (test plan batch 3)

Covers P3-N1..N4 with API role matrix (owner-permission subset cases, SUPER_ADMIN bypass, reconcile-on-drop event harness P3-N3).

### 9.4 Money (test plan batch 1, P0)

Covers P4-N1 and S4 FR-401..404. Concurrency: send the same `Paid` webhook twice concurrently; assert `token` delta equals amount exactly once. **[REV F-02] Crash-safety ACs (required):** (1) kill the process after the status write but before `updateToken`; on restart assert the transaction rolled back and token is unchanged; (2) send two concurrent `Paid` webhooks — only one credit applied. Webhook signature tests blocked on F-4. Regression for R4-1..R4-8 is mandatory before any ship (test plan §4).

### 9.5 Gating (test plan batch 5, HIGHEST)

Covers P5-N1..N12, R5-1..R5-5, D-P5-1. Matrix: owner/member × never-subscribed/ACTIVE/H-10/grace/expired/suspended. Route coverage: all routes except `/subscription` and logout blocked (P5-N1). API-key and WS negative cases. Perf: guard latency with cache hit (P5-N12). **[REV F-01]** Additional required test: REST API-key call with a hot (cached) `API_KEY:*` entry for a company whose subscription has expired → must return 403 `SUBSCRIPTION_REQUIRED`. This verifies the subscription check runs before the cache-hit early return. **[REV F-13]** Fail-closed tests: (a) `SUBSCRIPTION:{companyId}` missing and payment-service unreachable → deny; (b) Redis error on the gate read → deny and `subscription_gate_blocked_total{reason="cache_unavailable"}` increments. **[REV F-12]** Owner-exclusion tests: expiry leaves the owner member row and owner auth active; reactivation restores only rows with `deactivationReason = SUBSCRIPTION_EXPIRED` and leaves an admin-deactivated member inactive. **[REV F-10]** Resolver precedence rows: Basic with 0 add-ons (tier limit only); Basic with N channel-open add-ons (tier + N); Pro boolean granted only by add-on; Business with a channel-open add-on (still denied, AC-22).

### 9.6 Bug-fix quick wins (test plan batch 2)

P6-N9 REJECTED / APPROVED E2E; P1-N3 unit test that `expiresAt` equals `now + <refresh lifetime (24h in prod)>` in ms (regression for C-2); P7-N3 throttle test.

### 9.7 Custom and recovery (test plan batch 7)

P6-N1..N8, P7-N1..N4. Custom isolation (AC-2, AC-3 S2).

### 9.8 Lincah (test plan batch 8) — BACKLOG (PM 2026-11-09)

Cannot run until the Lincah contract is received (P8 BACKLOG, F-1). Placeholder cases only; no executed results.

### 9.9 Migration

S5 dry-run report verification (AC-5), rollback test (AC-6), email normalization collision audit (P2-N5 step 2). Over-quota (v0.16, OQ-S5-2): grace and notices, clear-on-compliance, `suspended` at expiry, resubscribe keeps the unpaid invoice and carries it as arrears, voucher does not reduce it, abandoned draft still swept (S slice §4.4 item 4).

---

## 10. Acceptance traceability (PRD → how verified)

Legend: **T** = automated test (§9), **M** = manual, **B** = blocked (§12.2), **I** = inspection or config. Full case mapping lives in the test plan.

| PRD ID | TRD section | Verification | Status |
|---|---|---|---|
| P1-N1 | §6.1.5, X-D6 | T API reuse → 401 and all sessions removed | Designed |
| P1-N2 | §6.11 session | T `GET /me` gate on bootstrap | Designed |
| P1-N3 | §5 X-D1, §6.1.3 | T unit test `expiresAt` = now + refresh lifetime (24h prod) ms | Designed (bug fix **P0**, OQ-P1-9 CLOSED 2026-11-09; GOV-1 still applies) |
| P1-N4 | X-D5, §7.3 | I DB inspect no plaintext | Designed |
| P1-N5 | R1-5 | T reason toast | Existing, regression |
| P1-N6 | §6.1.2 | T list, terminate, logout-all, socket cut | Designed |
| P1-N7 | §6.1 (self deactivate kept) | T login blocked | Existing (`auth.controller.ts:612` [UNVERIFIED (not re-checked)]) |
| P1-N8 | X-D3 | T duplicate event idempotent, missing event reconcile | Designed |
| P1-N9 | §6.1.1 | T boundary idle (30 m) and absolute (8 h) | Decided (OQ-P1-1) |
| P1-N10 | §8.1 | T lockout, forgot-password works | Designed |
| P1-N11 | X-D4 | T socket disconnect on 4 event types | Designed |
| R1-1..R1-6 | §2.2, §9.1 | Regression | Protected |
| P2-N1 | §6.2.2, §6.2.5 | T complete-registration success and token rejection | **Designed; proto new** |
| P2-N2 | §6.2.2 | T register body email only; breaking change list | Designed |
| P2-N3 | X-D10 | T response parity | Designed |
| P2-N4 | X-D11 | T 1/60s, 5/h, per-IP | Designed |
| P2-N5 | §6.2.4, §7.2 | T `User@X` equals `user@x`; migration audit | Designed |
| P2-N6 | §6.2.3 | T token of flow A invalid on flow B | Designed |
| P2-N7 | §6.2.3 | T pending no login, TTL expiry | Designed |
| P2-N8 | §6.2.3, OQ-13 | T enum and conditional Other | Designed (OQ-13 CLOSED 2026-11-09) |
| P2-N9 | §6.2.1, D-P2-1, §4 F-5 | T non-custom APPROVED, custom WAITING | **Ship-order gated** (F-5) |
| P2-N10 | X-D11, §8.1 | T hook present, enable on abuse | Designed |
| P2-N11 | §6.2.2 | T link does not auto-login | Designed |
| R2-1..R2-5 | §2.2 | Regression | Protected |
| P3-N1 | §6.3.1, §6.3.3 | T invite over ceiling → 403 | Designed |
| P3-N2 | §6.3.2 | T update role over ceiling → 403 | Designed |
| P3-N3 | §6.3.2 | T owner permission drop → strip, re-sync `RoleInfo`, ROLE_CHANGED | Designed |
| P3-N4 | OQ-7 | T SUPER_ADMIN bypass | Designed (OQ-7 CLOSED 2026-11-09: bypass) |
| P3-N5 | §6.11, `GetOwnerCeiling` | T dropdown filtered | Designed |
| P3-N6 | X-D11, §8.1 | T hook | Designed |
| P3-N7 | §6.3.4, §6.5 | T member blocked when owner blocked | **Decided** (OQ-P3-5: invite requires ACTIVE subscription) |
| P3-N8 | §6.2.3 | T member fullName required | Existing |
| R3-1..R3-6 | §9 | Regression | Protected |
| P4-N1 | §6.4.1 (= S4 FR-402; traced once in the FR-402 row below) | T concurrency double webhook; T crash between status write and credit ([REV F-02]) | Designed (**P0**), OQ-10 closed |
| P4-N2 | §6.4.4 | T reconcile | **Not used** (F-2 ASSUMED, PM 2026-11-09); P4-N3 TTL is the design |
| P4-N3 | §6.4.4 | T TTL expiry processor by-age (24h TTL, 15-min sweep, slot release) | Designed (OQ-21 CLOSED 2026-11-09) |
| P4-N4 | §6.4.4 | T no stacking | Designed |
| P4-N5 | §6.4.4 | T cancel → Cancelled | Designed |
| P4-N6 | §6.4.5, D-P4-2 | I launcher, no method list | Designed |
| P4-N7 | §6.11 | T landing preselect single use | Designed (new intent store) |
| P4-N8 | §6.5.6 | T copy aligned, renew cancels reminder | Partly existing (`payment.service.ts:729` [UNVERIFIED (not re-checked)]) |
| P4-N9 | §6.4.6, S1 | T prices shown | **B** on OQ-14 |
| R4-1..R4-8 | §6.4.5 | Regression, money | Protected |
| P5-N1 | §6.5.1, §6.11 | T every route except /subscription blocked | Designed |
| P5-N2 | X-D2, §6.5.1 | T claim present; staleness bound | Designed |
| P5-N3 | §6.5.2, D-P5-1 | T owner login then /subscription; member force-logout; T owner row stays active, only `SUBSCRIPTION_EXPIRED` rows reactivated ([REV F-12]) | Designed |
| P5-N4 | §6.5.2 | T reason toast | Designed |
| P5-N5 | §6.5.2 | T subscription return → members reactivated | Designed (new RPC) |
| P5-N6 | §6.5.6 | T banner at H-10 | Designed |
| P5-N7 | §6.5.1 | T never-subscribed → /subscription; T fail-closed on miss or Redis error ([REV F-13]) | Designed; **must precede P2-N9** (F-5) |
| P5-N8 | §6.5.1 | T API-key denied when not ACTIVE, including a cached `API_KEY:*` hit ([REV F-01]) | Designed |
| P5-N9 | §6.5.1 | T WS API-key denied | Designed |
| P5-N10 | X-D4 | T socket cut on subscription.expired | Designed (shared with P1-N11) |
| P5-N11 | §6.5.6 | I copy alignment | Designed; copy OQ-P5-1 |
| P5-N12 | §8.3 | Perf: guard latency with cache | Designed |
| R5-1..R5-5 | §6.5 | Regression | Protected |
| P6-N1 | §6.6.1 | T entry only when ACTIVE | Designed |
| P6-N2 | §6.6.1 | T KYB locked until CS | Designed |
| P6-N3 | §6.6.2 | T toggle by SuperAdmin only | Designed |
| P6-N4 | §6.6.4 | T assign replaces tier, old CANCELLED | Designed (new endpoint) |
| P6-N5 | §6.7.2 | T isolation | Designed |
| P6-N6 | §6.6.2 | T flag set and reflected | Designed |
| P6-N7 | §6.6.2 | T reuse engine | Designed; endpoint expose needed (R6-7) |
| P6-N8 | §6.5.1 | T API-key honors ceiling and flag | Designed |
| P6-N9 | §6.6.3 | T E2E REJECTED and APPROVED | Designed (**P0**) |
| P7-N1 | §6.10.2 | T two-way confirm | Designed (new feature) |
| P7-N2 | §6.10.2 | T token binding | Designed |
| P7-N3 | §6.10.1 | T throttle | Designed (**P1 bug**) |
| P7-N4 | §6.10.2 | T company and subscription unchanged | Designed |
| R7-1..R7-4 | §2.2 | Regression, reset 30 min | Protected |
| P8-N1..N10 | §6.8 | — | **BACKLOG** (F-1, OQ-4) |
| D-P8-1..3 | §6.8 | Decision record | Locked by user; implementation blocked |
| FR-101..106, FR-108..110 | §6.7.1 | T seed and tier guard | Designed (FR-107 has its own row below) |
| FR-120 | §6.7.3, X-D7 | T pure resolver unit tests | Designed |
| FR-201..207 | §6.7.2, §6.6.4 | T isolation, duplicate, RBAC | Designed (GAP fields) |
| FR-301 | §6.5.3 | T enum transitions | Designed (**conflict** §12.3) |
| FR-302 | §6.5.4 | T dunning schedule (H-3/H-0, grace +14, suspend +14) | **Decided** D3 2026-11-05 (OQ-8 closed); **updated 2026-11-06 (PM LOCKED):** `suspended` at +14 from due date is final; `terminated` removed; grace +14 |
| FR-303 | §6.5.1 | T route-lock | Designed |
| FR-304 | §6.5.3 | T cancel at period end | Designed |
| FR-305 | §6.5.3 | T manual expire audit | Existing endpoint (`payment.controller.ts:518` [UNVERIFIED (not re-checked)]) |
| FR-306 | §6.5.3 | T toggle auto-renew | **Open** (A-7) |
| FR-307 | §6.5.4 | T grace defined (PRD dunning schedule governs) | **Decided** D3 2026-11-05 (OQ-8 closed) |
| ~~FR-308~~ | ~~§6.5.3~~ | ~~T downgrade on day 1~~ | **REMOVED 2026-11-06 (LOCKED PM): no downgrade package (A-10 removed).** Guard `LOWER_PACKAGE_NOT_ALLOWED` rejects any reduction. |
| FR-401 | §6.4.2 | T no negative balance under concurrency; T reserve, per-recipient deduct, release, crash sweeper ([REV F-16]) | Partial (wallet atomic); reserve contract specified, sizing still F-3 |
| FR-402 | §6.4.1 | T double webhook credit once; T crash between writes ([REV F-02]) | Designed (**P0**) |
| FR-403 | §6.4.3 | T HMAC and replay; T `timingSafeEqual` plus length check, replay TTL >= 600 s ([REV F-08]) | **B** (F-4) for HMAC; interim compare fix not blocked |
| FR-404 | §6.9 | T per-channel delivered table | ✖ channel code not verified |
| FR-501..506 | §7.4 | T dry-run, rollback, zero deprecated; T FR-505 over-quota grace, `suspended` at expiry, unpaid invoice kept and carried on resubscribe (S slice §4.4 item 4) | Designed; mapping open (A-4); over-quota CLOSED (OQ-S5-2, v0.16) |
| FR-405 (S4 v0.2) | §6.9.1 | T AC-6 MUV overage once per period on next invoice; T AC-7 overage 0 creates no line; T late event after close goes to next period, close snapshot stored ([REV F-04]) | Designed (money path; counter input A-13 RESOLVED Rule A v0.5) |
| FR-111 (S1 v0.3) | §6.7.1a, §6.9.1 | T AC-6/AC-8 overage Rp 300 × (MUV − quota); not wallet deduct | Designed; counter input A-13 RESOLVED (Rule A, v0.5) |
| FR-112 (S1 v0.3) | §6.7.1b | T counter unique per companyId+periodKey; reset 00:00 WIB day 1; T kill between marker insert and `$inc` gives count = distinct markers ([REV F-03]); T key rotation at boundary only ([REV F-05]); T marker TTL 90 d ([REV F-06]); T per-platform dedup: same sender on platforms A and B gives +2, same sender twice on platform A (or on two accounts of platform A) gives +1, `visitorCount` = Σ `perPlatformCount` | Designed; A-13 RESOLVED + A-13 follow-up CLOSED (v0.11, per platform) |
| FR-113 (S1 v0.3) | §6.7.1a | T add-on channel-open gate Basic/Pro only; Business disabled (AC-22) | Designed |
| FR-114 (S1 v0.3) | §6.7.1a | T add-on akun max per type (AC-14), only open types (AC-15) | Designed |
| FR-115 (S1 v0.3) | §6.7.1c | T span-time 1/6/12 subtotal = units × base (6→5, 12→10) | Designed; A-14 CLOSED (v0.6): mid-term rules in §6.7.1c |
| FR-116 (S1 v0.3) | §6.7.1a, §6.4.7 | T AC-16 WA Web locked + exactly 1 extra | Designed |
| FR-117 (S1 v0.3) | §6.7.1a | T initial channel immutable after activation | Designed |
| FR-118 (S1 v0.3) | §6.7.1a, §6.11 | T AC-19..23 in-app add-on, effective next period; T every mutation writes an append-only `subscription_addon_audit` row with actor ([REV F-11]) | Designed (FE screen + BE mutation) |
| FR-107 (S1 v0.3) | §6.7.1a | T AC-13 member stepper max 100, AC-17/21 price = active tier | Designed |
| P4-N10 (P4 v0.2) | §6.4.7 | T activation then optional add-on before D5 | Designed |
| P4-N11 (P4 v0.2) | §6.4.7, §6.7.1c | T D4 span picker; D5 effective price | Designed |
| P4-N12 (P4 v0.2) | §6.4.7 | T MUV and overage disclosed on D4/D5, no charge at subscribe | Designed |
| FR-601..605, FR-607 | §6.9 | T per AC-1..5, AC-7 | Designed; PRD addendum needed for patches. FR-606 is traced in its own extension row below (one row per FR) |
| FR-606 (S6 v0.2, ext) | §6.9.2 | T BROADCAST and MUV reset 00:00 WIB day 1 | Designed; **B** on code conflict §12.1 for BROADCAST anchor |
| FR-608 (S6 v0.2) | §6.9.3 | T AC-8 MUV 520/500 → Rp 6.000 line, PPN applied | Designed |
| FR-609 (S6 v0.2) | §6.9.4 | T AC-9 Pro 12 bln = 10 × 699k, PPN on net; T renewal re-run inserts one span-prepay line ([REV F-07]) | Designed |
| FR-610 (S6 v0.2) | §6.9.3 | T AC-10 add-on lines separate and taxable; T renewal re-run inserts one line per `addon:{subscriptionId}:{addonType}:{periodKey}` ([REV F-07]) | Designed |
| NFR-001 | §8.3 | Perf and cache | Designed |
| NFR-002 | §6.4, X-D5 | Atomic and idempotent mutations | Designed |
| NFR-003 | §8.1 | HMAC | **B** (F-4) |
| NFR-004 | §7.4 | Reversible and dry-run | Designed |
| EH-001..006 | §6.4.1, §6.4.3, §6.7.2, §6.3, §6.7.3 | Per EH row | Designed |
| EC-001..005 | §6.4.2, §6.9, §7.4 | Per EC row | Designed |
| D-P2-1 | §6.2.1, §11 F-5 | Ship-order | **Decided** D2 2026-11-05: ships only after P5-N7 (feature-flagged) |
| D-P5-1 | §6.5.2 | Owner vs member | Locked (PM) |
| D-P6-1..3 | §6.6 | Replace, manual toggle, hybrid RBAC | Locked (PM) |

---

## 11. Open questions and decisions needed from the human

Product and policy items are listed, not decided. Technical proposals are marked with their default.

### 11.0 Governance risk (read first)

**GOV-1 (High, process):** All 7 auth PRDs and 6 subscription sub-PRDs are PRE-BRIEF. The PM bypassed `change_intake_brief`, `reviewer_gates` (Gate A), and `requirement_package_freeze` (`00-index-dependency-map.md:10-18`, decision 2026-10-29). The P0 money fixes are allowed to proceed as bug fixes. Everything else is design and **must not** be implemented from this TRD before Brief → Gate A → Freeze. Risk: requirements change after freeze and the TRD goes stale. Mitigation: freeze the TRD version with the PRD reconcile.

### 11.1 Blocking decisions (from the analyst / PM)

| ID | Question | Why it matters | Default in PRD |
|---|---|---|---|
| **OQ-A1** | ~~Where does the current-state analysis live? Workspace only, or `research/`?~~ **CLOSED (human ruling 2026-11-09): the current-state analysis stays in the task WORKSPACE** — not `research/` and not `trd/`. | Folder ownership (`trd/README.md`) | **Task workspace (CLOSED)** |
| **OQ-1** | ~~Production `JWT_REFRESH_EXPIRATION`: 24h or code default 7d?~~ **CLOSED (human ruling 2026-11-09): 24h — keep current production behaviour.** `.env.example:38` sets `JWT_REFRESH_EXPIRATION=24h`; `'7d'` at `jwt-token.service.ts:48` is only the env-absent fallback. Prod = 24h; this is the real daily re-login (C-5 resolved). | Source of truth: `.env.example:38` | **24h (CLOSED)** |
| **OQ-2** | ~~Intended refresh lifetime for product: 7d or 24h?~~ **CLOSED (human ruling 2026-11-09): 24h** (same as OQ-1; keep current production behaviour). | Same as OQ-1 (`.env.example:38`) | **24h (CLOSED)** |
| **OQ-3** | Is the owner also a `member` row? | Determines whether expiry deactivates the owner today (R-4) | **CLOSED (v0.3, [REV F-12]) from code: YES.** `createMemberOnRegister` (`member.service.ts:552`, `:583-591`) creates the owner member row (role ADMIN, `isActive: true`) on `COMPANY_ROLES_CREATED` (`user.controller.ts:253`). `deactivateOrganizationMembers` therefore deactivates the owner today (`member.repository.ts:638-646` has no owner filter). Exclusion key: `member.user !== company.owner.userId` (`company.schema.ts:20-26`, X-D8). |
| **OQ-4** | Lincah IdP name and contract | Name collision with the shipping adapter (R-8); P8 BACKLOG (PM 2026-11-09) | Assumed separate, no contract |
| **OQ-5** | **DECIDED 2026-11-05 (D2, human): gate first.** Non-custom skip-approval (P2-N9) ships only after P5-N7 has landed. | §12.2 F-5 | Closed (ship order) |
| **OQ-6** | ~~Subscription route `/subscription` (PRD) vs `/settings/subscriptions/*` (code)~~ **CLOSED (human ruling 2026-11-09): keep the existing code route `/settings/subscriptions/*`.** No FE route migration and no `proxy.ts` route change. The PRD `/subscription` is a PRD defect to be corrected on the PRD side (flagged for PM; `prd/` out of scope here). See CF-5. | — | **`/settings/subscriptions/*` (CLOSED; PRD to be amended)** |
| **OQ-7** | ~~SUPER_ADMIN ceiling bypass wording~~ **CLOSED (human ruling 2026-11-09): SUPER_ADMIN bypasses the member ceiling** (P3-N4 guard design, as written). | Guard design (P3-N4) | **Bypass (CLOSED)** |
| **OQ-8** | **CLOSED 2026-11-05 (D3, human):** PRD dunning schedule (S3 FR-302, A-8) governs; amended 2026-11-06: H-3/H-0, grace +14, suspend +14. The +10-day grace (R5-1) is retired as the target and logged as a migration item. | Gate behavior and reminder copy | Closed |
| **OQ-22a** | ~~S3 FR-302 +14 offset: what does it trigger?~~ **CLOSED (PM FINAL, 2026-11-06), amended 2026-11-06 (PM LOCKED):** `suspended` at +14 from due date is the final state. `terminated` is removed (no +30 step). Grace is +14 (not +7). | S3 dunning config | Closed |
| **OQ-9** | ~~Single socket-disconnect owner for P1 and P5~~ **CLOSED (human ruling 2026-11-09): ONE shared socket-disconnect consumer serves both P1 and P5** (X-D4). Decision closed on "shared, not split"; the owning service is named on the P1/P5 FR card. | Avoid double build (X-D4) | **Shared, one consumer (CLOSED)** |
| **OQ-10** | Topup fix approach: conditional transition in a Mongo transaction (A, recommended) or pre-check (B) | P0 implementation choice (§6.4.1). Mongo transactions need a replica set (◐ confirm) | **CLOSED (v0.3, [REV F-02]):** deployment runs a 3-member replica set (`backend/devops/cluster.yaml:158-166`, `backend/devops/deploy-mongodb.sh:4`); payment-service already uses transactions (`:306-307`, `:352-353`). Option A is mandatory. Option B rejected. |
| **OQ-11** | ~~Invalidate other sessions on email change~~ **CLOSED (human ruling 2026-11-09): YES — invalidate the user's other sessions on email change** (consistent with OQ-P7-3/P7-4: owner-initiated, two-way confirmed). | Security default | **Yes (CLOSED)** |
| **OQ-12** | ~~Accept one-time mass re-login at release (refresh hashing and email normalization)~~ **CLOSED (human ruling 2026-11-09): YES — accepted,** AND P1 ships in its OWN release, separate from the subscription-gating release. See §11.3 RI-6 (interacts with RI-4). | Release comms | **Yes; P1 released separately (CLOSED)** |
| **OQ-13** | ~~`businessCategory` 18 values plus Other: final list~~ **CLOSED (human ruling 2026-11-09): the PRD's 18 values plus `OTHER`** (list in P2 §6.2.3 / §3 of the P2 phase file). | Schema | **PRD 18 + Other (CLOSED)** |
| **OQ-14** | Plan prices and quotas (199k / 699k / 1.499k; members 2/3/5; add-on 99/149/199k) | Blocks S1 seed. Source is an image | **CLOSED (v0.2, 2026-11-05)**: names, base prices, add-on member prices LOCKED by PM 2026-11-04 (P4 v0.2 P4-N9 `P4:73, 181`; 00-MASTER §4 `:150`; S1 v0.3 FR-101 `S1:75`). Quota table MUV 300/500/1000 also PRD-fixed (S1 FR-102 `S1:76`). Not closed: MUV-Q (below) |
| **OQ-NEW-A13** | MUV "unique visitor" dedup definition across channels (v0.2) | Counter input for FR-111/112 and the billing amount (money path) | **CLOSED (v0.5, 2026-11-06): Rule A**, LOCKED by PM. Distinct inbound sender; identity key = `sender.referenceId`. **Follow-up CLOSED (v0.11, 2026-11-09): per PLATFORM, keyed by `platformId`**; dedup within one platform only, summed across platforms; one person on N platforms = N (§6.7.1b, A-13 follow-up row). The v0.5 per-channel granularity wording is superseded |
| **A-13 follow-up** (v0.5; CLOSED v0.11) | MUV channel granularity: is "channel" a connected channel instance or a platform type? | Marker key and counter map key (§6.7.1b) | **CLOSED (human ruling 2026-11-09): per PLATFORM, keyed by `platformId`** (the ObjectId of the `Platform` doc referenced by `channel.platform`), not `channelId` and not a free-text `channelType`. Marker key, counter map (`perPlatformCount`) and index now use `platformId` (§6.7.1b). Billing consequence: one person on two WhatsApp accounts of the same tenant counts ONCE (LOWERS billed MUV). Rule A itself is unchanged. |
| **OQ-NEW-A14** | Span-time behaviour on upgrade, mid-term cancel (v0.2). Downgrade part CLOSED 2026-11-06 (LOCKED PM: no downgrade package). | §6.7.1c proration; FR-115 | **CLOSED (v0.6, 2026-11-06, PM LOCKED)**: cancel mid-term = no refund, no credit, access to end of paid period, no renewal. Upgrade mid-term = prorata of remaining days of current period via `calculateProrata`, charge = price difference for remaining days. No downgrade (PRD LOCKED). **Residual 'current period' detail CLOSED (human ruling 2026-11-09): `totalDays` = the FULL PAID SPAN** (e.g. ~365 days for 12 months), not the calendar month of the transaction date. GAP recorded in §6.7.1c: `calculateProrata` must accept the span as input (it currently derives a calendar month at `payment.service.ts:1240-1244`). |
| **OQ-NEW-BC** | Broadcast model: stay flat Rp 100/msg or convert to quota + overage (v0.2) | FR-108 separate entity; S4 FR-405 | **CLOSED (v0.4, 2026-11-06)**: flat Rp 100/msg LOCKED by PM (00-MASTER §5 `:163`; PRD-subscription-redesign v0.3 A-15) |
| **OQ-NEW-MUVQ** | Basic MUV quota 300 vs free 300: intended or artefact? (v0.2) | MUV overage math for Basic | **CLOSED (v0.4, 2026-11-06)**: Basic MUV quota 300 LOCKED as intended by PM (00-MASTER §5 `:164`; PRD-subscription-redesign v0.3 A-16) |
| **OQ-S6-5** (v0.2, v0.8 DECIDED, v0.11 detail CLOSED) | Invoice assembly order: (1) referral credit, (2) carried arrears, (3) voucher after arrears, (4) PPN, (5) grand-total guard; voucher caps base line at Rp 0 (§6.9.5 and slice §5.3). Open detail: does the voucher ever reduce the arrears line? | PM 2026-11-06 (S6 §8 `S6-billing-contract.md:96`) | **CLOSED (human ruling 2026-11-09): NO — a voucher never reduces the arrears line.** Arrears are always paid in full; the voucher caps the base line at Rp 0 only. Assembly order unchanged. S6 billing ordering; FR-601/602/607/608 |
| **OQ-NEW-A2/A4** | Max member 100 same for all tiers (A2); channel start WA Web + 1 for all tiers (A4) (v0.2) | §6.7.1a, FR-107, FR-116 | **CLOSED (v0.8, 2026-11-06, PM): confirmed as written.** A2 max 100 members all tiers; A4 channel start WA Web + 1 all tiers (S1 §11.4 `S1:184-188`) |
| **OQ-15** | ~~Does the owner count toward quota?~~ **CLOSED (human ruling 2026-11-09): NO — the owner does NOT count toward the member quota.** Quota math for the 2/3/5 member tiers: a Basic tenant (quota 2) may have the owner **plus** 2 members (3 seats total); Pro (quota 3) = owner + 3; Business (quota 5) = owner + 5. | Quota math (money/limit path) | **No, outside owner (CLOSED)** |
| **OQ-16** | ~~Forced re-login acceptable for refresh hashing~~ **CLOSED (human ruling 2026-11-09): YES — accepted** (see OQ-12 and §11.3 RI-6; the one-time mass re-login lands in the separate P1 release). | Release | **Yes (CLOSED)** |
| **OQ-17** | Migration policy for existing subscribers: remap plus grandfather | Money and access (S5) | **CLOSED (v0.8, 2026-11-06, PM): remap + grandfather** (ASSUMED tag removed). Over-quota reconcile detail CLOSED v0.16 (OQ-S5-2 / OQ-A4, §7.4). **Mapping table BLOCKED on OQ-S5-1 (PM answer 2026-11-10, C1 = c; recorded v0.22):** policy stays LOCKED; the table is NOT drafted and no package mapping is invented here. Input 1: the runtime list of active legacy packages (OQ-S5-1, engineer code-tracing with production read access, not a PM decision). Input 2: the PM maps each legacy package to a new tier (remap) or marks it grandfather (Custom snapshot). FR-506 dry-run and reversibility stay mandatory. Timing of the table need (B3) and owner of the legacy-list pull (B4) are tracked in PRD §21.7 | **Policy LOCKED. Table BLOCKED (OQ-S5-1)** |
| **OQ-S5-2 / OQ-A4** | ~~Over-quota reconcile at migration: grace vs grandfathered quota (PRD A-4)~~ | Money and access (S5 FR-505) | **CLOSED (human ruling 2026-11-09).** 14-day grace (`payment.dunning.graceDays`), H-3/H-0 notices, then block identical to `suspended` (D-P5-1; owner to `/settings/subscriptions/*` per OQ-6). Excess charged manually outside the app, recorded as a normal invoice injected by hand. On resubscribe the unpaid invoice is included and the owner is notified. Vouchers never reduce it (OQ-S6-5). Fresh start governs the subscription, not the debt (§6.5.4). Cross-refs: OQ-17, OQ-S6-5, OQ-6, D-P5-1. Design: §7.4, S slice §4.5. **PM ruling 2026-11-09:** SUPER_ADMIN-only injection (OQ-S2-1 precedent) and an append-only audit row (who, when, amount, tenant, period; [REV F-11] precedent). |
| **OQ-18** | ~~Refresh reuse grace window (X-D6), e.g. 10 to 30 seconds~~ **CLOSED (human ruling 2026-11-09): 30 seconds** (X-D6 multi-tab false-positive window; value fixed at 30s). | False-positive risk | **30s (CLOSED)** |
| **OQ-19** | ~~Subscription claim staleness: accept ≤15m for FE `proxy.ts`~~ **CLOSED (human ruling 2026-11-09): accept ≤15 minutes for the FE `proxy.ts` claim,** with real enforcement via the Redis gate (X-D2). This does not weaken the fail-closed §6.5.1 rule ([REV F-13]); the 15m applies to the FE claim only. | Architecture | **≤15m FE claim, Redis enforces (CLOSED)** |
| **OQ-20** | ~~Orchestrator of complete-registration (gateway vs auth-service)~~ **CLOSED (human ruling 2026-11-09): the GATEWAY orchestrates complete-registration** (§6.2.2). | §6.2.2 | **Gateway (CLOSED)** |
| **OQ-21** | ~~Pending-payment TTL value and cron schedule (P4-N3)~~ **CLOSED (human ruling 2026-11-09): pending-payment TTL = 24h, sweeper cron = every 15 minutes.** Both are config under a `payment.*` env key read via ConfigService (F-19 precedent), e.g. `payment.pendingTtlHours` = 24 and `payment.pendingSweepCron` = `*/15 * * * *`. A `Pending` payment older than 24h is expired by the sweeper; on expiry the sweeper releases the slot it reserved — for voucher-backed subscribe flows that means deleting the PENDING voucher redemption and decrementing the voucher global-usage counter (`VoucherService.releasePendingRedemptions`, `voucher.service.ts:945-964`), restoring the voucher quota. See §6.4.4 / P4-N3. | Config `payment.*` | **TTL 24h, cron every 15 min (CLOSED)** |
| **OQ-22** | Dunning / grace numbers: grace +14 (features active), suspend +14 from due date, final (PM LOCKED 2026-11-06). No +30, no `terminated`. | S3 | A-8 |
| **OQ-23** | Is a never-subscribed tenant allowed to invite members before paying (OQ-P3-5)? | Member gating | **DECIDED (v0.4, 2026-11-06, PM): NO.** Invite requires an ACTIVE subscription. P3-N7 gate |
| **OQ-P7-3** | Who may change email: owner, member, or both? | Email change scope (P7 slice §3.2) | **CLOSED (v0.6, 2026-11-06, PM LOCKED):** owner can change the owner's own email; owner can change a member's email. |
| **OQ-P7-4** | Owner changes a member's email: does the two-way confirmation (old + new email) still apply? | P7 slice §3.2 | **CLOSED (human ruling 2026-11-09): YES.** Confirm from BOTH the member's old address and the new address, same as an owner changing their own email. |
| **OQ-P7-5** | Member self-service email change (member changes own email) | P7 slice §3.2 | **CLOSED (human ruling 2026-11-09): NO.** Members cannot change their own email; email change stays owner-only (consistent with OQ-P7-3). |
| **OQ-P1-2** | ~~Default logout = this device only (change from as-built "delete all")?~~ **CLOSED (PM ruling 2026-11-09): plain logout ends THIS device's session only.** Explicit `LogoutAllSessions` ('log out everywhere') added (P1-N6). Behaviour change: release note required, routed to OQ-R3. Security impact stated in CHANGELOG-v0.18 §3. Escalated, not resolved: `USER_LOGGED_OUT` consumer (CHANGELOG-v0.18 §8 E-1). | Changes behavior of logout and the security posture on shared or lost devices (P1-N6) | **This device only (CLOSED)** |
| **OQ-P7-2** | ~~Frequency limit for email change (PRD default: 1 per 24 h, anti-abuse)~~ **CLOSED (PM ruling 2026-11-09): one email change per account per 24 hours**, configurable as `auth.emailChange.minIntervalHours` (= 24), not hardcoded. Counting point and window type are DERIVED, PM to confirm (CHANGELOG-v0.18 D-1). | Anti-abuse on P7-N1 | **1 per 24 h per account (CLOSED)** |
| **OQ-P1-9** | Priority of P1-N3 (`expiresAt` unit bug): PRD §9 says P2; TRD said "bug fix P0" | Release order; the bug is live in production (C-2 / C-P1-1) | PRD §9 P2 | **CLOSED (human ruling 2026-11-09): P0 bug fix.** The TRD framing wins over PRD §9. Login sets `expiresAt` to about now + 10 min (604 800 read as ms) and refresh to about now + 86 s, instead of 7d and 1d. Sessions are effectively broken, so this is not a P2 cosmetic item. **GOV-1 still applies:** P0 is first in line when the gate opens. It is not authorisation to start coding, and no implementation card may be cut from this TRD before Brief → Gate A → Freeze. |

### 11.2 Existing PRD open questions still open

OQ-P1-1 is CLOSED (v0.4, 2026-11-06, PM): idle 30m, absolute 8h. OQ-P3-1 (member fullName, PRD default yes), OQ-P3-2 (perm split invite vs assign), OQ-P4-1 (APIBayar inquiry endpoint; RESOLVED-BY-CODE, PM 2026-11-09), OQ-P5-1 (copy and gate point), OQ-P6-1 (B2C active during KYB), OQ-P7-1 (= OQ-11, **CLOSED 2026-11-09**: invalidate other sessions), OQ-P8-1 (Lincah contract, = F-1; BACKLOG, PM 2026-11-09). A-1..A-11 in S-PRD appendices (mapped above).

---

### 11.3 Release impact / rollout (2026-11-06; RI-1 member clause, RI-4 and OQ-R1 amended 2026-11-09; RI-6 added 2026-11-09, v0.13; RI-1 `expired` clause struck and OQ-R2 CLOSED 2026-11-10, v0.22)

Human decision 2026-11-06 (minimal-impact plus release-impact). Source: PRD-subscription-redesign v0.12 §21 (2026-11-10). Default: minimal impact. The decisions below override the default only where stated. Locked decisions are not reopened.

**Default (minimal impact).**

- The new rules (§6.5.3, §6.5.4, FR-301..303) apply to **new transitions**.
- Existing records with status `active`, `past_due`, `suspended`, `cancelled` or `expired` keep their status and access at rollout, except the points in the table below.
- For existing records, the only other policy is the OQ-17 / A-4 remap and grandfather (LOCKED).
- No new login flow, login rule or session behaviour is added at rollout beyond the owner-only rule for `suspended` (D-P5-1 extended to suspended). Per RI-4 (ruling 2026-11-09, OQ-R1 CLOSED), that owner-only rule, including the member login block, applies at the **next status change**, not at rollout. No forced logout at rollout.
- No migration is defined in this TRD. The migration needed by RI-1 to RI-3 is not designed (OQ-R4).

**Release-impact decisions (as written).**

| ID | Decision (as written, 2026-11-06) | Customer impact (flagged, not assumed) | Status |
|---|---|---|---|
| RI-1 | Existing tenant `suspended` ~~and `expired`~~: apply the new rules now. Existing `suspended` tenant becomes owner-only and must choose a package again (fresh start). **Amended 2026-11-09 (OQ-R1 CLOSED):** the clause "members of an existing `suspended` tenant are blocked from login NOW at rollout" is **OVERRIDDEN by RI-4**. There is no forced logout at rollout; those members keep their sessions and are blocked at the next status change. The owner-only rule and the fresh-start rule of RI-1 still stand (fresh start = new subscription record; unpaid invoices are not forgiven, §6.5.4). **Amended 2026-11-10 (OQ-R2 CLOSED, PM answer a; v0.22):** the `expired` clause ("apply the new rules now" for `expired`) is **struck**. D-P5-1 alone governs `expired` (owner login routed to the subscription page; members force-logged-out; members reactivated on payment). No additional rollout behaviour for `expired`. This is NOT a status reclassification: `expired` tenants are NOT moved to `suspended`; `expired` and `suspended` stay distinct states. | **Customer action:** owner of an existing `suspended` tenant must choose a package and re-subscribe. Members of an existing `suspended` tenant are not logged out at rollout (RI-4); they are blocked at the next status change. Existing `expired` tenants: no rollout change; D-P5-1 as today (OQ-R2 CLOSED). | Decision. Recorded as release impact. Member clause overridden by RI-4 (2026-11-09). `expired` clause struck (2026-11-10) |
| RI-2 | Existing overdue invoices: apply the new +14 timing, measured from the **current** due date. | An existing overdue invoice already past +14 from its current due date meets `suspended` immediately after rollout. Number of affected tenants unknown (OQ-R4). | Decision. Recorded as release impact |
| RI-3 | Existing records with status `terminated`: map to `suspended` (owner-only, fresh start; unpaid invoices survive, §6.5.4). | Same customer action as RI-1 for those records. Whether any `terminated` records exist in runtime data is not verified (OQ-R4). | Decision. Recorded as release impact |
| RI-4 | Forced logout at rollout: **none**. Existing sessions continue. The owner-only rule for `suspended` applies at the **next status change**. | Overrides the RI-1 member clause at rollout. **GOVERNS (human ruling 2026-11-09, OQ-R1 CLOSED).** | Decision. Governs. Conflict with RI-1 resolved (2026-11-09) |
| RI-5 | Advance notice: existing customers are told by email and in-app **before** the new grace and suspend timing applies. | Customers receive a notice before the timing change. Send date and copy not set (OQ-R3). | Decision. Release-comms item (RC-1) |
| RI-6 | **P1 session-lifecycle changes ship in their OWN release, separate from the subscription-gating release (OQ-12/OQ-16 CLOSED, human ruling 2026-11-09).** P1 (refresh-token hashing, reuse detection, the `expiresAt` unit fix, email normalization) forces a **one-time mass re-login for all users** — accepted, and covered by release comms. The subscription-gating release (P5 / RI-1..RI-5) MUST NOT coincide with the P1 release, so RI-4's "no forced logout at rollout" promise stays true for the gating release. A single phase card MUST NOT bundle the P1 release with the gating release. | One-time re-login for all users at the P1 release (accepted). No forced logout at the gating release (RI-4 preserved). | Decision. Release-sequencing constraint. Governs card decomposition |

**Open items (release impact).** Owner for every item below is the PM unless stated. OQ-R1 is closed (2026-11-09, see above). OQ-R2 is closed (2026-11-10, PM, answer a; v0.22). OQ-R3 remains open — PM decision pending. OQ-R4 is DEFERRED to the pre-release engineering checklist (see paragraph below).

**OQ-R4 deferral (ruling 2026-11-10, orchestrator-coder on behalf of user; recorded v0.21).** PRD and TRD finalization does NOT wait on OQ-R4. OQ-R4 asks how many existing tenants each of rollout rules RI-1 to RI-3 touches; it does not ask what the rules are. The rules themselves (RI-1..RI-6) are already decided and locked in this section. The tenant counts are needed for release planning and customer comms, not for finalizing the PRD or the TRD, and producing them requires production read access that is not available in the current workspace. OQ-R4 therefore moves to the pre-release checklist, owned by engineering with production read access, and MUST be answered before the subscription-gating release ships. It is not a doc blocker.

| ID | Item | Owner | Status |
|---|---|---|---|
| **OQ-R1** | **CLOSED 2026-11-09 (human ruling).** Owner-only enforcement for members of existing `suspended` tenants applies at the **next status change**, not at rollout (RI-4 governs). No forced logout at rollout; existing sessions continue. RI-1's member-login-block clause is overridden; RI-1's owner-only and fresh-start rules stand (fresh start does not forgive unpaid invoices, §6.5.4). | PM | **CLOSED** (2026-11-09) |
| **OQ-R2** | ~~`expired`: RI-1 says the new rules apply now, but the expired rule is already D-P5-1. Is any existing `expired` change needed beyond D-P5-1?~~ **CLOSED 2026-11-10 (PM answer a; source `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` A1; recorded v0.22).** No. D-P5-1 alone governs `expired`; the RI-1 `expired` clause is struck. `expired` is NOT moved to `suspended`; the two states stay distinct (merging them would conflict with RI-4 no-forced-logout vs D-P5-1 member force-logout). | PM | **CLOSED** (2026-11-10, PM) |
| **OQ-R3** | Release comms: send date and copy for the email and in-app notice (RC-1). Not set here; not assumed. **Scope extended v0.18 (2026-11-09):** also covers the logout-scope change (OQ-P1-2: plain logout = this device only), which changes what users see on logout and needs a release note (CHANGELOG-v0.18 §5). **v0.22 note:** release dates, lead days, send date and support contact are decided at schedule time (PRD v0.12 §21.7). | PM / product | **OPEN — PM decision pending** |
| **OQ-R4** | Sizing: number of existing tenants that are `overdue` (past +14 from current due date), `suspended`, `expired`, and any `terminated` records (runtime enum value not verified). Needed to assess RI-1 to RI-3 and any migration or communication need. **DEFERRED (ruling 2026-11-10, orchestrator-coder on behalf of user; recorded v0.21):** not a PRD/TRD finalization blocker. OQ-R4 answers how many tenants each rollout rule touches, not what the rules are. Rollout rules RI-1..RI-6 are already decided; the tenant counts are needed for release planning and customer comms, not for finalizing the PRD or TRD. Requires production read access, which is not available in the current workspace. Moves to the pre-release checklist; MUST be answered before the subscription-gating release ships. | PM / Eng | **DEFERRED — pre-release engineering task** |

**Release comms.** **RC-1:** email and in-app notice to existing customers **before** the new grace (+14) and suspend (+14) timing applies. Owner PM / product. Date and copy not set (OQ-R3).

---

**Release gates (F-4): G-1..G-3** (added v0.20, PM ruling 2026-11-09, option 2; gate rulings 2026-11-10 recorded v0.22, source `prd/new-auth-flow/pm-decision-packet-2026-11-09.md` B1/B2.a/B2.b/B3). The static-secret webhook check is accepted as interim. F-4 is NOT closed. G-1 and G-2 are release gates for the subscription release; G-3 is NOT a release blocker. Each gate records as-built and target separately. No gate is implemented. Implementation cards come only after GOV-1 opens.

| Gate | As-built (verified 2026-11-09) | Target | Owner | Status |
|---|---|---|---|---|
| **G-1** timingSafeEqual | Plain `!==` at `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:28`; no length check | `crypto.timingSafeEqual` over equal-length Buffers, length checked first (unequal length gives 401, not 500; the 401-not-500 fix is part of G-1). Do not reuse `libs/common/src/lib/utils/webhook.utils.ts:30` as is. **PM 2026-11-10 (B1 = a): confirmed release blocker** for the subscription-gating release. Backend (api-gateway) implementation card after GOV-1 | Backend (api-gateway) | **OPEN, release gate** (release blocker confirmed 2026-11-10) |
| **G-2** secret rotation | No rotation procedure recorded; guard holds one `payment.apiBayar.webhookSecret` (`:22`); no two-secret support | Rotate once per environment (dev, staging, prod) before release, per a written ops procedure. **PM 2026-11-10 (B2.b = a): cutover = two-secret window.** The guard accepts the old and the new secret during the rotation window, so no payment callback is rejected at cutover; this needs a guard change (two secret slots). Coordinated single-secret cutover (option b) is REJECTED for this money-path endpoint | **Shared (Ops + Backend)** (PM 2026-11-10, B2.a): Ops holds per-env secrets, the written procedure and vendor coordination; Backend provides two-secret guard support | **OPEN, release gate**; backend guard card after GOV-1 |
| **G-3** IP restriction | No application-level IP allowlist (guard checks the header only) | Applies ONLY if APIBayar publishes fixed source IPs. Not published as of 2026-11-09 (none in repo docs, none in public search). **PM 2026-11-10 (B3 = c): pending APIBayar vendor reply; PM sends the question.** If YES, it becomes a defense-in-depth card (NOT a replacement for G-1). If NO, it stays NOT APPLICABLE. **NOT a release blocker either way** | PM (ask APIBayar) | **NOT APPLICABLE (conditional; re-verify)** — pending vendor reply, not a release blocker |

---

### 11.4 Open items — PM decision pending (v0.22, 2026-11-10)

These items are NOT decided by v0.22. They mirror PRD-subscription-redesign v0.12 §21.7. Letters B1–B5 follow `prd/new-auth-flow/PM-DECISIONS-2026-11-10.md` (reminder / email / remap timing / OQ-S5-1 owner / lead days), NOT the `pm-decision-packet-2026-11-09.md` §B numbering (where B1–B3 = G-1..G-3).

| ID | Item | TRD anchor | Status |
|---|---|---|---|
| **A1** | Freeze gate (GOV-1): stay PRE-BRIEF or start Brief → Gate A → Freeze | Header status, §11.0 | **OPEN — PM decision pending.** TRD stays Draft, NOT frozen |
| **B1** | Reminder source conflict: H-3/H-0 (S3 FR-302 / A-8, §6.5.4) vs pre-expiry banner H-10 (P5-N6) | §6.5.4, P5 slice | **OPEN — PM decision pending.** Not reconciled here |
| **B2** | Email-change limit counting point (1 per 24 h): successful changes only or every request; rolling 24 h or calendar day | §6.10.2 (`auth.emailChange.minIntervalHours`) | **OPEN — PM decision pending.** Current default is DERIVED (CHANGELOG-v0.18 D-1), not a ruling |
| **B3** | When the OQ-17 remap table is needed: before freeze or only before the migration release | §11.1 OQ-17 | **OPEN — PM decision pending** |
| **B4** | Owner of the legacy-package list pull (OQ-S5-1) | §11.1 OQ-17, §7.4 | **OPEN — PM decision pending** |
| **B5** | Whether a PM ruling on `release_notice_lead_days` exists (RC-1 draft claims "fixed by PM ruling 2026-11-09"; no changelog records it, packet §D D-1) | §11.3 RC-1, OQ-R3 | **OPEN — PM decision pending** (PM to confirm whether a ruling exists) |
| **OQ-R3** | Release dates and comms (send date, lead days, support contact) | §11.3 | **OPEN — PM decision pending** (decided at schedule time) |

---

## 12. PRD vs code gaps, conflicts, and infeasibility

### 12.1 Conflicts (PRD or analysis wrong, evidence)

| ID | Conflict | Evidence | Action |
|---|---|---|---|
| **CF-1** | P1-N3 / R-3: "refresh cuts session to 1 day and logs users out". Gateway enforcement uses Redis (session TTL `ONE_WEEK`, refreshed each update). The real defect is the DB `expiresAt` unit | §2.1 C-1, C-2 | Correct P1-N3 wording. Keep the fix. The real daily re-login is the 24h refresh-JWT lifetime (OQ-1/OQ-2 CLOSED, `.env.example:38`), not this bug |
| **CF-2** | P2-N9 / D-P2-1 vs index batch order: non-custom skips approval (batch 1) before gating (batch 4). Without P5-N7, a non-custom user enters the app unpaid | `P5 §2.2 P5-N7`, `00-index §3.1` | Ship-order coupling (F-5) |
| **CF-3** | Subscription status enum: S3 needs `past_due, suspended` (`downgrade_scheduled` and `terminated` removed 2026-11-06, LOCKED PM); runtime has `ACTIVE, INACTIVE, CANCELLED, EXPIRED, PENDING, SCHEDULED` | `subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | Decide mapping (OQ-NEW-3 closed as moot for `downgrade_scheduled`, §6.5.3) |
| **CF-4** | Dunning / grace: PRD S3 H-3/H-0, grace +14, suspend +14 vs code +10d grace. `suspended` at +14 is final; `terminated` removed (2026-11-06). | `subscription-expiry.processor.ts` header, P5 R5-1 | **Resolved D3 (OQ-8):** PRD governs; code is a migration item |
| **CF-5** | Route `/subscription` (PRD) vs `/settings/subscriptions/*` (code) | `proxy.ts:101-102` [UNVERIFIED (not re-checked)] region, analysis §3.1 | **RESOLVED (OQ-6 CLOSED 2026-11-09) in favour of the code: keep `/settings/subscriptions/*`.** No FE/`proxy.ts` route change. PRD `/subscription` is a PRD defect to be corrected PRD-side (flagged for PM; out of scope here). |
| **CF-6** | Owner role code: PRD says owner member role ADMIN; enum has no OWNER | P5 §12.5 note | Consistent; X-D8 |
| **CF-7** | Register throttle comment says 5/min; value is 100/min | `auth.controller.ts:139` [UNVERIFIED (not re-checked)], `base.constant.ts:44-45` [UNVERIFIED (not re-checked)] | Fix comment; per-route throttles (X-D11) |
| **CF-8** | Topup citation `wallet.service.ts:30-39` [UNVERIFIED (not re-checked)] (parent) and `:459-498` (S4) vs actual `:459-510`, credit at `:488-496` | §2.1 C-4 | Use actual lines in cards |
| **CF-9** | Refresh TTL: env 24h vs code fallback `'7d'` | `.env.example:38`, `jwt-token.service.ts:48` [UNVERIFIED (not re-checked)] | **RESOLVED (OQ-1/OQ-2 CLOSED 2026-11-09): prod = 24h** (`.env.example:38`); `'7d'` is env-absent fallback only. |
| **CF-10** | `Lincah` name used for an existing shipping adapter | `ticket-service/.../lincah.adapter.ts` | OQ-4 |
| **CF-11** | S1 A-5 says C-1/C-2 `ownerCompanyId` and `features[]` "re-check prod-2.8.1". This pass verified only the checked-out branch (`backend/` HEAD, commit not pinned) | `package-pricing.schema.ts` | Re-verify on prod-2.8.1 before S2 cards |

### 12.2 Infeasible or blocked (scope revision for the analyst)

| ID | Item | Why it is not buildable as written | Requested action |
|---|---|---|---|
| **F-1** | **P8 Lincah OAuth** (P0 in PRD) | No IdP contract (client id, authorize and token URLs, userinfo, `email_verified` field). Only a shipping integration with the same name exists | **BACKLOG (PM 2026-11-09, ASSUMPTION, owner PM).** Re-activation trigger: Lincah contract received. TRD holds placeholder §6.8 only |
| **F-2** | **P4-N2 APIBayar status inquiry** | Unknown whether APIBayar exposes an inquiry endpoint (OQ-P4-1) | **ASSUMED (PM 2026-11-09): no status-inquiry endpoint.** Verified: the only outbound APIBayar call is `POST {baseUrl}/widget/token/server` (`gateway.service.ts:34`). Design = P4-N3 TTL fallback (sweep not yet built). Re-verify when APIBayar publishes an inquiry endpoint |
| **F-3** | **S4 FR-401 broadcast reserve-then-deduct** | Wallet atomic deduct exists (`wallet.repository.ts:106-120` [UNVERIFIED (not re-checked)]). The reserve state machine in broadcast-service is not verified and touches the broadcast hot path (NFR-001) | Size after reading broadcast cost path (analyst), benchmark before ship |
| **F-4** | **S4 FR-403 / NFR-003 webhook HMAC** | Requires APIBayar to publish a signature scheme. Only a static secret exists (`webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)]) | **ASSUMED (PM 2026-11-09): current static-secret design accepted for now.** Residual R-6 (owner PM): (a) no body signature, a leaked secret allows forged webhooks; (b) plain `!==` at `webhook-payment.guard.ts:28`, not timing-safe. Not closed as a security finding. Re-verify when APIBayar confirms a signing scheme or the rotation policy changes |
| **F-5** | **D-P2-1 (non-custom skip approval) before P5-N7** | Without the never-subscribed gate, approved users enter the app unpaid (P5 §2.2 P5-N7; R-5 critical). Index orders P2 before P5 | **DECIDED 2026-11-05 (D2, human): gate first.** P2-N9 (D-P2-1) ships only after P5-N7 is live, behind a feature flag. Status changed from OPEN to DECIDED (ship order). |
| **F-6** | **P1-N9 idle and absolute timeout** | Numbers fixed (OQ-P1-1) | **CLOSED v0.4 (2026-11-06, PM):** idle 30m, absolute 8h |
| **F-7** | **P2-N8 businessCategory** | ~~Enum values not final (OQ-13)~~ **RESOLVED (OQ-13 CLOSED 2026-11-09): the PRD's 18 values + `OTHER`** | PM (closed) |
| **F-8** | **P4-N9 / S1 prices** | Source is an image; ASSUMED (OQ-14) | ~~PM to confirm~~ **Closed v0.2**: prices LOCKED by PM 2026-11-04 (P4 v0.2 `:73, 181`; S1 v0.3 `S1:75`). Implementation may seed. |
| **F-9** | **FR-404 per-channel delivered table** | Channel terminal-status code not verified | Analyst to derive from code before ship |
| **F-10** | **MUV dedup (A-13, RESOLVED Rule A v0.5; follow-up CLOSED v0.11, per platform) and span-time transitions (A-14, CLOSED v0.6; residual CLOSED v0.11)** (v0.2 new) | Mid-term rules locked (§6.7.1c); MUV keyed on `platformId` (§6.7.1b); `calculateProrata` span-input GAP recorded (§6.7.1c) | A-13 follow-up and A-14 residual both CLOSED. Remaining engineering item: refactor `calculateProrata` to take the span as input (GAP, §6.7.1c). Design seams in place |
| **F-11** | **Lincah OAuth, APIBayar inquiry, APIBayar HMAC, D-P2-1 vs P5-N7** (still open, v0.2 re-check 2026-11-05) | PRD roll 2026-11-04 did not answer them (00-MASTER §5 `:165-166`) | Remain blockers. Do not design around them |
| **CF-12** (v0.2) | `design-spec-subscription-inapp.md` v1.4 `:24-30` lists Upgrade, Invoice & Billing, Dunning/Suspend as "rebuild candidates, design not in canvas" (v0.6: "Upgrade/Downgrade" → "Upgrade" per LOCKED no-downgrade). S3 FR-301..307 require in-app dunning and suspend UI | Canvas gap for P5/S3 surfaces | Flag. Needs a design card. Do not redesign in TRD |
| **CF-13** (v0.2) | Naming: TRD tier names were `Flow/Connect/Command`; PRD LOCKED `Basic/Pro/Business/Custom` (00-MASTER §4 `:150`) | Every tier name in TRD | Resolved in v0.2 (renamed across all TRD files) |

### 12.3 Gaps (PRD requirement not in code, feasible)

Listed in §10 with status "Designed". Biggest effort items: P5 gating (all layers), P3 ceiling and reconcile, P2 `complete-registration` with cross-service orchestration, S2 schema plus resolver, S5 migration tooling.

### 12.4 Risks (TRD level)

| ID | Risk | Severity | Mitigation |
|---|---|---|---|
| R-JWT | Subscription claim staleness up to 15m | Medium | X-D2 session-cache enforcement; ≤15m FE-claim staleness accepted (OQ-19 CLOSED 2026-11-09); fail-closed §6.5.1 [REV F-13] unchanged |
| R-REUSE | False-positive reuse revoke on multi-tab refresh | High (UX lockout) | 30 s grace window (OQ-18 CLOSED 2026-11-09) |
| R-EXP | DB `expiresAt` unit bug; `DATE_NOW` stale after restart | High (silent no-op) | X-D1, test C-2 and C-3 |
| R-MONEY | Topup double-credit live | **P0** | §6.4.1 first |
| R-OWNER | Owner deactivated on expiry today | High | §6.5.2 |
| R-ENUM | Email enumeration | Medium | X-D10 |
| R-EMAILBOMB | Unthrottled resend | Medium | X-D11 |
| R-HASH | Plaintext refresh tokens in DB | High | X-D5 plus §7.3 |
| R-GOV | PRE-BRIEF bypass (GOV-1) | High (process) | Freeze before build |

---

## Appendix A — Evidence index (key citations)

| Claim | Citation | Status |
|---|---|---|
| Refresh validates session only | `backend/apps/auth-service/src/app/strategies/refresh.strategy.ts:94-97` [UNVERIFIED (not re-checked)] | ✔ |
| Session expiry unit bug | `backend/apps/auth-service/src/app/app.controller.ts:814` [UNVERIFIED (not re-checked)], `:923`; `backend/libs/cache/src/lib/enums/cache.enum.ts:32-33` [UNVERIFIED (not re-checked)]; `backend/libs/cache/src/lib/services/cache.service.ts:84` [UNVERIFIED (not re-checked)] | ✔ |
| Session Redis TTL one week | `backend/apps/auth-service/src/app/services/session.service.ts:255` [UNVERIFIED (not re-checked)], `:92-93` | ✔ |
| Gateway per-request check | `backend/apps/api-gateway/src/strategies/jwt.strategy.ts:57-90` [UNVERIFIED (not re-checked)] | ✔ |
| Plaintext refresh | `backend/apps/auth-service/src/app/schemas/session.schema.ts:45` [UNVERIFIED (not re-checked)] | ✔ |
| DATE_NOW constant | `backend/libs/common/src/lib/constants/base.constant.ts:103` [UNVERIFIED (not re-checked)]; `session.repository.ts:27-30` [UNVERIFIED (not re-checked)] | ✔ |
| Lockout 5 / 15 | `backend/apps/auth-service/src/app/constants/base.constant.ts:13-15` [UNVERIFIED (not re-checked)] | ✔ |
| Enumeration oracle | `backend/apps/auth-service/src/app/app.service.ts:514-540` [UNVERIFIED (not re-checked)] | ✔ |
| Owner WAITING_APPROVAL | `backend/apps/auth-service/src/app/app.controller.ts:504-511` [UNVERIFIED (not re-checked)] | ✔ |
| COMPANY_REGISTERED emit | `backend/apps/company-service/src/app/services/company.service.ts:400-406` [UNVERIFIED (not re-checked)] | ✔ |
| FE blank branch | `frontend/apps/omnichannel/components/pages/ManageOnboardingPage.tsx:19 [UNVERIFIED (not re-checked)],40` | ✔ |
| Topup double-credit | `backend/apps/payment-service/src/app/services/wallet.service.ts:459-510` [UNVERIFIED (not re-checked)] (guard `:472-477`, credit `:488-496`) | ✔ |
| updateToken `$inc` | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:81-91` [UNVERIFIED (not re-checked)] | ✔ |
| Atomic deduct | `backend/apps/payment-service/src/app/repositories/wallet.repository.ts:106-120` [UNVERIFIED (not re-checked)] | ✔ |
| Webhook static secret | `backend/apps/api-gateway/src/guards/webhook-payment.guard.ts:17-30` [UNVERIFIED (not re-checked)] | ✔ |
| Expiry deactivates all | `backend/apps/people-service/src/app/services/member.service.ts:1378-1410` [UNVERIFIED (not re-checked)]; `member.repository.ts:674-676` [UNVERIFIED (not re-checked)]; `backend/apps/auth-service/src/app/app.controller.ts:696-716` [UNVERIFIED (not re-checked)] | ✔ |
| Subscription enum | `backend/apps/payment-service/src/app/constants/subscription.constant.ts:14-20` [UNVERIFIED (not re-checked)] | ✔ |
| Gateway RMQ precedent | `backend/apps/api-gateway/src/websocket/controllers/channel-emit.controller.ts:37` [UNVERIFIED (not re-checked)] | ✔ |
| API-key guard | `backend/apps/api-gateway/src/guards/api-key.guard.ts:93-98` [UNVERIFIED (not re-checked)] | ✔ |
| Manual expire RBAC | `backend/apps/api-gateway/src/app/payment/payment.controller.ts:518-520` [UNVERIFIED (not re-checked)] | ✔ |
| Topup referenceId unique | `backend/apps/payment-service/src/app/schemas/wallet-transaction.schema.ts:11-12` [UNVERIFIED (not re-checked)] | ✔ |
| Refresh TTL env | `backend/.env.example:38` | ✔ |

---

## Appendix B — Handoff to backend and frontend cards

The orchestrator should stamp the **shared decisions** below into both backend and frontend card bodies (implementers cannot see each other's cards). No card may start before the governance gate (§11.0).

**Shared decisions (stamp into both):**

1. Email is normalized to lowercase and trimmed everywhere (`auth`, `member`, `session`).
2. Session source of truth: Redis `SESSION:{sid}`; JWT carries `sid`, `sub`, `companyId`, `organizationId`, `role`, and `subscriptionStatus` (display only).
3. Owner identity: `company.owner.userId` only. Never infer owner from role code.
4. Events: `subscription.activated`, `subscription.expired`, `user.deactivated` (existing); `session.terminated`, `subscription.reactivated`, `registration.completed`, `email.change.confirmed` (new). Idempotent consumers.
5. Error codes: `OWNER_CEILING_EXCEEDED`, `ROLE_NOT_ASSIGNABLE`, `SUBSCRIPTION_REQUIRED`, `FEATURE_NOT_ENABLED`, `EXISTING_USER` (existing), `BUSINESS_CATEGORY_OTHER_REQUIRED`, `CUSTOM_ALREADY_EXISTS`, `TOKEN_EXPIRED`, `TOKEN_INVALID`.
6. Naming: runtime package names `Basic`, `Pro`, `Business`, `Custom` (locked, PM 2026-11-04, P4 v0.2 P4-N9 `P4:73`). External IdP name is OQ-4 (do not use "Lincah" in code identifiers until decided).
7. (v0.2) MUV counter and overage: collection names `muv_usage_counter`, `muv_visitor_marker`, `billing_arrears_line` (§7.1). Idempotency key `muv-overage:{companyId}:{periodKey}`. Overage is a next-period invoice line-item, never a wallet deduct (S4 FR-405).
8. (v0.2) Span-time units `{1: 1, 6: 5, 12: 10}`, PPN on net (S6 FR-609). Add-on lines are `isAddon:true` with `type` in `{member, channel-open, channel-akun}` (S6 FR-610).
9. (v0.13) Pending payment: TTL 24h, sweep cron every 15 min, config `payment.pendingTtlHours` / `payment.pendingSweepCron` (OQ-21); on expiry the reserved voucher slot is released (`releasePendingRedemptions`).
10. (v0.13) Subscription route: the subscription area is **`/settings/subscriptions/*`** (OQ-6 CLOSED 2026-11-09, code wins). Wherever this TRD set, its diagrams or the PRD say `/subscription` (gate redirect target, route-lock allow-list, post-register redirect), read it as `/settings/subscriptions/*`. No FE route migration and no `proxy.ts` route rename.
11. (v0.13) Session timing: refresh lifetime **24h** (`.env.example:38`, OQ-1/OQ-2 CLOSED); session `expiresAt` window and [REV F-20] key-retirement / legacy-revoke window = 24h; refresh-reuse grace window **30 s** (OQ-18); FE subscription-claim staleness ≤15 min, Redis-enforced (OQ-19).
12. (v0.13) Release sequencing (§11.3 RI-6): the P1 session-lifecycle release (refresh hashing, reuse detection, `expiresAt` fix, email normalization) is its OWN release with an accepted one-time mass re-login; it MUST NOT be bundled with the subscription-gating release (P5), which keeps RI-4 (no forced logout).
13. (v0.13) Member quota excludes the owner (OQ-15): Basic quota 2 = owner + 2 members; Pro = owner + 3; Business = owner + 5.
14. (v0.16) Over-quota at migration (OQ-S5-2 / OQ-A4 CLOSED): one grace number `payment.dunning.graceDays` = 14; block = existing `suspended` (no new status, one gate path); the charge is a hand-injected normal `billing_cycles` row; on resubscribe unpaid invoices are carried as arrears and the owner sees a `billing`-namespace notice; voucher never reduces it. **Fresh start = new subscription record, no carry-over of time or benefits. It does NOT clear unpaid invoices.** Injection actor and audit row are PM rulings 2026-11-09 (§11.1).
15. (v0.18) Logout scope (OQ-P1-2): plain `Logout` ends this device's session only (`sessionId` added to `LogoutRequest`); explicit `LogoutAllSessions` is the log-out-everywhere action; both ship in the P1 release. Email change (OQ-P7-2): 1 per account per 24 h via `auth.emailChange.minIntervalHours`. Escalated, not resolved: `USER_LOGGED_OUT` consumer and logout sequencing (CHANGELOG-v0.18 §8).

**Backend card split (proposed, all blocked on gate):**

- BE-1 Money: topup idempotency (§6.4.1). Ship first, P0.
- BE-2 Session: `expiresAt` unit fix, `DATE_NOW` removal, refresh hashing, reuse detection, session list and terminate (§6.1).
- BE-3 RBAC: owner ceiling guard, reconcile, `ReactivateOrganizationMembers` (§6.3, §6.5.2).
- BE-4 Register: `StartEmailRegistration`, `CompleteRegistration`, email normalization, anti-enumeration (§6.2).
- BE-5 Gating: subscription state in session cache, API-key and WS checks, expiry owner exclusion, invalidation consumer (§6.5).
- BE-6 Catalog and custom: schema fields, resolver, provisioning, S3 enum mapping (§6.7, §6.5.3).
- BE-7 Migration tooling (§7).
- BE-8 Billing contract and broadcast reserve (blocked on F-3).

**Frontend card split (proposed):**

- FE-1 `ManageOnboardingPage` REJECTED and APPROVED (P0, §6.6.3).
- FE-2 `proxy.ts` subscription redirect and gate (§6.11).
- FE-3 Register screens (email-only, generic success, D3 form) (§6.2).
- FE-4 Session management UI and socket `session.terminated` handling (§6.1, §6.11).
- FE-5 Subscription pages, pricing cards, launcher D5 (§6.4.5, §6.11).
- FE-6 Custom mode entry and CS gate (§6.6.1).

**Cross-dependencies that must be explicit in both sides:**

- FE-2 depends on BE-5 claim and on the session subscription field.
- FE-3 depends on BE-4 endpoints and proto regeneration (`npm run generate-proto-types`).
- FE-1 is independent (bug fix).
- BE-5 socket invalidation depends on BE-2 `session.terminated` event.
- D-P2-1 release (BE-4 APPROVED path) must be feature-flagged behind BE-5 P5-N7 (F-5).
- (v0.13, RI-6) BE-2 session changes ship in a release of their own; BE-5 gating ships in a different, non-coinciding release. Do not cut one card or one release that bundles BE-2 with BE-5. FE-4 (session UI) travels with BE-2; FE-2 (gate) travels with BE-5.

---

*End of TRD v0.2 (Draft, NOT frozen). No code, migration, or config was produced by this document. All "Designed" statuses are design intent, not implementation.*
