# Decision report: 049 Build the presence checks

Branch `t3/049-presence-checks-h1` (from `t3/049-presence-checks` at `40a4a58`). Repo rule used: the wayfinder-runner gates (the repo's own docs set no ticket loop beyond `.plan/README.md`). Master mode: no commit question, CI skipped, master merges.

## What shipped

- `scripts/checks/presence.ts`: `checkPresence` and `PRESENCE_CHECKS` with ids `presence:20-before-introduced`, `21-availability`, `22-no-learnset-row`, `23-known-formes`, `28-ids`, `29-dlc-roster`, `30-roster-shape`, `31-shadow`, `za-listing`.
- Wired through `buildPresence` (inputs `learnRows`, `itemPkmnOnly`, `conflicts`) and the pipeline presence step (`rawLearnsets`, `crosswalk/item-pkmn-only.json`, history-conflicts).
- `tests/presence/checks.test.ts` fails each check under its own ID. The pipeline gate test's fixture build drops check 22 findings (fixtures keep every 40th move's rows).
- Entries: seven Platinum-debut formes as `forme:<id>:diamond-pearl:unknown` and `move:nihil-light:legends-za:present` (cited) in `exceptions/presence-unknown.json`; `forme:greninja-bond:presence:legends-za` in `exceptions/history-conflicts.json` (the mod marks it `Past`).
- Not touched: `tests/golden/presence.json`, `gaps.md` (ticket 050).

## Decisions

1. **Check 22 counts a `learnsetFrom` borrow as a row, and skips the 23 known formes.** Options: count only own rows; count borrows; report the 23 formes in both checks. Choice: borrows count (a borrowed learnset is a learnset the game has), and check 23 alone reports the known formes so each fails under one ID. Made by: implementer. Audit: no seat objected.
2. **Check 28 scope.** Checks key equals id, duplicate ids, a generation or multi-word game in an id, and both directions of `item-pkmn-only.json` rows against the records. Option rejected: treating a shared PokeAPI id as a collision, since Ogerpon masks share one. Made by: implementer. Audit: no objection.
3. **Check 31 covers the Shadow-move side only.** Options: keep a type-half comparison; drop it. Round 1 the claude seat found the type half could never fail (types have no roster, spec section 6 says the Shadow type follows Shadow moves, and `PresenceKind` has no types), so it was removed. The move side fails both ways (leaked into a non-Shadow group, missing from Colosseum or XD). Made by: council seat raised, main thread fixed. The type's presence is derived downstream by the Shadow records build.
4. **Z-A listing check passes when the roster holds the id.** A cited `present` entry in `presence-unknown.json` excuses a listing the mod marks absent (Nihil Light); otherwise `forme|move:<id>:presence:legends-za` in history-conflicts excuses it through `allows`. Made by: implementer, following ticket 036. Real data may need more entries; it cannot be measured offline.
5. **Fixture build drops check 22 findings** in `tests/gate/pipeline.test.ts`, because the fixture keeps every 40th move's rows and cannot hold the check. Check 22 is covered under its own ID by unit tests. Made by: implementer.
6. **Check 30 resolves exception entries through `dlcBase`** (round 1 gemini minor, fixed). DLC rosters copy their base roster and the build rejects DLC-group entries, so a base-game `unknown` entry must excuse the DLC copy. A new test fails without the fix. Made by: council seat raised, main thread fixed.

## Audit

Council auto mode, full three seats. Round 1: claude 6 (DISAPPROVE, one blocking: decision 3), gemini 8 (APPROVE), gpt 9 (APPROVE). Fixes: decision 3 and decision 6. Round 2: claude 8, gemini 9, gpt 9, all APPROVE.

Declined or rebutted:
- Claude minor: the gate test drops check 22 findings, so the wiring is not exercised end to end. Declined; unit tests cover the check and the step passes `rawLearnsets`.
- Claude minor: no real-data build run. Declined; real data is not available offline here and the golden work is ticket 050.
- Gemini minor: presence and history load history-conflicts separately, so staleness is unshared. Rebutted: `loadHistoryConflicts` goes through `loadExceptions`, which returns one cached set per build session (`scripts/pipeline/exceptions.ts` session map).

- Claude round 2 minor: check 31 now asserts only the move side. Declined; the seat accepted the rebuttal (the Shadow type has no roster to compare against), and the type's presence is derived from the moves downstream.

COUNCIL APPROVE | round 2 | claude 8 | gemini 9 | gpt 9. Minor problems declined: 3 (two claude round 1, one claude round 2); one gemini minor rebutted, one fixed.

Local checks: tsc clean, presence and gate tests pass.
