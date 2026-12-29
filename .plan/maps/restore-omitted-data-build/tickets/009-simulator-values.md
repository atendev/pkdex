---
type: task
blocked_by: []
assets: []
claimed_by: wayfinder-master-1798449430
claimed_at: 2026-12-29T04:38:00Z
---

# Add simulator values to moves, types, species and items

## Question

The ordinary fields in ticket 010's Moves and Types, species, items tables.

Implements: [Which simulator values get fields](../../restore-omitted-data/tickets/010-simulator-fields.md). Read their Answers. Do not reopen them.

## Tests

- `thunder-wave` `typeImmunity` is `applies`; `thousand-arrows` is `{ignored: ['ground']}`.
- Baddy Bad's Reflect lasts 5 turns.
- A species with both `restricted-legendary` and `sub-legendary` fails the build.
- Type immunities in Arceus and Z-A groups are `no-source` until ticket 015.

## Done when

- [ ] Every field in both tables ships as history or plain fact as the table says.
- [ ] Tests above, type check and `bun run docs:check` pass

## Handoff

Branch `t3/simulator-values-moves-types-species-items-4` (cut from `...-2` at `17dff94`), base `7447070`. Per worktree: `bun install`, touch `wayfinder-no-publish`; `docs:check` needs `npx tsc -p tsconfig.build.json` first.

Done: every field in both tables is built. 1815 tests, type check and `docs:check` pass. Counts checked on a full fixture build: they match the spec, except `fieldEffect.turns` is 29 (the spec's 24 plus borrowed effects such as Baddy Bad).

Left, in order:

1. Docs: `CHANGELOG.md`, `NOTICE`, `LICENSE-DATA`, `docs/limitations.md` (ticket 010 "Gaps"), ADR 0005; "Adding a field" in `CONTRIBUTING.md`.
2. Check the schema fingerprint (commit 76deb27 shows how) and that the XD effect check in `history/xdCode.ts` holds on a real-source build if one can run.
3. Deslop, council, decision report in `assets/`, `## Answer`, delete this section.

Decisions (agent):
- `ignoreImmunity`, `noPPBoosts`: raw `data.Moves` entry with the mod entry over it. A mod's `condition` is merged into the base one.
- Turns: `@pkmn/sim` conditions. Beat Up and Toxic condition durations (old mods) are bookkeeping, so no `effectTurns`.
- A secondary's volatile (Syrup Bomb) carries `turns` on its ailment.
- New move fields in Arceus and Z-A: `no-source` only where the move has a value. Type `immuneTo` there: `no-source` on every type.
- Elsewhere a type's `immuneTo` overlay is written only where the snapshot has one; an empty older list is `none-in-this-game`. Gen 1 drops `sandstorm`.
- `dex.ts` view types now mark `PokemonType` overlay places.
- `weather` also lands in XD's settled values for Shadow moves (left as is).

Council: not started (round 0).
