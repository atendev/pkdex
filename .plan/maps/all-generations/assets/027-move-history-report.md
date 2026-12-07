# Build move history: decision report

Ticket: [Build move history](../tickets/027-move-history.md). Auto mode. Master branch: `wayfinder/all-generations-master`.

## What shipped

Moves carry `history: { [vg]: overlay }`. 618 of 935 moves have it, 1,958,677 bytes of overlay JSON in total (about 0.68 MB of that is markers). The largest move file is `substitute.json` at 29 KB.

## Build decisions

| Question | Choice | Other option | Who |
| --- | --- | --- | --- |
| Where do the values come from? | `type`, `category`, `power`, `accuracy`, `pp`, `priority`, `target` from the history resolver. The other fields from the group's `@pkmn` entry with the group's mod laid over it. | Resolve every field through the resolver. | Implementer |
| Effect fields in snapshot and overlay | One shared function (`moveEffectFields`), so the two cannot drift. | A second copy for overlays. | Implementer |
| Which groups get an overlay? | Groups where the move is present or unknown. | Every group. | Implementer |
| Side games with no source | `no-source` on power, accuracy, PP, crit ratio and every effect field for Legends: Arceus, Z-A and Mega Dimension, plus Growth's type in Z-A and Mega Dimension. | Copy the generation's value. | Spec 2.1 rule 5 |
| Optional field the snapshot has and the group lacks | `none-in-this-game`. | Leave it out, which would read as unchanged. | Spec 10.1 |
| Markers on fields the record type does not mark | Move overlays may hold them (`OVERLAY_MARKER_FIELDS`). | Widen every snapshot field type. | Implementer |
| Champions Curse | The mod blanks `volatileStatus` because its code applies it, so the generation's value stands (`MOVED_TO_CODE`). | Ship Curse with no ailment. | Implementer |
| Japanese Red/Green Blizzard | `ailments` ships the mod's 30%. The text still says 10% because no source has it. Gap row added. | Write new text by hand. | Implementer, gap rule |
| Redacted text | A redacted effect text appears in no overlay. | Redact the snapshot only. | Implementer |
| Shadow Rush history fact | Left to ticket 030. | Add it here. | Implementer |

Curse's `unknown` type, Bide's simulator device and the category-by-type shape were already built by earlier tickets. This ticket adds their history facts.

## Audit

Full three-seat council, two rounds.

| Seat | Round 1 | Round 2 |
| --- | --- | --- |
| claude (haiku) | APPROVE 8 | APPROVE 8 |
| gemini | DISAPPROVE 7 | APPROVE 10 |
| gpt | APPROVE 8 | APPROVE 10 |

Fixed:

- No Bide history fact (gemini, blocking). Added in `70b80ee`.
- `UPDATE_GOLDEN` would write snapshot-only records over the golden move history (gemini, minor). Fixed in `664510b`. An update run now leaves `tests/golden/moves.json` unchanged.

Declined minors:

1. Move facts run only in the gate build (claude). All history facts run there.
2. `no-source` on every side-game effect field (claude). Spec check 8 asks for it.
3. Blizzard 30% text mismatch (claude). A gap row records it.
4. Growth marker in Mega Dimension (gpt). Mega Dimension is Z-A's DLC.
5. Round 2 Bide fact checked against the reported gate run only (claude). The seat is limited to the diff. The fixture build passed and the built `moves/bide.json` has type `normal`.

## Checks on the final code

- `bunx tsc --noEmit`: clean.
- `bun test tests`: 957 pass, 11 skip, 0 fail.
- `bun run build:fixtures`: passes, history facts included.
- `bun run release fingerprint --check`: current.

## Gates

- Commit gate: commits made without asking, as the master's brief says.
- CI: skipped, as the master's brief says. Every commit has `[skip ci]`.

## Surfaced

- Nothing writes `granularity` to `version-groups.json` (task, after tickets 027 to 029).
- View types must type the overlay-only markers (`OVERLAY_MARKER_FIELDS`) as `T | Missing` (belongs to the client view ticket).
