---
type: task
blocked_by: [013-assemble-the-spec, 026-history-core, 020-view-missing-fields, 039-mark-todays-holes]
claimed_by: wfm-all-generations-master-1796607065
assets: []
---

# Build forme and species history

## Question

Ship overlays for forme `types`, `baseStats`, `abilities`, `evYield` and the new `hiddenAbilityUnreleased`, and species `eggGroups`, with leak stripping, effort yield resolution, the Gen 1 Special check, `did-not-exist` markers (`abilities.H` included), side-game `no-source` markers (abilities in Legends: Arceus and Z-A, and Meditite and Medicham Attack at `baseStats.atk`, with Mega Medicham as the sources show) and their history facts. Read [spec.md](../spec.md) section 2.1, 3.1, 4 and 5.

`hiddenAbilityUnreleased` follows [Mark the unreleased hidden abilities @pkmn leaves out](./044-unreleased-hidden-abilities.md): read the `unreleasedHidden` flag per group from the resolved `@pkmn` entry, fail the build on any flag value other than `true`, `false` or absent (such as `'Past'`), and check that the marked set equals the flag set per group. The same check covers `did-not-exist`, `none-in-this-game` and the never-`false` rule.

## Handoff

Branch `t3/forme-species-history-auto-mode-1`, code at `8b324ec`. Context tag `wfm-all-generations-028-1796607065`. **Last audit round: 1.**

**Done.** Implementation complete. Fixture build passes, 1015 tests pass, tsc and release fingerprint `--check` clean, docs:check passed before the last two commits. Gap rows already exist. Mega Medicham: Z-A mod gives Attack 140, so no marker.

**Round 1** (all DISAPPROVE: claude 6, gemini 7, gpt 7). Fixed after it, not yet re-audited:
- flag validated in every present group (claude, gpt blocking)
- `evYield` maps `absent` to `did-not-exist` (claude, gemini blocking)
- check rejects stray `none-in-this-game` and stray `abilities.H` (gemini minor)
- LA and Z-A ability facts, `'Past'` and `none-in-this-game` tests (gemini minor)

Rebuttals to send the claude seat:
- Gens 1-2 `evYield` is `no-source` because their `effortYield` mechanic row reads `not-in-sources`.
- Deleting snapshot H when the resolved entry lacks it is spec 2.1 rule 6 (Koffing: no H, no mark).
- `mega-dimension` Attack marker: it is the Z-A expansion and resolves from the same source.
- Noibat egg fact: `@pkmn` Gen 7 gives `['flying']`; Dragon came in Gen VIII.

**Left.** Council round 2 (diff `git diff f5e977d..HEAD`, exclude `.plan`, `api`, `tests/golden/species.json`), report at `assets/028-forme-species-history-report.md`, resolution, timing close, push, PR against `wayfinder/all-generations-master`.

**Read first.** `scripts/history/formeOverlays.ts`, `scripts/checks/formeHistory.ts`.
