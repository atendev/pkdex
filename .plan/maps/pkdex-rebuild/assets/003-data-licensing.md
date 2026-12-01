# 003: Data licensing for redistribution

Research for ticket [003-data-licensing](../tickets/003-data-licensing.md). Checked 2026-12-01. This is not legal advice. Where a point rests on judgment rather than a written license, it says so.

## What pkdex ships today

Facts from the repo, not from upstream:

- `package.json` declares `"license": "MIT"` and publishes `dist/` and `data/` (about 72 MB of JSON). `README.md` ends with a bare "MIT". There is no NOTICE file and no trademark disclaimer ([review 05, M1](review/05-tests-docs.md)).
- `LICENSE:3` reads "Copyright (c) 2026 NateDev". `package.json` names the author "aten.dev". The two names differ. Which name belongs there is the owner's call.
- `data/pokemon.json` carries 14,496 `flavorTextEntries` across 1,469 species. These are verbatim in-game Pokédex entries, for example Bulbasaur's Red entry "A strange seed was planted on its back at birth...". They come from PokeAPI.
- `data/items.json` `effect` text comes from `@pkmn/dex` `desc`. Some of it is verbatim game text too, for example the Master Ball's "The best Ball with the ultimate performance..." (`scripts/build/items.ts:77`).
- `data/evolutions.json` has about 39 condition strings parsed from Bulbapedia through its MediaWiki API (`scripts/utils/bulbapedia.ts:5`, `scripts/build/evolutions.ts`), per review 05.
- Sprites are URLs only. No image files ship. Counts of URLs in `data/*.json` by host:
  - `play.pokemonshowdown.com/sprites/*`: about 40,000
  - `raw.githubusercontent.com/PokeAPI/sprites`: 11,404
  - `raw.githubusercontent.com/msikma/pokesprite`: 429
  - `pokepast.es/img/items`: 401
  - `raw.githubusercontent.com/nationalpokedex/phms` is built at runtime by `getIconSpriteUrl` (`src/dex/index.ts:655`)
- PokeAPI data comes from `https://graphql.pokeapi.co/v1beta2` (`scripts/utils/pokeapi.ts:1`).
- Local `node_modules/@pkmn/{data,dex,dex-types}` 0.10.11 and `@pkmn/types` 4.0.0 all declare `"license": "MIT"` in `package.json`. None of the four npm tarballs contains a LICENSE file. Only a README is present, whose License section points to a LICENSE file that is not in the tarball.

## Per-source table

| Source | License (primary text) | What it allows | Attribution required | Risk for pkdex |
|---|---|---|---|---|
| PokeAPI data (`PokeAPI/pokeapi`, `PokeAPI/api-data`, GraphQL endpoint) | BSD-3-Clause. "Copyright (c) 2013–2023 Paul Hallett and PokéAPI contributors... Pokémon and Pokémon character names are trademarks of Nintendo." api-data: "Copyright 2018-2019 PokéAPI contributors" | Redistribution with or without modification, commercial included | Yes. Binary or derived redistributions must reproduce the copyright notice, conditions and disclaimer "in the documentation and/or other materials". The PokéAPI name may not be used to endorse or promote | Low for the factual data once the BSD notice is included. The BSD license covers PokeAPI's own work. It cannot license the Nintendo text inside it (flavor text). Fair-use policy: "Locally cache resources whenever you request them". GraphQL v1beta2 is limited to 100 calls per hour per IP and "can be subject to changes" |
| PokeAPI sprites (`PokeAPI/sprites`) | `LICENCE.txt`: "All image contents within are Copyright The Pokémon Company. This repository is distributed under CC0 1.0 Universal" | CC0 waives only what the contributors own. CC0 section 4(c) says the affirmer "disclaims responsibility for clearing rights of other persons" | None from PokeAPI. The images stay © The Pokémon Company | Hotlinking: low legal risk, since pkdex copies nothing, but it loads traffic onto GitHub raw. GitHub's Acceptable Use Policy section 9 lets GitHub "throttle file hosting" for "significantly excessive" use. Re-hosting the images on a pkdex CDN is redistributing Nintendo art with no license |
| Showdown and @pkmn data (`smogon/pokemon-showdown`, `pkmn/ps`, `@pkmn/dex`, `@pkmn/data`) | MIT. Showdown server: "Copyright (c) 2011-2026 Guangcong Luo and other contributors". pkmn/ps: "Copyright (c) 2020-2026 pkmn contributors" | Anything, commercial included | Yes. MIT requires the copyright and permission notice in "all copies or substantial portions". pkdex's JSON is a substantial derived copy, so both notices belong in a NOTICE file | Low for mechanics and Showdown-written descriptions. Some `desc` strings are verbatim game text, which MIT cannot license (same issue as flavor text) |
| Showdown client and sprite host (`smogon/pokemon-showdown-client`, `play.pokemonshowdown.com/sprites`) | Client is AGPL-3.0. `battle.ts` header: "The client as a whole is AGPLv3. The battle replay/animation engine (battle-*.ts) by itself is MIT". Sprites are Nintendo art | pkdex copies no client code, so AGPL does not reach it. pkdex only builds URLs | n/a for URLs | AGPL would matter only if client code were copied in. The `@pkmn/img` README says to host sprites yourself "to avoid driving up Pokémon Showdown's bandwidth costs". Hotlinking about 40,000 URLs from a public library goes against that request. Mirroring them instead means redistributing Nintendo art |
| PokéSprite (`msikma/pokesprite`) | `license.md` MIT. README: "The sprite images are © Nintendo/Creatures Inc./GAME FREAK Inc. Everything else, and the programming code, is governed by the MIT license" | Code and metadata under MIT. Images are not MIT | Credit if its metadata is copied. None needed for URLs | Low while only hotlinked |
| pokepast.es item images | Site code (`felixphew/pokepaste`) is BSD-3-Clause. The images are game art | Nothing granted for the images | n/a for URLs | Low legal risk, but hotlinking a small hobby site's bandwidth from a public package is a courtesy problem |
| `nationalpokedex/phms` icons | No LICENSE file and no README. The GitHub API reports `license: null` | Nothing. With no license, all rights stay reserved, and the art is Nintendo's anyway | n/a | Unknown provenance and owner. The repo could vanish or object. Lowest-trust host in the set |
| Bulbapedia (MediaWiki API) | `Bulbapedia:Copyrights`: "Original Bulbapedia content is licensed under the Creative Commons Attribution-NonCommercial-ShareAlike license", v2.5 for edits after 2007-04-15, v2.0 before. Articles taken from Wikipedia are GFDL | Copy and modify if you (1) "attribute it to Bulbapedia", (2) do not use it "for commercial purposes", and (3) license the result "under the same copyright" | Yes, attribution to Bulbapedia | **Conflicts with MIT.** NC and SA cannot be relicensed as MIT, and MIT lets anyone use the data commercially. The saving point is that the about 39 strings are short factual conditions ("Level 20 at night"), which are likely not copyrightable. That is a judgment call, not a sure thing. Scraping at build time also ties the build to a site that returns HTTP 403 to automated fetchers on its HTML pages |
| Official Pokédex flavor text, item text, sprites (Nintendo, Creatures, Game Freak, The Pokémon Company) | No public license. pokemon.com/us/legal: "© 2026 Pokémon. © 1995–2026 Nintendo/Creatures Inc./GAME FREAK inc." It grants nothing beyond "personal, noncommercial home use" in the fan-art clause | Nothing in writing. Fan databases rely on tolerance and a fair-use argument | Credit and a trademark notice are customary, not a license | **Highest risk.** 14,496 verbatim flavor entries ship inside an "MIT" package. npm's Open Source Terms forbid content "infringing the intellectual property rights of others", let npm "delete content... they deem unacceptable", and run a DMCA process. In practice PokeAPI, veekun and Showdown have shipped this text for over a decade without takedowns, but that is tolerance, not permission |

## What comparable projects write

- **PokeAPI** puts the trademark line in its LICENSE ("Pokémon and Pokémon character names are trademarks of Nintendo.") and repeats it in the site footer (`pokeapi.co` repo, `src/components/footer/PokePageFrame.astro:111`).
- **PokeAPI/sprites** says in one line that the images belong to The Pokémon Company, and keeps CC0 for the rest.
- **PokéSprite** separates the two: "The sprite images are © Nintendo/Creatures Inc./GAME FREAK Inc. Everything else, and the programming code, is governed by the MIT license."
- **veekun/pokedex** (MIT) is the closest match to pkdex, a library that ships game data. Its README says: "This repository includes data extracted from the Pokémon series of video games. All of it is the intellectual property of Nintendo, Creatures, inc., and GAME FREAK, inc. and is protected by various copyrights and trademarks. The author believes that the use of this intellectual property for a fan reference is covered by fair use... any use of this library and its included data is at your own legal risk."
- **Bulbapedia** uses: "Pokémon © 2002-YYYY Pokémon. © 1995-YYYY Nintendo/Creatures Inc./GAME FREAK inc. TM, ® and Pokémon character names are trademarks of Nintendo. No copyright or trademark infringement is intended in using Pokémon content on Bulbapedia."
- **pkmn/ps** and **Showdown** carry only their MIT and AGPL notices, with no Nintendo disclaimer in the READMEs.

The common pattern has three parts: (1) state that the license covers code and the project's own work only, (2) name Nintendo, Creatures, Game Freak and The Pokémon Company as owners of game text and art, and (3) add "not affiliated" or "use at your own risk".

## What would block a public npm package or CDN API

Ordered by severity:

1. **Calling everything MIT.** The current README and `package.json` imply the Nintendo text and Bulbapedia strings are MIT. That misstates the license to every user and makes pkdex the party passing on rights it does not hold. Fix: say MIT covers the code and pkdex's own work, and add a NOTICE file.
2. **Bulbapedia CC BY-NC-SA content in an MIT package.** If any Bulbapedia text that counts as copyrightable ships, NC and SA conflict with MIT outright, and a commercial user of pkdex would breach NC. Fix: reduce the 39 strings to structured facts pkdex writes itself (for example `{ trigger: "level", minLevel: 20, timeOfDay: "night" }`), or source them from PokeAPI evolution data, and keep a credit to Bulbapedia as a reference. Do not ship copied prose.
3. **Re-hosting sprites on a pkdex CDN.** Hotlinking copies nothing. A CDN that serves the images, or an npm tarball that bundles them, redistributes Nintendo art with no license and invites takedown. If hosting is needed, it is a separate risk decision for the owner. pkdex should not slide into it.
4. **A paid or commercial API.** Every fair-use argument above (veekun's included) leans on the use being non-commercial and educational. Charging for a CDN API that serves flavor text weakens that sharply. Bulbapedia's NC term also rules out any commercial use of its content.
5. **Verbatim flavor text in the npm tarball.** Not a hard blocker, since the whole ecosystem does it, but it is the largest copyrighted payload and the most likely subject of a DMCA notice. Options: keep it with the veekun-style disclaimer, move it to an opt-in data file, or drop it. Owner's call.
6. **Hotlink courtesy.** Not a license blocker, but `@pkmn/img` asks people not to hotlink Showdown sprites. A popular library sending about 40,000 sprite URLs at `play.pokemonshowdown.com`, `pokepast.es` and GitHub raw could get blocked or throttled. The `nationalpokedex/phms` host has no license and an unknown owner.

Not blockers:

- AGPL from the Showdown client, since no client code is copied.
- PokeAPI BSD and @pkmn/Showdown MIT, once their notices are reproduced.
- Using the word "Pokémon" in the description and keywords is nominative use. It is fine with the trademark line and no logos, but that is a judgment, not a written rule.

## Suggested NOTICE content

A starting point, for the owner to adjust:

```
pkdex
Copyright (c) <year> <holder>. The pkdex source code and the structure of its data files are MIT licensed (see LICENSE).

The MIT license does not cover third-party content in data/:

- Pokémon Showdown data, via @pkmn/dex and @pkmn/data.
  Copyright (c) 2011-2026 Guangcong Luo and other contributors (MIT).
  Copyright (c) 2020-2026 pkmn contributors (MIT).
- PokéAPI data. Copyright (c) 2013-2023 Paul Hallett and PokéAPI contributors.
  BSD-3-Clause; full text in licenses/pokeapi.txt. PokéAPI does not endorse pkdex.
- Bulbapedia was used as a reference for evolution conditions (CC BY-NC-SA 2.5).
- Pokédex entries, item text and all sprites are © Nintendo, Creatures Inc., GAME FREAK inc.
  and The Pokémon Company. Sprites are linked to their hosts and are not included in the package.

Pokémon and Pokémon character names are trademarks of Nintendo. pkdex is an unofficial fan
project and is not affiliated with or endorsed by Nintendo, Creatures, GAME FREAK or
The Pokémon Company. Use of the included game data is at your own risk.
```

The full MIT and BSD texts should ship with the package, for example in `licenses/`, because both licenses require the notice and the conditions, not just a name.

## Uncertain points

- Whether short factual strings, such as evolution conditions, or the selection and arrangement of a dataset are copyrightable varies by country. The EU also has a database right, which the US does not.
- Fair use of verbatim game text in a free library is untested in court for this franchise. The evidence is the industry's long tolerance, not a ruling.
- Bulbapedia's own copyright page does not say how it treats derived structured data or API extraction. It has no published bot policy page (`Bulbapedia:Bot_policy` does not exist).
- jsDelivr's acceptable-use terms could not be read (the page did not render). If pkdex plans to serve `data/` through jsDelivr or unpkg, check them before launch.
- The PokeAPI LICENSE copyright line stops at 2023. That is upstream's text and is quoted as-is.

## Sources

- PokeAPI/pokeapi `LICENSE.md` (BSD-3-Clause), via `gh api repos/PokeAPI/pokeapi/contents/LICENSE.md`
- PokeAPI/api-data `LICENSE.txt` (BSD-3-Clause)
- PokeAPI/sprites `LICENCE.txt` (CC0 1.0 plus the "Copyright The Pokémon Company" line)
- PokeAPI/pokeapi.co `src/content/docs/v2/index.mdx` (Fair Use Policy), `src/content/docs/graphql.mdx` (v1beta2, rate limit, v1beta removed November 2026), `src/components/footer/PokePageFrame.astro:111`
- smogon/pokemon-showdown `LICENSE` (MIT) and README License section
- smogon/pokemon-showdown-client `LICENSE` (AGPL-3.0), README License section, `play.pokemonshowdown.com/src/battle.ts:6-8`
- pkmn/ps `LICENSE` (MIT), README License section, `img/README.md:93-102` (self-host request)
- Local `node_modules/@pkmn/{data,dex,dex-types,types}/package.json` and `README.md`
- msikma/pokesprite `license.md` and README License section
- veekun/pokedex README "License and Copyright"
- felixphew/pokepaste repo license (BSD-3-Clause); nationalpokedex/phms repo metadata (no license, no README)
- Bulbapedia `Bulbapedia:Copyrights` and `Bulbapedia:General_disclaimer`, via `https://bulbapedia.bulbagarden.net/w/api.php?action=parse`
- https://www.pokemon.com/us/legal/ (copyright line, fan-art clause)
- https://docs.npmjs.com/policies/open-source-terms (infringing content, removal, copyright policy)
- https://docs.github.com/en/site-policy/acceptable-use-policies/github-acceptable-use-policies section 9 (excessive service use)
- pkdex review notes: [05-tests-docs.md](review/05-tests-docs.md) items I12, M1, S5
