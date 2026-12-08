# Check Struggle in the Legends: Arceus move roster: decision report

## Finding

The roster did not hold Struggle. It is built from the `@pkmn/sim` `gen8legends` learnsets, which hold 176 moves, none of them Struggle.

PKHeX at `cd20cbed02fb817663cd52ee711418a5d4563a4c`, `PKHeX.Core/Moves/MoveInfo8a.cs`, flags the moves Legends: Arceus cannot use in `DummiedMoves`. Over move numbers 1 to 850 it leaves 177 unflagged: the 176 learnset moves and Struggle, which it gives 1 PP. The game's rules put Struggle in the roster.

PokeAPI `move_flavor_text.csv` has no Struggle row for version group 24 (legends-arceus). It has rows for 614 moves there, far more than the game can use, so it says nothing about presence either way.

## Decisions

| Question | Options | Choice | Who |
| --- | --- | --- | --- |
| Does the roster need Struggle? | Yes; no | Yes, on the PKHeX evidence above. | Main thread |
| How to add it? | A cited `present` entry; a rule in `sources.ts` that adds Struggle to every learnset-built roster; a hand-written move list | A cited entry in `exceptions/presence-unknown.json`, as Let's Go has. A rule would add the move without a citation per game. | Main thread |
| Does using PKHeX break "PKHeX is a check only"? | Cite it; take the roster from it | Cite it. The roster still comes from `@pkmn`, and `PKHeX <sha>` is an accepted citation form. | Main thread |
| Add a listing check like `presence:lets-go-listing`? | Add; leave out | Left out. PokeAPI lists Struggle in no learnset, so such a check could not catch this. | Main thread |

## What changed

- `exceptions/presence-unknown.json`: new entry `move:struggle:legends-arceus:present`. The roster goes from 176 to 177 moves.
- `tests/golden/moves.json`: Struggle gains a `legends-arceus` history overlay with `no-source` markers, the same fields other moves there have. Gap rows for Legends: Arceus move values already cover them, so no row is added.
- `tests/presence/checks.test.ts`: one test for the entry.

## Checks

- `bun test --timeout 30000 tests`: 1130 pass, 12 skip, 0 fail.
- Typecheck, release fingerprint `--check` and `docs:check` pass.
- A full offline build from a copied source cache fails with five `presence:22-no-learnset-row` forme errors on the untouched base commit and with this change alike. The ticket did not look into them.

## Also seen

Legends: Z-A and Mega Dimension rosters have no Struggle. PKHeX `MoveInfo9a.cs` at the same commit flags it as unusable there, so nothing changes.

## Audit

Council APPROVE in round 1, full mode: claude 8, gemini 9, gpt 9. No blocking problems.

Two minor problems, both from the claude seat, were declined:

- Struggle's Legends: Arceus effect text reads `no-source`. `gen8legends` has no moves table, every move there reads the same, and the existing gap rows cover it.
- The end-to-end build still fails on the five `presence:22` errors. They exist on the base commit, and the same run showed no golden or roster error from this change.

Skipped gates: no human confirmation of requirements or commit (auto mode, and the master merges). CI was not run on this branch.

