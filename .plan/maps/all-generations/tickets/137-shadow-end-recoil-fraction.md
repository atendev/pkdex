---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1797405382
assets: [../assets/125-shadow-move-effects-report.md, ../assets/137-shadow-end-recoil-fraction-research.md, ../assets/137-shadow-end-recoil-fraction-report.md]
---

# Settle Shadow End's recoil fraction from XD's effect 48 text

## Question

[Fill the five Shadow move effects from Bulbapedia](./125-shadow-move-effects.md) leaves Shadow End's `recoil` as `no-source`. XD's effect 48 text names the recoil but the fraction is not clear from the table. Settle the fraction and which source has the authority for it.

## Answer

Shadow End's self damage in XD is **half of the user's current HP**, not a fraction of the damage dealt, and Rock Head does not stop it. It is not the 1/4 that XD's effect 48 gives Take Down, Submission and Struggle.

**Authority.** PokeAPI's effect text (`curated-database`) is the highest tier that states the fact. No `game-data` source states it: pret has no Colosseum or XD project (its pinned repos are pokered, pokegold, pokecrystal, pokeemerald and pokefirered), PKHeX is read only for personal tables and one Legends: Arceus PP table, and XD-Code gives an effect number, not a value. Bulbapedia's Shadow End page (revision 4375563) agrees with PokeAPI and adds the Rock Head behaviour. Effect 48 gives 1/4 of the damage dealt on every ordinary move that uses it, and Rock Head blocks it on Take Down. Both sources give a different base (current HP), and Bulbapedia says Rock Head does not block it, so the effect-48 routine alone cannot produce what they describe. The mechanism that makes Shadow End differ is inferred, not read, since no approved source holds XD's battle code. No higher tier is overruled. The build fill reads the number from Bulbapedia's Shadow End page under the ADR 0005 reading rules. A build check pins a parse of PokeAPI's English effect text, "User takes 1/2 of its current HP in recoil.", and fails the build, naming both values, if the extracted pair (fraction, base) differs.

**Field.** `recoil` stays a fraction of damage dealt. Shadow End gets no `recoil`, as Steel Beam and Mind Blown get none under `@pkmn` (`Dex.forGen(9)` gives each `mindBlownRecoil: true` and no `recoil`), and its HP loss goes in the HP-cut field of [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md), as an entry `{ target: 'user', fraction: [1, 2], of: 'current' }`. The `no-source` marker stays until the change that adds that entry, so no build ships Shadow End with no self damage.

**Constraints on ticket 136.** Its HP-cut field must be a per-version-group history field. It must hold a list of `{ target: 'user' | 'all', fraction, of: 'current' | 'max' }` entries, and must define "current" as HP when the effect applies, after the move's damage. Shadow Half is `all`, 1/2, `current`.

**Done here.** The comment in `scripts/history/xdCode.ts` said Struggle's Generation 3 entry has no recoil. That was false: `pkmnMoveEffects(…, 3, 'xd')` gives `[1, 4]` for Take Down, Submission and Struggle. The comment now gives the real reason effect 48 is not read.

**Excluded.** `recoil: [1, 2]`, because `recoil` is a fraction of damage dealt. Reading effect 48 as 1/4, because the game does not apply it to this move. A gap row, because sources supply the value. TeamOrre/xd-decomp, which is not an approved source. Rock Head's non-interaction gets no field and is recorded in the report only.

Surfaced: Fill Shadow End's self HP cut from its Bulbapedia page (blocked by 136). Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page (blocked by 136).

## Handoff

Branch `t3/shadow-end-recoil-fraction`, the `wip:` commit after `216f121`. Grilling is finished (two rounds, decisions in the report). The `## Answer` above, the report and the research asset are written. The xdCode.ts comment fix is done, and the XD and Bulbapedia Shadow tests pass (38).

Council round 1 of 5 used (auto mode, two seats: gpt skipped, Copilot credits 18 <= 20). claude: DISAPPROVE, score 7, three minor problems, all fixed after round 1: (1) no `game-data` source was named as checked, so pret's five repos and PKHeX's personal tables are now named; (2) "the game handles End apart from effect 48" was stated as fact, so it is now marked as an inference; (3) the Steel Beam and Mind Blown claim lacked evidence, so `mindBlownRecoil: true` with no `recoil` is now cited. gemini (`gemini-4-neon`): no reply. It was cancelled by mistake while still working, after a wait timed out. That counts as a seat failure, and one retry is left.

Left, in order:
1. Round 2: rebuild the diff with `git diff wayfinder/all-generations-master`, send the claude seat its three fixed rows plus the changed hunks, and send the gemini seat the round 1 brief with the full diff (its retry). Wait for the delegate inside the turn.
2. On APPROVE, fill the report's `## Audit` section and commit it.
3. Push, skip CI, run the Timing close, delete this section, and commit and push the resolution.

Read first: this ticket, `../assets/137-shadow-end-recoil-fraction-report.md`, and the `scripts/history/xdCode.ts` diff.
