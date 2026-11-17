# Test Plan — <feature / fix / release>

> Target: <WP #id / PRD / ticket> · Platform/surface: <web | mobile | backend>
> QA: <name> · Date: <YYYY-MM-DD> · Build/Version: <...>
> Source of truth for expected behavior: <PRD path / WP acceptance criteria / — (flag if none)>

## 1. Scope

**In scope:**
- <behavior / flow>

**Out of scope (and why):**
- <behavior> — <reason>

## 2. Risk Ranking

| Behavior / Flow | Impact | Likelihood | Priority | Notes |
|---|---|---|---|---|
| <...> | H/M/L | H/M/L | P0/P1/P2 | <zero-tolerance? data/auth/money?> |

> Test P0/High-impact first. Perf regression on existing services, data integrity, and auth are always High.

## 3. Environment & Preconditions

- Env / URL / device: <...>
- Accounts / data needed: <username:account() first for SatuInbox Playwright>
- Setup steps: <...>

## 4. Test Cases

| ID | Requirement / AC | Priority | Type | Precondition | Steps | Expected | Actual | Status |
|---|---|---|---|---|---|---|---|---|
| TC-01 | <AC ref> | P0 | happy | <...> | 1. <...> | <...> |  | NOT RUN |
| TC-02 | <AC ref> | P1 | negative | <...> | 1. <...> | <...> |  | NOT RUN |
| TC-03 | <AC ref> | P1 | boundary | <...> | 1. <...> | <...> |  | NOT RUN |

> Type ∈ {happy, negative, boundary, equivalence, state, decision-table, permissions, concurrency, integration, regression, compatibility}. One concern per case.
> Status ∈ {PASS, FAIL, BLOCKED, NOT RUN}. For anything with a side effect, PASS requires observing the side effect at its real destination — not a success toast.

## 5. Bugs Found

### BUG-01: <short title>
- **Severity:** Blocker / Major / Minor / Trivial
- **Repro:** 1. <exact steps>
- **Expected:** <...>
- **Actual:** <...>
- **Environment / frequency:** <build, device, every time / intermittent>
- **Evidence:** <log path (inside repo, not /tmp), screenshot, response>

## 6. Coverage Summary & NOT Covered

- Covered: <areas>
- **Not covered / assumptions:** <explicit gaps, untested paths, assumed behaviors>

## 7. Verdict

**PASS | CONDITIONAL | FAIL**

- <one-line justification>
- Conditions/known issues (if CONDITIONAL): <...>
- Blockers (if FAIL): <...>
