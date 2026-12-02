---
type: task
blocked_by: [009-tag-sources, 016-copyrighted-content, 018-item-data-scope, 019-public-docs-set, 020-pokedex-coverage, 022-item-tags]
claimed_by: wfm-pkdex-rebuild-master-1796132736
claimed_at: 2026-12-01T14:55:00Z
assets: []
---

# Assemble the rebuild spec

## Question

Write `spec.md` in this map's folder, the map's destination. It gathers every resolved ticket's Answer into one implementation-ready spec covering the data model, ID scheme, sources, pipeline, validation, distribution, client API and release policy. It cites each ticket and invents no new decisions. Any contradiction between Answers found while assembling becomes a new ticket instead of being settled in the spec.

## Handoff

Branch `t3/assemble-rebuild-spec-auto` (pushed). Audit rounds used: 0. No council yet.

**Done in spec.md** (sections 1-12, committed as `wip:`): 1 scope, 2 sources, 3.1 licensing, 4 domain, 5 IDs, 6 records/items/tags, 7 learnsets, 8 evolution, 9 sprites, 10 locations, 11 Pokédexes, 12 pipeline.

**Left, in order** (read one Answer at a time, write the section, commit):
1. 3.2 from 016 copyrighted content. Replace the line `COPYRIGHT_016_PLACEHOLDER` in spec.md. Needs: redaction list (Master Ball `desc` first), flavor text dropped, NOTICE and LICENSE-DATA copied into `data/` and checked byte-equal, license "MIT AND BSD-3-Clause", item flavor text ruling.
2. 13 Distribution (013). Cited by other sections for: index list (species-chain, move-learners, forme-species, forme-encounters, species-pokedexes, items index), `machines.json`, borrowed learnset copies, event order stability, sprite on-disk encoding, JSON Schema shipping, minification, nesting of locations/encounters.
3. 14 Client API (014). Cited for: `bySource`, learnset default scope surfacing, event flattening, prevo egg-move option, sprite base URL, encounter coverage return shape, derived values, `pokedexes.forSpecies`. Note `nationalDex` means `num` (section 11.5).
4. 15 Public docs (019). Check 022's assumption: no item tag page, item filters documented.
5. 16 Release and versioning (015). Cited for: ID removal meaning, tag rename is breaking, adding a field.
6. 17 deleted legacy code, 18 ticket index, 19 open contradictions.

**Contradictions found so far:**
- C1: 006 forbids a default-look appearance and any appearance ID equal to `toId(baseForme)`. 008, 017 (`defaultAppearance`), 010 and CONTEXT.md require one (Burmy `plant`). Section 8.2 points to section 19. Create ticket `023-default-appearance-identity` (grilling, no blockers) and link it.
- Explicit supersessions already noted: `evolutionChain` (008 to 017), flavor text (004/017 to 016), pokedex forme pointer (004 to 020).
- Check 011/010/013/014/015/016/019 Assumptions parts for more.

**Then:** unslop spec.md, single-mode council audit (five-round cap), decision report at `assets/021-assemble-rebuild-spec-report.md`, timing close, resolution in this ticket, push, DONE.

**Read first:** this ticket, spec.md section list (`grep -n '^## ' spec.md`), tickets 016, 013, 014, 019, 015. Subagent drafting hit a usage limit once, so write sections directly.
