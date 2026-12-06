export const ID_PATTERN = /^[a-z0-9]+(-[a-z0-9]+)*$/;

export const isId = (value: unknown): value is string =>
  typeof value === 'string' && ID_PATTERN.test(value) && !/^[0-9-]+$/.test(value);

/**
 * Derives a pkdex ID from a display name (spec 5.1). Run it on the @pkmn display `name`, never on a Showdown id.
 * Throws when the name yields no valid ID.
 */
export function toId(name: string): string {
  const id = name
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/♀/g, '-f')
    .replace(/♂/g, '-m')
    .replace(/['’.:%()]/g, '')
    .replace(/[\s,]+/g, '-')
    .replace(/[^a-z0-9-]/g, '')
    .replace(/-{2,}/g, '-')
    .replace(/^-|-$/g, '');
  if (!isId(id)) throw new RangeError(`toId(${JSON.stringify(name)}) gives ${JSON.stringify(id)}, which is not a valid ID`);
  return id;
}
