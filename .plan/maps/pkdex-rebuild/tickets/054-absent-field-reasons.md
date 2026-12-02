---
type: task
blocked_by: []
claimed_by: wfm-pkdex-rebuild-master-1796224875
assets: []
---

# Rewrite absent-field reasons without spec citations

## Question

Surfaced by [Implement the public docs set](./037-public-docs.md). `exceptions/absent-fields.json` reasons cite `spec N` sections, which the shipped limitations page must not show, so `scripts/docs/regions.ts` filters them through a `publicReason` function. Rewrite the reasons as self-contained prose (keys unchanged), then drop the `publicReason` filter. Do not change which fields are absent.

Done: no reason cites a spec section, the filter is gone, the generated limitations page is unchanged in meaning, and tests, `tsc` and `docs:check` stay green.
