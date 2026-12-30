import { Context } from 'hono';
import { z } from 'zod';
import { HttpError } from './errors';

/** Only JSON is read: other sites cannot send it here without the browser asking first. */
export async function readBody<T extends z.ZodType>(c: Context, schema: T): Promise<z.output<T>> {
  if (!c.req.header('Content-Type')?.startsWith('application/json')) {
    throw new HttpError(415, 'json_expected');
  }
  const body: unknown = await c.req.json().catch(() => {
    throw new HttpError(400, 'invalid_json');
  });
  return check(schema, body);
}

export function readQuery<T extends z.ZodType>(c: Context, schema: T): z.output<T> {
  return check(schema, c.req.query());
}

export function readId(c: Context): number {
  return check(z.coerce.number().int().positive(), c.req.param('id'));
}

function check<T extends z.ZodType>(schema: T, value: unknown): z.output<T> {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields = result.error.issues.map((issue) => issue.path.join('.'));
  throw new HttpError(422, 'invalid', [...new Set(fields)]);
}

/** One line of text: trimmed, and never only spaces. */
export const text = (max: number) => z.string().trim().min(1).max(max);
export const email = z.string().trim().toLowerCase().max(120).pipe(z.email());
export const phone = z
  .string()
  .trim()
  .max(30)
  .regex(/^\+?(?:[\s()-]*\d){7,15}$/);
/** Dollars, turned into cents. */
export const money = z
  .number()
  .min(0)
  .max(1_000_000)
  .transform((amount) => Math.round(amount * 100));

export const paging = {
  skip: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(1000).default(20),
};
/** Query parameters are text, so `false` has to be spelled out. */
export const flag = z.enum(['true', 'false']).transform((value) => value === 'true');
