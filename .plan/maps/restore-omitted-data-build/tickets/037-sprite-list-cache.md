---
type: task
blocked_by: [038-real-build-golden-records, 040-release-test-gaps]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T10:34:00Z
---

# Refetch the cached sprite list before release

## Question

The cached sprite list (6616 files) has no `home` sprites, so one sprite URL test fails against a local `data/` build. Refetch it, rebuild, and confirm that the test passes.

## Done when

- [ ] A full local build has `home` sprites and the whole test run passes.

## Handoff

Branch `t3/refetch-sprite-list-cache`. Not resolved: "the whole test run passes" waits on tickets 038 and 040.

Done:

- `bun run build --refresh sprites` refetched the list: PokeAPI/sprites `98a4cf94388cbe17071e060640be8a217a1c7a93`, 107,982 files, 3,258 under `pokemon/other/home/`. The old one (`97d1af6e…`) had 6,616 and none; why is not known.
- Copied into the main checkout's `.cache/sources/sprites/`.
- `tests/client/real.test.ts` passes. Full run: 2,277 pass, 1 skip, 1 fail.
- `data/` was built with `bun run golden --write --offline --out data`, because a normal build stops on six golden records (038). `tests/golden` was restored before testing.
- The one failure is `pack.test.ts` (040): `INDEXED_TYPES` lacks `battle-facilities`, `shops` and `special`. With the three added, it and `gates.test.ts` pass (`.cache/pack-037.log` in this worktree). The edit was not kept.

Left, once 038 and 040 are merged:

1. `bun run build`, then `bun test tests`.
2. Resolve with an `## Answer` and delete this section.

Council round 1 (of 5): claude (opus) DISAPPROVE 6, blocking: the done condition is not met (open). Its minor point, no log for the pack test claim, is fixed. The GPT seat did not spawn (`gpt-6.1-sol` not offered) and Gemini had no quota.
