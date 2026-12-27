# Decision report: ticket 172, the Japanese groups' base experience

Audit: APPROVE at round 2 (claude 8, gemini 9; gpt skipped, Copilot credits 17). Round 1: claude 6 DISAPPROVE, gemini 9 APPROVE. Claude's two blocking problems were that the decision rests on absence of evidence (rebutted, and dropped in round 2) and that the `gen1jpn` counter-evidence was not weighed (fixed: the "Evidence against" paragraph).

Recommendations are the main thread's. "Grilling" is the subagent on `sonnet` that answered for the user.

| # | Question | Options | Choice | By |
|---|---|---|---|---|
| 1 | What do the groups ship? | the `rb` value; `no-source`; the current value | the `rb` value | grilling accepted, on condition that the docs call it an inference |
| 2 | Both groups? | both; Red and Green only | both | grilling accepted for another reason: ticket 162 did the same and nothing shows a difference. It rated PKHeX's save handling as weak evidence, and the ticket now says so |
| 3 | Which fields? | base experience beside catch rate; the whole `rb` row | base experience only | grilling accepted |
| 4 | Where is the inference stated? | `limitations.md`; also `gaps.md`; nowhere | `limitations.md` | grilling accepted |
| 5 | Tests | Raticate and a 151-forme sweep; also a permanent check that the other fields equal `red-blue` | Raticate, the sweep and a one-time diff. A permanent check would fail when a Japanese source supplies a real difference | grilling asked for the permanent check, then accepted this |
| 6 | Build here? | here; a task | a task | grilling accepted |
| 7 | A Japanese source that disagrees later | it wins; keep the borrow | it wins, per species and field | grilling accepted |
| 8 | Provenance in the data | docs only; a new field; the existing `granularity` map | `granularity` leaves both fields out for the two groups, which is documented as inferred | grilling first accepted docs only, on my wrong premise that the data holds no such mark. It accepted this in round 3, asked that ticket 178 not count a borrowed table as a group's own source, and put the check in the one-time diff |

## Evidence

Read 2026-12-23.

- `tests/fixtures/pipeline/pkhex.json.gz` (PKHeX commit cd20cbed), base experience of species 1 to 151 against `rb`: no difference in `y`, `gs`, `c`, `rs`, `e`, `fr`, `lg`; 6 in `dp`, `pt`, `hgss` (Abra, Machop, Geodude, Omanyte, Kabuto, Kabutops); 148 in `bw` and in `sv`. PokeAPI's `base_experience` differs for 148. `rb` and `y` differ in nothing but four catch rates.
- pret against PKHeX: the build's existing check compares base experience, and `docs/limitations.md` records no disagreement.
- `PKHeX.Core/Saves/SAV1.cs` at the same commit: `Personal = Version == GameVersion.YW ? PersonalTable.Y : PersonalTable.RB`, in both constructors, each of which also sets `Japanese`.
- Bulbapedia through its API: "Pokémon species data structure (Generation I)" (revision 4644887) and "List of Pokémon by effort value yield in Generation IV" (revision 4081750): "As of Generation V, the base experience values of most Pokémon have been changed based on their base stat totals."
- Web searches in English and Japanese found no page that compares Japanese and international base experience.
- Prototype, reverted: `bun run build:fixtures` before and after differs in 148 `baseExperience` values per group, plus the manifest. The two groups' forme and species history then equals `red-blue` in every field. `granularity` did not change. `bun run typecheck` passed. `bun test tests` gave 1719 pass, 1 skip, 3 fail. Two failures are tests of a real `data/` that ran on the fixture data. The third is the API report, compared with types generated from the fixtures. With the prototype and the generated file reverted, `bun test` on `tests/client/api-report.test.ts` gives 1 pass, 0 fail. Without `data/`, `tests/client/real.test.ts` skips all 9 of its tests, so those two failures come from the fixture data being there.

Skipped gates: user interview (auto mode), unslop on this report, CI and the commit question (the master's overrides).

Declined minor problem: the two `real.test.ts` failures were not rerun with real data (claude, round 2). They need a full build, and both are about an egg move and a sprite URL, which the prototype does not touch.
