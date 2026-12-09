# Decision report: Build the view Pokédex calls

Audit: council APPROVE, round 3 of 5, full seats. Claude 8, Gemini 9 (`gemini-4-neon`), GPT 9. Two minor problems declined.

The what was settled by [Settle how a view answers Pokédex, location and catalog calls](../tickets/071-view-uncovered-calls.md) and is not reopened here. This lists the choices made while building and auditing it. The build ran in auto mode over three threads.

Gates: this run used the runner's gates as the master's brief changed them (commit without asking, no CI run, no merge).

## Build decisions

1. **How does a view learn that an unlisted regional dex is `future`?**
   Options: add `introducedIn` to the Pokédex index rows; read the dex record when needed.
   Choice: read the record, and only when the dex would otherwise be `unknown`. An `absent` or `present` answer needs no read, and `national` needs none. Made by: implementer.

2. **Where does the build check live?**
   Choice: its own module, `scripts/checks/pokedex.ts`, run from the gate when version groups, Pokédexes and species are all present. Check IDs `pokedex:future-entry` (fails) and `pokedex:absent-entry` (report only). Made by: implementer.

3. **When is a dex entry's species `absent` in a group?**
   Choice: when every forme of the species is `absent` in the group's forme roster. Made by: implementer.

4. **How is `national` first in a view's `forSpecies`?**
   Options: sort on the view; also change the order the build writes.
   Choice: sort on the view only. The plain dex is outside this ticket. Surfaced as a follow-up. Made by: implementer.

## Audit

5. **Round 1: a future species kept regional rows from an `unknown` dex in `forSpecies`.**
   Raised by Claude and GPT, blocking. Fixed: a future species returns `[]` before any dex is looked at, which is what 071 states. A test covers it.

6. **Round 1: two test gaps** (an absent species keeping both its rows; a future dex in a `no-dex` group).
   Raised by Gemini, minor. Fixed with new asserts.

7. **Round 1: `future` is tested before the group's own list.**
   Rebutted: 071 says `future` is tested first, and none of the 45 listed group and dex pairs is `future`. Both raising seats dropped it in round 2.

8. **Round 3:** Gemini re-checked the round 1 fix hunks, since its round 1 approval came before them. APPROVE 9, no problems.

Scores by round: round 1 Claude 7 DISAPPROVE, GPT 6 DISAPPROVE, Gemini 8 APPROVE. Round 2 Claude 8, GPT 9. Round 3 Gemini 9.

## Declined minor problems

- A species with an empty `formes` list would read `absent` in the report line. Every species has a base forme.
- The rewritten absent-species test dropped its gold-silver presence asserts (Claude, round 2). The test `forSpecies puts national first` covers present species.

## Evidence on the final code

- Full build passed: no `pokedex:future-entry`, and one `pokedex:absent-entry` line (`champions`, 23 species).
- `PKDEX_REQUIRE_DATA=1 bun test tests`: 1156 pass, 1 skip, 0 fail.
- `bun run typecheck` and `bun run docs:check` pass. `bun run api-report` leaves no change.
- The build rewrote the two files in `manifests/`. Those changes were restored and are not committed.

## Follow-up

The plain `pokedexes.forSpecies` is documented as "index order (`national` first)" (`src/dex.ts`), but the built index is in dex ID order. On this build 937 species have a `national` row that is not first.
