# Ticket 155: Arceus effortYield from Bulbapedia's Effort values page

## Result

`legends-arceus` `effortYield` is `present`, held by the new check `mechanics:arceus-effort-values`. The check reads the Generation VIII section of Bulbapedia's Effort values page (revision 4685904) and fails once the sentence "In Legends: Arceus, EVs can be gained from battles as usual" is reworded, negated or moved.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | How does the page decide the state? | build overrides the table; table row cites a check | Table row cites a check, like every other mechanic cell. The build fails if the page stops saying it, rather than silently downgrading. | main thread |
| 2 | How strict is the reading? | keyword search; whole sentence in the Generation VIII section | Whole sentence. A keyword search would pass a negation. | main thread |
| 3 | The flip turns on PKHeX-vs-PokeAPI effort comparison for Arceus, and 17 values differ. | exception entries; skip the comparison | 17 entries in `exceptions/history-conflicts.json`, the table wins (ADR 0005). Same convention as other games. | main thread |
| 4 | A `present` group fills a forme with no table row from PokeAPI. Arceus? | follow the general rule; keep `no-source` | Keep `no-source`: PokeAPI holds no Arceus yields, and ticket 138's documented behaviour stands. No forme is affected today (all 279 roster formes have a row). | main thread |

## Audit

Council auto mode, two seats (gpt skipped: Copilot credits 17, at or under 20).

- Round 1: claude 7 DISAPPROVE (blocking: the 17 conflicts come from the fixture build only), gemini 8 APPROVE (minor: maintaining.md listed eight of ten pages, fixed).
- Round 2: claude 8 APPROVE after the rebuttal: `scripts/trim-fixtures.ts` trims only learnsets, locations and sprites, so the fixture compares the same effort data a full build does.
- Round 3: gemini 10 APPROVE on the doc fix. APPROVE.

Declined: the `as EffortValuesExtract` cast (claude). `extracts` is `Record<string, unknown>` and every consumer casts the same way.

## Checks

`bun run typecheck` clean. `bun test tests`: 1693 pass, 12 skip, 0 fail. Fixture build before and after: only `version-groups.json` and `manifest.json` differ. The fixture's Bulbapedia file gained only the `effortValues` extract.

`bun run docs:check` passes all but its snippet typecheck, which needs a compiled `dist/`.

No full build: the cache lacks PokeAPI and Serebii. If live PokeAPI has changed since the fixtures were captured, the master's CI build would report a new or stale conflict.

Confirmation gates were skipped under the auto-mode override. CI was not run: the master runs it on the merged batch.
