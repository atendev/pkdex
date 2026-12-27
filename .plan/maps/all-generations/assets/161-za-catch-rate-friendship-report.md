# Decision report: ticket 161

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| Where the values go | history of `legends-za` and `mega-dimension`, or top-level | history only, where they differ from the snapshot; top-level describes the current games | implementer |
| Which dump row for a species value | default forme, or per forme | default forme, as egg groups already do; Hoopa Unbound and Galarian Stunfisk (friendship 50) ship nowhere and `docs/limitations.md` says so | implementer |
| Conflict entries | record or not | none: the snapshot is another game's value | implementer |
| `granularity` | name the two fields or not | named, so both count as own-source in Z-A | implementer |
| Full real-source build | fetch from Bulbapedia, or check another way | no fetch (sibling ticket's request limit); `buildFormeHistory` run on a built data tree from another worktree with the pinned dump | implementer |
| `tables/side-game-fields.json` | regenerate or hand edit | hand edit of the two keys in `legends-za` `own`, then `docs:regions` | implementer |

## Checks

- `buildFormeHistory` on real data: 41 catch rate and 85 friendship overlays in each group, as ticket 129 counted. All 364 present species have a default forme row.
- `bun test tests`: 1696 pass, 12 skip, 0 fail. Typecheck clean.
- `docs:check`: passes except the snippet typecheck, which needs `dist/`.
- Test fixture `zatextport.json.gz` re-read from the pinned dump; the same rows, with the two new fields.
- Hatch cycles were compared too: no difference in 364 species, so no ticket.
- Not done: a full build on real sources.

## Gates

Grilling and confirmation gates did not apply (task ticket). Commit gate: commit without asking, per the master's brief. CI skipped (blocked by billing).

## Audit

Round 1, two-seat auto mode (gpt skipped: 17 Copilot credits). claude (haiku) 8 APPROVE, gemini (`gemini-4-neon`, low) 9 APPROVE.

Declined, one minor (claude): `side-game-fields.json` was hand-edited and no full build ran. A build needs a Bulbapedia extract the cache lacks; the edit adds the two keys the generator would read from `granularity`.
