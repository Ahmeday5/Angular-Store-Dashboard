/** The only error shape that leaves the HTTP layer. */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    /** Translation key of a message that is safe to show to users. */
    readonly messageKey: string,
    /** HTTP status, or 0 when the request never reached the server. */
    readonly status: number,
    /** The API's own name for the problem. Empty when the answer did not come from the API. */
    readonly code = '',
    /** Values that were not accepted. */
    readonly fields: readonly string[] = [],
  ) {
    super(messageKey);
  }
}

/** Translation key for anything that can be thrown. */
export function messageKeyOf(error: unknown): string {
  return error instanceof ApiError ? error.messageKey : 'errors.generic';
}
