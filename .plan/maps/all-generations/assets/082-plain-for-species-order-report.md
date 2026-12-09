# Match the plain forSpecies order to its docs: decision report

## Decisions

1. **Which one changes, the order or the docs?**
   Options: reword the docs to plain index order; move `national` first in the plain call; ship full PokeAPI ID order.
   Choice: move `national` first. The docs, the rebuild spec (section 14) and the view's `forSpecies` already promise it, and one species now lists its dexes in the same order on `dex` and on a view. Made by: implementer.

2. **What about "PokeAPI id order" in the rebuild spec?**
   The spec's "pokedexes-index order (PokeAPI id order, `national` first)" assumed the index was in PokeAPI ID order. It is in dex ID order, and so are `pokedexes.list` and `bySource`.
   Choice: drop "PokeAPI id order". The other dexes follow in index order. The finished rebuild spec is left as written, and the ticket answer supersedes that wording by name. Made by: implementer.

3. **Sort in the build or in the client?**
   Options: write `national` first into `indexes/species-pokedexes.json`; sort in the client.
   Choice: the client. The shipped file stays in dex ID order, and the view drops its own re-sort because it filters the plain call's rows. Made by: implementer.

4. **CHANGELOG line?**
   Choice: none. The only release, v0.1.0, has no `forSpecies`. Made by: implementer.

## Evidence

- The behavior test failed before the change and passes after it. The fixture now lists `kanto` ahead of `national`.
- The first full run had one failure, the stale `api/pkdex.d.ts`. It was regenerated.
- Typecheck, `release fingerprint --check` and `docs:check` pass.
- The full suite on the final code: 1160 pass, 11 skip, 0 fail.

## Audit

Council APPROVE in round 1, full mode: Claude 8, Gemini 10, GPT 8. No blocking problem.

Declined, both minor and from one seat each:

- GPT: the TSDoc states the order but not why `national` leads. The reason belongs in the ticket answer, not the API contract.
- Claude: other prose with the old wording was not shown to be searched. A `git grep` outside `.plan` for the old phrases finds only the new test name, so there is nothing to change.
