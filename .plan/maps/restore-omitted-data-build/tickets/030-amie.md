---
type: task
blocked_by: [029-pelago-refresh]
assets: []
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2026-12-31T14:01:00Z
---

# Ship Pokémon-Amie data

## Question

`side-features/pokemon-amie.json`, `dex.amie`, and puff IDs in `poke-puffs.json`.

Implements: [How Pokémon-Amie data ships](../../restore-omitted-data/tickets/036-amie-shape.md). Read their Answers. Do not reopen them.

## Tests

- 206 Décor items, none of them a bag item.
- Visitor stay chances do not ship.
- A name the second source does not match keeps Bulbapedia's spelling and is listed.

## Done when

- [ ] Ticket 036's file ships and `dex.amie` reads the shared petting and message files.
- [ ] Tests above, type check and `bun run docs:check` pass
