# Restore omitted data

## Destination

A settled list of what pkdex adds: every piece of data it left out, each with its source, licence, shape and size, or a cited reason it cannot be had. Building it is a second map.

## Notes

- The owner asked on 2026-12-27 for everything that was left out. Auto mode made many of those decisions, so an old ticket is evidence, not a limit.
- Scope: everything, including gaps no source covers today. "Already ships, or can be worked out from what ships" is not a gap.
- Sources with no licence, or that forbid copying, stay out. This covers Fortelle. Serebii, Almar's and pret were approved earlier and already ship; see [ticket 016](./tickets/016-approved-no-licence-sources.md).
- Official game text and phrases are Nintendo's and The Pokémon Company's, so they may be read from Bulbapedia. Bulbapedia's own writing stays out.
- A gap no allowed source fills stays empty and is listed in `docs/limitations.md` with what was checked. No estimates.
- Simulator data ships as plain values only, never code.
- English only.
- Start from [assets/inventory.md](./assets/inventory.md). It is a subagent's sweep, so check a line before relying on it.
- Skills: `grilling` and `domain-modeling` for grilling tickets. Terms go in `CONTEXT.md`. "Adding a field" in `CONTRIBUTING.md` says what a new field costs.

## Decisions so far

- [Where the descriptions come from](./tickets/001-descriptions-sources.md): PokeAPI has text for most entries; one text per entity adds about 82 kB compressed.
- [Species, forme, item and nature facts we drop](./tickets/002-species-item-facts.md): New: habitat, contest and berry data, fling power, Conquest and some flags; several other items repeat what ships.
- [Older-game and transfer moves](./tickets/003-learnset-sources.md): Transfer adds the most moves; PKHeX, already approved, gives Z-A Alpha and Pokewalker moves.
- [Simulator and competitive values](./tickets/004-simulator-values.md): Tiers, formats, ratings, CAP and Custom entries and some flags are plain data; legality checks and power formulas are code.
- [What the unread game files hold](./tickets/005-unread-game-files.md): Grand Underground slots have no rates; static, gift and trade tables are C# source.
- [Sources for missing places, encounters and prices](./tickets/006-place-item-gap-sources.md): Bulbapedia has Paldea and Hisui level ranges and DLC prices; no rates found for Arceus or Grand Underground.
- [Sources for missing stats and battle values](./tickets/007-creature-battle-gap-sources.md): PKHeX and newer Showdown fill some battle values; no source for Champions catch rate, friendship or evolution.

## Not yet specified

- How the restored data is released: one version or several, and in what order it is built.
- How `NOTICE`, `LICENSE-DATA` and `docs/limitations.md` read once far more game text ships.

## Out of scope

- Non-English names and text. The owner chose English only.
- A separate sprite package, and sprite files inside `pkdex`. Records keep their picture links.
- Simulator code and handler functions.
- Data that repeats what already ships, such as item `num`.
- Guessed or inherited values.
