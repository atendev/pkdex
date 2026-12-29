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

Branch `t3/add-move-battle-values-auto-mode`, work in the `wip:` commit. 1831 tests (of 1843, none failing), the type check and `docs:check` pass (`docs:check` needs `bunx tsc -p tsconfig.build.json` first).

Done: Z-A hit counts (base and variant), Fissure and Sheer Cold `ohko`, Sheer Cold freeze, HP costs, the five durations with recorded conflicts, Plus 253 and the seven Rogue rows (`scripts/history/zaPageFacts.ts`, `zaMoves.ts`, `settleMoves.ts`). CHANGELOG line.

Left, in order:
1. Five Z-A accuracy boxes (`accuracy` in `LegendsZAMove`): find the five moves, read them, record whether any is a real accuracy (ticket 014 needs the answer).
2. Z-A `ailments` and `statChanges` from each move page's box and official description (new Bulbapedia extract over the Z-A move pages, numbers and codes only; ask the site one request per 5 s). Unnamed effect: none for a damaging move, `no-source` for a status move. Unknown chance: `chance` is `no-source` (test).
3. Arceus: Spikes, Stealth Rock, Double Hit, `ailments[].oneOf` (Tri Attack, Dire Claw; test), `statChanges[].forme`, `statChanges[].when`, `swapsStats`, Sandsear Storm, Psychic and Psyshield Bash, volatile codes obscured, primed, fixated, splinters. Values: `../../restore-omitted-data/assets/013-legends-moves.md`.
4. Gen 1 Japan: Blizzard freeze 30 (test), Swift accuracy 100, in `red-green-japan` and `blue-japan`.
5. Colosseum Shadow Rush `flavorText`; `effect` history before Emerald and Platinum from PokeAPI change rows.
6. `docs/limitations.md`, `NOTICE`, `LICENSE-DATA`, ADR 0005, schema page; then deslop, council audit, decision report.

Decisions so far (auto mode):
- The four owner-confirmed `manual-fill.json` rows for Z-A Self-Destruct and Explosion were removed: Bulbapedia now supplies the same value, `of: current`.
- The single-page facts are constants with revision numbers, not a build-time read.
- Council rounds used: 0.

Read first: this ticket, `scripts/history/settleMoves.ts`, `scripts/history/bulbapediaSource.ts`.
