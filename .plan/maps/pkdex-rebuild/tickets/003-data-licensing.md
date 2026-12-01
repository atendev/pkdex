---
type: research
blocked_by: []
assets: [../assets/003-data-licensing.md]
---

# Data licensing for redistribution

## Question

Under what terms can pkdex redistribute data and media from each source?
- PokeAPI data and its sprites repo
- Showdown / @pkmn data
- Bulbapedia (CC BY-NC-SA)
- official Pokédex flavor text and sprites, which belong to Nintendo/TPC/GF

What attribution, NOTICE text and trademark disclaimers do comparable public projects use? Which licensing choices would block a public npm package or CDN API?

Evidence: [05-tests-docs.md](../assets/review/05-tests-docs.md).

## Answer

pkdex can stay MIT for its code. The data it ships needs a NOTICE, and parts of it can only be shipped by tolerance, not by license.
- PokeAPI data (BSD-3) and Showdown/@pkmn data (MIT) can be redistributed, including commercially, if their copyright notices and license texts ship with the package. They do not today.
- Bulbapedia is CC BY-NC-SA 2.5. Its NC and SA terms cannot sit under MIT. The about 39 evolution strings are probably uncopyrightable facts, but pkdex should rewrite them as its own structured fields and credit Bulbapedia only as a reference.
- Flavor text (14,496 entries), some item text and all sprites belong to Nintendo, Creatures, Game Freak and TPC, with no license. Comparable projects (veekun, PokeAPI, PokéSprite, Bulbapedia) ship or link them with a copyright line, a trademark line and a "not affiliated, at your own risk" disclaimer.
- Blockers for a public npm package or CDN API: labelling all data MIT, shipping copied Bulbapedia prose, re-hosting sprite images, and charging for access. Hotlinking avoids copying art, but Showdown asks users to self-host, and `nationalpokedex/phms` has no license at all.
- Why: these are the terms in each upstream LICENSE file and in Bulbapedia's copyright page. Nintendo's position rests on its copyright line and npm's takedown terms. Details and draft NOTICE text are in the asset.
- Excluded: this is not legal advice. Fair use, EU database rights and jsDelivr's terms were not settled. The LICENSE holder ("NateDev" vs author "aten.dev") is noted, and the owner decides it.
