# Sources for missing stats and battle values (ticket 007)

Checked 2026-12-27. Current gaps were read from `.cache/reports/report.json` (2026-12-25) and the local `release-out/pkdex-0.2.0-test.1.tgz`, not only from the older gap reports.

"Found" means an allowed source states the value or rule. "None" means nothing checked gives it. "Unverified" marks what was sampled or inferred.

## Main findings

1. PKHeX's `personal_za` table is at the pinned commit and pkdex does not read it (`PKHEX_GAMES` in `scripts/history/pkhexSource.ts` has no `za`). It holds Alpha moves and Z-A base experience.
2. Because of that, 88 Z-A formes that already have a `baseExperience` differ from the table (Alakazam ships 225, table 250; Aggron 239, table 265). These look like wrong shipped values, not gaps.
3. Showdown now marks 89 of the 90 unknown Champions abilities as `Unobtainable`.
4. Bulbapedia says abilities are "functionally absent" in Let's Go, Legends: Arceus and Z-A. pkdex marks them `present` for Z-A from the za-textport dump ([ADR 0004](../../../../docs/adr/0004-game-datamine-as-a-source.md)). The owner or ticket 013 has to choose.
5. Many gaps the old reports list are closed already: see "Already ships".

## Sources, licences and pins

| Key | Source | Licence | Pin |
| --- | --- | --- | --- |
| PKZ | [PKHeX `personal_za`](https://github.com/kwsch/PKHeX/blob/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/Resources/byte/personal/personal_za), layout in [`PersonalInfo9ZA.cs`](https://github.com/kwsch/PKHeX/blob/cd20cbed02fb817663cd52ee711418a5d4563a4c/PKHeX.Core/PersonalInfo/Info/PersonalInfo9ZA.cs) | GPL-3.0-or-later, numbers only (ADR 0005 approves the personal tables) | commit `cd20cbe` (already pinned); file sha256 `a76968217e23c8bfcb97e8c817568d537904d4c32561f47db52b50b4f4bf5bff` |
| SD | [Showdown `data/mods/champions/abilities.ts`](https://github.com/smogon/pokemon-showdown/commit/53e05fe9fc6f1eaac5ee755ca1a33409f5e95f5b), also in `@pkmn/mods` 0.11.3 | MIT, plain values only | commit `53e05fe9fc` (newer than pkdex's pin `3d2b7c4`); npm 0.11.3 (pkdex has 0.11.2) |
| BP | Bulbapedia through its MediaWiki API | CC BY-NC-SA 2.5. Numbers, rules and official game text only, none of its writing | page revision ids, listed below |

The map says sources with no licence stay out. Nothing here proposes new use of Serebii, Almar's or pret.

## How it was checked

- PKZ: decoded with a throwaway script over the 514 formes of `tables/za-textport-formes.json`. All 514 are flagged present and all six base stats equal the shipped Z-A stats on 514 of 514, so the offsets and form mapping hold. Alpha move numbers all resolve to a pkdex move. They were not compared with a second source (unverified).
- SD: parsed `isNonstandard` and compared with `presence/champions.json`. All 89 marks are among the 90 unknown abilities; the one not marked is `simple`. The `@pkmn/mods` 0.11.3 build has 90 `Unobtainable` strings against 1 in 0.11.2 (string count only).
- BP: read the named pages. Coverage claims from sampled pages say so.

## Stat and name history

| Gap | Result | Source, coverage, check |
| --- | --- | --- |
| Catch rate, friendship, growth rate, gender ratio, height, weight, base experience, hatch cycle history, Gen 1-9 games with PKHeX tables | Already ships | PKHeX personal tables. No overlay where the value does not change. |
| The same fields for Colosseum, XD, Japanese Gen 1 (the parts not already filled) | None | No table of their own. Another game's table is barred by ADR 0005. |
| The same fields for Champions | None | No PKHeX table at HEAD `3937423`; the Champions mod has neither catch rate nor friendship. Other fields not rechecked. |
| The same fields for Z-A | Found (PKZ) | Height, weight, gender, hatch cycles, friendship, catch rate and growth agree with what ships. Only base experience differs. |
| Gen 1 gender state | Not rechecked | |
| Older move, ability and item names (Hi Jump Kick, Faint Attack, Compoundeyes, Thunderstone) | Found (BP) | The first paragraph of each entity page says "spelled X prior to Y". Sampled: High Jump Kick `4651825`, Feint Attack `4638921`, Compound Eyes `4689895`, Thunder Stone `4691624`. `@pkmn` generation data gives none (checked). No single list page found, so one read per renamed entity. Number of renamed entities and full coverage unverified. |
| Bag pocket per game | Found (BP), per generation | `ItemInfobox/BagRow` rows, sampled on Potion `4694654` (Gens I-IX). Side games such as Colosseum, XD and Legends are unverified. |
| Price history | Outside this ticket | Tickets 006 and 012. |
| Splits inside a generation: Emerald and Platinum effect prose | Found | PokeAPI `ability_changelog` and `move_effect_changelog` files, BSD-3-Clause. Held back by decision, not by source. Rows not recounted. |
| Splits inside a generation: move priority, target, flags | None checked | Bulbapedia move pages may state some (unverified). |

## Champions values

| Gap | Result | Source, coverage, check |
| --- | --- | --- |
| Which abilities Champions lacks (90) | Found (SD), 89 of 90 | `Unobtainable` means the simulator's "cannot be had". Whether that counts as `absent` is a rule choice. `simple`: none. |
| Catch rate, base friendship | None | BP Champions `4693396`, Roster Ranch `4652526` (Pokémon are recruited, not caught), Friendship `4675949`; the mod. No page says the mechanic is missing, so "did not exist" would be an inference. |
| Evolution in Champions | None | BP Champions page, Evolution `4685357`: no statement either way. |
| Learnsets of 18 formes | None | Showdown at `3d04c821`: 5 have an empty entry, 13 no entry. Bulbapedia learnset pages not checked. |
| Learn method detail | None | No change found; not rechecked beyond the mod. |

## National Dex presence

| Gap | Result | Source, coverage, check |
| --- | --- | --- |
| Which version groups have a National Pokédex | Found (BP National Pokédex `4694766`) | Gens I-VI and BDSP have it. Sun, Moon, Ultra Sun, Ultra Moon, Let's Go, Sword, Shield, Legends: Arceus, Scarlet, Violet and Z-A do not. The DLC groups follow their base games (inference). Colosseum and XD are already `no-dex`. Champions is not mentioned: none. Gen I and II had one Pokédex mode before the name existed. |
| `introducedIn` of the National Dex record | Found (same page) | The name appears with Ruby and Sapphire. The mode is older, so the value needs a decision. |
| Locations per version group | Outside this ticket | Ticket 006. |

## Z-A and Mega Dimension values

| Gap (count of `no-source` per group) | Result | Source, coverage, check |
| --- | --- | --- |
| Alpha Pokémon moves | Found (PKZ) | 513 of 514 formes, 364 species; only `raichu-mega-y` has none. Needs a field. |
| `baseExperience` of 49 Megas | Found (PKZ) | 49 of 49. |
| `baseExperience` of other formes | Found (PKZ) | 88 shipped values differ (see main findings). |
| Ability slots of new Megas | Found but of little use | In PKZ, 42 of the 49 Megas above hold the base species' slots; 7 differ. Abilities do not work in Z-A. |
| Forme `abilities` / `hiddenAbilityUnreleased` (343) | Found: mechanic absent (BP Ability `4694494`) | Would turn the markers into "did not exist". Conflicts with ADR 0004. |
| Hoopa Unbound and Galarian Stunfisk friendship (50) | Found (PKZ and za-textport) | Needs a per-forme field, not a new source. |
| Move `accuracy` (339) | Found: mechanic absent (BP Z-A battle `4596391`) | "Accuracy and evasion are not present". |
| Move `pp` (339) | Found: replaced by cooldown (BP Z-A battle, Cooldown `4682827`) | |
| Move `effect`, `shortEffect` (339) | Found: official Z-A description (BP move pages, `gameabbrev9\|ZA`) | 15 of 15 sampled Z-A moves had one. Full coverage unverified. It is description text, not mechanics prose (ticket 008). |
| Move `ailments`, `statChanges`, chances | Found in part (BP move pages, `LegendsZAMove` box and description) | Shadow Ball `4685966` gives 20% and 15 s; Outrage `4685121` names confusion; Charm `4684704` gives only a duration. About 340 page reads; coverage unverified. |
| Move `multihit` | Found (BP Z-A move list `4682830`) | Power shows `×N`; 17 base moves. |
| Move `ohko` | Found for Fissure (BP `4680656`: does not knock out in one hit) | Other one-hit moves not checked. |
| Move `drain`, `heal`, `recoil`, `critRatio`, `power`, `type` | Already ships except 2 `critRatio` | The 2: none checked. |
| `hpCut` (337) | Found for 3 moves, rest none | Substitute 1/8 (BP `4681208`). Self-Destruct: official description "The user faints after using this move" (BP `4692572`); Explosion expected the same (unverified). Steel Beam's description gives no fraction; Shed Tail, Curse and crash moves: none. |
| Rogue Mega variant of 7 moves (40, 84, 86, 202, 341, 670, 710) | None | BP list `4682830` still has no Rogue row for any of the seven. |
| Plus Move multiplier | Found (BP Plus Move `4663448`) | 1.2 times damage, 1.3 times when super effective; 25% through protection. |
| Disputed Plus variants (tickets 134, 150) | Not rechecked | |
| Speed-to-cooldown rule | Found (BP Cooldown `4682827`) | Above 25 Speed, 3 s less per 100 Speed; floor 3 s. The page cites a fan video. |
| Unit of cooldown | Found (same page) | Seconds, range 3 to 60. |
| Unit of duration | Found, partly inferred | Shadow Ball's page says 15 s and the list's duration column says 15. One sample matched. |
| Frame rate | Found (BP Cooldown) | 30 per second on Switch, 60 on Switch 2. |
| Unit of range, meaning of 99 | None | BP battle page describes the ranges with no unit. |
| Legacy move table of za-textport | Not a gap | It describes an earlier game. |

## Legends: Arceus move effects

| Gap (count of `no-source`) | Result | Source, coverage, check |
| --- | --- | --- |
| `effect`, `shortEffect` (177) | Found: official description (BP LA move list `4682828`) | 177 of 177 rows have one (checked by script). One page read. |
| `power`, `accuracy` of Spikes, Stealth Rock | Found (BP `4681955`, `4686669`, and the list) | Physical, 40 / 30 / 50 power, 100 accuracy. |
| `power`, `accuracy` of Double Hit | Found: the move has none (BP `4680615`, list) | Listed as a status move that raises damage 50%, which matches Serebii and contradicts the shipped physical category. |
| `critRatio` of 20 moves | None | BP infobox has no crit field; approved Serebii pages do not cover them. |
| `hpCut` of 173 moves | None | No page states "no cost", and ticket 170 ruled silence is not evidence. |
| `ailments`, `multihit`, `ohko`, `statChanges`, `drain`, `heal`, `recoil` (24 to 34) | None for a number | The descriptions say what happens but give no numbers. Treating an unmentioned effect as "none" is a rule choice. |
| Vetoed Rest heal, Head Smash recoil, Draining Kiss drain | None | The two existing sources disagree and the official text has no number. |
| Effects no field can express (Tri Attack, Dire Claw, Mystical Power, Springtide Storm, Power Shift) | Found (BP `LegendsMove` boxes; Tri Attack `4692657`, Mystical Power `4527955`) | A schema gap, ticket 013. Springtide Storm and Dire Claw pages not reread. |
| Obscured and primed states | Not rechecked | Ticket 013. |

## Other gaps from the reports

The five headings do not name these, and tickets 002 to 006 do not clearly cover all of them.

| Gap | Result |
| --- | --- |
| Alpha moves (inventory, Z-A) | Found, PKZ (above). |
| Pokéwalker moves | Found (BP): 27 area pages with species, level and moves (Pokéwalker `4690198`, Refreshing Field `4226404`). One area sampled. Belongs to ticket 003. |
| Blizzard 30% and Swift 100 in Japanese Blue | Found (BP Blizzard `4688191`, Swift `4649338`): both speak of the Japanese Gen I games. |
| Gen 1-2 effort yield | Not a gap: stat experience uses the base stats, which ship (BP Effort values `4685904`, "Stat experience" section; rule text not read line by line). |
| Held items state, Let's Go and Arceus | Found: absent (BP Held item `4694576`). Z-A: none checked. |
| Breeding state, egg groups (Colosseum, XD, Let's Go, Legends) | None checked that states it. |
| Shadow type chart (37 cells) | None for numbers, as before. |
| Colosseum Shadow Rush effect text | Found: official description "An attack that is so harsh, it also hurts the attacker." (BP `4629696`). |
| Weight of Eternatus-Eternamax | None: BP `4677840` shows unknown. |
| Colosseum and XD species, move and item presence; item presence in Let's Go and Legends; BDSP abilities | Not researched. |
