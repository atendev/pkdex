import { describe, expect, test } from 'bun:test';
import { extractCurries } from '../../scripts/history/bulbapediaCooking';
import { extractDonutRules } from '../../scripts/history/cookingChecksSource';
import { wikiRows } from '../../scripts/history/wikiTable';

const row = (...cells: string[]) => `<tr>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
const page = (chances: string[]) => `<p>it adds an extra point to the budget for every flavour, but will never exceed 9.</p>
<table>${row('Total Flavors', 'Budget Points')}${row('350', '3 Point')}</table>
<table>${row('Flavor Points', 'Budget Point')}${row('360', '5 Point')}</table>
<table>${row('Level Budget', 'Cost 1 Chance', 'Cost 2 Chance', 'Cost 3 Chance')}${row('1', '', '', '')}${row('5', ...chances)}</table>`;

describe('Serebii donut power rules', () => {
  test('reads the budgets and the chances, and leaves out an empty row', () => {
    const rules = extractDonutRules(page(['19.05%', '42.86%', '38.10%']));
    expect(rules.budgetByTotalFlavor).toEqual([{ min: 350, budget: 3 }]);
    expect(rules.levelChances).toEqual([{ budget: 5, cost1: 19.05, cost2: 42.86, cost3: 38.1 }]);
  });

  test('fails a chance row that does not add to 100', () => {
    expect(() => extractDonutRules(page(['10%', '42.86%', '38.10%']))).toThrow('add to');
  });
});

describe('wikiRows', () => {
  test('repeats a cell that spans rows and skips header rows', () => {
    const table = '{| class="x"\n! No.\n! Kind\n|-\n| rowspan="2" | a\n| {{p|b}}\n|-\n| c\n|}';
    expect(wikiRows(table)).toEqual([['a', '{{p|b}}'], ['a', 'c']]);
  });
});

describe('the Curry page', () => {
  test('reads the Curry Dex and the portion lists, the Galarian forms marked', () => {
    const wikitext = '===Curry types===\n{| class="x"\n! No.\n|-\n| 001\n| Curry\n| x\n| x\n| None\n| A simple curry.\n|}\n====Small Curry====\n{{Pokeli|222G|Corsola|msp=8c}}\n====Large Curry====\n{{Pokeli|143|Snorlax}}\n==Spin-offs==';
    expect(extractCurries(wikitext, 'curry')).toEqual({
      curries: [{ number: 1, name: 'Curry', text: 'A simple curry.' }],
      portions: { small: [{ name: 'Corsola', galarian: true }], large: [{ name: 'Snorlax', galarian: false }] },
    });
  });
});
