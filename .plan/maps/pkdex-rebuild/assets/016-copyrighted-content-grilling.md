# 016: Copyrighted content grilling log

Auto mode. The main thread wrote the questions, options and recommendations. A Sonnet grilling subagent answered for the owner. Evidence: [003 asset](003-data-licensing.md).

## Facts checked by the main thread

- `LICENSE:3` reads "Copyright (c) 2026 NateDev". `package.json` author is "aten.dev", the repo is `atendev/pkdex`, and git authors include NateDev, aten.dev and atendev. They are the same person. The first commit is dated 2026-04-10.
- `package.json` has `"license": "MIT"` and `files: ["dist/", "data/"]`. `README.md` ends with a bare "MIT".
- Field inventory (017) lists `flavorText` on species and leaves the decision to this ticket. Move and ability `effect`/`shortEffect` come from @pkmn `desc`/`shortDesc`. Items belong to Item data scope (018).
- Distribution shape (013) puts `NOTICE` and `LICENSE-DATA` in `data/` and keeps a NOTICE at the package root.
- Bulbapedia was dropped entirely (001), so the draft NOTICE's Bulbapedia line has nothing left to credit.

## Round 1

| # | Question | Options | Recommendation | Subagent |
|---|---|---|---|---|
| Q1 | Do the 14,496 Pokédex entries ship? | (a) core tree with disclaimer, (b) opt-in companion package, (c) opt-in files in the same package, (d) drop, fetch from PokeAPI via `sourceIds.pokeapi` | (d) | accept (d). 017's `flavorText` must go |
| Q2 | Rule for text fields | (a) source rule: ship only upstream-written licensed prose, never fields sourced from in-game text, names and short labels ship under the trademark notice. As sent, (a) also said: "Residual risk: a few upstream prose strings copy or closely paraphrase game text; pkdex accepts them as the upstream ships them, covers them in NOTICE, and handles any complaint under the takedown policy", (b) (a) plus an exact-match check against PokeAPI flavor text, (c) drop all prose | (a) | accept (a). Item `desc` falls under it, and 018 must follow it |
| Q3 | License for pkdex's own data work | MIT, CC0, CC-BY-4.0, ODbL | MIT | accept |
| Q4 | `package.json` `license` | "MIT", "MIT AND BSD-3-Clause", "SEE LICENSE IN NOTICE" | "MIT AND BSD-3-Clause" | accept. Valid because PokeAPI-derived data ships |
| Q5 | Files and source of truth | root `LICENSE`, `NOTICE`, `LICENSE-DATA`, copied into `data/` with a byte-equality check; vs a `licenses/` folder | root files plus copies | accept. `LICENSE-DATA` keeps upstream copyright lines exactly |
| Q6 | NOTICE wording | draft from 003, Bulbapedia and Pokédex-entry lines removed | draft | accept with tweaks: keep upstream year ranges verbatim, and don't call names "©" (they are trademarks) |
| Q7 | README disclaimer | "License and legal" section | section | accept. Say the NOTICE is authoritative |
| Q8 | LICENSE holder | NateDev, aten.dev, atendev, legal name | aten.dev, 2026 | accept. No history rewrite. After audit round 1 the ticket marks it pending owner confirmation |
| Q9 | Takedown policy | none, or documented fix-forward removal with `npm deprecate` | documented | accept. Add a route that needs no GitHub account, and say "act promptly" with no deadline |
| Q10 | Commercial rule | pkdex never charges for data or runs a paid API | yes | accept |

The subagent raised three follow-ups: whether `category` ships, what happens to published 0.1.x versions, and how a single string is removed on complaint.

## Round 2

| # | Question | Options | Recommendation | Subagent |
|---|---|---|---|---|
| R1 | Does species `category` (genus) ship? | (a) ship as a label, (b) drop with flavor text | (a) | accept. A short identifier-like label, like names |
| R2 | Published 0.1.x versions that carry flavor text | (a) no proactive step: 0.2.0 drops `flavorText`, and a 0.1.x version is deprecated only if a notice names it, (b) deprecate all 0.1.x on release | (a) | accept. Deprecating removes nothing. A general "superseded" deprecation is the release ticket's call |
| R3 | Removing one string on complaint | (a) per-record provenance flag, (b) checked-in text redaction list applied in transform, field absent through 017's exception rule, stale entries fail, (c) hand edits | (b) | accept. Each entry needs a reason and a date |
| R4 | Ownership paragraph wording | "belong to" plus a separate trademark line | as drafted | accept |
| R5 | Rights-request contact | GitHub issue or the package author email already in `package.json`, "act promptly", no deadline | as drafted | accept |
| R6 | CONTEXT.md terms | Game text, Upstream prose, Text redaction | three terms | accept, with two tweaks: game text names all four entity kinds, and upstream prose that copies game text is still upstream prose |

The subagent reported no more questions. The main thread added **Label** and **Notice files** to CONTEXT.md as well, because the Answer uses both.

## Changes after the audit

These are main-thread refinements that answer council findings. Each one stays inside a decision the subagent already made.

- After round 1: Game text covers descriptive passages only, and labels such as the genus are excluded (R1). The holder is marked pending owner confirmation (Q8).
- After round 2: the rule promises that no field takes its source from game text. It no longer claims that no game-text string ships. This is the residual risk Q2 (a) already accepted.
- After round 3: copies of game text found by review are entered in the text redaction list when they are found (R3). The list starts with the @pkmn Master Ball `desc` that the 003 asset cites. Copies nobody has found ship at risk.
- After round 4: the Q2 row now quotes option (a) in full as sent in round 1. The residual-risk clause was in the original brief, and the subagent transcript (`agent-a61d71c4f33566094.jsonl`, line 1) has it word for word. The earlier row had shortened it. The Master Ball redaction is settled rather than left to implementation, and the NOTICE says that copies found are removed.
