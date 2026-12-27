---
type: grilling
blocked_by: []
assets: [../assets/016-approved-no-licence-sources-report.md]
claimed_by: wfm-restore-omitted-data-master-1798404363
claimed_at: 2026-12-27T20:46:33Z
---

# Whether the approved no-licence sources stay

## Question

The map's Notes keep sources with no licence out. Serebii, Almar's Guides and pret have no licence, the owner approved each on 2026-12-10, and their numbers already ship. Does the rule apply only to new sources, or also to these three, for shipped data and for new data?

## Done when

- [x] Shipped data from the three is kept or removed
- [x] Whether they may supply new data is stated

## Answer

Decided by the user on 2026-12-27. The rule against sources with no licence applies to new sources only. Serebii, Almar's Guides and pret are exceptions to it.

- **Shipped data:** kept, all of it.
- **New data:** allowed, numbers and join keys only. Text and files stay out, so none of the three can supply descriptions.
- **Reach:** any page of the two sites and any pret repository, including ones not used yet such as pokeheartgold. No approval is needed for each. Every page or repository read is recorded, and the site's `robots.txt` and terms, or the repository's licence files, are checked first.
- **Order:** for new data, a source with a licence, or Bulbapedia, comes first. The three fill only what no such source has, and may serve as a check. Shipped numbers keep their source.
- **When they disagree on new data:** if pret differs from the licensed source or Bulbapedia, pret's number ships and the conflict is recorded, because it is the game's own number. If Serebii or Almar's Guides differs, the licensed source's or Bulbapedia's number ships and the difference is reported for review.

**Why.** The numbers are facts about the games, the project already accepted this risk when it first approved each source, and removing them would take data away from users. Reading the licensed source first keeps new use of the three small.

**Excluded.** Keeping the sources but taking nothing new. Removing their data. Asking for each new page. Letting the most reliable source go first for new data. Shipping the licensed source's number, or none, when pret contradicts it.

**Effect on other tickets.** The research files for tickets 006 and 007 were written as if the three were out, so a number they call missing may be available from the three. New prices that Bulbapedia has still come from Bulbapedia; the Colosseum and XD prices that already ship stay with Almar's Guides. The pret files that ticket 005 surveyed may be used, in the order above. Ticket 001 does not change, because it is about text.

Correction to the question: ADR 0005 dates the approval of pret to 2026-12-09, not 2026-12-10.

Recorded in [ADR 0005](../../../../docs/adr/0005-raw-game-data-sources.md), update 2026-12-27.
