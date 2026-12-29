---
type: task
blocked_by: [003-descriptions, 009-simulator-values]
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T10:55:33Z
---

# Add the missing move battle values

## Question

Ticket 013's move table: Z-A effects, durations, hit counts and HP costs, the Arceus moves, the Generation 1 fixes, and old `effect` text as history. Read the five Z-A accuracy boxes first.

Implements: [Battle values and rules to add](../../restore-omitted-data/tickets/013-battle-values-rules.md). Read their Answers. Do not reopen them.

## Tests

- Power-Up Punch lasts 4.5 seconds in Z-A and the conflict is recorded.
- Tri Attack in Arceus has `ailments[].oneOf`.
- Blizzard freezes at 30 in Japanese Generation 1.
- A known effect with an unknown chance ships `chance` as `no-source`.

## Done when

- [ ] Each row of the move table ships or is listed in `docs/limitations.md`.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/add-move-battle-values-auto-mode-2`, work in the two `wip:` commits. 1836 tests pass, none fail; type check and `docs:check` pass (`bunx tsc -p tsconfig.build.json` first, then `git restore src/generated/encounters.ts` if it changed).

Done: Z-A hit counts, `ohko`, HP costs, five durations; Z-A `ailments` and `statChanges` (`scripts/history/zaEffects.ts`), `ailments[].oneOf`, `chance` as `no-source`, golden and fixture updated.

Left, in order:
1. Z-A boxes with `accuracy`: Recover and Shore Up (dash), Fire Blast 85, Air Slash 95, Focus Blast 70. Record the finding for ticket 014 (below).
2. Arceus: Spikes, Stealth Rock, Double Hit, `ailments[].oneOf` (Tri Attack, Dire Claw; test), `statChanges[].forme`, `statChanges[].when`, `swapsStats`, Sandsear Storm, Psychic and Psyshield Bash, volatile codes obscured, primed, fixated, splinters. Values: `../../restore-omitted-data/assets/013-legends-moves.md`.
3. Gen 1 Japan: Blizzard freeze 30 (test), Swift accuracy 100, in `red-green-japan` and `blue-japan`.
4. Colosseum Shadow Rush `flavorText`; `effect` history before Emerald and Platinum from PokeAPI change rows.
5. `docs/limitations.md`, `NOTICE`, `LICENSE-DATA`, ADR 0005, schema page; then deslop, council audit, decision report.

Decisions so far (auto mode):
- The four `manual-fill.json` rows for Z-A Self-Destruct and Explosion were removed: Bulbapedia supplies the same value.
- The single-page facts are constants with revision numbers, not a build-time read.
- The five Z-A accuracy boxes are not a real Z-A accuracy: two are dashes, three repeat the main-series number, and the battle page says Z-A has none. `accuracy` stays `did-not-exist`.
- The description decides the effect, the box only the chance. Muddy Water ships Speed -1, not the box's accuracy drop.
- "Move more slowly" and "movement speed" ship as Speed one stage.
- Salt Cure, Stone Axe, Spectral Thief stay `no-source`; conditional effects (Toxic Spikes, Sticky Web, King's Shield, Mist, Octolock) name nothing.
- Status codes are words (`burn`, `bad-poison`), as Arceus uses.
- Council rounds used: 0.

To check in audit: status codes against `dex.statusConditions`; a full real build (only the fixture build ran); Sheer Cold keeps `chance: 100` from page facts.

Read first: this ticket, `scripts/history/settleMoves.ts`, `scripts/history/zaEffects.ts`.
