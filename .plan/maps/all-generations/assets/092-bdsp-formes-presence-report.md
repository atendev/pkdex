# Decision report: Read BDSP formes presence from the mod's learnsets

Auto mode, child of wayfinder-master. The ticket is a `task`, so there was no grilling. Gates used: the runner's council audit and the master brief's commit rule (commit without asking, no merge, no CI run). Skipped gates: the step 5 commit question and steps 6 and 7.

## Decisions

All were made by the implementer.

| # | Question | Options | Choice and reason |
|---|---|---|---|
| 1 | What lists a BDSP forme | learnset rows only, FormatsData rows only, either | Either. The mod's 524 Learnsets rows omit 28 FormatsData rows that the games have (Giratina-Origin, Shaymin-Sky, three Deoxys formes, 18 Arceus types, three Castform weather formes) and the two Past-marked Megas and Eternatus-Eternamax. Learnsets alone would read the battle formes absent. FormatsData alone is what the old reading did. |
| 2 | Verdict of a listed forme | present, the FormatsData mark | The FormatsData mark through `verdictOf`, so Beedrill-Mega, Pidgeot-Mega and Eternatus-Eternamax stay absent. A forme with only a Learnsets row (24 CAP species, no entity uses them) reads present. |
| 3 | Verdict of an unlisted forme | `absent`, `unlisted` | `absent`. Legends: Arceus reads `unlisted` because its FormatsData is a partial list. The BDSP learnsets are a full listing of the games' species, and `unlisted` reads absent in the build anyway. |
| 4 | Where the branch sits | new branch before the `Dex.mod` branch, edit the shared one | New `bdspForme` branch ahead of `DEX_MOD_FORMES_AND_MOVES`, which still serves BDSP moves. `hasOwnPresenceSource` is unchanged since the FormatsData marks still make it true. |
| 5 | Coverage cell | leave, reword | Reworded and dated 2026-12-09: the learnsets and FormatsData list the formes and three are marked Past. |
| 6 | Gap row | add one, none | None. A source supplies the answer. |
| 8 | Formes with no row of their own (Cherrim-Sunshine, Shellos-East, Gastrodon-East, Burmy cloaks) | absent, follow the base species | Follow the base species when `isCosmeticForme` or `battleOnly` and the base has a Learnsets or FormatsData row, using the generation's own reading, so Megas (Past), Gmax, Alola, Galar and Pikachu cap formes stay absent. Raised by gemini in round 1. The build counts 526 present. |
| 7 | Test shape | assert the rule only, assert named species and the whole roster | Both: the whole Gen 8 species list against the mod rows, the three marks, named absent species (Calyrex, Urshifu, Regieleki, Slowbro-Galar, Meowth-Galar, Spiky-eared Pichu) and named present battle formes. The carriers of the nine marked abilities from ticket 089 are now asserted absent as formes. |

## Output

BDSP forme presence reads 525 present, from 1002. The full offline build fails with 48 errors (presence check 22 for Gen 1 to 4 groups, encounter and learnset shrinks) from an incomplete source cache, and fails the same 48 without this change. Its report differs only in `presence.brilliant-diamond-shining-pearl.formes` (1002 to 525) and `history.forme` (6771 to 6767). The 477 dropped formes are Galar, Alola, Crown Tundra and Paldea species and Megas. Four of them carried a BDSP history overlay, which explains the 6771 to 6767 drop: Zacian, Zacian-Crowned, Zamazenta and Zamazenta-Crowned each lost their `brilliant-diamond-shining-pearl` entry. A step-level comparison of `formes-history` with and without the change (offline, same cache) shows these four and no other difference.

## Checks

`bun test --timeout 30000 tests`: 1179 pass, 12 skip, 0 fail. Typecheck, `release.ts fingerprint --check` and `docs:check` exit 0. `build:fixtures` was not run; the offline build covers the same path. The build wrote `.cache/` (ignored) and no `data/` directory.

## Council audit

Two rounds, three seats.

| Round | claude | gemini | gpt |
|---|---|---|---|
| 1 | APPROVE 8 | DISAPPROVE 6 | APPROVE 9 |
| 2 | APPROVE 8 | APPROVE 8 | APPROVE 9 |

Round 1 gemini found a blocking problem: Cherrim-Sunshine (a battle-only forme the games have) read absent, as did Shellos-East, Gastrodon-East and the Burmy cloaks. `bdspForme` was rewritten (decision 1 and 8): a forme with no row of its own that is cosmetic or battle-only follows a listed base species.

Fixed problems:

- Cherrim-Sunshine, the East formes and the Burmy cloaks read absent (gemini, blocking): they now follow their base species.
- The 24 CAP species read present because a Learnsets-only row fell back to an empty mark (gemini): a Learnsets-only row now uses the generation reading, and the test asserts every CAP species absent.
- The test restated the rule and left Gmax and CAP out (gemini): it asserts the whole present set with the five following formes named, and names Gmax, Alola, Galar and Pikachu cap formes as absent.
- The test filter `a && b && c || d` is now parenthesized (claude).
- `read` is computed only after the FormatsData branch (claude, round 2).

Declined minor problems:

- The 477 against 4 gap between the forme and history counts (claude): resolved in the last run. Only four dropped formes (Zacian and Zamazenta with their Crowned formes) carried a BDSP overlay, so the history count falls by four.
- The build is not clean (claude): the same 48 cache errors appear without the change, so the change adds none.
