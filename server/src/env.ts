import { Session } from './http/session';

export interface Env {
  DB: D1Database;
  AI: Ai;
  LOGIN_LIMIT: RateLimit;
  WRITE_LIMIT: RateLimit;
  ASSISTANT_LIMIT: RateLimit;
  /** Secret mixed into password hashes, so a leaked database is not enough to guess them. */
  PASSWORD_PEPPER?: string;
}

export interface App {
  Bindings: Env;
  Variables: { session: Session };
}
