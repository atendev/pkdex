export type PkdexErrorCode = 'load-failed' | 'bad-data' | 'schema-mismatch' | 'bad-argument';

/** Every failure the client raises. `path` is the data-tree path involved, absent for `bad-argument`. */
export class PkdexError extends Error {
  override readonly name = 'PkdexError';
  readonly code: PkdexErrorCode;
  readonly path?: string;

  constructor(code: PkdexErrorCode, message: string, options?: { path?: string; cause?: unknown }) {
    super(message, options?.cause !== undefined ? { cause: options.cause } : undefined);
    this.code = code;
    if (options?.path !== undefined) this.path = options.path;
  }
}

export const badArgument = (message: string): PkdexError => new PkdexError('bad-argument', message);
