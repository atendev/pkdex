---
type: grilling
blocked_by: [1]
claimed_by: wfm-deepening-master-1798100375
---

# Which module owns source precedence for move and forme values?

## Question

`scripts/history/compare.ts` layers sources and compares table values, then the writers apply precedence again (`formeOverlays.ts:147-156`, `moveOverlays.ts:314`). Z-A move power and type are laid on in both (`compare.ts:269`, `moveOverlays.ts:293`). Decide whether one module should decide value, source and disagreements, keeping the order of ADR 0004 and 0005, and add the build tickets. Also settle whether `put` (`formeOverlays.ts:141-143`) and the Colosseum species branch (`:242-243`) may leave a stale overlay when a higher source equals the snapshot.

## Answer

The resolver owns it: `resolveHistory` in `scripts/history/compare.ts`, with `resolveValue` in `resolve.ts` as its private core. It decides the value, the winning source and the disagreements for every field that more than one source can give. The writers stop choosing between sources. They add the mechanics markers and compare each settled value with the snapshot once.

**What it returns.** Per kind, id, version group and field path, `{ value, source }`. An entry exists for every place a source spoke, whether or not it equals the snapshot. No entry means the snapshot stands. A source that has the entity but no value for an optional field settles as `value: undefined`, which ships as `none-in-this-game`. Records with no Showdown id or no `@pkmn` entry are settled from the tables too, which today only the writers do.

**Order, lowest to highest:**

1. Fill: Almar for Colosseum, pret's base friendship, the Red and Blue row borrowed for the Japanese groups, and the Legends: Arceus numbers and effects from Serebii, PKHeX's PP table and Bulbapedia. A fill speaks only where nothing above it that counts gives a value.
2. `@pkmn`'s value for the generation, or PokeAPI's current effort yields where `@pkmn` has none.
3. PokeAPI's value where a conflict entry names it the winner.
4. PokeAPI's difference from the reference group.
5. The group's pinned mod. For Champions PP this is the mod's number through its own PP formula, with Serebii's page above it.
6. The Z-A datamine (ADR 0004).
7. The game's own table, PKHeX or XD (ADR 0005).

In an unsourced place (the `UNSOURCED_*` lists, plus Legends: Arceus effort yields) layers 2 to 4 do not count, because the inherited value is known not to be the game's. With nothing else there, the settled value is a `no-source` marker. The lists move to the resolver.

The one change of order is Almar. The code lays it over everything, and ADR 0005 says it only fills. No built value depends on it: PKHeX and XD have no Colosseum row, and pret's friendship is Generation 2 only. Each fill covers its own places, so two fills for one place is an error, not a rank.

**Legends: Arceus.** The resolver settles type and category first, because a Serebii row must fit them, then asks the existing readers (`arceusEffects.ts`, `arceusNumbers.ts`) for the fills. This is the only field order inside the resolver.

**What stays in the writers.** The mechanics markers, which ask the settled `source` whether a game table spoke (for egg groups, the Z-A datamine counts too). `hiddenAbilityUnreleased`, which follows from the mechanics and the settled hidden slot. The replacement of the snapshot's own values by the Scarlet and Violet table. Fields with one possible source and no snapshot value (`styles`, the Z-A timings, `plusMove`, `rogueMega`), which never go through the resolver.

**Disagreements** stay exactly the set reported today. The ones between the two Legends: Arceus pages are already reported, by the `moves-history` step, and only move. A table or mod is compared with what it replaces. Fills are not compared, and the Champions PP pair is already held equal by `serebii:champions-pp-rule`. `granularity` follows from which layers are the group's own, in place of the hand lists and `onOwnValue`, and the shipped value does not change.

**Stale overlays** are never allowed. `CONTEXT.md` already says no overlay field equals its snapshot value, and a superseded value is wrong for the same reason. Both places the question names can leave one, but neither does today: in a build with real PKHeX, XD, pret, Almar and Z-A data, none of about 102,000 writes met a field already written. Settling once and comparing once removes the case, so there is no separate fix. The count covers today's data only. The rule rests on the design and the build ticket's test.

**Excluded:** one module per entity that resolves and writes (conflicts, overrides and the type chart would still need the resolver), removing only the double Z-A read (tables, fills and markers would stay split), wider comparisons (172 Legends: Arceus values differ from `@pkmn`, but `@pkmn` is known not to hold that game's values), and an ADR (the order is already in ADR 0004 and 0005). `CONTEXT.md` gains "Settled value" and "Unsourced place".

**Build tickets:** two, with full text in the [decision report](../assets/002-precedence-owner-for-move-and-forme-values-report.md#build-tickets). "Type the pipeline step inputs and load each reader once" should also wait for both.

Timing: wall 6m, active 6m, user 0s, wait 0s, blocked 0s | grill 4m, audit 1m (2 rounds) | tools 52 (4 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 175k | cost $2.38 opus-5-6 + $0.02 haiku-5-5 + $0.12 sonnet-5-5
