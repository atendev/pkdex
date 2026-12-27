# Ticket 184: `hpCut` on main-game moves

Auto mode, child of the master. Decision only: no value, schema or build code changes here. The build is a surfaced ticket.

## Result

Yes. 16 moves carry `hpCut`, from `@pkmn`. The table and the build rules are in the ticket's Answer.

## Evidence (2026-12-23)

Read from the installed `@pkmn` packages through the project's own `pkmnMoveEffects` and `loadBase`, Generations 1 to 9 plus the Let's Go and Champions mods.

- **Today.** Struggle ships `recoil` 1/2 (Generation 1) and 1/4 (Generations 2 and 3) of damage dealt, and nothing structured from Generation 4 on, where it costs 1/4 of max HP. The 11 groups with its `recoil` in the built data are red-green-japan, blue-japan, red-blue, yellow, gold-silver, crystal, ruby-sapphire, emerald, firered-leafgreen, colosseum and xd: every group of Generations 1 to 3. The other moves with a cost have it only in their text.
- **No structured fraction.** `@pkmn` has the flags `struggleRecoil`, `mindBlownRecoil` (Mind Blown, Steel Beam) and `chloroblastRecoil`. The fraction is in simulator code (`battle-actions.js`, `applyRecoilDamage`: 1/4, 1/2, 1/2). Belly Drum, Clangorous Soul, Fillet Away, Shed Tail and Substitute have it in per-move code.
- **The text has it.** One pattern ("the user loses / takes N/M of its maximum HP", "the user losing N/M or N% of its maximum HP") reads:

| Move | From generation | Fraction | Flag agrees |
|---|---|---|---|
| Substitute | 1 | 1/4 | no flag |
| Belly Drum | 2 | 1/2 | no flag |
| Struggle | 4 | 1/4 | yes |
| Mind Blown | 7 | 1/2 | yes |
| Steel Beam | 8 | 1/2 | yes |
| Clangorous Soul | 8 | 33/100 | no flag |
| Chloroblast, Fillet Away, Shed Tail | 9 | 1/2 | Chloroblast yes |
| Curse (Ghost user) | 2 | 1/2 | left out |

  No fraction changes between generations, and neither mod changes one.
- **The guard is exact today.** A looser pattern (the user loses, takes or is losing anything "of its maximum HP") matches 14 moves over all nine generations: the nine that ship, Curse, and the four crash moves.
- **Fainting.** The `selfdestruct` property is on seven moves: Self-Destruct and Explosion (Generation 1), Memento (3), Healing Wish and Lunar Dance (4), Final Gambit (5), Misty Explosion (8). None of them matches the text pattern.
- **Failed uses differ, and the text says how.** Mind Blown and Steel Beam: "Whether or not this move is successful and even if it would cause fainting, the user loses 1/2 of its maximum HP". Struggle, Chloroblast and Final Gambit: "If this move is successful" (Struggle: "was"). Healing Wish and Lunar Dance: "Fails if the user is the last unfainted Pokemon in its party". Belly Drum, Fillet Away, Clangorous Soul and Shed Tail: "Fails if the user would faint".
- **Rosters.** Legends: Arceus has four of the 16: Struggle, Steel Beam, Chloroblast, Self-Destruct. Z-A and Mega Dimension have five (Steel Beam, Substitute, Shed Tail, Self-Destruct, Explosion) and Curse. Let's Go has Struggle, Substitute, Self-Destruct and Explosion. Champions has 12 and Curse.
- **Z-A's own table** (za-textport at the pin, file hash equal to the manifest's) has no cost column. Its `ValueEffectRatio`, which pkdex does not read, is 15 for Substitute, 20 for Shed Tail, 2 for Curse and Super Fang, and 8 for Leech Seed, Spikes and Infestation. 15 and 20 look like percents and 2 and 8 like divisors, so its meaning would be a guess. If they are percents, Z-A's costs differ from the main games' 25% and 50%.

One request was made: the pinned za-textport file from GitHub. Nothing of it is kept in the repo.

## Decisions

The grilling subagent (sonnet) stood in for the user, as auto mode sets. The main thread recommended. The user has not confirmed any of them.

| # | Question | Options | Choice |
|---|---|---|---|
| 1 | Carry it on main-game moves | yes; text is enough | Yes. The field exists, the fraction is sourced, and pkdex's structured fields show Struggle as free from Generation 4, though it costs 1/4 of max HP. |
| 2 | Source | `@pkmn` text by one pattern; hand table; Bulbapedia pages | `@pkmn` text. It is the source of the sibling fields and carries history. |
| 3 | Moves that pay for an effect (Substitute, Belly Drum and others) | same field; damaging moves only | Same field. The cost is the same fact whatever it buys. |
| 4 | Moves that make the user faint | 1/1 of current; leave out; a `faints` field | 1/1 of current. It is exact, needs no new type, and shows how Arceus's 80% differs. |
| 5 | Conditions, rounding, Magic Guard, Rock Head | text only; keys | Text only, as `recoil` does. |
| 6 | Curse | leave out; ship; condition key | Leave out. The value would be false for most users. |
| 7 | Crash damage | leave out; ship | Leave out. |
| 8 | Clangorous Soul | 33/100; 1/3 | 33/100, as the source says. Other fields already ship 33/100. |
| 9 | Struggle in Generations 1 to 3 | marker; nothing | `none-in-this-game`, from the existing overlay rule. |
| 10 | Z-A groups | `no-source` everywhere; only on cost moves; inherit | Everywhere, as for `multihit`. |
| 11 | Arceus moves with no cost row | `no-source`; nothing | `no-source`, so absence means one thing in every group. |
| 12 | What absence means | no cost that every successful use pays | Accepted. The subagent asked for a qualifier, since Curse and crash moves can still cost HP. |
| 13 | Colosseum and XD | inherit Generation 3; marker | Inherit, as `recoil` does. |
| 14 | Definition (raised by the subagent: Memento ships and Curse does not) | HP taken when the move takes effect; the share every successful use takes | The share every successful use takes from the user. The first wording was accepted in the grilling, and the audit showed it blurs Healing Wish and Mind Blown, which differ only in what a failed use costs. All 16 moves meet the new one. A successful Curse costs a non-Ghost nothing, and a successful crash move costs nothing, so both stay out. |
| 15 | Guard | exact set; text tripwire; both | Both. The subagent also asked for a "faints" tripwire for Final Gambit. Declined: Final Gambit has the `selfdestruct` flag, so the exact set covers it. |
| 16 | A text reading and the flag on one move | build error; list both | Build error. No move has both. |
| 17 | Final Gambit's damage, failing at low HP | text; keys | Text. |
| 18 | Version | separate decision; changelog line | Changelog line and schema fingerprint. Nothing is published. |
| 19 | Arceus source | stays; switch | Stays. `@pkmn`'s reading never fills the Arceus group. |

## For the build

- `hpCut` joins the fields of `moveEffectFields`, `UNSOURCED_MOVE_FIELDS` and `OVERLAY_ONLY_PLACES`. The Arceus branch in `buildMoveHistory` stays, and falls to `no-source`.
- `Move.hpCut`'s `@source`, `docs/schema/move.md`, `docs/limitations.md` (lines on Arceus costs) and `tables/side-game-fields.json` follow.
- Tests that count four `hpCut` values in the Arceus history should count effective values.

## Audit

Approved in round 3 by one Claude seat on haiku: 7, 6, then 8. Gemini is out of quota and GPT was skipped, as the master set.

- **Round 1** (7, disapprove): Healing Wish ships a cost though it can fail; the Answer did not say the user has not confirmed it; two claims were unclear or had no evidence.
- **Round 2** (6, disapprove): the definition "when the move takes effect" did not separate Healing Wish from Mind Blown. Decision 14 was rewritten and the failure texts quoted.
- **Round 3** (8, approve). Two minor problems declined:
  - `none-in-this-game` on Struggle in Generations 1 to 3 needs a justification. Declined: rule 3 says Struggle keeps its `recoil` there, and `recoil` means a share of damage dealt, so there is no cut of max HP to give. `no-source` would be false, since the source states the cost.
  - "No fraction changes between generations" beside a per-generation absence. Declined: the next sentence of the rule names the one move whose `hpCut` comes and goes.

No CI ran. No tests ran: only `.plan/` files change.
