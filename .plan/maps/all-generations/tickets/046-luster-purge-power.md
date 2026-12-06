---
type: research
blocked_by: [023-version-group-sources]
claimed_by: wfm-all-generations-master-1796511338
assets: [assets/046-luster-purge-power-research.md, assets/046-luster-purge-power-report.md]
---

# Confirm Luster Purge power in Generations 5 to 7

## Question

Luster Purge power 70 in Black 2/White 2, Omega Ruby/Alpha Sapphire and Ultra Sun/Ultra Moon rests on a single source, and the conflict reasons say so. Is there a check source for the value in Generations 5 to 7? See audit item L16 in the [ledger](../assets/023-audit-ledger.md). The Black/White, X/Y and Sun/Moon groups should be checked the same way.

## Answer

Partly. `veekun/pokedex` is a check source for Luster Purge power 70 in the first pair of each generation. No check covers the three reference groups in the conflict file by their own game data, and no decompilation or committed game dump exists for Generations 5 to 7.

- Black/White, X/Y and Sun/Moon: checked. veekun's rips or game-data import compare move values and keep 70 ([findings](../assets/046-luster-purge-power-research.md), section 0). B/W and X/Y rest on commit messages and diffs; Sun/Moon also has the import script.
- Black 2/White 2, Omega Ruby/Alpha Sapphire and Ultra Sun/Ultra Moon: not checked directly. veekun records no change from the earlier pair, and no commit compares the value for these games.
- Black/White, X/Y and Sun/Moon have no conflict entry, because conflicts are compared only at each generation's reference group.

The value stays 70 and `@pkmn` still wins. The three conflict reasons (Black 2/White 2, ORAS, USUM) now cite veekun, say that the evidence is for the earlier pair, and drop the follow-up note. PokeAPI's 95 is a missing changelog row: commit `e5b310ea` edited the base power and added none, while Mist Ball, edited in the same commit, has one.

veekun is cited as a check only, on the same terms as pret and PKHeX under [Decide source authority for historical values](./004-source-authority-and-conflicts.md): nothing is copied and it is no value source.

veekun also holds 70 after its Sword/Shield import, so the Sword/Shield reason's "Showdown alone" wording, which ticket 004 requires, is now questionable. That is surfaced as a new ticket.

Excluded: changing the value or any conflict winner; Bulbapedia and Serebii as citations; fan games; changing the Sword/Shield reason, which ticket 004 words.

Timing: wall 12m, active 10m, user 0s, wait 2m, blocked 0s | research 6m, audit 3m (2 rounds), fix 2m | tools 82 (29 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 151k | cost $2.20 sonnet-5-5 + $0.04 haiku-5-5
