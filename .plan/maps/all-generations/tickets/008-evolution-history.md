---
type: grilling
blocked_by: [003-history-key-and-vocabulary]
claimed_by: wfm-all-generations-master-1796244066
assets: [../assets/008-evolution-history-report.md]
---

# Decide how evolutions work per game

## Question

The old spec gives evolutions no overlays. Most evolution rows have no Gen 9 version-group tag, and a tag does not say when a method stopped working. How does a lookup answer "how does this evolve in this game", and what is inferred, curated or left as a gap?

## Answer

Decided in auto mode over three grilling rounds. The main thread wrote the questions, a grilling subagent on `sonnet` answered them, and a council audit checked the result. Facts come from the 549 shipped evolutions (653 methods) and the cached PokeAPI rows. The full record is in [the decision report](../assets/008-evolution-history-report.md).

### What a tag means

A method's version-group tag names the game where PokeAPI recorded it, usually the game that introduced it. It does not list every game where the method works. 643 of 653 methods carry one tag. Bulbasaur to Ivysaur is tagged `red-blue` only, and yellow, crystal, emerald, platinum, HGSS, B2W2 and FRLG have no tags at all.

- **Rename `versionGroups` to `recordedIn`.** The meaning is unchanged from the rebuild map. The new name keeps clients from reading it as "valid in".
- **Rename `current` to `isDefault`.** It is PokeAPI's `is_default` row and names no game. This supersedes the rebuild ticket [Evolution model](../../pkdex-rebuild/tickets/008-evolution-model.md) where it said `current` marks the Gen 9 snapshot method. Default methods include Runerigus at Dusty Bowl, 12 region rows such as Pikachu to Alolan Raichu, Wyrdeer's agile-style move, and Sirfetch'd, which is not in Scarlet and Violet. The rebuild checks that use it stay: every evolution has a default method, and the default edges are cross-checked against `@pkmn` `prevo`.

### The per-group view

A lookup for version group G is derived from the chain file. No overlay or per-group file is stored. [Choose the storage layout for history](./010-storage-and-schema-version.md) places the one new stored field, and [Prototype asking the client about a game](./011-client-api-for-games.md) chooses the call shape.

**Edge status in G** is `present`, `absent` or `unknown`, decided in this order:
1. The group's `evolution` mechanic. `not-in-sources` makes every edge `unknown`, and `absent` makes every edge `absent`.
2. Forme presence ([Model what exists in each game](./005-presence-per-game.md)). If either end is absent, the edge is `absent`. Otherwise, if either end is `unknown`, the edge is `unknown`.
3. Mod pruning. If a mod for G drops the edge through `evos` or `prevo` (Let's Go, BDSP, Legends: Arceus), the edge is `absent`. This is the one new stored field: a per-edge list of groups where a source says the edge does not exist.

**Each method in G** carries `recorded: boolean`, true when `recordedIn` includes G. False means no source speaks. It never means the method fails. An edge can be `present` in G with every method `recorded: false`, as Bulbasaur to Ivysaur is in yellow: the lookup then says the evolution exists there and no source says how. There is no separate Scarlet and Violet claim: a method is recorded there only when tagged `scarlet-violet` (53 methods).

**Mechanic.** `evolution` joins the six keys of 006's mechanics record, with `present | absent | not-in-sources`. Every main-series group is `present`, cited by a build check that `Dex.forGen(n)` has species with a `prevo`. That check fails if a generation loses its evolving species. Side games follow 006's rule 5: Let's Go, BDSP, Legends: Arceus, Z-A, Mega Dimension, Colosseum and XD take their generation's `present`. Champions is a battle-only game known to lack evolution, and no allowed source shows it, so it is `not-in-sources` and the row's `reason` says so. This is the same case as Let's Go held items in 006's rule 5. The evidence on record is that no PokeAPI evolution row is tagged Champions and the Champions mod carries no `evos` or `prevo` data. The mechanic says only that the game has evolution. Whether an edge exists comes from steps 2 and 3.

### Checks

- **Mod pruning against recorded rows.** If a mod drops an edge for G but a PokeAPI method on it is recorded in G, the build fails until `exceptions/history-conflicts.json` excuses it (ticket 004's rule).
- **References of recorded methods.** A method recorded in G whose item, move or ability is `absent` in G fails the build until excused. A reference that is `unknown` in G passes.
- **Source errors.** `exceptions/evolution-source-errors.json` lists PokeAPI evolution rows known to be wrong. Each entry is keyed by the exact row (edge, event, conditions, version group), with a reason and an upstream issue link. A listed row is removed and never replaced. This narrows the rebuild rule "Every PokeAPI row ships" in [Evolution model](../../pkdex-rebuild/tickets/008-evolution-model.md): every row ships except those this file lists. It is a new kind of exception, not ticket 004's conflict excuse, which keeps both values. The build fails if a listed row no longer exists upstream. The first entry is the Feebas to Milotic trade tagged BDSP: its raw `held_item_id` 537 is Meteorite, where the black-white row has Prism Scale (580). After the drop, the Prism Scale trade reads `recorded: false` in BDSP. File the error with PokeAPI.
- [Decide validation and release checks for history](./012-validation-and-release-checks.md) adds regression cases: Feebas in ORAS (both methods, only beauty recorded), Feebas in BDSP (row dropped), Leafeon in Sword and Shield, Alolan Raichu (default, no Scarlet and Violet claim) and Champions (every edge `unknown`).

### Gaps

The gap row "Full list of evolutions that work per game" now covers every version group, Scarlet and Violet included, because a tag records one game, not every game. The Colosseum and XD "Evolution list" row stays. Mod edge pruning exists only for Let's Go, BDSP and Legends: Arceus, so in other groups an edge between two present formes shows as present.

### Ruled out

- A full inferred method list per group. "A group's own rows are its complete list" holds for Legends: Arceus, Leafeon before Sword and Shield, Crabrawler in Sun and Moon and Sylveon in X and Y. It fails for Feebas in ORAS, where the black-white Prism Scale trade also works. "Works from its first tag onward" needs a group order, which ticket 003 rules out, and it is wrong for Leafeon's moss rock.
- A curated per-group method table. It breaks the gap rule.
- A Scarlet and Violet label from `isDefault`, or from `@pkmn` Gen 9 evolution fields. Those fields are stale: Sylveon cites affection, Probopass a magnetic field, Overqwil the strong style.
- Generation overlays on evolutions, and per-group evolution files.
- Hard-coding Champions as having no evolutions.

Timing: wall 10m, active 9m, user 1m, wait 0s, blocked 0s | grill 5m, implement 34s, audit 1m (2 rounds), record 1m | tools 59 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 141k | cost $2.99 opus-5-5 + $0.14 sonnet-5-5 + $0.01 haiku-5-5
