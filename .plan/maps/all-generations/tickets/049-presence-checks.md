---
type: task
blocked_by: [013-assemble-the-spec, 024-mechanics-table, 021-unknown-type-presence, 036-za-learnset-source]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the presence checks

## Question

Split from [Build presence rosters](./025-presence-rosters.md), whose work in progress is on the master branch (see its `## Handoff` section for the roster builder, the source reader and the pipeline step). Write `scripts/checks/presence.ts` with Appendix A section B checks 20 to 23 and 28 to 31 from [spec.md](../spec.md), the `availability` equality, the DLC byte-equality, and the check that fails when PokeAPI `legends-za` lists a forme or move the `gen9legends` mod marks absent without an exception, with Nihil Light's cited `present` entry ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Wire it into the pipeline and add unit tests that fail each check under its own ID. Read only the checks you build; the ticket 025 Handoff names where the roster builder lives.

## Handoff

Branch `t3/049-presence-checks`, wip at `83a824c`. Audit round: 0 (no council yet). 800 tests pass, tsc clean. Link node_modules first.

**Done:** `scripts/checks/presence.ts` (`checkPresence`, `PRESENCE_CHECKS` ids `presence:20-before-introduced`, `21-availability`, `22-no-learnset-row`, `23-known-formes`, `28-ids`, `29-dlc-roster`, `30-roster-shape`, `31-shadow`, `za-listing`), called from `buildPresence` (inputs `learnRows`, `itemPkmnOnly`, `conflicts`; step reads `rawLearnsets`, `crosswalk/item-pkmn-only.json`, history-conflicts). `tests/presence/checks.test.ts` fails each check under its ID. Entries added: 7 Platinum-debut formes `forme:<id>:diamond-pearl:unknown`, `move:nihil-light:legends-za:present` (Nihil Light is a move) in `exceptions/presence-unknown.json`; `forme:greninja-bond:presence:legends-za` in `history-conflicts.json` (mod marks it `Past`, a real fixture finding). `tests/gate/pipeline.test.ts` fixture build drops check 22 findings (fixtures keep every 40th move's rows, so it cannot hold there).

**Decisions to report:** check 22 counts a `learnsetFrom` borrow as a row and skips the 23 known formes (23 reports them); check 28 checks key=id, duplicate ids, generation or multi-word game in an id, and both ways of `item-pkmn-only.json` rows (a shared PokeAPI id cannot be a collision: Ogerpon masks share one); 31 skips the type-follows test when no Shadow move exists; Z-A check passes when the roster holds the id, so a `present` entry excuses it, else `forme|move:<id>:presence:legends-za` in history-conflicts via `allows`. Real build may need more entries (cannot measure offline).

**Left, in order:** (1) council audit, up to 5 rounds, over the diff and `## Done when` (the ticket has none beyond the Question); (2) write `.plan/maps/all-generations/assets/049-presence-checks-report.md`, no unslop; (3) delete this section, run `wf-time.py close --slug all-generations --ticket 049 --name 'Build the presence checks' --ticket-file <ticket>`, commit with `[skip ci]`, push, open PR against `wayfinder/all-generations-master`, return DONE. Do not touch `tests/golden/presence.json` or `gaps.md` (ticket 050).

Read first: `scripts/checks/presence.ts`, `scripts/presence/build.ts` lines 60-120, `tests/presence/checks.test.ts`.
