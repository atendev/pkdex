# Decision report: ticket 162

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| Where the Japanese groups get the value | add them to PKHeX's `rb` table for all fields; a catch-rate-only borrow; a per-value override file | borrow the catch rate only, from the Red and Blue table (`CATCH_RATE_GROUP` in `scripts/history/formeOverlays.ts`). The report behind the ticket checked no other field against the Japanese groups | implementer |
| Does the borrow change other species | | No. The fixture build writes a Japanese catch rate overlay for Raticate alone | implementer |
| Base experience of the Japanese groups | fix here; ticket | ticket. They ship the current value (Raticate 145, Red and Blue 116). PKHeX `rb` differs from the PokeAPI value for 148 of 151 species | implementer |

## Verification

- New test in `tests/history/formeOverlays.test.ts`, red before the change.
- `bun test tests`: 1696 pass, 12 skip, 0 fail. `bun run typecheck` and `bun run docs:check` pass.
- Fixture build (offline): Raticate ships 90 in `red-green-japan`, `blue-japan`, `yellow` and `red-blue`, 127 at the top level.
- The real `bun run build` was not run: the local cache lacks Bulbapedia entries, and this ticket made no Bulbapedia requests. No CI run.

## Audit

Round 1, auto two-seat (gpt skipped: 17 Copilot credits). claude (haiku) 8 APPROVE, gemini (`gemini-4-neon`, low) 10 APPROVE.

Declined, all minor, claude seat:

- The new ticket link in `docs/limitations.md` could not be checked from the diff. The file exists and `docs:check` passes.
- The borrow applies to every species, on a comparison with the latest PKHeX table. Checked after: the fixture build overlays Raticate only.
- The nested ternary is harder to read. Style only.

The grilling and confirmation gates did not apply. The commit gate was skipped on the master's instruction.
