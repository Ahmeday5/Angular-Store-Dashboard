import { Context, MiddlewareHandler } from 'hono';
import { App } from '../env';
import { HttpError } from './errors';

const SAFE_METHODS = ['GET', 'HEAD'];

/** Refuses changes sent by other sites, on top of the cookie's own SameSite rule. */
export const sameOriginOnly: MiddlewareHandler<App> = async (c, next) => {
  const site = c.req.header('Sec-Fetch-Site');
  if (!SAFE_METHODS.includes(c.req.method) && site && site !== 'same-origin') {
    throw new HttpError(403, 'cross_site');
  }
  await next();
};

export const limitWrites: MiddlewareHandler<App> = async (c, next) => {
  if (!SAFE_METHODS.includes(c.req.method)) await limit(c, c.env.WRITE_LIMIT);
  await next();
};

/** Counts by address. */
export async function limit(c: Context<App>, limiter: RateLimit): Promise<void> {
  const { success } = await limiter.limit({ key: c.req.header('CF-Connecting-IP') ?? 'local' });
  if (!success) throw new HttpError(429, 'too_many_requests');
}
