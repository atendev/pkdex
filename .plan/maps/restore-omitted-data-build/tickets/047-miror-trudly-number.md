---
type: task
blocked_by: []
assets: [../assets/047-miror-trudly-number-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T16:58:35Z
---

# Number the reordered Miror B. Peon Trudly team

## Question

A build from today's Bulbapedia pages fails because the Colosseum battle `phenac-city-miror-bpeon-trudly` has no number in `tables/trainer-ids.json`. Number it. [Ship Hyper Berry donut values](./042-hyper-berry-donuts.md) and [Say which edition e-Reader card trainers and other lists outside a facility table belong to](./044-list-editions.md) found it.

## Done when

- [x] A build from the current source cache passes the trainer step, and tests, type check and `bun run docs:check` pass

## Answer

Bulbapedia moved Machoke to the front of Trudly's rematch team. It is the same battle, so its entry in `tables/trainer-ids.json` was corrected to the new order and it keeps number 1. A second entry would have renamed it `phenac-city-miror-bpeon-trudly-2`.

A full build from the cache passes, and `bun test tests` gives 2,312 pass, 1 skip, 0 fail. Type check and `bun run docs:check` pass. The build needs the newer sprite list from [ticket 037](./037-sprite-list-cache.md): `.cache/saved-from-042` still holds the old one, and with it the `home` sprite URL test fails. `manifests/` were left as committed, for [ticket 034](./034-fresh-source-manifests.md).
