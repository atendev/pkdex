# Decision report: Fill Shadow End's self HP cut from its Bulbapedia page

Ticket: [143](../tickets/143-shadow-end-hp-cut.md). Type: task, run in auto mode. Builds on [137](./137-shadow-end-recoil-fraction-report.md) and ticket 136.

## Decisions

| Question | Options | Choice | Made by |
| --- | --- | --- | --- |
| Q1. Where does the fraction and base come from? The Shadow move page's sentence for Shadow End only says the damage "rebounds on the user". | Read a second Bulbapedia page (Shadow End's own); take the pair from PokeAPI's effect text with the sentence as the second source; hard-code `[1, 2] current` | PokeAPI's effect text ("User takes 1/2 of its current HP in recoil."), which ticket 137 named the authority. The sentence is required to say the damage rebounds on the user, so the two sources must agree that a user cost exists. No second page is fetched. | implementer |
| Q2. How does the sentence reading change? | Keep `unnumberedRecoil: boolean`; `selfCost?: true` | `selfCost?: true`, set from the same `recoil` flag, absent otherwise. This drops the `unnumberedRecoil` special case and the `recoil`/`hpCut` marker exceptions in the build, as ticket 137 asked. | implementer |
| Q3. What does the check compare? | Compare only that some cost exists; also pin the fraction and base | Both. `checkEffectText` fails when the sentence and the text disagree on a user cost, and when the text's user cut is anything but half of current HP (ticket 137's pair). A change in PokeAPI's text fails the build, naming the value. | implementer, gemini seat (round 1) |
| Q4. Does Shadow End keep a `recoil` marker? | Keep `no-source`; leave the field out | Left out. `recoil` is a fraction of damage dealt, and the move has none. Without the page, End keeps both markers. | ticket 137, implementer |
| Q5. Colosseum Shadow Rush ("hurts the attacker") | Fill it here; leave it | Left to ticket 144. The build reads only `xd/` rows, so Rush is untouched. | implementer |
| Q6. `@source bulbapedia` tag on `ShadowMove.hpCut` | Add a second source tag; leave it | Left. The tag is single-valued across `src/records.ts`, and the field's doc text says Shadow End's cut comes from PokeAPI's text. | implementer |

## Changes

- `scripts/history/bulbapediaShadow.ts`: `selfCost` replaces `unnumberedRecoil`; `readEffectText` reads "User takes N/M of its current|max HP in recoil." as a user cut; `hpCutOf` gives the filled cut; `checkEffectText` compares the sentence and the text and pins half of current HP.
- `scripts/build/shadow.ts`: the `recoil` and `hpCut` marker exceptions are gone, and `hpCut` comes from `hpCutOf`.
- Tests in `tests/history/bulbapediaShadow.test.ts` and `tests/build/shadow.test.ts`. Docs: `docs/limitations.md`, `CHANGELOG.md`, the `hpCut` text in `src/records.ts` and `api/pkdex.d.ts`.
- `bun test tests`: 1628 pass, 12 skip, 0 fail. Typecheck clean.
- Not run locally, since `data/` is absent: `generate`, `docs:check` snippets, and the `manifests/build-manifest.json` hash for `moves/shadow-end.json`, which changes. Those run in the master's CI on the merged batch.

## Audit

Council in auto mode, two seats (gpt skipped: Copilot credits 18 <= 20). APPROVE at round 2 of 5: claude 9, gemini 9. One minor problem declined (Q6).

- Round 1: claude APPROVE 8, one minor (fixed: the CHANGELOG said `recoil` "is no longer no-source" where it is left out). Gemini APPROVE 8, two minor: the fraction and base were not pinned (fixed, Q3); the `@source` tag (declined, Q6).
- Round 2 (changed hunks): claude APPROVE 9, gemini APPROVE 9, no problems.

## Surfaced

None. Ticket 144 (Shadow Rush) already exists.
