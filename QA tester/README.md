# QA tester

QA knowledge pack for PRDanalisis — how to approach testing as a senior QA engineer.

## Contents

- **`qa-engineer.md`** — persona, mindset (non-negotiable), 5-step workflow, risk-ranking, coverage model, output-artifact routing, and learned pitfalls. Start here for any testing task.
- **`live-manual-qa.md`** — driving the real SatuInbox UI on dev-app to verify AC when no Playwright spec exists (login flow + `/id/sync` quirks, named-session discipline, finding WA groups via `data-cy`, observing a real kick/re-add event, bundle-grep to confirm deploy, posting results to the WP). Proven on WP #5234.
- **`templates/test-plan.md`** — markdown test-plan skeleton (scope, risk ranking, env, test cases, bug repro, coverage + NOT-covered, verdict). Copy it per feature/release.

## Related in-repo references

| Need | Location |
|---|---|
| Manual TSV suite column convention | `Rules/formats/satuinbox-manual-tsv.md` |
| Playwright regression mapping | `Test/<module>/<module***REDACTED***automation-mapping.md` (automation repo `../sixV2Automation`) |
| Impact analysis / QA analysis | `Rules/core/analysis-and-risk.md` |
| Test design | `Rules/core/test-design.md` |
| PRDs (source of truth for expected behavior) | `PRD/` |
| Undeveloped-feature tracking | `Memory/` |

> Note: this was promoted from a Hermes skill into the repo so the knowledge lives with PRDanalisis. If you want it to also auto-load per session, re-create it as a skill via `skill_manage`.
