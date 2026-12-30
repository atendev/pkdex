# Ship cooking data: decisions and audit

Auto mode. "Agent" means the implementing agent decided.

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Donut power, kind and Aprijuice message text | ship from one source; leave out | Leave out and list: no second source | Agent |
| Smoothness floor and four-negatives for Diamond and Pearl | read `pokediamond`; Platinum only | Platinum only | Agent |
| Pokéblock NPC table | ship all; test reproduction | Build reproduces it and ships only the 10 failing cells | Agent |
| Curry gift places | location IDs; place names | Place names, and no `locations` means most places | Agent |
| pret differences | code comment; exception entries | `exceptions/history-conflicts.json` with a new `cooking` kind; the build fails without the entries | Agent |
| Curry experience amounts | gap; Serebii numbers | Serebii's base number for three ratings; the level effect stays a gap | Agent |
| Aprijuice and other food numbers | extract from the wiki; copy by hand | Copied by hand with page revisions; only the NPC table is extracted | Agent |

## Council

| Round | claude (Opus) | gemini (Neon) | gpt |
| --- | --- | --- | --- |
| 1 | disapprove, 5 | disapprove, 6 | skipped: Copilot credits 17 <= 20 |
| 2 | approve, 9 | approve, 10 | skipped |

Round 1 problems, all fixed: two failing tests (schema sample, Bulbapedia page list), no test for the 350 star, a wrong `CookingFlavor` comment, the stirring bonus's inputs not described, a misplaced comment in `src/dex.ts`. One was rebutted: gemini said left-out descriptions never reach the build report, and the report lists them under `second-source-text`. No problem was declined.

## Checks

- `bun test tests`: 2038 pass, 11 skip, 0 fail, without `data/`. The skipped tests need a built `data/`.
- With `data/` copied from a golden build, two of them failed: the packed tarball lists `data/special/index.json`, which `INDEXED_TYPES` lacks, and one sprite URL was undefined. Neither touches cooking code. Neither was checked against the master branch.
- Type check and `bun run docs:check` pass. `bun run golden --write` builds with no errors; its golden rewrites (stale cached sources) were discarded.
