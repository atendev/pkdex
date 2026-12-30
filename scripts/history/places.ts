/** Where a record type lists `Missing`, read from the declared type text (spec 3.1, 12.1). */

/** The text of a type split on its top-level separators. */
function splitTop(text: string, separators: string): string[] {
  const out: string[] = [];
  let depth = 0;
  let start = 0;
  for (let i = 0; i < text.length; i++) {
    const c = text[i]!;
    if ('<({['.includes(c)) depth++;
    else if ('>)}]'.includes(c)) depth--;
    else if (separators.includes(c) && depth === 0) { out.push(text.slice(start, i).trim()); start = i + 1; }
  }
  out.push(text.slice(start).trim());
  return out.filter(part => part !== '');
}

export interface MarkerPlaces {
  /** The whole field may be a marker. */
  whole: boolean;
  /** Dotted paths below the field that may be a marker. A `*` segment matches every key of a record type or every index of an array. */
  keys: ReadonlySet<string>;
}

/** The fields of a named record interface, so a marker inside one is found. */
export type FieldsOfName = (name: string) => readonly { name: string; type: string }[];

function collectPlaces(type: string, prefix: string[], places: { whole: boolean; keys: Set<string> }, fieldsOfName: FieldsOfName, seen: ReadonlySet<string> = new Set()): void {
  for (const member of splitTop(type, '|')) {
    if (member.startsWith('(') && member.endsWith(')')) { collectPlaces(member.slice(1, -1), prefix, places, fieldsOfName, seen); continue; }
    if (member === 'Missing') {
      if (prefix.length === 0) places.whole = true;
      else places.keys.add(prefix.join('.'));
      continue;
    }
    const array = /^(?:readonly\s+)?(.*)\[\]$/s.exec(member) ?? /^(?:Readonly|NonEmpty)?Array<(.*)>$/s.exec(member);
    if (array) { collectPlaces(array[1]!, [...prefix, '*'], places, fieldsOfName, seen); continue; }
    const readonly = /^Readonly<(.*)>$/s.exec(member);
    if (readonly) { collectPlaces(readonly[1]!, prefix, places, fieldsOfName, seen); continue; }
    const record = /^Record<(.*)>$/s.exec(member);
    if (record) { collectPlaces(splitTop(record[1]!, ',').slice(1).join(','), [...prefix, '*'], places, fieldsOfName, seen); continue; }
    if (/^[A-Z][A-Za-z0-9]*$/.test(member) && !seen.has(member)) {
      for (const field of fieldsOfName(member)) collectPlaces(field.type, [...prefix, field.name], places, fieldsOfName, new Set([...seen, member]));
      continue;
    }
    const object = /^\{(.*)\}$/s.exec(member);
    if (object) {
      for (const entry of splitTop(object[1]!, ';,')) {
        const property = /^(?:readonly\s+)?(?:'([^']+)'|"([^"]+)"|([A-Za-z0-9_]+))\??:\s*(.*)$/s.exec(entry);
        if (property) collectPlaces(property[4]!, [...prefix, property[1] ?? property[2] ?? property[3]!], places, fieldsOfName, seen);
      }
    }
  }
}

/** Where a field's declared type lists `Missing` (spec 3.1, 12.1): the whole field, or dotted paths below it at any depth. */
export function markerPlaces(type: string, fieldsOfName: FieldsOfName = () => []): MarkerPlaces {
  const places = { whole: false, keys: new Set<string>() };
  collectPlaces(type, [], places, fieldsOfName);
  return places;
}

/** True when a marker at `path` below the field sits where the field's type lists `Missing`. */
export function placed(places: MarkerPlaces, path: readonly string[]): boolean {
  if (path.length === 0) return places.whole;
  return [...places.keys].some(key => {
    const parts = key.split('.');
    return parts.length === path.length && parts.every((part, i) => part === '*' || part === path[i]);
  });
}

