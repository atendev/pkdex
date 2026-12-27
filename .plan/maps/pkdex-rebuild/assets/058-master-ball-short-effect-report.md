# Decision report for Redact the Master Ball short effect

The build now ships the Master Ball with neither `effect` nor `shortEffect`. The council audit (single-mode, Claude seat on Haiku) returned APPROVE with 8 out of 10 in round 1.

## What was wrong

The @pkmn `desc` and `shortDesc` for the Master Ball are the same string, and it is game text. The text redaction list named only `effect`, so `data/items/master-ball.json` still shipped the string as `shortEffect`.

## Decisions

### How to remove the sentence

- Options were a second list entry, a rule that redacting `effect` also drops `shortEffect`, or a screen over every shipped string in the validation gate.
- Choice: add `item:master-ball:shortEffect` to `exceptions/text-redactions.json`. The list already works per field, and the other two options add behavior no ticket asked for.
- PokeAPI's own `short_effect` for the item does not replace the removed text. A redacted field is absent, which spec section 3.2 already requires.
- Made by the main thread.

### Whether other fields carry the sentence

- I ran a real build from the source cache (11,917 files) before the fix and searched `data/` without regard to case for four fragments of the sentence. Each matched only `data/items/master-ball.json`.
- A scan of every @pkmn item, move and ability `desc` and `shortDesc` matched only the two Master Ball fields.
- After the fix, a search of the rebuilt `data/` for "ultimate performance" and "catch any wild" matched nothing.
- PokeAPI's effect prose for the Master Ball ("Catches a wild Pokémon without fail") is different text under BSD-3. The redaction list never covered it.
- Made by the main thread.

### How the test catches a return

- Options were sentences pinned in the test, sentences read from @pkmn when the test runs, or a new gate rule.
- Choice: pin the sentences in `tests/gate/pipeline.test.ts`. One test requires the list keys to equal the pinned keys, so removing or adding an entry fails until the test is updated. A second test builds the whole pipeline from the fixtures and searches every output file for the sentences.
- Reading from @pkmn at test time would follow an upstream rewording and stop looking for the old sentence.
- The golden `master-ball` record no longer has `shortEffect`, so the gate also rejects a real build that brings the field back.
- Limit: the search over every file runs on fixtures. PokeAPI prose there is a saved copy, so if PokeAPI later added the sentence to another record, no automatic check on real data would see it.
- Made by the main thread.

### Tracked files that follow from the change

- `manifests/build-manifest.json` is committed with new hashes for `items/master-ball.json` and `manifest.json`. The source manifest did not change.
- `bun run docs:regions` added the new row to `docs/limitations.md`.
- The sentence in `spec.md` that said the list starts with one entry now names both. This applies the existing decision to an identical string and reopens nothing.
- Made by the main thread.

## Audit

Round 1, Claude seat, APPROVE, 8 out of 10, no blocking problems.

One minor problem was declined. The seat asked whether the test changes need a `CHANGELOG.md` entry. `CONTRIBUTING.md` says a data-only change needs none. The shipped difference here is one redaction entry and the data it removes, and the tests do not ship.

## Checks

- Before the list entry existed, four tests failed (the golden item record, the full fixture build, the pinned list and the file search).
- Those full-build failures came from the gate, so after the audit I also put the old list and golden record back for one run. The file search failed and named both fragments in `items/master-ball.json`.
- After the fix, `bun test tests` passed 586 of 586 and `bun run typecheck` reported no errors.
- `bun run docs:check`, `bun run release fingerprint --check` and `bun run build` passed.

## Gates

The master's brief replaced the commit question (commit every time, never merge) and skipped CI. The master runs CI on the merged batch.
