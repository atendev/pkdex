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

## Answer

Formes now ship `history` for `types`, `baseStats`, `abilities`, `evYield` and `hiddenAbilityUnreleased`, and species ship it for `eggGroups`. Each version group where the entity is present holds only the fields that differ from the snapshot.

- `scripts/history/formeOverlays.ts` builds the overlays. The group's mechanics row decides every marker, so a `@pkmn` value for a mechanic the game lacks is never written. `absent` gives `did-not-exist` and `not-in-sources` gives `no-source`.
- `evYield` takes the `pokemonstatpast` row up to its generation, else the current yield. Gens 1-2 read `no-source`.
- `hiddenAbilityUnreleased` follows the resolved `@pkmn` `unreleasedHidden` flag per group. Any value other than `true`, `false` or absent fails the build.
- Meditite and Medicham `baseStats.atk` is `no-source` in Legends: Z-A and Mega Dimension. Mega Medicham ships Attack 140 from the Z-A mod.
- `scripts/checks/formeHistory.ts` adds `history:gen1-special` and `history:hidden-mark`.

[Decision report](../assets/028-forme-species-history-report.md).

Timing: wall 28m, active 24m, user 0s, wait 2m, blocked 0s | setup 4m, implement 8m, audit 13m (2 rounds) | tools 181 (4 subagent) | limits 0, compactions 0, handoffs 2 | ctx peak 151k | cost $4.20 sonnet-5-5 + $0.03 haiku-5-5
