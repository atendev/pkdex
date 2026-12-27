---
type: task
blocked_by: [091-narrow-roster-ability-presence, 092-bdsp-formes-presence]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/091-narrow-roster-ability-presence-report.md]
---

# Scope BDSP abilities by their carriers

## Question

Build what [Decide ability presence where the forme roster is narrower than the ability table](./091-narrow-roster-ability-presence.md) decided for BDSP, as its Answer describes under "Scope BDSP abilities by their carriers". One carrier-scope helper parameterized by group, mod dex and mod ability rows replaces `createScope`'s Champions branch and serves `champions` and `brilliant-diamond-shining-pearl`, so the BDSP abilities cell becomes `partial`. Add the tests, the goldens and roster counts taken after [Read BDSP formes presence from the mod's learnsets](./092-bdsp-formes-presence.md), the gap row for BDSP's uncarried abilities, and the CONTEXT.md and schema-doc change.

## Answer

`createScope`'s Champions branch is now `createCarrierScope(group, formes, abilityRows)` in `scripts/presence/sources.ts`, built for `champions` and `brilliant-diamond-shining-pearl` alike. A BDSP ability is in scope where a present or unobtainable BDSP forme carries it through the `gen8bdsp` mod dex, or where the mod's own ability row has a non-null `isNonstandard`. The BDSP abilities cell in `tables/presence-coverage.json` is `partial`. Counts after [Read BDSP formes presence from the mod's learnsets](./092-bdsp-formes-presence.md): 159 present, 9 absent (the nine `Past` marks) and 150 `unknown`, of which 51 are Generation 9 (read `future` by a query) and 99 are Generation 8 or earlier. `tests/presence/rosters.test.ts` pins these counts, the nine marks, the 14 abilities ticket 091 named and the scope rules, and `ScopeContext.abilityRows` is now per group. One gap row for the 99 is appended to `gaps.md`. The `CONTEXT.md` sentence, the `src/records.ts` doc comment and the regenerated schema page and API report name both groups. The schema fingerprint is unchanged. See the [decision report](../assets/094-bdsp-abilities-carrier-scope-report.md).

Timing: wall 8m, active 7m, user 0s, wait 1m, blocked 0s | implement 4m, audit 3m (1 round) | tools 64 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 145k | cost $1.88 sonnet-5-5 + $0.01 haiku-5-5
