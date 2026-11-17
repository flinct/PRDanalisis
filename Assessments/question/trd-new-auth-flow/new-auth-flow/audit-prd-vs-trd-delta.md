# PRD → TRD Delta Audit — new-auth-flow (docs-only, no implementation)

| Field | Value |
|---|---|
| Artifact type | Delta / impact audit report (docs only; no PRD edit, no TRD edit, no code touch) |
| Scope | `prd/new-auth-flow/**` vs `trd/new-auth-flow/**` |
| Produced by | `tech-analist-coder` (kanban task `t_7861223a`) |
| Date (Asia/Jakarta) | 2026-11-05 |
| Status | Report v1.0 — intended as the input to a follow-up card that amends the TRDs |
| Non-goals | Decide any open question, amend any TRD, re-rank priorities, or open a security review (separate card). |

> Verification legend: **✔** re-verified against the file in this pass by reading the cited line(s); **◐** partially verified (header read, not every line); **P** taken from the PRD/TRD text without re-reading the full section. Every deltum below cites `file:line` so the next card does not re-read everything. "LOCKED" = decision stamped by PM in PRD; TRD must mirror, not re-decide.

---

## 0. Executive summary (one minute)

The subscription PRD suite has had a major v0.2/v0.3 roll since the TRDs were frozen on `2026-11-03`. The TRDs were written against:

- PRD-subscription-redesign v0.1 (2026-10-29) → **now v0.2 (2026-11-04)**
- S1 v0.1 → **v0.3**
- S4 v0.1 → **v0.2**
- S6 v0.1 → **v0.2**
- Sub-index `subscribtion-new/00-index-subscription.md` v0.1 → **v0.2**
- P4 v0.1 → **v0.2** (the only P-series update)
- Design spec in-app → **v1.3** (did not exist as a TRD reference)
- Design spec auth+subscription onboarding v1.0 (did not exist as a TRD reference)
- Test plan v0.1 (unchanged, TRD cites it; no action)

And two **new master artifacts** did not exist when the TRDs were written:

- `prd/new-auth-flow/00-MASTER-auth-subscription.md` v0.1 (2026-11-05)
- `prd/new-auth-flow/00-auth-flow-master-diagram.md` (Draft, 2026-11-05, no `Version` string on file)

The material deltas are five mutually reinforcing streams:

1. **Package naming LOCKED** `Basic (199k) / Pro (699k) / Business (1.499k) / Custom`, deprecating `Flow / Connect / Command`. Every TRD still uses the old names.
2. **MUV** is a new money-path primitive: quota 300/500/1000 per tier, overage Rp 300/visitor **post-paid arrears** (line-item on next invoice; **NOT** wallet deduct). Introduces FR-111, FR-112, FR-405, FR-608, FR-606 (extended). Zero coverage in the TRDs.
3. **Add-on channel (buka jenis)** Rp 300k/bln (Basic & Pro only) and **add-on akun channel** Rp 25k/bln (all tiers): FR-113, FR-114. Zero coverage in the TRDs.
4. **Span-time** 1/6/12 months with prepay discount (6→pay 5, 12→pay 11): FR-115, FR-609. Touches subscribe (P4-N11), renewal, proration, PPN. Zero coverage.
5. **P4 flow changes in v0.2** — payment method is picked **inside** the APIBayar hosted widget (SatuInbox does not build a method picker, D-P4-1 LOCKED). Plus new P4-N10 (2-step channel activation + add-on offer), P4-N11 (span-time picker), P4-N12 (MUV disclosure). `trd-P4` partially covers D-P4-1 but has none of N10/N11/N12.

Partially consequential: FR-116 (channel activation default = WA Web + 1 free premium), FR-117 (initial channel locked once activated), FR-118 (in-app add-on management screen) — all new in S1 §11.

Four blockers remain **open** and unchanged by this PRD roll (do NOT answer in this card):

- F-1 Lincah OAuth contract (P8 still skeleton)
- F-2 APIBayar inquiry endpoint (P4-N2 still "fallback to TTL")
- F-4 APIBayar webhook HMAC (F-12 / S4 FR-403)
- F-5 D-P2-1 (non-custom skip approval) vs P5-N7 (never-subscribed gate) ship coupling

Two **new** open questions appear in the master index (`00-MASTER §5`) that the TRDs do not yet record:

- A-13 "unique visitor" dedup definition across channels for MUV counter (money-path blocker)
- A-14 span-time behaviour at upgrade / downgrade / mid-term cancel (money-path blocker)

And two confirmation items PM said "recheck 2026-11-05": `BC` (broadcast: keep Rp 100/pesan flat, or reframe as a quota+overage like MUV?) and `MUV-Q` (Basic 300 MUV quota vs 300 free — are these genuinely distinct lines, or an artefact?).

---

## 1. File inventory (what exists on each side)

### 1.1 PRD files under `prd/new-auth-flow/`

| # | File | Version on-disk | Date on-disk | Status | Header line |
|---|---|---|---|---|---|
| 1 | `00-auth-flow-master-diagram.md` | *(no `Version` field)* | 2026-11-05 | Draft (PRE-BRIEF) | `prd/new-auth-flow/00-auth-flow-master-diagram.md:6` |
| 2 | `00-index-dependency-map.md` | v0.1 | 2026-10-29 | Draft | `prd/new-auth-flow/00-index-dependency-map.md:6` |
| 3 | `00-MASTER-auth-subscription.md` | v0.1 | 2026-11-05 | Draft (PRE-FREEZE) | `prd/new-auth-flow/00-MASTER-auth-subscription.md:6` |
| 4 | `design-spec/auth-subscription-design-spec.md` | v1.0 | 2026-10-29 | Draft | `prd/new-auth-flow/design-spec/auth-subscription-design-spec.md:7` |
| 5 | `P1-login-session-lifecycle.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P1-login-session-lifecycle.md:6-9` |
| 6 | `P2-new-register-email-first.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P2-new-register-email-first.md:6-9` |
| 7 | `P3-register-member-owner-ceiling.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P3-register-member-owner-ceiling.md:6-9` |
| 8 | `P4-subscribe-payment-pending.md` | **v0.2** (was v0.1) | 2026-10-29 | Draft — PRE-FREEZE | `prd/new-auth-flow/P4-subscribe-payment-pending.md:6-10` |
| 9 | `P5-subscription-gating.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P5-subscription-gating.md:6-10` |
| 10 | `P6-custom-mode-kyb.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P6-custom-mode-kyb.md:6-10` |
| 11 | `P7-account-recovery-email-change.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/P7-account-recovery-email-change.md:6-9` |
| 12 | `P8-register-via-lincah.md` | v0.1 | 2026-10-30 | Draft — PRE-BRIEF | `prd/new-auth-flow/P8-register-via-lincah.md:6-9` |
| 13 | `subscribtion-new/00-index-subscription.md` | **v0.2** (was v0.1) | 2026-11-04 | Draft (PRE-FREEZE) | `prd/new-auth-flow/subscribtion-new/00-index-subscription.md:6` |
| 14 | `subscribtion-new/design-spec-subscription-inapp.md` | **v1.3** (was v1.2) | 2026-11-04 | Draft (PRE-FREEZE) | `prd/new-auth-flow/subscribtion-new/design-spec-subscription-inapp.md:6` |
| 15 | `subscribtion-new/PRD-subscription-redesign.md` | **v0.2** (was v0.1) | 2026-11-04 | Draft | `prd/new-auth-flow/subscribtion-new/PRD-subscription-redesign.md:7` |
| 16 | `subscribtion-new/S1-package-catalog.md` | **v0.3** (was v0.2) | 2026-11-04 | Draft (PRE-FREEZE) | `prd/new-auth-flow/subscribtion-new/S1-package-catalog.md:6` |
| 17 | `subscribtion-new/S2-custom-package.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/subscribtion-new/S2-custom-package.md:6` |
| 18 | `subscribtion-new/S3-lifecycle.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/subscribtion-new/S3-lifecycle.md:6` |
| 19 | `subscribtion-new/S4-money-path.md` | **v0.2** (was v0.1) | 2026-11-04 | Draft (PRE-FREEZE) | `prd/new-auth-flow/subscribtion-new/S4-money-path.md:6` |
| 20 | `subscribtion-new/S5-migration.md` | v0.1 | 2026-10-29 | Draft — PRE-BRIEF | `prd/new-auth-flow/subscribtion-new/S5-migration.md:6` |
| 21 | `subscribtion-new/S6-billing-contract.md` | **v0.2** (was v0.1) | 2026-11-04 | Draft (PRE-FREEZE) | `prd/new-auth-flow/subscribtion-new/S6-billing-contract.md:6` |
| 22 | `test-plan/00-test-scenario-plan.md` | v0.1 | 2026-10-30 | Draft (PRE-BRIEF) | `prd/new-auth-flow/test-plan/00-test-scenario-plan.md:6` |

### 1.2 TRD files under `trd/new-auth-flow/`

| # | File | TRD version | TRD date | PRD version it cites | Lines where it cites |
|---|---|---|---|---|---|
| 1 | `trd-new-auth-flow-subscription-registration.md` (consolidated) | v0.1 | 2026-11-03 | 00-index v0.1 2026-10-29; PRD-subscription-redesign **v0.1 2026-10-29**; test-plan v0.1 | `:4` |
| 2 | `phases/README.md` | (index only) | 2026-11-03 | References consolidated TRD; all PRDs noted as "PRE-BRIEF" | `:3-5` |
| 3 | `phases/trd-00-foundation.md` | v0.1 | 2026-11-03 | 00-index v0.1; **sub-index v0.1 2026-10-29** | `:9-10` |
| 4 | `phases/trd-P1-login-session-lifecycle.md` | v0.1 | 2026-11-03 | P1 **v0.1 2026-10-29 PRE-BRIEF** | `:8` |
| 5 | `phases/trd-P2-register-email-first.md` | v0.1 | 2026-11-03 | P2 **v0.1 2026-10-29 Draft** | `:9-10` |
| 6 | `phases/trd-P3-register-member-owner-ceiling.md` | v0.1 | 2026-11-03 | P3 **v0.1 Draft PRE-BRIEF** | `:11` |
| 7 | `phases/trd-P4-subscribe-payment-pending.md` | v0.1 | 2026-11-03 | P4 **v0.1 2026-10-29 Draft** (stale — PRD now v0.2) | `:9` |
| 8 | `phases/trd-P5-subscription-gating.md` | v0.1 | 2026-11-03 | P5 v0.1; S3 v0.1 | `:11` |
| 9 | `phases/trd-P6-custom-mode-kyb.md` | v0.1 | 2026-11-03 | P6 v0.1 | `:10` |
| 10 | `phases/trd-P7-account-recovery-email-change.md` | v0.1 | 2026-11-03 | P7 v0.1 | `:8` |
| 11 | `phases/trd-P8-register-via-lincah.md` | v0.1 | 2026-11-03 | P8 v0.1 | `:9` |
| 12 | `phases/trd-S-subscription-catalog-billing-migration.md` | v0.1 | 2026-11-03 | S1/S2/S4/S5/S6 **all v0.1 2026-10-29** (S1 now v0.3, S4 now v0.2, S6 now v0.2 → stale) | `:9-13` |

**Observation (process):** every TRD still carries PRE-BRIEF/GOV-1 language. The PRD label has shifted (PRE-FREEZE on S1/S4/S6/P4/sub-index/master/design-inapp) but the TRDs were not updated to reflect the roll. This is a labelling mismatch that the amendment card should resolve either by updating TRDs or by explicitly stating "we still treat the suite as PRE-BRIEF because X" — do not just quietly keep the old text.

---

## 2. (a) Diff table — material deltas since TRD freeze (per PRD file)

One row per decision, FR id, or requirement that moved. "Where" cites the PRD file:line that carries the change.

| PRD file | PRD version cited by TRD | PRD version now | Change ID | Material delta | Where (PRD) |
|---|---|---|---|---|---|
| `00-auth-flow-master-diagram.md` | not cited | 2026-11-05 Draft (no version field) | D-M-DIAG-NEW | Whole file is new. Master mermaid of P1–P8 + subscription touchpoints. **No TRD links to it.** | `prd/new-auth-flow/00-auth-flow-master-diagram.md:1-14` |
| `00-index-dependency-map.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/00-index-dependency-map.md:6` |
| `00-MASTER-auth-subscription.md` | not cited | v0.1 2026-11-05 Draft (PRE-FREEZE) | D-M-01 | Whole file is new. Declares two-suite umbrella, OpenProject WP↔PRD map, PM-locked summary block, 6 cross-suite open blockers (A-13, A-14, BC, MUV-Q, OQ-P4-1, OQ-P8-1). **No TRD links to it.** | `prd/new-auth-flow/00-MASTER-auth-subscription.md:1-11`, §4 LOCKED decisions `:147-155`, §5 OPEN blocker list `:159-167` |
| `design-spec/auth-subscription-design-spec.md` | not cited | v1.0 2026-10-29 Draft | D-DS-01 | Not new, but no TRD links to it. If kept as the FE source for P1–P7 onboarding screens (D1…D5, verification, pending), TRDs §FE sections should link it (currently zero backlinks). | `prd/new-auth-flow/design-spec/auth-subscription-design-spec.md:7` |
| `P1-login-session-lifecycle.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P1-login-session-lifecycle.md:6-9` |
| `P2-new-register-email-first.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P2-new-register-email-first.md:6-9` |
| `P3-register-member-owner-ceiling.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P3-register-member-owner-ceiling.md:6-9` |
| `P4-subscribe-payment-pending.md` | v0.1 2026-10-29 | **v0.2** PRE-FREEZE | D-P4-1 | **LOCKED** (`:82`): payment method chosen inside APIBayar widget; SatuInbox does **not** build a method list. | `prd/new-auth-flow/P4-subscribe-payment-pending.md:82` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | D-P4-2 | LOCKED: D5 = launcher widget (summary + CTA only). | `P4-subscribe-payment-pending.md:83` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | P4-N6 | D5 frame (`JTFiJ`) revised to launcher only; no in-house method list. | `P4-subscribe-payment-pending.md:70` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | P4-N9 | Naming + price LOCKED: Basic 199k (2) / Pro 699k (3, ⭐) / Business 1.499k (5, 👑) / Custom (sales). Add-on member 99k/149k/199k per tier. | `P4-subscribe-payment-pending.md:73, 181` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | **P4-N10** | **NEW**: 2-step onboarding after plan pick — (1) Activate Channel (WA Web locked default + pick 1 extra from {IG, FB, Widget, WA API, Email}; WA API gated Pro/Business), (2) optional add-on offer (member max 100, channel-type Rp 300k, akun Rp 25k). Canvas: `I7PVC` + `pjtSY`. | `P4-subscribe-payment-pending.md:74`, §3.2 `:126-156` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | **P4-N11** | **NEW**: D4 span-time picker 1/6/12 months (6→pay 5, 12→pay 11). D5 summary shows effective prepay price. | `P4-subscribe-payment-pending.md:75` |
| `P4-subscribe-payment-pending.md` | v0.1 | **v0.2** | **P4-N12** | **NEW**: D4/D5 must disclose MUV quota for tier + Rp 300/visitor overage (post-paid arrears). Disclosure, not charge at subscribe. | `P4-subscribe-payment-pending.md:76` |
| `P5-subscription-gating.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P5-subscription-gating.md:6-10` |
| `P6-custom-mode-kyb.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P6-custom-mode-kyb.md:6-10` |
| `P7-account-recovery-email-change.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/P7-account-recovery-email-change.md:6-9` |
| `P8-register-via-lincah.md` | v0.1 2026-10-30 | v0.1 2026-10-30 | — | No change on-disk. BLOCKER F-1 (Lincah OAuth contract) still open. | `prd/new-auth-flow/P8-register-via-lincah.md:6-9`, Blocker `:33-34` |
| `subscribtion-new/00-index-subscription.md` | v0.1 2026-10-29 | **v0.2** 2026-11-04 | D-SI-01 | Naming LOCKED Basic/Pro/Business/Custom; +MUV/add-on/span-time summary; confirms S1 FR-120 resolver is a GAP (not config) on BE v2.7.0. Execution ordering updated. | `prd/new-auth-flow/subscribtion-new/00-index-subscription.md:17-21`, §4 `:80-84` |
| `subscribtion-new/design-spec-subscription-inapp.md` | not cited | **v1.3** 2026-11-04 (was v1.2) | D-DSI-01 | Overview `BMIQW` + grid `RHLV9` + Wallet modal `XwnuQ` + Custom Provisioning `b7uvTJ` + Cancel `d7A0o` + Proration `wG7SQ` (6 canvas-verified). **Missing** vs v1.0: Upgrade/Downgrade (superseded by grid), Invoice & Billing, Dunning/Suspend — flagged "rebuild candidates". New: Add-on management screen (member/channel/akun) + MUV usage card on overview. | `design-spec-subscription-inapp.md:6-10`, Missing-screen note `:24-30`, Add-on surface `:7` |
| `subscribtion-new/PRD-subscription-redesign.md` | v0.1 2026-10-29 | **v0.2** 2026-11-04 | D-PSR-01 | §6.1 batch rolls the money path additions in: MUV counter + overage arrears (`Rp 300/visitor`), add-on channel (Rp 300k, Basic & Pro only), add-on akun channel (Rp 25k, all tiers), span-time 1/6/12 (prepay discount). Broadcast Rp 100/pesan stays unchanged — this is explicit now. Naming LOCKED Basic/Pro/Business. | `PRD-subscription-redesign.md:46-55` (revision), §2.3 `:88-90` (locked), §6 reference in sub-PRD rollup |
| `subscribtion-new/S1-package-catalog.md` | v0.1 2026-10-29 | **v0.3** 2026-11-04 | **FR-111** | **NEW**: MUV overage charge = `Rp 300 × (MUV − quota)` when over; **post-paid arrears** → next invoice; **NOT** wallet deduct. Dev (overage billing — money path). | `S1-package-catalog.md:85` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-112** | **NEW**: MUV counter = unique visitor per tenant per monthly period across **all channels**. Reset 00:00 WIB on day 1 (aligned to broadcast). Dedup definition = **OPEN (A-13 / OQ-10)**. Dev. | `S1-package-catalog.md:86` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-113** | **NEW**: Add-on channel (open a channel type IG/WA API/FB/Email/Widget) Rp 300.000/type/month. **Basic and Pro only** (Business NA). Dev + config. | `S1-package-catalog.md:87`, §11.1 `:165` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-114** | **NEW**: Add-on akun channel Rp 25.000/account/month flat, all tiers. Dev + config. Per-type max table in §11.1 (`:166`). | `S1-package-catalog.md:88`, §11.1 `:166` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-115** | **NEW**: Span-time 1/6/12 months; 6 = pay 5, 12 = pay 11 (prepay discount). Applies to subscribe + renewal. Dev + config. | `S1-package-catalog.md:89` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-116** | **NEW**: Channel activation (new user) — WA Web locked default + pick 1 extra from {IG, FB, Widget, WA API (Pro/Business only), Email}. All tiers. | `S1-package-catalog.md:170-174` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-117** | **NEW**: Initial channel pick is **locked after activation**; only add-on / remove-add-on changes it. | `S1-package-catalog.md:173` |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | **FR-118** | **NEW**: In-app Add-on management — existing subscriber edits add-on from `Settings → Subscription`; changes effective **next billing period** (recurring line-items); payment via APIBayar widget. | `S1-package-catalog.md:189-234` (new §11.5–§11.6) |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | D-S1-Quota | Quota table extended: AGENT 2/3/5, CHANNEL 2/4/unlimited, WA Web 1/3/3, BROADCAST fee-based, **MUV 300/500/1000** — the MUV row is new. | `S1-package-catalog.md:76` (FR-102) |
| `subscribtion-new/S1-package-catalog.md` | v0.1 | **v0.3** | D-S1-Broadcast | FR-108 restated: Broadcast Rp 100/msg stays as a **separate entity** from MUV (no fold-in). | `S1-package-catalog.md:82` |
| `subscribtion-new/S2-custom-package.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/subscribtion-new/S2-custom-package.md:6` |
| `subscribtion-new/S3-lifecycle.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/subscribtion-new/S3-lifecycle.md:6` |
| `subscribtion-new/S4-money-path.md` | v0.1 2026-10-29 | **v0.2** 2026-11-04 | **FR-405** | **NEW**: MUV overage billing (post-paid arrears) — charge computed at period close, line-item on **next invoice**; idempotent; non-negative guard; separate from broadcast Rp 100/msg. Also adds AC-6 (arrears idempotent) and AC-7 (overage non-negative). | `S4-money-path.md:39`, AC `:50-51` |
| `subscribtion-new/S4-money-path.md` | v0.1 | **v0.2** | D-S4-01 | Governance line updated: v0.2 is PRE-FREEZE, still P0 because F-01/F-02/F-12 are live bugs. | `S4-money-path.md:6, 13-15` |
| `subscribtion-new/S5-migration.md` | v0.1 2026-10-29 | v0.1 2026-10-29 | — | No change. | `prd/new-auth-flow/subscribtion-new/S5-migration.md:6` |
| `subscribtion-new/S6-billing-contract.md` | v0.1 2026-10-29 | **v0.2** 2026-11-04 | **FR-606**-ext | **EXTENDED**: Quota reset rule now reads "BROADCAST **and MUV** reset 00:00 WIB day 1". Channel/Agent carry-over unchanged. | `S6-billing-contract.md:40` |
| `subscribtion-new/S6-billing-contract.md` | v0.1 | **v0.2** | **FR-608** | **NEW**: MUV overage line-item (arrears) = `Rp 300 × (MUV − quota)` on next invoice; taxable (money). Reset counter day 1 00:00 WIB. | `S6-billing-contract.md:42`, AC-8 `:57` |
| `subscribtion-new/S6-billing-contract.md` | v0.1 | **v0.2** | **FR-609** | **NEW**: Span-time prepay discount expressed as effective price: 6 = 5×base, 12 = 11×base. PPN on **net** (after prepay discount). Applies subscribe + renewal. | `S6-billing-contract.md:43`, AC-9 `:58` |
| `test-plan/00-test-scenario-plan.md` | v0.1 2026-10-30 | v0.1 2026-10-30 | — | No change. (Scope now visibly undersized against MUV / add-on / span-time, but file version was not bumped — noted as follow-on, not a delta here.) | `prd/new-auth-flow/test-plan/00-test-scenario-plan.md:6` |

---

## 3. (b) Impact matrix — every TRD section that must be amended, with PRD source id

TRDs are listed in the same order as §1.2. **"Source id" column** cites the PRD FR / P-N / D / OQ id, with the PRD file:line it lives on. **"Severity"**: `L` label-only (e.g. rename), `M` content edit (new facts, no restructure), `H` restructure (new section / new data-model block / new sequence).

### 3.1 `trd-new-auth-flow-subscription-registration.md` (consolidated source)

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata header (`:4`) | Bump cited PRD versions: `00-index v0.1` → unchanged; `PRD-subscription-redesign v0.1` → **v0.2 2026-11-04**; `test-plan v0.1` → unchanged. Add `00-MASTER-auth-subscription.md v0.1 2026-11-05` as a sibling source. | D-M-01, D-PSR-01 | L |
| §1 traceability table (`:25-45`) | Add new rows / FR ids: FR-111, FR-112, FR-113, FR-114, FR-115, FR-116, FR-117, FR-118, FR-405, FR-606-ext, FR-608, FR-609. Also update P4 row to include P4-N10/N11/N12. Also replace "Flow/Connect/Command" naming cells. | FR-111..118 (`S1:85-89, 170-174, 189-234`), FR-405 (`S4:39`), FR-606/608/609 (`S6:40-43`), P4-N10..12 (`P4:74-76`) | H |
| §3 target architecture | Add MUV counter component (shared service; feeds S4 arrears + FR-606 reset) + add-on management surface. Update package-name callouts everywhere Flow/Connect/Command appears. | FR-112, FR-113, FR-114, D-PSR-01 (naming) | H |
| §5 cross-cutting decisions table (`:278-292`) | Add: X-D-MUV (MUV counter ownership + unique-visitor contract), X-D-SPAN (span-time expansion on invoice + proration). Confirm X-D7 FR-120 wording still carries S6 FR-603. | A-13, A-14, FR-115, FR-120 | H |
| §6.4 P4 (`:521-602`) | Add P4-N10 channel activation + add-on offer (2-step), P4-N11 span-time picker, P4-N12 MUV disclosure. Update D-P4-1 wording to "chosen inside APIBayar widget, no SatuInbox method picker" (LOCKED). | P4-N10..12 (`P4:74-76`), D-P4-1 (`P4:82`) | H |
| §6.7 S1 + S2 (`:720-770`) | Rename tier cells Flow/Connect/Command → Basic/Pro/Business everywhere. Insert FR-111..118. Update quota table with MUV row. Note FR-108 keeps Rp 100/msg as separate entity (not folded into MUV). Also propagate to §6.7.3 FR-120 resolver (unchanged, but ensure `features[]` list is the superset S2 + S6 expects). | FR-101..118, D-S1-Quota, D-S1-Broadcast (`S1:76-89, 165-166, 170-174, 189-234`) | H |
| §6.9 S4 + S6 (`:783-792`) | Add FR-405 arrears billing (MUV overage, idempotent, non-negative). Extend FR-606 to include MUV reset day 1. Add FR-608 (taxable arrears line-item) + FR-609 (span-time prepay PPN over net). | FR-405 (`S4:39`), FR-606 (`S6:40`), FR-608/609 (`S6:42-43`) | H |
| §6.11 FE cross-cutting (`:822-836`) | Add Add-on Management screen (`BMIQW` → `pjtSY`), Custom Provisioning (`b7uvTJ`), Cancel (`d7A0o`), Proration Preview (`wG7SQ`). Call out Upgrade/Downgrade / Invoice & Billing / Dunning/Suspend as **"rebuild candidates — design not in canvas"** (bring D-DSI-01 into TRD). | D-DSI-01 (`design-spec-subscription-inapp.md:24-30`) | M |
| §7.1 indexes (`:839-852`) | Add index for MUV counter collection (per `companyId + period` idempotency key; TTL / archival rule TBD). Add index for in-app add-on mutation audit log. | FR-112, FR-118 | M |
| §7.4 S5 migration (`:869-894`) | Rename target tiers to Basic/Pro/Business (FR-101). Confirm MUV counter does not need a backfill (define the "existing tenants start at 0 on day 1 after cutover" rule or flag as open). Confirm add-on member rows carry over as existing `isAddon:true` rows. | FR-101 rename, FR-111/112 | M |
| §9 testing (`:943-983`) | Add batches: MUV counter (correctness, idempotent reset day 1), MUV arrears (invoice line-item), add-on channel/akun recurring charge, span-time prepay math, in-app add-on effective-next-period. | FR-111..118, FR-405, FR-608/609 | M |
| §10 acceptance (`:985-1091`) | Append FR-111..118, FR-405, FR-606/608/609 rows with the PRD AC ids (S1 AC-13..23, S4 AC-6/7, S6 AC-8/9). | AC list across S1 §4+§11.3+§11.6, S4 §3, S6 §3 | M |
| §11.1 OQ table (`:1100-1125`) | **Close** OQ-14 (naming + prices + add-on prices now LOCKED by PM 2026-11-04). **Add** OQ-NEW-A13 (unique-visitor dedup), OQ-NEW-A14 (span-time at upgrade/downgrade/mid-term), OQ-NEW-BC (broadcast model confirm), OQ-NEW-MUVQ (Basic 300 quota tie-break). | 00-MASTER §5 `:159-167`, S1 FR-112 note `:86` | M |
| §12.1 conflicts (`:1137-1152`) | Replace the Flow/Connect/Command naming assumption (was OQ-14 ASSUMED) with LOCKED Basic/Pro/Business. Note that the design-spec-inapp v1.3 declares 3 missing screens (Upgrade/Downgrade, Invoice, Dunning) as rebuild candidates — CONFLICT with S3 which requires in-app dunning/suspend UI. | D-DSI-01 vs S3 FR-301..307 | M |
| Appendix B handoff (`:1216-1255`) | Update "Locked package names" from Flow/Connect/Command to Basic/Pro/Business. Add MUV counter and add-on module names to BE/FE card stamps. | P4-N9 `:73, 181`, 00-MASTER §4 `:150` | L |

### 3.2 `phases/README.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Status block (`:3-5`) | Note that PRD suite has partially rolled to PRE-FREEZE (P4 v0.2, sub-index v0.2, S1 v0.3, S4 v0.2, S6 v0.2, master v0.1). TRDs remain v0.1. | 00-MASTER §Governance `:11-15` | L |
| Consolidated source row | Flag consolidated TRD line-count and PRD-citations as stale until the amendment card lands. | — | L |

### 3.3 `phases/trd-00-foundation.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata (`:9-10`) | Bump sub-PRD index to v0.2 2026-11-04. Add 00-MASTER v0.1 as sibling. Add 00-auth-flow-master-diagram as a diagram source. | D-M-01, D-M-DIAG-NEW | L |
| §1 traceability (`:29-54`) | Add FR-111..118, FR-405, FR-608/609 → map to planned phase file `trd-04-subscribe-payment.md` (for P4-N10..12) and `trd-09-subscription-catalog-migration.md` (for S1/S4/S6 FR deltas). | PRD ids in §2 (a) | M |
| §3.2 use-case view (`:245-271`) | Add actors for Add-on (self-serve existing subscriber), MUV counter (internal sidecar), Prepay (span-time). | FR-115, FR-118 | M |
| §5 cross-cutting (`:314-333`) | Add X-D-MUV and X-D-SPAN (see §3.1). Keep X-D7 FR-120. | A-13, A-14, FR-112, FR-115 | M |
| §7.1 indexes (`:342-373`) | Add MUV counter index, in-app add-on mutation audit. | FR-112, FR-118 | M |
| §8 security/perf (`:374-422`) | Add note: MUV counter is privacy-sensitive (visitor identifiers) + hot-path (every inbound event across channels). | FR-112 | M |
| §11.1 OQ-14 (`:496`) | Mark PARTIALLY CLOSED — naming + prices + add-on prices + MUV quotas 300/500/1000 LOCKED by PM 2026-11-04. Quotas AGENT/CHANNEL/WA Web unchanged from v0.1 image. Remaining open: dedup (A-13), transitions (A-14). | 00-MASTER §4 `:150`, S1 FR-102 `:76` | L |
| §11 (new OQs) | Add OQ-NEW-A13, OQ-NEW-A14, OQ-NEW-BC, OQ-NEW-MUVQ. | 00-MASTER §5 `:159-167` | M |
| §12.1 CF table (`:525-541`) | Add: TRD tier names still use Flow/Connect/Command (consolidated `:601`, phase files §§ listed below) vs PRD LOCKED Basic/Pro/Business. | D-SI-01 | L |
| Appendix B (`:618`) | Change "runtime package names `Flow`, `Connect`, `Command`, `Custom` (locked)" → `Basic`, `Pro`, `Business`, `Custom`. | P4-N9 `:73` | L |

### 3.4 `phases/trd-P1-login-session-lifecycle.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| — | No material deltas. P1 PRD unchanged. Only housekeeping: optional link to 00-MASTER in the Metadata block. | D-M-01 | L |

### 3.5 `phases/trd-P2-register-email-first.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| — | No material deltas. P2 PRD unchanged. Housekeeping link to 00-MASTER. F-5 (D-P2-1 vs P5-N7 coupling) still open — unchanged. | D-M-01, F-5 (unchanged) | L |

### 3.6 `phases/trd-P3-register-member-owner-ceiling.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| — | No material deltas. P3 PRD unchanged. Housekeeping link to 00-MASTER. | D-M-01 | L |

### 3.7 `phases/trd-P4-subscribe-payment-pending.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata (`:9`) | Bump P4 citation to **v0.2 2026-10-29 PRE-FREEZE**. Add 00-MASTER link. | D-P4-1 (P4 v0.2) | L |
| §0 scope (`:18-30`) | Extend scope to P4-N10 channel activation + add-on offer, P4-N11 span-time picker, P4-N12 MUV disclosure. | P4-N10..12 (`P4:74-76`) | M |
| §1 traceability (`:32-51`) | Add rows for P4-N10/N11/N12. Keep D-P4-1 / D-P4-2 covered. | P4 §2.3 `:78-83` | M |
| §3 target design (`:83-177`) | Add §3.9 Channel activation screen (FE: `I7PVC`, BE: writes initial channel set, enforces FR-116/117 locking), §3.10 Add-on offer step (`pjtSY`, FE: 3 sections), §3.11 Span-time picker (D4), §3.12 MUV disclosure (D4/D5 cards). | FR-116/117 (`S1:170-174`), FR-113/114 (`S1:87-88`), FR-115 (`S1:89`), P4-N12 (`P4:76`) | H |
| §3.8 sequence (`:147-177`) | Insert channel-activation + add-on-offer steps BETWEEN D4 pick and D5 launcher. Update totals to include add-on line items and span-time multiplier. | P4-N10/N11 (`P4:74-75`) | H |
| §5 cross-cutting (`:186-199`) | Note span-time + MUV disclosure consume S1/S4 contracts; call out A-14 as open (span-time at mid-term upgrade/downgrade). | A-14 (`00-MASTER:159-167`) | M |
| §6 data/indexes (`:200-208`) | Add add-on line-item schema (`isAddon:true`, type ∈ {member, channel-open, channel-akun}), span-time duration field on `Subscription`/`PaymentLog`. | FR-107/113/114/115 | M |
| §7 obs/sec/perf (`:209-218`) | MUV counter cost and latency warning. | FR-112 | M |
| §8 testing (`:219-235`) | Add tests: channel activation default + locking (FR-116/117), add-on recurring line-items, span-time prepay math on checkout, MUV disclosure display. | AC-16, AC-17, AC-23, AC-9 (S6) | M |
| §9 OQs (`:236-254`) | Mark **OQ-14 CLOSED** (naming + prices locked). Add OQ-NEW-A13/A14/BC/MUV-Q cross-ref. Keep OQ-P4-1 (APIBayar inquiry = F-2, unchanged) open. | 00-MASTER §5 `:159-167` | M |
| §10.1 BE handoff (`:257-266`) | Add tasks: add-on channel-type gate (Basic/Pro only), add-on akun quota per channel type, span-time prepay calc + proration × span-time, MUV counter contract (writer + daily rollup). | FR-113/114/115, FR-112 | M |
| §10.2 FE handoff (`:267-273`) | Add: channel activation screen, add-on offer (3 sections + max 100 member stepper), span-time picker D4, MUV disclosure. Link design spec v1.0 §5/6/7 + design-spec-inapp v1.3 §11.5 & Add-on Management. | D-DS-01, D-DSI-01 | M |
| §10.3 shared (`:274-281`) | Update "Locked package names" (`:279`) Flow/Connect/Command → **Basic/Pro/Business/Custom**. Stamp P4-N9 as LOCKED + add new locked decisions (D-P4-1 / D-P4-2) explicitly. | P4-N9 `:73`, D-P4-1 `:82` | L |

### 3.8 `phases/trd-P5-subscription-gating.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata (`:11`) | P5 PRD unchanged. Add 00-MASTER link + note S3 is still v0.1 (TRD cites v0.1 — accurate). | D-M-01 | L |
| §5.4 shared decisions (`:294-303`) | When the FE gating banner lists plan/price, use Basic/Pro/Business (naming LOCK). | P4-N9 | L |
| §2.5 S3 state machine (`:115-172`) | **No change** to state names (`past_due` etc. remain). But flag follow-on: in-app Dunning/Suspend UI is a "rebuild candidate" per `design-spec-subscription-inapp.md v1.3 :24-30` — contradiction with S3 which requires in-app UI. Add a note; do not redesign. | D-DSI-01 vs S3 FR-301..307 | M |

### 3.9 `phases/trd-P6-custom-mode-kyb.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata | P6 PRD unchanged; add 00-MASTER link. | D-M-01 | L |
| §4 Frontend handoff (`:181-188`) | Link `design-spec-subscription-inapp.md v1.3 §Custom Provisioning` (node `b7uvTJ`) as the canvas-verified surface for CS/SuperAdmin provisioning. | D-DSI-01 | L |

### 3.10 `phases/trd-P7-account-recovery-email-change.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| — | No material deltas. P7 PRD unchanged. Housekeeping: optional 00-MASTER link. | D-M-01 | L |

### 3.11 `phases/trd-P8-register-via-lincah.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| §10 Testing / §13 Handoff (`:272`) | Change the "Locked runtime package names Flow/Connect/Command/Custom" callout → Basic/Pro/Business/Custom. (Rest of file remains BLOCKED on F-1, do not re-design.) | P4-N9 | L |

### 3.12 `phases/trd-S-subscription-catalog-billing-migration.md`

| TRD section | Amendment | Source id | Severity |
|---|---|---|---|
| Metadata (`:9-13`) | Bump S1 → **v0.3 2026-11-04**, S4 → **v0.2 2026-11-04**, S6 → **v0.2 2026-11-04**; S2 and S5 unchanged. Add 00-MASTER link. | D-SI-01, D-PSR-01 | L |
| §0 phase map (`:24-46`) | Update S1 FR scope to FR-101..118 (was FR-101..110). Call out span-time + MUV ties to S4/S6. | FR-111..118 | M |
| §1 traceability (`:48-61`) | Add rows for FR-111, FR-112, FR-113, FR-114, FR-115, FR-116, FR-117, FR-118 → §2.1. Add FR-405 → §3. Add FR-608, FR-609, FR-606-ext → §5. | S1 `:85-89, 170-234`, S4 `:39`, S6 `:40-43` | H |
| §2.1 S1 catalog (`:65-148`) | **Rename all tier cells Flow/Connect/Command → Basic/Pro/Business** at `:70, 73, 79, 82, 85, 97-100, 102, 129, 359`. Update quota table to include MUV 300/500/1000 (`S1:76`). Add FR-111/112 (MUV counter + arrears). Add FR-113/114 (add-on channel + akun). Add FR-115 (span-time math + config). Add FR-116/117 (channel activation + initial-channel lock). Add FR-118 (in-app add-on management screen). Update GAP list: `features[]` (existing), MUV type (new), add-on channel type (new), span-time prepay discount (new), add-on akun type (new). Confirm `isAddon:true` reuse. | S1 §3/§5/§11 | H |
| §2.2 S2 custom snapshot (`:149-209`) | Update AC-4 example: "snapshot came from **Basic**" instead of Flow. S2 PRD unchanged, no other edits. | FR-101 rename | L |
| §3 S4 money path (`:210-272`) | Add §3.6 **FR-405 MUV overage billing (arrears)**: compute at period close; idempotent (one line-item per period per company); non-negative; ownership = payment-service; counter source = MUV counter (new). Add AC rows AC-6/AC-7. | S4 `:39, 50-51` | H |
| §5 S6 billing (`:325-355`) | Extend FR-606 to include MUV reset. Add FR-608 (taxable arrears line-item, Rp 300 × overage) and FR-609 (span-time prepay — subtotal = `n × base` where n ∈ {1,5,11}; PPN on net). Link to §3.6 for the counter source. | S6 `:40, 42-43` | H |
| §6 Gaps and conflicts (`:356-371`) | Replace GAP-S1b wording ("Flow/Connect/Command seed not in repo") → "Basic/Pro/Business seed not in repo". Add gap entries: "MUV counter engine missing in BE v2.7.0" and "span-time prepay discount missing in `PackagePricing`". | D-S1-Quota | M |
| §7 OQ (`:372-402`) | **Close OQ-14** (naming + prices + add-on prices LOCKED). Add OQ-NEW-A13 (dedup), OQ-NEW-A14 (span-time transitions), OQ-NEW-BC, OQ-NEW-MUVQ. | 00-MASTER §5 `:159-167` | M |
| §8.3 shared decisions (`:433-444`) | Update item: "Package names are locked: Flow/Connect/Command/Custom" → **Basic/Pro/Business/Custom**. | P4-N9 | L |

---

## 4. (c) Ordered list of TRD amendments the next card must make

Grouped by TRD file, in the order the amendment card should execute. Every amendment carries a PRD source pin. Severity reused from §3 (`L/M/H`).

### 4.1 `trd-new-auth-flow-subscription-registration.md` (consolidated)

1. **(L)** Replace every tier name `Flow / Connect / Command` with `Basic / Pro / Business` across §1 traceability, §6.7 catalog, §10 acceptance, and Appendix B. Source: P4-N9 (`prd/.../P4-subscribe-payment-pending.md:73, 181`) and 00-MASTER §4 (`prd/.../00-MASTER-auth-subscription.md:150`).
2. **(L)** Bump PRD citations in the metadata block: PRD-subscription-redesign → v0.2, test-plan → unchanged, add 00-MASTER v0.1. Source: file headers in §1.1 above.
3. **(M)** Extend §6.4 P4 sub-sections with P4-N10/N11/N12 (channel activation + add-on offer, span-time picker, MUV disclosure). Source: `prd/.../P4-subscribe-payment-pending.md:74-76, 126-156`.
4. **(H)** Rewrite §6.7 S1 to include FR-111..118 (MUV counter + overage, add-on channel + akun, span-time, channel activation + lock, in-app add-on). Source: `prd/.../S1-package-catalog.md:85-89, 170-174, 189-234`.
5. **(H)** Add §6.9 sub-sections: FR-405 MUV arrears (S4), FR-606 extension + FR-608 + FR-609 (S6). Source: `prd/.../S4-money-path.md:39`, `prd/.../S6-billing-contract.md:40-43`.
6. **(M)** Add indexes and schema notes in §7.1 for MUV counter + add-on line-items + in-app add-on mutation audit. Source: FR-112, FR-113, FR-114, FR-118.
7. **(M)** Update §9 testing with MUV/arrears/add-on/span-time/in-app batches. Source: S1 AC-13..23, S4 AC-6/7, S6 AC-8/9.
8. **(M)** Append FR-111..118, FR-405, FR-606/608/609 rows into §10 acceptance table. Source: PRD AC blocks.
9. **(M)** §11.1 OQ: close OQ-14; add OQ-NEW-A13, A14, BC, MUV-Q from 00-MASTER §5. Source: `prd/.../00-MASTER-auth-subscription.md:159-167`, `prd/.../S1-package-catalog.md:86`.
10. **(M)** §12.1 CF: remove Flow/Connect/Command-naming conflict; add CF for "design-spec-inapp v1.3 lists 3 missing screens vs S3 lifecycle requirement". Source: `prd/.../subscribtion-new/design-spec-subscription-inapp.md:24-30`.
11. **(L)** Appendix B: rename locked package list. Source: P4-N9.

### 4.2 `phases/README.md`

12. **(L)** Add a one-line note: "Per audit `trd/new-auth-flow/audit-prd-vs-trd-delta.md`, PRD suite has partially rolled to PRE-FREEZE (P4 v0.2, sub-index v0.2, S1 v0.3, S4 v0.2, S6 v0.2, master v0.1); TRD set remains at v0.1 until next card."

### 4.3 `phases/trd-00-foundation.md`

13. **(L)** Metadata: bump sub-PRD index to v0.2 2026-11-04; add 00-MASTER v0.1 + 00-auth-flow-master-diagram. Source: file headers.
14. **(M)** §1 traceability: map FR-111..118, FR-405, FR-608/609 to planned phases. Source: PRD FR ids above.
15. **(M)** §5 cross-cutting: add X-D-MUV + X-D-SPAN. Source: 00-MASTER §4, S1 FR-112/115.
16. **(M)** §7.1 indexes: add MUV counter + in-app add-on audit. Source: FR-112, FR-118.
17. **(M)** §8 security/perf: add MUV privacy + hot-path note. Source: FR-112.
18. **(L)** §11.1: mark OQ-14 partially CLOSED; add OQ-NEW-A13/A14/BC/MUV-Q. Source: 00-MASTER §5.
19. **(L)** §12.1 CF: add naming drift entry. Source: `trd-00-foundation.md:618`, `trd-S-...:70-85`, `trd-P4-...:194, 279`.
20. **(L)** Appendix B (`:618`): rename locked package names. Source: P4-N9.

### 4.4 `phases/trd-P1-login-session-lifecycle.md`

21. **(L)** Metadata: add 00-MASTER link. No content edits. Source: 00-MASTER.

### 4.5 `phases/trd-P2-register-email-first.md`

22. **(L)** Metadata: add 00-MASTER link. Keep F-5 open; no content changes. Source: 00-MASTER.

### 4.6 `phases/trd-P3-register-member-owner-ceiling.md`

23. **(L)** Metadata: add 00-MASTER link. Source: 00-MASTER.

### 4.7 `phases/trd-P4-subscribe-payment-pending.md`

24. **(L)** Metadata: P4 citation → v0.2 2026-10-29 PRE-FREEZE; add 00-MASTER link. Source: `P4:6-10, 82`.
25. **(M)** §0 scope + §1 traceability: add P4-N10/N11/N12. Source: `P4:74-76`.
26. **(H)** §3 add new design sub-sections (channel activation, add-on offer, span-time picker, MUV disclosure). Source: `P4:74-76, 126-156`, `S1:170-174, 189-234`.
27. **(H)** §3.8 sequence: insert channel-activation + add-on steps; show span-time multiplier on D5 summary. Source: P4-N10/N11.
28. **(M)** §8 testing: add batches listed in §3.7 above. Source: AC-16/17/23 (S1), AC-9 (S6).
29. **(M)** §9 OQs: close OQ-14; add new OQs from 00-MASTER §5; keep OQ-P4-1 open. Source: 00-MASTER §5.
30. **(M)** §10.1 BE / §10.2 FE handoff: add specific tasks for add-on gating, span-time math, MUV counter, channel activation UI. Source: FR-112/113/114/115/116/117/118 per §1.1 above.
31. **(L)** §10.3 shared: update locked-names line to Basic/Pro/Business/Custom; stamp D-P4-1/D-P4-2 explicitly. Source: `P4:82-83`.

### 4.8 `phases/trd-P5-subscription-gating.md`

32. **(L)** Metadata: add 00-MASTER link. Source: 00-MASTER.
33. **(M)** §2.5 add note: `design-spec-subscription-inapp.md v1.3` lists Dunning/Suspend UI as a "rebuild candidate" — contradiction to S3 requirement. Flag as follow-on; do not redesign here. Source: `design-spec-subscription-inapp.md:24-30`.
34. **(L)** §5.4 shared: when banner shows plan, use Basic/Pro/Business. Source: P4-N9.

### 4.9 `phases/trd-P6-custom-mode-kyb.md`

35. **(L)** Metadata: add 00-MASTER link. Source: 00-MASTER.
36. **(L)** §4 FE handoff: link design-spec-inapp v1.3 §Custom Provisioning (`b7uvTJ`). Source: `design-spec-subscription-inapp.md:6-10, §12`.

### 4.10 `phases/trd-P7-account-recovery-email-change.md`

37. **(L)** Metadata: add 00-MASTER link. Source: 00-MASTER.

### 4.11 `phases/trd-P8-register-via-lincah.md`

38. **(L)** Line `:272` locked package names → Basic/Pro/Business/Custom. All other P8 content remains blocked. Source: P4-N9.

### 4.12 `phases/trd-S-subscription-catalog-billing-migration.md`

39. **(L)** Metadata: bump S1 → v0.3, S4 → v0.2, S6 → v0.2; add 00-MASTER link. Source: file headers.
40. **(L)** §2.1 global rename Flow/Connect/Command → Basic/Pro/Business at `:70, 73, 79, 82, 85, 97-100, 102, 129, 359, 416, 435`. Source: P4-N9, D-SI-01.
41. **(H)** §2.1 extend: FR-111, FR-112, FR-113, FR-114, FR-115, FR-116, FR-117, FR-118 sub-sections; update FR-102 quota table to add MUV row. Source: `S1:85-89, 76, 170-174, 189-234`.
42. **(H)** §3.6 new sub-section FR-405 MUV arrears billing. Source: `S4:39, 50-51`.
43. **(H)** §5 extend FR-606 and add FR-608 + FR-609. Source: `S6:40, 42-43`.
44. **(M)** §6 GAP list: rename GAP-S1b; add MUV + span-time GAP rows. Source: `S1:131`.
45. **(M)** §7 OQ: close OQ-14; add OQ-NEW-A13/A14/BC/MUV-Q. Source: 00-MASTER §5.
46. **(L)** §8.3 shared: rename locked package names. Source: P4-N9.

### 4.13 Sitewide housekeeping (optional)

47. **(L)** Add a `See also` block in every phase TRD linking `prd/new-auth-flow/00-MASTER-auth-subscription.md` + `prd/new-auth-flow/00-auth-flow-master-diagram.md`. The current TRDs only cite `00-index-dependency-map.md` because the master files did not exist on 2026-11-03.

---

## 5. (d) Contradictions, orphan FR ids, blockers

### 5.1 Contradictions found in this pass

| ID | Statement A (PRD) | Statement B (TRD) | Evidence | Action |
|---|---|---|---|---|
| C-NAME | Package names LOCKED Basic/Pro/Business/Custom. | TRDs still say Flow/Connect/Command. | PRD: `00-MASTER:150`, `P4:73,181`, `S1:75`. TRD: `trd-00-foundation.md:618`, `trd-S-...:70-85, 97-100, 129, 359, 416, 435`, `trd-P4-...:194, 279`, `trd-P8-...:272`, consolidated `:601`. | Rename, per §4 above. |
| C-DUNNING-UI | S3 requires in-app dunning/suspend/grace UI + state. | `design-spec-subscription-inapp.md v1.3 :24-30` marks Upgrade/Downgrade, Invoice & Billing, Dunning/Suspend as *missing from canvas, rebuild candidates*. | See cited line ranges. | Flag; do not redesign the flow in TRD. Needs a design card. |
| C-BROADCAST-MODEL | FR-108 keeps Broadcast Rp 100/msg as a separate entity. 00-MASTER §5 (`:162`) lists `BC` as "CONFIRM PM (notes 2026-11-05)" — i.e. PM is reconsidering whether broadcast should be reframed as quota + overage like MUV. | TRDs assume Rp 100/msg is final. | PRD: `S1:82`, `00-MASTER:162`. | Flag as open; do not decide. |
| C-MUV-BASIC | `00-MASTER §5 MUV-Q` lists "Basic MUV 300 = free 300 — recheck?" as PM confirm item. | S1 FR-102 says Basic MUV quota = 300 (`S1:76`); FR-111 overage from the same 300. | PRD-only. TRD does not have an MUV row. | Flag as open; MUV-row entry must land in TRD only after confirm. |

### 5.2 Orphan or newly-introduced FR ids

- **FR-111 MUV overage** (`S1:85`) — not referenced anywhere in TRD. Must land in `trd-S §3.6` (money path).
- **FR-112 MUV counter** (`S1:86`) — not referenced; new component with its own OQ (A-13 dedup). Must land in `trd-S §2.1` + foundation §5/§7.
- **FR-113 add-on channel** (`S1:87`) — not referenced; needs `trd-S §2.1` + `trd-P4 §3`.
- **FR-114 add-on akun** (`S1:88`) — not referenced; needs `trd-S §2.1` + `trd-P4 §3`.
- **FR-115 span-time** (`S1:89`) — not referenced; needs `trd-S §2.1` (catalog + prepay math) + `trd-P4 §3` (D4 picker) + S6 §5 (PPN on net).
- **FR-116 channel activation** (`S1:170-174`) — not referenced; `trd-P4 §3` + `trd-S §2.1`.
- **FR-117 initial-channel lock** (`S1:173`) — not referenced; `trd-P4 §3` + FE validation.
- **FR-118 in-app add-on** (`S1:189-234`) — not referenced; needs a new FE surface entry (links `design-spec-subscription-inapp.md:189-234` + canvas `pjtSY`).
- **FR-405 MUV arrears billing** (`S4:39`) — not referenced; `trd-S §3.6` (new) + consolidated §6.9.
- **FR-608 taxable MUV line-item** (`S6:42`) — not referenced; `trd-S §5` + consolidated §6.9.
- **FR-609 span-time PPN over net** (`S6:43`) — not referenced; `trd-S §5` + consolidated §6.9.
- **P4-N10/N11/N12** (`P4:74-76`) — not referenced; `trd-P4 §0/§1/§3` (new sub-sections).
- **D-P4-1 / D-P4-2** (`P4:82-83`) — partially referenced in `trd-P4 §3.6` via "Method selection happens inside the APIBayar widget", but not stamped as LOCKED PM decisions on the shared-decisions list. Minor L-level cleanup.

### 5.3 Blockers that remain open (do NOT answer in this card)

| ID | Blocker | Status | Where |
|---|---|---|---|
| F-1 | Lincah OAuth contract absent | OPEN. P8 PRD unchanged, remains BLOCKED. | `prd/.../P8-register-via-lincah.md:33-34`; `trd-P8-register-via-lincah.md:0, 9, 46-70` |
| F-2 / OQ-P4-1 | APIBayar status-inquiry endpoint existence | OPEN. P4 v0.2 still says "fallback to P4-N3 TTL". | `prd/.../P4-subscribe-payment-pending.md:66, 180, 237`; `00-MASTER §5 OQ-P4-1 :166` |
| F-4 / FR-403 | APIBayar webhook HMAC signing scheme | OPEN. S4 FR-403 unchanged. | `prd/.../S4-money-path.md:37` |
| F-5 | D-P2-1 (non-custom skip approval) vs P5-N7 (never-subscribed gate) ship coupling | OPEN. No decision in any new PRD. | `trd-00-foundation.md §12.2 F-5`; PRDs unchanged. |
| A-13 | MUV unique-visitor dedup definition across channels | OPEN (new, 2026-11-05). PM + Eng. | `prd/.../00-MASTER-auth-subscription.md:161`; echoed by `prd/.../S1-package-catalog.md:86` OQ-10 |
| A-14 | Span-time behaviour at upgrade / downgrade / mid-term cancel | OPEN (new, 2026-11-05). PM. | `prd/.../00-MASTER-auth-subscription.md:162` |
| BC | Broadcast model — stay flat Rp 100/msg or convert to quota + overage | CONFIRM (new, 2026-11-05). PM. | `prd/.../00-MASTER-auth-subscription.md:163` |
| MUV-Q | Basic MUV 300 = free 300, same number — intended or artefact? | CONFIRM (new, 2026-11-05). PM. | `prd/.../00-MASTER-auth-subscription.md:164` |
| OQ-14 (status change) | Plan names + base prices + add-on member prices | **LOCKED** by PM 2026-11-04 → treat as closed; MUV quotas 300/500/1000 now also PRD-fixed. | `prd/.../P4-subscribe-payment-pending.md:73, 181`, `prd/.../S1-package-catalog.md:75-76`, `prd/.../00-MASTER-auth-subscription.md:150` |

### 5.4 Overrides of entries in TRD §11 (OQ) and §12 (conflicts / infeasible)

- TRD consolidated §11 **OQ-14** (`trd-new-auth-flow-subscription-registration.md:1118`): PRD now LOCKS the names + prices + add-on prices + MUV quotas. **Override → close (partial): names + prices confirmed; derivative dedup/transition questions open.**
- TRD consolidated §11 **OQ-17** (migration policy remap+grandfather) (`:1122`): still open; sub-PRDs unchanged.
- TRD consolidated §11 **OQ-19** (subscription claim staleness ≤15m, X-D2): still open.
- TRD consolidated §12.1 **CF-3** (S3 status enum vs runtime) (`:1143`): still open; S3 v0.1 unchanged.
- TRD consolidated §12.1 **CF-4** (dunning H-3/+7/+14/+30 vs code +10d grace) (`:1144`): still open; S3 unchanged.
- TRD consolidated §12.2 **F-1 / F-2 / F-4 / F-5**: unchanged (see §5.3).

### 5.5 TRD rows that should not be touched

- Anything inside `trd-P1`, `trd-P2`, `trd-P3`, `trd-P7` except metadata — the PRDs they trace are **unchanged on disk**. Do not do a drive-by edit.
- The design sections in `trd-P5` (the gating math itself) — P5 PRD + S3 PRD unchanged. Only the "Dunning/Suspend UI rebuild candidate" note is new, and that is a reference, not a re-design.
- `trd-P8` remains BLOCKED — change naming line only.

---

## 6. Non-exhaustive confirmations of cross-references

| Cross-ref | PRD claim | Where PRD says it | TRD coverage today | Verdict |
|---|---|---|---|---|
| `00-MASTER` is the new umbrella | "payung tertinggi" | `00-MASTER-auth-subscription.md:6, 11` | Not linked from any TRD. | Link from every phase TRD metadata block. |
| `00-auth-flow-master-diagram.md` as master mermaid | Master diagram of P1–P8 + subscription touchpoints | `00-auth-flow-master-diagram.md:1-14` | Not referenced by any TRD. | Link from `trd-00-foundation §3`. |
| Design-spec `auth-subscription-design-spec.md v1.0` as canonical onboarding spec | "design PRD khusus untuk tim design" | `design-spec/auth-subscription-design-spec.md:4-11` | Not referenced by any TRD. | Link from `trd-P4 §10.2`, `trd-P2 §FE`, `trd-P5 §5.2`. |
| Design-spec-inapp v1.3 as canonical in-app subscription surfaces | 6 canvas-verified screens; 3 rebuild candidates | `design-spec-subscription-inapp.md:6-10, 24-30` | Not referenced by any TRD. | Link from `trd-P6 §4 FE`, consolidated `§6.11 FE`, `trd-S §2.1`, `trd-P5 §2.5` (contradiction call-out). |
| Sub-index v0.2 execution order | S4 → S1 → S2/S3 → S5 → S6 | `subscribtion-new/00-index-subscription.md §2.1 :56-66` | Already matches `trd-S §0 :24-46`. | No change required beyond the version bump. |

---

## 7. Deliverable checklist (self-check vs task acceptance)

- [x] Diff table for every PRD file (`§2 (a)`): 22 rows, includes P1..P8, S1..S6, master index, sub-index, auth-flow master diagram, two design-specs, and test plan.
- [x] Impact matrix for every TRD file (`§3 (b)`): 12 TRD files + `phases/README.md`; every row has a PRD source id and a TRD section target, with severity.
- [x] Ordered TRD-amendment list (`§4 (c)`), grouped by TRD file; each entry pinned to a PRD file:line or FR id.
- [x] Contradictions / orphan FR ids / blockers flagged (`§5 (d)`); overrides on TRD §11 / §12 called out explicitly.
- [x] No PRD edits, no TRD edits, no backend/ or frontend/ touch.
- [x] No LLM-invented FR ids; every ID cited exists in the source file:line listed.

---

## 8. Open items left for the next card

1. Decide whether the amendment card bumps the TRD set to v0.2 in one commit, or does a slice-per-file sequence (recommendation: one commit per TRD file; safer to review).
2. Decide whether to pre-open the follow-on design card for the 3 "rebuild candidate" screens (Upgrade/Downgrade, Invoice & Billing, Dunning/Suspend) or defer it to a design triage.
3. Confirm with analyst whether P4 v0.2 D-P4-1/D-P4-2 count as "LOCKED by PM" for the purpose of removing OQ-6 (`/subscription` vs `/settings/subscriptions/*`). The PRD text says the method picker is LOCKED, not the FE route.
4. Confirm whether to wait for A-13 (dedup) / A-14 (span-time transitions) before stamping FR-112 / FR-115 into TRD (safer) or to design around a placeholder (faster).

---

End of audit. This file is the input to the next card, not an edit of the TRDs or the PRDs.
