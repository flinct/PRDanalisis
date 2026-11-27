# **PRD PATCH: Widget Domain-Based Topic Filter**

> **Type:** Patch / Addendum
> **Base PRD:** `PRD/Widget/PRD Widget.md` (v1.2)
> **Author:** Dany Christian
> **Date:** 2026-08-03
> **Updated:** 2026-11-25
> **Change Intake Brief:** `Assessments/widget/widget-domain-topic-filter/widget-domain-topic-filter-change-intake-brief.md` (v1.2)
> **Review:** `Assessments/widget/widget-domain-topic-filter/widget-domain-topic-filter-wp2908-prd-analysis.md` (2026-11-25, verdict: Proceed with conditions — all conditions closed in v1.5)

---

## **Revision History**

| Version | Date | Author | Changes |
|---------|------|--------|---------|
| v1.5 | 2026-11-25 | Dany Christian | Requirement hardening from WP #2908 PRD review (analysis 2026-11-25). (a) Core rule restated as one normative statement (§1.1): a topic appears on a domain only when that domain is set for it; not set = everywhere. (b) Origin delivery chain made explicit — embed script → iframe `origin` param → `useSearchParams()` → `?domain=`; `window.location` inside the iframe explicitly NOT a valid source (FR-PATCH-010/011, §8). (c) `normalizeDomain()` added (port / trailing dot / `scheme://` / path stripped); validation rejects bare `*`, bare `*.`, `*.`+IPv4, bracketed IPv6 (FR-PATCH-014/018, §5.3/§5.4). (d) Filter semantics corrected to per-`widgetTopics`-entry between `$unwind` and `$group`; `$elemMatch` wording removed; per-(accountChannel, topic) granularity stated (FR-PATCH-015/016/017). (e) Topic/subtopic inheritance stated (FR-PATCH-024). (f) Blast radius expanded: FE payload mapper MUST carry `allowedDomains` (silent-wipe risk R-01), field seeding on edit, list indicator, `getUsedTopicIds` stays usage-only, marketplace widget declared out of topic scope (§11). (g) Zero-match end-user behavior made an explicit product decision + admin warning (EC-PATCH-004, §6.1). (h) Security wording: not a boundary in either direction. (i) Cache note: topic query key must include domain; `CHANNELS_BY_PLATFORM` cache noted. (j) Test scenarios enumerated (§14). |
| v1.4 | 2026-11-13 | Dany Christian | Fix matching examples (§5.2) and Limitations (§12): correct `*.<IP>` example expected results (`10.192.168.1.1` → ✅, add `192.168.1.1` → ❌ case) with note that `*.<IP>` is unsupported; clarify `*.domain.com` matches subdomains at ANY depth (prev "1-level only" wording was misleading — the real limit is wildcard position, not match depth). No behavior/requirement change — spec wording only. |
| v1.3 | 2026-08-12 | Dany Christian | Align with brief v1.2: add `*.domain.com` wildcard support, hostname-only format (no protocol), www. auto-strip, IP literal exact-only, fail-open behavior, max 10 domains per topic, `matchDomain()` function spec, updated edge cases and test scenarios. |
| v1.2 | 2026-08-03 | Dany Christian | Patch: Add domain-based topic filter for widget accounts. Topics can now be restricted to specific website origins. |

---

## **1. Patch Summary**

| Item | Description |
|------|-------------|
| Purpose | Allow admin to restrict widget topics to specific website domains, so visitors on different websites see only relevant topics. |
| Scope | Optional `allowedDomains` on the widget account topic entry. Optional `domain` param on the widget topic fetch API. Domain input on the widget account create/edit form. Origin delivery from the embed script into the widget iframe. Matching: exact hostname + `*.domain.com` prefix wildcard. |
| Non-Scope | Regex domain matching. Domain DNS validation. Per-page/per-path widget rules. Analytics on domain usage. Multi-label or mid-pattern wildcards (`*.*.domain.com`, `*.shop.domain.com` as a distinct rule). IPv6 literals. |

### **1.1 Core Rule (normative)**

> **A topic appears on a domain only when that domain is set for it.** If a topic entry has one or more `allowedDomains` entries and the visitor's current page domain matches none of them, the topic MUST NOT be returned to that visitor. If a topic entry has no `allowedDomains` set (field absent, `null`, or empty array), the topic MUST be returned on every domain — preserving today's behavior for all existing topics.

Corollaries:

1. Evaluated **per topic entry on the widget account**, not per topic name and not per company. The same `topicId` may be open on one widget account and restricted on another.
2. "Domain is set" means **at least one non-empty entry survives validation** (§7). An entry the admin typed but which validation strips (e.g. `""`) does NOT count as set.
3. The domain evaluated is the **visitor's page domain**, resolved from the host page — never the widget's own host (FR-PATCH-010, §5.4).
4. When the domain cannot be resolved, behavior is **fail-open**: all topics returned. Display feature, not a security control (§10).

---

## **2. Problem Statement**

| ID | Problem | Impact |
|----|---------|--------|
| PS-PATCH-001 | Multi-brand / multi-site companies cannot restrict which topics appear on which website. All topics are shown on all sites. | Visitors see irrelevant topics, reducing chat entry quality and agent triage efficiency. |

---

## **3. User Stories and Acceptance Criteria**

| ID | Priority | User Story | Acceptance Criteria |
|----|----------|------------|---------------------|
| US-PATCH-001 | P0 | As an Admin, I want to set allowed domains per topic in a widget account so visitors on specific websites see only relevant topics. | 1. Given I am creating a widget account, When I select a topic and enter domain "toko-a.com", Then the topic is only visible when the widget loads on toko-a.com or www.toko-a.com. 2. Given I leave the domain field empty, When the widget loads on any website, Then the topic is visible everywhere (backward compatible). 3. Given I enter "toko-a.com, toko-b.com", When the widget loads on toko-a.com, Then the topic appears. 4. Given I enter `*.toko-a.com`, When the widget loads on shop.toko-a.com, Then the topic appears. 5. Given a topic has `allowedDomains` set and the widget loads on a domain that matches none, Then the topic is NOT returned by the API and NOT rendered in the picker. |
| US-PATCH-002 | P0 | As a Visitor, I want to see only topics relevant to the website I'm on so I don't get confused by unrelated topics. | 1. Given I open the widget on toko-a.com, When the topic list loads, Then I see only topics where toko-a.com matches allowed domains OR topics with no domain restriction. 2. Given no topic matches my domain and no unrestricted topic exists, When the topic list loads, Then no topic is offered (see EC-PATCH-004 + §6.1 for the exact end-user outcome). |
| US-PATCH-003 | P0 | As an Admin, I want domain restrictions to survive editing the widget account. | 1. Given a topic already has `allowedDomains`, When I open the edit modal, Then the existing domains are shown in the field for that topic. 2. Given I edit the account and save without touching the domain field, Then the existing `allowedDomains` are preserved unchanged. 3. Given I clear the domain field, Then that topic becomes unrestricted on save. |

---

## **4. Functional Requirements**

| ID | Category | Pri | Requirement |
|----|----------|-----|-------------|
| FR-PATCH-001 | Data Model | P0 | System MUST add optional `allowedDomains: string[]` to `WidgetTopicInfo` in the `AccountChannel` schema (`widgetProperties.widgetTopics[]`). Absent / `null` / `[]` = unrestricted. |
| FR-PATCH-002 | Data Model | P0 | `allowedDomains` MUST be optional and MUST NOT require a migration. Existing topics MUST be treated as unrestricted. |
| FR-PATCH-015 | Data Model | P0 | Granularity is **per (accountChannel, topic) entry**, not per `topicId`. Two widget accounts holding the same `topicId` MAY have different `allowedDomains`; the filter MUST NOT merge or reconcile them. |
| FR-PATCH-003 | API | P0 | `GET /account-channel/topics` (open API) MUST accept optional `domain` query param (hostname only — no protocol, no port, no path). |
| FR-PATCH-005 | API | P0 | When `domain` is omitted, empty, or normalizes to `''`, system MUST return all topics (fail-open) — identical to current behavior. |
| FR-PATCH-016 | API | P0 | When `domain` is provided and normalizes to a non-empty value, the response MUST contain only: (a) topic entries whose `allowedDomains` is absent / `null` / `[]`, and (b) topic entries with at least one pattern where `matchDomain(domain, allowedDomains)` returns `true`. |
| FR-PATCH-004 | API | P0 | Matching MUST use `matchDomain()` (§5.1): exact hostname, `*.domain.com` prefix wildcard (bare domain + any-depth subdomains), `www.` auto-strip on both sides, IP literal exact-only. |
| FR-PATCH-006 | API | P0 | Matching MUST be case-insensitive and hostname-only. Both the `domain` argument and every stored pattern MUST pass through `normalizeDomain()` (§5.4) before comparison — protocol, port, trailing dot and `www.` removed. |
| FR-PATCH-017 | API | P0 | The filter MUST run **inside the aggregation, per unwound `widgetProperties.widgetTopics` entry, after `$unwind` and before the grouping stage** — so a topic's subtopics are kept or dropped together with that topic entry. Filtering MUST NOT be an array-level match (`$elemMatch`) and MUST NOT be applied to the already-grouped result. |
| FR-PATCH-024 | API | P0 | Subtopics of a filtered-out topic entry MUST NOT appear in the response. Subtopics of a kept topic entry MUST be unaffected. |
| FR-PATCH-013 | Matching | P0 | `matchDomain(domain, patterns)` MUST implement: (1) `www.` stripped from both sides, (2) `*.domain.com` matches bare `domain.com` and any-depth `*.domain.com` subdomain, (3) IP literal on either side forces exact comparison (wildcard not applied), (4) absent / empty `patterns` returns `true`, (5) empty / unparseable `domain` returns `true` (fail-open). |
| FR-PATCH-018 | Matching | P0 | `normalizeDomain(raw)` MUST: return `''` for non-string / empty input; lowercase; trim; drop any `scheme://` prefix; drop `:port`; drop path/query/fragment from the first `/`, `?` or `#`; strip one trailing `.`; strip a leading `www.`. A 4-octet IPv4 literal MUST be preserved as-is. A bracketed IPv6 literal MUST normalize to `''` (unsupported → fail-open). |
| FR-PATCH-014 | Validation | P0 | `allowedDomains` MUST be validated on save (backend): max 10 entries per topic; each entry `<= 253` chars; no URL chars (`/`, `:`, `?`, `#`); no internal whitespace; reject bare `*` and bare `*.`; reject `*.` followed by an IPv4 literal; reject bracketed IPv6; trim + lowercase all entries; drop empty entries; de-duplicate. Error messages per §7. |
| FR-PATCH-019 | Validation | P1 | Coverage subsumption is NOT enforced: an entry already covered by another entry in the same list (e.g. `toko-a.com` next to `*.toko-a.com`) MUST be accepted and stored as typed. |
| FR-PATCH-007 | Admin UI | P0 | Widget account create/edit form MUST include a "Domain yang Diizinkan" input field per topic row. |
| FR-PATCH-008 | Admin UI | P1 | The field MUST accept comma-separated hostname values (e.g. `toko-a.com, *.toko-b.com`). |
| FR-PATCH-009 | Admin UI | P1 | The domain input MUST be optional. Empty = all domains. Hint: "Kosongkan untuk menampilkan di semua website." |
| FR-PATCH-020 | Admin UI | P0 | On edit, the field MUST be seeded from the stored `allowedDomains` of that topic entry (comma + space joined). A save without touching the field MUST round-trip exactly the same values (see R-01). |
| FR-PATCH-021 | Admin UI | P0 | The FE update payload builder MUST include `allowedDomains` for every topic entry it sends. Entries MUST NOT be rebuilt as `{topicId, subTopic}` only. Omitting `allowedDomains` for an existing restricted topic is a defect, not a no-op. |
| FR-PATCH-022 | Admin UI | P1 | The widget account list SHOULD indicate that a topic is domain-restricted (icon + tooltip listing domains) so admins can audit restrictions without opening every modal. |
| FR-PATCH-010 | Widget Client | P0 | The embed script MUST pass the visitor's **page** origin as an `origin` query param on the widget iframe URL. Both build sites MUST be updated: the livechat iframe URL and the marketplace iframe URL in `apps/widget/helpers/scripts/chat-widget-setup.ts`. Value = `window.location.origin` verbatim (scheme + host + optional port), URL-encoded. Referrer path, query string and hash MUST NOT be included. |
| FR-PATCH-011 | Widget Client | P0 | The widget app MUST read `origin` from its own iframe URL (Next.js App Router: `useSearchParams()` inside a Suspense boundary, or `searchParams` in the server component — **NOT** `window.location`, whose value inside the iframe is the widget host, not the customer site), normalize it via `normalizeDomain()` (FR-PATCH-018), and pass the result as `domain` to the topic fetch call. When `origin` is absent or normalizes to `''`, the `domain` param MUST be omitted entirely (FR-PATCH-005). |
| FR-PATCH-023 | Widget Client | P0 | The topic query key MUST include the normalized domain (or be provably constant for the lifetime of one iframe) so a re-instantiated iframe on a different host is never served a list cached from another origin. |
| FR-PATCH-025 | Backward Compat | P0 | No migration, no breaking change. Every existing widget account and topic MUST behave exactly as today until an admin explicitly sets a domain on it. |

---

## **5. Domain Matching Specification**

### **5.1 `matchDomain()` Function**

```typescript
/**
 * Match a normalized hostname against allowedDomains patterns.
 * string ops only — no regex for matching logic.
 */
function matchDomain(domain: string, patterns: string[]): boolean {
  if (!patterns || patterns.length === 0) return true; // not set = all domains

  const d = normalizeDomain(domain);            // §5.4 — lowercase, no port/path/www.
  if (!d) return true;                          // unparseable visitor host = fail-open

  return patterns.some((raw) => {
    const pattern = normalizeDomain(raw);       // §5.4
    if (!pattern) return false;                 // empty pattern never matches

    const dIsIp = IPV4.test(d);
    const pIsIp = IPV4.test(pattern);

    // IP literal on either side → exact compare only, wildcard not applied
    if (dIsIp || pIsIp) return d === pattern;

    // Wildcard prefix: *.domain.com → bare domain + any-depth subdomain
    if (pattern.startsWith('*.')) {
      const base = pattern.slice(2);
      if (!base) return false;
      return d === base || d.endsWith('.' + base);
    }

    // Exact hostname
    return d === pattern;
  });
}

const IPV4 = /^\d{1,3}(\.\d{1,3}){3}$/;
```

`normalizeDomain()` (§5.4) already strips `www.`, so `www.` on either side is handled before any branch executes.

### **5.2 Match Examples**

Both columns are shown already normalized (i.e. after §5.4).

| Pattern | Visitor domain | Match? | Reason |
|---------|----------------|--------|--------|
| `toko-a.com` | `toko-a.com` | ✅ | Exact match |
| `toko-a.com` | `www.toko-a.com` | ✅ | `www.` stripped by normalization |
| `toko-a.com` | `api.toko-a.com` | ❌ | Exact only, no wildcard |
| `*.toko-a.com` | `api.toko-a.com` | ✅ | Wildcard subdomain |
| `*.toko-a.com` | `toko-a.com` | ✅ | Wildcard includes bare domain |
| `*.toko-a.com` | `shop.id.toko-a.com` | ✅ | `endsWith('.toko-a.com')` — any depth |

| `*.toko-a.com` | `toko-b.com` | ❌ | Different registrable domain |
| `*.toko-a.com` | `nottoko-a.com` | ❌ | `endsWith` requires the dot: `nottoko-a.com` does not end with `.toko-a.com` |
| `192.168.1.1` | `192.168.1.1` | ✅ | IP exact match |
| `192.168.1.1` | `192.168.1.10` | ❌ | IP literal → exact compare, wildcard never applied |
| `localhost` | `localhost` | ✅ | Exact match |
| `localhost` | `localhost:3000` | ✅ | Port stripped by normalization |
| `toko-a.com` | `https://toko-a.com/halaman?x=1` | ✅ | Scheme, path and query stripped by normalization |
| `*.` | anything | ❌ | Rejected by validation; if stored, `base` is empty → never matches |
| `*` | anything | ❌ | Rejected by validation; not a wildcard pattern |

> **Note on `*.<IP>`:** wildcard-on-IP is out of scope (§1 Non-Scope) **and rejected by validation** (§5.3). It is no longer given a truth table, because a pattern the admin cannot save has no observable behavior. Admins who need IPs MUST enter exact IPv4 literals.

### **5.3 Input Validation Rules (server-side, on save)**

| Rule | Check | Error Message |
|------|-------|---------------|
| Max entries | `entries.length > 10` | "Maksimal 10 domain per topik" |
| Entry too long | `entry.length > 253` | "Domain tidak valid: maksimal 253 karakter" |
| No URL chars | contains `/`, `:`, `?`, `#` | "Domain tidak valid: hostname saja, tanpa protokol/port/path" |
| No internal whitespace | `/\s/.test(entry)` | "Domain tidak valid: tidak boleh mengandung spasi" |
| Bare wildcard | `entry === '*'` or `entry === '*.'` | "Domain tidak valid: tulis subdomainnya, contoh *.toko-a.com" |
| Wildcard over IP | `/^\*\.\d{1,3}(\.\d{1,3}){3}$/.test(entry)` | "Wildcard tidak berlaku untuk alamat IP. Gunakan IP persis." |
| IPv6 literal | `entry.startsWith('[')` | "Alamat IPv6 belum didukung. Gunakan domain atau IPv4." |
| Trim + lowercase | auto on save | — |
| Empty entries | dropped before counting | — |
| Duplicates | de-duplicated before counting | — |

Validation order: split on comma → trim → lowercase → drop empty → de-duplicate → reject invalid → check max 10. Max-entry counting applies to the **surviving** list, so pasting `a.com, , a.com` does not consume three slots.

### **5.4 `normalizeDomain()` Function**

```typescript
/**
 * Normalize any host-ish string to a bare lowercase hostname.
 * Returns '' for input that cannot be used for matching (→ fail-open).
 */
function normalizeDomain(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  let s = raw.trim().toLowerCase();
  if (!s) return '';

  if (s.startsWith('[')) return '';              // IPv6 literal — unsupported

  s = s.replace(/^[a-z][a-z0-9+.-]*:\/\//, '');  // drop scheme://
  s = s.split(/[/?#]/)[0];                        // drop path / query / fragment
  s = s.replace(/:\d+$/, '');                     // drop :port
  s = s.replace(/\.+$/, '');                      // drop trailing dot(s)
  s = s.replace(/^www\./, '');                    // drop leading www.

  return s;
}
```

Applied in three places: the incoming `domain` query param, every stored pattern before comparison (§5.1), and the `origin` param inside the widget app (FR-PATCH-011).

---

## **6. Edge Cases**

| ID | Scenario | Expected Behavior |
|----|----------|-------------------|
| EC-PATCH-001 | Widget loads on `localhost` (development) | Visible only if `localhost` is in `allowedDomains`. `localhost:3000` normalizes to `localhost`, so the port never needs to be entered. |
| EC-PATCH-002 | Widget loads on an IPv4 address | Exact match only. `192.168.1.1` matches `["192.168.1.1"]`. Wildcard over an IP is rejected at save, so it cannot exist. |
| EC-PATCH-003 | Admin enters `https://toko-a.com` | Rejected — `:` triggers the URL-char error. Hint guides to hostname-only. |
| EC-PATCH-004 | **All** topic entries of the account are restricted and none match the current domain | API returns `topics: [], subtopics: []`. The widget renders its empty state and no chat can be started from the topic form. Intended: the admin explicitly withdrew every topic from that domain. See §6.1. |
| EC-PATCH-005 | Topic A: `["toko-a.com"]`, Topic B: not set | Both appear on toko-a.com. Only Topic B appears elsewhere. |
| EC-PATCH-006 | Admin edits domains while a widget is already loaded | Applies on the next full widget load (iframe re-instantiation), not to a live iframe. |
| EC-PATCH-007 | `www.toko-a.com` stored, visitor on `toko-a.com` | Match — `www.` stripped on both sides. |
| EC-PATCH-008 | `*.toko-a.com` stored, visitor on `toko-a.com` | Match — wildcard includes the bare domain. |
| EC-PATCH-009 | No `origin` param reaches the API (non-browser client, curl, SSR) | Fail-open — all topics returned. Display feature, not security. |
| EC-PATCH-010 | Admin enters 11 valid domains | Validation error "Maksimal 10 domain per topik". |
| EC-PATCH-011 | Admin enters `toko-a.com, , toko-a.com` | Empty + duplicate dropped → 1 entry stored, no max-entry error. |
| EC-PATCH-012 | Admin enters `*.192.168.1.1` | Rejected: "Wildcard tidak berlaku untuk alamat IP." |
| EC-PATCH-013 | Admin enters `[::1]` | Rejected: IPv6 unsupported. |
| EC-PATCH-014 | Two widget accounts hold the same `topicId`; account 1 restricts to `toko-a.com`, account 2 is unrestricted | On `toko-b.com` the topic is still returned (from account 2). Restrictions never merge across accounts. |
| EC-PATCH-015 | Visitor domain `nottoko-a.com`, pattern `*.toko-a.com` | No match — `endsWith('.toko-a.com')` requires the separating dot. |
| EC-PATCH-016 | Admin saves a restricted topic while a visitor is mid-form on the widget | The visitor's already-loaded list is unchanged; the change applies on their next widget load. |
| EC-PATCH-017 | Admin sets a domain, then clears the field and saves | Topic becomes unrestricted (all domains). |

### **6.1 Safeguard: withdrawing every topic from a domain**

Because a fully-restricted account yields a widget with no usable entry point (EC-PATCH-004), the admin form SHOULD show a non-blocking warning when saving an account where **all** topic entries have `allowedDomains` set:

> "Semua topik dibatasi domain. Widget tidak akan menampilkan pilihan topik pada website di luar daftar ini, dan pengunjung tidak bisa memulai chat dari form topik."

The warning MUST NOT block the save — the configuration is legitimate.

---

## **7. Fields & Validation**

### **7.1 Persisted field**

| Field | Type | Example | Validation | Required | Default |
|-------|------|---------|------------|----------|---------|
| `allowedDomains` (on `WidgetTopicInfo`) | `string[]` | `["toko-a.com", "*.toko-b.com"]` | Hostname only. Max 10 surviving entries, each ≤ 253 chars. No `/`, `:`, `?`, `#`, no internal whitespace. Not bare `*` / `*.`. Not `*.` + IPv4. Not IPv6. Trimmed, lowercased, de-duplicated on save. | No | absent / `[]` = unrestricted |

### **7.2 Transient request parameter (never stored)**

| Param | Type | Example | Normalization | Required | Default |
|-------|------|---------|---------------|----------|---------|
| `domain` (query param on `GET /account-channel/topics`) | `string` | `toko-a.com` | `normalizeDomain()` (§5.4) — scheme/port/path/trailing dot/`www.` removed; URL-decoded by the framework. Normalizing to `''` = treated as absent (fail-open). | No | undefined → all topics |

---

## **8. API / Event Contract**

| Contract | Method | Producer | Consumer | Request / Payload | Response / Ack | Compatibility Notes |
|----------|--------|----------|----------|-------------------|----------------|---------------------|
| GET /account-channel/topics | HTTP GET (open API) | API Gateway (`account-channel.open.controller.ts`) | Widget client (iframe) | `?domain=toko-a.com` (new optional param, hostname only) | `{ topics: [...], subtopics: [...] }` — filtered per unwound topic entry inside the aggregation, before grouping | Backward compatible. No param = all topics, identical to today. |
| gRPC: GetAccountChannelsTopics | gRPC | API Gateway | Channel Service | `origin_domain: string` (new optional field on `GetAccountChannelsTopicsRequest`) | Filtered topic list | Proto3 backward compatible (empty string = absent = fail-open). |
| gRPC: Create/UpdateAccountChannel | gRPC | API Gateway | Channel Service | `allowedDomains` (repeated string, new optional field on the widget topic message) | Stored per topic entry | Proto3 additive; existing payloads omit it → unrestricted. |
| Widget iframe URL | URL query | Embed script (`chat-widget-setup.ts`) | Widget app | `origin=<encodeURIComponent(window.location.origin)>` | — | Additive param; older widget builds ignore it. |

**Origin delivery chain (normative — do not shortcut):**

1. **Embed script** on the customer page reads `window.location.origin` (scheme + host + port of the *customer site*) and appends it to the iframe `src` as `origin`.
2. **Widget app** (iframe, served from `allowedOrigin`) reads `origin` from **its own URL** via `useSearchParams()` / server `searchParams`.
3. **Widget app** calls `normalizeDomain(origin)` and sends the result as `?domain=` on `GET /account-channel/topics`.

`window.location.origin` **inside the iframe** is the widget host and MUST NOT be used as the domain source.

---

## **9. UI & UX Requirements**

| Component | Description | UX Flow | Related US |
|-----------|-------------|---------|------------|
| Widget Account Modal — Domain Input | "Domain yang Diizinkan" input below each topic select/row in the create/edit widget account modal. Seeded from stored values on edit. | 1. User selects a topic. 2. User optionally enters comma-separated hostnames. 3. User saves. | US-PATCH-001, US-PATCH-003 |
| Domain Input Hint | Helper text: "Kosongkan untuk menampilkan di semua website. Gunakan *.domain.com untuk semua subdomain. Tanpa http:// dan tanpa port. Contoh: toko-a.com, *.toko-b.com" | — | US-PATCH-001 |
| Domain Input Validation Error | Inline error for >10 domains, URL chars, whitespace, bare `*`, wildcard-over-IP, IPv6. Messages per §5.3. | — | US-PATCH-001 |
| Widget Account List — Restriction Indicator | Icon + tooltip on topic chips carrying `allowedDomains` (e.g. "Dibatasi: toko-a.com, *.toko-b.com"). | Visible in the account list without opening the modal. | US-PATCH-003 |
| All-Topics-Restricted Warning | Non-blocking warning when saving an account whose every topic is restricted (§6.1). | Shown at save time. | US-PATCH-002 |
| Widget Topic Section — Empty State | When no topic entry matches the current domain, the topic selector is not rendered and the form cannot be submitted (existing `hasNoTopics` behavior). | — | US-PATCH-002 |

---

## **10. Non-Functional Requirements**

| Attribute | Target |
|-----------|--------|
| Performance | Filter adds one match stage over the already-unwound topic documents. No extra query, no extra round trip. Target: < 5ms added at p95 for accounts with ≤ 50 topic entries. |
| Security | The domain param is **not a security boundary in either direction**: it does not prevent a client from enumerating topics (send no `domain`, or any `domain`), and it does not guarantee a topic stays off-domain. Tenant isolation continues to be enforced by `companyId` from API-key auth. |
| Widget package size | Embed script: one `searchParams.set` line per iframe URL. Budget 60KB; current ~19.6KB. |
| Cache | `GetAccountChannelsTopics` is not cached itself. Two adjacent caches must be respected: (1) `getWidgetChannelIds()` uses the `CHANNELS_BY_PLATFORM` company cache, so topic changes surface on that cache's schedule; (2) the widget client's topic query MUST key on the normalized domain (FR-PATCH-023) so a re-instantiated iframe on another host never reads another origin's list. `/widget/settings` cache (1-day TTL) is unaffected. |
| Observability | When filtering drops entries, the service SHOULD log one debug line: `topics filtered domain=<d> kept=<n> dropped=<m> companyId=<id>`. No PII. |

---

## **11. Dependencies & Risks**

| ID | Type | Item | Risk | Mitigation |
|----|------|------|------|------------|
| R-01 | Internal | FE update payload builder (`useWidgetAccountAction`, `isTopicsChanged` + map) currently rebuilds `widgetTopics` as `{topicId, subTopic?}` | **High — silent data loss.** Every account edit would wipe existing `allowedDomains`. | FR-PATCH-021 + regression test: create with domains → edit name only → save → domains unchanged |
| R-02 | Internal | Widget client reading the wrong origin source | **High — feature dead.** `window.location` inside the iframe yields the widget host; every restricted topic would vanish on every site. | FR-PATCH-010/011 chain + integration test asserting `domain` reaches the gRPC request with the customer host |
| R-03 | Internal | Filter placed at array level or after grouping | **High — wrong semantics.** Partial matches leak restricted topics; subtopics diverge from their parent. | FR-PATCH-017/024 + service test with two accounts sharing one `topicId` |
| R-04 | Internal | gRPC proto change (request `origin_domain` + topic `allowedDomains`) | Low — additive optional/repeated fields | Proto3 backward compatible; regenerate `libs/proto-types` |
| R-05 | Product | Admin UX — domain format confusion | Low | §9 hint explicitly bans `http://` and ports; validation message names the offending char |
| R-06 | Product | Fail-open bypass | Accepted | §10 security wording; §12 limitation |
| R-07 | Internal | `getUsedTopicIds` (create-form topic dropdown) is not domain-aware | Low, by design | It stays **usage-only**. Do not filter it — a topic used by another account must still count as used. Documented so it is not "fixed". |
| R-08 | Product | Fully-restricted account → widget with no entry point (EC-PATCH-004) | Medium — will be reported as a bug | §6.1 admin warning + explicit EC-PATCH-004 statement |
| R-09 | Scope | Marketplace widget (`chat-widget-setup.ts`, marketplace iframe URL) | Low | `origin` is added to the marketplace iframe URL for parity (FR-PATCH-010), but the topic-picker scope of this patch is the **livechat widget only**. No marketplace topic filtering specified here. |

---

## **12. Limitations**

| Limitation | Impact | Workaround |
|------------|--------|------------|
| Wildcard only as `*.` prefix | `*.` matches the bare domain and subdomains at any depth (`shop.id.toko-a.com`). Wildcards deeper in the pattern (`*.shop.domain.com` as a distinct rule) and multi-label wildcards (`*.*.domain.com`) are unsupported. | Rely on `*.domain.com`, which also covers nested subdomains; or list subdomains separately (max 10 entries) |
| No domain DNS validation | Admin can enter a non-existent domain | UI hint; no backend enforcement (deliberate — pre-production domains must be configurable) |
| Fail-open when no domain is sent | A client omitting `domain` sees all topics | Accepted — display feature, not a security boundary |
| Max 10 domains per topic entry | Large multi-brand companies may hit the limit | Use `*.domain.com` to collapse subdomains |
| IPv6 literals unsupported | Cannot restrict to an IPv6 host | Use IPv4 or a hostname |
| `www.` is equivalent to the bare domain | `www.toko-a.com` and `toko-a.com` are the same rule | Enter the bare domain; `www.` adds nothing |
| Domain filter applies on topic-list fetch only | Topics are resolved at conversation start; an already-created conversation keeps its tag (base PRD EC-006) | No action — historical conversations are intentionally unaffected |
| Domain has no path granularity | Cannot show different topics per page/URL path | Out of scope (§1). Path-level widget rules remain future |

---

## **13. Test Scenarios**

Split by layer — do not size these all as E2E.

### **13.1 Unit — `matchDomain()` + `normalizeDomain()` (fully automatable)**

TS-01 … TS-09 = every row of §5.2. TS-10 = empty patterns → `true`. TS-11 = `null`/`undefined` patterns → `true`. TS-12 = empty/`null` domain → `true`. TS-13 = pattern `''` → `false`. TS-14 = `normalizeDomain('HTTPS://WWW.Toko-A.com:8443/a/b?x=1#f')` → `toko-a.com`. TS-15 = `normalizeDomain('[::1]')` → `''`. TS-16 = case-insensitivity both sides.

### **13.2 Service / aggregation (automatable at service level)**

TS-20 | Unrestricted topics returned for any domain.
TS-21 | Restricted topic matching current domain returned; subtopics included.
TS-22 | Restricted topic not matching → excluded; its subtopics excluded too.
TS-23 | Two accounts, same `topicId`, different `allowedDomains` → per-account result (EC-PATCH-014).
TS-24 | Same topic returned from both accounts on a matching domain (no dedupe regression).
TS-25 | No domain param → response identical to pre-change baseline (snapshot).
TS-26 | Inactive/deleted channels still excluded (existing `$match` untouched).

### **13.3 API / contract (automatable)**

TS-30 | `GET /account-channel/topics?domain=toko-a.com` filters correctly through gateway → gRPC.
TS-31 | Gateway forwards the param into `origin_domain`; empty param → omitted.
TS-32 | Create/Update account channel persists `allowedDomains` per topic entry.
TS-33 | Validation matrix: >10 entries, URL chars, whitespace, bare `*`, `*.`+IPv4, IPv6, empty/duplicate collapse (§5.3, EC-PATCH-010..013).

### **13.4 Browser / E2E (needs an embed harness: a page whose origin is the test domain + the real widget iframe)**

TS-40 | Page on allowed domain → topic visible.
TS-41 | Page on non-allowed domain → topic absent, other unrestricted topic still visible.
TS-42 | Page on subdomain with `*.domain.com` configured → topic visible.
TS-43 | Admin edit round-trip: change display name only → `allowedDomains` unchanged (R-01).
TS-44 | Account edit modal shows existing domains seeded in the field.
TS-45 | All topics restricted → empty state + admin warning on save.
TS-46 | Widget built without the `origin` param (legacy snippet) → fail-open, all topics shown.

---

## **14. Appendix**

| Item | Notes |
|------|-------|
| References | Base PRD: `PRD/Widget/PRD Widget.md` (v1.2, FR-020…FR-024 + §15 data contract). Brief: `Assessments/widget/widget-domain-topic-filter/widget-domain-topic-filter-change-intake-brief.md` (v1.2). Review: `widget-domain-topic-filter-wp2908-prd-analysis.md` (2026-11-25). OP WP #2908. |
| Related future consideration | Per-page/per-path widget rules (base PRD §14) remain future. This patch is the per-domain subset. |
| Open questions | None. All brief OQ-01…OQ-09 closed in brief v1.2; the four review follow-ups (subtopic inheritance, conversation-config level, marketplace scope, mid-session edit) are now decided in FR-PATCH-024, FR-PATCH-017, R-09 and EC-PATCH-016 respectively. |
| Embed script location | FE monorepo `apps/widget/helpers/scripts/chat-widget-setup.ts` → compiled to `apps/widget/public/scripts/widget.min.js`. Both iframe URL build sites in that file need the `origin` param. |
| Implementation surfaces (for the dev) | BE: `proto/channel.proto` (`GetAccountChannelsTopicsRequest`, `CreateAccountWidgetTopic`, `AccountChannelWidgetTopicInfo`), `libs/proto-types`, `apps/channel-service/.../schemas/account-channel.schema.ts`, `account-channel.service.ts` (`buildTopicPipeline`), DTO + `account-channel.open.controller.ts`. FE: `chat-widget-setup.ts`, widget topic fetch hook + service (query key), `ActionWidgetAccountTopicFormField.tsx`, `CreateWidgetAccountSchema`, `useWidgetAccountAction.ts`, `WidgetAccountColumn.tsx`. |
| Versioning | v1.4 preserved at `Assessments/widget/widget-domain-topic-filter/versions/widget-domain-topic-filter-prd-patch-v1.4.md`. |
