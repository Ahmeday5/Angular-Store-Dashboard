import { Hono } from 'hono';
import { z } from 'zod';
import { Coupon } from '../../../contract/api';
import { findCoupon } from '../db/coupons';
import { toDollars, toIso } from '../db/params';
import { couponsView } from '../db/views';
import { CouponRule } from '../domain/pricing';
import { App } from '../env';
import { brokeConstraint, HttpError, notFound } from '../http/errors';
import { money, readBody } from '../http/input';
import { requireStaff } from '../http/session';

const MAX_COUPONS = 50;

const code = z
  .string()
  .trim()
  .toUpperCase()
  .regex(/^[A-Z\d]{3,20}$/);

const rules = {
  minTotal: money.default(0),
  maxUses: z.number().int().min(1).max(1_000_000).nullable().default(null),
  expiresAt: z.iso
    .datetime({ offset: true })
    .transform((date) => Date.parse(date))
    .nullable()
    .default(null),
  active: z.boolean().default(true),
};
const couponBody = z.discriminatedUnion('kind', [
  z.strictObject({ kind: z.literal('percent'), value: z.number().int().min(1).max(100), ...rules }),
  z.strictObject({ kind: z.literal('fixed'), value: money.refine((cents) => cents > 0), ...rules }),
  z.strictObject({ kind: z.literal('shipping'), value: z.literal(0).default(0), ...rules }),
]);

export const adminCoupons = new Hono<App>()
  .use('*', requireStaff('admin'))
  .get('/', async (c) => {
    const { results } = await c.env.DB.prepare(
      `SELECT * FROM ${couponsView('?1')} ORDER BY created_at DESC, code`,
    )
      .bind(c.var.session.workspaceId)
      .all<CouponRule>();
    return c.json(results.map(toCoupon));
  })
  .post('/:code', async (c) => {
    const newCode = readCode(c.req.param('code'));
    const coupon = await readBody(c, couponBody);
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    if (await findCoupon(DB, workspace, newCode)) throw new HttpError(409, 'code_taken', ['code']);
    try {
      const { meta } = await DB.prepare(
        `INSERT INTO coupons (workspace_id, code, kind, value, min_total, max_uses, expires_at,
           active, created_at)
         SELECT ?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9
         WHERE (SELECT count(*) FROM coupons WHERE workspace_id = ?1) < ${MAX_COUPONS}
         ON CONFLICT DO UPDATE SET kind = excluded.kind, value = excluded.value,
           min_total = excluded.min_total, max_uses = excluded.max_uses,
           expires_at = excluded.expires_at, active = excluded.active,
           created_at = excluded.created_at, deleted = 0
         WHERE deleted = 1`,
      )
        .bind(workspace, newCode, ...columnValues(coupon), Date.now())
        .run();
      if (meta.changes === 0) throw new HttpError(409, 'limit_reached');
    } catch (error) {
      if (brokeConstraint(error, 'UNIQUE')) throw new HttpError(409, 'code_taken', ['code']);
      throw error;
    }
    return c.json(await readCoupon(DB, workspace, newCode), 201);
  })
  .put('/:code', async (c) => {
    const existing = readCode(c.req.param('code'));
    const coupon = await readBody(c, couponBody);
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const [, { meta }] = await DB.batch([
      adoptCoupon(DB, workspace, existing),
      DB.prepare(
        `UPDATE coupons SET kind = ?3, value = ?4, min_total = ?5, max_uses = ?6, expires_at = ?7,
           active = ?8
         WHERE workspace_id = ?1 AND code = ?2 AND deleted = 0`,
      ).bind(workspace, existing, ...columnValues(coupon)),
    ]);
    if (meta.changes === 0) throw notFound();
    return c.json(await readCoupon(DB, workspace, existing));
  })
  .delete('/:code', async (c) => {
    const existing = readCode(c.req.param('code'));
    const { DB } = c.env;
    const workspace = c.var.session.workspaceId;
    const [, { meta }] = await DB.batch([
      adoptCoupon(DB, workspace, existing),
      DB.prepare(
        'UPDATE coupons SET deleted = 1 WHERE workspace_id = ? AND code = ? AND deleted = 0',
      ).bind(workspace, existing),
    ]);
    if (meta.changes === 0) throw notFound();
    return c.body(null, 204);
  });

function readCode(value: string): string {
  const result = code.safeParse(value);
  if (!result.success) throw new HttpError(422, 'invalid', ['code']);
  return result.data;
}

/** Copies a starting coupon into the workspace, so it can be changed there. */
function adoptCoupon(db: D1Database, workspace: string, code: string): D1PreparedStatement {
  const columns = 'code, kind, value, min_total, max_uses, expires_at, active, deleted, created_at';
  return db
    .prepare(
      `INSERT INTO coupons (workspace_id, ${columns})
       SELECT ?1, ${columns} FROM coupons WHERE workspace_id = 'base' AND code = ?2
       ON CONFLICT DO NOTHING`,
    )
    .bind(workspace, code);
}

function columnValues(coupon: z.output<typeof couponBody>): unknown[] {
  const { kind, value, minTotal, maxUses, expiresAt, active } = coupon;
  return [kind, value, minTotal, maxUses, expiresAt, active ? 1 : 0];
}

async function readCoupon(db: D1Database, workspace: string, code: string): Promise<Coupon> {
  const row = await findCoupon(db, workspace, code);
  if (!row) throw notFound();
  return toCoupon(row);
}

function toCoupon(row: CouponRule): Coupon {
  return {
    code: row.code,
    kind: row.kind,
    value: row.kind === 'fixed' ? toDollars(row.value) : row.value,
    minTotal: toDollars(row.min_total),
    maxUses: row.max_uses,
    expiresAt: row.expires_at === null ? null : toIso(row.expires_at),
    active: row.active === 1,
    uses: row.uses,
  };
}
