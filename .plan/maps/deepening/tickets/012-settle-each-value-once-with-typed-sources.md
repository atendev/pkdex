---
type: task
blocked_by: [9, 10]
claimed_by: wfm-deepening-master-1798100375
---

# Settle each forme value once, with typed source names

## Question

Found by a one-off quality review of tickets 009 and 010 at `e3ce272`. The claims and line numbers (in `scripts/history/`) come from reading the code only, so check them first. The built data and findings must not change unless a fix to a wrong source name in a finding changes it, and say so if it does.

- `apply()` compares PKHeX and XD rows, then `settleFormes` looks them up again and overwrites, with different ability gates (`compare.ts:379`, `:525`). Build each table layer once and use it for settling and for comparing.
- `formeOverlays.ts:113,139,165` and `settleMoves.ts:256` read source strings to decide gating and precedence. Settle mechanic markers and table rules in the resolver so writers only diff.
- `Settled.source` is a free string. `'legends-arceus pages'` also labels Serebii-only values, `'champions'` covers two origins, and `'unsourced'` is declared twice (`compare.ts:95`, `settleMoves.ts:121`). Use one exported source union and one unsourced constant.
- `compare.ts:194` repeats `sourceOf` but hardcodes `'@pkmn'` where `baseSource` can be `'pokeapi'`. Use `sourceOf`, then check the conflict exceptions.
