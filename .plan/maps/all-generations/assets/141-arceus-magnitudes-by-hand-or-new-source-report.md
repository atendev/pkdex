# Ticket 141: where Legends: Arceus effect magnitudes and chances come from

Auto mode, child of the master. Decision only: no value, schema or build code changes here.

## Finding

The question offers three routes and rests on a false premise. Ticket 121 read only the two sites' list pages, whose sentences have no numbers. The per-move pages of the same two sites hold the numbers.

- **Bulbapedia** (approved 2026-12-14, API only): each move page has one block of named parameters for Legends: Arceus (`LegendsMove`): the effect, and up to three of Chance, Heal, Recoil, Turns and critical stage (Magma Storm alone names its chance `Burn`, 100%), each for the Standard, Agile and Strong styles. All 177 roster moves have a block. Roar of Time, Spacial Rend and Shadow Force have two; the second is the Origin Forme. Their parameters are the critical stage and the turns only, so no value of this ticket depends on the choice. 122 have at least one parameter.
- **Serebii** (153 named per-move pages approved in ticket 114, numeric facts only): the Legends: Arceus block also has an effect rate and an effect line.

## Evidence (live read, 2026-12-23, scratch only, nothing kept in the repo)

Compared: the 100 moves that have a Bulbapedia parameter and an approved Serebii page.

| Check | Result |
|---|---|
| Standard chance, moves where both give one | 39 of 39 equal, Strong chance equal on all 39 |
| Magma Storm (`Burn` 100%) | Serebii 100%, equal. Not among the 39. |
| Status-category moves with an `ailments` effect (9: Poison Powder, Stun Spore, Sleep Powder, Thunder Wave, Hypnosis, Poison Gas, Spore, Dark Void, Rest) | Serebii names the same status on 8. Its Thunder Wave page names none. |
| Status-category moves with a stat effect and an approved page (8: Swords Dance, Acid Armor, Iron Defense, Bulk Up, Calm Mind, Nasty Plot, Dark Void, Baby-Doll Eyes) | Serebii names the same stats on 8 |
| Thunder Fang, Ice Fang, Fire Fang | Serebii gives no Standard rate; its Strong 40% equals Bulbapedia's |
| Fraction or HP share, 18 moves with one on Bulbapedia | 12 equal in number and in what the share is of, 2 equal in number only (Recover, Soft-Boiled), 3 differ, 1 with no Serebii number (Struggle) |
| Differences (Bulbapedia / Serebii) | Rest heal 75% / 50%, Head Smash recoil 50% / 25%, Draining Kiss drain 75% / 50% |
| "may" in the in-game description against a Chance parameter, 177 moves | 173 consistent. Psychic and Psyshield Bash say "may" with no Chance. Springtide Storm and Sandsear Storm have a Chance with no "may". |

The equal fractions are: Double-Edge, Volt Tackle, Flare Blitz, Brave Bird and Wood Hammer (Serebii 1/3, Bulbapedia 33%), Wild Charge 25%, Absorb, Leech Life and Drain Punch 50%, Recover, Soft-Boiled and Roost 50%, Self-Destruct 80%, Steel Beam 50%. Serebii words Recover and Soft-Boiled as a share of damage inflicted. Both are status moves that inflict none, and its own Roost page says maximum HP for the same effect, so the wording is read as an error on the page and does not veto. Bulbapedia gives both as a share of total HP, as the shipped main-game data does.

**Stages.** Bulbapedia's `Stat modifier` page (revision 4687649), section on Legends: Arceus: a modifier has one level only, x1.5 up or x2/3 down, which are the factors of stage +1 and -1 in the main games. An Attack modifier affects Sp. Atk equally and a Defense modifier Sp. Def equally. It lists four modifiers (Power Boost, Power Drop, Guard Boost, Guard Drop) and none for speed, accuracy or evasion. Serebii says "by 1 stage" on most of these moves and never another count.

**No multihit value is open.** Ticket 121's reader names `multihit` on none of the 177 descriptions.

**Expected yield**, counted from the Bulbapedia blocks after the exclusions below (the build ticket reports the real counts). A move counts for a field by its `effect` parameter, with or without a Chance:

| Field | Blocks naming it | Left out | Expected |
|---|---|---|---|
| `statChanges` | 42 (offensive or defensive stats) | Psychic, Psyshield Bash, Springtide Storm, Mystical Power, Power Shift | 37 |
| `ailments` | 41 (burn, frostbite, paralysis, poison, drowsiness; cures not counted) | Tri Attack, Dire Claw, Sandsear Storm | 39, with Infernal Parade |
| `recoil` | 8 (share of damage dealt) | Head Smash | 7 |
| `heal` | 5 (share of total HP restored) | Rest | 4 |
| `drain` | 4 (share of damage dealt restored) | Draining Kiss | 3 |

This table counts all 177 moves, so it is wider than the 18 in the evidence table. `recoil` 8, `heal` 5, `drain` 4 and the four moves that cost a share of maximum HP (decision 6, in no row here) make 21: those 18 plus Wave Crash, Chloroblast and Lunar Blessing, which have no approved Serebii page.

The 39 are 38 of the 41, among them Rest (a certain `drowsy` on the user, on both sites), plus Infernal Parade. That block has a 30% Chance but its effect parameter names no status; the page's own text says burn, and the build takes the status from the ticket 121 reading. A rerun of ticket 121's reader names statuses on 33 moves, all of them damaging: the 32 damaging moves of the 41, plus Infernal Parade. The other nine are the status-category moves in the evidence table.

**Requests.** Bulbapedia 18 (one `robots.txt`, 17 API calls, 5 seconds apart, up to 20 titles in one call). Serebii 104 pages, 3 seconds apart, one a 404. Client name `pkdex-data-build`. Three of the Serebii pages (Dire Claw, Psyshield Bash, Bitter Malice) are outside the 153 approved ones. They were read by mistake while probing, are left out of every count above, and must feed no value.

## Decisions

The grilling subagent (sonnet) stood in for the user, as auto mode sets. The main thread recommended, and it accepted all ten. The user has not confirmed any of them. Route 1 is a fourth option the ticket did not list.

**Scope of the Serebii approval.** The user approved the 153 pages to fill `critRatio`, as numeric facts. Reading a second number from the same pages, as a check and never as the value shipped, is taken to be inside that approval. So is reading which status or stat the effect line names, reduced to a short name used to compare and never shipped or cached as text: ADR 0005 allows "numeric facts and join keys" from Serebii, and ticket 121 already reads statuses that way from its list pages. The user has confirmed neither reading. If the user disagrees, the build drops the check and Bulbapedia ships alone, except for the three known conflicts.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | Route | by hand; new source; leave `no-source`; read the approved sources' per-move pages | Per-move pages. No new approval needed. The map leaves the manual fill file to the user, and over 80 hand-typed values would have no repeatable check. |
| 2 | Trust rule | both sites must give the number; Bulbapedia gives it and Serebii can veto | Veto. A different Serebii number makes the field `no-source`. Silence does not. Bulbapedia alone ships where Serebii gives no number or its page is not approved, as for style values and item prices. |
| 3 | The 22 parameter moves with no approved Serebii page | read them; do not | Do not. The user may extend the approval; the build does not wait for it. |
| 4 | Stat stages | +1 or -1; `no-source` | +1 or -1 on both paired stats, from the `Stat modifier` page. |
| 5 | Action speed, obscured and primed, which ticket 121 reads as `statChanges` | no stat change; `no-source` | No stat change. The field is left out on a damaging move with no other stat effect. Action speed ships as `styles.actionTime`; obscured and primed go into limitations. |
| 6 | Self damage as a share of max HP (Self-Destruct, Struggle, Steel Beam, Chloroblast) | `recoil`; no `recoil` | No `recoil`, which means damage dealt (precedent: Shadow End). The four numbers are documented, and a surfaced ticket asks for a field. |
| 7 | The "may" check | keep a mismatch `no-source`; ignore it | Keep it `no-source`, for the field the chance belongs to. |
| 8 | One chance shared by several statuses (Tri Attack 30%, Dire Claw 50%) | total on each row; split evenly; rows with no chance; `no-source` | `ailments` becomes `no-source`. A row with no chance reads as certain everywhere else in pkdex, and the other two state a number no source gives. |
| 9 | Mystical Power, Springtide Storm, Power Shift | force into the schema; `no-source` | `no-source`, named in limitations as not expressible. |
| 10 | Agile and Strong numbers, and turns | ship now; Standard only | Standard only at the top level, documented so. The cached extract keeps all three styles and the turns, so the follow-up needs no second read. |
| 11 | Status-category moves whose list sentence ticket 121 could not turn into an effect (added after audit round 1, main thread) | keep `no-source`; fill from the block | Fill from the block, under the same veto: a Serebii page that names another status or stat makes the field `no-source`. The evidence table names the moves. Four more (Victory Dance, Shelter, Take Heart, Lunar Blessing) have no approved Serebii page, so Bulbapedia ships alone. This widens ticket 121's gate for these moves only. |

The subagent added four points. The main thread decided them:

- Rest, Head Smash and Draining Kiss: no tie-break. The in-game description gives no fraction, so the three fields stay `no-source`.
- Per-value status (agreed, Bulbapedia alone, vetoed): goes in the build report and in limitations, not in a new schema field.
- A row with no `chance` may be written only where no Chance parameter exists and the description has no "may". The build asserts it.
- Struggle is under decision 6, so its missing Serebii number does not matter.

**Cost to users.** Tri Attack, Dire Claw and Sandsear Storm ship status names today with no chance. They become `no-source`, because once the other moves have chances a bare row would read as certain.

## Audit

Two seats, claude and gemini, in every round. The gpt seat was skipped: Copilot had 17 credits left and the council needs more than 20. Approved in round 4, claude 8 and gemini 8. Round 3 was claude 6 (disapprove) and gemini 9.

The audits led to these changes: Recover and Soft-Boiled counted apart as equal in number only, the yield table with its exclusions, decision 11, the Magma Storm `Burn` rule, the rule for second blocks, and the scope paragraph with its fallback.

Minor problems declined:

- Three unapproved Serebii pages were read by mistake (round 2), and the ticket's note to the user does not mention them (round 4). The Requests paragraph discloses them, they feed no value, and the hand-back to the master names them.
- Bulbapedia alone ships for Victory Dance, Shelter, Take Heart and Lunar Blessing (round 3). Decision 11 names them, and tickets 123 and 140 did the same.
- The scope paragraph does not name "the three known conflicts" on the spot (round 4). They are Rest, Head Smash and Draining Kiss, listed in the evidence table.
- The ADR 0005 update mentions Serebii's numbers as the check and not the status and stat names (round 4). It links to the ticket, which has the full rule. The build ticket adds the names when it updates the ADR.
