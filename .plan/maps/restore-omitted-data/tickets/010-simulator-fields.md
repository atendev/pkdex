---
type: grilling
blocked_by: [004-simulator-values]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T21:53:02Z
assets: [010-simulator-fields-report.md]
---

# Which simulator values get fields

## Question

How do tiers, legality, ratings, flags and CAP or Custom entries appear without mixing fan-made content into game data?

## Done when

- [ ] Field shapes chosen
- [ ] Rule for CAP and Custom entries in lists and lookups
- [ ] How often tiers are refreshed

## Draft answer

Game facts, competitive opinion and fan-made entries get three separate places, recorded in [ADR 0009](../../../../docs/adr/0009-simulator-data-stays-apart.md). The owner chose the first four rows below on 2026-12-27. The rest was `(decided in auto mode)`. Options and reasons: [report](../assets/010-simulator-fields-report.md). Facts: [findings](../assets/004-simulator-values.md). The general rules of [ticket 009](./009-species-item-fields.md) hold: a field is optional and left out where it does not apply, and a flag is `true` or left out.

| Question | Decision |
| --- | --- |
| CAP | own folder `data/cap/` and lookup `dex.cap` |
| Pokéstar props and MissingNo. | own folder `data/special/` and lookup `dex.special`, never called fan-made |
| Tiers | separate dated files, not on the records |
| Refresh | every weekly release reads Showdown's latest files |
| Formats, ability ratings | beside the tiers, read at the same time |
| Move, type, item values and tags | ordinary fields on the ordinary records |

### Rule for CAP and special entries

- `dex.species`, `formes`, `moves`, `abilities`, `items`, `learnsets` and `evolution`, every count and every index leave them out. `get('syclant')` there is `undefined`.
- They are reached only by name: `dex.cap.species.get('syclant')`, `dex.special.get('pokestar-ufo')`.
- A CAP record may name an ordinary ID, such as a move it learns. No ordinary record, index or move-learner list names a CAP or special ID. The build fails if one does.
- IDs are built by the same rules. The build fails if one equals an ordinary ID of the same type. A crosswalk entry can rename the CAP or special side, so a later official name never blocks a release.
- Neither lookup exists on `dex.at(...)`: these entries are in no game's normal roster.

`dex.cap` has `species`, `formes`, `moves`, `abilities`, `items`, `learnsets`, `evolution` and `tiers`. It holds 83 species and formes, 3 moves, 3 abilities, 2 items and 80 learnsets (6,068 rows), with the events `@pkmn` lists. The records have the ordinary shapes without the fields only PokeAPI fills (catch rate, growth rate and so on). Those are not in the CAP type at all, so no missing marker stands for them. Source: `pkmn`.

`dex.special` holds 18 records: 17 Pokéstar entries and MissingNo. Shape: `{id, name, kind: 'pokestar' | 'glitch', num, types, baseStats, abilities, weight, eggGroups, genderRatio, versionGroups, formeOf?, learnset?, events?, simulatorTags?}`. `versionGroups` is Black 2 and White 2 for Pokéstar and the Generation 1 groups for MissingNo. `types` allows `bird`, which only MissingNo. has and which gets no type record. An empty ability is left out. `xerneas-neutral` is excluded by name: ticket 009 ships it as an appearance. Source: `pkmn`, with `versionGroups` from a checked-in table.

The 46 events ticket 009 passed on ship here, on the CAP or special record they belong to.

### Competitive files

All sit under `data/competitive/` and are read by `dex.competitive`, on the main dex only: a generation's tiers belong to no single version group.

| File | Shape |
| --- | --- |
| `tiers/{ruleset}.json` | `{asOf, ruleset, unmatched?, formes: {garchomp: {singles, doubles?, nationalDex?}}}` |
| `formats.json` | `{asOf, formats: {gen9ou: {name, mod, gameType?, description?, team?, rules, bans, unbans, restricted, hasCodeRules?}}, rules: {id: {name, description, rules?, bans?}}}` |
| `ability-ratings.json` | `{asOf, byGeneration: {9: {intimidate: 3.5}}}`, a full list for each of Generations 3 to 9 |
| `cap/tiers.json`, in the CAP folder | `{asOf, rulesets: {9: {syclant: {singles: 'CAP'}}}}`, and CAP ability ratings under `abilityRatings` |

- **Tier files.** `1` to `9`, where `9` is Showdown's main Generation 9 data, plus 14 files for real games, named by Showdown's mod ID because each format names that ID in `mod`: `gen1stadium`, `gen3rs`, `gen3frlg`, `gen4pt`, `gen5bw1`, `gen6xy`, `gen7sm`, `gen7letsgo`, `gen8bdsp`, `gen8dlc1`, `gen9predlc`, `gen9dlc1`, `champions`, `championsregmb`.
- **Tier values.** Showdown's strings, kept as written, brackets included: `(OU)` is not `OU`. `Unreleased` is kept. A forme whose tier is `Illegal` is left out, and the docs say "Showdown lists no usable tier".
- **`doubles` and `nationalDex`** ship only where the row that applies in that ruleset states one. Showdown's code otherwise falls back to the singles tier, which would put `NU` in a doubles field. The docs say so. A row from a newer generation never lends its value to an older file, and the build checks that files `1` and `2` hold neither.
- **Formats.** All 346, with the 165 rules and their descriptions. List entries keep Showdown's own strings, because they mix names, tiers, tags and negated rules. `hasCodeRules: true` marks the 48 formats that also hold functions, whose lists are therefore incomplete. The docs say that this data cannot tell whether a team is legal.
- **Not filterable on records.** `formes.list({tier})` does not exist. A caller joins on the forme ID.

### Refresh

- The weekly release reads tiers, formats, rules and ability ratings from one commit of `smogon/pokemon-showdown` (MIT, in `NOTICE` as a new source), so a tier is at most about a week old in the latest release. CAP and special records, moves, types and items keep coming from the pinned `@pkmn` packages.
- The files are TypeScript. They are parsed, never run.
- `asOf` is the date of the last commit that changed a file the output is read from, older generations' parent files included. The commit goes in the source manifest. A commit elsewhere in Showdown changes no byte. `bun run release check` must watch these files, since today it watches only `@pkmn`, PokeAPI and the sprites.
- Format rules changed on 85 days last year, so expect a release in most weeks.
- A Pokémon the pinned `@pkmn` does not know either is left out and named in `unmatched` and the build report. The build fails if `@pkmn` knows the name and pkdex cannot match it, if a name that matched in the last release stops matching, if a file cannot be parsed, or if a tier string is new. A new mod that holds tiers is a report line.
- The build ticket compares the parsed result with `@pkmn/sim` at its own commit, to prove the inheritance between generations is rebuilt correctly.

### Moves

All are history fields from `pkmn` unless marked. Counts are ship-set moves in Generation 9 data.

| Showdown key | pkdex field |
| --- | --- |
| `willCrit` (5) | `alwaysCrits` |
| `breaksProtect` (5) | `breaksProtect` |
| `stallingMove` (11) | `stalling`: success falls when such moves are used in a row |
| `callsMove` (7) | `callsMove` |
| `thawsTarget` (5) | `thawsTarget` |
| `forceSwitch` (4) | `switchesTarget` |
| `selfSwitch` (9) | `switchesUser`: `'plain'`, `'baton-pass'` or `'shed-tail'` |
| `hasCrashDamage` (4) | `crashDamage` |
| `ignoreDefensive` (4), `ignoreEvasion` (4) | `ignoresDefenseStages`, `ignoresEvasionStages` |
| `ignoreAbility` (9) | `ignoresAbility` |
| `ignoreImmunity` (5 explicit) | `typeImmunity`: `'ignored'`, `'applies'` or `{ignored: TypeId[]}`. Only where the move departs from the default, which is that type immunity stops damaging moves and not status moves. `thunder-wave` is `'applies'`, `thousand-arrows` is `{ignored: ['ground']}`. The value `@pkmn/dex` fills in on the other 274 moves is not read |
| `multiaccuracy` (3) | `accuracyPerHit` |
| `noPPBoosts` (3) | `noPpBoosts` |
| `tracksTarget` (2) | `ignoresRedirection` |
| `sleepUsable` (2) | `usableAsleep` |
| `hasSheerForceBoost` (2) | `boostedBySheerForce` |
| `stealsBoosts` (1) | `stealsBoosts` |
| `smartTarget` (1) | `smartTarget`: Dragon Darts, one hit on each foe where it can |
| `overrideDefensiveStat` (3), `overrideOffensiveStat` (1) | `defensiveStat`, `offensiveStat`: a stat |
| `overrideOffensivePokemon` (1) | `offensiveStatOwner: 'target'` |
| `damage` (4) | `fixedDamage`: a number or `'level'` |
| `selfBoost` (3) | added to `statChanges` with `target: 'user'`, which misses it today |
| `self.volatileStatus` (8 besides the recharge moves) | added to `ailments` with `target: 'user'`. Recharge already ships as the flag `recharge` |
| `weather` (6) | `weather: {id, turns}`, as on Shadow moves. IDs are lowercase with hyphens |
| `sideCondition` (15), `slotCondition` (4), `terrain` (4), `pseudoWeather` (9), and the same keys under `self` (4) | `fieldEffect: {kind: 'side' | 'slot' | 'terrain' | 'field', id, side?: 'user' | 'target', turns?}`. `side` is set on the first two kinds. No move has two |
| `condition.duration` (84) | `turns` on the `fieldEffect`, or on the `ailments` entry of the same name. The 30 moves with neither, such as Perish Song (4), get `effectTurns`, the simulator's own count |
| `tags` (1, Light of Ruin) | `simulatorTags`, below. Not history |
| `selfdestruct`, `mindBlownRecoil`, `struggleRecoil`, `chloroblastRecoil` | nothing: they ship as `hpCut` |

`turns` and `effectTurns` are base lengths. Items and abilities that extend them are code. A length Showdown works out in code is left out.

### Types, species, items

| Field | Shape |
| --- | --- |
| Type `immuneTo` (history) | list of `par`, `brn`, `psn`, `tox`, `frz`, `powder`, `prankster`, `sandstorm`, `hail`: 17 entries on 9 types. The codes match `Move.ailments`, `Move.flags` and the ability ID, so a move can be tested against a type. `psn` and `tox` are separate. `sandstorm` is left out of Generation 1, which has no weather |
| Type `hiddenPower` | `{ivs, dvs}` on the 16 Hidden Power types: one spread that gives the type, not the only one. A stat not named is at its maximum, so Dark has two empty objects. The Generation 2 HP value follows from the others. `ivs` is for Generations 3 to 7 and `dvs` for Generation 2. A plain fact, not history |
| Species tags `restricted-legendary` (27) and `sub-legendary` (44) | beside `legendary`, which stays. Showdown's labels, not one season's rules. The build fails if a species has both, and reports a legendary with neither or a new tag without `legendary` |
| `simulatorTags` on a forme, item, move or special entry | list of `true-past` and `past-unobtainable`: 16 formes and 12 items, Eternamax Eternatus, Light of Ruin and the Pokéstar entries. Showdown's label for why something is `past` |
| Item `zMoveBase` | the `MoveId` a signature Z-Crystal needs (17), such as `volt-tackle` on `pikanium-z` |
| Item `locksMove` | `true` on the three Choice items |

This replaces the older ruling that the status keys of the type chart are dropped. The immunities of `legends-arceus`, `legends-za` and `mega-dimension` are `no-source` markers here, because Showdown's chart does not describe those games' status rules. [Ticket 013](./013-battle-values-rules.md) settles those rules.

### Not shipped

| Item | Reason |
| --- | --- |
| Power and accuracy formulas, effect handlers, rule bodies, the team validator, tag filters, engine order numbers | Code, or meaningless without it |
| Item `isBerry`, `isGem`, `isPokeball`, `isPrimalOrb`, `megaStone`, `forcedForme`, `zMove`, `zMoveType` | Follow from item category, `type`, `users`, forme triggers and move `zCrystal` |
| `canHatch`, `nfe` | Follow from baby tags, egg groups and evolutions |
| Why something is `past`, beyond `simulatorTags` | `Gmax` moves have `gimmick` and `gmaxForme`; the 4 `Legends` items follow from presence |
| Tiers of `gen9halloween` and `gen9touhoumons` | Invented game modes. Their formats still show in `formats.json` |
| `spritenum`, `placeholderFor`, format display switches | No game meaning |

Random-battle sets were not in the inventory. Whether they ship waits for a research ticket: the plain part is JSON, and "a setting of one game mode" is not a reason the map accepts for leaving data out.

### Gaps for `docs/limitations.md`

- The code-only values above, with the reason, and that nothing here judges legality.
- A type without an immunity in Generations 1 and 2 is not proof that it can get the status: Showdown keeps some old rules in code.
- What a missing `doubles` or `nationalDex` means, and that tiers are as old as the installed release.
- No reuse terms for CAP names and designs were found beyond Showdown's MIT licence. The CAP page has only a general Smogon copyright line on guides and strategy, and four likely pages did not load. `NOTICE` credits the CAP project.

## Handoff

Branch `t3/simulator-value-fields`; the work is in this `wip:` commit. Reason: context limit (195k of 200k). Auto mode is on: do not ask the user.

**Done.** The draft answer above, the [report](../assets/010-simulator-fields-report.md), ADR 0009 and the `CONTEXT.md` terms are written. The council has not run: 0 of 5 rounds used, no open problems, nothing declined.

**Left, in order**

1. Run `council-audit`, round 1, on the draft answer, ADR 0009 and the `CONTEXT.md` diff. Seats at 2026-12-27T22:01Z: Claude and Gemini. GPT is skipped (17 Copilot credits). `antigravity` / `gemini-4-neon` was available.
2. Fix what it finds and fill `## Audit` in the report.
3. Run `bun run docs:check`. It failed here inside `checkSchemaFresh`. Only the end of the output was seen, so the cause is unknown. A missing `node_modules` in this worktree is a guess: check it, and check that the new links resolve.
4. Record: rename `## Draft answer` to `## Answer`, tick the Done when boxes, clear the claim, delete this section, commit, push without forcing. Leave `map.md` alone.
5. Return `DONE` with the Decisions line and this surfaced ticket: "Random-battle sets: what is plain and how big" | research | blocked by none. It must also block ticket 015, and ticket 014 needs its size.

**Unverified in the draft.** Terms of the four CAP pages that gave 404. Whether every item flag follows from shipped fields was judged from `@pkmn` data, not from a built `data/` tree.

**Read first:** this ticket, the report, [findings](../assets/004-simulator-values.md), [ticket 009](./009-species-item-fields.md). The user's four answers and every auto-mode decision are in the report.
