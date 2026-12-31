# Add descriptions and prices for the added Legends: Arceus items: decisions

All choices were made in auto mode by the implementing agent.

| Question | Options | Choice |
| --- | --- | --- |
| Where the text comes from | the existing description pages; a new table | each item's Bulbapedia page, added to `tables/description-pages.json`; `snowball-hisui` and `secret-medicine` pick the row of the Legends: Arceus item |
| Which version groups take the text | Legends: Arceus only; every group the row names | every group, as ADR 0008 decided |
| Where prices come from | the drop materials' price reader; a new table | the same reader, one `price-` page per item |
| Charms whose buy price rises with the number held | ship the first price; leave `buy` out | leave `buy` out and list it: `price.buy` holds one number |
| Recipes | | no page, so no text; the 18 that Craftworks sells take their price from its shop table, already read |
| A shop `buy` and a page `sell` for one item | page replaces shop; merge | merge |
| `tables/flavor-text-gaps.json` | wait for ticket 034; recompute now | recomputed by hand for the Legends: Arceus count and the no-text list; ticket 034's build rewrites it. The old table also missed `snowball-hisui` |

## Checks

- 2,255 tests passed and 13 were skipped. Type check and `bun run docs:check` pass after a fixture build and compile.
- Not run: a build from fresh sources (ticket 034). The text and prices were read from today's pages and added to the test fixture.

## Audit

Council round 1: Claude (claude-opus-5-6) APPROVE 8. Gemini skipped (weekly quota used up), GPT skipped (Copilot credits 17). No blocking problem.

- Fixed: the shop and page price merge now has a test.
- Declined: no test ties the listed price gaps to the data. The split between sold and unsold recipes comes from the full shop build, which the fixtures trim away.
- Rebutted: `docs:check` failed only before the package was compiled. After `build:fixtures` and `compile`, all five checks passed.
