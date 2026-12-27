---
type: grilling
blocked_by: [183]
claimed_by:
assets: [../assets/184-main-game-move-hp-cut-report.md]
---

# Should main-game moves carry `hpCut`?

## Question

[Should Arceus styles carry effect chances and turns?](./170-arceus-style-effect-chances.md) surfaced this. Decide whether Struggle, Steel Beam, Mind Blown, Self-Destruct and the other main-game moves with an HP cost carry `hpCut`.

## Answer

Yes. 16 moves carry `hpCut` at the top level, and version groups that differ carry it in history. Decision only; the build is a surfaced ticket. Decided in auto mode, so the user has not confirmed it.

`hpCut` is the share of HP that every successful use of the move takes from its user. It gives the amount and says nothing about a failed use: a failed Healing Wish takes nothing, while Mind Blown and Steel Beam still charge. That, rounding and ability exceptions stay in the effect text.

| Moves | `hpCut` (all `target: 'user'`) | Read from |
|---|---|---|
| Struggle, Substitute | 1/4 of max | `@pkmn` effect text |
| Belly Drum, Mind Blown, Steel Beam, Chloroblast, Fillet Away, Shed Tail | 1/2 of max | `@pkmn` effect text |
| Clangorous Soul | 33/100 of max | `@pkmn` effect text |
| Self-Destruct, Explosion, Misty Explosion, Memento, Healing Wish, Lunar Dance, Final Gambit | 1/1 of current | `@pkmn`'s `selfdestruct` flag |

Rules for the build:

1. **Source.** One closed pattern over the effect text `@pkmn` holds for the group, through the same per-group function as `drain` and `recoil`. A move that makes its user faint loses all its current HP. For the main games this replaces ticket 170's view that fainting is separate.
2. **Left out by name:** Curse (a successful use costs a Ghost user HP and any other user none) and the crash damage of Jump Kick, High Jump Kick, Axe Kick and Supercell Slam (a successful use costs nothing). Limitations names all five.
3. **History.** No fraction changes between generations. Struggle keeps its `recoil` in Generations 1 to 3, and its `hpCut` there is `none-in-this-game` (11 groups, Colosseum and XD included). Colosseum, XD, Let's Go, Brilliant Diamond and Champions read their generation's entry with their mod over it, as for `recoil`.
4. **Legends: Z-A and Mega Dimension:** `no-source` on every move, as for `multihit`. The top-level value must not show through: the game's own table gives Substitute 15 and Shed Tail 20 in a column nobody has explained.
5. **Legends: Arceus.** Bulbapedia with Serebii's veto stays the source, and the four effective values and `styles.hpCut` do not change. The other 173 moves get `no-source`. Struggle, Steel Beam and Chloroblast now equal the top level, so their history may drop the repeat; Self-Destruct keeps 4/5 of max.
6. **Absence** at the top level means the source gives no HP cost that every successful use pays. The field's doc and limitations drop "only the `legends-arceus` history carries it".
7. **The build fails if** a `@pkmn` cost flag (`struggleRecoil`, `mindBlownRecoil`, `chloroblastRecoil`) and the text disagree, if a move has both a text reading and the `selfdestruct` flag, or if a text says the user loses, takes or is losing a share of its maximum HP and the move is neither read nor one of the five left out. A test holds the exact set above with each move's first generation.

Excluded: a hand-written table, Bulbapedia pages per move, a `faints` field, a condition key, and moves that cut the target's HP (Super Fang, Ruination), which deal damage.

Council: approved in round 3, one Claude seat on haiku, score 8 (gemini out of quota, gpt skipped). Report: [decision report](../assets/184-main-game-move-hp-cut-report.md).

Timing: wall 5m, active 5m, user 0s, wait 0s, blocked 0s | grill 3m, audit 1m (3 rounds) | tools 43 (7 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 169k | cost $2.30 opus-5-6 + $0.02 haiku-5-5 + $0.13 sonnet-5-5
