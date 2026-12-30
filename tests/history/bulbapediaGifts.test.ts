import { describe, expect, test } from 'bun:test';
import {
  extractChampionsGifts, extractInGameTrades, extractRosterRanch, GIFT_PAGES, readDateRange, type ChampionsGift,
} from '../../scripts/history/bulbapediaGiftsSource';
import { proseProblems } from '../../scripts/history/bulbapediaSource';
import { extractSerebiiGifts, mergeChampionsGifts } from '../../scripts/history/serebiiGiftsSource';

const NAMES = ['Aron', 'Beldum', 'Cubone', 'Ditto', 'Eevee', 'Flaaffy', 'Gible', 'Honedge', 'Inkay', 'Joltik'];
const row = (name: string, i: number, item = '') =>
  `{{lop/Champions|${String(i + 1).padStart(4, '0')}|${name}|Blaze|${item}|Flare Blitz|Fire|Outrage|Dragon|Flame Charge|Fire|Swords Dance|Normal|Adamant|2|32||||32|gender=male}}`;

const roster = (team: (name: string, i: number) => string[]) => [
  '==First Pokémon==', 'Prose about the lineup.', '{{Lop/Champions/head}}', ...NAMES.map((n, i) => row(n, i)), '|}', '===Teams===',
  ...NAMES.flatMap((name, i) => [`====${name} team====`, '{{Lop/Champions/head}}', ...team(name, i), '|}']),
  '==In other languages==',
].join('\n');

const fullTeam = (name: string, i: number) => [row(name, i, 'Lum Berry'), ...[1, 2, 3, 4, 5].map(j => row(`Mate`, 20 + j, 'Leftovers'))];

describe('the Roster Ranch page', () => {
  test('reads the ten choices and the five more of each', () => {
    const read = extractRosterRanch(roster(fullTeam), 'ranch');
    expect(read.lineup).toHaveLength(10);
    expect(read.lineup[0]).toEqual({
      dex: 1, species: 'aron', ability: 'blaze', nature: 'adamant', gender: 'male',
      moves: ['flareblitz', 'outrage', 'flamecharge', 'swordsdance'], statPoints: { hp: 2, atk: 32, spe: 32 },
    });
    expect(read.teams[0]).toMatchObject({ lead: 'aron', leadHeldItem: 'lumberry' });
    expect(read.teams[0]!.members).toHaveLength(5);
    expect(read.teams[0]!.members[0]!.heldItem).toBe('leftovers');
    expect(proseProblems(read)).toEqual([]);
  });

  test('fails on a row with another number of cells and on a short team', () => {
    expect(() => extractRosterRanch(roster(fullTeam).replace('|gender=male}}', '|gender=male|extra}}'), 'ranch')).toThrow('cells');
    expect(() => extractRosterRanch(roster((n, i) => fullTeam(n, i).slice(0, 5)), 'ranch')).toThrow('five more');
  });
});

const gift = (extra = '', date = 'April 8 to May 13, 2026') => `===Heading===
Prose.
{{Champsevent/head|wctitle=Competition Reward
|ball=Cherish
|pokemon=Raichu
|form=Alolan Form
|lp=-Alola
|ndex=0026
|type=Electric
|ability=Surge Surfer
|nature=Timid
|title=Some Trainer's Raichu<br>the Champion
|hpsp=2|spasp=32|spesp=32${extra}
|move1= Protect|move1type=Normal|move1cat= Status
|move2=Psychic|move2type=Psychic|move2cat=Special
}}
{{G9event/entrybottom|champs|[[File:Icon.png|20px|link=A Pass]] A Pass (Lv. 2)|${date}}}
{{Champsevent/footer}}
`;

describe('the Champions distributions page', () => {
  test('reads a gift and keeps no title', () => {
    expect(extractChampionsGifts(gift(), 'events')).toEqual([{
      dex: 26, species: 'raichu', form: 'alola', ball: 'cherish', ability: 'surgesurfer', nature: 'timid', moves: ['protect', 'psychic'],
      statPoints: { hp: 2, spa: 32, spe: 32 }, startDate: '2026-04-08', endDate: '2026-05-13',
    }]);
  });

  test('fails on a parameter it does not know and on a gift without a date line', () => {
    expect(() => extractChampionsGifts(gift('|shiny=yes'), 'events')).toThrow('unknown parameter');
    expect(() => extractChampionsGifts(gift().replace('G9event/entrybottom', 'Other'), 'events')).toThrow('date line');
  });

  test('reads each way the page writes a date', () => {
    expect(readDateRange('December 29, 2026', 'd')).toEqual({ startDate: '2026-12-29', endDate: '2026-12-29' });
    expect(readDateRange('June 12 to 18, 2026', 'd')).toEqual({ startDate: '2026-06-12', endDate: '2026-06-18' });
    expect(readDateRange('December 2, 2026 to January 6, 2027', 'd')).toEqual({ startDate: '2026-12-02', endDate: '2027-01-06' });
    expect(readDateRange('April 8, 2026 Onwards', 'd')).toEqual({ startDate: '2026-04-08' });
    expect(() => readDateRange('Spring 2026', 'd')).toThrow('not understood');
  });
});

const table = (header: string, rows: string) => `{| class="roundtable"\n|-\n! Location\n${header}\n|-\n${rows}\n|}\n`;
const ASK = '! Player\'s Pokémon';
const pair = (place: string) => `| ${place}\n| {{MSP/6|001|Aron}}\n| {{p|Aron}}\n| {{MSP/6|002|Beldum}}\n| {{p|Beldum}}{{female}}\n| Nickname`;

const LETS_GO = table(ASK, `| rowspan="2" |[[Celadon City]]
| style="background:#{{Let's Go Pikachu color light}}" |{{MSP/PE|027|Sandshrew}}
| style="background:#{{Let's Go Pikachu color light}}" |{{p|Sandshrew}}
| style="background:#{{Let's Go Pikachu color light}}" |{{MSP/PE|027A|Sandshrew}}
| style="background:#{{Let's Go Pikachu color light}}" |<small>{{rf|Alolan}}</small><br>{{p|Sandshrew}}
|-
| style="background:#{{Let's Go Eevee color light}}" |{{MSP/PE|037|Vulpix}}
| style="background:#{{Let's Go Eevee color light}}" |{{p|Vulpix}}
| style="background:#{{Let's Go Eevee color light}}" |{{MSP/PE|037A|Vulpix}}
| style="background:#{{Let's Go Eevee color light}}" |<small>{{rf|Alolan}}</small><br>{{p|Vulpix}}`);

const tradePage = (xy: string) => `==List of in-game trades==
===Generation I===
====Pokémon Yellow====
===Generation VI===
====Pokémon X and Y====
${xy}
====Pokémon Omega Ruby and Alpha Sapphire====
${table(ASK, pair('[[Rustboro City]]'))}
===Generation VII===
====Pokémon Sun and Moon====
${table(ASK, pair('{{rt|2|Alola}}'))}
====Pokémon Ultra Sun and Ultra Moon====
${table(ASK, pair('[[Indigo Plateau|Pokémon League]]'))}
====Pokémon: Let's Go, Pikachu! and Let's Go, Eevee!====
${LETS_GO}
===Generation VIII===
====Pokémon Sword and Shield====
===== The Isle of Armor=====
====Pokémon Brilliant Diamond and Shining Pearl====
${table(ASK, pair('{{OBP|Some Place|Disambiguation}}'))}
===Generation IX===
====Pokémon Scarlet and Violet====
${table(ASK, pair('[[Cortondo]]'))}
=====The Indigo Disk=====
${table('! NPC\'s Pokémon', '| rowspan="2" |[[League Club Room]]\n|{{MSP/9|0128|Tauros|form=-Paldea Combat}}\n|{{p|Tauros}}{{male}}<ref group="a" name="x" />\n|-\n|{{MSP/9|0093|Haunter}}\n|{{p|Haunter}}<br><small>→{{p|Gengar}}</small>')}
====Pokémon Legends: Z-A====
${table(ASK, pair('[[South Boulevard]]'))}
=====Mega Dimension=====
${table(ASK, pair('[[Bleu Sector 6]]'))}
==Trivia==
`;

const XY = table(ASK, `| rowspan="2" | [[Vaniville Town]]
| rowspan="2" | [[File:000MS6.png|link=Pokémon (species)]]
| rowspan="2" | Any Pokémon
| {{MSP/6|650|Chespin}}
| {{p|Chespin}}<ref group="a">If the player started with Fennekin</ref>
|-
| {{MSP/6|653|Fennekin}}
| {{p|Fennekin}}`);

describe('the In-game trade page', () => {
  const read = extractInGameTrades(tradePage(XY), 'trades');
  const of = (game: string) => read.filter(t => t.game === game);

  test('takes what is received and what is asked, with nothing asked where any is taken', () => {
    expect(of('x')).toEqual([
      { game: 'x', gives: { dex: 650, species: 'chespin' }, location: 'Vaniville Town' },
      { game: 'x', gives: { dex: 653, species: 'fennekin' }, location: 'Vaniville Town' },
    ]);
    expect(of('omega-ruby')).toEqual([{ game: 'omega-ruby', gives: { dex: 2, species: 'beldum' }, asks: { dex: 1, species: 'aron' }, location: 'Rustboro City' }]);
    expect(of('sun')[0]!.location).toBe('Alola Route 2');
  });

  test('keeps a version\'s trade to that version and reads regional forms', () => {
    expect(of('lets-go-pikachu').map(t => t.gives)).toEqual([{ dex: 27, species: 'sandshrew', form: 'alola' }]);
    expect(of('lets-go-eevee').map(t => t.gives)).toEqual([{ dex: 37, species: 'vulpix', form: 'alola' }]);
    expect(of('the-indigo-disk-violet').map(t => t.gives)).toEqual([{ dex: 128, species: 'tauros', form: 'paldeacombat' }, { dex: 93, species: 'haunter' }]);
    expect(proseProblems(read)).toEqual([]);
  });

  test('fails on an unknown section, an unknown cell and a missing section', () => {
    expect(() => extractInGameTrades(tradePage(XY).replace('==Trivia==', '====A New Game====\n==Trivia=='), 'trades')).toThrow('not known');
    expect(() => extractInGameTrades(tradePage(XY.replace('{{p|Fennekin}}', '{{p|Fennekin}} a word')), 'trades')).toThrow('holds');
    expect(() => extractInGameTrades(tradePage(XY).replace('=====Mega Dimension=====', ''), 'trades')).toThrow();
  });

  test('every page has its own extractor', () => {
    expect(Object.values(GIFT_PAGES).map(p => p.title)).toHaveLength(4);
  });
});

const serebii = (name: string, nature: string, start: string, end: string) => `<table class="eventpoke">
<td class="pkmn"><img src="/pokemonhome/pokemon/026-a.png" loading="lazy" alt="${name}" width="120" /></td>
<tr><td class="detailhead">Ability:</td><td><a href="/abilitydex/surgesurfer.shtml"><u>Surge Surfer</a></td></tr>
<tr><td class="detailhead">Nature:</td><td>${nature}</td></tr>
<table><tr><td>HP</td><td>+2</td></tr>
<tr><td>Atk</td><td>+0</td></tr>
<tr><td>Def</td><td>+0</td></tr>
<tr><td>SAtk</td><td>+32</td></tr>
<tr><td>SDef</td><td>+0</td></tr>
<tr><td>Speed</td><td>+32</td></tr></table>
<tr><td><a href="/attackdex-champions/protect.shtml">Protect</a><br /></td></tr>
<tr><td><a href="/attackdex-champions/psychic.shtml">Psychic</a><br /></td></tr>
<tr><td class="detailhead">Start Date</td><td class="detailhead">End Date</td></tr>
<tr>
<td>${start}</td>
<td>${end}</td>
</tr>
</table>
</table>`;

describe('the Serebii gift page', () => {
  const [bulbapedia] = extractChampionsGifts(gift('', 'April 8, 2026 Onwards'), 'events') as [ChampionsGift];

  test('reads a gift, with no date for a blank cell or a year alone', () => {
    expect(extractSerebiiGifts(serebii('Raichu', 'Timid', '8 April 2026', '  2026'))).toEqual([{
      dex: 26, species: 'raichu', ability: 'surgesurfer', nature: 'timid', moves: ['protect', 'psychic'], statPoints: { hp: 2, spa: 32, spe: 32 }, startDate: '2026-04-08',
    }]);
    expect(extractSerebiiGifts(serebii('Raichu', 'Timid', '  ', '  '))[0]!.startDate).toBeUndefined();
  });

  test('fills the end date Bulbapedia lacks and reports where they differ', () => {
    const merged = mergeChampionsGifts([bulbapedia], extractSerebiiGifts(serebii('Raichu', 'Naive', '8 April 2026', '9 May 2026')));
    expect(merged.gifts).toEqual([{ ...bulbapedia, endDate: '2026-05-09' }]);
    expect(merged.serebiiOnly).toEqual([]);
    expect(merged.differences).toEqual([{ dex: 26, startDate: '2026-04-08', field: 'nature', bulbapedia: 'timid', serebii: 'naive' }]);
  });
});
