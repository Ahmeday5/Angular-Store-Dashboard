import { Hono } from 'hono';
import { z } from 'zod';
import { Address, SessionInfo } from '../../../contract/api';
import { hashPassword, verifyPassword } from '../domain/passwords';
import { App } from '../env';
import { brokeConstraint, HttpError, notFound } from '../http/errors';
import { limit } from '../http/guards';
import { email, phone, readBody, text } from '../http/input';
import {
  BASE_WORKSPACE,
  endSession,
  ownWorkspace,
  Session,
  startSession,
  workspaceForSignIn,
} from '../http/session';

const MAX_ADDRESSES = 10;

const registration = z.strictObject({
  name: text(80),
  email,
  password: z.string().min(8).max(100),
});
const credentials = z.strictObject({ email, password: z.string().min(1).max(100) });
const addressBody = z.strictObject({
  label: text(30),
  name: text(80),
  phone,
  address: text(200),
  city: text(80),
});

export const account = new Hono<App>()
  .get('/session', (c) => c.json(describe(c.var.session)))
  /** Deletes everything saved for this visitor, and the account if there is one. */
  .delete('/session', async (c) => {
    const { workspaceId } = c.var.session;
    if (workspaceId !== BASE_WORKSPACE) {
      await c.env.DB.prepare('DELETE FROM workspaces WHERE id = ?').bind(workspaceId).run();
    }
    await endSession(c);
    return c.body(null, 204);
  })
  .post('/account/register', async (c) => {
    await limit(c, c.env.LOGIN_LIMIT);
    const { name, email, password } = await readBody(c, registration);
    if (c.var.session.account) throw new HttpError(409, 'already_signed_in');

    const passwordHash = await hashPassword(password, c.env.PASSWORD_PEPPER);
    const workspace = await workspaceForSignIn(c);
    const id = crypto.randomUUID();
    try {
      await c.env.DB.prepare(
        `INSERT INTO customers (id, workspace_id, name, email, password_hash, created_at)
         VALUES (?, ?, ?, ?, ?, ?)`,
      )
        .bind(id, workspace, name, email, passwordHash, Date.now())
        .run();
    } catch (error) {
      if (brokeConstraint(error, 'UNIQUE')) throw new HttpError(409, 'email_taken', ['email']);
      throw error;
    }
    await startSession(c, workspace, { id, name, email });
    return c.json(describe(c.var.session), 201);
  })
  .post('/account/login', async (c) => {
    await limit(c, c.env.LOGIN_LIMIT);
    const { email, password } = await readBody(c, credentials);
    const { DB } = c.env;
    const customer = await DB.prepare(
      'SELECT id, workspace_id, name, email, password_hash FROM customers WHERE email = ?',
    )
      .bind(email)
      .first<{
        id: string;
        workspace_id: string;
        name: string;
        email: string;
        password_hash: string;
      }>();
    const matches = await verifyPassword(
      password,
      customer?.password_hash ?? null,
      c.env.PASSWORD_PEPPER,
    );
    if (!customer || !matches) throw new HttpError(401, 'wrong_credentials');

    const visitor = c.var.session;
    if (!visitor.account && visitor.workspaceId !== BASE_WORKSPACE) {
      // What was picked before signing in is added to what the account already holds.
      await DB.batch(
        ['cart_items', 'wishlist_items'].map((table) => {
          const columns =
            table === 'cart_items' ? 'product_id, quantity, added_at' : 'product_id, added_at';
          return DB.prepare(
            `INSERT INTO ${table} (workspace_id, ${columns})
             SELECT ?1, ${columns} FROM ${table} WHERE workspace_id = ?2
             ON CONFLICT DO NOTHING`,
          ).bind(customer.workspace_id, visitor.workspaceId);
        }),
      );
    }
    await startSession(c, customer.workspace_id, {
      id: customer.id,
      name: customer.name,
      email: customer.email,
    });
    return c.json(describe(c.var.session));
  })
  .post('/account/logout', async (c) => {
    await endSession(c);
    return c.body(null, 204);
  })
  .get('/addresses', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT id, label, name, phone, address, city FROM addresses
       WHERE workspace_id = ? ORDER BY created_at`,
    )
      .bind(c.var.session.workspaceId)
      .all<Address>();
    return c.json(results);
  })
  .post('/addresses', async (c) => {
    const body = await readBody(c, addressBody);
    const workspace = await ownWorkspace(c);
    const id = crypto.randomUUID();
    const { meta } = await c.env.DB.prepare(
      `INSERT INTO addresses (id, workspace_id, label, name, phone, address, city, created_at)
       SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8
       WHERE (SELECT count(*) FROM addresses WHERE workspace_id = ?2) < ?9`,
    )
      .bind(
        id,
        workspace,
        body.label,
        body.name,
        body.phone,
        body.address,
        body.city,
        Date.now(),
        MAX_ADDRESSES,
      )
      .run();
    if (meta.changes === 0) throw new HttpError(409, 'limit_reached');
    return c.json<Address>({ id, ...body }, 201);
  })
  .put('/addresses/:id', async (c) => {
    const body = await readBody(c, addressBody);
    const id = c.req.param('id');
    const { meta } = await c.env.DB.prepare(
      `UPDATE addresses SET label = ?, name = ?, phone = ?, address = ?, city = ?
       WHERE workspace_id = ? AND id = ?`,
    )
      .bind(
        body.label,
        body.name,
        body.phone,
        body.address,
        body.city,
        c.var.session.workspaceId,
        id,
      )
      .run();
    if (meta.changes === 0) throw notFound();
    return c.json<Address>({ id, ...body });
  })
  .delete('/addresses/:id', async (c) => {
    await c.env.DB.prepare('DELETE FROM addresses WHERE workspace_id = ? AND id = ?')
      .bind(c.var.session.workspaceId, c.req.param('id'))
      .run();
    return c.body(null, 204);
  });

export function describe({ account, staff }: Session): SessionInfo {
  return { account: account && { name: account.name, email: account.email }, staff };
}
