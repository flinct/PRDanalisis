# SatuInbox Documentation — Markdown export

Two language folders generated from the same single-file HTML prototype.

| Folder | Language | Files |
| --- | --- | --- |
| [`id/`](id/README.md) | Bahasa Indonesia (source language) | 43 |
| [`en/`](en/README.md) | English (in progress) | 43 |

Pages not yet translated have no `en/` file; links from `en/` point into `../id/` for those, so nothing is a dead end.

**Status legend:** `dev` = Draft (content written, not verified against dev-app) · `soon` = feature not yet available.

## Regenerate

```
python "Assessments/cross-domain/docs-literacy-site/markdown/_generate.py"
```

Requires `node` on PATH — it is used only to evaluate the HTML page's data literals.