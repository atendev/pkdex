import { describe, expect, test } from 'bun:test';
import { extractSpectacularCombos, extractSpectacularMove, extractSuperContestShow } from '../../scripts/history/bulbapediaContests';

const SHOW = `====Move Effects====
{| class="roundy"
|- style="x"
! rowspan=2 width=250| Effect
! colspan=3 | Base Hype
|- style="background-color:#FFF"

| This move has no additional effects.
| {{m|Splash}} • {{m|Struggle}}
| {{m|Copycat}}
| {{m|Fissure}}
|- style="x"
| colspan=4 |
|- style="background-color:#FFF"
| {{tt|For 10 seconds, it will be much easier to fill up the Heart Gauge.|For the first 10 seconds after notes reappear, notes award 35% extra dance points}}
| {{m|Bind}}
| {{m|Dig}}
| {{m|Fly}}
|- style="x"
| colspan=4 | '''Hype determined entirely by groove'''
|- style="background-color:#FFF"
| {{tt|You will receive 1−5 Hype Points, depending on the Pokémon's groove.|Hype Points are equal to 3 plus the current groove level}}
| colspan=3 | {{m|Metronome}}
|}`;

describe('extractSuperContestShow', () => {
  test('reads each effect as numbers with its moves by base Hype', () => {
    expect(extractSuperContestShow(SHOW, 'Super Contest Show', 3)).toEqual([
      { effect: { kind: 'none' }, moves: [['Splash', 'Struggle'], ['Copycat'], ['Fissure']] },
      { effect: { kind: 'dance-points-up', seconds: 10, percent: 35 }, moves: [['Bind'], ['Dig'], ['Fly']] },
      { effect: { kind: 'hype-from-groove', baseHype: 3 }, moves: [['Metronome']] },
    ]);
  });
});

describe('extractSpectacularMove', () => {
  test('reads the ORAS type, hearts and sentence, falling back to category', () => {
    expect(extractSpectacularMove('{{MoveInfobox\n|name=Rain Dance\n|category=Tough\n|category6=Beautiful\n|appeal6=1\n|jam6=\n|cdesc6=Works well.\n}}', 'Rain Dance'))
      .toEqual({ move: 'Rain Dance', type: 'Beautiful', appeal: 1, text: 'Works well.' });
  });

  test('reads lines that end with a bar', () => {
    expect(extractSpectacularMove('{{MoveInfobox\n|name=Defog\n|category6=Cool\n|appeal6=2 |\t\t\njam6=0 |\t\t\ncdesc6=Works great.\n}}', 'Defog'))
      .toEqual({ move: 'Defog', type: 'Cool', appeal: 2, jam: 0, text: 'Works great.' });
  });

  test('a move page without an ORAS block gives nothing', () => {
    expect(extractSpectacularMove('{{MoveInfobox\n|name=Zing Zap\n}}', 'Zing Zap')).toBeUndefined();
  });
});

test('Spectacular combinations merge the tables of one lead move', () => {
  const table = (lead: string, follow: string) => `{{contest-combo/head|Cool}}
{{contest-combo|${lead}|Cool|2|0|x}}
|-
!colspan="5"|Follow Up
{{contest-combo|${follow}|Cool|2|0|x}}
|}
`;
  const page = `===Pokémon Contests===\n${table('Rage', 'Leer')}===Contest Spectaculars===\n${table('Agility', 'Electro Ball')}${table('Agility', 'Baton Pass')}\n==In animation==\n${table('Bite', 'Roar')}`;
  expect(extractSpectacularCombos(page, 'p', 1)).toEqual([{ lead: 'Agility', follows: ['Baton Pass', 'Electro Ball'] }]);
});
