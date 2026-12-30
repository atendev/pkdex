# Decision report: Add the missing move battle values

Auto mode. Audit: council APPROVE at round 4. claude (opus) 9, gemini (gemini-4-neon) 9. gpt skipped: 17 Copilot credits left.

## Building (decided in auto mode)

| Question | Choice (the other option) |
| --- | --- |
| The four `manual-fill.json` rows for Z-A Self-Destruct and Explosion | Removed, Bulbapedia supplies the same value (keep them) |
| Single-page facts | Constants with revision numbers (read at build time) |
| Five Z-A accuracy boxes | Not a real Z-A accuracy, `accuracy` stays `did-not-exist` |
| Box and description differ | Description decides the effect, box only the chance. Muddy Water ships Speed -1 |
| "Move more slowly", "movement speed" | Speed, one stage |
| Salt Cure, Stone Axe, Spectral Thief, conditional effects | `no-source`, or named nothing where conditional |
| Status codes | Words in Z-A and Arceus; `frz` in Japanese Generation 1 |
| Springtide Storm formes | `statChanges[].forme` |
| Volatile state on a damaging move | Only where its statuses are known |
| Power Shift | `styles.turns` beside `swapsStats` |
| History conflicts and Spikes category | Three entries removed, Spikes expects `physical` |
| Shadow Rush text | Already ships, nothing added |
| Old `effect` text | Only PokeAPI ability changes before Emerald and Platinum (new source `abilityChanges`). No move has a change inside a generation |

## Council

Fixed:

- Flash Cannon and Sleep Powder shipped no effect. All 341 Z-A move pages were fetched and checked once; no other misreads.
- The Plus Move "253" in the ticket is a count, not a move number. The wrong Uproar exception is gone.
- Stat lists with a serial comma; `styles.chance` beside a `no-source` chance.
- Sheer Cold's freeze has no `chance`, as for every certain effect.
- Fire Spin, Whirlpool, Sand Tomb, Magma Storm and Infestation are `no-source`: no code holds continual damage.
- Fixture move list now has hit counts, with a test.
- Stale lines and counts in `docs/limitations.md`.

Declined or rebutted:

- A permanent build check for unread Z-A descriptions: the one-time scan of all pages covers today's data. A later page change is not caught.
- The move box reader assumes a closing `\n}}`: all 341 pages have it.
- FireRed and LeafGreen keep the newer ability text: PokeAPI orders them after Emerald.

## Not checked

- No full real build after the council fixes. The fixture build passes.
- `manifests/` do not list the new `abilityChanges` source.
- `tests/fixtures/pipeline/abilityChanges.json.gz` came from a live query, and some fixture move-page rows were patched by hand.
