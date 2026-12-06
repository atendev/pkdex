# Build the curated renames file: decision report

Auto mode. Task ticket, so there was no grilling subagent. Council: auto (full), round 2, `APPROVE`.

## Result

- `curated/renames.json` holds 653 entries: 540 evolution chains, 91 formes, 16 moves, 6 abilities.
- `curated/legacy-ids.json` holds the 0.1.x entity ID lists, taken from `data/` at tag `v0.1.0`.
- `scripts/pipeline/renames.ts` parses and flattens the file. The build writes `data/renames.json` from it, and `release plan` checks each `from`.
- Four removed 0.1.x IDs stay unmapped: `the-isle-of-armor`, `the-crown-tundra`, `the-teal-mask`, `the-indigo-disk` (games).
- Nothing was released or published.

## Decisions

| # | Question | Options | Choice and reason | Who |
| --- | --- | --- | --- | --- |
| 1 | [Renames table timing](../../pkdex-rebuild/tickets/025-renames-table-timing.md) says the first release's curated file must be empty. This ticket asks for the 0.1.x entries. | Keep the file empty; supersede that rule | Supersede it. `curated/legacy-ids.json` stands in for the baseline that 0.1.x lacks. | main thread |
| 2 | Where does the typo check on a new entry's `from` run? | In the build; in `release plan` | `release plan`, which has the baseline. A `from` passes if it is a 0.1.x ID, a baseline ID or already in the baseline table. A test also checks the committed file against the 0.1.x list. | main thread |
| 3 | Where do the four split DLC game IDs go? | Map each to one of the new per-version games; leave unmapped | Unmapped. Each splits into one game per version, so no single successor exists. The changelog says so. | main thread |
| 4 | What do 0.1.x cosmetic formes and typed Hidden Powers map to? | Leave unmapped; map to the base record | Cosmetic formes map to the base forme, `hidden-power-<type>` to `hidden-power`. The variant is not carried over, and the changelog says so. | main thread |
| 5 | Do numbered evolution chains get entries? | Omit; map to the root species | Map to the root species. Only readers of the raw data files use them, because the client reaches a chain through a species. | main thread |
| 6 | The client's ID guard rejected the six parenthesised ability IDs before the rename lookup. | Drop the entries; relax the guard on lookups | Fixed in `src/core.ts` and `src/entities.ts`, with TSDoc and `api/` updated and a client test added. An unknown string still gives `undefined`. | implementer, after audit round 1 |
| 7 | The fixture build opted out of the curated file with `renamesFile: null`, on a claim that proved false. | Keep the opt-out; remove it | Removed. The fixture build ships the curated file, and gate tests check that a bad file fails the build and that the client follows every ability, forme and move entry. | implementer |
| 8 | `manifests/build-manifest.json` changes with the new table. | Leave stale; update from a real build | Updated from an offline real build. Only the `renames.json` and `manifest.json` hashes differ. | implementer |
| 9 | The shell guard held one cleanup command. | Run it; skip it | The user answered Run it. | user |

## Audit

| Round | claude (haiku) | gemini | gpt |
| --- | --- | --- | --- |
| 1 | score not recorded in the handoff | no reply, cancelled | score not recorded in the handoff |
| 2 | APPROVE 8 | no reply in about 25 minutes, cancelled; retried once with the full brief: APPROVE 9, no problems | APPROVE 10, no problems |

Decisions 6 to 8 were made after the round 1 dispatch. The retry is not a round. No code changed after the round 2 dispatch, so all three approvals cover the final code.

## Declined minor problems

- claude: 540 chain entries do nothing for the client. Declined, because readers of the raw files store chain numbers and the table is the only place an old ID lives.

## Checks

On the final code: type check passes, and `bun test tests` gives 627 pass, 11 skip, 0 fail. The previous thread also reported 637 pass and 1 skip with real `data/` present, and passing fingerprint, `docs:check` and `build:fixtures` runs.

## Found, not fixed

The client reads `renames.json` under `locationAreas`, `versionGroups` and `learnMethods`, but the build keys the table by directory name (`location-areas`). No curated entry uses those types today. Surfaced as a new ticket, "Fix client rename keys".

## Gates

The runner's commit gate was replaced by the master's instruction to commit every time. CI was not started; the master runs it on the merged batch.
