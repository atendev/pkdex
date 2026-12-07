---
type: task
blocked_by: [027-move-history, 028-forme-species-history, 029-ability-item-history]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Write version group granularity to version-groups.json

## Question

Write `granularity` on each record in `version-groups.json`, once move, forme and ability and item history exist. Surfaced by [Build move history](./027-move-history.md).

## Handoff

Branch `t3/version-group-granularity`, wip commit 43ab19d. No audit round yet (next is round 1).

Done: `scripts/history/versionGroupGranularity.ts` (`buildGranularity`), `hasOwnPresenceSource` in `scripts/presence/sources.ts`, `GranularityRecord.fieldsIn`, pipeline step `version-group-granularity` (version-groups step now outputs `versionGroupSnapshots`), schema and `VersionGroup.granularity`, api report, docs page, schema test fixture. tsc clean before the test fixture edit; 1016 pass, 4 fail then (api report, docs page, schema fixture now fixed).

Left, in order:
1. Fix `the CI history fixture build > each history check fails on a broken copy` (tests, history fixture).
2. Manual fill: in `applyManualFill` (scripts/pipeline/manualFill.ts), an applied group-keyed fill adds `kind.field` to that group's `granularity` (a hand override for the group).
3. Tests for `buildGranularity`: resolver paths cut to the field, mod keys, item.price, presence kinds, `not-in-sources` omitted, every key is a real `@history` field. Run a real or fixture build and eyeball `version-groups.json` (check spec examples: legends-arceus move.pp absent).
4. Checks: `bun test tests`, tsc, release fingerprint `--check`. After `build:fixtures`, move data/ away and `git checkout src/generated/encounters.ts`.
5. Council round 1, report, timing, resolution, push, PR to `wayfinder/all-generations-master`.

Judgment calls to put in the report: presence `unknown` exceptions do not count, `present` ones do; Shadow groups' `presence.moves` counts; PokeAPI item game indexes and DLC copies of a base with no mod do not.

Possible surfaced ticket (unverified): ruby-sapphire, firered-leafgreen and others have mod `Items`/`Abilities` `isNonstandard` rows that the presence builder never reads (only champions and BDSP items use the mod).

Read first: the new module, then `git show 43ab19d --stat`. Repo cwd rules are in the master's brief.
