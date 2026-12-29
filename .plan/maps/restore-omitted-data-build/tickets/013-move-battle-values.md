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

Branch `t3/add-move-battle-values-auto-mode-4`, work in the `wip:` commits. The diff to review is `git diff 23c451c1`.

State: every build step of the move table is done, with docs. 1850 tests pass, 1 skip, 1 fail; typecheck and `docs:check` pass; a full real build succeeded. The one failure is `tests/client/real.test.ts` "a sprite URL is pinned": the `.cache/sources/sprites` copied from the main checkout predates the `home` sprite files, and no sprite code changed here. Delete `data/` (ignored) or refetch that cache.

Left, in order:
1. `deslop` on the diff (base `23c451c1`).
2. Council audit (no round used yet).
3. Decision report `assets/013-move-battle-values-report.md`, `## Answer`, remove this section, commit, push, return `DONE`.

Decisions so far (auto mode):
- The four `manual-fill.json` rows for Z-A Self-Destruct and Explosion were removed: Bulbapedia supplies the same value.
- The single-page facts are constants with revision numbers, not a build-time read.
- The five Z-A accuracy boxes are not a real Z-A accuracy (noted in ticket 014). `accuracy` stays `did-not-exist`.
- The description decides the effect, the box only the chance. Muddy Water ships Speed -1.
- "Move more slowly" and "movement speed" ship as Speed one stage.
- Salt Cure, Stone Axe, Spectral Thief stay `no-source`; conditional effects name nothing.
- Status codes are words in Z-A and Arceus; Japanese Gen 1 uses `frz` like other main-series history.
- `statChanges[].forme` holds `enamorus` and `enamorus-therian`.
- A volatile state is added to a damaging move only where its statuses are known.
- Power Shift ships `styles.turns` beside `swapsStats`; its `statChanges` and `ailments` stay `no-source`.
- Three `history-conflicts.json` category entries were removed; the Spikes history fact expects `physical`.
- Shadow Rush's Colosseum `flavorText` already ships (ticket 003); nothing added.
- `effect` history: only PokeAPI `abilitychange` rows for `emerald` and `platinum` (new source `abilityChanges`), as `ruby-sapphire` and `diamond-pearl` text. `moveeffectchange` has no row inside a generation, so no move gets one. Flag this to the council: the decision row sits under "Move values".

Open for the audit: status codes against `dex.statusConditions`; Sheer Cold keeps `chance: 100` from page facts; the fixture's move-page rows had `volatiles` patched by hand; `tests/fixtures/pipeline/abilityChanges.json.gz` was written from a live query, not by `fixtures:trim`; `manifests/` were restored, so they do not list the new source.

Read first: this ticket, `scripts/history/settleMoves.ts`, `scripts/history/pageFacts.ts`, `scripts/history/abilityOverlays.ts`.
