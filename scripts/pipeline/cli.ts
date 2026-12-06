import { SOURCE_GROUPS, type SourceGroup } from './sources';

export interface CliOptions {
  refresh: boolean;
  /** Sources to refetch. Empty with `refresh` means every source. */
  refreshSources: SourceGroup[];
  offline: boolean;
  /** Waives the shrink check. Local runs only: CI must list the shrink in the acceptance file. */
  allowShrink: boolean;
  only?: string;
  out?: string;
  manifests?: string;
  cache?: string;
  help: boolean;
}

export class CliError extends Error {
  constructor(message: string) {
    super(message);
    this.name = 'CliError';
  }
}

export const USAGE = `Usage: bun run build [flags]

  --refresh [source]   fetch again instead of reading the cache (source: ${SOURCE_GROUPS.join(' | ')})
  --offline            read only the cache and fail at the first missing entry
  --allow-shrink       waive the shrink check for this run (local runs only, refused when CI is set)
  --only <step>        run one step and its dependencies, print the result, never write
  --out <dir>          output root (default: data)
  --manifests <dir>    committed manifests directory (default: manifests, or <out>.manifests with --out)
  --cache <dir>        source cache directory (default: .cache/sources)
  --help               show this text`;

export function parseArgs(argv: readonly string[], env: Readonly<Record<string, string | undefined>> = process.env): CliOptions {
  const opts: CliOptions = { refresh: false, refreshSources: [], offline: false, allowShrink: false, help: false };
  const value = (flag: string, index: number): string => {
    const next = argv[index + 1];
    if (next === undefined || next.startsWith('--')) throw new CliError(`${flag} needs a value`);
    return next;
  };

  for (let i = 0; i < argv.length; i++) {
    const arg = argv[i]!;
    switch (arg) {
      case '--refresh': {
        opts.refresh = true;
        const next = argv[i + 1];
        if (next !== undefined && !next.startsWith('--')) {
          if (!(SOURCE_GROUPS as readonly string[]).includes(next)) {
            throw new CliError(`Unknown source "${next}" for --refresh. Sources: ${SOURCE_GROUPS.join(', ')}`);
          }
          opts.refreshSources.push(next as SourceGroup);
          i++;
        }
        break;
      }
      case '--offline':
        opts.offline = true;
        break;
      case '--allow-shrink':
        opts.allowShrink = true;
        break;
      case '--only':
        opts.only = value(arg, i++);
        break;
      case '--out':
        opts.out = value(arg, i++);
        break;
      case '--manifests':
        opts.manifests = value(arg, i++);
        break;
      case '--cache':
        opts.cache = value(arg, i++);
        break;
      case '--help':
      case '-h':
        opts.help = true;
        break;
      case '--phase':
        throw new CliError('--phase was removed. Every build runs all four stages. Use --only <step> to run one step.');
      default:
        throw new CliError(`Unknown argument "${arg}"\n\n${USAGE}`);
    }
  }
  if (opts.refresh && opts.offline) throw new CliError('--refresh and --offline cannot be combined');
  if (opts.allowShrink && env.CI) throw new CliError('--allow-shrink is for local runs. In CI, list the shrink in exceptions/shrink-acceptance.json');
  return opts;
}
