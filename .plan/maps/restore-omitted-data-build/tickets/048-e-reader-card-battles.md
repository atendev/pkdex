---
type: grilling
blocked_by: []
assets: [../assets/048-e-reader-card-battles-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T16:58:35Z
---

# Say which trainer battles need an e-Reader card

## Question

Should `dex.trainers` mark the battles that need an e-Reader card, and how? [Say which edition e-Reader card trainers and other lists outside a facility table belong to](./044-list-editions.md) left it out.

## Answer

(decided in auto mode) Yes. A battle that exists only after its own e-Reader card is scanned has `condition: { "eReader": true }`.

- It is on every battle from a `(Battle e)` page or from `Card e Room`, and on no other: 594 battles, of which 83 are in Colosseum, 82 in Emerald, 315 in FireRed and LeafGreen and 114 in Ruby and Sapphire. 52 of them have no `edition`, so until now nothing set them apart from ordinary battles.
- The 4 replacement trainers of the Japanese Trainer Hill are in the game and not on a card. They keep `eReaderCards`, whose text now says that it is an exact number: pret's Emerald code brings each one in at 1, 3, 5 or 7 scanned trainers and at no other number.
- `list()` rows do not carry the mark, because they carry no other condition and no `edition`.

Excluded: `eReaderCards: 1` on every card battle, which would say "exactly one card in total"; a second name for `eReaderCards`; and how many cards or strips one trainer takes, which is not recorded. Choices, checks and audit: [report](../assets/048-e-reader-card-battles-report.md).
