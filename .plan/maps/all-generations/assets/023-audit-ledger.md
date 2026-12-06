# Council ledger, version group source layer

Round 1 judged `1c3446b`: claude DISAPPROVE 6, gemini DISAPPROVE 6, gpt APPROVE 9 (no problems). Fixes are in `f9ff680`.

| id | seat | level | problem | status and evidence |
|---|---|---|---|---|
| L1 | claude, gemini | blocking | exception reasons say no third source was checked and cite no evidence (gemini: forme-ability entries) | fixed: the 170 reasons now name the deciding rule and say the evidence is the two source values. Entries the spec names already cite pret, PKHeX or Showdown alone |
| L2 | claude | blocking | `base.test.ts` encodes a Gen 5 Milotic hidden ability | rebutted: `spec.md:40` says unreleased hidden abilities ship in their slot. Only the mark is missing from `@pkmn` |
| L3 | claude | blocking | spec known entries (Recover etc. PP, Mind Reader, Cryogonal) not written | rebutted: cached `moveValues` current pp 5, `moveChanges` rows at scarlet-violet give 10 before it, matching `@pkmn` 10 (Gen 7) and 5 (Gen 9); Mind Reader 5 on both; Cryogonal `statPast` Gen 6 def 30 and atk 50 match `loadBase(5)`, `loadBase(6)`. `checkConflicts` in `conflicts.ts` fails a stale entry |
| L4 | claude | minor | Champions release date uncited | rebutted: `npm view @pkmn/mods time` gives 0.10.15 = 2026-11-05T23:49:24Z |
| L5 | claude | minor | test results unverified | fixed: on `f9ff680` typecheck clean, offline build passes, 671 pass 1 skip 0 fail |
| L6 | gemini | blocking | `resolveAt` skips rows for out-of-order groups | rebutted: cached version group `order` rises with generation: red-green-japan 1, blue-japan 2, yellow 4, gold-silver 5, colosseum 9, xd 10, firered-leafgreen 11, diamond-pearl 12 |
| L7 | gemini | blocking | Tapu, Koffing, Weezing H resolve to none against spec 2.1 rule 6, follow-up not logged | gap row added to `gaps.md`, reasons point to it. Value unchanged: rule 4 gives `@pkmn` presence and slot, rule 6 names `@pkmn` `unreleasedHidden`, which 0.10.15 lacks; nothing ships here; surfaced as a ticket |
| L8 | gemini | minor | a reference group's mod never compared with PokeAPI | fixed in `compare.ts` `apply`; probe has 0 history findings |
| L9 | gemini | minor | granularity keyed without entity kind | fixed: key is `kind.field` (`resolve.ts`, spec section 10) |
| L10 | gemini | minor | `compare.ts` tests thin | fixed for the PokeAPI change row; mod and type-chart cases in `compare.ts` not added |

Round 2 judged `cbc2872`: claude DISAPPROVE 6, gemini DISAPPROVE 7. Fixes are in `5c8bf92`. Round 3 judged `5c8bf92`: claude DISAPPROVE 6, gemini APPROVE 8.

| id | seat | level | problem | status and evidence |
|---|---|---|---|---|
| L11 (C1, G1) | claude, gemini | blocking | reasons restate the two values, no evidence | fixed in `5c8bf92`; neither seat lists it in round 3 |
| L12 (G2) | gemini | blocking | toedscool egg groups: `@pkmn` wins against the PokeAPI snapshot source | rebutted: `007-history-fields.md:66`; gemini dropped the blocking form |
| L13 (G3) | gemini | minor | `compare.ts` lacks mod and type-chart tests | declined: minor, one seat; `resolve.test.ts` covers mod layering, probe has 0 findings |
| L14 (C2) | claude | minor | Gen 8 power entries rest on Showdown alone | rebutted: `spec.md:45`, ticket 004 line 38 |
| L15 (C3) | claude | minor | mod-vs-reference may double-report | rebutted: `differenceFromReference` is empty at a reference group; claude accepted |
| L16 | claude r3 | blocking | five Luster Purge entries before sword-shield cite Showdown alone, but spec and ticket 004 name only the Gen 8 power | fixed: FRLG cites pokefirered (70), HGSS cites pokeheartgold and pokeplatinum (70). B2W2, ORAS and USUM no longer claim ticket 004: they say single source, no pret decompilation, follow-up |
| L17 | claude r3 | minor | punishment base power 0 may belong in the simulator-devices table | reason now cites Gen 4 pret data (power 1). Table move rebutted: the conflict is with PokeAPI 60, and `@pkmn` none matches the game mark |
| L18 | claude r3, gemini r3 | minor | Nature Power FRLG (and Toedscool, Toedscruel egg groups) record `@pkmn` as winner against a contradicting check | value kept: authority is fixed by ticket 004 and 007, and no override mechanism exists in spec 2.2. Reasons state the contradiction; follow-up ticket |
| L19 | claude r3 | minor | Bulbapedia is not a citation ticket 004 allows | fixed: both reasons cite PKHeX 9b5f0cb6 `personal_sv` (entries 948, 949 hold egg group Grass only) |

Round 4 judged `1bf224b`: claude APPROVE 9, gemini APPROVE 9, gpt APPROVE 9, no problems. claude dropped L16 to L19, gemini dropped L18. Gate open.
