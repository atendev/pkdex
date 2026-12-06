# Ticket 039: Mark the missing values in today's data. Decision report

Branch `t3/mark-todays-holes-h1` (continues `t3/mark-todays-holes`, WIP `c1ca0ed`). Repo gate used: the runner's gates, with the master's overrides (commit with no question, no CI, no merge).

## Decisions

1. **Which fields get a marker.** Question: where does an `absent-fields.json` entry leave a field out? Options: only the fields the ticket lists, or every optional field. Choice (implementer, from the ticket): exactly the 115 entries: forme `baseExperience` (53), `evYield` (53), `height` (4), `weight` (1); item `name` (1) and `introducedIn` (2); Pokédex `introducedIn` (1). Gigantamax weight, text redactions, sprite gaps and the rebuild spec's own `null`s are untouched.
2. **Item loses `Keyed`.** Question: how can `Item.name` be `string | Missing` while `Keyed` fixes it as `string`? Options: widen `Keyed` for every record; inline the head fields on `Item`. Choice (implementer, thread 1): inline `id`, `name`, `sourceIds` on `Item`, so no other record's `name` changes type.
3. **`introducedIn` required on Item and Pokedex.** Question: optional or required with a marker? Choice (implementer): required, a value or a marker, so a reader never meets a silent `undefined`. The exceptions file still gates each marker.
4. **Markers sit in `formesBase`.** Question: the build writes markers into `formesBase` (forme rows before the overlays), which the `history:markers` check flagged as an output whose type lists no `Missing`. This was the validation error behind the five failing pipeline tests. Options: skip the check for `formesBase`; list `formesBase` as a `Forme` record in `SNAPSHOT_MARKER_RECORDS`. Choice (implementer, thread 2): list it, so the check still rejects a marker in any field the type does not list.
5. **Report counts once.** Question: `collectMissing` counted every marker in both `formes` and `formesBase` (226 instead of 115). Choice (implementer): skip `formesBase` as an intermediate output, with a test. Marker bytes in the report now match what the files carry.
6. **Filters.** Question: how does a marker row match a client filter? Choice (implementer, thread 1): a marker matches only `{ not }`; `{ not: [] }` matches nothing; filter value types exclude `Missing` (`Plain<V>`). Covered by `tests/client/filters.test.ts`.
7. **Presence.** A marker `introducedIn` is left out of the roster entity, the same as an absent one, so the presence build lists the item as before. Covered by a test.
8. **`gaps.md`.** Five rows added (forme `baseExperience`/`evYield`, forme `height`/`weight`, Hopo Berry, Oak's Parcel, National Dex `introducedIn`), status `confirmed`, found by ticket 039. Games are named only where a source ties the record to one.
9. **Fingerprint.** The record shapes changed, so `manifests/schema-fingerprint.json` was regenerated. The master regenerates it again after merging 054 and 031.

## Verification

`bun test tests`: 921 pass, 0 fail. `bunx tsc --noEmit`: clean. `bun run release fingerprint --check`: current. Fixture build report: 0 errors, `## Missing values (115)`, one per `absent-fields.json` entry, every marker listed. `data/` moved to the scratchpad and `src/generated/encounters.ts` restored.

## Council

Full 3-seat council (claude on haiku, gemini-4-neon, GPT through Copilot), no seat skipped. Thread 1 ran no council, so the count starts at round 1 here.

- **Round 1.** claude APPROVE 8, gpt APPROVE 9, gemini DISAPPROVE 7.
  - Gemini, blocking: `Forme.height`, `evYield` and `baseExperience` stay optional (`?: T | Missing`) although the build always writes a value or marker. **Rebutted.** They were optional before the ticket (`git show 7736b95:src/records.ts` lines 255-272), the question asks for `T | Missing`, not required, `weight` must stay optional for Gigantamax, and making the rest required reshapes every hand-built Forme and the overlays that 028 and 038 build on. Gemini dropped it in round 2.
  - Gemini, minor: the brief's "226 to 113" count. **Fixed.** The build report says 115 (226 before the skip); the brief was wrong, the report now says 115.
  - Gemini, minor: no unit test for a non-Gigantamax weight marker. **Declined.** The branch needs a forme that neither PokeAPI nor `@pkmn` gives a weight; the fixtures cannot reach it, and the fixture build reports `forme.weight 1` (Eternatus-Eternamax). A first attempt at the test failed for that reason and was removed.
  - Claude, minor: the `## Handoff` block in the ticket. **Fixed** in the closing commit. Test name overstated its case: **fixed** (renamed). Missing space in `const kind =`: **fixed**.
- **Round 2** (changed hunks only, 26 lines). claude APPROVE 8, gemini APPROVE 9, gpt APPROVE 9.
  - Claude, two minors, **declined**: the renamed test title does not name the `height: null` in its setup, and the 26-line hunk hid the later assertions. Both concern a test title; the test passes and asserts all three.

**Verdict: APPROVE at round 2.** 2 minor problems declined in round 2, 1 declined in round 1.

## Surfaced

- Possible follow-up: make `Forme.height`, `evYield` and `baseExperience` required (value or marker) once 028 settles the Forme history shape. Not needed for this ticket.
