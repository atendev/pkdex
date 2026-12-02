# 031 Implement evolution chains: decision report

Branch `t3/pkdex-031-evolutions-finish`. The council ran in single mode (Claude seat only). The Gemini and GPT seats did not run.

## Decisions

### 1. Chain count: 541, not 540
- Question: spec 8.1 says 540 chains, but the build makes 541.
- Options: keep 540 by merging Phione and Manaphy into one chain, or let the data win.
- Choice: the data wins. PokeAPI chain 250 has two roots (Phione, Manaphy). Every species sits in exactly one chain keyed by its root, so it splits into two single-species chains. 549 evolutions.
- Made by: master ruling. Applied by the implementer in spec 8.1.
- Audit: no objection.

### 2. Rockruff Own Tempo
- Question: spec 8.2 said the form becomes an `ability` condition. The build maps `rockruff-own-tempo` to the forme `rockruff-dusk` in the crosswalk and keeps the condition in a small table.
- Choice: the spec now matches the build. `tables/evolution-form-conditions.json` turns the form row into the Own Tempo `ability` condition. The edge starts at base Rockruff. @pkmn lists `rockruff-dusk` as the prevo of Lycanroc-Dusk, so two prevo exceptions cover it.
- Made by: master ruling. Applied by the implementer.

### 3. Event `in-battle-level-up` replaces `other`
- Question: which trigger does PokeAPI's `other` row map to.
- Choice: `in-battle-level-up`. Spec 8.3 now lists all 17 events by name.
- Made by: master ruling (earlier thread). Spec wording added by the implementer.

### 4. Prevo exceptions
- Four entries in `exceptions/evolution-prevo.json`: `rockruff-dusk>lycanroc-dusk`, `rockruff>lycanroc-dusk`, `spewpa>vivillon-fancy`, `meltan>melmetal`. Each has a reason and a date. A test loads the file through the spec 12.4 loader (`parseExceptions`).
- Made by: implementer.

### 5. Golden records come from a real-row fixture
- Question: how to commit golden records without committing rebuilt `data/`.
- Choice: `tests/fixtures/sources/evolution-rows.json` holds the real PokeAPI rows for Eevee, Wurmple and Milcery plus the resolutions they need. The golden file `tests/golden/evolutions.json` is generated from them and matches the full-build output (Eevee edge method counts 1,1,1,1,1,6,6,2; Milcery 9 edges of 7 methods).
- Made by: implementer.

### 6. Committed build manifest removed
- `manifests/build-manifest.json` had been committed by an earlier WIP commit. It was removed. No `data/` or `manifests/` changes ship.

### 7. Audit fixes (round 1)
- Locations and regions were passed through `toId` unchecked. Now the build fails on an unknown location or region, checked against PokeAPI location names and region names (from locations and games). The full offline build passes with it.
- Implied-conditions and form-conditions tables were unchecked. Now every item, species, ability and move in them is checked against the real sets.
- Rebutted: "`buildEvolutionSupplement` not deleted". It does not exist anywhere in `scripts`, `tests` or `src`; earlier WIP commits removed it.

## Audit
Claude seat (single mode, haiku): round 1 DISAPPROVE 7 (one blocking, two minor), fixed or rebutted. Round 2 APPROVE 8, no problems. Gemini and GPT: not run.

## Declined minor problems
None declined.
