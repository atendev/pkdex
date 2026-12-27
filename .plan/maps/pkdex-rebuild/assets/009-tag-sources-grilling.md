# 009 Tag sources: grilling log

## Facts (measured 2026-12-01)

Scripts: [009-tag-sources-scripts/](./009-tag-sources-scripts/). @pkmn/dex 0.10.11 Gen 9, PokeAPI GraphQL `v1beta2`.

- **@pkmn species tags.** Five values, set only on base entries and inherited unchanged by every forme: `Sub-Legendary` 44, `Restricted Legendary` 27, `Mythical` 23, `Ultra Beast` 11, `Paradox` 16 (base species counts).
- **PokeAPI species flags.** `is_legendary` 71, `is_mythical` 23, `is_baby` 19. The 71 legendaries are exactly @pkmn Sub-Legendary ∪ Restricted Legendary, and the 23 mythicals match @pkmn Mythical. The Loyal Three are legendary in both sources.
- **Baby.** PokeAPI `is_baby` lists the 19 real babies. The current heuristic adds Nidorina and Nidoqueen.
- **Paradox.** @pkmn tags 16 and misses Gouging Fire, Raging Bolt, Iron Boulder and Iron Crown. @pkmn/dex 0.11.0 (latest) still has 16 `"Paradox"` strings, so the gap is upstream. PokeAPI has no flag. Its English genus "Paradox Pokémon" covers 22 species: the 20 Paradox species plus Koraidon and Miraidon.
- **No source flag** exists for starter, pseudo-legendary or Ultra Beast in PokeAPI. @pkmn has Ultra Beast only.
- **Forme-derived tags** in the current build (mega, gmax, primal, origin, totem, regional, cosmetic, battle-only, other-form) duplicate forme fields the domain model already settled: `kind`, `region`, `revertsTo`, appearances. Substring rules tag Meganium, Yanmega and Mr. Mime-Galar as `mega`.
- **Move flags.** 951 non-CAP moves carry 38 @pkmn flag names, such as `protect` 686 (blocked by Protect), `mirror` 679, `metronome` 694, `contact` 277, `sound` 33, `punch` 24, `slicing` 26, `bite` 10, `bullet` 26, `wind` 17, `pulse` 7, `dance` 12, `reflectable` 89, `bypasssub` 79. Field inventory already ships them raw as move `flags`. `isZ` 35, `isMax` 52.
- **Ability flags.** 316 abilities, 8 @pkmn flag names: `breakable` 82, `failroleplay`, `noreceiver`, `noentrain`, `notrace`, `failskillswap`, `cantsuppress` 16, `notransform`. `suppressWeather` is a separate property (Air Lock, Cloud Nine). Field inventory ships raw ability `flags`.
- **Current ability tags** come from regexes over effect text, with false positives and negatives (review F-19, F-20). Move `signature` and ability `stat-copy` are declared and never produced.
- **Items.** 25 declared item tags never appear because the PokeAPI half never runs (F-07). Items belong to Item data scope (018).
- **Client API.** Filters run on index fields only. Array fields take `{all: [...]}`, any-of arrays and `{not}`. A field is filterable only if it is in the index.

## Round 1 questions (main thread)

**Q1. Tag policy.** Where may a tag come from?
- A. A source flag only. Tags with no flag are dropped.
- B. A source flag, or a checked-in curated table keyed by entity ID (reason and date per entry, unknown IDs fail the build, an entry the source now covers is reported as stale). No heuristics over text, names, stats or chains.
- C. Keep heuristics where no source exists, documented as heuristic.
- Recommendation: B. The review's errors all come from heuristics, and a closed table is reviewable. A tag a table can't define exactly is dropped.

**Q2. Which entities carry tags, and in what shape?**
- A. A `tags` array of closed values on species, moves and abilities (items per 018).
- B. Species only get `tags`. Moves and abilities use their raw @pkmn `flags` (already in field inventory) and get no `tags` field.
- C. Typed fields instead of tags (`legendaryClass`, `isBaby` booleans).
- Recommendation: B. Move and ability flags are already shipped raw with @pkmn's meanings, and renaming them into tags repeats the `protect` confusion (F-31). Species classes are a small closed set that filters well as an array with `{all}`/`{not}`.

**Q3. Forme-derived tags** (mega, gmax, primal, origin, totem, regional, cosmetic, battle-only, other-form).
- A. Drop them. `kind`, `region`, `revertsTo` and appearances already hold the facts, and the client filters on those index fields.
- B. Keep them as tags computed from those fields.
- Recommendation: A. Two encodings of one fact drift, and substring rules caused the Meganium bug.

**Q4. Legendary and mythical.**
- A. `legendary` and `mythical` from PokeAPI `is_legendary`/`is_mythical` (game data per the source policy), with a report-only cross-check against @pkmn Sub-Legendary ∪ Restricted Legendary and Mythical.
- B. Same, but split `legendary` into `sub-legendary` and `restricted-legendary` from @pkmn.
- C. @pkmn as the source.
- Recommendation: A. The sources agree today (71 and 23). "Restricted" is a format-legality notion, and format legality is out of scope. The Loyal Three are `legendary` because both sources say so.

**Q5. Paradox and Ultra Beast.**
- A. @pkmn `Paradox` and `Ultra Beast`, plus a curated additions table for Paradox with 4 entries (Gouging Fire, Raging Bolt, Iron Boulder, Iron Crown). Koraidon and Miraidon stay `legendary` only. A report-only cross-check against PokeAPI's English genus flags differences.
- B. Paradox from PokeAPI genus "Paradox Pokémon" (22, includes Koraidon/Miraidon).
- C. A curated table for all 20 Paradox species.
- Recommendation: A. It inherits upstream fixes, and the stale check removes entries once @pkmn adds the tags. Genus is display text, not a flag.

**Q6. Baby.**
- A. PokeAPI `is_baby` (19).
- B. Drop.
- Recommendation: A. A real source flag that fixes the Nidorina/Nidoqueen error.

**Q7. Starter.**
- A. Curated table of the 27 first-partner root species (3 per generation, Gen 1 to 9), with the tag applied to every species in each root's evolution chain (81 species). Partner Pikachu and Eevee are not included.
- B. Tag only the 27 offered species.
- C. Drop.
- Recommendation: A. "First partner" is an official game concept with a closed list. The common usage covers the whole line, and chain expansion is exact once the evolution model exists.

**Q8. Pseudo-legendary.**
- A. Drop. It is a fan term with no source and no in-game meaning. A consumer can compute it from chain, BST and growth rate.
- B. Curated table of the 10 lines (30 species).
- Recommendation: A, since the policy needs a definable tag and no source defines this one.

**Q9. Move special classes** (the old `z-move`, `max-move`, `signature` tags).
- A. Drop `signature` (no source). Z and Max moves are identified by stored fields: Z-moves carry `zCrystal`, G-Max moves carry `gmaxForme`, and generic Max moves need one marker. Add `gimmick?: "z" | "max"` from @pkmn `isZ`/`isMax`, in the moves index.
- B. Keep a move `tags` array with only `z-move` and `max-move`.
- Recommendation: A, one typed field instead of a one-purpose tag array.

**Q10. Validation and exposure.**
- A. Each entity type's tag vocabulary is a closed union in the declarations, each value with a one-line definition and its source in the spec. The validator fails on an undeclared tag and on a declared tag that no record carries. Species `tags`, move `flags` and ability `flags` go in their indexes.
- B. Ship the vocabulary as a data-tree closed set instead of a type union.
- Recommendation: A. The "declared but never produced" check catches the 25 dead item tags class of bug. Adding a tag changes the declaration report, which the release policy already versions.

**Q11. Items.** Item tags are Item data scope's call. Assume 018 applies the Q1 policy to item tags.
- A. State the assumption and leave item tags to 018.
- B. Decide item tags here.
- Recommendation: A, per the map.

## Round 1 answers (grilling subagent, Sonnet)

- Q1: B, amended. Each table entry also cites its evidence, and a table may name roots that expand along the stored evolution model (structural derivation from settled fields is not a heuristic).
- Q2: B. Species-only `tags`; moves and abilities keep raw `flags`.
- Q3: A, drop. Each dropped tag needs a filterable index field (check `kind`, `region`).
- Q4: A. Add a validator invariant that no species is both `legendary` and `mythical`.
- Q5: A, plus a report-only Ultra Beast cross-check against PokeAPI genus. The Paradox genus cross-check needs a documented exclusion for Koraidon and Miraidon.
- Q6: A.
- Q7: A as "member of a first-partner line": 27 roots in a table, chain membership derived from the evolution model.
- Q8: A, drop.
- Q9: A. `gimmick` is canonical; `zCrystal` and `gmaxForme` are detail fields. G-Max moves are `max` (`isMax` covers them).
- Q10: A, plus a reasoned allowlist for a declared tag that is legitimately empty.
- Q11: A. Hand the 25 dead item tags to 018 as a known-bug list.
- NEW1: hard invariants: not both legendary and mythical, baby excludes legendary/mythical, never both ultra-beast and paradox.
- NEW2: tags live on species only, formes expose none.
- NEW3: renaming a tag value is breaking. Vocabulary is lowercase kebab, mapped once from @pkmn strings.
- NEW4: table provenance goes in the build report, not on records.
- NEW5: confirm `kind` and `region` are formes index fields.

## Fact checks after round 1

- PokeAPI English genus of the 11 Ultra Beasts is per-species ("Parasite Pokémon", "Swollen Pokémon" ...), never "Ultra Beast". No PokeAPI signal exists for Ultra Beast.
- No PokeAPI species has both `is_legendary` and `is_mythical`, and no baby is legendary or mythical.
- `isMax` is 52: 18 typed Max moves, Max Guard and 33 G-Max moves. Every Z-move's `isZ` names its crystal.
- The client API's formes index minimum is species, kind, battleOnly, types, abilities, availability. It has no `region`.

## Round 2 questions (main thread)

**R2-1. Ultra Beast cross-check.** PokeAPI has no signal. A: no cross-check; @pkmn is the only source and the set has been closed since Gen 7. B: a curated 11-entry check table. Recommendation: A.

**R2-2. Empty declared tag.** A: no new allowlist; a declared tag that is legitimately empty takes an entry in the pipeline's existing exceptions file (entity type `tag`). B: a separate allowlist. Recommendation: A, one exceptions mechanism.

**R2-3. Formes index `region`.** A: add `region` to the formes index with the filter use "list regional formes", replacing the dropped `regional` tag. B: leave it out; consumers filter by `kind: regional`, which misses regional formes of another kind (Darmanitan-Galar-Zen). Recommendation: A.

**R2-4. Invariant severity.** The three NEW1 invariants: A: `error` (blocks the write). B: report-only. Recommendation: A. They hold today, and a violation means a source changed in a way a human must look at.

**R2-5. Forme filtering by species tag.** A: two steps: `species.list({tags: {all: ['legendary']}})`, then `formes.list({species: [...ids]})`. No forme tags and no denormalized copy. B: copy species tags into the formes index. Recommendation: A, since a copy is a second encoding.

**R2-6. Table evidence.** What may a table entry cite? A: an official source (game text, official site) or a measured source field (PokeAPI genus), with the date checked. B: any URL. Recommendation: A. Bulbapedia is dropped as a source, so it can't be cited as the authority.

## Round 2 answers (grilling subagent)

- R2-1: A. No Ultra Beast cross-check, since PokeAPI has no signal. The validator still pins the count at 11.
- R2-2: A. The exceptions file (entity type `tag`) with a reason per entry.
- R2-3: A. Add `region` to the formes index. That closes NEW5.
- R2-4: A. The invariants are errors, and an exceptions entry is the escape hatch.
- R2-5: A. Two steps. The client API docs show the recipe.
- R2-6: A. An official source or a measured source field, with the date checked.
- Open: Q7 needs the Q1 amendment (table plus expansion along the evolution model), which the main thread accepts. Nothing else is open, and no round 3 is needed.

## Starter table (measured after audit round 1)

[starter-lines.mjs](./009-tag-sources-scripts/starter-lines.mjs) resolves the 27 roots in PokeAPI and collects their evolution chains: 27 of 27 found, 81 chain members.

Roots: bulbasaur charmander squirtle, chikorita cyndaquil totodile, treecko torchic mudkip, turtwig chimchar piplup, snivy tepig oshawott, chespin fennekin froakie, rowlet litten popplio, grookey scorbunny sobble, sprigatito fuecoco quaxly.

Evidence for each entry: the species is one of the three offered as the first partner at the start of its generation's first core games (game text). Each table entry records that citation and the date checked, 2026-12-01.
