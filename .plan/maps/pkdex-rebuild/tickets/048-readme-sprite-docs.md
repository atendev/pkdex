---
type: task
blocked_by: [037-public-docs]
claimed_by: wfm-pkdex-rebuild-master-1796212438
assets: []
---

# Remove stale sprite methods from the README

## Question

Surfaced by [Implement sprites](./032-sprites.md). The README still documents `getSprites` and `getAllSprites`, which 032 removed. [Public docs](./037-public-docs.md) rewrites the README around `createDex`. Check after 037 that no removed sprite method remains in the README, docs or snippets, and document the client sprite surface from [Client API](./036-client-api.md) if 037 left it out.

Done: no doc or snippet names a removed sprite method.

## Answer

Closed by [Implement the public docs set](./037-public-docs.md): the README was rewritten around `createDex`, and `bun run docs:check` in `ci.yml` fails if `getSprites` or `getAllSprites` appears in README or docs.
