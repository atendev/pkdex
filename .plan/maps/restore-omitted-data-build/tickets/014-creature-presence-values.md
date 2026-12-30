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

Branch `t3/add-presence-old-names-pockets`, code at `c3191d7e`. Tests (1904), type check and `docs:check` pass.

Done: `stored` state, `accuracy`/`pp` mechanics, `Forme.baseFriendship`, National Pokédex groups and `introducedIn`, CHANGELOG.

Left, in order:
1. `@pkmn/mods` to 0.11.3 (`package.json`, `bun.lock`, `scripts/pipeline/manifest.ts`, `tests/pipeline/lockfile.test.ts`); 89 Champions abilities read `absent`, `simple` stays `unknown`.
2. `name` history for moves, abilities, items; `get` takes an old name matching one record. Bulbapedia entity pages say "spelled X prior to Y" (`DESCRIPTION_PAGES` already reads them).
3. `pocket` history by generation from `ItemInfobox/BagRow`; side games `no-source`.
4. Docs: schema notes (National Dex name dates from Gen 3; Champions abilities meaning), `docs/limitations.md`, `NOTICE`, `LICENSE-DATA`, ADR 0005.
5. Deslop, council, decision report, record.

Choices so far: ability presence in Let's Go stays empty (the mod's No Ability); PokeAPI comparisons run only where they did before `stored`.
Open: an unlisted group still reads National Dex `unknown` in views (`src/viewEntities.ts`, `dexStanding`). Decide whether it should read `absent` except in Champions; view tests expect `unknown`. Also add a changelog line and test for the Z-A friendship if missing.

Read first: `scripts/checks/mechanics.ts`, the decision ticket's "Creature, name and presence values" table.
