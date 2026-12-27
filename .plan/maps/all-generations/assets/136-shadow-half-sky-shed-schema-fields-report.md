# Ticket 136 decision report: schema fields for Shadow Half, Sky and Shed

Branch `t3/shadow-half-sky-shed-schema-fields-1`. Council: round 3 APPROVE, claude 8, gemini 9, gpt skipped (Copilot credits 18, under the 20 threshold). Round 1: both approved at 8. Round 2: gemini 9, claude disapproved at 7 on one blocking problem that round 3 rebutted. Minor problems declined: 3.

## Decisions

1. **Shape of the HP cut.** Options: a bare fraction; `{ fraction, of }`; `HpCut { target, fraction, of }` as a list. Chose the list of `HpCut` (implementer). Shadow Half hits every Pokémon including the user (`target: 'all'`), Shadow Rush (ticket 144) hits the user alone, so one record covers both.
2. **Base of Shadow Half's cut.** The Shadow move page and PokeAPI say "half" with no base. Chose `of: 'current'`, the rule's reading, cited to Bulbapedia's own Shadow Half (move) page (implementer). Council claude seat noted the page is not read by the build and not pinned by a fixture; declined, since the limitation is disclosed in `docs/limitations.md` and in the `readSentence` comment.
3. **Weather as `{ id, turns }`.** Chose the weather ID the sentence names and its turn count (implementer). `ShadowRow.turns` is gone, folded into `weather`.
4. **Screen removal as `MoveId[]`.** The page says "Reflect and similar moves" and names no list. Chose to take the list (Light Screen, Reflect, Safeguard) from PokeAPI's effect text, with `@source pokeapi`, `@crosscheck bulbapedia` (implementer). The build checks each ID is a Generation 3 move.
5. **Cross-check against PokeAPI.** The build now holds Bulbapedia's sentence to PokeAPI's effect text (`readEffectText`, `checkEffectText`) and throws on a mismatch. Page version 2. Round 1 (gemini) found a gap where PokeAPI names a removal the page lacks; fixed, tested.
6. **Scope.** `ShadowMove` only. Its `history` stays `never`. Shadow End keeps `hpCut` and `recoil` markers for ticket 143 (Shadow End's HP cut) and ticket 137's recoil result.
7. **Regeneration.** API report and schema fingerprint regenerated. `tests/golden` unchanged (fixtures build writes the same golden). `docs:check` ts-snippets step and `bun run generate` cannot run in the worktree (no `data/`), so CI on the merged batch covers them.

## Declined minor problems

- Claude seat, round 1: the `of: 'current'` source page is unpinned. Disclosed, no source names the base.
- Claude seat, round 1: the screen list comes from PokeAPI, not the Shadow move page. Disclosed, the page has no list.
- Claude seat, round 3: commit `1069d1d`'s message says the check fails on "any PokeAPI removal the page lacks", which overstates it. The code and docs claim less; history is not rewritten for it.

## Left for others

Ticket 137's note asked for a per-version-group history field. `ShadowMove` has none, so ticket 144 decides how Colosseum's Shadow Rush differs from XD's. It already exists and reads this output. No new ticket.

## Verification

`bun test tests` 1619 pass, typecheck clean, before the round 1 fixes. After them the Shadow tests (23) pass and typecheck is clean.
