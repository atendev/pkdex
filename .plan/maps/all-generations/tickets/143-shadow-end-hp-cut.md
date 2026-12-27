---
type: task
blocked_by: [136]
claimed_by:
assets: [../assets/137-shadow-end-recoil-fraction-report.md, ../assets/143-shadow-end-hp-cut-report.md]
---

# Fill Shadow End's self HP cut from its Bulbapedia page

## Question

[Settle Shadow End's recoil fraction from XD's effect 48 text](./137-shadow-end-recoil-fraction.md) settled that Shadow End costs its user half of the user's current HP and that Rock Head does not stop it. Once [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md) adds the HP-cut field, fill it for Shadow End as `{ target: 'user', fraction: [1, 2], of: 'current' }` from the Shadow move page the build already reads, leave `recoil` unset, and cover it with tests.

## Answer

Shadow End now has `hpCut: [{ target: 'user', fraction: [1, 2], of: 'current' }]` and no `recoil`, in the build of the XD Shadow moves (`scripts/build/shadow.ts`, `scripts/history/bulbapediaShadow.ts`).

- The Shadow move page's sentence for Shadow End says only that the damage "rebounds on the user", so the page cannot give the fraction. The sentence sets `selfCost`, and the fraction and base come from PokeAPI's effect text ("User takes 1/2 of its current HP in recoil."), the source ticket 137 named. The two must agree that a user cost exists, and the build fails if PokeAPI's text gives any user cut but half of current HP, or none.
- The `recoil` marker and the `unnumberedRecoil` special case are gone. Without the page, Shadow End keeps `no-source` markers for `hpCut` and `recoil`.
- Colosseum Shadow Rush is untouched (ticket 144). The build reads only `xd/` rows.
- `docs/limitations.md`, `CHANGELOG.md` and the `hpCut` doc text are updated. `bun test tests` 1628 pass, typecheck clean. `generate`, `docs:check` and the build-manifest hash for `moves/shadow-end.json` need `data/` and run in CI.

Council: round 2 approved, claude 9, gemini 9 (gpt skipped, Copilot credits 18). One minor problem declined. Details in [the report](../assets/143-shadow-end-hp-cut-report.md).

Timing: wall 17m, active 15m, user 0s, wait 1m, blocked 0s | implement 9m, audit 8m (2 rounds) | tools 50 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 145k | cost $1.73 sonnet-5-5 + $0.01 haiku-5-5
