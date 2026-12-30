---
type: task
blocked_by: [001-za-base-experience, 007-missing-items, 013-move-battle-values]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-30T12:03:34Z
---

# Add presence states, old names and bag pockets

## Question

The `stored` state, the `accuracy` and `pp` mechanics, friendship of Hoopa Unbound and Galarian Stunfisk, `name` and `pocket` history, National Pokédex membership, and `@pkmn/mods` 0.11.3 for Champions abilities.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Notes from earlier tickets

- The five Z-A accuracy boxes were read by [Add the missing move battle values](./013-move-battle-values.md): Recover and Shore Up hold a dash, Fire Blast 85, Air Slash 95 and Focus Blast 70. These are not a real Z-A accuracy (two dashes, three main-series numbers, and the battle page says Z-A has none), so `accuracy` is `did-not-exist` there.

## Tests

- Abilities read `stored` in Let's Go, Arceus and Z-A; held items stay `absent` in the first two.
- `Move.accuracy` in Z-A is `did-not-exist`, unless ticket 013's five boxes showed a value.
- `get` accepts an old name only when it matches one record.
- 89 Champions abilities read `absent`.

## Done when

- [ ] Ticket 013's creature table is complete.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/add-presence-old-names-pockets-2` (from `-pockets`, same ticket). Code at the `wip:` commit before this note. Tests (1912), type check, fixture build and `docs:check` pass.

Done: everything in the question. This run added `@pkmn/mods` 0.11.3 (Champions `Unobtainable` abilities read `absent`, the Special Order exception removed), name history, `aliases.json`, pocket history, CHANGELOG, fixture extracts from real pages.

Left, in order:
1. Docs: schema notes (National Dex name dates from Gen 3; what Champions `absent` means: "no Pokémon can have it, per Showdown, can change with an update"), `docs/limitations.md`, `NOTICE`, `LICENSE-DATA`, ADR 0005 (entity pages; a one-time scan chose `tables/entity-pages.json`).
2. Deslop, council, decision report, record.

Decisions this run: aliases are a new `aliases.json`, not `renames.json`; name pages listed only where a scan found an older name (all item pages, for pockets); spellings dated only by spin-offs or game-specific phrasing are not read (Dowsing MCHN, Conversion2); side groups for pockets are Colosseum, XD, Let's Go, both Legends, Champions; an item with no Bulbapedia page keeps its pocket (list as gap); `TM` pages' old names alias only where unambiguous; `name` added to the per-group index rows.
Earlier: ability presence in Let's Go stays empty; PokeAPI comparisons run only where they did before `stored`.
Open: an unlisted group still reads National Dex `unknown` in views (`src/viewEntities.ts`, `dexStanding`); view tests expect `unknown`. Add a Z-A friendship changelog line and test if missing. A real build (fresh sources) has not run; size limits are only checked on fixtures.

Read first: `scripts/history/bulbapediaNames.ts`, `nameOverlays.ts`, the decision ticket's "Creature, name and presence values" table.
