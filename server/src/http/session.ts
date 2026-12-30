import { Context, MiddlewareHandler } from 'hono';
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { StaffRole } from '../../../contract/api';
import { DEMO_STAFF } from '../domain/demo-staff';
import { App } from '../env';
import { HttpError } from './errors';

const COOKIE = 'halden_session';
const DAY_MS = 86_400_000;
const VISITOR_DAYS = 30;
const ACCOUNT_DAYS = 90;
const STAFF_MS = 8 * 3_600_000;
/** Owns the starting data. Visitors who have not changed anything read it directly. */
export const BASE_WORKSPACE = 'base';

export interface Session {
  /** Null until something has to be saved. */
  tokenHash: string | null;
  workspaceId: string;
  account: { id: string; name: string; email: string } | null;
  staff: { name: string; role: StaffRole } | null;
}

interface SessionRow {
  workspace_id: string;
  expires_at: number;
  staff_username: string | null;
  staff_until: number | null;
  customer_id: string | null;
  name: string | null;
  email: string | null;
}

type AppContext = Context<App>;

export const loadSession: MiddlewareHandler<App> = async (c, next) => {
  const token = getCookie(c, COOKIE);
  c.set('session', (token && (await findSession(c, token))) || emptySession());
  await next();
};

/** For admin pages. Plain staff can see orders and move them forward, and only admins can do the rest. */
export function requireStaff(...roles: StaffRole[]): MiddlewareHandler<App> {
  return async (c, next) => {
    const { staff } = c.var.session;
    if (!staff) throw new HttpError(401, 'sign_in_required');
    if (roles.length > 0 && !roles.includes(staff.role)) throw new HttpError(403, 'forbidden');
    await next();
  };
}

/** Creates the visitor's workspace the first time something has to be saved. */
export async function ownWorkspace(c: AppContext): Promise<string> {
  if (c.var.session.tokenHash) return c.var.session.workspaceId;
  const workspaceId = await workspaceForSignIn(c);
  await startSession(c, workspaceId, null);
  return workspaceId;
}

/** Like `ownWorkspace`, but leaves starting the session to the sign-in that follows. */
export async function workspaceForSignIn(c: AppContext): Promise<string> {
  const { session } = c.var;
  if (session.tokenHash) return session.workspaceId;

  const workspaceId = crypto.randomUUID();
  const now = Date.now();
  await c.env.DB.prepare('INSERT INTO workspaces (id, created_at, expires_at) VALUES (?, ?, ?)')
    .bind(workspaceId, now, now + VISITOR_DAYS * DAY_MS)
    .run();
  return workspaceId;
}

/** Always with a new token, so one planted before sign-in is worth nothing after it. */
export async function startSession(
  c: AppContext,
  workspaceId: string,
  account: Session['account'],
): Promise<void> {
  const { DB } = c.env;
  const { tokenHash: previous, staff } = c.var.session;
  const token = randomToken();
  const tokenHash = await sha256(token);
  const days = account ? ACCOUNT_DAYS : VISITOR_DAYS;
  const expiresAt = Date.now() + days * DAY_MS;

  await DB.batch([
    DB.prepare(
      `INSERT INTO sessions
         (token_hash, workspace_id, customer_id, staff_username, staff_until, expires_at)
       VALUES (?1, ?2, ?3,
         (SELECT staff_username FROM sessions WHERE token_hash = ?5),
         (SELECT staff_until FROM sessions WHERE token_hash = ?5), ?4)`,
    ).bind(tokenHash, workspaceId, account?.id ?? null, expiresAt, previous),
    DB.prepare('DELETE FROM sessions WHERE token_hash = ?').bind(previous),
    DB.prepare('UPDATE workspaces SET expires_at = max(expires_at, ?) WHERE id = ?').bind(
      expiresAt,
      workspaceId,
    ),
  ]);
  writeCookie(c, token, days);
  c.set('session', { tokenHash, workspaceId, account, staff });
}

export async function signInStaff(c: AppContext, username: string): Promise<void> {
  await startSession(c, await workspaceForSignIn(c), c.var.session.account);
  await c.env.DB.prepare(
    'UPDATE sessions SET staff_username = ?, staff_until = ? WHERE token_hash = ?',
  )
    .bind(username, Date.now() + STAFF_MS, c.var.session.tokenHash)
    .run();
  c.set('session', { ...c.var.session, staff: staffMember(username) });
}

export async function signOutStaff(c: AppContext): Promise<void> {
  await c.env.DB.prepare(
    'UPDATE sessions SET staff_username = NULL, staff_until = NULL WHERE token_hash = ?',
  )
    .bind(c.var.session.tokenHash)
    .run();
}

export async function endSession(c: AppContext): Promise<void> {
  await c.env.DB.prepare('DELETE FROM sessions WHERE token_hash = ?')
    .bind(c.var.session.tokenHash)
    .run();
  deleteCookie(c, COOKIE, { path: '/' });
}

async function findSession(c: AppContext, token: string): Promise<Session | null> {
  const { DB } = c.env;
  const tokenHash = await sha256(token);
  const now = Date.now();
  const row = await DB.prepare(
    `SELECT s.workspace_id, s.expires_at, s.staff_username, s.staff_until, s.customer_id,
            u.name, u.email
     FROM sessions s LEFT JOIN customers u ON u.id = s.customer_id
     WHERE s.token_hash = ? AND s.expires_at > ?`,
  )
    .bind(tokenHash, now)
    .first<SessionRow>();
  if (!row) return null;

  const days = row.customer_id ? ACCOUNT_DAYS : VISITOR_DAYS;
  const renewed = now + days * DAY_MS;
  // Once a day at most, so reading pages does not write on every request.
  if (renewed - row.expires_at > DAY_MS) {
    await DB.batch([
      DB.prepare('UPDATE sessions SET expires_at = ? WHERE token_hash = ?').bind(
        renewed,
        tokenHash,
      ),
      DB.prepare('UPDATE workspaces SET expires_at = max(expires_at, ?) WHERE id = ?').bind(
        renewed,
        row.workspace_id,
      ),
    ]);
    writeCookie(c, token, days);
  }

  const { customer_id: id, name, email, staff_username: username } = row;
  return {
    tokenHash,
    workspaceId: row.workspace_id,
    account: id && name && email ? { id, name, email } : null,
    staff: username && (row.staff_until ?? 0) > now ? staffMember(username) : null,
  };
}

function staffMember(username: string): Session['staff'] {
  const member = DEMO_STAFF.find((candidate) => candidate.username === username);
  return member ? { name: member.name, role: member.role } : null;
}

function emptySession(): Session {
  return { tokenHash: null, workspaceId: BASE_WORKSPACE, account: null, staff: null };
}

function writeCookie(c: AppContext, token: string, days: number): void {
  setCookie(c, COOKIE, token, {
    path: '/',
    httpOnly: true,
    sameSite: 'Lax',
    secure: new URL(c.req.url).protocol === 'https:',
    maxAge: days * 86_400,
  });
}

function randomToken(): string {
  return toHex(crypto.getRandomValues(new Uint8Array(32)));
}

async function sha256(value: string): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(value));
  return toHex(new Uint8Array(digest));
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
}
