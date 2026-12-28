/** The only error shape that leaves the HTTP layer. */
export class ApiError extends Error {
  override readonly name = 'ApiError';

  constructor(
    /** Translation key of a message that is safe to show to users. */
    readonly messageKey: string,
    /** HTTP status, or 0 when the request never reached the server. */
    readonly status: number,
  ) {
    super(messageKey);
  }
}
