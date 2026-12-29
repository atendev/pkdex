import { Bulbapedia } from '../../scripts/history/bulbapedia';

/** A reader over only the given pages. The move lists are empty where a test states none. */
export const bulbapediaOf = (extracts: Record<string, unknown>) => new Bulbapedia({
  site: '', retrieved: null, pages: {}, revisions: {},
  extracts: { 'legends-arceus-moves': [], 'legends-arceus-move-pages': [], 'action-speed': [], 'legends-za-moves': [], 'legends-za-move-pages': [], ...extracts },
}, []);
