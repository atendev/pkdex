# Decision report: Derive granularity from the settled sources

Audit: APPROVE at round 2, single mode (claude seat, haiku). Gemini weekly quota used up; Copilot credits 17 <= 20. Scores 8 then 8.

## Claims checked
The ticket's hand-recording sites held: the resolver noted rows and blanket fields in `compare.ts`, `settleMoves.ts` noted its own values, and `buildMoveHistory` reported through `onOwnValue`.

## Decisions (implementer unless noted)

- **How to tell a group's own value from the source.** Options: a new source name for a PokeAPI group difference, or an optional `own` on `Settled`. Chose `own`: a new name would show up in finding messages. `ownGranularity` treats `@pkmn`, `pokeapi`, `mechanics` and `unsourced` as not own, and `own` overrides that in three places: a PokeAPI group difference (own), a PKHeX table borrowed by the Japanese versions (not own) and the Z-A empty hidden-ability flag (not own).
- **Writer fields** (timings, variants, styles) had no settled value. Options: keep a second record in the writer, or settle them in `settleMoves`. Chose to settle them, so one pass covers every field. `arceusStyles` moved to `arceusStyles.ts`.
- **Shadow moves.** Their XD snapshot values now go into the settled values with source XD-Code, replacing the direct note.
- **Blanket notes dropped.** The Z-A, Colosseum and friendship blankets are gone; the settled values give the same keys in the real build. One unit fixture had no forme record and lost `forme.baseExperience`; the test now builds one (council, round 1).
- **Declined** (council, round 2, minor): no control assertion without the forme-to-species link. The assertion covers the path; the unlinked case is what the fixture above it already is.

## Verification
- Typecheck clean; `bun test tests` 0 fail; `docs:check`, fingerprint check and `api-report` unchanged.
- Offline build before and after on one source cache: `data/` and manifests identical, `report.json` identical apart from run metadata. No source name in a finding changed.

## Merge note for ticket 014
`compare.ts` edits inside the settling code it moves: `fillPlace` takes `readonly Settled[]`, two borrowed fills carry `own: false`, and the Z-A hidden-ability value carries `own: false`. Carry these into `settleEntities.ts`.
