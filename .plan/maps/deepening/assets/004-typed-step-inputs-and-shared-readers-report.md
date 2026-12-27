# Type the pipeline step inputs and load each reader once: decision report

## Built
- `scripts/pipeline/stepData.ts`: `StepData` names the type of every seed and step output; `step()` types `run` from the listed names. No cast inside it (method bivariance makes it a `Step`).
- Seed types derive from `SourceRows` and `ADAPTERS`, so a new source needs no second list.
- Every step in `steps.ts` uses `step()`. `as never`: 113 on the base tree (ticket said 137 at `eeea303`; adapter and resolver work removed some) to 0.
- New reader steps `almars` and `serebii`; `za-textport` split into the reader and `za-textport-check`. Wild steps take `pkhex.map` and `zaTextport.map`.

## Evidence
- `bun run typecheck` clean; `bun test tests` 1770 pass, 12 skip, 0 fail.
- Offline build before and after from one filled cache: `data/` and manifests identical; report findings identical (only `startedAt`, `durationMs`, `commit`, `steps` differ).
- `compile`, `docs:check`, `release fingerprint --check` clean; `api-report` no diff.
- The main checkout's PokeAPI cache holds fixture rows (learnset failures, presence check 22). The scratch copy dropped `pokeapi/` and refetched it.

## Decisions (implementer)
| Question | Options | Choice |
|---|---|---|
| What counts as a reader? | Source readers only; also crosswalk, redactions, conflicts, tables | Source readers. The others are repo files, and exception sets are already shared per build. |
| How to build Almars once, when its forme ids come after its first user? | Lazy ids; two instances; move the forme join out | `checkAlmars` does the forme join from the `formeIds` it already gets; `Almars.formeId` removed. |
| `moves` runs before `almars` can exist | Second instance; read raw data | Reads `rawAlmars.colosseum.shadowMoves`, the same data `game()` returned. |
| Paged row types lack `id` | Add to each raw type; add in `PagedSeeds` | `PagedSeeds`, since `fetchPaged` guarantees it. |
| Types exposed a dead branch: evolution regions read a top-level `rawGames.versiongroupregions` that no row has | Keep with a cast; delete; fix to `versiongroup.versiongroupregions` | Delete. Same behaviour. Using the nested regions would be a behaviour change and nothing fails without it today. |

## Audit
Council: single mode (haiku; Gemini weekly quota used up, Copilot credits 17). Round 1 APPROVE, claude 8.

Declined minor problems:
- Readers now get real ids where some users had empty lists: those users call only data methods (`heldItems`, `colosseumSpecies`, `itemName`, `names`, `data`), and the build is identical.
- `pkhex.map`, `zaTextport.map` equivalence: each is the constructor argument, parsed from the same table.
- Dead regions branch: checked against the fetched rows; none has a top-level `versiongroupregions`.

## Gates skipped
Commit gate (auto mode), CI (billing-blocked).
