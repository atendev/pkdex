---
type: task
blocked_by: [028-ids-and-schemas]
claimed_by: wfm-pkdex-rebuild-master-1796188013
claimed_at: 2026-12-02T08:00:00Z
assets: []
---

# Implement moves and abilities

## Question

Implement the settled rebuild spec for this slice, split out of [Implement species, formes, types and natures](./029-core-entities.md) so no ticket outgrows one session. Read only: spec.md sections 6.4, 6.6 (move and ability flags, `gimmick`), 3.2 (redaction list), 4.6. Cited ticket Answers hold the reasoning if the spec is ambiguous. Do not reopen decisions. If the spec contradicts itself or the code, return STOPPED with the contradiction.

Implement the transform steps for moves and abilities with the field set of Field inventory per entity, including the move data gap fixes, raw @pkmn `flags`, and move `gimmick`. Apply the text redaction list to their prose. Do not touch species, formes, items or tags.

Done: moves and abilities build from the cache, pass their schemas and the section 6.4 invariants, and golden records exist for each. Keep the repo's tests and type check green (`tsc` needs `NODE_OPTIONS=--max-old-space-size=12000`).

## Handoff

Branch `t3/moves-abilities-rebuild`, sha in the wip commit. Audit round: 0 (no council run yet). Tag `wfm-pkdex-rebuild-041-1796188013`.

**Done (uncommitted work is now in the wip commit):** added paged PokeAPI sources `moves` and `abilities` (`scripts/pipeline/sources.ts`, `rawTypes.ts` `RawNamedRow`, seeds `rawMoves`, `rawAbilities` in `steps.ts`). Cache already holds both (938 moves, 374 abilities); `.cache/` is copied in this worktree (gitignored).

**Left, in order:**
1. `scripts/pipeline/redactions.ts`: `TextRedactions` over `loadExceptions('text-redactions','exceptions')`, key `type:id:field`; stale own-type entries throw. Missing file means no entries. Master Ball entry is 042's.
2. `scripts/build/lib/availability.ts` (null→standard, Past/Gigantamax→past, Future, LGPE, Unobtainable; CAP excluded) and a helper that resolves PokeAPI rows through `resolveRow`/`checkCrosswalk` (only `move`/`ability` rows) to a pkdex ID → primary PokeAPI name map.
3. Rewrite `scripts/build/moves.ts`, `abilities.ts` as pure builders emitting `MoveSchema`/`AbilitySchema` records (parse for key order, sorted IDs). Step `moves` inputs `rawMoves`, outputs `moves`; `abilities` likewise. Delete `tags/moveTags.ts`, `tags/abilityTags.ts` and the `move-tags`/`ability-tags`/`movesBase`/`abilitiesBase` wiring in `steps.ts`. Load crosswalk and exceptions by `import.meta.url` path.
4. Append crosswalk entries to `crosswalk/crosswalk.json`: map move `vice-grip`→`vise-grip`; 18 merges `<z>--physical`+`--special` (primary physical) for the generic Z-moves; drop predicate move id>10000 (Shadow moves); split ability `embody-aspect`→4 `embody-aspect-*` (sourceIds.pokeapi `embody-aspect` on all four); drop ability row `aura-guard` (id 314, @pkmn lacks it, no ability field comes from PokeAPI); drop predicate ability id>10000 (Conquest). Counts: 935 moves ship after Hidden Power dedupe (take the entry named "Hidden Power", showdown id `hiddenpower`), 316 abilities (non-CAP, num>0).
5. Move rules found: `power` absent on status, basePower 0 (43 non-status moves, rule 6.1 beats "keep value"), isMax moves with basePower 10 plus Max Flare 100, G-Max Drum Solo/Fireball/Hydrosnipe 160 (decide: absent for all `isMax`, record in report), generic Z-moves with basePower 1 (18). `isZ` string is the crystal ID (35 moves, `toId(Dex.items.get(x).name)`); `isMax` string gives `gmaxForme` = `toId(Dex.species.get(isMax+'-Gmax').name)` (33). Max-move target: `max-guard` for status, else the `isMax===true` non-status move with matching type (18). Only Struggle lacks `maxMove`. `statChanges` target `user` when move.target is `self` or from `self.boosts`, else `target`. Ailments read top-level `status`/`volatileStatus` and `secondaries[]`. Flags: sorted raw keys.
6. Tests: `tests/transform/moves-abilities.test.ts` (invariants, redaction stale, counts, determinism), golden records `tests/golden/{moves,abilities}.json`, fixture `tests/fixtures/sources/pokeapi-move-ability-names.json` (ids and names for the full crosswalk check). Add to `bun run test` script.
7. `bun run build --offline --only moves` check, `bun test`, `NODE_OPTIONS=--max-old-space-size=12000 tsc`, restore `data/` and `manifests/` with `git checkout`. Then council audit (single mode), decision report `assets/041-moves-and-abilities-report.md` (unslop), Timing close, commit, push, PR to `wayfinder/pkdex-rebuild-master`.

**Read first:** this section, spec 6.4 and 6.6 lines 287-310, 374; `scripts/ids/crosswalk.ts`; `scripts/schema/moves.ts`; `scripts/pipeline/steps.ts`.
