---
type: grilling
blocked_by: []
claimed_by:
assets: [../assets/129-bulbapedia-list-cross-check-report.md, ../assets/165-champions-catch-rate-friendship-report.md]
---

# Decide what Champions catch rate and friendship should ship

## Question

[Check shipped values against Bulbapedia's list pages](./129-bulbapedia-list-cross-check.md) surfaced this. Decide what the two fields hold in Champions.

## Answer

Both fields keep the generation value (Generation 9's, as shipped today), with no marker. No code, schema or data changes.

**Reason.** [Decide source authority for historical values](./004-source-authority-and-conflicts.md), answer 5, gives a side game with no override its generation's value unless research shows the game's value differs. Nothing shows that here. The `@pkmn/mods` 0.11.2 Champions mod has neither field, no Champions dump is approved, and Serebii's Champions species pages (four of 254 sampled) give no friendship and only an empty capture rate cell in Mega blocks. Bulbapedia's Catch rate and Friendship pages do not mention Champions. Its Pokémon Champions page describes recruiting and Pokémon HOME visits and never mentions catching or friendship. The fields are probably unused in the game, but that is an inference, not a sourced fact.

**Recorded** in `docs/limitations.md` under "Side-game inferred fields", which warns that the numbers are not evidence that Champions uses them, and as a row in [gaps.md](../assets/gaps.md).

**Excluded:** a `no-source` marker (it would claim a known difference), a `did-not-exist` marker (it needs a cited mechanics cell, and no source states the absence), and a new `capture` or `friendship` mechanics key (32 rows with nothing to cite for this one).

**Reopen** when an approved source gives a Champions value, or states that the game lacks either mechanic. ([report](../assets/165-champions-catch-rate-friendship-report.md))

Timing: wall 10m, active 10m, user 0s, wait 2s, blocked 0s | grill 1m, implement 5m, audit 2m (2 rounds), fix 38s | tools 50 (3 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 156k | cost $1.98 opus-5-6 + $0.13 sonnet-5-5 + $0.01 haiku-5-5
