# Decision report: Ship stat formulas and battle constants

Auto mode. Audit: council APPROVE at round 2. claude (opus) 9. gemini skipped: 1% of its 5-hour quota left. gpt skipped: 17 Copilot credits left.

## Building (decided in auto mode)

| Question | Choice (the other option) |
| --- | --- |
| Where the numbers come from | Checked-in tables, `scripts/build/statRules.ts` and `battleRules.ts`, read by hand (a page extractor) |
| Shape of the files | Every top-level key is a list of rows naming their version groups, so a view filters them |
| Experience and friendship | In `battle-rules.json` (a third file) |
| Damage, catch and experience rows | One constant per row, `id` plus condition codes (one record per formula) |
| Gen 2 sandstorm damage | 1/8, from pret. Bulbapedia says 1/16 |
| pokeheartgold | Read once at `8b64f1e27998b3fd16611f1b8a2c31e0fc5796fa`; the build does not pin or fetch it |
| Curse's cost | `hpCut` with `userType: 'ghost'`, set in `hpCutOf` |
| Item IDs in the rules | Checked once against PokeAPI's item names; the build does not check them, since the fixture build has only some items |
| Worked examples | Written in `scripts/docs/rulesPages.ts`; `tests/docs/ruleExamples.test.ts` computes each from the data |

## Council

Fixed in round 1: Soothe Bell and met location groups, Dive Ball, Generation 6 Exp. Point Power, Roto Catch, Exp. Charm, Great Marsh in BDSP, factors in groups without the move or ability, Z-A Chilan Berry.

Declined:

- The Generation 2 shake probability table is not transcribed; listed as a gap.
- X and Y Colorful Shake friendship gains are not transcribed; listed as a gap.

## Not checked

- No full real build. The fixture build passes, and `manifests/` need a fresh-source build before release.
- pret was not compared for damage random factors, Generation 2 badge and type item values, Generation 4 damage extras or Generation 1 experience multipliers.
- The friendship tables were parsed by a script and not checked row by row.
- The Terrain, Weather, screen, Affection, Stat modifier and Cooldown pages were not read again; those numbers come from the research notes.
