---
type: task
blocked_by: [013-assemble-the-spec, 015-upgrade-pkmn-packages]
claimed_by: wfm-all-generations-master-1796511338
assets: []
---

# Build the version group source layer

## Question

Load history sources and resolve a value per version group, with nothing shipped yet: `Dex.forGen`, the PokeAPI version-group difference against the reference group, the `@pkmn/mods` and `@pkmn/sim` mods, and upstream `gen9legends` fetched at a pinned commit into the source cache and manifest, parsed as data. Add `exceptions/history-conflicts.json` with the new key form and the known entries, the simulator-devices table, the conflict checks, the ban on patch-state mod citations and the granularity record. The `gen9legends` learnsets are parsed for presence only and never resolve a value or ship ([Settle where Z-A learnsets come from](./036-za-learnset-source.md)). Read [spec.md](../spec.md) section 2, 3 and 12.2.

This ticket was split after four handoffs. A draft with most of the code is on branch `t3/version-group-source-auto-mode-5` at `741cf66`, and its `## Handoff` section describes the state. What is left here: sort the 157 history conflicts into comparison bugs and real differences, fix the bugs, write `exceptions/history-conflicts.json` for the real ones, fix the unused `unknown-type-chart` device row, add the `blue-japan` Blizzard and Swift gap rows, test `compare.ts`, and get the full build and tests passing. Comparing move category and target moved to [Compare move category and target by version group](./042-compare-category-and-target.md).

## Handoff

Branch `t3/version-group-source-auto-mode-7` (pushed). Audit: no council round yet (0 of 5).

Done this thread (`a178cc6`):
- Triage bugs 1 to 5 and 7 fixed. Bug 6 settled: an absent ability slot is `null`, so slot presence is compared, resolved and removable.
- `eggGroups` resolved per group from Gen 2 into `values.species`, compared at scarlet-violet. History step outputs `historyGranularity`. Dead forme PokeAPI difference removed.
- Milotic cause found: below Gen 5, `@pkmn/dex` runs `delete species.abilities.H` on data shared with later gens. `base.ts` primes Gens 5 to 9 first, which is NOT enough yet.
- Probe: typecheck clean, 184 conflicts, 0 device findings.

Left, in order:
1. Finish Milotic: `forme:milotic:abilities.H:black-2-white-2` still reads null (fresh Gen 5 dex has Cute Charm; a Gen 4 read first removes it). Try cloning abilities during priming. Add a test.
2. `tests/history/devices.test.ts` "ships the tabled values" fails (new `move.power` rows show as stale). 25 of 26 history tests pass.
3. Write `exceptions/history-conflicts.json` (`{entries:[{key,reason,added}]}`; `@pkmn` wins all; no patch-state mod names; spec 2.2, appendix G 86, 87). New since triage: totem slot 1 and H, Gourgeist/Pumpkaboo, cap Pikachu, Koffing, Weezing, Tapus, Darmanitan Zen H.
4. Gap rows in `assets/gaps.md`: `blue-japan` Blizzard, Swift.
5. Tests for `compare.ts`; `bun test tests`; full offline build.
6. Verify Bide and Curse device citations.
7. Council audit, report `assets/023-version-group-sources-report.md`, timing close, resolution (delete this section), push, PR against `wayfinder/all-generations-master`.

Surface as ticket: `@pkmn` 0.10.15 flags no `unreleasedHidden` for Milotic Gen 5 and gives Koffing, Weezing (Gens 5 to 7) and Tapus (Gen 7) no H, against spec 2.1 rule 6.

Report choices: priority and egg groups compare at scarlet-violet only; null PokeAPI pp skipped; abilities from Gen 3, H from Gen 5, slot S skipped.

Notes: `[skip ci]`, no co-author trailer. Copy `.cache/sources` from worktree `t3-0e36d222-9c22cc6226bf5a74`; `bun install --frozen-lockfile`. Probe: `bun run build --offline --only history` (15MB output, parse it).

Read first: ticket, triage file, `scripts/history/compare.ts`, `base.ts`.
