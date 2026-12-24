---
type: task
blocked_by: []
claimed_by: wfm-deepening-master-1798100375
---

# Give the golden fixture build its own cache

## Question

`bun run golden --write --fixtures` uses `.cache/sources`. With a filled cache it reads real extracts instead of the fixtures. With an empty one it leaves fixture values at real keys, and the next real build reads them. Use a temporary cache, as `scripts/build-fixtures.ts` does.

Done when a `--fixtures` run neither reads nor writes `.cache/sources`, and a test holds that.
