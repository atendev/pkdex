export interface PkhexLook { forme: string; appearance?: string }

const letters = [...'bcdefghijklmnopqrstuvwxyz', 'exclamation', 'question'];
const seasons = ['summer', 'autumn', 'winter'];

/** The PKHeX `<national number>:<form>` pairs that `tables/pkhex-formes.json` has no entry for: an appearance of a forme, or a forme with the numbers of its base. */
export const PKHEX_LOOKS: ReadonlyMap<string, PkhexLook> = new Map<string, PkhexLook>([
  ['422:1', { forme: 'shellos', appearance: 'east' }],
  ['423:1', { forme: 'gastrodon', appearance: 'east' }],
  ['978:1', { forme: 'tatsugiri-droopy' }],
  ['978:2', { forme: 'tatsugiri-stretchy' }],
  ...letters.map((letter, i): [string, PkhexLook] => [`201:${i + 1}`, { forme: 'unown', appearance: letter }]),
  ...['deerling', 'sawsbuck'].flatMap((forme, n) => seasons.map((season, i): [string, PkhexLook] => [`${585 + n}:${i + 1}`, { forme, appearance: season }])),
]);
