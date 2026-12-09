# Decision report: Scope BDSP abilities by their carriers

Ticket 094, a `task` built from [Decide ability presence where the forme roster is narrower than the ability table](../tickets/091-narrow-roster-ability-presence.md), after [Read BDSP formes presence from the mod's learnsets](../tickets/092-bdsp-formes-presence.md).

## Decisions

1. **One carrier-scope helper for two groups.**
   - Question: how to replace `createScope`'s Champions branch.
   - Options: copy the branch for BDSP; or one helper parameterized by group.
   - Choice: `createCarrierScope(group, formes, abilityRows)` in `scripts/presence/sources.ts`, built once per group in `CARRIER_GROUPS` (`champions`, `brilliant-diamond-shining-pearl`). It reads the group's own mod dex through `buildModDex` and the group's own `Abilities` rows. Made by the implementer, as ticket 091 decided.
2. **Test fixture shape.**
   - `ScopeContext.abilityRows` changes from one flat table to a table per carrier group, so a test can override one group's rows. The Champions tests moved to `{ champions: ... }`. Made by the implementer.
3. **BDSP abilities coverage cell is `partial`.**
   - `tables/presence-coverage.json` gives the BDSP abilities cell the scope text of the Champions cell, naming BDSP, and a reason that says an uncarried ability reads `unknown`. The source stays `@pkmn/sim`. `hasOwnPresenceSource` is unchanged: BDSP's mod `Abilities` table already sets presence, so the group's granularity record is unchanged.
4. **Counts taken after ticket 092.** With the real mod, the BDSP abilities roster reads 159 present, 150 `unknown` and 9 absent (the nine `Past` marks). Of the 150, 51 are Generation 9 abilities, which a query reads `future`, and 99 are of Generation 8 or earlier. The 14 abilities ticket 091 named are all among the 99. The count grew from 14 to 99 because ticket 092 made Galar, Alola and later formes absent, so their carriers no longer count. The tests pin all of these counts.
5. **Gap row.** One row at the end of `gaps.md` for the 99 uncarried abilities, citing the `gen8bdsp` ability table and PKHeX `Legal.cs` line 115 (267 is the save format's range; 258 is only the generation 8 count minus the mod's nine marks). It is the last row, which the sibling ticket 093 may also append to; the merge keeps both.
6. **Docs.** The `Presence coverage` sentence in `CONTEXT.md` and the doc comment on `PresenceCoverage.abilities` in `src/records.ts` now name both groups. `docs/schema/version-group.md` and `api/pkdex.d.ts` are regenerated from it. The schema fingerprint is unchanged.

## Not changed

Let's Go, Legends: Arceus, Z-A and Mega Dimension (ticket 093), the mechanics rows, `exceptions/presence-unknown.json` and the presence golden (a nine-group fixture with no BDSP ability cell).

## Checks

Full suite 1181 pass before the generated files were refreshed; the two failures were the API report and the schema pages. After regeneration: presence and coverage tests pass, typecheck, `release fingerprint --check` and `docs:check` pass. The offline full data build was not run; the master runs CI on the merged batch.

## Audit

Round 1 of the council, full three seats: claude (haiku) APPROVE 8, gpt APPROVE 9, gemini APPROVE 8. Two minor problems, no blocking ones.
- Gemini: the gap row called 258 "present abilities", which is not a game-data count. Fixed in the row: 258 is the generation 8 count minus the mod's nine marks.
- Claude seat: it could not check the gap row's PKHeX citation because its diff view cut long lines at 900 characters. Declined: the row is in the working tree and the citation is the one in ticket 091.
