---
type: task
blocked_by: [089-bdsp-ability-marks]
claimed_by: wfm-all-generations-master-1796798514
assets: [../assets/089-bdsp-ability-marks-report.md]
---

# Read BDSP formes presence from the mod's learnsets

## Question

BDSP formes presence reads the `gen8bdsp` mod's FormatsData marks only, and the mod marks three. Species the mod's 524 Learnsets rows omit (Calyrex, Urshifu, Regieleki, Slowbro-Galar and others) still read `present`, and the nine marked abilities' carriers are exactly those species. Legends: Arceus (`scripts/presence/sources.ts:117-120`) reads a forme only when FormatsData has a row for it and reads the rest `unlisted`; BDSP has no such branch. Read BDSP formes from the mod's learnsets so the Galar and Crown species read absent there. Found by [Read the BDSP mod's ability marks in presence](./089-bdsp-ability-marks.md).

## Handoff

Branch `t3/bdsp-formes-presence`, wip commit (see `git log -1`). Context limit hit after council round 2.

Done: `bdspForme` in `scripts/presence/sources.ts` (FormatsData row decides; Learnsets-only row reads the generation reading; no row reads absent unless cosmetic or battle-only with a listed base). `tables/presence-coverage.json` BDSP formes cell reworded. Test rewritten in `tests/presence/rosters.test.ts` (whole present set, 530). Decision report written at `assets/092-bdsp-formes-presence-report.md`. Council: round 1 claude 8, gemini 6 (blocking Cherrim-Sunshine, fixed), gpt 9. Round 2 APPROVE: claude 8, gemini 8, gpt 9. Audit rounds used: 2. Minor declined: history.forme 6771->6767 gap not identified, offline build has 48 cache errors identical without the change.

Left, in order:
1. Run `ln -s /home/aten/projects/pkdex/node_modules` if missing, then `bun test --timeout 30000 tests` (last full run was before the round 2 rewrite; gemini flagged it), typecheck, `bun run scripts/release.ts fingerprint --check`, `node_modules/.bin/tsc -p tsconfig.build.json` then `bun run docs:check`.
2. Fix anything red; if code changes, run one more council round on the hunks.
3. Replace nothing in the report except add the test totals under Checks.
4. Run `printf 'wft %s\n' record`, the Timing close (`python3 -I ~/.claude/skills/wayfinder-runner/wf-time.py close --slug all-generations --ticket 092 --name 'Read BDSP formes presence from the mod learnsets' --ticket-file <ticket>`), write the resolution into the ticket (delete this Handoff section), commit with [skip ci], push without force, open a PR against `wayfinder/all-generations-master` and link it.
5. Return DONE with Decision line: BDSP formes read the mod's Learnsets and FormatsData rows (marks apply), cosmetic and battle-only formes follow a listed base, 525 present formes in BDSP from 1002.

Read first: `scripts/presence/sources.ts` (bdspForme), the report.
