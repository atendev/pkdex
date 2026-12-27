# Triage of the 157 history conflicts

Probe: `bun run build --offline --only history > probe.log`. It exits 0, and findings are JSON in that stdout. 157 conflicts, 88 distinct (entity, field, values). Type chart and forme types: 0 conflicts, and that is real (2,677 type and 55,149 forme field comparisons ran).

## Comparison bugs to fix

| # | Bug | Fix |
|---|---|---|
| 1 | `pastStats` (`pokeapiRows.ts`): in Gen 1 a later `special-defense` row overwrites the `special` row (Alakazam, Exeggutor, Pikachu, Victreebel spd; Wigglytuff spa) | Apply the `special` row last at generation 1 |
| 2 | PokeAPI writes `power` 0 on status moves (17 SV moves, Me First before BW) and `accuracy` 0 (Burning Bulwark, Dragon Cheer, Tachyon Cutter); `power` 1 for no fixed number (Comeuppance, Ruination, Hidden Power before XY) | In `pokeapiMove`: power 0 or 1 reads as `null`, accuracy 0 as `'always'` |
| 3 | Max moves: PokeAPI holds placeholder power 10 or 100 | Do not compare or apply PokeAPI power where the move is Max or a generic Z placeholder (`hasPower` rule) |
| 4 | Gen 1 `@pkmn` `basePower` 1 on Counter, Dragon Rage, Night Shade, Psywave, Seismic Toss, Sonic Boom, Super Fang (the only non-Z, non-Max `basePower` 1 in any generation) | Simulator-devices rows, new field `move.power`, holds 1, ships none; a `basePower` 1 with no row fails |
| 5 | `@pkmn` lists later-generation abilities in slot 1 of older species (90 rows, Gen 3, e.g. Absol Super Luck) | `loadBase` or `compare.ts` drops a slot whose ability is `Future` or newer than the generation |
| 6 | Ability slots are compared only where both sides have a value (`defined` + `Object.entries(base)`), so a slot one side lacks is never compared | Decide: compare slot presence from Gen 3 (slot 1) and Gen 5 (H). After fix 5, what PokeAPI has and `@pkmn` lacks is: 84 H rows (unreleased hidden abilities Milotic, Koffing, Weezing, Tapus; Darmanitan Zen H Zen Mode; Pumpkaboo/Gourgeist size H; totem and cosplay/cap Pikachu H) and 18 totem slot 1 rows. Milotic Gen 5 printed `H` from `loadBase(5)` yet the SLOT line showed the base lacking it: check that first (`unreleasedHidden` is false there) |
| 7 | `???` never reaches `compare.ts` (no `unknown` record yet, `Dex` has no `???`), so device row `unknown-type-chart` is stale | `@pkmn/data` `new Generations(Dex).get(2..4).types.get('???')` holds `damageTaken: {}`. Pass it through `devices.damageTaken` over the group's attacking types and write `values.type.unknown[vg]` (neutral; `???` is never an attacking key, spec 9.1) |

## Real differences for `exceptions/history-conflicts.json` (`@pkmn` wins)

- Power: Glacial Lance SwSh 130/120, Grassy Glide 70/55, Wicked Blow 80/75 (reason must say Showdown alone); Luster Purge 70/95 at FRLG, HGSS, B2W2, ORAS, USUM, SwSh; Punishment HGSS none/60.
- PP: Shore Up USUM and SwSh 10/5; Struggle Yellow 10/1; Take Heart SV 15/10.
- Accuracy (`@pkmn`/PokeAPI): Bide, Foresight, Lock-On (Crystal, FRLG) 100/always; Mimic (Yellow, Crystal) 100/always; Memento (FRLG) always/100; Nature Power (FRLG) 95/always; Nightmare (Crystal, FRLG) always/100; Odor Sleuth (FRLG) 100/always; Pain Split (Crystal) 100/always; Struggle (Yellow, Crystal, FRLG) 100/always.
- Abilities slot 0: Darmanitan Zen (B2W2 to SV) and Galar Zen (SwSh, SV) Zen Mode vs PokeAPI slot 1; 6 cosplay Pikachu (ORAS to SV) Lightning Rod vs Static; Gumshoos, Kommo-o, Marowak-Alola, Raticate-Alola, Ribombee, Togedemaru totems (USUM, SwSh, SV).
- Egg groups SV: Toedscool, Toedscruel `field` vs `grass`.

Spec's known entries that no longer conflict at this snapshot, so writing them would be stale: PP of Recover, Soft-Boiled, Rest, Milk Drink, Slack Off, Roost (PokeAPI now has SV rows), Mind Reader PP, Cryogonal Gen 5 and 6 stats. Shore Up still conflicts, but in Gens 7 and 8.

## Other gaps seen

- `history` step returns `built.values` only; the granularity record is dropped. Return it too.
- Species `eggGroups` is compared but never resolved per group into `values.species`.
