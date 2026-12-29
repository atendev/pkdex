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

Branch `t3/add-move-battle-values-auto-mode-3b`, work in the `wip:` commits. 1840 tests pass (real-build tests skip without `data/`), typecheck and `docs:check` pass, a full real build succeeded before the last two small fixes (to compile: `bunx tsc -p tsconfig.build.json`, then `git restore src/generated manifests`; `.cache/sources` can be copied from the main checkout).

Done: Z-A values (hit counts, `ohko`, HP costs, durations, `ailments`, `statChanges`); all Arceus rows of the move table (`scripts/history/pageFacts.ts`, `arceusNumbers.ts` volatiles); Gen 1 Japan Blizzard and Swift; all four ticket tests; CHANGELOG.

Left, in order:
1. Record the Z-A accuracy boxes finding for ticket 014-creature-presence-values (decision below): Recover and Shore Up (dash), Fire Blast 85, Air Slash 95, Focus Blast 70.
2. Colosseum Shadow Rush `flavorText` ("An attack that is so harsh, it also hurts the attacker.", Bulbapedia revision 4629696; see `colosseumRush` in `scripts/build/shadow.ts`).
3. `effect` history from PokeAPI `moveeffectchange` rows (query graphql `moveeffectchange { versiongroup move_effect_id moveeffectchangeeffecttexts }`; no `moveeffectchange` adapter exists yet). Rows are one-line notes in gold-silver, diamond-pearl and black-white, none keyed `emerald` or `platinum`; check what the version group on a row means before applying.
4. `docs/limitations.md` (other gaps), `NOTICE`, `LICENSE-DATA`, ADR 0005, schema page; then deslop, council audit, decision report.

Decisions so far (auto mode):
- The four `manual-fill.json` rows for Z-A Self-Destruct and Explosion were removed: Bulbapedia supplies the same value.
- The single-page facts are constants with revision numbers, not a build-time read.
- The five Z-A accuracy boxes are not a real Z-A accuracy: two are dashes, three repeat the main-series number, and the battle page says Z-A has none. `accuracy` stays `did-not-exist`.
- The description decides the effect, the box only the chance. Muddy Water ships Speed -1.
- "Move more slowly" and "movement speed" ship as Speed one stage.
- Salt Cure, Stone Axe, Spectral Thief stay `no-source`; conditional effects name nothing.
- Status codes are words in Z-A and Arceus; Japanese Gen 1 uses `frz` like other main-series history.
- `statChanges[].forme` holds the forme ids `enamorus` and `enamorus-therian`.
- A volatile state is added to a damaging move only where its statuses are known.
- Power Shift ships `styles.turns` beside `swapsStats`; its `statChanges` and `ailments` stay `no-source`.
- Three `history-conflicts.json` category entries were removed, the Spikes history fact now expects `physical`.
- Council rounds used: 0.

To check in audit: status codes against `dex.statusConditions`; Sheer Cold keeps `chance: 100` from page facts; the fixture's move-page rows had `volatiles` patched in by hand.

Read first: this ticket, `scripts/history/settleMoves.ts`, `scripts/history/pageFacts.ts`.
