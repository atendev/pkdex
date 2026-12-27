# Decision report: ticket 157

Audit: APPROVE in round 4. Seats: claude (haiku) 8, gemini 9, gpt not seated (17 Copilot credits left).

## Decisions

1. **Which arrays to read.** `General`, `Recipe` and `Key` (implementer). These are the arrays `GetItems` returns. Numbers only, per ADR 0005.
2. **Join.** A committed table of number to pkdex id, or a reason for none (implementer). ADR 0005 already uses names as join keys through committed tables. The file holds no PKHeX name.
3. **Unlisted items.** `unknown`, never `absent` (implementer). The lists are not shown to be complete.
4. **Coverage.** `presence.items` for `legends-arceus` is `partial`, scoped to the lists (implementer). The 26 ticket-139 exceptions are removed because the lists now cover them.
5. **Strange Ball.** Options: `present` because it is on `General`, or `unknown` because the same file lists it on `Unreleased`. Chosen: `unknown` (main thread, after the claude seat blocked `present` in round 2). The `Unreleased` array was read by hand; the build does not decode it, so recheck it when the PKHeX pin moves.
6. **Names in the table.** Removed from the reason strings (main thread, from the claude seat's round 2 finding). To name an unmapped number, look it up in PKHeX.
7. **The 5 build errors.** They happen on `359bee1` as well, identical. Offline builds of both commits over the same fixture-seeded cache gave 5 `presence:22-no-learnset-row` errors each and no `presence:arceus-bag` error.

## Checks

- `bun test tests`: 1670 pass, 12 skip, 0 fail. Typecheck clean.
- `build:fixtures`, `compile` and `docs:check`: all pass. The built roster has 149 present and Strange Ball unknown.
- The fixture's 286 numbers equal `decodeArceusBag` of the raw file fetched at the pinned commit.
- No build against live sources: Bulbapedia answered 503, so fetching stopped. `manifests/source-manifest.json` waits for the full-build refresh.

## Audit history

- Round 1: claude DISAPPROVE 6 (diff file left out the table), gemini APPROVE 8.
- Round 2: claude DISAPPROVE 7 (Strange Ball; names in reasons; vacuous test check), gemini APPROVE 9.
- Round 3: claude DISAPPROVE 6 (join by name against ADR 0005; count wording), gemini APPROVE 9.
- Round 4: claude APPROVE 8. Both findings of round 3 rebutted.

## Declined minor problems

- ADR 0005 line 16 lists only the formes and abilities join tables, not the new one (claude). The ticket 157 update in the same ADR names it.
- The committed-table unit test passes the table's own ids as item ids (claude, gemini round 1). It checks one row per number; the build checks ids against records.
- The "136 and 137" counts read ambiguously (claude). Strange Ball is listed apart from the 136.
