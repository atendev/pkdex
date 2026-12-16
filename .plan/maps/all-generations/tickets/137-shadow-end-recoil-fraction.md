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

**Authority.** PokeAPI's effect text (`curated-database`) is the highest tier that states the fact. Bulbapedia's Shadow End page (revision 4375563) agrees and adds the Rock Head behaviour. XD-Code gives no value for this field: effect 48 names the routine the move enters, and the base (current HP) and the Rock Head behaviour show that the game handles Shadow End apart from that routine. No higher tier is overruled. The build fill reads the number from Bulbapedia's Shadow End page under the ADR 0005 reading rules. A build check pins a parse of PokeAPI's "1/2 of its current HP" and fails the build, naming both values, if the extracted pair (fraction, base) differs.

**Field.** `recoil` stays a fraction of damage dealt. Shadow End gets no `recoil`, as Steel Beam and Mind Blown get none under `@pkmn`, and its HP loss goes in the HP-cut field of [Add schema fields for Shadow Half's HP cut, Shadow Sky's weather and Shadow Shed's screen removal](./136-shadow-half-sky-shed-schema-fields.md), as an entry `{ target: 'user', fraction: [1, 2], of: 'current' }`. The `no-source` marker stays until the change that adds that entry, so no build ships Shadow End with no self damage.

**Constraints on ticket 136.** Its HP-cut field must be a per-version-group history field. It must hold a list of `{ target: 'user' | 'all', fraction, of: 'current' | 'max' }` entries, and must define "current" as HP when the effect applies, after the move's damage. Shadow Half is `all`, 1/2, `current`.

**Done here.** The comment in `scripts/history/xdCode.ts` said Struggle's Generation 3 entry has no recoil. That was false: `pkmnMoveEffects(…, 3, 'xd')` gives `[1, 4]` for Take Down, Submission and Struggle. The comment now gives the real reason effect 48 is not read.

**Excluded.** `recoil: [1, 2]`, because `recoil` is a fraction of damage dealt. Reading effect 48 as 1/4, because the game does not apply it to this move. A gap row, because sources supply the value. TeamOrre/xd-decomp, which is not an approved source. Rock Head's non-interaction gets no field and is recorded in the report only.

Surfaced: Fill Shadow End's self HP cut from its Bulbapedia page (blocked by 136). Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page (blocked by 136).
