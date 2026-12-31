/** Splits a template's body at the pipes outside nested templates and links. */
export function splitArguments(body: string): string[] {
  const out = [''];
  let depth = 0;
  for (const token of body.split(/(\{\{|\}\}|\[\[|\]\]|\|)/)) {
    if (token === '{{' || token === '[[') depth++;
    else if (token === '}}' || token === ']]') depth--;
    if (token === '|' && depth === 0) out.push('');
    else out[out.length - 1] += token;
  }
  return out.map(a => a.trim());
}

/** The body of every use of a template whose name matches `name`, without the name itself. */
export function templates(wikitext: string, name: string): string[] {
  const out: string[] = [];
  for (const match of wikitext.matchAll(new RegExp(`\\{\\{(?:${name})\\s*(?=\\||\\}\\})`, 'gi'))) {
    const start = match.index + match[0].length;
    let depth = 1;
    let end = start;
    while (depth > 0 && end < wikitext.length) {
      const pair = wikitext.slice(end, end + 2);
      if (pair === '{{') { depth++; end += 2; }
      else if (pair === '}}') { depth--; end += 2; }
      else end++;
    }
    if (depth === 0) out.push(wikitext.slice(start, end - 2).replace(/^\s*\|/, ''));
  }
  return out;
}
