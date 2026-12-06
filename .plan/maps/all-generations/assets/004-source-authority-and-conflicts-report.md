# Decision report: Decide source authority for historical values

Ticket: [Decide source authority for historical values](../tickets/004-source-authority-and-conflicts.md). Date: 2026-12-02. This ran in auto mode. The main thread wrote the questions, the options and a recommendation for each. A grilling subagent on `sonnet` made every decision, over two rounds. It accepted every recommendation and added the refinements noted below. The council ran in single mode: only the Claude seat (`haiku`) audited, and the Gemini and GPT seats were skipped.

## Decisions

| # | Question | Options | Choice | Made by |
|---|---|---|---|---|
| 1 | Which source is the base for historical battle values | A. `@pkmn` base, a PokeAPI difference, then mods. B. PokeAPI base, `@pkmn` fills gaps. C. A vote between sources | A | grilling subagent. It added a field rule: ability numbers come from PokeAPI |
| 2 | How conflicts are recorded | A. An `error` check with a reviewed exceptions file. B. Report only. C. Ship both values | A, with a new `exceptions/history-conflicts.json` | grilling subagent |
| 3 | Whether upstream Showdown is allowed | A. No. B. Yes: pinned data files, parsed and never run, only for mods no package ships. C. Yes, through the npm package | B | grilling subagent |
| 4 | Whether to add `@pkmn/mods` or `@pkmn/sim` | A. Neither. B. Mods only. C. Both, as devDependencies | C | grilling subagent |
| 5 | Which `@pkmn` version | A. Stay on 0.10.11. B. 0.10.15. C. 0.11.0, pinned exactly | B, pinned exactly. The upgrade is its own task with a reviewed output diff | grilling subagent. It first chose C, then reversed to B after audit round 2 showed that 0.11.0 adds nothing over 0.10.15 |
| 6 | pret and PKHeX | A. Checks only. B. A value source for gaps | A | grilling subagent |
| 7 | Unreleased hidden abilities | A. Omit them. B. Ship them with an unreleased mark. C. Ship them with no mark | B. The mark is read from `@pkmn/dex` or the mods, because `@pkmn/data` drops these abilities | grilling subagent |
| 8 | Which source wins each known conflict | Accept the listed winners, or change them | Accepted. The four Gen 8 powers are marked as resting on Showdown alone. Ability numbers become one rule, not entries. Bide moves to the device table | grilling subagent |
| 9 | `@pkmn` simulator devices and leaked later features | A. Presence and mechanics rules first, then a closed device table. B. Case by case through the conflicts file. C. Drop history for those fields | A. The build fails on a device-shaped value missing from the table | grilling subagent |
| 10 | A mod against a PokeAPI difference | A. The mod wins, and a disagreement is an error. B. PokeAPI wins | A | grilling subagent |
| 11 | Side-game values with no override | A. Always take the generation's base value. B. Take it unless research shows the game differs. A known difference becomes a gap. C. Ship nothing without a mod | B, with a table in the docs listing what was taken from the base | grilling subagent |
| 12 | Which source wins for prose and text | A. PokeAPI only. Per-generation `@pkmn` desc, if shipped, is a separate field. B. `@pkmn` desc as the effect history | A | grilling subagent |
| 13 | Mods that rest on Showdown alone (`gen9predlc`, `gen9dlc1`, `gen1jpn`) | A. Allowed, with the single source noted. `gen1jpn` covers both Japanese groups. B. `gen1jpn` covers red-green-japan only. C. Not allowed | A for the SV patch mods. `gen1jpn` applies to `red-green-japan` only, and Japanese Blue's Blizzard and Swift values become a gap | grilling subagent. It first applied `gen1jpn` to both groups, then reversed after audit round 2 |
| 14 | Champions roster drift | A. The pinned `@pkmn/mods` mod (0.10.15), with roster questions going to ticket 005. B. Upstream Showdown | A. The manifest states that Champions is a live game | grilling subagent |

The main thread chose to add two glossary terms to `CONTEXT.md`, **History conflict** and **Simulator device**. It added no ADR: the choice can be undone in the build and follows the policy already in place.

## Left to other tickets

- The history key form used in the exception keys: [the history key ticket](../tickets/003-history-key-and-vocabulary.md).
- Which roster counts and which mechanics are absent: tickets 005 and 006.
- The shape of the unreleased mark, and whether SV patch states and per-generation `@pkmn` desc ship: ticket 007.
- Whether pret and PKHeX checks run automatically: ticket 012.

## Audit

The council ran in single mode. The Claude seat (`haiku`) audited, and the Gemini and GPT seats were skipped. It took three rounds:

| Round | Verdict | Score | Problems and what was done |
|---|---|---|---|
| 1 | DISAPPROVE | 6 | Blocking: the choice of 0.11.0 had no evidence behind it. Fixed by citing research 001 section 6. Minor: the link to this report pointed to a file not yet written. Rebutted: the runner writes the report after approval, in the same commit. Minor: no evidence was cited for `gen1jpn`. Fixed by citing research 002 sections 3.1, 3.2 and 4 |
| 2 | DISAPPROVE | 6 | Blocking: the evidence favoured 0.10.15 over 0.11.0. Fixed: the grilling subagent reversed to 0.10.15. Minor: the 349 figure had no source. Rebutted: research 001 line 87 gives it. Minor: `gen1jpn` was mapped onto Japanese Blue with no source for it. Fixed: the grilling subagent limited it to Red/Green and added a gap row |
| 3 | APPROVE | 8 | Minor: the ticket called the new gap row "unverified", but the gap file's status column allows only `reported` or `confirmed`. Fixed by rewording the ticket |

No minor problems were declined.
