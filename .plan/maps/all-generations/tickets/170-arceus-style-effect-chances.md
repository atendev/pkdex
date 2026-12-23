---
type: grilling
blocked_by: [169]
claimed_by:
assets: [../assets/141-arceus-magnitudes-by-hand-or-new-source-report.md, ../assets/170-arceus-style-effect-chances-report.md]
---

# Should Arceus styles carry effect chances and turns, and moves an HP cost?

## Question

[Fill Arceus effect magnitudes and chances by hand, or approve a new source?](./141-arceus-magnitudes-by-hand-or-new-source.md) surfaced this. Decide whether the schema gains these.

## Answer

Yes to all three, in the `legends-arceus` history only. Decision only; the build is a surfaced ticket.

- **Chances and shares.** `Move.styles` gains `chance`, `drain`, `recoil`, `heal` and `hpCut`, each `{ agile?, strong? }`. The Standard value stays at the top level. `styles.hpCut` holds the fractions alone: who pays and of which HP are read from the one top-level `hpCut` entry, and the build fails if an Arceus move has more than one.
- **Turns.** `Move.styles.turns: { standard, agile, strong }`, for every effect the move ships.
- **HP cost.** Standard moves gain `hpCut`, the type Shadow moves use: Self-Destruct 80%, Steel Beam and Chloroblast 50%, Struggle 25% of the user's maximum HP. It never goes in `recoil`.

Rules for the build:

1. A style value ships only beside a top-level value of the same field (for `chance`, a `chance` on its rows). Rest's `heal`, Head Smash's `recoil` and Draining Kiss's `drain` are `no-source` since ticket 169, so their style values stay out. `turns` ships only with a shipped `statChanges` or `ailments` value. The build fails otherwise.
2. Where the Bulbapedia page leaves a style out, it means the Standard value (its template's own fallback), and the build writes that number into pkdex. So in pkdex a missing style value beside a top-level one never means "same as Standard". It means "not known". Struggle is the exception: it has no Agile or Strong style, and ships `hpCut` alone.
3. Iron Tail ships no Agile chance. The page's 0% contradicts its own 2 Agile turns. Its Strong 40% ships.
4. Values come from the cached Bulbapedia extract. The 153 approved Serebii pages can veto a Strong chance, a Strong share and the turns; the reader needs extending for that. A veto drops that one value (`turns` as a whole) and shows in the build report. A veto on Standard `hpCut` makes it `no-source`. Agile chances and shares rest on Bulbapedia alone.
5. Expected if Serebii vetoes nothing new (its turns were read on 3 moves, its Strong shares on all 5 pages found to give one, its Strong chances on 39): `chance` 46, `drain` 3, `recoil` 7, `heal` 4, `hpCut` 4 with 3 `styles.hpCut`, `turns` 75. A test holds these counts. The build report lists every style value the page states and the build leaves out, and limitations names Iron Tail and the 20 moves without turns (listed in the report).

Excluded: main-game HP costs and the Strong critical hit stage (both surfaced), and fields for the obscured, primed, fixated and splinters effects.

Council: not approved after 2 dispatches. claude 8 (approve), gemini gave no verdict (weekly quota used up), gpt skipped. Report: [decision report](../assets/170-arceus-style-effect-chances-report.md).
