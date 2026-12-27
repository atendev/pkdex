# 005: abilities `@pkmn` lacks

Question: does any ability in a group's roster reach the ability writer's keep-current path (`scripts/history/abilityOverlays.ts:30`) where the item writer would write `no-source`?

## Answer

Eight abilities do keep the snapshot when `@pkmn` lacks them, all in generation 9. None of them should read `no-source`, and the kept value is correct. No task ticket.

- The ticket compares the ability writer with the item writer's `no-source`. The item writer writes it only when `lacking`, which is `unread && generation < 9`. Its own comment says "Generation 9 entries it only holds as `Future` keep the snapshot" (`itemOverlays.ts:80-82`, tested for Fling at `tests/history/itemOverlays.test.ts:61`). So in generation 9 the two writers do the same thing.
- Before generation 9 they would differ, but no ability gets there. In generations 3 to 8, `loadBase` returns an entry for every ability `@pkmn` lists as introduced by that generation. Generations 1 and 2 have no abilities.
- In generation 9, eight abilities are `Future` only, so `loadBase` (`base.ts:21`) returns nothing: aura-guard, dragonize, eelevate, fire-mane, mega-sol, piercing-drill, special-order, spicy-spray.
- For those eight the kept value is `@pkmn`'s own. The snapshot is built from that same generation 9 entry (`scripts/build/abilities.ts:25-45`), and `effect`, `shortEffect` and `flags` match it for all eight.
- The `champions` mod only clears `isNonstandard` on these abilities (`special-order` has no mod entry). It carries no text or flags, so reading it after the `continue` loses nothing.

The eight reach the path in `champions`, `legends-za` and `mega-dimension`. That reach, and the count of 8 among 228 `champions` roster abilities, comes from a build over trimmed fixtures and is not confirmed by a full build.

## Why this does not depend on the fetched data

The ability list is `@pkmn`'s own (`abilityCandidates`, `scripts/build/abilities.ts:14-16`), and both checks below read only `@pkmn`. Rosters only decide which groups see the eight.

## Method

1. Generations 3 to 8: for each, every `Dex.forGen(g).abilities.all()` entry with `gen <= g` and `num > 0` was passed to the repo's `loadBase(g)`. None came back undefined.
2. The eight: every generation 9 `Future` ability, compared field by field with `abilities/<id>.json` from a fixture build of the repo's pipeline, and with the `champions` mod.
3. Group list and roster sizes: a probe over the fixture build's rosters with `hasOverlayPlace`. The roster figures come from trimmed fixtures, not a full build.

## Check output

```
gen9 future 8
aura-guard effect/shortEffect/flags equal the @pkmn entry; champions mod {inherit, isNonstandard: null}
dragonize, eelevate, fire-mane, mega-sol, piercing-drill, spicy-spray: same as aura-guard
special-order: effect/shortEffect/flags equal; no champions mod entry
gen 3, 4, 5, 6, 7, 8: introduced abilities loadBase returns undefined for: none
```

## Left as is

- The ability writer has no `no-source` branch. A later `@pkmn` that marked an older ability `Future` would keep the snapshot with no marker. None does today.
- No test covers the ability writer's missing-entry branch. The only test that calls `buildAbilityHistory` (`tests/history/itemOverlays.test.ts:114`) checks text per generation and redaction.
