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

## Answer

Refetched the list with `bun run build --refresh sprites`. The old list (PokeAPI/sprites `97d1af6e…`, 6,616 files) had nothing under `pokemon/other/home/`; the new one (`98a4cf94388cbe17071e060640be8a217a1c7a93`, 107,982 files) has 3,258. Why the old list was short is not known. The new list was also copied into the main checkout's `.cache/sources/sprites/`.

After merging the work of tickets 038 and 040, a normal `bun run build` passes and writes `data/`, and `bun test tests` then gives 2,285 pass, 1 skip, 0 fail, including the `home` sprite URL test in `tests/client/real.test.ts`. Type check and `bun run docs:check` pass. No tracked code or data changed.

The build also rewrote `manifests/`. Those changes were discarded: rebuilding and committing the manifests is [ticket 034](./034-fresh-source-manifests.md), so the committed one still records the old sprite commit.
