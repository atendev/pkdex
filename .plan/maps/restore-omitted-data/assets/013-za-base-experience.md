# Z-A base experience: which value is right (ticket 013)

Checked 2026-12-27 against PKHeX `personal_za` (commit `cd20cbe`, sha256 `a76968217e23...`), za-textport `Raw/personal_array.json` (commit `0eb14d7`, sha256 `55a2416a41f9...`) and `release-out/pkdex-0.2.0-test.1.tgz`, for the 514 formes of `tables/za-textport-formes.json`. The scripts were throwaway.

| Shipped value for Legends: Z-A | Formes |
| --- | --- |
| Equals `personal_za` | 377 |
| Differs | 88: 58 ordinary formes and 30 Megas |
| Has none (`no-source`) | 49 Megas |

**`personal_za` is right and the 88 shipped values are wrong for Z-A.** The za-textport dump stores no final value, but it stores the parts: the base stats, `EvoStage` and `BaseEXPAddend`. `ceil(base stat total x 0.2, 0.35 or 0.5 for stage 1, 2 or 3) + addend` equals `personal_za` on 514 of 514 formes. The addend is not 0 on 3 formes. The rounding was found by trying: rounding half up matches only 432. So two separate extractions of the game agree.

**Cause.** No Z-A source is read for the field, so the group has no history entry and a reader gets the current value, which PokeAPI took from an older game. For 22 of the 58 ordinary formes, pkdex already ships the Z-A number for another game. Alakazam ships 225, has 250 in Z-A. Aggron ships 239 and already has 265 for Sword and Shield.

The error is up to 35 points in the rows looked at, and 1 point on others, such as Aerodactyl (180, should be 181).
