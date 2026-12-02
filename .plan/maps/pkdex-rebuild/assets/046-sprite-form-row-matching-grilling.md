# 046 grilling (auto mode, attempt 2)

Evidence (live snapshot, 2026-12-02): all 45 gap formes match a non-default `pokemon-form` row by exact name, none has a `pokemon` row, all 45 rows carry sprite URLs (11 to 71 keys), and no path equals the parent `pokemon` row's path for the same key.

Decisions (main thread recommended, grilling subagent on sonnet accepted all):

1. Qualifying row: only a non-default form row resolved by exact name to the forme, only when the forme has no `pokemon` row. Crosswalk entries and default form rows never qualify.
2. Not borrowing: the row is the forme's own. New check 11 fails the build when a forme's form-row path equals its parent `pokemon` row path for the same (set, variant); pairs on one side only are skipped.
3. No schema change and no `sourceIds` change.
4. The species step outputs `formeSpriteRows` (forme → {row, parent}); the sprite step consumes it.
5. A `pokemon` row added upstream later wins automatically.
6. Gap list: drop the 45 forme entries, keep 4 Ogerpon Tera and 14 items.

Subagent concerns, handled: check 11 skips one-sided pairs; checks 1 and 2 run on whichever row is read (same `resolveSubject`); 9.2 wording separates the forme rule from the appearance rule.
