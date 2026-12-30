# Decision report: Ship CAP, Pokéstar and MissingNo. apart from ordinary data

## Decisions made while building

All by the agent, in auto mode.

| Question | Options | Choice |
| --- | --- | --- |
| Where a CAP learnset goes | the generation's last games, all its games | last games of each generation (table in `scripts/build/cap.ts`); event codes skipped |
| CAP evolution fields Showdown lacks | guess, leave out | `recordedIn` empty, friendship has no `min`, both with CAP types |
| MissingNo. `versionGroups` | some, all Generation 1 | all four Generation 1 groups |
| How to rename on an ID collision | new table, crosswalk | crosswalk `map` entry with resource `cap-species`, `cap-move`, `cap-ability`, `cap-item` or `special` |
| CAP in release ID lists | own types, one type | type `cap`, IDs like `species/syclant` |
| `dex.cap.tiers` | now, with the tier files | waits for ticket 011 |
| CAP item `category` and `pocket` | invent, leave out | left out (PokeAPI fields); the docs list CAP's missing fields |

## Decisions made during the audit

| Question | Options | Choice |
| --- | --- | --- |
| How to read older CAP learnsets, since `dex.at` has no CAP | a `versionGroup` option, return every group | `versionGroup` on `dex.cap.learnsets.get` only; an unknown one is `bad-argument` |
| Schema pages for CAP | turn the types into interfaces, one hand-listed page | `docs/schema/cap.md` lists them; `special.md` is generated from `SpecialEntry` |

## Council

Seats: `claude` (opus) and `gemini` (`gemini-4-neon`). `gpt` was skipped: 17 Copilot credits left.

- Round 1: both disapproved (claude 6, gemini 7). Fixed: older CAP learnsets unreadable, no schema pages, the `syclant` test, no test through the layout, `appearance` on `dex.cap.formes`, CAP formes missing from release ID lists, CAP index path patterns, ability history not scanned.
- Round 2: both approved (9 and 9), no problems left.

## Minor problems declined

- A `dex.cap` list filter on a field CAP rows lack returns `[]` instead of `bad-argument`. The answer is true.
- `dex.cap` does not read `renames.json`. Its tables hold ordinary IDs.
- The ID check looks at other types only for abilities. The one known overlap is the CAP ability `rebound`, which has the same ID as a move.

## Not checked

- No full data build (`data/` is absent). The `apart` pipeline step has not run, and the CAP reference check has never read real ordinary files, so "ordinary counts and lists are unchanged" rests on the code writing CAP and special files under their own folders with separate count keys. A false match there would fail the next build.
- The thermo-nuclear review was not offered: a child of wayfinder-master asks no commit question.
