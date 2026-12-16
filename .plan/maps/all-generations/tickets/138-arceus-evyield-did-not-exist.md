---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/124-arceus-effort-levels-report.md]
---

# Should Legends: Arceus `evYield` be `did-not-exist` instead of `no-source`?

## Question

[Add the Legends: Arceus effort level rules](./124-arceus-effort-levels.md) ships effort levels as their own record, and PKHeX has no effort value (EV) gain for Arceus battles. So `forme.evYield` for Legends: Arceus may never have existed, and `no-source` may be the wrong coverage label. Check Bulbapedia and PKHeX, decide whether the game takes `did-not-exist` for `evYield`, and change the coverage and docs if so. Leave it as `no-source` if a source shows Arceus formes give effort values.

## Handoff

Branch `t3/138-arceus-evyield-missing`, tag `wfm-all-generations-138-1797425899`. Audit round 0 done: the council has not run. Deslop done: the diff has no slop.

**Finding.** `did-not-exist` is wrong. Bulbapedia's Effort values page says Legends: Arceus still adds effort values after a battle (no view, no effect on its stats, HOME keeps them). PKHeX's `personal_la` table has a nonzero yield for all 318 game rows. The repo's reader finds 279 mapped formes with a yield, and 117 of them differ from Sword and Shield's row (Kleavor, Hisuian formes). `formeOverlays.ts:187` already writes that table value before the mechanics branch, so only a forme with no table yield gets `no-source`. The mechanics enum for `effortYield` has no `absent`.

**Done (in the wip commit).**
- `docs/limitations.md`: three claims fixed ("stays `no-source`" twice, "has no effort values").
- `tables/mechanics.json`: the `legends-arceus` `effortYield` reason rewritten, state stays `not-in-sources`.
- `tests/history/formeOverlays.test.ts`: new test, Kleavor takes PKHeX's `{atk:2}` and Bulbasaur gets `no-source`.
- `bun test tests` 1616 pass, 0 fail. Typecheck clean.

**Left, in order.**
1. Run the `council-audit` skill (round 1) on the ticket question, Notes, Decisions and the diff.
2. Write the decision report to `.plan/maps/all-generations/assets/138-arceus-evyield-did-not-exist-report.md`.
3. Run the Timing close, then add `## Answer` to the ticket, delete this section, commit, push without force, open a PR against `wayfinder/all-generations-master`, and link it.
4. Return DONE with the Decisions line.

**Surfaced tickets.**
- "Prove Legends: Arceus `effortYield` present from PKHeX's table": add `pkhex` to `MECHANIC_SOURCES`, give `Evidence` a PKHeX yield check using `hasEffortYield('la')`, and move the state to `present`. Task. No blockers.
- "Regenerate `tables/side-game-fields.json` and the `docs/limitations.md` side-game table": it lists `forme.evYield` as missing for `legends-arceus`, probably stale. It needs a full online build. Task, blocked by nothing.

**Files to read first.** `scripts/history/formeOverlays.ts:185-196`, `scripts/checks/mechanics.ts`, `tests/history/formeOverlays.test.ts`. A full offline build is not possible: the cache lacks PokeAPI and Serebii. `node_modules` in the worktree is a symlink and is git-ignored.
