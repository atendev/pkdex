---
type: grilling
blocked_by: [003-data-licensing]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:27:01Z
assets: []
---

# Copyrighted content and notices

## Question

pkdex ships 14,496 verbatim Pokédex flavor entries, some item text, and links to about 40k sprites, all owned by Nintendo/TPC and shipped with no license. Should flavor text and item prose ship at all, ship as an opt-in dataset, or be dropped? What goes in NOTICE, the README disclaimer and package.json `license` (code MIT, data under separate terms)? Who is the LICENSE holder ("NateDev" vs "aten.dev")?

Evidence: [003 asset](../assets/003-data-licensing.md) (draft NOTICE, per-source table).

## Answer

Decided in auto mode. The main thread wrote two grilling rounds, and a Sonnet grilling subagent answered them for the owner. The log is in [016-copyrighted-content-grilling.md](../assets/016-copyrighted-content-grilling.md), the evidence is in the [003 asset](../assets/003-data-licensing.md), and the full reasoning is in the [decision report](../assets/016-copyrighted-content-report.md). New terms are in [CONTEXT.md](../../../../CONTEXT.md) under "Text and notices". This is not legal advice.

**Pokédex flavor text is dropped.** None of the 14,496 entries ships, in the core tree, as opt-in files or as a companion package. `flavorText` leaves the Species fields in the [Field inventory](./017-field-inventory.md). This is a removal, and no other species field changes. Consumers who want entries fetch PokeAPI's REST resource `pokemon-species/{sourceIds.pokeapi}` and read its `flavor_text_entries`. The README says how. A later opt-in companion package would be an additive change under the [Release and versioning policy](./015-release-and-versioning.md), but nothing plans one. Why: it is the largest copyrighted payload and a straight copy with no pkdex transformation, so it is the most likely subject of a DMCA notice. An npm takedown removes whole package versions, code included. PokeAPI already serves the text, and pkdex ships the key to fetch it. An opt-in file in the same package is still in the tarball and on the CDN, so it lowers size, not exposure. A companion package keeps pkdex redistributing the text and adds the second package that [Distribution shape](./013-distribution-shape.md) avoided in 0.x.

**Text rule.** It is decided by source, not by checking each string.
- *Game text* is never the source of a field. No pkdex field takes its value from PokeAPI `flavor_text_entries` for any entity (species, moves, abilities, items) or from any other verbatim in-game text. Whole fields of game text, such as Pokédex entries, therefore don't ship.
- *Upstream prose* ships as the upstream ships it. That means @pkmn `desc`/`shortDesc` (MIT) for move and ability `effect`/`shortEffect` (as 017 set), and PokeAPI effect entries (BSD-3) wherever a ticket picks them. A few upstream strings copy or closely paraphrase game text (the 003 asset cites the @pkmn Master Ball `desc`, "The best Ball with the ultimate performance..."). Copies found by review go into the text redaction list when they are found. The list starts with one entry: the @pkmn Master Ball item `desc` is redacted. The evidence is the 003 asset, which records it as verbatim game text (`scripts/build/items.ts:77`). pkdex does not screen every string, because an exact-match check misses near-verbatim copies (see the last bullet). Copies nobody has found ship at risk. The NOTICE says so, and a rights holder's objection adds a redaction. This is the residual risk the grilling accepted with option (a). The rule promises that no field comes from game text, not that no game-text string appears anywhere in the data.
- *Labels* ship under the trademark notice: entity names, species `category` (the genus, "Seed Pokémon") and location names. The games show the genus on the Pokédex screen, but it is a two- or three-word category name that works like a name, not a descriptive passage. Names and short phrases are not protected by copyright in the US (37 CFR 202.1(a)), and the trademark line covers them. The *Game text* term therefore covers descriptive passages only and excludes labels.
- No exact-match check against PokeAPI's flavor-text corpus. It would fetch text pkdex never ships, and it misses near-verbatim strings (the Master Ball `desc` differs in wording), so it gives false comfort.

**Text redaction list.** It is a checked-in list of (entity type, ID, field, reason, date). Transform drops each named upstream prose field, and the field is absent in the output. The validator accepts that absence only because the list names it. This reuses the field inventory's rule that a required field is absent only through a listed exception. A stale entry, meaning the entity is gone or the field has no upstream value, fails the build like a stale sprite-gap entry. [Pipeline and validation](./012-pipeline-and-validation.md) owns the file format, as it does for the exceptions file. No per-record provenance flag ships.

**Licenses.**
- Code (`dist/`) is MIT. pkdex's own data work (IDs, crosswalks, tables, file layout and indexes) is also MIT. CC0, CC-BY and ODbL are excluded because they would stack extra terms or a second license regime on consumers for no gain.
- `package.json` `license` becomes `"MIT AND BSD-3-Clause"`, an SPDX expression that covers pkdex and @pkmn work (MIT) and the PokeAPI-derived data (BSD-3). Game content has no license to express, so NOTICE and the README cover it. Plain `"MIT"` misstates the data. `"SEE LICENSE IN NOTICE"` hides the real licenses from scanners.

**Notice files.** The repo root commits `LICENSE`, `NOTICE` and `LICENSE-DATA`. The write stage copies `NOTICE` and `LICENSE-DATA` into `data/`, so the npm, jsDelivr and zip copies all carry them, and the build fails if a copy differs from the root file. `package.json` `files` adds `NOTICE` and `LICENSE-DATA` (npm adds `LICENSE` on its own).
- `LICENSE`: MIT, "Copyright (c) 2026 aten.dev". The holder is an auto-mode choice and is **pending owner confirmation**. This replaces "NateDev" so LICENSE, NOTICE and the `package.json` author use one name. They are the same person, so this is a consistency fix, not a transfer. Git history is not rewritten. 003 left the holder to the owner. Auto mode chose it here so the spec has a value, and the decision report asks the owner to confirm it. The owner may swap in another name, a legal name included, with no spec change.
- `LICENSE-DATA` is one file. It holds the MIT terms for pkdex's own data work, then the full PokeAPI BSD-3 text, the Pokémon Showdown MIT text, the pkmn MIT text, and the PokeAPI/sprites CC0 statement with its "Copyright The Pokémon Company" line. Upstream copyright lines are copied exactly, years included, and never edited.
- `NOTICE` text:

```
pkdex
Copyright (c) 2026 aten.dev

The pkdex source code (dist/) is MIT licensed; see LICENSE. pkdex's own work in
data/ (identifiers, crosswalks, tables, file layout and indexes) is also MIT
licensed. Third-party data in data/ keeps its own terms; full texts are in
LICENSE-DATA:

- Pokémon Showdown data, via @pkmn/dex and @pkmn/data (move, ability and item
  text, battle data). Copyright (c) 2011-2026 Guangcong Luo and other
  contributors. Copyright (c) 2020-2026 pkmn contributors. MIT.
- PokéAPI data (game, location, encounter, learnset and species data).
  Copyright (c) 2013-2023 Paul Hallett and PokéAPI contributors. BSD-3-Clause.
  PokéAPI does not endorse pkdex.
- Sprite file names refer to the PokeAPI/sprites repository (CC0 1.0 for its
  contributors' rights). No images are included in pkdex.

Some upstream text copies or paraphrases game text. Copies that are found
are removed; any others are included as the upstream project ships them.

Pokémon, Pokémon character names, game text and sprite images belong to
Nintendo, Creatures Inc., GAME FREAK inc. and The Pokémon Company. Pokémon and
Pokémon character names are trademarks of Nintendo. pkdex is an unofficial fan
project and is not affiliated with or endorsed by Nintendo, Creatures, GAME
FREAK or The Pokémon Company. Use of the included game data is at your own risk.
```

Bulbapedia has no line, because nothing from it remains ([Bulbapedia dependency audit](./001-bulbapedia-dependency.md)). Pokédex entries have no line, because they don't ship. The 0.x schema and the [Public docs set](./019-public-docs-set.md) wording may adjust the field lists in parentheses, but not the ownership, trademark or risk lines.

**README.** A "License and legal" section replaces the bare "MIT". It says:
- the code is MIT, and the data terms are in NOTICE and LICENSE-DATA (PokéAPI BSD-3, Showdown and pkmn MIT), with NOTICE as the authoritative text;
- the ownership, trademark, not-affiliated and at-your-own-risk lines from NOTICE;
- sprite images are not included, their URLs point at PokeAPI/sprites at a pinned commit, and heavy users should mirror;
- Pokédex entries are available from PokeAPI through `sourceIds.pokeapi`;
- how to send a rights request.

**Rights requests.** A rights holder opens a GitHub issue or emails the package author (the address already in `package.json`). pkdex acts promptly on a valid notice, with no fixed deadline. It removes the named content in a patch release (a text redaction, or the source rule if a whole field is at fault), fixed forward under the release policy, and runs `npm deprecate` on the affected versions. It does not unpublish.

**Commercial rule.** pkdex never charges for data access and runs no hosted API of its own. jsDelivr serving the npm tarball is the only CDN. What consumers do is up to them, under the licenses and the at-your-own-risk line.

**Published 0.1.x versions.** No step is taken for them now. The first rebuilt release (0.2.0, already a breaking minor) drops `flavorText`. A 0.1.x version is deprecated only if a notice names it. Any general "superseded" deprecation belongs to the release policy, not to this ticket.

**Assumptions for tickets decided in parallel.**
- Item data scope: item text follows the text rule. Item prose is upstream prose (@pkmn `desc`/`shortDesc` or PokeAPI effect entries), never PokeAPI item `flavor_text_entries`. Item names are labels. Whichever per-field source that ticket picks, the redaction list covers item prose too.
- Tag sources: tags are structured values drawn from upstream data, never prose or game text, so they need no text rule beyond the NOTICE credit for their source.
- Public docs set: it carries the README section above, and its schema docs mark `effect`/`shortEffect` as upstream prose that a text redaction may remove.

**Excluded:** shipping Pokédex entries in the core tree, as opt-in files or as a companion package; any field sourced from game text; an exact-match game-text check; dropping all prose; a per-record provenance flag; CC0, CC-BY or ODbL for pkdex's data work; `license` as plain `"MIT"` or `"SEE LICENSE IN"`; a `licenses/` folder; a Bulbapedia credit; "NateDev" as holder; rewriting git history; proactive deprecation of 0.1.x for this reason; unpublishing; a paid or hosted pkdex API.

Timing: wall 8m, active 8m, user 0s, wait 0s, blocked 0s | grill 3m, implement 1m, audit 3m (5 rounds) | tools 59 (12 subagent) | limits 0, compactions 0, handoffs 0 | ctx peak 143k | cost $3.06 opus-5-5 + $0.11 sonnet-5-5 + $0.02 haiku-5-5
