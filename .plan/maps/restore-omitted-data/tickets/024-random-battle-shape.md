---
type: grilling
blocked_by: [020-random-battle-sets]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T23:46:22Z
assets: [../assets/024-random-battle-shape-report.md]
---

# How random-battle sets ship

## Question

What shape do the random-battle sets chosen in [ticket 020](./020-random-battle-sets.md) take: field shapes, packed matchup teams and the one crosswalk entry?

## Done when

- [x] Field shapes chosen
- [x] Matchup teams and the crosswalk entry settled

## Answer

Every set ships as readable records under `data/competitive/random-battles/`, in three file shapes: pools, factory sets and draft matchups. The packed matchup strings are unpacked. One crosswalk entry maps `taurospaldea` to `tauros-paldea-combat`. All choices were `(decided in auto mode)` on 2026-12-27. Options, reasons and the trial conversion: [report](../assets/024-random-battle-shape-report.md). Terms are in `CONTEXT.md`. The separation rule is [ADR 0009](../../../../docs/adr/0009-simulator-data-stays-apart.md).

### Files

`data/competitive/random-battles/{ruleset}/{kind}.json` (26 files) and `data/cap/random-battles/{ruleset}/{kind}.json` (2 files). Rulesets are named as in the tier files.

| Kind | Rulesets | Shape |
| --- | --- | --- |
| `singles` | `1` to `9`, `gen7letsgo`, `gen8bdsp`, `champions`; CAP `9` | pool |
| `doubles` | `9`, `champions` | pool |
| `little-cup`, `free-for-all` | `9` | pool |
| `roster-ranch-rumble` | `champions` | pool |
| `battle-factory` | `6`, `7`, `8`, `9` | factory |
| `bss-factory` | `7`, `8`, `9` | factory |
| `1v1-factory` | `9`; CAP `8` | factory |
| `draft-factory` | `9` | matchups |

Every file starts with `{asOf, ruleset, kind, unmatched?}`. `asOf` is the date of the last commit that changed its source JSON file. Files are not named by format, because Showdown's formats rotate and several draw from one file. The docs, not the data, name the formats that use each file.

### Moves and Hidden Power

A move in a pool or factory set is a `RandomBattleMove`: a `MoveId`, or `{move: "hidden-power", type: "fire"}`. pkdex has one Hidden Power record and no ID per type, while Showdown writes `hiddenpowerfire`, and one list often holds two types. The object is used only for Hidden Power, in every move list and slot. The sets name it 1,396 times, always with a type: Generations 2 to 7, Let's Go and Brilliant Diamond and Shining Pearl pools, and Generation 6 and 7 factory files. One build rule turns the 16 typed names into the object, not the crosswalk. Matchup moves are plain IDs.

### Pools

`{..., formes: {venusaur: {level?, sets: [RandomBattleSet]}}}`, one shape for all 18 pool files.

| `RandomBattleSet` field | Meaning |
| --- | --- |
| `role?` | Showdown's label as written, such as `Bulky Attacker`. A forme can have two sets with the same role, so it is not a key |
| `movePool?` | moves the generator picks from. Source keys `movepool`, `moves` and `otherMoves` |
| `abilities?` | abilities it picks from |
| `teraTypes?`, `preferredTypes?` | types it picks from, kept apart as in the source |
| `exclusiveMoves?`, `essentialMoves?`, `comboMoves?` | Generation 1 only: at most one of these; these before the pool; all or none of these |
| `flagshipMove?`, `secondaryMove?` | Roster Ranch Rumble only: moves the forme always has |

- Files that list only moves (Generation 1, Let's Go, Brilliant Diamond and Shining Pearl, Rumble) give one set without a `role`.
- A repeated move in Generation 1 makes it likelier. The build keeps repeats, and the docs give no odds.
- Mega, Primal, Gigantamax and Crowned keys stay as written: the entry is about that forme.

```json
"venusaur": { "level": 73, "sets": [{ "movePool": ["body-slam", "razor-leaf", "sleep-powder"],
  "exclusiveMoves": ["hyper-beam", "swords-dance", "swords-dance"] }] }
```

### Factory sets

`{..., pools: [{tier?, monotype?, formes: {klefki: {weight?, megaOnly?, zMoveOnly?, sharedLimit?, sets: [FactorySet]}}}]}`

- Battle Factory has one pool per tier, with Showdown's own string (`Uber`). `Mono` is not a tier, so that pool has `monotype: true` and no `tier`. The other factory files have one pool with neither.
- `weight` is how likely the forme is, relative to the others. Generation 8 BSS calls it `usage`, and the generator uses both the same way.
- `megaOnly` and `zMoveOnly` are Showdown's labels for a forme meant to be a team's Mega Evolution or Z-Move user. The generator skips a `megaOnly` forme once the team has its limit of Megas, and never reads `zMoveOnly`. In Generation 7 BSS some of these formes, such as Blaziken, also have sets with another item, so the label does not describe each set.
- `sharedLimit` is Showdown's `limEevee`, on Eevee, Serperior and Whimsicott in Generation 7 BSS. It is meant to allow one such Pokémon per team. In the current generator the check always skips them (`gen7/teams.ts:1740`), so the field's description says "intended limit".

**`FactorySet`**: `{forme, appearance?, heldItems, abilities, natures, moveSlots, evs, ivs?, teraTypes?, wantsTera?, weight?, gender?, shiny?, friendship?, gigantamax?, level?}`

- `heldItems`, `abilities`, `natures` and `teraTypes` are always lists of alternatives, even with one value. `moveSlots` is a list of slots, each a list of alternatives.
- `null` in `heldItems` means "holds nothing", which can be one alternative among items. A set whose source names no item has `[null]`.
- A stat left out of `evs` is 0, and one left out of `ivs` is 31. A set without `ivs` has 31 in all.
- `forme` is always written, because it can differ from the key: `rotom` holds sets for `rotom-heat` and `rotom-wash`. The key keeps the weight. Read the set's own `forme`.
- `wantsTera` marks a set built around Terastallizing. `friendship` is Showdown's `happiness`.

```json
{ "forme": "jellicent", "heldItems": ["colbur-berry", "heavy-duty-boots", null], "abilities": ["water-absorb", "cursed-body"],
  "natures": ["bold"], "moveSlots": [["recover"], ["hex"], ["will-o-wisp", "toxic"], ["taunt"]],
  "evs": { "hp": 252, "def": 224, "spe": 32 }, "ivs": { "atk": 0 } }
```

### Draft Factory matchups

`{..., matchups: [{teams: [[member, ...], [member, ...]]}]}`: 663 matchups of two teams of six, unpacked. Records add 46 KiB compressed over the strings, and nobody needs Showdown's packed format to read them.

**Member**: `{forme, appearance?, heldItem, ability, moves, nature?, evs?, ivs?, shiny?, teraType, teraCaptain?}`, with the names a trainer's Pokémon uses.

- `teraCaptain: true` comes from the text `Tera Captain` in the nickname slot, as Showdown's generator reads it. A team has none, one or two.
- `heldItem: null` means it holds nothing (10 members).
- No `nature` (20 members) means none is given, which plays as neutral. No `evs` (1 member) means all 0. `ivs` works as in factory sets.
- `palafin-hero` ships as `palafin`, as the generator does, because Hero form exists only in battle. The rule covers any battle-only forme in a matchup, with a report line.
- `gastrodon-east`, `minior-violet` and the two coloured Florges become `forme` plus `appearance`.
- A matchup has no ID. Order follows the source, and positions can change between releases.

### Crosswalk entry

`{"kind": "map", "resource": "showdown-random-battle", "file": "champions/rrr-sets", "row": "taurospaldea", "id": "tauros-paldea-combat"}`

- Evidence: `data/aliases.ts` at `3d04c821` says `taurospaldea` is Tauros-Paldea-Combat. The file also has Kantonian, Blaze and Aqua Tauros, and no Combat.
- It is the first crosswalk entry for a Showdown name. It counts only for that file. The build must add the new resource and the `file` field to `CrosswalkEntrySchema` in `scripts/ids/crosswalk.ts`, which is strict today.
- Names match on the exact ID. A lookup that follows Showdown's aliases is not allowed, because it also accepts nicknames and would hide a wrong name.
- If Showdown corrects the key, the unused entry is a report line.

### Build rules

- **Unknown name.** If the pinned `@pkmn` does not know a name either, the whole set or matchup that holds it is left out, never trimmed. A forme with no set left goes too. `unmatched` lists `{name, kind, forme?}`. Today that is only `mysteria`, a new CAP Pokémon. If `@pkmn` knows the name and pkdex cannot match it, the build fails.
- **The build also fails on** a key, flag or packed field it does not know, two keys that become one forme in one pool, an entry with both `weight` and `usage`, a factory nickname that is not the species name, a matchup nickname that is neither the species name nor `Tera Captain`, a Hidden Power name without a type, a matchup that names Hidden Power, a shipped source file that is gone, and an ordinary file that names a CAP entry.
- **Report lines:** a new role, a new source file.
- `level` and `weight` ship only where the source writes them. The generator's defaults are never filled in.
- The weekly release reads the files from the same commit as the tiers, and `bun run release check` watches them.

### Size

About 580 KiB compressed for all 28 files (4,462 KiB raw), of which the matchups are 234 KiB. Ticket 020 estimated 530 KiB with the matchups packed. [Package size and loading](./014-package-size.md) later split the matchups into an index and numbered parts.

### Not shipped

| Item | Reason |
| --- | --- |
| Hidden Power type on 67 matchup members | Generation 9 has no Hidden Power, no such member has the move, and the generator ignores the value |
| The one nickname in the factory files | repeats the species name, Piloswine |

### Gaps for `docs/limitations.md`

- The files do not reproduce Showdown's teams. Items, EVs, IVs and natures of standard sets, team-building rules, and most levels are decided in code.
- No sets exist for Legends: Arceus or Legends: Z-A, and the sets of invented modes are left out.
- The unused Hidden Power types above.
