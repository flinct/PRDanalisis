# Assessment Report — WP OP #2908 Widget Domain Topic Filter (PRD v1.4)

> **Type:** PRD Analysis / Review (decision-bearing)
> **Artifact owner:** Analyst (default)
> **Date:** 2026-11-25
> **PRD under review:** OP #2908 description v1.4 (2026-11-13) — mirror file `PRD/Widget/PRD Widget - Domain Topic Filter Patch.md` (byte-identical except ROADMAP-META + trailing newline)
> **Base PRD:** `PRD/Widget/PRD Widget.md` v1.2 (rev-history line 14 points to this patch)
> **Upstream:** Change Intake Brief v1.2 (`widget-domain-topic-filter-change-intake-brief.md`), `analysis-per-topic-domain-restriction.md`, `summary/2026-08-22-estimasi-op-2908-widget-domain-topic-filter.md` (dev 26h / QA 12h)
> **Evidence:** live OP API (WP + 12 activities, 0 relations), PRDanalisis repo, BE checkout `omnichannel-satuinbox-be` @ `648d50e9`, FE checkout `omnichannel-satuinbox-fe` @ `740ca126` (read-only)

---

## 1. Verdict

**Proceed with conditions** — 3 P0 spec fixes, 5 P1 before Requirement Package Freeze.

The patch is architecturally sound, additive, and genuinely backward compatible. The blocking gaps are all *specification* gaps: the origin plumbing the PRD assumes does not exist at the point it names, the described Mongo filter is not the filter the data model needs, and the validation table contradicts itself. The matching-example defects from v1.3 were already fixed in v1.4 — §5.1 and §5.2 no longer contradict each other.

---

## 2. What the patch is

| Dimension | Reality check |
|---|---|
| Nature | Additive improvement on existing `WidgetTopicInfo` inside `AccountChannel.widgetProperties.widgetTopics[]`. New optional `allowedDomains: string[]`. |
| Scope | No new screen. (i) `domain` query param on the **existing** open endpoint `GET /account-channel/topics`, (ii) one input per topic row in the **existing** widget-account create/edit modal, (iii) `origin` param on the widget embed iframe URL. |
| Backward compat | `[]`/missing = visible everywhere → **structurally true**: today's pipeline has no domain predicate (`buildTopicMatchStage` = `channel ∈ ids` + `connectionStatus=ACTIVE` + `isDeleted=false` + `widgetTopics` non-empty). An optional predicate with fail-open preserves current behavior exactly. |
| Base-PRD placement | Base PRD v1.2 rev line + FR-020..024 (topic per widget account) + §15 data contract. The patch rides on the right record — topic is per-account, not per-company. |
| OP metadata | Status `Specified`, version `prod-2.8.5`, 2026-11-02 → 2026-11-30, 12h work / 3h spent. Version lineage 2.8.1→2.8.3→2.8.4→2.8.5 clean. |

---

## 3. Current code state (verified, not inferred)

**Nothing implemented.** `rg` over both checkouts: zero hits for `allowedDomains`, `matchDomain`, `Domain yang Diizinkan`.

| Layer | File | Today |
|---|---|---|
| Proto request | `proto/channel.proto:174` `GetAccountChannelsTopicsRequest` | `companyContext` only — no domain/origin field |
| Proto topic model | `proto/channel.proto:293` `AccountChannelWidgetTopicInfo` | `topicId, topicName, lastSyncAt?, subTopic?` |
| Proto create model | `proto/channel.proto:220-225` `CreateAccountWidgetTopic` | `topicId, subTopic?` |
| Mongo schema | `apps/channel-service/.../schemas/account-channel.schema.ts:60-82` | `WidgetTopicInfo { topicName, subTopic?, lastSyncedAt }` |
| Aggregation | `account-channel.service.ts:418-560` → `buildTopicPipeline` (`$match` → `$unwind` → `$group` → `$project`) | no domain predicate; `$addToSet` topics, `$push` subtopics |
| Gateway open API | `account-channel.open.controller.ts:47-58` | `@Get('topics')`, **no** `@Query()` — no DTO to extend |
| Widget iframe client | FE `use-livechat-widget-api-request.ts:17-21` | `api.get('/account-channel/topics')` — no params; single query key `FETCH_WIDGET_TOPICS` |
| Widget form gate | FE `LivechatConversationForm.tsx:27-30` + `TopicSection.tsx` | `topics.topics.length===0` → `isFormDisabled` + `EmptyStateWidget` |
| FE admin form | FE `useWidgetAccountAction.ts:101-118` | `isTopicsChanged()` rebuilds `widgetTopics: [{topicId, subTopic?}]` |
| Embed script | FE `chat-widget-setup.ts:242-266` | iframe src = `allowedOrigin + /livechat/home?license=…` (+ `si_open_livechat`, `si_guest_resume`) — no origin param |

**Estimation reconciliation:** the 2026-08-22 estimate (26h dev / 12h QA) predates wildcard support and `matchDomain()` as a first-class FR. Wildcard + IP branch + `www.` strip + 10-entry validation roughly doubles the util and unit-test surface; OP still carries 12h. **Re-estimate before sprint commit** — recommended dev 30-34h, QA 14-16h (§5.2 alone is 11 match cases, §6 another 10 edge cases).

---

## 4. P0 — blocking (spec must change before coding)

### P0-1 — Origin plumbing does not exist where the PRD says it does (FR-PATCH-010/011)

`apiGetTopics()` runs **inside the widget iframe** served from `allowedOrigin` (`…/livechat/home`). There, `window.location.origin` is the **widget host**, not the customer site — inverted from what FR-PATCH-011 needs. The host origin exists only in the embed script on the customer page, and it is never forwarded today.

Both FRs are implementable, but the spec omits the three things that decide correctness:

1. **Param contract** — pass origin only (scheme+host+port), not full referrer path, URL-encoded. Two iframe src build sites need it: `chat-widget-setup.ts:245` (livechat) and `:264` (marketplace, inline template string).
2. **Read site inside the iframe** — Next.js App Router: `useSearchParams()` (Suspense boundary) or server `searchParams`. State it so the dev does not reach for `window.location`.
3. **Negative statement** — `apiGetTopics()` cannot derive hostname locally; it must receive it.

**Condition:** restate FR-PATCH-010/011 as an explicit 3-hop chain (embed script → iframe URL `origin` param → `?domain=` on API), with format, both build sites, and the read site.

### P0-2 — Filter must run per unwound topic entry, not as `$elemMatch` over the array

`GET /account-channel/topics` is **company-scoped**: `getWidgetChannelIds(company)` → all ACTIVE widget channels → the same topic can exist on several accounts, each with different `allowedDomains`. §8 ("filtered by domain via MongoDB `$elemMatch`") and §10 ("`$elemMatch` on ~10-50 topics") describe an array-level match that does not express the needed semantics. Correct shape: the predicate must run **inside** the `$unwind`ed document, between `$unwind` and `buildTopicGroupStage` — dropping only entries whose **non-empty** `allowedDomains` fails to match.

Consequences never stated:

- `allowedDomains` is **per (accountChannel, topic) pair**, not a topic-level property. Two accounts sharing one `topicId` with different domains is a supported configuration.
- Subtopics are emitted by the same `$group` from the same unwound doc, so they inherit the parent entry's `allowedDomains` **only if** the predicate runs pre-group. Say it, or implementations will diverge.

**Condition:** rewrite FR-PATCH-003/004 + §8 + §10 to "filter per unwound `widgetTopics` entry before `$group`; empty/missing array always kept; subtopics follow their parent entry; per-(accountChannel, topic) granularity".

### P0-3 — Validation table contradicts itself (FR-006/014 vs §5.3)

| Conflict | Reality |
|---|---|
| "hostname only, no port" vs extractor | `window.location.origin` **always** includes a non-default port (`localhost:3000`, `192.168.1.18:8080`). §5.3 rejects `:` outright → dev invents behavior. **Port must be stripped by the extractor** and documented. |
| §5.3 rejects `:` | Silently also rejects IPv6 (`[::1]`). IPv6 is never declared out of scope. |
| IP wildcard | §1 lists multi-label wildcard + regex as non-scope, §5.2 nonetheless gives `*.192.168.1.1` a full truth table, and §5.3 validation **does not reject** `*.192.168.1.1`. Reader gets both "unsupported" and "here is the exact result". v1.4's note softens the wording; the validation gap remains. Either reject `*.`+IP on save, or delete those example rows. |
| §7 row 2 | Labels a **query param** "Trimmed, lowercased on save" — save-time language on a transient value. Split the table: persisted field vs transient param. |
| Wildcard typing | No rule for `*` or `*.` alone. |

**Condition:** add port-strip rule, reject `*.`+IP in validation, declare IPv6 unsupported, split §7 rows, define `*`/`*.` edge behavior.

---

## 5. P1 — resolve before freeze

### P1-1 — Cross-feature blast radius not enumerated (highest real-world risk)

The patch silently **removes topics** from a shared endpoint. §11 lists proto/aggregation/UX/fail-open only. Verified affected consumers:

| Consumer | Impact |
|---|---|
| `useWidgetAccountAction.ts:101-118` (`isTopicsChanged` + payload rebuild) | Rebuilds topics as `{topicId, subTopic?}`. If BE accepts `allowedDomains` but this mapper is not extended, **every account edit silently wipes all domain restrictions**. Not mentioned anywhere in the PRD. Highest-value single line to fix. |
| `ActionWidgetAccountTopicFormField.tsx` (per-topic row) | Must seed existing `allowedDomains` on edit, not just render an empty input. |
| `WidgetAccountColumn.tsx:47,68` (account list chips) | No signal that a topic is domain-restricted → admins cannot audit restrictions without opening each modal. UX gap, not a defect. |
| `getUsedTopicIds` / `GetUsedTopicsRequest` (topic dropdown excludes already-used topics) | Not domain-aware. Correct (usage ≠ visibility) but must be stated or a dev will "fix" it and break account creation. |
| Marketplace widget (`chat-widget-setup.ts:264`) | No topic picker verified in the marketplace flow; PRD touches only the livechat iframe URL. Declare in-scope or out-of-scope. |
| Conversation config / `ConversationItem.tsx:38` | Historical conversations keep their tag (base PRD EC-006). OK, no action. |

**Condition:** one §11 risk row per consumer above + hard FR "FE payload mapper MUST preserve `allowedDomains` on update", with an edit-save round-trip regression test.

### P1-2 — Zero matching topics = dead widget, not merely "no topic selector"

`LivechatConversationForm` derives `hasNoTopics` from the same `topics.topics` array as the picker, then sets `isFormDisabled`; `TopicSection` renders `EmptyStateWidget`. US-PATCH-002 AC#2 says "no topic selector (form skips topic selection)" and EC-PATCH-004 hedges "if conversation form allows" — the actual end-user outcome for a fully-restricted widget on an unlisted domain is a **chat entry that cannot be used at all**. Defensible, but must be an explicit product statement plus an admin-side warning, or it will be filed as a defect ("widget button does nothing").

### P1-3 — Origin is client-controlled in both directions

A visitor can send `?domain=` arbitrarily or omit it and see all topics. Accepted by intent (§10, EC-PATCH-009), but §10's "Security" line reads as if tenant scope protects something. Reword: **not a security boundary in either direction** — it neither prevents topic enumeration nor guarantees a topic stays off-domain.

### P1-4 — Two silent staleness paths on the admin edit path

`GetAccountChannelsTopics` is uncached (§10 correct there), but:

1. `getWidgetChannelIds()` uses `CacheUtils`/`cacheService` (`CHANNELS_BY_PLATFORM`) — channel-membership staleness now also drives which topics appear.
2. The widget's TanStack query holds **one** key `FETCH_WIDGET_TOPICS` with no domain component. If `domain` becomes a param, the key must include it (or be provably constant per iframe session), else a re-instantiated iframe on another host can be served the previous origin's cached list.

EC-PATCH-006 ("applies on next widget page load") also understates that the iframe persists across same-page navigations, so "next page load" may arrive much later than the admin expects.

### P1-5 — `www.` strip and unhandled hostname shapes

`matchDomain()` strips `www.` from input **and** patterns, so `www.toko-a.com` and `toko-a.com` patterns are indistinguishable — nothing tells the admin that entering `www.` is meaningless. Also unaddressed: trailing-dot FQDN (`toko-a.com.`) and IDN/punycode (`.co.id`, `xn--`) both pass validation but will not match as expected. Hint/validation line each, no logic change.

---

## 6. Regression scope

| Area | Must verify |
|---|---|
| Existing accounts with no `allowedDomains` | Identical topic list on every domain; form behavior unchanged (the entire backward-compat claim) |
| Account create/edit round-trip | `widgetTopics` incl. `allowedDomains` preserved on edit — no field wipe (P1-1) |
| Topic dropdown on create (`getUsedTopicIds`) | Unchanged results |
| Conversation creation with topic tag | Still tagged; routing unaffected |
| Widget settings cache (1-day TTL) | Unchanged; no new key |
| Open API without `domain` | Byte-identical response to today (fail-open) |
| `TopicSection` / `EmptyStateWidget` | Reachable only via domain filter, not via a `hasNoTopics` regression |
| Subtopic rendering | No orphaned subtopics of a filtered-out topic |
| Marketplace widget | Unchanged (or explicitly out of scope) |

**QA feasibility:** topic filtering is **not** automatable end-to-end from sixV2Automation without an embed harness (a real page whose `window.location` is the test domain plus a live widget iframe). Split the 11 test cases into: `matchDomain()` unit matrix (100% automatable, highest value), aggregation integration tests (service-level, automatable), and 2-3 manual browser cases with a controlled host domain. Sizing all 11 as E2E is what makes the 12h number look wrong.

---

## 7. Risks & mitigations (beyond the PRD's list)

| ID | Risk | Sev | Mitigation |
|---|---|---|---|
| R-01 | Admin edit wipes `allowedDomains` (FE mapper) | High | Extend payload mapper + round-trip regression test |
| R-02 | Dev uses `window.location.origin` inside iframe → filter always misses → restricted topics vanish everywhere | High | P0-1 spec rewrite + integration test asserting `domain` reaches gRPC |
| R-03 | Filter placed at array level (`$elemMatch`) → wrong entry-level semantics, subtopics diverge | High | P0-2 rewrite + service test with 2 accounts sharing one `topicId` |
| R-04 | All topics restricted + visitor off-domain → widget appears broken | Med | P1-2 explicit behavior + admin warning |
| R-05 | Port-bearing origins (`localhost:3000`) fail validation silently | Med | P0-3 port-strip rule + unit case |
| R-06 | Domain input on admin form not seeded on edit → second save wipes values | Med | P1-1 form-field seed + test |
| R-07 | Wildcard does not match IDN/punycode domains as admin expects | Low | Hint + limitation row |

---

## 8. Conditions summary (what must change in the PRD)

| # | Pri | Change |
|---|---|---|
| 1 | P0 | Rewrite FR-PATCH-010/011 into an explicit origin chain: embed script → iframe `origin` param (both build sites, URL-encoded, scheme+host+port) → `useSearchParams` inside the iframe → `?domain=`. State that `window.location` inside the iframe is wrong. |
| 2 | P0 | Rewrite FR-PATCH-003/004 + §8 + §10: filter per unwound `widgetTopics` entry between `$unwind` and `$group`; empty/missing array always kept; subtopics inherit parent entry; per-(accountChannel, topic) granularity; `$elemMatch` wording removed. |
| 3 | P0 | §5.3/§7: extractor strips port; validation rejects `*.`+IP literal (or delete the `*.192.168.1.1` rows); IPv6 declared unsupported; §7 split into persisted field vs transient param; define `*`/`*.` alone. |
| 4 | P1 | §11: add blast-radius rows for FE payload mapper (wipe risk), form-field seed on edit, account-list chip visibility, `getUsedTopicIds` (usage ≠ visibility), marketplace widget scope. |
| 5 | P1 | Add explicit end-user behavior + admin warning for "zero matching topics" (dead widget). |
| 6 | P1 | §10 Security reword: not a security boundary in either direction. |
| 7 | P1 | §10 Cache: note `CHANNELS_BY_PLATFORM` cache and that `FETCH_WIDGET_TOPICS` query key needs the domain component. |
| 8 | P1 | §5.3/§12: `www.` redundant to type, trailing-dot and IDN/punycode unsupported. |
| 9 | P2 | Re-estimate: dev 30-34h / QA 14-16h (wildcard landed after the 26h/12h estimate). Split QA into unit matrix + service integration + 2-3 manual browser cases. |

---

## 9. Open questions for PM (not blocking analyst verdict)

| ID | Question | Why it matters |
|---|---|---|
| OQ-A1 | If a topic is restricted and its domain does not match, should the **subtopic** list of another matching topic still show it? (Current model: subtopics are parented by `topicId`, so filtering by domain on the parent entry is coherent — confirm no cross-parent leakage is expected.) | Decides whether filtering can stay purely entry-level |
| OQ-A2 | Should `allowedDomains` be settable at **conversation-config** level (topic already resolved at conversation start) or only on the widget account? | §12 says only on topic-list fetch — confirm intentional |
| OQ-A3 | Is the marketplace widget topic picker in scope? | Determines whether `chat-widget-setup.ts:264` gets the `origin` param too |
| OQ-A4 | Expected behavior when an admin removes all domains from a topic **while** visitors are mid-form on the widget? | Determines whether an empty-result refetch is acceptable |

---

## 10. Evidence trail

- OP: `get_work_package(2908)`, 12 activities (last: 2026-11-13 v1.4 spec wording fix), 0 relations, 0 attachments.
- Mirror diff: `PRD/Widget/PRD Widget - Domain Topic Filter Patch.md` vs OP description → 4 added lines (ROADMAP-META) + trailing newline only. **Repo and OP are in sync.**
- BE: `git log -1` → `648d50e9`; greps for `allowedDomains|matchDomain` → 0 hits; flow traced `account-channel.open.controller.ts:47` → `GetAccountChannelsTopics` → `buildTopicPipeline` / `buildTopicMatchStage` / `buildTopicGroupStage` / `getWidgetChannelIds`.
- FE: `git log -1` → `740ca126`; greps → 0 hits; traced `chat-widget-setup.ts:242-266` (iframe src), `use-livechat-widget-api-request.ts:17` (`apiGetTopics`), `fetch-livechat-widget.service.ts:14-32` (query key), `LivechatConversationForm.tsx:27-30` (`hasNoTopics`), `TopicSection.tsx`, `useWidgetAccountAction.ts:101-118` (`isTopicsChanged` + payload).
- Change history: v1.2 added the patch; v1.3 added wildcard + `matchDomain()` + validation; v1.4 (2026-11-13) fixed §5.2/§12 wording only. Brief v1.2 closed OQ-01..OQ-09.