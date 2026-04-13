import type { SpeciesId } from "@types";

export const slugify = (name: string) => {
  return name
    .toLowerCase()
    .replace(/['']/g, '')        // remove apostrophes (Farfetch'd → farfetchd)
    .replace(/\s+/g, '-')        // spaces → dashes (Mr. Mime → mr.-mime)
    .replace(/\./g, '')          // remove periods (Mime Jr. → mime-jr)
    .replace(/:/g, '')           // remove colons (Type: Null → type-null)
    .replace(/♀/g, '-f')
    .replace(/♂/g, '-m')
    .replace(/é/g, 'e')
    .replace(/è/g, 'e')
    .replace(/’/g, '')
    .replace(/,/g, '-')
    .replace(/%/g, '')
    .trim();
}

// Turns a basic slug into space separated names.
// eg: "mr-mime" → "Mr Mime", "nidoran-f" → "Nidoran F"
export const deSlugify = (slug: string) => {
  return slug    .replace(/-/g, ' ')
    .replace(/\b\w/g, c => c.toUpperCase());
}

// There are some showdown slugs that don't follow the normal
// slugification rules, so we need to override them manually.
const SHOWDOWN_SLUG_OVERRIDES: Record<string, string> = {
  'mr-mime': 'mrmime',
  'mr-rime': 'mrrime',
  'mime-jr': 'mimejr',
  'mr-mime-galar': 'mrmime-galar',
  'nidoran-f': 'nidoranf',
  'nidoran-m': 'nidoranm',
  'type-null': 'typenull',
}

// Showdown slugs shouldn't have dashes after the first.
// eg: "basculin-blue-striped" should be "basculin-bluestriped"
// eg: "urshifu-rapid-strike" should be "urshifu-rapidstrike"
export const showdownSlugify = (slug: SpeciesId): string => {
  if (SHOWDOWN_SLUG_OVERRIDES[slug]) {
    return SHOWDOWN_SLUG_OVERRIDES[slug];
  }
  const parts = (slug as string).split('-');
  return `${parts[0]}${parts.length > 1 ? '-' : ''}${parts.slice(1).join('')}`;
}
