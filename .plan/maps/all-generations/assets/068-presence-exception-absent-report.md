# Decision report: Let a presence exception say absent

Audit: council APPROVE, round 3, full mode. Claude 8, Gemini 8, GPT 9. Two minor problems declined. Rounds and fixes are in the audit section below.

Mode: auto. The main thread wrote two rounds of questions with options and a recommendation for each. A grilling subagent on `sonnet` decided each question. The thread that ran the grilling handed off after council round 1, so the per-round transcript is not kept. Each decision below names the recommendation and the final choice; where they match, the subagent accepted the recommendation.

## Decisions

1. **Should an exception be able to say `absent`?**
   Options: (a) no, the cells stay `unknown`; (b) a third state `absent` in `presence-unknown.json`; (c) a separate absence file; (d) a `history-conflicts.json` entry with field `presence`.
   Choice: (b). Recommended by the main thread, decided by the grilling subagent. The file already overrides toward `present`, so `absent` completes the set. (c) splits one cell's override across two files. (d) records which source wins a disagreement and does not set a cell. (a) keeps the Platinum-debut entries contradicting their own reasons, which say the formes debuted in Platinum.

2. **Rename `presence-unknown.json`?**
   Options: rename to a neutral name now; keep the name.
   Choice: keep it. A rename churns spec checks 22 to 24 and 30, the stale check id, tests and docs, and collides with parallel branches. A later cleanup may rename it. Main thread recommendation, accepted.

3. **What may a `present` or `absent` entry cite?**
   Options: (a) any source including wikis; (b) a positive statement from PokeAPI or `@pkmn` (any column or file, read by the build or not) or a pinned `pret/<repo> <sha>` or `PKHeX <sha>` check with file and lines; (c) only data the build already reads.
   Choice: (b), the rule 045 set for checks. A missing row in a partial table (learnsets, encounters, rosters, a TM list) never counts, which keeps 065's ruling. A wiki-only fact leaves the cell `unknown` with a gap row. (c) would block the Platinum cases, whose evidence is a PokeAPI column the build does not read. Main thread recommendation, accepted.

4. **Is a missing entry ever evidence of absence?**
   Options: never; only in a pinned decompilation's closed, whole-game table for the entity's kind.
   Choice: the closed-table case. A decompilation is the game, so a complete species, base stat or graphics table without the entity means the game cannot produce it. Main thread recommendation, accepted.

5. **Does a later debut prove absence?**
   Options: yes by PokeAPI group id; yes only when the debut group follows the cell's group in release order.
   Choice: release order. PokeAPI numbers emerald 6 and firered-leafgreen 7, but FireRed and LeafGreen came out first, so the id cannot stand in for order. The reason names the release order. Raised in round 2 by the main thread, accepted.

6. **What does the build check?**
   Options: (a) token presence only; (b) token presence plus a contradiction check against PokeAPI learnset rows; (c) resolve and verify each citation.
   Choice: (b). The build requires a citation token in every `present` and `absent` reason, and fails an `absent` forme entry when a PokeAPI learnset row in that group names the forme directly, or an `absent` move entry when one names the move. Review checks the citation itself. (c) needs network access to pret and PKHeX at build time. Main thread recommendation, accepted.

7. **When is an entry stale?**
   Choice: an `absent` entry is used when the cell would not read absent without it. A `present` entry is used when the cell would not read present without it, or when it excuses check 22. The second path is one spec check 22 already promised but the build could not reach, because a `present` entry for a forme present by generation value always counted as stale. Raised by the main thread in round 2, accepted.

8. **Which cells change?**
   - Seven Platinum-debut formes in `diamond-pearl`: `unknown` to `absent`, citing PokeAPI `pokemon_forms.csv` `introduced_in_version_group_id` 9 (platinum).
   - `pichu-spiky-eared` in `diamond-pearl`: `unknown` to `absent`, citing the same column, 10 (heartgold-soulsilver).
   - `deoxys-attack` and `deoxys-defense` in `emerald`: `unknown` to `absent`, citing `pret/pokeemerald acea1ac9` closed tables.
   - `deoxys` in `emerald`: `unknown` to `present`, citing `pret/pokeemerald acea1ac9`: the species entry holds the Normal stats, every opposing Deoxys shows the Normal art, and contests show the Normal art. Round 1 cited link battles using the Normal stats; council round 2 showed that `SetDeoxysStats` writes the Speed stats into Emerald's own Deoxys before a link battle, so that citation was replaced. No Deoxys in Emerald battles with the Normal stats, and the entry says so.
   - `deoxys-speed` in `emerald`: no entry. It is present by generation value and has PokeAPI `emerald` learnset rows.
   - The Struggle (Let's Go) and Nihil Light (Z-A) `present` reasons are reworded to carry a token.
   Main thread recommendation from the research, accepted.

9. **Gap row.** The `gaps.md` row for spiky-eared Pichu in Diamond-Pearl and the three Emerald Deoxys formes is deleted, since all four cells now have a source. Accepted.

10. **Scope of this ticket.** Decide and amend the spec and `CONTEXT.md` only. The build work goes to a surfaced task. Reading PokeAPI's form introduction column in the build goes to a surfaced grilling ticket, since it needs a group order. Main thread recommendation, accepted.

## Deoxys evidence

Research by a `haiku` subagent, extended by the main thread after council round 1, at `pret/pokeemerald acea1ac9` ([research](./068-deoxys-emerald-research.md)):

- `include/constants/species.h:416` defines only `SPECIES_DEOXYS`.
- `src/data/pokemon/species_info.h:11609-11614` holds Normal stats; `src/pokemon.c:1885-1892` holds the only other table, Speed.
- `src/pokemon.c:2698-2704`: `GetDeoxysStat` gives the Speed stats outside link battles and the stored stats in them. `SetDeoxysStats`, called at `src/battle_main.c:1031` and `:1626` before the link flag is set, stores the Speed stats first. No personality, version or other input selects a forme.
- `src/decompress.c:407-411` `DuplicateDeoxysTiles` and the `_DontHandleDeoxys` loaders select between the two frames of one sheet: Speed, or Normal. `src/battle_gfx_sfx_util.c:600` uses the Normal frame for every opposing Deoxys, and `src/contest.c:3129` for contests.
- `graphics/pokemon/deoxys/` and `src/data/graphics/pokemon.h:2693-2701` hold Normal and Speed art only, then zero-filled space.

So Emerald holds Normal stats and art and Speed stats and art, and no data that could produce Attack or Defense. Its Normal forme shows only as art; every Deoxys battles with the Speed stats.

## Spec and glossary edits

- Spec section 6: the override bullet now allows `absent`, and a new "Presence overrides" bullet carries the citation rule, the two narrow cases, the build gates and staleness. The check 22 line names all three states.
- Spec check rows 22 to 24: three states, the check 22 staleness exception, and the check 23 case now reads `absent`.
- `CONTEXT.md`: new term **Presence exception**.

## Surfaced

- [Let presence exceptions say absent](../tickets/073-build-presence-absent-exceptions.md), task.
- [Derive forme absence from PokeAPI's form introduction group](../tickets/074-forme-introduction-group-absence.md), grilling, blocked by the task.

## Audit

Round 1 (full mode): Claude DISAPPROVE 6, GPT DISAPPROVE 7, Gemini cancelled at the handoff.

- Claude, blocking: this report was linked but missing. Fixed by writing it.
- Claude and GPT, blocking: Attack and Defense absence lacked forme and sprite selection evidence. Fixed by the research section "Forme and sprite selection".
- Claude, minor: graphics, `pokemon.c:2641` and link-battle citations missing from the research. Fixed in the same section.
- Claude, minor: the research named local temp copies. Replaced with a re-fetch note.

Round 2 (full mode): Claude APPROVE 8, GPT APPROVE 9, Gemini DISAPPROVE 6.

- Gemini, blocking: the `present` entry for Normal Deoxys rested on link battles using the Normal stats, which the research did not show. Fixed: the claim was wrong (`SetDeoxysStats` runs before the link flag), and the entry now cites the species table, the opposing-side art and the contest art, and says no Deoxys battles with the Normal stats.
- Gemini, blocking, and Claude, minor: the Attack and Defense row cited `src/data/graphics/pokemon.h:2693-2701`, which the research did not hold. Fixed: the research now quotes those lines, and the row also cites the forme switch.
- Gemini and Claude, minor: the ticket's `## Handoff` section was stale. Fixed: removed.
- Gemini, minor: the research's open gaps contradicted the later section. Fixed: marked as the first pass and settled below it.
- Claude, minor: the closed-table claim leaned on a code search. Rebutted: the evidence is the `species.h` constant list, the two stat tables, the graphics header and the single forme switch; the search only agrees.
- Claude, minor: the `DuplicateDeoxysTiles` call sites were not checked. Fixed: checked, lines 70, 111, 313 and 342.

Round 3 (full mode, all three seats on the round 2 fixes): Claude APPROVE 8, Gemini APPROVE 8, GPT APPROVE 9.

## Declined minor problems

- Claude: the research's line that `ShouldIgnoreDeoxysForm` returns TRUE "in other cases" does not name them. The `present` entry does not cite that line; `battle_gfx_sfx_util.c:600` and `contest.c:3129` carry it.
- Gemini: the evidence summary above says "every Deoxys battles with the Speed stats" without "Emerald's own". The ticket and research carry the qualifier, and the summary's first bullet scopes `SetDeoxysStats` to Emerald's own Deoxys.
