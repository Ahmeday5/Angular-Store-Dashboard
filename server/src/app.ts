import { Hono } from 'hono';
import { bodyLimit } from 'hono/body-limit';
import { ApiFailure } from '../../contract/api';
import { App } from './env';
import { HttpError } from './http/errors';
import { limitWrites, sameOriginOnly } from './http/guards';
import { loadSession } from './http/session';
import { account } from './routes/account';
import { admin } from './routes/admin';
import { cart } from './routes/cart';
import { catalog } from './routes/catalog';
import { orders } from './routes/orders';
import { shop } from './routes/shop';

/** Large enough for a picture. Everything else is far smaller. */
const MAX_BODY_BYTES = 350_000;

export const app = new Hono<App>().basePath('/api');

app.use('*', async (c, next) => {
  await next();
  // Answers depend on the visitor, so nothing in between may keep them.
  if (!c.res.headers.has('Cache-Control')) c.header('Cache-Control', 'private, no-store');
  c.header('X-Content-Type-Options', 'nosniff');
});
app.use('*', sameOriginOnly, limitWrites);
app.use(
  '*',
  bodyLimit({
    maxSize: MAX_BODY_BYTES,
    onError: (c) => c.json<ApiFailure>({ error: 'too_large' }, 413),
  }),
);
app.use('*', loadSession);

app.route('/', catalog);
app.route('/', cart);
app.route('/', orders);
app.route('/', account);
app.route('/', shop);
app.route('/admin', admin);

app.notFound((c) => c.json<ApiFailure>({ error: 'not_found' }, 404));
app.onError((error, c) => {
  if (error instanceof HttpError) {
    return c.json<ApiFailure>(
      { error: error.code, ...(error.fields && { fields: error.fields }) },
      error.status,
    );
  }
  console.error(error);
  return c.json<ApiFailure>({ error: 'server_error' }, 500);
});
