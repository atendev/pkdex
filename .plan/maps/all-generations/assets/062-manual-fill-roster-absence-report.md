# Decision report: Match manual fill to rosters the way the item builder does

## Decisions

1. **What counts as "this group holds the record"?**
   Options: keep the roster-only check, treat a rosterless group as present with no other gate, or call the builder's `hasOverlayPlace`.
   Choice: call `hasOverlayPlace`, so the fill and the history build share one rule. It keeps a group with no roster of the kind, and drops groups before the record's `introducedIn`. Made by: main thread.

2. **Which kinds change?**
   Choice: items, formes, species, moves and abilities go through the shared rule. Types keep `typePresentAt`. In real data only items (six groups) and formes and species (Colosseum, XD) have rosterless groups, so moves and abilities behave as before. Made by: main thread.

3. **Species rule.**
   Choice: copy the species history builder: gate on the species' `introducedIn`, then keep the group if it has no forme roster or lists one of the species' formes. Made by: main thread.

4. **An `introducedIn` that is itself a marker.**
   Choice: no gate, as in the builder. The check reads the record as it was before fills, so filling `introducedIn` in the same run does not change which groups keep their old value. Made by: main thread.

5. **Group-keyed fills in a rosterless group.**
   Effect: `item:<id>:<field>:colosseum` now applies where the group reads a marker through the top level. It used to fail with "holds no marker". Made by: main thread.

6. **Docs.** `docs/manual-fill.md` now says which groups hold a record. Made by: main thread.

## Checks

- Four new tests, all failing before the change.
- Full offline build with a temporary `item:cheri-berry:naturalGift` fill: passed. The rosterless groups other than Let's Go read `did-not-exist`. Let's Go keeps its own earlier overlay, which belongs to [Fix the Let's Go move roster](../tickets/060-lets-go-move-roster.md). Diamond-Pearl's overlay is dropped because it equals the new top value. The temporary entry was removed.
- The build used a full source cache copied from a sibling session. PokeAPI was not refetched.
- `bun test --timeout 30000 tests`: 1074 pass, 11 skip, 0 fail. Type check and release fingerprint check pass.

## Skipped gates

Requirements and implementation notes confirmation (runner's confirmation override). Commit gate: the master's brief says commit without asking. CI: the master runs it on the merged batch.

## Audit

Council APPROVE, round 1 (full mode): claude 9, gemini 8, gpt 9.

Declined minor problems, one seat each:

- The species rule passes a bare forme ID, so it skips the forme's `introducedIn`. Presence check `presence:20-before-introduced` already stops a roster from listing a forme before it was introduced, so the result is the same.
- The new docs sentence does not mention `introducedIn` for groups that have a roster. The same check makes it moot.
