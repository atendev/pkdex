# 190: Z-A HP costs on Bulbapedia move pages

Source: Bulbapedia MediaWiki API (`action=parse`, `prop=wikitext`), fetched with User-Agent `research-client`, one request per second. Quotes are the rendered text with links and templates stripped.

## Table

| Move | Bulbapedia page | Z-A HP cost stated? | Z-A text on page |
|---|---|---|---|
| Substitute | https://bulbapedia.bulbagarden.net/wiki/Substitute_(move) | Yes: 1/8 of max HP | Explicit Z-A subsection |
| Shed Tail | https://bulbapedia.bulbagarden.net/wiki/Shed_Tail_(move) | No | Category and TM only |
| Curse | https://bulbapedia.bulbagarden.net/wiki/Curse_(move) | No | Z-A infobox template only (type, cooldown 15, charge 1) |
| Steel Beam | https://bulbapedia.bulbagarden.net/wiki/Steel_Beam_(move) | No | TM157 and category only |
| Self-Destruct | https://bulbapedia.bulbagarden.net/wiki/Self-Destruct_(move) | No | Z-A template only (power 200, cooldown 15, charge 60) |
| Explosion | https://bulbapedia.bulbagarden.net/wiki/Explosion_(move) | No | Z-A template only (power 250, cooldown 15, charge 50) |
| Super Fang | https://bulbapedia.bulbagarden.net/wiki/Super_Fang_(move) | No | Z-A template only; the generic description says it halves the target's HP |
| Leech Seed | https://bulbapedia.bulbagarden.net/wiki/Leech_Seed_(move) | No | Z-A template only (type Grass, cooldown 12, charge 20) |

## Quotes

Substitute, https://bulbapedia.bulbagarden.net/wiki/Substitute_(move), section "Pokémon Legends: Z-A" under Generation IX:
> In Legends: Z-A, Substitute's health cost is 1/8 of the user's maximum HP. When used, it creates a substitute doll in front of the user to serve as an obstacle.

Substitute, same page, Effect section for the main games (for contrast):
> By giving up 25% of its maximum HP (rounded down) ...

Steel Beam, https://bulbapedia.bulbagarden.net/wiki/Steel_Beam_(move), Effect (not Z-A-specific):
> Steel Beam inflicts damage, and the user takes damage equal to half of its maximum HP rounded up (unless it has Magic Guard).

Spikes, https://bulbapedia.bulbagarden.net/wiki/Spikes_(move), section "Pokémon Legends: Z-A" (entry hazard, no fraction given):
> Like all entry hazard moves reimagined for Z-A, Spikes deploys its projectiles in a fan-shaped area in front of the user. Enemies take damage upon making contact with the caltrops and repeatedly if they stay inside the hazard for an extended period of time. Flying-types, even if they make visible contact, will not take damage from Spikes.

Leech Seed, https://bulbapedia.bulbagarden.net/wiki/Leech_Seed_(move), description (generic, not Z-A-specific):
> Plants a seed on the target. The seed slowly drains the target's HP for the attacker.

## Status-effect pages

- Leech Seed: Bulbapedia has no separate status page. The move page gives no per-tick fraction for Z-A.
- Spikes: the Z-A text above gives no per-tick damage fraction.
- Bind (move), https://bulbapedia.bulbagarden.net/wiki/Bind_(move): no Z-A mention.
- Bound, https://bulbapedia.bulbagarden.net/wiki/Bound: no Z-A mention.

Result: no Bulbapedia page gives a Z-A per-tick fraction for Leech Seed or Binding/Bound.

## Shed Tail, Effect (Bulbapedia, not Z-A-specific)

> Shed Tail creates a at the cost of half of the user's maximum HP (rounded up), then switches the user out. The created substitute has 1/4 of the user's maximum HP.

(The rendered page has a stripped link before "substitute"; the sentence is quoted as the API text gives it.)

## Serebii fallback (Bulbapedia silent on Z-A HP cost)

Bulbapedia gives no Z-A HP-cost sentence for Shed Tail, Steel Beam, Curse, Self-Destruct, Explosion, Super Fang or Leech Seed. Serebii has no per-move Z-A pages; its Z-A attack list is https://www.serebii.net/legendsz-a/attacks.shtml (a list, not a move page). Its Z-A text for these moves:

- Substitute: "The user sacrifices a small amount of HP to create a substitute for itself." (no fraction)
- Shed Tail: "The user creates a substitute for itself using its own HP before rushing back to its Trainer." (no fraction)
- Steel Beam: "The user will also take some damage." (no fraction)
- Curse, Self-Destruct, Explosion: no HP cost stated (Self-Destruct and Explosion: "The user faints after using this move.")
- Super Fang: "The damage dealt by this move depends on targets' HP." (target HP, not a cost)
- Leech Seed: "The user plants seeds that will slowly but continually absorb HP from targets and restore the user's HP." (no fraction)
- Spikes: "The spikes will damage susceptible opposing Pokémon that make contact with them." (no fraction)

## Open gaps

- Bulbapedia's Z-A HP cost for Shed Tail and Steel Beam is not given; only the main-game cost (half max HP) appears.
- Leech Seed and Spikes per-tick fractions in Z-A: none found on Bulbapedia or Serebii.
- Binding/Bound: Bulbapedia's Bind (move) and Bound pages have no Z-A text. No Serebii Z-A status page was checked.
- Serebii was consulted only through its Z-A attack list (attacks.shtml) and index, not per-move pages, because none exist under /legendsz-a/.
