---
type: task
blocked_by: [029-pelago-refresh]
assets: [../assets/030-amie-report.md]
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

- [x] Ticket 036's file ships and `dex.amie` reads the shared petting and message files.
- [x] Tests above, type check and `bun run docs:check` pass

## Answer

Pokémon-Amie ships in `data/side-features/pokemon-amie.json`, read through `dex.amie.get(file)`, which also reads the shared `petting` and `affection-messages` files. `cooking/poke-puffs.json` gains `puffs`, the 26 puff IDs. 15 Décor names and all 24 rating titles have no second source and are listed. `manifests/` still need a fresh-source build, and no real-source build was run. Visitor stay chances do not ship. Decisions and audit: [report](../assets/030-amie-report.md).
