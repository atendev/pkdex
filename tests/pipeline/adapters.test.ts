import { describe, expect, test } from 'bun:test';
import { ADAPTERS, ADAPTER_KEYS } from '../../scripts/pipeline/adapters';
import { buildSourceManifest } from '../../scripts/pipeline/manifest';
import { SOURCE_GROUPS } from '../../scripts/pipeline/sources';

describe('source adapters', () => {
  test('keep the --refresh, seed and fixture names', () => {
    expect(ADAPTER_KEYS.map(key => [key, ADAPTERS[key].refresh, ADAPTERS[key].seed, ADAPTERS[key].fixture])).toEqual([
      ['sprites', 'sprites', 'rawSpriteTree', 'spriteTree'],
      ['showdown', 'showdown', 'rawShowdownMod', 'showdown'],
      ['showdownCompetitive', 'showdownCompetitive', 'rawShowdownCompetitive', 'showdownCompetitive'],
      ['zaTextport', 'zatextport', 'rawZaTextport', 'zatextport'],
      ['pkhex', 'pkhex', 'rawPkhex', 'pkhex'],
      ['pkhexWild', 'pkhexwild', 'rawPkhexWild', 'pkhexwild'],
      ['pkhexSpecial', 'pkhexspecial', 'rawPkhexSpecial', 'pkhexspecial'],
      ['pkhexRaids', 'pkhexraids', 'rawPkhexRaids', 'pkhexraids'],
      ['pkhexEvent', 'pkhexevent', 'rawPkhexEvent', 'pkhexevent'],
      ['xdCode', 'xdcode', 'rawXdCode', 'xdcode'],
      ['pokeapiCsv', 'pokeapi-csv', 'rawPokeapiCsv', 'pokeapicsv'],
      ['pret', 'pret', 'rawPret', 'pret'],
      ['pretFacilities', 'pretfacilities', 'rawPretFacilities', 'pretFacilities'],
      ['pretTrainers', 'prettrainers', 'rawPretTrainers', 'prettrainers'],
      ['zaTrainers', 'zatrainers', 'rawZaTrainers', 'zatrainers'],
      ['almars', 'almars', 'rawAlmars', 'almars'],
      ['serebii', 'serebii', 'rawSerebii', 'serebii'],
      ['serebiiGifts', 'serebiigifts', 'rawSerebiiGifts', 'serebiigifts'],
      ['cookingChecks', 'cookingchecks', 'rawCookingChecks', 'cookingChecks'],
      ['eateryChecks', 'eaterychecks', 'rawEateryChecks', 'eateryChecks'],
      ['pelagoChecks', 'pelagochecks', 'rawPelagoChecks', 'pelagoChecks'],
      ['amieChecks', 'amiechecks', 'rawAmieChecks', 'amieChecks'],
      ['bulbapedia', 'bulbapedia', 'rawBulbapedia', 'bulbapedia'],
    ]);
    expect([...SOURCE_GROUPS]).toEqual(['pokeapi', ...ADAPTER_KEYS.map(key => ADAPTERS[key].refresh)]);
  });

  test('keep the key order of the source manifest', () => {
    const manifest = buildSourceManifest({ '@pkmn/mods': '0.11.3' }, { paged: {} });
    expect(Object.keys(manifest)).toEqual(['pkmn', 'pokeapi', ...ADAPTER_KEYS, 'champions', 'trust']);
    expect(ADAPTER_KEYS).toEqual(['sprites', 'showdown', 'showdownCompetitive', 'zaTextport', 'pkhex', 'pkhexWild', 'pkhexSpecial', 'pkhexRaids', 'pkhexEvent', 'xdCode', 'pokeapiCsv', 'pret', 'pretFacilities', 'pretTrainers', 'zaTrainers', 'almars', 'serebii', 'serebiiGifts', 'cookingChecks', 'eateryChecks', 'pelagoChecks', 'amieChecks', 'bulbapedia']);
  });
});
