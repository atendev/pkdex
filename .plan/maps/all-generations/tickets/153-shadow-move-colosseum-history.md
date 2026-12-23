---
type: grilling
blocked_by: []
claimed_by: wfm-all-generations-master-1798013448
assets: [../assets/144-shadow-rush-hp-cut-report.md, ../assets/153-shadow-move-colosseum-history-report.md]
---

# Decide whether Shadow moves carry a Colosseum history

## Question

[Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page](./144-shadow-rush-hp-cut.md) found that `ShadowMove` is one XD-valued record with no `history`, so Colosseum's Shadow Rush (power 90, a 1/16 max HP cost) has nowhere to go. Decide whether Shadow moves carry a Colosseum history, what it holds, and which fields differ between the two games.

## Answer

**Yes. `ShadowMove` gets the same `history` field standard moves have, and only Shadow Rush uses it.** The top level stays XD's. Rush's `colosseum` overlay holds the two values that differ, and marks the effect text, which is known to be wrong there and has no other source:

```
"history": { "colosseum": { "power": 90, "hpCut": [{ "target": "user", "fraction": [1, 16], "of": "max" }],
  "effect": <no-source marker>, "shortEffect": <no-source marker> } }
```

Decided in auto mode: a grilling subagent on `sonnet` answered two rounds, and a council checked the result ([report](../assets/153-shadow-move-colosseum-history-report.md)). Nothing is built here. This replaces the "no `history`" part of [Fill Colosseum Shadow Rush's self HP cut from its Bulbapedia page](./144-shadow-rush-hp-cut.md) and the "Colosseum and XD read the same 18 moves with the same values" line of [Decide the shape of Shadow moves and the Shadow type](./016-shadow-moves-and-type.md) as far as Rush goes.

**Why.** Spec section 4 gives a field history when an allowed source can give it a different value in some group, and Rush meets that. Today a Colosseum view of Rush reads XD's power 55 and no cost, and both are wrong.

### How the two games compare for Rush

| Field | XD (top level) | Colosseum | Overlay |
|---|---|---|---|
| `power` | 55 (XD's table) | 90 (Bulbapedia's Shadow move and Shadow Rush pages, Almar's Guides, Smogon) | 90 |
| `hpCut` | none | 1/16 of the user's max HP (Bulbapedia's Shadow Rush page, revision 4629696; Smogon) | `[{ target: 'user', fraction: [1, 16], of: 'max' }]` |
| `accuracy`, `pp` | 100, 5 | 100, 5 (Almar's) | none |
| `critRatio` | 1 | Bulbapedia's usual 6.25%, the same stage | none |
| `flags`, `priority`, `category`, `target` | as shipped | no source gives a split | none, read from the top level (spec 2.1 rule 5) |
| `effect`, `shortEffect` | PokeAPI's text, whose Hyper Mode clause is moot in XD, which has no Hyper Mode | the text is wrong: it gives one crit stage in Hyper Mode where Bulbapedia gives an added 90% chance, and it omits the cost. No allowed source supplies another text | `no-source` on both (spec 2.1 rule 5). They come from one PokeAPI row, so both are marked |

Smogon's values were read for tickets 105 and 144 ([evidence](../assets/144-shadow-rush-hp-cut-research.md)), and the build does not read Smogon. `num` is not a history field. It stays documented as XD's table row.

### Rules for the build

1. **Closed list.** Only `power`, `hpCut`, `effect` and `shortEffect` are Shadow history fields, and `colosseum` is the only key. A check fails on any other field or key. A later source may widen the list.
2. **Schema.** Shadow overlays get their own derived schema, so a standard move's overlay cannot hold `hpCut` and a Shadow one cannot hold standard-only fields. The Shadow type still has no history.
3. **Power.** 90 comes from Bulbapedia's Shadow move page, which the build already reads. Bulbapedia's Shadow Rush page and Almar's Colosseum row must agree, or the build fails. No higher tier is overruled: PokeAPI's one value, 55, is XD's. The `move:shadow-rush:power:colosseum` entry in `exceptions/history-conflicts.json` goes, and ADR 0005's open decision on this power closes.
4. **Cost.** Bulbapedia's Shadow Rush page becomes a build page, under ADR 0005's rule for gaps nothing else fills. It gives the fraction and base. The build fails unless the Shadow move page's Colosseum row also says the move hurts its user (`recoil: true` in the extract, a flag and not a fraction) and its XD row does not. It is `hpCut` and not `recoil`, because it is a share of max HP and Rock Head does not stop it.
5. **No page.** When either Bulbapedia page is missing, `power` and `hpCut` both hold `no-source` in Colosseum, and the build reports it. They never fall back to XD's values, and Almar's alone does not fill the power.
6. **Documented only.** The cost is rounded down, with a random one more or less, and Hyper Mode adds a 90% chance of a critical hit (ordinary chance 6.25%). Neither has a field. Hyper Mode is a state of the Pokémon and not the move's crit stage.

### The other 17 Shadow moves

They get no Colosseum overlay. Bulbapedia says Rush is Colosseum's only Shadow move, yet all 18 read `present` there, because PokeAPI gives no split by game and check 31 requires all 18 in both games. That is a presence question with its own ticket. Until it is settled, those 17 read XD's values in a Colosseum view, as they do now.

### Excluded

A second record for Colosseum's Rush. A one-off `colosseum` field. A shared-values top level with an overlay for each game. History on every Shadow field. Keeping 55, or `no-source` for the power while a source gives 90. A hand-kept table row for the cost. `no-source` on fields no source splits. PokeAPI's effect text in the Colosseum view. Hyper Mode's crit in `critRatio`.

### Surfaced

- **Build the Colosseum history of Shadow Rush** (task). The rules above: record types and `@history` tags, the Shadow overlay schema and its generated JSON schema, the Shadow Rush page extractor and fixture, the overlay in the Shadow build, the Colosseum move index row and `granularity`, the client's `OverlayRecord` type (`src/dex.ts` maps Shadow records to `never`), checks, `history-facts.json` rows for both games' power, cost and effect text, spec 9.2, ADR 0005, the limitations page, the "per-game values" gap row and the changelog.
- **Decide whether the 17 Shadow moves other than Shadow Rush leave Colosseum's roster** (grilling). It needs a ruling that Bulbapedia may decide presence here, and a change to check 31.

Neither blocks the other.

Timing: wall 6m, active 5m, user 0s, wait 1m, blocked 0s | grill 2m, audit 3m (2 rounds) | tools 50 (2 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 192k | cost $2.64 opus-5-6 + $0.01 haiku-5-5 + $0.12 sonnet-5-5
