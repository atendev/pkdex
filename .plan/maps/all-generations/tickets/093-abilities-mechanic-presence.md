---
type: task
blocked_by: [091-narrow-roster-ability-presence]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/091-narrow-roster-ability-presence-report.md, ../assets/093-abilities-mechanic-presence-report.md]
---

# Read ability presence through the abilities mechanic

## Question

Build what [Decide ability presence where the forme roster is narrower than the ability table](./091-narrow-roster-ability-presence.md) decided for the `abilities` mechanic. Its Answer lists the build under "Read ability presence through the abilities mechanic": the general rule in the presence build, Let's Go reading every ability `absent` with its coverage source `@pkmn/mods` and a reason citing `mechanics:lets-go-no-ability`, `hasOwnPresenceSource`, Legends: Arceus, Z-A and Mega Dimension set to `not-in-sources`, spec check 43 built for abilities, the second check on `not-in-sources` groups, the golden updates and the new gap row. It does not touch BDSP.

## Answer

Built. `buildGroup` in `scripts/presence/build.ts` reads a new `abilitiesMechanic` input (from `abilitiesMechanics(table)` in `scripts/checks/mechanics.ts`, passed by the presence and granularity steps in `scripts/pipeline/steps.ts`). Where the group's mechanic is `absent`, every ability reads `absent`, and a cited `presence-unknown.json` exception still sets its cell first. Let's Go now reads all 233 abilities `absent`: its abilities coverage cell is `sourced` with source `@pkmn/mods` and a reason that cites `mechanics:lets-go-no-ability`. `hasOwnPresenceSource` in `scripts/presence/sources.ts` returns true for abilities only when the mechanic is `absent` with source `@pkmn/mods`, so `scripts/history/versionGroupGranularity.ts` records Let's Go's ability presence as the group's own, and Gen 1 and 2 (`@pkmn/dex`) and the `not-in-sources` groups stay false. Legends: Arceus, Z-A and Mega Dimension abilities coverage is `not-in-sources` and the kind gets no roster key. Spec check 43 is built for abilities (`presence:43-absent-mechanic`), with a second check that a `not-in-sources` mechanic has no abilities roster key (`presence:43-unsourced-mechanic`), both in `scripts/checks/presence.ts`. `tests/golden/presence.json` and the presence tests are updated, and `gaps.md` has one new row at the bottom (line 83) for the abilities of Legends: Arceus, Z-A and Mega Dimension, pointing to row 23's cause. It sits last so rows 24 to 82 keep their numbers. BDSP is untouched.

Council approved in round 1 (claude 8, gemini 8, gpt 10), with two minor problems declined and one fixed. Details: [report](../assets/093-abilities-mechanic-presence-report.md).

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | setup 6m | tools 73 (0 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 153k | cost $1.85 sonnet-5-5
