# 048 Decision report: cite veekun for the Gen 8 Luster Purge power

Council: APPROVE in round 4 (claude 8, gemini 10, gpt 10). Full three-seat council.

| # | Question | Options | Choice | Who | Verdict / declined |
|---|---|---|---|---|---|
| 1 | Is veekun a usable check for Sword/Shield? | cite it; leave "Showdown alone" | Cite it. `67d9e8a9` "Add Sword/Shield data" (CSV only) rewrites the power of 16 existing moves rows (Absorb 40 to 20, Mega Drain 75 to 40, Solar Beam 200 to 120, Sky Attack 200 to 140, Rapid Spin 20 to 50) with 16 changelog rows for the old values, and adds none for move 295. HEAD `cc483e18` stores 70. Checked with `gh api`. | main thread | approved |
| 2 | How strong a claim? | "confirmed by the import"; "nearest evidence, import source not shown" | Nearest evidence. The commit holds no script, so the data it came from and whether it compared this move are not shown. Same caveat style as the three sibling reasons. | main thread, after claude seat round 1 blocking problem (overstated check) | fixed |
| 3 | Keep the PokeAPI e5b310ea sentence and "@pkmn is the base for battle values"? | keep; drop | Keep. Both appear in the three sibling reasons the ticket says to match. e5b310ea re-checked: only moves.csv, 295 and 296 from 70 to 95, no changelog file. | main thread, rebutting claude seat round 2 | rebutted, claude seat approved round 3 |
| 4 | Where does the "Showdown alone" wording rule live? | ticket 004 line 38, spec row 86 | Both amended: Luster Purge leaves the Showdown-alone group; Grassy Glide, Wicked Blow and Glacial Lance stay. Their entries are unchanged. | main thread | approved |
| 5 | Value and winner | change; keep | Kept: 70, `@pkmn`. | ticket | - |

Declined minor problem: claude seat round 3 noted the reason does not cite the e5b310ea diff inline. The three siblings do not either, and the research asset section 0b holds it.

Checks: `bun test tests/history` 51 pass. `exceptions/history-conflicts.json` parses. No Luster Purge code or test reads the reason text.

Surfaced tickets: none.
