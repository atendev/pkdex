/** The introductions of the stat and battle rule pages. `tests/docs/ruleExamples.test.ts` computes every worked example from the data. */
export function statRulesIntro(): string[] {
  return [
    'Read it through `dex.statRules.get()`. pkdex ships no calculator: the formulas below use the constants of the rule that names the version group. `floor` rounds down, `B` is the base stat, `L` the level and `N` the nature multiplier.', '',
    'The stat experience a defeated Pokémon gives in Generations 1 and 2 is its base stats. Legends: Arceus trains effort levels, whose multipliers are in [effort level rules](./effort-level-rules.md). Numbers no source states hold a `no-source` marker.', '',
    '## Formulas', '',
    '### `generation-1` (Generations 1 and 2)', '',
    '```', 'bonus = floor(min(255, ceil(sqrt(statExperience))) / 4)', 'core  = floor(((B + DV) * 2 + bonus) * L / 100)', 'HP    = core + L + 10', 'other = core + 5', '```', '',
    'Base 35, DV 7, stat experience 22850 at level 81: the bonus is `floor(152 / 4) = 38`, the core `floor(122 * 81 / 100) = 98`, and HP is `98 + 81 + 10 = 189`.', '',
    '### `standard` (Generation 3 on, Colosseum, XD and Legends: Z-A)', '',
    '```', 'core  = floor((2 * B + IV + floor(EV / 4)) * L / 100)', 'HP    = core + L + 10', 'other = floor((core + 5) * N)', '```', '',
    'A species whose base HP is `oneHpBaseStat` (1) has 1 HP.', '',
    'Base HP 108, IV 24, EV 74 at level 78: the core is `floor(258 * 78 / 100) = 201` and HP is `289`. Base Attack 130, IV 12, EV 190 with a raising nature: the core is `floor(319 * 78 / 100) = 248` and Attack is `floor(253 * 1.1) = 278`.', '',
    '### `lets-go`', '',
    '```', 'core  = floor((2 * B + IV) * L / 100)', 'HP    = core + L + 10 + AV', 'F     = 100 + floor(10 * friendship / 255)', 'other = floor(floor(floor((core + 5) * N)) * F / 100) + AV', '```', '',
    'Base Attack 55, IV 31, AV 20 at level 50 with friendship 255 and a raising nature: the core is `70`, the nature gives `floor(75 * 1.1) = 82`, `F` is `110`, and Attack is `floor(82 * 110 / 100) + 20 = 110`.', '',
    'CP is `min(10000, floor(statSum * 6 * L / 100) + floor(avSum * (4 * L / 100 + 2)))`, where `statSum` adds the six stats without awakening values and `avSum` the awakening values. A stat sum of 400 and 60 awakening values at level 50 give `1200 + 240 = 1440`.', '',
    '### `legends-arceus`', '',
    '```', 'ELB   = round((sqrt(B) * M + L) / 2.5)', 'HP    = floor((L / 100 + 1) * B + L) + ELB', 'other = floor(floor((L / 50 + 1) * B / 1.5) * N) + ELB', '```', '',
    '`M` is the multiplier of the stat\'s effort level. Base HP 100 at level 50 and effort level 0 (`M` 0): `floor(1.5 * 100 + 50) = 200`, ELB is `round(50 / 2.5) = 20`, and HP is `220`.', '',
    '### `champions`', '',
    '```', 'HP    = B + SP + 75', 'other = floor((B + SP + 20) * N)', '```', '',
    'Every Pokémon is level 50. Base HP 108 with 32 stat points gives `215`. Base Attack 130 with 32 stat points and a raising nature gives `floor(182 * 1.1) = 200`.', '',
    '## Training items', '',
    'An item row adds `amount` training points to `stats`. `upTo` is the highest value it raises a stat to, and `atCap` says what happens there. `dropsTo` (Generation 4) lowers a stat above 110 to 100 instead of by 10.', '',
  ];
}

export function battleRulesIntro(): string[] {
  return [
    'Read it through `dex.battleRules.get()`. pkdex ships no calculator. A row is one constant of one formula: `id` names it, `when` holds condition codes that all apply, and `range` is the span of the input it covers. Every list holds rows for several version groups. A number that no source states holds a `no-source` marker, and a game with no row has no number here. The capture bonus and damage changes of a status are in [status conditions](./status-condition.md).', '',
    '## Damage', '',
    '```', 'base = floor(floor(floor(L * 2 / 5 + 2) * power * attack / defense) / 50) + 2', '```', '',
    'The constants are `level-multiplier` (2/5), `level-bonus`, `divisor` and `base-bonus`. Then the multipliers apply, and the `random-factor` draws from its `range` over the divisor in `values`. Generations differ in the order of those steps, which this data does not state.', '',
    'Level 50, power 90, attack 150 and defense 120 give `floor(floor(22 * 90 * 150 / 120) / 50) + 2 = 51`. Legends: Z-A multiplies the result by `final` (0.7), giving `35`.', '',
    'Legends: Arceus: `floor((100 + attack + 15 * L) * power / (defense + 50) / 5)`. With the same numbers that is `105`.', '',
    '## Catching', '',
    'Generations 3 and 4:', '',
    '```', 'a = floor((3 * maxHP - 2 * HP) * catchRate * ball / (3 * maxHP)) * status', 'b = floor(1048560 / floor(sqrt(floor(sqrt(floor(16711680 / a))))))', '```', '',
    'The Pokémon is caught when four random numbers from 0 to 65535 are all below `b`. Maximum HP 100, HP 25, catch rate 45 and an Ultra Ball (2) with no status give `a = 75` and `b = 49931`.', '',
    'Generations 5 on raise `modified-rate-max / a` to `shake-exponent` and make `shake-checks` checks.', '',
    '## Experience', '',
    'Generations 1 to 4 and 6: `floor(baseExperience * L / flat-divisor)`, where `L` is the defeated Pokémon\'s level. A base experience of 142 at level 50 gives `1014`.', '',
    'Generation 5 and 7 on: `floor(floor(baseExperience * L / scaled-divisor) * ((2 * L + 10) / (L + Lp + 10)) ^ 2.5) + 1`, where `Lp` is the level of the Pokémon that gains it. With `Lp` 50 the same Pokémon gives `1421`.', '',
  ];
}

export function cookingIntro(): string[] {
  return [
    'Read a food through `dex.cooking.get(food)`. `text` is the game\'s own description and ships only where a second source has the same words. `name` is an official name. `effects` are named numbers per level.', '',
    'Donut stars come at 120, 240, 350, 700 and 960 total flavor, from Bulbapedia. PKHeX\'s hand-written rule has 360 as the third step. Serebii\'s Flavor Power budget by total flavor also has a step at 350, and its budget by single flavor has one at 360. That supports 350 but does not prove it.', '',
    'A curry gift row without `locations` holds in most places. `experienceRank` orders the taste ratings. `baseExperience` is Serebii\'s number, which three ratings have. A sandwich recipe lists an ingredient once for each time it is used.', '',
    'Where pret\'s code and Bulbapedia differ, pret\'s number ships: a gold Pokéblock needs a flavor above 50, and Poffin smoothness in Platinum is at least 15. Aprijuice taste messages are left out, because no second source has them. `priceBase` of an Aprijuice stand drink is pkdex\'s name, as pret does not name the number.', '',
  ];
}

export function sideFeaturesIntro(): string[] {
  return [
    'Read Poké Pelago through `dex.pelago.get()` and the Pokémon Refresh files through `dex.refresh.get(file)`. The default import reads none of them.', '',
    'Read Pokémon-Amie through `dex.amie.get(file)`: `pokemon-amie`, `petting` or `affection-messages`. The last two are shared with Refresh, and each lookup keeps its own games\' rows.', '',
    'Whole Poké Puffs are not in `actions`: their affection and fullness are in [cooking](./cooking.md), with the puff IDs the rewards name. The level points are in [battle rules](./battle-rules.md), and fullness and enjoyment use the same ones. Petting lowers enjoyment in Pokémon-Amie and raises it in Refresh. Below 20 enjoyment (16 on a favored spot) petting gains no affection, and the source gives no enjoyment change, so there is no row.', '',
    'Isle Abeens\' visitors are ordinary [encounters](./location-area.md#encounter) of the location `poke-pelago`. The affection levels and battle benefits are [battle rules](./battle-rules.md). The Poké Beans are in [cooking](./cooking.md).', '',
    '`unusedVisitors` are in the games\' data for the stage before Akala Island. The Pelago cannot be visited then, so nobody can meet them.', '',
    'A `petting` or message row without `versionGroups` means the games are not stated: check that the forme is in the game. A row covers only the forme it names, not its Mega or other formes. A `text` ships only where Serebii has the same words.', '',
  ];
}

export function eateriesIntro(): string[] {
  return [
    'Read a file through `dex.eateries.get(file)`. None of this food is an `Item` or a `Shop` record, because it is used up where it is bought. Prices are Pokédollars unless `currency` says otherwise.', '',
    'A dish\'s `text` is the game\'s own description and ships only where Serebii has the same words. A branch count is the number of a place\'s branches. The Trainer teams of the restaurant battles are Trainer records, not part of these files.', '',
    '`battle-cafe`, `battle-buffet` and `mauville-food-court` hold the rewards for winning those battles. An `odds` marker says a choice is random and its odds are unknown. Their Trainers are in `dex.trainers` with the `facility` `battle-cafe`, `battle-buffet` or `mauville-food-court`; the Trainer a buffet dish gets is picked from those records.', '',
    'A buffet score is the sum of servings times the cover\'s `multiplier`. A player who has not entered the food court since the Rain Badge must enter once before the Mauville Ramen Bowl opens.', '',
    'The drinks of the Alola Pokémon Center Café have no effect. The Big Malasada is a bag item and is a shop row, not a row here.', '',
  ];
}
