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
