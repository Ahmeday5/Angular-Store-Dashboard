import { ContentfulStatusCode } from 'hono/utils/http-status';

/** Thrown anywhere in a request. `code` is part of the API, and the app translates it. */
export class HttpError extends Error {
  constructor(
    readonly status: ContentfulStatusCode,
    readonly code: string,
    readonly fields?: string[],
  ) {
    super(code);
  }
}

export function notFound(): HttpError {
  return new HttpError(404, 'not_found');
}

/** D1 reports a broken rule only in the text of the error. */
export function brokeConstraint(error: unknown, constraint: 'CHECK' | 'UNIQUE'): boolean {
  return error instanceof Error && error.message.includes(`${constraint} constraint failed`);
}
