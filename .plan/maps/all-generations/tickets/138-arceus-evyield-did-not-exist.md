---
type: task
blocked_by: []
claimed_by: wfm-all-generations-master-1797425899
claimed_at: 2026-12-16T13:05:00Z
assets: [../assets/124-arceus-effort-levels-report.md, ../assets/138-arceus-evyield-did-not-exist-report.md]
---

# Should Legends: Arceus `evYield` be `did-not-exist` instead of `no-source`?

## Question

[Add the Legends: Arceus effort level rules](./124-arceus-effort-levels.md) ships effort levels as their own record, and PKHeX has no effort value (EV) gain for Arceus battles. So `forme.evYield` for Legends: Arceus may never have existed, and `no-source` may be the wrong coverage label. Check Bulbapedia and PKHeX, decide whether the game takes `did-not-exist` for `evYield`, and change the coverage and docs if so. Leave it as `no-source` if a source shows Arceus formes give effort values.

## Answer

No. Legends: Arceus `evYield` does not take `did-not-exist`, because the game still adds effort values after a battle (Bulbapedia's Effort values page: they cannot be viewed, have no effect on the game's stats, and HOME keeps them). PKHeX's `personal_la` table has a yield on 318 rows; the build reads it for 279 formes, 117 of them different from Sword and Shield's row. `formeOverlays.ts:186-187` already writes that yield before the mechanics branch, so only a forme with no mapped row gets `no-source`.

- `docs/limitations.md`: three claims fixed ("stays `no-source`" twice, "has no effort values").
- `tables/mechanics.json`: the `legends-arceus` `effortYield` reason rewritten. The state stays `not-in-sources`, since the mechanics checks have no PKHeX evidence.
- `tests/history/formeOverlays.test.ts`: Kleavor takes PKHeX's `{atk:2}`, Bulbasaur gets `no-source`.
- Suite 1616 pass, 0 fail; typecheck clean. Council approved in round 3 (claude 8, gemini 9, gpt skipped). Report: [138 report](../assets/138-arceus-evyield-did-not-exist-report.md).

Surfaced: "Prove Legends: Arceus `effortYield` present from PKHeX's table" (add `pkhex` to `MECHANIC_SOURCES`, check `hasEffortYield('la')`, move the state to `present`), and "Regenerate `tables/side-game-fields.json` and the `docs/limitations.md` side-game table" (it lists `forme.evYield` as missing for `legends-arceus`, likely stale; needs a full online build).

Timing: wall 19m, active 18m, user 0s, wait 1m, blocked 0s | implement 11m, audit 7m (3 rounds) | tools 87 (4 subagent) | limits 0, compactions 0, handoffs 1 | ctx peak 155k | cost $3.08 sonnet-5-5 + $0.02 haiku-5-5
