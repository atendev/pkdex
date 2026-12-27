# Ticket 170: Arceus style effect chances, turns and HP cost

Auto mode, child of the master. Decision only: no value, schema or build code changes here. The builds are surfaced tickets.

## Result

Yes to all three. `Move.styles` gains the Agile and Strong chances and shares and the turns of all three styles, and `StandardMove` gains `hpCut`, all in the `legends-arceus` history only.

```ts
/** Values of the two non-Standard styles. The Standard value is the move's top-level field. */
type ByStyle<T> = { agile?: T; strong?: T };   // at least one key

interface MoveStyles {
  agile?: { power: number };                                     // unchanged
  strong?: { power?: number; accuracy: number | 'always' };      // unchanged
  actionTime: { /* unchanged */ };
  chance?: ByStyle<number>;      // of the move's statChanges or ailments
  drain?: ByStyle<Fraction>;
  recoil?: ByStyle<Fraction>;
  heal?: ByStyle<Fraction>;
  hpCut?: ByStyle<Fraction>;     // the fraction alone: `target` and `of` are those of the one top-level `hpCut` entry
  turns?: { standard: number; agile: number; strong: number };
}

interface StandardMove {
  /** @history, no snapshot value. The type Shadow moves already use. */
  hpCut?: HpCut[];
}
```

## Evidence (2026-12-23)

The cached extract `legends-arceus-move-pages` already holds every number below for the 177 roster moves. A live read of the 177 pages and `Template:LegendsMove` (revision 4614151) gave the same revisions for all but Fire Blast.

| Value | Moves with it | Standard / Agile / Strong | Would ship |
|---|---|---|---|
| Chance | 50 | 20/20/40 (23), 30/30/50 (21), 50/50/100 (4), 50/50/80 (Dire Claw), 20/0/40 (Iron Tail) | 46 (Iron Tail Strong only). Left out: Tri Attack, Dire Claw, Sandsear Storm, Springtide Storm |
| `drain` | 4 | 50/50/75 (3), Draining Kiss 75/75/100 | 3 (Draining Kiss is `no-source`: Serebii says 50) |
| `recoil` | 8 | 33/33/50 (6), Wild Charge 25/25/50, Head Smash 50/50/75 | 7 (Head Smash is `no-source`: Serebii says 25) |
| `heal` | 5 | 50/30/70 (4), Rest 75/50/100 | 4 (Rest is `no-source`: Serebii says 50) |
| HP cost | 4 | Self-Destruct 80/70/90, Steel Beam and Chloroblast 50/33/66, Struggle 25/dash/dash | 4 `hpCut`, 3 `styles.hpCut` |
| Turns | 95 | 3/2/4 (67), 5/4/7 (8), 5/3/7 (8), 4/3/5 (6), 3/3/3 (5), 4/4/4 (Rest) | 75 |

- **An absent style value is the Standard one.** The template prints `param-val-agile` or `param-val-strong` and falls back to `param-val`. Ten moves rest on it for a value of this ticket: Double-Edge, Flare Blitz, Head Smash, Volt Tackle and Wild Charge (Agile recoil), Fire Punch, Ice Punch and Thunder Punch (Agile chance), and Close Combat and Headlong Rush (turns of both styles). Head Smash ships no recoil (vetoed in ticket 141), so nine of them ship. This is about the page: pkdex writes the number out, so an absent value in pkdex has another meaning (decision 14). Struggle's dash is explicit on the page: the move has no Agile or Strong style. The extract does not show it: `readMovePage` (`scripts/history/arceusNumbers.ts`) reads a dash as the Standard value, so its row holds 25/25/25. The build has to change that reader.
- **Turns.** 75 moves ship a `statChanges` or `ailments` value, and all 75 have turns. The other 20: Ceaseless Edge, Dire Claw, Double Hit, Focus Energy, Lunar Blessing, Mud Bomb, Mud-Slap, Mystical Power, Octazooka, Pin Missile, Power Shift, Psychic, Psyshield Bash, Sandsear Storm, Shadow Force, Spikes, Springtide Storm, Stealth Rock, Stone Axe, Tri Attack. Their effect is `no-source` or has no field (obscured, primed, fixated, splinters, critical hit boost).
- **Serebii**, approved pages only. Ticket 141 found the Strong chance equal on 39 of 39 moves. Read here, 22 pages: the Strong share is given and equal on Absorb and Leech Life (75%) and Recover, Soft-Boiled and Roost (70%). Stat effect turns are given and equal on the three of those pages that list them: Dark Void (3/2/4), Iron Tail (3/2/4) and Close Combat (Standard 3 only). The turns on the other approved pages were not read, so the build makes that check first, and a disagreement there lowers the counts above. No page read gives an Agile chance or share, a Strong recoil or a Strong HP cost.
- **Iron Tail.** Bulbapedia states an Agile chance of 0%, the one value of 50 where Agile differs from Standard. The same block gives the Agile effect 2 turns, and so does Serebii.
- **`hpCut`** exists on Shadow moves (`{ target, fraction, of }[]`). `@pkmn` has main-game self damage as boolean flags (`mindBlownRecoil`, `struggleRecoil`, `selfdestruct`), with no fraction in them.

**Requests.** Bulbapedia 11 API calls, 5 seconds apart in the full read. Serebii 22 pages, 3 seconds apart, all among the 153 approved ones. Client name `pkdex-data-build`. Nothing of the pages is kept in the repo.

## Decisions

The grilling subagent (sonnet) stood in for the user, as auto mode sets. The main thread recommended. The user has not confirmed any of them.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | Agile and Strong chances and shares | ship; document only | Ship. They are sourced, and the Strong value differs from the Standard one on every such move but Struggle. |
| 2 | Shape | flat siblings of `actionTime`; inside `styles.agile` and `styles.strong`; effect rows per style | Flat siblings. A status move such as Recover has no `agile` or `strong` object, so nesting would make their required fields optional. Rows would repeat what does not change. The subagent made `agile` and `strong` separately optional, so one doubtful value drops alone. |
| 3 | Repeat the Standard value in `styles` | yes; no | No. It has one home, the top-level field. |
| 4 | A chance per move or per effect | move; effect | Move. The sources give one, and no shipped move shares it between two effects. |
| 5 | When a style value ships | always; only beside a top-level value | Only beside a top-level value of the same field (for `chance`, a `chance` on its rows). |
| 6 | Turns | `styles.turns` with three values; on each effect row; none | `styles.turns`, for every shipped effect of the move. Effect rows are shared with every game. `actionTime` keeps its Standard value in `styles` for the same reason: it has no top-level field. |
| 7 | Turns of the 20 moves with no shipped effect | ship; leave out | Leave out and name them in limitations. |
| 8 | HP cost field | `hpCut`; a new `hpCost`; `recoil` | `hpCut`, `target: 'user'`, `of: 'max'`. `recoil` means damage dealt (ticket 141, decision 6). |
| 9 | Scope of `hpCut` | Arceus history; main games too | Arceus history. The field's doc says that its absence in another group is no evidence of no cost. A surfaced ticket asks about the main games. |
| 10 | Struggle | `hpCut` alone; style values too | `hpCut` 1/4 alone. |
| 11 | Iron Tail's Agile 0% | ship 0; leave out | Leave out Agile, ship Strong 40. |
| 12 | Serebii's check of the new values | none; veto the value; veto all of `styles` | Veto that value and list it in the build report. The verified power and action times stay. |
| 13 | The Strong critical hit stage (+2 on 15 moves) | here; a new ticket | A surfaced ticket. |
| 14 | What a missing style value means (raised by the subagent) | same as Standard; not known | Not known, where the top-level field has a value. The build writes the template's fallback out as a number, so it never means "same as Standard". Struggle is the one named exception. |
| 15 | Self-Destruct and fainting (subagent) | tie to `hpCut`; separate | Separate. pkdex has no faint field in any game. |
| 16 | Enforcement (subagent) | docs; build checks | Build checks, listed in the build ticket. |
| 17 | A Serebii disagreement on turns | drop `turns`; drop one style | Drop `turns`. None is known. |
| 18 | A Serebii disagreement on Standard `hpCut` | `no-source`; ignore | `no-source`, as for `recoil`. None is known. |
| 19 | Where the omissions are listed | build report and limitations; generated docs | Build report, and a limitations bullet that a test checks against the fixture. |
| 20 | Where the field docs point for the Standard value (subagent) | say nothing; say it | The docs of `styles` say it is the top-level field. |
| 21 | A value left out with no trace (subagent) | allowed; reported | Every style value the page states and the build leaves out has a line in the build report. |

## Audit

Approved in round 2 of the second attempt by one Claude seat on Sonnet: 8, then 9. The user chose the single seat while Gemini is out of quota.

- **First attempt**, not approved. claude (haiku) gave 7 (disapprove), then 8 (approve). gemini gave no verdict: its call and one retry failed with "Individual quota reached". gpt was skipped, with 17 Copilot credits left where the council needs more than 20. Its changes: the shape of `styles.hpCut`, the reason three moves have no style share, how much of Serebii's side was read, and the two meanings of an absent value.
- **Second attempt.** Round 1 found that the extract holds Struggle's dashes as 25. The report and rule 2 of the answer now say so, and round 2 found nothing open.

Declined (first attempt, round 2, minor): the counts do not say what Serebii gives for the third `drain` move and the fourth `heal` move. Drain Punch's page gives no Strong share, and Lunar Blessing has no approved page, so neither can be vetoed on it.
