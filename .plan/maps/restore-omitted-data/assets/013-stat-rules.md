# 013: stat and training rules per game group

Sources: B = Bulbapedia API wikitext (community), P = PKHeX `cd20cbed` (game data), S = `@pkmn` sim/mods 0.11 (simulator).

B revisions: Stat 4649474, Effort values 4685904, Individual values 4687272, Go Power ("Awakening value" redirects) 4642511, Stat modifier 4687649, Critical hit 4614399, Nature 4631441, Hyper Training 4671853, Candy 4471031, Vitamin 4519065, Pokérus 4643397, Power item 4472941, Macho Brace 4657504, Feather 4605029, Mochi 4646799, Stat point 4565742, Pokémon Champions 4693396, Level 4683173, Friendship 4675949.

## Formulas (floor = round down; B=base, L=level)

| Group | HP | Other stats | Check |
|---|---|---|---|
| Gen 1-2 | floor(((B+DV)*2 + floor(ceil(sqrt(SE))/4))*L/100)+L+10 | same core, +5 | B; limitations.md form is equivalent. B text: the ceil root is kept at most 255 (bonus max 63) |
| Gen 3-7, SwSh, BDSP, SV, Colo/XD, Z-A | floor((2B+IV+floor(EV/4))*L/100)+L+10 | floor((floor((2B+IV+floor(EV/4))*L/100)+5)*N) | B, P (`PKM.LoadStats`; CK3, XK3, PB8, PK8, PK9, PA9 do not override), S. HP 1 stays 1 (P: base HP 1) |
| Let's Go | floor((2B+IV)*L/100)+L+10+AV | see disagreement 1; friendship F, AV added last | P `PB7.LoadStats`, S |
| Arceus | floor((L/100+1)*B+L)+ELB | floor(floor((L/50+1)*B/1.5)*N)+ELB; ELB=round((sqrt(B)*M+L)/2.5) | B, P; already in limitations.md |
| Champions | B+SP+75 | floor((B+SP+20)*N) | B, S; no P file tried (PC9, CP9, PKC) exists |

N = 1.1 / 1.0 / 0.9 (Gen 3 on; none in Gen 1-2). S computes N as floor(floor16(stat*110 or 90)/100).

Let's Go F = 1 + floor(10*friendship/255)/100 (1.00 to 1.10, not HP). P computes floor((friendship/255/10+1)*100) as integer percent: same steps. S fixes friendship at 70.

Let's Go CP (B, P `PB7.CalcCP`): min(10000, BaseCP + AwakeCP). BaseCP = floor((sum of six stats without AV)*6*L/100); AwakeCP = floor(sum AV*(4L/100+2)). Stats in BaseCP include friendship; HP not forced to 1. B minimum CP is 2.

Champions: level 50 shown nowhere, stats as level 50; IVs removed (HOME imports treated as 31). Stat Points (SP): 1 SP = 1 point, 32 per stat, 66 total. HOME conversion: 4 EV for the first SP, 8 EV per further SP; 5-6 trained stats arrive with 66, 3-4 with at most 65. S level-clause variant (not the normal game): level formula with IV 31 and EV term max(2SP-1,0).

## IV / DV and training values

| Group | IV/DV | Per stat cap | Total cap | Points per stat point |
|---|---|---|---|---|
| Gen 1-2 | 0-15; HP DV = low bits of Atk, Def, Spe, Spc (Atk=8) | stat exp 65535 | none stated | see formula |
| Gen 3-5 | 0-31 | 255 | 510 | 4 EV at L100 |
| Gen 6-7, SwSh, BDSP, SV | 0-31 | 252 | 510 | 4 at L100 |
| Let's Go | 0-31 | AV 200 | 1200 (6x200) | 1 AV, any level |
| Arceus | only sets start level | effort level 10 | none | recorded |
| Z-A | P: standard formula | 252/510 unverified for Z-A | | |
| Colo/XD | standard formula (P) | Gen 3 assumed, no Colo/XD statement | | |

## Training items

- Vitamins: Gen 1-2 +2560 stat exp, only below 25600. Gen 3+ +10 EV, total 510; Gen 3-7 refused once the stat has 100; Gen 8+ no 100 limit. They also raise friendship (Gen 2+). Z-A has vitamins as items; amount/cap for Z-A not stated.
- Feathers (Gen 5+): +1 EV, up to the stat's normal cap (also before Gen 8).
- Berries that lower a stat's EV by 10 (Pomeg, Kelpsy, Qualot, Hondew, Grepa, Tamato): Emerald on, except XD. Generation 4 only: above 110 drops to 100. From Generation 5 always 10. (Effort values 4685904; Pomeg Berry 4692614)
- Mochi (SV): +10 EV; B calls them vitamin-like; own cap not stated (Mochi page gives no numbers; figure is from Effort values).
- Power items (Gen 4+): +4 EV (Gen 4-6), +8 (Gen 7+), one stat; halve Speed.
- Macho Brace (Gen 3+): x2 EV; absent from Gen 7 and SV. Pokérus: x2 (Gen 2 stat exp, Gen 3+ EV); with Brace x4. No Pokérus in Let's Go or SV. Z-A presence unverified.
- Let's Go candy (stat candy): regular raises AV up to 50 (any level), L up to 100 (level 30+), XL up to 200 (level 60+), species candy +1 to all six AVs up to 200 at any level. Level-up gives 1 AV to a random stat.

Candy cost per +1 AV, by the AV being reached (regular/L/XL; species is always 1) (Go Power page, B only):
1-10 1/1/1; regular then: 11-14 2, 15-17 3, 18-20 4, 21-22 5, 23-24 6, 25-26 7, 27-28 8, 29-30 9, 31 10, 32-33 11, 34 12, 35-36 13, 37 14, 38 15, 39-40 16, 41-42 17, 43-45 18, 46-47 19, 48-50 20 (L and XL 1).
L: 51-57 2, 58-75 3, 76-100 4 (XL 1). XL: 101-153 2, 154-158 3, 159-164 4, 165-169 5, 170-174 6, 175-179 7, 180-183 8, 184-187 9, 188-192 10, 193-196 11, 197-200 12.

## Hyper training, level cap

- Hyper trained stat counts as IV 31 (B, P); does not change the IV itself. Level 100 in Gen 7, 8 (incl. BDSP), level 50 in Gen 9 (B says SV; Z-A not mentioned on the page). Arceus: raises effort level to at least 3.
- Level cap 100 (B). Champions: fixed 50.

## Stage multipliers (-6..+6)

| Use | Values |
|---|---|
| Atk etc., Gen 1-2 (/100) | 25,28,33,40,50,66,100,150,200,250,300,350,400 |
| Atk etc., Gen 3+ | 2/8,2/7,2/6,2/5,2/4,2/3,1,3/2,4/2,5/2,6/2,7/2,8/2 |
| Acc, Gen 1 (/100) | 25,28,33,40,50,66,100,150,200,250,300,350,400 |
| Acc, Stadium (/100) | 33(1/3),36,43,50,66,75,100,133,166,200,233,266,300 |
| Acc, Gen 2-4 (/100) | 33,36,43,50,60,75,100,133,166,200,233,266,300 |
| Acc, Gen 5+ | 3/9,3/8,3/7,3/6,3/5,3/4,1,4/3,5/3,6/3,7/3,8/3,9/3 |

Evasion: same rows with the stage sign reversed. Gen 1-2 apply accuracy and evasion separately; Gen 3+ subtract evasion stage from accuracy stage, clamp to +-6, apply once. Arceus: one stage only, x1.5 or x2/3.

## Critical hits

Gen 1 (threshold t, chance t/256, s = base Speed; B, S): normal floor(s/2); high-crit min(8*floor(s/2),255); Focus Energy floor(s/8); Focus Energy + high-crit 4*floor(s/4).

| Stage | Gen 2 | Gen 3-5 | Gen 6 | Gen 7+ |
|---|---|---|---|---|
| 0 | 17/256 | 1/16 | 1/16 | 1/24 |
| 1 | 1/8 | 1/8 | 1/8 | 1/8 |
| 2 | 1/4 | 1/4 | 1/2 | 1/2 |
| 3 | 85/256 | 1/3 | always | always |
| 4+ | 1/2 | 1/2 | always | always |

S matches both tables, Gen 1 included. Damage x2 Gen 2-5, x1.5 Gen 6+. Max affection (Gen 6-USUM) or friendship (Let's Go on, not Arceus) doubles the chance. Colosseum: Shadow Rush in Hyper Mode has an extra 90% roll (total 90.625%).

## Disagreements

1. Let's Go non-HP rounding. B Stat page: floor((floor-less core+5)*N*F)+AV. B Go Power page: floor((floor(core)+5)*N*F)+AV. P and S: floor(N*(floor(core)+5)) as integer first, then floor(x*F%), then +AV. Use P.
2. B Stat page CP floors once over the whole expression; P floors BaseCP and AwakeCP separately. Use P.
3. Acc stages Gen 2-4: B gives rounded /100 values (table above); S Gen 3 multi-hit code uses exact thirds (1, 4/3, 5/3 ...). Which the game uses was not checked further.

## Gaps (no source read, or unverified)

- Z-A: EV caps, vitamin amount, Mochi/Feather/Power item values, Pokérus, hyper training level, stage and crit tables.
- Colo/XD: no page states its stage, training or IV rules; only P's formula.
- LGPE, SwSh, BDSP, SV, Champions stage tables: B gives "Gen III+" only, no per-game line. Champions crit table not stated (treated as Gen 7+ by nothing read).
- Power item, Macho Brace and vitamin availability per game not tabulated. Friendship gains not collected.
- Not opened: Nature page body, Combat Power (that title is Pokémon GO's).
