/** One MediaWiki table as a grid: a cell spanning rows or columns is repeated in every place it covers. Header rows are left out. */
export function wikiRows(table: string): string[][] {
  const rows: string[][] = [];
  const spans: Array<{ left: number; text: string } | undefined> = [];
  for (const block of table.split(/\n\|-[^\n]*/)) {
    const cells: string[] = [];
    let open = false;
    for (const line of block.split('\n')) {
      if (line.startsWith('{|') || line.startsWith('|}') || line.startsWith('!')) { open = false; continue; }
      if (line.startsWith('|')) {
        cells.push(...line.slice(1).split('||'));
        open = true;
      } else if (open) cells[cells.length - 1] += `\n${line}`;
    }
    if (cells.length === 0) continue;
    const row: string[] = [];
    const next = cells[Symbol.iterator]();
    for (let column = 0; ; column++) {
      const span = spans[column];
      if (span && span.left > 0) {
        span.left--;
        row.push(span.text);
        continue;
      }
      const cell = next.next();
      if (cell.done) break;
      // `attributes | text`; the `|` of a link or template is not the divider.
      const divided = /^((?:[^|[{\n]|\{\{[^{}]*\}\})*)\|(?!\|)([\s\S]*)$/.exec(cell.value);
      const attributes = divided?.[1] ?? '';
      const text = (divided?.[2] ?? cell.value).trim();
      const down = Number(/rowspan\s*=\s*"?(\d+)/.exec(attributes)?.[1] ?? 1);
      const across = Number(/colspan\s*=\s*"?(\d+)/.exec(attributes)?.[1] ?? 1);
      for (let i = 0; i < across; i++) {
        spans[column + i] = down > 1 ? { left: down - 1, text } : undefined;
        row.push(text);
      }
      column += across - 1;
    }
    rows.push(row);
  }
  return rows;
}

/** Every outermost table of the wikitext after the heading `heading`, up to the next heading of the same or a higher level. */
export function sectionTables(wikitext: string, heading: string): string[] {
  const start = new RegExp(`^(=+)\\s*${heading}\\s*\\1\\s*$`, 'm').exec(wikitext);
  if (!start) return [];
  const rest = wikitext.slice(start.index + start[0].length);
  const end = new RegExp(`^={2,${start[1]!.length}}[^=]`, 'm').exec(rest);
  return [...rest.slice(0, end?.index ?? rest.length).matchAll(/^\{\|[\s\S]*?^\|\}/gm)].map(m => m[0]);
}
