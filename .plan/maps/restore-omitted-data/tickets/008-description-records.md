---
type: grilling
blocked_by: [001-descriptions-sources]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T20:46:33Z
---

# How descriptions ship

## Question

One description per entity or one per version group, under which field, and what happens to the Master Ball redaction and the other effect prose?

From research: Shipping the Master Ball text breaks `tests/gate/pipeline.test.ts`. 11 `@pkmn` item strings already ship as exact copies of game text.

## Done when

- [x] Field shape and game coverage chosen
- [x] Redaction rule and risk note settled, replacing ADR 0007's scope

## Answer

Decided by the owner on 2026-12-27. The build changes the package; this ticket only settles it. Recorded in [ADR 0008](../../../../docs/adr/0008-game-text-ships-for-moves-abilities-items.md), with the options weighed in the [decision report](../assets/008-description-records-report.md).

### Field

- Moves (Shadow moves included), abilities and items get an optional `flavorText`: a list of `{ text, versionGroups }`. Each different text appears once, with every version group that uses it. A version group is in at most one row. Rows and their groups are in release order, oldest first.
- Two texts are the same when they match exactly after line breaks are removed the way `scripts/build/species.ts` does it.
- A record with no text leaves the field out. The field holds its own version groups, so it takes no `history` overlay. It is on the full record, not in the lists.
- Species keep `flavorText` as `{ game, text }`, because paired games differ there.
- `effect` and `shortEffect` stay what they are: upstream summaries, not game text. The `@pkmn` strings that match the games' wording (11 items and 2 move `shortDesc`, by research 001) keep shipping.

### Coverage

- Every version group a source has text for. PokeAPI comes first. Bulbapedia's copy of the game text fills a version group only where PokeAPI has none; its own writing stays out.
- Bulbapedia gives ability text per generation. It fills each version group of that generation where the ability is present and PokeAPI has no text. `docs/limitations.md` says so.
- Bulbapedia never fills a DLC group (one with `expansionOf`) whose base game has text from either source. The view reads the base game's text there.
- The typed Z-moves have two PokeAPI rows each. The crosswalk already joins them, and the `--physical` row, its `primary`, gives the text. The `--special` row is dropped; for most groups it holds only "Dummy Data".
- Text for a version group where the record is not listed as present stays on the record and does not change presence. Ability text for Let's Go is dropped, because that game has no abilities.
- Dropped as broken: placeholders (`N/A`, dashes, "Dummy Data"), "This move can't be used" rows, and rows with a `[VAR]` or a missing name.
- Left empty and listed in `docs/limitations.md`: the five Torque moves, the 300 Dynamax Crystals, the 129 machines without their own text, the other 11 items, and Generation 1. The page also lists, per version group, how many present records have no text, such as the 43 Champions moves, with what was checked. The Champions item count is marked as doubtful, because research 001 suspects its presence list. No text is built from a template or copied from a machine's move.

### Views

- A view keeps the row that names its version group. As species do today, it returns an empty list when the record has text for other games only.
- A DLC view with no text of its own uses the text of its base game (`expansionOf`). This applies to species too, whose DLC views return an empty list today. The stored rows name only the groups the source names, apart from Bulbapedia's per-generation ability text.

### Redaction and risk

- The two Master Ball entries go, so its `effect` and `shortEffect` ship again. `exceptions/text-redactions.json` stays, empty.
- The rule changes: matching the games' wording is no longer a reason to redact. An entry is added only when a rights holder names the text. The list can also name `flavorText`, for species too, and removes that whole field from the record.
- In `tests/gate/pipeline.test.ts`, the check that no built file holds the Master Ball sentence goes. A test with a made-up entry shows that a redaction removes the field it names, `flavorText` included, and that a stale entry still fails.
- Risk accepted: the text is Nintendo's and The Pokémon Company's, no licence covers it, and an npm takedown can remove whole versions, code included. `NOTICE` and the README say this for all four kinds and keep the takedown route. The text stays in the main package.

### Build must also change

`CONTEXT.md` ("Game text", "Upstream prose", "Text redaction"), the redaction rows in `CONTRIBUTING.md` and `docs/limitations.md`, `NOTICE`, the README, and the TSDoc on `effect`, `shortEffect` and `expansionOf` in `src/records.ts`.

### Excluded

Latest text only (loses older wording), one row per version group (repeats text: 279 kB against 175 kB gzip, PokeAPI text alone), the name `description`, removing the redaction tool, and a separate text package.
