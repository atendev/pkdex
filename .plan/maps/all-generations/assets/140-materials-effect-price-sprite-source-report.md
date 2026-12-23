# Ticket 140 decision report: source for effect text, price and sprite of the 26 Hisuian drop materials

Evidence: [140-materials-price-research.md](./140-materials-price-research.md). Questions and recommendations came from the main thread; the grilling subagent (sonnet) decided. It accepted all eight and judged from the brief, without opening the evidence file.

| # | Question | Options | Choice | Reason |
|---|---|---|---|---|
| 1 | Price source | Bulbapedia; stay empty until a second source agrees; hand-curated table | Bulbapedia | Approved for numbers no higher tier supplies. The Grit bands and status numbers shipped the same way |
| 2 | Sell price | ship buy and sell; buy only | both | The schema has `sell`, and an absent `buy` already means not sold |
| 3 | The 4:1 buy to sell ratio | build check; mention only | build check | Catches a typo or a bad edit. Never used to fill a value |
| 4 | Which game | `legends-arceus` overlay; also top level | overlay only | The page names that game. Top level means Scarlet and Violet |
| 5 | Sootfoot Root | 75; 100 | 75 | 100 is Beni's offer, not the shop price |
| 6 | Effect text | absent; own sentences; change the no-prose rule | absent | ADR 0005 takes no prose and no game text |
| 7 | Sprite | absent; link another site's images | absent | PokeAPI/sprites is the only approved image source and has no file |
| 8 | Who builds | decide only; build here | decide only | Planning tickets produce decisions |

The subagent asked which source wins if Serebii and Bulbapedia disagree. The main thread closed this without a second round. Serebii is not a build input for these prices: its itemdex pages are not among the pages the user approved, the 2 of 26 sampled have empty price fields, and ADR 0005 (batch C section, "Arceus items") records its Legends: Arceus item lists as holding no numeric field pkdex uses. So the build compares nothing. If a later ticket adds a Serebii page that has these prices, a disagreement fails the build until a person records the call, as for move readings (ticket 133).

An idea, not ticketed: a structured crafting recipe record could hold what these materials are for without prose. Recipes are outside this map's destination.

No code or shipped data changed, so no tests were run.

## Audit

Two seats (claude haiku, gemini-4-neon; gpt skipped, 17 Copilot credits). APPROVE in round 4: claude 8, gemini 10 (round 3; no file changed after it).

- Round 1 (8 and 8): both seats said Serebii was excluded on a sample of 2 of 26 pages. Fixed: the text says it is a sample and gives the other grounds. Also fixed: a wrong request count, and a gap row that mixed the price with the real gaps.
- Round 2 (claude 6, gemini 9): claude could not find the ADR record on Serebii's item lists, because the brief gave a wrong line number. The files now name the section. The price got its own gap row.
- Round 3 (claude 6, gemini 10): claude said the effect-text decision had no rule behind it. Rebutted: ADR 0005 "What is never taken" bans game text, and its Bulbapedia update bans prose.
- Declined, minor (claude, round 4): the sprite bullet cites no ADR rule. The ground is the source list itself: PokeAPI/sprites is the only image source pkdex has, and the other sites are approved for numbers only.
