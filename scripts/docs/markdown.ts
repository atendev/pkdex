/** Markdown parsing shared by the doc gates and the packed-artifact smoke test. It imports nothing, because the smoke matrix runs without `bun install`. */

export interface Fence { lang: string; code: string; start: number; end: number }

/** Every fenced code block, with its language and its first and last 0-based line. */
export function fences(text: string): Fence[] {
  const lines = text.split('\n');
  const out: Fence[] = [];
  for (let i = 0; i < lines.length; i++) {
    const open = /^([ \t]*)(?:(`{3,})([^`]*)|(~{3,})(.*))$/.exec(lines[i]!);
    if (!open) continue;
    const mark = (open[2] ?? open[4])!;
    const lang = (open[3] ?? open[5])!.trim().split(/[\s{]/)[0]!.toLowerCase();
    const closes = new RegExp(`^[ \\t]*${mark[0]}{${mark.length},}[ \\t]*$`);
    const indent = new RegExp(`^[ \\t]{0,${open[1]!.length}}`);
    let j = i + 1;
    const body: string[] = [];
    while (j < lines.length && !closes.test(lines[j]!)) body.push(lines[j++]!.replace(indent, ''));
    out.push({ lang, code: body.join('\n'), start: i, end: Math.min(j, lines.length - 1) });
    i = j;
  }
  return out;
}

export interface TsBlock { n: number; code: string; run: boolean }

/** The `ts` blocks with the 1-based line of their opening fence. `run` is false under a `<!-- no-run -->` marker. */
export function tsBlocks(text: string): TsBlock[] {
  const lines = text.split('\n');
  return fences(text)
    .filter(f => f.lang === 'ts' || f.lang === 'typescript')
    .map(f => {
      const above = lines.slice(0, f.start).findLast(l => l.trim() !== '');
      return { n: f.start + 1, code: f.code, run: above?.trim() !== '<!-- no-run -->' };
    });
}

/** The text with fenced blocks and code spans blanked out. Every offset and line number stays the same. */
export function maskCode(text: string): string {
  const lines = text.split('\n');
  for (const f of fences(text)) for (let i = f.start; i <= f.end; i++) lines[i] = ' '.repeat(lines[i]!.length);
  return lines.join('\n')
    .split(/(\n[ \t]*\n)/)
    .map(p => p.replace(/(?<!`)(`+)(?!`)[\s\S]*?(?<!`)\1(?!`)/g, span => span.replace(/[^\n]/g, ' ')))
    .join('');
}

export interface LinkSpan { start: number; end: number; line: number; target: string }

/** Every link and image destination outside code: inline, reference definition and HTML attribute. */
export function linkSpans(text: string): LinkSpan[] {
  const masked = maskCode(text);
  const found: LinkSpan[] = [];
  const add = (start: number, raw: string) => {
    const angled = raw.startsWith('<') && raw.endsWith('>');
    const from = angled ? start + 1 : start;
    const end = from + raw.length - (angled ? 2 : 0);
    found.push({ start: from, end, line: text.slice(0, from).split('\n').length, target: text.slice(from, end) });
  };
  const destinations = [
    /\]\(\s*(<[^<>\n]*>|(?:[^\s()<>]|\([^\s()]*\))+)/g,
    /^ {0,3}\[(?!\^)(?:[^\]\\\n]|\\.)+\]:[ \t]*\n?[ \t]*(<[^<>\n]*>|\S+)/gm,
  ];
  for (const re of destinations) for (const m of masked.matchAll(re)) add(m.index + m[0].length - m[1]!.length, m[1]!);
  for (const tag of masked.matchAll(/<[a-zA-Z][^<>]*>/g)) {
    for (const a of tag[0].matchAll(/\s(href|src|poster|srcset)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/gi)) {
      const value = (a[2] ?? a[3] ?? a[4])!;
      const at = tag.index + a.index + a[0].lastIndexOf(value);
      if (a[1]!.toLowerCase() !== 'srcset') add(at, value);
      else for (const c of value.matchAll(/(?:^|,)\s*([^\s,]+)[^,]*/g)) add(at + c.index + c[0].indexOf(c[1]!), c[1]!);
    }
  }
  return found.sort((a, b) => a.start - b.start);
}
