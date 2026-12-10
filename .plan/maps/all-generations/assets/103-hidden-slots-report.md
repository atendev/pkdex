# Hidden slots report: Pumpkaboo and Gourgeist sizes, Vivillon Fancy

Branch `wayfinder/hidden-slots`, off `wayfinder/all-generations-master` at `82306d9`. PKHeX (`kwsch/PKHeX`, pinned at `cd20cbed02fb817663cd52ee711418a5d4563a4c`, GPL-3.0-or-later) was fetched into a scratch directory and read as untrusted data. Nothing from it is kept. `hidden-slot-decode-check.py` in this folder reproduces every count below (`python3 -I hidden-slot-decode-check.py <checkout>`); it reads numbers only and copies no PKHeX code. The build reads none of these Generation 6 and 7 wild and gift files (the `pkhexWild` group of `manifests/source-manifest.json` holds the six files it does read), so the check is the only reader and no manifest entry is added.

## Personal tables

| Table | Pumpkaboo (710), Gourgeist (711) | Vivillon (666), Scatterbug, Spewpa |
|---|---|---|
| `personal_xy`, `_ao`, `_sm`, `_uu` | 4 forms. Forms 1 to 3 have rows of their own, all with abilities 53, 119, 15 (H is Insomnia) | form count 20, form index 0: no row of its own for any pattern. H is 132 (Friend Guard) on the species row |

So the table gives the small and large sizes a slot of their own, and gives Fancy only the species' slot.

## What hands out the hidden slot

PKHeX's rule per encounter type, `PKHeX.Core/Legality/Encounters/Templates`:

- `Gen6/EncounterSlot6XY.cs` line 30: only a horde or Friend Safari slot may hold H (Any12H). Every other slot is Any12.
- `Gen6/EncounterSlot6AO.cs` line 36: a horde slot or a slot with a move bonus (DexNav). `Gen7/EncounterSlot7.cs` line 40: an SOS slot.
- `Gen6/EncounterEgg6.cs` line 24 and `Gen7/EncounterEgg7.cs` line 22: an egg is Any12H unless `AbilityBreedLegality.IsHiddenPossible6/7` says no. `Verifiers/Ability/AbilityBreedLegality.cs` lines 51 and 68: `Pumpkaboo => form is not (1 or 2)`, so a small or large egg is Any12.
- `MysteryGifts/WC6.cs` lines 455 to 461 and `WC7.cs` lines 504 to 510: ability type 0 OnlyFirst, 1 OnlySecond, 2 OnlyHidden, 3 Any12, anything else Any12H.

## Pumpkaboo and Gourgeist, small and large

| Game | Wild file | Friend Safari | Gifts | Eggs |
|---|---|---|---|---|
| X, Y | `encounter_x.pkl`, `encounter_y.pkl` (92 areas, 4183 slots each, identical): Pumpkaboo form 0 has 3 slots, form 1 has 2, form 2 has 1, form 3 has 1. All are type 0 (standard) at location 78, levels 34 to 36. No horde (type 7, 600 slots) slot. No Gourgeist slot | `EncounterArea6XY.cs`: 192 listed species, Pumpkaboo (710) once, Gourgeist none. Lines 68 to 72 give every listed species form 0, and the Friend Safari list is the only place a slot could hold it | see below | Any12 for forms 1 and 2 |
| Omega Ruby, Alpha Sapphire | `encounter_or.pkl`, `encounter_as.pkl` (273 areas, 6501 slots each, types 0, 6, 7): no species 710 or 711 | none in the games | see below | Any12 |
| Sun, Moon | `encounter_sn.pkl` (1226 slots), `encounter_mn.pkl` (1230): no 710 or 711, SOS slots included | none | `wc7.pkl` and `wc7full.pkl`: 136 and 801 gifts, none of 710 or 711 | Any12 |
| Ultra Sun, Ultra Moon | `encounter_us.pkl` (1576), `encounter_um.pkl` (1578): none | none | same | Any12 |

Generation 6 gifts: `wc6.pkl` (416 gifts) holds 11 Pumpkaboo gifts, all form 3 (Super) with ability type 4 (Any12H), and `wc6full.pkl` (422 gifts) holds none. No Gourgeist gift. This also fits `@pkmn`, which gives the Super size H and the small and large sizes none.

The Generation 6 and 7 static and trade data (`Legality/Encounters/Data/Gen6`, `Gen7`) holds no Pumpkaboo or Gourgeist entry.

Conclusion for the four groups, per forme: **(b), not obtainable with the slot.**

- Small and large Pumpkaboo: no source hands out the slot. Rests on PKHeX alone. PokeAPI's encounter rows (live GraphQL, 30 rows for species 664, 665, 666, 710, 711 in the eight games) agree on where Pumpkaboo appears (X and Y only: average 4 rows, small 2, large 1, super 1 each version) and hold no ability.
- Small and large Gourgeist: no encounter, gift or egg of its own, so it can only come from evolving a Pumpkaboo of the same size. That step is an inference and not a PKHeX citation, and each entry says so.
- Caveat: the Friend Safari modelling (form 0 only) is PKHeX's data and there is no second source.

## Vivillon Fancy

- `Legality/Restrictions/Locale/Vivillon3DS.cs` lines 11 and 12: `MaxWildFormID = 17`, `FancyFormID = 18`.
- `Legality/Verifiers/FormVerifier.cs` lines 98 to 105: a pattern above 17 (Fancy 18, Poké Ball 19) is valid only where the encounter is a mystery gift (a non-random form), and invalid otherwise.
- `Legality/Tables/FormInfo.cs` lines 411 and 412: Scatterbug and Spewpa stop at pattern 17. `EncounterArea6XY.cs` lines 79 and 80: the Friend Safari Vivillon takes a region pattern (`Vivillon3DS.GetPattern`, patterns 0 to 17).
- Generation 6 gifts: `wc6.pkl` holds 12 Vivillon form 18 gifts and 9 form 19 gifts, all ability type 3 (Any12). `wc6full.pkl` holds 2 more form 19 gifts, also type 3. **Correction to ticket 102:** that ticket said no form 18 gift exists because only `wc6full.pkl` was read. The 12 are in `wc6.pkl`.
- Generation 7: no Vivillon gift in either database, no Vivillon, Scatterbug or Spewpa slot in the four wild files, and one static Scatterbug (`Data/Gen7/Encounters7USUM.cs` line 63). A Fancy Vivillon in a Generation 7 game can only be a Generation 6 gift.

Conclusion for the four groups: **(b), no Fancy Vivillon with the slot.** It rests on PKHeX alone (no other allowed source speaks to the pattern).

Other Vivillon patterns (0 to 17) are appearances of `vivillon`, which keeps the species' slot. The X and Y Friend Safari slot (`EncounterArea6XY.cs` line 80) is Any12H, so the slot is obtainable there for them. Poké Ball is an appearance of `vivillon` too (`scripts/build/species.ts` line 143), so it shows the species' slot, though its 11 gifts are all Any12. This is a modelling choice of the build and is not changed here.

## Changes

- `exceptions/unreleased-hidden.json`: 20 entries (5 formes by 4 groups), each citing PKHeX `cd20cbe`, the files and lines, `@pkmn` 0.11.2, ADR 0005. The Gourgeist entries say the conclusion is an inference, and the Fancy entries say it rests on PKHeX alone.
- `exceptions/history-conflicts.json`: the eight reasons for the small and large Pumpkaboo and Gourgeist in `omega-ruby-alpha-sapphire` and `ultra-sun-ultra-moon` now read "pkhex wins", as the Tapu entries do. The `x-y` and `sun-moon` entries were already right.
- `tests/history/formeOverlays.test.ts`: the committed-file test now lists the 28 keys (4 Tapus by 2 groups, 5 formes by 4 groups), checks the PKHeX citations and the inference and PKHeX-alone wording, and checks `hiddenIsUnreleased` for the new keys. `tests/golden/history-facts.json`: four facts.
- `docs/limitations.md`, `CHANGELOG.md` (Unreleased), `spec.md` rule 6 (lists the new formes; the line that said the Tapus ship no hidden slot is corrected).
- Ticket 102's report open items are amended.

## Open items

- None for these formes. The `manifests/build-manifest.json` hashes of the affected species and forme files wait for the next full build, as in ticket 102.
