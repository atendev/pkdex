# Decision report: Which module owns source precedence for move and forme values?

The main thread wrote the questions, options and recommendations. A grilling subagent (`sonnet`) answered them in two rounds. The user was not interviewed (auto mode).

## Facts checked at `d213e0b`

- `resolveHistory` applies base, PokeAPI override, PokeAPI difference and mod (`resolve.ts:27-33`). The Z-A datamine takes the mod slot (`compare.ts:269`, `:326`). PKHeX and XD rows are compared after the overrides (`compare.ts:424-427`) and never applied, so its values are not final.
- `formeOverlays.ts` and `moveOverlays.ts` then lay the tables, fills and `no-source` markers on themselves.
- `put` skips a value equal to the snapshot without clearing an earlier write. The Colosseum species branch does the same. Either could leave a superseded value.
- Records with no Showdown id are skipped by the resolver (`compare.ts:283-285`) and filled by the writers.

Measured by logging inside a throwaway build:

| Check | Result |
| --- | --- |
| Forme `put` calls | about 102,000 |
| Writes to a field already in the overlay, `put` and Colosseum species | 0 |
| Z-A move type and power against the resolved value | equal on all 678 each |
| XD move values against the resolved value | 33 differ |
| Legends: Arceus accuracy, power and PP against the resolved value | 172 differ |
| Forme table types and stats against the resolved value | equal, with 264 stats the resolver never settled |

The build used the main checkout's source cache. That cache has no current Bulbapedia, PKHeX wild or Serebii entries, so those three came from the test fixtures and network access was blocked. PKHeX personal tables, XD, pret, Almar, Z-A and PokeAPI were real. The overlap result depends only on those. The Arceus counts come from the Serebii fixture. The build then failed validation with 13 errors, eight of them golden moves and five missing learnset rows, after the history steps had finished. The logging was removed.

## Decisions

| # | Question | Options | Choice |
| --- | --- | --- | --- |
| 1 | Who owns precedence? | the resolver; one module per entity; only drop the double Z-A read | the resolver |
| 2 | Order? | ADR order with fills lowest; Almar on top, as the code does | ADR order |
| 3 | Who owns the unsourced lists? | resolver; writers | resolver, inherited layers do not count there |
| 4 | Who owns mechanics markers? | writers; resolver | writers, reading the settled source |
| 5 | May an overlay be stale? | never; allowed | never, tested, no separate fix |
| 6 | Single-source fields (styles, timings, variants)? | writer; resolver | writer, and they never enter the resolver |
| 7 | Which disagreements are reported? | today's set; wider | today's set |
| 8 | Shape? | `{ value, source }`; add a "differs" flag | no flag, entry for every place a source spoke |
| 9 | Tickets? | two; one | formes and species, then moves |
| 10 | Docs? | glossary; ADR too | glossary only |
| 11 | Arceus effects? | resolver, after type and category; writer | resolver |
| 12 | Champions PP? | mod layer plus Serebii above it; fill | mod layer, since a fill would lose to the mod |
| 13 | Records the resolver skips? | settle from tables; leave to writers | settle from tables |
| 14 | `hiddenAbilityUnreleased` and the snapshot's table values? | writer; resolver | writer |
| 15 | Arceus effort yields with no table row? | unsourced list; inline branch | unsourced list |

In round 1 the subagent accepted every recommendation except the shape, where it asked for a "differs from the snapshot" flag, and it raised questions 11 to 13. It first put the Arceus effects in the writer and Champions PP among the fills. In round 2 the main thread argued against all three, and the subagent accepted each change. It asked for the extra tests listed below.

## Build tickets

### 1. Settle forme and species values in the resolver

Type `task`, blocked by "Which module owns source precedence for move and forme values?".

Make `resolveHistory` return `{ value, source }` for every forme and species field in the Answer's order, including records with no Showdown id or no `@pkmn` entry, `evYield`, `baseExperience`, `height`, `weight` and the species table fields. Pass it the mechanics' effort-yield and ability states it needs, and move `UNSOURCED_ATK` and the Legends: Arceus effort-yield rule into it. Fold every other inline `no-source` branch about a source, not a mechanic or a derived flag, into the unsourced list. The special ability slot (`abilities.S`) is settled too, and is not compared. `buildFormeHistory` stops taking `pkhex`, `xd`, `pret`, `almars`, `zat`, `speciesValues` as separate inputs and reads settled values, the mechanics and the hidden-ability flag. Type and move writers read the new shape with no other change.

Done when:

- No source reader is an input of `buildFormeHistory`.
- Each field is compared with the snapshot in one place, and a test covers a higher source equal to the snapshot over a lower one that differs, for a forme and for a species.
- A test covers Almar and a game table giving the same field: the table wins. A test covers two fills for one place: the build fails.
- A test covers a place where `@pkmn` and a fill both speak and the place is not unsourced: `@pkmn` wins.
- A test holds that no overlay field equals its snapshot value.
- Two `--offline` builds on one filled source cache, before and after, give the same `data/` byte for byte (`granularity` included) and the same findings.
- Typecheck, `bun test tests` and `docs:check` pass.

### 2. Settle move values in the resolver

Type `task`, blocked by "Settle forme and species values in the resolver".

Settle every move field that has a rival source: the XD, Z-A, Legends: Arceus and Champions values, the `@pkmn` effect fields and the `UNSOURCED_MOVE_*` lists. Settle type and category first and pass them to the Arceus readers. The raw Champions mod `pp` keeps feeding today's comparisons. The disagreements between the two Arceus pages, which `moves-history` reports today, come from the resolver with the same key and finding. `buildMoveHistory` keeps redaction, `styles`, the Z-A timings and the variants. Derive move `granularity` from the winning layers, the XD Shadow moves included, and delete the hand lists and `onOwnValue` for settled fields.

Done when:

- `buildMoveHistory` chooses between sources for no field, and Z-A type and power are read in one place.
- Tests cover the order on XD, Z-A, Legends: Arceus (fill, and `no-source` with no fill) and Champions PP, and an optional field its winning source lacks (`none-in-this-game`).
- The same before and after build comparison as the first ticket, with the Arceus veto and style findings unchanged.
- Typecheck, `bun test tests` and `docs:check` pass.

### Existing ticket to change

"Type the pipeline step inputs and load each reader once" should also be blocked by both. They remove readers from the `formes-history` and `moves-history` steps.

## Audit

Single mode: Gemini's weekly quota was used up and Copilot had 17 credits, under the 20 a seat needs.

- Round 1: Claude seat (`haiku`) DISAPPROVE, 6. Rebutted: the Arceus page disagreements are already reported by `moves-history`, and pret's friendship covers Generation 2 only. Both are now stated, and two fills for one place became an error. Fixed: the overlap count no longer stands as the reason for the overlay rule.
- Round 2: Claude seat APPROVE, 8. Two minor problems declined:
  - The 172 Legends: Arceus values are said to differ from the resolved value in one place and from `@pkmn` in another. The resolved value there is `@pkmn`'s with any PokeAPI difference, and neither is the game's own.
  - The Z-A datamine is a layer above the pinned mod, while the code puts it in the mod slot. The code already takes the datamine over the mod when both exist (`compare.ts:270`, `:326`), so the order is the same.

Checks: `docs:check` passes. Typecheck and tests were not run, because only Markdown changed. `deslop` was skipped for the same reason. The commit gate was skipped as the master's brief says.
