# Leftovers report: Tapu hidden abilities, release version, Shadow type chart

Branch `wayfinder/leftovers`, off `wayfinder/all-generations-master` at `ff959b3`. Fetched files (PKHeX at `cd20cbed02fb817663cd52ee711418a5d4563a4c`, Pokemon-XD-Code at `ecb439a6a625be5a977d9cf43fd595e9ea798a06`, TeamOrre/xd-decomp at `e8fb1c9f9d78af1b81528c2844f2317d7f661609`) were read as untrusted data in a scratch directory and none is kept.

## 1. Tapu hidden abilities

### How the build decides the mark today

`unreleasedHidden()` in `scripts/history/formeOverlays.ts` reads `unreleasedHidden` of the group's resolved `@pkmn` entry. The mark is never set from a table, and PokeAPI has no such concept. The shipped Telepathy slot of the Tapus comes from the PKHeX table and PokeAPI, so before this change it shipped unmarked in every group that has hidden abilities.

### Evidence, per source

| Source | Finding |
|---|---|
| PKHeX personal tables (`personal_sm`, `personal_uu`) | Slot H is Telepathy for all four Tapus. |
| PokeAPI | `pokemonabilities` slot 3, hidden, Telepathy. No past row for the Tapus and no release note (PokeAPI has none to give). |
| `@pkmn` 0.11.2 | Generation 7 data gives slot 0 only (an explicit override of the Tapu entries). Generations 8 and 9 data gives `H: Telepathy`. `unreleasedHidden` is unset in every generation. |
| PKHeX encounter code, `Encounters7SM.cs` lines 62 to 65 and `Encounters7USUM.cs` lines 94 to 97 | The only Tapu encounter of each game is a static encounter with `Ability = OnlyFirst`. |
| PKHeX gift database, `Resources/legality/mgdb/wc7full.pkl` | 801 Generation 7 gifts. 36 are Tapu gifts (Koko 15, Lele 7, Bulu 7, Fini 7). Every one has ability type 0 at byte 0xA2, which `WC7.cs` lines 504 to 507 read as `OnlyFirst`. |

PKHeX's wild slot files are binary resources not read here. Tapus are legendary static encounters, so they have no wild slots, and the Undiscovered egg group rules out breeding. That last step is knowledge and not a citation, and the entry reasons do not rely on it.

### Treatment

- Tapus: marked `hiddenAbilityUnreleased: true` in `sun-moon` and `ultra-sun-ultra-moon`, through `exceptions/unreleased-hidden.json` (8 entries, key `forme:<id>:hiddenAbilityUnreleased:<group>`). Each reason cites the PKHeX commit, file and lines. The slot stays in `abilities.H`.
- Groups after Generation 7 and the snapshot are untouched: `@pkmn` itself lists the slot there, and nothing cited speaks to those games.
- Code: `hiddenIsUnreleased()` (flag or listed key), `FormeHistoryInput.unreleasedHidden`, `checkFormeHistory(data, listed)` now wants the mark where the key is listed and a hidden slot to mark, and `unreleased-hidden` is in `STRICT_STALE` (`history:unreleased-hidden-stale`). The four old `forme:tapu-*:abilities.H:ultra-sun-ultra-moon` conflict reasons said no mark ships and that `@pkmn` wins, so they now say the table wins (ADR 0005).
- Tests: 4 in `tests/history/formeOverlays.test.ts` (listed key marks the overlay, an unlisted group does not, a key for an absent group is stale, the check wants the mark and a slot, and the committed file lists exactly the four Tapus in the two groups with a PKHeX citation) and 2 history facts in `tests/golden/history-facts.json`.
- Spec rule 6 and check row 89 are amended with a pointer to this ticket, and `docs/limitations.md` is updated.

### Other formes the PKHeX conflicts list named: not marked, open

| Forme | Table | `@pkmn` | What the cited evidence says |
|---|---|---|---|
| Pumpkaboo and Gourgeist, small and large (XY, SM; ORAS and USUM through older entries) | H Insomnia | Generations 6 and 7: slot 0 and 1 only, an explicit override. Generation 8 data: H Insomnia. No flag. | PKHeX's wc6 and wc7 gift databases hold no Pumpkaboo or Gourgeist gift, so no gift evidence exists. Whether a wild or Friend Safari encounter handed out the slot is in PKHeX's binary slot files, which are not read. No source settles it. |
| Vivillon Fancy (XY, ORAS, SM, USUM) | H Friend Guard, from the species row: `tables/pkhex-formes.json` maps Fancy to national 666 form 0, so the table holds no row of its own for it | Generations 6 to 8: slot 0 and 1 only (explicit overrides for Fancy and Poké Ball). Generation 9: H Friend Guard. No flag. | The table's slot is the base Vivillon row's, so it is no statement about the Fancy pattern. The wc6 gift database holds two Vivillon gifts of form 19 with ability type "first or second" and none of form 18, and the wc7 database holds none, so the source of a Fancy Vivillon is not in a file read. Open. |
| Basculin Blue-Striped | Slot 0 Rock Head (Black and White) | `gen5bw1` gives Reckless | Not a hidden slot case. The H slots agree (Mold Breaker). No mark applies. |

The table's slot ships for these (the game's own value, ADR 0005) with no mark. A mark would need either PKHeX's binary encounter slots read as numbers (ADR 0005 covers binary tables, and the Friend Safari list is built from code at the pin) or another cited source. No `no-source` marker is used either, because the field is optional and absent means "no flag".

## 2. Version and changelog

Conventions read: `CONTRIBUTING.md` (changelog and `schemaVersion`; "in 0.x a breaking change bumps the minor"), `docs/maintaining.md` (release path, the bootstrap), `.github/workflows/release.yml` (the `Apply the version and changelog` step), `scripts/release.ts` and `scripts/release/bump.ts` (`decideBump`), and the ticket 054 report.

- `release.yml` is the only release path. `bun run release apply` writes `package.json`'s version and rolls `CHANGELOG.md`, and the workflow then asserts `package.json` and `data/meta.json` agree. `src/generated/version.ts` pins the jsDelivr source to the published version. A hand edit would be bumped again by the workflow and would point the default CDN source at a version that does not exist. So `package.json`, `src/generated/version.ts` and the changelog heading are left at 0.1.11 and Unreleased.
- The bump: the Unreleased section already declares `Breaking (API)` and `Breaking (schema)`, `schemaVersion` is 2 (the release before it read 1), and `decideBump` takes the next 0.x minor for any breaking signal. The repo has only a `v0.1.0` tag and no baseline commit holds a build manifest, so `release plan` has no baseline. Run with `auto` it picks 0.1.12 (patch), and `docs/maintaining.md` says to run the first release with `bump=minor`. `bun run release plan --dry-run --bump minor` gives 0.2.0. Chosen: 0.2.0, as a `bump=minor` run.
- Changelog changes: the `ShadowMove` widening under `Breaking (API)` (`num` and `pp` to `number | Missing`, `critRatio` likewise, `flags` to `string[] | Missing`, the effect fields optional with markers), three `Added` bullets (Shadow records with their XD values, the history fields, the Tapu mark and its source file), and the held item coverage counts corrected from 24, 6, 23 to 27, 6, 20 after pret moved Gold, Silver and Crystal to `present`. The `EncounterCoverage` values, `wildLevels` and the wild level indexes were already described.
- Test: `tests/release/schemaVersion.test.ts` gained four tests (package and generated version agree, both breaking headings and the maintaining.md bump text, the `ShadowMove` bullet, and the held item counts equal the table).
- Checks: `bun run release fingerprint --check` current, `bun run docs:check` ok, `bun run api-report` leaves `api/pkdex.d.ts` unchanged.
- Not done, because it needs a release run and is out of scope: the `bump=minor` run of `release.yml`, the tag, the npm publish and the changelog roll. Those wait for the maintainer.

## 3. Shadow type chart

The 37 values (the Shadow type's top-level `damageTaken`, plus `damageTaken.shadow` on each of the 18 present types in Colosseum and in XD) stay `no-source`, and `typeSnapshots.damageTaken` repeats the first. No data changed.

| Candidate | Checked | Found |
|---|---|---|
| (a) PekanMmd/Pokemon-XD-Code at `ecb439a` | `Objects/struct tables/TypesTable.swift`, `Objects/data types/enumerable/XGType.swift`, `enums/XGMoveTypes.swift`, `enums/XGEffectivenessValues.swift`, a text search of every `.swift` file for Shadow and effectiveness terms, the `JSON/XD` and `JSON/Colosseum` files | The type struct holds 18 effectiveness shorts per type (indices 0 to 17: Normal to Dark, with `???` at 9) and a value is one of five codes (no effect, not very effective, super effective, missed, neutral). There is no 19th type and no Shadow row or column. The 18 Shadow moves' type byte is 0 in `Moves raw.json`. The Shadow hits in the code are Shadow Pokémon data, the HM flag the tool uses to lock Shadow moves, and a patch note about the move icon. Colosseum's JSON folder holds no type or move numbers. Confirmed: no Shadow chart and no rule. |
| (b) PKHeX at `cd20cbe` | The full file tree for type, chart, matchup, effectiveness, multiplier and damage files, and `Game/Enums/MoveType.cs` | No type chart of any kind. `MoveType` lists Normal to Fairy only, with no Shadow. PKHeX does not model type effectiveness. |
| (c) TeamOrre/xd-decomp at `e8fb1c9` (CC0-1.0, `LICENSE` sha256 `36ffd9dc085d529a7e60e1276d73ae5a030b020313e6c5408593a6ae2af39673`, pushed 2026-11-24) | The README, the 548 files, every source and header, and the 21,539 symbols of `config/GXXE01/symbols.txt` | Early stage. `src` holds a few `app/kaisuu`, `app/hero` and `app/pokemon` files (about 3,800 lines in `app/pokemon`), and the `orig` folder is empty. The symbol list names no type effectiveness routine. The Shadow Pokémon structure (`darkPokemon.hpp`) holds snatch status, purification counters and ids and no chart. No chart, no multiplier, no rule. |
| (d) pret | Not in scope | pret has no Colosseum or XD repository. |

No value was taken from xd-decomp, so ADR 0005 is not changed and no `NOTICE`, `LICENSE-DATA`, pin or fixture is added for it. If a later step uses it, the CC0 finding above is the starting point.

### What the game does, and why a cell cannot hold it

The user's brief states the rule: Shadow moves are super effective against non-Shadow Pokémon and not very effective against Shadow Pokémon, handled by engine code, with no Shadow Pokémon type in the type table. No pinned source states it as data or as code, so this report cites no source for the rule and does not apply it. It is the effect of an individual Pokémon's Shadow status, not of its type.

A `damageTaken.shadow` cell of a defending type is multiplied per type, so a flat 2 on every type would give 4 against a Pokémon of two types, where the game's effect is one fixed multiplier for the whole Pokémon. The Shadow type's own `damageTaken` (a Shadow-type defender) has no meaning, since no Pokémon has that type. Cells cannot hold the rule without a wrong product for dual types.

### Options, if the user wants more than markers

1. Keep the markers (current). Honest, and the cells say nothing wrong.
2. Fill the 36 `damageTaken.shadow` cells with 2 and say in the docs that dual types are not multiplied. Rejected here: the values would need a numeric source and a special case in every consumer's multiplication, and the client's own type effectiveness calls would return 4 for dual types.
3. Model the rule as a curated field on the version group or the Shadow type (for example "Shadow moves hit non-Shadow Pokémon at ×2 and Shadow Pokémon at ×0.5", with a cited source), and move the 36 cells and the top-level cell to a marker that says the chart does not apply (a new reason for `none-in-this-game` or a fourth code, which ADR 0003 would have to allow). This needs a source that states the multipliers, and a schema and client change.
4. Add a Shadow Pokémon status flag to a per-Pokémon record. Out of scope: no Shadow Pokémon records exist.

## Build and test results

See the commit messages and the final run below.

## Open items

- Pumpkaboo and Gourgeist small and large, and Vivillon Fancy: settled by [ticket 103](../tickets/103-pumpkaboo-gourgeist-vivillon-hidden-slots.md). PKHeX's binary slot files, gift databases and egg rules hand the slot out in no group, so all 20 pairs are marked. The claim above that the Generation 6 database holds no form 18 gift was wrong: `wc6.pkl` (not read here) holds 12.
- The `bump=minor` release run (0.2.0) and the changelog roll are a maintainer step.
- A source that states the Shadow multipliers, and a decision between options 1 and 3.
- The old conflict entries for Pumpkaboo and Gourgeist at `omega-ruby-alpha-sapphire` and `ultra-sun-ultra-moon` read "@pkmn wins with none" while the build ships the table's slot. Ticket 103 rewrote them.
- `manifests/build-manifest.json` hashes of the Tapu species files wait for the next full build.
