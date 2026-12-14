# Ticket 132: Arceus effect magnitudes from PKHeX's move table

Branch `t3/arceus-effect-magnitudes`. Auto mode, child of the master. Not a grilling ticket: no grilling subagent. No Bulbapedia request was sent.

## Decisions

| # | Question | Options | Choice | Made by | Audit |
|---|---|---|---|---|---|
| 1 | What does `MoveInfo8a` hold? | Read the pinned file | Two arrays: `PP` (already read) and `DummiedMoves` (bit set of unusable moves). No effect, magnitude or chance. | main thread | council round 2 |
| 2 | Does any other PKHeX file hold move effect data? | Search the whole repo; search the move files and list resources | Read all 16 files of `PKHeX.Core/Moves/` and searched them for effect words (one hit, a comment in `MoveInfo7b.cs`); listed `Resources/` (personal, level-up, egg-move, evolution, research, legality, text: no move table). A full-repo content search was dropped: the blobless clone fetched files one by one and timed out. | main thread | round 1 found the first wording overclaimed; fixed |
| 3 | What does the build change? | Fill markers; change nothing | Nothing: no marker can be filled and there is no agreement check against ticket 121's sentences. Fields stay `no-source`. | main thread | council |
| 4 | Where to record it | ADR update, limitations, gaps row | ADR 0005 update section (ticket 132), `docs/limitations.md` sentence ("may hold" became "does not hold"), gaps row reworded, status stays confirmed. | main thread | council |
| 5 | Scope of the claim | Say "PKHeX holds none"; say what was read | Scoped to the 16 Moves files and the Resources listing; C# outside `Moves/` not searched. The older ADR line that named PKHeX as pending now points at the new update. | both seats (round 1), main thread fixed | fixed |

## Audit

Round 1: claude 7 (disapprove: the claim overreached what was read, blocking), gemini 8 (approve, same problem as minor). Fix: scoped the claim, marked the old line answered. Round 2: claude 9, gemini 9, no problems. Two seats; gpt skipped (Copilot credits 18).

## Declined

None. `docs:check` could not run here (`ts.ScriptTarget` undefined under bun in this checkout, same with my changes stashed), so the doc link check was not run; the new anchor follows the heading's slug.

## Surfaced

- Fill the Arceus effect magnitudes and chances by hand: no approved source holds them. Needs a decision on whether to approve a source (project-arceus and scraped sites are not approved) or leave the manual fill file to the user.
