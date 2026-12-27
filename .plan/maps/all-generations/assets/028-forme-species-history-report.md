# Decision report: Build forme and species history

Gate used: the runner's council audit. The commit gate was skipped on the master's instruction, so nothing was asked of the user.

## Build decisions

All made by the implementer from the spec unless noted.

| Question | Options | Choice |
|---|---|---|
| Marker code for `evYield` in Gens 1-2 | `did-not-exist`; `no-source` | `no-source`. The `effortYield` mechanic row reads `not-in-sources` (spec 4.2, 5). |
| `evYield` where a mechanic row reads `absent` | `no-source`; `did-not-exist` | `did-not-exist`, as every whole-field governor does (council round 1: claude, gemini). |
| Snapshot hidden ability that the group's `@pkmn` entry lacks | keep it; drop it | Drop it. Spec 2.1 rules 4 and 6 give the slot to `@pkmn`, with no mark (Koffing). |
| Where the `unreleasedHidden` flag is validated | only where hidden abilities exist; every group with an overlay place | Every group, so a new flag value cannot pass unread (council round 1: claude, gpt). |
| Meditite and Medicham Attack in Mega Dimension | mark; leave | Mark. Mega Dimension resolves like Legends: Z-A (spec 2.1 rule 5). |
| Mega Medicham Attack | mark; ship source value | Ship 140 from Showdown `gen9legends`. The ticket says it follows the sources. |
| Noibat egg group history fact | none; Flying only before Gen VIII | Flying only. `@pkmn` Gen 7 gives `['flying']`. |
| Gap rows | add; none | None added. The rows for these holes already exist. |

## Audit

`APPROVE` in round 2: claude 8, gemini 8, gpt 9, with no blocking problem. Round 1 was `DISAPPROVE` (claude 6, gemini 7, gpt 7), and its fixes are in `71d5994` and `8b324ec`.

Local results at the audited code: `bun test tests` 1014 pass, 11 skip, 0 fail; `tsc` clean; release fingerprint current; `docs:check` ok.

Minor problems declined, all raised by one seat:

1. gemini: the check does not reject a marker at `abilities.H` on a forme whose snapshot has no hidden ability, where hidden abilities are missing. The builder deletes the slot and adds the marker only when the snapshot has one, so it cannot produce this.
2. claude: the Noibat egg group fact cites Bulbapedia, which the diff does not contain. History facts cite outside references by design, and `@pkmn` Gen 7 gives the same value.
3. claude: the new checks do not cover the `evYield`, whole-field `abilities` or `baseStats.atk` markers. The ticket asks the check to cover the hidden ability mark. Builder tests and history facts cover the others.
4. claude: it could not confirm that forme rosters are live. The `presence` pipeline step builds them from `formeSnapshots`, and the forme history step takes that output as an input.
