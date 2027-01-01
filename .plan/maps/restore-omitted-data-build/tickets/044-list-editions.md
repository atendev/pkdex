---
type: grilling
blocked_by: [025-fixed-teams]
assets: [../assets/044-list-editions-report.md]
claimed_by: wfm-restore-omitted-data-build-master-1798449430
claimed_at: 2027-01-01T15:37:33Z
---

# Say which edition e-Reader card trainers and other lists outside a facility table belong to

## Question

Ticket 025 ships World Tournament and Japanese tower battles with `edition`. Which `edition` do e-Reader card trainers, and the other lists that sit outside a facility table, carry? If the answer changes data, ship it with its tests and docs.

Surfaced by [ticket 025](./025-fixed-teams.md); see [its report](../assets/025-fixed-teams-report.md).

## Answer

(decided in auto mode) A battle that is not in the cartridge takes the edition its e-Reader card or download was released for. The values are in `tables/trainer-editions.json`, and the build fails on a card page, a promo card or a tournament that is not there.

| Lists | `edition` |
| --- | --- |
| Cards for Colosseum, FireRed and LeafGreen, Emerald, and Ruby and Sapphire Series 2; 12 promo cards | `japan` |
| Promo cards Gentleman Nils and Lady Astrid | `international` |
| Ruby and Sapphire Series 1; promo cards Craig, Yasuo, Darlene and Mattego | none: both editions |
| World Tournament downloads: Japan Representative, Gathered! Gym Leader!, Champion Lance, Legendary Rotation, Battle Between Legendary Pokémon | `japan` |
| World Championships downloads | none, but the corrected World Finalist Abel list is `international` |
| You Challenge the Unova League Too! | none, and a listed gap: Japan and Korea had it, but no English game did |

A team now has an optional `edition` too, for a Gym Leader whose lists differ. It stands on the battle when every team has the same one. No battle ID changed.

Excluded: a third edition for Korea, a second battle for one person's Japan-only list, and marking which battles need a card, which is a new ticket. Choices, checks and audit: [report](../assets/044-list-editions-report.md).
