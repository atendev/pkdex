export const slugify = (name: string) => {
  return name
    .toLowerCase()
    .replace(/['']/g, '')        // remove apostrophes (Farfetch'd → farfetchd)
    .replace(/\s+/g, '-')        // spaces → dashes (Mr. Mime → mr.-mime)
    .replace(/\./g, '')          // remove dots (Mr. Mime → mr-mime)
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
