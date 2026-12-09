import { NOTES, OVERLAY_ONLY_PLACES } from '../../src/missing.ts';
import { pageInterfaces, resolveFields, type FieldDoc, type InterfaceDoc } from './records.ts';

/** What a `@mechanic` tag says, as a sentence. The tag grammar is `<governor> <scope>`, or `none`. */
function governor(tag: string): string {
  if (tag === '' || tag === 'none') return 'none';
  return `\`${tag}\``;
}

/** Every field of the interfaces a page documents that carries `@history`, in page order. */
export function historyFields(all: Map<string, InterfaceDoc>, root: string): { owner: string; field: FieldDoc }[] {
  const out: { owner: string; field: FieldDoc }[] = [];
  for (const owner of pageInterfaces(all, root)) for (const field of resolveFields(all, owner)) if (field.history) out.push({ owner, field });
  return out;
}

/** The generated History section of an entity page (spec 12.5): fields, granularity key and governors. Empty when the page has no history field. */
export function historySection(all: Map<string, InterfaceDoc>, root: string, kind: string | undefined, notes: readonly string[] = []): string[] {
  const fields = historyFields(all, root);
  if (fields.length === 0) return [];
  if (kind === undefined) throw new Error(`${root} has history fields but its page names no history kind`);
  const lines = [
    '## History',
    '',
    `These fields may differ by version group. The record's \`history\` holds one overlay per group that differs from the snapshot; see [Overlays and missing values](./overlay.md). \`Granularity key\` is the key the field takes in a group's \`granularity\` map in [version-groups.json](./version-group.md): it reads \`version-group\` where a source of that group has a row or override for the field, and the value comes from the generation otherwise. \`Governors\` are the mechanics or entities whose presence decides whether the field has a value in a group.`,
    '',
    '| Field | Granularity key | Governors |',
    '|---|---|---|',
    ...fields.map(({ owner, field }) => `| \`${owner === root ? '' : `${owner}.`}${field.name}\` | \`${kind}.${field.name}\` | ${governor(field.mechanic ?? '')} |`),
    '',
    ...notes.flatMap(n => [n, '']),
  ];
  return lines;
}

/** Records and their overlay fields, for the overlay page. */
export function historyInventory(all: Map<string, InterfaceDoc>, pages: readonly { title: string; file: string; root?: string; kind?: string }[]): string[] {
  const lines = ['| Record | History fields |', '|---|---|'];
  for (const page of pages) {
    if (!page.kind || !page.root) continue;
    const names = historyFields(all, page.root).map(({ field }) => `\`${field.name}\``);
    if (names.length > 0) lines.push(`| [${page.title}](./${page.file}.md#history) | ${names.join(', ')} |`);
  }
  return lines;
}

export function overlayIntro(all: Map<string, InterfaceDoc>, pages: readonly { title: string; file: string; root?: string; kind?: string }[]): string[] {
  const places = Object.entries(OVERLAY_ONLY_PLACES).flatMap(([record, list]) => list.map(p => `${record}.${p}`));
  return [
    'Each record with history fields has an optional `history` map in its own file, keyed by version group ID. A version group is one entry of [version-groups.json](./version-group.md). The record\'s top-level values are the **snapshot**: scarlet-violet\'s values at its final patch. An overlay holds only the fields whose value differs from the snapshot in that group.',
    '',
    '## Resolution',
    '',
    '- One value per (entity, version group). A value a source gives only per generation applies to every group of that generation, side games and DLC groups included.',
    '- Each group resolves on its own: the `@pkmn` value for the generation, then the group\'s source differences, then its mods. Groups have no order and never inherit from each other.',
    '- An overlay replaces the whole value of a field, an object or array included, and may add a field the snapshot lacks. A field left out of an overlay takes the snapshot value.',
    '- No overlay value equals the snapshot. Empty overlays and an empty `history` are left out. An overlay for an entity absent from that group fails the build.',
    '- The library applies an overlay for you: a `game` view of a record gives the snapshot with the group\'s overlay laid over it. A group with no overlay gives the snapshot.',
    '',
    '## Fields with history',
    '',
    ...historyInventory(all, pages),
    '',
    'The `granularity` field of a version group lists every (kind and field) that a source of the group\'s own supplies. The rest come from the generation and are inferred for that group; [Limitations](../limitations.md#side-game-inferred-fields) lists them per side game.',
    '',
    '## Missing values',
    '',
    'A missing value is a static object where the value belongs: `{ "missing": "<code>", "note": "<plain sentence>" }`. It reads in the raw JSON without the pkdex library, which offers `isMissing()` because plain JavaScript treats the object as truthy.',
    '',
    '| Code | Meaning | Note |',
    '|---|---|---|',
    `| \`no-source\` | No source supplies the value. | ${NOTES['no-source']} |`,
    `| \`did-not-exist\` | The mechanic or thing did not exist in that game. | ${NOTES['did-not-exist']} |`,
    `| \`none-in-this-game\` | An optional field the snapshot has that has no value in that game. | ${NOTES['none-in-this-game']} |`,
    '',
    '- A note gives the cause and never names the game, so equal causes give equal markers. A marker is a value: deep equality covers the note.',
    '- **Top level.** Known holes in the snapshot hold a `no-source` marker, such as a forme\'s `baseExperience` or an item\'s `introducedIn`; [Limitations](../limitations.md#absent-values) lists them. A field that does not apply to an entity is left out.',
    '- **Overlays.** An overlay writes a marker for every group where a whole-field governor is absent (`did-not-exist`) or not in the sources (`no-source`). `none-in-this-game` sits only on an optional field the snapshot has. No history value is `null`.',
    '- Build and client both read an `introducedIn` marker as never `future`.',
    '',
    '## Where a marker can sit',
    '',
    'A marker takes a whole field, or one of three nested places: `abilities.H`, a `damageTaken` key and `baseStats.atk`. A nested marker writes the whole parent value with the marker inside, and there are no key paths. The record types list where a marker may sit (`T | Missing`). These places hold a marker only in an overlay, so the record type does not list `Missing` for them:',
    '',
    ...places.map(p => `- \`${p}\``),
    '',
    '## Manual fill file',
    '',
    '`tables/manual-fill.json` ships empty. Each entry fills one marker with a value you supply, with its source and date; the build replaces the marker, and canonical form is computed after fills. [Manual fill file](../manual-fill.md) has the entry format, the key syntax and what fails the build. The build report lists every missing value with the key to fill it.',
    '',
    '## Presence',
    '',
    'Whether an entity exists in a group is stored apart from its overlays. See [Presence](./presence.md).',
    '',
  ];
}

export function presenceIntro(): string[] {
  return [
    'Each version group has one roster file, `presence/{versionGroupId}.json`. It says which formes, moves, abilities and items exist in that group.',
    '',
    '```json',
    '{ "moves": { "present": ["pound"], "unknown": ["hyperspace-fury"] }, "abilities": { "present": ["stench"] }, "items": { "present": ["potion"], "unobtainable": ["master-ball"] } }',
    '```',
    '',
    '- Each kind holds `present`, and where they apply `unobtainable` and `unknown`. IDs are sorted by code point. `present` includes the `unobtainable` IDs, which `@pkmn` marks as not obtainable in the group. The example shows the shape only: here `formes` has no key, because its coverage is `not-in-sources`.',
    '- `unknown` lists only the entities `exceptions/presence-unknown.json` names and entities outside a partial scope. An entity of a listed kind that is in no list is absent. Species presence follows its formes: a species is present when any forme is.',
    '- A kind with coverage `not-in-sources` has no key in the roster, and every entity of that kind reads `unknown`. A kind with `sourced` or `partial` coverage always has its key.',
    '- A DLC group\'s roster is byte-equal to its base game\'s. There are no links between files.',
    '- An absent entity reads `future` when its own `introducedIn` is later than the group\'s generation, and `absent` otherwise. Neither is stored.',
    '- A version group record carries `presenceCoverage`, which says how far the sources reach for each kind, and `mechanics`. Its `granularity` lists `presence.<kind>` where a source of the group\'s own supplied the roster. See [Version group](./version-group.md).',
    '',
    '`presenceCoverage` is `sourced`, `partial` or `not-in-sources` per kind. A `partial` kind carries a cited scope note in `tables/presence-coverage.json`.',
    '',
  ];
}
