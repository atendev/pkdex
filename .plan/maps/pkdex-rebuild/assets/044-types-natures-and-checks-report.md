# Types, natures and core checks: decision report

Ticket: [Implement types, natures and the core entity checks](../tickets/044-types-natures-and-checks.md). Branch `t3/types-natures-checks-044`, continued from `t3/types-natures-and-checks` at `c504064`. Audit: council single mode (Claude seat only), approved in round 2, score 8. Gemini and GPT seats were not run.

## Decisions

1. **Type chart source.** @pkmn's `damageTaken` codes (0 normal, 1 weak, 2 resist, 3 immune) map to multipliers 1, 2, 0.5, 0. Each type lists the 18 attacking types. Stellar is a type with its own record but takes no row as an attacker, because no move of that type hits and nothing takes damage from it. Implementer.
2. **`introducedIn` for types.** @pkmn gives every type generation 0, so it comes from PokeAPI `generation_id`. The build throws when a type has no PokeAPI row. Implementer, per spec 6.1.
3. **The two type drops.** PokeAPI `unknown` and `shadow` have no @pkmn type, so they drop through the crosswalk. Implementer.
4. **Natures.** `increased` and `decreased` come from PokeAPI. Any disagreement with @pkmn's plus and minus is a build error. PokeAPI gives a neutral nature the same stat on both sides, so a neutral nature ships neither field. That is 5 neutral natures out of 25. Implementer.
5. **Natures query aliases.** The PokeAPI relation names are `StatByIncreasedStatId` and `stat`. The selection aliases both to the `RawNature` keys. The cached natures page was fetched live with this selection and holds real stat data. Fix made during the earlier thread.
6. **One shared exception set.** `build.ts` and the species step both load `absent-fields` and `forme-fixed-gender`. `beginExceptionSession` makes `loadExceptions` return one object per file for a whole run, so a use in a step counts for the gate and no false stale entry appears. Audit round 1 asked for a normalised key, so the session now keys on `resolve(dir)`. Implementer, then audit fix.
7. **Absent-field exceptions.** 111 entries: 53 formes times `evYield` and `baseExperience` is 106 (49 Z-A megas and 4 Ogerpon Tera), 4 Ogerpon Tera `height`, and the `weight` of Eternatus-Eternamax. Gmax weight is excused by a rule in the checks module, not by entries. The ticket's "53" counts formes, not entries.
8. **The 040 counts as errors.** `checkCore` compares the resolution counts to 1,236 exact, 14 entry, 93 inherited and 0 drops for default rows, and 120, 64, 0 and 52 for non-default. Any difference is an error. Inherited drops count as inherited. Implementer.
9. **Fixed gender.** Oinkologne-F's `fixedGender` contradicts PokeAPI's gender rate (spec 4.5). `exceptions/forme-fixed-gender.json` excuses it, and the check is an error for any other forme that contradicts the species ratio.
10. **Nihil Light and other missing effect text.** Decision: a move or ability with no `effect` or `shortEffect` is a report finding, not an error. @pkmn has no text for Nihil Light, and the schema makes both fields optional. Master's carry-over, applied by the implementer.
11. **Item and machine checks.** `validateItems` already runs inside the items step and throws, so it is part of the gate. `checkMachineItems` needs `machines.json`, which ticket 030 builds, so it is not wired here. Implementer.
12. **Golden records and the golden check.** `tests/golden/{species,formes,types,natures}.json`: bulbasaur, charizard, meowth, oinkologne; bulbasaur, charizard-mega-x, meowth-alola, oinkologne, oinkologne-f; fire, steel, stellar; adamant, hardy, modest. `checkGolden` runs in `stubValidate` when given the golden directory and compares with `isDeepStrictEqual`, so key order does not matter. A differing or missing record is an error. Implementer.
13. **Weight cross-check.** The species query now fetches `weight`, and a mismatch with @pkmn is a report note. Implementer.
14. **`tagStep`.** It no longer reads the removed `itemsBase` key. Ticket 043 still owns tags.

## Verification

`bun test`: 320 pass. `tsc` with heap 12000: clean. `bun run build --offline` passes with 0 stale exceptions. Types and natures build from the cache and pass their schemas. New tests are in `tests/transform/core.test.ts`, with the fixture `tests/fixtures/sources/pokeapi-types-natures.json`. The tests found one bug along the way: the check name for abilities came out as "abilitys".

## Audit

Round 1: DISAPPROVE, score 6. Blocking, rebutted with evidence: the natures aliases looked unverified against a live query. The cache page was fetched live with that selection and holds real stat data. Minor, fixed: the exception session key now uses `resolve`, golden comparison ignores key order, and the missing-text message says "in the built record". Minor, rebutted: the 111 entries are fully accounted for, and the egg-group cross-check already existed before this ticket.
Round 2: APPROVE, score 8. One minor problem declined: the step passes a URL pathname, which differs from a resolved path only when the repo path has spaces or encoded characters. The items step already does the same, and this checkout's path has neither.
Seat scores: claude 8, gemini not run, gpt not run.
